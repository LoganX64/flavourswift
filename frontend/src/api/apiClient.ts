const configuredApiUrl = import.meta.env.VITE_API_URL;

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL must be configured for production builds.');
}

// Production traffic is routed through the /api/* route in vercel.mjs so
// HTTP-only cookies remain first-party. In Vercel, VITE_API_URL is the Render
// origin and the route appends /api; locally it is the full development base.
export const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : configuredApiUrl || 'http://localhost:3000/api';
export const CLOUDINARY_URL = import.meta.env.VITE_CLOUDINARY_URL || '';

/**
 * Default request timeout. Bounds a hung connection so the UI cannot spin
 * forever; callers that need a longer window (or none) can override it.
 * Pass `timeoutMs: 0` to disable the timeout for a specific request.
 */
const DEFAULT_TIMEOUT_MS = 30_000;
const BODY_SNIPPET_LIMIT = 160;

/** What failed: the server replied with an error, transport failed, timeout, or the body was not JSON. */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'parse';

export interface ApiRequestOptions extends RequestInit {
  /** Override the request timeout in milliseconds. Set to 0 to disable it. */
  timeoutMs?: number;
}

interface ApiErrorOptions {
  kind?: ApiErrorKind;
  requestId?: string;
}

/**
 * Custom AppError for API requests.
 */
export class ApiError extends Error {
  /** HTTP status when one exists; `0` for network failures and timeouts. */
  status: number;
  data: unknown;
  /** Classifies the failure so callers can distinguish transport from HTTP errors. */
  kind: ApiErrorKind;
  /** Correlation id sent as `X-Request-Id` and echoed by the backend. */
  requestId?: string;

  constructor(
    message: string,
    status: number,
    data?: unknown,
    options: ApiErrorOptions = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.kind = options.kind ?? 'http';
    this.requestId = options.requestId;
  }
}

interface ApiErrorEnvelope {
  message?: unknown;
  error?: unknown;
  success?: unknown;
  data?: unknown;
  errors?: unknown;
}

type JsonResult = { ok: true; value: unknown } | { ok: false };

function parseJson(text: string): JsonResult {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function summarizeBody(body: string): string {
  return body.replace(/\s+/g, ' ').trim().slice(0, BODY_SNIPPET_LIMIT);
}

function looksLikeMarkup(snippet: string): boolean {
  return /^<(!doctype|html|head|body|pre|title|div|p)\b/i.test(snippet);
}

function statusMessage(response: Response): string {
  const statusText = response.statusText ? ` ${response.statusText}` : '';
  return `Request failed with status ${response.status}${statusText}`;
}

function extractErrorMessage(
  data: Record<string, unknown>,
  response: Response
): string {
  const envelope = data as ApiErrorEnvelope;
  let message =
    (typeof envelope.message === 'string' && envelope.message) ||
    (typeof envelope.error === 'string' && envelope.error) ||
    statusMessage(response);

  if (Array.isArray(envelope.errors) && envelope.errors.length > 0) {
    // Use per-field error messages for detailed validation feedback
    message = envelope.errors
      .map((entry) => {
        if (isRecord(entry) && 'message' in entry) {
          return String(entry.message);
        }
        return String(entry);
      })
      .join(', ');
  }

  return message;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/**
 * Standard fetch wrapper that ensures credentials are included for HTTP-only cookies
 * and standardizes error handling.
 *
 * Reads the body as text before attempting JSON.parse so non-JSON responses
 * (proxy HTML error pages, gateway errors) keep their real HTTP status instead
 * of collapsing to a generic `500`.
 */
export async function apiClient<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: externalSignal,
    headers: requestedHeaders,
    ...requestInit
  } = options;

  const headers = new Headers(requestedHeaders);
  const requestId = headers.get('X-Request-Id') ?? createRequestId();
  headers.set('X-Request-Id', requestId);

  // If body is FormData (e.g. for image uploads), we must not set Content-Type
  // to application/json. Let the browser set the multipart/form-data boundary.
  if (options.body instanceof FormData) {
    headers.delete('Content-Type');
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  let timedOut = false;

  const handleExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, {
        once: true,
      });
    }
  }

  const timeoutId =
    timeoutMs > 0
      ? window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : undefined;

  try {
    const response = await fetch(url, {
      ...requestInit,
      headers,
      // CRITICAL: Must be include to send HTTP-only JWT cookies automatically
      credentials: 'include',
      signal: controller.signal,
    });

    // Some endpoints might return 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    const text = await response.text();
    const parsed = parseJson(text);

    if (!response.ok) {
      if (parsed.ok && isRecord(parsed.value)) {
        const data = parsed.value;
        throw new ApiError(
          extractErrorMessage(data, response),
          response.status,
          data,
          { kind: 'http', requestId }
        );
      }

      // Non-JSON error body (for example a proxy or gateway HTML page).
      const snippet = summarizeBody(text);
      const message =
        snippet && !looksLikeMarkup(snippet)
          ? `${statusMessage(response)}: ${snippet}`
          : statusMessage(response);

      throw new ApiError(
        message,
        response.status,
        { bodySnippet: snippet },
        { kind: 'http', requestId }
      );
    }

    // Empty successful body: treat like the existing 204 behaviour.
    if (text.trim() === '') {
      return {} as T;
    }

    if (!parsed.ok) {
      const snippet = summarizeBody(text);
      throw new ApiError(
        'The server returned an unexpected response. Please try again.',
        response.status,
        { bodySnippet: snippet },
        { kind: 'parse', requestId }
      );
    }

    const data = parsed.value;

    // The backend standardizes responses as { success: true, data: T }
    // Or sometimes just returns the data. Return the payload if wrapped.
    if (
      isRecord(data) &&
      data.success !== undefined &&
      data.data !== undefined
    ) {
      return data.data as T;
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError(
        `The request timed out after ${Math.round(timeoutMs / 1000)} seconds. Please try again.`,
        0,
        undefined,
        { kind: 'timeout', requestId }
      );
    }

    // Preserve caller-initiated aborts so cancellation works as expected.
    if (isAbortError(error)) {
      throw error;
    }

    // Network failure: no HTTP response was received.
    throw new ApiError(
      'Unable to reach the server. Please check your connection and try again.',
      0,
      undefined,
      { kind: 'network', requestId }
    );
  } finally {
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
    }
    externalSignal?.removeEventListener('abort', handleExternalAbort);
  }
}
