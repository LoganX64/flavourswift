import { Router } from 'express';
import { fetchCart, addToCart, updateCart, removeFromCart, clearMyCart } from '../controllers/cart.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { cartItemSchema, cartRemoveSchema, cartUpdateSchema } from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// All cart routes require an authenticated customer.
router.use(authenticate, authorize('customer'));

router.get('/', fetchCart);
router.post('/add', validate(cartItemSchema), addToCart);
router.put('/update', validate(cartUpdateSchema), updateCart);
router.delete('/remove', validate(cartRemoveSchema), removeFromCart);
router.delete('/clear', clearMyCart);

export default router;
