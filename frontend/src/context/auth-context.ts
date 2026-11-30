import { createContext } from "react";
import type {
  LoginCredentials,
  RegisterCredentials,
  RestaurantOwnerOnboardingPayload,
  User,
} from "../api/auth.api";

type UserRole = "customer" | "restaurantOwner" | "admin";

export interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    credentials: LoginCredentials,
    expectedRole?: UserRole,
  ) => Promise<User>;
  registerCustomer: (data: Omit<RegisterCredentials, "role">) => Promise<User>;
  registerRestaurant: (
    ownerData: Omit<RegisterCredentials, "role">,
    restaurantData: RestaurantOwnerOnboardingPayload["restaurant"],
  ) => Promise<void>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string }) => Promise<void>;
  uploadProfileImage: (file: File) => Promise<void>;
  updatePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);
