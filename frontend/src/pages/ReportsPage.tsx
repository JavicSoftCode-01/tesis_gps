import React, { useState } from 'react';
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  Phone,
  RotateCcw,
} from 'lucide-react';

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
  risk_score: number; // 0 to 100
  total_trips: number;
  trips: DriverHistoryTrip[];
}

const SAMPLE_DATABASE: Record<string, DriverProfile> = {
  '0928374615': {
    national_id: '0928374615',
    full_name: 'Carlos Mendoza Ramos',
    phone: '+593 98 472 8192',
    overall_risk: 'Riesgo Alto',
    risk_score: 88,
    total_trips: 6,
    trips: [
      {
        id: 'trp-101',
        date: '2026-08-30 18:42',
        vehicle_name: 'Toyota Hilux 4x4',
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
        vehicle_name: 'Chevrolet D-Max V6',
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
        vehicle_name: 'Kia Sportage GT',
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
        vehicle_name: 'Hyundai Tucson Limited',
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
        vehicle_name: 'Toyota Hilux 4x4',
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
        vehicle_name: 'Nissan Frontier Turbo',
        license_plate: 'GSK-1190',
        max_speed: 68,
        avg_speed: 39,
        hard_braking_count: 0,
        sudden_accel_count: 1,
        trip_risk_level: 'Riesgo Bajo',
      },
    ],
  },
  '1728394012': {
    national_id: '1728394012',
    full_name: 'Jorge Salazar Peña',
    phone: '+593 97 888 1290',
    overall_risk: 'Riesgo Medio',
    risk_score: 54,
    total_trips: 4,
    trips: [
      {
        id: 'trp-301',
        date: '2026-08-29 19:10',
        vehicle_name: 'Nissan Frontier Turbo',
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
        vehicle_name: 'Chevrolet D-Max V6',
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

export const ReportsPage: React.FC = () => {
  const [searchId, setSearchId] = useState<string>('');
  const [searchedProfile, setSearchedProfile] = useState<DriverProfile | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSearch = () => {
    const query = searchId.trim();
    if (!query) return;

    setLoading(true);
    setTimeout(() => {
      const found = SAMPLE_DATABASE[query];
      setSearchedProfile(found || null);
      setHasSearched(true);
      setLoading(false);
    }, 300);
  };

  const handleQuickSelect = (id: string) => {
    setSearchId(id);
    setLoading(true);
    setTimeout(() => {
      setSearchedProfile(SAMPLE_DATABASE[id] || null);
      setHasSearched(true);
      setLoading(false);
    }, 200);
  };

  const handleReset = () => {
    setSearchId('');
    setSearchedProfile(null);
    setHasSearched(false);
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[1.2rem] font-extrabold text-slate-900 tracking-tight">
          Auditoría de Conductores & Perfiles de Riesgo
        </h1>
        <p className="text-[0.9rem] text-slate-500 mt-0.5">
          Consulta el historial de telemetría y el dictamen de IA (K-Means) por número de cédula
        </p>
      </div>

      {/* Main Search Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="max-w-3xl mx-auto space-y-3"
        >
          <label className="block text-center text-[0.955rem] font-semibold text-slate-700">
            Buscar historial de conductor por número de cédula
          </label>
          <div className="relative flex items-center">
            <Search className="w-5 h-5 text-slate-400 absolute left-4" />
            <input
              type="text"
              placeholder="Ingresa los 10 dígitos de la cédula (ej. 0928374615)..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="w-full pl-12 pr-36 py-3 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-800 placeholder:text-slate-400 shadow-inner"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-[0.9rem] rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Consultar'
              )}
            </button>
          </div>

          {/* Quick Demo Shortcuts */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[0.85rem] text-slate-500">
            <span>Ejemplos rápidos:</span>
            <button
              type="button"
              onClick={() => handleQuickSelect('0928374615')}
              className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 font-medium transition-colors"
            >
              0928374615 (Riesgo Alto)
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect('0912837465')}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-medium transition-colors"
            >
              0912837465 (Conductor Fiable)
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect('1728394012')}
              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 font-medium transition-colors"
            >
              1728394012 (Riesgo Medio)
            </button>
          </div>
        </form>
      </div>

      {/* Results Section */}
      {hasSearched && (
        <>
          {searchedProfile ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-200">
              {/* Profile Card & Risk Alert Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                {/* Risk Banner based on AI evaluation and Safety Rules */}
                {(() => {
                  const highRiskTrips = searchedProfile.trips.filter((t) => t.trip_risk_level === 'Riesgo Alto').length;
                  const medRiskTrips = searchedProfile.trips.filter((t) => t.trip_risk_level === 'Riesgo Medio').length;
                  const isSuspendedByHigh = highRiskTrips >= 1;
                  const isSuspendedByMed = medRiskTrips >= 2;

                  if (isSuspendedByHigh) {
                    return (
                      <div className="p-4.5 bg-red-600 text-white rounded-2xl shadow-md shadow-red-600/20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="p-2.5 rounded-xl bg-white/20">
                            <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
                          </div>
                          <div>
                            <h3 className="font-extrabold text-[1.1rem] leading-tight">
                              CONDUCTOR DADO DE BAJA — Suspensión Definitiva
                            </h3>
                            <p className="text-[0.85rem] text-red-100 mt-0.5">
                              Registra {highRiskTrips} evaluación de Riesgo Alto por IA (K-Means). Por políticas de seguridad, su cuenta está <strong>inhabilitada de forma permanente</strong> para nuevos alquileres.
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[0.85rem] bg-red-800 px-3 py-1.5 rounded-lg border border-red-400 whitespace-nowrap">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    );
                  }

                  if (isSuspendedByMed) {
                    return (
                      <div className="p-4.5 bg-red-600 text-white rounded-2xl shadow-md shadow-red-600/20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="p-2.5 rounded-xl bg-white/20">
                            <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
                          </div>
                          <div>
                            <h3 className="font-extrabold text-[1.1rem] leading-tight">
                              CONDUCTOR DADO DE BAJA — Acumulación de 2x Riesgo Medio
                            </h3>
                            <p className="text-[0.85rem] text-red-100 mt-0.5">
                              El cliente acumuló <strong>2 evaluaciones de Riesgo Medio</strong> en su historial. El motor de IA ha bloqueado automáticamente la apertura de un 3er alquiler.
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[0.85rem] bg-red-800 px-3 py-1.5 rounded-lg border border-red-400 whitespace-nowrap">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    );
                  }

                  if (medRiskTrips === 1) {
                    return (
                      <div className="p-4.5 bg-amber-500 text-white rounded-2xl shadow-md shadow-amber-500/20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="p-2.5 rounded-xl bg-white/20">
                            <AlertTriangle className="w-7 h-7 stroke-[2.2]" />
                          </div>
                          <div>
                            <h3 className="font-extrabold text-[1.1rem] leading-tight">
                              Conductor con Advertencia (1/2 Riesgo Medio)
                            </h3>
                            <p className="text-[0.85rem] text-amber-100 mt-0.5">
                              Historial con 1 evaluación de Riesgo Medio. Si acumula una segunda evaluación, será <strong>dado de baja automáticamente</strong>.
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[0.85rem] bg-amber-700 px-3 py-1.5 rounded-lg border border-amber-400 whitespace-nowrap">
                          RIESGO: {searchedProfile.risk_score}/100
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div className="p-4.5 bg-emerald-600 text-white rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-white/20">
                          <ShieldCheck className="w-7 h-7 stroke-[2.2]" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-[1.1rem] leading-tight">
                            Conductor Fiable — Aprobado para Alquileres
                          </h3>
                          <p className="text-[0.85rem] text-emerald-100 mt-0.5">
                            Comportamiento de manejo prudente sin incidentes críticos de aceleración o velocidad.
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-[0.85rem] bg-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-400 whitespace-nowrap">
                        RIESGO: {searchedProfile.risk_score}/100
                      </span>
                    </div>
                  );
                })()}

                {/* Driver Meta Data Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[0.85rem] text-slate-400 uppercase font-semibold block">Conductor</span>
                    <div className="font-bold text-slate-800 text-[1.05rem] mt-1">{searchedProfile.full_name}</div>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[0.85rem] text-slate-400 uppercase font-semibold block flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-slate-400" /> Cédula
                    </span>
                    <div className="font-mono font-bold text-slate-800 text-[0.955rem] mt-1">{searchedProfile.national_id}</div>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[0.85rem] text-slate-400 uppercase font-semibold block flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-slate-400" /> Teléfono
                    </span>
                    <div className="font-medium text-slate-800 text-[0.955rem] mt-1">{searchedProfile.phone}</div>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[0.85rem] text-slate-400 uppercase font-semibold block">Viajes Auditados</span>
                    <div className="font-bold text-slate-800 text-[1.05rem] mt-1">
                      {searchedProfile.total_trips} sesiones
                    </div>
                  </div>
                </div>
              </div>

              {/* Historical Telemetry Trips Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-[1.1rem]">Historial de Telemetría Registrado</h3>
                    <p className="text-[0.85rem] text-slate-500">Métricas individuales procesadas en el cierre de cada alquiler</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-[0.85rem] text-slate-500 hover:text-slate-800 font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Limpiar Consulta
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[0.9rem] text-slate-600">
                    <thead className="bg-slate-50 text-[0.85rem] uppercase font-bold text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-5 py-3.5 whitespace-nowrap">Fecha / Hora</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Vehículo</th>
                        <th className="px-4 py-3.5 text-center whitespace-nowrap">Velocidad Máx.</th>
                        <th className="px-4 py-3.5 text-center whitespace-nowrap">Velocidad Prom.</th>
                        <th className="px-4 py-3.5 text-center whitespace-nowrap">Frenazos</th>
                        <th className="px-4 py-3.5 text-center whitespace-nowrap">Aceleraciones</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Dictamen IA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {searchedProfile.trips.map((trip) => (
                        <tr key={trip.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span className="text-slate-800 font-medium text-[0.85rem] font-mono">
                              {trip.date}
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2.5 text-slate-800 font-semibold">
                              <span>{trip.vehicle_name}</span>
                              <span className="font-mono text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200">
                                {trip.license_plate}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold ${
                                trip.max_speed > 110 ? 'text-red-600' : 'text-slate-800'
                              }`}
                            >
                              {trip.max_speed} km/h
                            </span>
                          </td>
                          <td className="px-4 py-4 text-center font-mono text-slate-700 whitespace-nowrap">
                            {trip.avg_speed} km/h
                          </td>
                          <td className="px-4 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold px-2.5 py-0.5 rounded ${
                                trip.hard_braking_count > 5
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'text-slate-700'
                              }`}
                            >
                              {trip.hard_braking_count}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-center whitespace-nowrap">
                            <span
                              className={`font-mono font-bold px-2.5 py-0.5 rounded ${
                                trip.sudden_accel_count > 4
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'text-slate-700'
                              }`}
                            >
                              {trip.sudden_accel_count}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <span
                              className={`font-bold px-3.5 py-1 rounded-full text-[0.85rem] whitespace-nowrap inline-flex items-center justify-center ${
                                trip.trip_risk_level === 'Riesgo Alto'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : trip.trip_risk_level === 'Riesgo Medio'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {trip.trip_risk_level}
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
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500 space-y-3">
              <Search className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-[1.05rem] font-semibold text-slate-700">No se encontró ningún historial para la cédula ingresada</p>
              <p className="text-[0.85rem] text-slate-400">Verifica el número o intenta con los botones de acceso rápido.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportsPage;
