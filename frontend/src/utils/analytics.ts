import { track, type BeforeSendEvent } from '@vercel/analytics';

/** Values Vercel accepts for a custom event property. */
type AnalyticsPropertyValue = string | number | boolean | null;

/** Funnel events the UI is allowed to send. */
export const ANALYTICS_EVENTS = {
  addToCart: 'add_to_cart',
  checkoutStarted: 'checkout_started',
  purchase: 'purchase',
  paymentFailed: 'payment_failed',
} as const;

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

/** Any non-empty value opts this browser out of Web Analytics and Speed Insights. */
const ANALYTICS_OPT_OUT_KEY = 'va-disable';
const MAX_PROPERTY_LENGTH = 255;

/**
 * Keys that can identify a person or contain free text. Vercel Analytics is
 * anonymous and cookieless, so it must never become a PII channel.
 */
const SENSITIVE_PROPERTY_KEY =
  /(email|phone|name|address|token|password|secret|search|query)/i;

const DYNAMIC_ROUTE_TEMPLATES: ReadonlyArray<readonly [RegExp, string]> = [
  [
    /^\/restaurant\/reset-password\/[^/]+$/,
    '/restaurant/reset-password/:token',
  ],
  [/^\/reset-password\/[^/]+$/, '/reset-password/:token'],
];

/** Static `/restaurant/*` pages that must not collapse to `/restaurant/:id`. */
const RESERVED_RESTAURANT_SEGMENTS = new Set([
  'login',
  'register',
  'forgot-password',
  'reset-password',
  'dashboard',
]);

function pathnameOf(rawUrl: string): string {
  try {
    return new URL(rawUrl, 'https://localhost').pathname;
  } catch {
    return rawUrl;
  }
}

/**
 * Collapses dynamic URL segments to their route template so ids and tokens
 * never reach Vercel. Routes can also declare an explicit `id` and the
 * pageview hook prefers that; this is the fallback for everything else.
 */
export function toRouteTemplate(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';

  for (const [pattern, template] of DYNAMIC_ROUTE_TEMPLATES) {
    if (pattern.test(path)) return template;
  }

  const restaurantMatch = /^\/restaurant\/([^/]+)$/.exec(path);
  if (
    restaurantMatch &&
    !RESERVED_RESTAURANT_SEGMENTS.has(restaurantMatch[1])
  ) {
    return '/restaurant/:id';
  }

  return path;
}

/** True when the visitor has disabled analytics for this browser. */
export function isAnalyticsOptedOut(): boolean {
  try {
    return (
      typeof localStorage !== 'undefined' &&
      Boolean(localStorage.getItem(ANALYTICS_OPT_OUT_KEY))
    );
  } catch {
    return false;
  }
}

/**
 * Removes the query string and hash and collapses dynamic path segments.
 * Search text, pincodes, payment ids and reset tokens are therefore never
 * reported.
 */
export function redactAnalyticsUrl(rawUrl: string): string {
  try {
    const fallbackOrigin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://localhost';
    const url = new URL(rawUrl, fallbackOrigin);
    url.pathname = toRouteTemplate(url.pathname);
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/** Web Analytics `beforeSend`: opt-out and URL redaction for every event. */
export function analyticsBeforeSend(
  event: BeforeSendEvent
): BeforeSendEvent | null {
  if (isAnalyticsOptedOut()) return null;
  return { ...event, url: redactAnalyticsUrl(event.url) };
}

interface SpeedInsightsEvent {
  type: 'vital';
  url: string;
  route?: string;
}

/** Speed Insights `beforeSend`: same opt-out and URL redaction contract. */
export function speedInsightsBeforeSend(
  event: SpeedInsightsEvent
): SpeedInsightsEvent | null {
  if (isAnalyticsOptedOut()) return null;
  return {
    ...event,
    url: redactAnalyticsUrl(event.url),
    route: toRouteTemplate(event.route ?? pathnameOf(event.url)),
  };
}

function isSafeProperty(value: unknown): value is AnalyticsPropertyValue {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

/**
 * Single seam for Vercel custom events. Import `track` only here so event
 * names, PII filtering, value limits and the opt-out stay consistent.
 *
 * Never pass emails, names, phone numbers, addresses, tokens, or raw search
 * text. Keep property names stable so the dashboard can group them.
 */
export function trackEvent(
  name: AnalyticsEventName,
  properties: Record<string, AnalyticsPropertyValue | undefined> = {}
): void {
  if (typeof window === 'undefined' || isAnalyticsOptedOut()) return;

  const safeProperties: Record<string, AnalyticsPropertyValue> = {};

  for (const [key, value] of Object.entries(properties)) {
    if (!isSafeProperty(value) || SENSITIVE_PROPERTY_KEY.test(key)) continue;

    safeProperties[key] =
      typeof value === 'string' && value.length > MAX_PROPERTY_LENGTH
        ? value.slice(0, MAX_PROPERTY_LENGTH)
        : value;
  }

  if (Object.keys(safeProperties).length === 0) {
    track(name);
    return;
  }

  track(name, safeProperties);
}
