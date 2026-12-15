import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as c from '../controllers/favoriteController.js';

const router = Router();
router.use(protect);
router.get('/', c.listFavorites);
router.post('/:id', c.toggleFavorite);

export default router;
