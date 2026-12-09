// Interactive Story: the child makes choices; the path is sent to the server, which re-walks the story to score it.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { BadgePopup, Confetti, ErrorBox, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

export default function StoryGame() {
  const { base } = useChild();
  const [storyId, setStoryId] = useState(null);
  const list = useFetch(storyId ? null : '/stories');

  if (!storyId) {
    if (list.loading) return <Spinner kid />;
    if (list.error) return <ErrorBox kid message={list.error} onRetry={list.reload} />;
    return (
      <div>
        <BackLink to={`${base}/play`} />
        <h1 className="mb-4 text-4xl font-extrabold">Story time 📖</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {list.data.stories.map((s) => (
            <button key={s.id} onClick={() => setStoryId(s.id)} className="animate-pop rounded-[2rem] bg-white p-6 text-center shadow-md transition hover:-translate-y-1 hover:shadow-xl">
              <div className="text-7xl">{s.emoji}</div>
              <div className="mt-2 text-2xl font-extrabold">{s.title}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return <Story id={storyId} onExit={() => setStoryId(null)} />;
}

function Story({ id, onExit }) {
  const { child, base, setPoints } = useChild();
  const { data, loading, error, reload } = useFetch(`/stories/${id}`);
  const [node, setNode] = useState(null); // current node id
  const [path, setPath] = useState([]);
  const [chosen, setChosen] = useState(null); // choice just made (shows feedback)
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [badgesShown, setBadgesShown] = useState(false);

  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;
  const story = data.story;
  const current = node ?? story.start_node;
  const n = story.nodes[current];

  async function save(p) {
    setSaveError('');
    try {
      const res = await api.post('/activity', { child_id: child.id, activity_type: 'story', payload: { story_id: story.id, path: p } });
      setPoints(res.total_points);
      setResult(res);
    } catch (e) {
      setSaveError(e.message);
    }
  }
  function choose(c, i) {
    if (chosen) return;
    setChosen({ ...c, index: i });
  }
  function next() {
    const p = [...path, { node: current, choice: chosen.index }];
    setPath(p);
    setNode(chosen.next);
    setChosen(null);
    if (story.nodes[chosen.next]?.ending) save(p);
  }
  function restart() { setNode(null); setPath([]); setChosen(null); setResult(null); setBadgesShown(false); }

  if (saveError) return <ErrorBox kid message={saveError} onRetry={() => save(path)} />;

  if (n.ending) {
    return (
      <div>
        {result && !badgesShown && <BadgePopup badges={result.new_badges} onClose={() => setBadgesShown(true)} />}
        <div className="relative overflow-hidden rounded-[2rem] bg-white p-8 text-center shadow-lg animate-pop">
          {result?.score === result?.total && <Confetti />}
          <div className="text-8xl animate-float">{n.emoji}</div>
          <h1 className="mt-3 text-3xl font-extrabold leading-snug">{n.text}</h1>
          {result ? (
            <>
              <p className="mt-3 text-2xl font-bold text-ink-700">You made {result.score} healthy choice{result.score === 1 ? '' : 's'} out of {result.total}!</p>
              <p className="mt-3 inline-block rounded-full bg-mango-300 px-5 py-2 text-xl font-extrabold">{result.points_awarded > 0 ? `+${result.points_awarded} ⭐ points` : 'Great reading!'}</p>
            </>
          ) : <Spinner kid label="Saving your story…" />}
        </div>
        {result && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button className="btn-kid bg-leaf-500 text-white" onClick={restart}>🔁 Read again</button>
            <button className="btn-kid bg-berry-400 text-white" onClick={onExit}>📚 Other stories</button>
            <Link to={`${base}/play`} className="btn-kid bg-sky-400 text-white">🎮 More games</Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <BackLink to={`${base}/play`} />
      <p className="mb-2 text-center text-lg font-bold text-ink-500">{story.emoji} {story.title}</p>
      <div key={current} className="animate-pop rounded-[2rem] bg-white p-8 text-center shadow-lg">
        <div className="text-8xl animate-float">{n.emoji}</div>
        <h1 className="mt-3 text-3xl font-extrabold leading-snug">{n.text}</h1>
      </div>
      <div className="mt-5 grid gap-3">
        {n.choices.map((c, i) => {
          const sel = chosen?.index === i;
          const state = !chosen ? 'bg-white hover:bg-mango-100' : sel ? (c.healthy ? 'bg-leaf-400 text-white' : 'bg-mango-400 text-ink-900') : 'bg-white/60 text-ink-500';
          return <button key={i} onClick={() => choose(c, i)} disabled={!!chosen} className={`rounded-3xl px-5 py-5 text-xl font-extrabold shadow-[0_6px_0_rgba(0,0,0,.12)] transition active:translate-y-1 sm:text-2xl ${state}`}>{c.text}</button>;
        })}
      </div>
      {chosen && (
        <div className="mt-5 animate-pop rounded-3xl bg-white p-5 text-center shadow-md">
          <p className="text-2xl font-extrabold">{chosen.healthy ? '🌟 Healthy choice!' : '🤔 Hmm, think about it…'}</p>
          <p className="text-xl font-semibold text-ink-700">{chosen.feedback}</p>
          <button className="btn-kid mt-4 bg-leaf-500 text-white" onClick={next}>Next ➡️</button>
        </div>
      )}
    </div>
  );
}
