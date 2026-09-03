/**
 * Backend Entry Point & WebSocket Server
 * 
 * @author Backend Engineering Team
 * @description Configures Express HTTP server, Socket.io for multi-vehicle real-time telemetry, and API routes.
 */

import express, { Express, Request, Response } from 'express';
import http from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import rentalRoutes from './routes/rentalRoutes';
import clientRoutes from './routes/clientRoutes';
import vehicleRoutes from './routes/vehicleRoutes';
import securityRoutes from './routes/securityRoutes';
import systemRoutes from './routes/systemRoutes';
import { processTelemetryUpdate } from './services/telemetryService';
import { TelemetryPayload } from './types/telemetry';
import {
  securityHeadersMiddleware,
  wafThreatInterceptor,
} from './middlewares/securityMiddleware';

dotenv.config();

// Re-export interface for module consumers
export { TelemetryPayload };

const app: Express = express();
const server: http.Server = http.createServer(app);

// Initialize Socket.io with permissive CORS for real-time frontend consumers
const io: Server = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Enterprise Security Middlewares
app.use(securityHeadersMiddleware);
app.use(cors());
app.use(express.json());
app.use(wafThreatInterceptor);

// Health Check Endpoint
app.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// REST API Routes
app.use('/api/rentals', rentalRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/system', systemRoutes);

// Real-Time WebSocket Telemetry Gateway
io.on('connection', (socket: Socket): void => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Listen for vehicle telemetry packets
  socket.on('telemetry_update', (data: TelemetryPayload): void => {
    // Broadcast immediately to all connected frontend clients
    io.emit('map_update', data);

    // Asynchronously validate and persist in database without blocking WebSocket pipeline
    processTelemetryUpdate(data).catch((err: unknown) => {
      console.error('[Socket.io] Error persisting telemetry update:', err);
    });
  });

  socket.on('disconnect', (reason: string): void => {
    console.log(`[Socket.io] Client disconnected: ${socket.id} (${reason})`);
  });
});

const PORT: number = Number(process.env.PORT) || 4000;

server.listen(PORT, (): void => {
  console.log(`[Server] Backend listening on http://localhost:${PORT}`);
  console.log(`[Server] WebSocket gateway active on port ${PORT}`);
});

export { app, server, io };
