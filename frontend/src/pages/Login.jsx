import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Shells.jsx';
import { Field, InlineError } from '../components/ui.jsx';
import { homePathFor, useAuth } from '../lib/auth.jsx';

const ROLES = {
  child: { label: 'Child', emoji: '🧒', idLabel: 'Your username', pwLabel: 'Secret PIN (4 numbers)', idPh: 'e.g. aarav', pwPh: '••••', kind: 'tel' },
  parent: { label: 'Parent', emoji: '👨‍👩‍👧', idLabel: 'Phone or email', pwLabel: 'Password', idPh: 'you@example.com', pwPh: 'Your password' },
  worker: { label: 'Anganwadi Worker', emoji: '👩‍🏫', idLabel: 'Phone or email', pwLabel: 'Password', idPh: 'worker@example.com', pwPh: 'Your password' },
  admin: { label: 'Admin', emoji: '🛠️', idLabel: 'Email', pwLabel: 'Password', idPh: 'admin@example.com', pwPh: 'Your password' },
};
// One-click demo accounts (created by `npm run seed`). Hide with VITE_SHOW_DEMO=false.
const DEMO = {
  child: { id: 'aarav', pw: '1234' },
  parent: { id: 'parent@demo.in', pw: 'Parent@123' },
  worker: { id: 'worker@demo.in', pw: 'Worker@123' },
  admin: { id: 'admin@poshanbuddy.in', pw: 'Admin@123' },
};
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO !== 'false';

export default function Login() {
  const [params, setParams] = useSearchParams();
  const role = ROLES[params.get('role')] ? params.get('role') : 'parent';
  const cfg = ROLES[role];
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  async function submit(e, creds) {
    e?.preventDefault();
    const id = creds?.id ?? identifier;
    const pw = creds?.pw ?? password;
    setError('');
    if (!id.trim() || !pw) return setError(`Please enter your ${cfg.idLabel.toLowerCase()} and ${cfg.pwLabel.toLowerCase()}.`);
    setBusy(true);
    try {
      const u = await login(id, pw);
      nav(loc.state?.from && u.role !== 'child' ? loc.state.from : homePathFor(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-kid flex min-h-screen flex-col items-center px-4 py-6">
      <Logo />
      <div className="mt-6 w-full max-w-md animate-fadeUp rounded-3xl bg-white p-6 shadow-xl">
        <div className="mb-5 grid grid-cols-4 gap-1 rounded-2xl bg-ink-100 p-1" role="tablist">
          {Object.entries(ROLES).map(([key, r]) => (
            <button key={key} role="tab" aria-selected={key === role} onClick={() => { setParams({ role: key }); setError(''); }}
              className={`rounded-xl px-1 py-2 text-center text-xs font-bold transition ${key === role ? 'bg-white shadow text-leaf-700' : 'text-ink-500'}`}>
              <span className="block text-xl">{r.emoji}</span>{r.label.replace('Anganwadi ', '')}
            </button>
          ))}
        </div>

        <h1 className="mb-4 text-2xl font-extrabold">Log in as {cfg.label}</h1>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={cfg.idLabel}>
            <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={cfg.idPh} autoComplete="username" autoCapitalize="none" autoFocus />
          </Field>
          <Field label={cfg.pwLabel}>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={cfg.pwPh} autoComplete="current-password" inputMode={role === 'child' ? 'numeric' : undefined} />
          </Field>
          <InlineError message={error} />
          <button className="btn-primary w-full !py-3 text-lg" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>

        {role !== 'child' && role !== 'admin' && (
          <p className="mt-4 text-center text-sm text-ink-500">New here? <Link to="/register" className="font-bold text-leaf-700 underline">Create an account</Link></p>
        )}
        {role === 'child' && <p className="mt-4 text-center text-sm text-ink-500">Ask your parent or Anganwadi teacher for your username and PIN.</p>}

        {SHOW_DEMO && (
          <div className="mt-5 rounded-xl border border-dashed border-mango-300 bg-mango-50 p-3 text-sm">
            <p className="font-semibold text-mango-700">Demo account</p>
            <p className="text-ink-700"><code>{DEMO[role].id}</code> / <code>{DEMO[role].pw}</code></p>
            <button type="button" className="btn-secondary mt-2 !py-1.5 text-sm" disabled={busy} onClick={() => submit(null, DEMO[role])}>Log in with demo account</button>
          </div>
        )}
      </div>
      <Link to="/" className="mt-4 text-sm font-semibold text-ink-500 underline">← Back to home</Link>
    </div>
  );
}
