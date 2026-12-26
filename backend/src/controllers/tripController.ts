import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/database';

const startTripSchema = z.object({
  rental_id: z.string().uuid('ID de contrato inválido'),
  origin_lat: z.number().min(-90).max(90).optional(),
  origin_lng: z.number().min(-180).max(180).optional(),
  dest_lat: z.number().min(-90).max(90).optional(),
  dest_lng: z.number().min(-180).max(180).optional(),
});

export const startTrip = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = startTripSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { rental_id, origin_lat, origin_lng, dest_lat, dest_lng } = parsed.data;

    // Verify rental is ACTIVE
    const rental = await prisma.rental.findUnique({
      where: { id: rental_id },
    });

    if (!rental || rental.status !== 'ACTIVE') {
      res.status(400).json({
        success: false,
        error: 'No se puede iniciar un viaje en un contrato que no se encuentra en estado ACTIVO.',
      });
      return;
    }

    const trip = await prisma.$transaction(async (tx) => {
      // Close any pending active trips for this rental
      await tx.trip.updateMany({
        where: { rental_id, status: 'ACTIVE' },
        data: { status: 'COMPLETED', end_time: new Date() },
      });

      return await tx.trip.create({
        data: {
          rental_id,
          origin_lat,
          origin_lng,
          dest_lat,
          dest_lng,
          status: 'ACTIVE',
        },
      });
    });

    res.status(201).json({ success: true, trip });
  } catch (error: unknown) {
    console.error('[startTrip] Error:', error);
    res.status(500).json({ success: false, error: 'Error al registrar inicio de viaje.' });
  }
};

export const completeTrip = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const tripId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!tripId) {
      res.status(400).json({ success: false, error: 'ID de viaje requerido.' });
      return;
    }

    const existing = await prisma.trip.findUnique({
      where: { id: tripId },
    });

    if (!existing) {
      res.status(404).json({ success: false, error: 'Viaje no encontrado.' });
      return;
    }

    const trip = await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: 'COMPLETED',
        end_time: new Date(),
      },
    });

    res.status(200).json({ success: true, trip });
  } catch (error: unknown) {
    console.error('[completeTrip] Error:', error);
    res.status(500).json({ success: false, error: 'Error al finalizar el viaje.' });
  }
};
