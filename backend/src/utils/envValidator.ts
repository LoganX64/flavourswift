import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const REQUIRED_ENV_VARS = [
  'MongoDB_URL',
  'JWT_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'PORT',
];

/**
 * Optional pricing variables are validated when present. Their safe defaults
 * live in `utils/pricing.ts`; an explicit but invalid value is a configuration
 * error rather than something to silently ignore.
 */
const OPTIONAL_NUMERIC_ENV_VARS: {
  key: string;
  min: number;
  max?: number;
}[] = [
  { key: 'DELIVERY_FEE_PER_RESTAURANT', min: 0 },
  { key: 'TAX_RATE', min: 0, max: 1 },
];

/**
 * Validates that all required environment variables are present.
 * Throws an error and exits the process if any are missing.
 */
export const validateEnv = () => {
  const missingVars = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL) {
    missingVars.push('FRONTEND_URL');
  }

  if (missingVars.length > 0) {
    console.error('❌ CRITICAL ERROR: Missing required environment variables:');
    missingVars.forEach((v) => console.error(`   - ${v}`));
    console.error('\nPlease check your .env file and try again.');
    process.exit(1);
  }

  const invalidVars = OPTIONAL_NUMERIC_ENV_VARS.filter(({ key, min, max }) => {
    const raw = process.env[key];
    if (raw === undefined || raw.trim() === '') return false;

    const value = Number(raw);
    if (!Number.isFinite(value) || value < min) return true;
    return typeof max === 'number' && value > max;
  });

  if (invalidVars.length > 0) {
    console.error('❌ CRITICAL ERROR: Invalid environment variables:');
    invalidVars.forEach(({ key, min, max }) =>
      console.error(
        `   - ${key} must be a number${max === undefined ? ` >= ${min}` : ` between ${min} and ${max}`}`
      )
    );
    console.error('\nPlease check your .env file and try again.');
    process.exit(1);
  }

  const trustProxy = process.env.TRUST_PROXY;
  if (trustProxy !== undefined && trustProxy.trim() !== '') {
    const hops = Number(trustProxy);
    if (!Number.isInteger(hops) || hops < 0) {
      console.error('❌ CRITICAL ERROR: Invalid environment variables:');
      console.error('   - TRUST_PROXY must be a non-negative integer (trusted proxy hops)');
      console.error('\nPlease check your .env file and try again.');
      process.exit(1);
    }
  }

  // CORS: production must use explicit HTTPS origins. The runtime policy is
  // fail-closed, so an unparseable value would silently reject every browser
  // request; treat it as a startup configuration error instead.
  const frontendOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV === 'production') {
    if (frontendOrigins.length === 0) {
      console.error('❌ CRITICAL ERROR: FRONTEND_URL must contain at least one HTTPS origin.');
      console.error('\nPlease check your .env file and try again.');
      process.exit(1);
    }

    const invalidOrigins = frontendOrigins.filter((origin) => {
      try {
        const url = new URL(origin);
        return (
          url.protocol !== 'https:' ||
          Boolean(url.username) ||
          Boolean(url.password) ||
          url.pathname !== '/' ||
          Boolean(url.search) ||
          Boolean(url.hash)
        );
      } catch {
        return true;
      }
    });

    if (invalidOrigins.length > 0) {
      console.error(
        '❌ CRITICAL ERROR: FRONTEND_URL must be a comma-separated list of HTTPS origins with no path, query, or credentials:'
      );
      invalidOrigins.forEach((origin) => console.error(`   - ${origin}`));
      console.error('\nPlease check your .env file and try again.');
      process.exit(1);
    }
  }

  const corsPatterns = (process.env.CORS_ORIGIN_PATTERNS ?? '')
    .split(',')
    .map((pattern) => pattern.trim())
    .filter(Boolean);

  const invalidPatterns = corsPatterns.filter((pattern) => {
    try {
      new RegExp(pattern);
      return false;
    } catch {
      return true;
    }
  });

  if (invalidPatterns.length > 0) {
    console.error('❌ CRITICAL ERROR: Invalid CORS_ORIGIN_PATTERNS:');
    invalidPatterns.forEach((pattern) => console.error(`   - ${pattern}`));
    console.error('\nEach value must be a valid JavaScript regular expression.');
    process.exit(1);
  }

  if (process.env.ENABLE_DEMO_PAYMENTS === 'true' && !process.env.MOCK_WEBHOOK_SECRET) {
    console.warn(
      '⚠️  ENABLE_DEMO_PAYMENTS is true but MOCK_WEBHOOK_SECRET is not set. Webhook calls will be rejected.'
    );
  }

  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ENABLE_DEV_PASSWORD_RESET === 'true'
  ) {
    console.warn(
      '⚠️  ENABLE_DEV_PASSWORD_RESET is ignored in production. Password reset stays disabled until email delivery is configured.'
    );
  }

  console.log('✅ Environment variables validated.');
};
