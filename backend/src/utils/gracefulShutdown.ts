import type { Server } from 'http';
import mongoose from 'mongoose';
import { logger } from './logger.js';

const SHUTDOWN_TIMEOUT_MS = 15_000;

let shuttingDown = false;

/**
 * True once a termination signal has been received. Readiness checks report
 * "not ready" from this point so the platform can stop routing traffic before
 * the process exits.
 */
export const isShuttingDown = (): boolean => shuttingDown;

/**
 * Stops accepting new connections and drains in-flight requests on
 * `SIGTERM`/`SIGINT`, then closes the MongoDB connection and exits.
 *
 * - `server.close()` stops the listener and waits for active requests.
 * - Idle keep-alive sockets are closed immediately so they cannot hold the
 *   server open until the timeout.
 * - The process is forced to exit after `SHUTDOWN_TIMEOUT_MS` if a request
 *   never finishes, so deploys cannot hang indefinitely.
 */
export const setupGracefulShutdown = (server: Server): void => {
  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      logger.warn('shutdown.signal_ignored', { signal });
      return;
    }

    shuttingDown = true;
    logger.info('shutdown.started', { signal });

    const forceExitTimer = setTimeout(() => {
      logger.error('shutdown.force_exit', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
      server.closeAllConnections?.();
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    server.close((serverError) => {
      if (serverError) {
        logger.error('shutdown.server_close_failed', { error: serverError });
      }

      mongoose.connection
        .close(false)
        .then(() => {
          clearTimeout(forceExitTimer);
          logger.info('shutdown.completed');
          process.exit(serverError ? 1 : 0);
        })
        .catch((dbError) => {
          clearTimeout(forceExitTimer);
          logger.error('shutdown.database_close_failed', { error: dbError });
          process.exit(1);
        });
    });

    // Keep-alive sockets that are idle would otherwise delay `server.close()`.
    server.closeIdleConnections?.();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};
