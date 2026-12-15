import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/enquiryController.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many enquiries. Please try again later.' } });

router.post('/', limiter, optionalAuth, validate(c.enquirySchema), c.createEnquiry);
router.get('/sent', protect, c.sentEnquiries);
router.get('/', protect, authorize('agent', 'admin'), c.myEnquiries);
router.patch('/:id', protect, authorize('agent', 'admin'), validate(c.enquiryStatusSchema), c.updateEnquiry);

export default router;
