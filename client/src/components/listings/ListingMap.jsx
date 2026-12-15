import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { shortPKR, priceLabel } from '../../lib/listings';

const PAKISTAN = [30.3753, 69.3451];

// Price-pill markers are HTML, so no marker image assets are needed.
const pill = (text, active) =>
  L.divIcon({
    className: '',
    html: `<span style="display:inline-block;transform:translate(-50%,-100%);white-space:nowrap;padding:3px 8px;border-radius:999px;font:700 12px/1.4 Inter,system-ui,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.25);background:${active ? '#0f172a' : '#fff'};color:${active ? '#fff' : '#0f172a'};border:1px solid #cbd5e1">${text}</span>`,
    iconSize: [0, 0],
  });

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
  }, [map, points]);
  return null;
}

/** Results map: one price pill per listing, popup with a link. */
export default function ListingMap({ listings, activeId, className = 'h-[520px]' }) {
  const withLoc = listings.filter((l) => l.location?.lat != null && l.location?.lng != null);
  const points = useMemo(() => withLoc.map((l) => [l.location.lat, l.location.lng]), [withLoc.map((l) => l._id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 ${className}`}>
      <MapContainer center={PAKISTAN} zoom={5} scrollWheelZoom className="size-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds points={points} />
        {withLoc.map((l) => (
          <Marker key={l._id} position={[l.location.lat, l.location.lng]} icon={pill(shortPKR(l.price), l._id === activeId)} title={l.title}>
            <Popup>
              <Link to={`/listing/${l.slug}`} className="block w-48">
                {l.images?.[0] && <img src={l.images[0]} alt="" className="mb-2 h-24 w-full rounded object-cover" />}
                <strong className="block text-sm text-slate-900">{priceLabel(l)}</strong>
                <span className="text-xs text-slate-600">{l.title}</span>
              </Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClickToSet({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}

/** Single-pin map. With onPick, clicking the map moves the pin (used in the listing form). */
export function PinMap({ value, onPick, className = 'h-72' }) {
  const pos = value?.lat != null ? [value.lat, value.lng] : null;
  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 ${className}`}>
      <MapContainer center={pos || PAKISTAN} zoom={pos ? 15 : 5} scrollWheelZoom={!!onPick} className="size-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {pos && <Marker position={pos} icon={pill('●', true)} />}
        {onPick && <ClickToSet onPick={onPick} />}
      </MapContainer>
    </div>
  );
}
