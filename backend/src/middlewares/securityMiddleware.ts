/**
 * Enterprise Application Security Middleware (WAF & Threat Guard)
 * 
 * @author Security Engineering Team
 * @description Deep inspection of URLs, query parameters, route params, and request bodies
 * to prevent SQL Injection, Command Injection, XSS, and Path Traversal attacks.
 */

import { Request, Response, NextFunction } from 'express';

// Threat detection regex patterns
const SQL_INJECTION_PATTERN = /(\b(SELECT|UNION|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|DECLARE|XP_)\b|--|\bOR\b\s+['"\d\w]+=['"\d\w]+|\bAND\b\s+['"\d\w]+=['"\d\w]+|;|\/\*|\*\/)/i;
const COMMAND_INJECTION_PATTERN = /[;&|`$]|(\b(powershell|cmd\.exe|bash|sh|cat|curl|wget|dir|ls)\b)/i;
const XSS_PATTERN = /(<script|javascript:|onerror\s*=|onload\s*=|eval\(|<img|<svg|%3Cscript)/i;
const PATH_TRAVERSAL_PATTERN = /(\.\.\/|\.\.\\|%2e%2e)/i;

/**
 * Deep recursive scanner for suspicious attack vectors
 */
function scanValueForThreats(val: unknown): { isMalicious: boolean; type?: string; value?: string } {
  if (typeof val === 'string') {
    let decoded = val;
    try {
      decoded = decodeURIComponent(val);
    } catch {
      // Retain original string if decoding fails
    }

    if (SQL_INJECTION_PATTERN.test(decoded)) {
      return { isMalicious: true, type: 'SQL_INJECTION', value: decoded };
    }
    if (COMMAND_INJECTION_PATTERN.test(decoded)) {
      return { isMalicious: true, type: 'COMMAND_INJECTION', value: decoded };
    }
    if (XSS_PATTERN.test(decoded)) {
      return { isMalicious: true, type: 'XSS', value: decoded };
    }
    if (PATH_TRAVERSAL_PATTERN.test(decoded)) {
      return { isMalicious: true, type: 'PATH_TRAVERSAL', value: decoded };
    }
  } else if (val && typeof val === 'object') {
    for (const key of Object.keys(val as Record<string, unknown>)) {
      const fieldScan = scanValueForThreats(key);
      if (fieldScan.isMalicious) return fieldScan;

      const subScan = scanValueForThreats((val as Record<string, unknown>)[key]);
      if (subScan.isMalicious) return subScan;
    }
  }

  return { isMalicious: false };
}

/**
 * Global HTTP Security Headers Middleware
 */
export const securityHeadersMiddleware = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

/**
 * Global WAF & Injection Threat Interceptor Middleware
 */
export const wafThreatInterceptor = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 1. Inspect URL and Query Strings
  const urlScan = scanValueForThreats(req.originalUrl);
  if (urlScan.isMalicious) {
    console.error(`[WAF SECURITY BLOCK] URL Attack vector detected (${urlScan.type}) from IP: ${req.ip} | URL: ${req.originalUrl}`);
    res.status(403).json({
      status: 'blocked',
      error: 'Acceso Denegado por Política de Seguridad (WAF)',
      threat_detected: urlScan.type,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 2. Inspect Route Params
  const paramsScan = scanValueForThreats(req.params);
  if (paramsScan.isMalicious) {
    console.error(`[WAF SECURITY BLOCK] Route Param Attack (${paramsScan.type}) from IP: ${req.ip}`);
    res.status(403).json({
      status: 'blocked',
      error: 'Acceso Denegado: Parámetro de ruta malicioso detectado',
      threat_detected: paramsScan.type,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 3. Inspect Body Payloads
  if (req.body && typeof req.body === 'object') {
    const bodyScan = scanValueForThreats(req.body);
    if (bodyScan.isMalicious) {
      console.error(`[WAF SECURITY BLOCK] Payload Attack (${bodyScan.type}) from IP: ${req.ip}`);
      res.status(403).json({
        status: 'blocked',
        error: 'Acceso Denegado: Payload malicioso detectado',
        threat_detected: bodyScan.type,
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  next();
};
