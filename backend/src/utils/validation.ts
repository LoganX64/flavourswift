import { z } from 'zod';

// ─── User Schemas ────────────────────────────────────────────

export const userRegistrationSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Name is required'),
    email: z.string().email('Invalid email address').trim().toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    role: z.enum(['customer', 'restaurantOwner']).default('customer'),
    profileImage: z.string().url('Invalid URL for profile image').optional(),
    phone: z
      .string()
      .regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10-15 digits, optionally starting with +')
      .optional(),
    isActive: z.boolean().default(true),
  }),
});

/**
 * Self-service profile update. Role and account status are deliberately absent:
 * privilege changes are admin-only and go through `adminUserRoleUpdateSchema`
 * or `adminUserUpdateSchema`, both of which require the acting admin's own
 * password.
 */
export const userUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Name cannot be empty').optional(),
    phone: z
      .string()
      .regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10-15 digits, optionally starting with +')
      .optional(),
  }),
});

/**
 * Admin update of another user's profile/status. `role` is intentionally not
 * accepted here — granting or revoking admin requires
 * `PUT /admin/users/:id/role`. `currentPassword` (the acting admin's own
 * password) is required whenever `isActive` is present; the conditional rule is
 * enforced in the service so the validation schema stays strict.
 */
export const adminUserUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Name cannot be empty').optional(),
    phone: z
      .string()
      .regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10-15 digits, optionally starting with +')
      .optional(),
    isActive: z.boolean().optional(),
    currentPassword: z.string().min(1, 'Current password is required').optional(),
  }),
});

/**
 * Privilege change. Requires the acting admin to re-authenticate with their own
 * password so a stolen admin session alone cannot mint another admin.
 */
export const adminUserRoleUpdateSchema = z.object({
  body: z.object({
    role: z.enum(['customer', 'restaurantOwner', 'admin']),
    currentPassword: z
      .string({ message: 'Current password is required' })
      .min(1, 'Current password is required'),
  }),
});

/**
 * Soft delete accepts an optional re-authentication body. Deactivating an admin
 * requires the acting admin's password; the body is optional so plain user
 * deactivation stays a single request.
 */
export const adminUserDeleteSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required').optional(),
    })
    .optional(),
});

// ─── Auth Schemas ────────────────────────────────────────────

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address').trim().toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address').trim().toLowerCase(),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  }),
});

// ─── Address Schemas ─────────────────────────────────────────

export const addressCreateSchema = z.object({
  body: z.object({
    label: z.enum(['home', 'work', 'other'], {
      message: 'Label must be home, work, or other',
    }),
    addressLine: z.string().trim().min(1, 'Address line is required'),
    city: z.string().trim().min(1, 'City is required'),
    state: z.string().trim().min(1, 'State is required'),
    pincode: z.string().trim().min(1, 'Pincode is required'),
    isDefault: z.boolean().default(false),
  }),
});

export const addressUpdateSchema = z.object({
  body: z.object({
    label: z.enum(['home', 'work', 'other']).optional(),
    addressLine: z.string().trim().min(1, 'Address line cannot be empty').optional(),
    city: z.string().trim().min(1, 'City cannot be empty').optional(),
    state: z.string().trim().min(1, 'State cannot be empty').optional(),
    pincode: z.string().trim().min(1, 'Pincode cannot be empty').optional(),
    isDefault: z.boolean().optional(),
  }),
});

// ─── Category Schemas ────────────────────────────────────────

export const categoryCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Category name is required'),
    description: z.string().trim().optional(),
  }),
});

export const categoryUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Category name cannot be empty').optional(),
    description: z.string().trim().optional(),
    isActive: z.boolean().optional(),
  }),
});

// ─── Restaurant Schemas ──────────────────────────────────────

const cuisineListSchema = z
  .array(z.string().trim().min(1, 'Cuisine cannot be empty').max(40, 'Cuisine is too long'))
  .max(10, 'A maximum of 10 cuisines is allowed')
  .transform((values) => {
    const seen = new Set<string>();
    return values.filter((value) => {
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  });

const optionalHttpUrlSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .url('Invalid image URL')
    .refine((value) => /^https?:\/\//i.test(value), 'Image URL must start with http:// or https://')
    .optional()
);

const deliveryFeeSchema = z.coerce
  .number()
  .min(0, 'Delivery fee cannot be negative')
  .transform((value) => Math.round(value * 100) / 100);

const deliveryTimeSchema = z.coerce
  .number()
  .int('Delivery time must be a whole number of minutes')
  .min(1, 'Delivery time must be at least 1 minute')
  .max(240, 'Delivery time cannot exceed 240 minutes');

export const restaurantCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Restaurant name is required'),
    description: z.string().trim().optional(),
    addressLine: z.string().trim().min(1, 'Address line is required'),
    city: z.string().trim().min(1, 'City is required'),
    state: z.string().trim().min(1, 'State is required'),
    pincode: z.string().trim().min(1, 'Pincode is required'),
    cuisines: cuisineListSchema.default([]),
    imageUrl: optionalHttpUrlSchema,
    deliveryFee: deliveryFeeSchema.default(2.99),
    estimatedDeliveryTime: deliveryTimeSchema.default(30),
    isActive: z.boolean().default(true),
  }),
});

/**
 * Atomic restaurant-owner onboarding. The owner account and restaurant
 * are created in one request, so a failure cannot leave an account without its
 * restaurant. The role is set by the service, never by the client.
 */
export const restaurantOwnerRegistrationSchema = z.object({
  body: z.object({
    owner: userRegistrationSchema.shape.body
      .omit({ role: true, isActive: true, profileImage: true })
      .strict(),
    restaurant: restaurantCreateSchema.shape.body.strict(),
  }),
});

export const restaurantUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Restaurant name cannot be empty').optional(),
    description: z.string().trim().optional(),
    addressLine: z.string().trim().min(1, 'Address line cannot be empty').optional(),
    city: z.string().trim().min(1, 'City cannot be empty').optional(),
    state: z.string().trim().min(1, 'State cannot be empty').optional(),
    pincode: z.string().trim().min(1, 'Pincode cannot be empty').optional(),
    cuisines: cuisineListSchema.optional(),
    imageUrl: optionalHttpUrlSchema,
    deliveryFee: deliveryFeeSchema.optional(),
    estimatedDeliveryTime: deliveryTimeSchema.optional(),
    isActive: z.boolean().optional(),
  }),
});

// ─── Order Schemas ───────────────────────────────────────────

export const orderStatusUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['preparing', 'out_for_delivery', 'delivered']),
  }),
});

export const rejectOrderSchema = z.object({
  body: z.object({
    reason: z.string().trim().min(1, 'Rejection reason is required').max(200, 'Rejection reason is too long'),
    note: z.string().trim().max(500, 'Rejection note is too long').optional(),
  }),
});

// ─── Menu Schemas ────────────────────────────────────────────

/**
 * FormData sends booleans as strings ("true"/"false").
 * z.coerce.boolean() treats the non-empty string "false" as true, so we
 * parse the accepted string values explicitly.
 */
const formDataBoolean = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

/**
 * Tags arrive as a JSON array string (menu editor) or as repeated form
 * fields. Both forms are normalised to a trimmed, deduplicated array.
 */
const formDataTags = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return [];
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        return [trimmed];
      }
    }

    return [trimmed];
  },
  z
    .array(z.string().trim().min(1, 'Tag cannot be empty').max(24, 'Tag is too long'))
    .max(5, 'A maximum of 5 tags is allowed')
    .transform((values) => {
      const seen = new Set<string>();
      return values.filter((value) => {
        const key = value.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    })
);

export const menuCreateSchema = z.object({
  body: z.object({
    restaurantId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid restaurant ID').optional(),
    name: z.string().trim().min(1, 'Menu item name is required'),
    description: z.string().trim().optional(),
    price: z.coerce.number().min(0, 'Price must be a positive number'),
    category: z.string().trim().min(1, 'Category is required'),
    isVeg: formDataBoolean.default(false),
    tags: formDataTags,
    isAvailable: formDataBoolean.default(true),
    image: optionalHttpUrlSchema,
  }),
});

export const menuUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Menu item name cannot be empty').optional(),
    description: z.string().trim().optional(),
    price: z.coerce.number().min(0, 'Price must be a positive number').optional(),
    category: z.string().trim().min(1, 'Category cannot be empty').optional(),
    isVeg: formDataBoolean.optional(),
    tags: formDataTags.optional(),
    isAvailable: formDataBoolean.optional(),
    image: optionalHttpUrlSchema,
  }),
});
export const orderUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['created', 'placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'rejected', 'cancelled']),
  }),
});

export const orderCreateSchema = z.object({
  body: z.object({
    items: z.array(z.object({
      menuItemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid menu item ID'),
      restaurantId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid restaurant ID'),
      name: z.string().min(1, 'Item name is required'),
      priceAtOrder: z.number().min(0, 'Price must be positive'),
      quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    })).min(1, 'Order must have at least one item'),
    addressSnapshot: z.object({
      addressLine: z.string().min(1, 'Address line is required'),
      city: z.string().min(1, 'City is required'),
      pincode: z.string().min(1, 'Pincode is required'),
    }),
    totalAmount: z.number().min(0, 'Total amount must be positive'),
  }),
});
export const orderFromCartSchema = z.object({
  body: z.object({
    addressId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid address ID'),
    deliveryInstructions: z
      .string()
      .trim()
      .max(300, 'Delivery instructions cannot exceed 300 characters')
      .optional(),
  }),
});

// ─── Cart Schemas ────────────────────────────────────────────

export const cartItemSchema = z.object({
  body: z.object({
    menuItemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid menu item ID'),
    quantity: z
      .number()
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(99, 'Quantity cannot exceed 99'),
  }),
});

export const cartUpdateSchema = z.object({
  body: z.object({
    menuItemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid menu item ID'),
    quantity: z
      .number()
      .int('Quantity must be a whole number')
      .min(0, 'Quantity cannot be negative')
      .max(99, 'Quantity cannot exceed 99'),
  }),
});

export const cartRemoveSchema = z.object({
  body: z.object({
    menuItemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid menu item ID'),
  }),
});

const guestCartLineSchema = z.object({
  menuItemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid menu item ID'),
  quantity: z
    .number()
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(99, 'Quantity cannot exceed 99'),
});

export const cartGuestItemsSchema = z.object({
  body: z.object({
    items: z
      .array(guestCartLineSchema)
      .max(100, 'A guest cart can contain at most 100 lines'),
  }),
});

// ─── Auth — Update Password ───────────────────────────────────

const passwordStrengthSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const updatePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordStrengthSchema,
  }),
});

// ─── Payment Method Schemas ───────────────────────────────────

export const paymentMethodCreateSchema = z.object({
  body: z.object({
    provider: z.string().trim().min(1, 'Provider is required'),
    last4: z
      .string()
      .regex(/^\d{4}$/, 'last4 must be exactly 4 digits')
      .optional(),
    token: z.string().trim().min(1, 'Token/reference is required'),
    isDefault: z.boolean().optional(),
  }),
});

export const paymentMethodUpdateSchema = z.object({
  body: z.object({
    provider: z.string().trim().min(1, 'Provider cannot be empty').optional(),
    last4: z
      .string()
      .regex(/^\d{4}$/, 'last4 must be exactly 4 digits')
      .optional(),
    token: z.string().trim().min(1, 'Token cannot be empty').optional(),
    isDefault: z.boolean().optional(),
  }),
});

// ─── Admin Dashboard Schemas ──────────────────────────────────

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID');

/**
 * Query strings arrive as "true"/"false". z.coerce.boolean() would treat the
 * non-empty string "false" as true, so parse the accepted values explicitly.
 */
const queryBooleanSchema = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true');

const isoDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid ISO date');

const startOfDayDateSchema = isoDateSchema.transform((value) => {
  const date = new Date(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(0, 0, 0, 0);
  }
  return date;
});

const endOfDayDateSchema = isoDateSchema.transform((value) => {
  const date = new Date(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
});

const optionalSearchSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

const ADMIN_ORDER_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
  'delivered',
  'rejected',
  'cancelled',
] as const;

export const adminOrderQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(100, 'Limit cannot exceed 100')
        .default(20),
      status: z.enum(ADMIN_ORDER_STATUSES).optional(),
      restaurantId: objectIdSchema.optional(),
      search: optionalSearchSchema,
      from: startOfDayDateSchema.optional(),
      to: endOfDayDateSchema.optional(),
    })
    .strict()
    .refine((data) => !data.from || !data.to || data.from <= data.to, {
      message: 'from must be before or equal to to',
      path: ['from'],
    }),
});

export const CUSTOMER_ORDER_GROUPS = [
  'all',
  'active',
  'delivered',
  'closed',
  'past',
] as const;

export const customerOrderQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(50, 'Limit cannot exceed 50')
        .default(5),
      group: z.enum(CUSTOMER_ORDER_GROUPS).default('all'),
      search: optionalSearchSchema,
      restaurantId: objectIdSchema.optional(),
    })
    .strict(),
});

export const adminStatsQuerySchema = z.object({
  query: z
    .object({
      range: z.enum(['7d', '30d', '90d']).default('30d'),
    })
    .strict(),
});

export const adminRestaurantQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(100, 'Limit cannot exceed 100')
        .default(10),
      isApproved: queryBooleanSchema.optional(),
      isActive: queryBooleanSchema.optional(),
      search: optionalSearchSchema,
    })
    .strict(),
});

/**
 * Admin user list: paginated with server-side search and role/status filters.
 * The screen used to download every user and filter in the browser (M-11).
 */
export const adminUserQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(100, 'Limit cannot exceed 100')
        .default(10),
      search: optionalSearchSchema,
      role: z.enum(['customer', 'restaurantOwner', 'admin']).optional(),
      isActive: queryBooleanSchema.optional(),
    })
    .strict(),
});

const OWNER_ORDER_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
  'delivered',
  'rejected',
  'cancelled',
] as const;

export const OWNER_ORDER_GROUPS = ['all', 'live', 'history'] as const;

/**
 * Owner order list: paginated newest-first, scoped to the owner's restaurant.
 * `group` lets the live board and the history table request only their statuses
 * instead of downloading every order and filtering in the browser (M-11).
 */
export const ownerOrderQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(50, 'Limit cannot exceed 50')
        .default(20),
      group: z.enum(OWNER_ORDER_GROUPS).default('all'),
      status: z.enum(OWNER_ORDER_STATUSES).optional(),
      search: optionalSearchSchema,
    })
    .strict(),
});

const AUDIT_ACTIONS = [
  'restaurant.approve',
  'restaurant.reject',
  'restaurant.deactivate',
  'user.update',
  'user.role',
  'user.delete',
] as const;

export const adminAuditLogQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(100, 'Limit cannot exceed 100')
        .default(20),
      action: z.enum(AUDIT_ACTIONS).optional(),
      targetType: z.enum(['user', 'restaurant']).optional(),
      targetId: objectIdSchema.optional(),
      actorId: objectIdSchema.optional(),
      outcome: z.enum(['success', 'failure']).optional(),
      from: startOfDayDateSchema.optional(),
      to: endOfDayDateSchema.optional(),
    })
    .strict()
    .refine((data) => !data.from || !data.to || data.from <= data.to, {
      message: 'from must be before or equal to to',
      path: ['from'],
    }),
});

// ─── Notification Schemas ─────────────────────────────────────

export const notificationCreateSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Title is required'),
    message: z.string().trim().min(1, 'Message is required'),
    type: z.enum(['success', 'info', 'warning', 'promotion']).default('info'),
  }),
});

/**
 * Notifications are paginated newest-first. The 50-item ceiling keeps the
 * payload small even if a user has years of history.
 */
export const notificationQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1, 'Limit must be at least 1')
        .max(50, 'Limit cannot exceed 50')
        .default(20),
    })
    .strict(),
});

// ─── Public Catalog Schemas ───────────────────────────────────

const catalogPageSchema = z.coerce.number().int().min(1, 'Page must be at least 1').default(1);
const catalogLimitSchema = z.coerce
  .number()
  .int()
  .min(1, 'Limit must be at least 1')
  .max(50, 'Limit cannot exceed 50')
  .default(12);

const optionalCatalogSearchSchema = z
  .string()
  .trim()
  .max(100, 'Search cannot exceed 100 characters')
  .optional()
  .transform((value) => (value ? value : undefined));

const optionalCatalogStringSchema = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const publicRestaurantQuerySchema = z.object({
  query: z
    .object({
      pincode: optionalCatalogStringSchema(20),
      search: optionalCatalogSearchSchema,
      cuisine: optionalCatalogStringSchema(500),
      minRating: z.coerce.number().min(0, 'minRating cannot be negative').max(5, 'minRating cannot exceed 5').optional(),
      maxDeliveryFee: z.coerce.number().min(0, 'maxDeliveryFee cannot be negative').optional(),
      maxDeliveryTime: z.coerce.number().int().min(1, 'maxDeliveryTime must be at least 1').optional(),
      sort: z.enum(['rating', 'name', 'delivery_time', 'newest']).default('newest'),
      page: catalogPageSchema,
      limit: catalogLimitSchema,
    })
    .strict(),
});

export const publicRestaurantSearchQuerySchema = z.object({
  query: z
    .object({
      q: z.string().trim().min(1, 'Search query is required').max(100, 'Search cannot exceed 100 characters'),
    })
    .strict(),
});

export const publicRestaurantMenuQuerySchema = z.object({
  query: z
    .object({
      category: optionalCatalogStringSchema(40),
    })
    .strict(),
});

export const publicMenuQuerySchema = z.object({
  query: z
    .object({
      search: optionalCatalogSearchSchema,
      category: optionalCatalogStringSchema(40),
      restaurantId: objectIdSchema.optional(),
      isVeg: queryBooleanSchema.optional(),
      minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
      maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
      sort: z.enum(['price_asc', 'price_desc', 'name', 'newest']).default('newest'),
      page: catalogPageSchema,
      limit: catalogLimitSchema,
    })
    .strict()
    .refine((data) => data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice, {
      message: 'minPrice must be less than or equal to maxPrice',
      path: ['minPrice'],
    }),
});

// ─── Payment Schemas ─────────────────────────────────────────

export const paymentDemoConfirmSchema = z.object({
  body: z.object({
    outcome: z.enum(['SUCCESS', 'FAILED']),
  }),
});

export const paymentWebhookSchema = z.object({
  body: z.object({
    paymentId: objectIdSchema,
    status: z.enum(['SUCCESS', 'FAILED']),
  }),
});

export const paymentIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});
