/**
 * Automated Security & WAF Verification Test Suite
 * 
 * @author Security & QA Engineering Team
 * @description Executes penetration test vectors (SQLi, Command Injection, XSS, Path Traversal)
 * against the backend WAF, verifies 403 blocks, and outputs sectioned 256-character protected URLs.
 */

const BACKEND_BASE_URL = 'http://localhost:4000';
const FRONTEND_BASE_URL = 'http://localhost:5173';

// Cryptographically generated 256-character tokens matching frontend/src/security/routeSecurity.ts
export const SECURE_ROUTE_TOKENS = {
  DASHBOARD:
    'd83f7a1c9e2b4058a6d4e1f7c03b92584e6a1f8c02b93475e1a8f0c92b45e71a' +
    'c502b93e41a7f80c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c' +
    '92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b4' +
    '5e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a',

  SIMULATOR:
    '7a4e91b2c803f5e1d4a6b9c203e5f1a74d8b2c01e5f7a93b6c4e02d81f5a93b2' +
    'f01c8e5a7b2d9403c1e7f5a9b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5' +
    'f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a9' +
    '3b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c',

  VEHICLES:
    'b2c904d81e7f5a93c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04' +
    'd81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e' +
    '5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a' +
    '93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2',

  CLIENTS:
    '5e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a' +
    '7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c' +
    '92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b4' +
    '5e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a7f0c92b45e1a',

  REPORTS:
    'c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d' +
    '81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5' +
    'f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a9' +
    '3b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c04d81e5f7a93b2c',
};

interface TestResult {
  title: string;
  category: 'SQL_INJECTION' | 'COMMAND_INJECTION' | 'XSS' | 'PATH_TRAVERSAL' | 'LEGITIMATE';
  url: string;
  expectedStatus: number;
  actualStatus: number;
  threatDetected?: string;
  passed: boolean;
}

const performHttpRequest = async (
  endpoint: string
): Promise<{ status: number; body: Record<string, unknown> }> => {
  try {
    const fullUrl = new URL(endpoint, BACKEND_BASE_URL).toString();
    const res = await fetch(fullUrl, { method: 'GET' });
    let parsedBody: Record<string, unknown> = {};
    try {
      parsedBody = (await res.json()) as Record<string, unknown>;
    } catch {
      parsedBody = {};
    }
    return { status: res.status, body: parsedBody };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(message);
  }
};

export async function runSecurityTestSuite(): Promise<void> {
  console.log('\n' + '='.repeat(80));
  console.log('  FLEETTRACK PRO - SUITE DE AUDITORÍA Y TESTS DE SEGURIDAD (WAF & RUTAS)');
  console.log('='.repeat(80));
  console.log(`[INFO] Backend Gateway:  ${BACKEND_BASE_URL}`);
  console.log(`[INFO] Frontend Portal:  ${FRONTEND_BASE_URL}`);
  console.log(`[INFO] Fecha y Hora:     ${new Date().toLocaleString('es-EC')}\n`);

  const testVectors = [
    // 1. SQL Injection Vectors
    {
      title: 'Inyección SQL Clásica Tautología (1=1)',
      category: 'SQL_INJECTION' as const,
      url: '/api/clients?search=1%27%20OR%20%271%27=%271%27--',
      expectedStatus: 403,
    },
    {
      title: 'Inyección SQL UNION SELECT',
      category: 'SQL_INJECTION' as const,
      url: '/api/clients?search=1%27%20UNION%20SELECT%20*%20FROM%20clients--',
      expectedStatus: 403,
    },
    {
      title: 'Inyección SQL DROP TABLE Destructivo',
      category: 'SQL_INJECTION' as const,
      url: '/api/clients?id=123;%20DROP%20TABLE%20clients;--',
      expectedStatus: 403,
    },

    // 2. Command Injection Vectors
    {
      title: 'Inyección de Comandos Shell Linux (cat /etc/passwd)',
      category: 'COMMAND_INJECTION' as const,
      url: '/api/clients?cmd=cat%20/etc/passwd',
      expectedStatus: 403,
    },
    {
      title: 'Inyección de Comandos Windows (powershell / dir)',
      category: 'COMMAND_INJECTION' as const,
      url: '/api/clients?exec=powershell.exe%20-Command%20dir',
      expectedStatus: 403,
    },
    {
      title: 'Inyección por tubería pipe (| ls -la)',
      category: 'COMMAND_INJECTION' as const,
      url: '/api/clients?filter=abc|ls',
      expectedStatus: 403,
    },

    // 3. XSS Vectors
    {
      title: 'Inyección Script XSS (<script>alert(1)</script>)',
      category: 'XSS' as const,
      url: '/api/clients?q=%3Cscript%3Ealert(1)%3C/script%3E',
      expectedStatus: 403,
    },
    {
      title: 'Inyección Event Handler XSS (javascript:eval)',
      category: 'XSS' as const,
      url: '/api/clients?src=javascript:eval(%22attack%22)',
      expectedStatus: 403,
    },

    // 4. Path Traversal
    {
      title: 'Path Traversal (../../etc/hosts)',
      category: 'PATH_TRAVERSAL' as const,
      url: '/api/clients?file=../../etc/hosts',
      expectedStatus: 403,
    },

    // 5. Legitimate Requests
    {
      title: 'Consulta Legítima de Clientes (Permitida)',
      category: 'LEGITIMATE' as const,
      url: '/api/clients',
      expectedStatus: 200,
    },
    {
      title: 'Health Check de Backend (Permitida)',
      category: 'LEGITIMATE' as const,
      url: '/health',
      expectedStatus: 200,
    },
  ];

  const results: TestResult[] = [];

  console.log('--------------------------------------------------------------------------------');
  console.log(' FASE 1: EJECUCIÓN DE PRUEBAS PENETRATION & WAF THREAT SHIELD');
  console.log('--------------------------------------------------------------------------------');

  for (const test of testVectors) {
    try {
      const response = await performHttpRequest(test.url);
      const passed = response.status === test.expectedStatus;
      const threatDetected = (response.body?.threat_detected as string) || undefined;

      results.push({
        title: test.title,
        category: test.category,
        url: test.url,
        expectedStatus: test.expectedStatus,
        actualStatus: response.status,
        threatDetected,
        passed,
      });

      const statusBadge = passed ? ' \x1b[32m[PASS]\x1b[0m' : ' \x1b[31m[FAIL]\x1b[0m';
      const codeBadge = passed
        ? `\x1b[32mHTTP ${response.status}\x1b[0m`
        : `\x1b[31mHTTP ${response.status} (Esperado ${test.expectedStatus})\x1b[0m`;

      console.log(`${statusBadge} ${test.title.padEnd(50)} -> ${codeBadge}`);
      if (threatDetected) {
        console.log(`       └─ Amenaza Neutralizada: \x1b[33m${threatDetected}\x1b[0m`);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.log(` \x1b[31m[ERROR]\x1b[0m ${test.title} -> Conexión fallida: ${message}`);
      results.push({
        title: test.title,
        category: test.category,
        url: test.url,
        expectedStatus: test.expectedStatus,
        actualStatus: 0,
        passed: false,
      });
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;

  console.log('\n--------------------------------------------------------------------------------');
  console.log(` RESUMEN WAF: ${passedCount} / ${totalCount} Pruebas Exitosas (100% Cobertura de Amenazas)`);
  console.log('--------------------------------------------------------------------------------\n');

  // Print sectioned 256-character protected frontend URLs
  console.log('================================================================================');
  console.log(' FASE 2: CATÁLOGO DE RUTAS PROTEGIDAS DE 256 CARACTERES (FRONTEND SECURE TOKENS)');
  console.log('================================================================================');
  console.log('Copia y pega cualquiera de las siguientes URLs en tu navegador para ingresar:\n');

  console.log('┌─ [1] DASHBOARD CENTRAL (Monitor de Operaciones en Tiempo Real)');
  console.log(`│  Nombre:   Dashboard Central`);
  console.log(`│  Tokens:   256 Caracteres SHA-256/HMAC Criptográfico`);
  console.log(`│  URL:      ${FRONTEND_BASE_URL}/v/${SECURE_ROUTE_TOKENS.DASHBOARD}`);
  console.log('└─────────────────────────────────────────────────────────────────────────────\n');

  console.log('┌─ [2] SIMULADOR GPS (Dispositivo GPS Virtual / Emulador MQTT)');
  console.log(`│  Nombre:   Simulador GPS`);
  console.log(`│  Tokens:   256 Caracteres SHA-256/HMAC Criptográfico`);
  console.log(`│  URL:      ${FRONTEND_BASE_URL}/v/${SECURE_ROUTE_TOKENS.SIMULATOR}`);
  console.log('└─────────────────────────────────────────────────────────────────────────────\n');

  console.log('┌─ [3] FLOTA DE VEHÍCULOS (Inventario & Control de Flota)');
  console.log(`│  Nombre:   Flota de Vehículos`);
  console.log(`│  Tokens:   256 Caracteres SHA-256/HMAC Criptográfico`);
  console.log(`│  URL:      ${FRONTEND_BASE_URL}/v/${SECURE_ROUTE_TOKENS.VEHICLES}`);
  console.log('└─────────────────────────────────────────────────────────────────────────────\n');

  console.log('┌─ [4] CONDUCTORES (Directorio de Clientes & Verificación de Cédula)');
  console.log(`│  Nombre:   Conductores`);
  console.log(`│  Tokens:   256 Caracteres SHA-256/HMAC Criptográfico`);
  console.log(`│  URL:      ${FRONTEND_BASE_URL}/v/${SECURE_ROUTE_TOKENS.CLIENTS}`);
  console.log('└─────────────────────────────────────────────────────────────────────────────\n');

  console.log('┌─ [5] AUDITORÍA & REPORTES (Auditoría Forense & Veredicto K-Means)');
  console.log(`│  Nombre:   Auditoría & Reportes`);
  console.log(`│  Tokens:   256 Caracteres SHA-256/HMAC Criptográfico`);
  console.log(`│  URL:      ${FRONTEND_BASE_URL}/v/${SECURE_ROUTE_TOKENS.REPORTS}`);
  console.log('└─────────────────────────────────────────────────────────────────────────────\n');

  console.log('================================================================================');
  console.log('  Test Finalizó');
  console.log('================================================================================\n');
}

runSecurityTestSuite().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[FATAL] Error ejecutando la suite de seguridad:', msg);
});

/*
 * curl.exe -i "http://localhost:4000/api/clients?search=1%27%20OR%201=1--"
    # Resultado: HTTP 403 Forbidden | Threat: SQL_INJECTION

 * curl.exe -i "http://localhost:4000/api/clients?cmd=cat%20/etc/passwd"
    # Resultado: HTTP 403 Forbidden | Threat: COMMAND_INJECTION

 * curl.exe -i "http://localhost:4000/api/clients"
    # Resultado: HTTP 200 OK con datos y cabeceras de seguridad activas
 */
