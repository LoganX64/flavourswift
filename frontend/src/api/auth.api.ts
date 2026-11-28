import { apiClient } from './apiClient';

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
    });
  },
};
