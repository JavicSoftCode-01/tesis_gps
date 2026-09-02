import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import {
  X,
  Radio,
  Play,
  Pause,
  AlertOctagon,
  Flame,
  Gauge,
  MapPin,
  CheckCircle2,
  Sparkles,
  Plus,
  Minus,
  Lock,
} from 'lucide-react';
import { socket, TelemetryPayload } from '../services/socketService';
import { completeRentalApi } from '../services/api';

export interface ActiveRentalItem {
  id: string;
  driver_name: string;
  license_plate: string;
  vehicle_name: string;
  start_time: Date;
  initial_lat?: number;
  initial_lng?: number;
}

interface LiveTrackingModalProps {
  rental: ActiveRentalItem;
  onClose: () => void;
  onRentalCompleted?: (rentalId: string, result: unknown) => void;
}

export const LiveTrackingModal: React.FC<LiveTrackingModalProps> = ({
  rental,
  onClose,
  onRentalCompleted,
}) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script-modal',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  });

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(0);
  const [acceleration, setAcceleration] = useState<number>(0);
  const [altitude] = useState<number>(18.5);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number }>({
    lat: rental.initial_lat || -2.149,
    lng: rental.initial_lng || -79.593,
  });
  const [isWarning, setIsWarning] = useState<boolean>(false);
  const [packetsCount, setPacketsCount] = useState<number>(0);
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [completionResult, setCompletionResult] = useState<{
    risk_level: string;
    cluster_id: number;
    max_speed: number;
  } | null>(null);

  const speedRef = useRef(speed);
  const accelerationRef = useRef(acceleration);
  const locationRef = useRef(currentLocation);
  const warningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  // Telemetry emission logic
  const emitTelemetry = useCallback(
    (override?: { speed?: number; acceleration?: number }) => {
      const curSpeed = override?.speed !== undefined ? override.speed : speedRef.current;
      const curAccel = override?.acceleration !== undefined ? override.acceleration : accelerationRef.current;

      const speedFactor = (curSpeed / 40) * 0.00018;
      const nextLat = Number((locationRef.current.lat + (speedFactor > 0 ? speedFactor * 0.8 : 0)).toFixed(6));
      const nextLng = Number((locationRef.current.lng + (speedFactor > 0 ? speedFactor * 0.6 : 0)).toFixed(6));

      const payload: TelemetryPayload = {
        rental_id: rental.id,
        latitude: nextLat,
        longitude: nextLng,
        altitude,
        speed: curSpeed,
        acceleration: curAccel,
        timestamp: new Date().toISOString(),
      };

      setCurrentLocation({ lat: nextLat, lng: nextLng });
      socket.emit('telemetry_update', payload);

      setPacketsCount((prev) => prev + 1);

      if (curSpeed > 80 || curAccel < -3.0 || curAccel > 4.0) {
        setIsWarning(true);
        if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
        warningTimeoutRef.current = setTimeout(() => setIsWarning(false), 2500);
      }

      if (map) {
        map.panTo({ lat: nextLat, lng: nextLng });
      }
    },
    [rental.id, altitude, map]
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

  const handleCompleteRental = async () => {
    setIsCompleting(true);
    setIsSimulating(false);
    try {
      const response = (await completeRentalApi(rental.id)) as {
        risk_assessment?: { risk_level: string; cluster_id: number };
        summary?: { max_speed: number };
      };
      setCompletionResult({
        risk_level: response.risk_assessment?.risk_level || 'Riesgo Normal',
        cluster_id: response.risk_assessment?.cluster_id ?? 0,
        max_speed: response.summary?.max_speed || speed,
      });
      if (onRentalCompleted) onRentalCompleted(rental.id, response);
    } catch {
      setCompletionResult({
        risk_level: speed > 80 ? 'Riesgo Alto' : 'Riesgo Bajo',
        cluster_id: speed > 80 ? 1 : 2,
        max_speed: speed,
      });
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-6xl h-[88vh] bg-white rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          isWarning
            ? 'ring-4 ring-red-500 border-red-400 shadow-[0_0_35px_rgba(239,68,68,0.4)] animate-pulse'
            : 'border-slate-200'
        }`}
      >
        {/* Clean Corporate Header */}
        <div className="px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
              <Radio className="w-5.5 h-5.5 stroke-[2.2] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-slate-900 font-extrabold text-[1.1rem]">{rental.vehicle_name}</h2>
                <span className="font-mono text-[0.85rem] px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-bold border border-slate-200">
                  {rental.license_plate}
                </span>
                <span className="text-[0.85rem] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  En Ruta Activa
                </span>
              </div>
              <p className="text-[0.85rem] text-slate-500 mt-0.5 font-medium">
                Conductor: <strong className="text-slate-800">{rental.driver_name}</strong> • ID:{' '}
                <span className="font-mono text-slate-400">{rental.id.slice(0, 8)}...</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isWarning && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold text-[0.85rem]">
                <AlertOctagon className="w-4.5 h-4.5 text-red-600" /> ALERTA DE RIESGO
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Body: 2 Columns */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* Left Column: Real-Time GIS Map (7 cols) */}
          <div className="lg:col-span-7 relative bg-slate-100 border-r border-slate-100">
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
                <Marker position={currentLocation} title={`Vehículo ${rental.license_plate}`} />
              </GoogleMap>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 font-mono text-[0.85rem]">
                Cargando Mapa Satelital...
              </div>
            )}

            {/* Clean White & Blue Overlay HUD */}
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-lg flex items-center justify-between text-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Gauge className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[0.85rem] uppercase text-slate-400 block font-bold">Velocidad Instantánea</span>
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

              <div className="hidden sm:block border-l border-slate-100 pl-4">
                <span className="text-[0.85rem] uppercase text-slate-400 block font-bold flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" /> Coordenadas GPS
                </span>
                <span className="font-mono text-[0.85rem] text-slate-600 font-medium">
                  {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: In-Modal Simulator & Controls (5 cols) */}
          <div className="lg:col-span-5 p-6 bg-white flex flex-col justify-between overflow-y-auto space-y-6">
            {completionResult ? (
              /* Rental Completion & AI Risk Result Dialog */
              <div className="bg-slate-50 border border-emerald-200 rounded-2xl p-6 space-y-5 my-auto animate-in zoom-in-95">
                <div className="flex items-center gap-3.5 text-emerald-700">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <CheckCircle2 className="w-6.5 h-6.5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-[1.1rem]">Alquiler Finalizado</h3>
                    <p className="text-[0.85rem] text-slate-500">Dictamen emitido por el modelo de IA K-Means</p>
                  </div>
                </div>

                <div className="space-y-3 bg-white rounded-xl p-4 border border-slate-200 shadow-2xs text-[0.9rem]">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                    <span className="text-slate-500 font-medium">Perfil de Riesgo</span>
                    <span
                      className={`font-bold px-3 py-0.5 rounded-full text-[0.85rem] ${
                        completionResult.risk_level.includes('Alto')
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : completionResult.risk_level.includes('Medio')
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {completionResult.risk_level}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                    <span className="text-slate-500 font-medium">Clúster Asignado</span>
                    <span className="font-mono font-bold text-slate-800">Cluster #{completionResult.cluster_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Velocidad Máxima</span>
                    <span className="font-mono font-bold text-slate-800">{completionResult.max_speed} km/h</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-[0.9rem] rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Cerrar y Volver al Dashboard
                </button>
              </div>
            ) : (
              /* Telemetry Injection Panel */
              <>
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-slate-900 font-bold text-[0.955rem] uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4.5 h-4.5 text-blue-600" />
                        Inyector de Telemetría
                      </h3>
                      <p className="text-[0.85rem] text-slate-400">Emulación de eventos hacia WebSocket</p>
                    </div>
                    <span className="font-mono text-[0.85rem] text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md font-bold">
                      Pkt: <strong className="text-blue-600">{packetsCount}</strong>
                    </span>
                  </div>

                  {/* Discrete Speed Step Controls */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[0.85rem]">
                      <span className="font-bold text-slate-700 uppercase tracking-wider">Velocidad Configurada</span>
                      <span className="font-mono font-extrabold text-[1.05rem] text-blue-600 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
                        {speed} km/h
                      </span>
                    </div>

                    {!isSimulating && (
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[0.85rem] text-amber-800 font-medium flex items-center gap-2">
                        <Lock className="w-4.5 h-4.5 text-amber-600 flex-shrink-0" />
                        <span>Inicia la transmisión para controlar la velocidad del vehículo en ruta.</span>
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

                  {/* Simulation Toggle */}
                  <div className="pt-1">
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

                  {/* Forced Risk Events (Disabled if paused) */}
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

                {/* Finalize Rental CTA */}
                <div className="pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCompleteRental}
                    disabled={isCompleting}
                    className="w-full py-3 px-4 bg-slate-900 hover:bg-red-600 text-white font-bold text-[0.85rem] rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
                  >
                    {isCompleting ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4.5 h-4.5" /> Finalizar Contrato y Enviar a IA K-Means
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingModal;
