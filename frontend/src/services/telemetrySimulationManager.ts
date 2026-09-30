/**
 * Global Background Telemetry Simulation Manager
 * 
 * @author Frontend Engineering Team
 * @description Manages persistent background GPS telemetry loops per active rental session.
 * Features:
 * 1. Street-accurate realistic waypoint navigation along Milagro (Guayas, Ecuador) urban grid.
 * 2. Persistent state via localStorage so refreshing the page (F5 / Ctrl+F5) preserves speed,
 *    accumulated packets, active route position, and resumes automatic WebSocket transmission.
 * 3. Automatic cleanup of finalized or orphaned rental sessions preventing cross-contamination.
 */

import { socket } from './socketService';

export interface RouteWaypoint {
  lat: number;
  lng: number;
  streetName: string;
}

/**
 * Coordenadas oficiales exactas de la Universidad Estatal de Milagro (UNEMI)
 * Latitud: -2.14989°, Longitud: -79.60316°
 */
export const UNEMI_LOCATION = {
  lat: -2.14989,
  lng: -79.60316,
  streetName: 'Universidad Estatal de Milagro (UNEMI)',
};

/**
 * Circuito vial realista en Milagro con origen y retorno exacto en el campus UNEMI.
 * Trazado por las calles urbanas adyacentes: Av. 17 de Septiembre, Monseñor Leonidas Proaño,
 * Presidente Víctor Emilio Estrada, Lic. Víctor Hugo Vicuña, Av. Cristóbal Colón y Av. Jaime Roldós.
 */
export const MILAGRO_REAL_ROUTE: RouteWaypoint[] = [
  { lat: -2.14989, lng: -79.60316, streetName: 'UNEMI - Campus Universitario Central' },
  { lat: -2.14699, lng: -79.60034, streetName: 'Avenida 17 de Septiembre' },
  { lat: -2.14493, lng: -79.59936, streetName: 'Avenida Monseñor Leonidas Proaño' },
  { lat: -2.14663, lng: -79.59441, streetName: 'Presidente Víctor Emilio Estrada' },
  { lat: -2.14129, lng: -79.59401, streetName: 'Licenciado Víctor Hugo Vicuña' },
  { lat: -2.13943, lng: -79.59452, streetName: 'Avenida Cristóbal Colón' },
  { lat: -2.13958, lng: -79.59976, streetName: 'Calle 3 de Noviembre' },
  { lat: -2.14118, lng: -79.60013, streetName: 'Avenida del Periodista' },
  { lat: -2.14249, lng: -79.60092, streetName: 'Avenida Jaime Roldós' },
  { lat: -2.14699, lng: -79.60034, streetName: 'Av. 17 de Septiembre (Acceso UNEMI)' },
  { lat: -2.14989, lng: -79.60316, streetName: 'Retorno a UNEMI' },
];

export interface RentalSimulationState {
  rentalId: string;
  isSimulating: boolean;
  speed: number;
  acceleration: number;
  currentLocation: { lat: number; lng: number };
  packetsCount: number;
  altitude: number;
  isWarning: boolean;
  waypointIndex: number;
  segmentProgress: number; // 0.0 to 1.0 along current street segment
  route?: RouteWaypoint[];
  tripId?: string;
  isDestinationReached?: boolean;
  remainingDistance?: number;
}

type Listener = (state: RentalSimulationState) => void;

const STORAGE_PREFIX = 'fleettrack_sim_state_';

class TelemetrySimulationManager {
  private states = new Map<string, RentalSimulationState>();
  private intervals = new Map<string, ReturnType<typeof setInterval>>();
  private listeners = new Map<string, Set<Listener>>();
  private warningTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  /**
   * Persists current session state to localStorage
   */
  private saveToStorage(rentalId: string, state: RentalSimulationState): void {
    try {
      const serialized = JSON.stringify({
        rentalId: state.rentalId,
        isSimulating: state.isSimulating,
        speed: state.speed,
        acceleration: state.acceleration,
        currentLocation: state.currentLocation,
        packetsCount: state.packetsCount,
        altitude: state.altitude,
        waypointIndex: state.waypointIndex,
        segmentProgress: state.segmentProgress,
        route: state.route,
        tripId: state.tripId,
        isDestinationReached: state.isDestinationReached,
        remainingDistance: state.remainingDistance,
        lastSaved: Date.now(),
      });
      localStorage.setItem(`${STORAGE_PREFIX}${rentalId}`, serialized);
    } catch {
      // Ignore quota errors in private browsing
    }
  }

  /**
   * Attempts to restore persisted state from localStorage
   */
  private loadFromStorage(rentalId: string): RentalSimulationState | null {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${rentalId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.rentalId === rentalId) {
        const parsedSpeed = Number(parsed.speed) || 0;
        let parsedAccel = Number(parsed.acceleration) || 0;
        if (parsedSpeed > 0 && Math.abs(parsedAccel) < 0.15) {
          parsedAccel = 0.3;
        }

        // Preserve actual vehicle location without forcing back to UNEMI
        const initialLoc = (!parsed.currentLocation || parsed.packetsCount === 0)
          ? { lat: UNEMI_LOCATION.lat, lng: UNEMI_LOCATION.lng }
          : parsed.currentLocation;

        return {
          rentalId,
          isSimulating: Boolean(parsed.isSimulating),
          speed: parsedSpeed,
          acceleration: parsedAccel,
          currentLocation: initialLoc,
          packetsCount: Number(parsed.packetsCount) || 0,
          altitude: Number(parsed.altitude) || 12,
          isWarning: false,
          waypointIndex: Number(parsed.waypointIndex) || 0,
          segmentProgress: Number(parsed.segmentProgress) || 0,
          route: parsed.route || undefined,
          tripId: parsed.tripId || undefined,
          isDestinationReached: Boolean(parsed.isDestinationReached),
          remainingDistance: typeof parsed.remainingDistance === 'number' ? parsed.remainingDistance : undefined,
        };
      }
    } catch {
      // Fallback on corrupt JSON
    }
    return null;
  }

  /**
   * Purges storage for a specific rental session
   */
  private removeFromStorage(rentalId: string): void {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${rentalId}`);
    } catch {
      // Ignore errors
    }
  }

  /**
   * Cleans orphaned simulation keys from localStorage that do not match active backend rentals
   */
  public cleanOrphanedSimulations(activeRentalIds: string[]): void {
    try {
      const activeSet = new Set(activeRentalIds);
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          const rentalId = key.replace(STORAGE_PREFIX, '');
          if (!activeSet.has(rentalId)) {
            keysToRemove.push(key);
          }
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Gets or initializes state for a rental session, restoring from storage upon F5
   */
  public getState(rentalId: string, initialLat?: number, initialLng?: number, tripId?: string): RentalSimulationState {
    if (!this.states.has(rentalId)) {
      const restored = this.loadFromStorage(rentalId);
      if (restored) {
        if (!restored.tripId && tripId) restored.tripId = tripId;
        this.states.set(rentalId, restored);
        // If simulation was running prior to browser refresh, auto-resume socket loop immediately
        if (restored.isSimulating && !this.intervals.has(rentalId)) {
          setTimeout(() => this.startTransmission(rentalId), 50);
        }
      } else {
        const defaultLat = initialLat ?? UNEMI_LOCATION.lat;
        const defaultLng = initialLng ?? UNEMI_LOCATION.lng;
        const newState: RentalSimulationState = {
          rentalId,
          isSimulating: false,
          speed: 0,
          acceleration: 0,
          currentLocation: {
            lat: defaultLat,
            lng: defaultLng,
          },
          packetsCount: 0,
          altitude: 12,
          isWarning: false,
          waypointIndex: 0,
          segmentProgress: 0,
          tripId: tripId || undefined,
        };
        this.states.set(rentalId, newState);
      }
    } else if (tripId) {
      const current = this.states.get(rentalId)!;
      if (!current.tripId) current.tripId = tripId;
    }
    return this.states.get(rentalId)!;
  }

  /**
   * Subscribe to real-time state updates for a rental session
   */
  public subscribe(rentalId: string, listener: Listener): () => void {
    if (!this.listeners.has(rentalId)) {
      this.listeners.set(rentalId, new Set());
    }
    this.listeners.get(rentalId)!.add(listener);

    const current = this.states.get(rentalId);
    if (current) {
      listener({ ...current });
    }

    return () => {
      this.listeners.get(rentalId)?.delete(listener);
    };
  }

  private notify(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;
    this.saveToStorage(rentalId, state);
    this.listeners.get(rentalId)?.forEach((fn) => fn({ ...state }));
  }

  /**
   * Sets a custom OSRM-calculated route for this rental session and registers the trip in the backend.
   */
  public async setRoute(rentalId: string, customRoute: RouteWaypoint[]): Promise<void> {
    const state = this.getState(rentalId);
    state.route = customRoute;
    state.waypointIndex = 0;
    state.segmentProgress = 0;
    state.isDestinationReached = false;
    
    if (customRoute.length > 0) {
      state.currentLocation = { lat: customRoute[0].lat, lng: customRoute[0].lng };
      
      // Register Trip in Backend
      try {
        const url = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
        const res = await fetch(`${url}/trips`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
             rental_id: rentalId,
             origin_lat: customRoute[0].lat,
             origin_lng: customRoute[0].lng,
             dest_lat: customRoute[customRoute.length - 1].lat,
             dest_lng: customRoute[customRoute.length - 1].lng
          })
        });
        const data = await res.json();
        if (data.success && data.trip) {
          state.tripId = data.trip.id;
        }
      } catch (err) {
        console.error("Failed to register trip in backend", err);
      }
    }
    this.saveToStorage(rentalId, state);
    this.notify(rentalId);
  }

  /**
   * Registers a trip in the backend database if one doesn't exist
   */
  public async ensureTrip(rentalId: string): Promise<string | undefined> {
    const state = this.states.get(rentalId);
    if (!state) return undefined;
    if (state.tripId) return state.tripId;

    try {
      const url = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
      const destLat = state.route && state.route.length > 0 ? state.route[state.route.length - 1].lat : state.currentLocation.lat;
      const destLng = state.route && state.route.length > 0 ? state.route[state.route.length - 1].lng : state.currentLocation.lng;

      const res = await fetch(`${url}/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rental_id: rentalId,
          origin_lat: state.currentLocation.lat,
          origin_lng: state.currentLocation.lng,
          dest_lat: destLat,
          dest_lng: destLng,
        }),
      });
      const data = await res.json();
      if (data.success && data.trip) {
        state.tripId = data.trip.id;
        this.saveToStorage(rentalId, state);
        return data.trip.id;
      }
    } catch (err) {
      console.error('[ensureTrip] Failed to ensure trip in backend', err);
    }
    return undefined;
  }

  /**
   * Marks trip as COMPLETED in backend database upon arrival at destination
   */
  public async completeTripInBackend(rentalId: string, tripId?: string): Promise<void> {
    const state = this.states.get(rentalId);
    const targetTripId = tripId || state?.tripId;
    if (!targetTripId) return;

    try {
      const url = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
      await fetch(`${url}/trips/${targetTripId}/complete`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      console.error('[completeTripInBackend] Error completing trip in database:', err);
    }
  }

  /**
   * Moves vehicle strictly along street waypoints based on current speed
   */
  private calculateNextStreetPosition(state: RentalSimulationState, speedKmh: number, deltaSec: number): void {
    // If no custom route is set, vehicle is parked: NEVER move or fly across the map!
    if (!state.route || state.route.length <= 1) {
      state.speed = 0;
      state.acceleration = 0;
      return;
    }

    const activeRoute = state.route;
    const numWaypoints = activeRoute.length;
    const isCustomRoute = true;

    let currIdx = state.waypointIndex % numWaypoints;
    let nextIdx = (currIdx + 1) % numWaypoints;

    // 1. If already at final destination or marked reached, finalize cleanly
    if (isCustomRoute && (currIdx >= numWaypoints - 1 || state.isDestinationReached)) {
      state.currentLocation = { lat: activeRoute[numWaypoints - 1].lat, lng: activeRoute[numWaypoints - 1].lng };
      state.waypointIndex = numWaypoints - 1;
      state.segmentProgress = 0;
      state.speed = 0;
      state.acceleration = 0;
      state.isDestinationReached = true;
      state.remainingDistance = 0;
      this.completeTripInBackend(state.rentalId, state.tripId);
      this.pauseTransmission(state.rentalId);
      return;
    }

    const pA = activeRoute[currIdx];
    const pB = activeRoute[nextIdx];

    // Approximate flat earth distance between waypoints in meters
    const latDiffMeters = (pB.lat - pA.lat) * 111320;
    const lngDiffMeters = (pB.lng - pA.lng) * 111320 * Math.cos((pA.lat * Math.PI) / 180);
    const segmentLengthMeters = Math.sqrt(latDiffMeters * latDiffMeters + lngDiffMeters * lngDiffMeters);

    // If vehicle is stopped at 0 km/h, stay at 0 km/h until user presses +5 km/h
    if (speedKmh <= 0 && state.speed <= 0) {
      state.speed = 0;
      state.acceleration = 0.0;
      return;
    }

    // 2. Calculate remaining distance to destination for custom routes
    if (isCustomRoute) {
      let remainingDist = segmentLengthMeters * Math.max(0, 1.0 - state.segmentProgress);
      for (let i = currIdx + 1; i < numWaypoints - 1; i++) {
        const p1 = activeRoute[i];
        const p2 = activeRoute[i + 1];
        const dLat = (p2.lat - p1.lat) * 111320;
        const dLng = (p2.lng - p1.lng) * 111320 * Math.cos((p1.lat * Math.PI) / 180);
        remainingDist += Math.sqrt(dLat * dLat + dLng * dLng);
      }
      state.remainingDistance = Math.round(remainingDist);

      // Check if we are already within 4 meters of the destination pin: SNAP AND FINISH!
      if (remainingDist <= 4) {
        state.currentLocation = { lat: activeRoute[numWaypoints - 1].lat, lng: activeRoute[numWaypoints - 1].lng };
        state.waypointIndex = numWaypoints - 1;
        state.segmentProgress = 0;
        state.speed = 0;
        state.acceleration = 0;
        state.isDestinationReached = true;
        state.remainingDistance = 0;
        this.completeTripInBackend(state.rentalId, state.tripId);
        this.pauseTransmission(state.rentalId);
        return;
      }

      // Smooth staged deceleration curve so the user VISUALLY SEES speed decrease tick by tick
      if (remainingDist < 180) {
        let maxAllowedSpeed = 22;
        if (remainingDist <= 12) {
          maxAllowedSpeed = 3;
        } else if (remainingDist <= 30) {
          maxAllowedSpeed = 6;
        } else if (remainingDist <= 65) {
          maxAllowedSpeed = 10;
        } else if (remainingDist <= 110) {
          maxAllowedSpeed = 15;
        }

        let newSpeed = state.speed;
        if (newSpeed > maxAllowedSpeed) {
          // Decelerate smoothly by 4 to 5 km/h per 2-second interval so the speedometer drops visibly
          const drop = Math.min(5, newSpeed - maxAllowedSpeed);
          newSpeed = Math.max(maxAllowedSpeed, newSpeed - drop);
          state.acceleration = -Number((drop / 3.6 / deltaSec).toFixed(1));
        } else if (state.speed > 0 && newSpeed < 3) {
          newSpeed = 3;
          state.acceleration = 0.3;
        } else if (state.speed === 0) {
          newSpeed = 0;
          state.acceleration = 0.0;
        }
        state.speed = newSpeed;
        speedKmh = newSpeed;
      }
    }

    if (speedKmh <= 0 && state.speed <= 0) return;

    // Distance covered in meters: (speed in km/h * 1000 / 3600) * deltaSec
    const metersCovered = (speedKmh * (1000 / 3600)) * deltaSec;

    // If custom route and meters covered will overshoot remaining distance, complete destination!
    if (isCustomRoute && state.remainingDistance !== undefined && metersCovered >= state.remainingDistance) {
      state.currentLocation = { lat: activeRoute[numWaypoints - 1].lat, lng: activeRoute[numWaypoints - 1].lng };
      state.waypointIndex = numWaypoints - 1;
      state.segmentProgress = 0;
      state.speed = 0;
      state.acceleration = 0;
      state.isDestinationReached = true;
      state.remainingDistance = 0;
      this.completeTripInBackend(state.rentalId, state.tripId);
      this.pauseTransmission(state.rentalId);
      return;
    }

    if (segmentLengthMeters < 1) {
      state.waypointIndex = nextIdx;
      state.segmentProgress = 0;
      return;
    }

    let progressIncrement = metersCovered / segmentLengthMeters;
    let newProgress = state.segmentProgress + progressIncrement;

    if (newProgress >= 1.0) {
      // Advanced past the current waypoint
      let remainingProgressMeters = (newProgress - 1.0) * segmentLengthMeters;
      let walkIdx = nextIdx;

      while (walkIdx < numWaypoints - 1) {
        const segA = activeRoute[walkIdx];
        const segB = activeRoute[(walkIdx + 1) % numWaypoints];
        const dLat = (segB.lat - segA.lat) * 111320;
        const dLng = (segB.lng - segA.lng) * 111320 * Math.cos((segA.lat * Math.PI) / 180);
        const nextSegLen = Math.sqrt(dLat * dLat + dLng * dLng);

        if (nextSegLen > 0 && remainingProgressMeters < nextSegLen) {
          state.waypointIndex = walkIdx;
          state.segmentProgress = Math.min(0.99, remainingProgressMeters / nextSegLen);
          const interpLat = Number((segA.lat + (segB.lat - segA.lat) * state.segmentProgress).toFixed(6));
          const interpLng = Number((segA.lng + (segB.lng - segA.lng) * state.segmentProgress).toFixed(6));
          state.currentLocation = { lat: interpLat, lng: interpLng };
          return;
        }

        remainingProgressMeters -= nextSegLen;
        walkIdx++;
      }

      // If we reached or exceeded the last segment on a custom route:
      if (isCustomRoute && walkIdx >= numWaypoints - 1) {
        state.currentLocation = { lat: activeRoute[numWaypoints - 1].lat, lng: activeRoute[numWaypoints - 1].lng };
        state.waypointIndex = numWaypoints - 1;
        state.segmentProgress = 0;
        state.speed = 0;
        state.acceleration = 0;
        state.isDestinationReached = true;
        state.remainingDistance = 0;
        this.completeTripInBackend(state.rentalId, state.tripId);
        this.pauseTransmission(state.rentalId);
        return;
      }

      state.waypointIndex = walkIdx % numWaypoints;
      state.segmentProgress = 0;
      state.currentLocation = { lat: activeRoute[state.waypointIndex].lat, lng: activeRoute[state.waypointIndex].lng };
    } else {
      state.segmentProgress = newProgress;
      state.currentLocation = {
        lat: Number((pA.lat + (pB.lat - pA.lat) * newProgress).toFixed(6)),
        lng: Number((pA.lng + (pB.lng - pA.lng) * newProgress).toFixed(6)),
      };
    }
  }

  /**
   * Emits a telemetry packet and calculates vehicle displacement strictly along streets
   */
  public emitPacket(rentalId: string, override?: { speed?: number; acceleration?: number }): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    if (override?.speed !== undefined) state.speed = override.speed;
    if (override?.acceleration !== undefined) state.acceleration = override.acceleration;

    let curSpeed = state.speed;
    let curAccel = state.acceleration;

    // If vehicle is moving and acceleration is flat 0, generate realistic road traction acceleration (+0.2 to +0.5 m/s²)
    if (curSpeed > 0 && Math.abs(curAccel) < 0.15) {
      curAccel = Number((0.35 + 0.15 * Math.sin(state.packetsCount * 0.85)).toFixed(1));
    } else if (curSpeed === 0 && Math.abs(curAccel) < 0.6) {
      curAccel = 0.0;
    }
    state.acceleration = Number(curAccel.toFixed(1));

    // Advance position strictly along Milagro street route (2 second interval)
    this.calculateNextStreetPosition(state, curSpeed, 2.0);

    state.packetsCount += 1;

    if (state.tripId) {
      const payload: any = {
        rental_id: rentalId,
        trip_id: state.tripId,
        latitude: state.currentLocation.lat,
        longitude: state.currentLocation.lng,
        altitude: state.altitude,
        speed: Math.round(state.speed),
        acceleration: Number(state.acceleration.toFixed(1)),
        timestamp: new Date().toISOString(),
      };
      socket.emit('telemetry_update', payload);
    }

    if (state.speed > 80 || state.acceleration < -3.0 || state.acceleration > 4.0) {
      state.isWarning = true;
      const existingTimeout = this.warningTimeouts.get(rentalId);
      if (existingTimeout) clearTimeout(existingTimeout);
      const to = setTimeout(() => {
        const s = this.states.get(rentalId);
        if (s) {
          s.isWarning = false;
          this.notify(rentalId);
        }
      }, 2500);
      this.warningTimeouts.set(rentalId, to);
    }

    this.notify(rentalId);
  }

  /**
   * Starts automatic transmission loop (2s) in background
   */
  public startTransmission(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    if (this.intervals.has(rentalId)) {
      clearInterval(this.intervals.get(rentalId)!);
    }

    state.isSimulating = true;
    if (state.isDestinationReached) {
      state.isDestinationReached = false;
    }

    if (!state.tripId && state.route && state.route.length > 1) {
      this.ensureTrip(rentalId);
    }

    // Keep speed at 0 so the user has full control to accelerate manually with +5 km/h
    this.notify(rentalId);

    // Send immediate packet upon starting
    this.emitPacket(rentalId);

    const interval = setInterval(() => {
      const s = this.states.get(rentalId);
      if (!s || !s.isSimulating) {
        this.pauseTransmission(rentalId);
        return;
      }
      // Progressive decay of sudden acceleration/braking down to natural cruising momentum
      if (Math.abs(s.acceleration) > 0.6) {
        const decayed = Number((s.acceleration * 0.45).toFixed(1));
        s.acceleration = Math.abs(decayed) < 0.2 ? (s.speed > 0 ? 0.3 : 0.0) : decayed;
      } else if (s.speed > 0) {
        // Natural cruising acceleration oscillation on road (0.2 to 0.5 m/s²)
        s.acceleration = Number((0.35 + 0.15 * Math.sin(s.packetsCount * 0.85)).toFixed(1));
      } else {
        s.acceleration = 0.0;
      }
      this.emitPacket(rentalId);
    }, 2000);

    this.intervals.set(rentalId, interval);
  }

  /**
   * Pauses automatic transmission loop
   */
  public pauseTransmission(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    state.isSimulating = false;
    if (this.intervals.has(rentalId)) {
      clearInterval(this.intervals.get(rentalId)!);
      this.intervals.delete(rentalId);
    }
    this.notify(rentalId);
  }

  /**
   * Toggles transmission state
   */
  public toggleTransmission(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;
    if (state.isSimulating) {
      this.pauseTransmission(rentalId);
    } else {
      this.startTransmission(rentalId);
    }
  }

  /**
   * Adjusts configured vehicle speed
   */
  public adjustSpeed(rentalId: string, delta: number): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    const nextSpeed = Math.max(0, Math.min(140, state.speed + delta));
    const speedDeltaKmh = nextSpeed - state.speed;
    const accelCalc = speedDeltaKmh !== 0
      ? Number((speedDeltaKmh / 3.6 / 2.0).toFixed(1))
      : 0.0;
    state.speed = nextSpeed;
    state.acceleration = accelCalc;

    this.emitPacket(rentalId, { speed: nextSpeed, acceleration: accelCalc });
  }

  /**
   * Injects sudden acceleration event
   */
  public triggerSuddenAcceleration(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    state.speed = 100;
    state.acceleration = 4.8;
    this.emitPacket(rentalId, { speed: 100, acceleration: 4.8 });
  }

  /**
   * Injects hard braking event
   */
  public triggerHardBraking(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    state.speed = 0;
    state.acceleration = -6.8;
    this.emitPacket(rentalId, { speed: 0, acceleration: -6.8 });
  }

  /**
   * Resets reached destination state allowing the vehicle to begin a new trip from its current location
   */
  public resetDestination(rentalId: string): void {
    const state = this.states.get(rentalId);
    if (!state) return;
    state.isDestinationReached = false;
    state.route = undefined;
    state.remainingDistance = undefined;
    state.waypointIndex = 0;
    state.segmentProgress = 0;
    state.speed = 0;
    state.acceleration = 0;
    this.saveToStorage(rentalId, state);
    this.notify(rentalId);
  }

  /**
   * Stops simulation and cleans up memory and localStorage when rental session is finalized
   */
  public stopAndClear(rentalId: string): void {
    this.pauseTransmission(rentalId);
    this.removeFromStorage(rentalId);
    this.states.delete(rentalId);
    this.listeners.delete(rentalId);
    const to = this.warningTimeouts.get(rentalId);
    if (to) clearTimeout(to);
    this.warningTimeouts.delete(rentalId);
  }
}

export const telemetrySimulationManager = new TelemetrySimulationManager();
