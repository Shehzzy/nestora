import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, Map, Heart, Building2 } from 'lucide-react';
import Button from '../components/ui/Button';
import ListingCard, { ListingGridSkeleton } from '../components/listings/ListingCard';
import { ErrorState } from '../components/ui/States';
import { useFetch } from '../hooks/useFetch';
import { api, toQuery } from '../lib/api';
import { CITIES, TYPE_LABEL } from '../lib/listings';

const BUDGETS = {
  sale: [['', 'Any budget'], ['10000000', 'Up to 1 Crore'], ['30000000', 'Up to 3 Crore'], ['60000000', 'Up to 6 Crore'], ['150000000', 'Up to 15 Crore']],
  rent: [['', 'Any budget'], ['50000', 'Up to 50,000'], ['100000', 'Up to 1 Lakh'], ['200000', 'Up to 2 Lakh'], ['500000', 'Up to 5 Lakh']],
};

export default function Home() {
  const navigate = useNavigate();
  const [s, setS] = useState({ purpose: 'sale', city: '', type: '', maxPrice: '', q: '' });
  const featured = useFetch(() => api.get('/listings/featured'), []);
  const meta = useFetch(() => api.get('/listings/meta'), []);
  const set = (k) => (e) => setS((v) => ({ ...v, [k]: e.target.value, ...(k === 'purpose' && { maxPrice: '' }) }));
  const submit = (e) => {
    e.preventDefault();
    navigate(`/search${toQuery(s)}`);
  };
  const ctl = 'h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 sm:text-sm';

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=70" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/80" />
        <div className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:py-32">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">Find a place to call home</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-200">Houses, apartments, plots and commercial space for sale or rent, with every listing checked before it goes live.</p>
          <form onSubmit={submit} role="search" className="mx-auto mt-10 max-w-4xl rounded-2xl bg-white/95 p-3 text-left shadow-2xl backdrop-blur">
            <div role="radiogroup" aria-label="Buy or rent" className="mb-3 flex gap-1">
              {['sale', 'rent'].map((p) => (
                <label key={p} className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-bold ${s.purpose === p ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  <input type="radio" name="purpose" value={p} checked={s.purpose === p} onChange={set('purpose')} className="sr-only" />
                  {p === 'sale' ? 'Buy' : 'Rent'}
                </label>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
              <input value={s.q} onChange={set('q')} placeholder="Area or society, e.g. DHA" aria-label="Area or society" className={ctl} />
              <select value={s.city} onChange={set('city')} aria-label="City" className={ctl}>
                <option value="">All cities</option>
                {CITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={s.type} onChange={set('type')} aria-label="Property type" className={ctl}>
                <option value="">All types</option>
                {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select value={s.maxPrice} onChange={set('maxPrice')} aria-label="Budget" className={ctl}>
                {BUDGETS[s.purpose].map(([v, l]) => <option key={l} value={v}>{l}</option>)}
              </select>
              <Button type="submit" size="lg" className="h-12"><Search className="size-5" /> Search</Button>
            </div>
          </form>
          {meta.data && <p className="mt-5 text-sm text-slate-300">{meta.data.counts.sale} properties for sale · {meta.data.counts.rent} for rent</p>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="featured-title">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="featured-title" className="text-2xl font-bold text-slate-900 sm:text-3xl">Featured properties</h2>
            <p className="mt-1 text-slate-600">Hand-picked listings from verified agents</p>
          </div>
          <Link to="/search" className="text-sm font-semibold text-brand-700 hover:underline">Browse all →</Link>
        </div>
        {featured.error ? <ErrorState error={featured.error} onRetry={featured.reload} /> : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.loading ? <ListingGridSkeleton /> : featured.data.items.map((l) => <li key={l._id}><ListingCard listing={l} /></li>)}
          </ul>
        )}
      </section>

      {meta.data?.cities?.length > 0 && (
        <section className="bg-slate-50 py-16" aria-labelledby="cities-title">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="cities-title" className="text-2xl font-bold text-slate-900 sm:text-3xl">Explore by city</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-3">
              {meta.data.cities.slice(0, 6).map((c) => (
                <li key={c.name}>
                  <Link to={`/search?city=${encodeURIComponent(c.name)}`} className="group relative block aspect-[16/10] overflow-hidden rounded-2xl">
                    {c.image && <img src={c.image} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                    <span className="absolute bottom-4 left-4 text-white"><span className="block text-xl font-bold">{c.name}</span><span className="text-sm text-slate-200">{c.count} listings</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="why-title">
        <h2 id="why-title" className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Why search on Nestora</h2>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            [ShieldCheck, 'Reviewed listings', 'Every listing is checked by our team before it is published, and edits are re-reviewed.'],
            [Map, 'Search on the map', 'Switch to map view to see exactly where each property is, with prices on the pins.'],
            [Heart, 'Save and compare', 'Shortlist properties and contact agents directly. Your enquiries are kept in one place.'],
          ].map(([Icon, t, d]) => (
            <li key={t} className="rounded-2xl border border-slate-200 p-6">
              <Icon className="size-8 text-brand-600" aria-hidden="true" />
              <h3 className="mt-4 font-bold text-slate-900">{t}</h3>
              <p className="mt-1 text-slate-600">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-brand-700 p-8 text-white sm:flex-row sm:p-12">
          <div className="flex items-center gap-4">
            <Building2 className="hidden size-12 shrink-0 sm:block" aria-hidden="true" />
            <div>
              <h2 className="text-2xl font-bold">Are you an agent or owner?</h2>
              <p className="mt-1 text-brand-100">List properties for free and manage enquiries from one dashboard.</p>
            </div>
          </div>
          <Button to="/register" variant="secondary" size="lg">Start listing</Button>
        </div>
      </section>
    </>
  );
}
