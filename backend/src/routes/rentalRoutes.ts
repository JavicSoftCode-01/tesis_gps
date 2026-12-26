import { Router } from 'express';
import { startRental, endRental, getActiveRentals } from '../controllers/rentalController';
import { requireAuth, requireCsrf } from '../middlewares/authMiddleware';

const router = Router();

router.get('/active', requireAuth, getActiveRentals);
router.post('/', requireAuth, requireCsrf, startRental);
router.post('/:id/complete', requireAuth, requireCsrf, endRental);

export default router;
