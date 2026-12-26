import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  AlertOctagon,
  Flame,
  Gauge,
  MapPin,
  Sparkles,
  Terminal,
  Trash2,
  Cpu,
  Wifi,
  Plus,
  Minus,
  Lock,
  Car,
  Sliders,
  Radio,
  RotateCcw,
} from 'lucide-react';
import { socket, TelemetryPayload } from '../services/socketService';
import { MILAGRO_REAL_ROUTE } from '../services/telemetrySimulationManager';

// Coordinates for Milagro, Guayas, Ecuador (Starting on Av. Mariscal Sucre)
const MILAGRO_CENTER = {
  lat: MILAGRO_REAL_ROUTE[0].lat,
  lng: MILAGRO_REAL_ROUTE[0].lng,
};

interface VehicleRentalPreset {
  rentalId: string;
  vehicleName: string;
  plate: string;
  driverName: string;
}

const RENTAL_PRESETS: VehicleRentalPreset[] = [
  {
    rentalId: 'c0a80101-0000-4000-8000-000000000001',
    vehicleName: 'Toyota Hilux 4x4 D-Cab',
    plate: 'GBA-4821',
    driverName: 'Carlos Mendoza Ramos',
  },
  {
    rentalId: 'c0a80101-0000-4000-8000-000000000002',
    vehicleName: 'Chevrolet D-Max V6 High Country',
    plate: 'PCK-9012',
    driverName: 'Andrea Vallejo Castro',
  },
  {
    rentalId: 'c0a80101-0000-4000-8000-000000000003',
    vehicleName: 'Kia Sportage GT-Line',
    plate: 'GSE-3341',
    driverName: 'Jorge Salazar Peña',
  },
];

export const SimulatorPage: React.FC = () => {
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(0);
  const [acceleration, setAcceleration] = useState<number>(0);
  const [altitude] = useState<number>(18.5);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number }>(MILAGRO_CENTER);
  const [selectedPreset, setSelectedPreset] = useState<VehicleRentalPreset>(RENTAL_PRESETS[0]);
  const [customRentalId, setCustomRentalId] = useState<string>(RENTAL_PRESETS[0].rentalId);
  const [packetsSent, setPacketsSent] = useState<number>(0);
  const [logs, setLogs] = useState<TelemetryPayload[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(socket.connected);
  const [mapZoom, setMapZoom] = useState<number>(16);

  const speedRef = useRef(speed);
  const accelerationRef = useRef(acceleration);
  const locationRef = useRef(currentLocation);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    accelerationRef.current = acceleration;
  }, [acceleration]);

  useEffect(() => {
    locationRef.current = currentLocation;
  }, [currentLocation]);

  // WebSocket Connection Listeners
  useEffect(() => {
    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  // Auto-scroll logs terminal
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const waypointIndexRef = useRef<number>(0);
  const segmentProgressRef = useRef<number>(0);

  // Telemetry emission logic strictly following Milagro streets
  const emitTelemetry = useCallback(
    (override?: { speed?: number; acceleration?: number }) => {
      const curSpeed = override?.speed !== undefined ? override.speed : speedRef.current;
      const curAccel = override?.acceleration !== undefined ? override.acceleration : accelerationRef.current;

      let nextLat = locationRef.current.lat;
      let nextLng = locationRef.current.lng;

      if (curSpeed > 0) {
        const metersCovered = (curSpeed * (1000 / 3600)) * 2.0;
        const numWaypoints = MILAGRO_REAL_ROUTE.length;
        const currIdx = waypointIndexRef.current % numWaypoints;
        const nextIdx = (currIdx + 1) % numWaypoints;

        const pA = MILAGRO_REAL_ROUTE[currIdx];
        const pB = MILAGRO_REAL_ROUTE[nextIdx];

        const latDiffMeters = (pB.lat - pA.lat) * 111320;
        const lngDiffMeters = (pB.lng - pA.lng) * 111320 * Math.cos((pA.lat * Math.PI) / 180);
        const segmentLengthMeters = Math.sqrt(latDiffMeters * latDiffMeters + lngDiffMeters * lngDiffMeters);

        if (segmentLengthMeters >= 1) {
          const progressIncrement = metersCovered / segmentLengthMeters;
          const newProgress = segmentProgressRef.current + progressIncrement;
          if (newProgress >= 1.0) {
            waypointIndexRef.current = nextIdx;
            segmentProgressRef.current = Math.min(0.99, newProgress - 1.0);
            const nA = MILAGRO_REAL_ROUTE[nextIdx];
            const nB = MILAGRO_REAL_ROUTE[(nextIdx + 1) % numWaypoints];
            nextLat = Number((nA.lat + (nB.lat - nA.lat) * segmentProgressRef.current).toFixed(6));
            nextLng = Number((nA.lng + (nB.lng - nA.lng) * segmentProgressRef.current).toFixed(6));
          } else {
            segmentProgressRef.current = newProgress;
            nextLat = Number((pA.lat + (pB.lat - pA.lat) * newProgress).toFixed(6));
            nextLng = Number((pA.lng + (pB.lng - pA.lng) * newProgress).toFixed(6));
          }
        }
      }

      const payload: TelemetryPayload = {
        rental_id: customRentalId,
        latitude: nextLat,
        longitude: nextLng,
        altitude,
        speed: curSpeed,
        acceleration: curAccel,
        timestamp: new Date().toISOString(),
      };

      setCurrentLocation({ lat: nextLat, lng: nextLng });
      socket.emit('telemetry_update', payload);

      setPacketsSent((prev) => prev + 1);
      setLogs((prev) => [...prev.slice(-40), payload]);
    },
    [customRentalId, altitude]
  );

  // Periodic telemetry transmission loop (every 2 seconds when running)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isSimulating) {
      interval = setInterval(() => {
        emitTelemetry();
        if (accelerationRef.current !== 0) {
          const decayed = Number((accelerationRef.current * 0.35).toFixed(2));
          setAcceleration(Math.abs(decayed) < 0.1 ? 0 : decayed);
        }
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulating, emitTelemetry]);

  // Toggle simulation
  const handleToggleSimulation = () => {
    if (!isSimulating) {
      setIsSimulating(true);
      setSpeed(0);
      setAcceleration(0);
      emitTelemetry({ speed: 0, acceleration: 0 });
    } else {
      setIsSimulating(false);
      setSpeed(0);
      setAcceleration(0);
    }
  };

  // Speed adjustments
  const handleSetSpeed = (newSpeed: number, accel: number = 0) => {
    if (!isSimulating) return;
    const clamped = Math.max(0, Math.min(120, newSpeed));
    setSpeed(clamped);
    setAcceleration(accel);
    emitTelemetry({ speed: clamped, acceleration: accel });
  };

  const handleStepSpeed = (delta: number) => {
    if (!isSimulating) return;
    const nextSpeed = Math.max(0, Math.min(120, speed + delta));
    const gentleAccel = delta > 0 ? 0.7 : delta < 0 ? -0.6 : 0;
    handleSetSpeed(nextSpeed, nextSpeed === 0 ? 0 : gentleAccel);
  };

  // Critical Event: Sudden Acceleration (100 km/h)
  const handleSuddenAcceleration = () => {
    if (!isSimulating) return;
    handleSetSpeed(100, 4.8);
  };

  // Critical Event: Hard Braking (0 km/h)
  const handleHardBraking = () => {
    if (!isSimulating) return;
    handleSetSpeed(0, -6.8);
  };

  // Recenter map on vehicle
  const handleRecenter = () => {
    setCurrentLocation(MILAGRO_CENTER);
    setMapZoom(16);
  };

  // Color dynamics for speed
  const speedColorClass =
    speed > 80
      ? 'text-red-600'
      : speed > 50
      ? 'text-amber-600'
      : speed > 0
      ? 'text-emerald-600'
      : 'text-slate-800';

  const accelColorClass =
    acceleration < -2
      ? 'text-red-600 bg-red-50 border-red-200'
      : acceleration > 2
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-emerald-700 bg-emerald-50 border-emerald-200';

  // OpenStreetMap Web Mercator tile calculations (Free & Clean, No watermark)
  const nTiles = Math.pow(2, mapZoom);
  const latRad = (currentLocation.lat * Math.PI) / 180;
  const exactTileX = ((currentLocation.lng + 180) / 360) * nTiles;
  const exactTileY =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * nTiles;

  const centerTileX = Math.floor(exactTileX);
  const centerTileY = Math.floor(exactTileY);
  const pixelOffsetX = (exactTileX - centerTileX) * 256;
  const pixelOffsetY = (exactTileY - centerTileY) * 256;

  // 5x5 Tile Matrix around vehicle location for complete viewport coverage
  const tileGrid = [-2, -1, 0, 1, 2].flatMap((dx) =>
    [-2, -1, 0, 1, 2].map((dy) => ({
      x: centerTileX + dx,
      y: centerTileY + dy,
      dx,
      dy,
    }))
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Enterprise Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shadow-2xs flex-shrink-0">
            <Cpu className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[0.725rem] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-mono shadow-2xs">
                Emulador IoT • Protocolo MQTT
              </span>
            </div>
            <h1 className="text-[1.25rem] font-extrabold text-slate-900 tracking-tight">
              Simulador de Telemetría GPS
            </h1>
            <p className="text-[0.875rem] text-slate-500 font-medium">
              Inyección de tramas cinemáticas en tiempo real, control de aceleración y streaming bidireccional
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center flex-shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200/80 text-[0.825rem] font-bold text-slate-700 shadow-2xs">
            <span className="relative flex h-2 w-2">
              {isConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isConnected ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              ></span>
            </span>
            <Wifi className={`w-4 h-4 ${isConnected ? 'text-emerald-600' : 'text-red-500'}`} />
            <span>{isConnected ? 'WebSocket Online (:4000)' : 'Desconectado'}</span>
          </div>

          <div className="px-3.5 py-2 bg-blue-50 text-blue-900 border border-blue-200/80 rounded-xl text-[0.825rem] font-mono font-bold shadow-2xs flex items-center gap-2">
            <Radio className="w-4 h-4 text-blue-600" />
            <span>Tramas:</span>
            <span className="font-extrabold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md">
              {packetsSent}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Split: Unified 2-Column Balanced Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Card: Map + Integrated Telemetry Console (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col justify-between">
          {/* Map Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <MapPin className="w-4.5 h-4.5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-[0.955rem]">
                Visualizador de Ruta en Tiempo Real (Milagro, Ecuador)
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[0.8rem] font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs">
              <span>Lat: {currentLocation.lat.toFixed(4)}</span>
              <span>•</span>
              <span>Lng: {currentLocation.lng.toFixed(4)}</span>
            </div>
          </div>

          {/* Map Canvas with OpenStreetMap clean tiles */}
          <div className="relative h-[320px] bg-slate-100 overflow-hidden select-none">
            {/* Map Tiles Layer (Free OpenStreetMap without watermark) */}
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute w-full h-full"
                style={{
                  transform: `translate(calc(50% - ${pixelOffsetX}px), calc(50% - ${pixelOffsetY}px))`,
                }}
              >
                {tileGrid.map((tile) => (
                  <img
                    key={`${mapZoom}-${tile.x}-${tile.y}`}
                    src={`https://tile.openstreetmap.org/${mapZoom}/${tile.x}/${tile.y}.png`}
                    alt="Map Tile"
                    className="absolute w-[256px] h-[256px] object-cover"
                    style={{
                      left: `${tile.dx * 256}px`,
                      top: `${tile.dy * 256}px`,
                    }}
                    crossOrigin="anonymous"
                    loading="lazy"
                  />
                ))}
              </div>
            </div>

            {/* Legal OpenStreetMap Attribution Overlay */}
            <div className="absolute bottom-2 right-2 bg-white/80 backdrop-blur-xs px-2 py-0.5 rounded text-[10px] text-slate-600 z-20 pointer-events-auto border border-slate-200">
              © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-blue-600">OpenStreetMap</a> contributors
            </div>

            {/* Vehicle Beacon & Pin at Center */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center">
              <div className="relative flex items-center justify-center">
                {isSimulating && (
                  <span className="animate-ping absolute w-10 h-10 rounded-full bg-blue-500 opacity-60"></span>
                )}
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 border-2 border-white transform transition-transform">
                  <Car className="w-5 h-5 stroke-[2.2]" />
                </div>
              </div>

              {/* Vehicle Floating Tag */}
              <div className="mt-1 px-2 py-0.5 rounded-md bg-slate-900/90 backdrop-blur-xs text-white text-[0.7rem] font-mono font-bold shadow-md whitespace-nowrap flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>{selectedPreset.plate}</span>
              </div>
            </div>

            {/* Floating Map Zoom & Recenter Controls */}
            <div className="absolute top-3 right-3 z-30 flex flex-col gap-1.5 shadow-md">
              <button
                type="button"
                onClick={() => setMapZoom((prev) => Math.min(18, prev + 1))}
                title="Acercar mapa"
                className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 flex items-center justify-center font-bold border border-slate-200 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMapZoom((prev) => Math.max(14, prev - 1))}
                title="Alejar mapa"
                className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 flex items-center justify-center font-bold border border-slate-200 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRecenter}
                title="Centrar en Milagro"
                className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 flex items-center justify-center font-bold border border-slate-200 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Glassmorphism Floating Telemetry HUD */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl p-3 shadow-md flex items-center justify-between gap-3">
              {/* Speedometer Gauge */}
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2.5 rounded-lg border flex items-center justify-center transition-colors ${
                    speed > 80
                      ? 'bg-red-50 text-red-600 border-red-200'
                      : speed > 50
                      ? 'bg-amber-50 text-amber-600 border-amber-200'
                      : 'bg-blue-50 text-blue-600 border-blue-200'
                  }`}
                >
                  <Gauge className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <span className="text-[0.7rem] uppercase font-bold tracking-wider text-slate-400 block">
                    Velocidad Cinemática
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className={`font-mono text-[1.25rem] font-extrabold tracking-tight ${speedColorClass}`}>
                      {speed}
                    </span>
                    <span className="text-[0.8rem] font-bold text-slate-500">km/h</span>
                  </div>
                </div>
              </div>

              {/* Acceleration & Altitude Chips */}
              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <span className="text-[0.7rem] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">
                    Aceleración
                  </span>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-[0.8rem] font-mono font-extrabold border ${accelColorClass}`}
                  >
                    {acceleration > 0 ? `+${acceleration.toFixed(1)}` : acceleration.toFixed(1)} m/s²
                  </span>
                </div>

                <div className="hidden sm:block text-right border-l border-slate-200 pl-2.5">
                  <span className="text-[0.7rem] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">
                    Altitud
                  </span>
                  <span className="font-mono text-[0.8rem] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/80">
                    {altitude} m
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Integrated Telemetry Stream Console (Directly inside left card below the map) */}
          <div className="flex-1 flex flex-col border-t border-slate-200/90 bg-slate-50/40">
            {/* Console Bar Header */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-blue-600" />
                <h4 className="font-bold text-slate-800 text-[0.825rem] uppercase tracking-wider">
                  Consola de Tramas Telemáticas
                </h4>
                <span className="text-[0.7rem] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80 font-bold">
                  MQTT / WebSocket (:4000)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="flex items-center gap-1 text-[0.75rem] font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Limpiar
              </button>
            </div>

            {/* Console Body Area (Light Corporate Theme) */}
            <div
              ref={logContainerRef}
              className="p-3 font-mono text-[0.775rem] text-slate-700 overflow-y-auto max-h-[175px] space-y-1.5 custom-thin-scrollbar flex-1"
            >
              {logs.length === 0 ? (
                <div className="text-slate-400 py-6 text-center font-mono text-[0.8rem]">
                  Esperando inicio de transmisión... Presiona &quot;Iniciar Transmisión Automática&quot; para emitir tramas.
                </div>
              ) : (
                logs.map((log, index) => (
                  <div
                    key={index}
                    className="py-1.5 px-3 rounded-lg bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3 text-slate-700 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/70 text-[0.725rem]">
                        #{(packetsSent - logs.length + index + 1).toString().padStart(4, '0')}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-500 font-mono text-[0.75rem]">
                        {log.timestamp ? log.timestamp.split('T')[1]?.slice(0, 8) : '--:--:--'}
                      </span>
                    </div>

                    <div className="text-right text-xs font-mono flex items-center gap-2">
                      <span className="text-slate-500">
                        Lat: <strong className="text-slate-800">{log.latitude}</strong>
                      </span>
                      <span className="text-slate-500">
                        Lng: <strong className="text-slate-800">{log.longitude}</strong>
                      </span>
                      <span
                        className={`font-bold px-1.5 py-0.5 rounded text-[0.725rem] ${
                          log.speed > 80
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {log.speed} km/h
                      </span>
                      <span className="font-bold text-purple-700 text-[0.725rem]">
                        {log.acceleration} m/s²
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Simulator Controls Card (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            {/* Card Header with Status Tag */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-[0.955rem]">Controles de Emisión</h3>
              </div>
              <span
                className={`text-[0.8rem] font-bold px-3 py-1 rounded-full border shadow-2xs ${
                  isSimulating
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-2 ring-emerald-500/20'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {isSimulating ? '● Transmitiendo (2s)' : 'En Pausa'}
              </span>
            </div>

            {/* Vehicle Preset Selector */}
            <div>
              <label className="block text-[0.85rem] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Vehículo y Conductor de Prueba
              </label>
              <div className="grid grid-cols-1 gap-2">
                {RENTAL_PRESETS.map((preset) => {
                  const isSelected = selectedPreset.rentalId === preset.rentalId;
                  return (
                    <button
                      key={preset.rentalId}
                      type="button"
                      disabled={isSimulating}
                      onClick={() => {
                        setSelectedPreset(preset);
                        setCustomRentalId(preset.rentalId);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer shadow-2xs ${
                        isSelected
                          ? 'bg-blue-50/80 border-blue-300 ring-2 ring-blue-500/20 text-blue-950'
                          : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100 text-slate-700'
                      } ${isSimulating ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <Car className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[0.85rem] font-bold">{preset.vehicleName}</div>
                          <div className="text-[0.75rem] text-slate-400 font-medium">
                            {preset.driverName}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold bg-white px-2 py-0.5 rounded border border-slate-200/80 shadow-2xs">
                        {preset.plate}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Speed Control Section */}
            <div className="space-y-3 pt-1">
              <div className="flex justify-between items-center text-[0.85rem]">
                <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  Ajuste de Velocidad
                </span>
                <span className="font-mono font-extrabold text-[1.1rem] text-blue-700 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200 shadow-2xs">
                  {speed} km/h
                </span>
              </div>

              {!isSimulating && (
                <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-[0.85rem] text-amber-800 font-medium flex items-center gap-2.5">
                  <Lock className="w-4.5 h-4.5 text-amber-600 flex-shrink-0" />
                  <span>Inicia la transmisión para activar los controles cinemáticos en vivo.</span>
                </div>
              )}

              {/* Slider for smooth speed setting */}
              <input
                type="range"
                min={0}
                max={120}
                step={5}
                value={speed}
                disabled={!isSimulating}
                onChange={(e) => handleSetSpeed(Number(e.target.value), 0.5)}
                className="w-full accent-blue-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              />

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '0', full: '0 km/h', value: 0 },
                  { label: '30', full: 'Urbana', value: 30 },
                  { label: '50', full: 'Avenida', value: 50 },
                  { label: '70', full: 'Vía Rápida', value: 70 },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    disabled={!isSimulating}
                    onClick={() => handleSetSpeed(item.value)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
                      speed === item.value
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <div>{item.label} km/h</div>
                    <div className="text-[10px] font-normal opacity-80">{item.full}</div>
                  </button>
                ))}
              </div>

              {/* Step Adjustment Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleStepSpeed(-5)}
                  disabled={!isSimulating || speed === 0}
                  className="py-2.5 px-4 text-[0.85rem] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  <Minus className="w-4 h-4 stroke-[2.5]" /> -5 km/h
                </button>
                <button
                  type="button"
                  onClick={() => handleStepSpeed(5)}
                  disabled={!isSimulating || speed >= 120}
                  className="py-2.5 px-4 text-[0.85rem] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:scale-95 border border-blue-200 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" /> +5 km/h
                </button>
              </div>
            </div>

            {/* Forced Critical Risk Events (AI Telemetry Injection) */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <label className="text-[0.85rem] font-bold text-slate-700 uppercase tracking-wider block">
                Inyección de Eventos Críticos (IA)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleSuddenAcceleration}
                  disabled={!isSimulating}
                  className="p-3 bg-amber-50/90 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-xl text-left transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[0.85rem] text-amber-800">
                    <Flame className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Aceleración Brusca</span>
                  </div>
                  <div className="text-[0.725rem] text-amber-700 mt-1">
                    +4.8 m/s² • 100 km/h
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleHardBraking}
                  disabled={!isSimulating || speed === 0}
                  className="p-3 bg-red-50/90 hover:bg-red-100 border border-red-200 text-red-900 rounded-xl text-left transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[0.85rem] text-red-800">
                    <AlertOctagon className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>Frenazo Crítico</span>
                  </div>
                  <div className="text-[0.725rem] text-red-700 mt-1">
                    -6.8 m/s² • Alto Riesgo
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Toggle Continuous Simulation */}
          <button
            type="button"
            onClick={handleToggleSimulation}
            className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-[0.955rem] flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md active:scale-98 ${
              isSimulating
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/25'
            }`}
          >
            {isSimulating ? (
              <>
                <Pause className="w-5 h-5 fill-white" /> Pausar Transmisión (2s)
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white" /> Iniciar Transmisión Automática
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimulatorPage;
