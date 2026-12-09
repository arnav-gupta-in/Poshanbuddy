// Recipe / Local Food Library — all data from the database (GET /api/food-items, GET /api/recipes).
import { useState } from 'react';
import { RecipeCard } from './ParentDashboard.jsx';
import { Card, ErrorBox, SectionTitle, Spinner, Tabs } from '../components/ui.jsx';
import { LANGUAGES } from '../lib/languages.js';
import { useFetch } from '../lib/useFetch.js';

export default function Library() {
  const [tab, setTab] = useState('foods');
  const [lang, setLang] = useState(() => localStorage.getItem('pb_lib_lang') || 'en');
  const [cat, setCat] = useState('All');
  const [open, setOpen] = useState(null);
  const foods = useFetch('/food-items');
  const recipes = useFetch('/recipes');

  const setLanguage = (l) => { setLang(l); localStorage.setItem('pb_lib_lang', l); };
  const cats = ['All', ...new Set((foods.data?.food_items || []).map((f) => f.category))];
  const shown = (foods.data?.food_items || []).filter((f) => cat === 'All' || f.category === cat);
  const rShown = (recipes.data?.recipes || []).filter((r) => r.language === (lang === 'hi' ? 'hi' : 'en'));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold sm:text-3xl">Local Food & Recipe Library 🍲</h1><p className="text-ink-500">Everyday Indian foods with local-language names, plus easy recipes for little ones.</p></div>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink-700">Names in
          <select className="input !w-auto !py-1.5" value={lang} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l.short} value={l.short}>{l.label}</option>)}</select>
        </label>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'foods', label: '🥕 Foods' }, { id: 'recipes', label: '🍲 Recipes' }]} />

      {tab === 'foods' && (foods.loading ? <Spinner /> : foods.error ? <ErrorBox message={foods.error} onRetry={foods.reload} /> : (
        <>
          <div className="flex flex-wrap gap-2">{cats.map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${cat === c ? 'bg-leaf-500 text-white' : 'bg-white text-ink-700 border border-ink-100 hover:bg-leaf-50'}`}>{c}</button>)}</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 animate-fadeUp">
            {shown.map((f) => (
              <Card key={f.id} className="text-center !p-4 transition hover:shadow-md">
                {f.image_url ? <img src={f.image_url} alt={f.name} className="mx-auto h-16 w-16 rounded-xl object-cover" /> : <div className="text-5xl">{f.emoji}</div>}
                <p className="mt-2 font-bold leading-tight">{f.name}</p>
                {lang !== 'en' && f.local_names?.[lang] && <p className="text-lg font-semibold text-leaf-700" lang={lang}>{f.local_names[lang]}</p>}
                <p className="text-xs uppercase tracking-wide text-ink-500">{f.category}</p>
                <p className="mt-1 text-xs text-ink-700">{f.note}</p>
              </Card>
            ))}
          </div>
        </>
      ))}

      {tab === 'recipes' && (recipes.loading ? <Spinner /> : recipes.error ? <ErrorBox message={recipes.error} onRetry={recipes.reload} /> : (
        <>
          <SectionTitle>{lang === 'hi' ? 'हिन्दी रेसिपी' : 'Recipes'} <span className="text-sm font-normal text-ink-500">({lang === 'hi' ? 'Hindi' : 'English'} recipes available; switch “Names in” to हिन्दी for Hindi)</span></SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-fadeUp">{rShown.map((r) => <RecipeCard key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}</div>
        </>
      ))}
      <p className="text-center text-xs text-ink-500">Educational content only — not medical or dietary advice. Check ingredients for allergies and keep nuts away from very young children.</p>
    </div>
  );
}
