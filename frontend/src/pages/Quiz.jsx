// Nutrition quiz: answers are sent to POST /api/quiz/submit; the SERVER scores them and stores the result.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { BadgePopup, Confetti, ErrorBox, InlineError, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

const COLORS = ['bg-sky-400', 'bg-berry-400', 'bg-mango-400', 'bg-leaf-400'];

export default function Quiz() {
  const { lessonId } = useParams();
  const { child, base, setPoints } = useChild();
  const { data, loading, error, reload } = useFetch(`/quiz/${lessonId}`);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);
  const [badgesShown, setBadgesShown] = useState(false);

  if (loading) return <Spinner kid label="Getting your questions…" />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;
  const { lesson, questions } = data;

  async function submit(all) {
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await api.post('/quiz/submit', { child_id: child.id, lesson_id: lesson.id, answers: all });
      setPoints(res.total_points);
      setResult(res);
    } catch (e) {
      setSubmitError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  function choose(opt) {
    if (picked) return;
    setPicked(opt);
    const q = questions[idx];
    const all = [...answers, { question_id: q.id, answer: opt }];
    setTimeout(() => {
      setAnswers(all);
      setPicked(null);
      if (idx + 1 < questions.length) setIdx(idx + 1);
      else submit(all);
    }, 450);
  }

  // ---- RESULT ----
  if (result) {
    const stars = Math.round((result.score / result.total) * 3);
    const byId = new Map(questions.map((q) => [q.id, q]));
    return (
      <div>
        {!badgesShown && <BadgePopup badges={result.new_badges} onClose={() => setBadgesShown(true)} />}
        <div className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-center shadow-lg animate-pop">
          {result.score === result.total && <Confetti />}
          <div className="text-6xl">{'⭐'.repeat(stars)}{'☆'.repeat(3 - stars)}</div>
          <h1 className="mt-2 text-4xl font-extrabold">{result.score === result.total ? 'Perfect! 🎉' : result.score >= result.total / 2 ? 'Great job! 👏' : 'Nice try! 💪'}</h1>
          <p className="mt-1 text-2xl font-bold text-ink-700">You got {result.score} out of {result.total}</p>
          <p className="mt-2 inline-block rounded-full bg-mango-300 px-5 py-2 text-xl font-extrabold">
            {result.points_awarded > 0 ? `+${result.points_awarded} ⭐ points` : 'Keep practising!'}
          </p>
          {result.practice && <p className="mt-2 text-sm text-ink-500">Practice round — you earn full points the first time you finish a quiz.</p>}
        </div>

        <ul className="mt-5 space-y-3">
          {result.results.map((r) => {
            const q = byId.get(r.question_id);
            return (
              <li key={r.question_id} className={`rounded-2xl border-4 bg-white p-4 ${r.correct ? 'border-leaf-300' : 'border-mango-300'}`}>
                <p className="text-xl font-extrabold">{r.correct ? '✅' : '🤔'} {q?.question_text}</p>
                <p className="text-lg font-semibold text-ink-700">{r.correct ? 'You said:' : 'Right answer:'} <span className="text-leaf-700">{r.correct_answer}</span></p>
                {r.explanation && <p className="text-base text-ink-500">{r.explanation}</p>}
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-kid bg-leaf-500 text-white" onClick={() => { setResult(null); setIdx(0); setAnswers([]); setBadgesShown(false); }}>🔁 Play again</button>
          <Link to={`${base}/learn`} className="btn-kid bg-sky-400 text-white">📖 More lessons</Link>
          <Link to={`${base}/badges`} className="btn-kid bg-mango-400 text-ink-900">🏅 My badges</Link>
        </div>
      </div>
    );
  }

  if (submitting) return <Spinner kid label="Checking your answers…" />;
  if (submitError) return (
    <div>
      <ErrorBox kid message={submitError} onRetry={() => submit(answers)} />
    </div>
  );

  const q = questions[idx];
  if (!q) return <ErrorBox kid message="This quiz has no questions yet." />;

  return (
    <div>
      <BackLink to={`${base}/learn/${lesson.id}`}>Lesson</BackLink>
      <div className="mb-4 flex items-center gap-2" aria-label={`Question ${idx + 1} of ${questions.length}`}>
        {questions.map((_, i) => <span key={i} className={`h-3 flex-1 rounded-full ${i < idx ? 'bg-leaf-400' : i === idx ? 'bg-mango-400' : 'bg-white'}`} />)}
      </div>
      <div key={q.id} className="animate-pop rounded-[2rem] bg-white p-6 text-center shadow-lg">
        <div className="text-8xl animate-float">{q.emoji}</div>
        <h1 className="mt-3 text-3xl font-extrabold leading-snug sm:text-4xl">{q.question_text}</h1>
      </div>
      <div className="mt-5 grid gap-3">
        {q.options.map((opt, i) => (
          <button key={opt} onClick={() => choose(opt)} disabled={!!picked}
            className={`${COLORS[i % 4]} rounded-3xl px-6 py-5 text-2xl font-extrabold text-white shadow-[0_6px_0_rgba(0,0,0,.14)] transition active:translate-y-1 active:shadow-none ${picked === opt ? 'scale-105 ring-8 ring-white' : picked ? 'opacity-50' : 'hover:-translate-y-0.5'}`}>
            {opt}
          </button>
        ))}
      </div>
      <InlineError message={submitError} />
    </div>
  );
}
