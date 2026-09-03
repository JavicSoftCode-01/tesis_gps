/**
 * Client Routes
 * 
 * @author Backend Engineering Team
 * @description Route definitions for client management and forensic auditing.
 */

import { Router } from 'express';
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  getClientAuditByNationalId,
} from '../controllers/clientController';

const router = Router();

// GET /api/clients - Retrieve all clients
router.get('/', getClients);

// GET /api/clients/audit/:nationalId - Audit driver history by Ecuadorian cedula
router.get('/audit/:nationalId', getClientAuditByNationalId);

// POST /api/clients - Register a new client with validations
router.post('/', createClient);

// PUT /api/clients/:id - Update client details
router.put('/:id', updateClient);

// DELETE /api/clients/:id - Retire a client
router.delete('/:id', deleteClient);

export default router;
