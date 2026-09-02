/**
 * Form and Entity Validators & Formatters
 * 
 * @author Frontend Engineering Team
 * @description Official validation routines for Ecuadorian Identification (Module 10),
 * personal names/surnames, and phone formatters.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates an Ecuadorian National Identity Card (Cédula de Identidad)
 * using the official Module 10 verification algorithm.
 * 
 * @param cedula - 10-digit identification string.
 */
export const validateEcuadorianCedula = (cedula: string): ValidationResult => {
  const clean = cedula.trim();

  if (!/^\d{10}$/.test(clean)) {
    return {
      isValid: false,
      error: 'La cédula debe contener exactamente 10 dígitos numéricos.',
    };
  }

  const province = parseInt(clean.substring(0, 2), 10);
  if (province < 1 || (province > 24 && province !== 30)) {
    return {
      isValid: false,
      error: 'Código de provincia no válido (los dos primeros dígitos deben estar entre 01 y 24).',
    };
  }

  const thirdDigit = parseInt(clean.charAt(2), 10);
  if (thirdDigit >= 6) {
    return {
      isValid: false,
      error: 'El 3er dígito debe ser menor a 6 para personas naturales ecuatorianas.',
    };
  }

  const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let sum = 0;

  for (let i = 0; i < 9; i++) {
    let val = parseInt(clean.charAt(i), 10) * coefficients[i];
    if (val >= 10) val -= 9;
    sum += val;
  }

  const remainder = sum % 10;
  const expectedVerifier = remainder === 0 ? 0 : 10 - remainder;
  const actualVerifier = parseInt(clean.charAt(9), 10);

  if (expectedVerifier !== actualVerifier) {
    return {
      isValid: false,
      error: 'Dígito verificador inválido (Módulo 10). La cédula ecuatoriana no existe o contiene errores.',
    };
  }

  return { isValid: true };
};

/**
 * Validates a person's first or last name:
 * - Length: 3 to 40 characters.
 * - Allowed: Alphabetical characters (A-Z, a-z), accents (á, é, í, ó, ú), 'ñ', 'ü', and single spaces.
 * - Forbidden: Numbers and symbols.
 * 
 * @param name - First name or surname string.
 * @param fieldLabel - User-facing name for error reporting.
 */
export const validatePersonName = (name: string, fieldLabel: string = 'El nombre'): ValidationResult => {
  const trimmed = name.trim();

  if (trimmed.length < 3) {
    return {
      isValid: false,
      error: `${fieldLabel} debe contener como mínimo 3 caracteres.`,
    };
  }

  if (trimmed.length > 40) {
    return {
      isValid: false,
      error: `${fieldLabel} no puede superar los 40 caracteres.`,
    };
  }

  // Regex strictly permitting letters, accented vowels, ñ, Ñ, ü, Ü, and spaces
  const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;
  if (!nameRegex.test(trimmed)) {
    return {
      isValid: false,
      error: `${fieldLabel} solo puede contener letras, tildes y la letra 'ñ'. No se permiten números ni símbolos.`,
    };
  }

  return { isValid: true };
};

/**
 * Validates an Ecuadorian phone number in international format (+593):
 * Example: '+593 98 472 8192'
 * 
 * @param phone - Phone number string.
 */
export const validatePhoneNumber = (phone: string): ValidationResult => {
  const trimmed = phone.trim();

  if (!trimmed.startsWith('+593')) {
    return {
      isValid: false,
      error: 'El teléfono debe iniciar con el prefijo internacional de Ecuador (+593).',
    };
  }

  // Strip non-digits
  const rawDigits = trimmed.replace(/[^\d]/g, '');

  if (rawDigits.length !== 12) {
    return {
      isValid: false,
      error: 'El número telefónico debe contener los 9 dígitos móviles (+593 9X XXX XXXX).',
    };
  }

  const mobilePrefix = rawDigits.substring(3, 4);
  if (mobilePrefix !== '9') {
    return {
      isValid: false,
      error: 'El número móvil ecuatoriano debe iniciar con el dígito 9 después de +593.',
    };
  }

  return { isValid: true };
};

/**
 * Formats user input as an Ecuadorian phone number with persistent prefix and dynamic spacing:
 * Format: '+593 98 472 8192'
 * 
 * @param input - Raw or partial user input string.
 * @returns Formatted phone string with fixed '+593' prefix.
 */
export const formatEcuadorianPhone = (input: string): string => {
  let digits = input.replace(/\D/g, '');

  // If input starts with 593 country code, strip it to only format local 9 digits
  if (digits.startsWith('593')) {
    digits = digits.substring(3);
  }

  // Cap at 9 digits
  digits = digits.substring(0, 9);

  let formatted = '+593';
  if (digits.length > 0) {
    // Group 1: 2 digits (e.g. '98')
    formatted += ' ' + digits.substring(0, 2);
  }
  if (digits.length > 2) {
    // Group 2: 3 digits (e.g. '472')
    formatted += ' ' + digits.substring(2, 5);
  }
  if (digits.length > 5) {
    // Group 3: 4 digits (e.g. '8192')
    formatted += ' ' + digits.substring(5, 9);
  }

  return formatted;
};
