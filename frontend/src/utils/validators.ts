/**
 * Form and Entity Validators & Formatters
 * 
 * @author Frontend Engineering Team
 * @description Official validation routines for Ecuadorian Identification (Module 10),
 * personal names/surnames, phone formatters, and strict ANT Automobile License Plate verification.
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
 * Validates vehicle text fields such as Brand or Model:
 * - Length: 2 to 30 characters.
 * - Allowed: Letters, numbers, spaces, and hyphens (e.g. 'Toyota', 'Hilux 4x4', 'D-Max').
 */
export const validateVehicleText = (value: string, fieldLabel: string = 'El campo'): ValidationResult => {
  const trimmed = value.trim();

  if (trimmed.length < 2) {
    return {
      isValid: false,
      error: `${fieldLabel} debe contener al menos 2 caracteres.`,
    };
  }

  if (trimmed.length > 30) {
    return {
      isValid: false,
      error: `${fieldLabel} no puede superar los 30 caracteres.`,
    };
  }

  const validRegex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\-\.\/]+$/;
  if (!validRegex.test(trimmed)) {
    return {
      isValid: false,
      error: `${fieldLabel} contiene caracteres no permitidos.`,
    };
  }

  return { isValid: true };
};

/**
 * Validates a vehicle manufacturing year (2000 to 2030).
 */
export const validateVehicleYear = (year: number | string): ValidationResult => {
  const num = Number(year);
  if (isNaN(num) || num < 2000 || num > 2030) {
    return {
      isValid: false,
      error: 'El año debe ser un número válido entre 2000 y 2030.',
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

  if (digits.startsWith('593')) {
    digits = digits.substring(3);
  }

  while (digits.startsWith('0')) {
    digits = digits.substring(1);
  }

  digits = digits.substring(0, 9);

  let formatted = '+593';
  if (digits.length > 0) {
    formatted += ' ' + digits.substring(0, 2);
  }
  if (digits.length > 2) {
    formatted += ' ' + digits.substring(2, 5);
  }
  if (digits.length > 5) {
    formatted += ' ' + digits.substring(5, 9);
  }

  return formatted;
};

/**
 * Official Mapping of Ecuadorian Provinces and their ANT Initial Letters:
 */
export const ECUADOR_PROVINCE_CODES: Record<string, string> = {
  A: 'Azuay',
  B: 'Bolívar',
  U: 'Cañar',
  C: 'Carchi',
  X: 'Cotopaxi',
  H: 'Chimborazo',
  O: 'El Oro',
  E: 'Esmeraldas',
  W: 'Galápagos',
  G: 'Guayas',
  I: 'Imbabura',
  L: 'Loja',
  R: 'Los Ríos',
  M: 'Manabí',
  V: 'Morona Santiago',
  N: 'Napo',
  S: 'Pastaza',
  P: 'Pichincha',
  Q: 'Orellana',
  K: 'Sucumbíos',
  T: 'Tungurahua',
  Z: 'Zamora Chinchipe',
  Y: 'Santa Elena',
  J: 'Santo Domingo de los Tsáchilas',
};

/**
 * Validates an Ecuadorian vehicle/automobile license plate under strict ANT standards.
 * Standard format for automobiles/trucks: 3 letters and exactly 4 digits (e.g. GBA-4821, PCK-9012, ABC-1234).
 * 
 * Rules:
 * 1. 3 alphabetical characters (A-Z) followed by exactly 4 numeric digits.
 * 2. 1st letter must strictly match one of the 24 Ecuadorian provinces (D and F are excluded).
 * 
 * @param plate - License plate string (e.g. 'GBA-4821' or 'GBA4821').
 */
export const validateEcuadorianLicensePlate = (plate: string): ValidationResult => {
  if (!plate || !plate.trim()) {
    return {
      isValid: false,
      error: 'La placa vehicular es requerida.',
    };
  }

  // Normalize: remove spaces, hyphens, and uppercase
  const cleanPlate = plate.replace(/[\s-]/g, '').toUpperCase();

  // Strict Car Regex: 3 letters + exactly 4 numeric digits
  const carRegex = /^[A-Z]{3}\d{4}$/;

  if (!carRegex.test(cleanPlate)) {
    return {
      isValid: false,
      error: 'Formato inválido (ANT). Debe tener 3 letras y exactamente 4 dígitos (Ej. GBA-4821).',
    };
  }

  const initialLetter = cleanPlate.charAt(0);
  const provinceName = ECUADOR_PROVINCE_CODES[initialLetter];

  if (!provinceName) {
    return {
      isValid: false,
      error: `La letra inicial '${initialLetter}' no pertenece a ninguna provincia del Ecuador (ANT).`,
    };
  }

  return { isValid: true };
};

/**
 * Formats user input as a standard Ecuadorian automobile plate (e.g. 'GBA-4821').
 * Strips special symbols, caps at 3 letters and 4 digits, and places the hyphen automatically.
 * 
 * @param input - Raw user input string.
 * @returns Standard formatted license plate.
 */
export const formatEcuadorianLicensePlate = (input: string): string => {
  const upper = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  
  // Extract up to 3 leading letters and up to 4 digits
  const letters = upper.slice(0, 3).replace(/[^A-Z]/g, '');
  const remaining = upper.slice(letters.length);
  const digits = remaining.replace(/[^0-9]/g, '').slice(0, 4);

  if (digits.length > 0) {
    return `${letters}-${digits}`;
  }
  return letters;
};
