import { Router } from 'express';
import {
  fetchAdminRestaurants,
  fetchAdminOrders,
  fetchAdminStats,
  approveAdminRestaurant,
  rejectAdminRestaurant,
  deactivateAdminRestaurant,
} from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  adminOrderQuerySchema,
  adminRestaurantQuerySchema,
  adminStatsQuerySchema,
} from '../utils/validation.js';

const router = Router();

// Apply auth middleware to all admin routes
router.use(authenticate, authorize('admin'));

router.get(
  '/restaurants',
  validate(adminRestaurantQuerySchema),
  fetchAdminRestaurants
);
router.post('/restaurants/:id/approve', approveAdminRestaurant);
router.post('/restaurants/:id/reject', rejectAdminRestaurant);
router.put('/restaurants/:id/deactivate', deactivateAdminRestaurant);

router.get('/orders', validate(adminOrderQuerySchema), fetchAdminOrders);
router.get('/stats', validate(adminStatsQuerySchema), fetchAdminStats);

export default router;
