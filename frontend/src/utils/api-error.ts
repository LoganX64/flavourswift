import { ApiError } from '@/api/apiClient';

/**
 * Normalises API errors for UI feedback and handles expired sessions.
 * `apiClient` throws `ApiError` directly, so Axios-style `error.response`
 * access never works.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      const isLoginPage = window.location.pathname.includes('/login');
      if (!isLoginPage) {
        const path = window.location.pathname;
        const isAdminArea = path.startsWith('/admin');
        const isOwnerArea =
          path.startsWith('/restaurant/dashboard') ||
          path.startsWith('/restaurant/register') ||
          path.startsWith('/restaurant/forgot-password') ||
          path.startsWith('/restaurant/reset-password');
        const loginPath = isAdminArea
          ? '/admin/login'
          : isOwnerArea
            ? '/restaurant/login'
            : '/login';
        window.location.assign(loginPath);
        return 'Your session expired. Please sign in again.';
      }
      return error.message || 'Please sign in to continue.';
    }

    if (error.status === 403) {
      return 'Unauthorized action';
    }

    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
