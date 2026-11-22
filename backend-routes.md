# 🚀 Backend API Routes

This document provides a comprehensive list of all API endpoints available in the Online Food Delivery System.

## 🔑 Authentication (`/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/auth/register` | Register a new user | No |
| POST | `/auth/login` | Login and receive a token | No |
| POST | `/auth/forgot-password` | Request password reset token | No |
| POST | `/auth/reset-password/:token` | Reset password using token | No |
| POST | `/auth/logout` | Logout and clear session | Yes |
| GET | `/auth/me` | Fetch current authenticated user | Yes |

## 👤 User Profile (`/users`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/users/me` | Fetch profile of current user | Yes |
| PUT | `/users/me` | Update profile of current user | Yes |
| POST | `/users/profile-image` | Upload/Update profile image | Yes |
| POST | `/users` | Create a new user (Admin) | Yes(to check whether user is admin or not) |
| GET | `/users` | Fetch all users (Admin) | Yes(to check whether user is admin or not) |
| GET | `/users/:id` | Fetch user by ID (Admin) | Yes(to check whether user is admin or not) |
| PUT | `/users/:id` | Update user by ID (Admin). Rejects self role/`isActive` changes with `400` | Yes (Admin) |
| DELETE | `/users/:id` | Delete user by ID (Admin) | Yes(to check whether user is admin or not) |

## 📍 Address Management (`/addresses`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/addresses` | Add a new address | Yes(to check he is adding his own address or not) |
| GET | `/addresses` | Fetch all addresses for current user | Yes(to check he is fetching his own address or not) |
| GET | `/addresses/:id` | Fetch address by ID | Yes(to check he is fetching his own address or not) |
| PUT | `/addresses/:id` | Update address by ID | Yes(to check he is updating his own address or not) |
| DELETE | `/addresses/:id` | Delete address by ID | Yes(to check he is deleting his own address or not) |

## 🏠 Restaurant Management (Owner) (`/restaurant`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/restaurant/me` | Fetch owner's restaurant | Yes (Owner) |
| PUT | `/restaurant/me` | Update owner's restaurant | Yes(to check owner is updating his own restaurant or not) |
| GET | `/restaurant/orders` | Fetch paid orders for the restaurant (newest first, customer populated) | Yes (Owner) |
| PUT | `/restaurant/orders/:id/accept` | Accept a `placed` order (`placed` → `accepted`) | Yes (Owner) |
| PUT | `/restaurant/orders/:id/reject` | Reject a `placed` order. Body: `{ "reason": "string", "note": "string (optional)" }` | Yes (Owner) |
| PUT | `/restaurant/orders/:id/status` | Advance status. Body: `{ "status": "preparing" \| "out_for_delivery" \| "delivered" }` | Yes (Owner) |
| GET | `/restaurant/earnings` | Fetch restaurant earnings summary | Yes (Owner) |
| POST | `/restaurant` | Register a new restaurant | Yes (Owner) |
| GET | `/restaurant` | Fetch all restaurants | No |
| GET | `/restaurant/:id` | Fetch restaurant by ID | No |
| PUT | `/restaurant/:id` | Update restaurant by ID | Yes(to check admin is updating restaurant or not) |
| DELETE | `/restaurant/:id` | Delete restaurant by ID | Yes(to check admin is deleting restaurant or not) |

## 🔍 Restaurant Discovery (Public) (`/restaurants`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/restaurants` | Fetch restaurants (filtered by pincode, rating, sort) | No |
| GET | `/restaurants/search` | Search restaurants and food items | No |
| GET | `/restaurants/:id` | Fetch restaurant details | No |
| GET | `/restaurants/:id/menu` | Fetch restaurant menu items | No |

## 🍕 Menu Management (`/menus`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/menus` | Add a new menu item (multipart `image`) | Yes (Owner) |
| GET | `/menus` | Fetch all available menu items | No |
| GET | `/menus/me` | Fetch all of the owner's menu items, including sold-out items | Yes (Owner) |
| GET | `/menus/:id` | Fetch menu item by ID | No |
| PUT | `/menus/:id` | Update menu item by ID (multipart `image`) | Yes (Owner) |
| DELETE | `/menus/:id` | Soft-delete menu item by ID | Yes (Owner) |

## 📂 Categories (`/categories`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/categories/me` | Fetch categories for the owner's restaurant | Yes (Owner) |
| POST | `/categories` | Create a category for the owner's restaurant | Yes (Owner) |
| PUT | `/categories/:id` | Update an owner category | Yes (Owner) |
| DELETE | `/categories/:id` | Soft-delete an owner category | Yes (Owner) |
| GET | `/categories/restaurant/:restaurantId` | Fetch public categories for a restaurant | No |

## 🛒 Cart Management (`/cart`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/cart` | Fetch user's cart | Yes |
| POST | `/cart/add` | Add item to cart | Yes |
| PUT | `/cart/update` | Update item quantity in cart | Yes |
| DELETE | `/cart/remove` | Remove item from cart | Yes |
| DELETE | `/cart/clear` | Clear entire cart | Yes |

## 💳 Checkout & Orders (`/orders` & `/checkout`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/orders` | Place order from cart | Yes |
| GET | `/orders` | Fetch user's order history | Yes |
| GET | `/orders/:id` | Fetch order details | Yes |
| POST | `/checkout` | Checkout and place order | Yes(to check if its login or not) |

## 💰 Payments (`/payments`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/payments/webhook` | Handle Stripe/Payment webhooks | Yes |

## 💳 Payment Methods (`/payment-methods`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/payment-methods` | Fetch all payment methods for user | Yes |
| POST | `/payment-methods` | Create a new payment method | Yes |
| PUT | `/payment-methods/:id` | Update a payment method | Yes |
| DELETE | `/payment-methods/:id` | Delete a payment method | Yes |

## 🔔 Notifications (`/notifications`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/notifications` | Fetch user notifications | Yes |
| POST | `/notifications` | Create a notification (Internal/Admin) | Yes |
| PUT | `/notifications/read-all` | Mark all notifications as read | Yes |
| PUT | `/notifications/:id/read` | Mark specific notification as read | Yes |
| DELETE | `/notifications/:id` | Delete a notification | Yes |

## 🛡️ Admin Dashboard (`/admin`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/admin/restaurants` | Paginated restaurants with `page`, `limit`, `isApproved`, `isActive`, `search`; owner populated | Yes (Admin) |
| POST | `/admin/restaurants/:id/approve` | Approve a restaurant (`isApproved: true`, `isActive: true`) | Yes (Admin) |
| POST | `/admin/restaurants/:id/reject` | Reject a restaurant (`isApproved: false`, `isActive: false`) | Yes (Admin) |
| PUT | `/admin/restaurants/:id/deactivate` | Deactivate a restaurant (`isActive: false`) | Yes (Admin) |
| GET | `/admin/orders` | Platform-wide paid orders with `page`, `limit`, `status`, `restaurantId`, `search`, `from`, `to` | Yes (Admin) |
| GET | `/admin/stats` | Platform totals and range-scoped analytics (`range=7d\|30d\|90d`) | Yes (Admin) |

`POST /admin/restaurants` is not implemented; the admin UI does not expose an
Add Restaurant action.

### `GET /admin/orders` query parameters
- `page` default `1`
- `limit` default `20`, max `100`
- `status` optional; excludes `created`
- `restaurantId` optional ObjectId
- `search` optional; order id, customer name/email or restaurant name
- `from` / `to` optional ISO dates; date-only values use UTC start/end of day

### `GET /admin/stats` definitions
- `totals` is all-time: non-`created` orders, delivered revenue, users, active
  restaurants and pending approvals (rejected excluded).
- `rangeTotals`, `series`, `statusBreakdown` and `topRestaurants` are scoped to
  the requested range.
- `series` is zero-filled daily and sorted ascending.
- Revenue only counts `delivered` orders; top restaurants use delivered revenue.

## 🏥 Health Check
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/api/health` | Check detailed system status | No |
| GET | `/` | Simple server running check | No |
