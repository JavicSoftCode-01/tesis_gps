import React, { useState, useEffect } from 'react';
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  Phone,
  RotateCcw,
  User,
  Activity,
  Calendar,
  Car,
  Gauge,
  Zap,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { validateEcuadorianCedula } from '../utils/validators';
import { fetchClientAuditApi } from '../services/api';
import {
  sanitizeNumericInput,
  containsThreatVector,
} from '../security/inputSanitizer';

interface DriverHistoryTrip {
  id: string;
  date: string;
  vehicle_name: string;
  license_plate: string;
  max_speed: number;
  avg_speed: number;
  hard_braking_count: number;
  sudden_accel_count: number;
  trip_risk_level: 'Riesgo Alto' | 'Riesgo Medio' | 'Riesgo Bajo';
}

interface DriverProfile {
  national_id: string;
  full_name: string;
  phone: string;
  overall_risk: 'Riesgo Alto' | 'Riesgo Medio' | 'Riesgo Bajo';
  risk_score: number;
  total_trips: number;
  trips: DriverHistoryTrip[];
}

const SAMPLE_DATABASE: Record<string, DriverProfile> = {
  '0928374610': {
    national_id: '0928374610',
    full_name: 'Carlos Mendoza Ramos',
    phone: '+593 98 472 8192',
    overall_risk: 'Riesgo Alto',
    risk_score: 88,
    total_trips: 6,
    trips: [
      {
        id: 'trp-101',
        date: '2026-08-30 18:42',
        vehicle_name: 'Toyota Hilux 4x4 D-Cab',
        license_plate: 'GBA-4821',
        max_speed: 138,
        avg_speed: 78,
        hard_braking_count: 11,
        sudden_accel_count: 8,
        trip_risk_level: 'Riesgo Alto',
      },
      {
        id: 'trp-102',
        date: '2026-08-22 14:15',
        vehicle_name: 'Chevrolet D-Max V6 High Country',
        license_plate: 'PCK-9012',
        max_speed: 124,
        avg_speed: 71,
        hard_braking_count: 7,
        sudden_accel_count: 5,
        trip_risk_level: 'Riesgo Alto',
      },
      {
        id: 'trp-103',
        date: '2026-08-10 09:30',
        vehicle_name: 'Kia Sportage GT-Line',
        license_plate: 'GSE-3341',
        max_speed: 98,
        avg_speed: 58,
        hard_braking_count: 4,
        sudden_accel_count: 3,
        trip_risk_level: 'Riesgo Medio',
      },
    ],
  },
  '0912837465': {
    national_id: '0912837465',
    full_name: 'Andrea Vallejo Castro',
    phone: '+593 99 123 4567',
    overall_risk: 'Riesgo Bajo',
    risk_score: 18,
    total_trips: 12,
    trips: [
      {
        id: 'trp-201',
        date: '2026-08-31 11:20',
        vehicle_name: 'Hyundai Tucson Limited AWD',
        license_plate: 'AFK-7128',
        max_speed: 74,
        avg_speed: 42,
        hard_braking_count: 0,
        sudden_accel_count: 0,
        trip_risk_level: 'Riesgo Bajo',
      },
      {
        id: 'trp-202',
        date: '2026-08-15 16:05',
        vehicle_name: 'Toyota Hilux 4x4 D-Cab',
        license_plate: 'GBA-4821',
        max_speed: 82,
        avg_speed: 46,
        hard_braking_count: 1,
        sudden_accel_count: 0,
        trip_risk_level: 'Riesgo Bajo',
      },
      {
        id: 'trp-203',
        date: '2026-07-28 08:50',
        vehicle_name: 'Nissan Frontier PRO-4X',
        license_plate: 'GSK-1190',
        max_speed: 68,
        avg_speed: 39,
        hard_braking_count: 0,
        sudden_accel_count: 1,
        trip_risk_level: 'Riesgo Bajo',
      },
    ],
  },
  '1728394014': {
    national_id: '1728394014',
    full_name: 'Jorge Salazar Peña',
    phone: '+593 97 888 1290',
    overall_risk: 'Riesgo Medio',
    risk_score: 54,
    total_trips: 4,
    trips: [
      {
        id: 'trp-301',
        date: '2026-08-29 19:10',
        vehicle_name: 'Nissan Frontier PRO-4X',
        license_plate: 'GSK-1190',
        max_speed: 106,
        avg_speed: 61,
        hard_braking_count: 4,
        sudden_accel_count: 3,
        trip_risk_level: 'Riesgo Medio',
      },
      {
        id: 'trp-302',
        date: '2026-08-11 13:40',
        vehicle_name: 'Chevrolet D-Max V6 High Country',
        license_plate: 'PCK-9012',
        max_speed: 95,
        avg_speed: 53,
        hard_braking_count: 3,
        sudden_accel_count: 2,
        trip_risk_level: 'Riesgo Medio',
      },
    ],
  },
};

const SESSION_STORAGE_KEY = 'fleettrack_last_searched_cedula';

export const ReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchId, setSearchId] = useState<string>('');
  const [searchedProfile, setSearchedProfile] = useState<DriverProfile | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  // Restore search query on page refresh
  useEffect(() => {
    const savedCedula = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (savedCedula && SAMPLE_DATABASE[savedCedula]) {
      setSearchId(savedCedula);
      setSearchedProfile(SAMPLE_DATABASE[savedCedula]);
      setHasSearched(true);
    }
  }, []);

  const executeSearch = async (cedula: string) => {
    const query = cedula.trim();
    if (!query) {
      showToast('Por favor ingresa un número de cédula para consultar.', 'warning', 5000);
      return;
    }

    // Official Ecuadorian Module 10 validation from utils
    const validation = validateEcuadorianCedula(query);
    if (!validation.isValid) {
      showToast(
        validation.error || 'Dígito verificador inválido (Módulo 10). Cédula ecuatoriana no válida.',
        'error',
        5000
      );
      return;
    }

    setLoading(true);
    try {
      // 1. Try real backend query
      const response = await fetchClientAuditApi(query);
      if (response.success && response.data) {
        setSearchedProfile(response.data);
        setHasSearched(true);
        sessionStorage.setItem(SESSION_STORAGE_KEY, query);
        showToast(`Historial telemático de ${response.data.full_name} cargado desde el servidor.`, 'success', 5000);
        return;
      }
    } catch {
      // 2. Fallback to mock database
      const found = SAMPLE_DATABASE[query];
      setSearchedProfile(found || null);
      setHasSearched(true);

      if (found) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, query);
        showToast(`Historial telemático de ${found.full_name} cargado correctamente.`, 'success', 5000);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        showToast('No se encontró ningún historial registrado para la cédula ingresada.', 'info', 5000);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSelect = (id: string) => {
    setSearchId(id);
    executeSearch(id);
  };

  const handleReset = () => {
    setSearchId('');
    setSearchedProfile(null);
    setHasSearched(false);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    showToast('Filtro de consulta limpiado.', 'info', 3000);
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6">
      {/* Enterprise Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shadow-2xs flex-shrink-0">
            <FileCheck2 className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[0.725rem] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-mono shadow-2xs">
                Inteligencia Predictiva • Auditoría Forense
              </span>
            </div>
            <h1 className="text-[1.25rem] font-extrabold text-slate-900 tracking-tight">
              Auditoría de Conductores & Análisis K-Means
            </h1>
            <p className="text-[0.875rem] text-slate-500 font-medium">
              Consulta forense de telemetría GPS, patrones cinemáticos y veredicto de seguridad por IA
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center flex-shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-blue-50 text-blue-900 border border-blue-200/80 rounded-xl text-[0.825rem] font-mono font-bold shadow-2xs">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Motor IA K-Means (:8000)</span>
          </div>
        </div>
      </div>

      {/* Main Spotlight Search Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeSearch(searchId);
          }}
          className="max-w-3xl mx-auto space-y-4"
        >
          <label className="block text-center text-[0.955rem] font-bold text-slate-800 uppercase tracking-wider">
            Buscar Historial de Conductor por Cédula de Identidad
          </label>

          {/* Spotlight Input Box (Numeric Only, Max 10 digits) */}
          <div className="relative flex items-center shadow-xs rounded-2xl">
            <Search className="w-5 h-5 text-slate-400 absolute left-4.5" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="Ingresa los 10 dígitos de la cédula ecuatoriana (ej. 0928374610)..."
              value={searchId}
              onChange={(e) => {
                const threat = containsThreatVector(e.target.value);
                if (threat.isMalicious) {
                  showToast('Caracteres no permitidos neutralizados por seguridad.', 'warning', 3000);
                }
                const numericOnly = sanitizeNumericInput(e.target.value, 10);
                setSearchId(numericOnly);
              }}
              className="w-full pl-12 pr-36 py-3.5 text-[0.9rem] bg-slate-50/80 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-900 placeholder:text-slate-400 transition-all font-medium"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold text-[0.9rem] rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Consultar'
              )}
            </button>
          </div>

          {/* Quick Interactive Tags / Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 text-[0.85rem] text-slate-500">
            <span className="font-semibold text-slate-600">Recientes:</span>
            <button
              type="button"
              onClick={() => handleQuickSelect('0928374610')}
              className="px-3 py-1 rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 font-semibold transition-all shadow-2xs cursor-pointer"
            >
              0928374610 • Carlos Mendoza Ramos
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect('0912837465')}
              className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold transition-all shadow-2xs cursor-pointer"
            >
              0912837465 • Andrea Vallejo Castro
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect('1728394014')}
              className="px-3 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 font-semibold transition-all shadow-2xs cursor-pointer"
            >
              1728394014 • Jorge Salazar Peña
            </button>
          </div>
        </form>
      </div>

      {/* Empty State / Explanatory Onboarding Component (Visible when !hasSearched) */}
      {!hasSearched && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Main Info Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-7 shadow-sm space-y-6">
            <div className="flex items-start gap-4 pb-5 border-b border-slate-100">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 flex-shrink-0">
                <FileCheck2 className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="space-y-1">
                <h2 className="text-[1.1rem] font-bold text-slate-900">
                  Centro de Auditoría Forense & Dictamen de Seguridad
                </h2>
                <p className="text-[0.875rem] text-slate-500 leading-relaxed max-w-4xl">
                  Consulta el registro histórico de telemetría de cualquier conductor ingresando su cédula oficial. El sistema audita de forma integral los parámetros de velocidad, frenados intempestivos y aceleraciones para generar el perfil de riesgo por Inteligencia Artificial.
                </p>
              </div>
            </div>

            {/* 3 Pillars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Feature 1 */}
              <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80">
                  <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
                </div>
                <h3 className="font-bold text-slate-900 text-[0.955rem]">
                  Validación Módulo 10
                </h3>
                <p className="text-[0.85rem] text-slate-500 leading-relaxed">
                  Verificación matemática de los 10 dígitos y código provincial de cédulas ecuatorianas antes de procesar la consulta forense.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200/80">
                  <Cpu className="w-5 h-5 stroke-[2.2]" />
                </div>
                <h3 className="font-bold text-slate-900 text-[0.955rem]">
                  Clasificación K-Means
                </h3>
                <p className="text-[0.85rem] text-slate-500 leading-relaxed">
                  Algoritmo de clustering entrenado con telemetría para clasificar automáticamente al conductor en Riesgo Bajo, Medio o Alto.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-200/80">
                  <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
                </div>
                <h3 className="font-bold text-slate-900 text-[0.955rem]">
                  Políticas de Suspensión
                </h3>
                <p className="text-[0.85rem] text-slate-500 leading-relaxed">
                  Inhabilitación automática inmediata con 1x Riesgo Alto o por reincidencia con 2x Riesgo Medio para prevenir incidentes viales.
                </p>
              </div>
            </div>

            {/* Quick guide helper */}
            <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200/80 flex items-center justify-between text-[0.85rem] text-blue-950 gap-3">
              <div className="flex items-center gap-2.5 font-medium">
                <Sparkles className="w-4.5 h-4.5 text-blue-600 flex-shrink-0" />
                <span>
                  <strong>Tip de uso:</strong> Puedes hacer clic en cualquiera de las consultas recientes arriba para cargar datos de prueba al instante.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results Section (Visible when hasSearched) */}
      {hasSearched && (
        <>
          {searchedProfile ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-200">
              {/* Translucent Verdict Banner */}
              {(() => {
                const highRiskTrips = searchedProfile.trips.filter((t) => t.trip_risk_level === 'Riesgo Alto').length;
                const medRiskTrips = searchedProfile.trips.filter((t) => t.trip_risk_level === 'Riesgo Medio').length;
                const isSuspendedByHigh = highRiskTrips >= 1;
                const isSuspendedByMed = medRiskTrips >= 2;

                if (isSuspendedByHigh) {
                  return (
                    <div className="p-5 bg-red-50/90 border border-red-200 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-red-100 text-red-600 border border-red-200 flex-shrink-0">
                          <ShieldAlert className="w-8 h-8 stroke-[2.2]" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200">
                              INHABILITACIÓN PERMANENTE
                            </span>
                          </div>
                          <h3 className="font-extrabold text-[1.2rem] text-red-900 tracking-tight">
                            CONDUCTOR DADO DE BAJA — 1x Evaluación de Riesgo Alto
                          </h3>
                          <p className="text-[0.85rem] text-red-700/90 font-medium">
                            El modelo K-Means detectó velocidad crítica ({'>'}130 km/h) y frenazos severos. Por políticas de seguridad, la cuenta está inhabilitada de forma permanente.
                          </p>
                        </div>
                      </div>
                      <div className="flex-shrink-0 self-start md:self-center">
                        <span className="font-mono font-extrabold text-[0.85rem] bg-red-100 text-red-800 px-4 py-2 rounded-xl border border-red-300 shadow-2xs block text-center">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    </div>
                  );
                }

                if (isSuspendedByMed) {
                  return (
                    <div className="p-5 bg-amber-50/90 border border-amber-200 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-amber-100 text-amber-600 border border-amber-200 flex-shrink-0">
                          <ShieldAlert className="w-8 h-8 stroke-[2.2]" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">
                              INHABILITACIÓN POR REINCIDENCIA
                            </span>
                          </div>
                          <h3 className="font-extrabold text-[1.2rem] text-amber-900 tracking-tight">
                            CONDUCTOR DADO DE BAJA — Acumulación de 2x Riesgo Medio
                          </h3>
                          <p className="text-[0.85rem] text-amber-700/90 font-medium">
                            El cliente acumuló 2 evaluaciones de Riesgo Medio en su historial. El motor de IA ha bloqueado automáticamente la apertura de un 3er alquiler.
                          </p>
                        </div>
                      </div>
                      <div className="flex-shrink-0 self-start md:self-center">
                        <span className="font-mono font-extrabold text-[0.85rem] bg-amber-100 text-amber-800 px-4 py-2 rounded-xl border border-amber-300 shadow-2xs block text-center">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    </div>
                  );
                }

                if (medRiskTrips === 1) {
                  return (
                    <div className="p-5 bg-amber-50/90 border border-amber-200 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-amber-100 text-amber-600 border border-amber-200 flex-shrink-0">
                          <AlertTriangle className="w-8 h-8 stroke-[2.2]" />
                        </div>
                        <div className="space-y-0.5">
                          <h3 className="font-extrabold text-[1.2rem] text-amber-900 tracking-tight">
                            Conductor en Observación — Advertencia (1/2 Riesgo Medio)
                          </h3>
                          <p className="text-[0.85rem] text-amber-700/90 font-medium">
                            Registra 1 contrato con evaluación intermedia. Si acumula una segunda evaluación de Riesgo Medio, será dado de baja automáticamente.
                          </p>
                        </div>
                      </div>
                      <div className="flex-shrink-0 self-start md:self-center">
                        <span className="font-mono font-extrabold text-[0.85rem] bg-amber-100 text-amber-800 px-4 py-2 rounded-xl border border-amber-300 shadow-2xs block text-center">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="p-5 bg-emerald-50/90 border border-emerald-200 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-emerald-100 text-emerald-600 border border-emerald-200 flex-shrink-0">
                        <ShieldCheck className="w-8 h-8 stroke-[2.2]" />
                      </div>
                      <div className="space-y-0.5">
                        <h3 className="font-extrabold text-[1.2rem] text-emerald-900 tracking-tight">
                          Conductor Fiable — Aprobado para Alquileres
                        </h3>
                        <p className="text-[0.85rem] text-emerald-700/90 font-medium">
                          Comportamiento de manejo prudente sin incidentes críticos de aceleración o velocidad.
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 self-start md:self-center">
                      <span className="font-mono font-extrabold text-[0.85rem] bg-emerald-100 text-emerald-800 px-4 py-2 rounded-xl border border-emerald-300 shadow-2xs block text-center">
                        RIESGO: {searchedProfile.risk_score}/100
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* 4 Minimalist Customer Data Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Metric 1 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">
                      Conductor
                    </span>
                    <div className="font-bold text-[1.05rem] text-slate-900">{searchedProfile.full_name}</div>
                    <span className="text-xs text-slate-400 font-medium">Cliente Registrado</span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                    <User className="w-5.5 h-5.5 stroke-[2]" />
                  </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">
                      Cédula de Identidad
                    </span>
                    <div className="font-mono font-bold text-[1.05rem] text-slate-900">{searchedProfile.national_id}</div>
                    <span className="text-xs text-slate-400 font-medium">Documento Oficial</span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                    <CreditCard className="w-5.5 h-5.5 stroke-[2]" />
                  </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">
                      Teléfono
                    </span>
                    <div className="font-medium text-[1.05rem] text-slate-800">{searchedProfile.phone}</div>
                    <span className="text-xs text-slate-400 font-medium">Contacto Directo</span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                    <Phone className="w-5.5 h-5.5 stroke-[2]" />
                  </div>
                </div>

                {/* Metric 4 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">
                      Viajes Auditados
                    </span>
                    <div className="font-mono font-extrabold text-[1.2rem] text-slate-900">
                      {searchedProfile.total_trips}{' '}
                      <span className="text-xs font-normal text-slate-500">sesiones</span>
                    </div>
                    <span className="text-xs text-slate-400 font-medium">Historial Telemático</span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                    <Activity className="w-5.5 h-5.5 stroke-[2]" />
                  </div>
                </div>
              </div>

              {/* Historical Telemetry Data Table Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                {/* Header & Ghost Clean Button */}
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-[1.1rem]">
                      Historial de Telemetría Registrado
                    </h3>
                    <p className="text-[0.85rem] text-slate-500 mt-0.5">
                      Métricas cinemáticas individuales procesadas en el cierre de cada alquiler
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[0.85rem] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Limpiar Consulta</span>
                  </button>
                </div>

                {/* Table with Math Monospaced Alignment */}
                <div className="overflow-x-auto custom-thin-scrollbar">
                  <table className="w-full text-left text-[0.9rem] text-slate-600">
                    <thead className="bg-slate-50 text-[0.85rem] uppercase font-bold text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4 whitespace-nowrap">Fecha / Hora</th>
                        <th className="px-6 py-4 whitespace-nowrap">Vehículo</th>
                        <th className="px-5 py-4 text-center whitespace-nowrap">Velocidad Máx.</th>
                        <th className="px-5 py-4 text-center whitespace-nowrap">Velocidad Prom.</th>
                        <th className="px-5 py-4 text-center whitespace-nowrap">Frenazos</th>
                        <th className="px-5 py-4 text-center whitespace-nowrap">Aceleraciones</th>
                        <th className="px-6 py-4 text-right whitespace-nowrap">Dictamen IA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {searchedProfile.trips.map((trip) => (
                        <tr key={trip.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Date */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2 text-slate-800 font-mono text-[0.85rem] font-medium">
                              <Calendar className="w-4 h-4 text-slate-400" />
                              {trip.date}
                            </div>
                          </td>

                          {/* Vehicle & License plate */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
                              <Car className="w-4.5 h-4.5 text-blue-600 flex-shrink-0" />
                              <span>{trip.vehicle_name}</span>
                              <span className="font-mono text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200">
                                {trip.license_plate}
                              </span>
                            </div>
                          </td>

                          {/* Max Speed (Mono) */}
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold text-[0.955rem] inline-flex items-center gap-1 ${
                                trip.max_speed > 110 ? 'text-red-600 font-extrabold' : 'text-slate-800'
                              }`}
                            >
                              <Gauge className="w-3.5 h-3.5 text-slate-400" />
                              {trip.max_speed.toString().padStart(3, ' ')} km/h
                            </span>
                          </td>

                          {/* Avg Speed (Mono) */}
                          <td className="px-5 py-4 text-center whitespace-nowrap font-mono text-slate-700 font-semibold">
                            {trip.avg_speed.toString().padStart(3, ' ')} km/h
                          </td>

                          {/* Hard Braking (Mono) */}
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold px-2.5 py-0.5 rounded-md ${
                                trip.hard_braking_count > 5
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'text-slate-700'
                              }`}
                            >
                              {trip.hard_braking_count.toString().padStart(2, ' ')}
                            </span>
                          </td>

                          {/* Sudden Acceleration (Mono) */}
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold px-2.5 py-0.5 rounded-md inline-flex items-center gap-1 ${
                                trip.sudden_accel_count > 4
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'text-slate-700'
                              }`}
                            >
                              <Zap className="w-3 h-3 text-amber-500" />
                              {trip.sudden_accel_count.toString().padStart(2, ' ')}
                            </span>
                          </td>

                          {/* AI Risk Badge */}
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <span
                              className={`font-bold px-3.5 py-1 rounded-full text-[0.85rem] whitespace-nowrap inline-flex items-center gap-1.5 shadow-2xs ${
                                trip.trip_risk_level === 'Riesgo Alto'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : trip.trip_risk_level === 'Riesgo Medio'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {trip.trip_risk_level === 'Riesgo Alto' && <ShieldAlert className="w-3.5 h-3.5" />}
                              {trip.trip_risk_level === 'Riesgo Medio' && <AlertTriangle className="w-3.5 h-3.5" />}
                              {trip.trip_risk_level === 'Riesgo Bajo' && <ShieldCheck className="w-3.5 h-3.5" />}
                              <span>{trip.trip_risk_level}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400 space-y-3 shadow-sm">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-[1.05rem] font-bold text-slate-700">
                No se encontró ningún historial para la cédula ingresada
              </p>
              <p className="text-[0.85rem] text-slate-400">
                Verifica el número de documento o utiliza las etiquetas de prueba rápida en la parte superior.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportsPage;
