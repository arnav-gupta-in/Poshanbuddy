// Pop-up + inline card telling parents when a child's meals look light, with "add" / "increase portion" ideas.
// Educational reminder only (based on food groups ticked in the app) – never a medical statement.
import { useEffect, useRef } from 'react';

const GROUP_EMOJI = { grains: '🍚', protein: '🥚', dairy: '🥛', fruits: '🍎', vegetables: '🥕' };
const ACTION = { add: { label: 'ADD', cls: 'bg-leaf-100 text-leaf-700' }, increase: { label: 'MORE', cls: 'bg-mango-100 text-mango-700' } };

export const dismissKey = (childId, day) => `pb_nutri_dismissed_${childId}_${day}`;
export const todayKey = () => new Date().toISOString().slice(0, 10);
export function wasDismissed(childId) {
  try { return localStorage.getItem(dismissKey(childId, todayKey())) === '1'; } catch { return false; }
}
export function rememberDismissed(childId) {
  try { localStorage.setItem(dismissKey(childId, todayKey()), '1'); } catch { /* storage unavailable */ }
}

function Body({ name, alert }) {
  return (
    <>
      {alert.alerts.map((a, i) => (
        <div key={i} className="mb-3">
          <p className="font-extrabold text-ink-900">{a.title}</p>
          <p className="text-sm text-ink-700">{a.message}</p>
        </div>
      ))}
      {alert.recommendations.length > 0 && (
        <>
          <p className="mb-2 text-sm font-bold text-ink-700">What you can try for {name}:</p>
          <ul className="space-y-2">
            {alert.recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl bg-white/80 p-2 text-sm">
                <span className="text-xl" aria-hidden>{GROUP_EMOJI[r.group]}</span>
                <span className={`mt-0.5 rounded-full px-2 py-0.5 text-xs font-extrabold ${ACTION[r.action].cls}`}>{ACTION[r.action].label}</span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-xs text-ink-500">{alert.disclaimer}</p>
    </>
  );
}

/** Inline card shown in the Progress tab (always visible while there is an alert). */
export function NutritionAlertCard({ s }) {
  const a = s.nutrition_alert;
  if (!a?.has_alert) return null;
  return (
    <section role="status" className={`rounded-3xl border-2 p-4 ${a.level === 'high' ? 'border-mango-400 bg-mango-50' : 'border-sky-200 bg-sky-50'}`}>
      <p className="mb-2 text-sm font-extrabold uppercase tracking-wide text-ink-500">🔔 Nutrition reminder</p>
      <Body name={s.child.name} alert={a} />
    </section>
  );
}

/** Modal pop-up. `onClose` should remember the dismissal for today. */
export function NutritionAlertModal({ s, onClose }) {
  const a = s.nutrition_alert;
  const btn = useRef(null);
  useEffect(() => {
    btn.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="nutri-title" onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md animate-fadeUp overflow-y-auto rounded-3xl bg-mango-50 p-5 shadow-2xl">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-3xl shadow">{s.child.avatar}</span>
          <h2 id="nutri-title" className="text-lg font-extrabold">🔔 Nutrition reminder for {s.child.name}</h2>
        </div>
        <Body name={s.child.name} alert={a} />
        <button ref={btn} className="btn-primary mt-4 w-full" onClick={onClose}>Got it, thanks!</button>
      </div>
    </div>
  );
}
