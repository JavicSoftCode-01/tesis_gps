/**
 * Vehicle Routes
 * 
 * @author Backend Engineering Team
 * @description REST API routes for vehicle inventory management.
 */

import { Router } from 'express';
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../controllers/vehicleController';

const router = Router();

// GET /api/vehicles - List all vehicles
router.get('/', getVehicles);

// POST /api/vehicles - Create a vehicle
router.post('/', createVehicle);

// PUT /api/vehicles/:id - Update vehicle details
router.put('/:id', updateVehicle);

// DELETE /api/vehicles/:id - Retire a vehicle
router.delete('/:id', deleteVehicle);

export default router;
