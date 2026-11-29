import type { CookieOptions, Response } from 'express';

/**
 * Name of the HTTP-only cookie that carries the session JWT.
 */
export const AUTH_COOKIE_NAME = 'token';

/**
 * Attributes shared by the set and clear operations. `clearCookie` matches the
 * cookie by name, domain, and path, so both paths must use the same options or
 * a future change could leave the cookie in place. Security attributes are
 * repeated on deletion so the emitted `Set-Cookie` is never weakened.
 */
const baseCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
});

/**
 * Cookie options for an issued session. `expiresAt` is derived from the signed
 * JWT's `exp` claim so the cookie and the token always expire together, even
 * when `JWT_EXPIRES_IN` is not the default.
 */
export const getAuthCookieOptions = (expiresAt?: Date): CookieOptions => ({
  ...baseCookieOptions(),
  ...(expiresAt ? { expires: expiresAt } : {}),
});

export const setAuthCookie = (
  res: Response,
  token: string,
  expiresAt: Date
): void => {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(expiresAt));
};

export const clearAuthCookie = (res: Response): void => {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
};
