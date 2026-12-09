// Nutrition reminders for parents. EDUCATIONAL ONLY: based purely on which food groups were logged
// (meal ticks), never on weight/height or any health metric, and never a diagnosis.
import { config } from '../config.js';
import { HABIT_TYPES } from '../data/habits.js';

export const DISCLAIMER =
  'This is a friendly learning reminder based on the meals ticked in the app. It is not medical advice or a health check. ' +
  'If you are worried about your child, please talk to your Anganwadi worker or a doctor.';

const GROUPS = HABIT_TYPES.filter((h) => h.group); // grains, protein, dairy, fruits, vegetables
const GROUP_INFO = {
  grains: { label: 'Grains (roti, rice, ragi, millets)', add: 'a small roti, rice or ragi porridge', portion: 'one extra small katori of rice / one extra roti' },
  protein: { label: 'Protein (dal, egg, pulses, sprouts)', add: 'dal, an egg or sprouts', portion: 'an extra spoon or two of dal / an extra egg or a handful of sprouts' },
  dairy: { label: 'Milk or curd', add: 'a glass of milk or a bowl of curd', portion: 'a little more milk or curd (about half a glass extra)' },
  fruits: { label: 'Fruit', add: 'a seasonal fruit such as banana, guava or papaya', portion: 'one extra small fruit or a few more slices' },
  vegetables: { label: 'Vegetables', add: 'a vegetable such as spinach, carrot or pumpkin', portion: 'an extra spoon of cooked vegetables (hide them in dal or paratha)' },
};
const EVENING_HOUR = 16; // before 4 pm we only nudge; after, today's gaps are flagged
const MIN_GROUPS_OK = 4; // of 5 food groups per day is "enough" for a reminder

export function localHour(now = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: config.appTz }).format(now));
}

/**
 * @param {string} name child name
 * @param {Array<{date:string, groups:string[]}>} days last 7 days oldest->newest (today last)
 * @param {number} hour current local hour (0-23)
 */
export function buildNutritionAlert(name, days, hour = localHour()) {
  const today = days[days.length - 1] || { groups: [] };
  const past = days.slice(0, -1); // completed days
  const loggedPast = past.filter((d) => d.groups.length > 0);
  const lowDays = past.filter((d) => d.groups.length < MIN_GROUPS_OK && d.groups.length > 0).length
    + past.filter((d) => d.groups.length === 0).length;
  const persistentLow = past.length >= 3 && lowDays >= 3 && days.slice(-4, -1).every((d) => d.groups.length < MIN_GROUPS_OK);

  const daysSeen = Object.fromEntries(GROUPS.map((g) => [g.group, days.filter((d) => d.groups.includes(g.group)).length]));
  const missingToday = GROUPS.filter((g) => !today.groups.includes(g.group)).map((g) => g.group);
  const todayLow = today.groups.length < MIN_GROUPS_OK && hour >= EVENING_HOUR;

  const alerts = [];
  const recs = [];

  if (persistentLow) {
    // Skipped for several days in a row: suggest adding foods the child rarely has, and bigger portions of the ones they do.
    const weak = GROUPS.map((g) => g.group).sort((a, b) => daysSeen[a] - daysSeen[b]).filter((g) => daysSeen[g] < 5);
    for (const g of weak.slice(0, 3)) {
      if (daysSeen[g] <= 2) recs.push({ action: 'add', group: g, text: `Add ${GROUP_INFO[g].add} to ${name}'s meals — it was logged only ${daysSeen[g]} of the last 7 days.` });
      else recs.push({ action: 'increase', group: g, text: `Increase the portion of ${GROUP_INFO[g].label.toLowerCase()}: try ${GROUP_INFO[g].portion}.` });
    }
    alerts.push({
      level: 'high',
      title: `${name}'s meals have been light for a few days`,
      message: `Over the last few days fewer than ${MIN_GROUPS_OK} of 5 food groups were ticked each day, even with meals being logged. A small boost can help.`,
    });
  }

  if (todayLow) {
    for (const g of missingToday.slice(0, 3)) {
      if (!recs.some((r) => r.group === g)) recs.push({ action: 'add', group: g, text: `Add ${GROUP_INFO[g].add} at the next meal or snack.` });
    }
    if (today.groups.length > 0 && !persistentLow && today.groups.length <= 2) {
      const have = today.groups[0];
      recs.push({ action: 'increase', group: have, text: `Offer a slightly bigger portion of ${GROUP_INFO[have].label.toLowerCase()} at dinner: ${GROUP_INFO[have].portion}.` });
    }
    alerts.push({
      level: persistentLow ? 'high' : 'medium',
      title: `${name} may need more food groups today`,
      message: `Only ${today.groups.length} of 5 food groups ticked so far today. Still missing: ${missingToday.map((g) => GROUP_INFO[g].label.split(' (')[0].toLowerCase()).join(', ')}.`,
    });
  }

  if (!alerts.length) return { has_alert: false, level: 'none', alerts: [], recommendations: [], today_groups: today.groups, missing_today: missingToday, disclaimer: DISCLAIMER };
  const level = alerts.some((a) => a.level === 'high') ? 'high' : 'medium';
  return {
    has_alert: true,
    level,
    alerts,
    recommendations: recs.slice(0, 5),
    today_groups: today.groups,
    missing_today: missingToday,
    days_logged_7d: loggedPast.length + (today.groups.length ? 1 : 0),
    disclaimer: DISCLAIMER,
  };
}
