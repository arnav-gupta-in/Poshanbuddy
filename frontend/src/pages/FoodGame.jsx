// Food Recognition Game ("Food Detective"): see the food, pick its name. Result is scored + stored by the server.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { BadgePopup, Confetti, ErrorBox, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { LANGUAGES } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

const ROUNDS = 8;
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

function buildRounds(foods) {
  return shuffle(foods)
    .slice(0, ROUNDS)
    .map((food) => ({ food, options: shuffle([food, ...shuffle(foods.filter((f) => f.id !== food.id)).slice(0, 3)]) }));
}

export default function FoodGame() {
  const { child, base, setPoints } = useChild();
  const { data, loading, error, reload } = useFetch('/food-items?game=1');
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => (data ? buildRounds(data.food_items) : []), [data, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [badgesShown, setBadgesShown] = useState(false);
  const [lang, setLang] = useState(() => localStorage.getItem('pb_food_lang') || 'en');

  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;

  const local = (f) => (lang === 'en' ? null : f.local_names?.[lang]);

  async function save(all) {
    setSaveError('');
    try {
      const res = await api.post('/activity', { child_id: child.id, activity_type: 'food_game', payload: { answers: all } });
      setPoints(res.total_points);
      setResult(res);
    } catch (e) {
      setSaveError(e.message);
    }
  }

  function pick(opt) {
    if (picked) return;
    setPicked(opt);
  }
  function next() {
    const all = [...answers, { food_id: rounds[i].food.id, picked_food_id: picked.id }];
    setAnswers(all);
    setPicked(null);
    if (i + 1 < rounds.length) setI(i + 1);
    else save(all);
  }
  function restart() {
    setSeed((s) => s + 1); setI(0); setPicked(null); setAnswers([]); setResult(null); setBadgesShown(false);
  }

  if (result) {
    return (
      <div>
        {!badgesShown && <BadgePopup badges={result.new_badges} onClose={() => setBadgesShown(true)} />}
        <div className="relative overflow-hidden rounded-[2rem] bg-white p-8 text-center shadow-lg animate-pop">
          {result.score >= result.total - 1 && <Confetti />}
          <div className="text-7xl">🔍</div>
          <h1 className="mt-2 text-4xl font-extrabold">{result.score === result.total ? 'Super Detective!' : 'Good looking!'}</h1>
          <p className="text-2xl font-bold text-ink-700">You named {result.score} out of {result.total} foods</p>
          <p className="mt-3 inline-block rounded-full bg-mango-300 px-5 py-2 text-xl font-extrabold">{result.points_awarded > 0 ? `+${result.points_awarded} ⭐ points` : 'Great practice!'}</p>
          {result.capped && <p className="mt-2 text-sm text-ink-500">Points are earned for the first 3 plays each day — come back tomorrow for more!</p>}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-kid bg-leaf-500 text-white" onClick={restart}>🔁 Play again</button>
          <Link to={`${base}/play`} className="btn-kid bg-sky-400 text-white">🎮 More games</Link>
        </div>
      </div>
    );
  }
  if (saveError) return <ErrorBox kid message={saveError} onRetry={() => save(answers)} />;
  if (rounds.length < 4) return <ErrorBox kid message="Not enough foods to play yet." />;

  const r = rounds[i];
  const revealed = !!picked;
  const correct = picked?.id === r.food.id;

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <BackLink to={`${base}/play`} />
        <label className="mb-4 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow">
          🌐
          <select className="bg-transparent font-sans" value={lang} onChange={(e) => { setLang(e.target.value); localStorage.setItem('pb_food_lang', e.target.value); }} aria-label="Show food names in">
            {LANGUAGES.map((l) => <option key={l.short} value={l.short}>{l.label}</option>)}
          </select>
        </label>
      </div>
      <div className="mb-3 text-center text-xl font-extrabold text-ink-700">Food {i + 1} of {rounds.length}</div>
      <div key={r.food.id} className={`rounded-[2rem] bg-white p-6 text-center shadow-lg ${revealed && !correct ? 'animate-shake' : 'animate-pop'}`}>
        <div className="text-9xl">{r.food.emoji}</div>
        <h1 className="mt-2 text-3xl font-extrabold">What food is this?</h1>
        {revealed && (
          <p className={`mt-2 text-2xl font-extrabold ${correct ? 'text-leaf-600' : 'text-berry-600'}`}>
            {correct ? 'Yes! 🎉' : `It's ${r.food.name}!`} <span className="block text-base font-semibold text-ink-500">{r.food.note}</span>
          </p>
        )}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {r.options.map((o) => {
          const isRight = o.id === r.food.id;
          const state = !revealed ? 'bg-white text-ink-900 hover:bg-mango-100' : isRight ? 'bg-leaf-400 text-white' : picked.id === o.id ? 'bg-berry-400 text-white' : 'bg-white/60 text-ink-500';
          return (
            <button key={o.id} onClick={() => pick(o)} disabled={revealed}
              className={`rounded-3xl px-4 py-4 text-center text-2xl font-extrabold shadow-[0_6px_0_rgba(0,0,0,.12)] transition active:translate-y-1 ${state}`}>
              {o.name}
              {local(o) && <span className="block text-lg font-semibold opacity-80" lang={lang}>{local(o)}</span>}
            </button>
          );
        })}
      </div>
      {revealed && <div className="mt-5 text-center"><button className="btn-kid bg-leaf-500 text-white animate-pop" onClick={next}>{i + 1 < rounds.length ? 'Next ➡️' : 'Finish 🏁'}</button></div>}
    </div>
  );
}
