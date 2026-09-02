/**
 * WebSocket Client Service
 * 
 * @author Frontend Engineering Team
 * @description Manages Socket.io client connection to the backend telemetry gateway.
 */

import { io, Socket } from 'socket.io-client';

export interface TelemetryPayload {
  rental_id: string;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  acceleration: number;
  timestamp?: string;
}

const SOCKET_SERVER_URL: string = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export const socket: Socket = io(SOCKET_SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  console.log(`[SocketService] Connected to gateway at ${SOCKET_SERVER_URL} (ID: ${socket.id})`);
});

socket.on('disconnect', (reason: string) => {
  console.warn(`[SocketService] Disconnected: ${reason}`);
});

socket.on('connect_error', (error: Error) => {
  console.error('[SocketService] Connection error:', error.message);
});

export default socket;
