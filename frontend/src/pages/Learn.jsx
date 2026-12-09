import { Link, useParams } from 'react-router-dom';
import { BackLink, useChild } from '../components/Shells.jsx';
import { ErrorBox, Spinner } from '../components/ui.jsx';
import { useFetch } from '../lib/useFetch.js';

export function LessonList() {
  const { child, base } = useChild();
  const lessons = useFetch('/lessons');
  const assigned = useFetch(`/children/${child.id}/assignments`);

  if (lessons.loading) return <Spinner kid />;
  if (lessons.error) return <ErrorBox kid message={lessons.error} onRetry={lessons.reload} />;

  const asg = new Map((assigned.data?.assignments || []).map((a) => [a.lesson_id, a]));
  // Assigned lessons first
  const list = [...lessons.data.lessons].sort((a, b) => (asg.has(b.id) ? 1 : 0) - (asg.has(a.id) ? 1 : 0));

  return (
    <div>
      <BackLink to={base} />
      <h1 className="mb-4 text-4xl font-extrabold">Let's learn! 📖</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((l, i) => {
          const a = asg.get(l.id);
          return (
            <Link key={l.id} to={`${l.id}`} className="relative animate-pop rounded-[1.75rem] bg-white p-5 shadow-md transition hover:-translate-y-1 hover:shadow-xl" style={{ animationDelay: `${i * 60}ms` }}>
              {a && (
                <span className={`absolute -top-2 right-3 rounded-full px-3 py-1 text-xs font-extrabold shadow ${a.done ? 'bg-leaf-500 text-white' : 'bg-berry-500 text-white animate-wiggle'}`}>
                  {a.done ? '✅ Done' : '📌 From teacher'}
                </span>
              )}
              <div className="flex items-center gap-4">
                <span className="text-6xl">{l.emoji}</span>
                <div>
                  <div className="text-2xl font-extrabold leading-tight">{l.title}</div>
                  <div className="text-sm font-semibold text-ink-500">{l.topic} • {l.question_count} questions</div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function LessonDetail() {
  const { lessonId } = useParams();
  const { base } = useChild();
  const { data, loading, error, reload } = useFetch(`/lessons/${lessonId}`);
  if (loading) return <Spinner kid />;
  if (error) return <ErrorBox kid message={error} onRetry={reload} />;
  const l = data.lesson;
  return (
    <div>
      <BackLink to={`${base}/learn`} />
      <article className="animate-pop rounded-[2rem] bg-white p-6 text-center shadow-lg sm:p-10">
        {l.content_url ? <img src={l.content_url} alt="" className="mx-auto mb-4 max-h-56 rounded-2xl" /> : <div className="text-8xl animate-float">{l.emoji}</div>}
        <h1 className="mt-2 text-4xl font-extrabold">{l.title}</h1>
        <p className="mt-1 text-sm font-bold uppercase tracking-wide text-leaf-600">{l.topic}</p>
        <p className="mx-auto mt-5 max-w-xl text-2xl font-semibold leading-relaxed text-ink-700">{l.body}</p>
        <Link to={`${base}/quiz/${l.id}`} className="btn-kid mt-8 bg-leaf-500 text-white">🎯 Take the quiz!</Link>
      </article>
    </div>
  );
}
