import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Radio,
  Play,
  Pause,
  AlertOctagon,
  AlertTriangle,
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
  Navigation,
  Building2,
  Trash2,
} from 'lucide-react';
import { completeRentalApi } from '../services/api';
import {
  telemetrySimulationManager,
  RentalSimulationState,
  UNEMI_LOCATION,
} from '../services/telemetrySimulationManager';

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
  // Read existing background simulation state or initialize from UNEMI coordinates
  const [simState, setSimState] = useState<RentalSimulationState>(() =>
    telemetrySimulationManager.getState(
      rental.id,
      rental.initial_lat || UNEMI_LOCATION.lat,
      rental.initial_lng || UNEMI_LOCATION.lng
    )
  );
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [mapZoom, setMapZoom] = useState<number>(16);
  const [completionResult, setCompletionResult] = useState<{
    risk_level: string;
    cluster_id: number;
    max_speed: number;
  } | null>(null);

  const [destinationMarker, setDestinationMarker] = useState<{ lat: number; lng: number } | null>(() => {
    const r = simState.route;
    if (r && r.length > 1) {
      return { lat: r[r.length - 1].lat, lng: r[r.length - 1].lng };
    }
    return null;
  });
  const [osrmRoute, setOsrmRoute] = useState<[number, number][] | null>(() => {
    const r = simState.route;
    if (r && r.length > 1) {
      return r.map((pt) => [pt.lat, pt.lng]);
    }
    return null;
  });

  // Subscribe to background telemetry manager so updates flow even when modal was closed/reopened
  useEffect(() => {
    const unsubscribe = telemetrySimulationManager.subscribe(rental.id, (updated) => {
      setSimState(updated);
      if (updated.route && updated.route.length > 1) {
        setOsrmRoute(updated.route.map((pt) => [pt.lat, pt.lng]));
        setDestinationMarker({
          lat: updated.route[updated.route.length - 1].lat,
          lng: updated.route[updated.route.length - 1].lng,
        });
      } else if (!updated.route) {
        setOsrmRoute(null);
        setDestinationMarker(null);
      }
    });
    return () => {
      unsubscribe();
    };
  }, [rental.id]);

  const { isSimulating, speed, acceleration, currentLocation, packetsCount, isWarning, isDestinationReached } = simState;

  // Toggle transmission (background persists when closing modal)
  const handleToggleSimulation = () => {
    if (isDestinationReached) {
      telemetrySimulationManager.resetDestination(rental.id);
      setDestinationMarker(null);
      setOsrmRoute(null);
      return;
    }
    if (!destinationMarker) {
      return;
    }
    telemetrySimulationManager.toggleTransmission(rental.id);
  };

  // Speed adjustments
  const handleStepSpeed = (delta: number) => {
    telemetrySimulationManager.adjustSpeed(rental.id, delta);
  };

  // Clear current route and destination marker
  const handleClearRoute = () => {
    telemetrySimulationManager.resetDestination(rental.id);
    setDestinationMarker(null);
    setOsrmRoute(null);
  };

  // Critical Event: Sudden Acceleration (100 km/h)
  const handleSuddenAcceleration = () => {
    telemetrySimulationManager.triggerSuddenAcceleration(rental.id);
  };

  // Critical Event: Hard Braking (0 km/h)
  const handleHardBraking = () => {
    telemetrySimulationManager.triggerHardBraking(rental.id);
  };

  // Map geographic center state (true invariant coordinates initialized at UNEMI / current vehicle location)
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(() => ({
    lat: simState.currentLocation?.lat || rental.initial_lat || UNEMI_LOCATION.lat,
    lng: simState.currentLocation?.lng || rental.initial_lng || UNEMI_LOCATION.lng,
  }));
  const [followVehicle, setFollowVehicle] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasDraggedRef = useRef<boolean>(false);

  // Keep camera locked on vehicle if user hasn't panned or placed a custom view
  useEffect(() => {
    if (followVehicle && currentLocation) {
      setMapCenter(currentLocation);
    }
  }, [currentLocation, followVehicle]);

  // Recenter map on vehicle
  const handleRecenter = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setFollowVehicle(true);
    setMapCenter(currentLocation);
    setMapZoom(16);
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setMapZoom((prev) => Math.min(18, prev + 1));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setMapZoom((prev) => Math.max(12, prev - 1));
  };

  const handleCompleteRental = async () => {
    if (packetsCount === 0) return;
    setIsCompleting(true);
    // Pause background simulation before finalizing
    telemetrySimulationManager.pauseTransmission(rental.id);

    try {
      const response = (await completeRentalApi(rental.id)) as {
        risk_assessment?: { risk_level: string; cluster_id: number };
        summary?: { max_speed: number };
      };

      telemetrySimulationManager.stopAndClear(rental.id);

      setCompletionResult({
        risk_level: response.risk_assessment?.risk_level || 'Riesgo Normal',
        cluster_id: response.risk_assessment?.cluster_id ?? 0,
        max_speed: response.summary?.max_speed || speed,
      });
      if (onRentalCompleted) onRentalCompleted(rental.id, response);
    } catch (err: unknown) {
      console.error('[LiveTrackingModal] Error al finalizar contrato:', err);
      alert('No se pudo finalizar el contrato en el servidor. Verifique la conexión o el estado de la telemetría.');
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

  // OpenStreetMap Web Mercator tile calculations based on invariant mapCenter
  const nTiles = Math.pow(2, mapZoom);
  const centerLatRad = (mapCenter.lat * Math.PI) / 180;
  const centerTileX = ((mapCenter.lng + 180) / 360) * nTiles;
  const centerTileY =
    ((1 - Math.log(Math.tan(centerLatRad) + 1 / Math.cos(centerLatRad)) / Math.PI) / 2) * nTiles;

  const baseTileX = Math.floor(centerTileX);
  const baseTileY = Math.floor(centerTileY);
  const fracX = (centerTileX - baseTileX) * 256;
  const fracY = (centerTileY - baseTileY) * 256;

  // 7x7 Tile Matrix centered on mapCenter, so panning and zooming NEVER reveal empty edges
  const tileGrid = [-3, -2, -1, 0, 1, 2, 3].flatMap((dx) =>
    [-3, -2, -1, 0, 1, 2, 3].map((dy) => {
      const rawX = baseTileX + dx;
      const rawY = baseTileY + dy;
      const x = ((rawX % nTiles) + nTiles) % nTiles;
      const y = rawY;
      return {
        x,
        y,
        dx,
        dy,
        isValid: y >= 0 && y < nTiles,
      };
    })
  ).filter((t) => t.isValid);

  const getPixelOffset = (lat: number, lng: number) => {
    const latRadTarget = (lat * Math.PI) / 180;
    const targetTileX = ((lng + 180) / 360) * nTiles;
    const targetTileY =
      ((1 - Math.log(Math.tan(latRadTarget) + 1 / Math.cos(latRadTarget)) / Math.PI) / 2) * nTiles;

    return {
      dx: (targetTileX - centerTileX) * 256,
      dy: (targetTileY - centerTileY) * 256,
    };
  };

  const handleMapMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    hasDraggedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMapMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      hasDraggedRef.current = true;
      setFollowVehicle(false); // User intentionally moved camera
    }

    // Convert screen pixel delta to geographic coordinate shift
    const newCenterTileX = centerTileX - dx / 256;
    const newCenterTileY = centerTileY - dy / 256;

    const newLng = (newCenterTileX / nTiles) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * newCenterTileY) / nTiles;
    const newLat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));

    setMapCenter({ lat: newLat, lng: newLng });
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMapMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleMapClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) return; // Ignore click if user was panning

    // Ignore clicks on interactive UI overlays inside the map
    if ((e.target as HTMLElement).closest('button')) return;

    // 1. Calculate clicked lat/lng from viewport center (which is mapCenter)
    const rect = e.currentTarget.getBoundingClientRect();
    const pixelDx = e.clientX - (rect.left + rect.width / 2);
    const pixelDy = e.clientY - (rect.top + rect.height / 2);

    const targetTileX = centerTileX + pixelDx / 256;
    const targetTileY = centerTileY + pixelDy / 256;

    const targetLng = (targetTileX / nTiles) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * targetTileY) / nTiles;
    const targetLat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));

    const dest = { lat: targetLat, lng: targetLng };
    setDestinationMarker(dest);
    setFollowVehicle(false);

    // Automatically frame view between vehicle and destination
    const midLat = (currentLocation.lat + dest.lat) / 2;
    const midLng = (currentLocation.lng + dest.lng) / 2;
    setMapCenter({ lat: midLat, lng: midLng });

    // Calculate comfortable zoom to fit the route
    const maxDelta = Math.max(
      Math.abs(currentLocation.lat - dest.lat),
      Math.abs(currentLocation.lng - dest.lng)
    );
    if (maxDelta > 0.08) {
      setMapZoom(13);
    } else if (maxDelta > 0.04) {
      setMapZoom(14);
    } else if (maxDelta > 0.015) {
      setMapZoom(15);
    } else {
      setMapZoom(16);
    }

    // 2. Fetch OSRM Route
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${currentLocation.lng},${currentLocation.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.code === 'Ok' && data.routes.length > 0) {
        const coords = data.routes[0].geometry.coordinates as [number, number][]; // [lng, lat]
        const waypoints = coords.map((c) => ({ lat: c[1], lng: c[0], streetName: 'Ruta OSRM' }));
        telemetrySimulationManager.setRoute(rental.id, waypoints);
        setOsrmRoute(coords.map((c) => [c[1], c[0]]));
      }
    } catch (err) {
      console.error('OSRM Routing failed', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-6xl h-[88vh] bg-white rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          isWarning
            ? 'ring-4 ring-red-500/90 border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.35)]'
            : 'border-slate-200/90'
        }`}
      >
        {/* Critical Risk Telemetry Alert Banner (100% solid, no transparency) */}
        {isWarning && (
          <div className="bg-red-600 text-white px-6 py-2.5 flex items-center justify-between text-xs font-bold tracking-wide shadow-md flex-shrink-0 z-30">
            <div className="flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-red-100 animate-bounce flex-shrink-0" />
              <span>ALERTA DE SEGURIDAD OPERATIVA: Maniobra crítica detectada por telemetría (IA K-Means perfilando riesgo conductual).</span>
            </div>
            <span className="bg-red-700/90 px-2.5 py-0.5 rounded font-mono text-[0.7rem] border border-red-400/40 whitespace-nowrap">
              Inferencia Activa (:8000)
            </span>
          </div>
        )}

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
          <div 
            className={`lg:col-span-7 relative bg-[#f2efe9] border-r border-slate-200/70 overflow-hidden select-none ${isDragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
            onMouseDown={handleMapMouseDown}
            onMouseMove={handleMapMouseMove}
            onMouseUp={handleMapMouseUpOrLeave}
            onMouseLeave={handleMapMouseUpOrLeave}
            onClick={handleMapClick}
          >
            {/* Map Tiles Layer */}
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute w-full h-full"
                style={{
                  transform: `translate(calc(50% - ${fracX}px), calc(50% - ${fracY}px))`,
                }}
              >
                {tileGrid.map((tile) => (
                  <img
                    key={`${mapZoom}-${tile.x}-${tile.y}`}
                    src={`https://tile.openstreetmap.org/${mapZoom}/${tile.x}/${tile.y}.png`}
                    alt="Map Tile"
                    className="absolute w-[256px] h-[256px] object-cover select-none pointer-events-none"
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

            {/* OSRM Route Polyline Layer */}
            {osrmRoute && (
              <div className="absolute top-1/2 left-1/2 w-0 h-0 z-10 pointer-events-none">
                <svg style={{ overflow: 'visible' }}>
                  <polyline 
                    points={osrmRoute.map(c => {
                      const pt = getPixelOffset(c[0], c[1]);
                      return `${pt.dx},${pt.dy}`;
                    }).join(' ')}
                    fill="none" 
                    stroke="#3b82f6" 
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ filter: 'drop-shadow(0px 2px 4px rgba(59,130,246,0.6))' }}
                  />
                </svg>
              </div>
            )}

            {/* Destination Marker */}
            {destinationMarker && (
              <div 
                className="absolute z-10 pointer-events-none"
                style={{
                  left: `calc(50% + ${getPixelOffset(destinationMarker.lat, destinationMarker.lng).dx}px)`,
                  top: `calc(50% + ${getPixelOffset(destinationMarker.lat, destinationMarker.lng).dy}px)`,
                }}
              >
                <div className="absolute -translate-x-1/2 -translate-y-full text-rose-500 drop-shadow-md animate-in slide-in-from-bottom-2">
                  <MapPin className="w-9 h-9 fill-rose-100 stroke-rose-600 stroke-[1.5]" />
                </div>
              </div>
            )}

            {/* Fixed Central Base / Garage Marker (UNEMI Headquarters) */}
            <div 
              className="absolute z-10 pointer-events-none flex flex-col items-center"
              style={{
                left: `calc(50% + ${getPixelOffset(UNEMI_LOCATION.lat, UNEMI_LOCATION.lng).dx}px)`,
                top: `calc(50% + ${getPixelOffset(UNEMI_LOCATION.lat, UNEMI_LOCATION.lng).dy}px)`,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="relative flex items-center justify-center">
                <div className="w-11 h-11 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-700/30 border-2 border-white">
                  <Building2 className="w-6 h-6 stroke-[2.2]" />
                </div>
              </div>

              {/* Base Floating Tag */}
              <div className="mt-1 px-2.5 py-0.5 rounded-md bg-slate-900/90 backdrop-blur-xs text-white text-[0.7rem] font-bold shadow-md whitespace-nowrap flex items-center gap-1.5 border border-slate-700/60">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                <span>Base UNEMI • Patio Garaje</span>
              </div>
            </div>

            {/* Vehicle Beacon & Pin at Center */}
            <div 
              className="absolute z-20 pointer-events-none flex flex-col items-center"
              style={{
                left: `calc(50% + ${getPixelOffset(currentLocation.lat, currentLocation.lng).dx}px)`,
                top: `calc(50% + ${getPixelOffset(currentLocation.lat, currentLocation.lng).dy}px)`,
                transform: 'translate(-50%, -50%)'
              }}
            >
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

            {/* Floating Permanent Navigation Controls (Recenter / Fit Route / Clear Route) */}
            <div className="absolute bottom-4 right-4 flex items-center gap-2 z-30">
              {destinationMarker && !isSimulating && (
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseMove={(e) => e.stopPropagation()}
                  onMouseUp={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearRoute();
                  }}
                  className="px-3.5 py-2 bg-white/95 backdrop-blur shadow-md hover:shadow-lg border border-rose-200/90 rounded-xl text-rose-600 font-bold text-xs flex items-center gap-1.5 hover:bg-rose-50 transition-all cursor-pointer shadow-rose-500/10 active:scale-95"
                  title="Limpiar ruta trazada y destino marcado"
                >
                  <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  Limpiar Ruta
                </button>
              )}

              {destinationMarker && (
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseMove={(e) => e.stopPropagation()}
                  onMouseUp={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    const midLat = (currentLocation.lat + destinationMarker.lat) / 2;
                    const midLng = (currentLocation.lng + destinationMarker.lng) / 2;
                    setMapCenter({ lat: midLat, lng: midLng });
                    const maxDelta = Math.max(
                      Math.abs(currentLocation.lat - destinationMarker.lat),
                      Math.abs(currentLocation.lng - destinationMarker.lng)
                    );
                    if (maxDelta > 0.08) setMapZoom(13);
                    else if (maxDelta > 0.04) setMapZoom(14);
                    else if (maxDelta > 0.015) setMapZoom(15);
                    else setMapZoom(16);
                  }}
                  className="px-3.5 py-2 bg-white/95 backdrop-blur shadow-md hover:shadow-lg border border-blue-200/90 rounded-xl text-blue-700 font-bold text-xs flex items-center gap-1.5 hover:bg-blue-50 transition-all cursor-pointer shadow-blue-500/10 active:scale-95"
                  title="Encuadrar ruta completa entre vehículo y destino"
                >
                  <Navigation className="w-3.5 h-3.5 stroke-[2.5]" />
                  Encuadrar Ruta
                </button>
              )}
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onMouseMove={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                onClick={handleRecenter}
                className={`px-3.5 py-2 backdrop-blur shadow-md hover:shadow-lg border rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                  followVehicle
                    ? 'bg-blue-600 text-white border-blue-600 shadow-blue-600/25'
                    : 'bg-white/95 text-slate-700 border-slate-200/90 hover:bg-slate-50'
                }`}
                title="Seguir vehículo en tiempo real"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                Centrar Vehículo
              </button>
            </div>

            {/* Floating Map Zoom & Recenter Controls */}
            <div
              className="absolute top-4 right-4 z-30 flex flex-col gap-1.5 shadow-md"
              onMouseDown={(e) => e.stopPropagation()}
              onMouseMove={(e) => e.stopPropagation()}
              onMouseUp={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={handleZoomIn}
                title="Acercar mapa"
                className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 flex items-center justify-center font-bold border border-slate-200 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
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
                      <p className="text-[0.9rem] text-slate-400">Vía WebSocket</p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg font-bold border border-slate-200/80 shadow-2xs">
                      Pkt: <strong className="text-blue-600">{packetsCount}</strong>
                    </span>
                  </div>

                  {/* Speed Controls Section */}
                  <div className="space-y-3">
                    <div className="flex items-center text-[0.85rem]">
                      <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-blue-600" />
                        Velocímetro
                      </span>
                    </div>

                    {/* Live Kinematic Telemetry HUD (Instant Speed, Accel, GPS) */}
                    <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        {/* Speedometer Gauge */}
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`p-2.5 rounded-xl border flex items-center justify-center transition-colors ${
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
                              Velocidad
                            </span>
                            <div className="flex items-baseline gap-1">
                              <span className={`font-mono text-[1.4rem] font-extrabold tracking-tight ${speedColorClass}`}>
                                {Math.round(speed)}
                              </span>
                              <span className="text-[0.775rem] font-bold text-slate-500">km/h</span>
                            </div>
                          </div>
                        </div>

                        {/* Acceleration Chip */}
                        <div className="text-right">
                          <span className="text-[0.7rem] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                            Aceleración
                          </span>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-lg text-[0.8rem] font-mono font-extrabold border ${accelColorClass}`}
                          >
                            {acceleration > 0 ? `+${acceleration.toFixed(1)}` : acceleration.toFixed(1)} m/s²
                          </span>
                        </div>
                      </div>

                      {/* GPS Coordinates Bar */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-[0.775rem]">
                        <span className="text-slate-500 font-medium flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          Coordenadas GPS:
                        </span>
                        <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                          {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                        </span>
                      </div>
                    </div>

                    {/* Step Adjustment Buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleStepSpeed(-5)}
                        disabled={!isSimulating || speed === 0 || isDestinationReached}
                        className="py-2.5 px-4 text-[0.85rem] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                      >
                        <Minus className="w-4 h-4 stroke-[2.5]" /> -5 km/h
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepSpeed(5)}
                        disabled={!isSimulating || speed >= 120 || isDestinationReached}
                        className="py-2.5 px-4 text-[0.85rem] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:scale-95 border border-blue-200 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" /> +5 km/h
                      </button>
                    </div>
                  </div>

                  {/* Forced Risk Events */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    <label className="text-[0.85rem] font-bold text-slate-700 uppercase tracking-wider block">
                      Inyección de Eventos Críticos
                    </label>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleSuddenAcceleration}
                        disabled={!isSimulating || isDestinationReached}
                        className="group flex flex-col items-center justify-center gap-2 py-3 px-2 bg-rose-50/50 hover:bg-rose-100/60 active:scale-95 border border-rose-200/60 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <div className="flex items-center gap-1.5">
                          <Gauge className="w-5 h-5 text-rose-500 group-hover:scale-110 transition-transform" />
                          <div className="text-[0.9rem] font-bold text-rose-700 uppercase tracking-wider text-center leading-tight">
                            Aceleración
                          </div>
                        </div>
                        <div className="text-[0.7rem] font-medium text-rose-500/90 bg-rose-100/60 px-2 py-0.5 rounded-sm">
                          100 km/h • Alto Riesgo
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={handleHardBraking}
                        disabled={!isSimulating || isDestinationReached}
                        className="group flex flex-col items-center justify-center gap-2 py-3 px-2 bg-orange-50/50 hover:bg-orange-100/60 active:scale-95 border border-orange-200/60 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-5 h-5 text-orange-500 group-hover:scale-110 transition-transform" />
                          <div className="text-[0.9rem] font-bold text-orange-700 uppercase tracking-wider text-center leading-tight">
                            Frenado
                          </div>
                        </div>
                        <div className="text-[0.7rem] font-medium text-orange-500/90 bg-orange-100/60 px-2 py-0.5 rounded-sm">
                          -6.8 m/s² • Alto Riesgo
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Toggle Transmission Button */}
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={handleToggleSimulation}
                      className={`w-full py-3.5 px-4 rounded-xl font-bold text-[0.955rem] flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md active:scale-98 ${
                        isSimulating
                          ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                          : isDestinationReached
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25'
                            : !destinationMarker
                              ? 'bg-blue-600/90 hover:bg-blue-600 text-white shadow-blue-600/25'
                              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/25'
                      }`}
                    >
                      {isSimulating ? (
                        <>
                          <Pause className="w-5 h-5 fill-white" /> Pausar Transmisión (2s)
                        </>
                      ) : isDestinationReached ? (
                        <>
                          <RotateCcw className="w-5 h-5 stroke-[2.5]" /> Iniciar Nuevo Viaje
                        </>
                      ) : !destinationMarker ? (
                        <>
                          <MapPin className="w-5 h-5" /> Marca un Destino en el Mapa
                        </>
                      ) : packetsCount > 0 ? (
                        <>
                          <Play className="w-5 h-5 fill-white" /> Reanudar Transmisión Automática
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5 fill-white" /> Iniciar Transmisión Automática
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Finalize Rental CTA with Telemetry Guard */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    onClick={handleCompleteRental}
                    disabled={isCompleting || packetsCount === 0}
                    className={`w-full py-3.5 px-4 font-extrabold text-[0.875rem] rounded-xl transition-all flex items-center justify-center gap-2 shadow-md ${
                      packetsCount === 0
                        ? 'bg-slate-200 text-slate-400 border border-slate-300/80 cursor-not-allowed shadow-none'
                        : 'bg-red-600 hover:bg-red-700 active:scale-95 text-white cursor-pointer shadow-red-600/20'
                    }`}
                  >
                    {isCompleting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : packetsCount === 0 ? (
                      <>
                        <Lock className="w-4.5 h-4.5 stroke-[2.2]" />
                        <span>Finalizar Contrato (Requiere Telemetría)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4.5 h-4.5 stroke-[2.2]" />
                        <span>Finalizar Contrato y Enviar a IA K-Means</span>
                      </>
                    )}
                  </button>

                  {/* Informative Telemetry Status Footnote */}
                  <div className="flex justify-center text-[0.75rem] font-medium pt-0.5">
                    {packetsCount === 0 && !destinationMarker ? (
                      <span className="text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        Haz clic en el mapa para fijar tu primer destino.
                      </span>
                    ) : packetsCount === 0 ? (
                      <span className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Inicia transmisión y acelera (+5 km/h) para registrar telemetría.
                      </span>
                    ) : isSimulating ? (
                      <span className="text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <Radio className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                        En transmisión ({packetsCount} paquetes). Controla la velocidad con +5 / -5 km/h.
                      </span>
                    ) : isDestinationReached ? (
                      <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Vehículo arribó a su destino. Transmisión apagada ({packetsCount} paquetes).
                      </span>
                    ) : !destinationMarker ? (
                      <span className="text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        Ruta limpiada. Haz clic en cualquier calle del mapa para fijar el siguiente destino.
                      </span>
                    ) : (
                      <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/80 inline-flex items-center gap-1.5 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Transmisión pausada ({packetsCount} paquetes). Listo para reanudar o finalizar.
                      </span>
                    )}
                  </div>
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
