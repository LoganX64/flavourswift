import { Router } from 'express';
import { login, register, logout, getMe, forgotPassword, resetPassword, updatePassword } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginSchema, userRegistrationSchema, forgotPasswordSchema, resetPasswordSchema, updatePasswordSchema } from '../utils/validation.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/register', validate(userRegistrationSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', authenticate, logout);
router.get('/me', optionalAuthenticate, getMe);

// Password Reset
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password/:token', validate(resetPasswordSchema), resetPassword);
router.put('/update-password', authenticate, validate(updatePasswordSchema), updatePassword);

export default router;
