/**
 * Vehicle Management Controller
 * 
 * @author Backend Engineering Team
 * @iso ISO/IEC 25010 Software Quality Standards
 * @description HTTP controllers for vehicle inventory management, ANT validation, creation, updates, and deletion.
 */

import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { validateEcuadorianLicensePlate, formatEcuadorianLicensePlate } from '../utils/validators';

interface CreateVehicleDTO {
  license_plate: string;
  brand: string;
  model: string;
  year?: number | string;
  fuel_type?: string;
  status?: string;
}

interface UpdateVehicleDTO {
  license_plate?: string;
  brand?: string;
  model?: string;
  year?: number | string;
  fuel_type?: string;
  status?: string;
}

/**
 * GET /api/vehicles
 * Retrieves all active vehicles in inventory, sorted by operational priority.
 */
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

    // Sort by operational priority: 1. AVAILABLE -> 2. RENTED -> 3. MAINTENANCE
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
    const message = error instanceof Error ? error.message : 'Error fetching vehicles';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * POST /api/vehicles
 * Registers a new vehicle into the relational database.
 */
export const createVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { license_plate, brand, model, year, fuel_type, status } = req.body as CreateVehicleDTO;

    if (!license_plate || !brand || !model) {
      res.status(400).json({
        success: false,
        error: 'Placa, marca y modelo son campos obligatorios.',
      });
      return;
    }

    const cleanedPlate = license_plate.trim().toUpperCase();
    const plateValidation = validateEcuadorianLicensePlate(cleanedPlate);
    if (!plateValidation.isValid) {
      res.status(400).json({
        success: false,
        error: plateValidation.error || 'Formato de placa inválido.',
      });
      return;
    }

    const formattedPlate = formatEcuadorianLicensePlate(cleanedPlate);

    // Check duplicate license plate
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

    const parsedYear = year ? parseInt(String(year), 10) : undefined;

    let vehicle;
    if (existing && !existing.is_active) {
      // Reactivate previously soft-deleted vehicle
      vehicle = await prisma.vehicle.update({
        where: { id: existing.id },
        data: {
          brand: brand.trim(),
          model: model.trim(),
          year: parsedYear || existing.year,
          fuel_type: fuel_type || existing.fuel_type,
          status: status || 'AVAILABLE',
          is_active: true,
        },
      });
    } else {
      vehicle = await prisma.vehicle.create({
        data: {
          license_plate: formattedPlate,
          brand: brand.trim(),
          model: model.trim(),
          year: parsedYear,
          fuel_type: fuel_type || 'Gasolina',
          status: status || 'AVAILABLE',
          is_active: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: vehicle,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error creating vehicle';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * PUT /api/vehicles/:id
 * Updates vehicle specifications or status.
 */
export const updateVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const vehicleId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!vehicleId) {
      res.status(400).json({ success: false, error: 'Vehicle ID is required.' });
      return;
    }

    const existing = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!existing || !existing.is_active) {
      res.status(404).json({ success: false, error: 'Vehículo no encontrado.' });
      return;
    }

    const { license_plate, brand, model, year, fuel_type, status } = req.body as UpdateVehicleDTO;

    // If changing license plate, ensure it's not currently rented
    if (license_plate && license_plate.trim().toUpperCase() !== existing.license_plate) {
      if (existing.status === 'RENTED') {
        res.status(400).json({
          success: false,
          error: 'No se puede modificar la placa de un vehículo con alquiler activo.',
        });
        return;
      }

      const formattedPlate = formatEcuadorianLicensePlate(license_plate.trim().toUpperCase());
      const duplicate = await prisma.vehicle.findUnique({
        where: { license_plate: formattedPlate },
      });

      if (duplicate && duplicate.id !== vehicleId) {
        res.status(409).json({
          success: false,
          error: `Ya existe otro vehículo con la placa ${formattedPlate}.`,
        });
        return;
      }
    }

    const parsedYear = year ? parseInt(String(year), 10) : undefined;

    const updated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        license_plate: license_plate ? formatEcuadorianLicensePlate(license_plate.trim().toUpperCase()) : undefined,
        brand: brand ? brand.trim() : undefined,
        model: model ? model.trim() : undefined,
        year: parsedYear !== undefined ? parsedYear : undefined,
        fuel_type: fuel_type || undefined,
        status: status || undefined,
      },
    });

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error updating vehicle';
    res.status(500).json({ success: false, error: message });
  }
};

/**
 * DELETE /api/vehicles/:id
 * Safely retires or removes a vehicle from active fleet.
 */
export const deleteVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawId = req.params.id;
    const vehicleId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!vehicleId) {
      res.status(400).json({ success: false, error: 'Vehicle ID is required.' });
      return;
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: { rentals: { where: { status: 'ACTIVE' } } },
    });

    if (!vehicle || !vehicle.is_active) {
      res.status(404).json({ success: false, error: 'Vehículo no encontrado.' });
      return;
    }

    if (vehicle.rentals.length > 0) {
      res.status(400).json({
        success: false,
        error: 'No se puede eliminar un vehículo que se encuentra en ruta activa.',
      });
      return;
    }

    // Soft delete to maintain telemetry historical integrity
    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { is_active: false },
    });

    res.status(200).json({
      success: true,
      message: `Vehículo ${vehicle.license_plate} retirado de la flota satisfactoriamente.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error deleting vehicle';
    res.status(500).json({ success: false, error: message });
  }
};
