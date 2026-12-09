import { Link } from 'react-router-dom';
import { Logo } from '../components/Shells.jsx';
import { useAuth, homePathFor } from '../lib/auth.jsx';

const ROLES = [
  { role: 'child', emoji: '🧒', title: "I'm a Child", text: 'Play games, learn about food and earn shiny badges!', color: 'from-mango-300 to-mango-500', font: 'font-kid' },
  { role: 'parent', emoji: '👨‍👩‍👧', title: "I'm a Parent", text: "See your child's learning progress, recipes and nutrition tips.", color: 'from-sky-400 to-sky-500' },
  { role: 'worker', emoji: '👩‍🏫', title: "I'm an Anganwadi Worker", text: 'Manage your centre, assign lessons and view class analytics.', color: 'from-leaf-400 to-leaf-600' },
];
const LOOP = [
  ['📖', 'Learn', 'Bite-sized lessons'],
  ['🎮', 'Play', 'Food games & stories'],
  ['🥗', 'Choose', 'Build a healthy plate'],
  ['🧼', 'Practice', 'Daily healthy habits'],
  ['📈', 'Track', 'Points, badges & progress'],
];

export default function Landing() {
  const { user, logout } = useAuth();
  return (
    <div className="bg-kid min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Logo />
        {user ? (
          <div className="flex items-center gap-2">
            <Link className="btn-primary" to={homePathFor(user)}>Continue as {user.name.split(' ')[0]}</Link>
            <button className="btn-secondary" onClick={logout}>Log out</button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <Link className="btn-secondary" to="/login">Log in</Link>
            <Link className="btn-primary hidden sm:inline-flex" to="/register">Sign up</Link>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-5xl px-4 pb-6 pt-8 text-center">
        <div className="mx-auto mb-4 flex justify-center gap-3 text-5xl sm:text-6xl" aria-hidden="true">
          <span className="animate-float">🥕</span>
          <span className="animate-float [animation-delay:.3s]">🍌</span>
          <span className="animate-float [animation-delay:.6s]">🥛</span>
          <span className="animate-float [animation-delay:.9s]">🥬</span>
        </div>
        <h1 className="font-kid text-5xl font-extrabold leading-tight text-ink-900 sm:text-6xl">
          Learn Healthy. <span className="text-leaf-500">Grow Healthy.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-700">
          PoshanBuddy turns nutrition education for Anganwadi children into play — interactive games, stories and daily habits that
          children enjoy, parents can follow and Anganwadi workers can guide.
        </p>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 sm:grid-cols-3" aria-label="Choose your role">
        {ROLES.map((r, i) => (
          <Link
            key={r.role}
            to={`/login?role=${r.role}`}
            className="group animate-fadeUp rounded-3xl bg-white p-6 text-center shadow-md transition hover:-translate-y-1 hover:shadow-xl"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br ${r.color} text-5xl shadow-inner transition group-hover:scale-110`}>{r.emoji}</div>
            <h2 className={`mt-4 text-2xl font-extrabold ${r.font || ''}`}>{r.title}</h2>
            <p className="mt-1 text-ink-500">{r.text}</p>
            <span className="mt-4 inline-block rounded-full bg-ink-900 px-5 py-2 text-sm font-bold text-white">Log in →</span>
          </Link>
        ))}
      </section>

      <p className="mt-4 text-center text-sm text-ink-500">
        New parent or Anganwadi worker? <Link to="/register" className="font-bold text-leaf-700 underline">Create an account</Link>
      </p>

      <section className="mx-auto mt-12 max-w-5xl px-4">
        <h2 className="text-center font-kid text-3xl font-extrabold">How learning works</h2>
        <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {LOOP.map(([e, t, d], i) => (
            <li key={t} className="rounded-2xl bg-white p-4 text-center shadow-sm">
              <div className="text-4xl">{e}</div>
              <div className="mt-1 font-kid text-xl font-extrabold text-leaf-700">{i + 1}. {t}</div>
              <div className="text-xs text-ink-500">{d}</div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mx-auto mt-12 max-w-3xl px-4 pb-10 text-center text-xs text-ink-500">
        <p>PoshanBuddy is an educational, gamified nutrition-learning platform for children aged 3–6. It is not a medical or diagnostic tool and does not give clinical advice.</p>
        <p className="mt-2"><Link to="/login?role=admin" className="underline">Admin sign in</Link></p>
      </footer>
    </div>
  );
}
