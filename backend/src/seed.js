// Loads demo data.   npm run seed        (applies schema first via `npm run setup`)
// WARNING: truncates ALL tables and reloads the demo data. Do not run on a database with real data.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { pool, tx } from './db.js';
import { evaluateBadges } from './services/badges.js';
import { HABIT_KEYS, HABIT_TYPES } from './data/habits.js';
const HABIT_GROUP_KEYS = new Set(HABIT_TYPES.filter((h) => h.group).map((h) => h.type));
import { BADGES, CENTRES, FOODS, LESSONS, RECIPES, STORIES } from './seedData.js';

const schema = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql'), 'utf8');

// Deterministic pseudo-random so demo data looks the same each time.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const DEMO = {
  admin: { id: 'admin@poshanbuddy.in', pw: 'Admin@123' },
  worker: { id: 'worker@demo.in', pw: 'Worker@123' },
  parent: { id: 'parent@demo.in', pw: 'Parent@123' },
  childPin: '1234',
};

const CHILDREN = [
  // name, age, sex, avatar, username, centreIndex, hasDemoParent
  ['Aarav', 5, 'boy', '🦁', 'aarav', 0, true],
  ['Diya', 4, 'girl', '🐰', 'diya', 0, true],
  ['Kabir', 6, 'boy', '🐯', 'kabir', 0, false],
  ['Ananya', 3, 'girl', '🦊', 'ananya', 0, false],
  ['Rohan', 5, 'boy', '🐼', 'rohan', 0, false],
  ['Saanvi', 4, 'girl', '🦄', 'saanvi', 0, false],
  ['Ishaan', 6, 'boy', '🐘', 'ishaan', 0, false],
  ['Myra', 5, 'girl', '🐵', 'myra', 0, false],
  ['Vihaan', 4, 'boy', '🐻', 'vihaan', 1, false],
  ['Aditi', 5, 'girl', '🦋', 'aditi', 1, false],
];

console.log('Applying schema…');
await pool.query(schema);

await tx(async (c) => {
  console.log('Clearing existing data…');
  await c.query(
    `TRUNCATE assignments, activities, progress, habits, child_badges, quiz_results, questions, lessons,
              children, users, centres, badges, recipes, food_items, stories RESTART IDENTITY CASCADE`
  );

  // ---- Centres ----
  const centreIds = [];
  for (const ctr of CENTRES) {
    centreIds.push((await c.query('INSERT INTO centres (centre_name, location_area) VALUES ($1,$2) RETURNING id', [ctr.centre_name, ctr.location_area])).rows[0].id);
  }

  // ---- Users ----
  const mkUser = async (name, role, ident, pw, centreId = null, language = 'en-IN') =>
    (await c.query(
      `INSERT INTO users (name, role, phone_email, password_hash, language, centre_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [name, role, ident, await bcrypt.hash(pw, 10), language, centreId]
    )).rows[0].id;

  await mkUser('Admin', 'admin', DEMO.admin.id, DEMO.admin.pw);
  await mkUser('Sunita Devi (Anganwadi Worker)', 'worker', DEMO.worker.id, DEMO.worker.pw, centreIds[0], 'hi-IN');
  await mkUser('Rina Singh (Worker, Centre 102)', 'worker', 'worker2@demo.in', DEMO.worker.pw, centreIds[1], 'hi-IN');
  const parentId = await mkUser('Priya Sharma', 'parent', DEMO.parent.id, DEMO.parent.pw, centreIds[0], 'en-IN');

  // ---- Content ----
  const badgeRows = [];
  for (const b of BADGES) {
    badgeRows.push((await c.query('INSERT INTO badges (name, description, criteria, icon) VALUES ($1,$2,$3::jsonb,$4) RETURNING id', [b.name, b.description, JSON.stringify(b.criteria), b.icon])).rows[0].id);
  }
  for (const [group, category, name, emoji, local, note, inGame = true] of FOODS) {
    await c.query(
      `INSERT INTO food_items (name, category, plate_group, emoji, local_names, note, in_game) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7)`,
      [name, category, group, emoji, JSON.stringify(local), note, inGame]
    );
  }
  const lessons = [];
  for (const l of LESSONS) {
    const id = (await c.query(
      `INSERT INTO lessons (title, topic, age_group, emoji, body) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [l.title, l.topic, l.age_group, l.emoji, l.body]
    )).rows[0].id;
    for (const q of l.questions) {
      await c.query(
        `INSERT INTO questions (lesson_id, question_text, options, correct_answer, explanation, emoji) VALUES ($1,$2,$3::jsonb,$4,$5,$6)`,
        [id, q.question_text, JSON.stringify(q.options), q.correct_answer, q.explanation, q.emoji]
      );
    }
    lessons.push({ id, topic: l.topic, total: l.questions.length });
  }
  for (const r of RECIPES) {
    await c.query(
      `INSERT INTO recipes (name, ingredients, instructions, language, emoji, prep_minutes) VALUES ($1,$2::jsonb,$3,$4,$5,$6)`,
      [r.name, JSON.stringify(r.ingredients), r.instructions, r.language, r.emoji, r.prep_minutes]
    );
  }
  for (const s of STORIES) {
    await c.query('INSERT INTO stories (title, emoji, start_node, nodes) VALUES ($1,$2,$3,$4::jsonb)', [s.title, s.emoji, s.start_node, JSON.stringify(s.nodes)]);
  }

  // ---- Children + realistic history ----
  const childIds = [];
  for (const [name, age, sex, avatar, username, ci, hasParent] of CHILDREN) {
    const userId = await mkUser(name, 'child', username, DEMO.childPin, centreIds[ci]);
    const id = (await c.query(
      `INSERT INTO children (name, age, sex, avatar, centre_id, parent_id, user_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [name, age, sex, avatar, centreIds[ci], hasParent ? parentId : null, userId]
    )).rows[0].id;
    childIds.push(id);

    // Past quiz results over the last 9 days (mix of scores) – the first attempt per lesson earns full points.
    let points = 0;
    const attempts = 2 + Math.floor(rand() * 4);
    const seenLessons = new Set();
    for (let i = 0; i < attempts; i++) {
      const lesson = lessons[Math.floor(rand() * lessons.length)];
      const score = Math.max(1, lesson.total - Math.floor(rand() * 3));
      const daysAgo = Math.floor(rand() * 9);
      await c.query(
        `INSERT INTO quiz_results (child_id, quiz_id, score, total, date) VALUES ($1,$2,$3,$4, now() - ($5 || ' days')::interval - ($6 || ' hours')::interval)`,
        [id, lesson.id, score, lesson.total, String(daysAgo), String(Math.floor(rand() * 5))]
      );
      points += seenLessons.has(lesson.id) ? score * 2 : score * 10 + (score === lesson.total ? 10 : 0);
      seenLessons.add(lesson.id);
      const pct = (score / lesson.total) * 100;
      await c.query(
        `INSERT INTO progress (child_id, topic, mastery_level) VALUES ($1,$2,$3)
         ON CONFLICT (child_id, topic) DO UPDATE SET mastery_level = ROUND(progress.mastery_level*0.4 + EXCLUDED.mastery_level*0.6)::int`,
        [id, lesson.topic, Math.round(pct)]
      );
    }
    // Game plays
    for (const [type, topic] of [['food_game', 'Food Recognition'], ['plate', 'Balanced Plate'], ['story', 'Healthy Choices']]) {
      if (rand() < 0.7) {
        const total = type === 'plate' ? 5 : type === 'story' ? 3 : 8;
        const score = Math.max(1, total - Math.floor(rand() * 3));
        const pts = type === 'plate' ? score * 4 : score * 5;
        await c.query(
          `INSERT INTO activities (child_id, activity_type, score, total, points_awarded, created_at) VALUES ($1,$2,$3,$4,$5, now() - ($6 || ' days')::interval)`,
          [id, type, score, total, pts, String(Math.floor(rand() * 7))]
        );
        points += pts;
        await c.query(
          `INSERT INTO progress (child_id, topic, mastery_level) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
          [id, topic, Math.round((score / total) * 100)]
        );
      }
    }
    // Habits over the last 7 days
    for (let d = 0; d < 7; d++) {
      for (const h of HABIT_KEYS) {
        // Demo: the first child has had light meals lately (only grains/milk ticked) so the parent alert shows;
        // everyone else mostly has all food groups.
        const lowDiet = childIds.length === 1;
        const prob = HABIT_GROUP_KEYS.has(h) ? (lowDiet ? (h === 'ate_grains' ? 0.8 : h === 'drank_milk' ? 0.3 : 0.1) : 0.88) : 0.62;
        if (rand() < prob) {
          await c.query(
            `INSERT INTO habits (child_id, habit_type, date, completed) VALUES ($1,$2,(now() AT TIME ZONE 'Asia/Kolkata')::date - $3::int,true) ON CONFLICT DO NOTHING`,
            [id, h, d]
          );
          points += 5;
        }
      }
    }
    await c.query('UPDATE children SET points = $1 WHERE id = $2', [points, id]);
    await evaluateBadges(c, id);
  }

  // A couple of sample assignments for the demo centre.
  await c.query(`INSERT INTO assignments (centre_id, lesson_id, child_id, assigned_by) VALUES ($1,$2,NULL,(SELECT id FROM users WHERE phone_email=$3))`, [centreIds[0], lessons[0].id, DEMO.worker.id]);
  await c.query(`INSERT INTO assignments (centre_id, lesson_id, child_id, assigned_by) VALUES ($1,$2,$3,(SELECT id FROM users WHERE phone_email=$4))`, [centreIds[0], lessons[5].id, childIds[2], DEMO.worker.id]);
});

console.log('\n✅ Seed complete. Demo logins:');
console.log(`   Admin   : ${DEMO.admin.id} / ${DEMO.admin.pw}`);
console.log(`   Worker  : ${DEMO.worker.id} / ${DEMO.worker.pw}`);
console.log(`   Parent  : ${DEMO.parent.id} / ${DEMO.parent.pw}   (children: Aarav, Diya)`);
console.log(`   Child   : aarav / ${DEMO.childPin}   (also diya, kabir, …)`);
await pool.end();
