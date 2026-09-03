/**
 * Backend Validation Utilities
 * 
 * @author Backend Engineering Team
 * @description Validates Ecuadorian Module 10 identification, name constraints, phone format, and strict ANT Automobile License Plates.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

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
      error: 'Dígito verificador inválido (Módulo 10). Cédula ecuatoriana no válida.',
    };
  }

  return { isValid: true };
};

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

  const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;
  if (!nameRegex.test(trimmed)) {
    return {
      isValid: false,
      error: `${fieldLabel} solo puede contener letras, tildes y la letra 'ñ'. No se permiten números ni símbolos.`,
    };
  }

  return { isValid: true };
};

export const validatePhoneNumber = (phone: string): ValidationResult => {
  const trimmed = phone.trim();

  if (!trimmed.startsWith('+593')) {
    return {
      isValid: false,
      error: 'El teléfono debe iniciar con el prefijo internacional de Ecuador (+593).',
    };
  }

  const rawDigits = trimmed.replace(/[^\d]/g, '');

  if (rawDigits.length !== 12) {
    return {
      isValid: false,
      error: 'El número telefónico debe contener 9 dígitos después del prefijo +593 (Ej. +593 98 472 8192).',
    };
  }

  const mobilePrefix = rawDigits.substring(3, 4);
  if (mobilePrefix !== '9') {
    return {
      isValid: false,
      error: 'El número móvil debe iniciar con el dígito 9 después de +593.',
    };
  }

  return { isValid: true };
};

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
 * Validates an Ecuadorian vehicle license plate under strict ANT standards (automobiles only, 3 letters + 4 digits).
 */
export const validateEcuadorianLicensePlate = (plate: string): ValidationResult => {
  if (!plate || !plate.trim()) {
    return {
      isValid: false,
      error: 'La placa vehicular es obligatoria.',
    };
  }

  const cleanPlate = plate.replace(/[\s-]/g, '').toUpperCase();
  const carRegex = /^[A-Z]{3}\d{4}$/;

  if (!carRegex.test(cleanPlate)) {
    return {
      isValid: false,
      error: 'Formato de placa inválido (ANT). Debe tener 3 letras y exactamente 4 dígitos (Ej. GBA-4821).',
    };
  }

  const initialLetter = cleanPlate.charAt(0);
  const provinceName = ECUADOR_PROVINCE_CODES[initialLetter];

  if (!provinceName) {
    return {
      isValid: false,
      error: `La letra inicial '${initialLetter}' no corresponde a ninguna provincia del Ecuador (ANT).`,
    };
  }

  return { isValid: true };
};

/**
 * Formats clean characters into canonical ANT license plate format: ABC-1234.
 */
export const formatEcuadorianLicensePlate = (plate: string): string => {
  const clean = plate.replace(/[\s-]/g, '').toUpperCase();
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 7)}`;
};
