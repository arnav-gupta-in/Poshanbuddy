// GET /api/quiz/:lessonId   - questions (WITHOUT answers)
// POST /api/quiz/submit     - server-side scoring, stores result, updates progress/points/badges
import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { requireChildAccess } from '../services/access.js';
import { evaluateBadges } from '../services/badges.js';
import { addPoints, updateMastery } from '../services/progress.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/:lessonId',
  asyncHandler(async (req, res) => {
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId)) throw new HttpError(400, 'Invalid lesson id.');
    const lesson = (await query('SELECT id, title, topic, emoji FROM lessons WHERE id = $1', [lessonId])).rows[0];
    if (!lesson) throw new HttpError(404, 'Lesson not found.');
    // correct_answer / explanation are deliberately NOT sent — scoring happens on the server.
    const { rows } = await query(
      'SELECT id, question_text, options, emoji FROM questions WHERE lesson_id = $1 ORDER BY id',
      [lessonId]
    );
    res.json({ lesson, questions: rows });
  })
);

const submitSchema = z.object({
  child_id: z.number().int().positive(),
  lesson_id: z.number().int().positive(),
  answers: z.array(z.object({ question_id: z.number().int(), answer: z.string().max(100) })).max(50),
});

router.post(
  '/submit',
  asyncHandler(async (req, res) => {
    const body = submitSchema.parse(req.body);
    const child = await requireChildAccess(req.user, body.child_id);

    const result = await tx(async (c) => {
      const lesson = (await c.query('SELECT id, topic FROM lessons WHERE id = $1', [body.lesson_id])).rows[0];
      if (!lesson) throw new HttpError(404, 'Lesson not found.');
      const qs = (
        await c.query('SELECT id, correct_answer, explanation FROM questions WHERE lesson_id = $1 ORDER BY id', [lesson.id])
      ).rows;
      if (!qs.length) throw new HttpError(400, 'This lesson has no quiz questions yet.');

      const given = new Map(body.answers.map((a) => [a.question_id, a.answer]));
      const details = qs.map((q) => ({
        question_id: q.id,
        your_answer: given.get(q.id) ?? null,
        correct: given.get(q.id) === q.correct_answer,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
      }));
      const score = details.filter((d) => d.correct).length;
      const total = qs.length;

      // Full points on the first attempt of a lesson; smaller "practice" points afterwards (prevents point farming).
      const prior = await c.query('SELECT 1 FROM quiz_results WHERE child_id = $1 AND quiz_id = $2 LIMIT 1', [child.id, lesson.id]);
      const pointsAwarded = prior.rowCount ? score * 2 : score * 10 + (score === total ? 10 : 0);

      const saved = await c.query(
        'INSERT INTO quiz_results (child_id, quiz_id, score, total) VALUES ($1,$2,$3,$4) RETURNING id, date',
        [child.id, lesson.id, score, total]
      );
      await addPoints(c, child.id, pointsAwarded);
      await updateMastery(c, child.id, lesson.topic, (score / total) * 100);
      const newBadges = await evaluateBadges(c, child.id);
      const pts = (await c.query('SELECT points FROM children WHERE id = $1', [child.id])).rows[0].points;

      return {
        result_id: saved.rows[0].id,
        score,
        total,
        percent: Math.round((score / total) * 100),
        points_awarded: pointsAwarded,
        total_points: pts,
        practice: prior.rowCount > 0,
        results: details,
        new_badges: newBadges,
      };
    });
    res.status(201).json(result);
  })
);

export default router;
