import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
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
} from 'lucide-react';
import { socket, TelemetryPayload } from '../services/socketService';

const MILAGRO_CENTER = {
  lat: -2.149,
  lng: -79.593,
};

export const SimulatorPage: React.FC = () => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script-simulator',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  });

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(0);
  const [acceleration, setAcceleration] = useState<number>(0);
  const [altitude] = useState<number>(18.5);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number }>(MILAGRO_CENTER);
  const [rentalId, setRentalId] = useState<string>('c0a80101-0000-4000-8000-000000000001');
  const [packetsSent, setPacketsSent] = useState<number>(0);
  const [logs, setLogs] = useState<TelemetryPayload[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(socket.connected);

  const speedRef = useRef(speed);
  const accelerationRef = useRef(acceleration);
  const locationRef = useRef(currentLocation);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    accelerationRef.current = acceleration;
  }, [acceleration]);

  useEffect(() => {
    locationRef.current = currentLocation;
  }, [currentLocation]);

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

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Telemetry emission logic
  const emitTelemetry = useCallback(
    (override?: { speed?: number; acceleration?: number }) => {
      const curSpeed = override?.speed !== undefined ? override.speed : speedRef.current;
      const curAccel = override?.acceleration !== undefined ? override.acceleration : accelerationRef.current;

      const speedFactor = (curSpeed / 40) * 0.00018;
      const nextLat = Number((locationRef.current.lat + (speedFactor > 0 ? speedFactor * 0.8 : 0)).toFixed(6));
      const nextLng = Number((locationRef.current.lng + (speedFactor > 0 ? speedFactor * 0.6 : 0)).toFixed(6));

      const payload: TelemetryPayload = {
        rental_id: rentalId,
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
      setLogs((prev) => [...prev.slice(-35), payload]);

      if (map) {
        map.panTo({ lat: nextLat, lng: nextLng });
      }
    },
    [rentalId, altitude, map]
  );

  // Periodic telemetry transmission loop (only runs when isSimulating is TRUE)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isSimulating) {
      interval = setInterval(() => {
        emitTelemetry();
        if (accelerationRef.current !== 0) {
          const decayed = Number((accelerationRef.current * 0.3).toFixed(2));
          setAcceleration(Math.abs(decayed) < 0.1 ? 0 : decayed);
        }
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulating, emitTelemetry]);

  // Toggle transmission: Starts at 0 km/h (vehicle at rest).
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

  // Step speed controls (only active during transmission)
  const handleStepSpeed = (delta: number) => {
    if (!isSimulating) return;

    const newSpeed = Math.max(0, Math.min(80, speed + delta));
    setSpeed(newSpeed);
    const gentleAccel = delta > 0 ? 0.6 : delta < 0 ? -0.5 : 0;
    setAcceleration(newSpeed === 0 ? 0 : gentleAccel);
    emitTelemetry({ speed: newSpeed, acceleration: gentleAccel });
  };

  // Critical Event: Sudden Acceleration (100 km/h)
  const handleSuddenAcceleration = () => {
    if (!isSimulating) return;
    setSpeed(100);
    setAcceleration(4.8);
    emitTelemetry({ speed: 100, acceleration: 4.8 });
  };

  // Critical Event: Hard Braking (0 km/h)
  const handleHardBraking = () => {
    if (!isSimulating) return;
    setSpeed(0);
    setAcceleration(-6.8);
    emitTelemetry({ speed: 0, acceleration: -6.8 });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-4.5 h-4.5 text-blue-600" />
            <span className="text-[0.85rem] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
              Dispositivo GPS Virtual / Emulador MQTT
            </span>
          </div>
          <h1 className="text-[1.2rem] font-extrabold text-slate-900 tracking-tight mt-1">
            Simulador de Telemetría GPS en Vivo
          </h1>
          <p className="text-[0.9rem] text-slate-500 mt-0.5">
            Demostración de inyección de tramas cinemáticas con mapa satelital y stream de datos
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl border border-slate-200 text-[0.85rem] font-bold text-slate-700 shadow-xs">
            <Wifi className={`w-4.5 h-4.5 ${isConnected ? 'text-emerald-500' : 'text-red-500'}`} />
            <span>{isConnected ? 'WebSocket Online (:4000)' : 'Desconectado'}</span>
          </div>
          <div className="px-4 py-2.5 bg-blue-600 text-white rounded-xl text-[0.85rem] font-mono font-bold shadow-xs">
            Tramas: <span className="text-white font-extrabold">{packetsSent}</span>
          </div>
        </div>
      </div>

      {/* Main Split: Top Map & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Map Card (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <MapPin className="w-4.5 h-4.5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-[0.955rem]">Visualizador Satelital de Ruta (Milagro, Ecuador)</h3>
            </div>
            <span className="text-[0.85rem] font-mono text-slate-500 font-medium">
              Lat: {currentLocation.lat.toFixed(4)}, Lng: {currentLocation.lng.toFixed(4)}
            </span>
          </div>

          <div className="relative h-[380px] bg-slate-100">
            {isLoaded ? (
              <GoogleMap
                mapContainerStyle={{ width: '100%', height: '100%' }}
                center={currentLocation}
                zoom={16}
                onLoad={(m) => setMap(m)}
                options={{
                  disableDefaultUI: true,
                  zoomControl: true,
                  fullscreenControl: false,
                }}
              >
                <Marker position={currentLocation} title="Vehículo GPS en Transmisión" />
              </GoogleMap>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-[0.85rem] font-mono">
                Cargando Mapa Satelital...
              </div>
            )}

            {/* Clean White & Blue Overlay HUD */}
            <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3.5 shadow-md flex items-center justify-between text-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                  <Gauge className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[0.85rem] uppercase text-slate-400 block font-bold">Velocidad Actual</span>
                  <span
                    className={`font-mono text-[1.2rem] font-extrabold ${
                      speed > 80 ? 'text-red-600' : 'text-blue-600'
                    }`}
                  >
                    {speed} <span className="text-[0.85rem] font-normal text-slate-500">km/h</span>
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[0.85rem] uppercase text-slate-400 block font-bold text-right">Aceleración</span>
                <span
                  className={`font-mono text-[1.05rem] font-extrabold block text-right ${
                    acceleration < 0 ? 'text-red-600' : acceleration > 3 ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                >
                  {acceleration.toFixed(1)} m/s²
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Simulator Controls Card (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-[0.955rem]">Controles de Emisión</h3>
              </div>
              <span
                className={`text-[0.85rem] font-bold px-2.5 py-0.5 rounded-full ${
                  isSimulating ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {isSimulating ? 'Transmitiendo (2s)' : 'En Pausa'}
              </span>
            </div>

            {/* Rental Target ID */}
            <div>
              <label className="block text-[0.85rem] font-bold text-slate-700 uppercase mb-1">Rental ID Asignado</label>
              <input
                type="text"
                value={rentalId}
                onChange={(e) => setRentalId(e.target.value)}
                disabled={isSimulating}
                className="w-full px-3.5 py-2 text-[0.85rem] font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 disabled:opacity-60"
              />
            </div>

            {/* Speed Step Controls */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[0.85rem]">
                <span className="font-bold text-slate-700 uppercase tracking-wider">Ajuste Dinámico de Velocidad</span>
                <span className="font-mono font-extrabold text-[1.05rem] text-blue-600 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
                  {speed} km/h
                </span>
              </div>

              {!isSimulating && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[0.85rem] text-amber-800 font-medium flex items-center gap-2">
                  <Lock className="w-4.5 h-4.5 text-amber-600 flex-shrink-0" />
                  <span>Inicia la transmisión para controlar la velocidad y generar telemetría en vivo.</span>
                </div>
              )}

              {/* Step Adjustment Buttons (Disabled if paused) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleStepSpeed(-5)}
                  disabled={!isSimulating || speed === 0}
                  className="py-3 px-4 text-[0.9rem] font-extrabold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-98 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  <Minus className="w-4.5 h-4.5 stroke-[3]" /> -5 km/h
                </button>
                <button
                  type="button"
                  onClick={() => handleStepSpeed(5)}
                  disabled={!isSimulating || speed >= 80}
                  className="py-3 px-4 text-[0.9rem] font-extrabold text-blue-700 bg-blue-50 hover:bg-blue-100 active:scale-98 border border-blue-200 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  <Plus className="w-4.5 h-4.5 stroke-[3]" /> +5 km/h
                </button>
              </div>
            </div>

            {/* Forced Critical Risk Events (Disabled if paused) */}
            <div className="space-y-2 pt-1">
              <label className="text-[0.85rem] font-bold text-slate-700 uppercase tracking-wider block">
                Eventos Críticos Forzados
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleSuddenAcceleration}
                  disabled={!isSimulating}
                  className="py-3 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-xl text-[0.85rem] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Flame className="w-4.5 h-4.5 text-amber-600" />
                  Aceleración (100km/h)
                </button>
                <button
                  type="button"
                  onClick={handleHardBraking}
                  disabled={!isSimulating || speed === 0}
                  className="py-3 px-3 bg-red-50 hover:bg-red-100 border border-red-200 text-red-800 rounded-xl text-[0.85rem] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <AlertOctagon className="w-4.5 h-4.5 text-red-600" />
                  Frenazo (0km/h)
                </button>
              </div>
            </div>
          </div>

          {/* Toggle Continuous Simulation */}
          <button
            type="button"
            onClick={handleToggleSimulation}
            className={`w-full py-3.5 px-4 rounded-xl font-bold text-[0.955rem] flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
              isSimulating
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-md'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20'
            }`}
          >
            {isSimulating ? (
              <>
                <Pause className="w-5 h-5" /> Pausar Transmisión (2s)
              </>
            ) : (
              <>
                <Play className="w-5 h-5" /> Iniciar Transmisión Automática
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Light-Themed JSON Telemetry Stream Console */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4.5 h-4.5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-[0.85rem] uppercase tracking-wider">
              Consola de Tramas JSON (Stream WebSocket / Emulación MQTT)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setLogs([])}
            className="flex items-center gap-1.5 text-[0.85rem] font-bold text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Limpiar
          </button>
        </div>

        <div
          ref={logContainerRef}
          className="p-4 font-mono text-[0.85rem] text-slate-700 overflow-y-auto max-h-[220px] space-y-2 bg-slate-50/40"
        >
          {logs.length === 0 ? (
            <div className="text-slate-400 py-6 text-center font-medium text-[0.85rem]">
              Inicia la transmisión automática para emitir tramas telemáticas JSON en tiempo real...
            </div>
          ) : (
            logs.map((log, index) => (
              <div
                key={index}
                className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-start justify-between gap-4"
              >
                <div className="text-slate-500 text-[0.85rem]">
                  <span className="text-blue-600 font-bold">[FRAME #{packetsSent - logs.length + index + 1}]</span>{' '}
                  <span className="text-emerald-700 font-semibold">topic: telemetry_update</span>
                </div>
                <div className="font-mono text-slate-800 text-right text-[0.85rem] font-medium">
                  {JSON.stringify({
                    rental_id: log.rental_id.slice(0, 8),
                    lat: log.latitude,
                    lng: log.longitude,
                    spd: `${log.speed} km/h`,
                    acc: `${log.acceleration} m/s²`,
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SimulatorPage;
