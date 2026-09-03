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

/**
 * GET /api/system/services-status
 * Diagnoses active states of all 3 system tiers in real time.
 */
router.get('/services-status', async (_req: Request, res: Response): Promise<void> => {
  let kmeansOnline = false;
  let dbOnline = false;

  // 1. Verify K-Means AI Microservice on :8000
  try {
    const aiRes = await axios.get(KMEANS_HEALTH_URL, { timeout: 1500 });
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

  res.status(200).json({
    success: true,
    services: {
      websocket: true, // Backend process is actively serving this request and WebSocket
      kmeans_ai: kmeansOnline,
      database: dbOnline,
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
