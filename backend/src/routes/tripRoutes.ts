import { Router } from 'express';
import { startTrip, completeTrip } from '../controllers/tripController';
import { requireAuth, requireCsrf } from '../middlewares/authMiddleware';

const router = Router();

router.post('/', requireAuth, requireCsrf, startTrip);
router.put('/:id/complete', requireAuth, requireCsrf, completeTrip);

export default router;
