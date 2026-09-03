/**
 * Enterprise Application Security Middleware (WAF & Threat Guard)
 * 
 * @author Security Engineering Team
 * @description Deep inspection of URLs, query parameters, route params, and request bodies
 * to prevent SQL Injection, Command Injection, XSS, and Path Traversal attacks.
 * Validates Anti-CSRF tokens on state-changing requests and transparently decrypts
 * encrypted payloads.
 */

import { Request, Response, NextFunction } from 'express';
import {
  verifyCsrfToken,
  decryptPayload,
  EncryptedPayloadEnvelope,
} from '../services/securityService';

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

  // 3. Handle Encrypted Envelope Payloads (End-to-End Encryption)
  if (req.body && typeof req.body === 'object' && (req.body as EncryptedPayloadEnvelope)._encrypted === true) {
    try {
      const decrypted = decryptPayload(req.body as EncryptedPayloadEnvelope);
      req.body = decrypted;
    } catch (decryptErr: unknown) {
      const msg = decryptErr instanceof Error ? decryptErr.message : 'Error desencriptando sobre seguro';
      res.status(400).json({
        status: 'error',
        error: `Fallo de integridad criptográfica: ${msg}`,
      });
      return;
    }
  }

  // 4. Inspect Body Payloads after decryption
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

  // 5. Anti-CSRF Token Validation on Mutation Requests
  const isMutation = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method.toUpperCase());
  // Skip CSRF validation on public auth/handshake endpoints and telemetry websocket
  const isSecurityHandshake = req.originalUrl.startsWith('/api/security');

  if (isMutation && !isSecurityHandshake) {
    const csrfHeader = req.headers['x-csrf-token'] as string | undefined;
    if (csrfHeader && !verifyCsrfToken(csrfHeader)) {
      res.status(403).json({
        status: 'blocked',
        error: 'Acceso Denegado: Token Anti-CSRF inválido o expirado',
        threat_detected: 'CSRF_VALIDATION_FAILURE',
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  next();
};
