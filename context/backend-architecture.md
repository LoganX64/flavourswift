# Backend Architecture

This document defines the backend architecture of the multi-restaurant food ordering system, including API design, data models, system boundaries, authentication model, and invariants.

---

# 🧱 Stack Overview

| Layer      | Technology        | Role                            |
| ---------- | ----------------- | ------------------------------- |
| Backend    | Node.js + Express | REST API server, business logic |
| Database   | MongoDB           | Primary data store              |
| Validation | Zod               | Request validation              |
| Auth       | JWT (cookies)     | Authentication & authorization  |
| Linting    | ESLint            | Code quality enforcement        |

---

# 📦 System Boundaries

| Folder         | Responsibility                                     |
| -------------- | -------------------------------------------------- |
| `routes/`      | Defines API endpoints and maps them to controllers |
| `controllers/` | Handles HTTP requests/responses only               |
| `services/`    | Core business logic                                |
| `models/`      | MongoDB schemas                                    |
| `middleware/`  | Auth, authorization, error handling                |
| `utils/`       | Helpers (JWT, response formatting)                 |
| `config/`      | DB connection, env config                          |

### Rule

- Business logic must NEVER exist in controllers or routes.

---

# 🗄️ Database Schema

## users

- \_id
- name
- email
- password (bcrypt hash, `select: false`)
- role (customer | restaurantOwner | admin)
- profileImage
- phone
- isActive
- resetPasswordToken (SHA-256 hash, `select: false`)
- resetPasswordExpires (`select: false`)
- createdAt
- updatedAt

---

## login_attempts

Per-account failed-login counter . Keyed by normalised email so unknown
addresses are tracked identically to real ones.

- \_id
- email (unique, lowercased)
- failedAttempts
- firstFailedAt
- lastFailedAt
- lockedUntil (null when not locked)
- expiresAt (TTL index with `expireAfterSeconds: 0`)

---

## addresses

- \_id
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

- \_id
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

- \_id
- restaurantId
- name
- description
- isActive
- createdAt
- updatedAt

---

## menu_items

- \_id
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

`image` is an optional absolute `http://` or `https://` URL. Menu images are
URL-only: there is no multipart menu upload. Cloudinary uploads remain limited
to profile images; menu image URLs are only passed to the best-effort
`deleteImage` cleanup when an item is updated or deleted.

Menu image cleanup is ordered after the database write: `PUT /menus/:id`
persists the new image before deleting the previous asset, and
`DELETE /menus/:id` soft-deletes the item before deleting its image. A failed
write therefore leaves the row and its image intact.

Profile-image uploads (`POST /users/profile-image`) are content-validated before
Cloudinary: `utils/image-validation.ts` decodes the buffer with `sharp`, allows
only JPEG/PNG/WebP/GIF, rejects SVG, caps decoded pixels at 25MP (GIF frames
included), and re-encodes the image to strip metadata and polyglot payloads. The
multer 5MB limit and declared-MIME check remain only as cheap pre-filters.
Cloudinary is also restricted to `resource_type: 'image'` with the same
`allowed_formats`.

---

## carts

- \_id
- userId
- items: [
  - menuItemId
  - restaurantId
  - name
  - price
  - quantity
    ]
- updatedAt

Names and prices are display caches only: `GET /cart` rehydrates them from the
current `MenuItem` and persists refreshed values. Images and restaurant names
are always derived on read, never stored. Guest carts are never written to
MongoDB: only `{ menuItemId, quantity }` lives in browser `localStorage`, and
the server prices it on demand through `POST /cart/quote`.

---

## orders

- \_id
- userId
- restaurantId
- paymentId
- items: [
  - menuItemId
  - name
  - priceAtOrder
  - quantity
    ]
- subtotal
- deliveryFee
- taxAmount
- totalAmount (`subtotal + deliveryFee + taxAmount`)
- deliveryInstructions (optional, max 300 chars)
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

- \_id
- userId
- orderIds[]
- amount
- status (PENDING | SUCCESS | FAILED | CANCELLED)
  - `CANCELLED` means the customer cancelled the unpaid order group through
    `PUT /orders/:id/cancel`; `FAILED` remains a gateway/demo payment failure.
- finalizationState (NONE | APPLYING | COMPLETE)
  - `NONE` — still `PENDING`, or terminal from the transaction path/legacy data.
  - `APPLYING` — the standalone-MongoDB fallback claimed the terminal status but
    the order/cart writes are not confirmed. Startup/lazy reconciliation repairs
    it idempotently.
  - `COMPLETE` — terminal status and every side effect are committed.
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

- POST `/auth/register` (customer or restaurant owner only; admins are seed-provisioned)
- POST `/auth/register-restaurant` (atomic owner + restaurant onboarding; public, IP-rate-limited)
- POST `/auth/login`
- POST `/auth/logout`
- GET `/auth/me` (session probe: returns `200` with `data: null` when signed out)
- POST `/auth/forgot-password`
- POST `/auth/reset-password/:token`
- PUT `/auth/update-password`

### Restaurant onboarding

`POST /auth/register-restaurant` accepts `{ owner, restaurant }`
(`restaurantOwnerRegistrationSchema`; `restaurant` is validated with the strict
`restaurantCreateSchema`). `registerRestaurantOwner` creates the
`restaurantOwner` account and its restaurant inside
`withDemoCapLock('restaurants', ...)`: on a replica set both inserts share one
transaction, and on standalone/dev MongoDB a failure after the owner insert
compensating-deletes the owner. The restaurant is created unapproved so an admin
must approve it, and the endpoint does **not** set a cookie — the owner is
redirected to login after onboarding. It returns `201 { user, restaurant,
resumed }` (public user projection).

The flow is resumable for accounts created by the old multi-request frontend:
retrying with an existing `restaurantOwner` email, the correct password, and no
restaurant creates the missing restaurant and returns `resumed: true`. An owner
who already has a restaurant gets `409 You already have a restaurant. Please log
in.`; a wrong password or any other duplicate email gets the generic `409 An
account with this email already exists`, so the endpoint does not confirm an
existing account. The route shares the 10-attempts / 15-minutes per-IP auth
limiter.

Login returns user data while the JWT is issued only in the HTTP-only cookie.
The cookie's `expires` is derived from the signed JWT's `exp` claim, so
`JWT_EXPIRES_IN` controls both lifetimes. Cookie options live in
`utils/authCookie.ts`, and set/clear use the same attributes (`httpOnly`,
`secure` in production, `SameSite=Strict`, `Path=/`).
Failed logins are counted per normalised email in `login_attempts` (model
`LoginAttempt`, TTL-cleaned). Five consecutive failures lock the address for
15 minutes; further failures double the lock up to 24 hours. Unknown addresses
are tracked identically, so the generic `429` cannot enumerate accounts. A
successful login deletes the counter, failures older than 15 minutes are
forgotten, and the account owner receives one in-app `warning` notification when
the lock first engages .
Password reset is a development-only capability until email delivery exists.
Both endpoints return `503` unless `ENABLE_DEV_PASSWORD_RESET=true` **and**
`NODE_ENV` is not `production`; the service layer enforces the gate, so a
disabled capability cannot generate, log, or consume a token even through an
internal caller. When enabled, `POST /auth/forgot-password` always answers `200`
with the same generic message whether or not the email is registered; it
stores a one-hour token only for existing accounts and never returns the token
over HTTP. Outside tests the token is written to the server log so the developer
flow works without email delivery. Requests are limited per IP and per
normalised email. `resetUserPassword` claims the token and writes the new
password in a single atomic `findOneAndUpdate` (token hash + future expiry in the
filter, `$set` password, `$unset` reset fields, `$inc` `tokenVersion`), so a
token is single-use even under concurrent requests and a crash cannot leave it
reusable.
User-facing responses use an explicit public projection; `password`,
`tokenVersion`, and the reset-token fields are `select: false` and are stripped
by model transforms.
`POST /auth/logout` revokes server-side sessions and clears the cookie; it uses
`optionalAuthenticate` so an already-expired token can still be cleared.

---

## System

- GET `/health` — liveness probe; `200` when MongoDB is connected, `503` otherwise.
- GET `/health/ready` — readiness probe; `200 READY` only when MongoDB is connected
  and shutdown has not started, otherwise `503 NOT_READY` with `database` and
  `shuttingDown` fields. Platform probes skip the global rate limiter.
- GET `/favicon.ico` — returns `204 No Content`. The React app on Vercel owns
  the real icon (`/favicon.svg`); this only stops browser/crawler probes of the
  API origin from logging a noisy `404`.
- Unknown `/api/*` routes return `404 { success: false, message: 'Not found' }`
  as JSON from a catch-all handler placed after all API routes and before the
  error handler. Non-API paths are left to the Vercel SPA rewrite.

---

## User Profile

- GET `/users/me`
- PUT `/users/me`
- POST `/users/profile-image`

---

## Address

- GET `/addresses`
- POST `/addresses`
- GET `/addresses/:id`
- PUT `/addresses/:id`
- DELETE `/addresses/:id`

---

## Restaurants (Customer / Public Catalog)

- GET `/restaurants` — `pincode`, `search`, `cuisine` (repeatable),
  `minRating`, `maxDeliveryFee`, `maxDeliveryTime`, `sort`
  (`rating` | `delivery_time` | `name` | `newest`), `page`, `limit`
- GET `/restaurants/search?q=` — searches public restaurants and menu items;
  returns `{ restaurants, menuItems, totalRestaurants, totalMenuItems, limits, hasMore }`.
  Results are hard-capped at 10 restaurants and 20 menu items; menu items match
  the query independently and their owning restaurant is joined with `$lookup`
  and required to be approved + active.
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
- Cuisine facets are scoped to the active non-cuisine filters (pincode, search,
  rating, fee, time), trimmed and grouped case-insensitively, and capped at 50
  values (`CUISINE_FACET_LIMIT`) by restaurant count. The cuisine selection is
  excluded from the facet match so choosing one cuisine never hides the others.
- All query params are validated with strict Zod schemas; search text is
  regex-escaped before building a `RegExp`.
- Search results are hard-capped (10 restaurants, 20 menu items) and report
  `total*`/`hasMore`, so a broad query cannot return the catalog.
- Missing fields on pre-existing documents are normalized (`deliveryFee 2.99`,
  `estimatedDeliveryTime 30`, `isVeg false`, `tags []`).

---

## Menus (Public Catalog)

- GET `/menus` — `search`, `category`, `isVeg`, `minPrice`, `maxPrice`,
  `restaurantId`, `sort` (`newest` | `price_asc` | `price_desc` | `name`),
  `page`, `limit`
- GET `/menus/:id` — public item by id; only available, non-deleted items from
  approved/active restaurants are returned, otherwise `404`

The owner-scoped `GET /menus/me` remains unchanged and includes sold-out items.
The public catalog never includes items from non-public restaurants.

---

## Restaurant (Owner)

- POST `/restaurant`
- GET `/restaurant/me`
- PUT `/restaurant/me`
- GET `/restaurant/earnings`

---

## Menus

- GET `/menus`
- GET `/menus/me` (owner-scoped, includes sold-out items)
- GET `/menus/:id`
- POST `/menus`
- PUT `/menus/:id`
- DELETE `/menus/:id`

`POST /menus` and `PUT /menus/:id` accept JSON bodies. `image` is optional and
must start with `http://` or `https://`; an empty value means "keep the current
image" on update. Non-http(s) URLs are rejected with `400`. Menu updates are
never capped.

---

## Categories

- POST `/categories`
- GET `/categories`
- GET `/categories/me` (owner-scoped)
- GET `/categories/restaurant/:restaurantId`
- PUT `/categories/:id`
- DELETE `/categories/:id`

`GET /categories/restaurant/:restaurantId` is public but only returns categories
when the restaurant is `isApproved: true` and `isActive: true`; otherwise it
returns `404` so the taxonomy of a pending, rejected, or deactivated restaurant
cannot be enumerated. The owner-scoped `GET /categories/me` is unaffected and
still works for non-public restaurants.

---

## Demo Limits

`backend/src/utils/demo-limits.ts` is the single source of truth. The demo caps
keep a shared installation from growing without bound:

| Scope                                    | Cap | Environment override                 |
| :--------------------------------------- | :-- | :----------------------------------- |
| Restaurants (all documents)              | 10  | `DEMO_MAX_RESTAURANTS`               |
| Active categories per restaurant         | 10  | `DEMO_MAX_CATEGORIES_PER_RESTAURANT` |
| Non-deleted menu items per restaurant    | 10  | `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT` |
| Orders per customer (lifetime)           | 20  | `DEMO_MAX_ORDERS_PER_CUSTOMER`       |
| Customer accounts                        | 20  | `DEMO_MAX_CUSTOMERS`                 |
| Restaurant owner accounts (self-service) | 20  | `DEMO_MAX_OWNERS`                    |
| Active addresses per user                | 5   | `DEMO_MAX_ADDRESSES_PER_USER`        |
| Payment methods per user                 | 5   | `DEMO_MAX_PAYMENT_METHODS_PER_USER`  |
| User-created notifications per account   | 50  | `DEMO_MAX_NOTIFICATIONS_PER_USER`    |

- Caps are enforced in `restaurant.service.ts`, `category.service.ts`,
  `menu.service.ts`, `order.service.ts`, `user.service.ts`,
  `address.service.ts`, `paymentMethod.service.ts` and
  `notification.service.ts`, never only in the UI. Restaurant onboarding calls
  the exported `insertRestaurantWithinCap(ownerId, data, session)` helper from
  `restaurant.service.ts`, so the single onboarding endpoint shares the same
  cap and validation path as the normal create endpoint.
- Admin accounts are seed-provisioned and bypass the user caps. Customers and
  self-service `restaurantOwner` accounts registered through `/auth/register`
  are capped per role (`customers` / `owners` lock scopes).
- `createAddress` counts only active (`isActive: true`) addresses, so deleting
  and re-adding stays possible; `addPaymentMethod` counts every stored method.
- `POST /notifications` uses the capped `createUserNotification`. The internal
  `createNotification` stays uncapped for system callers (order lifecycle and
  failed-login lockout), because notifications there are best-effort side
  effects that must never fail a committed order or login flow.
- Only creates are capped. Updates, deletes and soft deletes are not.
- **Concurrency:** the capped creates call
  `utils/demo-cap-lock.ts#withDemoCapLock(key, work)`. On a replica set the
  callback runs inside a transaction that increments a per-scope `DemoLock`
  document first, so a concurrent cap operation on the same scope hits a write
  conflict and the driver's `withTransaction` retries against committed data.
  The count is always recomputed, so soft deletes and reactivations cannot
  drift it. Standalone dev MongoDB (no transactions) serialises the same scope
  with an in-process keyed mutex; production refuses the fallback and returns
  `500` without a replica set, matching checkout.
- Checkout reserves one slot per order it will insert
  (`orderCount + groups.size - 1`), and concurrent checkouts for one customer
  are serialised by the `uniq_pending_payment_per_user` partial unique index:
  the loser resumes the winner's pending payment instead of adding orders.
- Categories count when `isActive: true`; creating or reactivating beyond the
  cap returns `409`.
- Menu items count when `isDeleted !== true`.
- The order cap is a **lifetime** cap: every order the customer has placed
  counts, including `cancelled` and `rejected` orders, so cancelling does not
  free a slot . The `409` message states this explicitly.
- Cap failures return `409` with the documented message, e.g.
  `Demo limit reached: at most 10 menu items per restaurant.`
- Invalid or non-positive environment values fall back to the documented
  default for that scope.

---

## Demo Seed

`backend/src/scripts/seed-demo.ts`, run from `backend/` with
`npm run seed:demo`:

- Idempotent: the default run only upserts demo records by natural keys (user
  `email`, restaurant `ownerId`, category/menu `{ restaurantId, name }`,
  address `{ userId, label }`, payment method `{ userId, token }`, fixed
  ObjectIds for orders/payments/notifications) and empties the demo cart
  without deleting it.
- `--reset` deletes only demo-scoped records (the demo user emails, restaurants
  owned by demo owners, their categories/menu items, and demo user-scoped
  orders, payments, notifications, cart, addresses and payment methods) before
  reinserting. Non-demo records are never deleted.
- Passwords use `bcrypt.hash(password, 10)` and are reset to the documented
  values on every run.
- Demo accounts cannot change their password. `updateUserPassword` throws `403`
  for demo emails, `requestPasswordReset` returns no token, and
  `resetUserPassword` excludes `DEMO_USER_EMAILS` in its atomic filter. The
  shared list lives in `backend/src/utils/demo-accounts.ts` and mirrors
  `frontend/src/utils/demo-accounts.ts`.
- Production seeding requires `DEMO_ADMIN_PASSWORD` (at least 16 characters)
  from the deployment secret manager; it is never printed by the seed script.
  Customer and owner demo accounts are intended for a dedicated walkthrough
  deployment isolated from real customer data.
- Seeds 3 approved restaurants in pincode `110001`, 4 categories and 8 menu
  items each, orders/payments covering every status, customer notifications
  covering all 4 types, two addresses and two payment methods. One `PENDING`
  payment intentionally keeps the demo cart locked.
- Demo images are external Pexels URLs. The seed validates nothing at runtime;
  URLs are curated links checked to return HTTP 200 with an image content type.
- The seed is the only writer of demo data. No endpoint creates or deletes demo
  records, and there is no schema flag marking them.

---

## Cart

Guests keep a browser-only cart of `{ menuItemId, quantity }` pairs in
`localStorage`; the server prices it without an account. All other cart routes
are customer-only (`authenticate` + `authorize('customer')`).

- POST `/cart/quote` — public; `{ items }` (max 100 lines, quantities
  `1–99`, duplicates summed). Rehydrates names/images/prices/availability from
  the database and returns the same `{ groups, summary, pendingPayment: null }`
  envelope plus `removedItemIds` for menu items that no longer exist.
- GET `/cart` — returns `{ groups, summary, pendingPayment }`
  - Groups are split by restaurant and include current item name/image/price,
    line totals, per-group subtotal/delivery fee/tax/total.
  - Unavailable/deleted items and inactive restaurants stay visible with
    `isAvailable: false` and are excluded from group and summary totals.
  - `pendingPayment` is the customer's latest `PENDING` payment or `null`.
- POST `/cart/merge` — customer-only; `{ items }` merges a guest cart into
  the MongoDB cart after login. Existing quantities are added and capped at
  `99`; unavailable/deleted items and items from non-public restaurants are
  skipped and returned as `skippedItemIds` instead of failing the merge.
- POST `/cart/add` — `{ menuItemId, quantity }`; item must be available, not
  deleted and belong to an approved + active restaurant; quantity `1–99`.
- PUT `/cart/update` — `{ menuItemId, quantity }`; quantity `0` removes the
  line, above `99` is rejected.
- DELETE `/cart/remove` — `{ menuItemId }`
- DELETE `/cart/clear`

All mutations return the updated `GET /cart` envelope. While a payment is
`PENDING`, `/cart/merge` and every other mutation returns `409` with
`Complete or cancel the pending payment before changing the cart.`

---

## Pricing

`backend/src/utils/pricing.ts` is the single source of truth:

- Delivery fee: the restaurant's own `deliveryFee`; legacy documents fall back
  to `DELIVERY_FEE_PER_RESTAURANT` (default `2.99`).
- Tax: `TAX_RATE` (default `0.05`) applied to each restaurant subtotal.
- Money is rounded to two decimals at the final step.
- Each restaurant order stores its own breakdown; the payment amount is the sum
  of the split order totals.
- `itemCount` includes unavailable quantities; monetary totals exclude them.
- The frontend never sends or computes prices, fees or totals.

---

## Checkout

- POST `/checkout` — customer only; body
  `{ addressId, deliveryInstructions? }` (instructions max 300 chars).
  - Revalidates the user's `name` and `phone`, address ownership, cart
    contents, restaurant approval/activity and menu item availability/deletion.
  - Re-reads the referenced menu items and restaurants **inside the checkout
    transaction** immediately before the inserts and revalidates
    `isApproved`/`isActive`/`isAvailable`/`isDeleted`, item price and delivery
    fee . Any drift aborts with `409` before an order is written, so an
    immutable order snapshot can never reference a now-private restaurant or a
    stale price. The two transaction reads are sequential because concurrent
    first operations on one session would both try to start the transaction.
  - Creates one immutable order per restaurant with item/price/address
    snapshots, then one `PENDING` mock payment for the group.
  - Returns `201` with `{ payment, orders, resumed: false }` for a new checkout.
  - Returns `200` with the existing pending payment and `resumed: true` when a
    `PENDING` payment already exists; no duplicate orders are created.
  - Never clears the cart; only payment success does that.

---

## Orders (Customer)

Customer-only (`authenticate` + `authorize('customer')`).

- POST `/orders` — same handler as `POST /checkout`
- GET `/orders` — a paginated page of the authenticated customer's own orders,
  newest first.
  - Query: `page` (default 1), `limit` (default 5, max 50), `group`
    (`all | active | delivered | closed | past`), `search` (restaurant name or
    full order id) and `restaurantId`. Unknown keys are rejected with `400`.
  - Returns `{ orders, total, page, limit, totalPages }`.
  - `restaurantId` is populated with `name imageUrl`.
  - The `all` group includes every status, including unpaid `created` and
    `cancelled` orders.
  - Legacy orders return safe fallbacks: `subtotal ?? totalAmount`,
    `deliveryFee: 0`, `taxAmount: 0`.
- GET `/orders/:id` — one customer-owned order with the same populated shape.
  - `400 Invalid order ID` for malformed ids; `404` for missing or another
    customer's order.
- PUT `/orders/:id/cancel` — cancel an unpaid customer order.
  - Ownership is derived from the session and enforced in the query.
  - Allowed only while the target order is `created`; any later status returns
    `409 Order can no longer be cancelled.`
  - When `paymentId` exists, every order in that payment group that is still
    `created` is cancelled and the payment becomes `CANCELLED`. A `SUCCESS`
    payment blocks cancellation.
  - Without a payment, only the single order is cancelled.
  - Repeats on an already-cancelled order with a `CANCELLED` payment return the
    current state with `alreadyCancelled: true` and create no duplicate
    notifications.
  - The cart is never touched.

Order transitions and payment finalization send best-effort customer
notifications after commit. Failures are caught and logged; they never roll back
the transition or alter the HTTP response.

---

## Restaurant Orders

- GET `/restaurant/orders?page=&limit=&group=&status=&search=`
  - Paginated newest first (`createdAt`, then `_id`), customer populated, and
    unpaid `created` orders excluded.
  - `group` is `all` (default), `live` (`placed|accepted|preparing|out_for_delivery`),
    or `history` (`delivered|rejected|cancelled`); `status` narrows within the group.
  - `search` matches a full order id or the customer's name/email; regex input is escaped.
  - Returns `{ orders, total, page, limit, totalPages }`; defaults `page=1`,
    `limit=20`, max `50`.
- PUT `/restaurant/orders/:id/accept` (`placed` → `accepted`)
- PUT `/restaurant/orders/:id/reject` (body: `{ reason, note? }`; `placed` → `rejected`)
- PUT `/restaurant/orders/:id/status` (body: `{ status }`; `accepted` → `preparing` → `out_for_delivery` → `delivered`)
- GET `/restaurant/earnings` — delivered earnings use the food subtotal
  (`order.subtotal ?? order.totalAmount`) and never include tax or delivery fees.
  Admin platform revenue continues to use gross `totalAmount`.

Owner transitions keep their existing HTTP contracts. After a successful
accept/reject/status transition, the customer receives one notification
(`Order accepted`, `Order rejected`, `Preparing your order`, `On the way`,
`Order delivered`). Forward transitions use a compare-and-set filtered on the
expected current status; concurrent losers receive `409` and no duplicate
notification is sent.

---

## Admin (Restaurants & Approvals)

- GET `/admin/restaurants?page=&limit=&isApproved=&isActive=&search=`
  - `ownerId` populated with `name email phone`.
  - `search` matches restaurant name or owner name/email; regex input is escaped.
  - `isApproved` / `isActive` are optional booleans.
  - Defaults: `page=1`, `limit=10`, max `100`; newest first.
- POST `/admin/restaurants/:id/approve` (sets `isApproved: true`, `isActive: true`)
- POST `/admin/restaurants/:id/reject` (sets `isApproved: false`, `isActive: false`)
- PUT `/admin/restaurants/:id/deactivate` (sets `isActive: false`)
- Each action writes an `AuditLog` entry (`restaurant.approve` / `.reject` /
  `.deactivate`) with actor, before/after snapshots, changed fields, IP,
  user agent, and request id. A missing restaurant is audited as a failure and
  returns `404`. Audit write failures are logged but do not roll back the
  already-committed action.
- GET `/restaurant` (Admin view all)
- GET `/restaurant/:id` (Admin view one)
- PUT `/restaurant/:id` (Admin update)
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
- GET `/users?page=&limit=&search=&role=&isActive=`
  - Admin-only, paginated newest first (`createdAt`, then `_id`).
  - `search` matches name or email (escaped); `role` and `isActive` are optional.
  - Returns `{ users, total, page, limit, totalPages }`; defaults `page=1`,
    `limit=10`, max `100`. Only public user fields are returned.
- GET `/users/:id`
- PUT `/users/:id`
  - Accepts `name`, `phone`, `isActive`, and `currentPassword`.
  - `role` is rejected by strict validation (`400`); privilege changes go through
    the dedicated endpoint below.
  - Any `isActive` change requires the acting admin's own `currentPassword`
    (bcrypt-verified). Deactivating another admin also evicts every session of
    that account via `tokenVersion`.
  - Admin self-protection: changing your own `isActive` is rejected with `400`.
  - Successful updates write a `user.update` audit entry with before/after
    snapshots and `changedFields`; self-lockout attempts, wrong passwords,
    missing users, and unexpected failures are audited as `failure`.
- PUT `/admin/users/:id/role`
  - Body: `{ role: 'customer' | 'restaurantOwner' | 'admin', currentPassword }`.
  - Requires the acting admin's own password (re-authentication) so a stolen
    session cookie alone cannot mint another admin.
  - Rejects self role changes with `400`; writes a `user.role` audit entry with
    `changedFields: ['role']`. Failures (wrong password, self-change, missing
    user, last-admin demotion) are audited too.
  - The admin plane always keeps at least one active admin: self-changes are
    blocked and a demotion/deactivation that would leave zero active admins
    returns `409`.
- DELETE `/users/:id`
  - Soft-deletes by setting `isActive: false`.
  - Rejects self-deletion (`400`). Deactivating an admin requires
    `currentPassword` in the optional JSON body.
  - Writes a `user.delete` audit entry with before/after state; missing users and
    failed re-authentication are audited as a failure.

---

## Admin Audit Log

- GET `/admin/audit-logs?page=&limit=&action=&targetType=&targetId=&actorId=&outcome=&from=&to=`
  - Admin-only; newest first (`createdAt`, then `_id`).
  - `action`: `restaurant.approve`, `restaurant.reject`, `restaurant.deactivate`,
    `user.update`, `user.role`, `user.delete`.
  - `targetType`: `user` | `restaurant`; `outcome`: `success` | `failure`.
  - `from` / `to` accept ISO dates; date-only values expand to UTC start/end of day.
  - Defaults: `page=1`, `limit=20`, max `100`. Invalid or unknown filters return `400`.
  - `actorId` is populated with `name email role`.
- `AuditLog` fields: `actorId`, `action`, `targetType`, `targetId`, `outcome`,
  `before`, `after`, `changedFields`, `error`, `ip`, `userAgent`, `requestId`,
  `createdAt`.
- Retention: TTL index on `createdAt` controlled by `AUDIT_LOG_RETENTION_DAYS`
  (default `365`).
- Every request receives a correlation id: a well-formed inbound `X-Request-Id`
  is preserved; otherwise a UUID is generated. The id is echoed in the
  `X-Request-Id` response header and stored on audit entries.

---

## Payment Methods

- GET `/payment-methods`
- POST `/payment-methods`
- PUT `/payment-methods/:id`
- DELETE `/payment-methods/:id`

---

## Notifications

- GET `/notifications?page=&limit=`
  - Paginated newest first (`createdAt`, then `_id`).
  - Returns `{ notifications, total, page, limit, totalPages }`; defaults
    `page=1`, `limit=20`, max `50`.
- POST `/notifications`
- PUT `/notifications/read-all`
- PUT `/notifications/:id/read`
- DELETE `/notifications/:id`

Order lifecycle services create customer notifications automatically through
`order-notification.service.ts`:

- `placed` (one per restaurant order after a successful payment)
- `accepted`, `rejected` (with reason), `preparing`, `out_for_delivery`,
  `delivered`
- `cancelled` (one per order that actually transitioned from `created`)
- `payment_failed` (one per failed payment group)

Messages use the restaurant name, are scoped to the order owner, and are
created after the transaction commits. The helper catches and logs failures, so
notifications are best-effort and idempotent repeats never duplicate them.

---

## Payment

- GET `/payments/:id` — customer-owned payment status (`orders` populated).
  A terminal payment left in `finalizationState: 'APPLYING'` by the
  standalone fallback is reconciled before it is returned.
- POST `/payments/:id/demo-confirm` — customer-owned demo payment; body
  `{ outcome: 'SUCCESS' | 'FAILED' }`. Returns `404 Demo payments are disabled`
  unless `ENABLE_DEMO_PAYMENTS=true`.
- POST `/payments/webhook` — no session; requires the `x-mock-webhook-secret`
  header to match `MOCK_WEBHOOK_SECRET` (constant-time comparison). Body
  `{ paymentId, status }`.
- Demo-confirm and the webhook share `finalizePayment`, so both are idempotent:
  repeated calls return the current state with `alreadyProcessed: true`. A
  replay of an interrupted fallback claim finishes the pending order/cart writes
  before returning.

---

# 🔐 Authentication & Access Model

- JWT stored in HTTP-only cookies. `JWT_EXPIRES_IN` (default `7d`) sets the
  token lifetime and the cookie expiry is taken from the token's `exp` claim.
- The session JWT is read **only** from the `token` cookie. `authenticate` and
  `optionalAuthenticate` deliberately ignore `Authorization: Bearer`, so the web
  client has a single auth transport and no JS-readable copy of the token. A
  future native/mobile client would need a separate, versioned token flow rather
  than reusing the cookie session.
- In the Render/Vercel deployment, Vercel proxies `/api/*` to Render through the
  literal `routes` in `frontend/vercel.mjs` (with `${VITE_API_URL}` expanded
  from the project environment) so browser requests remain same-origin and the
  strict HTTP-only cookie works on the free platform domains. `VITE_API_URL` is
  a request-time proxy target, not a browser API base. `utils/cors.ts` builds the allowlist from comma-separated
  `FRONTEND_URL` origins (normalised to `scheme://host[:port]`); production has
  no localhost fallback, fails closed, and refuses to start unless every entry is
  a bare HTTPS origin. Anchored `CORS_ORIGIN_PATTERNS` are the only way to allow
  preview domains with credentials; rejected origins are logged.
- Every authenticated request reloads the user's current `role`, `isActive`, and
  `tokenVersion` from MongoDB so deactivation, demotion, and revocation take
  effect immediately.
- Each JWT carries the account's `tokenVersion`. Logout, authenticated password
  change, password reset, and admin deactivation/delete increment it; tokens
  with an older version are rejected. A password change reissues a token for the
  current device. Because the counter is account-wide, logout and password
  changes end **all** sessions for that account.
- Role-based access: customer, restaurantOwner, admin
- Privilege-plane changes (grant/revoke admin, activate/deactivate an account)
  require the acting admin's own password, and the admin plane always keeps at
  least one active admin. See **Admin (Users)**.
- Ownership enforced via `ownerId`
- Cart, checkout, order and payment-status routes are customer-only; the
  mock webhook is authenticated by its shared secret instead of a session

---

# ⚙️ Background Processes / Async Behavior

## Payment

- Checkout creates one `PENDING` mock payment for all split orders
- Demo-confirm or the secret-verified webhook finalizes it
- `SUCCESS` → payment `SUCCESS`, `created` orders become `placed`, cart cleared
- `FAILED` → payment `FAILED`, `created` orders become `cancelled`, cart kept
- Customer cancellation of an unpaid order → payment `CANCELLED`, every
  still-`created` order in the group becomes `cancelled`, cart kept
- Finalization and cancellation are server-side only and idempotent
- Standalone-MongoDB fallback (development only): the terminal status and
  `finalizationState: 'APPLYING'` are claimed atomically, then the order/cart
  writes run idempotently and the payment is marked `COMPLETE`. A crash leaves
  a resumable `APPLYING` payment instead of mismatched orders. `server.ts` runs
  `reconcilePaymentFinalizations()` after `connectDB()` and before listening;
  payment reads and finalisation replays also reconcile lazily. Production still
  refuses to run without a replica set.
- Customer notifications are created after commit and are best-effort

---

## Order Processing

- Validate profile (name + phone), address ownership and cart contents
- Revalidate restaurant approval/activity and item availability/deletion
- Re-read the catalog inside the checkout transaction and abort with `409` if
  visibility, availability, item price or delivery fee changed
- Calculate totals with `utils/pricing.ts` and split by restaurant
- Create one immutable order per restaurant with price/address snapshots
- Create/link the `PENDING` payment (transactional where supported)
- Clear the cart only after payment success
- Cancellation is a status-only transition before placement; it never mutates
  order items, prices or the cart
- Cancellation and payment finalisation both claim the payment with a
  compare-and-set on `status: 'PENDING'`, so only one can commit; the loser
  returns the committed state (`alreadyProcessed`) or `409`

---

## Security Headers

- `middleware/security.middleware.ts` applies `helmet` before logging, CORS,
  rate limiting and all routes.
- `nosniff`, frameguard (`SAMEORIGIN`), referrer policy (`no-referrer`), COOP
  and CORP stay enabled; `X-Powered-By` is disabled.
- HSTS (`max-age=15552000; includeSubDomains`) is emitted only when
  `NODE_ENV=production`, so local HTTP development is unaffected.
- Content-Security-Policy is intentionally omitted: this is a JSON API and the
  React frontend is served by Vercel, where CSP belongs.

---

## Logging & Observability

- `utils/logger.ts` is the only runtime logger. It writes one JSON object per
  line (`level`, `time`, `message`, redacted context) to `stdout`, with
  `warn`/`error` on `stderr`. `LOG_LEVEL` is `debug`|`info`|`warn`|`error`|
  `silent`; defaults are `debug` in development, `info` in production, and
  `silent` in tests.
- Keys matching password/secret/token/cookie/authorization/API-key/JWT/
  signature/credential are replaced with `[REDACTED]`; functions, symbols,
  cycles, and over-deep contexts are coerced or truncated instead of throwing.
- `middleware/requestLogger.middleware.ts` emits `request.completed` with the
  `requestId` (from `middleware/requestId.middleware.ts`), method, query-free
  path, status, duration, client IP, and authenticated `userId`. Health and
  `/favicon.ico` probes log at `debug`, 4xx at `warn`, and 5xx at `error`.
- The API route table is developer output: `logRoutes(app)` runs only when
  `DEBUG_ROUTES=true`. Do not log request bodies, query strings, cookies, or
  auth headers.
- `morgan` is not used. CLI-only scripts (seed, route table) may use
  `console.*` because their output targets a human terminal.

---

## Abuse Prevention

- `middleware/rateLimit.middleware.ts` applies layered per-IP limits using
  `express-rate-limit`:
  - 300 requests / 15 min on `/api/*` (health probes and CORS preflights are skipped)
  - 10 failed login attempts / 15 min per IP **and** per normalised email
  - 10 register / forgot-password / reset-password attempts / 15 min per IP
  - 10 forgot-password attempts / 15 min per normalised email
  - 30 webhook requests / min per IP
  - 60 public catalog/search requests / min per IP
- Per-account lockout complements the IP/email limiters: after 5
  consecutive failures the email is locked (15 min, doubling to a 24 h cap) and
  returns `429 { success: false, message: 'Too many failed login attempts. Please try again later.' }`.
- Rejections return `429 { success: false, message }` with standard
  `RateLimit-*` headers and `Retry-After`.
- The store is in-memory and per process; use a shared store before running
  multiple API instances.
- `trust proxy` is set from `TRUST_PROXY` (default `1` in production, `0`
  locally) so `req.ip` is the forwarded client IP behind Render/Vercel.

---

## Graceful Shutdown

- `server.ts` captures the HTTP server instance and registers
  `SIGTERM`/`SIGINT` handlers from `utils/gracefulShutdown.ts`.
- On a termination signal the process:
  1. sets a `shuttingDown` flag that makes `/health/ready` return `503`;
  2. stops accepting new connections with `server.close()`;
  3. closes idle keep-alive sockets with `server.closeIdleConnections()`;
  4. waits for in-flight requests to finish.
- After the HTTP server drains, Mongoose is closed with
  `mongoose.connection.close(false)` and the process exits `0`.
- A 15-second timeout forces `closeAllConnections()` and exits `1` if a request
  never finishes. Repeated signals are ignored.

---

# 📐 Invariants

- Orders are immutable after creation
- Cart is mutable, order is snapshot
- Payment verified server-side only
- Pricing is backend-authoritative; the frontend never computes money
- Cart clears only after payment success
- At most one `PENDING` payment may exist per customer; a partial unique index
  enforces this before the API begins accepting requests. Before rollout,
  resolve any legacy duplicate pending payments; index creation fails closed if
  duplicates already exist.
- Customers can cancel only their own `created` orders; `placed` and later
  statuses are immutable to customers
- Payment status transitions (`PENDING → SUCCESS | FAILED | CANCELLED`) are
  compare-and-set; cancellation and finalisation cannot both win
- Terminal payment side effects are idempotent and resumable: the transaction
  path commits `finalizationState: 'COMPLETE'` atomically, while the standalone
  fallback stays `APPLYING` until orders/cart are confirmed and is repaired by
  startup/lazy reconciliation
- Ownership must always be enforced
- Role checks enforced in middleware
- Price frozen at order creation; checkout revalidates the catalog inside the
  transaction and aborts with `409` on any drift before writing
- Orders must link to payment
- Invalid state transitions are forbidden
