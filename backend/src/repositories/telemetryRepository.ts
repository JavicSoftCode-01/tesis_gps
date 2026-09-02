/**
 * Telemetry Repository
 * 
 * @author Backend Engineering Team
 * @description Data access layer for telemetry records using Prisma ORM.
 */

import { prisma } from '../config/database';
import { TelemetryPayload } from '../types/telemetry';
import { Telemetry } from '@prisma/client';

/**
 * Persists a new telemetry entry into the SQLite database.
 * 
 * @param data - The telemetry metrics payload.
 * @returns Promise resolving to the created Telemetry entity.
 */
export const saveTelemetry = async (data: TelemetryPayload): Promise<Telemetry> => {
  return await prisma.telemetry.create({
    data: {
      rental_id: data.rental_id,
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude,
      speed: data.speed,
      acceleration: data.acceleration,
    },
  });
};
