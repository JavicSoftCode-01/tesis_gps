/**
 * Telemetry Types and Interfaces
 * 
 * @author Backend Engineering Team
 * @description Type definitions for real-time telemetry events and database payloads.
 */

export interface TelemetryPayload {
  rental_id: string;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  acceleration: number;
}
