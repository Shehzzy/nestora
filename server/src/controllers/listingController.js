import { z } from 'zod';
import { Listing } from '../models/Listing.js';
import { Enquiry } from '../models/Enquiry.js';
import { User } from '../models/User.js';
import { ApiError, notFound, badRequest, forbidden } from '../utils/ApiError.js';
import { parsePagination, paginated } from '../utils/pagination.js';
import { PURPOSES, TYPES, AREA_UNITS, STATUSES, areaToSqft, slugify, buildListingFilter, sortFor, canTransition, needsReReview } from '../lib/listings.js';

const url = z.string().trim().url('Enter a valid image URL').refine((u) => /^https:\/\//i.test(u), 'Image URLs must start with https://');

export const listingSchema = z.object({
  title: z.string().trim().min(10, 'Title should be at least 10 characters').max(120),
  description: z.string().trim().min(40, 'Describe the property in at least 40 characters').max(5000),
  purpose: z.enum(PURPOSES),
  type: z.enum(TYPES),
  price: z.coerce.number({ invalid_type_error: 'Enter a price' }).positive('Enter a price').max(1e11),
  areaValue: z.coerce.number().positive('Enter the area').max(1e7),
  areaUnit: z.enum(AREA_UNITS),
  bedrooms: z.coerce.number().int().min(0).max(50).default(0),
  bathrooms: z.coerce.number().int().min(0).max(50).default(0),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  locality: z.string().trim().min(2, 'Enter the area / society').max(100),
  address: z.string().trim().max(200).optional().or(z.literal('')),
  location: z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).nullable().optional(),
  images: z.array(url).min(1, 'Add at least one photo').max(12, 'Up to 12 photos'),
  features: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  yearBuilt: z.union([z.coerce.number().int().min(1900).max(new Date().getFullYear() + 3), z.literal(''), z.null()]).optional(),
  furnished: z.boolean().default(false),
});

export const statusSchema = z.object({ status: z.enum(STATUSES), reason: z.string().trim().max(300).optional() });

const PUBLIC_AGENT = 'name phone email agency createdAt';
const CARD_FIELDS = 'title slug purpose type price areaValue areaUnit bedrooms bathrooms city locality images featured location approvedAt status';

async function uniqueSlug(title, ignoreId) {
  const base = slugify(title) || 'listing';
  let slug = base;
  for (let i = 2; await Listing.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) }); i++) slug = `${base}-${i}`;
  return slug;
}

function clean(body) {
  const data = { ...body };
  if (data.yearBuilt === '' || data.yearBuilt === null) data.yearBuilt = undefined;
  if (data.areaValue && data.areaUnit) data.areaSqft = areaToSqft(data.areaValue, data.areaUnit);
  if (['plot', 'commercial'].includes(data.type)) data.bedrooms = 0;
  return data;
}

// ---------- Public ----------

export async function searchListings(req, res) {
  const filter = buildListingFilter(req.query);
  if (req.query.view === 'map') {
    // Map view: lightweight pins, capped.
    const items = await Listing.find({ ...filter, 'location.lat': filter['location.lat'] || { $exists: true } }).select('title slug price purpose type location images bedrooms areaValue areaUnit locality city').sort(sortFor(req.query.sort)).limit(300).lean();
    return res.json({ items, total: items.length, page: 1, pages: 1 });
  }
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 48 });
  const [items, total] = await Promise.all([Listing.find(filter).select(CARD_FIELDS).sort(sortFor(req.query.sort)).skip(skip).limit(limit).lean(), Listing.countDocuments(filter)]);
  res.json(paginated(items, total, page, limit));
}

export async function listingMeta(_req, res) {
  const cities = await Listing.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: '$city', count: { $sum: 1 }, image: { $first: '$images' } } }, { $sort: { count: -1 } }]);
  const [forSale, forRent] = await Promise.all([Listing.countDocuments({ status: 'approved', purpose: 'sale' }), Listing.countDocuments({ status: 'approved', purpose: 'rent' })]);
  res.json({ cities: cities.map((c) => ({ name: c._id, count: c.count, image: c.image?.[0] })), counts: { sale: forSale, rent: forRent } });
}

export async function featuredListings(_req, res) {
  const items = await Listing.find({ status: 'approved' }).select(CARD_FIELDS).sort({ featured: -1, approvedAt: -1 }).limit(6).lean();
  res.json({ items });
}

export async function getListing(req, res) {
  const listing = await Listing.findOne({ slug: req.params.slug }).populate('agent', PUBLIC_AGENT).lean();
  if (!listing) throw notFound('Listing');
  const isOwner = req.user && String(listing.agent?._id) === String(req.user._id);
  const isAdmin = req.user?.role === 'admin';
  const publicStatuses = ['approved', 'sold', 'rented'];
  if (!publicStatuses.includes(listing.status) && !isOwner && !isAdmin) throw notFound('Listing');

  if (listing.status === 'approved' && !isOwner) await Listing.updateOne({ _id: listing._id }, { $inc: { views: 1 } });
  const [similar, agentListings] = await Promise.all([
    Listing.find({ _id: { $ne: listing._id }, status: 'approved', city: listing.city, purpose: listing.purpose, type: listing.type }).select(CARD_FIELDS).limit(3).lean(),
    Listing.countDocuments({ agent: listing.agent?._id, status: 'approved' }),
  ]);
  const saved = req.user ? (await User.exists({ _id: req.user._id, favorites: listing._id })) !== null : false;
  res.json({ listing, similar, agentListings, saved, canEdit: isOwner || isAdmin });
}

// ---------- Agent ----------

export async function myListings(req, res) {
  const filter = { agent: req.user._id };
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const items = await Listing.find(filter).select(`${CARD_FIELDS} views rejectionReason createdAt updatedAt`).sort({ updatedAt: -1 }).lean();
  const enquiryCounts = await Enquiry.aggregate([{ $match: { agent: req.user._id } }, { $group: { _id: '$listing', total: { $sum: 1 }, fresh: { $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] } } } }]);
  const byId = new Map(enquiryCounts.map((e) => [String(e._id), e]));
  res.json({ items: items.map((l) => ({ ...l, enquiries: byId.get(String(l._id))?.total || 0, newEnquiries: byId.get(String(l._id))?.fresh || 0 })) });
}

export async function agentStats(req, res) {
  const [byStatus, views, enquiries] = await Promise.all([
    Listing.aggregate([{ $match: { agent: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Listing.aggregate([{ $match: { agent: req.user._id } }, { $group: { _id: null, views: { $sum: '$views' } } }]),
    Enquiry.aggregate([{ $match: { agent: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    views: views[0]?.views || 0,
    enquiries: Object.fromEntries(enquiries.map((s) => [s._id, s.count])),
  });
}

export async function getMyListing(req, res) {
  const listing = await Listing.findById(req.params.id).lean();
  if (!listing) throw notFound('Listing');
  if (String(listing.agent) !== String(req.user._id) && req.user.role !== 'admin') throw notFound('Listing');
  res.json({ listing });
}

export async function createListing(req, res) {
  const data = clean(req.body);
  // Admins publish directly; agent listings wait for moderation.
  const approved = req.user.role === 'admin';
  const listing = await Listing.create({ ...data, slug: await uniqueSlug(data.title), agent: req.user._id, status: approved ? 'approved' : 'pending', approvedAt: approved ? new Date() : undefined });
  res.status(201).json({ listing, message: approved ? 'Listing published' : 'Listing submitted for review' });
}

export async function updateListing(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw notFound('Listing');
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && String(listing.agent) !== String(req.user._id)) throw notFound('Listing');
  if (['sold', 'rented'].includes(listing.status) && !isAdmin) throw badRequest('Closed listings can’t be edited');

  const data = clean(req.body);
  let message = 'Listing updated';
  if (!isAdmin && listing.status === 'approved' && needsReReview(listing.toObject(), data)) {
    data.status = 'pending';
    message = 'Changes saved. The listing is back in review and hidden until approved.';
  }
  if (!isAdmin && listing.status === 'rejected') {
    data.status = 'pending';
    data.rejectionReason = undefined;
    message = 'Changes saved and resubmitted for review';
  }
  if (data.title && data.title !== listing.title) data.slug = await uniqueSlug(data.title, listing._id);
  Object.assign(listing, data);
  await listing.save();
  res.json({ listing, message });
}

export async function changeStatus(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw notFound('Listing');
  const role = req.user.role;
  if (role === 'agent' && String(listing.agent) !== String(req.user._id)) throw notFound('Listing');
  const { status, reason } = req.body;
  if (!canTransition(role, listing.status, status, listing.purpose)) {
    throw new ApiError(409, `Can’t change a ${listing.status} listing to ${status}`);
  }
  if (status === 'rejected' && !reason) throw badRequest('Give a reason so the agent can fix it', { reason: 'Required when rejecting' });
  listing.status = status;
  listing.rejectionReason = status === 'rejected' ? reason : undefined;
  if (status === 'approved' && !listing.approvedAt) listing.approvedAt = new Date();
  await listing.save();
  res.json({ listing });
}

// ---------- Admin ----------

export async function adminListings(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Listing.find(filter).populate('agent', 'name email agency').select(`${CARD_FIELDS} views rejectionReason createdAt description`).sort({ status: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Listing.countDocuments(filter),
  ]);
  res.json(paginated(items, total, page, limit));
}

export async function toggleFeatured(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw notFound('Listing');
  if (listing.status !== 'approved') throw forbidden('Only live listings can be featured');
  listing.featured = !listing.featured;
  await listing.save();
  res.json({ listing });
}

export async function adminStats(_req, res) {
  const [byStatus, users, enquiries, cities, recentEnq] = await Promise.all([
    Listing.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Enquiry.countDocuments(),
    Listing.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: '$city', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } }, { $sort: { count: -1 } }]),
    Enquiry.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 86_400_000) } }),
  ]);
  res.json({
    listings: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    users: Object.fromEntries(users.map((u) => [u._id, u.count])),
    enquiries,
    enquiriesThisWeek: recentEnq,
    cities: cities.map((c) => ({ city: c._id, count: c.count })),
  });
}
