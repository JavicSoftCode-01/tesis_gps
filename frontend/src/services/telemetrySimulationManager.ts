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
 * Realistic road circuit in Milagro, Guayas, Ecuador.
 * Traced along real asphalt streets: Av. Mariscal Sucre, Guayas 117, Manuel Orbe,
 * Antonio Almeda, Modesto Medina, and connecting avenues.
 */
export const MILAGRO_REAL_ROUTE: RouteWaypoint[] = [
  { lat: -2.12420, lng: -79.57280, streetName: 'Avenida Mariscal Sucre' },
  { lat: -2.12250, lng: -79.57180, streetName: 'Av. Mariscal Sucre & Guayas 117' },
  { lat: -2.12050, lng: -79.57070, streetName: 'Av. Mariscal Sucre & Cayambe' },
  { lat: -2.11890, lng: -79.56980, streetName: 'Av. Mariscal Sucre & Manuel Orbe' },
  { lat: -2.11970, lng: -79.56780, streetName: 'Calle Manuel Orbe Viñarroel' },
  { lat: -2.12210, lng: -79.56840, streetName: 'Calle Antonio Almeda Vargas' },
  { lat: -2.12180, lng: -79.57020, streetName: 'Calle Modesto Medina' },
  { lat: -2.12350, lng: -79.57120, streetName: 'Calle Alberto Bayas' },
  { lat: -2.12420, lng: -79.57280, streetName: 'Retorno Av. Mariscal Sucre' },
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

        return {
          rentalId,
          isSimulating: Boolean(parsed.isSimulating),
          speed: parsedSpeed,
          acceleration: parsedAccel,
          currentLocation: parsed.currentLocation || {
            lat: MILAGRO_REAL_ROUTE[0].lat,
            lng: MILAGRO_REAL_ROUTE[0].lng,
          },
          packetsCount: Number(parsed.packetsCount) || 0,
          altitude: Number(parsed.altitude) || 12,
          isWarning: false,
          waypointIndex: Number(parsed.waypointIndex) || 0,
          segmentProgress: Number(parsed.segmentProgress) || 0,
          route: parsed.route || undefined,
          tripId: parsed.tripId || undefined,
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
  public getState(rentalId: string, initialLat?: number, initialLng?: number): RentalSimulationState {
    if (!this.states.has(rentalId)) {
      const restored = this.loadFromStorage(rentalId);
      if (restored) {
        this.states.set(rentalId, restored);
        // If simulation was running prior to browser refresh, auto-resume socket loop immediately
        if (restored.isSimulating && !this.intervals.has(rentalId)) {
          setTimeout(() => this.startTransmission(rentalId), 50);
        }
      } else {
        const defaultLat = initialLat ?? MILAGRO_REAL_ROUTE[0].lat;
        const defaultLng = initialLng ?? MILAGRO_REAL_ROUTE[0].lng;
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
        };
        this.states.set(rentalId, newState);
      }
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
   * Moves vehicle strictly along street waypoints based on current speed
   */
  private calculateNextStreetPosition(state: RentalSimulationState, speedKmh: number, deltaSec: number): void {
    if (speedKmh <= 0) return;

    const activeRoute = state.route && state.route.length > 1 ? state.route : MILAGRO_REAL_ROUTE;
    
    // Distance covered in meters: (speed in km/h * 1000 / 3600) * deltaSec
    const metersCovered = (speedKmh * (1000 / 3600)) * deltaSec;

    const numWaypoints = activeRoute.length;
    let currIdx = state.waypointIndex % numWaypoints;
    let nextIdx = (currIdx + 1) % numWaypoints;

    // Stop at destination if it is a custom route (not a loop)
    const isCustomRoute = state.route && state.route.length > 1;
    if (isCustomRoute && currIdx === numWaypoints - 1) {
      // Reached destination
      return;
    }

    const pA = activeRoute[currIdx];
    const pB = activeRoute[nextIdx];

    // Approximate flat earth distance between waypoints in meters
    const latDiffMeters = (pB.lat - pA.lat) * 111320;
    const lngDiffMeters = (pB.lng - pA.lng) * 111320 * Math.cos((pA.lat * Math.PI) / 180);
    const segmentLengthMeters = Math.sqrt(latDiffMeters * latDiffMeters + lngDiffMeters * lngDiffMeters);

    if (segmentLengthMeters < 1) {
      state.waypointIndex = nextIdx;
      state.segmentProgress = 0;
      return;
    }

    let progressIncrement = metersCovered / segmentLengthMeters;
    let newProgress = state.segmentProgress + progressIncrement;

    if (newProgress >= 1.0) {
      // Advanced past the intersection, advance waypoint
      state.waypointIndex = nextIdx;
      state.segmentProgress = Math.min(0.99, newProgress - 1.0);
      
      if (isCustomRoute && nextIdx === numWaypoints - 1) {
         // Auto-stop simulation and speed if reached final destination
         state.currentLocation = { lat: activeRoute[nextIdx].lat, lng: activeRoute[nextIdx].lng };
         state.segmentProgress = 0;
         state.speed = 0;
         state.acceleration = 0;
         return;
      }
      
      const nextA = activeRoute[nextIdx];
      const nextB = activeRoute[(nextIdx + 1) % numWaypoints];
      state.currentLocation = {
        lat: Number((nextA.lat + (nextB.lat - nextA.lat) * state.segmentProgress).toFixed(6)),
        lng: Number((nextA.lng + (nextB.lng - nextA.lng) * state.segmentProgress).toFixed(6)),
      };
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

    const curSpeed = override?.speed !== undefined ? override.speed : state.speed;
    let curAccel = override?.acceleration !== undefined ? override.acceleration : state.acceleration;

    // If vehicle is moving and acceleration is flat 0, generate realistic road traction acceleration (+0.2 to +0.5 m/s²)
    if (curSpeed > 0 && Math.abs(curAccel) < 0.15) {
      curAccel = Number((0.35 + 0.15 * Math.sin(state.packetsCount * 0.85)).toFixed(1));
    } else if (curSpeed === 0 && Math.abs(curAccel) < 0.6) {
      curAccel = 0.0;
    }

    // Advance position strictly along Milagro street route (2 second interval)
    this.calculateNextStreetPosition(state, curSpeed, 2.0);

    state.speed = curSpeed;
    state.acceleration = curAccel;
    state.packetsCount += 1;

    if (state.tripId) {
      const payload: any = {
        trip_id: state.tripId,
        latitude: state.currentLocation.lat,
        longitude: state.currentLocation.lng,
        altitude: state.altitude,
        speed: curSpeed,
        acceleration: curAccel,
        timestamp: new Date().toISOString(),
      };
      socket.emit('telemetry_update', payload);
    }

    if (curSpeed > 80 || curAccel < -3.0 || curAccel > 4.0) {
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
    const accelCalc = delta > 0 ? 1.8 : delta < 0 ? -1.6 : 0;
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
