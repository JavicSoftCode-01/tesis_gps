import { saveTelemetry } from '../repositories/telemetryRepository';
import { TelemetryPayload } from '../types/telemetry';
import { Telemetry } from '@prisma/client';
import prisma from '../config/database';

export const validateTelemetryPayload = (data: TelemetryPayload): void => {
  if (!data.trip_id || typeof data.trip_id !== 'string' || data.trip_id.trim() === '') {
    throw new Error('trip_id es obligatorio');
  }

  if (typeof data.latitude !== 'number' || !Number.isFinite(data.latitude) || data.latitude < -90 || data.latitude > 90) {
    throw new Error('latitude inválida (-90 a 90)');
  }

  if (typeof data.longitude !== 'number' || !Number.isFinite(data.longitude) || data.longitude < -180 || data.longitude > 180) {
    throw new Error('longitude inválida (-180 a 180)');
  }

  if (typeof data.speed !== 'number' || !Number.isFinite(data.speed) || data.speed < 0 || data.speed > 250) {
    throw new Error('speed fuera de rango físico permitido (0 a 250 km/h)');
  }

  if (typeof data.acceleration !== 'number' || !Number.isFinite(data.acceleration) || data.acceleration < -25 || data.acceleration > 25) {
    throw new Error('acceleration fuera de rango (-25 a 25 m/s²)');
  }

  if (typeof data.altitude !== 'number' || !Number.isFinite(data.altitude)) {
    throw new Error('altitude inválida');
  }
};

export const processTelemetryUpdate = async (data: TelemetryPayload): Promise<Telemetry | null> => {
  try {
    validateTelemetryPayload(data);

    // Verify trip exists and is currently ACTIVE
    const trip = await prisma.trip.findUnique({
      where: { id: data.trip_id },
      select: { status: true },
    });

    if (!trip || trip.status !== 'ACTIVE') {
      return null;
    }

    const savedRecord = await saveTelemetry(data);
    return savedRecord;
  } catch (error: unknown) {
    console.error(`[TelemetryService] Error procesando telemetría:`, error);
    return null;
  }
};
