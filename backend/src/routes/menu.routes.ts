import { Router } from 'express';
import {
  addMenuItem,
  fetchAllMenuItems,
  fetchMyMenuItems,
  fetchMenuItemById,
  updateMenuItemById,
  deleteMenuItemById,
} from '../controllers/menu.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { menuCreateSchema, menuUpdateSchema, publicMenuQuerySchema } from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// Menu routes
// protected owner route (must come before '/:id')
router.get('/me', authenticate, authorize('restaurantOwner'), fetchMyMenuItems);

// public routes
router.get('/', validate(publicMenuQuerySchema), fetchAllMenuItems);
router.get('/:id', fetchMenuItemById);

// protected routes
router.post('/', authenticate, authorize('restaurantOwner'), upload.single('image'), validate(menuCreateSchema), addMenuItem);
router.put('/:id', authenticate, authorize('restaurantOwner'), upload.single('image'), validate(menuUpdateSchema), updateMenuItemById);
router.delete('/:id', authenticate, authorize('restaurantOwner'), deleteMenuItemById);

export default router;
