import { Router } from 'express';
import {
  cancelOrder,
  checkout,
  fetchCustomerOrders,
  fetchOrderById,
} from '../controllers/order.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  customerOrderQuerySchema,
  orderFromCartSchema,
  orderIdParamSchema,
} from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// All order routes require an authenticated customer
router.use(authenticate, authorize('customer'));

router.post('/', validate(orderFromCartSchema), checkout);
router.get('/', validate(customerOrderQuerySchema), fetchCustomerOrders);
router.get('/:id', validate(orderIdParamSchema), fetchOrderById);
router.put('/:id/cancel', validate(orderIdParamSchema), cancelOrder);

export default router;
