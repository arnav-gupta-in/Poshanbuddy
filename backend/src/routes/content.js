// Read-only learning content (+ small admin content management):
//   GET /api/centres, /api/lessons, /api/lessons/:id, /api/food-items, /api/recipes, /api/stories, /api/stories/:id
//   POST /api/lessons, POST /api/lessons/:id/questions   (admin)
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError, asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Public: needed by the registration form to pick a centre.
router.get(
  '/centres',
  asyncHandler(async (_req, res) => {
    const { rows } = await query('SELECT id, centre_name, location_area FROM centres ORDER BY centre_name');
    res.json({ centres: rows });
  })
);

// Everything below requires a logged-in user.
router.use(requireAuth);

// ---- Lessons --------------------------------------------------------------
router.get(
  '/lessons',
  asyncHandler(async (req, res) => {
    const { topic } = req.query;
    const { rows } = await query(
      `SELECT l.id, l.title, l.topic, l.age_group, l.content_url, l.emoji,
              (SELECT COUNT(*) FROM questions q WHERE q.lesson_id = l.id)::int AS question_count
         FROM lessons l ${topic ? 'WHERE l.topic = $1' : ''} ORDER BY l.id`,
      topic ? [topic] : []
    );
    res.json({ lessons: rows });
  })
);

router.get(
  '/lessons/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT l.*, (SELECT COUNT(*) FROM questions q WHERE q.lesson_id = l.id)::int AS question_count
         FROM lessons l WHERE l.id = $1`,
      [Number(req.params.id) || 0]
    );
    if (!rows[0]) throw new HttpError(404, 'Lesson not found.');
    res.json({ lesson: rows[0] });
  })
);

// ---- Admin content management ----------------------------------------------
const lessonSchema = z.object({
  title: z.string().trim().min(3).max(120),
  topic: z.string().trim().min(2).max(60),
  age_group: z.string().trim().max(10).default('3-6'),
  emoji: z.string().max(8).default('📚'),
  body: z.string().trim().max(2000).default(''),
  content_url: z.string().url().optional(),
});
router.post(
  '/lessons',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const b = lessonSchema.parse(req.body);
    const { rows } = await query(
      `INSERT INTO lessons (title, topic, age_group, emoji, body, content_url) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [b.title, b.topic, b.age_group, b.emoji, b.body, b.content_url ?? null]
    );
    res.status(201).json({ lesson: rows[0] });
  })
);

const questionSchema = z
  .object({
    question_text: z.string().trim().min(5).max(200),
    options: z.array(z.string().trim().min(1).max(60)).min(2).max(4),
    correct_answer: z.string().trim().min(1),
    explanation: z.string().trim().max(300).default(''),
    emoji: z.string().max(8).default('❓'),
  })
  .refine((q) => q.options.includes(q.correct_answer), { message: 'correct_answer must be one of the options.' });
router.post(
  '/lessons/:id/questions',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const b = questionSchema.parse(req.body);
    const lessonId = Number(req.params.id) || 0;
    const exists = await query('SELECT 1 FROM lessons WHERE id = $1', [lessonId]);
    if (!exists.rowCount) throw new HttpError(404, 'Lesson not found.');
    const { rows } = await query(
      `INSERT INTO questions (lesson_id, question_text, options, correct_answer, explanation, emoji)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6) RETURNING id, lesson_id, question_text, options`,
      [lessonId, b.question_text, JSON.stringify(b.options), b.correct_answer, b.explanation, b.emoji]
    );
    res.status(201).json({ question: rows[0] });
  })
);

// ---- Food library / recipes / stories ---------------------------------------
router.get(
  '/food-items',
  asyncHandler(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.category) { params.push(req.query.category); where.push(`category = $${params.length}`); }
    if (req.query.game === '1') where.push('in_game = true');
    const { rows } = await query(
      `SELECT id, name, category, plate_group, image_url, emoji, local_names, note, in_game
         FROM food_items ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY category, name`,
      params
    );
    res.json({ food_items: rows });
  })
);

router.get(
  '/recipes',
  asyncHandler(async (req, res) => {
    const { language } = req.query;
    const { rows } = await query(
      `SELECT id, name, ingredients, instructions, language, image_url, emoji, prep_minutes
         FROM recipes ${language ? 'WHERE language = $1' : ''} ORDER BY id`,
      language ? [language] : []
    );
    res.json({ recipes: rows });
  })
);

router.get(
  '/stories',
  asyncHandler(async (_req, res) => {
    const { rows } = await query('SELECT id, title, emoji FROM stories ORDER BY id');
    res.json({ stories: rows });
  })
);

router.get(
  '/stories/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM stories WHERE id = $1', [Number(req.params.id) || 0]);
    if (!rows[0]) throw new HttpError(404, 'Story not found.');
    res.json({ story: rows[0] });
  })
);

export default router;
