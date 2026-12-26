import { Router } from 'express';
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../controllers/vehicleController';
import { requireAuth, requireCsrf, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.get('/', requireAuth, getVehicles);
router.post('/', requireAuth, requireCsrf, createVehicle);
router.put('/:id', requireAuth, requireCsrf, updateVehicle);
router.delete('/:id', requireAuth, requireCsrf, requireAdmin, deleteVehicle);

export default router;
