// Parent + Worker dashboards.
//   GET  /api/parent/:parentId/progress
//   GET  /api/worker/:centreId/children
//   GET  /api/worker/:centreId/analytics
//   GET/POST/DELETE /api/worker/:centreId/assignments
import { Router } from 'express';
import { z } from 'zod';
import { query, todayStr } from '../db.js';
import { config } from '../config.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { requireCentreAccess } from '../services/access.js';
import { childSummary } from '../services/summary.js';
import { HABIT_TYPES, NUTRITION_TIPS } from '../data/habits.js';

export const parentRouter = Router();
export const workerRouter = Router();

// ---------------------------------------------------------------------------
// PARENT
// ---------------------------------------------------------------------------
parentRouter.get(
  '/:parentId/progress',
  requireAuth,
  requireRole('parent', 'admin'),
  asyncHandler(async (req, res) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isInteger(parentId)) throw new HttpError(400, 'Invalid parent id.');
    // A parent can only read their own data.
    if (req.user.role === 'parent' && req.user.id !== parentId) throw new HttpError(403, 'You can only view your own children.');

    const parent = (await query(`SELECT id, name FROM users WHERE id = $1 AND role = 'parent'`, [parentId])).rows[0];
    if (!parent) throw new HttpError(404, 'Parent not found.');

    const kids = (await query('SELECT * FROM children WHERE parent_id = $1 ORDER BY name', [parentId])).rows;
    const children = await Promise.all(kids.map(childSummary));
    res.json({ parent, children, habit_types: HABIT_TYPES, tips: NUTRITION_TIPS });
  })
);

// ---------------------------------------------------------------------------
// WORKER
// ---------------------------------------------------------------------------
const guard = [requireAuth, requireRole('worker', 'admin')];

workerRouter.get(
  '/:centreId/children',
  ...guard,
  asyncHandler(async (req, res) => {
    const centreId = requireCentreAccess(req.user, req.params.centreId);
    const { rows } = await query(
      `SELECT c.id, c.name, c.age, c.sex, c.avatar, c.points, c.parent_id,
              p.name AS parent_name, p.phone_email AS parent_contact, cu.phone_email AS username,
              (SELECT COUNT(*) FROM quiz_results q WHERE q.child_id = c.id)::int AS quizzes_taken,
              (SELECT COUNT(*) FROM child_badges b WHERE b.child_id = c.id)::int AS badges,
              GREATEST(
                (SELECT MAX(date) FROM quiz_results q WHERE q.child_id = c.id),
                (SELECT MAX(created_at) FROM activities a WHERE a.child_id = c.id)
              ) AS last_active
         FROM children c
         LEFT JOIN users p ON p.id = c.parent_id
         LEFT JOIN users cu ON cu.id = c.user_id
        WHERE c.centre_id = $1 ORDER BY c.name`,
      [centreId]
    );
    const centre = (await query('SELECT id, centre_name, location_area FROM centres WHERE id = $1', [centreId])).rows[0];
    res.json({ centre, children: rows });
  })
);

workerRouter.get(
  '/:centreId/analytics',
  ...guard,
  asyncHandler(async (req, res) => {
    const centreId = requireCentreAccess(req.user, req.params.centreId);
    const today = await todayStr();
    const tz = config.appTz;

    const [totals, quiz, active, habit, topics, daily, recent, badges] = await Promise.all([
      query('SELECT COUNT(*)::int AS n FROM children WHERE centre_id = $1', [centreId]),
      query(
        `SELECT COUNT(*)::int AS n,
                COALESCE(ROUND(AVG(qr.score * 100.0 / NULLIF(qr.total, 0))), 0)::int AS avg_percent
           FROM quiz_results qr JOIN children ch ON ch.id = qr.child_id WHERE ch.centre_id = $1`,
        [centreId]
      ),
      query(
        `SELECT COUNT(DISTINCT x.child_id)::int AS n FROM (
            SELECT child_id FROM quiz_results WHERE date >= now() - interval '7 days'
            UNION ALL SELECT child_id FROM activities WHERE created_at >= now() - interval '7 days'
            UNION ALL SELECT child_id FROM habits WHERE completed AND date > $2::date - 7
          ) x WHERE x.child_id IN (SELECT id FROM children WHERE centre_id = $1)`,
        [centreId, today]
      ),
      query(
        `SELECT COUNT(*)::int AS n FROM habits h JOIN children ch ON ch.id = h.child_id
          WHERE ch.centre_id = $1 AND h.completed AND h.date > $2::date - 7`,
        [centreId, today]
      ),
      query(
        `SELECT p.topic, ROUND(AVG(p.mastery_level))::int AS avg_mastery, COUNT(*)::int AS children
           FROM progress p JOIN children ch ON ch.id = p.child_id WHERE ch.centre_id = $1
          GROUP BY p.topic ORDER BY p.topic`,
        [centreId]
      ),
      query(
        `SELECT d::date AS date,
           (SELECT COUNT(*) FROM quiz_results qr JOIN children ch ON ch.id = qr.child_id
             WHERE ch.centre_id = $1 AND (qr.date AT TIME ZONE $3)::date = d::date)::int AS quizzes,
           (SELECT COUNT(*) FROM activities a JOIN children ch ON ch.id = a.child_id
             WHERE ch.centre_id = $1 AND (a.created_at AT TIME ZONE $3)::date = d::date)::int AS games,
           (SELECT COUNT(*) FROM habits h JOIN children ch ON ch.id = h.child_id
             WHERE ch.centre_id = $1 AND h.completed AND h.date = d::date)::int AS habits
         FROM generate_series($2::date - 6, $2::date, interval '1 day') d ORDER BY d`,
        [centreId, today, tz]
      ),
      query(
        `SELECT qr.id, ch.id AS child_id, ch.name AS child_name, ch.avatar, l.title, l.topic, qr.score, qr.total, qr.date
           FROM quiz_results qr JOIN children ch ON ch.id = qr.child_id JOIN lessons l ON l.id = qr.quiz_id
          WHERE ch.centre_id = $1 ORDER BY qr.date DESC LIMIT 10`,
        [centreId]
      ),
      query(
        `SELECT COUNT(*)::int AS n FROM child_badges cb JOIN children ch ON ch.id = cb.child_id WHERE ch.centre_id = $1`,
        [centreId]
      ),
    ]);

    const n = totals.rows[0].n;
    const possible = n * 7 * HABIT_TYPES.length;
    res.json({
      total_children: n,
      active_last_7_days: active.rows[0].n,
      participation_rate: n ? Math.round((active.rows[0].n / n) * 100) : 0,
      quizzes_taken: quiz.rows[0].n,
      avg_quiz_percent: quiz.rows[0].avg_percent,
      habit_completion_rate: possible ? Math.round((habit.rows[0].n / possible) * 100) : 0,
      badges_earned: badges.rows[0].n,
      topic_mastery: topics.rows,
      daily_activity: daily.rows,
      recent_results: recent.rows,
    });
  })
);

// ---- Lesson assignments -------------------------------------------------------
const ASSIGN_SQL = `
  SELECT a.id, a.lesson_id, l.title, l.emoji, a.child_id, c.name AS child_name, a.created_at,
         CASE WHEN a.child_id IS NULL THEN (SELECT COUNT(*) FROM children WHERE centre_id = $1) ELSE 1 END::int AS target,
         (SELECT COUNT(DISTINCT qr.child_id) FROM quiz_results qr JOIN children ch ON ch.id = qr.child_id
           WHERE qr.quiz_id = a.lesson_id AND ch.centre_id = $1 AND (a.child_id IS NULL OR qr.child_id = a.child_id))::int AS completed
    FROM assignments a JOIN lessons l ON l.id = a.lesson_id LEFT JOIN children c ON c.id = a.child_id
   WHERE a.centre_id = $1 ORDER BY a.created_at DESC`;

workerRouter.get(
  '/:centreId/assignments',
  ...guard,
  asyncHandler(async (req, res) => {
    const centreId = requireCentreAccess(req.user, req.params.centreId);
    const { rows } = await query(ASSIGN_SQL, [centreId]);
    res.json({ assignments: rows });
  })
);

const assignSchema = z.object({ lesson_id: z.number().int().positive(), child_id: z.number().int().positive().nullable().optional() });
workerRouter.post(
  '/:centreId/assignments',
  ...guard,
  asyncHandler(async (req, res) => {
    const centreId = requireCentreAccess(req.user, req.params.centreId);
    const b = assignSchema.parse(req.body);
    const lesson = await query('SELECT 1 FROM lessons WHERE id = $1', [b.lesson_id]);
    if (!lesson.rowCount) throw new HttpError(404, 'Lesson not found.');
    if (b.child_id) {
      const ch = await query('SELECT 1 FROM children WHERE id = $1 AND centre_id = $2', [b.child_id, centreId]);
      if (!ch.rowCount) throw new HttpError(404, 'That child is not in your centre.');
    }
    const r = await query(
      `INSERT INTO assignments (centre_id, lesson_id, child_id, assigned_by) VALUES ($1,$2,$3,$4)
       ON CONFLICT DO NOTHING RETURNING id`,
      [centreId, b.lesson_id, b.child_id ?? null, req.user.id]
    );
    if (!r.rowCount) throw new HttpError(409, 'That lesson is already assigned to this group/child.');
    res.status(201).json({ id: r.rows[0].id });
  })
);

workerRouter.delete(
  '/:centreId/assignments/:id',
  ...guard,
  asyncHandler(async (req, res) => {
    const centreId = requireCentreAccess(req.user, req.params.centreId);
    const r = await query('DELETE FROM assignments WHERE id = $1 AND centre_id = $2', [Number(req.params.id) || 0, centreId]);
    if (!r.rowCount) throw new HttpError(404, 'Assignment not found.');
    res.json({ ok: true });
  })
);
