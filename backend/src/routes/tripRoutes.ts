import { Router } from 'express';
import { startTrip, completeTrip } from '../controllers/tripController';

const router = Router();

router.post('/', startTrip);
router.put('/:id/complete', completeTrip);

export default router;
