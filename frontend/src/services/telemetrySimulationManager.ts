/**
 * Global Background Telemetry Simulation Manager
 * 
 * @author Frontend Engineering Team
 * @description Manages persistent background GPS telemetry loops per active rental session.
 * Ensures that when LiveTrackingModal is closed, the simulated telemetry continues transmitting
 * to the WebSocket gateway every 2 seconds without interruption, preserving configured speed,
 * route coordinates, and packet counters in browser runtime memory.
 */

import { socket, TelemetryPayload } from './socketService';

export interface RentalSimulationState {
  rentalId: string;
  isSimulating: boolean;
  speed: number;
  acceleration: number;
  currentLocation: { lat: number; lng: number };
  packetsCount: number;
  altitude: number;
  isWarning: boolean;
}

type Listener = (state: RentalSimulationState) => void;

class TelemetrySimulationManager {
  private states = new Map<string, RentalSimulationState>();
  private intervals = new Map<string, ReturnType<typeof setInterval>>();
  private listeners = new Map<string, Set<Listener>>();
  private warningTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  /**
   * Gets or initializes state for a rental session
   */
  public getState(rentalId: string, initialLat?: number, initialLng?: number): RentalSimulationState {
    if (!this.states.has(rentalId)) {
      this.states.set(rentalId, {
        rentalId,
        isSimulating: false,
        speed: 0,
        acceleration: 0,
        currentLocation: {
          lat: initialLat ?? -2.149,
          lng: initialLng ?? -79.593,
        },
        packetsCount: 0,
        altitude: 12,
        isWarning: false,
      });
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
    this.listeners.get(rentalId)?.forEach((fn) => fn({ ...state }));
  }

  /**
   * Emits a telemetry packet and calculates vehicle displacement
   */
  public emitPacket(rentalId: string, override?: { speed?: number; acceleration?: number }): void {
    const state = this.states.get(rentalId);
    if (!state) return;

    const curSpeed = override?.speed !== undefined ? override.speed : state.speed;
    const curAccel = override?.acceleration !== undefined ? override.acceleration : state.acceleration;

    const speedFactor = (curSpeed / 40) * 0.00018;
    const nextLat = Number((state.currentLocation.lat + (speedFactor > 0 ? speedFactor * 0.8 : 0)).toFixed(6));
    const nextLng = Number((state.currentLocation.lng + (speedFactor > 0 ? speedFactor * 0.6 : 0)).toFixed(6));

    state.currentLocation = { lat: nextLat, lng: nextLng };
    state.speed = curSpeed;
    state.acceleration = curAccel;
    state.packetsCount += 1;

    const payload: TelemetryPayload = {
      rental_id: rentalId,
      latitude: nextLat,
      longitude: nextLng,
      altitude: state.altitude,
      speed: curSpeed,
      acceleration: curAccel,
      timestamp: new Date().toISOString(),
    };

    socket.emit('telemetry_update', payload);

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
      // Progressive decay of sudden acceleration/braking
      if (s.acceleration !== 0) {
        const decayed = Number((s.acceleration * 0.35).toFixed(2));
        s.acceleration = Math.abs(decayed) < 0.1 ? 0 : decayed;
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
    const accelCalc = delta > 0 ? 1.5 : delta < 0 ? -2.2 : 0;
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
   * Stops simulation and cleans up memory when rental session is finalized
   */
  public stopAndClear(rentalId: string): void {
    this.pauseTransmission(rentalId);
    this.states.delete(rentalId);
    this.listeners.delete(rentalId);
    const to = this.warningTimeouts.get(rentalId);
    if (to) clearTimeout(to);
    this.warningTimeouts.delete(rentalId);
  }
}

export const telemetrySimulationManager = new TelemetrySimulationManager();
