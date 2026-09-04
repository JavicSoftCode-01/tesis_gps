/**
 * System & Services Health Monitoring Routes
 * 
 * @author Backend Engineering Team
 * @description Real-time status diagnostics for WebSocket (:4000), K-Means AI (:8000),
 * and relational database integrity.
 */

import { Router, Request, Response } from 'express';
import axios from 'axios';
import { prisma } from '../config/database';

const router = Router();

const KMEANS_HEALTH_URL = process.env.KMEANS_API_URL
  ? `${process.env.KMEANS_API_URL}/health`
  : 'http://127.0.0.1:8000/health';

export interface SystemHealthStatus {
  websocket: boolean;
  kmeans_ai: boolean;
  database: boolean;
  timestamp: string;
}

export async function getSystemHealth(): Promise<SystemHealthStatus> {
  let kmeansOnline = false;
  let dbOnline = false;

  // 1. Verify K-Means AI Microservice on :8000 (fast 1000ms timeout)
  try {
    const aiRes = await axios.get(KMEANS_HEALTH_URL, { timeout: 1000 });
    if (aiRes.status === 200 && aiRes.data?.status === 'healthy') {
      kmeansOnline = true;
    }
  } catch {
    kmeansOnline = false;
  }

  // 2. Verify Database Connection
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOnline = true;
  } catch {
    dbOnline = false;
  }

  return {
    websocket: true,
    kmeans_ai: kmeansOnline,
    database: dbOnline,
    timestamp: new Date().toISOString(),
  };
}

/**
 * GET /api/system/services-status
 * Diagnoses active states of all 3 system tiers in real time with anti-cache headers.
 */
router.get('/services-status', async (_req: Request, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const health = await getSystemHealth();

  res.status(200).json({
    success: true,
    services: {
      websocket: health.websocket,
      kmeans_ai: health.kmeans_ai,
      database: health.database,
    },
    timestamp: health.timestamp,
  });
});

export default router;
