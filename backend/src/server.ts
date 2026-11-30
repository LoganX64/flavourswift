import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { logRoutes } from './utils/routeLogger.js';
import { validateEnv } from './utils/envValidator.js';
import { setupGracefulShutdown } from './utils/gracefulShutdown.js';
import { reconcilePaymentFinalizations } from './services/payment.service.js';
import { logger } from './utils/logger.js';

dotenv.config({ quiet: true });
validateEnv();

const app = createApp();
const PORT = Number(process.env.PORT) || 3000;

// Start accepting requests only after the database and checkout indexes are ready.
void connectDB().then(async () => {
  // Repair any payment left mid-finalisation by the standalone-MongoDB
  // fallback before serving traffic. A failure here must not stop the server;
  // the same repair also runs lazily when the payment is read.
  try {
    const repaired = await reconcilePaymentFinalizations();
    if (repaired > 0) {
      logger.info('payments.reconciled', { count: repaired });
    }
  } catch (error) {
    logger.error('payments.reconcile_failed', { error });
  }

  // Render requires the HTTP server to bind to 0.0.0.0 (it does not support
  // IPv6). Passing the host explicitly avoids Node's default `::` binding.
  const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info('server.started', { port: PORT, host: '0.0.0.0' });

    // The route table is developer output; never print the API surface on a
    // production boot unless DEBUG_ROUTES is explicitly enabled.
    if (process.env.DEBUG_ROUTES === 'true') {
      logRoutes(app);
    }
  });

  setupGracefulShutdown(server);
});
