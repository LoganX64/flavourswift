import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isShuttingDown } from '../utils/gracefulShutdown.js';

const router = Router();

const DATABASE_STATUS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const databaseStatus = (): string =>
  DATABASE_STATUS[mongoose.connection.readyState] || 'unknown';

/**
 * GET /health — Liveness probe. Reports the process status and whether the
 * database connection is currently usable.
 */
router.get('/', (req: Request, res: Response) => {
  const dbState = mongoose.connection.readyState;
  const isHealthy = dbState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'UP' : 'DOWN',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: databaseStatus(),
      version: process.env.npm_package_version || '1.0.0',
    },
  });
});

/**
 * GET /health/ready — Readiness probe. Fails while the database is unavailable
 * or once a termination signal has been received, so the platform can stop
 * routing new traffic before the process finishes shutting down.
 */
router.get('/ready', (req: Request, res: Response) => {
  const shuttingDown = isShuttingDown();
  const isReady = mongoose.connection.readyState === 1 && !shuttingDown;

  res.status(isReady ? 200 : 503).json({
    success: isReady,
    data: {
      status: isReady ? 'READY' : 'NOT_READY',
      timestamp: new Date().toISOString(),
      database: databaseStatus(),
      shuttingDown,
    },
  });
});

export default router;
