/**
 * Client Routes
 * 
 * @author Backend Engineering Team
 * @description Route definitions for client management and registration.
 */

import { Router } from 'express';
import { getClients, createClient } from '../controllers/clientController';

const router = Router();

// GET /api/clients - Retrieve all clients
router.get('/', getClients);

// POST /api/clients - Register a new client with validations
router.post('/', createClient);

export default router;
