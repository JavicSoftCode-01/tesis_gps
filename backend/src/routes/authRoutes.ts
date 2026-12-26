import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/database';
import { AuthService } from '../services/authService';
import { requireAuth, AuthenticatedRequest, extractSessionToken } from '../middlewares/authMiddleware';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Formato de correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

router.post('/login', async (req, res): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  const { email, password } = parsed.data;
  const operator = await prisma.operator.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!operator || !operator.is_active) {
    res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: 'Credenciales de acceso incorrectas o cuenta inactiva.',
    });
    return;
  }

  const isValidPassword = await AuthService.verifyPassword(operator.password_hash, password);
  if (!isValidPassword) {
    res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: 'Credenciales de acceso incorrectas o cuenta inactiva.',
    });
    return;
  }

  const { rawToken, csrfToken, expiresAt, operator: safeOperator } = await AuthService.createSession(operator.id);

  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('fleettrack_session', rawToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    expires: expiresAt,
    path: '/',
  });

  // Log in AuditLog
  await prisma.auditLog.create({
    data: {
      operator_id: operator.id,
      action: 'OPERATOR_LOGIN',
      resource: 'Operator',
      resource_id: operator.id,
      ip_address: req.ip || req.socket.remoteAddress || 'unknown',
      details: JSON.stringify({ email: operator.email }),
    },
  });

  res.status(200).json({
    message: 'Inicio de sesión exitoso.',
    operator: safeOperator,
    csrfToken,
    sessionToken: rawToken, // Provided for Authorization: Bearer fallback if needed
  });
});

router.post('/logout', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const token = extractSessionToken(req);
  if (token) {
    await AuthService.revokeSession(token);
  }
  res.clearCookie('fleettrack_session', { path: '/' });
  res.status(200).json({ message: 'Sesión finalizada exitosamente.' });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const token = req.sessionToken || extractSessionToken(req) || '';
  const csrfToken = AuthService.generateCsrfToken(token);
  res.status(200).json({
    operator: req.operator,
    csrfToken,
  });
});

router.get('/csrf', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const token = req.sessionToken || extractSessionToken(req) || '';
  const csrfToken = AuthService.generateCsrfToken(token);
  res.status(200).json({ csrfToken });
});

export default router;

