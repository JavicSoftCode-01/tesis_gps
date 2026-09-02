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
} from 'lucide-react';
import { LiveTrackingModal, ActiveRentalItem } from '../components/LiveTrackingModal';
import NewRentalModal, { DriverOption, VehicleOption } from '../components/modals/NewRentalModal';
import { socket, TelemetryPayload } from '../services/socketService';
import { Rental } from '../services/api';

const INITIAL_ACTIVE_RENTALS: ActiveRentalItem[] = [
  {
    id: 'c0a80101-0000-4000-8000-000000000001',
    driver_name: 'Carlos Mendoza',
    license_plate: 'GBA-4821',
    vehicle_name: 'Toyota Hilux 4x4 D-Cab',
    start_time: new Date(Date.now() - 24 * 60 * 1000 - 15 * 1000),
    initial_lat: -2.149,
    initial_lng: -79.593,
  },
  {
    id: 'c0a80101-0000-4000-8000-000000000002',
    driver_name: 'Andrea Vallejo',
    license_plate: 'PCK-9012',
    vehicle_name: 'Chevrolet D-Max V6 High Country',
    start_time: new Date(Date.now() - 58 * 60 * 1000 - 40 * 1000),
    initial_lat: -2.146,
    initial_lng: -79.590,
  },
  {
    id: 'c0a80101-0000-4000-8000-000000000003',
    driver_name: 'Jorge Salazar',
    license_plate: 'GSK-1190',
    vehicle_name: 'Nissan Frontier Turbo PRO-4X',
    start_time: new Date(Date.now() - 8 * 60 * 1000 - 20 * 1000),
    initial_lat: -2.152,
    initial_lng: -79.596,
  },
];

const MOCK_DRIVERS: DriverOption[] = [
  { id: 'c-001', national_id: '0928374610', full_name: 'Carlos Mendoza', phone: '+593 98 472 8192', is_sanctioned: true, risk_level: 'Alto', high_risk_count: 1, medium_risk_count: 0 },
  { id: 'c-002', national_id: '0912837465', full_name: 'Andrea Vallejo', phone: '+593 99 123 4567', is_sanctioned: false, risk_level: 'Bajo', high_risk_count: 0, medium_risk_count: 0 },
  { id: 'c-003', national_id: '1728394014', full_name: 'Jorge Salazar', phone: '+593 97 888 1290', is_sanctioned: true, risk_level: 'Medio', high_risk_count: 0, medium_risk_count: 2 },
  { id: 'c-004', national_id: '0956712343', full_name: 'Paola Zambrano', phone: '+593 96 345 6789', is_sanctioned: false, risk_level: 'Medio', high_risk_count: 0, medium_risk_count: 1 },
];

const MOCK_VEHICLES: VehicleOption[] = [
  { id: 'v-001', license_plate: 'GBA-4821', brand: 'Toyota', model: 'Hilux 4x4', status: 'RENTED' },
  { id: 'v-002', license_plate: 'PCK-9012', brand: 'Chevrolet', model: 'D-Max', status: 'RENTED' },
  { id: 'v-003', license_plate: 'GSE-3341', brand: 'Kia', model: 'Sportage', status: 'AVAILABLE' },
  { id: 'v-004', license_plate: 'AFK-7128', brand: 'Hyundai', model: 'Tucson AWD', status: 'AVAILABLE' },
  { id: 'v-005', license_plate: 'GSK-1190', brand: 'Nissan', model: 'Frontier', status: 'RENTED' },
];

const formatDuration = (startTime: Date): string => {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const DashboardPage: React.FC = () => {
  const [rentals, setRentals] = useState<ActiveRentalItem[]>(INITIAL_ACTIVE_RENTALS);
  const [selectedRental, setSelectedRental] = useState<ActiveRentalItem | null>(null);
  const [isRentalModalOpen, setIsRentalModalOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'MOVING' | 'STOPPED'>('ALL');
  const [, setTick] = useState<number>(0);
  const [liveSpeeds, setLiveSpeeds] = useState<Record<string, number>>({});

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleTelemetry = (data: TelemetryPayload) => {
      setLiveSpeeds((prev) => ({
        ...prev,
        [data.rental_id]: data.speed,
      }));
    };

    socket.on('map_update', handleTelemetry);
    return () => {
      socket.off('map_update', handleTelemetry);
    };
  }, []);

  const handleRentalCompleted = (rentalId: string) => {
    setRentals((prev) => prev.filter((r) => r.id !== rentalId));
  };

  const handleRentalStarted = (newRental: Rental) => {
    const driver = MOCK_DRIVERS.find((d) => d.id === newRental.client_id);
    const vehicle = MOCK_VEHICLES.find((v) => v.id === newRental.vehicle_id);

    const activeItem: ActiveRentalItem = {
      id: newRental.id,
      driver_name: driver ? driver.full_name : 'Cliente Registrado',
      license_plate: vehicle ? vehicle.license_plate : 'VEH-001',
      vehicle_name: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Vehículo Flota',
      start_time: new Date(),
      initial_lat: -2.149,
      initial_lng: -79.593,
    };

    setRentals([activeItem, ...rentals]);
  };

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
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-blue-50 rounded-full blur-2xl pointer-events-none" />

        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Gateway Satelital Online (:4000)
            </span>
            <span className="text-[0.85rem] font-semibold text-slate-400">• Base Milagro, Ecuador</span>
          </div>
          <h1 className="text-[1.2rem] font-extrabold text-slate-900 tracking-tight">
            Supervisión de Flota en Tiempo Real
          </h1>
          <p className="text-[0.9rem] text-slate-500 max-w-2xl font-medium">
            Monitoreo cinemático continuo de vehículos activos y clasificación conductual por IA (K-Means).
          </p>
        </div>

        <div className="flex items-center gap-3 z-10 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsRentalModalOpen(true)}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[0.9rem] font-extrabold rounded-2xl shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            Aperturar Alquiler
          </button>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">Vehículos en Ruta</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.2rem] font-extrabold text-slate-900">{rentals.length}</span>
              <span className="text-[0.85rem] font-semibold text-slate-400">/ 5 en flota</span>
            </div>
            <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-blue-600 rounded-full"
                style={{ width: `${(rentals.length / 5) * 100}%` }}
              />
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Car className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">Muestreo IoT</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.2rem] font-extrabold text-slate-900">2.0 seg</span>
            </div>
            <span className="text-[0.85rem] font-semibold text-emerald-600 flex items-center gap-1.5">
              <Wifi className="w-4 h-4" /> WebSocket Sincronizado
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Activity className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">Motor de IA</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.2rem] font-extrabold text-slate-900">K-Means</span>
            </div>
            <span className="text-[0.85rem] font-semibold text-purple-600 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> 3 Clústeres de Riesgo
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">Estado General</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[1.2rem] font-extrabold text-emerald-600">Normal</span>
            </div>
            <span className="text-[0.85rem] font-semibold text-slate-400">Sin alertas críticas</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-600 flex items-center justify-center border border-slate-200">
            <Navigation className="w-6 h-6 stroke-[2]" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-5">
        {/* Toolbar & Filter Bar */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por placa, conductor o vehículo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4.5 h-4.5 text-slate-400" />
            <span className="text-[0.85rem] font-bold text-slate-500 uppercase mr-1">Filtrar:</span>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-[0.85rem] font-bold">
              {(['ALL', 'MOVING', 'STOPPED'] as const).map((mode) => (
                <button
                  type="button"
                  key={mode}
                  onClick={() => setFilterMode(mode)}
                  className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterMode === mode
                      ? 'bg-white text-blue-600 shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'ALL'
                    ? `Todos (${rentals.length})`
                    : mode === 'MOVING'
                    ? 'En Movimiento'
                    : 'Estacionados'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fleet Cards Grid */}
        {filteredRentals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Car className="w-8 h-8 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-[1.1rem] font-extrabold text-slate-800">No se encontraron vehículos activos</h3>
              <p className="text-[0.85rem] text-slate-500 mt-0.5">
                {rentals.length === 0
                  ? 'No hay contratos de alquiler en ruta en este momento.'
                  : 'Ningún vehículo coincide con el filtro de búsqueda aplicado.'}
              </p>
            </div>
            {rentals.length === 0 && (
              <button
                type="button"
                onClick={() => setIsRentalModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[0.85rem] font-bold rounded-xl shadow-sm cursor-pointer transition-all"
              >
                <Plus className="w-4.5 h-4.5" /> Aperturar Nuevo Alquiler
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRentals.map((rental) => {
              const liveSpeed = liveSpeeds[rental.id] ?? 0;
              const isMoving = liveSpeed > 0;
              const isHighSpeed = liveSpeed > 80;

              return (
                <div
                  key={rental.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-blue-400/80 transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                >
                  {/* Card Header */}
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-white font-extrabold text-[0.955rem] flex items-center justify-center shadow-xs">
                          {rental.driver_name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </div>
                        <div>
                          <span className="text-[0.85rem] font-bold text-slate-400 uppercase tracking-wider block">
                            Conductor Asignado
                          </span>
                          <h3 className="font-extrabold text-slate-900 text-[1.1rem] group-hover:text-blue-600 transition-colors">
                            {rental.driver_name}
                          </h3>
                        </div>
                      </div>

                      {/* Official License Plate Tag */}
                      <span className="font-mono text-[0.85rem] font-extrabold px-3 py-1 rounded-xl bg-slate-900 text-blue-400 border border-slate-800 shadow-2xs">
                        {rental.license_plate}
                      </span>
                    </div>

                    {/* Vehicle Description */}
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2.5 text-[0.9rem] text-slate-700 font-semibold">
                      <Car className="w-4.5 h-4.5 text-blue-600 flex-shrink-0 stroke-[2]" />
                      <span className="truncate">{rental.vehicle_name}</span>
                    </div>

                    {/* Telemetry Metric Grid */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {/* Speedometer */}
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[0.85rem] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-blue-600" /> Velocidad GPS
                        </span>
                        <div className="mt-1 flex items-baseline gap-1">
                          <span
                            className={`font-mono text-[1.2rem] font-extrabold ${
                              isHighSpeed
                                ? 'text-red-600 animate-pulse'
                                : isMoving
                                ? 'text-blue-600'
                                : 'text-slate-700'
                            }`}
                          >
                            {liveSpeed}
                          </span>
                          <span className="text-[0.85rem] text-slate-400 font-bold">km/h</span>
                        </div>
                      </div>

                      {/* Timer */}
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[0.85rem] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-blue-600" /> Tiempo en Ruta
                        </span>
                        <div className="mt-1 font-mono text-[1.05rem] font-extrabold text-slate-800">
                          {formatDuration(rental.start_time)}
                        </div>
                      </div>
                    </div>

                    {/* Geo Location snippet */}
                    <div className="flex items-center gap-1.5 text-[0.85rem] text-slate-400 font-medium">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>Milagro, Ecuador ({rental.initial_lat}, {rental.initial_lng})</span>
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="p-4 bg-slate-50/70 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedRental(rental)}
                      className="w-full py-3 px-4 bg-white hover:bg-blue-600 hover:text-white text-slate-800 font-extrabold text-[0.9rem] rounded-xl border border-slate-200 hover:border-blue-600 shadow-2xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer group/btn"
                    >
                      <Radio className="w-4.5 h-4.5 text-blue-600 group-hover/btn:text-white animate-pulse" />
                      <span>Abrir Radar Satelital & Telemetría</span>
                      <ArrowRight className="w-4.5 h-4.5 group-hover/btn:translate-x-1 transition-transform" />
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
        drivers={MOCK_DRIVERS}
        vehicles={MOCK_VEHICLES}
      />
    </div>
  );
};

export default DashboardPage;
