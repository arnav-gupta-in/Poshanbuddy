// Badge engine: after any learning event, check every badge's JSON criteria and award what's newly earned.
//
// Supported criteria shapes (stored in badges.criteria):
//   {"type":"quiz_count","value":5}                      - completed N quizzes
//   {"type":"perfect_quiz","value":1}                    - N perfect-score quizzes
//   {"type":"habit_count","value":7}                     - logged N healthy habits
//   {"type":"activity_count","activity":"plate","value":1} - played a game N times
//   {"type":"points","value":100}                        - reached N learning points
//   {"type":"topics_mastered","value":3}                 - N topics with mastery >= 80
// Add a new type by extending `meets()` below.

function meets(criteria, stats, activityCounts) {
  const v = Number(criteria.value) || 1;
  switch (criteria.type) {
    case 'quiz_count':
      return stats.quiz_count >= v;
    case 'perfect_quiz':
      return stats.perfect_quiz >= v;
    case 'habit_count':
      return stats.habit_count >= v;
    case 'activity_count':
      return (activityCounts[criteria.activity] || 0) >= v;
    case 'points':
      return stats.points >= v;
    case 'topics_mastered':
      return stats.topics_mastered >= v;
    default:
      return false;
  }
}

/**
 * Awards any newly-earned badges. Call inside the same transaction as the event.
 * @returns {Promise<Array>} newly awarded badge rows [{id,name,description,icon}]
 */
export async function evaluateBadges(client, childId) {
  const { rows: statRows } = await client.query(
    `SELECT
       (SELECT COUNT(*) FROM quiz_results WHERE child_id = $1)::int AS quiz_count,
       (SELECT COUNT(*) FROM quiz_results WHERE child_id = $1 AND total > 0 AND score = total)::int AS perfect_quiz,
       (SELECT COUNT(*) FROM habits WHERE child_id = $1 AND completed)::int AS habit_count,
       (SELECT points FROM children WHERE id = $1)::int AS points,
       (SELECT COUNT(*) FROM progress WHERE child_id = $1 AND mastery_level >= 80)::int AS topics_mastered`,
    [childId]
  );
  const stats = statRows[0];
  const { rows: acts } = await client.query(
    `SELECT activity_type, COUNT(*)::int AS n FROM activities WHERE child_id = $1 GROUP BY activity_type`,
    [childId]
  );
  const activityCounts = Object.fromEntries(acts.map((a) => [a.activity_type, a.n]));

  const { rows: candidates } = await client.query(
    `SELECT b.* FROM badges b
      WHERE NOT EXISTS (SELECT 1 FROM child_badges cb WHERE cb.child_id = $1 AND cb.badge_id = b.id)`,
    [childId]
  );

  const awarded = [];
  for (const b of candidates) {
    if (meets(b.criteria, stats, activityCounts)) {
      const { rowCount } = await client.query(
        `INSERT INTO child_badges (child_id, badge_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [childId, b.id]
      );
      if (rowCount) awarded.push({ id: b.id, name: b.name, description: b.description, icon: b.icon });
    }
  }
  return awarded;
}
