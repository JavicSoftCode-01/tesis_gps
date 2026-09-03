/**
 * Rental Controller
 * 
 * @author Backend Engineering Team
 * @description HTTP controllers for managing rental lifecycle, checkout, and finalization,
 * with mandatory AI risk suspension validation.
 */

import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { completeRental, checkClientEligibility } from '../services/rentalService';

interface StartRentalDTO {
  client_id: string;
  vehicle_id: string;
}

/**
 * Initiates a new rental session for a client and vehicle.
 * Enforces automated security policy:
 * - Rejects with 403 if client has >= 1 High Risk trip or >= 2 Medium Risk trips.
 * 
 * @param req - Express Request containing client_id and vehicle_id in body.
 * @param res - Express Response.
 */
export const startRental = async (req: Request, res: Response): Promise<void> => {
  try {
    const { client_id, vehicle_id } = req.body as StartRentalDTO;

    if (!client_id || !vehicle_id) {
      res.status(400).json({
        success: false,
        error: 'client_id and vehicle_id are required fields.',
      });
      return;
    }

    // 1. Verify Client existence
    const client = await prisma.client.findUnique({
      where: { id: client_id },
    });

    if (!client) {
      res.status(404).json({
        success: false,
        error: `Client with ID ${client_id} not found.`,
      });
      return;
    }

    // 2. Validate Client Eligibility with AI Security Policy
    const eligibility = await checkClientEligibility(client_id);
    if (!eligibility.eligible) {
      res.status(403).json({
        success: false,
        error: eligibility.reason,
        details: {
          client_id,
          high_risk_count: eligibility.high_risk_count,
          medium_risk_count: eligibility.medium_risk_count,
        },
      });
      return;
    }

    // 3. Verify Vehicle status
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicle_id },
    });

    if (!vehicle) {
      res.status(404).json({
        success: false,
        error: `Vehicle with ID ${vehicle_id} not found.`,
      });
      return;
    }

    if (vehicle.status === 'RENTED') {
      res.status(409).json({
        success: false,
        error: `Vehicle ${vehicle.license_plate} is already currently rented.`,
      });
      return;
    }

    if (vehicle.status === 'MAINTENANCE') {
      res.status(400).json({
        success: false,
        error: `Vehicle ${vehicle.license_plate} is currently in maintenance and cannot be rented.`,
      });
      return;
    }

    // 4. Create Active Rental in Transaction
    const rental = await prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id: vehicle_id },
        data: { status: 'RENTED' },
      });

      return await tx.rental.create({
        data: {
          client_id,
          vehicle_id,
          status: 'ACTIVE',
        },
        include: {
          client: true,
          vehicle: true,
        },
      });
    });

    res.status(201).json({
      success: true,
      data: rental,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    console.error(`[RentalController] Error starting rental: ${errorMessage}`);
    res.status(500).json({
      success: false,
      error: 'Failed to start rental session.',
    });
  }
};

/**
 * Finalizes an active rental, aggregates trip metrics, and computes risk score via ML.
 * 
 * @param req - Express Request containing rental id in params.
 * @param res - Express Response.
 */
export const endRental = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const rentalId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!rentalId || typeof rentalId !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Rental ID parameter is required.',
      });
      return;
    }

    const result = await completeRental(rentalId);

    res.status(200).json({
      success: true,
      data: {
        rental: result.rental,
        summary: result.summary,
        risk_assessment: result.risk_assessment,
        client_status: result.client_status,
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    console.error(`[RentalController] Error ending rental: ${errorMessage}`);

    if (errorMessage.includes('not found')) {
      res.status(404).json({ success: false, error: errorMessage });
      return;
    }

    if (errorMessage.includes('already finalized')) {
      res.status(409).json({ success: false, error: errorMessage });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to complete rental session.',
    });
  }
};

/**
 * GET /api/rentals/active
 * Retrieves all currently active rental contracts with driver, vehicle, and last telemetry.
 */
export const getActiveRentals = async (_req: Request, res: Response): Promise<void> => {
  try {
    const activeRentals = await prisma.rental.findMany({
      where: { status: 'ACTIVE' },
      include: {
        client: true,
        vehicle: true,
        telemetries: {
          take: 1,
          orderBy: { timestamp: 'desc' },
        },
      },
      orderBy: { start_time: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: activeRentals,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error fetching active rentals';
    res.status(500).json({ success: false, error: message });
  }
};
