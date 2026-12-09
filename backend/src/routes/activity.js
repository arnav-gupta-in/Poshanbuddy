// POST /api/activity  - submit a result from a child-mode game; the SERVER does the scoring.
// GET  /api/activity/:childId - recent game results
//
// activity_type + payload:
//   food_game: { answers: [{ food_id, picked_food_id }] }
//   plate:     { food_ids: [1,5,9,...] }
//   story:     { story_id, path: [{ node, choice }] }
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

const TOPIC = { food_game: 'Food Recognition', plate: 'Balanced Plate', story: 'Healthy Choices' };
const DAILY_POINT_PLAYS = 3; // points are awarded for the first N plays of each game per day
const PLATE_GROUPS = ['grains', 'protein', 'vegetables', 'fruits', 'dairy'];
const PLATE_TIPS = {
  grains: 'Add a grain like roti, rice or ragi for energy to play! 🌾',
  protein: 'Add some dal, egg or chana to help your body grow strong! 💪',
  vegetables: 'Add a vegetable — green, orange or red ones are great! 🥕',
  fruits: 'Add a juicy fruit for a sweet and healthy treat! 🍎',
  dairy: 'Add milk, curd or paneer for strong bones and teeth! 🥛',
};

const schema = z.object({
  child_id: z.number().int().positive(),
  activity_type: z.enum(['food_game', 'plate', 'story']),
  payload: z.record(z.any()),
});

// ---- scorers: each returns { score, total, points, detail, feedback } -----------------------
async function scoreFoodGame(c, payload) {
  const answers = z
    .array(z.object({ food_id: z.number().int(), picked_food_id: z.number().int() }))
    .min(1)
    .max(12)
    .parse(payload.answers);
  const score = answers.filter((a) => a.food_id === a.picked_food_id).length;
  return { score, total: answers.length, points: score * 5, detail: { answers }, feedback: null };
}

async function scorePlate(c, payload) {
  const ids = z.array(z.number().int()).min(1, 'Put some food on the plate first!').max(8).parse(payload.food_ids);
  const { rows } = await c.query('SELECT id, plate_group FROM food_items WHERE id = ANY($1::int[])', [ids]);
  if (!rows.length) throw new HttpError(400, 'Unknown food items.');
  const groups = new Set(rows.map((r) => r.plate_group));
  const covered = PLATE_GROUPS.filter((g) => groups.has(g));
  const missing = PLATE_GROUPS.filter((g) => !groups.has(g));
  const treats = ids.filter((id) => rows.find((r) => r.id === id)?.plate_group === 'treats').length;
  const score = Math.max(0, covered.length - (treats > 0 ? 1 : 0));
  const tips = missing.map((g) => PLATE_TIPS[g]);
  if (treats > 0) tips.push('Sweets and chips are yummy, but they are treats — enjoy them only sometimes! 🍬');
  return {
    score,
    total: PLATE_GROUPS.length,
    points: score * 4 + (score === PLATE_GROUPS.length ? 5 : 0),
    detail: { food_ids: ids, covered, missing, treats },
    feedback: { covered, missing, treats, tips },
  };
}

async function scoreStory(c, payload) {
  const p = z
    .object({ story_id: z.number().int(), path: z.array(z.object({ node: z.string(), choice: z.number().int() })).min(1).max(20) })
    .parse(payload);
  const story = (await c.query('SELECT * FROM stories WHERE id = $1', [p.story_id])).rows[0];
  if (!story) throw new HttpError(404, 'Story not found.');
  // Re-walk the story on the server so a client can't fake a perfect score.
  let current = story.start_node;
  let healthy = 0;
  for (const step of p.path) {
    const node = story.nodes[current];
    if (!node || node.ending || step.node !== current) throw new HttpError(400, 'Invalid story path.');
    const choice = node.choices?.[step.choice];
    if (!choice) throw new HttpError(400, 'Invalid story choice.');
    if (choice.healthy) healthy += 1;
    current = choice.next;
  }
  if (!story.nodes[current]?.ending) throw new HttpError(400, 'Story is not finished yet.');
  return { score: healthy, total: p.path.length, points: healthy * 5, detail: { story_id: story.id, path: p.path }, feedback: null };
}

const SCORERS = { food_game: scoreFoodGame, plate: scorePlate, story: scoreStory };

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = schema.parse(req.body);
    const child = await requireChildAccess(req.user, body.child_id);

    const out = await tx(async (c) => {
      const s = await SCORERS[body.activity_type](c, body.payload);

      // Daily cap on points per game type so replaying can't be farmed.
      const todayPlays = (
        await c.query(
          `SELECT COUNT(*)::int AS n FROM activities
            WHERE child_id = $1 AND activity_type = $2
              AND (created_at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date`,
          [child.id, body.activity_type]
        )
      ).rows[0].n;
      const pointsAwarded = todayPlays >= DAILY_POINT_PLAYS ? 0 : s.points;

      const saved = await c.query(
        `INSERT INTO activities (child_id, activity_type, score, total, points_awarded, detail)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb) RETURNING id, created_at`,
        [child.id, body.activity_type, s.score, s.total, pointsAwarded, JSON.stringify(s.detail)]
      );
      await addPoints(c, child.id, pointsAwarded);
      await updateMastery(c, child.id, TOPIC[body.activity_type], (s.score / s.total) * 100);
      const newBadges = await evaluateBadges(c, child.id);
      const pts = (await c.query('SELECT points FROM children WHERE id = $1', [child.id])).rows[0].points;

      return {
        activity_id: saved.rows[0].id,
        activity_type: body.activity_type,
        score: s.score,
        total: s.total,
        percent: Math.round((s.score / s.total) * 100),
        points_awarded: pointsAwarded,
        capped: todayPlays >= DAILY_POINT_PLAYS,
        total_points: pts,
        feedback: s.feedback,
        new_badges: newBadges,
      };
    });
    res.status(201).json(out);
  })
);

router.get(
  '/:childId',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.childId);
    const { rows } = await query(
      `SELECT id, activity_type, score, total, points_awarded, created_at
         FROM activities WHERE child_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [child.id]
    );
    res.json({ activities: rows });
  })
);

export default router;
