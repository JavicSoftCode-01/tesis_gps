import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import prisma from '../config/database';

const SESSION_DURATION_HOURS = 24;

// Argon2id configuration (OWASP recommended parameters)
const ARGON2_OPTIONS = {
  memoryCost: 19456, // 19 MiB
  timeCost: 2,
  outputLen: 32,
  parallelism: 1,
};

export class AuthService {
  static async hashPassword(plainText: string): Promise<string> {
    return hash(plainText, ARGON2_OPTIONS);
  }

  static async verifyPassword(hashedPassword: string, plainText: string): Promise<boolean> {
    try {
      return await verify(hashedPassword, plainText);
    } catch {
      return false;
    }
  }

  static hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  static generateCsrfToken(sessionToken: string): string {
    const secret = process.env.CSRF_SECRET || 'fleettrack-default-csrf-secret-key-32';
    return crypto.createHmac('sha256', secret).update(sessionToken).digest('hex');
  }

  static verifyCsrfToken(rawSessionToken: string, providedCsrfToken: string): boolean {
    if (!rawSessionToken || !providedCsrfToken) return false;
    const expected = AuthService.generateCsrfToken(rawSessionToken);
    if (expected.length !== providedCsrfToken.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(providedCsrfToken, 'hex'));
  }

  static async createSession(operatorId: string) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = AuthService.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_DURATION_HOURS * 60 * 60 * 1000);

    const session = await prisma.session.create({
      data: {
        operator_id: operatorId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
      include: {
        operator: {
          select: {
            id: true,
            email: true,
            full_name: true,
            role: true,
            is_active: true,
          },
        },
      },
    });

    const csrfToken = AuthService.generateCsrfToken(rawToken);

    return {
      rawToken,
      csrfToken,
      expiresAt,
      operator: session.operator,
    };
  }

  static async validateSessionToken(rawToken: string) {
    if (!rawToken || typeof rawToken !== 'string') return null;
    const tokenHash = AuthService.hashToken(rawToken);

    const session = await prisma.session.findUnique({
      where: { token_hash: tokenHash },
      include: {
        operator: {
          select: {
            id: true,
            email: true,
            full_name: true,
            role: true,
            is_active: true,
          },
        },
      },
    });

    if (!session) return null;
    if (session.revoked_at || session.expires_at < new Date()) return null;
    if (!session.operator.is_active) return null;

    return {
      session,
      operator: session.operator,
    };
  }

  static async revokeSession(rawToken: string) {
    if (!rawToken) return;
    const tokenHash = AuthService.hashToken(rawToken);
    await prisma.session.updateMany({
      where: { token_hash: tokenHash },
      data: { revoked_at: new Date() },
    });
  }

  static async seedDefaultAdmin() {
    const adminEmail = 'admin@fleettrack.com';
    const existing = await prisma.operator.findUnique({ where: { email: adminEmail } });
    if (!existing) {
      const passwordHash = await AuthService.hashPassword('Admin123456!');
      await prisma.operator.create({
        data: {
          email: adminEmail,
          password_hash: passwordHash,
          full_name: 'Administrador General',
          role: 'ADMIN',
          is_active: true,
        },
      });
      console.log('Default ADMIN operator seeded: admin@fleettrack.com (Password: Admin123456!)');
    }

    // Seed default sample clients and vehicles if empty
    const vehicleCount = await prisma.vehicle.count();
    if (vehicleCount === 0) {
      await prisma.vehicle.createMany({
        data: [
          { license_plate: 'GBA-1234', brand: 'Chevrolet', model: 'D-Max 4x4', year: 2024, fuel_type: 'Diesel', status: 'AVAILABLE' },
          { license_plate: 'PBC-5678', brand: 'Toyota', model: 'Hilux CD', year: 2023, fuel_type: 'Diesel', status: 'AVAILABLE' },
          { license_plate: 'TBD-9012', brand: 'Kia', model: 'Sportage GT', year: 2024, fuel_type: 'Gasolina', status: 'AVAILABLE' },
        ],
      });
      console.log('Default sample vehicles seeded.');
    }

    const clientCount = await prisma.client.count();
    if (clientCount === 0) {
      await prisma.client.createMany({
        data: [
          { national_id: '0928374651', first_name: 'Carlos', last_name: 'Mendoza', phone: '0991234567', is_active: true },
          { national_id: '1710034065', first_name: 'Ana', last_name: 'Guerrero', phone: '0987654321', is_active: true },
        ],
      });
      console.log('Default sample clients seeded.');
    }
  }
}

