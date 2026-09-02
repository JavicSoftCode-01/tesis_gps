/**
 * Rental Routes
 * 
 * @author Backend Engineering Team
 * @description Route definitions for rental resources.
 */

import { Router } from 'express';
import { startRental, endRental } from '../controllers/rentalController';

const router = Router();

// POST /api/rentals - Start a new rental session
router.post('/', startRental);

// POST /api/rentals/:id/complete - Complete rental and trigger ML risk evaluation
router.post('/:id/complete', endRental);

export default router;
