import { Router } from 'express';
import {
  fetchCustomerRestaurants,
  fetchPublicRestaurant,
  fetchRestaurantMenu,
  searchRestaurantAndFoodItems
} from '../controllers/restaurant.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  publicRestaurantQuerySchema,
  publicRestaurantSearchQuerySchema,
  publicRestaurantMenuQuerySchema,
} from '../utils/validation.js';
import { catalogRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.use(catalogRateLimiter);

router.get('/', validate(publicRestaurantQuerySchema), fetchCustomerRestaurants);
router.get('/search', validate(publicRestaurantSearchQuerySchema), searchRestaurantAndFoodItems);
router.get('/:id', fetchPublicRestaurant);
router.get('/:id/menu', validate(publicRestaurantMenuQuerySchema), fetchRestaurantMenu);

export default router;
