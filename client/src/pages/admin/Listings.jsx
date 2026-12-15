import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, X, Star, Pencil, ShieldCheck, Archive, RotateCcw } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { PageTitle, Badge, Pagination } from '../../components/ui/Misc';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { priceLabel, areaLabel, STATUS_LABEL, STATUS_TONE, TYPE_LABEL } from '../../lib/listings';

const REASONS = ['Photos are missing, unclear or not of this property.', 'Price looks incorrect. Please confirm the amount.', 'Please add the exact block / plot number and a map pin.', 'Description is too short or contains contact details.'];

/** Moderation queue and all-listings management for admins. */
export default function AdminListings() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const state = useFetch(() => api.get('/listings/admin/all', { status, page }), [status, page]);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(null);
  const toast = useToast();

  const setStatusFilter = (s) => setParams(s ? { status: s } : {});
  const act = async (l, next, extra = {}) => {
    setBusy(l._id);
    try {
      await api.patch(`/listings/${l._id}/status`, { status: next, ...extra });
      toast.success(`${next === 'approved' ? 'Approved' : next === 'rejected' ? 'Sent back to agent' : STATUS_LABEL[next]}: ${l.title}`);
      setRejecting(null);
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };
  const feature = async (l) => {
    try {
      const { listing } = await api.patch(`/listings/${l._id}/featured`);
      toast.success(listing.featured ? 'Featured on the home page' : 'Removed from featured');
      state.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageTitle title="Listings" subtitle="Review new listings and manage what’s live" actions={<Button to="/agent/listings/new">Add listing</Button>} />
      <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {['pending', '', 'approved', 'rejected', 'sold', 'rented', 'archived'].map((k) => (
          <button key={k || 'all'} type="button" aria-pressed={status === k} onClick={() => setStatusFilter(k)} className={`h-9 rounded-full px-4 text-sm font-semibold ${status === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {k ? STATUS_LABEL[k] : 'All'}
          </button>
        ))}
      </div>
      {state.loading && !state.data ? <PageLoader /> : state.error ? <ErrorState error={state.error} onRetry={state.reload} /> : state.data.items.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={status === 'pending' ? 'Nothing to review' : 'No listings'} text={status === 'pending' ? 'All submitted listings have been reviewed.' : undefined} />
      ) : (
        <>
          <ul className="space-y-4">
            {state.data.items.map((l) => (
              <li key={l._id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="flex shrink-0 gap-1.5 md:w-64">
                    {l.images.slice(0, 2).map((src, i) => <img key={src} src={src} alt={`Photo ${i + 1}`} className="h-24 w-1/2 rounded-lg object-cover md:h-28" />)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Badge>
                      {l.featured && <Badge tone="amber">Featured</Badge>}
                      <span className="text-xs text-slate-500">Submitted {formatDate(l.createdAt)} by {l.agent?.name}{l.agent?.agency ? ` (${l.agent.agency})` : ''}</span>
                    </div>
                    <Link to={`/listing/${l.slug}`} className="mt-1 block font-semibold text-slate-900 hover:text-brand-700">{l.title}</Link>
                    <p className="text-sm text-slate-600">{priceLabel(l)} · {TYPE_LABEL[l.type]} · {areaLabel(l)} · {l.locality}, {l.city} · {l.images.length} photos · {l.location?.lat != null ? 'map pin set' : 'no map pin'}</p>
                    {l.status === 'pending' && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{l.description}</p>}
                    {l.status === 'rejected' && <p className="mt-2 text-sm text-red-700">Reason: {l.rejectionReason}</p>}
                  </div>
                  <div className="flex flex-wrap items-start gap-2 md:w-48 md:flex-col md:items-stretch">
                    {['pending', 'rejected', 'archived'].includes(l.status) && <Button size="sm" loading={busy === l._id} onClick={() => act(l, 'approved')}>{l.status === 'archived' ? <><RotateCcw className="size-4" /> Restore</> : <><Check className="size-4" /> Approve</>}</Button>}
                    {['pending', 'approved'].includes(l.status) && <Button size="sm" variant="outline" className="text-red-600" onClick={() => { setReason(''); setRejecting(l); }}><X className="size-4" /> {l.status === 'approved' ? 'Unpublish' : 'Reject'}</Button>}
                    {l.status === 'approved' && <Button size="sm" variant="outline" onClick={() => feature(l)}><Star className={`size-4 ${l.featured ? 'fill-amber-400 text-amber-500' : ''}`} /> {l.featured ? 'Unfeature' : 'Feature'}</Button>}
                    {l.status === 'approved' && <Button size="sm" variant="ghost" onClick={() => act(l, 'archived')}><Archive className="size-4" /> Archive</Button>}
                    <Button size="sm" variant="ghost" to={`/agent/listings/${l._id}/edit`}><Pencil className="size-4" /> Edit</Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={state.data.page} pages={state.data.pages} onChange={(p) => setParams({ ...(status && { status }), page: String(p) })} />
        </>
      )}

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={rejecting?.status === 'approved' ? 'Unpublish listing' : 'Send back to agent'}
        footer={<><Button variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="danger" disabled={reason.trim().length < 5} loading={busy === rejecting?._id} onClick={() => act(rejecting, 'rejected', { reason })}>Send</Button></>}
      >
        <p className="text-sm text-slate-600">The agent sees this reason and can fix the listing and resubmit it.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {REASONS.map((r) => <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full border border-slate-200 px-3 py-1 text-left text-xs text-slate-600 hover:border-brand-400">{r}</button>)}
        </div>
        <label htmlFor="reject-reason" className="mt-4 block text-sm font-medium text-slate-700">Reason</label>
        <textarea id="reject-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm" />
      </Modal>
    </>
  );
}
