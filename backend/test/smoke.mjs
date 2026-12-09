// End-to-end API smoke test.  Usage: API=http://localhost:4000 node test/smoke.mjs   (DB must be seeded)
const API = process.env.API || 'http://localhost:4000';
let failures = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, json };
}
function check(name, cond, extra = '') {
  if (cond) console.log('  ✓', name);
  else { failures++; console.log('  ✗', name, extra); }
}
const login = async (identifier, password) => (await call('POST', '/api/auth/login', { body: { identifier, password } })).json;

console.log('Auth');
const bad = await call('POST', '/api/auth/login', { body: { identifier: 'parent@demo.in', password: 'nope' } });
check('wrong password -> 401', bad.status === 401);
const P = await login('parent@demo.in', 'Parent@123');
const W = await login('worker@demo.in', 'Worker@123');
const C = await login('aarav', '1234');
const A = await login('admin@poshanbuddy.in', 'Admin@123');
check('parent/worker/child/admin login', P.token && W.token && C.token && A.token && C.user.child_id);
const reg = await call('POST', '/api/auth/register', { body: { name: 'Test Parent', role: 'parent', identifier: `t${Date.now()}@x.in`, password: 'secret12' } });
check('register parent', reg.status === 201 && reg.json.token);
const regAdmin = await call('POST', '/api/auth/register', { body: { name: 'Eve', role: 'admin', identifier: `e${Date.now()}@x.in`, password: 'secret12' } });
check('admin self-register blocked', regAdmin.status === 403);

console.log('Authorization');
const childId = C.user.child_id;
const kids = await call('GET', '/api/children', { token: P.token });
check('parent sees only own 2 children', kids.json.children.length === 2, JSON.stringify(kids.json));
const wk = await call('GET', '/api/children', { token: W.token });
check('worker sees centre children (8)', wk.json.children.length === 8, String(wk.json.children?.length));
const other = (await call('GET', '/api/children', { token: A.token })).json.children.find((c) => c.name === 'Vihaan');
check('worker blocked from other centre child', (await call('GET', `/api/badges/${other.id}`, { token: W.token })).status === 403);
check('child blocked from sibling', (await call('GET', `/api/badges/${other.id}`, { token: C.token })).status === 403);
check('no token -> 401', (await call('GET', '/api/lessons')).status === 401);
check('child cannot use AI tutor', (await call('POST', '/api/ai/ask', { token: C.token, body: { question: 'fruit?' } })).status === 403);
check('parent cannot read other parent progress', (await call('GET', `/api/parent/${A.user.id}/progress`, { token: P.token })).status === 403);

console.log('Content');
const lessons = (await call('GET', '/api/lessons', { token: C.token })).json.lessons;
check('6 lessons', lessons.length === 6);
const foods = (await call('GET', '/api/food-items', { token: C.token })).json.food_items;
check('food items w/ local names', foods.length >= 25 && foods[0].local_names.hi);
check('recipes (hi)', (await call('GET', '/api/recipes?language=hi', { token: P.token })).json.recipes.length === 3);

console.log('Quiz (server-side scoring)');
const before = (await call('GET', `/api/children/${childId}`, { token: C.token })).json.child.points;
const quiz = (await call('GET', `/api/quiz/${lessons[0].id}`, { token: C.token })).json;
check('quiz hides answers', quiz.questions.length === 4 && !('correct_answer' in quiz.questions[0]));
const sub = await call('POST', '/api/quiz/submit', {
  token: C.token,
  body: { child_id: childId, lesson_id: lessons[0].id, answers: quiz.questions.map((q) => ({ question_id: q.id, answer: 'definitely wrong' })) },
});
check('all-wrong scores 0', sub.status === 201 && sub.json.score === 0, JSON.stringify(sub.json));
const after = (await call('GET', `/api/children/${childId}`, { token: C.token })).json.child.points;
check('points persisted (practice or first)', after >= before);
const prog = (await call('GET', `/api/parent/${P.user.id}/progress`, { token: P.token })).json;
const aarav = prog.children.find((c) => c.child.id === childId);
check('parent progress aggregates quiz/habits/badges', aarav && aarav.quizzes.count >= 1 && aarav.habits.last7.length === 7 && Array.isArray(aarav.badges) && aarav.suggestions.length > 0);

console.log('Activities');
const fg = await call('POST', '/api/activity', { token: C.token, body: { child_id: childId, activity_type: 'food_game', payload: { answers: [{ food_id: foods[0].id, picked_food_id: foods[0].id }, { food_id: foods[1].id, picked_food_id: foods[2].id }] } } });
check('food game scored 1/2', fg.status === 201 && fg.json.score === 1 && fg.json.total === 2, JSON.stringify(fg.json));
const pick = (g) => foods.find((f) => f.plate_group === g).id;
const plate = await call('POST', '/api/activity', { token: C.token, body: { child_id: childId, activity_type: 'plate', payload: { food_ids: ['grains', 'protein', 'vegetables', 'fruits', 'dairy'].map(pick) } } });
check('perfect plate = 5/5', plate.json.score === 5 && plate.json.feedback.missing.length === 0, JSON.stringify(plate.json));
const junk = await call('POST', '/api/activity', { token: C.token, body: { child_id: childId, activity_type: 'plate', payload: { food_ids: [pick('treats')] } } });
check('treats-only plate scores 0 + tips', junk.json.score === 0 && junk.json.feedback.tips.length >= 5);
const story = (await call('GET', '/api/stories', { token: C.token })).json.stories[0];
const sdata = (await call('GET', `/api/stories/${story.id}`, { token: C.token })).json.story;
const st = await call('POST', '/api/activity', { token: C.token, body: { child_id: childId, activity_type: 'story', payload: { story_id: story.id, path: [{ node: 'start', choice: 0 }, { node: 'water', choice: 0 }, { node: 'lunch', choice: 0 }] } } });
check('story 3/3 verified server-side', st.json.score === 3, JSON.stringify(st.json));
const fake = await call('POST', '/api/activity', { token: C.token, body: { child_id: childId, activity_type: 'story', payload: { story_id: story.id, path: [{ node: 'lunch', choice: 0 }] } } });
check('forged story path rejected', fake.status === 400);

console.log('Habits');
const hb = await call('POST', '/api/habits', { token: C.token, body: { child_id: childId, habit_type: 'drank_water', completed: true } });
check('habit logged', hb.status === 201 && hb.json.habit.completed === true);
const hb2 = await call('POST', '/api/habits', { token: C.token, body: { child_id: childId, habit_type: 'drank_water', completed: true } });
check('no double points for same habit/day', hb2.json.points_awarded === 0);
const hs = (await call('GET', `/api/habits/${childId}`, { token: C.token })).json;
check('habit status + streak', hs.today_status.find((h) => h.type === 'drank_water').completed && hs.streak >= 1);
check('invalid habit rejected', (await call('POST', '/api/habits', { token: C.token, body: { child_id: childId, habit_type: 'bogus' } })).status === 400);

console.log('Badges');
const bd = (await call('GET', `/api/badges/${childId}`, { token: C.token })).json;
check('badges list with earned flags', bd.badges.length === 10 && bd.earned_count >= 3, JSON.stringify(bd.earned_count));

console.log('Worker');
const cid = W.user.centre_id;
const an = (await call('GET', `/api/worker/${cid}/analytics`, { token: W.token })).json;
check('analytics', an.total_children === 8 && an.quizzes_taken > 0 && an.daily_activity.length === 7 && an.topic_mastery.length > 0, JSON.stringify(an).slice(0, 200));
const newKid = await call('POST', '/api/children', { token: W.token, body: { name: 'Tara', age: 4, sex: 'girl', username: `tara${Date.now() % 100000}`, pin: '4321', parent_identifier: 'parent@demo.in' } });
check('worker registers child (with parent link + login)', newKid.status === 201 && newKid.json.child.parent_id === P.user.id, JSON.stringify(newKid.json));
check('age validation', (await call('POST', '/api/children', { token: W.token, body: { name: 'Old', age: 9, sex: 'boy' } })).status === 400);
const upd = await call('PUT', `/api/children/${newKid.json.child.id}`, { token: W.token, body: { age: 5 } });
check('update child', upd.json.child.age === 5);
const asg = await call('POST', `/api/worker/${cid}/assignments`, { token: W.token, body: { lesson_id: lessons[3].id } });
check('assign lesson', asg.status === 201);
check('duplicate assignment -> 409', (await call('POST', `/api/worker/${cid}/assignments`, { token: W.token, body: { lesson_id: lessons[3].id } })).status === 409);
const mine = (await call('GET', `/api/children/${childId}/assignments`, { token: C.token })).json.assignments;
check('child sees assigned lessons', mine.some((a) => a.lesson_id === lessons[3].id));
check('worker cannot read another centre', (await call('GET', `/api/worker/${cid + 1}/analytics`, { token: W.token })).status === 403);

console.log('AI tutor (stub, multilingual)');
const en = (await call('POST', '/api/ai/ask', { token: W.token, body: { question: 'How do I get my child to eat vegetables?', language: 'en-IN' } })).json;
const hi = (await call('POST', '/api/ai/ask', { token: W.token, body: { question: 'बच्चे को सब्जी कैसे खिलाएँ?', language: 'hi-IN' } })).json;
const kn = (await call('POST', '/api/ai/ask', { token: P.token, body: { question: 'ನೀರು ಎಷ್ಟು ಕುಡಿಯಬೇಕು', language: 'kn-IN' } })).json;
check('en answer + disclaimer', en.topic === 'fruit_veg' && /educational/i.test(en.disclaimer));
check('hi answer matches language', /[ऀ-ॿ]/.test(hi.answer) && /[ऀ-ॿ]/.test(hi.disclaimer) && hi.language === 'hi');
check('kn answer matches language', /[ಀ-೿]/.test(kn.answer) && kn.topic === 'water');
for (const l of ['te-IN', 'ta-IN', 'mr-IN', 'bn-IN']) {
  const r = (await call('POST', '/api/ai/ask', { token: P.token, body: { question: 'hello', language: l } })).json;
  check(`${l} ok`, r.language === l.slice(0, 2) && r.disclaimer && r.answer);
}
check('empty question -> 400', (await call('POST', '/api/ai/ask', { token: P.token, body: { question: '', language: 'en-IN' } })).status === 400);

console.log('Admin');
const nl = await call('POST', '/api/lessons', { token: A.token, body: { title: 'Test Lesson', topic: 'Testing', emoji: '🧪', body: 'x' } });
check('admin creates lesson', nl.status === 201);
check('non-admin cannot', (await call('POST', '/api/lessons', { token: W.token, body: { title: 'Nope Lesson', topic: 'Testing' } })).status === 403);
const nq = await call('POST', `/api/lessons/${nl.json.lesson.id}/questions`, { token: A.token, body: { question_text: 'Is water wet?', options: ['Yes', 'No'], correct_answer: 'Yes' } });
check('admin adds question', nq.status === 201);

console.log(failures ? `\n${failures} FAILED` : '\nAll checks passed ✅');
process.exit(failures ? 1 : 0);
