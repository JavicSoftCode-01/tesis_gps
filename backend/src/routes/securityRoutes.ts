/**
 * Security Handshake & CSRF Route
 * 
 * @author Security Architecture Team
 * @description Exposes cryptographic route tokens and anti-CSRF challenge tokens.
 */

import { Router, Request, Response } from 'express';
import {
  getDynamicRouteTokens,
  generateCsrfToken,
  encryptPayload,
} from '../services/securityService';

const router: Router = Router();

/**
 * GET /api/security/handshake
 * Negotiates dynamic 256-character cryptographic route tokens with the client.
 */
router.get('/handshake', (_req: Request, res: Response): void => {
  const tokens = getDynamicRouteTokens();
  res.status(200).json({
    success: true,
    tokens,
    algorithm: 'HMAC-SHA256-x4 (256 characters)',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/security/csrf-token
 * Issues a cryptographically signed anti-CSRF token required for state-changing operations.
 */
router.get('/csrf-token', (_req: Request, res: Response): void => {
  const { token, expiresAt } = generateCsrfToken();
  res.status(200).json({
    success: true,
    csrfToken: token,
    expiresAt,
  });
});

/**
 * GET /api/security/crypto-challenge
 * Provides key derivation salt / verification challenge for client-side encrypted envelope support.
 */
router.get('/crypto-challenge', (_req: Request, res: Response): void => {
  const sampleEncrypted = encryptPayload({ verified: true, role: 'authorized_operator' });
  res.status(200).json({
    success: true,
    envelope: sampleEncrypted,
  });
});

export default router;
