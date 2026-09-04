import React, { useState, useEffect } from 'react';
import {
  Car,
  Clock,
  Radio,
  Plus,
  ArrowRight,
  ShieldCheck,
  Zap,
  Activity,
  Search,
  MapPin,
  Wifi,
  Sparkles,
  SlidersHorizontal,
  Navigation,
  AlertCircle,
} from 'lucide-react';
import { LiveTrackingModal, ActiveRentalItem } from '../components/LiveTrackingModal';
import NewRentalModal, { DriverOption, VehicleOption } from '../components/modals/NewRentalModal';
import { socket, TelemetryPayload } from '../services/socketService';
import {
  Rental,
  fetchActiveRentalsApi,
  fetchClientsApi,
  fetchVehiclesApi,
} from '../services/api';
import { telemetrySimulationManager } from '../services/telemetrySimulationManager';
import { useToast } from '../context/ToastContext';
import { useServices } from '../context/ServicesContext';

const formatDuration = (startTime: Date): string => {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const DashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [rentals, setRentals] = useState<ActiveRentalItem[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<VehicleOption[]>([]);
  const [totalVehicles, setTotalVehicles] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const { wsOnline, aiOnline } = useServices();

  const [selectedRental, setSelectedRental] = useState<ActiveRentalItem | null>(null);
  const [isRentalModalOpen, setIsRentalModalOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'MOVING' | 'STOPPED'>('ALL');
  const [, setTick] = useState<number>(0);
  const [liveSpeeds, setLiveSpeeds] = useState<Record<string, number>>({});

  // 1. Load active rentals and resources from real database
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [activeRentalsData, clientsData, vehiclesData] = await Promise.all([
        fetchActiveRentalsApi(),
        fetchClientsApi(),
        fetchVehiclesApi(),
      ]);

      // Clean any orphaned simulation state in localStorage and hydrate active rentals
      const activeRentalIds = activeRentalsData.map((r) => r.id);
      telemetrySimulationManager.cleanOrphanedSimulations(activeRentalIds);
      activeRentalIds.forEach((id) => {
        const r = activeRentalsData.find((item) => item.id === id);
        const lastTelemetry = r?.trips?.[0]?.telemetries?.[0];
        const lastTrip = r?.trips?.[0];
        telemetrySimulationManager.getState(id, lastTelemetry?.latitude, lastTelemetry?.longitude, lastTrip?.id);
      });

      // Map Active Rentals
      const mappedRentals = activeRentalsData.map((r) => {
        const lastTelemetry = r.trips?.[0]?.telemetries?.[0];
        return {
          id: r.id,
          driver_name: r.client ? `${r.client.first_name} ${r.client.last_name}` : 'Desconocido',
          license_plate: r.vehicle ? r.vehicle.license_plate : 'N/A',
          vehicle_name: r.vehicle ? `${r.vehicle.brand} ${r.vehicle.model}` : 'Vehículo',
          start_time: new Date(r.start_time),
          initial_lat: lastTelemetry?.latitude || -2.14989,
          initial_lng: lastTelemetry?.longitude || -79.60316,
        };
      });
      setRentals(mappedRentals);

      // Map Drivers for NewRentalModal
      const mappedDrivers: DriverOption[] = clientsData.map((c: any) => {
        const completed = (c.rentals || []).filter((r: any) => r.status === 'COMPLETED');
        const hasActiveRental =
          (c.rentals || []).some((r: any) => r.status === 'ACTIVE') ||
          activeRentalsData.some((ar: any) => ar.client_id === c.id || ar.client?.id === c.id);
        const totalCompleted = completed.length;
        const highCount = completed.filter(
          (r: any) => r.risk_score === 1 || (r.risk_score !== null && (r.risk_score || 0) >= 70)
        ).length;
        const medCount = completed.filter(
          (r: any) => r.risk_score === 0 || (r.risk_score !== null && (r.risk_score || 0) >= 40 && (r.risk_score || 0) < 70)
        ).length;
        const isSanctioned = highCount >= 1 || medCount >= 2;
        const riskLevel = totalCompleted === 0
          ? 'Sin Historial'
          : isSanctioned
          ? 'Alto'
          : medCount === 1
          ? 'Medio'
          : 'Bajo';

        return {
          id: c.id,
          national_id: c.national_id,
          full_name: `${c.first_name} ${c.last_name}`,
          phone: c.phone,
          is_sanctioned: isSanctioned,
          risk_level: riskLevel,
          high_risk_count: highCount,
          medium_risk_count: medCount,
          has_active_rental: hasActiveRental,
        };
      });
      setDrivers(mappedDrivers);

      // Map Vehicles
      setTotalVehicles(vehiclesData.length);
      const availableOnly: VehicleOption[] = vehiclesData
        .filter((v) => v.status === 'AVAILABLE')
        .map((v) => ({
          id: v.id,
          license_plate: v.license_plate,
          brand: v.brand,
          model: v.model,
          status: v.status,
        }));
      setAvailableVehicles(availableOnly);
    } catch {
      showToast('Error al sincronizar datos del Dashboard con la base de datos.', 'error', 4000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // 1. Subscribe to local telemetry simulation manager for all rentals (real-time sync even if modal is closed)
    const unsubscribes = rentals.map((rental) => {
      const currentSim = telemetrySimulationManager.getState(rental.id);
      if (currentSim) {
        setLiveSpeeds((prev) => ({
          ...prev,
          [rental.id]: Math.round(currentSim.speed),
        }));
      }

      return telemetrySimulationManager.subscribe(rental.id, (simState) => {
        setLiveSpeeds((prev) => ({
          ...prev,
          [rental.id]: Math.round(simState.speed),
        }));
      });
    });

    // 2. Also listen for WebSocket updates broadcast from backend
    const handleTelemetry = (data: any) => {
      const rentalId = data.rental_id;
      if (rentalId && typeof data.speed === 'number') {
        setLiveSpeeds((prev) => ({
          ...prev,
          [rentalId]: Math.round(data.speed),
        }));
      }
    };

    socket.on('map_update', handleTelemetry);
    return () => {
      unsubscribes.forEach((unsub) => unsub());
      socket.off('map_update', handleTelemetry);
    };
  }, [rentals]);

  const handleRentalCompleted = async (rentalId: string) => {
    setRentals((prev) => prev.filter((r) => r.id !== rentalId));
    await loadDashboardData();
  };

  const handleRentalStarted = async (_newRental: Rental) => {
    await loadDashboardData();
    setIsRentalModalOpen(false);
  };

  const movingCount = rentals.filter((r) => (liveSpeeds[r.id] ?? 0) > 0).length;
  const stoppedCount = rentals.length - movingCount;

  const filteredRentals = rentals.filter((rental) => {
    const matchesSearch =
      rental.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rental.license_plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rental.vehicle_name.toLowerCase().includes(searchTerm.toLowerCase());

    const speed = liveSpeeds[rental.id] || 0;
    if (filterMode === 'MOVING') return matchesSearch && speed > 0;
    if (filterMode === 'STOPPED') return matchesSearch && speed === 0;
    return matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner & Control Area */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.8rem] font-bold shadow-2xs ${
                wsOnline
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                  : 'bg-rose-50 text-rose-700 border border-rose-200/80'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  wsOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              {wsOnline ? 'Gateway Satelital Online (:4000)' : 'Gateway Satelital Desconectado (:4000)'}
            </span>
            <span className="text-[0.85rem] font-semibold text-slate-400">• Base Milagro, Ecuador</span>
          </div>
          <h1 className="text-[1.25rem] font-extrabold text-slate-900 tracking-tight">
            Supervisión de Flota en Tiempo Real
          </h1>
          <p className="text-[0.9rem] text-slate-500 max-w-2xl font-medium">
            Monitoreo cinemático continuo de vehículos activos y clasificación conductual por Inteligencia Artificial (K-Means).
          </p>
        </div>

        <div className="flex items-center gap-3 z-10 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsRentalModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.9rem] font-bold rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
            Aperturar Alquiler
          </button>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.8rem] font-bold text-slate-400 uppercase tracking-wider block">
              Vehículos en Ruta
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.3rem] font-extrabold text-slate-900">{rentals.length}</span>
              <span className="text-[0.85rem] font-bold text-slate-400">
                / {totalVehicles > 0 ? `${totalVehicles} en flota` : '0 en flota'}
              </span>
            </div>
            <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${totalVehicles > 0 ? Math.min(100, (rentals.length / totalVehicles) * 100) : 0}%` }}
              />
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center font-bold shadow-2xs">
            <Car className="w-5.5 h-5.5 stroke-[2]" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.8rem] font-bold text-slate-400 uppercase tracking-wider block">
              Muestreo IoT
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.3rem] font-extrabold text-slate-900">2.0 seg</span>
            </div>
            <span
              className={`text-[0.8rem] font-semibold flex items-center gap-1.5 ${
                wsOnline ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <Wifi className="w-4 h-4 text-emerald-600" />
              {wsOnline ? 'WebSocket Sincronizado' : 'Sin Conexión'}
            </span>
          </div>
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center font-bold shadow-2xs ${
              wsOnline
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            <Activity className="w-5.5 h-5.5 stroke-[2]" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.8rem] font-bold text-slate-400 uppercase tracking-wider block">
              Motor de IA (:8000)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.3rem] font-extrabold text-slate-900">
                {aiOnline ? 'K-Means Activo' : 'K-Means Inactivo'}
              </span>
            </div>
            <span className={`text-[0.8rem] font-semibold flex items-center gap-1.5 ${aiOnline ? 'text-purple-700' : 'text-rose-600'}`}>
              {aiOnline ? (
                <>
                  <Sparkles className="w-4 h-4 text-purple-600" /> Modelo 3 K-Means
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" /> Desconectado (:8000)
                </>
              )}
            </span>
          </div>
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center font-bold shadow-2xs ${aiOnline ? 'bg-purple-50 text-purple-700 border-purple-200/70' : 'bg-rose-50 text-rose-700 border-rose-200/70'}`}>
            <ShieldCheck className="w-5.5 h-5.5 stroke-[2]" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.8rem] font-bold text-slate-400 uppercase tracking-wider block">
              Seguridad Operativa
            </span>
            <div className="flex items-baseline gap-2">
              <span className={`text-[1.3rem] font-extrabold ${rentals.length > 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                {rentals.length > 0 ? 'Normal' : 'En Espera'}
              </span>
            </div>
            <span className="text-[0.8rem] font-semibold text-slate-400">
              {rentals.length > 0 ? 'Flota activa en seguimiento' : 'Sin vehículos activos'}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center font-bold shadow-2xs">
            <Navigation className="w-5.5 h-5.5 stroke-[2]" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-5">
        {/* Toolbar & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por placa, conductor o vehículo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder:text-slate-400 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <span className="text-[0.8rem] font-bold text-slate-500 uppercase mr-1">Filtrar:</span>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-[0.85rem] font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterMode === 'ALL'
                    ? 'bg-white text-blue-700 shadow-2xs font-extrabold border border-slate-200/70'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos ({rentals.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('MOVING')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterMode === 'MOVING'
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-extrabold border border-emerald-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                En Marcha ({movingCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('STOPPED')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterMode === 'STOPPED'
                    ? 'bg-white text-slate-800 shadow-2xs font-extrabold border border-slate-200/70'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Estacionados ({stoppedCount})
              </button>
            </div>
          </div>
        </div>

        {/* Fleet Cards Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-3 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 animate-pulse">
              <Car className="w-6 h-6 stroke-[2]" />
            </div>
            <h3 className="text-[1rem] font-bold text-slate-700">Cargando flota activa desde el servidor...</h3>
          </div>
        ) : filteredRentals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-4 shadow-2xs">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
              <Car className="w-7 h-7 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-[1.1rem] font-extrabold text-slate-800">No hay vehículos en ruta activa</h3>
              <p className="text-[0.85rem] text-slate-500 mt-0.5">
                {rentals.length === 0
                  ? 'No hay contratos de alquiler activos en este momento.'
                  : 'Ningún vehículo coincide con el criterio de búsqueda.'}
              </p>
            </div>
            {rentals.length === 0 && (
              <button
                type="button"
                onClick={() => setIsRentalModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.85rem] font-bold rounded-xl shadow-sm cursor-pointer transition-all"
              >
                <Plus className="w-4.5 h-4.5 stroke-[2.5]" /> Aperturar Nuevo Alquiler
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRentals.map((rental) => {
              const liveSpeed = liveSpeeds[rental.id] ?? 0;
              const isMoving = liveSpeed > 0;
              const isHighSpeed = liveSpeed > 80;

              // Driver initials for corporate avatar
              const initials = rental.driver_name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2);

              return (
                <div
                  key={rental.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                >
                  {/* Card Header */}
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      {/* Driver Info with Pastel Semantic Avatar */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-800 border border-blue-200/80 font-extrabold text-[0.925rem] flex items-center justify-center shadow-2xs">
                          {initials}
                        </div>
                        <div>
                          <span className="text-[0.75rem] font-bold text-slate-400 uppercase tracking-wider block">
                            Conductor Asignado
                          </span>
                          <h3 className="font-bold text-slate-900 text-[1.05rem] group-hover:text-blue-600 transition-colors">
                            {rental.driver_name}
                          </h3>
                        </div>
                      </div>

                      {/* Official License Plate Tag (Homologated Monospace Chip) */}
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 text-[0.8rem] shadow-2xs">
                        {rental.license_plate}
                      </span>
                    </div>

                    {/* Vehicle Description with Motion Status Badge */}
                    <div className="p-3 bg-slate-50/80 border border-slate-200/70 rounded-xl flex items-center justify-between text-[0.85rem]">
                      <div className="flex items-center gap-2 text-slate-800 font-bold truncate">
                        <Car className="w-4 h-4 text-blue-600 flex-shrink-0 stroke-[2.2]" />
                        <span className="truncate">{rental.vehicle_name}</span>
                      </div>

                      {/* Status indicator */}
                      <span
                        className={`text-[0.75rem] font-bold px-2.5 py-0.5 rounded-full border shadow-2xs whitespace-nowrap flex items-center gap-1.5 ${
                          isMoving
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {isMoving && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>}
                        {isMoving ? 'En Marcha' : 'Estacionado'}
                      </span>
                    </div>

                    {/* Telemetry Metric Grid */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {/* Speedometer */}
                      <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 flex flex-col justify-between">
                        <span className="text-[0.75rem] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-blue-600" /> Velocidad GPS
                        </span>
                        <div className="mt-1 flex items-baseline gap-1">
                          <span
                            className={`font-mono text-[1.25rem] font-extrabold ${
                              isHighSpeed
                                ? 'text-red-600 animate-pulse'
                                : isMoving
                                ? 'text-blue-600'
                                : 'text-slate-700'
                            }`}
                          >
                            {Math.round(liveSpeed)}
                          </span>
                          <span className="text-[0.8rem] text-slate-400 font-bold">km/h</span>
                        </div>
                      </div>

                      {/* Timer */}
                      <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 flex flex-col justify-between">
                        <span className="text-[0.75rem] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-blue-600" /> Tiempo de Alquiler
                        </span>
                        <div className="mt-1 font-mono text-[1.05rem] font-extrabold text-slate-800">
                          {formatDuration(rental.start_time)}
                        </div>
                      </div>
                    </div>

                    {/* Geo Location snippet */}
                    <div className="flex items-center gap-1.5 text-[0.8rem] text-slate-400 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">Milagro, Ecuador ({rental.initial_lat}, {rental.initial_lng})</span>
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="p-4 bg-slate-50/60 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedRental(rental)}
                      className="w-full py-2.5 px-4 bg-white hover:bg-blue-600 hover:text-white text-slate-800 font-bold text-[0.85rem] rounded-xl border border-slate-200 hover:border-blue-600 shadow-2xs hover:shadow-sm active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer group/btn"
                    >
                      <Radio className="w-4 h-4 text-blue-600 group-hover/btn:text-white animate-pulse" />
                      <span>Abrir Radar Satelital & Telemetría</span>
                      <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Tracking Modal */}
      {selectedRental && (
        <LiveTrackingModal
          rental={selectedRental}
          onClose={() => setSelectedRental(null)}
          onRentalCompleted={handleRentalCompleted}
        />
      )}

      {/* New Rental Modal */}
      <NewRentalModal
        isOpen={isRentalModalOpen}
        onClose={() => setIsRentalModalOpen(false)}
        onRentalStarted={handleRentalStarted}
        drivers={drivers}
        vehicles={availableVehicles}
      />
    </div>
  );
};

export default DashboardPage;
