import { User } from '../models/User.js';
import { Listing } from '../models/Listing.js';
import { notFound } from '../utils/ApiError.js';

export async function listFavorites(req, res) {
  const user = await User.findById(req.user._id).populate({ path: 'favorites', select: 'title slug purpose type price areaValue areaUnit bedrooms bathrooms city locality images status featured' }).lean();
  // Keep sold/rented ones visible (marked) but drop listings that were taken down.
  const items = (user.favorites || []).filter((l) => l && ['approved', 'sold', 'rented'].includes(l.status));
  res.json({ items, ids: items.map((l) => l._id) });
}

export async function toggleFavorite(req, res) {
  const exists = await Listing.exists({ _id: req.params.id, status: { $in: ['approved', 'sold', 'rented'] } });
  if (!exists) throw notFound('Listing');
  const had = await User.exists({ _id: req.user._id, favorites: req.params.id });
  await User.updateOne({ _id: req.user._id }, had ? { $pull: { favorites: req.params.id } } : { $addToSet: { favorites: req.params.id } });
  res.json({ saved: !had });
}
