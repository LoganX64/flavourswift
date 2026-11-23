# Backend Architecture

This document defines the backend architecture of the multi-restaurant food ordering system, including API design, data models, system boundaries, authentication model, and invariants.

---

# 🧱 Stack Overview

| Layer      | Technology        | Role                                  |
| ---------- | ----------------- | ------------------------------------- |
| Backend    | Node.js + Express | REST API server, business logic       |
| Database   | MongoDB           | Primary data store                    |
| Validation | Zod               | Request validation                    |
| Auth       | JWT (cookies)     | Authentication & authorization        |
| Linting    | ESLint            | Code quality enforcement              |

---

# 📦 System Boundaries

| Folder         | Responsibility                                                    |
| -------------- | ----------------------------------------------------------------- |
| `routes/`      | Defines API endpoints and maps them to controllers                |
| `controllers/` | Handles HTTP requests/responses only                              |
| `services/`    | Core business logic                                               |
| `models/`      | MongoDB schemas                                                   |
| `middleware/`  | Auth, authorization, error handling                               |
| `utils/`       | Helpers (JWT, response formatting)                                |
| `config/`      | DB connection, env config                                         |

### Rule

- Business logic must NEVER exist in controllers or routes.

---

# 🗄️ Database Schema

## users

- _id
- name
- email
- password
- role (customer | restaurantOwner | admin)
- profileImage
- phone
- isActive
- createdAt
- updatedAt

---

## addresses

- _id
- userId
- label
- addressLine
- city
- state
- pincode
- isDefault
- createdAt

---

## restaurants

- _id
- ownerId (User)
- name
- description
- addressLine
- city
- state
- pincode
- cuisines `string[]`
- imageUrl (optional cover image URL)
- deliveryFee (default `2.99`)
- estimatedDeliveryTime (default `30` minutes)
- isApproved
- isActive
- rating
- createdAt

---

## categories

- _id
- restaurantId
- name
- description
- isActive
- createdAt
- updatedAt

---

## menu_items

- _id
- restaurantId
- name
- description
- price
- image
- category
- isVeg (default `false`)
- tags `string[]` (default `[]`)
- isAvailable
- isDeleted
- createdAt
- updatedAt

`isAvailable: false` means the item is sold out and remains visible to the owner
in `/menus/me`. `isDeleted: true` hides the item from all listings while keeping
historical order references intact.

---

## carts

- _id
- userId
- items: [
  - menuItemId
  - restaurantId
  - name
  - price
  - quantity
]
- updatedAt

---

## orders

- _id
- userId
- restaurantId
- paymentId
- items: [
  - menuItemId
  - name
  - priceAtOrder
  - quantity
]
- totalAmount
- status (`created` | `placed` | `accepted` | `preparing` | `out_for_delivery` | `delivered` | `rejected` | `cancelled`)
  - API/database values are lowercase. The dashboard maps them to display labels: `placed` → PENDING, `accepted` → ACCEPTED, `preparing` → PREPARING, `out_for_delivery` → HANDED_OFF.
- rejectionReason (optional)
- rejectionNote (optional)
- addressSnapshot {
  addressLine
  city
  pincode
}
- createdAt
- updatedAt

---

## payments

- _id
- userId
- orderIds[]
- amount
- status (PENDING | SUCCESS | FAILED)
- method (MOCK)
- createdAt
- updatedAt

---

# 🔗 Relationships

- User → Addresses (1:N)
- User → Orders (1:N)
- User → Restaurant (1:1)
- Restaurant → MenuItems (1:N)
- Restaurant → Orders (1:N)
- Cart → multi-restaurant items
- Payment → multiple Orders

---

# 🌐 API Routes

## Auth

- POST `/auth/register`
- POST `/auth/login`
- POST `/auth/logout`
- GET  `/auth/me`
- POST `/auth/forgot-password`
- POST `/auth/reset-password/:token`
- PUT  `/auth/update-password`

---

## System

- GET `/health`

---

## User Profile

- GET  `/users/me`
- PUT  `/users/me`
- POST `/users/profile-image`

---

## Address

- GET    `/addresses`
- POST   `/addresses`
- GET    `/addresses/:id`
- PUT    `/addresses/:id`
- DELETE `/addresses/:id`

---

## Restaurants (Customer / Public Catalog)

- GET `/restaurants` — `pincode`, `search`, `cuisine` (repeatable),
  `minRating`, `maxDeliveryFee`, `maxDeliveryTime`, `sort`
  (`rating` | `delivery_time` | `name` | `newest`), `page`, `limit`
- GET `/restaurants/search?q=` — searches public restaurants and their menu
  items; returns `{ restaurants, menuItems }`
- GET `/restaurants/:id` — public detail (`400` malformed ObjectId, `404`
  missing/unapproved/inactive)
- GET `/restaurants/:id/menu` — public menu with optional `?category=`

Public rules:

- Only `isApproved: true` and `isActive: true` restaurants are visible.
- Menu responses only include `isAvailable: true` and `isDeleted: false` items.
- `ownerId` is never selected or returned.
- List responses use envelopes:
  - `GET /restaurants` → `{ restaurants, total, page, limit, totalPages, facets: { cuisines } }`
  - `GET /menus` → `{ items, total, page, limit, totalPages, facets: { categories, priceRange } }`
- All query params are validated with strict Zod schemas; search text is
  regex-escaped before building a `RegExp`.
- Missing fields on pre-existing documents are normalized (`deliveryFee 2.99`,
  `estimatedDeliveryTime 30`, `isVeg false`, `tags []`).

---

## Menus (Public Catalog)

- GET `/menus` — `search`, `category`, `isVeg`, `minPrice`, `maxPrice`,
  `restaurantId`, `sort` (`newest` | `price_asc` | `price_desc` | `name`),
  `page`, `limit`
- GET `/menus/:id`

The owner-scoped `GET /menus/me` remains unchanged and includes sold-out items.
The public catalog never includes items from non-public restaurants.

---

## Restaurant (Owner)

- POST `/restaurant`
- GET  `/restaurant/me`
- PUT  `/restaurant/me`
- GET  `/restaurant/earnings`

---

## Menus

- GET    `/menus`
- GET    `/menus/me` (owner-scoped, includes sold-out items)
- GET    `/menus/:id`
- POST   `/menus`
- PUT    `/menus/:id`
- DELETE `/menus/:id`

---

## Categories

- POST   `/categories`
- GET    `/categories`
- GET    `/categories/me` (owner-scoped)
- GET    `/categories/restaurant/:restaurantId`
- PUT    `/categories/:id`
- DELETE `/categories/:id`

---

## Cart

- GET    `/cart`
- POST   `/cart/add`
- PUT    `/cart/update`
- DELETE `/cart/remove`
- DELETE `/cart/clear`

---

## Checkout

- POST `/checkout`

---

## Orders (Customer)

- POST `/orders`
- GET `/orders`
- GET `/orders/:id`

---

## Restaurant Orders

- GET `/restaurant/orders` (excludes unpaid `created` orders, newest first, customer populated)
- PUT `/restaurant/orders/:id/accept` (`placed` → `accepted`)
- PUT `/restaurant/orders/:id/reject` (body: `{ reason, note? }`; `placed` → `rejected`)
- PUT `/restaurant/orders/:id/status` (body: `{ status }`; `accepted` → `preparing` → `out_for_delivery` → `delivered`)

---

## Admin (Restaurants & Approvals)

- GET  `/admin/restaurants?page=&limit=&isApproved=&isActive=&search=`
  - `ownerId` populated with `name email phone`.
  - `search` matches restaurant name or owner name/email; regex input is escaped.
  - `isApproved` / `isActive` are optional booleans.
  - Defaults: `page=1`, `limit=10`, max `100`; newest first.
- POST `/admin/restaurants/:id/approve` (sets `isApproved: true`, `isActive: true`)
- POST `/admin/restaurants/:id/reject` (sets `isApproved: false`, `isActive: false`)
- PUT  `/admin/restaurants/:id/deactivate` (sets `isActive: false`)
- GET  `/restaurant` (Admin view all)
- GET  `/restaurant/:id` (Admin view one)
- PUT  `/restaurant/:id` (Admin update)
- DELETE `/restaurant/:id` (Admin delete)

`POST /admin/restaurants` is intentionally not implemented. The admin UI does
not expose an Add Restaurant action.

---

## Admin (Orders & Analytics)

- GET `/admin/orders?page=&limit=&status=&restaurantId=&search=&from=&to=`
  - Excludes unpaid `created` orders, newest first.
  - Populates customer (`name email phone`) and restaurant (`name`).
  - Defaults: `page=1`, `limit=20`, max `100`.
  - `search` matches an order ObjectId, customer name/email, or restaurant name.
  - `from` / `to` accept ISO dates; date-only values are expanded to UTC start
    and end of day.
- GET `/admin/stats?range=7d|30d|90d`
  - `totals` is an all-time snapshot: non-`created` orders, delivered revenue,
    user count, active restaurants and pending approvals (rejected excluded).
  - `rangeTotals`, `series`, `statusBreakdown` and `topRestaurants` are scoped to
    the requested range.
  - `series` is zero-filled daily, UTC, ascending.
  - Revenue only counts `delivered` orders.
  - `topRestaurants` returns the top five by delivered revenue with names.

---

## Admin (Users)

- POST `/users`
- GET  `/users`
- GET  `/users/:id`
- PUT  `/users/:id`
  - Admin self-protection: if the target is the authenticated admin, changes to
    `role` or `isActive` are rejected with `400`.
- DELETE `/users/:id`

---

## Payment Methods

- GET    `/payment-methods`
- POST   `/payment-methods`
- PUT    `/payment-methods/:id`
- DELETE `/payment-methods/:id`

---

## Notifications

- GET    `/notifications`
- POST   `/notifications`
- PUT    `/notifications/read-all`
- PUT    `/notifications/:id/read`
- DELETE `/notifications/:id`

---

## Payment

- POST `/payment/webhook`

---

# 🔐 Authentication & Access Model

- JWT stored in HTTP-only cookies
- Role-based access: customer, restaurantOwner, admin
- Ownership enforced via `ownerId`

---

# ⚙️ Background Processes / Async Behavior

## Payment

- Checkout → payment initiated
- Webhook → confirms success/failure
- Orders updated after confirmation

---

## Order Processing

- Validate cart
- Split by restaurant
- Create orders (transaction)
- Link payment

---

# 📐 Invariants

- Orders are immutable after creation
- Cart is mutable, order is snapshot
- Payment verified server-side only
- Ownership must always be enforced
- Role checks enforced in middleware
- Price frozen at order creation
- Orders must link to payment
- Invalid state transitions are forbidden