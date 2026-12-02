# 30 — Demo Data / Sample Data

> **Status:** ✅ Completed — 2026-11-23.
> **Depends on:** Feature 29 complete.

Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Ship a repeatable demo dataset so an evaluator can log in and immediately see
every feature working: restaurants, food categories, menu items, orders in
every status, payments in every status, notifications and dashboard analytics.

This feature delivers:

- An idempotent CLI seed: `cd backend && npm run seed:demo`
- Three demo logins (customer, restaurant owner, admin) with fixed credentials
- Three approved demo restaurants with categories and menu items
- Demo orders, payments and notifications covering every status
- Menu item images switched from file upload to user-provided URLs
- Caps of **10 per type** on new restaurants, categories and menu items
- Demo credentials shown on the three login pages and documented in README

After this feature, the app has real data to browse, the owner dashboard has
orders to process, the admin dashboard has restaurants and revenue to review,
and the caps keep the demo dataset from growing unbounded.

---

## 🚦 Workflow Gate (STRICT)

This document is a specification, not an implementation artifact.

- Write the spec first.
- Do not implement until the decisions below are accepted.
- Do not write code or touch the database until this spec is agreed.
- One feature unit per change set; no unrelated refactors.

---

## 📌 Product Decisions (Confirmed 2026-11-23)

1. **Seeding method:** an idempotent CLI seed (`npm run seed:demo`). It
   preserves non-demo data and is safe to re-run. No admin dashboard button and
   no automatic seeding on app start.
2. **Data cap:** at most **10 per type** — 10 restaurants in total, 10 active
   categories per restaurant, 10 non-deleted menu items per restaurant.
3. **Demo logins:** one customer, one restaurant owner and one admin, with fixed
   documented credentials.
4. **Images:** URL only for restaurant covers and menu item images. Menu file
   upload is removed. Profile image upload stays unchanged.
5. **Sample orders:** seed orders, payments and notifications across all
   statuses so every dashboard looks real.
6. **Restaurant count:** three demo restaurants. Because `Restaurant.ownerId`
   is unique, three restaurants require three owner users: the primary demo
   owner plus two seed-only owners documented in README. This is what makes
   multi-restaurant split checkout demonstrable.
7. **One-time cleanup:** delete the two orphaned restaurants
   (`Gordon's Bistro`, `Demo` — missing `ownerId`, unapproved, invisible
   publicly) and any orphaned categories/menu items before seeding, so they do
   not consume cap slots or clutter the admin approval queue.
8. **Reset behavior:** `npm run seed:demo -- --reset` deletes only demo-scoped
   records first and then inserts the fresh dataset. Non-demo records are never
   deleted by the seed. Default (no flag) is a pure upsert.

---

## 🪪 Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `demo.customer@flavorswift.test` | `DemoCustomer123!` |
| Restaurant owner (primary) | `demo.owner@flavorswift.test` | `DemoOwner123!` |
| Admin | `demo.admin@flavorswift.test` | `DemoAdmin123!` |

Seed-only owners (documented in README, not shown on the login card):

| Restaurant | Email | Password |
| :--- | :--- | :--- |
| Bella Napoli | `demo.owner.bella@flavorswift.test` | `DemoOwnerBella123!` |
| Burger Barn | `demo.owner.burger@flavorswift.test` | `DemoOwnerBurger123!` |

Rules:

- Passwords are hashed with `bcrypt.hash(password, 10)`.
- Re-running the seed resets demo account credentials to the values above so
  the documented logins always work.
- Demo accounts are shared and cannot change their password. The backend
  rejects `PUT /auth/update-password` with `403`, `requestPasswordReset` issues
  no token, and the reset-token filter excludes demo emails. The customer,
  restaurant-owner and admin settings forms disable the password controls.
- The `.test` TLD is reserved for testing and cannot resolve in real DNS.

---

## 🍱 Seed Dataset

All demo restaurants are `isApproved: true`, `isActive: true`, pincode
`110001` (New Delhi). Pincode matters: the home page defaults the browsing
location to the customer's default address pincode, so the demo customer's
address must also be `110001` or the catalog filter hides the demo data.

### Restaurants

| Restaurant | Cuisine | Address | Fee | Time | Rating |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Spice Route | Indian | 12 Connaught Place, New Delhi, Delhi 110001 | 2.99 | 30 | 4.6 |
| Bella Napoli | Italian | 18 Connaught Place, New Delhi, Delhi 110001 | 3.49 | 35 | 4.4 |
| Burger Barn | American | 24 Connaught Place, New Delhi, Delhi 110001 | 2.49 | 25 | 4.2 |

Each restaurant gets a Pexels cover image URL.

### Categories (4 per restaurant)

| Restaurant | Categories |
| :--- | :--- |
| Spice Route | Starters, Curries, Biryani, Desserts |
| Bella Napoli | Antipasti, Pizza, Pasta, Desserts |
| Burger Barn | Burgers, Sides, Shakes, Desserts |

### Menu items (8 per restaurant)

- 24 total dishes with realistic names, descriptions and prices.
- Each has `isAvailable: true`, `isDeleted: false`, `isVeg`, up to 5 tags.
- Each has a curated Pexels dish image URL (validated HTTP 200 during
  implementation).
- 4 categories × 8 items leaves 2 item slots per restaurant to demonstrate the
  10-item cap.

### Customer profile

- Address 1 (default): `42 Connaught Place, New Delhi, Delhi 110001`, label
  `home`.
- Address 2: `8 Barakhamba Road, New Delhi, Delhi 110001`, label `work`.
- Payment methods: Visa `4242` (default), Mastercard `4444`.
- Cart: empty. Add-to-cart must work out of the box except for the pending
  payment lock described below.

### Orders and payments (9 orders / 8 payments)

Totals come from `calculateOrderTotals(subtotal, restaurant.deliveryFee)` in
`backend/src/utils/pricing.ts` so seed money math matches the app.

| Order | Restaurant | Order status | Payment status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| O1 | Spice Route | `placed` | SUCCESS | Owner accept flow |
| O2 | Bella Napoli | `accepted` | SUCCESS | Split payment with O3 |
| O3 | Burger Barn | `preparing` | SUCCESS | Split payment with O2 |
| O4 | Spice Route | `out_for_delivery` | SUCCESS | Owner advance flow |
| O5 | Bella Napoli | `delivered` | SUCCESS | Earnings and analytics |
| O6 | Burger Barn | `rejected` | SUCCESS | `rejectionReason` + `rejectionNote` |
| O7 | Spice Route | `cancelled` | CANCELLED | Customer cancelled an unpaid order |
| O8 | Bella Napoli | `cancelled` | FAILED | Payment failure path |
| O9 | Burger Barn | `created` | PENDING | Checkout resume, cancellation and cart lock |

Notes:

- O2/O3 share one `Payment` (split checkout); both `Order.paymentId` values
  point at it and `Payment.orderIds` lists both.
- O9 is intentional. A `PENDING` payment locks the demo customer's cart
  mutations (feature 28) and `POST /checkout` resumes it before validating the
  cart (feature 28), so the evaluator can either complete the pending demo
  payment or cancel the order from `/orders` to unlock the cart. This
  demonstrates the pending-payment guard, checkout resume and cancellation in
  one record.
- Order history is spread over the past week (`createdAt`/`updatedAt` written
  explicitly with `timestamps: false`).
- Address snapshots come from the demo customer's default address.
- Payment `method` is `MOCK`.

### Notifications (6, customer only)

All four types are represented, with a mix of read/unread:

| Type | Example title |
| :--- | :--- |
| `promotion` | Welcome to FlavorSwift |
| `success` | Order delivered |
| `info` | Order on the way |
| `warning` | Payment failed |
| `info` | Order accepted (read) |
| `info` | Order cancelled (read) |

No owner or admin notifications: those dashboards have no notification UI.

---

## 🧱 Data Model Changes

None. The seed uses existing models only:

- `User`, `Restaurant`, `Category`, `MenuItem`, `Order`, `Payment`,
  `Notification`, `Address`, `PaymentMethod`
- No new fields, no `seedKey` marker, no schema migrations.

Demo identity comes from natural keys (email, `ownerId`, `{ restaurantId,
name }`, `{ userId, label }` for addresses, `{ userId, token }` for payment
methods) and fixed deterministic ObjectIds for records without a natural key
(orders, payments, notifications).

---

## 🛂 Endpoint Approval Gate

| Change | Why it is needed | Status |
| :--- | :--- | :--- |
| `POST /menus` — JSON body with optional `image` URL, no multipart | URL-only images | Approved 2026-11-23 |
| `PUT /menus/:id` — JSON body with optional `image` URL, no multipart | URL-only images | Approved 2026-11-23 |
| `POST /restaurant` — `409` when the restaurant cap is reached | 10-restaurant cap | Approved 2026-11-23 |
| `POST /categories` — `409` when the category cap is reached | 10-category cap | Approved 2026-11-23 |
| `POST /menus` — `409` when the menu-item cap is reached | 10-item cap | Approved 2026-11-23 |
| New endpoints | Not needed; the seed is a CLI | Not applicable |
| `POST /users/profile-image` — no change | Profile upload stays multipart | No change |

Rules:

- Do not add endpoints, response fields or status values beyond this spec
  without explicit confirmation.
- Do not change the public catalog contracts (`GET /restaurants`,
  `GET /menus`, `GET /restaurants/:id/menu`).
- If an approval changes the contract, update this spec before coding.

---

## 📡 Required API Contracts

All responses keep the existing `{ success: true, data | error }` envelope.

### `POST /menus` (owner)

Authentication: `restaurantOwner`.

Request body (JSON, not multipart):

```json
{
  "name": "Butter Chicken",
  "price": 12.99,
  "description": "Tomato cream curry with basmati rice",
  "category": "Curries",
  "isVeg": false,
  "tags": ["Popular", "Mild"],
  "image": "https://images.pexels.com/photos/…/pexels-photo-….jpeg"
}
```

- `image` is optional. It must start with `http://` or `https://`.
- `isVeg` and `tags` may arrive as JSON booleans/arrays (existing
  `formDataBoolean` / `formDataTags` coercion helpers already accept both).
- Success: `201 { success: true, data: menuItem }`.
- Cap reached: `409 { success: false, error: "Demo limit reached: at most 10 menu items per restaurant." }`.

### `PUT /menus/:id` (owner)

Same body as create; all fields optional.

- `image` omitted or empty → the current image is kept.
- `image` provided → replaced. If the previous image was a Cloudinary URL it is
  deleted through the existing `deleteImage` helper (that helper already
  ignores non-Cloudinary URLs such as Pexels).
- Cap rules do not apply to updates.

### `POST /restaurant` (owner registration)

No contract change beyond the cap:

- `409 { success: false, error: "Demo limit reached: at most 10 restaurants are allowed." }`
  when `Restaurant.countDocuments({}) >= limit`.

### `POST /categories` (owner)

No contract change beyond the cap:

- `409 { success: false, error: "Demo limit reached: at most 10 categories per restaurant." }`
  when the active category count for the restaurant reaches the limit.
- Reactivating a soft-deleted category also counts against the cap, because it
  makes an additional category visible.

### Unchanged

- `GET /menus`, `GET /menus/me`, `GET /menus/:id`, `DELETE /menus/:id`
- `GET /restaurants`, `GET /restaurants/:id`, `GET /restaurants/:id/menu`
- `POST /users/profile-image` (multipart, Cloudinary)
- `POST /orders`, `POST /checkout`, `POST /payments/:id/demo-confirm`

---

## 🧮 Backend Implementation Notes

### Demo limits

New file `backend/src/utils/demo-limits.ts`:

```ts
export const DEMO_LIMITS = {
  restaurants: 10,
  categoriesPerRestaurant: 10,
  menuItemsPerRestaurant: 10,
  ordersPerCustomer: 20,
  customers: 20,
  owners: 20,
  addressesPerUser: 5,
  paymentMethodsPerUser: 5,
  notificationsPerUser: 50,
};
```

- Read each value from an optional env var
  (`DEMO_MAX_RESTAURANTS`, `DEMO_MAX_CATEGORIES_PER_RESTAURANT`,
  `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT`, `DEMO_MAX_ORDERS_PER_CUSTOMER`,
  `DEMO_MAX_CUSTOMERS`, `DEMO_MAX_OWNERS`, `DEMO_MAX_ADDRESSES_PER_USER`,
  `DEMO_MAX_PAYMENT_METHODS_PER_USER`, `DEMO_MAX_NOTIFICATIONS_PER_USER`) with
  the default above; invalid or non-positive values fall back to the default.
- Export a small helper that throws `AppError(message, 409)`.

Enforcement points:

| Service | Function | Counted as |
| :--- | :--- | :--- |
| `restaurant.service.ts` | `createRestaurant` / `insertRestaurantWithinCap` | `Restaurant.countDocuments({})` |
| `category.service.ts` | `createCategory` | `Category.countDocuments({ restaurantId, isActive: true })` |
| `menu.service.ts` | `createMenuItem` | `MenuItem.countDocuments({ restaurantId, isDeleted: { $ne: true } })` |
| `order.service.ts` | checkout | `Order.countDocuments({ userId })` (lifetime) |
| `user.service.ts` | `createUser` (customer) | `User.countDocuments({ role: 'customer' })` |
| `user.service.ts` | `createUser` (restaurantOwner) | `User.countDocuments({ role: 'restaurantOwner' })` |
| `address.service.ts` | `createAddress` | `Address.countDocuments({ userId, isActive: true })` |
| `paymentMethod.service.ts` | `addPaymentMethod` | `PaymentMethod.countDocuments({ userId })` |
| `notification.service.ts` | `createUserNotification` | `Notification.countDocuments({ userId })` |

Semantics:

- Restaurant cap is global because each owner may own only one restaurant
  (`ownerId` unique).
- Category and menu-item caps are per restaurant.
- The address cap counts active addresses only, so soft-deleting and re-adding
  is allowed; payment methods and notifications count every stored document.
- The user-facing `POST /notifications` route is capped. System notifications
  (`createNotification` from order lifecycle and failed-login lockout) are
  uncapped and best-effort: they must never fail the transaction that produced
  them.
- Admin accounts are seed-provisioned and bypass the user caps. Owner accounts
  created through `/auth/register` share the `owners` cap; the onboarding path
  is bounded by the restaurant cap instead.
- Soft-deleted menu items and inactive categories do not count, so deleting and
  re-adding is allowed; the cap limits visible data, not history.
- The seed bypasses services and stays within the limits.
- The cap is checked on create only; updates are never blocked.
- Owner registration creates the user before the restaurant. If the restaurant
  cap is reached, the user record remains and the existing error toast surfaces
  the `409`; this feature does not add cross-collection rollback.

### Menu images become URLs

- `backend/src/utils/validation.ts`: add `image: optionalHttpUrlSchema` to
  `menuCreateSchema.body` and `menuUpdateSchema.body`. The existing
  `optionalHttpUrlSchema` already normalizes empty strings to `undefined` and
  rejects non-http(s) values.
- `backend/src/routes/menu.routes.ts`: remove `upload.single('image')` from
  `POST /menus` and `PUT /menus/:id`; remove the now-unused `upload` import.
  The `upload` middleware stays in the codebase for
  `POST /users/profile-image`.
- `backend/src/controllers/menu.controller.ts`: drop the `req.file` argument
  from `createMenuItem` / `updateMenuItem`.
- `backend/src/services/menu.service.ts`:
  - `createMenuItem(ownerId, data)` uses `data.image` instead of
    `uploadImage(file.buffer, 'menu_items')`.
  - `updateMenuItem(ownerId, id, updates)` no longer takes a `file`; when a new
    `image` replaces a Cloudinary-hosted old image, call `deleteImage` on the
    old URL first.
  - `deleteMenuItem` keeps calling `deleteImage` for legacy Cloudinary images;
    external URLs are safe because the helper only acts on Cloudinary
    `/v…/` URLs.
  - Remove the `uploadImage` import if it becomes unused.
- No model changes: `MenuItem.image` and `Restaurant.imageUrl` are already
  plain strings.

### Seed CLI

New file `backend/src/scripts/seed-demo.ts` (inside `src` so
`npx tsc --noEmit` type-checks it; `backend/tsconfig.json` has
`rootDir: ./src`).

`backend/package.json`:

```json
"seed:demo": "tsx src/scripts/seed-demo.ts"
```

Behavior:

- Loads env via the existing `connectDB` (`backend/src/config/db.ts`), which
  already calls `dotenv.config()`. Run from `backend/` so `.env` resolves; or
  `npm --prefix backend run seed:demo` from the repo root.
- Does not import `validateEnv`, Cloudinary or the Express server. The seed
  needs only `MongoDB_URL`.
- Upsert keys:
  - Users: `email`
  - Restaurants: `ownerId`
  - Categories: `{ restaurantId, name }` (matches the existing unique index)
  - Menu items: `{ restaurantId, name }`
  - Addresses: `{ userId, label }`
  - Payment methods: `{ userId, token }`
  - Orders, payments, notifications: fixed deterministic ObjectIds
- Order/payment upserts pass `timestamps: false` so seeded `createdAt` values
  survive and order history stays spread across the past week.
- `--reset` deletes only demo-scoped records first and then inserts fresh:
  demo users (by email) and their addresses, payment methods, notifications,
  orders, payments and cart; demo restaurants (by `ownerId`) and their
  categories and menu items; plus the fixed seed ObjectIds. Without the flag,
  nothing is deleted. Non-demo records are never touched.
- Prints a summary (counts per collection), the demo credentials table and a
  warning if the database already exceeds a cap (warning only — the seed never
  deletes non-demo data to make room).
- Closes the mongoose connection in `finally`; exits non-zero on failure.

### One-time orphan cleanup

Before the first seed run on an existing database, remove:

- `restaurants` named `Gordon's Bistro` and `Demo` (missing `ownerId`)
- any `categories` / `menuItems` whose `restaurantId` no longer exists

This is a one-time manual step (a `mongosh` snippet in the README or the
completion record), not part of the idempotent seed.

---

## 🖥️ Frontend Implementation Notes

### Menu item form: URL instead of upload

`frontend/src/components/restaurant/MenuFormDialog.tsx`:

- Remove the hidden `<input type="file">`, `imageFile` state and
  `URL.createObjectURL` preview logic.
- Add an `imageUrl` string field to `FormState`, initialized from
  `item?.image ?? ''`.
- Add an `https://` URL text input with a live preview:
  `previewUrl = form.imageUrl.trim() || item?.image || ''` so clearing the
  field on edit implies "keep the current image", not "remove it".
- Validate with the shared `isValidHttpUrl` helper; block submit on an invalid
  non-empty URL with an inline error.
- Helper text: `Paste an https image URL. Leave empty to keep the current image.`
- `canSubmit` additionally requires a valid URL when one is entered.
- Build a typed payload instead of `FormData`:

```ts
{
  name, price, description, category, isVeg, tags,
  image?: string   // omitted when empty
}
```

- `onSubmit` prop type changes from `(formData: FormData) => Promise<boolean>`
  to `(payload: MenuItemPayload) => Promise<boolean>`.

`frontend/src/components/restaurant/MenuEditor.tsx`:

- `handleSaveItem` accepts `MenuItemPayload` and calls
  `createItem(payload)` / `updateItem(id, payload)`.
- Show `n/10` counters for menu items and categories so the cap is visible
  before the `409`.

`frontend/src/api/menu.api.ts`:

- Add `MenuItemPayload` (`image?: string`, `isAvailable?: boolean`).
- `createMenuItem(payload)` and `updateMenuItem(id, payload)` send
  `body: JSON.stringify(payload)`; `apiClient` already sets
  `Content-Type: application/json`.
- Remove the `FormData` signatures.

### Shared URL helper

New `frontend/src/utils/url.ts` with `isValidHttpUrl(value: string): boolean`.
Import it in `MenuFormDialog.tsx` and replace the local copy in
`frontend/src/components/restaurant/Settings.tsx` (the restaurant cover URL
field already uses the same rule).

### Demo credentials card

New `frontend/src/utils/demo-accounts.ts`:

- Exports `DEMO_ACCOUNTS.customer / restaurantOwner / admin` with the three
  emails and passwords above.
- Header comment: must stay in sync with
  `backend/src/scripts/seed-demo.ts`.

New `frontend/src/components/demo-credentials.tsx`:

- Role-specific shadcn `Card` under the login form.
- Shows email and password in monospace with copy buttons
  (`navigator.clipboard.writeText` + toast; catch failures on insecure
  origins).
- Note: `Demo accounts are created by npm run seed:demo in backend/.`
- Plain-text passwords are intentional for a demo; README notes to remove the
  card and rotate credentials before a real production launch.

Rendered below the form on:

- `frontend/src/pages/Login.tsx` (`role="customer"`)
- `frontend/src/pages/RestaurantLogin.tsx` (`role="restaurantOwner"`)
- `frontend/src/pages/AdminLogin.tsx` (`role="admin"`)

No new API calls; the card is static constants.

---

## 🧱 Implementation Order (STRICT)

Follow `context/ai-workflow-rules.md`: spec → backend → frontend → docs →
verification.

### Phase 1 — Spec

1. This file. Do not start Phase 2 until it is accepted.

### Phase 2 — Backend limits and URL images

Backend contract work only. No database writes, no seed data and no frontend
changes in this phase.

2. Add `backend/src/utils/demo-limits.ts`.
3. Add cap checks to `createRestaurant`, `createCategory`, `createMenuItem`.
4. Switch `POST /menus` and `PUT /menus/:id` to JSON with the `image` URL.
5. Verify with API smoke tests (including `409` cap responses).

### Phase 3 — Seed CLI

6. Add `backend/src/scripts/seed-demo.ts` and the `seed:demo` script.
7. Add `--reset` handling and the summary output.
8. Run the one-time orphan cleanup on the existing database.
9. Run the seed twice; confirm idempotency and non-demo preservation.

### Phase 4 — Frontend

10. Add `frontend/src/utils/url.ts` and deduplicate `isValidHttpUrl`.
11. Convert `MenuFormDialog`, `MenuEditor` and `menu.api.ts` to the URL payload.
12. Add `demo-accounts.ts` and `demo-credentials.tsx`.
13. Render the card on the three login pages; add `n/10` counters.

### Phase 5 — Documentation

14. Update the files in **Documentation Sync**.

### Phase 6 — Verification

15. Run the full checklist in **Verification** and record results in
    `context/progress-tracker.md`.

Each phase must be independently verifiable. Do not start a phase until the
previous phase passes its checks.

---

## 🎨 UI/UX Rules

- Use Tailwind + shadcn/ui and `context/ui-context.md` tokens; no hardcoded
  colors.
- Keep the existing menu editor visual language; only the image input changes.
- Show inline validation for bad image URLs before submit.
- Show the cap as `n/10` counters, not a modal.
- Cap failures surface through the existing `getApiErrorMessage` toast with the
  backend `409` message.
- Demo credentials cards are informational; do not auto-fill forms or store
  passwords in `localStorage`.
- Copy buttons must not break when the Clipboard API is unavailable.

---

## ❗ Error Handling

- Invalid image URL → inline field error, submit blocked.
- `409` cap → toast with the backend message; the form stays open.
- `401` on login → existing portal guard behavior unchanged.
- Seed connection failure → non-zero exit and a clear message; never a partial
  silent success.
- Seed upsert conflicts on demo natural keys → overwrite demo records with seed
  values; never touch non-demo records.

---

## 🏗 Architecture Rules

- Business logic stays in services; the seed imports services/utilities rather
  than duplicating money math.
- The seed is the only writer of demo data; no endpoint may create or delete
  demo records.
- Caps are enforced in the backend services, never only in the UI.
- Menu images are URLs everywhere; Cloudinary remains only for profile images.
- Do not add a schema field to mark demo records; identity is natural keys +
  fixed ids.
- Reuse `apiClient`, `getApiErrorMessage`, shadcn primitives and toasts.
- Update `context/progress-tracker.md` and the architecture docs after
  implementation.

---

## ⚠️ Backend Constraints

- The seed must never delete non-demo data, with or without `--reset`.
- The seed must never bypass the caps by inserting more than the documented
  dataset.
- Demo restaurant pincode and demo customer default-address pincode must both
  be `110001`.
- `POST /menus` / `PUT /menus/:id` must reject non-http(s) image URLs.
- `POST /users/profile-image` must keep working (multipart + Cloudinary).
- Cap errors are `409`, not `400`; they mean "limit reached", not "invalid".
- Do not add new API endpoints for this feature.
- Do not change public catalog contracts, order/payment flows or auth.

---

## 🚫 Out of Scope

- Automatic seeding on server start
- Admin dashboard "load demo data" button
- Image upload for menu items (removed, not replaced by another upload path)
- Real payment gateways or real order fulfillment
- Seeded carts or pending carts
- Owner/admin notification UI
- Changing `Restaurant.ownerId` to allow multiple restaurants per owner
- Deleting or rewriting non-demo records
- Reviews, coupons, refunds or driver tracking

---

## 🧪 Verification (REQUIRED)

Run these checks before marking the feature complete. Record the results in
`context/progress-tracker.md`.

### Backend

- [ ] `npx tsc --noEmit` passes in `backend/` (includes `src/scripts/seed-demo.ts`).
- [ ] `npm run seed:demo` succeeds against `ofds` and prints counts + credentials.
- [ ] Running the seed twice leaves counts identical (idempotent).
- [ ] `--reset` removes only demo-scoped records and re-inserts them.
- [ ] Non-demo users, restaurants, categories and menu items are unchanged after
      seed and reseed.
- [ ] The one-time orphan cleanup removed `Gordon's Bistro` and `Demo`.
- [ ] `GET /restaurants?pincode=110001` returns the 3 demo restaurants.
- [ ] `GET /menus` includes the 24 demo dishes; `GET /restaurants/:id/menu`
      works per restaurant.
- [ ] Customer login (`demo.customer@…`), owner login (`demo.owner@…`) and
      admin login (`demo.admin@…`) all succeed with the documented passwords.
- [ ] Owner `GET /menus/me` returns 8 items; owner orders include the seeded
      Spice Route orders.
- [ ] `POST /menus` with a JSON `image` URL creates the item; `PUT /menus/:id`
      replaces the URL.
- [ ] A non-http(s) image URL is rejected.
- [ ] `POST /menus` returns `409` at the 11th item; `POST /categories` returns
      `409` at the 11th category; `POST /restaurant` returns `409` at the 11th
      restaurant (use a scratch database or lowered env limits).
- [ ] `POST /users/profile-image` still accepts a multipart upload.
- [ ] `POST /checkout` as the demo customer resumes the seeded pending payment
      (`resumed: true`) and cart mutations stay locked until it is paid or
      cancelled.

### Frontend

- [ ] `npx tsc -b --noEmit` passes in `frontend/`.
- [ ] `npm run build` succeeds.
- [ ] Targeted ESLint on changed files is clean.
- [ ] The demo credentials card renders on `/login`, `/restaurant/login` and
      `/admin/login` with copy buttons working.
- [ ] All three demo logins work from the UI.
- [ ] Menu create/edit uses a URL field with preview and inline validation; no
      file input remains.
- [ ] A saved menu item renders its Pexels image in the editor and public
      catalog.
- [ ] `n/10` counters render in the menu editor and category list.
- [ ] A cap `409` shows a toast with the backend message.
- [ ] No direct `fetch` and no hardcoded demo credentials outside
      `utils/demo-accounts.ts`.

### Integration and data

- [ ] Guest browsing shows the demo restaurants and dishes with images.
- [ ] Customer journey works: browse → add to cart → checkout → resume pending
      payment → orders → owner accepts → preparing → out for delivery →
      delivered.
- [ ] Every seeded order status and payment status is visible in the customer,
      owner and admin dashboards.
- [ ] The delivered order contributes to restaurant earnings and admin revenue.
- [ ] Seeded image URLs return HTTP 200 with an image content type.
- [ ] Temporary cap-test data is removed afterwards; the demo dataset is intact.
- [ ] No regressions to auth, cart, checkout, payments, catalog or dashboards.

---

## 📚 Documentation Sync (REQUIRED)

Update these files in the same change set:

- `context/progress-tracker.md` — current goal, completed work, verification
  results and open decisions.
- `context/backend-architecture.md` — URL-only menu images, demo limits and
  their `409` semantics, seed script and reset behavior.
- `context/frontend-architecture.md` — menu URL form, shared URL helper,
  demo credentials card and `n/10` counters.
- `context/architecture.md` — demo seed and image-URL decision if treated as
  structural.
- `backend-routes.md` — JSON menu contract, optional `image` URL, `409` cap
  responses, unchanged profile upload.
- `README.md` — demo data section: seed command, credentials table, what is
  seeded, cap rules, pending-order/cart-lock note, one-time cleanup and the
  production note to remove demo credentials.
- `context/features/30-demo-data.md` — update the contract if an approval
  changes scope.

Documentation must not lag behind implementation.

---

## ✅ Acceptance Checklist

- [ ] Decisions and endpoint approvals recorded.
- [ ] `npm run seed:demo` is idempotent and preserves non-demo data.
- [ ] Three demo logins work and are documented in README and on login pages.
- [ ] Three approved demo restaurants, 4 categories and 8 menu items each.
- [ ] All 8 order statuses and all 4 payment statuses are represented.
- [ ] Customer notifications cover all 4 types.
- [ ] Menu item images are URL-only end to end; no file input remains.
- [ ] Caps return `409` on the 11th restaurant, category and menu item.
- [ ] Orphaned restaurants removed in the one-time cleanup.
- [ ] Backend and frontend typechecks pass.
- [ ] Targeted ESLint and `npm run build` pass.
- [ ] Seed twice, API smoke, browser smoke and image URL checks pass.
- [ ] All documentation files above are updated.

---

## 📝 Completion Record

**Completed:** 2026-11-23.

### Implemented

- **Seed CLI:** Added `backend/src/scripts/seed-demo.ts` and the
  `seed:demo` package script. The default run upserts by natural keys (user
  `email`, restaurant `ownerId`, category/menu `{ restaurantId, name }`,
  address `{ userId, label }`, payment method `{ userId, token }`, fixed
  ObjectIds for orders/payments/notifications) and empties the demo cart
  without deleting it. `--reset` deletes only demo-scoped records. Passwords
  use bcrypt cost 10 and are reset on every run. The script prints counts and
  credentials.
- **Dataset:** 3 approved restaurants in pincode `110001` (Spice Route, Bella
  Napoli, Burger Barn), 4 categories and 8 menu items each, 9 orders and 8
  payments covering every order/payment status, 6 customer notifications
  covering all 4 types, 2 addresses and 2 payment methods. One `PENDING`
  payment intentionally locks the demo cart. Images are validated Pexels URLs.
- **Caps:** Added `backend/src/utils/demo-limits.ts` with 10 restaurants,
  10 active categories per restaurant and 10 non-deleted menu items per
  restaurant. Enforced in the restaurant/category/menu services on create (and
  category reactivation) with `409` and the documented messages. Env overrides:
  `DEMO_MAX_RESTAURANTS`, `DEMO_MAX_CATEGORIES_PER_RESTAURANT`,
  `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT`. Updates/deletes are not capped.
- **Extended caps (2026-12-03):** added per-account limits for owner
  self-registration (20), active addresses (5), payment methods (5) and
  user-created notifications (50). Address, payment-method and notification
  creates run under `withDemoCapLock`; self-service owner registration shares
  the `owners` lock. System notifications and seed-provisioned admins stay
  uncapped. New env overrides: `DEMO_MAX_OWNERS`,
  `DEMO_MAX_ADDRESSES_PER_USER`, `DEMO_MAX_PAYMENT_METHODS_PER_USER`,
  `DEMO_MAX_NOTIFICATIONS_PER_USER`.
- **Menu images:** `POST /menus` and `PUT /menus/:id` now accept JSON with an
  optional `image` `http(s)` URL. Non-http(s) URLs return `400`. The file input,
  FormData payloads and menu Cloudinary upload were removed. Profile-image
  uploads remain multipart + Cloudinary. `deleteImage` safely ignores external
  URLs.
- **Frontend:** `api/menu.api.ts` and `useMenuEditor` use typed JSON
  `MenuItemPayload`s. `MenuFormDialog` has a URL input, live preview and inline
  validation; no file input remains. `MenuEditor` renders `n/10` category and
  item counters. Added shared `utils/url.ts`, `utils/demo-accounts.ts` and
  `components/demo-credentials.tsx`; the card renders on `/login`,
  `/restaurant/login` and `/admin/login` with copy buttons. It never autofills
  or stores passwords.
- **One-time cleanup:** Removed orphaned `Gordon's Bistro` and `Demo`, plus
  their orphaned categories/items. `The Gourmet Hub` and its data were
  preserved.
- **Docs:** Updated `context/backend-architecture.md`,
  `context/frontend-architecture.md`, `context/architecture.md`,
  `backend-routes.md`, `README.md`, this completion record and the progress
  tracker.

### Verification

- Backend `npx tsc --noEmit` and `npm run build` — clean.
- Seed run twice — identical counts: 5 users, 3 restaurants, 12 categories,
  24 menu items, 9 orders, 8 payments, 6 notifications, 2 addresses,
  2 payment methods; cart empty. Non-demo data unchanged.
- `--reset` — demo-scoped records removed and reinserted; non-demo data
  preserved. `The Gourmet Hub` survived both seed and reset.
- API smoke — `GET /restaurants?pincode=110001` returns 3 approved demo
  restaurants; `GET /menus?limit=50` returns 24 dishes; per-restaurant menus
  work; all three demo logins succeed; owner `GET /menus/me` returns 8 items and
  the seeded Spice Route orders; customer orders cover all 9 statuses;
  notifications cover all 4 types; admin stats show the seeded paid orders and
  delivered revenue.
- Checkout as the demo customer resumes the seeded pending payment
  (`resumed: true`); cart mutations return
  `409 Complete or cancel the pending payment before changing the cart.`
- Menu JSON create/update with Pexels URLs works; `ftp://` is rejected with
  `400 Image URL must start with http:// or https://`.
- Cap tests — on the main database the 11th menu item and 11th category
  returned `409`; a scratch database with lowered env limits confirmed
  restaurant, category and menu `409` messages. Temporary records were removed
  and the scratch database dropped.
- `POST /users/profile-image` still accepts a multipart upload and returns a
  Cloudinary URL.
- Seeded image URLs returned HTTP 200 with `image/jpeg`.
- Frontend `npx tsc -b --noEmit`, targeted ESLint and `npm run build` — clean.
  Headless Edge DOM verified the demo credentials cards on all three login
  pages, guest Home/Menus rendering the 3 demo restaurants and 24 dishes with
  Pexels images, and the owner menu editor Quick Create dialog showing the URL
  field, no file input, `4/10` category and `8/10` item counters, and item
  images. Inline invalid-URL validation and copy-button fallbacks were verified
  by code review; the production build confirms they compile.
- Temporary cap-test data was removed; the final database contains the 3 demo
  restaurants (8 items / 4 active categories each) plus the preserved
  non-demo restaurant.

### Notes

- `npm run seed:demo -- --reset` works through the script's
  `npm_config_reset` fallback on npm versions that refuse to forward the custom
  flag; `npx tsx src/scripts/seed-demo.ts --reset` also works directly.
- No schema field marks demo records and no endpoint writes or deletes them.
- Demo credentials are evaluation-only. Remove the card and rotate/delete the
  demo accounts before production; keep `ENABLE_DEMO_PAYMENTS` disabled
  outside local/demo environments.
- No new endpoints, catalog contract changes or auth changes were introduced.
