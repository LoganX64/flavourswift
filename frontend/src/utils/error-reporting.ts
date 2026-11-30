export interface ClientErrorReport {
  /** The error thrown while rendering. */
  error: unknown;
  /** Where the boundary lives, for example `app-root` or the route path. */
  scope: string;
  /** Signed-in user id only. Never pass an email, name, or token. */
  userId?: string | null;
  /** React component stack from `componentDidCatch`, when available. */
  componentStack?: string | null;
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * Single integration point for client-side error reporting.
 *
 * The demo has no error service configured, so this writes one structured
 * `console.error` entry. Replace the body with a Sentry (or similar) adapter
 * when one is added; callers and boundaries do not need to change.
 *
 * Never include form values, emails, cookies, tokens, request bodies, or other
 * PII in a report. The route and the opaque user id are safe correlators.
 */
export function reportClientError({
  error,
  scope,
  userId,
  componentStack,
}: ClientErrorReport): void {
  const normalized = toError(error);
  const route =
    typeof window !== 'undefined' ? window.location.pathname : undefined;

  console.error('[ui-error]', {
    name: normalized.name,
    message: normalized.message,
    stack: normalized.stack,
    route,
    scope,
    userId: userId ?? undefined,
    componentStack: componentStack ?? undefined,
  });
}
