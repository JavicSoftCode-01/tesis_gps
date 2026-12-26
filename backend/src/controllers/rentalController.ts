import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/database';
import { completeRental, checkClientEligibility } from '../services/rentalService';

const startRentalSchema = z.object({
  client_id: z.string().uuid('ID de cliente inválido'),
  vehicle_id: z.string().uuid('ID de vehículo inválido'),
});

export const startRental = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = startRentalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { client_id, vehicle_id } = parsed.data;

    // 1. Validate Client Eligibility with AI Security Policy (Blocks High Risk or repeated Medium Risk)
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

    // 2. Atomic Transaction: Check and reserve in one isolated step
    const rental = await prisma.$transaction(async (tx) => {
      // Ensure client is active and doesn't have an ongoing active rental
      const client = await tx.client.findUnique({
        where: { id: client_id },
      });

      if (!client || !client.is_active) {
        throw new Error('CLIENT_NOT_AVAILABLE');
      }

      const activeDriverRental = await tx.rental.findFirst({
        where: { client_id, status: 'ACTIVE' },
      });

      if (activeDriverRental) {
        throw new Error('CLIENT_ALREADY_HAS_ACTIVE_RENTAL');
      }

      // Atomically update vehicle status ONLY if currently AVAILABLE
      const updateVehicleResult = await tx.vehicle.updateMany({
        where: { id: vehicle_id, status: 'AVAILABLE', is_active: true },
        data: { status: 'RENTED' },
      });

      if (updateVehicleResult.count === 0) {
        throw new Error('VEHICLE_NOT_AVAILABLE');
      }

      // Create Active Rental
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
    const errCode = error instanceof Error ? error.message : 'UNKNOWN';

    if (errCode === 'CLIENT_NOT_AVAILABLE') {
      res.status(404).json({
        success: false,
        error: 'El conductor solicitado no existe o ha sido dado de baja del sistema.',
      });
      return;
    }

    if (errCode === 'CLIENT_ALREADY_HAS_ACTIVE_RENTAL') {
      res.status(409).json({
        success: false,
        error: 'El conductor ya tiene un vehículo en ruta activa. Finalice el contrato previo antes de aperturar uno nuevo.',
      });
      return;
    }

    if (errCode === 'VEHICLE_NOT_AVAILABLE') {
      res.status(409).json({
        success: false,
        error: 'El vehículo seleccionado no se encuentra disponible para alquiler en este momento.',
      });
      return;
    }

    console.error(`[RentalController] Error starting rental:`, error);
    res.status(500).json({
      success: false,
      error: 'Error interno al iniciar el contrato de alquiler.',
    });
  }
};

export const endRental = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const rentalId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!rentalId || typeof rentalId !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Parámetro ID de contrato requerido.',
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
    const errorMessage = error instanceof Error ? error.message : 'Internal error';
    console.error(`[RentalController] Error ending rental:`, errorMessage);

    if (errorMessage.includes('no encontrado') || errorMessage.includes('not found')) {
      res.status(404).json({ success: false, error: errorMessage });
      return;
    }

    if (errorMessage.includes('ya ha sido finalizado') || errorMessage.includes('already finalized')) {
      res.status(409).json({ success: false, error: errorMessage });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Error al finalizar el contrato de alquiler.',
    });
  }
};

export const getActiveRentals = async (_req: Request, res: Response): Promise<void> => {
  try {
    const activeRentals = await prisma.rental.findMany({
      where: { status: 'ACTIVE' },
      include: {
        client: true,
        vehicle: true,
        trips: {
          orderBy: { start_time: 'desc' },
          take: 1,
          include: {
            telemetries: {
              take: 1,
              orderBy: { timestamp: 'desc' },
            },
          },
        },
      },
      orderBy: { start_time: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: activeRentals,
    });
  } catch (error: unknown) {
    console.error(`[RentalController] Error fetching active rentals:`, error);
    res.status(500).json({ success: false, error: 'Error al obtener contratos activos.' });
  }
};
