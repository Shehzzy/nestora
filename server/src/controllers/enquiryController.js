import { z } from 'zod';
import { Enquiry } from '../models/Enquiry.js';
import { Listing } from '../models/Listing.js';
import { notFound, badRequest } from '../utils/ApiError.js';

export const enquirySchema = z.object({
  listing: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid listing'),
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  message: z.string().trim().min(10, 'Write a short message (10+ characters)').max(1500),
});
export const enquiryStatusSchema = z.object({ status: z.enum(['new', 'contacted', 'closed']) });

export async function createEnquiry(req, res) {
  const listing = await Listing.findOne({ _id: req.body.listing, status: 'approved' }).select('agent');
  if (!listing) throw notFound('Listing');
  if (req.user && String(listing.agent) === String(req.user._id)) throw badRequest('You can’t enquire about your own listing');
  const recent = await Enquiry.exists({ listing: listing._id, email: req.body.email, createdAt: { $gte: new Date(Date.now() - 10 * 60_000) } });
  if (recent) throw badRequest('You’ve already sent an enquiry for this property. The agent will be in touch.');
  const enquiry = await Enquiry.create({ ...req.body, agent: listing.agent, user: req.user?._id });
  res.status(201).json({ enquiry: { _id: enquiry._id, createdAt: enquiry.createdAt } });
}

export async function myEnquiries(req, res) {
  const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { agent: req.user._id };
  if (['new', 'contacted', 'closed'].includes(req.query.status)) filter.status = req.query.status;
  const items = await Enquiry.find(filter).populate('listing', 'title slug images price purpose').sort({ createdAt: -1 }).limit(200).lean();
  res.json({ items });
}

export async function sentEnquiries(req, res) {
  const items = await Enquiry.find({ user: req.user._id }).populate({ path: 'listing', select: 'title slug images price purpose city locality agent', populate: { path: 'agent', select: 'name agency' } }).sort({ createdAt: -1 }).lean();
  res.json({ items: items.map(({ email: _e, ...rest }) => rest) });
}

export async function updateEnquiry(req, res) {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.agent = req.user._id;
  const enquiry = await Enquiry.findOneAndUpdate(filter, { status: req.body.status }, { new: true });
  if (!enquiry) throw notFound('Enquiry');
  res.json({ enquiry });
}
