import { Router } from 'express';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/listingController.js';

const router = Router();

// Agent & admin
router.get('/mine', protect, authorize('agent', 'admin'), c.myListings);
router.get('/mine/stats', protect, authorize('agent', 'admin'), c.agentStats);
router.get('/manage/:id', protect, authorize('agent', 'admin'), c.getMyListing);
router.post('/', protect, authorize('agent', 'admin'), validate(c.listingSchema), c.createListing);
router.put('/:id', protect, authorize('agent', 'admin'), validate(c.listingSchema), c.updateListing);
router.patch('/:id/status', protect, authorize('agent', 'admin'), validate(c.statusSchema), c.changeStatus);

// Admin
router.get('/admin/all', protect, authorize('admin'), c.adminListings);
router.get('/admin/stats', protect, authorize('admin'), c.adminStats);
router.patch('/:id/featured', protect, authorize('admin'), c.toggleFeatured);

// Public
router.get('/', c.searchListings);
router.get('/meta', c.listingMeta);
router.get('/featured', c.featuredListings);
router.get('/:slug', optionalAuth, c.getListing);

export default router;
