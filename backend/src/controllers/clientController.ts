import { Request, Response } from 'express';
import prisma from '../config/database';
import { createClientSchema, updateClientSchema, validateEcuadorianCedula } from '../utils/validators';

export const getClients = async (_req: Request, res: Response): Promise<void> => {
  try {
    const clients = await prisma.client.findMany({
      where: { is_active: true },
      include: {
        rentals: {
          select: {
            id: true,
            status: true,
            risk_cluster: true,
            risk_level: true,
            risk_score: true,
            start_time: true,
            end_time: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const sorted = [...clients].sort((a, b) => {
      const getWeight = (c: typeof a) => {
        const completed = c.rentals.filter((r) => r.status === 'COMPLETED');
        if (completed.length === 0) return 1; // Nuevos primero
        const hasHigh = completed.some((r) => r.risk_level === 'HIGH' || r.risk_cluster === 1);
        const medCount = completed.filter((r) => r.risk_level === 'MEDIUM' || r.risk_cluster === 0).length;

        if (hasHigh || medCount >= 2) return 4; // Dado de baja al final
        if (medCount === 1) return 3; // Advertencia
        return 2; // Fiable
      };

      const diff = getWeight(a) - getWeight(b);
      if (diff !== 0) return diff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    res.status(200).json({
      success: true,
      data: sorted,
    });
  } catch (error: unknown) {
    console.error('[ClientController] Error fetching clients:', error);
    res.status(500).json({ success: false, error: 'Error al consultar clientes.' });
  }
};

export const getClientAuditByNationalId = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawCedula = req.params.nationalId;
    const nationalId = Array.isArray(rawCedula) ? rawCedula[0] : rawCedula;

    if (!nationalId) {
      res.status(400).json({ success: false, error: 'El parámetro de cédula es obligatorio.' });
      return;
    }

    const validation = validateEcuadorianCedula(nationalId);
    if (!validation.isValid) {
      res.status(400).json({ success: false, error: validation.error });
      return;
    }

    const client = await prisma.client.findUnique({
      where: { national_id: nationalId.trim() },
      include: {
        rentals: {
          include: {
            vehicle: true,
            trips: {
              include: {
                telemetries: {
                  select: {
                    speed: true,
                    acceleration: true,
                    timestamp: true,
                  },
                },
              },
            },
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
        error: `El conductor ${client.first_name} ${client.last_name} no registra contratos de alquiler finalizados con telemetría.`,
      });
      return;
    }

    const trips = completedRentals.map((r) => {
      const allTelemetries = r.trips.flatMap((trip) => trip.telemetries);
      const speeds = allTelemetries.map((t) => t.speed);
      const maxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;
      const avgSpeed = speeds.length > 0 ? Number((speeds.reduce((a, b) => a + b, 0) / speeds.length).toFixed(1)) : 0;
      const hardBraking = allTelemetries.filter((t) => t.acceleration < -3.0).length;
      const suddenAccel = allTelemetries.filter((t) => t.acceleration > 3.0).length;

      const riskLevelDisplay = r.risk_level === 'HIGH' ? 'Riesgo Alto' : r.risk_level === 'MEDIUM' ? 'Riesgo Medio' : 'Riesgo Bajo';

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
        trip_risk_level: riskLevelDisplay,
        risk_score: r.risk_score ?? 0,
      };
    });

    const highCount = trips.filter((t) => t.trip_risk_level === 'Riesgo Alto').length;
    const medCount = trips.filter((t) => t.trip_risk_level === 'Riesgo Medio').length;

    const overallRisk = highCount >= 1 ? 'Riesgo Alto' : medCount >= 2 ? 'Riesgo Medio' : medCount === 1 ? 'Riesgo Medio' : 'Riesgo Bajo';
    // Calculate authentic average risk score from historical trips
    const avgScore = trips.length > 0
      ? Number((trips.reduce((acc, t) => acc + (t.risk_score || 0), 0) / trips.length).toFixed(1))
      : 0;

    res.status(200).json({
      success: true,
      data: {
        national_id: client.national_id,
        full_name: `${client.first_name} ${client.last_name}`,
        phone: client.phone,
        overall_risk: overallRisk,
        risk_score: avgScore,
        total_trips: trips.length,
        trips,
      },
    });
  } catch (error: unknown) {
    console.error('[ClientController] Error auditing client:', error);
    res.status(500).json({ success: false, error: 'Error al auditar conductor.' });
  }
};

export const createClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = createClientSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { national_id, first_name, last_name, phone } = parsed.data;

    // Check uniqueness of national_id
    const existingCedula = await prisma.client.findUnique({
      where: { national_id },
    });

    if (existingCedula && existingCedula.is_active) {
      res.status(409).json({
        success: false,
        error: `Ya existe un conductor activo registrado con la cédula ${national_id}.`,
      });
      return;
    }

    // Check uniqueness of phone number
    const existingPhone = await prisma.client.findFirst({
      where: { phone },
    });

    if (existingPhone && existingPhone.is_active && existingPhone.national_id !== national_id) {
      res.status(409).json({
        success: false,
        error: `Ya existe un conductor registrado con el teléfono ${phone}.`,
      });
      return;
    }

    let client;
    if (existingCedula && !existingCedula.is_active) {
      client = await prisma.client.update({
        where: { id: existingCedula.id },
        data: {
          first_name,
          last_name,
          phone,
          is_active: true,
          deleted_at: null,
        },
      });
    } else {
      client = await prisma.client.create({
        data: {
          national_id,
          first_name,
          last_name,
          phone,
          is_active: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: client,
    });
  } catch (error: unknown) {
    console.error('[ClientController] Error creating client:', error);
    res.status(500).json({ success: false, error: 'Error al registrar conductor.' });
  }
};

export const updateClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const clientId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!clientId) {
      res.status(400).json({ success: false, error: 'ID de conductor requerido.' });
      return;
    }

    const existing = await prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!existing) {
      res.status(404).json({ success: false, error: 'Conductor no encontrado.' });
      return;
    }

    const parsed = updateClientSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { first_name, last_name, phone, is_active } = parsed.data;

    if (phone && phone !== existing.phone) {
      const duplicatePhone = await prisma.client.findFirst({
        where: { phone, is_active: true },
      });

      if (duplicatePhone && duplicatePhone.id !== clientId) {
        res.status(409).json({
          success: false,
          error: `Ya existe otro conductor activo registrado con el teléfono ${phone}.`,
        });
        return;
      }
    }

    const updated = await prisma.client.update({
      where: { id: clientId },
      data: {
        first_name: first_name ?? undefined,
        last_name: last_name ?? undefined,
        phone: phone ?? undefined,
        is_active: is_active ?? undefined,
      },
    });

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: unknown) {
    console.error('[ClientController] Error updating client:', error);
    res.status(500).json({ success: false, error: 'Error al actualizar conductor.' });
  }
};

export const deleteClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const clientId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!clientId) {
      res.status(400).json({ success: false, error: 'ID de conductor requerido.' });
      return;
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: { rentals: { where: { status: 'ACTIVE' } } },
    });

    if (!client || !client.is_active) {
      res.status(404).json({ success: false, error: 'Conductor no encontrado o ya inactivo.' });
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
      data: { is_active: false, deleted_at: new Date() },
    });

    res.status(200).json({
      success: true,
      message: `Conductor ${client.first_name} ${client.last_name} dado de baja satisfactoriamente.`,
    });
  } catch (error: unknown) {
    console.error('[ClientController] Error deleting client:', error);
    res.status(500).json({ success: false, error: 'Error al dar de baja conductor.' });
  }
};
