import express, { Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import userRoutes from './routes/user.routes.js';
import authRoutes from './routes/auth.routes.js';
import addressRoutes from './routes/address.routes.js';
import restaurantRoutes from './routes/restaurant.routes.js';
import restaurantsRoutes from './routes/restaurants.routes.js';
import menuRoutes from './routes/menu.routes.js';
import orderRoutes from './routes/order.routes.js';
import cartRoutes from './routes/cart.routes.js';
import checkoutRoutes from './routes/checkout.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import adminRoutes from './routes/admin.routes.js';
import healthRoutes from './routes/health.routes.js';
import paymentMethodRoutes from './routes/paymentMethod.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import categoryRoutes from './routes/category.routes.js';
import { errorHandler } from './middleware/error.middleware.js';
import { globalRateLimiter } from './middleware/rateLimit.middleware.js';
import { createSecurityHeaders } from './middleware/security.middleware.js';
import { requestId } from './middleware/requestId.middleware.js';
import { logRoutes } from './utils/routeLogger.js';
import morgan from 'morgan';
import { validateEnv } from './utils/envValidator.js';
import { setupGracefulShutdown } from './utils/gracefulShutdown.js';

dotenv.config();
validateEnv();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Behind Render (and the Vercel `/api` rewrite) the client IP is forwarded in
// `X-Forwarded-For`. Trust the configured number of hops so `req.ip` — and
// therefore rate limiting — keys on the real client instead of the proxy.
// Production defaults to the single Render hop; set TRUST_PROXY explicitly
// when the deployment adds more proxies.
const trustProxyHops = Number(
  process.env.TRUST_PROXY || (process.env.NODE_ENV === 'production' ? 1 : 0)
);
if (trustProxyHops > 0) {
  app.set('trust proxy', trustProxyHops);
}

// Middleware
app.use(requestId);
app.disable('x-powered-by');
app.use(createSecurityHeaders());
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(cookieParser());

// Rate limiting runs before the body parsers so rejected requests are cheap.
// CORS/cookie parsing stay above it so 429 responses keep their headers.
app.use('/api', globalRateLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint (Root)
app.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Backend is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/restaurant', restaurantRoutes);
app.use('/api/restaurants', restaurantsRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment-methods', paymentMethodRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/categories', categoryRoutes);

// Unknown API routes must return the standard JSON envelope. Without this,
// Express falls back to an HTML 404, which clients parsing JSON report as a
// generic server error. Non-API paths stay untouched for the Vercel SPA rewrite.
app.use('/api', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Not found',
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start accepting requests only after the database and checkout indexes are ready.
void connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    logRoutes(app);
  });

  setupGracefulShutdown(server);
});
