import { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_MINUTE = 60 * 1000;

const MESSAGES = {
  global: 'Too many requests. Please try again later.',
  auth: 'Too many authentication attempts. Please try again later.',
  webhook: 'Too many webhook requests. Please try again later.',
  catalog: 'Too many catalog requests. Please try again later.',
};

interface LimiterOptions {
  windowMs: number;
  limit: number;
  message: string;
  skipSuccessfulRequests?: boolean;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
}

/**
 * Builds a limiter that responds with the same JSON envelope as the rest of
 * the API (`{ success: false, message }`) and emits standard `RateLimit-*`
 * headers instead of the legacy `X-RateLimit-*` ones.
 */
const createLimiter = ({
  windowMs,
  limit,
  message,
  skipSuccessfulRequests,
  keyGenerator,
  skip,
}: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: skipSuccessfulRequests ?? false,
    keyGenerator,
    skip,
    handler: (_req, res) => {
      res.status(429).json({ success: false, message });
    },
  });

/**
 * Broad per-IP limit for every API route. Health probes are skipped so the
 * platform's readiness checks never consume a client's quota.
 */
export const globalRateLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 300,
  message: MESSAGES.global,
  skip: (req) =>
    req.method === 'OPTIONS' ||
    req.path === '/health' ||
    req.path === '/health/' ||
    req.path === '/health/ready' ||
    req.path === '/health/ready/',
});

/**
 * Strict per-IP limit for account-creation and password-reset endpoints.
 * Login has its own IP + email pair below so successful sign-ins are not
 * penalised.
 */
export const authIpRateLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: MESSAGES.auth,
});

/**
 * Login attempts are limited per IP and per normalised email address. The two
 * limiters are chained so distributed credential stuffing against a single
 * account is throttled even when it originates from many IPs.
 */
export const loginIpRateLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: MESSAGES.auth,
  skipSuccessfulRequests: true,
});

const normalizedEmailKey = (req: Request): string => {
  const email = req.body?.email;
  if (typeof email === 'string' && email.trim() !== '') {
    return `email:${email.trim().toLowerCase()}`;
  }

  return `ip:${ipKeyGenerator(req.ip ?? '')}`;
};

export const loginEmailRateLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: MESSAGES.auth,
  skipSuccessfulRequests: true,
  keyGenerator: normalizedEmailKey,
});

/**
 * Forgot-password requests are limited per normalised email in addition to the
 * per-IP limit, so an attacker cannot probe account existence or spam a
 * victim's inbox from many IPs. Unlike login, every request counts: the
 * endpoint always answers `200`, so `skipSuccessfulRequests` must stay off.
 */
export const forgotPasswordEmailRateLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: MESSAGES.auth,
  keyGenerator: normalizedEmailKey,
});

/** Mock payment webhook: 30 requests per minute per IP. */
export const webhookRateLimiter = createLimiter({
  windowMs: ONE_MINUTE,
  limit: 30,
  message: MESSAGES.webhook,
});

/** Public catalog/search reads: 60 requests per minute per IP. */
export const catalogRateLimiter = createLimiter({
  windowMs: ONE_MINUTE,
  limit: 60,
  message: MESSAGES.catalog,
});
