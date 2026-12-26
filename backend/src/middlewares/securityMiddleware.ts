import { Request, Response, NextFunction } from 'express';

// In-memory atomic token bucket rate limiter
interface RateLimitBucket {
  tokens: number;
  lastRefill: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

export const createRateLimiter = (options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}) => {
  const { windowMs, maxRequests, message = 'Demasiadas solicitudes. Intente más tarde.' } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();

    let bucket = rateLimitStore.get(ip);
    if (!bucket) {
      bucket = { tokens: maxRequests - 1, lastRefill: now };
      rateLimitStore.set(ip, bucket);
      next();
      return;
    }

    const elapsed = now - bucket.lastRefill;
    if (elapsed > windowMs) {
      bucket.tokens = maxRequests - 1;
      bucket.lastRefill = now;
      next();
      return;
    }

    if (bucket.tokens > 0) {
      bucket.tokens -= 1;
      next();
      return;
    }

    const retryAfterSeconds = Math.ceil((windowMs - elapsed) / 1000);
    res.setHeader('Retry-After', retryAfterSeconds);
    res.status(429).json({
      error: 'RATE_LIMIT_EXCEEDED',
      message,
      retryAfterSeconds,
    });
  };
};

export const securityHeadersMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()');

  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Content-Security-Policy allowing legal OSM tiles and fonts
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://*.tile.openstreetmap.org https://tile.openstreetmap.org; connect-src 'self' ws: wss: http://localhost:* http://127.0.0.1:*;"
  );

  next();
};

// Global error handler middleware hiding stack traces and raw DB errors
export const errorHandlerMiddleware = (
  err: Error & { code?: string; status?: number },
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error(`[INTERNAL_ERROR] ${req.method} ${req.originalUrl}:`, err.message);

  const status = err.status && Number.isInteger(err.status) ? err.status : 500;

  res.status(status).json({
    error: err.code || 'INTERNAL_SERVER_ERROR',
    message: status === 500 ? 'Ha ocurrido un error interno en el servidor.' : err.message,
  });
};
