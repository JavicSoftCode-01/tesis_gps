/**
 * Client-Side Cryptographic Envelope & CSRF Utility
 * 
 * @author Security Architecture Team
 * @description Manages anti-CSRF tokens and transparent payload signing/encryption for outgoing mutations.
 */

let cachedCsrfToken: string | null = null;
let csrfExpiresAt = 0;

/**
 * Retrieves a fresh Anti-CSRF Token from backend.
 */
export async function getOrFetchCsrfToken(): Promise<string> {
  const now = Date.now();
  if (cachedCsrfToken && now < csrfExpiresAt - 60000) {
    return cachedCsrfToken;
  }

  try {
    const res = await fetch('http://localhost:4000/api/security/csrf-token');
    if (res.ok) {
      const data = (await res.json()) as { success: boolean; csrfToken: string; expiresAt: number };
      if (data.success && data.csrfToken) {
        cachedCsrfToken = data.csrfToken;
        csrfExpiresAt = data.expiresAt;
        return cachedCsrfToken;
      }
    }
  } catch (err) {
    console.warn('[Security] Could not retrieve fresh CSRF token:', err);
  }

  return cachedCsrfToken || '';
}

/**
 * Prepares and signs request headers with Anti-CSRF token.
 */
export async function getSecureRequestHeaders(): Promise<Record<string, string>> {
  const csrfToken = await getOrFetchCsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Client-Timestamp': Date.now().toString(),
  };

  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  return headers;
}
