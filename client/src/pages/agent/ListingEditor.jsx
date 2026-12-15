import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, ArrowUp, Info, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea, FormError } from '../../components/ui/Field';
import { Card, PageTitle } from '../../components/ui/Misc';
import { PageLoader, ErrorState } from '../../components/ui/States';
import { PinMap } from '../../components/listings/ListingMap';
import { useForm } from '../../hooks/useForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { CITIES, TYPE_LABEL, UNIT_LABEL, formatPKR } from '../../lib/listings';

const blank = { title: '', description: '', purpose: 'sale', type: 'house', price: '', areaValue: '', areaUnit: 'marla', bedrooms: 3, bathrooms: 3, city: 'Lahore', locality: '', address: '', yearBuilt: '', furnished: false };
const SUGGESTED = ['Parking', 'Lawn', 'Servant quarter', 'Basement', 'Solar panels', 'Lift', 'Backup generator', 'Gas available', 'Corner', 'Park facing', 'Near mosque', 'Security'];

function Editor({ listing }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [images, setImages] = useState(listing?.images || []);
  const [imageUrl, setImageUrl] = useState('');
  const [features, setFeatures] = useState(listing?.features || []);
  const [feature, setFeature] = useState('');
  const [location, setLocation] = useState(listing?.location?.lat != null ? listing.location : null);
  const [extraErrors, setExtraErrors] = useState({});

  const form = useForm({
    initial: listing ? { ...blank, ...listing, yearBuilt: listing.yearBuilt ?? '', address: listing.address || '' } : blank,
    validate: (v) => {
      const e = {
        title: v.title.trim().length < 10 ? 'At least 10 characters' : '',
        description: v.description.trim().length < 40 ? 'At least 40 characters' : '',
        price: !(Number(v.price) > 0) ? 'Enter a price' : '',
        areaValue: !(Number(v.areaValue) > 0) ? 'Enter the area' : '',
        locality: v.locality.trim().length < 2 ? 'Enter the area / society' : '',
      };
      setExtraErrors({ images: images.length ? '' : 'Add at least one photo URL' });
      return images.length ? e : { ...e, imageUrl: 'Add at least one photo URL' };
    },
    onSubmit: async (v) => {
      const body = {
        title: v.title, description: v.description, purpose: v.purpose, type: v.type,
        price: Number(v.price), areaValue: Number(v.areaValue), areaUnit: v.areaUnit,
        bedrooms: Number(v.bedrooms) || 0, bathrooms: Number(v.bathrooms) || 0,
        city: v.city, locality: v.locality, address: v.address,
        yearBuilt: v.yearBuilt === '' ? null : Number(v.yearBuilt),
        furnished: !!v.furnished, images, features, location,
      };
      try {
        const res = listing ? await api.put(`/listings/${listing._id}`, body) : await api.post('/listings', body);
        toast.success(res.message);
        navigate(user.role === 'admin' ? '/admin/listings' : '/agent');
      } catch (err) {
        if (err.details?.images || Object.keys(err.details || {}).some((k) => k.startsWith('images'))) setExtraErrors({ images: err.details.images || 'Check the photo URLs' });
        throw err;
      }
    },
  });

  const addImage = () => {
    const u = imageUrl.trim();
    if (!/^https:\/\/\S+$/i.test(u)) return setExtraErrors({ images: 'Paste a full https:// image link' });
    if (images.includes(u)) return setExtraErrors({ images: 'That photo is already added' });
    if (images.length >= 12) return setExtraErrors({ images: 'Up to 12 photos' });
    setImages([...images, u]);
    setImageUrl('');
    setExtraErrors({});
    form.setErrors?.((e) => ({ ...e, imageUrl: undefined }));
  };
  const addFeature = (f) => {
    const t = f.trim();
    if (t && !features.includes(t) && features.length < 20) setFeatures([...features, t]);
    setFeature('');
  };
  const noRooms = ['plot', 'commercial'].includes(form.values.type);

  return (
    <form noValidate onSubmit={form.handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <FormError message={form.submitError} />
        <Card className="space-y-4 p-5">
          <h2 className="font-bold text-slate-900">Basics</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select form={form} name="purpose" label="Purpose" options={[{ value: 'sale', label: 'For sale' }, { value: 'rent', label: 'For rent' }]} />
            <Select form={form} name="type" label="Property type" options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
          </div>
          <Input form={form} name="title" label="Title" required placeholder="e.g. 10 Marla Brand New House near Park, Bahria Town" />
          <Textarea form={form} name="description" label="Description" required rows={7} hint={`${form.values.description.trim().length} characters. Describe layout, condition, nearby schools and markets.`} />
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold text-slate-900">Price and size</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input form={form} name="price" label={form.values.purpose === 'rent' ? 'Monthly rent (PKR)' : 'Price (PKR)'} type="number" min="0" inputMode="numeric" required hint={Number(form.values.price) > 0 ? `= PKR ${formatPKR(form.values.price)}` : undefined} />
            <div className="grid grid-cols-[1fr_120px] gap-2">
              <Input form={form} name="areaValue" label="Area" type="number" min="0" step="any" required />
              <Select form={form} name="areaUnit" label="Unit" options={Object.entries(UNIT_LABEL).map(([value, label]) => ({ value, label }))} />
            </div>
            {!noRooms && <Input form={form} name="bedrooms" label="Bedrooms" type="number" min="0" max="50" />}
            <Input form={form} name="bathrooms" label="Bathrooms" type="number" min="0" max="50" />
            {form.values.type !== 'plot' && <Input form={form} name="yearBuilt" label="Year built" type="number" min="1900" hint="Optional" />}
            {!noRooms && <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="furnished" checked={!!form.values.furnished} onChange={form.handleChange} className="size-4 accent-brand-600" /> Furnished</label>}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold text-slate-900">Location</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select form={form} name="city" label="City" options={CITIES} />
            <Input form={form} name="locality" label="Area / society" required placeholder="e.g. DHA Phase 6" />
            <Input form={form} name="address" label="Street / block" hint="Optional. Shown on the listing." className="sm:col-span-2" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">Map pin <span className="font-normal text-slate-500">· click the map to place it (optional, needed for map search)</span></p>
            <PinMap value={location} onPick={setLocation} className="mt-2 h-80" />
            {location && <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">{location.lat}, {location.lng} <button type="button" onClick={() => setLocation(null)} className="font-semibold text-red-600 hover:underline">Remove pin</button></p>}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold text-slate-900">Features</h2>
          <div className="flex flex-wrap gap-2">
            {features.map((f) => <span key={f} className="flex items-center gap-1 rounded-full bg-brand-50 py-1 pr-1 pl-3 text-sm text-brand-800">{f}<button type="button" onClick={() => setFeatures(features.filter((x) => x !== f))} aria-label={`Remove ${f}`} className="grid size-6 place-items-center rounded-full hover:bg-brand-100"><X className="size-3.5" /></button></span>)}
          </div>
          <div className="flex gap-2">
            <input value={feature} onChange={(e) => setFeature(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature(feature))} maxLength={40} placeholder="Add a feature" aria-label="New feature" className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
            <Button variant="secondary" onClick={() => addFeature(feature)}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED.filter((s) => !features.includes(s)).map((s) => <button key={s} type="button" onClick={() => addFeature(s)} className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs text-slate-600 hover:border-brand-400 hover:text-brand-700">+ {s}</button>)}
          </div>
        </Card>
      </div>

      <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <Card className="space-y-4 p-5">
          <h2 className="font-bold text-slate-900">Photos <span className="font-normal text-slate-500">({images.length}/12)</span></h2>
          <p className="flex gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><Info className="size-4 shrink-0" /> Paste links to images hosted online (https://). The first photo is the cover.</p>
          <div className="flex gap-2">
            <input id="f-imageUrl" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addImage())} placeholder="https://…" aria-label="Image URL" aria-invalid={extraErrors.images ? 'true' : undefined} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
            <Button variant="secondary" onClick={addImage}><Plus className="size-4" /></Button>
          </div>
          {extraErrors.images && <p className="text-sm text-red-600">{extraErrors.images}</p>}
          <ul className="grid grid-cols-2 gap-2">
            {images.map((src, i) => (
              <li key={src} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                {i === 0 && <span className="absolute top-1 left-1 rounded bg-slate-900/80 px-1.5 text-[10px] font-bold text-white">COVER</span>}
                <span className="absolute right-1 bottom-1 flex gap-1">
                  {i > 0 && <button type="button" onClick={() => setImages([src, ...images.filter((x) => x !== src)])} aria-label="Make cover photo" className="grid size-7 place-items-center rounded bg-white/90 shadow"><ArrowUp className="size-3.5" /></button>}
                  <button type="button" onClick={() => setImages(images.filter((x) => x !== src))} aria-label={`Remove photo ${i + 1}`} className="grid size-7 place-items-center rounded bg-white/90 text-red-600 shadow"><Trash2 className="size-3.5" /></button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-3 p-5">
          {user.role !== 'admin' && <p className="text-sm text-slate-600">{listing?.status === 'approved' ? 'Changing the title, description, price, photos or location sends the listing back for a quick review.' : 'New listings are reviewed by our team, usually within a day.'}</p>}
          <Button type="submit" loading={form.submitting} className="w-full">{listing ? 'Save changes' : user.role === 'admin' ? 'Publish listing' : 'Submit for review'}</Button>
          <Button variant="ghost" to={user.role === 'admin' ? '/admin/listings' : '/agent'} className="w-full">Cancel</Button>
        </Card>
      </div>
    </form>
  );
}

export default function ListingEditor() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: !!id, error: null, listing: null });
  useEffect(() => {
    if (!id) return;
    api.get(`/listings/manage/${id}`).then((r) => setState({ loading: false, error: null, listing: r.listing })).catch((error) => setState({ loading: false, error, listing: null }));
  }, [id]);

  return (
    <>
      <Link to="/agent" className="text-sm text-slate-500 hover:text-brand-700">← My listings</Link>
      <PageTitle title={id ? 'Edit listing' : 'Add a listing'} subtitle={id ? state.listing?.title : 'Fill in the details buyers look for first'} />
      {state.loading ? <PageLoader /> : state.error ? <ErrorState error={state.error} /> : <Editor listing={state.listing} />}
    </>
  );
}
