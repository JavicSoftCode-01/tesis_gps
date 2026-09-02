/**
 * Client Management Controller
 * 
 * @author Backend Engineering Team
 * @description Manages client directory and registration with mandatory Ecuadorian Module 10 validation.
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
      include: {
        rentals: true,
      },
      orderBy: { created_at: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: clients,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error fetching clients';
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
    const existing = await prisma.client.findUnique({
      where: { national_id: national_id.trim() },
    });

    if (existing) {
      res.status(409).json({
        success: false,
        error: `Ya existe un conductor registrado con la cédula ${national_id}.`,
      });
      return;
    }

    // 6. Create client record
    const client = await prisma.client.create({
      data: {
        national_id: national_id.trim(),
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        phone: phone.trim(),
      },
    });

    res.status(201).json({
      success: true,
      data: client,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error creating client';
    res.status(500).json({ success: false, error: message });
  }
};
