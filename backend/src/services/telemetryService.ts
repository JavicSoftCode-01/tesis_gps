/**
 * Telemetry Service
 * 
 * @author Backend Engineering Team
 * @description Business logic layer for validating and processing real-time telemetry updates.
 */

import { saveTelemetry } from '../repositories/telemetryRepository';
import { TelemetryPayload } from '../types/telemetry';
import { Telemetry } from '@prisma/client';

/**
 * Validates the incoming socket payload.
 * 
 * @param data - The raw telemetry data object.
 * @throws Error if validation constraints are violated.
 */
export const validateTelemetryPayload = (data: TelemetryPayload): void => {
  if (!data.rental_id || typeof data.rental_id !== 'string' || data.rental_id.trim() === '') {
    throw new Error('Invalid telemetry payload: rental_id is required and must be a non-empty string.');
  }

  if (typeof data.latitude !== 'number' || isNaN(data.latitude) || data.latitude < -90 || data.latitude > 90) {
    throw new Error('Invalid telemetry payload: latitude must be a valid number between -90 and 90.');
  }

  if (typeof data.longitude !== 'number' || isNaN(data.longitude) || data.longitude < -180 || data.longitude > 180) {
    throw new Error('Invalid telemetry payload: longitude must be a valid number between -180 and 180.');
  }

  if (typeof data.speed !== 'number' || isNaN(data.speed) || data.speed < 0) {
    throw new Error('Invalid telemetry payload: speed must be a non-negative number.');
  }

  if (typeof data.acceleration !== 'number' || isNaN(data.acceleration)) {
    throw new Error('Invalid telemetry payload: acceleration must be a valid number.');
  }

  if (typeof data.altitude !== 'number' || isNaN(data.altitude)) {
    throw new Error('Invalid telemetry payload: altitude must be a valid number.');
  }
};

/**
 * Handles incoming telemetry updates: validates the data and asynchronously persists it.
 * 
 * @param data - The telemetry payload received via WebSocket.
 * @returns Promise resolving to the saved Telemetry entity or null on failure.
 */
export const processTelemetryUpdate = async (data: TelemetryPayload): Promise<Telemetry | null> => {
  try {
    validateTelemetryPayload(data);
    const savedRecord = await saveTelemetry(data);
    return savedRecord;
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown telemetry processing error';
    console.error(`[TelemetryService] Processing error: ${errorMessage}`);
    return null;
  }
};
