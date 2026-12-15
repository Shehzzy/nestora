import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare } from 'lucide-react';
import ListingCard from '../components/listings/ListingCard';
import Button from '../components/ui/Button';
import { AsyncBoundary, EmptyState } from '../components/ui/States';
import { Badge } from '../components/ui/Misc';
import { useFetch } from '../hooks/useFetch';
import { useFavorites } from '../context/FavoritesContext';
import { api } from '../lib/api';
import { formatDateTime, capitalize } from '../lib/format';
import { priceLabel } from '../lib/listings';

export default function Saved() {
  const [tab, setTab] = useState('saved');
  const { ids } = useFavorites();
  const saved = useFetch(() => api.get('/favorites'), [ids.size]);
  const sent = useFetch(() => api.get('/enquiries/sent'), []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">My properties</h1>
      <div role="tablist" className="mt-6 flex gap-2 border-b border-slate-200">
        {[['saved', 'Saved', Heart], ['enquiries', 'My enquiries', MessageSquare]].map(([k, label, Icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <div className="mt-8">
        {tab === 'saved' ? (
          <AsyncBoundary state={saved}>
            {({ items }) => items.length === 0 ? (
              <EmptyState icon={Heart} title="No saved properties yet" text="Tap the heart on any listing to shortlist it here." action={<Button to="/search">Start searching</Button>} />
            ) : (
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((l) => <li key={l._id}><ListingCard listing={l} /></li>)}</ul>
            )}
          </AsyncBoundary>
        ) : (
          <AsyncBoundary state={sent}>
            {({ items }) => items.length === 0 ? (
              <EmptyState icon={MessageSquare} title="No enquiries yet" text="When you contact an agent while signed in, it shows up here." />
            ) : (
              <ul className="space-y-3">
                {items.map((e) => (
                  <li key={e._id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row">
                    {e.listing?.images?.[0] && <img src={e.listing.images[0]} alt="" className="h-24 w-full rounded-xl object-cover sm:w-36" />}
                    <div className="min-w-0 flex-1">
                      {e.listing ? <Link to={`/listing/${e.listing.slug}`} className="font-semibold text-slate-900 hover:text-brand-700">{e.listing.title}</Link> : <span className="text-slate-500">Listing removed</span>}
                      {e.listing && <p className="text-sm text-slate-500">{priceLabel(e.listing)} · Agent: {e.listing.agent?.name}</p>}
                      <p className="mt-2 text-sm text-slate-700">“{e.message}”</p>
                      <p className="mt-1 text-xs text-slate-500">Sent {formatDateTime(e.createdAt)}</p>
                    </div>
                    <Badge tone={e.status === 'new' ? 'blue' : e.status === 'contacted' ? 'green' : 'gray'} className="self-start">{e.status === 'new' ? 'Awaiting reply' : capitalize(e.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </AsyncBoundary>
        )}
      </div>
    </div>
  );
}
