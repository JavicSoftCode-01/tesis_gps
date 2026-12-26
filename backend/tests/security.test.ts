import {
  validateEcuadorianCedula,
  validateEcuadorianLicensePlate,
  validatePhoneNumber,
  validatePersonName,
  formatEcuadorianLicensePlate,
} from '../src/utils/validators';
import { AuthService } from '../src/services/authService';
import { calculateMonotonicScore } from '../src/services/rentalService';

async function runTestSuite() {
  console.log('='.repeat(70));
  console.log('  FLEETTRACK GPS - SUITE DE PRUEBAS AUTOMATIZADAS (L1 - L4)');
  console.log('='.repeat(70));

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string) => {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}`);
      failed++;
    }
  };

  console.log('\n--- 1. Pruebas Unitarias de Validadores de Dominio Ecuatoriano ---');
  // Cédula válida (Módulo 10)
  assert(validateEcuadorianCedula('0928374651').isValid, 'Cédula Guayas válida aprobada');
  assert(validateEcuadorianCedula('1710034065').isValid, 'Cédula Pichincha válida aprobada');
  // Cédulas inválidas
  assert(!validateEcuadorianCedula('0928374650').isValid, 'Cédula con dígito verificador adulterado rechazada');
  assert(!validateEcuadorianCedula('3510034065').isValid, 'Cédula con provincia inexistente (>24) rechazada');
  assert(!validateEcuadorianCedula('171003406').isValid, 'Cédula con menos de 10 dígitos rechazada');
  assert(!validateEcuadorianCedula(null).isValid, 'Cédula null rechazada sin lanzar TypeError');

  // Placas vehiculares ANT
  assert(validateEcuadorianLicensePlate('GBA-1234').isValid, 'Placa válida Guayas (G) con guion aprobada');
  assert(validateEcuadorianLicensePlate('pbc5678').isValid, 'Placa válida Pichincha (P) minúsculas aprobada');
  assert(formatEcuadorianLicensePlate('gba1234') === 'GBA-1234', 'Formateador canónico ANT genera GBA-1234');
  assert(!validateEcuadorianLicensePlate('FZZ-1234').isValid, 'Placa con inicial inexistente F rechazada');
  assert(!validateEcuadorianLicensePlate('GBA-12').isValid, 'Placa con menos dígitos rechazada');

  // Teléfono internacional Ecuador
  assert(validatePhoneNumber('+593 99 123 4567').isValid, 'Teléfono móvil ecuatoriano válido aprobado');
  assert(!validatePhoneNumber('0991234567').isValid, 'Teléfono sin prefijo +593 rechazado');

  // Nombres de personas
  assert(validatePersonName('Carlos Andrés').isValid, 'Nombre con tilde y espacios aprobado');
  assert(!validatePersonName('C1').isValid, 'Nombre demasiado corto con números rechazado');

  console.log('\n--- 2. Pruebas de Criptografía, Hashing y Seguridad ---');
  // Argon2id
  const password = 'SuperSecretPassword2026!';
  const hashedPassword = await AuthService.hashPassword(password);
  assert(hashedPassword.startsWith('$argon2id$'), 'Contraseña hasheada usando Argon2id');
  const isMatch = await AuthService.verifyPassword(hashedPassword, password);
  assert(isMatch, 'Verificación de contraseña correcta con Argon2id');
  const isWrongMatch = await AuthService.verifyPassword(hashedPassword, 'WrongPassword!');
  assert(!isWrongMatch, 'Contraseña errónea rechazada por Argon2id');

  // CSRF Tokens
  const sessionToken = 'mock-session-token-32-bytes-long-string-test';
  const csrfToken = AuthService.generateCsrfToken(sessionToken);
  assert(AuthService.verifyCsrfToken(sessionToken, csrfToken), 'Token CSRF legítimo verificado con éxito');
  assert(!AuthService.verifyCsrfToken(sessionToken, 'tampered-csrf-token'), 'Token CSRF adulterado rechazado');
  assert(!AuthService.verifyCsrfToken(sessionToken, ''), 'Token CSRF vacío rechazado');

  console.log('\n--- 3. Pruebas de Lógica de Riesgo y Scoring Monotónico ---');
  // Conductor prudente
  const safeProfile = calculateMonotonicScore(60, 35, 0, 0, 2);
  assert(safeProfile.level === 'LOW' && safeProfile.score < 35, 'Perfil prudente clasificado como LOW con score bajo');

  // Conductor temerario (exceso de velocidad > 110 km/h y frenadas bruscas)
  const dangerousProfile = calculateMonotonicScore(125, 75, 5, 4, 1);
  assert(dangerousProfile.level === 'HIGH' && dangerousProfile.score >= 65, 'Perfil peligroso clasificado como HIGH con score alto');

  console.log('\n' + '='.repeat(70));
  console.log(`  RESUMEN: ${passed} pasados, ${failed} fallidos`);
  console.log('='.repeat(70));

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('  TODAS LAS PRUEBAS AUTOMATIZADAS PASARON EXITOSAMENTE (100% OK).\n');
  }
}

runTestSuite().catch((err) => {
  console.error('Error fatal ejecutando test suite:', err);
  process.exit(1);
});
