const configuredApiUrl = import.meta.env.VITE_API_URL;

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL must be configured for production builds.');
}

// Production traffic is routed through Vercel's same-origin API rewrite so
// HTTP-only cookies remain first-party. VITE_API_URL is consumed by vercel.mjs
// as the upstream Render API URL.
export const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : configuredApiUrl || 'http://localhost:5000/api';
export const CLOUDINARY_URL = import.meta.env.VITE_CLOUDINARY_URL || '';

/**
 * Custom AppError for API requests.
 */
export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Standard fetch wrapper that ensures credentials are included for HTTP-only cookies
 * and standardizes error handling.
 */
export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  // Default options including credentials for secure cookies
  const config: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    // CRITICAL: Must be include to send HTTP-only JWT cookies automatically
    credentials: 'include',
  };

  // If body is FormData (e.g. for image uploads), we must not set Content-Type to application/json
  // Let the browser automatically set the multipart/form-data boundary
  if (options.body instanceof FormData) {
    if (config.headers) {
      const headers = config.headers as Record<string, string>;
      delete headers['Content-Type'];
    }
  }

  try {
    const response = await fetch(url, config);

    // Some endpoints might return 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    const data = await response.json() as {
      message?: string;
      error?: string;
      success?: boolean;
      data?: unknown;
      errors?: unknown[];
    };

    if (!response.ok) {
      // Backend now returns `message` as the primary error field
      let errorMessage = data.message || data.error || 'An unexpected error occurred';
      if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
        // Use per-field error messages for detailed validation feedback
        errorMessage = data.errors
          .map((e) => {
            if (typeof e === 'object' && e !== null && 'message' in e) {
              return String(e.message);
            }
            return String(e);
          })
          .join(', ');
      }
      throw new ApiError(errorMessage, response.status, data);
    }

    // The backend standardizes responses as { success: true, data: T }
    // Or sometimes just returns the data. We'll return the data payload if wrapped.
    if (data && data.success !== undefined && data.data !== undefined) {
      return data.data as T;
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Network errors or JSON parsing errors
    throw new ApiError(
      error instanceof Error ? error.message : 'Network error occurred',
      500
    );
  }
}
