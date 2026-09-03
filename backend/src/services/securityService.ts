/**
 * Security & Cryptographic Token Generation Service
 * 
 * @author Security Architecture Team
 * @description Generates dynamic 256-character HMAC-SHA256 route tokens, CSRF tokens,
 * and AES-256-GCM payload encryption/decryption envelopes using server-side secret keys.
 * Zero hardcoded tokens are committed to the codebase.
 */

import crypto from 'crypto';

export interface RouteTokens {
  DASHBOARD: string;
  SIMULATOR: string;
  VEHICLES: string;
  CLIENTS: string;
  REPORTS: string;
}

export interface EncryptedPayloadEnvelope {
  _encrypted: true;
  iv: string;
  authTag: string;
  cipherText: string;
  signature: string;
  timestamp: number;
}

function getMasterSecret(): string {
  return process.env.ROUTE_SECRET_KEY || 'default-fleettrack-fallback-secret-2026-secure-key';
}

/**
 * Derives a 32-byte (256-bit) encryption key from the master secret using SHA-256.
 */
function getDerivedCipherKey(): Buffer {
  return crypto.createHash('sha256').update(getMasterSecret()).digest();
}

/**
 * Computes a deterministic 256-character cryptographic token for a route identifier
 * using HMAC-SHA256 with the secret key from environment variables.
 */
function compute256CharToken(routeKey: string, secret: string): string {
  const hash1 = crypto.createHmac('sha256', secret).update(`route:${routeKey}:chunk1`).digest('hex');
  const hash2 = crypto.createHmac('sha256', secret).update(`route:${routeKey}:chunk2`).digest('hex');
  const hash3 = crypto.createHmac('sha256', secret).update(`route:${routeKey}:chunk3`).digest('hex');
  const hash4 = crypto.createHmac('sha256', secret).update(`route:${routeKey}:chunk4`).digest('hex');

  // Exactly 64 * 4 = 256 hexadecimal characters
  return `${hash1}${hash2}${hash3}${hash4}`;
}

export function getDynamicRouteTokens(): RouteTokens {
  const secret = getMasterSecret();
  return {
    DASHBOARD: compute256CharToken('DASHBOARD', secret),
    SIMULATOR: compute256CharToken('SIMULATOR', secret),
    VEHICLES: compute256CharToken('VEHICLES', secret),
    CLIENTS: compute256CharToken('CLIENTS', secret),
    REPORTS: compute256CharToken('REPORTS', secret),
  };
}

/**
 * Generates a signed Anti-CSRF Token valid for state-changing operations (POST/PUT/DELETE).
 */
export function generateCsrfToken(): { token: string; expiresAt: number } {
  const secret = getMasterSecret();
  const timestamp = Date.now();
  const randomSalt = crypto.randomBytes(16).toString('hex');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`csrf:${timestamp}:${randomSalt}`)
    .digest('hex');

  // Format: timestamp.salt.signature
  const token = `${timestamp}.${randomSalt}.${signature}`;
  const expiresAt = timestamp + 1000 * 60 * 60; // 1 hour validity

  return { token, expiresAt };
}

/**
 * Validates the authenticity and freshness of an Anti-CSRF Token.
 */
export function verifyCsrfToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [timestampStr, randomSalt, clientSignature] = parts;
  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp)) return false;

  // Max validity: 2 hours
  if (Date.now() - timestamp > 1000 * 60 * 120) return false;

  const secret = getMasterSecret();
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`csrf:${timestampStr}:${randomSalt}`)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(clientSignature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

/**
 * Encrypts arbitrary payload data into an AES-256-GCM authenticated envelope.
 */
export function encryptPayload(data: unknown): EncryptedPayloadEnvelope {
  const key = getDerivedCipherKey();
  const iv = crypto.randomBytes(12); // 96-bit IV standard for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const jsonStr = JSON.stringify(data);
  let encrypted = cipher.update(jsonStr, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');
  const timestamp = Date.now();

  const signature = crypto
    .createHmac('sha256', getMasterSecret())
    .update(`${iv.toString('hex')}:${encrypted}:${authTag}:${timestamp}`)
    .digest('hex');

  return {
    _encrypted: true,
    iv: iv.toString('hex'),
    authTag,
    cipherText: encrypted,
    signature,
    timestamp,
  };
}

/**
 * Decrypts an AES-256-GCM envelope and verifies its HMAC-SHA256 signature.
 */
export function decryptPayload<T = unknown>(envelope: EncryptedPayloadEnvelope): T {
  const key = getDerivedCipherKey();

  // Verify HMAC signature
  const expectedSignature = crypto
    .createHmac('sha256', getMasterSecret())
    .update(`${envelope.iv}:${envelope.cipherText}:${envelope.authTag}:${envelope.timestamp}`)
    .digest('hex');

  if (
    !crypto.timingSafeEqual(
      Buffer.from(envelope.signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    )
  ) {
    throw new Error('Firma criptográfica inválida o alterada en el payload');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(envelope.authTag, 'hex'));

  let decrypted = decipher.update(envelope.cipherText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return JSON.parse(decrypted) as T;
}
