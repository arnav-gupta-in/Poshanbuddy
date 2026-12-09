// Child dashboard: Learn / Play / My Progress + daily habit tracker (the "Practice" step).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { BadgePopup, ErrorBox, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

const TILES = [
  { to: 'learn', emoji: '📖', title: 'Learn', sub: 'Discover healthy foods', bg: 'bg-sky-400' },
  { to: 'play', emoji: '🎮', title: 'Play', sub: 'Games & stories', bg: 'bg-berry-400' },
  { to: 'progress', emoji: '🌟', title: 'My Progress', sub: 'See how I am growing', bg: 'bg-leaf-400' },
  { to: 'badges', emoji: '🏅', title: 'My Badges', sub: 'Shiny rewards', bg: 'bg-mango-400' },
];

export function ChildHome() {
  const { child, setPoints } = useChild();
  const { data, loading, error, reload } = useFetch(`/habits/${child.id}`);
  const assigned = useFetch(`/children/${child.id}/assignments`);
  const [status, setStatus] = useState(null); // optimistic override of today's status
  const [newBadges, setNewBadges] = useState([]);
  const [habitError, setHabitError] = useState('');

  const today = status || data?.today_status || [];

  async function toggle(h) {
    setHabitError('');
    const base = status || data.today_status;
    setStatus(base.map((x) => (x.type === h.type ? { ...x, completed: !x.completed } : x))); // optimistic
    try {
      const res = await api.post('/habits', { child_id: child.id, habit_type: h.type, completed: !h.completed });
      if (res.points_awarded) setPoints(res.total_points);
      if (res.new_badges?.length) setNewBadges(res.new_badges);
      reload().then(() => setStatus(null));
    } catch (e) {
      setStatus(base);
      setHabitError(e.message);
    }
  }

  const pending = (assigned.data?.assignments || []).filter((a) => !a.done);
  const doneCount = today.filter((h) => h.completed).length;

  return (
    <div>
      <BadgePopup badges={newBadges} onClose={() => setNewBadges([])} />
      {pending.length > 0 && (
        <Link to="learn" className="mb-4 flex items-center gap-3 rounded-3xl bg-white p-4 shadow-md hover:shadow-lg animate-pop">
          <span className="text-4xl animate-wiggle">📌</span>
          <span className="text-lg font-extrabold text-ink-900">Your teacher gave you {pending.length} lesson{pending.length > 1 ? 's' : ''} to do!</span>
        </Link>
      )}
      <div className="grid grid-cols-2 gap-4">
        {TILES.map((t, i) => (
          <Link key={t.to} to={t.to} className={`${t.bg} animate-pop rounded-[2rem] p-5 text-center shadow-[0_8px_0_rgba(0,0,0,.14)] transition hover:-translate-y-1 active:translate-y-1 active:shadow-none`} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="text-6xl sm:text-7xl">{t.emoji}</div>
            <div className="mt-1 text-2xl font-extrabold text-white drop-shadow sm:text-3xl">{t.title}</div>
            <div className="text-sm font-semibold text-white/90">{t.sub}</div>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-[2rem] bg-white p-5 shadow-md">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">Today I did… 🌞</h2>
          {data && <span className="rounded-full bg-leaf-100 px-3 py-1 font-bold text-leaf-700">{doneCount}/{today.length}</span>}
        </div>
        {loading && !data ? <Spinner kid label="Loading…" /> : error ? <ErrorBox kid message={error} onRetry={reload} /> : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {today.map((h) => (
                <button key={h.type} onClick={() => toggle(h)} aria-pressed={h.completed}
                  className={`flex items-center gap-3 rounded-2xl border-4 px-4 py-3 text-left text-xl font-bold transition active:scale-95 ${h.completed ? 'border-leaf-400 bg-leaf-50 text-leaf-800' : 'border-ink-100 bg-white text-ink-700 hover:border-mango-300'}`}>
                  <span className="text-4xl">{h.emoji}</span>
                  <span className="flex-1">{h.label}</span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xl ${h.completed ? 'bg-leaf-500 text-white animate-pop' : 'bg-ink-100 text-transparent'}`}>✓</span>
                </button>
              ))}
            </div>
            {data?.streak > 0 && <p className="mt-3 text-center text-lg font-bold text-mango-700">🔥 {data.streak}-day streak! Keep it going!</p>}
            {habitError && <p className="mt-3 text-center text-berry-600">{habitError}</p>}
          </>
        )}
      </section>
    </div>
  );
}

const GAMES = [
  { to: 'food-game', emoji: '🔍', title: 'Food Detective', sub: 'Can you name the food?', bg: 'bg-mango-400' },
  { to: 'plate', emoji: '🍽️', title: 'Build a Healthy Plate', sub: 'Pick foods for your plate', bg: 'bg-leaf-400' },
  { to: 'story', emoji: '📖', title: 'Story Time', sub: 'Choose what happens next', bg: 'bg-berry-400' },
];

export function ChildPlay() {
  const { base } = useChild();
  return (
    <div>
      <BackLink to={base} />
      <h1 className="mb-4 text-4xl font-extrabold">Let's play! 🎮</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {GAMES.map((g, i) => (
          <Link key={g.to} to={g.to} className={`${g.bg} animate-pop rounded-[2rem] p-6 text-center shadow-[0_8px_0_rgba(0,0,0,.14)] transition hover:-translate-y-1`} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="text-7xl">{g.emoji}</div>
            <div className="mt-2 text-2xl font-extrabold leading-tight text-white drop-shadow">{g.title}</div>
            <div className="text-sm font-semibold text-white/90">{g.sub}</div>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-center text-ink-500">Want a quiz? Pick a lesson in <Link to={`${base}/learn`} className="font-bold underline">Learn</Link>.</p>
    </div>
  );
}
