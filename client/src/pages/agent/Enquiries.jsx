import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Mail, Phone } from 'lucide-react';
import { PageTitle, Badge } from '../../components/ui/Misc';
import { AsyncBoundary, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDateTime, capitalize } from '../../lib/format';
import { priceLabel } from '../../lib/listings';

const TONE = { new: 'blue', contacted: 'green', closed: 'gray' };

export default function Enquiries() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const state = useFetch(() => api.get('/enquiries', { status, all: user.role === 'admin' ? 'true' : '' }), [status]);
  const toast = useToast();

  const update = async (e, next) => {
    try {
      await api.patch(`/enquiries/${e._id}`, { status: next });
      state.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageTitle title="Enquiries" subtitle={user.role === 'admin' ? 'All enquiries across the platform' : 'Messages from people interested in your listings'} />
      <div role="group" aria-label="Filter" className="mb-4 flex gap-2">
        {['', 'new', 'contacted', 'closed'].map((k) => (
          <button key={k || 'all'} type="button" aria-pressed={status === k} onClick={() => setStatus(k)} className={`h-9 rounded-full px-4 text-sm font-semibold ${status === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}>{k ? capitalize(k) : 'All'}</button>
        ))}
      </div>
      <AsyncBoundary state={state}>
        {({ items }) => items.length === 0 ? <EmptyState icon={Inbox} title="No enquiries" text="When someone contacts you about a listing, it appears here." /> : (
          <ul className="space-y-3">
            {items.map((e) => (
              <li key={e._id} className={`rounded-2xl border bg-white p-5 ${e.status === 'new' ? 'border-brand-300' : 'border-slate-200'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{e.name} <Badge tone={TONE[e.status]} className="ml-1">{capitalize(e.status)}</Badge></p>
                    <p className="text-xs text-slate-500">{formatDateTime(e.createdAt)}</p>
                  </div>
                  {e.listing && <Link to={`/listing/${e.listing.slug}`} className="max-w-xs truncate text-sm font-medium text-brand-700 hover:underline">{e.listing.title} · {priceLabel(e.listing)}</Link>}
                </div>
                <p className="mt-3 whitespace-pre-line text-slate-700">{e.message}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm">
                  <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.listing?.title || 'your enquiry'}`)}`} onClick={() => e.status === 'new' && update(e, 'contacted')} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-50"><Mail className="size-4" /> {e.email}</a>
                  {e.phone && <a href={`tel:${e.phone}`} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-50"><Phone className="size-4" /> {e.phone}</a>}
                  <label className="ml-auto flex items-center gap-2 text-slate-600">Status
                    <select value={e.status} onChange={(ev) => update(e, ev.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </label>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncBoundary>
    </>
  );
}
