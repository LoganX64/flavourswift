import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../../src/models/User.js';
import { Restaurant } from '../../src/models/Restaurant.js';
import { MenuItem } from '../../src/models/MenuItem.js';
import { Category } from '../../src/models/Category.js';
import { Order } from '../../src/models/Order.js';
import { Payment } from '../../src/models/Payment.js';
import { Address } from '../../src/models/Address.js';
import { Cart } from '../../src/models/Cart.js';

/** Plain-text password used by every factory-created account. */
export const TEST_PASSWORD = 'Password1!';

let sequence = 0;
const nextSequence = () => {
  sequence += 1;
  return sequence;
};

const uniqueEmail = () =>
  `test-${Date.now()}-${nextSequence()}@example.com`;

type Role = 'customer' | 'restaurantOwner' | 'admin';

interface TestUserInput {
  name?: string;
  email?: string;
  role?: Role;
  /** Plain-text password. Defaults to `TEST_PASSWORD`. */
  password?: string;
  isActive?: boolean;
  phone?: string;
}

export const createTestUser = async (input: TestUserInput = {}) => {
  const password = await bcrypt.hash(input.password ?? TEST_PASSWORD, 4);

  return User.create({
    name: input.name ?? `Test User ${nextSequence()}`,
    email: input.email ?? uniqueEmail(),
    password,
    role: input.role ?? 'customer',
    isActive: input.isActive ?? true,
    phone: input.phone ?? '1234567890',
  });
};

interface TestRestaurantInput {
  name?: string;
  city?: string;
  pincode?: string;
  cuisines?: string[];
  isApproved?: boolean;
  isActive?: boolean;
  rating?: number;
  deliveryFee?: number;
  estimatedDeliveryTime?: number;
  /** Explicit creation time so `newest` sorting is deterministic. */
  createdAt?: Date;
}

export const createTestRestaurant = async (
  ownerId: mongoose.Types.ObjectId | string,
  input: TestRestaurantInput = {}
) => {
  return Restaurant.create({
    ownerId,
    name: input.name ?? `Test Restaurant ${nextSequence()}`,
    addressLine: '1 Test Street',
    city: input.city ?? 'Testville',
    state: 'TS',
    pincode: input.pincode ?? '123456',
    cuisines: input.cuisines ?? ['Test'],
    isApproved: input.isApproved ?? true,
    isActive: input.isActive ?? true,
    rating: input.rating ?? 4.2,
    deliveryFee: input.deliveryFee ?? 2.99,
    estimatedDeliveryTime: input.estimatedDeliveryTime ?? 30,
    ...(input.createdAt ? { createdAt: input.createdAt } : {}),
  });
};

interface TestMenuItemInput {
  name?: string;
  price?: number;
  image?: string;
  isAvailable?: boolean;
  isDeleted?: boolean;
}

export const createTestMenuItem = async (
  restaurantId: mongoose.Types.ObjectId | string,
  input: TestMenuItemInput = {}
) => {
  return MenuItem.create({
    restaurantId,
    name: input.name ?? `Test Item ${nextSequence()}`,
    description: 'A test menu item',
    price: input.price ?? 9.99,
    ...(input.image ? { image: input.image } : {}),
    category: 'Test',
    isVeg: true,
    tags: [],
    isAvailable: input.isAvailable ?? true,
    isDeleted: input.isDeleted ?? false,
  });
};

export const createTestCategory = async (
  restaurantId: mongoose.Types.ObjectId | string,
  name = `Category ${nextSequence()}`
) => {
  return Category.create({ restaurantId, name, isActive: true });
};

type OrderStatus =
  | 'created'
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

interface TestOrderInput {
  status?: OrderStatus;
  paymentId?: mongoose.Types.ObjectId | string;
  totalAmount?: number;
  /** Explicit creation time so newest-first pagination is deterministic. */
  createdAt?: Date;
}

export const createTestOrder = async (
  userId: mongoose.Types.ObjectId | string,
  restaurantId: mongoose.Types.ObjectId | string,
  input: TestOrderInput = {}
) => {
  return Order.create({
    userId,
    restaurantId,
    ...(input.paymentId ? { paymentId: input.paymentId } : {}),
    items: [
      {
        menuItemId: new mongoose.Types.ObjectId(),
        name: 'Test Item',
        priceAtOrder: 9.99,
        quantity: 1,
      },
    ],
    subtotal: 9.99,
    deliveryFee: 2.99,
    taxAmount: 0.5,
    totalAmount: input.totalAmount ?? 13.48,
    status: input.status ?? 'created',
    addressSnapshot: {
      addressLine: '1 Test Street',
      city: 'Testville',
      pincode: '123456',
    },
    ...(input.createdAt ? { createdAt: input.createdAt } : {}),
  });
};

interface TestPaymentInput {
  amount?: number;
  status?: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  finalizationState?: 'NONE' | 'APPLYING' | 'COMPLETE';
  method?: string;
}

export const createTestPayment = async (
  userId: mongoose.Types.ObjectId | string,
  orderIds: Array<mongoose.Types.ObjectId | string>,
  input: TestPaymentInput = {}
) => {
  return Payment.create({
    userId,
    orderIds,
    amount: input.amount ?? 13.48,
    status: input.status ?? 'PENDING',
    finalizationState: input.finalizationState ?? 'NONE',
    method: input.method ?? 'MOCK',
  });
};

interface TestAddressInput {
  label?: 'home' | 'work' | 'other';
  addressLine?: string;
  city?: string;
  state?: string;
  pincode?: string;
  isDefault?: boolean;
  isActive?: boolean;
}

export const createTestAddress = async (
  userId: mongoose.Types.ObjectId | string,
  input: TestAddressInput = {}
) => {
  return Address.create({
    userId,
    label: input.label ?? 'home',
    addressLine: input.addressLine ?? '1 Test Street',
    city: input.city ?? 'Testville',
    state: input.state ?? 'TS',
    pincode: input.pincode ?? '123456',
    isDefault: input.isDefault ?? true,
    isActive: input.isActive ?? true,
  });
};

interface TestCartItemInput {
  menuItemId: mongoose.Types.ObjectId | string;
  restaurantId: mongoose.Types.ObjectId | string;
  name: string;
  /** Deliberately wrong prices are useful for proving checkout recalculates. */
  price: number;
  quantity: number;
}

export const createTestCart = async (
  userId: mongoose.Types.ObjectId | string,
  items: TestCartItemInput[]
) => {
  return Cart.create({
    userId,
    items: items.map((item) => ({
      menuItemId: new mongoose.Types.ObjectId(String(item.menuItemId)),
      restaurantId: new mongoose.Types.ObjectId(String(item.restaurantId)),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
  });
};
