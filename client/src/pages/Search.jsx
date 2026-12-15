import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, Map as MapIcon, SlidersHorizontal, X, SearchX } from 'lucide-react';
import ListingCard, { ListingGridSkeleton } from '../components/listings/ListingCard';
import ListingMap from '../components/listings/ListingMap';
import { Pagination } from '../components/ui/Misc';
import { ErrorState, EmptyState } from '../components/ui/States';
import Button from '../components/ui/Button';
import { useFetch } from '../hooks/useFetch';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../lib/api';
import { CITIES, TYPE_LABEL, UNIT_LABEL } from '../lib/listings';

const FILTER_KEYS = ['purpose', 'city', 'type', 'minPrice', 'maxPrice', 'beds', 'minArea', 'maxArea', 'areaUnit', 'q'];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const [hovered, setHovered] = useState(null);
  const get = (k) => params.get(k) || '';
  const view = get('view') === 'map' ? 'map' : 'list';
  const page = Number(get('page')) || 1;
  const query = Object.fromEntries(FILTER_KEYS.map((k) => [k, get(k)]));
  const dq = useDebounce(query.q, 300);
  const key = JSON.stringify({ ...query, q: dq, sort: get('sort'), page, view });
  const state = useFetch(() => api.get('/listings', { ...query, q: dq, sort: get('sort'), page, view }), [key]);

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next, { replace: k === 'q' });
  };
  const clear = () => setParams(new URLSearchParams(view === 'map' ? { view: 'map' } : {}));
  const active = FILTER_KEYS.filter((k) => k !== 'areaUnit' && get(k)).length;
  const ctl = 'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15';

  const heading = `${get('type') ? TYPE_LABEL[get('type')] + 's' : 'Properties'} ${get('purpose') === 'rent' ? 'for rent' : get('purpose') === 'sale' ? 'for sale' : ''} ${get('city') ? `in ${get('city')}` : ''}`.replace(/\s+/g, ' ').trim();

  const filters = (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Purpose</legend>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
          {[['', 'Any'], ['sale', 'Buy'], ['rent', 'Rent']].map(([v, l]) => (
            <button key={l} type="button" aria-pressed={get('purpose') === v} onClick={() => set('purpose', v)} className={`h-8 rounded-md text-sm font-semibold ${get('purpose') === v ? 'bg-white shadow' : 'text-slate-600'}`}>{l}</button>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold text-slate-900">Keyword
        <input type="search" value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder="Area, society or title" className={`${ctl} mt-1.5 font-normal`} />
      </label>
      <label className="block text-sm font-semibold text-slate-900">City
        <select value={get('city')} onChange={(e) => set('city', e.target.value)} className={`${ctl} mt-1.5 font-normal`}>
          <option value="">All cities</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold text-slate-900">Property type
        <select value={get('type')} onChange={(e) => set('type', e.target.value)} className={`${ctl} mt-1.5 font-normal`}>
          <option value="">All types</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Price (PKR)</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={get('minPrice')} onChange={(e) => set('minPrice', e.target.value)} className={ctl} />
          <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={get('maxPrice')} onChange={(e) => set('maxPrice', e.target.value)} className={ctl} />
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Bedrooms</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['', '1', '2', '3', '4', '5'].map((b) => (
            <button key={b || 'any'} type="button" aria-pressed={get('beds') === b} onClick={() => set('beds', b)} className={`h-9 min-w-10 rounded-lg border px-2 text-sm font-semibold ${get('beds') === b ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 hover:border-brand-400'}`}>{b ? `${b}+` : 'Any'}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Area</legend>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          <input type="number" min="0" placeholder="Min" aria-label="Minimum area" value={get('minArea')} onChange={(e) => set('minArea', e.target.value)} className={ctl} />
          <input type="number" min="0" placeholder="Max" aria-label="Maximum area" value={get('maxArea')} onChange={(e) => set('maxArea', e.target.value)} className={ctl} />
          <select aria-label="Area unit" value={get('areaUnit') || 'marla'} onChange={(e) => set('areaUnit', e.target.value)} className={ctl}>
            {Object.entries(UNIT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </fieldset>
      {active > 0 && <Button variant="ghost" className="w-full" onClick={clear}>Clear all filters</Button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-slate-500" aria-live="polite">{state.data ? `${state.data.total} ${state.data.total === 1 ? 'result' : 'results'}${view === 'map' ? ' with a map location' : ''}` : 'Searching…'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowFilters(true)} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold lg:hidden"><SlidersHorizontal className="size-4" /> Filters{active ? ` (${active})` : ''}</button>
          <select value={get('sort')} onChange={(e) => set('sort', e.target.value)} aria-label="Sort" className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="area-desc">Largest area</option>
          </select>
          <div role="group" aria-label="View" className="flex rounded-lg border border-slate-300 p-0.5">
            <button type="button" aria-pressed={view === 'list'} onClick={() => set('view', '')} className={`flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold ${view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}><LayoutGrid className="size-4" /> List</button>
            <button type="button" aria-pressed={view === 'map'} onClick={() => set('view', 'map')} className={`flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold ${view === 'map' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}><MapIcon className="size-4" /> Map</button>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">{filters}</aside>
        {showFilters && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowFilters(false)} />
            <div className="absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto bg-white p-5">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Filters</h2><button type="button" onClick={() => setShowFilters(false)} aria-label="Close filters" className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"><X className="size-5" /></button></div>
              {filters}
              <Button className="mt-6 w-full" onClick={() => setShowFilters(false)}>Show results</Button>
            </div>
          </div>
        )}

        <section aria-label="Results">
          {state.error ? (
            <ErrorState error={state.error} onRetry={state.reload} />
          ) : view === 'map' ? (
            <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
              <ListingMap listings={state.data?.items || []} activeId={hovered} className="h-[70vh] min-h-[420px]" />
              <ul className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
                {(state.data?.items || []).map((l) => <li key={l._id}><ListingCard listing={l} onHover={setHovered} /></li>)}
              </ul>
            </div>
          ) : state.loading && !state.data ? (
            <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"><ListingGridSkeleton /></ul>
          ) : state.data.items.length === 0 ? (
            <EmptyState icon={SearchX} title="No properties match your search" text="Try removing a filter or widening your budget." action={active > 0 && <Button variant="outline" onClick={clear}>Clear filters</Button>} />
          ) : (
            <>
              <ul className={`grid gap-6 sm:grid-cols-2 xl:grid-cols-3 transition ${state.loading ? 'opacity-60' : ''}`}>
                {state.data.items.map((l) => <li key={l._id}><ListingCard listing={l} /></li>)}
              </ul>
              <Pagination page={state.data.page} pages={state.data.pages} onChange={(p) => { set('page', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
