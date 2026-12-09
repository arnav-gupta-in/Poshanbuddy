// Mastery tracking: an exponentially-weighted average so recent results matter more
// but a single bad try doesn't wipe out earlier learning.
export async function updateMastery(client, childId, topic, percent) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  await client.query(
    `INSERT INTO progress (child_id, topic, mastery_level, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (child_id, topic) DO UPDATE
       SET mastery_level = ROUND(progress.mastery_level * 0.4 + EXCLUDED.mastery_level * 0.6)::int,
           updated_at = now()`,
    [childId, topic, p]
  );
}

export async function addPoints(client, childId, points) {
  if (!points) return;
  await client.query('UPDATE children SET points = points + $1 WHERE id = $2', [points, childId]);
}
