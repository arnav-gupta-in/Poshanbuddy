// Build-a-Healthy-Plate: tap foods to put them on the plate. The SERVER scores the plate (food-group coverage).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { BadgePopup, Confetti, ErrorBox, InlineError, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

const GROUPS = [
  { id: 'grains', label: 'Grains', emoji: '🌾', color: 'bg-mango-300' },
  { id: 'protein', label: 'Protein', emoji: '🫘', color: 'bg-berry-400' },
  { id: 'vegetables', label: 'Veggies', emoji: '🥕', color: 'bg-leaf-400' },
  { id: 'fruits', label: 'Fruits', emoji: '🍎', color: 'bg-sky-400' },
  { id: 'dairy', label: 'Milk', emoji: '🥛', color: 'bg-mango-200' },
  { id: 'treats', label: 'Treats', emoji: '🍬', color: 'bg-ink-300' },
];
const MAX_ON_PLATE = 6;

export default function PlateBuilder() {
  const { child, base, setPoints } = useChild();
  const { data, loading, error, reload } = useFetch('/food-items');
  const [group, setGroup] = useState('grains');
  const [plate, setPlate] = useState([]); // food ids
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [badgesShown, setBadgesShown] = useState(false);

  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;

  const foods = data.food_items;
  const byId = new Map(foods.map((f) => [f.id, f]));
  const toggle = (f) => {
    setErr('');
    setPlate((p) => (p.includes(f.id) ? p.filter((x) => x !== f.id) : p.length >= MAX_ON_PLATE ? (setErr(`Your plate is full! Tap a food on the plate to take it off.`), p) : [...p, f.id]));
  };

  async function check() {
    if (!plate.length) return setErr('Put some food on your plate first! 🍽️');
    setBusy(true);
    setErr('');
    try {
      const res = await api.post('/activity', { child_id: child.id, activity_type: 'plate', payload: { food_ids: plate } });
      setPoints(res.total_points);
      setResult(res);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  const reset = () => { setPlate([]); setResult(null); setBadgesShown(false); setErr(''); };

  if (result) {
    const fb = result.feedback;
    return (
      <div>
        {!badgesShown && <BadgePopup badges={result.new_badges} onClose={() => setBadgesShown(true)} />}
        <div className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-center shadow-lg animate-pop">
          {result.score === result.total && <Confetti />}
          <div className="mx-auto flex h-40 w-40 flex-wrap content-center items-center justify-center gap-1 rounded-full border-8 border-ink-100 bg-ink-100/50 p-3 text-4xl">
            {plate.map((id) => <span key={id}>{byId.get(id)?.emoji}</span>)}
          </div>
          <h1 className="mt-3 text-4xl font-extrabold">{result.score === result.total ? 'A perfect plate! 🌈' : `Your plate has ${result.score} of ${result.total} food groups`}</h1>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {GROUPS.filter((g) => g.id !== 'treats').map((g) => (
              <span key={g.id} className={`rounded-full px-3 py-1.5 text-lg font-bold ${fb.covered.includes(g.id) ? 'bg-leaf-100 text-leaf-800' : 'bg-ink-100 text-ink-500'}`}>{fb.covered.includes(g.id) ? '✅' : '⬜'} {g.emoji} {g.label}</span>
            ))}
          </div>
          <p className="mt-4 inline-block rounded-full bg-mango-300 px-5 py-2 text-xl font-extrabold">{result.points_awarded > 0 ? `+${result.points_awarded} ⭐ points` : 'Great practice!'}</p>
          {result.capped && <p className="mt-2 text-sm text-ink-500">Points are earned for the first 3 plays each day.</p>}
        </div>
        {fb.tips.length > 0 && (
          <ul className="mt-4 space-y-2">
            {fb.tips.map((t) => <li key={t} className="rounded-2xl bg-white p-4 text-xl font-bold text-ink-700 shadow-sm">💡 {t}</li>)}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-kid bg-leaf-500 text-white" onClick={reset}>🔁 Build another</button>
          <Link to={`${base}/play`} className="btn-kid bg-sky-400 text-white">🎮 More games</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackLink to={`${base}/play`} />
      <h1 className="mb-1 text-3xl font-extrabold sm:text-4xl">Build a healthy plate 🍽️</h1>
      <p className="mb-4 text-lg font-semibold text-ink-500">Tap foods to add them. A strong plate has grains, protein, veggies, fruit and milk!</p>

      <div className="rounded-[2rem] bg-white p-5 shadow-lg">
        <div className="mx-auto flex min-h-[11rem] max-w-md flex-wrap content-center items-center justify-center gap-3 rounded-[3rem] border-[10px] border-ink-100 bg-ink-100/40 p-5" aria-label="Your plate">
          {plate.length === 0 && <span className="text-xl font-bold text-ink-300">Your plate is empty</span>}
          {plate.map((id) => {
            const f = byId.get(id);
            return (
              <button key={id} onClick={() => toggle(f)} className="animate-pop text-6xl transition hover:scale-110" title={`Remove ${f.name}`} aria-label={`Remove ${f.name} from plate`}>{f.emoji}</button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-sm font-semibold text-ink-500">{plate.length}/{MAX_ON_PLATE} on plate — tap to remove</p>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {GROUPS.map((g) => (
          <button key={g.id} role="tab" aria-selected={group === g.id} onClick={() => setGroup(g.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-lg font-extrabold shadow transition ${group === g.id ? `${g.color} scale-105 text-ink-900` : 'bg-white text-ink-700'}`}>{g.emoji} {g.label}</button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
        {foods.filter((f) => f.plate_group === group).map((f) => {
          const on = plate.includes(f.id);
          return (
            <button key={f.id} onClick={() => toggle(f)} aria-pressed={on}
              className={`rounded-3xl p-3 text-center shadow transition active:scale-95 ${on ? 'bg-leaf-100 ring-4 ring-leaf-400' : 'bg-white hover:bg-mango-100'}`}>
              <div className="text-5xl">{f.emoji}</div>
              <div className="text-sm font-extrabold leading-tight">{f.name}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 space-y-3 text-center">
        <InlineError message={err} />
        <button className="btn-kid bg-leaf-500 text-white" disabled={busy} onClick={check}>{busy ? 'Checking…' : '✅ Check my plate'}</button>
      </div>
    </div>
  );
}
