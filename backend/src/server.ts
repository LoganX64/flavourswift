import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { logRoutes } from './utils/routeLogger.js';
import { validateEnv } from './utils/envValidator.js';
import { setupGracefulShutdown } from './utils/gracefulShutdown.js';

dotenv.config();
validateEnv();

const app = createApp();
const PORT = Number(process.env.PORT) || 3000;

// Start accepting requests only after the database and checkout indexes are ready.
void connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    logRoutes(app);
  });

  setupGracefulShutdown(server);
});
