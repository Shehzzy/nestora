import { Link } from 'react-router-dom';
import { BedDouble, Bath, Ruler, MapPin, Heart } from 'lucide-react';
import { useFavorites } from '../../context/FavoritesContext';
import { priceLabel, areaLabel, TYPE_LABEL } from '../../lib/listings';

export function FavoriteButton({ id, className = '' }) {
  const { isSaved, toggle } = useFavorites();
  const saved = isSaved(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(String(id));
      }}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save property'}
      className={`relative z-10 grid size-10 place-items-center rounded-full bg-white/95 shadow transition hover:scale-105 ${className}`}
    >
      <Heart className={`size-5 ${saved ? 'fill-red-500 text-red-500' : 'text-slate-700'}`} />
    </button>
  );
}

export default function ListingCard({ listing: l, onHover }) {
  const closed = ['sold', 'rented'].includes(l.status);
  return (
    <article onMouseEnter={() => onHover?.(l._id)} onMouseLeave={() => onHover?.(null)} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {l.images?.[0] && <img src={l.images[0]} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold text-white ${l.purpose === 'rent' ? 'bg-violet-600' : 'bg-brand-600'}`}>For {l.purpose}</span>
          {l.featured && !closed && <span className="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-900">Featured</span>}
          {closed && <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white capitalize">{l.status}</span>}
        </div>
        <FavoriteButton id={l._id} className="absolute top-3 right-3" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-lg font-extrabold text-slate-900">{priceLabel(l)}</p>
        <h3 className="mt-1 line-clamp-2 font-semibold text-slate-800">
          <Link to={`/listing/${l.slug}`} className="after:absolute after:inset-0">{l.title}</Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin className="size-3.5 shrink-0" /> {l.locality}, {l.city}</p>
        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <li className="font-medium text-slate-700">{TYPE_LABEL[l.type]}</li>
          {l.bedrooms > 0 && <li className="flex items-center gap-1"><BedDouble className="size-4" /> {l.bedrooms}<span className="sr-only"> bedrooms</span></li>}
          {l.bathrooms > 0 && <li className="flex items-center gap-1"><Bath className="size-4" /> {l.bathrooms}<span className="sr-only"> bathrooms</span></li>}
          <li className="flex items-center gap-1"><Ruler className="size-4" /> {areaLabel(l)}</li>
        </ul>
      </div>
    </article>
  );
}

export function ListingGridSkeleton({ count = 6 }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} className="overflow-hidden rounded-2xl border border-slate-200">
      <div className="aspect-[4/3] animate-pulse bg-slate-100" />
      <div className="space-y-2 p-4"><div className="h-5 w-1/2 animate-pulse rounded bg-slate-100" /><div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" /></div>
    </li>
  ));
}
