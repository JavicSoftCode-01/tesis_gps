import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';

export interface AuthenticatedRequest extends Request {
  operator?: {
    id: string;
    email: string;
    full_name: string;
    role: string;
  };
  sessionToken?: string;
}

export const extractSessionToken = (req: Request): string | null => {
  // 1. From signed/plain cookie
  if (req.cookies && req.cookies.fleettrack_session) {
    return req.cookies.fleettrack_session;
  }
  // 2. From Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  return null;
};

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Autenticación requerida. Sesión inexistente o expirada.',
    });
    return;
  }

  const result = await AuthService.validateSessionToken(token);
  if (!result) {
    res.clearCookie('fleettrack_session');
    res.status(401).json({
      error: 'SESSION_INVALID',
      message: 'Sesión inválida o revocada. Inicie sesión nuevamente.',
    });
    return;
  }

  req.operator = result.operator;
  req.sessionToken = token;
  next();
};

export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.operator) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'No autenticado.' });
    return Promise.resolve();
  }
  if (req.operator.role !== 'ADMIN') {
    res.status(403).json({
      error: 'FORBIDDEN',
      message: 'Permiso denegado. Se requiere rol de Administrador.',
    });
    return Promise.resolve();
  }
  next();
  return Promise.resolve();
};

export const requireCsrf = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const method = req.method.toUpperCase();
  // Safe HTTP methods do not require CSRF token
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return Promise.resolve(next());
  }

  const token = req.sessionToken || extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sesión requerida para mutación.' });
    return Promise.resolve();
  }

  const csrfHeader = req.headers['x-csrf-token'];
  if (!csrfHeader || typeof csrfHeader !== 'string') {
    res.status(403).json({
      error: 'CSRF_MISSING',
      message: 'Cabecera X-CSRF-Token requerida para operaciones de modificación.',
    });
    return Promise.resolve();
  }

  const isValid = AuthService.verifyCsrfToken(token, csrfHeader);
  if (!isValid) {
    res.status(403).json({
      error: 'CSRF_INVALID',
      message: 'Token CSRF inválido o adulterado.',
    });
    return Promise.resolve();
  }

  next();
  return Promise.resolve();
};

