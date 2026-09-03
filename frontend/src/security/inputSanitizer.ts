/**
 * Global Input Sanitizer & Security Utilities
 * 
 * @author Security & QA Engineering Team
 * @description Provides input disinfection against SQL Injection, Command Injection, XSS,
 * and malicious HTML tags.
 */

// Hostile signatures for threat detection
const SQL_INJECTION_PATTERN = /(\b(SELECT|UNION|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|DECLARE|XP_)\b|--|\bOR\b\s+['"\d\w]+=['"\d\w]+|\bAND\b\s+['"\d\w]+=['"\d\w]+|;|\/\*|\*\/)/i;
const COMMAND_INJECTION_PATTERN = /[;&|`$]|(\b(powershell|cmd\.exe|bash|sh|cat|curl|wget|dir|ls)\b)/i;
const XSS_PATTERN = /(<script|javascript:|onerror\s*=|onload\s*=|eval\(|<img|<svg|%3Cscript)/i;

/**
 * Checks if raw input contains malicious exploit vectors.
 */
export function containsThreatVector(raw: string): { isMalicious: boolean; type?: string } {
  if (!raw) return { isMalicious: false };
  if (SQL_INJECTION_PATTERN.test(raw)) return { isMalicious: true, type: 'SQL_INJECTION' };
  if (COMMAND_INJECTION_PATTERN.test(raw)) return { isMalicious: true, type: 'COMMAND_INJECTION' };
  if (XSS_PATTERN.test(raw)) return { isMalicious: true, type: 'XSS' };
  return { isMalicious: false };
}

/**
 * Strips HTML tags, malicious quotation marks, and shell command metacharacters.
 */
export function sanitizeTextInput(raw: string, maxLength?: number): string {
  if (!raw) return '';

  let cleaned = raw
    // Strip HTML/SVG tags
    .replace(/<[^>]*>?/gm, '')
    // Remove shell command metacharacters: | ; & ` $
    .replace(/[|;&`$]/g, '')
    // Remove dangerous SQL escape sequences
    .replace(/--|\/\*|\*\//g, '')
    // Replace dangerous raw single quotes and backslashes
    .replace(/['\\]/g, '');

  if (maxLength && maxLength > 0) {
    cleaned = cleaned.slice(0, maxLength);
  }

  return cleaned;
}

/**
 * Restricts input strictly to digits (0-9). Useful for Ecuadorian Cédula & Phone numbers.
 */
export function sanitizeNumericInput(raw: string, maxLength?: number): string {
  if (!raw) return '';
  let digitsOnly = raw.replace(/\D/g, '');
  if (maxLength && maxLength > 0) {
    digitsOnly = digitsOnly.slice(0, maxLength);
  }
  return digitsOnly;
}

/**
 * Restricts input to Ecuadorian vehicle license plate format: uppercase letters, numbers, and single hyphen.
 */
export function sanitizeLicensePlateInput(raw: string, maxLength = 8): string {
  if (!raw) return '';
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, maxLength);
}

/**
 * Sanitizes generic search queries without breaking natural words.
 */
export function sanitizeSearchQuery(raw: string, maxLength = 100): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>?/gm, '')
    .replace(/[|;&`$]/g, '')
    .replace(/--|\/\*|\*\//g, '')
    .replace(/['\\]/g, '')
    .slice(0, maxLength);
}
