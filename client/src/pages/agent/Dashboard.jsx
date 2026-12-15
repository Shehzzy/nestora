import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Eye, MessageSquare, Building, Clock, Pencil, MoreHorizontal } from 'lucide-react';
import Button from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PageTitle, StatCard, Badge } from '../../components/ui/Misc';
import { AsyncBoundary, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { priceLabel, STATUS_LABEL, STATUS_TONE } from '../../lib/listings';

const ACTIONS = {
  approved: (l) => [l.purpose === 'sale' ? ['sold', 'Mark as sold'] : ['rented', 'Mark as rented'], ['archived', 'Archive']],
  pending: () => [['archived', 'Withdraw']],
  rejected: () => [['archived', 'Archive']],
  archived: () => [['pending', 'Relist (send for review)']],
};

export default function AgentDashboard() {
  const [status, setStatus] = useState('');
  const stats = useFetch(() => api.get('/listings/mine/stats'), []);
  const state = useFetch(() => api.get('/listings/mine', { status }), [status]);
  const [pending, setPending] = useState(null); // { listing, to, label }
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(null);
  const toast = useToast();

  const apply = async () => {
    setBusy(true);
    try {
      await api.patch(`/listings/${pending.listing._id}/status`, { status: pending.to });
      toast.success(`${pending.listing.title}: ${STATUS_LABEL[pending.to].toLowerCase()}`);
      state.reload();
      stats.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const s = stats.data;
  return (
    <>
      <PageTitle title="My listings" subtitle="Manage your properties and track interest" actions={<Button to="/agent/listings/new"><PlusCircle className="size-4" /> Add listing</Button>} />
      {s && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Building} label="Live listings" value={s.byStatus.approved || 0} />
          <StatCard icon={Clock} label="In review" value={s.byStatus.pending || 0} hint={s.byStatus.rejected ? `${s.byStatus.rejected} need changes` : undefined} tone="amber" />
          <StatCard icon={Eye} label="Total views" value={s.views} tone="blue" />
          <StatCard icon={MessageSquare} label="New enquiries" value={s.enquiries.new || 0} hint={<Link to="/agent/enquiries" className="underline">Open inbox</Link>} tone="violet" />
        </div>
      )}
      <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {['', 'approved', 'pending', 'rejected', 'sold', 'rented', 'archived'].map((k) => (
          <button key={k || 'all'} type="button" aria-pressed={status === k} onClick={() => setStatus(k)} className={`h-9 rounded-full px-4 text-sm font-semibold ${status === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {k ? STATUS_LABEL[k] : 'All'}
          </button>
        ))}
      </div>
      <AsyncBoundary state={state}>
        {({ items }) => items.length === 0 ? (
          <EmptyState icon={Building} title="No listings here" text="Add your first property. It goes live once our team has reviewed it." action={<Button to="/agent/listings/new">Add listing</Button>} />
        ) : (
          <ul className="space-y-3">
            {items.map((l) => (
              <li key={l._id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                <img src={l.images?.[0]} alt="" className="h-24 w-full rounded-xl object-cover sm:w-36" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Badge>
                    {l.featured && <Badge tone="amber">Featured</Badge>}
                  </div>
                  <Link to={`/listing/${l.slug}`} className="mt-1 block truncate font-semibold text-slate-900 hover:text-brand-700">{l.title}</Link>
                  <p className="text-sm text-slate-500">{priceLabel(l)} · {l.locality}, {l.city} · updated {formatDate(l.updatedAt)}</p>
                  {l.status === 'rejected' && l.rejectionReason && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">Reviewer: {l.rejectionReason} Edit the listing to resubmit.</p>}
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1" title="Views"><Eye className="size-4" /> {l.views}</span>
                  <Link to="/agent/enquiries" className="flex items-center gap-1 hover:text-brand-700" title="Enquiries"><MessageSquare className="size-4" /> {l.enquiries}{l.newEnquiries > 0 && <Badge tone="blue">{l.newEnquiries} new</Badge>}</Link>
                </div>
                <div className="relative flex items-center gap-1">
                  {!['sold', 'rented'].includes(l.status) && <Button size="sm" variant="outline" to={`/agent/listings/${l._id}/edit`}><Pencil className="size-4" /> Edit</Button>}
                  {ACTIONS[l.status] && (
                    <>
                      <button type="button" onClick={() => setMenu(menu === l._id ? null : l._id)} aria-label="More actions" aria-expanded={menu === l._id} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><MoreHorizontal className="size-5" /></button>
                      {menu === l._id && (
                        <ul className="absolute top-10 right-0 z-20 w-56 rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                          {ACTIONS[l.status](l).map(([to, label]) => (
                            <li key={to}><button type="button" onClick={() => { setMenu(null); setPending({ listing: l, to, label }); }} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">{label}</button></li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncBoundary>
      <ConfirmDialog open={!!pending} onClose={() => setPending(null)} onConfirm={apply} loading={busy} danger={pending?.to === 'archived'} title={pending ? `${pending.label}?` : ''} message={pending ? `“${pending.listing.title}”${['sold', 'rented'].includes(pending.to) ? ' will stay visible as closed, and enquiries will stop.' : pending.to === 'archived' ? ' will be hidden from search.' : ' will be sent to our team for review.'}` : ''} confirmLabel="Confirm" />
    </>
  );
}
