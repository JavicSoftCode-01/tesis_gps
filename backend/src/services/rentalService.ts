/**
 * Rental Management Service
 * 
 * @description Handles rental lifecycle transitions, telemetry metric aggregation,
 * AI risk evaluation, and automated safety suspension enforcement.
 */

import axios from 'axios';
import prisma from '../config/database';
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
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  risk_score: number; // 0.0 to 100.0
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

const ML_SERVICE_URL: string = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000/api/predict-risk';
const INTERNAL_ML_TOKEN: string = process.env.INTERNAL_ML_TOKEN || 'internal-fleettrack-ml-token-secure-2026';

export const calculateMonotonicScore = (
  maxSpeed: number,
  avgSpeed: number,
  hardBraking: number,
  suddenAccel: number,
  clusterId: number
): { score: number; level: 'LOW' | 'MEDIUM' | 'HIGH' } => {
  // Speed component (0-40 pts)
  const speedScore = Math.min(40, (maxSpeed / 130) * 25 + (avgSpeed / 75) * 15);
  // Event component (0-60 pts)
  const eventScore = Math.min(60, hardBraking * 8 + suddenAccel * 6);
  const rawScore = Number((speedScore + eventScore).toFixed(1));

  let level: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if (clusterId === 1 || rawScore >= 65 || maxSpeed >= 110) {
    level = 'HIGH';
  } else if (clusterId === 0 || rawScore >= 35 || maxSpeed >= 80) {
    level = 'MEDIUM';
  }

  return { score: rawScore, level };
};

export const checkClientEligibility = async (clientId: string): Promise<ClientEligibilityResult> => {
  const previousRentals = await prisma.rental.findMany({
    where: {
      client_id: clientId,
      status: 'COMPLETED',
    },
    select: {
      risk_cluster: true,
      risk_level: true,
      risk_score: true,
    },
  });

  // Cluster 1 or level HIGH = Alto; Cluster 0 or level MEDIUM = Medio
  const highRiskCount = previousRentals.filter(
    (r) => r.risk_level === 'HIGH' || r.risk_cluster === 1
  ).length;

  const mediumRiskCount = previousRentals.filter(
    (r) => r.risk_level === 'MEDIUM' || r.risk_cluster === 0
  ).length;

  if (highRiskCount >= 1) {
    return {
      eligible: false,
      reason: 'Cliente DADO DE BAJA: Registra al menos 1 evaluación de Riesgo Alto en su historial de telemetría auditada por IA.',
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

export const completeRental = async (rentalId: string): Promise<CompleteRentalResult> => {
  // 1. Verify rental exists and is currently active
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: { vehicle: true },
  });

  if (!rental) {
    throw new Error(`Contrato de alquiler '${rentalId}' no encontrado.`);
  }

  if (rental.status === 'COMPLETED') {
    throw new Error(`El contrato de alquiler '${rentalId}' ya ha sido finalizado previamente.`);
  }

  // 2. Aggregate telemetry metrics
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

  const maxSpeed = speedMetrics._max.speed ?? 0;
  const avgSpeed = Number((speedMetrics._avg.speed ?? 0).toFixed(2));

  const summary: TripSummaryDTO = {
    rental_id: rentalId,
    max_speed: maxSpeed,
    avg_speed: avgSpeed,
    hard_braking_events: hardBrakingCount,
    sudden_accelerations: suddenAccelCount,
  };

  // 3. Request ML inference or fallback
  let mlResponse: MLRiskPredictionResponse;
  try {
    const { data } = await axios.post<{ rental_id: string; cluster_id: number; risk_level: string; risk_score?: number }>(
      ML_SERVICE_URL,
      summary,
      {
        headers: { 'X-Internal-Token': INTERNAL_ML_TOKEN },
        timeout: 4000,
      }
    );

    const normLevel = data.risk_level.includes('Alto') || data.risk_level === 'HIGH'
      ? 'HIGH'
      : data.risk_level.includes('Medio') || data.risk_level === 'MEDIUM'
      ? 'MEDIUM'
      : 'LOW';

    const calculated = calculateMonotonicScore(maxSpeed, avgSpeed, hardBrakingCount, suddenAccelCount, data.cluster_id);

    mlResponse = {
      rental_id: rentalId,
      cluster_id: data.cluster_id,
      risk_level: normLevel,
      risk_score: data.risk_score ?? calculated.score,
    };
  } catch {
    console.warn(`[RentalService] Microservicio ML no disponible; ejecutando evaluación heurística calibrada.`);
    const isHigh = summary.max_speed > 110 || summary.hard_braking_events >= 4;
    const isMed = summary.max_speed > 80 || summary.hard_braking_events >= 2;
    const cluster = isHigh ? 1 : isMed ? 0 : 2;
    const calculated = calculateMonotonicScore(maxSpeed, avgSpeed, hardBrakingCount, suddenAccelCount, cluster);

    mlResponse = {
      rental_id: rentalId,
      cluster_id: cluster,
      risk_level: calculated.level,
      risk_score: calculated.score,
    };
  }

  // 4. Atomic transaction: close rental, release vehicle, close active trips
  const updatedRental = await prisma.$transaction(async (tx) => {
    // Close any active trips under this rental
    await tx.trip.updateMany({
      where: { rental_id: rentalId, status: 'ACTIVE' },
      data: { status: 'COMPLETED', end_time: new Date() },
    });

    // Release vehicle
    await tx.vehicle.update({
      where: { id: rental.vehicle_id },
      data: { status: 'AVAILABLE' },
    });

    // Finalize rental record with normalized risk fields
    return await tx.rental.update({
      where: { id: rentalId },
      data: {
        status: 'COMPLETED',
        end_time: new Date(),
        risk_cluster: mlResponse.cluster_id,
        risk_level: mlResponse.risk_level,
        risk_score: mlResponse.risk_score,
      },
      include: {
        client: true,
        vehicle: true,
      },
    });
  });

  // 5. Evaluate eligibility & automatically suspend if rules triggered
  const clientEligibility = await checkClientEligibility(rental.client_id);
  if (!clientEligibility.eligible) {
    await prisma.client.update({
      where: { id: rental.client_id },
      data: { is_active: false },
    });
  }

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
