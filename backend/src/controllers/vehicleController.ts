import { Request, Response } from 'express';
import prisma from '../config/database';
import {
  vehicleSchema,
  updateVehicleSchema,
  formatEcuadorianLicensePlate,
  validateEcuadorianLicensePlate,
} from '../utils/validators';

export const getVehicles = async (_req: Request, res: Response): Promise<void> => {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { is_active: true },
      include: {
        rentals: {
          where: { status: 'ACTIVE' },
          take: 1,
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const statusRank: Record<string, number> = {
      AVAILABLE: 1,
      RENTED: 2,
      MAINTENANCE: 3,
    };

    const sorted = [...vehicles].sort((a, b) => {
      const rankA = statusRank[a.status] || 99;
      const rankB = statusRank[b.status] || 99;
      if (rankA !== rankB) return rankA - rankB;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    res.status(200).json({
      success: true,
      data: sorted,
    });
  } catch (error: unknown) {
    console.error('[VehicleController] Error fetching vehicles:', error);
    res.status(500).json({ success: false, error: 'Error al consultar inventario vehicular.' });
  }
};

export const createVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = vehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { license_plate, brand, model, year, fuel_type, status } = parsed.data;
    const formattedPlate = formatEcuadorianLicensePlate(license_plate);

    const existing = await prisma.vehicle.findUnique({
      where: { license_plate: formattedPlate },
    });

    if (existing && existing.is_active) {
      res.status(409).json({
        success: false,
        error: `Ya existe un vehículo registrado con la placa ${formattedPlate}.`,
      });
      return;
    }

    let vehicle;
    if (existing && !existing.is_active) {
      vehicle = await prisma.vehicle.update({
        where: { id: existing.id },
        data: {
          brand,
          model,
          year: year ?? existing.year,
          fuel_type: fuel_type ?? existing.fuel_type,
          status: status ?? 'AVAILABLE',
          is_active: true,
          deleted_at: null,
        },
      });
    } else {
      vehicle = await prisma.vehicle.create({
        data: {
          license_plate: formattedPlate,
          brand,
          model,
          year,
          fuel_type,
          status,
          is_active: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: vehicle,
    });
  } catch (error: unknown) {
    console.error('[VehicleController] Error creating vehicle:', error);
    res.status(500).json({ success: false, error: 'Error al registrar vehículo.' });
  }
};

export const updateVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const vehicleId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!vehicleId) {
      res.status(400).json({ success: false, error: 'ID de vehículo requerido.' });
      return;
    }

    const existing = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!existing || !existing.is_active) {
      res.status(404).json({ success: false, error: 'Vehículo no encontrado o inactivo.' });
      return;
    }

    const parsed = updateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { license_plate, brand, model, year, fuel_type, status } = parsed.data;

    let formattedPlate: string | undefined = undefined;
    if (license_plate) {
      const check = validateEcuadorianLicensePlate(license_plate);
      if (!check.isValid) {
        res.status(400).json({ success: false, error: check.error });
        return;
      }
      formattedPlate = formatEcuadorianLicensePlate(license_plate);

      if (formattedPlate !== existing.license_plate) {
        const duplicate = await prisma.vehicle.findUnique({
          where: { license_plate: formattedPlate },
        });
        if (duplicate && duplicate.id !== vehicleId && duplicate.is_active) {
          res.status(409).json({
            success: false,
            error: `Ya existe otro vehículo activo con la placa ${formattedPlate}.`,
          });
          return;
        }
      }
    }

    const updated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        license_plate: formattedPlate ?? undefined,
        brand: brand ?? undefined,
        model: model ?? undefined,
        year: year ?? undefined,
        fuel_type: fuel_type ?? undefined,
        status: status ?? undefined,
      },
    });

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: unknown) {
    console.error('[VehicleController] Error updating vehicle:', error);
    res.status(500).json({ success: false, error: 'Error al actualizar vehículo.' });
  }
};

export const deleteVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const vehicleId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!vehicleId) {
      res.status(400).json({ success: false, error: 'ID de vehículo requerido.' });
      return;
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: {
        rentals: {
          where: { status: 'ACTIVE' },
        },
      },
    });

    if (!vehicle || !vehicle.is_active) {
      res.status(404).json({ success: false, error: 'Vehículo no encontrado o ya inactivo.' });
      return;
    }

    if (vehicle.status === 'RENTED' || vehicle.rentals.length > 0) {
      res.status(400).json({
        success: false,
        error: 'No se puede dar de baja a un vehículo que se encuentra actualmente en alquiler activo.',
      });
      return;
    }

    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { is_active: false, deleted_at: new Date() },
    });

    res.status(200).json({
      success: true,
      message: `Vehículo con placa ${vehicle.license_plate} retirado de la flota satisfactoriamente.`,
    });
  } catch (error: unknown) {
    console.error('[VehicleController] Error deleting vehicle:', error);
    res.status(500).json({ success: false, error: 'Error al retirar vehículo de la flota.' });
  }
};
