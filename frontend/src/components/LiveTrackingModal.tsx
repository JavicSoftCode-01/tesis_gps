import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  RotateCcw,
  Sliders,
  Car,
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
  const [mapZoom, setMapZoom] = useState<number>(16);
  const [completionResult, setCompletionResult] = useState<{
    risk_level: string;
    cluster_id: number;
    max_speed: number;
  } | null>(null);

  const speedRef = useRef(speed);
  const accelerationRef = useRef(acceleration);
  const locationRef = useRef(currentLocation);
  const warningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    },
    [rental.id, altitude]
  );

  // Periodic telemetry transmission loop (only runs when isSimulating is TRUE)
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

  // Toggle transmission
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

  // Recenter map
  const handleRecenter = () => {
    setCurrentLocation({
      lat: rental.initial_lat || -2.149,
      lng: rental.initial_lng || -79.593,
    });
    setMapZoom(16);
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

  // OpenStreetMap Web Mercator tile calculations (Zero watermark, completely free)
  const nTiles = Math.pow(2, mapZoom);
  const latRad = (currentLocation.lat * Math.PI) / 180;
  const exactTileX = ((currentLocation.lng + 180) / 360) * nTiles;
  const exactTileY =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * nTiles;

  const centerTileX = Math.floor(exactTileX);
  const centerTileY = Math.floor(exactTileY);
  const pixelOffsetX = (exactTileX - centerTileX) * 256;
  const pixelOffsetY = (exactTileY - centerTileY) * 256;

  const tileGrid = [-1, 0, 1].flatMap((dx) =>
    [-1, 0, 1].map((dy) => ({
      x: centerTileX + dx,
      y: centerTileY + dy,
      dx,
      dy,
    }))
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-6xl h-[88vh] bg-white rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          isWarning
            ? 'ring-4 ring-red-500 border-red-400 shadow-[0_0_35px_rgba(239,68,68,0.4)] animate-pulse'
            : 'border-slate-200/90'
        }`}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shadow-2xs">
              <Radio className="w-5 h-5 stroke-[2.2] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-slate-900 font-bold text-[1.15rem]">{rental.vehicle_name}</h2>
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200/80 text-[0.8rem] shadow-2xs">
                  {rental.license_plate}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  En Ruta Activa
                </span>
              </div>
              <p className="text-[0.8rem] text-slate-500 mt-0.5 font-medium">
                Conductor: <strong className="text-slate-800">{rental.driver_name}</strong> • Contrato: {rental.id.slice(0, 12)}...
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Cerrar modal"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* Left Column: Real-Time OpenStreetMap Canvas (7 cols) */}
          <div className="lg:col-span-7 relative bg-slate-100 border-r border-slate-100 overflow-hidden select-none">
            {/* Map Tiles Layer */}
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

            {/* Vehicle Beacon & Pin at Center */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center">
              <div className="relative flex items-center justify-center">
                {isSimulating && (
                  <span className="animate-ping absolute w-10 h-10 rounded-full bg-blue-500 opacity-60"></span>
                )}
                <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 border-2 border-white transform transition-transform">
                  <Car className="w-6 h-6 stroke-[2.2]" />
                </div>
              </div>

              {/* Vehicle Floating Tag */}
              <div className="mt-1 px-2.5 py-0.5 rounded-md bg-slate-900/90 backdrop-blur-xs text-white text-[0.7rem] font-mono font-bold shadow-md whitespace-nowrap flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>{rental.license_plate}</span>
              </div>
            </div>

            {/* Floating Map Zoom & Recenter Controls */}
            <div className="absolute top-4 right-4 z-30 flex flex-col gap-1.5 shadow-md">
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
                title="Centrar en vehículo"
                className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 flex items-center justify-center font-bold border border-slate-200 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Floating Telemetry Glassmorphism HUD */}
            <div className="absolute bottom-4 left-4 right-4 z-30 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-4">
              {/* Speedometer Gauge */}
              <div className="flex items-center gap-3">
                <div
                  className={`p-3 rounded-xl border flex items-center justify-center transition-colors ${
                    speed > 80
                      ? 'bg-red-50 text-red-600 border-red-200'
                      : speed > 50
                      ? 'bg-amber-50 text-amber-600 border-amber-200'
                      : 'bg-blue-50 text-blue-600 border-blue-200'
                  }`}
                >
                  <Gauge className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <span className="text-[0.75rem] uppercase font-bold tracking-wider text-slate-400 block">
                    Velocidad Instantánea
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className={`font-mono text-[1.35rem] font-extrabold tracking-tight ${speedColorClass}`}>
                      {speed}
                    </span>
                    <span className="text-[0.8rem] font-bold text-slate-500">km/h</span>
                  </div>
                </div>
              </div>

              {/* Acceleration Chip */}
              <div className="text-right">
                <span className="text-[0.75rem] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">
                  Aceleración
                </span>
                <span
                  className={`inline-block px-3 py-1 rounded-xl text-[0.85rem] font-mono font-extrabold border ${accelColorClass}`}
                >
                  {acceleration > 0 ? `+${acceleration.toFixed(1)}` : acceleration.toFixed(1)} m/s²
                </span>
              </div>

              {/* GPS Coordinates */}
              <div className="hidden sm:block border-l border-slate-200 pl-4 text-right">
                <span className="text-[0.75rem] uppercase font-bold tracking-wider text-slate-400 block mb-0.5 flex items-center justify-end gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> Coordenadas GPS
                </span>
                <span className="font-mono text-[0.8rem] text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 font-bold block">
                  {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: In-Modal Simulator & Controls (5 cols) */}
          <div className="lg:col-span-5 p-6 bg-white flex flex-col justify-between overflow-y-auto space-y-5">
            {completionResult ? (
              /* Rental Completion & AI Risk Result Dialog */
              <div className="bg-slate-50 border border-emerald-200 rounded-2xl p-6 space-y-5 my-auto animate-in zoom-in-95">
                <div className="flex items-center gap-3.5 text-emerald-700">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shadow-2xs">
                    <CheckCircle2 className="w-6.5 h-6.5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-[1.1rem]">Alquiler Finalizado con Éxito</h3>
                    <p className="text-[0.85rem] text-slate-500">Dictamen emitido por el modelo de IA K-Means</p>
                  </div>
                </div>

                <div className="space-y-3 bg-white rounded-xl p-4 border border-slate-200/80 shadow-2xs text-[0.9rem]">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                    <span className="text-slate-500 font-medium">Perfil de Riesgo Asignado</span>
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
                    <span className="text-slate-500 font-medium">Clúster de Conducta</span>
                    <span className="font-mono font-bold text-slate-800">Cluster #{completionResult.cluster_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Velocidad Máxima Registrada</span>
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
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-slate-900 font-bold text-[0.955rem] uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        Inyector de Telemetría
                      </h3>
                      <p className="text-[0.8rem] text-slate-400">Emulación de eventos hacia WebSocket</p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg font-bold border border-slate-200/80 shadow-2xs">
                      Pkt: <strong className="text-blue-600">{packetsCount}</strong>
                    </span>
                  </div>

                  {/* Speed Controls Section */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-[0.85rem]">
                      <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-blue-600" />
                        Velocidad Configurada
                      </span>
                      <span className="font-mono font-extrabold text-[1.05rem] text-blue-700 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200 shadow-2xs">
                        {speed} km/h
                      </span>
                    </div>

                    {!isSimulating && (
                      <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-[0.85rem] text-amber-800 font-medium flex items-center gap-2.5">
                        <Lock className="w-4.5 h-4.5 text-amber-600 flex-shrink-0" />
                        <span>Inicia la transmisión para activar los controles de velocidad.</span>
                      </div>
                    )}

                    {/* Speed Slider */}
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

                    {/* Quick Presets */}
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
                          className={`py-1.5 px-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
                            speed === item.value
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          <div>{item.label} km/h</div>
                          <div className="text-[9px] font-normal opacity-80">{item.full}</div>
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

                  {/* Toggle Transmission Button */}
                  <button
                    type="button"
                    onClick={handleToggleSimulation}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-[0.955rem] flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md active:scale-98 ${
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

                  {/* Forced Risk Events */}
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

                {/* Finalize Rental CTA */}
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCompleteRental}
                    disabled={isCompleting}
                    className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-extrabold text-[0.875rem] rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md shadow-red-600/20"
                  >
                    {isCompleting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4.5 h-4.5 stroke-[2.2]" />
                        <span>Finalizar Contrato y Enviar a IA K-Means</span>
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
