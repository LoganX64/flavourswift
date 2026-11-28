import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Restaurant } from '../models/Restaurant.js';
import { Category } from '../models/Category.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Notification } from '../models/Notification.js';
import { Address } from '../models/Address.js';
import { PaymentMethod } from '../models/PaymentMethod.js';
import { Cart } from '../models/Cart.js';
import { roundCurrency } from '../utils/catalog.js';
import { calculateOrderTotals } from '../utils/pricing.js';
import { DEMO_LIMITS } from '../utils/demo-limits.js';

/**
 * Idempotent demo dataset.
 *
 * Default run: pure upsert, nothing is deleted.
 * `--reset`: deletes only demo-scoped records first, then inserts fresh data.
 *
 * Image URLs are Pexels CDN links curated for this demo and validated to
 * return HTTP 200 with an image content type. Keep the frontend demo account
 * constants (`frontend/src/utils/demo-accounts.ts`) in sync with this file.
 */

const BCRYPT_ROUNDS = 10;

const DEMO_EMAILS = {
  customer: 'demo.customer@flavorswift.test',
  owner: 'demo.owner@flavorswift.test',
  admin: 'demo.admin@flavorswift.test',
  bella: 'demo.owner.bella@flavorswift.test',
  burger: 'demo.owner.burger@flavorswift.test',
} as const;

const DEMO_OWNER_EMAILS: string[] = [
  DEMO_EMAILS.owner,
  DEMO_EMAILS.bella,
  DEMO_EMAILS.burger,
];

const DEMO_USER_EMAILS: string[] = [
  DEMO_EMAILS.customer,
  DEMO_EMAILS.owner,
  DEMO_EMAILS.admin,
  DEMO_EMAILS.bella,
  DEMO_EMAILS.burger,
];

const imageUrl = (photoId: number): string =>
  `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=800`;

/** Deterministic 24-character hex ObjectId for records without a natural key. */
const fixedId = (prefix: string, value: number): mongoose.Types.ObjectId =>
  new mongoose.Types.ObjectId(
    `${prefix}${value.toString(16).padStart(24 - prefix.length, '0')}`
  );

const ORDER_IDS = Array.from({ length: 15 }, (_, index) =>
  fixedId('d0de', index + 1)
);
const PAYMENT_IDS = Array.from({ length: 13 }, (_, index) =>
  fixedId('d0df', index + 1)
);
const NOTIFICATION_IDS = Array.from({ length: 10 }, (_, index) =>
  fixedId('d0e0', index + 1)
);

type Role = 'customer' | 'restaurantOwner' | 'admin';
type OrderStatus =
  | 'created'
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected'
  | 'cancelled';
type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
type NotificationType = 'success' | 'info' | 'warning' | 'promotion';
type RestaurantKey = 'spice' | 'bella' | 'burger';

interface UserSeed {
  email: string;
  password: string;
  name: string;
  role: Role;
  phone?: string;
}

interface MenuItemSeed {
  name: string;
  price: number;
  description: string;
  category: string;
  isVeg: boolean;
  tags: string[];
  photoId: number;
}

interface RestaurantSeed {
  key: RestaurantKey;
  ownerEmail: string;
  name: string;
  description: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  cuisines: string[];
  photoId: number;
  deliveryFee: number;
  estimatedDeliveryTime: number;
  rating: number;
  categories: { name: string; description: string }[];
  menu: MenuItemSeed[];
}

const USER_SEEDS: UserSeed[] = [
  {
    email: DEMO_EMAILS.customer,
    password: 'DemoCustomer123!',
    name: 'Demo Customer',
    role: 'customer',
    phone: '+91 98100 12345',
  },
  {
    email: DEMO_EMAILS.owner,
    password: 'DemoOwner123!',
    name: 'Arjun Mehta',
    role: 'restaurantOwner',
    phone: '+91 98100 22001',
  },
  {
    email: DEMO_EMAILS.admin,
    password:
      process.env.NODE_ENV === 'production'
        ? process.env.DEMO_ADMIN_PASSWORD || ''
        : 'DemoAdmin123!',
    name: 'Demo Admin',
    role: 'admin',
  },
  {
    email: DEMO_EMAILS.bella,
    password: 'DemoOwnerBella123!',
    name: 'Marco Rossi',
    role: 'restaurantOwner',
    phone: '+91 98100 22002',
  },
  {
    email: DEMO_EMAILS.burger,
    password: 'DemoOwnerBurger123!',
    name: 'Dana Brooks',
    role: 'restaurantOwner',
    phone: '+91 98100 22003',
  },
];

const RESTAURANT_SEEDS: RestaurantSeed[] = [
  {
    key: 'spice',
    ownerEmail: DEMO_EMAILS.owner,
    name: 'Spice Route',
    description:
      'North Indian comfort food, tandoori starters and slow-cooked curries from a Connaught Place kitchen.',
    addressLine: '12 Connaught Place',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    cuisines: ['Indian', 'North Indian', 'Mughlai'],
    photoId: 31071253,
    deliveryFee: 2.99,
    estimatedDeliveryTime: 30,
    rating: 4.6,
    categories: [
      { name: 'Starters', description: 'Small plates and street-food favourites' },
      { name: 'Curries', description: 'Slow-simmered curries and rich gravies' },
      { name: 'Biryani', description: 'Fragrant layered rice dishes' },
      { name: 'Desserts', description: 'Traditional Indian sweets' },
    ],
    menu: [
      {
        name: 'Paneer Tikka',
        price: 8.99,
        description:
          'Char-grilled cottage cheese cubes marinated in yoghurt and aromatic spices.',
        category: 'Starters',
        isVeg: true,
        tags: ['Tandoori', 'Vegetarian', 'Starter'],
        photoId: 8414639,
      },
      {
        name: 'Samosa Chaat',
        price: 5.49,
        description:
          'Crispy potato samosas topped with chickpeas, yoghurt and tamarind chutney.',
        category: 'Starters',
        isVeg: true,
        tags: ['Street Food', 'Vegetarian', 'Crispy'],
        photoId: 5031949,
      },
      {
        name: 'Butter Chicken',
        price: 12.99,
        description: 'Tender chicken in a velvety tomato and butter gravy.',
        category: 'Curries',
        isVeg: false,
        tags: ['Signature', 'Creamy', 'North Indian'],
        photoId: 9609844,
      },
      {
        name: 'Paneer Makhani',
        price: 10.99,
        description:
          'Cottage cheese simmered in a rich tomato, cashew and butter sauce.',
        category: 'Curries',
        isVeg: true,
        tags: ['Vegetarian', 'Creamy', 'Mild'],
        photoId: 12737805,
      },
      {
        name: 'Hyderabadi Chicken Biryani',
        price: 13.49,
        description:
          'Fragrant basmati rice layered with spiced chicken and saffron.',
        category: 'Biryani',
        isVeg: false,
        tags: ['Bestseller', 'Spicy', 'Dum Cooked'],
        photoId: 4224304,
      },
      {
        name: 'Vegetable Biryani',
        price: 11.49,
        description:
          'Basmati rice cooked with seasonal vegetables, herbs and whole spices.',
        category: 'Biryani',
        isVeg: true,
        tags: ['Vegetarian', 'Fragrant', 'Mild'],
        photoId: 9738983,
      },
      {
        name: 'Gulab Jamun',
        price: 4.99,
        description: 'Warm milk dumplings soaked in cardamom sugar syrup.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Sweet', 'Indian Classic'],
        photoId: 7406887,
      },
      {
        name: 'Kesar Rasmalai',
        price: 5.49,
        description:
          'Soft paneer discs in saffron milk topped with pistachios.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Sweet', 'Chilled', 'Saffron'],
        photoId: 36236282,
      },
    ],
  },
  {
    key: 'bella',
    ownerEmail: DEMO_EMAILS.bella,
    name: 'Bella Napoli',
    description:
      'Neapolitan pizza, fresh pasta and Italian dolci baked fresh every day.',
    addressLine: '18 Connaught Place',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    cuisines: ['Italian', 'Pizza', 'Pasta'],
    photoId: 941861,
    deliveryFee: 3.49,
    estimatedDeliveryTime: 35,
    rating: 4.4,
    categories: [
      { name: 'Antipasti', description: 'Italian starters to share' },
      { name: 'Pizza', description: 'Hand-stretched wood-fired pizzas' },
      { name: 'Pasta', description: 'Fresh pasta classics' },
      { name: 'Desserts', description: 'Dolci to finish' },
    ],
    menu: [
      {
        name: 'Bruschetta al Pomodoro',
        price: 6.99,
        description:
          'Toasted sourdough with vine tomatoes, garlic and basil.',
        category: 'Antipasti',
        isVeg: true,
        tags: ['Vegetarian', 'Classic', 'Toasted'],
        photoId: 2532006,
      },
      {
        name: 'Caprese Salad',
        price: 8.49,
        description:
          'Buffalo mozzarella, tomatoes and basil with extra virgin olive oil.',
        category: 'Antipasti',
        isVeg: true,
        tags: ['Fresh', 'Vegetarian', 'Gluten Free'],
        photoId: 5639959,
      },
      {
        name: 'Margherita Pizza',
        price: 11.99,
        description:
          'San Marzano tomato, fior di latte and fresh basil on a thin crust.',
        category: 'Pizza',
        isVeg: true,
        tags: ['Vegetarian', 'Classic', 'Wood Fired'],
        photoId: 8176833,
      },
      {
        name: 'Pepperoni Pizza',
        price: 13.99,
        description: 'Spicy pepperoni, mozzarella and oregano on a crisp base.',
        category: 'Pizza',
        isVeg: false,
        tags: ['Bestseller', 'Spicy', 'Wood Fired'],
        photoId: 30948829,
      },
      {
        name: 'Spaghetti Carbonara',
        price: 12.49,
        description:
          'Spaghetti tossed with pancetta, egg yolk and pecorino romano.',
        category: 'Pasta',
        isVeg: false,
        tags: ['Roman Classic', 'Creamy'],
        photoId: 546945,
      },
      {
        name: 'Penne Arrabbiata',
        price: 10.99,
        description: 'Penne in a fiery garlic and chilli tomato sauce.',
        category: 'Pasta',
        isVeg: true,
        tags: ['Vegetarian', 'Spicy'],
        photoId: 39853054,
      },
      {
        name: 'Tiramisu',
        price: 6.49,
        description:
          'Espresso-soaked ladyfingers layered with mascarpone cream.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Italian Classic', 'Coffee'],
        photoId: 10169991,
      },
      {
        name: 'Panna Cotta',
        price: 5.99,
        description: 'Silky vanilla panna cotta with a berry compote.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Chilled', 'Vegetarian', 'Gluten Free'],
        photoId: 40037724,
      },
    ],
  },
  {
    key: 'burger',
    ownerEmail: DEMO_EMAILS.burger,
    name: 'Burger Barn',
    description:
      'Smash burgers, loaded sides and thick hand-spun shakes in a retro diner setting.',
    addressLine: '24 Connaught Place',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    cuisines: ['American', 'Burgers', 'Fast Food'],
    photoId: 6188600,
    deliveryFee: 2.49,
    estimatedDeliveryTime: 25,
    rating: 4.2,
    categories: [
      { name: 'Burgers', description: 'Stacked patties and toasted buns' },
      { name: 'Sides', description: 'Crispy accompaniments' },
      { name: 'Shakes', description: 'Thick hand-spun milkshakes' },
      { name: 'Desserts', description: 'Sweet endings' },
    ],
    menu: [
      {
        name: 'Classic Cheeseburger',
        price: 9.99,
        description:
          'Beef patty, cheddar, pickles and house sauce in a toasted bun.',
        category: 'Burgers',
        isVeg: false,
        tags: ['Bestseller', 'Classic'],
        photoId: 11220676,
      },
      {
        name: 'Bacon BBQ Burger',
        price: 11.49,
        description:
          'Smoked bacon, barbecue sauce, cheddar and crispy onions.',
        category: 'Burgers',
        isVeg: false,
        tags: ['Smoky', 'Loaded'],
        photoId: 3826320,
      },
      {
        name: 'French Fries',
        price: 3.99,
        description: 'Golden skin-on fries seasoned with sea salt.',
        category: 'Sides',
        isVeg: true,
        tags: ['Crispy', 'Vegetarian'],
        photoId: 5779487,
      },
      {
        name: 'Onion Rings',
        price: 4.49,
        description: 'Beer-battered onion rings with a smoky dip.',
        category: 'Sides',
        isVeg: true,
        tags: ['Crispy', 'Vegetarian'],
        photoId: 8880734,
      },
      {
        name: 'Chocolate Milkshake',
        price: 5.99,
        description: 'Thick chocolate milkshake topped with whipped cream.',
        category: 'Shakes',
        isVeg: true,
        tags: ['Sweet', 'Chocolate'],
        photoId: 17942953,
      },
      {
        name: 'Vanilla Milkshake',
        price: 5.49,
        description:
          'Classic vanilla bean milkshake blended with soft-serve ice cream.',
        category: 'Shakes',
        isVeg: true,
        tags: ['Sweet', 'Classic'],
        photoId: 28525197,
      },
      {
        name: 'Apple Pie',
        price: 4.99,
        description: 'Warm cinnamon apple pie with a buttery lattice crust.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Warm', 'Sweet'],
        photoId: 4340676,
      },
      {
        name: 'Fudge Brownie',
        price: 5.49,
        description:
          'Rich chocolate brownie served warm with a fudgy centre.',
        category: 'Desserts',
        isVeg: true,
        tags: ['Chocolate', 'Warm'],
        photoId: 15033468,
      },
    ],
  },
];

interface DemoOrderItem {
  restaurant: RestaurantKey;
  name: string;
  quantity: number;
}

interface DemoOrderDefinition {
  id: mongoose.Types.ObjectId;
  restaurant: RestaurantKey;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  items: DemoOrderItem[];
  deliveryInstructions?: string;
  rejectionReason?: string;
  rejectionNote?: string;
}

interface DemoPaymentDefinition {
  id: mongoose.Types.ObjectId;
  orderIndexes: number[];
  status: PaymentStatus;
}

interface DemoNotificationDefinition {
  id: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: Date;
}

const now = new Date();
const daysAgo = (days: number, hours = 0): Date =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000 - hours * 60 * 60 * 1000);
const minutesAfter = (date: Date, minutes: number): Date =>
  new Date(date.getTime() + minutes * 60 * 1000);

const orderDates = {
  o1: daysAgo(6, 3),
  o2: daysAgo(5, 2),
  o4: daysAgo(4, 5),
  o5: daysAgo(3, 4),
  o6: daysAgo(2, 6),
  o7: daysAgo(1, 8),
  o8: daysAgo(1, 4),
  o9: daysAgo(0, 5),
  o10: daysAgo(6, 1),
  o11: daysAgo(5, 5),
  o12: daysAgo(4, 2),
  o13: daysAgo(3, 1),
  o14: daysAgo(2, 3),
  o15: daysAgo(0, 2),
};

const DEMO_ORDER_DEFINITIONS: DemoOrderDefinition[] = [
  {
    id: ORDER_IDS[0],
    restaurant: 'spice',
    status: 'placed',
    createdAt: orderDates.o1,
    updatedAt: minutesAfter(orderDates.o1, 45),
    items: [
      { restaurant: 'spice', name: 'Paneer Tikka', quantity: 1 },
      { restaurant: 'spice', name: 'Butter Chicken', quantity: 1 },
    ],
    deliveryInstructions: 'Please ring the doorbell.',
  },
  {
    id: ORDER_IDS[1],
    restaurant: 'bella',
    status: 'accepted',
    createdAt: orderDates.o2,
    updatedAt: minutesAfter(orderDates.o2, 20),
    items: [
      { restaurant: 'bella', name: 'Margherita Pizza', quantity: 1 },
      { restaurant: 'bella', name: 'Tiramisu', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[2],
    restaurant: 'burger',
    status: 'preparing',
    createdAt: orderDates.o2,
    updatedAt: minutesAfter(orderDates.o2, 25),
    items: [
      { restaurant: 'burger', name: 'Classic Cheeseburger', quantity: 2 },
      { restaurant: 'burger', name: 'French Fries', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[3],
    restaurant: 'spice',
    status: 'out_for_delivery',
    createdAt: orderDates.o4,
    updatedAt: minutesAfter(orderDates.o4, 30),
    items: [
      {
        restaurant: 'spice',
        name: 'Hyderabadi Chicken Biryani',
        quantity: 1,
      },
      { restaurant: 'spice', name: 'Gulab Jamun', quantity: 2 },
    ],
    deliveryInstructions: 'Leave at reception if I do not answer.',
  },
  {
    id: ORDER_IDS[4],
    restaurant: 'bella',
    status: 'delivered',
    createdAt: orderDates.o5,
    updatedAt: minutesAfter(orderDates.o5, 55),
    items: [
      { restaurant: 'bella', name: 'Pepperoni Pizza', quantity: 1 },
      { restaurant: 'bella', name: 'Penne Arrabbiata', quantity: 1 },
      { restaurant: 'bella', name: 'Panna Cotta', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[5],
    restaurant: 'burger',
    status: 'rejected',
    createdAt: orderDates.o6,
    updatedAt: minutesAfter(orderDates.o6, 15),
    items: [
      { restaurant: 'burger', name: 'Bacon BBQ Burger', quantity: 1 },
      { restaurant: 'burger', name: 'Onion Rings', quantity: 1 },
    ],
    rejectionReason: 'Restaurant closed early',
    rejectionNote: 'We had to close the kitchen early tonight. Sorry!',
  },
  {
    id: ORDER_IDS[6],
    restaurant: 'spice',
    status: 'cancelled',
    createdAt: orderDates.o7,
    updatedAt: minutesAfter(orderDates.o7, 10),
    items: [{ restaurant: 'spice', name: 'Vegetable Biryani', quantity: 1 }],
  },
  {
    id: ORDER_IDS[7],
    restaurant: 'bella',
    status: 'cancelled',
    createdAt: orderDates.o8,
    updatedAt: minutesAfter(orderDates.o8, 5),
    items: [
      { restaurant: 'bella', name: 'Caprese Salad', quantity: 1 },
      { restaurant: 'bella', name: 'Spaghetti Carbonara', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[8],
    restaurant: 'burger',
    status: 'created',
    createdAt: orderDates.o9,
    updatedAt: orderDates.o9,
    items: [
      { restaurant: 'burger', name: 'Vanilla Milkshake', quantity: 1 },
      { restaurant: 'burger', name: 'Apple Pie', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[9],
    restaurant: 'spice',
    status: 'delivered',
    createdAt: orderDates.o10,
    updatedAt: minutesAfter(orderDates.o10, 50),
    items: [
      { restaurant: 'spice', name: 'Samosa Chaat', quantity: 2 },
      { restaurant: 'spice', name: 'Paneer Makhani', quantity: 1 },
    ],
    deliveryInstructions: 'Call on arrival.',
  },
  {
    id: ORDER_IDS[10],
    restaurant: 'bella',
    status: 'preparing',
    createdAt: orderDates.o11,
    updatedAt: minutesAfter(orderDates.o11, 18),
    items: [
      { restaurant: 'bella', name: 'Pepperoni Pizza', quantity: 1 },
      { restaurant: 'bella', name: 'Panna Cotta', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[11],
    restaurant: 'burger',
    status: 'placed',
    createdAt: orderDates.o12,
    updatedAt: minutesAfter(orderDates.o12, 5),
    items: [
      { restaurant: 'burger', name: 'Bacon BBQ Burger', quantity: 1 },
      { restaurant: 'burger', name: 'Onion Rings', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[12],
    restaurant: 'spice',
    status: 'accepted',
    createdAt: orderDates.o13,
    updatedAt: minutesAfter(orderDates.o13, 12),
    items: [
      { restaurant: 'spice', name: 'Butter Chicken', quantity: 1 },
      { restaurant: 'spice', name: 'Vegetable Biryani', quantity: 1 },
    ],
  },
  {
    id: ORDER_IDS[13],
    restaurant: 'bella',
    status: 'out_for_delivery',
    createdAt: orderDates.o13,
    updatedAt: minutesAfter(orderDates.o13, 35),
    items: [
      { restaurant: 'bella', name: 'Spaghetti Carbonara', quantity: 1 },
      { restaurant: 'bella', name: 'Tiramisu', quantity: 2 },
    ],
    deliveryInstructions: 'Leave with security guard.',
  },
  {
    id: ORDER_IDS[14],
    restaurant: 'burger',
    status: 'delivered',
    createdAt: orderDates.o15,
    updatedAt: minutesAfter(orderDates.o15, 40),
    items: [
      { restaurant: 'burger', name: 'Classic Cheeseburger', quantity: 1 },
      { restaurant: 'burger', name: 'Chocolate Milkshake', quantity: 1 },
    ],
  },
];

const DEMO_PAYMENT_DEFINITIONS: DemoPaymentDefinition[] = [
  { id: PAYMENT_IDS[0], orderIndexes: [0], status: 'SUCCESS' },
  { id: PAYMENT_IDS[1], orderIndexes: [1, 2], status: 'SUCCESS' },
  { id: PAYMENT_IDS[2], orderIndexes: [3], status: 'SUCCESS' },
  { id: PAYMENT_IDS[3], orderIndexes: [4], status: 'SUCCESS' },
  { id: PAYMENT_IDS[4], orderIndexes: [5], status: 'SUCCESS' },
  { id: PAYMENT_IDS[5], orderIndexes: [6], status: 'CANCELLED' },
  { id: PAYMENT_IDS[6], orderIndexes: [7], status: 'FAILED' },
  { id: PAYMENT_IDS[7], orderIndexes: [8], status: 'PENDING' },
  { id: PAYMENT_IDS[8], orderIndexes: [9], status: 'SUCCESS' },
  { id: PAYMENT_IDS[9], orderIndexes: [10], status: 'SUCCESS' },
  { id: PAYMENT_IDS[10], orderIndexes: [11], status: 'SUCCESS' },
  { id: PAYMENT_IDS[11], orderIndexes: [12, 13], status: 'SUCCESS' },
  { id: PAYMENT_IDS[12], orderIndexes: [14], status: 'SUCCESS' },
];

const DEMO_NOTIFICATION_DEFINITIONS: DemoNotificationDefinition[] = [
  {
    id: NOTIFICATION_IDS[0],
    title: 'Welcome to FlavorSwift',
    message:
      'Your demo account is ready. Browse the three demo restaurants and place an order.',
    type: 'promotion',
    isRead: false,
    createdAt: daysAgo(7, 2),
  },
  {
    id: NOTIFICATION_IDS[1],
    title: 'Order delivered',
    message: 'Your order from Bella Napoli was delivered. Enjoy!',
    type: 'success',
    isRead: false,
    createdAt: minutesAfter(orderDates.o5, 60),
  },
  {
    id: NOTIFICATION_IDS[2],
    title: 'On the way',
    message: 'Your order from Spice Route is on the way.',
    type: 'info',
    isRead: false,
    createdAt: minutesAfter(orderDates.o4, 20),
  },
  {
    id: NOTIFICATION_IDS[3],
    title: 'Payment failed',
    message:
      'Your payment failed and the order was cancelled. Your cart is still available.',
    type: 'warning',
    isRead: false,
    createdAt: minutesAfter(orderDates.o8, 5),
  },
  {
    id: NOTIFICATION_IDS[4],
    title: 'Order accepted',
    message: 'Bella Napoli accepted your order.',
    type: 'info',
    isRead: true,
    createdAt: minutesAfter(orderDates.o2, 20),
  },
  {
    id: NOTIFICATION_IDS[5],
    title: 'Order cancelled',
    message: 'Your unpaid order from Spice Route was cancelled.',
    type: 'info',
    isRead: true,
    createdAt: minutesAfter(orderDates.o7, 10),
  },
  {
    id: NOTIFICATION_IDS[6],
    title: 'Order accepted',
    message: 'Spice Route accepted your order.',
    type: 'info',
    isRead: false,
    createdAt: minutesAfter(orderDates.o13, 12),
  },
  {
    id: NOTIFICATION_IDS[7],
    title: 'Order delivered',
    message: 'Your order from Burger Barn was delivered. Enjoy!',
    type: 'success',
    isRead: false,
    createdAt: minutesAfter(orderDates.o15, 45),
  },
  {
    id: NOTIFICATION_IDS[8],
    title: 'On the way',
    message: 'Your order from Bella Napoli is on the way.',
    type: 'info',
    isRead: true,
    createdAt: minutesAfter(orderDates.o13, 30),
  },
  {
    id: NOTIFICATION_IDS[9],
    title: 'Order placed',
    message: 'Your order from Burger Barn has been placed.',
    type: 'success',
    isRead: false,
    createdAt: minutesAfter(orderDates.o12, 5),
  },
];

const upsertUser = async (seed: UserSeed) => {
  const password = await bcrypt.hash(seed.password, BCRYPT_ROUNDS);

  await User.updateOne(
    { email: seed.email },
    {
      $set: {
        name: seed.name,
        email: seed.email,
        password,
        role: seed.role,
        phone: seed.phone,
        isActive: true,
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const user = await User.findOne({ email: seed.email }).lean();
  if (!user) {
    throw new Error(`Failed to upsert demo user ${seed.email}`);
  }
  return user;
};

const upsertRestaurant = async (seed: RestaurantSeed, ownerId: mongoose.Types.ObjectId) => {
  await Restaurant.updateOne(
    { ownerId },
    {
      $set: {
        ownerId,
        name: seed.name,
        description: seed.description,
        addressLine: seed.addressLine,
        city: seed.city,
        state: seed.state,
        pincode: seed.pincode,
        cuisines: seed.cuisines,
        imageUrl: imageUrl(seed.photoId),
        deliveryFee: seed.deliveryFee,
        estimatedDeliveryTime: seed.estimatedDeliveryTime,
        isApproved: true,
        isActive: true,
        rating: seed.rating,
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const restaurant = await Restaurant.findOne({ ownerId }).lean();
  if (!restaurant) {
    throw new Error(`Failed to upsert demo restaurant ${seed.name}`);
  }
  return restaurant;
};

const upsertCategory = async (
  restaurantId: mongoose.Types.ObjectId,
  seed: { name: string; description: string }
) => {
  await Category.updateOne(
    { restaurantId, name: seed.name },
    {
      $set: {
        restaurantId,
        name: seed.name,
        description: seed.description,
        isActive: true,
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const category = await Category.findOne({ restaurantId, name: seed.name }).lean();
  if (!category) {
    throw new Error(`Failed to upsert demo category ${seed.name}`);
  }
  return category;
};

const upsertMenuItem = async (
  restaurantId: mongoose.Types.ObjectId,
  seed: MenuItemSeed
) => {
  await MenuItem.updateOne(
    { restaurantId, name: seed.name },
    {
      $set: {
        restaurantId,
        name: seed.name,
        description: seed.description,
        price: seed.price,
        image: imageUrl(seed.photoId),
        category: seed.category,
        isVeg: seed.isVeg,
        tags: seed.tags,
        isAvailable: true,
        isDeleted: false,
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const menuItem = await MenuItem.findOne({ restaurantId, name: seed.name }).lean();
  if (!menuItem) {
    throw new Error(`Failed to upsert demo menu item ${seed.name}`);
  }
  return menuItem;
};

const deleteDemoScopedData = async (): Promise<void> => {
  const existingUsers = await User.find({ email: { $in: DEMO_USER_EMAILS } })
    .select('_id email')
    .lean();
  const userIds = existingUsers.map((user) => user._id);
  const ownerIds = existingUsers
    .filter((user) => DEMO_OWNER_EMAILS.includes(user.email))
    .map((user) => user._id);

  const existingRestaurants = ownerIds.length
    ? await Restaurant.find({ ownerId: { $in: ownerIds } })
        .select('_id')
        .lean()
    : [];
  const restaurantIds = existingRestaurants.map((restaurant) => restaurant._id);

  const userScopedFilter = userIds.length ? [{ userId: { $in: userIds } }] : [];
  const orderFilter = { $or: [{ _id: { $in: ORDER_IDS } }, ...userScopedFilter] };
  const paymentFilter = {
    $or: [{ _id: { $in: PAYMENT_IDS } }, ...userScopedFilter],
  };
  const notificationFilter = {
    $or: [{ _id: { $in: NOTIFICATION_IDS } }, ...userScopedFilter],
  };

  await Order.deleteMany(orderFilter);
  await Payment.deleteMany(paymentFilter);
  await Notification.deleteMany(notificationFilter);

  if (userIds.length) {
    await Cart.deleteMany({ userId: { $in: userIds } });
    await Address.deleteMany({ userId: { $in: userIds } });
    await PaymentMethod.deleteMany({ userId: { $in: userIds } });
  }

  if (restaurantIds.length) {
    await Category.deleteMany({ restaurantId: { $in: restaurantIds } });
    await MenuItem.deleteMany({ restaurantId: { $in: restaurantIds } });
  }

  if (ownerIds.length) {
    await Restaurant.deleteMany({ ownerId: { $in: ownerIds } });
  }

  await User.deleteMany({ email: { $in: DEMO_USER_EMAILS } });
};

const warnIfCapsExceeded = async (): Promise<void> => {
  const restaurantCount = await Restaurant.countDocuments({});
  if (restaurantCount > DEMO_LIMITS.restaurants) {
    console.warn(
      `[warn] ${restaurantCount} restaurants exist; the demo cap is ${DEMO_LIMITS.restaurants}. Non-demo data was not deleted.`
    );
  }

  const categoryGroups = await Category.aggregate<{ count: number }>([
    { $match: { isActive: true } },
    { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
    { $match: { count: { $gt: DEMO_LIMITS.categoriesPerRestaurant } } },
  ]);
  if (categoryGroups.length > 0) {
    console.warn(
      `[warn] One or more restaurants exceed the ${DEMO_LIMITS.categoriesPerRestaurant}-active-category demo cap.`
    );
  }

  const menuGroups = await MenuItem.aggregate<{ count: number }>([
    { $match: { isDeleted: { $ne: true } } },
    { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
    { $match: { count: { $gt: DEMO_LIMITS.menuItemsPerRestaurant } } },
  ]);
  if (menuGroups.length > 0) {
    console.warn(
      `[warn] One or more restaurants exceed the ${DEMO_LIMITS.menuItemsPerRestaurant}-item demo cap.`
    );
  }
};

const run = async (reset: boolean): Promise<void> => {
  if (process.env.NODE_ENV === 'production' && !process.env.DEMO_ADMIN_PASSWORD) {
    throw new Error(
      'Set DEMO_ADMIN_PASSWORD through the deployment secret manager before production demo seeding.'
    );
  }

  if (
    process.env.NODE_ENV === 'production' &&
    (process.env.DEMO_ADMIN_PASSWORD?.length ?? 0) < 16
  ) {
    throw new Error('DEMO_ADMIN_PASSWORD must be at least 16 characters in production.');
  }

  await connectDB();

  try {
    if (reset) {
      console.log('Reset requested. Removing demo-scoped records only...');
      await deleteDemoScopedData();
    }

    const usersByEmail = new Map<string, Awaited<ReturnType<typeof upsertUser>>>();
    for (const seed of USER_SEEDS) {
      usersByEmail.set(seed.email, await upsertUser(seed));
    }

    const customer = usersByEmail.get(DEMO_EMAILS.customer);
    if (!customer) {
      throw new Error('Demo customer was not created');
    }

    const restaurantsByKey = new Map<
      RestaurantKey,
      Awaited<ReturnType<typeof upsertRestaurant>>
    >();
    const menuByRestaurant = new Map<
      RestaurantKey,
      Map<string, Awaited<ReturnType<typeof upsertMenuItem>>>
    >();

    for (const seed of RESTAURANT_SEEDS) {
      const owner = usersByEmail.get(seed.ownerEmail);
      if (!owner) {
        throw new Error(`Missing demo owner ${seed.ownerEmail}`);
      }

      const restaurant = await upsertRestaurant(seed, owner._id);
      restaurantsByKey.set(seed.key, restaurant);

      for (const category of seed.categories) {
        await upsertCategory(restaurant._id, category);
      }

      const menu = new Map<
        string,
        Awaited<ReturnType<typeof upsertMenuItem>>
      >();
      for (const item of seed.menu) {
        menu.set(item.name, await upsertMenuItem(restaurant._id, item));
      }
      menuByRestaurant.set(seed.key, menu);
    }

    const addressSnapshot = {
      addressLine: '42 Connaught Place',
      city: 'New Delhi',
      pincode: '110001',
    };

    const upsertAddress = async (
      label: 'home' | 'work',
      addressLine: string,
      isDefault: boolean
    ) => {
      await Address.updateOne(
        { userId: customer._id, label },
        {
          $set: {
            userId: customer._id,
            label,
            addressLine,
            city: 'New Delhi',
            state: 'Delhi',
            pincode: '110001',
            isDefault,
            isActive: true,
          },
        },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
    };

    await upsertAddress('home', '42 Connaught Place', true);
    await upsertAddress('work', '8 Barakhamba Road', false);

    const upsertPaymentMethod = async (
      provider: string,
      last4: string,
      token: string,
      isDefault: boolean
    ) => {
      await PaymentMethod.updateOne(
        { userId: customer._id, token },
        {
          $set: {
            userId: customer._id,
            provider,
            last4,
            token,
            isDefault,
          },
        },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
    };

    await upsertPaymentMethod('Visa', '4242', 'demo-visa-4242', true);
    await upsertPaymentMethod('Mastercard', '4444', 'demo-mastercard-4444', false);

    await Cart.updateOne(
      { userId: customer._id },
      { $set: { userId: customer._id, items: [] } },
      { upsert: true, setDefaultsOnInsert: true }
    );

    const orders = DEMO_ORDER_DEFINITIONS.map((definition) => {
      const restaurant = restaurantsByKey.get(definition.restaurant);
      const menu = menuByRestaurant.get(definition.restaurant);
      if (!restaurant || !menu) {
        throw new Error(`Missing demo restaurant data for ${definition.restaurant}`);
      }

      const items = definition.items.map((line) => {
        const menuItem = menu.get(line.name);
        if (!menuItem) {
          throw new Error(`Missing demo menu item ${line.name}`);
        }

        return {
          menuItemId: menuItem._id,
          name: menuItem.name,
          priceAtOrder: menuItem.price,
          quantity: line.quantity,
        };
      });

      const subtotal = roundCurrency(
        items.reduce(
          (sum, item) => sum + item.priceAtOrder * item.quantity,
          0
        )
      );
      const totals = calculateOrderTotals(subtotal, restaurant.deliveryFee);

      return {
        _id: definition.id,
        userId: customer._id,
        restaurantId: restaurant._id,
        paymentId: undefined as mongoose.Types.ObjectId | undefined,
        items,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        taxAmount: totals.taxAmount,
        totalAmount: totals.total,
        deliveryInstructions: definition.deliveryInstructions,
        status: definition.status,
        rejectionReason: definition.rejectionReason,
        rejectionNote: definition.rejectionNote,
        addressSnapshot,
        createdAt: definition.createdAt,
        updatedAt: definition.updatedAt,
      };
    });

    const payments = DEMO_PAYMENT_DEFINITIONS.map((definition) => {
      const linkedOrders = definition.orderIndexes.map((index) => orders[index]);
      const amount = roundCurrency(
        linkedOrders.reduce((sum, order) => sum + order.totalAmount, 0)
      );
      const timestamps = linkedOrders
        .map((order) => order.createdAt.getTime())
        .sort((a, b) => a - b);

      return {
        _id: definition.id,
        userId: customer._id,
        orderIds: linkedOrders.map((order) => order._id),
        amount,
        status: definition.status,
        method: 'MOCK',
        createdAt: new Date(timestamps[0]),
        updatedAt: new Date(timestamps[timestamps.length - 1]),
      };
    });

    for (const payment of payments) {
      for (const orderId of payment.orderIds) {
        const order = orders.find((candidate) => String(candidate._id) === String(orderId));
        if (order) {
          order.paymentId = payment._id;
        }
      }
    }

    for (const order of orders) {
      const { _id, ...fields } = order;
      await Order.updateOne(
        { _id },
        { $set: fields },
        {
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
          timestamps: false,
        }
      );
    }

    for (const payment of payments) {
      const { _id, ...fields } = payment;
      await Payment.updateOne(
        { _id },
        { $set: fields },
        {
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
          timestamps: false,
        }
      );
    }

    for (const notification of DEMO_NOTIFICATION_DEFINITIONS) {
      const { id, ...fields } = notification;
      await Notification.updateOne(
        { _id: id },
        { $set: { ...fields, userId: customer._id } },
        {
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
          timestamps: false,
        }
      );
    }

    const restaurantIds = Array.from(restaurantsByKey.values()).map(
      (restaurant) => restaurant._id
    );

    const [
      userCount,
      restaurantCount,
      categoryCount,
      menuItemCount,
      orderCount,
      paymentCount,
      notificationCount,
      addressCount,
      paymentMethodCount,
    ] = await Promise.all([
      User.countDocuments({ email: { $in: DEMO_USER_EMAILS } }),
      Restaurant.countDocuments({ ownerId: { $in: Array.from(usersByEmail.values()).map((user) => user._id) } }),
      Category.countDocuments({ restaurantId: { $in: restaurantIds } }),
      MenuItem.countDocuments({
        restaurantId: { $in: restaurantIds },
        isDeleted: { $ne: true },
      }),
      Order.countDocuments({ userId: customer._id }),
      Payment.countDocuments({ userId: customer._id }),
      Notification.countDocuments({ userId: customer._id }),
      Address.countDocuments({ userId: customer._id }),
      PaymentMethod.countDocuments({ userId: customer._id }),
    ]);

    await warnIfCapsExceeded();

    console.log('\nDemo seed complete.');
    console.log('────────────────────────────────────────────');
    console.log(`Users            ${userCount}`);
    console.log(`Restaurants      ${restaurantCount}`);
    console.log(`Categories       ${categoryCount}`);
    console.log(`Menu items       ${menuItemCount}`);
    console.log(`Orders           ${orderCount}`);
    console.log(`Payments         ${paymentCount}`);
    console.log(`Notifications    ${notificationCount}`);
    console.log(`Addresses        ${addressCount}`);
    console.log(`Payment methods  ${paymentMethodCount}`);
    console.log('────────────────────────────────────────────');
    console.log('Demo logins');
    console.log('  Customer   demo.customer@flavorswift.test / DemoCustomer123!');
    console.log('  Owner      demo.owner@flavorswift.test     / DemoOwner123!');
    if (process.env.NODE_ENV === 'production') {
      console.log('  Admin      demo.admin@flavorswift.test (password supplied privately)');
    } else {
      console.log('  Admin      demo.admin@flavorswift.test     / DemoAdmin123!');
    }
    console.log('Seed-only owners');
    console.log('  Bella      demo.owner.bella@flavorswift.test  / DemoOwnerBella123!');
    console.log('  Burger     demo.owner.burger@flavorswift.test / DemoOwnerBurger123!');
    console.log('\nRun with --reset to delete demo records and insert fresh data.');
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

const reset =
  process.argv.includes('--reset') ||
  process.env.npm_config_reset === 'true' ||
  process.env.npm_config_reset === '1';

run(reset).catch((error) => {
  console.error('Demo seed failed:', error);
  process.exitCode = 1;
});
