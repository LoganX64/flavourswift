import { apiClient } from './apiClient';

/**
 * The session probe uses a shorter timeout than the general default so a cold
 * backend start leaves room for the single retry in `AuthContext.checkSession`.
 */
const SESSION_PROBE_TIMEOUT_MS = 20_000;

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'customer' | 'restaurantOwner' | 'admin';
  phone?: string;
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  role?: 'customer' | 'restaurantOwner' | 'admin';
  phone?: string;
}

export interface RestaurantOwnerOnboardingPayload {
  owner: Omit<RegisterCredentials, 'role'>;
  restaurant: {
    name: string;
    description?: string;
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
    cuisines?: string[];
  };
}

export interface RestaurantOwnerOnboardingResult {
  user: User;
  restaurant: {
    _id: string;
    name: string;
    isApproved: boolean;
    isActive: boolean;
  };
  /** True when an existing owner account was completed instead of created. */
  resumed: boolean;
}

export const authApi = {
  /**
   * Log in user and receive JWT via HTTP-only cookie.
   */
  login: async (credentials: LoginCredentials): Promise<{ user: User }> => {
    return apiClient<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  /**
   * Register a new user account.
   */
  register: async (data: RegisterCredentials): Promise<User> => {
    return apiClient<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Create a restaurant owner account and its restaurant in one atomic request.
   * Does not sign the owner in; the caller redirects to the partner login.
   */
  registerRestaurant: async (
    payload: RestaurantOwnerOnboardingPayload,
  ): Promise<RestaurantOwnerOnboardingResult> => {
    return apiClient<RestaurantOwnerOnboardingResult>(
      '/auth/register-restaurant',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  /**
   * Log out user (clears HTTP-only cookie on the backend).
   */
  logout: async (): Promise<{ message: string }> => {
    return apiClient<{ message: string }>('/auth/logout', {
      method: 'POST',
    });
  },

  /**
   * Fetch the current user from the HTTP-only cookie session.
   * Returns `null` for signed-out visitors instead of throwing a 401.
   */
  getMe: async (): Promise<User | null> => {
    return apiClient<User | null>('/auth/me', {
      method: 'GET',
      timeoutMs: SESSION_PROBE_TIMEOUT_MS,
    });
  },
};
