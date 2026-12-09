// Anganwadi Worker dashboard: manage children, assign lessons, class analytics, voice-enabled AI tutor. All data is live.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AiTutor from '../components/AiTutor.jsx';
import ChildForm from '../components/ChildForm.jsx';
import { Bar, Card, EmptyState, ErrorBox, Field, InlineError, SectionTitle, Spinner, Stat, Tabs, masteryColor } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { fmtDate, fmtDay } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

const CHART_H = 130;

export default function WorkerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [centreId, setCentreId] = useState(user.centre_id);
  const admin = user.role === 'admin';
  const centres = useFetch(admin ? '/centres' : null);

  if (admin && !centreId) {
    return (
      <Card className="mx-auto max-w-md">
        <SectionTitle>Choose a centre to view</SectionTitle>
        {centres.loading ? <Spinner /> : centres.error ? <ErrorBox message={centres.error} onRetry={centres.reload} /> : (
          <ul className="space-y-2">{centres.data.centres.map((c) => <li key={c.id}><button className="btn-secondary w-full" onClick={() => setCentreId(c.id)}>{c.centre_name}</button></li>)}</ul>
        )}
      </Card>
    );
  }
  if (!centreId) return <Card><EmptyState icon="🏫" title="Your account isn't linked to a centre">Please contact your administrator.</EmptyState></Card>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Anganwadi dashboard 🏫</h1>
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'overview', label: '📊 Class analytics' },
        { id: 'children', label: '🧒 Children' },
        { id: 'assign', label: '📌 Assign lessons' },
        { id: 'ai', label: '🤖 Ask AI Tutor' },
      ]} />
      {tab === 'overview' && <Analytics centreId={centreId} />}
      {tab === 'children' && <Children centreId={centreId} />}
      {tab === 'assign' && <Assign centreId={centreId} />}
      {tab === 'ai' && (
        <div className="space-y-3">
          <p className="rounded-xl bg-leaf-50 px-4 py-3 text-sm text-leaf-900">🎤 <b>Prefer speaking?</b> Choose your language, tap the microphone and say your question. Tap <b>🔊 Read aloud</b> under any answer to hear it.</p>
          <AiTutor defaultLanguage={user.language} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
function Analytics({ centreId }) {
  const { data: a, loading, error, reload } = useFetch(`/worker/${centreId}/analytics`);
  if (loading) return <Spinner label="Crunching class numbers…" />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const maxDay = Math.max(1, ...a.daily_activity.map((d) => d.quizzes + d.games + d.habits));
  return (
    <div className="space-y-5 animate-fadeUp">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="🧒" label="Children" value={a.total_children} />
        <Stat icon="🙋" label="Active this week" value={`${a.participation_rate}%`} hint={`${a.active_last_7_days} of ${a.total_children} children`} />
        <Stat icon="🎯" label="Quizzes taken" value={a.quizzes_taken} hint={`Class average ${a.avg_quiz_percent}%`} />
        <Stat icon="🧼" label="Habit completion" value={`${a.habit_completion_rate}%`} hint="last 7 days" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle>Class activity — last 7 days</SectionTitle>
          <div className="flex items-end justify-between gap-2">
            {a.daily_activity.map((d) => {
              const total = d.quizzes + d.games + d.habits;
              const px = (n) => Math.round((n / maxDay) * CHART_H); // explicit px heights (percent heights don't resolve in flex columns)
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${d.quizzes} quizzes, ${d.games} games, ${d.habits} habits`}>
                  <span className="text-xs font-semibold text-ink-500">{total}</span>
                  <div className="flex w-full flex-col-reverse overflow-hidden rounded-lg bg-ink-100" style={{ height: CHART_H }}>
                    <div className="bg-leaf-400" style={{ height: px(d.habits) }} />
                    <div className="bg-sky-400" style={{ height: px(d.games) }} />
                    <div className="bg-mango-400" style={{ height: px(d.quizzes) }} />
                  </div>
                  <span className="text-xs text-ink-500">{fmtDay(d.date)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-ink-500"><span>🟧 Quizzes</span><span>🟦 Games</span><span>🟩 Habits</span></div>
        </Card>

        <Card>
          <SectionTitle>Average topic mastery</SectionTitle>
          {a.topic_mastery.length === 0 ? <EmptyState title="No data yet" /> : (
            <ul className="space-y-3">{a.topic_mastery.map((t) => (
              <li key={t.topic}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{t.topic}</span><span className="text-ink-500">{t.avg_mastery}% • {t.children} children</span></div>
                <Bar value={t.avg_mastery} color={masteryColor(t.avg_mastery)} label={t.topic} />
              </li>
            ))}</ul>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle>Recent quiz results</SectionTitle>
        {a.recent_results.length === 0 ? <EmptyState title="No quiz results yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink-500"><th className="pb-2 font-semibold">Child</th><th className="pb-2 font-semibold">Lesson</th><th className="pb-2 font-semibold">Score</th><th className="pb-2 text-right font-semibold">Date</th></tr></thead>
              <tbody>{a.recent_results.map((r) => (
                <tr key={r.id} className="border-t border-ink-100">
                  <td className="py-2"><span className="mr-1">{r.avatar}</span>{r.child_name}</td><td className="py-2">{r.title}</td>
                  <td className="py-2"><span className={`rounded-full px-2 py-0.5 font-bold ${r.score === r.total ? 'bg-leaf-100 text-leaf-800' : r.score / r.total >= 0.5 ? 'bg-sky-400/20 text-ink-700' : 'bg-mango-100 text-mango-700'}`}>{r.score}/{r.total}</span></td>
                  <td className="py-2 text-right text-ink-500">{fmtDate(r.date)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-ink-500">PoshanBuddy shows learning points and badges only — no health or body measurements, and no public rankings.</p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
function Children({ centreId }) {
  const { data, loading, error, reload } = useFetch(`/worker/${centreId}/children`);
  const [form, setForm] = useState(null); // null | 'new' | child
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <div className="space-y-5 animate-fadeUp">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-ink-700">{data.centre?.centre_name} • {data.children.length} children</p>
        <button className="btn-primary" onClick={() => setForm(form === 'new' ? null : 'new')}>➕ Register a child</button>
      </div>
      {form && (
        <Card className="animate-fadeUp">
          <SectionTitle>{form === 'new' ? 'Register a new child' : `Edit ${form.name}`}</SectionTitle>
          <ChildForm mode="worker" initial={form === 'new' ? undefined : form} onSaved={() => { setForm(null); reload(); }} onCancel={() => setForm(null)} />
        </Card>
      )}
      <Card className="!p-0 overflow-hidden">
        {data.children.length === 0 ? <EmptyState icon="🧒" title="No children registered yet">Use “Register a child” to add the first one.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-100/60 text-left text-ink-500"><tr><th className="px-4 py-3 font-semibold">Child</th><th className="px-2 py-3 font-semibold">Age</th><th className="px-2 py-3 font-semibold">Parent</th><th className="px-2 py-3 font-semibold">⭐ Points</th><th className="px-2 py-3 font-semibold">Quizzes</th><th className="px-2 py-3 font-semibold">Badges</th><th className="px-2 py-3 font-semibold">Last active</th><th className="px-4 py-3" /></tr></thead>
              <tbody>{data.children.map((c) => (
                <tr key={c.id} className="border-t border-ink-100 hover:bg-leaf-50/40">
                  <td className="px-4 py-3 font-semibold"><span className="mr-2 text-xl">{c.avatar}</span>{c.name}{c.username && <span className="ml-2 text-xs font-normal text-ink-500">@{c.username}</span>}</td>
                  <td className="px-2 py-3">{c.age}</td>
                  <td className="px-2 py-3 text-ink-500">{c.parent_name || '—'}</td>
                  <td className="px-2 py-3 font-bold">{c.points}</td>
                  <td className="px-2 py-3">{c.quizzes_taken}</td>
                  <td className="px-2 py-3">{c.badges}</td>
                  <td className="px-2 py-3 text-ink-500">{c.last_active ? fmtDate(c.last_active) : 'Not yet'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button className="btn-secondary !px-3 !py-1 text-xs" onClick={() => setForm(c)}>Edit</button>{' '}
                    <Link className="btn-primary !px-3 !py-1 text-xs" to={`/child/${c.id}`}>Open child mode</Link>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
function Assign({ centreId }) {
  const asg = useFetch(`/worker/${centreId}/assignments`);
  const lessons = useFetch('/lessons');
  const kids = useFetch(`/worker/${centreId}/children`);
  const [lessonId, setLessonId] = useState('');
  const [childId, setChildId] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (asg.loading || lessons.loading || kids.loading) return <Spinner />;
  const loadErr = asg.error || lessons.error || kids.error;
  if (loadErr) return <ErrorBox message={loadErr} onRetry={() => { asg.reload(); lessons.reload(); kids.reload(); }} />;

  async function assign(e) {
    e.preventDefault();
    setErr('');
    if (!lessonId) return setErr('Please choose a lesson.');
    setBusy(true);
    try {
      await api.post(`/worker/${centreId}/assignments`, { lesson_id: Number(lessonId), child_id: childId ? Number(childId) : null });
      setLessonId(''); setChildId('');
      asg.reload();
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  async function remove(id) {
    try { await api.del(`/worker/${centreId}/assignments/${id}`); asg.reload(); } catch (e2) { setErr(e2.message); }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-5 animate-fadeUp">
      <Card className="lg:col-span-2">
        <SectionTitle>Assign a lesson</SectionTitle>
        <form onSubmit={assign} className="space-y-4">
          <Field label="Lesson">
            <select className="input" value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
              <option value="">Choose a lesson…</option>
              {lessons.data.lessons.map((l) => <option key={l.id} value={l.id}>{l.emoji} {l.title}</option>)}
            </select>
          </Field>
          <Field label="Assign to">
            <select className="input" value={childId} onChange={(e) => setChildId(e.target.value)}>
              <option value="">Whole class</option>
              {kids.data.children.map((c) => <option key={c.id} value={c.id}>{c.avatar} {c.name}</option>)}
            </select>
          </Field>
          <InlineError message={err} />
          <button className="btn-primary" disabled={busy}>{busy ? 'Assigning…' : 'Assign lesson'}</button>
        </form>
        <p className="mt-3 text-xs text-ink-500">Assigned lessons appear with a 📌 badge on the child's Learn screen.</p>
      </Card>
      <Card className="lg:col-span-3">
        <SectionTitle>Current assignments</SectionTitle>
        {asg.data.assignments.length === 0 ? <EmptyState icon="📌" title="Nothing assigned yet" /> : (
          <ul className="space-y-3">
            {asg.data.assignments.map((a) => (
              <li key={a.id} className="rounded-xl border border-ink-100 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="font-semibold">{a.emoji} {a.title}</p><p className="text-xs text-ink-500">For {a.child_name || 'whole class'} • assigned {fmtDate(a.created_at)}</p></div>
                  <button className="btn-danger !px-3 !py-1 text-xs" onClick={() => remove(a.id)}>Remove</button>
                </div>
                <div className="mt-2 flex items-center gap-3"><div className="flex-1"><Bar value={a.completed} max={Math.max(a.target, 1)} label="Completion" /></div><span className="text-xs font-semibold text-ink-700">{a.completed}/{a.target} done</span></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
