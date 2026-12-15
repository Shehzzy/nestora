/**
 * Pure listing rules for Nestora: price formatting in lakh/crore, area
 * conversion, search filters and the moderation workflow.
 * Unit-tested in tests/listings.test.js.
 */

export const PURPOSES = ['sale', 'rent'];
export const TYPES = ['house', 'apartment', 'plot', 'commercial', 'portion'];
export const AREA_UNITS = ['marla', 'kanal', 'sqft', 'sqyd'];
export const STATUSES = ['pending', 'approved', 'rejected', 'sold', 'rented', 'archived'];

// 1 marla is taken as 225 sq ft (the convention used by most housing societies);
// 1 kanal = 20 marla.
export const SQFT_PER = { sqft: 1, sqyd: 9, marla: 225, kanal: 4500 };

export function areaToSqft(value, unit) {
  if (!SQFT_PER[unit]) throw new Error(`Unknown area unit: ${unit}`);
  return Math.round(Number(value) * SQFT_PER[unit]);
}

const trim = (n) => String(Number(n.toFixed(2)));

/** 12500000 -> "1.25 Crore", 8500000 -> "85 Lakh", 45000 -> "45,000". */
export function formatPKR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  if (n >= 1e7) return `${trim(n / 1e7)} Crore`;
  if (n >= 1e5) return `${trim(n / 1e5)} Lakh`;
  return n.toLocaleString('en-US');
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const num = (v) => {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Turns public search params into a MongoDB filter. Only approved listings
 * are ever returned. Unknown or malformed values are ignored, never trusted.
 */
export function buildListingFilter(q = {}) {
  const filter = { status: 'approved' };
  if (PURPOSES.includes(q.purpose)) filter.purpose = q.purpose;
  if (TYPES.includes(q.type)) filter.type = q.type;
  if (q.city) filter.city = new RegExp(`^${escapeRegex(String(q.city).trim())}$`, 'i');

  const minPrice = num(q.minPrice);
  const maxPrice = num(q.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
  const beds = num(q.beds);
  if (beds) filter.bedrooms = { $gte: Math.floor(beds) };

  // Area filter is given in the user's chosen unit and compared in sq ft.
  const unit = SQFT_PER[q.areaUnit] ? q.areaUnit : 'marla';
  const minArea = num(q.minArea);
  const maxArea = num(q.maxArea);
  if (minArea !== undefined || maxArea !== undefined) {
    filter.areaSqft = {};
    if (minArea !== undefined) filter.areaSqft.$gte = areaToSqft(minArea, unit);
    if (maxArea !== undefined) filter.areaSqft.$lte = areaToSqft(maxArea, unit);
  }

  if (q.q && String(q.q).trim()) {
    const rx = new RegExp(escapeRegex(String(q.q).trim().slice(0, 80)), 'i');
    filter.$or = [{ title: rx }, { locality: rx }, { city: rx }];
  }

  // Map viewport: bounds=south,west,north,east
  if (q.bounds) {
    const b = String(q.bounds).split(',').map(Number);
    if (b.length === 4 && b.every(Number.isFinite) && b[0] < b[2] && b[1] < b[3]) {
      filter['location.lat'] = { $gte: b[0], $lte: b[2] };
      filter['location.lng'] = { $gte: b[1], $lte: b[3] };
    }
  }
  return filter;
}

export const SORTS = {
  newest: { featured: -1, approvedAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  'area-desc': { areaSqft: -1 },
};
export const sortFor = (key) => SORTS[key] || SORTS.newest;

/** Allowed status changes and who may make them. */
const TRANSITIONS = {
  admin: { pending: ['approved', 'rejected'], rejected: ['approved'], approved: ['archived', 'rejected'], archived: ['approved'] },
  agent: { approved: ['sold', 'rented', 'archived'], pending: ['archived'], rejected: ['archived'], archived: ['pending'] }, // agents can relist an archived listing (goes back to review)
};

export function canTransition(role, from, to, purpose) {
  const ok = TRANSITIONS[role]?.[from]?.includes(to) ?? false;
  if (!ok) return false;
  if (to === 'sold') return purpose === 'sale';
  if (to === 'rented') return purpose === 'rent';
  return true;
}

/** Edits to these fields by an agent send an approved listing back for review. */
export const REVIEWED_FIELDS = ['title', 'description', 'price', 'images', 'purpose', 'type', 'city', 'locality'];
export function needsReReview(before, changes) {
  return REVIEWED_FIELDS.some((f) => f in changes && JSON.stringify(changes[f]) !== JSON.stringify(before[f]));
}
