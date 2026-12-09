// Layouts: playful ChildLayout and clean DashLayout, plus route guards.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth, homePathFor } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { ErrorBox, Spinner } from './ui.jsx';

export function Logo({ small = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2 font-kid font-extrabold text-leaf-700">
      <span className={small ? 'text-2xl' : 'text-3xl'}>🥦</span>
      <span className={small ? 'text-xl' : 'text-2xl'}>Poshan<span className="text-mango-500">Buddy</span></span>
    </Link>
  );
}

/** Redirects to /login if signed out, or to the user's own home if their role isn't allowed. */
export function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user)} replace />;
  return children;
}

// ---------------------------------------------------------------------------------------------
// Dashboard shell (Parent / Worker / Admin): calm, data-focused
// ---------------------------------------------------------------------------------------------
const ROLE_LABEL = { parent: 'Parent', worker: 'Anganwadi Worker', admin: 'Admin', child: 'Child' };

export function DashLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo small />
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/library" className="rounded-lg px-3 py-1.5 font-semibold text-ink-700 hover:bg-leaf-50">🍲 Food Library</Link>
            <span className="hidden sm:inline rounded-full bg-leaf-100 px-3 py-1 text-xs font-bold text-leaf-800">{ROLE_LABEL[user.role]}</span>
            <span className="hidden md:inline text-ink-500">{user.name}</span>
            <button className="btn-secondary !py-1.5 !px-3" onClick={() => { logout(); nav('/'); }}>Log out</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 animate-fadeUp">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-ink-500">
        PoshanBuddy is an educational learning tool — not medical or diagnostic advice. Learn Healthy. Grow Healthy.
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Child shell: bright, big, friendly
// ---------------------------------------------------------------------------------------------
const ChildContext = createContext(null);
export const useChild = () => useContext(ChildContext);

export function ChildLayout() {
  const { childId } = useParams();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [child, setChild] = useState(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setError('');
      const { child: c } = await api.get(`/children/${childId}`);
      setChild(c);
    } catch (e) {
      setError(e.message);
    }
  }, [childId]);
  useEffect(() => { setChild(null); refresh(); }, [refresh]);

  const supervising = user.role !== 'child';

  if (error) return <div className="bg-kid min-h-screen p-6"><ErrorBox kid message={error} onRetry={refresh} /><div className="mt-4 text-center"><Link className="btn-secondary" to={homePathFor(user)}>Go back</Link></div></div>;
  if (!child) return <div className="bg-kid min-h-screen"><Spinner kid label="Getting ready…" /></div>;

  return (
    <ChildContext.Provider value={{ child, refresh, setPoints: (p) => setChild((c) => ({ ...c, points: p })), base: `/child/${child.id}` }}>
      <div className="bg-kid min-h-screen font-kid">
        {supervising && (
          <div className="bg-ink-900 px-4 py-2 text-center text-sm text-white font-sans">
            👀 You are viewing {child.name}'s play mode as {user.role}. Activity here is saved to {child.name}'s record.{' '}
            <Link className="font-bold underline" to={homePathFor(user)}>Back to dashboard</Link>
          </div>
        )}
        <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <Link to={`/child/${child.id}`} className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-4xl shadow-md animate-float">{child.avatar}</span>
            <span>
              <span className="block text-sm font-semibold text-ink-500 leading-none">Hello,</span>
              <span className="block text-2xl font-extrabold text-ink-900 leading-tight">{child.name}!</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-mango-300 px-4 py-2 text-lg font-extrabold text-ink-900 shadow" aria-label={`${child.points} points`}>⭐ {child.points}</span>
            {!supervising && (
              <button className="rounded-full bg-white px-3 py-2 text-sm font-bold text-ink-700 shadow" onClick={() => { logout(); nav('/'); }}>Bye 👋</button>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 pb-16 animate-fadeUp">
          <Outlet />
        </main>
      </div>
    </ChildContext.Provider>
  );
}

export function BackLink({ to, children = 'Back' }) {
  return (
    <Link to={to} className="mb-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-base font-extrabold text-ink-700 shadow hover:bg-mango-100">
      ⬅️ {children}
    </Link>
  );
}
