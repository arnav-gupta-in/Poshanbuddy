// Healthy daily habits a child can tick off. Purely behavioural / educational (no health metrics).
export const HABIT_TYPES = [
  { type: 'ate_grains', label: 'Ate roti / rice / millet', emoji: '🍚', group: 'grains' },
  { type: 'ate_protein', label: 'Ate dal / egg / pulses', emoji: '🥚', group: 'protein' },
  { type: 'drank_milk', label: 'Had milk / curd', emoji: '🥛', group: 'dairy' },
  { type: 'ate_fruit', label: 'Ate a fruit', emoji: '🍎', group: 'fruits' },
  { type: 'ate_vegetable', label: 'Ate vegetables', emoji: '🥕', group: 'vegetables' },
  { type: 'drank_water', label: 'Drank water', emoji: '💧' },
  { type: 'washed_hands', label: 'Washed hands', emoji: '🧼' },
  { type: 'no_junk', label: 'Skipped junk food', emoji: '🚫' },
];
export const HABIT_KEYS = HABIT_TYPES.map((h) => h.type);

export const NUTRITION_TIPS = [
  'Offer a "rainbow plate": try to include at least three colours of fruits and vegetables each day.',
  'Millets like ragi, bajra and jowar are local, affordable grains that make filling porridge and rotis.',
  'Pair dal or pulses with rice or roti — together they make a more complete meal.',
  'Keep a small water bottle within reach and sip water after play.',
  'Let children wash vegetables or pick the fruit — kids eat more of what they helped choose.',
  'Save sweets, chips and fried snacks for special moments; roasted chana, peanuts and murmura are tasty everyday snacks.',
];
