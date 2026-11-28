const SIDEBAR_COOKIE_NAME = 'sidebar_state';

/**
 * Reads the persisted sidebar state written by `SidebarProvider` and returns
 * it as the provider's initial open value. Falls back when the cookie is
 * missing or cookies are unavailable.
 */
export function getSidebarDefaultOpen(fallback = true): boolean {
  if (typeof document === 'undefined') return fallback;

  const prefix = `${SIDEBAR_COOKIE_NAME}=`;
  const entry = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(prefix));

  if (!entry) return fallback;

  return entry.slice(prefix.length) === 'true';
}
