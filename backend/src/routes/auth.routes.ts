import { Router } from 'express';
import {
  login,
  register,
  registerRestaurant,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  updatePassword,
} from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  loginSchema,
  userRegistrationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updatePasswordSchema,
  restaurantOwnerRegistrationSchema,
} from '../utils/validation.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';
import {
  authIpRateLimiter,
  forgotPasswordEmailRateLimiter,
  loginEmailRateLimiter,
  loginIpRateLimiter,
} from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/register', authIpRateLimiter, validate(userRegistrationSchema), register);
router.post(
  '/register-restaurant',
  authIpRateLimiter,
  validate(restaurantOwnerRegistrationSchema),
  registerRestaurant
);
router.post('/login', loginIpRateLimiter, loginEmailRateLimiter, validate(loginSchema), login);
router.post('/logout', optionalAuthenticate, logout);
router.get('/me', optionalAuthenticate, getMe);

// Password Reset
router.post(
  '/forgot-password',
  authIpRateLimiter,
  forgotPasswordEmailRateLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
);
router.post('/reset-password/:token', authIpRateLimiter, validate(resetPasswordSchema), resetPassword);
router.put('/update-password', authenticate, validate(updatePasswordSchema), updatePassword);

export default router;
