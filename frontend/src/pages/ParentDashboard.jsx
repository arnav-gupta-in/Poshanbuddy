// Parent dashboard: LIVE data from GET /api/parent/:id/progress.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AiTutor from '../components/AiTutor.jsx';
import ChildForm from '../components/ChildForm.jsx';
import { NutritionAlertCard, NutritionAlertModal, rememberDismissed, wasDismissed } from '../components/NutritionAlert.jsx';
import { Bar, Card, EmptyState, ErrorBox, SectionTitle, Spinner, Stat, Tabs, masteryColor } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { fmtDate, fmtDay } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

const CHART_H = 120;

export default function ParentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/parent/${user.id}/progress`);
  const [tab, setTab] = useState('overview');
  const [sel, setSel] = useState(null);
  const [adding, setAdding] = useState(false);
  const [popup, setPopup] = useState(null); // child id whose nutrition pop-up is open
  const [queue, setQueue] = useState([]);

  // On load, queue a pop-up for every child with an alert that has not been dismissed today.
  useEffect(() => {
    if (!data) return;
    const q = data.children.filter((k) => k.nutrition_alert?.has_alert && !wasDismissed(k.child.id)).map((k) => k.child.id);
    setQueue(q);
    setPopup(q[0] ?? null);
  }, [data]);

  const closePopup = () => {
    if (popup != null) rememberDismissed(popup);
    const rest = queue.filter((id) => id !== popup);
    setQueue(rest);
    setPopup(rest[0] ?? null);
  };

  if (loading) return <Spinner label="Loading your children's progress…" />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const kids = data.children;
  const s = kids.find((k) => k.child.id === sel) || kids[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Hello, {user.name.split(' ')[0]} 👋</h1>
          <p className="text-ink-500">Here's how your {kids.length > 1 ? 'children are' : 'child is'} learning healthy habits.</p>
        </div>
        <div className="flex gap-2">
        {kids.some((k) => k.nutrition_alert?.has_alert) && (
          <button className="btn-secondary" aria-label="Show nutrition reminders" onClick={() => setPopup((kids.find((k) => k.nutrition_alert?.has_alert) || {}).child?.id ?? null)}>
            🔔 <span className="ml-1 rounded-full bg-berry-500 px-2 text-xs text-white">{kids.filter((k) => k.nutrition_alert?.has_alert).length}</span>
          </button>
        )}
        <button className="btn-secondary" onClick={() => setAdding((a) => !a)}>{adding ? 'Close' : '➕ Add my child'}</button>
        </div>
      </div>

      {popup != null && kids.find((k) => k.child.id === popup) && (
        <NutritionAlertModal s={kids.find((k) => k.child.id === popup)} onClose={closePopup} />
      )}

      {adding && (
        <Card className="animate-fadeUp">
          <SectionTitle>Add your child</SectionTitle>
          <ChildForm mode="parent" onSaved={(c) => { setAdding(false); setSel(c.id); reload(); }} onCancel={() => setAdding(false)} />
        </Card>
      )}

      {kids.length === 0 ? (
        <Card><EmptyState icon="👶" title="No children linked yet">Tap “Add my child” above, or ask your Anganwadi worker to link your account using your phone/email.</EmptyState></Card>
      ) : (
        <>
          {kids.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {kids.map((k) => (
                <button key={k.child.id} onClick={() => setSel(k.child.id)} aria-pressed={s.child.id === k.child.id}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2 font-semibold transition ${s.child.id === k.child.id ? 'border-leaf-500 bg-leaf-500 text-white shadow' : 'border-ink-100 bg-white text-ink-700 hover:bg-leaf-50'}`}>
                  <span className="text-xl">{k.child.avatar}</span>{k.child.name}
                </button>
              ))}
            </div>
          )}

          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: '📊 Progress' }, { id: 'recipes', label: '🍲 Recipes & tips' }, { id: 'ai', label: '🤖 Ask AI Tutor' }]} />

          {tab === 'overview' && <Overview s={s} tips={data.tips} />}
          {tab === 'recipes' && <RecipesTab tips={data.tips} />}
          {tab === 'ai' && <AiTutor childId={s.child.id} defaultLanguage={user.language} />}
        </>
      )}
    </div>
  );
}

function Overview({ s }) {
  const { child, quizzes, habits, badges, progress, suggestions } = s;
  const maxHabit = 8;
  return (
    <div className="space-y-5 animate-fadeUp">
      <NutritionAlertCard s={s} />
      <Card className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-leaf-50 to-mango-50">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-4xl shadow">{child.avatar}</span>
          <div>
            <p className="text-xl font-extrabold">{child.name}</p>
            <p className="text-sm text-ink-500">{child.age} years old • Level {Math.floor(child.points / 100) + 1} Explorer</p>
          </div>
        </div>
        <Link to={`/child/${child.id}`} className="btn-primary">🎮 Play with {child.name}</Link>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="⭐" label="Learning points" value={child.points} />
        <Stat icon="🎯" label="Quizzes done" value={quizzes.count} hint={quizzes.count ? `Average ${quizzes.avg_percent}%` : 'Not started yet'} />
        <Stat icon="🧼" label="Habits this week" value={`${habits.completion_rate}%`} hint="of daily healthy habits" />
        <Stat icon="🏅" label="Badges earned" value={badges.length} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle>Healthy habits — last 7 days</SectionTitle>
          <div className="flex items-end justify-between gap-2">
            {habits.last7.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-semibold text-ink-500">{d.completed}</span>
                {/* explicit pixel height: percentage heights don't resolve inside flex columns */}
                <div className="flex w-full items-end rounded-lg bg-ink-100" style={{ height: CHART_H }}>
                  <div className="w-full rounded-lg bg-leaf-400 transition-all duration-700" style={{ height: Math.round((d.completed / maxHabit) * CHART_H) }} />
                </div>
                <span className="text-xs text-ink-500">{fmtDay(d.date)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-500">Habits ticked per day (out of {maxHabit}).</p>
        </Card>

        <Card>
          <SectionTitle>Topic mastery</SectionTitle>
          {progress.length === 0 ? <EmptyState title="No learning yet">Mastery appears after the first quiz or game.</EmptyState> : (
            <ul className="space-y-3">
              {progress.map((p) => (
                <li key={p.topic}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{p.topic}</span><span className="text-ink-500">{p.mastery_level}%</span></div>
                  <Bar value={p.mastery_level} color={masteryColor(p.mastery_level)} label={p.topic} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle>💡 Reinforcement suggestions</SectionTitle>
          <ul className="space-y-2">{suggestions.map((t) => <li key={t} className="rounded-xl bg-mango-50 px-3 py-2 text-sm text-ink-700">{t}</li>)}</ul>
        </Card>
        <Card>
          <SectionTitle>Recent quizzes</SectionTitle>
          {quizzes.recent.length === 0 ? <EmptyState title="No quizzes yet" /> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink-500"><th className="pb-1 font-semibold">Lesson</th><th className="pb-1 font-semibold">Score</th><th className="pb-1 text-right font-semibold">Date</th></tr></thead>
              <tbody>{quizzes.recent.map((q) => (
                <tr key={q.id} className="border-t border-ink-100"><td className="py-2">{q.title}</td><td className="py-2 font-bold">{q.score}/{q.total}</td><td className="py-2 text-right text-ink-500">{fmtDate(q.date)}</td></tr>
              ))}</tbody>
            </table>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle>Badges</SectionTitle>
        {badges.length === 0 ? <EmptyState icon="🏅" title="No badges yet">They are earned automatically through quizzes, games and habits.</EmptyState> : (
          <div className="flex flex-wrap gap-3">
            {badges.map((b) => (
              <div key={b.id} className="flex items-center gap-2 rounded-xl bg-leaf-50 px-3 py-2" title={b.description}>
                <span className="text-2xl">{b.icon}</span><span className="text-sm font-semibold">{b.name}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function RecipesTab({ tips }) {
  const { data, loading, error, reload } = useFetch('/recipes?language=en');
  const [open, setOpen] = useState(null);
  return (
    <div className="space-y-5 animate-fadeUp">
      <Card>
        <SectionTitle>Nutrition tips</SectionTitle>
        <ul className="grid gap-2 sm:grid-cols-2">{tips.map((t) => <li key={t} className="rounded-xl bg-leaf-50 px-3 py-2 text-sm text-ink-700">🌱 {t}</li>)}</ul>
      </Card>
      <div>
        <SectionTitle right={<Link to="/library" className="text-sm font-semibold text-leaf-700 underline">All recipes & local foods →</Link>}>Recipe cards</SectionTitle>
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.recipes.slice(0, 6).map((r) => <RecipeCard key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export function RecipeCard({ r, open, onToggle }) {
  return (
    <div className="card overflow-hidden transition hover:shadow-md">
      <button onClick={onToggle} className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={open}>
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mango-100 text-3xl">{r.emoji}</span>
        <span className="flex-1"><span className="block font-bold leading-tight" lang={r.language}>{r.name}</span><span className="text-xs text-ink-500">⏱ {r.prep_minutes} min</span></span>
        <span className="text-ink-500">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-ink-100 p-4 text-sm animate-fadeUp" lang={r.language}>
          <div><p className="mb-1 font-bold text-ink-700">Ingredients</p><ul className="list-inside list-disc text-ink-700">{r.ingredients.map((i) => <li key={i}>{i}</li>)}</ul></div>
          <div><p className="mb-1 font-bold text-ink-700">Steps</p><p className="whitespace-pre-line text-ink-700">{r.instructions}</p></div>
        </div>
      )}
    </div>
  );
}
