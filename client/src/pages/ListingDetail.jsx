import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BedDouble, Bath, Ruler, MapPin, CalendarDays, Sofa, Check, Phone, Mail, ChevronLeft, ChevronRight, Eye, Pencil, Send } from 'lucide-react';
import Button from '../components/ui/Button';
import ListingCard, { FavoriteButton } from '../components/listings/ListingCard';
import { PinMap } from '../components/listings/ListingMap';
import { Input, Textarea, FormError } from '../components/ui/Field';
import { PageLoader, ErrorState } from '../components/ui/States';
import { Badge } from '../components/ui/Misc';
import NotFound from './NotFound';
import { useFetch } from '../hooks/useFetch';
import { useForm } from '../hooks/useForm';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { priceLabel, areaLabel, TYPE_LABEL, STATUS_LABEL, STATUS_TONE } from '../lib/listings';

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  if (!images?.length) return null;
  const go = (d) => setI((v) => (v + d + images.length) % images.length);
  return (
    <div>
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
        <img src={images[i]} alt={`${title}, photo ${i + 1} of ${images.length}`} className="size-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronLeft className="size-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronRight className="size-5" /></button>
            <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/70 px-2.5 py-1 text-xs font-semibold text-white">{i + 1} / {images.length}</span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {images.map((src, idx) => (
            <button key={src + idx} type="button" onClick={() => setI(idx)} aria-label={`Show photo ${idx + 1}`} aria-current={idx === i} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 ${idx === i ? 'ring-brand-600' : 'ring-transparent opacity-70 hover:opacity-100'}`}>
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EnquiryForm({ listing }) {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const form = useForm({
    initial: { name: user?.name || '', email: user?.email || '', phone: user?.phone || '', message: `Hi, I’m interested in “${listing.title}”. Is it still available? I’d like to arrange a viewing.` },
    validate: (v) => ({
      name: v.name.trim().length < 2 ? 'Enter your name' : '',
      email: !/^\S+@\S+\.\S+$/.test(v.email) ? 'Enter a valid email' : '',
      message: v.message.trim().length < 10 ? 'Write a short message' : '',
    }),
    onSubmit: async (v) => {
      await api.post('/enquiries', { ...v, listing: listing._id });
      setSent(true);
    },
  });
  if (sent) {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
        <p className="font-semibold">Enquiry sent to {listing.agent?.name}.</p>
        <p className="mt-1">They’ll reply by email or phone.{user ? ' You can find it under Saved → My enquiries.' : ''}</p>
      </div>
    );
  }
  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-3">
      <FormError message={form.submitError} />
      <Input form={form} name="name" label="Name" required autoComplete="name" />
      <Input form={form} name="email" label="Email" type="email" required autoComplete="email" />
      <Input form={form} name="phone" label="Phone" type="tel" hint="Optional" autoComplete="tel" />
      <Textarea form={form} name="message" label="Message" rows={4} required />
      <Button type="submit" loading={form.submitting} className="w-full"><Send className="size-4" /> Send enquiry</Button>
    </form>
  );
}

export default function ListingDetail() {
  const { slug } = useParams();
  const state = useFetch(() => api.get(`/listings/${slug}`), [slug]);
  if (state.loading && !state.data) return <PageLoader />;
  if (state.error?.status === 404) return <NotFound />;
  if (state.error) return <div className="py-20"><ErrorState error={state.error} onRetry={state.reload} /></div>;
  const { listing: l, similar, agentListings, canEdit } = state.data;
  const live = l.status === 'approved';
  const facts = [
    [TYPE_LABEL[l.type], null],
    [areaLabel(l), Ruler],
    l.bedrooms > 0 && [`${l.bedrooms} bedrooms`, BedDouble],
    l.bathrooms > 0 && [`${l.bathrooms} bathrooms`, Bath],
    l.yearBuilt && [`Built ${l.yearBuilt}`, CalendarDays],
    l.furnished && ['Furnished', Sofa],
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link to="/search" className="hover:text-brand-700">Search</Link> / <Link to={`/search?city=${l.city}`} className="hover:text-brand-700">{l.city}</Link> / <span className="text-slate-700">{l.locality}</span>
      </nav>
      {!live && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <Badge tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Badge>
          {l.status === 'pending' && 'This listing is waiting for review and is not visible to the public yet.'}
          {l.status === 'rejected' && `Not published: ${l.rejectionReason}`}
          {['sold', 'rented'].includes(l.status) && `This property has been ${l.status}.`}
          {l.status === 'archived' && 'This listing is archived and hidden from search.'}
        </div>
      )}
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <Gallery images={l.images} title={l.title} />
          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-3xl font-extrabold text-slate-900">{priceLabel(l)}</p>
              <h1 className="mt-1 text-xl font-semibold text-slate-800 sm:text-2xl">{l.title}</h1>
              <p className="mt-1 flex items-center gap-1 text-slate-500"><MapPin className="size-4" /> {[l.address, l.locality, l.city].filter(Boolean).join(', ')}</p>
            </div>
            <div className="flex items-center gap-2">
              {canEdit && <Button variant="outline" to={`/agent/listings/${l._id}/edit`}><Pencil className="size-4" /> Edit</Button>}
              {l.status !== 'pending' && <FavoriteButton id={l._id} className="ring-1 ring-slate-200" />}
            </div>
          </div>
          <ul className="mt-6 flex flex-wrap gap-2">
            {facts.map(([label, Icon]) => <li key={label} className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700">{Icon && <Icon className="size-4" />} {label}</li>)}
          </ul>
          <section className="mt-8">
            <h2 className="text-lg font-bold text-slate-900">Description</h2>
            <div className="mt-2 space-y-3 leading-relaxed whitespace-pre-line text-slate-600">{l.description}</div>
          </section>
          {l.features?.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-bold text-slate-900">Features</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{l.features.map((f) => <li key={f} className="flex items-center gap-2 text-slate-700"><Check className="size-4 text-brand-600" /> {f}</li>)}</ul>
            </section>
          )}
          {l.location?.lat != null && (
            <section className="mt-8">
              <h2 className="text-lg font-bold text-slate-900">Location</h2>
              <PinMap value={l.location} className="mt-3 h-80" />
              <p className="mt-2 text-xs text-slate-500">Pin shows the approximate location provided by the agent.</p>
            </section>
          )}
          <p className="mt-6 flex items-center gap-4 text-xs text-slate-500">
            {l.approvedAt && <span>Listed {formatDate(l.approvedAt)}</span>}
            <span className="flex items-center gap-1"><Eye className="size-3.5" /> {l.views} views</span>
          </p>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{l.agent?.name?.[0]}</span>
              <div>
                <p className="font-bold text-slate-900">{l.agent?.name}</p>
                <p className="text-sm text-slate-500">{l.agent?.agency || 'Independent agent'} · {agentListings} live listings</p>
              </div>
            </div>
            {live && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {l.agent?.phone && <Button variant="outline" href={`tel:${l.agent.phone}`}><Phone className="size-4" /> Call</Button>}
                {l.agent?.email && <Button variant="outline" href={`mailto:${l.agent.email}?subject=${encodeURIComponent(l.title)}`}><Mail className="size-4" /> Email</Button>}
              </div>
            )}
            <div className="mt-5 border-t border-slate-100 pt-5">
              {live ? <EnquiryForm listing={l} /> : <p className="text-sm text-slate-500">Enquiries are closed for this listing.</p>}
            </div>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16" aria-labelledby="similar-title">
          <h2 id="similar-title" className="text-xl font-bold text-slate-900">Similar properties in {l.city}</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{similar.map((s) => <li key={s._id}><ListingCard listing={s} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
