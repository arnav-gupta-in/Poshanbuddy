// POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { config } from '../config.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  role: z.enum(['parent', 'worker', 'admin']), // children are created by a parent/worker via /api/children
  identifier: z.string().trim().min(5, 'Enter a valid phone number or email.').max(120).toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(100),
  language: z.string().default('en-IN'),
  centre_id: z.number().int().positive().optional(),
  new_centre: z
    .object({ centre_name: z.string().trim().min(3).max(120), location_area: z.string().trim().max(120).optional() })
    .optional(),
  admin_code: z.string().optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your login.').toLowerCase(),
  password: z.string().min(1, 'Enter your password or PIN.'),
});

/** Shape returned to the client (never includes the password hash). */
async function publicUser(u) {
  const user = { id: u.id, name: u.name, role: u.role, language: u.language, centre_id: u.centre_id };
  if (u.role === 'child') {
    const { rows } = await query('SELECT id FROM children WHERE user_id = $1', [u.id]);
    user.child_id = rows[0]?.id ?? null;
  }
  return user;
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);

    if (body.role === 'admin') {
      if (!config.adminSignupCode || body.admin_code !== config.adminSignupCode) {
        throw new HttpError(403, 'Admin sign-up is not allowed without a valid admin code.');
      }
    }
    if (body.role === 'worker' && !body.centre_id && !body.new_centre) {
      throw new HttpError(400, 'Anganwadi workers must choose a centre or create a new one.');
    }

    const user = await tx(async (c) => {
      const dup = await c.query('SELECT 1 FROM users WHERE phone_email = $1', [body.identifier]);
      if (dup.rowCount) throw new HttpError(409, 'An account with this phone/email already exists.');

      let centreId = body.centre_id ?? null;
      if (centreId) {
        const ok = await c.query('SELECT 1 FROM centres WHERE id = $1', [centreId]);
        if (!ok.rowCount) throw new HttpError(400, 'Selected centre does not exist.');
      } else if (body.new_centre && body.role === 'worker') {
        const r = await c.query('INSERT INTO centres (centre_name, location_area) VALUES ($1,$2) RETURNING id', [
          body.new_centre.centre_name,
          body.new_centre.location_area ?? null,
        ]);
        centreId = r.rows[0].id;
      }

      const hash = await bcrypt.hash(body.password, 10);
      const r = await c.query(
        `INSERT INTO users (name, role, phone_email, password_hash, language, centre_id)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [body.name, body.role, body.identifier, hash, body.language, centreId]
      );
      return r.rows[0];
    });

    res.status(201).json({ token: signToken(user), user: await publicUser(user) });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { identifier, password } = loginSchema.parse(req.body);
    const { rows } = await query('SELECT * FROM users WHERE phone_email = $1', [identifier]);
    const u = rows[0];
    // Same message for unknown user / wrong password so we don't leak which accounts exist.
    if (!u || !(await bcrypt.compare(password, u.password_hash))) {
      throw new HttpError(401, 'That login or password is not correct.');
    }
    res.json({ token: signToken(u), user: await publicUser(u) });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    res.json({ user: await publicUser(rows[0]) });
  })
);

export default router;
