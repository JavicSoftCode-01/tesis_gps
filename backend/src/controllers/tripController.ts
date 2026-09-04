import { Request, Response } from 'express';
import { prisma } from '../config/database';

export const startTrip = async (req: Request, res: Response): Promise<void> => {
  try {
    const { rental_id, origin_lat, origin_lng, dest_lat, dest_lng } = req.body;

    if (!rental_id) {
      res.status(400).json({ success: false, error: 'rental_id is required' });
      return;
    }

    // Complete any active trips for this rental before starting a new one
    await prisma.trip.updateMany({
      where: { rental_id, status: 'ACTIVE' },
      data: { status: 'COMPLETED', end_time: new Date() }
    });

    const trip = await prisma.trip.create({
      data: {
        rental_id,
        origin_lat,
        origin_lng,
        dest_lat,
        dest_lng,
        status: 'ACTIVE',
      }
    });

    res.status(201).json({ success: true, trip });
  } catch (error) {
    console.error('[startTrip] Error:', error);
    res.status(500).json({ success: false, error: 'Error al iniciar el viaje' });
  }
};

export const completeTrip = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const trip = await prisma.trip.update({
      where: { id: id as string },
      data: {
        status: 'COMPLETED',
        end_time: new Date(),
      }
    });

    res.status(200).json({ success: true, trip });
  } catch (error) {
    console.error('[completeTrip] Error:', error);
    res.status(500).json({ success: false, error: 'Error al completar el viaje' });
  }
};
