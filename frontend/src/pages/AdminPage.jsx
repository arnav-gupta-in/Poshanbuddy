// Minimal content management for admins: add lessons + quiz questions (persisted to the database).
import { useState } from 'react';
import { Card, ErrorBox, Field, InlineError, SectionTitle, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

export default function AdminPage() {
  const lessons = useFetch('/lessons');
  const [lf, setLf] = useState({ title: '', topic: '', emoji: '📚', body: '' });
  const [qf, setQf] = useState({ lesson_id: '', question_text: '', options: ['', '', ''], correct: 0, explanation: '', emoji: '❓' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  if (lessons.loading) return <Spinner />;
  if (lessons.error) return <ErrorBox message={lessons.error} onRetry={lessons.reload} />;

  async function addLesson(e) {
    e.preventDefault(); setErr(''); setMsg('');
    try {
      await api.post('/lessons', lf);
      setLf({ title: '', topic: '', emoji: '📚', body: '' }); setMsg('Lesson added ✅'); lessons.reload();
    } catch (e2) { setErr(e2.message); }
  }
  async function addQuestion(e) {
    e.preventDefault(); setErr(''); setMsg('');
    const options = qf.options.map((o) => o.trim()).filter(Boolean);
    if (!qf.lesson_id) return setErr('Choose a lesson first.');
    if (options.length < 2) return setErr('Provide at least two answer options.');
    const correct = qf.options[qf.correct]?.trim();
    if (!correct) return setErr('The correct answer cannot be empty.');
    try {
      await api.post(`/lessons/${qf.lesson_id}/questions`, { question_text: qf.question_text, options, correct_answer: correct, explanation: qf.explanation, emoji: qf.emoji });
      setQf((s) => ({ ...s, question_text: '', options: ['', '', ''], correct: 0, explanation: '' })); setMsg('Question added ✅'); lessons.reload();
    } catch (e2) { setErr(e2.message); }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold sm:text-3xl">Content management 🛠️</h1><a href="/worker" className="btn-secondary">View a centre dashboard →</a></div>
      {msg && <p className="rounded-lg bg-leaf-100 px-3 py-2 text-sm font-semibold text-leaf-800">{msg}</p>}
      <InlineError message={err} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle>Add a lesson</SectionTitle>
          <form onSubmit={addLesson} className="space-y-3">
            <Field label="Title"><input className="input" value={lf.title} onChange={(e) => setLf({ ...lf, title: e.target.value })} required minLength={3} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2"><Field label="Topic"><input className="input" value={lf.topic} onChange={(e) => setLf({ ...lf, topic: e.target.value })} required /></Field></div>
              <Field label="Emoji"><input className="input" value={lf.emoji} onChange={(e) => setLf({ ...lf, emoji: e.target.value })} maxLength={4} /></Field>
            </div>
            <Field label="Lesson text (kid-friendly)"><textarea className="input" rows={4} value={lf.body} onChange={(e) => setLf({ ...lf, body: e.target.value })} /></Field>
            <button className="btn-primary">Add lesson</button>
          </form>
        </Card>
        <Card>
          <SectionTitle>Add a quiz question</SectionTitle>
          <form onSubmit={addQuestion} className="space-y-3">
            <Field label="Lesson"><select className="input" value={qf.lesson_id} onChange={(e) => setQf({ ...qf, lesson_id: e.target.value })}><option value="">Choose…</option>{lessons.data.lessons.map((l) => <option key={l.id} value={l.id}>{l.emoji} {l.title} ({l.question_count} Qs)</option>)}</select></Field>
            <Field label="Question"><input className="input" value={qf.question_text} onChange={(e) => setQf({ ...qf, question_text: e.target.value })} required minLength={5} /></Field>
            <div>
              <span className="label">Answer options (select the correct one)</span>
              {qf.options.map((o, i) => (
                <div key={i} className="mb-2 flex items-center gap-2">
                  <input type="radio" name="correct" checked={qf.correct === i} onChange={() => setQf({ ...qf, correct: i })} aria-label={`Option ${i + 1} is correct`} />
                  <input className="input" value={o} placeholder={`Option ${i + 1}`} onChange={(e) => setQf({ ...qf, options: qf.options.map((x, j) => (j === i ? e.target.value : x)) })} />
                </div>
              ))}
            </div>
            <Field label="Explanation (shown after the quiz)"><input className="input" value={qf.explanation} onChange={(e) => setQf({ ...qf, explanation: e.target.value })} /></Field>
            <button className="btn-primary">Add question</button>
          </form>
        </Card>
      </div>
      <Card>
        <SectionTitle>All lessons</SectionTitle>
        <ul className="divide-y divide-ink-100">{lessons.data.lessons.map((l) => <li key={l.id} className="flex justify-between py-2 text-sm"><span>{l.emoji} <b>{l.title}</b> <span className="text-ink-500">• {l.topic}</span></span><span className="text-ink-500">{l.question_count} questions</span></li>)}</ul>
      </Card>
    </div>
  );
}
