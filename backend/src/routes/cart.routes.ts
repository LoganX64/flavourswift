import { Router } from 'express';
import {
  fetchCart,
  addToCart,
  updateCart,
  removeFromCart,
  clearMyCart,
  quoteCart,
  mergeCart,
} from '../controllers/cart.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  cartGuestItemsSchema,
  cartItemSchema,
  cartRemoveSchema,
  cartUpdateSchema,
} from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// Public: guests can price a locally stored cart without an account.
router.post('/quote', validate(cartGuestItemsSchema), quoteCart);

// All remaining cart routes require an authenticated customer.
router.use(authenticate, authorize('customer'));

router.get('/', fetchCart);
router.post('/merge', validate(cartGuestItemsSchema), mergeCart);
router.post('/add', validate(cartItemSchema), addToCart);
router.put('/update', validate(cartUpdateSchema), updateCart);
router.delete('/remove', validate(cartRemoveSchema), removeFromCart);
router.delete('/clear', clearMyCart);

export default router;
