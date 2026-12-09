import { BackLink, useChild } from '../components/Shells.jsx';
import { Bar, ErrorBox, Spinner, masteryColor } from '../components/ui.jsx';
import { fmtDate } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

export function ChildProgress() {
  const { child, base } = useChild();
  const { data, loading, error, reload } = useFetch(`/children/${child.id}/summary`);
  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;
  const s = data;
  const level = Math.floor(s.child.points / 100) + 1;
  const toNext = 100 - (s.child.points % 100);

  return (
    <div>
      <BackLink to={base} />
      <h1 className="mb-4 text-4xl font-extrabold">My progress 🌟</h1>

      <div className="rounded-[2rem] bg-white p-6 text-center shadow-lg animate-pop">
        <div className="text-7xl">{child.avatar}</div>
        <p className="mt-1 text-2xl font-extrabold">Level {level} Explorer</p>
        <p className="text-5xl font-extrabold text-mango-600">⭐ {s.child.points}</p>
        <div className="mx-auto mt-3 max-w-sm"><Bar value={100 - toNext} color="bg-mango-400" height="h-4" label="Progress to next level" /></div>
        <p className="mt-1 text-sm font-semibold text-ink-500">{toNext} more points to Level {level + 1}!</p>
      </div>

      <section className="mt-5 rounded-[2rem] bg-white p-6 shadow-md">
        <h2 className="mb-3 text-2xl font-extrabold">What I know 🧠</h2>
        {s.progress.length === 0 ? <p className="text-lg text-ink-500">Play a game or take a quiz to start growing your knowledge!</p> : (
          <ul className="space-y-3">
            {s.progress.map((p) => (
              <li key={p.topic}>
                <div className="flex justify-between text-lg font-bold"><span>{p.topic}</span><span>{p.mastery_level}%</span></div>
                <Bar value={p.mastery_level} color={masteryColor(p.mastery_level)} height="h-4" label={p.topic} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 rounded-[2rem] bg-white p-6 shadow-md">
        <h2 className="mb-3 text-2xl font-extrabold">My quizzes 🎯</h2>
        {s.quizzes.recent.length === 0 ? <p className="text-lg text-ink-500">No quizzes yet — try one in Learn!</p> : (
          <ul className="divide-y divide-ink-100">
            {s.quizzes.recent.map((q) => (
              <li key={q.id} className="flex items-center justify-between py-2 text-lg">
                <span className="font-bold">{q.title}<span className="block text-sm font-semibold text-ink-500">{fmtDate(q.date)}</span></span>
                <span className="font-extrabold text-leaf-700">{q.score}/{q.total} {'⭐'.repeat(Math.round((q.score / q.total) * 3))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ChildBadges() {
  const { child, base } = useChild();
  const { data, loading, error, reload } = useFetch(`/badges/${child.id}`);
  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;
  return (
    <div>
      <BackLink to={base} />
      <h1 className="text-4xl font-extrabold">My badges 🏅</h1>
      <p className="mb-4 text-lg font-semibold text-ink-500">You have {data.earned_count} of {data.badges.length}!</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {data.badges.map((b, i) => (
          <div key={b.id} className={`animate-pop rounded-[1.75rem] p-4 text-center shadow-md ${b.earned ? 'bg-white' : 'bg-white/50'}`} style={{ animationDelay: `${i * 50}ms` }}>
            <div className={`text-6xl ${b.earned ? 'animate-float' : 'grayscale opacity-40'}`}>{b.earned ? b.icon : '🔒'}</div>
            <div className="mt-1 text-xl font-extrabold leading-tight">{b.name}</div>
            <div className="text-sm font-semibold text-ink-500">{b.description}</div>
            {b.earned && <div className="mt-1 text-xs font-bold text-leaf-600">Earned {fmtDate(b.earned_at)}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
