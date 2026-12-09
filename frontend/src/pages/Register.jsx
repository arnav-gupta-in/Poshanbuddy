import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Shells.jsx';
import { Field, InlineError, Spinner } from '../components/ui.jsx';
import { homePathFor, useAuth } from '../lib/auth.jsx';
import { LANGUAGES } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const { data, loading } = useFetch('/centres');
  const [f, setF] = useState({ role: 'parent', name: '', identifier: '', password: '', language: 'en-IN', centre_id: '', new_centre: false, centre_name: '', location_area: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  if (user) return <Navigate to={homePathFor(user)} replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (f.name.trim().length < 2) return setError('Please enter your name.');
    if (f.identifier.trim().length < 5) return setError('Please enter a valid phone number or email.');
    if (f.password.length < 6) return setError('Password must be at least 6 characters.');
    if (f.role === 'worker' && !f.new_centre && !f.centre_id) return setError('Please choose your Anganwadi centre, or add a new one.');
    if (f.role === 'worker' && f.new_centre && f.centre_name.trim().length < 3) return setError('Please enter the centre name.');

    const payload = { name: f.name.trim(), role: f.role, identifier: f.identifier.trim(), password: f.password, language: f.language };
    if (f.new_centre && f.role === 'worker') payload.new_centre = { centre_name: f.centre_name.trim(), location_area: f.location_area.trim() || undefined };
    else if (f.centre_id) payload.centre_id = Number(f.centre_id);

    setBusy(true);
    try {
      const u = await register(payload);
      nav(homePathFor(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-kid flex min-h-screen flex-col items-center px-4 py-6">
      <Logo />
      <form onSubmit={submit} className="mt-6 w-full max-w-md animate-fadeUp space-y-4 rounded-3xl bg-white p-6 shadow-xl" noValidate>
        <h1 className="text-2xl font-extrabold">Create your account</h1>
        <div className="grid grid-cols-2 gap-2">
          {[['parent', '👨‍👩‍👧 Parent'], ['worker', '👩‍🏫 Anganwadi Worker']].map(([r, l]) => (
            <button type="button" key={r} onClick={() => setF((s) => ({ ...s, role: r }))} aria-pressed={f.role === r}
              className={`rounded-xl border-2 px-3 py-3 font-bold transition ${f.role === r ? 'border-leaf-500 bg-leaf-50 text-leaf-800' : 'border-ink-100 text-ink-500'}`}>{l}</button>
          ))}
        </div>
        <Field label="Your name"><input className="input" value={f.name} onChange={set('name')} autoComplete="name" /></Field>
        <Field label="Phone or email" hint="You will use this to log in."><input className="input" value={f.identifier} onChange={set('identifier')} autoComplete="username" autoCapitalize="none" /></Field>
        <Field label="Password"><input className="input" type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <Field label="Preferred language">
          <select className="input" value={f.language} onChange={set('language')}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
        </Field>

        {loading ? <Spinner /> : (
          <>
            {!f.new_centre && (
              <Field label={f.role === 'worker' ? 'Your Anganwadi centre' : 'Your child’s Anganwadi centre (optional)'}>
                <select className="input" value={f.centre_id} onChange={set('centre_id')}>
                  <option value="">{f.role === 'worker' ? 'Select a centre…' : 'Not sure / skip'}</option>
                  {(data?.centres || []).map((c) => <option key={c.id} value={c.id}>{c.centre_name}{c.location_area ? ` — ${c.location_area}` : ''}</option>)}
                </select>
              </Field>
            )}
            {f.role === 'worker' && (
              <>
                <label className="flex items-center gap-2 text-sm font-semibold text-ink-700">
                  <input type="checkbox" checked={f.new_centre} onChange={(e) => setF((s) => ({ ...s, new_centre: e.target.checked }))} /> My centre isn't listed — add it
                </label>
                {f.new_centre && (
                  <div className="grid gap-3">
                    <Field label="Centre name"><input className="input" value={f.centre_name} onChange={set('centre_name')} /></Field>
                    <Field label="Area / location"><input className="input" value={f.location_area} onChange={set('location_area')} /></Field>
                  </div>
                )}
              </>
            )}
          </>
        )}
        <InlineError message={error} />
        <button className="btn-primary w-full !py-3 text-lg" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="text-center text-sm text-ink-500">Already have an account? <Link to={`/login?role=${f.role}`} className="font-bold text-leaf-700 underline">Log in</Link></p>
      </form>
    </div>
  );
}
