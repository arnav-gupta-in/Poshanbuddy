// POST /api/habits       - log (or un-log) a healthy habit for a day
// GET  /api/habits/:childId - last N days of habits + today's status + streak
import { Router } from 'express';
import { z } from 'zod';
import { query, todayStr, tx } from '../db.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { requireChildAccess } from '../services/access.js';
import { evaluateBadges } from '../services/badges.js';
import { addPoints } from '../services/progress.js';
import { HABIT_KEYS, HABIT_TYPES } from '../data/habits.js';

const router = Router();
router.use(requireAuth);

const HABIT_POINTS = 5;

const schema = z.object({
  child_id: z.number().int().positive(),
  habit_type: z.enum(HABIT_KEYS),
  completed: z.boolean().default(true),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // defaults to today; only last 7 days allowed
});

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const b = schema.parse(req.body);
    const child = await requireChildAccess(req.user, b.child_id);
    const today = await todayStr();
    const date = b.date ?? today;

    const out = await tx(async (c) => {
      const ok = await c.query(`SELECT ($1::date BETWEEN $2::date - 6 AND $2::date) AS ok`, [date, today]);
      if (!ok.rows[0].ok) throw new HttpError(400, 'You can only log habits for the last 7 days.');

      const prev = await c.query('SELECT completed FROM habits WHERE child_id = $1 AND habit_type = $2 AND date = $3', [
        child.id, b.habit_type, date,
      ]);
      const wasCompleted = prev.rows[0]?.completed === true;
      const { rows } = await c.query(
        `INSERT INTO habits (child_id, habit_type, date, completed) VALUES ($1,$2,$3,$4)
         ON CONFLICT (child_id, habit_type, date) DO UPDATE SET completed = EXCLUDED.completed
         RETURNING id, habit_type, date, completed`,
        [child.id, b.habit_type, date, b.completed]
      );
      // Points only the first time a habit is completed for a day; un-ticking doesn't remove them.
      const pointsAwarded = b.completed && !wasCompleted && !prev.rowCount ? HABIT_POINTS : 0;
      await addPoints(c, child.id, pointsAwarded);
      const newBadges = pointsAwarded ? await evaluateBadges(c, child.id) : [];
      const pts = (await c.query('SELECT points FROM children WHERE id = $1', [child.id])).rows[0].points;
      return { habit: rows[0], points_awarded: pointsAwarded, total_points: pts, new_badges: newBadges };
    });
    res.status(201).json(out);
  })
);

router.get(
  '/:childId',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.childId);
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 30);
    const today = await todayStr();

    const { rows } = await query(
      `SELECT habit_type, date, completed FROM habits
        WHERE child_id = $1 AND date > $2::date - $3::int ORDER BY date DESC`,
      [child.id, today, days]
    );
    const todayDone = new Set(rows.filter((r) => r.date === today && r.completed).map((r) => r.habit_type));

    // Streak = consecutive days (ending today or yesterday) with at least one completed habit.
    const daysWithHabit = new Set(rows.filter((r) => r.completed).map((r) => r.date));
    let streak = 0;
    const cursor = new Date(today + 'T00:00:00Z');
    if (!daysWithHabit.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
    while (daysWithHabit.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    res.json({
      today,
      types: HABIT_TYPES,
      today_status: HABIT_TYPES.map((h) => ({ ...h, completed: todayDone.has(h.type) })),
      history: rows,
      streak,
    });
  })
);

export default router;
