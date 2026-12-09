// Add / edit a child. Used by the parent dashboard ("Add my child") and the worker dashboard ("Register a child").
import { useState } from 'react';
import { api } from '../lib/api.js';
import { AVATARS } from '../lib/languages.js';
import { Field, InlineError } from './ui.jsx';

export default function ChildForm({ mode, initial, onSaved, onCancel }) {
  const editing = !!initial;
  const [f, setF] = useState({
    name: initial?.name || '',
    age: initial?.age || 4,
    sex: initial?.sex || 'girl',
    avatar: initial?.avatar || AVATARS[0],
    username: '',
    pin: '',
    parent_identifier: initial?.parent_contact || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const hasLogin = !!initial?.username;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (f.name.trim().length < 2) return setError("Please enter the child's name.");
    if (!(f.age >= 3 && f.age <= 6)) return setError('Age must be between 3 and 6.');
    if ((f.username || f.pin) && !editing) {
      if (!/^[a-zA-Z0-9._-]{3,30}$/.test(f.username)) return setError('Username must be 3–30 letters or numbers (no spaces).');
      if (!/^\d{4}$/.test(f.pin)) return setError('PIN must be exactly 4 digits.');
    }
    if (editing && f.pin && !/^\d{4}$/.test(f.pin)) return setError('PIN must be exactly 4 digits.');

    const body = { name: f.name.trim(), age: Number(f.age), sex: f.sex, avatar: f.avatar };
    if (mode === 'worker') body.parent_identifier = f.parent_identifier.trim();
    if (f.pin && (editing ? hasLogin : f.username)) body.pin = f.pin;
    if (!editing && f.username) body.username = f.username.trim();

    setBusy(true);
    try {
      const res = editing ? await api.put(`/children/${initial.id}`, body) : await api.post('/children', body);
      onSaved(res.child);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Child's name"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Age (3–6)">
          <select className="input" value={f.age} onChange={set('age')}>{[3, 4, 5, 6].map((a) => <option key={a} value={a}>{a} years</option>)}</select>
        </Field>
        <Field label="Girl / Boy">
          <select className="input" value={f.sex} onChange={set('sex')}><option value="girl">Girl</option><option value="boy">Boy</option><option value="other">Other</option></select>
        </Field>
      </div>
      <div>
        <span className="label">Pick an avatar</span>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button type="button" key={a} onClick={() => setF((s) => ({ ...s, avatar: a }))} aria-pressed={f.avatar === a}
              className={`h-12 w-12 rounded-full text-2xl transition ${f.avatar === a ? 'bg-leaf-100 ring-2 ring-leaf-500' : 'bg-ink-100 hover:bg-leaf-50'}`}>{a}</button>
          ))}
        </div>
      </div>
      {mode === 'worker' && (
        <Field label="Parent's phone/email (optional)" hint="Links this child to an existing parent account so the parent can see their progress.">
          <input className="input" value={f.parent_identifier} onChange={set('parent_identifier')} placeholder="parent@example.com" />
        </Field>
      )}
      {(!editing || hasLogin) && (
        <div className="rounded-xl bg-leaf-50 p-4">
          <p className="mb-2 text-sm font-semibold text-leaf-800">{editing ? 'Reset PIN (optional)' : "Child's own login (optional)"} 🔑</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {!editing && <Field label="Username"><input className="input" value={f.username} onChange={set('username')} placeholder="e.g. aarav" autoCapitalize="none" /></Field>}
            <Field label={editing ? 'New 4-digit PIN' : '4-digit PIN'}><input className="input" value={f.pin} onChange={(e) => setF((s) => ({ ...s, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))} inputMode="numeric" placeholder="••••" /></Field>
          </div>
          {!editing && <p className="mt-2 text-xs text-ink-500">With a username and PIN the child can log in and play on their own.</p>}
        </div>
      )}
      <InlineError message={error} />
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add child'}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
