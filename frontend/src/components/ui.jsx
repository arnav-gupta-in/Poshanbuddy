// Small shared UI building blocks.
import { useState } from 'react';

export function Spinner({ label = 'Loading…', kid = false }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-ink-500" role="status" aria-live="polite">
      <div className={`${kid ? 'text-5xl animate-float' : 'h-9 w-9 rounded-full border-4 border-leaf-200 border-t-leaf-500 animate-spin'}`}>{kid ? '🥕' : null}</div>
      <p className={kid ? 'font-kid text-xl text-ink-700' : 'text-sm'}>{label}</p>
    </div>
  );
}

export function ErrorBox({ message, onRetry, kid = false }) {
  return (
    <div className={`mx-auto max-w-md rounded-2xl border border-berry-400/30 bg-white p-6 text-center shadow-sm ${kid ? 'font-kid' : ''}`} role="alert">
      <div className="text-4xl mb-2">{kid ? '🙈' : '⚠️'}</div>
      <p className={`${kid ? 'text-xl' : ''} text-ink-700`}>{message || 'Something went wrong.'}</p>
      {onRetry && (
        <button className="btn-primary mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function InlineError({ message }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-berry-400/10 px-3 py-2 text-sm text-berry-600" role="alert">
      {message}
    </p>
  );
}

export function Card({ className = '', children, ...rest }) {
  return (
    <div className={`card p-5 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, right }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-ink-900">{children}</h2>
      {right}
    </div>
  );
}

export function Stat({ label, value, hint, icon }) {
  return (
    <div className="card p-4 animate-fadeUp">
      <div className="flex items-center justify-between text-ink-500 text-sm font-medium">
        <span>{label}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div className="mt-1 text-3xl font-extrabold text-ink-900">{value}</div>
      {hint && <div className="text-xs text-ink-500 mt-0.5">{hint}</div>}
    </div>
  );
}

export function Bar({ value, max = 100, color = 'bg-leaf-500', height = 'h-2.5', label }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-ink-100 ${height}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`${color} ${height} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 border border-ink-100 shadow-sm" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${value === t.id ? 'bg-leaf-500 text-white shadow' : 'text-ink-700 hover:bg-leaf-50'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
    </label>
  );
}

export function EmptyState({ icon = '🌱', title, children }) {
  return (
    <div className="py-10 text-center text-ink-500">
      <div className="text-4xl mb-2">{icon}</div>
      <p className="font-semibold text-ink-700">{title}</p>
      {children && <p className="text-sm mt-1">{children}</p>}
    </div>
  );
}

/** Mastery colour: low = mango, mid = sky, high = leaf. */
export const masteryColor = (v) => (v >= 80 ? 'bg-leaf-500' : v >= 50 ? 'bg-sky-500' : 'bg-mango-400');

/** Celebratory overlay when new badges are earned. */
export function BadgePopup({ badges, onClose }) {
  if (!badges?.length) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="New badge earned">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 text-center shadow-2xl animate-pop">
        <Confetti />
        <p className="font-kid text-2xl font-extrabold text-leaf-700">New badge{badges.length > 1 ? 's' : ''}! 🎉</p>
        <div className="mt-4 space-y-4">
          {badges.map((b) => (
            <div key={b.id}>
              <div className="text-7xl animate-float">{b.icon}</div>
              <p className="font-kid text-xl font-bold">{b.name}</p>
              <p className="text-sm text-ink-500">{b.description}</p>
            </div>
          ))}
        </div>
        <button className="btn-kid mt-6 bg-leaf-500 text-white" onClick={onClose} autoFocus>
          Yay!
        </button>
      </div>
    </div>
  );
}

export function Confetti({ count = 22 }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({ i, left: Math.random() * 100, delay: Math.random() * 0.6, emoji: ['🎉', '⭐', '✨', '🥕', '🍎', '🌟'][i % 6] }))
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span key={p.i} className="absolute top-0 text-xl animate-confetti" style={{ left: `${p.left}%`, animationDelay: `${p.delay}s` }}>
          {p.emoji}
        </span>
      ))}
    </div>
  );
}
