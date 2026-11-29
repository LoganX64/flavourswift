import { Router } from 'express';
import {
  fetchAllUsers,
  fetchUserById,
  updateUserById,
  deleteUserById,
  fetchMe,
  updateMe,
  uploadProfileImage,
} from '../controllers/user.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  adminUserDeleteSchema,
  adminUserQuerySchema,
  adminUserUpdateSchema,
  userUpdateSchema,
} from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { upload, validateImageUpload } from '../middleware/upload.middleware.js';

const router = Router();

// /me endpoints (current authenticated user)
router.get('/me', authenticate, fetchMe);
router.put('/me', authenticate, validate(userUpdateSchema), updateMe);
router.post(
  '/profile-image',
  authenticate,
  upload.single('image'),
  validateImageUpload,
  uploadProfileImage
);

// Admin/System endpoints
router.get('/', authenticate, authorize('admin'), validate(adminUserQuerySchema), fetchAllUsers);
router.get('/:id', authenticate, authorize('admin'), fetchUserById);
router.put('/:id', authenticate, authorize('admin'), validate(adminUserUpdateSchema), updateUserById);
router.delete('/:id', authenticate, authorize('admin'), validate(adminUserDeleteSchema), deleteUserById);

export default router;
