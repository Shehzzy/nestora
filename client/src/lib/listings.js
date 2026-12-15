export const TYPE_LABEL = { house: 'House', apartment: 'Apartment', plot: 'Plot', commercial: 'Commercial', portion: 'Portion' };
export const UNIT_LABEL = { marla: 'Marla', kanal: 'Kanal', sqft: 'Sq. Ft.', sqyd: 'Sq. Yd.' };
export const STATUS_TONE = { pending: 'amber', approved: 'green', rejected: 'red', sold: 'violet', rented: 'violet', archived: 'gray' };
export const STATUS_LABEL = { pending: 'In review', approved: 'Live', rejected: 'Changes needed', sold: 'Sold', rented: 'Rented', archived: 'Archived' };
export const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar'];

const trim = (n) => String(Number(n.toFixed(2)));

/** 12500000 -> "1.25 Crore". Same rules as the server's formatPKR. */
export function formatPKR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  if (n >= 1e7) return `${trim(n / 1e7)} Crore`;
  if (n >= 1e5) return `${trim(n / 1e5)} Lakh`;
  return n.toLocaleString('en-US');
}

/** Short version for map pins: 1.25Cr, 85L, 45K. */
export function shortPKR(amount) {
  const n = Number(amount);
  if (n >= 1e7) return `${trim(n / 1e7)}Cr`;
  if (n >= 1e5) return `${trim(n / 1e5)}L`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return String(n);
}

export const priceLabel = (l) => `PKR ${formatPKR(l.price)}${l.purpose === 'rent' ? ' /month' : ''}`;
export const areaLabel = (l) => `${l.areaValue} ${UNIT_LABEL[l.areaUnit] || l.areaUnit}`;
