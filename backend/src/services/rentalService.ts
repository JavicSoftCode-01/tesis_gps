/**
 * Rental Management Service
 * 
 * @author Backend Engineering Team
 * @description Handles rental lifecycle transitions, telemetry metric aggregation,
 * AI risk evaluation, and automated safety suspension enforcement.
 */

import axios from 'axios';
import { prisma } from '../config/database';
import { Rental } from '@prisma/client';

export interface TripSummaryDTO {
  rental_id: string;
  max_speed: number;
  avg_speed: number;
  hard_braking_events: number;
  sudden_accelerations: number;
}

export interface MLRiskPredictionResponse {
  rental_id: string;
  cluster_id: number;
  risk_level: string;
}

export interface CompleteRentalResult {
  rental: Rental;
  summary: TripSummaryDTO;
  risk_assessment: MLRiskPredictionResponse;
  client_status: {
    is_suspended: boolean;
    reason?: string;
    high_risk_count: number;
    medium_risk_count: number;
  };
}

export interface ClientEligibilityResult {
  eligible: boolean;
  reason?: string;
  high_risk_count: number;
  medium_risk_count: number;
  total_trips: number;
}

const ML_SERVICE_URL: string = process.env.ML_SERVICE_URL || 'http://localhost:8000/api/predict-risk';

/**
 * Evaluates whether a client is eligible to rent a vehicle according to AI security policy:
 * - Blocked if client has >= 1 'Riesgo Alto' trip.
 * - Blocked if client has >= 2 'Riesgo Medio' trips.
 * 
 * @param clientId - UUID or string identifier of the client.
 */
export const checkClientEligibility = async (clientId: string): Promise<ClientEligibilityResult> => {
  const previousRentals = await prisma.rental.findMany({
    where: {
      client_id: clientId,
      status: 'COMPLETED',
    },
  });

  // Risk clusters: 1 = Riesgo Alto, 0 = Riesgo Medio, 2 = Riesgo Bajo
  const highRiskCount = previousRentals.filter((r) => r.risk_score === 1).length;
  const mediumRiskCount = previousRentals.filter((r) => r.risk_score === 0).length;

  if (highRiskCount >= 1) {
    return {
      eligible: false,
      reason: 'Cliente DADO DE BAJA: Registra al menos 1 evaluación de Riesgo Alto en su historial de telemetría de IA.',
      high_risk_count: highRiskCount,
      medium_risk_count: mediumRiskCount,
      total_trips: previousRentals.length,
    };
  }

  if (mediumRiskCount >= 2) {
    return {
      eligible: false,
      reason: 'Cliente DADO DE BAJA: Ha acumulado 2 evaluaciones de Riesgo Medio en su historial telemático.',
      high_risk_count: highRiskCount,
      medium_risk_count: mediumRiskCount,
      total_trips: previousRentals.length,
    };
  }

  return {
    eligible: true,
    high_risk_count: highRiskCount,
    medium_risk_count: mediumRiskCount,
    total_trips: previousRentals.length,
  };
};

/**
 * Completes a vehicle rental session, aggregates its kinematic telemetry,
 * evaluates behavioral driving risk with the ML microservice, and persists the results.
 * 
 * @param rentalId - UUID of the active rental session.
 * @returns Promise resolving to the updated Rental entity and ML assessment.
 */
export const completeRental = async (rentalId: string): Promise<CompleteRentalResult> => {
  // 1. Verify rental exists and is currently active
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: { vehicle: true },
  });

  if (!rental) {
    throw new Error(`Rental session with ID '${rentalId}' not found.`);
  }

  if (rental.status === 'COMPLETED') {
    throw new Error(`Rental session '${rentalId}' is already finalized.`);
  }

  // 2. Validate that telemetry has been recorded (Protection against empty trip finalization)
  const telemetryCount = await prisma.telemetry.count({
    where: { trip: { rental_id: rentalId } },
  });

  if (telemetryCount === 0) {
    throw new Error(
      'No se puede finalizar un contrato de alquiler sin registros de telemetría. El vehículo debe iniciar ruta y transmitir datos telemáticos antes de ser auditado por IA.'
    );
  }

  // 3. Aggregate telemetry metrics with Prisma
  const [speedMetrics, hardBrakingCount, suddenAccelCount] = await Promise.all([
    prisma.telemetry.aggregate({
      where: { trip: { rental_id: rentalId } },
      _max: { speed: true },
      _avg: { speed: true },
    }),
    prisma.telemetry.count({
      where: {
        trip: { rental_id: rentalId },
        acceleration: { lt: -3.0 },
      },
    }),
    prisma.telemetry.count({
      where: {
        trip: { rental_id: rentalId },
        acceleration: { gt: 3.0 },
      },
    }),
  ]);

  const summary: TripSummaryDTO = {
    rental_id: rentalId,
    max_speed: speedMetrics._max.speed ?? 0,
    avg_speed: Number((speedMetrics._avg.speed ?? 0).toFixed(2)),
    hard_braking_events: hardBrakingCount,
    sudden_accelerations: suddenAccelCount,
  };

  // 3. Request risk profiling from FastAPI ML service
  let mlResponse: MLRiskPredictionResponse;
  try {
    const { data } = await axios.post<MLRiskPredictionResponse>(ML_SERVICE_URL, summary, {
      timeout: 5000,
    });
    mlResponse = data;
  } catch {
    console.warn(`[RentalService] ML Microservice unavailable, falling back to heuristic evaluation.`);
    // Heuristic fallback matching ML model definitions
    const isHigh = summary.max_speed > 110 || summary.hard_braking_events > 5;
    const isMed = summary.max_speed > 80 || summary.hard_braking_events > 2;
    mlResponse = {
      rental_id: rentalId,
      cluster_id: isHigh ? 1 : isMed ? 0 : 2,
      risk_level: isHigh ? 'Riesgo Alto' : isMed ? 'Riesgo Medio' : 'Riesgo Bajo',
    };
  }

  // 4. Update Rental status, release vehicle, and record cluster_id atomically
  const updatedRental = await prisma.$transaction(async (tx) => {
    // Release vehicle
    await tx.vehicle.update({
      where: { id: rental.vehicle_id },
      data: { status: 'AVAILABLE' },
    });

    // Finalize rental record
    return await tx.rental.update({
      where: { id: rentalId },
      data: {
        status: 'COMPLETED',
        end_time: new Date(),
        risk_score: mlResponse.cluster_id,
      },
      include: {
        client: true,
        vehicle: true,
      },
    });
  });

  // 5. Check post-rental client eligibility status
  const clientEligibility = await checkClientEligibility(rental.client_id);

  return {
    rental: updatedRental,
    summary,
    risk_assessment: mlResponse,
    client_status: {
      is_suspended: !clientEligibility.eligible,
      reason: clientEligibility.reason,
      high_risk_count: clientEligibility.high_risk_count,
      medium_risk_count: clientEligibility.medium_risk_count,
    },
  };
};
