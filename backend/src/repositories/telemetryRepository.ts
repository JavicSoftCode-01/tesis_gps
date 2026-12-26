import prisma from '../config/database';
import { TelemetryPayload } from '../types/telemetry';
import { Telemetry } from '@prisma/client';

export const saveTelemetry = async (data: TelemetryPayload): Promise<Telemetry> => {
  return await prisma.telemetry.create({
    data: {
      trip_id: data.trip_id,
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude,
      speed: data.speed,
      acceleration: data.acceleration,
    },
  });
};
