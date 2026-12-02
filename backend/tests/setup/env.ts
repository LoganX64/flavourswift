/**
 * Test environment. Setup files run before the test module is imported, so
 * these values are in place before any module reads `process.env` at load time
 * (for example the demo-limit constants).
 *
 * `dotenv` is never allowed to override these because dotenv does not overwrite
 * variables that are already set.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_KEY = 'test-jwt-key-for-regression-tests';
process.env.JWT_EXPIRES_IN = '1h';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.TRUST_PROXY = '1';
process.env.ENABLE_DEMO_PAYMENTS = 'true';
process.env.MOCK_WEBHOOK_SECRET = 'test-mock-webhook-secret';
// Password reset is disabled by default; tests opt in explicitly to exercise
// the development reset flow (M-3).
process.env.ENABLE_DEV_PASSWORD_RESET = 'true';
process.env.PORT = '0';

// Pin the money math so pricing assertions never depend on a developer's .env.
process.env.TAX_RATE = '0.05';
process.env.DELIVERY_FEE_PER_RESTAURANT = '2.99';

// Dummy Cloudinary credentials: image helpers must never reach the network in
// tests, and these values keep module-level config happy.
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

// Raise the demo caps so fixtures are never rejected by a production-sized cap.
process.env.DEMO_MAX_CUSTOMERS = '1000';
process.env.DEMO_MAX_RESTAURANTS = '1000';
process.env.DEMO_MAX_CATEGORIES_PER_RESTAURANT = '1000';
process.env.DEMO_MAX_MENU_ITEMS_PER_RESTAURANT = '1000';
process.env.DEMO_MAX_ORDERS_PER_CUSTOMER = '1000';
process.env.DEMO_MAX_OWNERS = '1000';
process.env.DEMO_MAX_ADDRESSES_PER_USER = '1000';
process.env.DEMO_MAX_PAYMENT_METHODS_PER_USER = '1000';
process.env.DEMO_MAX_NOTIFICATIONS_PER_USER = '1000';
