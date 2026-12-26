import express, { Express, Request, Response } from 'express';
import http from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import rentalRoutes from './routes/rentalRoutes';
import clientRoutes from './routes/clientRoutes';
import vehicleRoutes from './routes/vehicleRoutes';
import securityRoutes from './routes/securityRoutes';
import systemRoutes, { getSystemHealth } from './routes/systemRoutes';
import tripRoutes from './routes/tripRoutes';
import authRoutes from './routes/authRoutes';

import { processTelemetryUpdate } from './services/telemetryService';
import { TelemetryPayload } from './types/telemetry';
import { AuthService } from './services/authService';
import {
  securityHeadersMiddleware,
  createRateLimiter,
  errorHandlerMiddleware,
} from './middlewares/securityMiddleware';

dotenv.config();

export { TelemetryPayload };

const app: Express = express();
const server: http.Server = http.createServer(app);

app.disable('x-powered-by');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const corsOptions: cors.CorsOptions = {
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With'],
};

// Initialize Socket.io with explicit CORS matching HTTP configuration
const io: Server = new Server(server, {
  cors: {
    origin: [FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
    methods: ['GET', 'POST'],
  },
});

// Global Security & Body Parsers
app.use(securityHeadersMiddleware);
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '32kb' }));

// Rate limiters
const loginLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Demasiados intentos de acceso. Por seguridad, espere 1 minuto.',
});

// Health check endpoint
app.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// REST API Routes
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/trips', tripRoutes);

// Global Error Handler
app.use(errorHandlerMiddleware);

// WebSocket Telemetry Gateway
io.on('connection', (socket: Socket): void => {
  console.log(`[Socket.io] Cliente conectado: ${socket.id}`);

  // Send initial health snapshot immediately
  getSystemHealth()
    .then((health) => {
      socket.emit('services_status_update', health);
    })
    .catch(() => {});

  // Listen for vehicle telemetry packets
  socket.on('telemetry_update', async (data: TelemetryPayload): Promise<void> => {
    // Validate and persist FIRST before broadcasting to prevent spoofing
    const saved = await processTelemetryUpdate(data);
    if (saved) {
      io.emit('map_update', data);
    }
  });

  socket.on('disconnect', (reason: string): void => {
    console.log(`[Socket.io] Cliente desconectado: ${socket.id} (${reason})`);
  });
});

// Periodic system health broadcast (only if clients are connected)
setInterval(async () => {
  if (io.engine.clientsCount > 0) {
    try {
      const health = await getSystemHealth();
      io.emit('services_status_update', health);
    } catch {
      // Suppress background health check errors
    }
  }
}, 5000);

const PORT: number = Number(process.env.PORT) || 4000;

server.listen(PORT, async (): Promise<void> => {
  console.log(`[Server] Backend listening on http://localhost:${PORT}`);
  console.log(`[Server] PostgreSQL connection active.`);
  try {
    await AuthService.seedDefaultAdmin();
  } catch (err) {
    console.error('[Server] Error seeding default admin:', err);
  }
});

export { app, server, io };
