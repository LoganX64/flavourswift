import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { logRoutes } from './utils/routeLogger.js';
import { validateEnv } from './utils/envValidator.js';
import { setupGracefulShutdown } from './utils/gracefulShutdown.js';
import { reconcilePaymentFinalizations } from './services/payment.service.js';

dotenv.config();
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
      console.log(
        `Reconciled ${repaired} interrupted payment finalisation(s)`
      );
    }
  } catch (error) {
    console.error('Payment reconciliation failed at startup:', error);
  }

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    logRoutes(app);
  });

  setupGracefulShutdown(server);
});
