import React, { useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./auth-context";
import { authApi } from "../api/auth.api";
import type {
  User,
  LoginCredentials,
  RegisterCredentials,
  RestaurantOwnerOnboardingPayload,
} from "../api/auth.api";
import {
  updateMyProfile,
  uploadMyProfileImage,
  updateMyPassword,
  forgotPassword as apiForgotPassword,
  resetPassword as apiResetPassword,
} from "../api/user.api";
import { mergeGuestCartIntoAccount } from "../utils/guest-cart";
import { ApiError } from "../api/apiClient";
import { SessionStatusBanner } from "../components/SessionStatusBanner";
import { toast } from "sonner";

type UserRole = "customer" | "restaurantOwner" | "admin";

/** A single delayed retry covers most Render cold-start blips. */
const SESSION_RETRY_DELAY_MS = 1_000;
const SESSION_PROBE_ERROR_MESSAGE =
  "We couldn't verify your session. Check your connection and try again.";

function waitForSessionRetry(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, SESSION_RETRY_DELAY_MS);
  });
}

/**
 * Only a definite `401` means the session is invalid. Everything else
 * (network failure, timeout, proxy 5xx, parse error) is ambiguous and must not
 * sign the user out.
 */
function isSignedOutError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function isTransientSessionError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return (
      error.kind === "network" ||
      error.kind === "timeout" ||
      error.status === 0 ||
      error.status >= 500
    );
  }

  // Unknown failures are treated as transient so a bug cannot silently log the
  // user out of a protected view.
  return true;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    setIsLoading(true);

    try {
      let sessionUser: User | null;

      try {
        sessionUser = await authApi.getMe();
      } catch (error) {
        if (!isTransientSessionError(error)) {
          throw error;
        }

        // One retry after a short backoff, so a cold backend start does not
        // immediately surface as a signed-out or broken session.
        await waitForSessionRetry();
        sessionUser = await authApi.getMe();
      }

      setUser(sessionUser);
      setSessionError(null);
    } catch (error) {
      if (isSignedOutError(error)) {
        setUser(null);
        setSessionError(null);
        return;
      }

      // Keep the last known user on ambiguous failures. The banner below offers
      // a manual retry instead of visually signing the user out.
      setSessionError(SESSION_PROBE_ERROR_MESSAGE);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void checkSession();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [checkSession]);

  const login = async (
    credentials: LoginCredentials,
    expectedRole?: UserRole,
  ) => {
    const { user: loggedInUser } = await authApi.login(credentials);

    if (expectedRole && loggedInUser.role !== expectedRole) {
      await authApi.logout().catch(() => undefined);
      setUser(null);
      throw new Error("Invalid credentials for this login portal.");
    }

    if (loggedInUser.role === "customer") {
      try {
        const mergedCart = await mergeGuestCartIntoAccount();

        if (mergedCart?.skippedItemIds?.length) {
          toast.info("Some guest cart items are no longer available", {
            description: "They were skipped while merging your cart.",
          });
        }
      } catch {
        toast.error("Could not merge your guest cart", {
          description: "Your guest items are still saved on this device.",
        });
      }
    }

    setUser(loggedInUser);
    setSessionError(null);
    return loggedInUser;
  };

  const registerCustomer = async (data: Omit<RegisterCredentials, "role">) => {
    const newUser = await authApi.register({ ...data, role: "customer" });
    return newUser;
  };

  const registerRestaurant = async (
    ownerData: Omit<RegisterCredentials, "role">,
    restaurantData: RestaurantOwnerOnboardingPayload["restaurant"],
  ) => {
    // One atomic request creates the owner account and its restaurant, so a
    // failure cannot leave an account without a restaurant.
    await authApi.registerRestaurant({
      owner: ownerData,
      restaurant: restaurantData,
    });
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Failed to logout cleanly from server");
    } finally {
      setUser(null);
      setSessionError(null);
    }
  };

  const updateProfile = async (data: { name?: string; phone?: string }) => {
    const updated = await updateMyProfile(data);
    setUser(updated);
  };

  const uploadProfileImage = async (file: File) => {
    const updated = await uploadMyProfileImage(file);
    setUser(updated);
  };

  const updatePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await updateMyPassword({ currentPassword, newPassword });
  };

  const forgotPassword = async (email: string) => {
    await apiForgotPassword(email);
  };

  const resetPassword = async (token: string, password: string) => {
    await apiResetPassword(token, password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        sessionError,
        login,
        registerCustomer,
        registerRestaurant,
        logout,
        checkSession,
        updateProfile,
        uploadProfileImage,
        updatePassword,
        forgotPassword,
        resetPassword,
      }}
    >
      <SessionStatusBanner />
      {children}
    </AuthContext.Provider>
  );
};
