# 🚀 Backend API Routes

This document provides a comprehensive list of all API endpoints available in the Online Food Delivery System.

## 🔑 Authentication (`/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/auth/register` | Register a customer or restaurant owner; admin role is rejected | No |
| POST | `/auth/register-restaurant` | Atomically create a restaurant owner and an unapproved restaurant (`{ owner, restaurant }`); resumes an owner without a restaurant; does not sign the owner in | No |
| POST | `/auth/login` | Login; JWT is issued only as an HTTP-only cookie whose expiry matches `JWT_EXPIRES_IN` | No |
| POST | `/auth/forgot-password` | Request password reset (disabled in production until email delivery is configured) | No |
| POST | `/auth/reset-password/:token` | Reset password using a development reset token; revokes all existing sessions (disabled in production until email delivery is configured) | No |
| PUT | `/auth/update-password` | Change password with the current password; revokes other sessions and reissues the current cookie | Yes |
| POST | `/auth/logout` | Revoke all sessions for the account and clear the cookie; works even with an expired token | Optional |
| GET | `/auth/me` | Fetch current authenticated user | Yes |

## 👤 User Profile (`/users`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/users/me` | Fetch profile of current user | Yes |
| PUT | `/users/me` | Update profile of current user | Yes |
| POST | `/users/profile-image` | Upload/Update profile image (multipart `image`, Cloudinary; unchanged by demo limits) | Yes |
| GET | `/users` | Fetch all users (Admin) | Yes(to check whether user is admin or not) |
| GET | `/users/:id` | Fetch user by ID (Admin) | Yes(to check whether user is admin or not) |
| PUT | `/users/:id` | Update name/phone/`isActive` (Admin). Rejects `role` with `400`; any `isActive` change requires `currentPassword`; self status changes are rejected | Yes (Admin) |
| DELETE | `/users/:id` | Soft-delete user (Admin). Rejects self-deletion; deactivating an admin requires `currentPassword` in the body | Yes(to check whether user is admin or not) |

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
| GET | `/restaurant/earnings` | Fetch restaurant earnings summary (delivered food subtotals, falling back to `totalAmount` for legacy orders) | Yes (Owner) |
| POST | `/restaurant` | Register a new restaurant; `409` when the demo restaurant cap is reached | Yes (Owner) |
| PUT | `/restaurant/:id` | Update restaurant by ID | Yes(to check admin is updating restaurant or not) |
| DELETE | `/restaurant/:id` | Delete restaurant by ID | Yes(to check admin is deleting restaurant or not) |

Public restaurant discovery is served only by `/restaurants`; the legacy
`/restaurant` GET routes were removed because they returned unfiltered records.

## 🔍 Restaurant Discovery (Public) (`/restaurants`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/restaurants` | Fetch public restaurants with filters, sorting, pagination and cuisine facets | No |
| GET | `/restaurants/search` | Search public restaurants and menu items (`?q=` required, regex-escaped, capped at 10 restaurants / 20 items) | No |
| GET | `/restaurants/:id` | Fetch public restaurant details (`400` malformed id, `404` non-public) | No |
| GET | `/restaurants/:id/menu` | Fetch public restaurant menu; optional `?category=` | No |

**`GET /restaurants` query params:**
`pincode`, `search`, `cuisine` (repeatable), `minRating` (0–5), `maxDeliveryFee`,
`maxDeliveryTime`, `sort` (`rating` | `delivery_time` | `name` | `newest`),
`page` (default 1), `limit` (default 12, max 50). All params are validated with
Zod; unknown params are rejected.

**Response envelope:**
```json
{
  "success": true,
  "data": {
    "restaurants": [
      {
        "_id": "...",
        "name": "...",
        "description": "...",
        "cuisines": ["Pizza"],
        "imageUrl": null,
        "addressLine": "...",
        "city": "...",
        "state": "...",
        "pincode": "...",
        "rating": 4.5,
        "deliveryFee": 2.99,
        "estimatedDeliveryTime": 30,
        "isApproved": true,
        "isActive": true,
        "createdAt": "..."
      }
    ],
    "total": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3,
    "facets": { "cuisines": ["Pizza", "Burgers"] }
  }
}
```

Only approved + active restaurants are returned. `ownerId` is never exposed;
missing legacy fields are normalized to their defaults. Cuisine facets are
scoped to the active non-cuisine filters, trimmed and de-duplicated
case-insensitively, and capped at 50 values by restaurant count; the selected
cuisine is excluded from the facet match so multi-select keeps working.
`GET /restaurants/search`
returns `{ restaurants, menuItems, totalRestaurants, totalMenuItems, limits, hasMore }`
using the public restaurant and menu item shapes described above. Menu items
match the query independently of the restaurant filters, so `?q=pizza` returns
pizza items from every public restaurant; the owning restaurant is joined and
must be approved + active. Results are hard-capped at 10 restaurants and 20 menu
items (`limits`), while `total*` and `hasMore` report the uncapped match counts
so clients can show "top N" results.

## 🍕 Menu Management (`/menus`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/menus` | Add a menu item from a JSON body (optional `image` URL); `409` at the menu-item cap | Yes (Owner) |
| GET | `/menus` | Public menu catalog with filters, sorting, pagination and facets | No |
| GET | `/menus/me` | Fetch all of the owner's menu items, including sold-out items | Yes (Owner) |
| GET | `/menus/:id` | Fetch menu item by ID | No |
| PUT | `/menus/:id` | Update a menu item from a JSON body (optional `image` URL); updates are not capped | Yes (Owner) |
| DELETE | `/menus/:id` | Soft-delete menu item by ID | Yes (Owner) |

**`GET /menus` query params:**
`search`, `category`, `isVeg` (`true` | `false`), `minPrice`, `maxPrice`,
`restaurantId`, `sort` (`newest` | `price_asc` | `price_desc` | `name`),
`page` (default 1), `limit` (default 12, max 50). `minPrice`/`maxPrice` must be
non-negative and ordered. Unknown params are rejected.

**`POST /menus` request body (JSON):**
```json
{
  "name": "Paneer Tikka",
  "price": 8.99,
  "description": "Chargrilled cottage cheese",
  "category": "Starters",
  "isVeg": true,
  "tags": ["Popular", "Mild"],
  "image": "https://images.pexels.com/photos/.../pexels-photo-....jpeg"
}
```

- `image` is optional and must start with `http://` or `https://`. There is no
  multipart menu upload.
- `PUT /menus/:id` accepts the same fields, all optional. An omitted or empty
  `image` keeps the current image.
- Invalid image URL → `400 Image URL must start with http:// or https://`.
- Menu item cap reached → `409 Demo limit reached: at most 10 menu items per restaurant.`

**Response envelope:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "...",
        "restaurantId": "...",
        "name": "...",
        "description": "...",
        "price": 12.5,
        "image": null,
        "category": "Pizza",
        "isVeg": true,
        "tags": ["Popular"],
        "restaurantName": "...",
        "restaurantImageUrl": null
      }
    ],
    "total": 40,
    "page": 1,
    "limit": 10,
    "totalPages": 4,
    "facets": {
      "categories": ["Pizza", "Sides"],
      "priceRange": { "min": 3.49, "max": 15.75 }
    }
  }
}
```

Only items from approved + active restaurants that are `isAvailable: true` and
`isDeleted: false` are returned. The restaurant menu endpoint returns a plain
array of the same item shape (including `isAvailable`).

## 📂 Categories (`/categories`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/categories/me` | Fetch categories for the owner's restaurant | Yes (Owner) |
| POST | `/categories` | Create a category for the owner's restaurant; `409` at the active-category cap | Yes (Owner) |
| PUT | `/categories/:id` | Update an owner category | Yes (Owner) |
| DELETE | `/categories/:id` | Soft-delete an owner category | Yes (Owner) |
| GET | `/categories/restaurant/:restaurantId` | Fetch public categories for a restaurant | No |

**Demo caps:** 10 restaurants in total, 10 active categories per restaurant and
10 non-deleted menu items per restaurant. Override with
`DEMO_MAX_RESTAURANTS`, `DEMO_MAX_CATEGORIES_PER_RESTAURANT` and
`DEMO_MAX_MENU_ITEMS_PER_RESTAURANT`. Exceeding a cap on create/reactivate
returns `409` with a `Demo limit reached:...` message. Updates and deletes are
not capped.

## 🛒 Cart Management (`/cart`)
Guest carts live in browser `localStorage` as `{ menuItemId, quantity }` pairs
and are priced by the public quote route. Authenticated routes require a
customer session; mutations return the same enriched envelope as `GET /cart`.

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/cart/quote` | Price a guest cart `{ items: [{ menuItemId, quantity }] }` (max 100 lines); returns `{ groups, summary, pendingPayment: null, removedItemIds }` | No (Public) |
| GET | `/cart` | Cart `{ groups, summary, pendingPayment }`; current names/images/prices; unavailable lines visible but excluded from totals | Yes (Customer) |
| POST | `/cart/merge` | Merge a guest cart `{ items }` into the customer cart; unavailable/deleted items are skipped and returned as `skippedItemIds` | Yes (Customer) |
| POST | `/cart/add` | Add `{ menuItemId, quantity }`; quantity `1–99`; item and restaurant must be orderable | Yes (Customer) |
| PUT | `/cart/update` | Update `{ menuItemId, quantity }`; `0` removes the line | Yes (Customer) |
| DELETE | `/cart/remove` | Remove `{ menuItemId }` | Yes (Customer) |
| DELETE | `/cart/clear` | Clear the cart | Yes (Customer) |

`POST /cart/quote` rehydrates names, prices, availability, delivery fees and tax
from the database; the browser never sends or computes totals. Items that no
longer exist are returned in `removedItemIds` so the client can prune them.

While a payment is `PENDING`, `/cart/merge` and every other mutation returns
`409` with `Complete or cancel the pending payment before changing the cart.`

## 💳 Checkout & Orders (`/orders` & `/checkout`)
All routes require an authenticated customer.

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| POST | `/checkout` | Revalidate profile/address/cart/restaurants/items, then re-read the catalog inside the transaction; create one order per restaurant plus a `PENDING` payment; `201` new, `200` resumed, `409` if the catalog changed | Yes (Customer) |
| POST | `/orders` | Same checkout handler as `/checkout` | Yes (Customer) |
| GET | `/orders` | Paginated page of the customer's own orders, newest first, restaurant populated (`name`, `imageUrl`) with breakdown fields and legacy fallbacks. Query: `page`, `limit`, `group`, `search`, `restaurantId` | Yes (Customer) |
| GET | `/orders/:id` | Fetch one customer-owned order; `400` malformed id, `404` not owned/missing | Yes (Customer) |
| PUT | `/orders/:id/cancel` | Cancel an unpaid (`created`) order and every still-`created` order in its payment group; sets `Payment.status` to `CANCELLED`; idempotent | Yes (Customer) |

Checkout body: `{ addressId, deliveryInstructions? }` (instructions max 300
characters). Totals are always recalculated server-side. The referenced menu
items and restaurants are re-read inside the checkout transaction and
revalidated before the inserts (M-17): if visibility, availability, item price
or delivery fee changed since the pre-check, checkout returns `409` and writes
nothing. Checkout never clears the cart; only a successful payment does. The
per-customer order cap is a lifetime cap: every order counts, including
cancelled and rejected ones, and checkout returns `409` once the cap is reached.

### `GET /orders` query parameters

| Param | Default | Description |
| :--- | :--- | :--- |
| `page` | `1` | 1-based page number |
| `limit` | `5` | Page size, maximum `50` |
| `group` | `all` | `all`, `active` (`created` → `out_for_delivery`), `delivered`, `closed` (`rejected` + `cancelled`) or `past` (`delivered` + `closed`) |
| `search` | — | Case-insensitive restaurant-name match, or a full 24-character order id |
| `restaurantId` | — | Restrict the page to one restaurant |

The response is `{ orders, total, page, limit, totalPages }`. Unknown query keys
return `400`.

Customer order rules:

- `GET /orders` defaults to the `all` group and therefore includes every status,
  including `created` and `cancelled`.
  Orders without feature-28 breakdown fields return `subtotal ?? totalAmount`,
  `deliveryFee: 0` and `taxAmount: 0`.
- `PUT /orders/:id/cancel` is allowed only while the target order is `created`.
  Once the order is `placed` or later it returns `409 Order can no longer be
  cancelled.`
- Repeating the cancellation of an already-cancelled order with a `CANCELLED`
  payment returns `alreadyCancelled: true` and creates no duplicate
  notifications. The cart is never changed by cancellation.


## 💰 Payments (`/payments`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/payments/:id` | Fetch a customer-owned payment and its orders | Yes (Customer) |
| POST | `/payments/:id/demo-confirm` | Demo payment `{ outcome: 'SUCCESS' \| 'FAILED' }`; `404` unless `ENABLE_DEMO_PAYMENTS=true` | Yes (Customer) |
| POST | `/payments/webhook` | Mock webhook `{ paymentId, status }`; requires matching `x-mock-webhook-secret` header | Secret header |

Demo-confirm and the webhook share the same idempotent finalization. `SUCCESS`
marks orders `placed` and clears the cart; `FAILED` cancels `created` orders and
keeps the cart. `CANCELLED` is set only by the customer unpaid-order
cancellation endpoint.

The transaction path commits the terminal status atomically. The development-only
standalone-MongoDB fallback marks `finalizationState: 'APPLYING'`, applies the
order/cart writes idempotently, then marks `COMPLETE`. Startup, payment reads and
finalisation replays reconcile any payment left in `APPLYING`; production still
requires a replica set.

Payment/navigation notifications are best-effort and created after the
transition commits. A successful payment creates one `Order placed`
notification per restaurant order; a failed payment creates one `Payment
failed` notification per payment group.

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

Order lifecycle services create customer notifications automatically for
`placed`, `accepted`, `rejected`, `preparing`, `out_for_delivery`, `delivered`,
`cancelled` and `payment_failed`. Notification failures are logged and never
change the order/payment response. Clients do not create order notifications
through `POST /notifications`.

## 🛡️ Admin Dashboard (`/admin`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/admin/restaurants` | Paginated restaurants with `page`, `limit`, `isApproved`, `isActive`, `search`; owner populated | Yes (Admin) |
| POST | `/admin/restaurants/:id/approve` | Approve a restaurant (`isApproved: true`, `isActive: true`) | Yes (Admin) |
| POST | `/admin/restaurants/:id/reject` | Reject a restaurant (`isApproved: false`, `isActive: false`) | Yes (Admin) |
| PUT | `/admin/restaurants/:id/deactivate` | Deactivate a restaurant (`isActive: false`) | Yes (Admin) |
| GET | `/admin/orders` | Platform-wide paid orders with `page`, `limit`, `status`, `restaurantId`, `search`, `from`, `to` | Yes (Admin) |
| GET | `/admin/stats` | Platform totals and range-scoped analytics (`range=7d\|30d\|90d`) | Yes (Admin) |
| PUT | `/admin/users/:id/role` | Grant/revoke the admin role; body `{ role, currentPassword }` (acting admin re-authenticates) | Yes (Admin) |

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

## 🧪 Demo Data Seed

The demo dataset is CLI-only: `cd backend && pnpm seed:demo`. It is
idempotent and preserves non-demo records. `pnpm seed:demo -- --reset`
deletes demo-scoped records only before reinserting. See `README.md` for the
credentials, seeded entities, caps and production cleanup note.

## 🏥 Health Check
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| GET | `/api/health` | Check detailed system status | No |
| GET | `/` | Simple server running check | No |
