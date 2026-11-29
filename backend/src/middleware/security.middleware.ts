import helmet from 'helmet';

/**
 * Builds the security-header middleware for the JSON API.
 *
 * The React frontend is deployed separately (Vercel), so the Content-Security
 * Policy is owned by the edge and deliberately left off here. HSTS is asserted
 * only in production because local development runs over plain HTTP. The
 * remaining helmet defaults (`nosniff`, frameguard, referrer policy, COOP/CORP)
 * stay enabled.
 */
export const createSecurityHeaders = () =>
  helmet({
    contentSecurityPolicy: false,
    hsts:
      process.env.NODE_ENV === 'production'
        ? { maxAge: 15552000, includeSubDomains: true }
        : false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });
