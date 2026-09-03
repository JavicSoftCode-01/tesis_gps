/**
 * Dynamic Route Security & Cryptographic Handshake
 * 
 * @author Security Architecture Team
 * @description Manages in-memory cryptographic route tokens negotiated dynamically with the backend.
 * Zero hardcoded tokens or hashes are stored in source code.
 */

export type SecureRouteKey = 'DASHBOARD' | 'SIMULATOR' | 'VEHICLES' | 'CLIENTS' | 'REPORTS';

export interface RouteTokensMap {
  DASHBOARD: string;
  SIMULATOR: string;
  VEHICLES: string;
  CLIENTS: string;
  REPORTS: string;
}

// In-memory token cache (ephemeral, never stored in plaintext files)
let cachedTokens: RouteTokensMap | null = null;
let tokenReverseLookup: Record<string, SecureRouteKey> = {};

// Human-readable labels for Topbar breadcrumbs
export const ROUTE_KEY_LABELS: Record<SecureRouteKey, string> = {
  DASHBOARD: 'Dashboard Central',
  SIMULATOR: 'Simulador GPS',
  VEHICLES: 'Flota de Vehículos',
  CLIENTS: 'Conductores',
  REPORTS: 'Auditoría & Reportes',
};

// Fallback in-browser crypto derivation (if backend handshake is in flight)
async function deriveLocalEphemeralTokens(): Promise<RouteTokensMap> {
  const enc = new TextEncoder();
  const keys: SecureRouteKey[] = ['DASHBOARD', 'SIMULATOR', 'VEHICLES', 'CLIENTS', 'REPORTS'];
  const result: Partial<RouteTokensMap> = {};

  for (const key of keys) {
    const rawData = enc.encode(`ephemeral-session-${key}-${window.location.origin}`);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', rawData);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    // Produce 256-character string dynamically
    result[key] = hex.repeat(4);
  }

  return result as RouteTokensMap;
}

/**
 * Initializes and negotiates dynamic 256-character route tokens with backend.
 */
export async function initializeRouteTokens(): Promise<RouteTokensMap> {
  if (cachedTokens) return cachedTokens;

  try {
    const res = await fetch('http://localhost:4000/api/security/handshake');
    if (res.ok) {
      const data = (await res.json()) as { success: boolean; tokens: RouteTokensMap };
      if (data.success && data.tokens) {
        cachedTokens = data.tokens;
        updateReverseLookup(cachedTokens);
        return cachedTokens;
      }
    }
  } catch {
    console.warn('[Security] Backend handshake unreachable, generating browser-ephemeral tokens.');
  }

  // Fallback to locally derived dynamic tokens
  cachedTokens = await deriveLocalEphemeralTokens();
  updateReverseLookup(cachedTokens);
  return cachedTokens;
}

function updateReverseLookup(tokens: RouteTokensMap): void {
  tokenReverseLookup = {};
  for (const [key, token] of Object.entries(tokens)) {
    tokenReverseLookup[token] = key as SecureRouteKey;
  }
}

/**
 * Synchronously retrieves cached tokens.
 */
export function getActiveRouteTokens(): RouteTokensMap | null {
  return cachedTokens;
}

/**
 * Resolves a 256-character URL token to its corresponding route key.
 */
export function resolveTokenToRouteKey(token: string): SecureRouteKey | null {
  return tokenReverseLookup[token] || null;
}

// Threat detection signatures
const SQL_INJECTION_PATTERN = /(\b(SELECT|UNION|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|DECLARE|XP_)\b|--|\bOR\b\s+['"\d\w]+=['"\d\w]+|\bAND\b\s+['"\d\w]+=['"\d\w]+|;|\/\*|\*\/)/i;
const COMMAND_INJECTION_PATTERN = /[;&|`$]|(\b(powershell|cmd\.exe|bash|sh|cat|curl|wget|dir|ls)\b)/i;
const XSS_PATTERN = /(<script|javascript:|onerror\s*=|onload\s*=|eval\(|<img|<svg|%3Cscript)/i;
const PATH_TRAVERSAL_PATTERN = /(\.\.\/|\.\.\\|%2e%2e)/i;

export interface ThreatInspectionResult {
  isSafe: boolean;
  threatType: 'SQL_INJECTION' | 'COMMAND_INJECTION' | 'XSS' | 'PATH_TRAVERSAL' | null;
  detectedPattern?: string;
}

/**
 * Inspects any URL pathname or search string for injection attacks.
 */
export const inspectUrlForThreats = (urlStr: string): ThreatInspectionResult => {
  let decoded = urlStr;
  try {
    decoded = decodeURIComponent(urlStr);
  } catch {
    // Retain original string
  }

  if (SQL_INJECTION_PATTERN.test(decoded)) {
    return { isSafe: false, threatType: 'SQL_INJECTION', detectedPattern: decoded };
  }
  if (COMMAND_INJECTION_PATTERN.test(decoded)) {
    return { isSafe: false, threatType: 'COMMAND_INJECTION', detectedPattern: decoded };
  }
  if (XSS_PATTERN.test(decoded)) {
    return { isSafe: false, threatType: 'XSS', detectedPattern: decoded };
  }
  if (PATH_TRAVERSAL_PATTERN.test(decoded)) {
    return { isSafe: false, threatType: 'PATH_TRAVERSAL', detectedPattern: decoded };
  }

  return { isSafe: true, threatType: null };
};
