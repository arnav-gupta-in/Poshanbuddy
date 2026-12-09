// Aggregates everything a parent (or worker) needs to see about one child.
import { query, todayStr } from '../db.js';
import { HABIT_TYPES } from '../data/habits.js';
import { buildNutritionAlert } from './nutrition.js';

export async function childSummary(child) {
  const id = child.id;
  const today = await todayStr();

  const [quizAgg, recent, last7, todayRows, typeCounts, badges, progress, activities] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS count,
              COALESCE(ROUND(AVG(score * 100.0 / NULLIF(total, 0))), 0)::int AS avg_percent
         FROM quiz_results WHERE child_id = $1`,
      [id]
    ),
    query(
      `SELECT qr.id, l.title, l.topic, qr.score, qr.total, qr.date
         FROM quiz_results qr JOIN lessons l ON l.id = qr.quiz_id
        WHERE qr.child_id = $1 ORDER BY qr.date DESC LIMIT 5`,
      [id]
    ),
    query(
      `SELECT d::date AS date,
              COALESCE(COUNT(h.id) FILTER (WHERE h.completed), 0)::int AS completed
         FROM generate_series($2::date - 6, $2::date, interval '1 day') d
         LEFT JOIN habits h ON h.child_id = $1 AND h.date = d::date
        GROUP BY d ORDER BY d`,
      [id, today]
    ),
    query(`SELECT habit_type, completed FROM habits WHERE child_id = $1 AND date = $2::date`, [id, today]),
    query(
      `SELECT habit_type, COUNT(*) FILTER (WHERE completed)::int AS n
         FROM habits WHERE child_id = $1 AND date > $2::date - 7 GROUP BY habit_type`,
      [id, today]
    ),
    query(
      `SELECT b.id, b.name, b.icon, b.description, cb.earned_at
         FROM child_badges cb JOIN badges b ON b.id = cb.badge_id
        WHERE cb.child_id = $1 ORDER BY cb.earned_at DESC`,
      [id]
    ),
    query(`SELECT topic, mastery_level, updated_at FROM progress WHERE child_id = $1 ORDER BY topic`, [id]),
    query(
      `SELECT activity_type, score, total, points_awarded, created_at
         FROM activities WHERE child_id = $1 ORDER BY created_at DESC LIMIT 5`,
      [id]
    ),
  ]);

  const completedWeek = last7.rows.reduce((s, r) => s + r.completed, 0);
  const completionRate = Math.round((completedWeek / (7 * HABIT_TYPES.length)) * 100);
  const typeCountMap = Object.fromEntries(typeCounts.rows.map((r) => [r.habit_type, r.n]));

  const summary = {
    child: {
      id: child.id,
      name: child.name,
      age: child.age,
      sex: child.sex,
      avatar: child.avatar,
      points: child.points,
      centre_id: child.centre_id,
    },
    quizzes: { count: quizAgg.rows[0].count, avg_percent: quizAgg.rows[0].avg_percent, recent: recent.rows },
    habits: {
      last7: last7.rows,
      today: todayRows.rows,
      completion_rate: completionRate,
      by_type_7d: typeCountMap,
    },
    badges: badges.rows,
    progress: progress.rows,
    activities: activities.rows,
  };
  summary.suggestions = buildSuggestions(summary);
  const grpRows = await query(
    `SELECT date, habit_type FROM habits WHERE child_id = $1 AND completed AND date > $2::date - 7`,
    [id, today]
  );
  const groupOf = Object.fromEntries(HABIT_TYPES.filter((h) => h.group).map((h) => [h.type, h.group]));
  const days = last7.rows.map((r) => ({
    date: r.date,
    groups: [...new Set(grpRows.rows.filter((x) => x.date === r.date && groupOf[x.habit_type]).map((x) => groupOf[x.habit_type]))],
  }));
  summary.nutrition_alert = buildNutritionAlert(child.name, days);
  return summary;
}

/** Simple, rule-based "reinforcement suggestions" derived from the child's learning data. */
function buildSuggestions(s) {
  const out = [];
  const name = s.child.name;
  if (s.quizzes.count === 0) {
    out.push(`Encourage ${name} to start with the first lesson and quiz — it only takes a few minutes.`);
  }
  const weakest = [...s.progress].sort((a, b) => a.mastery_level - b.mastery_level)[0];
  if (weakest && weakest.mastery_level < 70) {
    out.push(`Revisit "${weakest.topic}" together with ${name} — a replay of the lesson and quiz will help it stick.`);
  }
  const lowHabits = HABIT_TYPES.filter((h) => (s.habits.by_type_7d[h.type] || 0) < 3);
  for (const h of lowHabits.slice(0, 2)) {
    out.push(`${h.emoji} "${h.label}" was logged less than 3 days this week — try a fun reminder at home.`);
  }
  if (!out.length) out.push(`${name} is doing great! Keep celebrating small wins and trying new local foods together.`);
  return out.slice(0, 4);
}
