// GET/POST/PUT /api/children  (+ GET /api/children/:id, /:id/assignments)
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { requireChildAccess } from '../services/access.js';
import { childSummary } from '../services/summary.js';

const router = Router();
router.use(requireAuth);

const childFields = {
  name: z.string().trim().min(2, 'Child name is required.').max(60),
  age: z.number().int().min(3, 'Age must be between 3 and 6.').max(6, 'Age must be between 3 and 6.'),
  sex: z.enum(['girl', 'boy', 'other']),
  avatar: z.string().max(8).optional(),
  // Optional child login (username + 4-digit PIN) so the child can play on their own.
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,30}$/, 'Username: 3-30 letters/numbers.')
    .optional(),
  pin: z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits.').optional(),
  // Worker can link an existing parent account by phone/email.
  parent_identifier: z.string().trim().toLowerCase().optional().or(z.literal('')),
  centre_id: z.number().int().positive().optional(), // admin only
};
const createSchema = z.object(childFields);
const updateSchema = z.object(childFields).partial();

/** Looks up a parent user by login id; throws a friendly 404. */
async function findParentId(client, identifier) {
  if (!identifier) return null;
  const { rows } = await client.query(`SELECT id FROM users WHERE phone_email = $1 AND role = 'parent'`, [identifier]);
  if (!rows[0]) throw new HttpError(404, 'No parent account found with that phone/email.');
  return rows[0].id;
}

// ---- LIST (scoped by role) ------------------------------------------------
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const u = req.user;
    let where = 'FALSE';
    let params = [];
    if (u.role === 'admin') {
      where = req.query.centre_id ? 'c.centre_id = $1' : 'TRUE';
      params = req.query.centre_id ? [Number(req.query.centre_id)] : [];
    } else if (u.role === 'worker') {
      where = 'c.centre_id = $1';
      params = [u.centre_id];
    } else if (u.role === 'parent') {
      where = 'c.parent_id = $1';
      params = [u.id];
    } else if (u.role === 'child') {
      where = 'c.user_id = $1';
      params = [u.id];
    }
    const { rows } = await query(
      `SELECT c.id, c.name, c.age, c.sex, c.avatar, c.points, c.centre_id, c.parent_id,
              p.name AS parent_name, cu.phone_email AS username
         FROM children c
         LEFT JOIN users p ON p.id = c.parent_id
         LEFT JOIN users cu ON cu.id = c.user_id
        WHERE ${where} ORDER BY c.name`,
      params
    );
    res.json({ children: rows });
  })
);

// ---- ONE ------------------------------------------------------------------
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.id);
    res.json({
      child: {
        id: child.id, name: child.name, age: child.age, sex: child.sex,
        avatar: child.avatar, points: child.points, centre_id: child.centre_id,
      },
    });
  })
);

// Full learning summary (points, quiz history, mastery, habits, badges) — same data the parent dashboard uses.
router.get(
  '/:id/summary',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.id);
    res.json(await childSummary(child));
  })
);

// Lessons assigned to this child (class-wide or individual).
router.get(
  '/:id/assignments',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.id);
    const { rows } = await query(
      `SELECT a.id, a.lesson_id, a.created_at,
              EXISTS (SELECT 1 FROM quiz_results qr WHERE qr.child_id = $1 AND qr.quiz_id = a.lesson_id) AS done
         FROM assignments a
        WHERE a.centre_id = $2 AND (a.child_id IS NULL OR a.child_id = $1)`,
      [child.id, child.centre_id]
    );
    res.json({ assignments: rows });
  })
);

// ---- CREATE (parent, worker, admin) ----------------------------------------
router.post(
  '/',
  requireRole('parent', 'worker', 'admin'),
  asyncHandler(async (req, res) => {
    const b = createSchema.parse(req.body);
    const u = req.user;
    if ((b.username && !b.pin) || (!b.username && b.pin)) {
      throw new HttpError(400, 'Provide both a username and a 4-digit PIN for the child login (or neither).');
    }

    const child = await tx(async (c) => {
      let centreId = u.centre_id;
      let parentId = null;
      if (u.role === 'parent') parentId = u.id;
      if (u.role === 'worker') parentId = await findParentId(c, b.parent_identifier);
      if (u.role === 'admin') {
        centreId = b.centre_id ?? null;
        parentId = await findParentId(c, b.parent_identifier);
      }
      if (u.role === 'worker' && !centreId) throw new HttpError(400, 'Your account is not linked to a centre.');

      let userId = null;
      if (b.username) {
        const dup = await c.query('SELECT 1 FROM users WHERE phone_email = $1', [b.username]);
        if (dup.rowCount) throw new HttpError(409, 'That username is already taken.');
        const hash = await bcrypt.hash(b.pin, 10);
        const r = await c.query(
          `INSERT INTO users (name, role, phone_email, password_hash, language, centre_id)
           VALUES ($1,'child',$2,$3,'en-IN',$4) RETURNING id`,
          [b.name, b.username, hash, centreId]
        );
        userId = r.rows[0].id;
      }
      const r = await c.query(
        `INSERT INTO children (name, age, sex, avatar, centre_id, parent_id, user_id)
         VALUES ($1,$2,$3,COALESCE($4,'🦁'),$5,$6,$7) RETURNING *`,
        [b.name, b.age, b.sex, b.avatar ?? null, centreId, parentId, userId]
      );
      return r.rows[0];
    });
    res.status(201).json({ child });
  })
);

// ---- UPDATE ---------------------------------------------------------------
router.put(
  '/:id',
  requireRole('parent', 'worker', 'admin'),
  asyncHandler(async (req, res) => {
    const existing = await requireChildAccess(req.user, req.params.id);
    const b = updateSchema.parse(req.body);

    const updated = await tx(async (c) => {
      let parentId = existing.parent_id;
      // Only workers/admins can re-link a parent account.
      if (b.parent_identifier !== undefined && req.user.role !== 'parent') {
        parentId = await findParentId(c, b.parent_identifier);
      }
      // Optional PIN reset (requires the child to already have a login).
      if (b.pin) {
        if (!existing.user_id) throw new HttpError(400, 'This child has no login yet. Create one by adding a username + PIN.');
        await c.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(b.pin, 10), existing.user_id]);
      }
      const r = await c.query(
        `UPDATE children SET
           name = COALESCE($1, name), age = COALESCE($2, age), sex = COALESCE($3, sex),
           avatar = COALESCE($4, avatar), parent_id = $5
         WHERE id = $6 RETURNING *`,
        [b.name ?? null, b.age ?? null, b.sex ?? null, b.avatar ?? null, parentId, existing.id]
      );
      if (b.name && existing.user_id) await c.query('UPDATE users SET name = $1 WHERE id = $2', [b.name, existing.user_id]);
      return r.rows[0];
    });
    res.json({ child: updated });
  })
);

export default router;
