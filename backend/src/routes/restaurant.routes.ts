import { Router } from 'express';
import {
  addRestaurant,
  updateRestaurantById,
  deleteRestaurantById,
  fetchMyRestaurant,
  updateMyRestaurant,
  fetchMyRestaurantEarnings,
  fetchMyRestaurantOrders,
  acceptRestaurantOrder,
  rejectRestaurantOrder,
  updateRestaurantOrderStatus,
} from '../controllers/restaurant.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  restaurantCreateSchema,
  restaurantUpdateSchema,
  orderStatusUpdateSchema,
  ownerOrderQuerySchema,
  rejectOrderSchema,
} from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// ─── Restaurant Owner Specific ──────────────────────────────
// Note: '/me' routes must come before '/:id' to avoid conflict

router.get('/me', authenticate, authorize('restaurantOwner'), fetchMyRestaurant);
router.put('/me', authenticate, authorize('restaurantOwner'), validate(restaurantUpdateSchema), updateMyRestaurant);
router.get('/earnings', authenticate, authorize('restaurantOwner'), fetchMyRestaurantEarnings);

// ─── Restaurant Orders ──────────────────────────────────────
// Also owner specific, but under '/orders'

router.get('/orders', authenticate, authorize('restaurantOwner'), validate(ownerOrderQuerySchema), fetchMyRestaurantOrders);
router.put('/orders/:id/accept', authenticate, authorize('restaurantOwner'), acceptRestaurantOrder);
router.put('/orders/:id/reject', authenticate, authorize('restaurantOwner'), validate(rejectOrderSchema), rejectRestaurantOrder);
router.put('/orders/:id/status', authenticate, authorize('restaurantOwner'), validate(orderStatusUpdateSchema), updateRestaurantOrderStatus);

// ─── General Restaurant CRUD ────────────────────────────────

router.post('/', authenticate, authorize('restaurantOwner'), validate(restaurantCreateSchema), addRestaurant);
router.put('/:id', authenticate, authorize('admin'), validate(restaurantUpdateSchema), updateRestaurantById);
router.delete('/:id', authenticate, authorize('admin'), deleteRestaurantById);

export default router;
