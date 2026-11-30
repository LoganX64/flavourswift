import type { CorsOptions } from 'cors';
import { logger } from './logger.js';

/** Local Vite dev server used when FRONTEND_URL is unset outside production. */
const DEV_FALLBACK_ORIGIN = 'http://localhost:5173';

export interface CorsPolicy {
  /** Exact, normalised origins allowed to send credentialed browser requests. */
  origins: string[];
  /** Optional anchored patterns for preview/ephemeral origins. */
  patterns: RegExp[];
}

const parseList = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

/**
 * Normalises one origin to `scheme://host[:port]`. Returns `null` for values
 * that are not HTTP(S) origins (paths, query strings, credentials, junk), so a
 * typo can never widen the allowlist.
 */
export const normalizeOrigin = (value: string): string | null => {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    if (url.search || url.hash) return null;
    if (url.pathname !== '/' && url.pathname !== '') return null;
    return url.origin;
  } catch {
    return null;
  }
};

/**
 * Builds the CORS allowlist from configuration.
 *
 * `FRONTEND_URL` is a comma-separated list so an API can serve more than one
 * canonical frontend origin. Production has **no** localhost fallback: an empty
 * or invalid list rejects every cross-origin browser request (fail closed).
 * `CORS_ORIGIN_PATTERNS` accepts comma-separated regular expressions for
 * explicitly supported preview domains; patterns are matched against the
 * normalised origin, never used as a wildcard with credentials.
 */
export const buildCorsPolicy = (): CorsPolicy => {
  const origins: string[] = [];

  for (const raw of parseList(process.env.FRONTEND_URL)) {
    const origin = normalizeOrigin(raw);
    if (!origin) {
      logger.warn('cors.invalid_origin_ignored', { origin: raw });
      continue;
    }
    if (!origins.includes(origin)) origins.push(origin);
  }

  if (origins.length === 0 && process.env.NODE_ENV !== 'production') {
    origins.push(DEV_FALLBACK_ORIGIN);
  }

  const patterns: RegExp[] = [];
  for (const raw of parseList(process.env.CORS_ORIGIN_PATTERNS)) {
    try {
      // Anchor every pattern to the full origin. Without this, a pattern such as
      // `https://preview-.*\.vercel\.app` would also match
      // `https://preview-x.vercel.app.evil.com`.
      patterns.push(new RegExp(`^(?:${raw})$`));
    } catch (error) {
      logger.warn('cors.invalid_pattern_ignored', { pattern: raw, error });
    }
  }

  return { origins, patterns };
};

/**
 * CORS options shared by the API. Rejected origins are logged at warn level
 * and receive no CORS headers, which keeps misconfiguration diagnosable
 * without reflecting arbitrary origins.
 */
export const buildCorsOptions = (policy: CorsPolicy = buildCorsPolicy()): CorsOptions => {
  const allowedOrigins = new Set(policy.origins);

  const isAllowed = (origin: string): boolean => {
    const normalized = normalizeOrigin(origin);
    if (!normalized) return false;
    if (allowedOrigins.has(normalized)) return true;
    return policy.patterns.some((pattern) => pattern.test(normalized));
  };

  return {
    origin(origin, callback) {
      // Non-browser requests (server-to-server, curl) do not send an Origin.
      if (!origin) return callback(null, true);

      if (isAllowed(origin)) return callback(null, true);

      logger.warn('cors.origin_rejected', { origin });
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  };
};
