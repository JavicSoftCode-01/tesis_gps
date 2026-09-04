/**
 * Client Management Controller
 * 
 * @author Backend Engineering Team
 * @description Manages client directory, registration, and forensic telemetry auditing
 * with mandatory Ecuadorian Module 10 validation.
 */

import { Request, Response } from 'express';
import { prisma } from '../config/database';
import {
  validateEcuadorianCedula,
  validatePersonName,
  validatePhoneNumber,
} from '../utils/validators';

interface CreateClientDTO {
  national_id: string;
  first_name: string;
  last_name: string;
  phone: string;
}

export const getClients = async (_req: Request, res: Response): Promise<void> => {
  try {
    const clients = await prisma.client.findMany({
      where: { is_active: true },
      include: {
        rentals: true,
      },
      orderBy: { created_at: 'desc' },
    });

    // Ordenamiento por prioridad de riesgo: 1. Fiable -> 2. Advertencia (Medio) -> 3. Dado de baja (Alto)
    const sorted = [...clients].sort((a, b) => {
      const getClientRiskWeight = (c: { rentals: Array<{ status: string; risk_score: number | null }> }) => {
        const completed = c.rentals.filter((r: { status: string }) => r.status === 'COMPLETED');
        if (completed.length === 0) return 1; // 1. Sin calificación de IA (Nuevos / primerizos) -> SIEMPRE PRIMERO
        const highCount = completed.filter(
          (r: { risk_score?: number | null }) =>
            r.risk_score === 1 || (r.risk_score !== null && (r.risk_score || 0) >= 70)
        ).length;
        const medCount = completed.filter(
          (r: { risk_score?: number | null }) =>
            r.risk_score === 0 || (r.risk_score !== null && (r.risk_score || 0) >= 40 && (r.risk_score || 0) < 70)
        ).length;

        if (highCount >= 1 || medCount >= 2) return 4; // 4. Dado de baja / Riesgo Alto -> ÚLTIMO
        if (medCount === 1) return 3; // 3. Advertencia (Riesgo Medio)
        return 2; // 2. Fiable evaluado por IA (Segundo)
      };

      const diff = getClientRiskWeight(a) - getClientRiskWeight(b);
      if (diff !== 0) return diff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    res.status(200).json({
      success: true,
      data: sorted,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error fetching clients';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * Forensic search and audit of a driver's telemetry history by Ecuadorian national_id.
 * Query utilizes the @unique index on Client.national_id for optimal O(1) performance.
 */
export const getClientAuditByNationalId = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawCedula = req.params.nationalId;
    const nationalId = Array.isArray(rawCedula) ? rawCedula[0] : rawCedula;

    if (!nationalId) {
      res.status(400).json({ success: false, error: 'El parámetro de cédula es obligatorio.' });
      return;
    }

    // Module 10 validation check
    const validation = validateEcuadorianCedula(nationalId);
    if (!validation.isValid) {
      res.status(400).json({ success: false, error: validation.error });
      return;
    }

    // Direct indexed query on national_id
    const client = await prisma.client.findUnique({
      where: { national_id: nationalId.trim() },
      include: {
        rentals: {
          include: {
            vehicle: true,
            trips: {
              include: {
                telemetries: {
                  take: 50,
                  orderBy: { timestamp: 'desc' },
                },
              }
            }
          },
          orderBy: { start_time: 'desc' },
        },
      },
    });

    if (!client) {
      res.status(404).json({
        success: false,
        error: `No se encontró ningún conductor registrado con la cédula ${nationalId}.`,
      });
      return;
    }

    const completedRentals = client.rentals.filter((r) => r.status === 'COMPLETED');
    if (completedRentals.length === 0) {
      res.status(404).json({
        success: false,
        error: `El conductor ${client.first_name} ${client.last_name} está registrado, pero aún no registra ningún contrato de alquiler finalizado con telemetría para auditar.`,
      });
      return;
    }

    // Compute aggregated metrics for each completed trip
    const trips = completedRentals.map((r: any) => {
        const allTelemetries = r.trips.flatMap((trip: any) => trip.telemetries);
        const speeds = allTelemetries.map((t: any) => t.speed);
        const maxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;
        const avgSpeed = speeds.length > 0 ? Number((speeds.reduce((a: number, b: number) => a + b, 0) / speeds.length).toFixed(1)) : 0;
        const hardBraking = allTelemetries.filter((t: any) => t.acceleration < -3.0).length;
        const suddenAccel = allTelemetries.filter((t: any) => t.acceleration > 3.0).length;

        const cluster = r.risk_score;
        const riskLevel = cluster === 1 ? 'Riesgo Alto' : cluster === 0 ? 'Riesgo Medio' : 'Riesgo Bajo';

        return {
          id: r.id,
          date: new Date(r.start_time).toLocaleString('es-EC', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
          vehicle_name: r.vehicle ? `${r.vehicle.brand} ${r.vehicle.model}` : 'Vehículo no asignado',
          license_plate: r.vehicle?.license_plate || 'N/A',
          max_speed: maxSpeed,
          avg_speed: avgSpeed,
          hard_braking_count: hardBraking,
          sudden_accel_count: suddenAccel,
          trip_risk_level: riskLevel,
        };
      });

    // Evaluate overall risk profile
    const highCount = trips.filter((t) => t.trip_risk_level === 'Riesgo Alto').length;
    const medCount = trips.filter((t) => t.trip_risk_level === 'Riesgo Medio').length;

    const overallRisk = highCount >= 1 ? 'Riesgo Alto' : medCount >= 2 ? 'Riesgo Medio' : medCount === 1 ? 'Riesgo Medio' : 'Riesgo Bajo';
    const riskScore = highCount >= 1 ? 88 : medCount >= 2 ? 65 : medCount === 1 ? 45 : 18;

    res.status(200).json({
      success: true,
      data: {
        national_id: client.national_id,
        full_name: `${client.first_name} ${client.last_name}`,
        phone: client.phone,
        overall_risk: overallRisk,
        risk_score: riskScore,
        total_trips: trips.length,
        trips,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error auditing client';
    res.status(500).json({ success: false, error: message });
  }
};

export const createClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const { national_id, first_name, last_name, phone } = req.body as CreateClientDTO;

    // 1. Validate Ecuadorian Cedula (Module 10)
    const cedulaCheck = validateEcuadorianCedula(national_id || '');
    if (!cedulaCheck.isValid) {
      res.status(400).json({ success: false, error: cedulaCheck.error });
      return;
    }

    // 2. Validate First Name (3 - 40 chars, alpha only)
    const firstNameCheck = validatePersonName(first_name || '', 'El nombre');
    if (!firstNameCheck.isValid) {
      res.status(400).json({ success: false, error: firstNameCheck.error });
      return;
    }

    // 3. Validate Last Name (3 - 40 chars, alpha only)
    const lastNameCheck = validatePersonName(last_name || '', 'El apellido');
    if (!lastNameCheck.isValid) {
      res.status(400).json({ success: false, error: lastNameCheck.error });
      return;
    }

    // 4. Validate Phone Number (+593 format)
    const phoneCheck = validatePhoneNumber(phone || '');
    if (!phoneCheck.isValid) {
      res.status(400).json({ success: false, error: phoneCheck.error });
      return;
    }

    // 5. Check uniqueness of national_id
    const existingCedula = await prisma.client.findUnique({
      where: { national_id: national_id.trim() },
    });

    if (existingCedula && existingCedula.is_active) {
      res.status(409).json({
        success: false,
        error: `Ya existe un conductor activo registrado con la cédula ${national_id}.`,
      });
      return;
    }

    // 6. Check uniqueness of phone number
    const existingPhone = await prisma.client.findFirst({
      where: { phone: phone.trim() },
    });

    if (existingPhone && existingPhone.is_active && existingPhone.national_id !== national_id.trim()) {
      res.status(409).json({
        success: false,
        error: `Ya existe un conductor registrado con el teléfono ${phone}.`,
      });
      return;
    }

    // 7. Create or reactivate client record (Soft-delete recovery)
    let client;
    if (existingCedula && !existingCedula.is_active) {
      client = await prisma.client.update({
        where: { id: existingCedula.id },
        data: {
          first_name: first_name.trim(),
          last_name: last_name.trim(),
          phone: phone.trim(),
          is_active: true,
        },
      });
    } else {
      client = await prisma.client.create({
        data: {
          national_id: national_id.trim(),
          first_name: first_name.trim(),
          last_name: last_name.trim(),
          phone: phone.trim(),
          is_active: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: client,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error creating client';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * PUT /api/clients/:id
 * Updates client personal details (first_name, last_name, phone).
 */
export const updateClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const clientId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!clientId) {
      res.status(400).json({ success: false, error: 'Client ID is required.' });
      return;
    }

    const existing = await prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!existing || !existing.is_active) {
      res.status(404).json({ success: false, error: 'Conductor no encontrado.' });
      return;
    }

    const { first_name, last_name, phone } = req.body;

    if (first_name) {
      const check = validatePersonName(first_name, 'El nombre');
      if (!check.isValid) {
        res.status(400).json({ success: false, error: check.error });
        return;
      }
    }

    if (last_name) {
      const check = validatePersonName(last_name, 'El apellido');
      if (!check.isValid) {
        res.status(400).json({ success: false, error: check.error });
        return;
      }
    }

    if (phone && phone.trim() !== existing.phone) {
      const phoneCheck = validatePhoneNumber(phone);
      if (!phoneCheck.isValid) {
        res.status(400).json({ success: false, error: phoneCheck.error });
        return;
      }

      const duplicatePhone = await prisma.client.findFirst({
        where: { phone: phone.trim() },
      });

      if (duplicatePhone && duplicatePhone.id !== clientId) {
        res.status(409).json({
          success: false,
          error: `Ya existe otro conductor registrado con el teléfono ${phone}.`,
        });
        return;
      }
    }

    const updated = await prisma.client.update({
      where: { id: clientId },
      data: {
        first_name: first_name ? first_name.trim() : undefined,
        last_name: last_name ? last_name.trim() : undefined,
        phone: phone ? phone.trim() : undefined,
      },
    });

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error updating client';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * DELETE /api/clients/:id
 * Retires a client from the active directory.
 */
export const deleteClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const clientId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!clientId) {
      res.status(400).json({ success: false, error: 'Client ID is required.' });
      return;
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: { rentals: { where: { status: 'ACTIVE' } } },
    });

    if (!client || !client.is_active) {
      res.status(404).json({ success: false, error: 'Conductor no encontrado.' });
      return;
    }

    if (client.rentals.length > 0) {
      res.status(400).json({
        success: false,
        error: 'No se puede dar de baja a un conductor con un contrato de alquiler activo.',
      });
      return;
    }

    await prisma.client.update({
      where: { id: clientId },
      data: { is_active: false },
    });

    res.status(200).json({
      success: true,
      message: `Conductor ${client.first_name} ${client.last_name} dado de baja satisfactoriamente.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error deleting client';
    res.status(500).json({ success: false, error: message });
  }
};
