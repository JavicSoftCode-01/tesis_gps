import { Router } from 'express';
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  getClientAuditByNationalId,
} from '../controllers/clientController';
import { requireAuth, requireCsrf, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.get('/', requireAuth, getClients);
router.get('/audit/:nationalId', requireAuth, getClientAuditByNationalId);
router.post('/', requireAuth, requireCsrf, createClient);
router.put('/:id', requireAuth, requireCsrf, updateClient);
router.delete('/:id', requireAuth, requireCsrf, requireAdmin, deleteClient);

export default router;
