import { Router } from 'express';
import {
  demoConfirm,
  fetchPayment,
  paymentWebhook,
} from '../controllers/payment.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  paymentDemoConfirmSchema,
  paymentIdParamSchema,
  paymentWebhookSchema,
} from '../utils/validation.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { webhookRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// Mock webhook is authenticated by its shared secret header instead of a session.
router.post('/webhook', webhookRateLimiter, validate(paymentWebhookSchema), paymentWebhook);

// Customer-owned payment status and demo confirmation.
router.get(
  '/:id',
  authenticate,
  authorize('customer'),
  validate(paymentIdParamSchema),
  fetchPayment
);
router.post(
  '/:id/demo-confirm',
  authenticate,
  authorize('customer'),
  validate(paymentIdParamSchema),
  validate(paymentDemoConfirmSchema),
  demoConfirm
);

export default router;
