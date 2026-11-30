# 28 — Cart, Checkout and Demo Payment

> **Status:** ✅ Complete — implemented 2026-11-23.
> **Depends on:** Feature 27 complete.
> **Blocks:** Feature 29 (customer orders, cancellation and notifications).

Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Replace the localStorage demo cart and the fake checkout page with the real
authenticated cart, backend-authoritative checkout and a server-side demo
payment flow.

This feature delivers:

- An authenticated cart backed by MongoDB
- Guest login/register gating before ordering
- A profile-completeness gate: name, phone number and a saved address are
  required before checkout
- Backend-calculated subtotal, delivery fee, tax and total
- Multi-restaurant checkout that creates one order per restaurant
- A demo payment confirmation that moves orders from `created` to `placed`
- Cart clearing only after a successful payment

After this feature, a customer can browse → add to cart → complete profile →
checkout → pay in demo mode → the restaurant sees a paid order.

---

## 🚦 Workflow Gate (STRICT)

This document is a specification, not an implementation approval. Before
writing code:

1. Read the context files listed in `AGENTS.md` in order:
   `project-overview.md` → `architecture.md` → `backend-architecture.md` →
   `frontend-architecture.md` → `ui-context.md` → `code-standards.md` →
   `ai-workflow-rules.md` → `progress-tracker.md`.
2. Confirm that feature 27 is complete. Update the tracker's **Current Goal**
   to this feature before coding.
3. Get explicit confirmation for every endpoint or API behavior change listed
   in **Endpoint Approval Gate** below.
4. Implement the backend first, verify it end-to-end, then build the frontend
   against the working API.
5. Keep the change set limited to this feature. Do not implement customer
   cancellation or automatic notifications here; feature 29 owns them.
6. Update the documentation listed in **Documentation Sync** before marking
   the feature complete.

---

## 🧭 Route Structure

No new page routes are required, but `/cart` becomes a protected customer
route.

- `/cart` → authenticated cart (redirect guests to `/login` with a return path)
- `/checkout` → authenticated checkout (already protected)
- `/login`, `/register` → unchanged, but support a return path after auth

Add-to-cart entry points:

- Home restaurant cards → `/restaurant/:id`
- Restaurant Public menu → add button
- Menus catalog → add button

Guest behavior:

- Add-to-cart shows a **Sign in to order** dialog or redirects to `/login`
  with `state.from`.
- No guest cart is persisted. There is no cart merge.
- `/cart` and `/checkout` redirect unauthenticated users to `/login`.

---

## 🔐 Security and Ownership Rules (STRICT)

- Cart and checkout are authenticated customer-only flows.
- Never send `userId`, `restaurantId` ownership claims or price/total values
  from the frontend. The backend derives the user from the HTTP-only cookie.
- The backend recalculates every price, fee, tax and total.
- The backend verifies that the selected address belongs to the authenticated
  customer.
- The backend verifies that restaurants are approved + active and menu items are
  available + non-deleted at checkout time.
- The demo payment endpoint must verify that the payment belongs to the
  authenticated customer and is still `PENDING`.
- A `401` redirects to `/login`; a `403` shows `Unauthorized action`.
- Never trust a client-provided `outcome: SUCCESS` as proof of payment outside
  the demo endpoint; the demo guard is described below.

---

## 📌 Product Decisions (Confirmed 2026-11-23)

These decisions are fixed for this feature and feature 29:

1. **Guests must log in or register before ordering.** Browsing is public;
   adding to cart, viewing the cart and checkout require authentication.
2. **Required profile fields are enforced before checkout.** Name, phone
   number and at least one saved address are required. The backend enforces
   this too; the UI cannot bypass it.
3. **The backend defines the payment.** The frontend displays the backend's
   cart summary and checkout totals. No client-side fee or tax calculation.
4. **Payment is a demo.** No real gateway, card charge or saved-card usage.
   The demo endpoint simulates success/failure server-side.
5. **Cancellation is not part of this feature.** Only unpaid `created` orders
   will be cancellable in feature 29; after placement there is no cancellation.

---

## 🧱 Current State and Required Changes

Current demo behavior:

- `utils/cart-storage.ts` stores `{ numericDishId: quantity }` in localStorage.
- `components/cart-page.tsx` reads the static `DISHES` array and applies a mock
  coupon.
- `components/checkout-page.tsx` uses a hardcoded address, computes its own
  delivery fee/tax and only shows a success toast.
- `components/restaurants.tsx`, `components/menus-page.tsx` and
  `pages/RestaurantPublic.tsx` write numeric ids into the localStorage cart.

Required:

- Delete the localStorage cart as the source of truth and remove
  `utils/cart-storage.ts` once nothing imports it.
- Introduce `CartContext` backed by the real `/cart` endpoints.
- Replace the fake checkout with the real checkout + demo payment flow.

---

## 🧱 Data Model Changes

### `Order`

Add these fields:

| Field | Type | Rules |
| :--- | :--- | :--- |
| `subtotal` | `number` | Default `0`; sum of item prices × quantities for this restaurant |
| `deliveryFee` | `number` | Default `0`; per-restaurant delivery fee |
| `taxAmount` | `number` | Default `0`; tax for this restaurant order |
| `totalAmount` | `number` | Required; `subtotal + deliveryFee + taxAmount` |
| `deliveryInstructions` | `string` (optional) | Trimmed; max 300 chars |

Notes:

- `items`, `addressSnapshot`, `paymentId`, `status`, rejection fields and
  timestamps are unchanged.
- Existing orders may have no breakdown fields. Use `subtotal ?? totalAmount`
  when displaying or aggregating legacy orders.
- `totalAmount` remains the amount used for payment and platform revenue.

### `Payment`

The base schema from this feature is unchanged:

- `status`: `PENDING | SUCCESS | FAILED`
- `method`: `MOCK`
- `amount`: grand total for all orders in the payment group
- `orderIds`: the split orders

Feature 29 adds a `CANCELLED` status for customer-initiated cancellation and a
`finalizationState` (`NONE | APPLYING | COMPLETE`) used by the development-only
standalone-MongoDB fallback. The transaction path commits `COMPLETE` with the
status change; the fallback claims `APPLYING`, applies the order/cart writes
idempotently, then marks `COMPLETE`. Startup and lazy reads reconcile any
payment left in `APPLYING`.

### Pricing configuration

Create a single backend pricing helper, for example
`backend/src/utils/pricing.ts`:

- `DELIVERY_FEE_PER_RESTAURANT` — default `2.99`
- `TAX_RATE` — default `0.05` (5%)

Rules:

- Add both values to environment validation with safe defaults.
- Round money to two decimals.
- The cart summary and checkout must call the same helper. Do not duplicate the
  formula.
- Each restaurant order has its own delivery fee and tax because each
  restaurant fulfils its own order.
- Grand total = sum of restaurant order totals.
- The frontend never computes these values.

---

## 🛂 Endpoint Approval Gate

Decisions recorded before implementation. The endpoint list below is the
approval request; implementation must not start until it is confirmed. All
proposals were approved as instructed on 2026-11-23 (following the feature 27
precedent) and the approvals are recorded in `context/progress-tracker.md`.

| Change | Why it is needed | Status |
| :--- | :--- | :--- |
| `GET /cart` enriched response with groups, summary and pending payment | Real cart UI and backend totals | Approved & implemented |
| Cart mutation guard while a payment is pending | Prevent double orders and stale carts | Approved & implemented |
| `POST /checkout` server-side revalidation and price snapshots | Authoritative totals and safe order creation | Approved & implemented |
| `POST /checkout` idempotent resume of an existing `PENDING` payment | Reload-safe payment flow | Approved & implemented |
| `Order.subtotal`, `deliveryFee`, `taxAmount`, `deliveryInstructions` | Payment breakdown and delivery notes | Implemented |
| `GET /payments/:id` customer-owned payment status | Resume/poll the demo payment | Approved & implemented |
| `POST /payments/:id/demo-confirm` | Demo success/failure simulation | Implemented |
| `POST /payments/webhook` secret verification | Close the open webhook from the code review | Approved & implemented |
| `/cart` becomes protected on the frontend | Guests must log in to order | Implemented |

Rules:

- If an item is not approved, do not implement it.
- Do not add endpoints, query parameters or response fields beyond this spec
  without explicit confirmation.
- Do not change the existing restaurant order lifecycle endpoints.
- If an approval changes the contract, update this spec before coding.

---

## 📡 Required API Contracts

All responses use the existing `{ success: true, data: ... }` envelope.

### `GET /cart`

Authentication: customer.

Data shape:

```json
{
  "groups": [
    {
      "restaurantId": "string",
      "restaurantName": "string",
      "items": [
        {
          "menuItemId": "string",
          "name": "string",
          "image": "https://…",
          "price": 12.99,
          "quantity": 2,
          "lineTotal": 25.98,
          "isAvailable": true
        }
      ],
      "subtotal": 25.98,
      "deliveryFee": 2.99,
      "taxAmount": 1.3,
      "total": 30.27
    }
  ],
  "summary": {
    "itemCount": 2,
    "subtotal": 25.98,
    "deliveryFee": 2.99,
    "taxAmount": 1.3,
    "total": 30.27
  },
  "pendingPayment": {
    "_id": "string",
    "amount": 30.27,
    "createdAt": "ISO date"
  }
}
```

Requirements:

- Rehydrate display data from the current menu item:
  `name`, `image`, `price`.
- If an item was deleted, sold out or its restaurant became inactive, keep it
  visible in the cart with `isAvailable: false` and exclude it from group and
  summary totals.
- Never return another user's cart.
- `pendingPayment` is the customer's most recent `PENDING` payment, or `null`.
- If the cart is empty, return empty groups and a zeroed summary.

### `POST /cart/add`

Body:

```json
{ "menuItemId": "string", "quantity": 1 }
```

Rules:

- Menu item must exist, be available, not be deleted and belong to a public
  (approved + active) restaurant.
- Quantity is `1–99`; adding an existing item increments the quantity.
- Return the updated cart envelope from `GET /cart`.
- If a `PENDING` payment exists, return `409` with
  `Complete or cancel the pending payment before changing the cart.`

### `PUT /cart/update`

Body:

```json
{ "menuItemId": "string", "quantity": 2 }
```

Rules:

- Quantity `0` removes the item; quantities above `99` are rejected.
- Return the updated cart envelope.
- Apply the same pending-payment guard as `POST /cart/add`.

### `DELETE /cart/remove`

Body:

```json
{ "menuItemId": "string" }
```

Rules:

- Remove only the authenticated user's item.
- Return the updated cart envelope.
- Apply the same pending-payment guard.

### `DELETE /cart/clear`

Rules:

- Clear only the authenticated user's cart.
- Return the updated cart envelope.
- Apply the same pending-payment guard.

### `POST /checkout`

Authentication: customer.

Body:

```json
{
  "addressId": "string",
  "deliveryInstructions": "Optional text (max 300 chars)"
}
```

Validation order:

1. Authenticated customer.
2. User has a non-empty `name` and `phone`.
3. `addressId` is a valid ObjectId and belongs to the user.
4. Cart exists and contains at least one available item.
5. No existing `PENDING` payment for the user.
6. Revalidate every cart line:
   - menu item exists and is not deleted
   - menu item is available
   - restaurant exists, is approved and is active
   - current price/name/image are used in the snapshot
7. Recompute all totals with the backend pricing helper.
8. Re-read the menu items and restaurants inside the checkout transaction and
   revalidate public visibility, availability/deletion, item price and delivery
   fee. Any drift aborts with `409` before an order is written.

If validation fails, return `400` or `409` with a clear message and make no
database changes.

If a `PENDING` payment already exists, return it instead of creating duplicate
orders:

```json
{
  "payment": {
    "_id": "string",
    "amount": 60.54,
    "status": "PENDING",
    "method": "MOCK",
    "orderIds": ["string"]
  },
  "orders": [
    {
      "_id": "string",
      "restaurantId": { "_id": "string", "name": "string" },
      "subtotal": 25.98,
      "deliveryFee": 2.99,
      "taxAmount": 1.3,
      "totalAmount": 30.27,
      "status": "created"
    }
  ],
  "resumed": true
}
```

New checkout response:

```json
{
  "payment": {
    "_id": "string",
    "amount": 60.54,
    "status": "PENDING",
    "method": "MOCK",
    "orderIds": ["string"]
  },
  "orders": [ /* created orders */ ],
  "resumed": false
}
```

Rules:

- Create one order per restaurant.
- Each order stores an immutable item/price/address snapshot.
- The catalog is re-read inside the transaction immediately before the inserts;
  if an item or restaurant changed since the pre-check, abort with `409` and
  write nothing.
- Store `deliveryInstructions` on every split order.
- Link every order to the same payment id.
- Do **not** clear the cart in this endpoint.
- Do not set orders to `placed`; only payment success does that.
- Do not create notifications here; feature 29 adds them.

### `GET /payments/:id`

Authentication: customer who owns the payment.

Data shape:

```json
{
  "_id": "string",
  "amount": 60.54,
  "status": "PENDING",
  "method": "MOCK",
  "createdAt": "ISO date",
  "orders": [
    {
      "_id": "string",
      "restaurantId": { "_id": "string", "name": "string" },
      "status": "created",
      "totalAmount": 30.27
    }
  ]
}
```

Rules:

- Return `404` for payments that do not belong to the authenticated customer.
- Do not expose another user's payment or order ids.
- Used to resume/poll the demo payment after a reload.
- A terminal payment left in `finalizationState: 'APPLYING'` by the standalone
  fallback is repaired before the response is built.

### `POST /payments/:id/demo-confirm`

Authentication: customer who owns the payment.

Body:

```json
{ "outcome": "SUCCESS" }
```

or

```json
{ "outcome": "FAILED" }
```

Rules:

- Guard with `ENABLE_DEMO_PAYMENTS=true`; return `404` when the demo flow is
  disabled.
- Verify payment ownership and `method === 'MOCK'`.
- Only a `PENDING` payment can transition.
- If already processed, return the current state with
  `alreadyProcessed: true`; never apply the transition twice.
- `SUCCESS`:
  - payment → `SUCCESS`
  - all linked orders → `placed`
  - clear the customer's cart
- `FAILED`:
  - payment → `FAILED`
  - all linked `created` orders → `cancelled`
  - keep the cart unchanged
- Return the payment plus the updated orders.
- This endpoint exists only for the demo. The backend decides the transition;
  the frontend never writes order statuses directly.

### `POST /payments/webhook`

Keep the existing endpoint but require server-side verification:

- Header: `x-mock-webhook-secret: <MOCK_WEBHOOK_SECRET>`
- Body: `{ "paymentId": "string", "status": "SUCCESS" | "FAILED" }`
- Invalid or missing secret returns `401`.
- Reuse the same finalization service as the demo endpoint.
- Idempotent: already-processed payments return the current state without
  duplicating transitions.

Add `ENABLE_DEMO_PAYMENTS` and `MOCK_WEBHOOK_SECRET` to environment validation.
The demo endpoint must be disabled by default outside local/demo environments.

---

## 🧮 Backend Implementation Notes

### Cart service

- `getCart` must rehydrate current menu data and compute groups/summary.
- `addItemToCart` / `updateCartItemQuantity` must enforce the pending-payment
  guard and the max quantity.
- `removeItemFromCart` and `clearCart` must enforce the same guard.
- Do not store image or restaurant name in the Cart schema; derive them on
  read so they stay current.
- Recompute and persist refreshed item prices/names when the cart is read.
- Use the same pricing helper as checkout.

### Checkout service

- Replace `placeOrderFromCart` internals; keep the exported service name or
  update imports consistently.
- Use a Mongoose transaction for order creation and payment creation.
- A partial failure must roll back all created orders and the payment.
- Do not clear the cart until payment success.
- Check for an existing `PENDING` payment before creating a new one.
- Build address snapshots from the selected Address document.
- Enforce profile completeness in the service, not only in the controller/UI.
- Return the populated restaurant name for each order.
- Update `GET /orders` restaurant population only if needed; feature 29 owns
  customer order presentation.

### Payment service

- Extract a shared `finalizePayment(paymentId, status)` used by:
  - the demo-confirm endpoint
  - the mock webhook
  - any future gateway
- Run payment + order status changes in a transaction.
- Clear the cart inside the success transaction.
- Standalone MongoDB (development only) cannot run that transaction. In that
  fallback, claim the terminal status with `finalizationState: 'APPLYING'`, apply
  the same order/cart writes idempotently, then mark `COMPLETE`. Never leave a
  terminal payment without a way to finish its side effects: startup, a payment
  read, or a finalisation replay must reconcile an `APPLYING` payment. Production
  still requires a replica set.
- Do not create notifications here; feature 29 adds notification callbacks.
- On failure, leave the cart intact and cancel all `created` orders in the
  payment group.
- Reject transitions from `SUCCESS`/`FAILED`.

### Pricing

- Centralize the formula; never let the frontend send totals.
- Use integer-cents math or round at the final step to avoid floating-point
  drift.

### Security

- The webhook secret comparison must be constant-time where practical.
- Do not log secrets or full payment payloads.
- Do not expose full payment method tokens; the demo uses `MOCK` only.
- Saved payment methods are not used by this flow; they remain profile data.

---

## 🧱 Implementation Order (STRICT)

Follow `context/ai-workflow-rules.md`: backend first, then frontend.

### Phase 1 — Backend data and pricing

1. Add the Order breakdown fields and `deliveryInstructions`.
2. Add the pricing helper and environment validation.
3. Update the cart service to rehydrate items and compute summaries.
4. Add the pending-payment guard to cart mutations.

### Phase 2 — Backend checkout

5. Add profile/address/cart/restaurant/item validation.
6. Create split orders with breakdowns and snapshots.
7. Create the `PENDING` payment and support idempotent resume.
8. Do not clear the cart in checkout.
9. Verify with API smoke tests.

### Phase 3 — Backend demo payment

10. Add `GET /payments/:id`.
11. Add `POST /payments/:id/demo-confirm`.
12. Secure the webhook with a secret.
13. Add the demo feature flag and env validation.
14. Verify success, failure, idempotency and cart clearing/retention.

### Phase 4 — Frontend data layer

15. Add `cart.api.ts`, `checkout.api.ts` and `payment.api.ts`.
16. Add `CartContext` and `useCart`.
17. Add `useCheckout` and payment submission state.
18. Verify against the running API.

### Phase 5 — Frontend cart

19. Protect `/cart`.
20. Replace localStorage/local arrays in the cart page.
21. Wire add-to-cart on all catalog surfaces.
22. Update the navbar badge to read CartContext.
23. Add the login gate for guests.
24. Add the pending-payment banner.

### Phase 6 — Frontend checkout and payment

25. Load profile, addresses and cart summary.
26. Add the profile-completeness gate.
27. Add the address selector and delivery instructions.
28. Submit checkout and show the demo payment dialog.
29. Handle success/failure result states.
30. Clear the cart only after success.

### Phase 7 — Documentation and verification

31. Update the docs listed in **Documentation Sync**.
32. Run the full verification checklist.
33. Record the result in `context/progress-tracker.md`.

Each phase must be independently verifiable. Do not start a phase until the
previous phase passes its checks.

---

## 🧠 Frontend Data Layer (STRICT)

No direct `fetch` inside components. No localStorage cart.

### API modules

`src/api/cart.api.ts`

- `getCart()`
- `addToCart(menuItemId, quantity)`
- `updateCartItem(menuItemId, quantity)`
- `removeCartItem(menuItemId)`
- `clearCart()`

`src/api/checkout.api.ts`

- `checkout({ addressId, deliveryInstructions? })`

`src/api/payment.api.ts`

- `getPayment(paymentId)`
- `demoConfirmPayment(paymentId, outcome)`

### CartContext

Create `src/context/CartContext.tsx` and a `useCart` hook.

State:

- `groups`
- `summary`
- `pendingPayment`
- `itemCount`
- `isLoading`
- `error`

Actions:

- `refreshCart()`
- `addItem(menuItemId, quantity?)`
- `updateItem(menuItemId, quantity)`
- `removeItem(menuItemId)`
- `clear()`
- `clearLocalState()` for logout/payment success

Rules:

- Fetch the cart when an authenticated customer session becomes available.
- Clear cart state on logout.
- Use optimistic updates with rollback for quantity changes where practical.
- Refresh after checkout success and after a failed cart mutation.
- The navbar badge reads `itemCount`; remove the `cartUpdated` window event.
- Never persist a guest cart.

### Auth gating

- A reusable `RequireAuthToOrder` dialog/handler opens login/register when a
  guest clicks add-to-cart.
- After login, return the user to the originating page.
- Do not silently drop the click; show the login prompt.

---

## 🖥️ Screen Requirements

### 1. Cart (`/cart`)

- Protected customer route.
- Group items by restaurant with restaurant name.
- Show item image, name, current price, quantity controls and line total.
- Show unavailable items with a warning and a remove action; exclude them from
  totals.
- Show per-restaurant subtotal, delivery fee, tax and total.
- Show the grand summary from `GET /cart`.
- **Clear cart** action with confirmation.
- Empty state with a **Browse restaurants** link.
- If `pendingPayment` exists:
  - Show a **Complete payment** card/banner.
  - Disable cart mutations; explain that the pending payment must be completed.
  - Link to the payment step (checkout).
- Remove the mock coupon input and all fake discounts.
- Remove hardcoded recommended dishes; if recommendations are kept, they must
  come from the real catalog and exclude current cart items.
- Remove all `DISHES` imports.

### 2. Checkout (`/checkout`)

- Protected customer route.
- Load `GET /cart`, `GET /users/me` and `GET /addresses` in parallel.
- **Profile gate:** if the user has no phone or no saved address, show a
  completion card with links:
  - `/profile?tab=personal` for name/phone
  - `/profile?tab=addresses` for addresses
- Disable **Place order** until the gate is satisfied.
- **Delivery address:** selectable list of saved addresses; default address
  preselected. Show add-address link.
- **Delivery instructions:** optional, max 300 chars.
- **Payment:** demo-only selector (Card / Cash on Delivery) with a visible
  **Demo payment — no real charge** note. The selected label is display-only;
  the payment record stays `MOCK`.
- **Order summary:** all values from the backend cart summary; no client-side
  fee/tax math.
- **Place order:**
  - disable while submitting
  - call `POST /checkout`
  - if `resumed: true`, open the payment step for the existing payment
  - otherwise open the demo payment dialog
- **Demo payment dialog:**
  - shows the payment amount and a clear demo notice
  - **Pay now (demo)** → `demo-confirm SUCCESS`
  - **Simulate failure** → `demo-confirm FAILED`
  - disable both while submitting
- **Success:**
  - refresh/clear the cart context
  - show a success card with payment id and order count
  - link to `/profile?tab=orders` until feature 29 replaces `/orders`
- **Failure:**
  - show a failure card/toast
  - cart remains intact
  - link back to the cart or retry payment
- Handle `409` cart/profile changes by refreshing the relevant data and showing
  the backend message.
- Remove the hardcoded address block and all fake totals.

### 3. Add-to-cart surfaces

- `components/menus-page.tsx`
- `pages/RestaurantPublic.tsx`
- Home restaurant cards if they expose an add action
- Any other catalog card with an add button

Rules:

- Guest → login/register prompt.
- Authenticated → `CartContext.addItem`.
- Show a toast on success/failure.
- Disable the active control while its request is pending.
- Use the real menu item `_id`.
- Never write to `foodieflow_cart`.

### 4. Navbar

- Cart badge reads `CartContext.itemCount`.
- Clicking cart while authenticated → `/cart`.
- Clicking cart while a guest → `/login` with a return path.
- Remove the `cartUpdated` listener and localStorage count.
- On logout, clear the badge.

### 5. User dashboard payment methods

- Existing saved payment methods remain manageable in the dashboard.
- They are not used by the demo checkout. Do not imply that a saved card will
  be charged.
- No changes to the payment-method CRUD endpoints.

---

## 🎨 UI/UX Rules

- Use Tailwind + shadcn/ui and `context/ui-context.md` tokens.
- Do not hardcode colors.
- Keep the existing responsive cart/checkout layout.
- Show skeletons during initial cart/checkout loads.
- Disable submit/quantity controls while requests are in flight.
- Use clear, honest copy for the demo payment.
- Preserve form values on failure.
- Use confirmation dialogs for clear-cart and destructive actions.
- Show item-level unavailability clearly; never silently drop items.
- Keep money formatting consistent with the existing UI (two decimals).

---

## ❗ Error Handling

- `401` → redirect to `/login`.
- `403` → show `Unauthorized action`.
- `409` pending payment → show the pending-payment banner, not a generic error.
- `409` cart changed/unavailable → refresh the cart and list the affected items.
- `400` profile incomplete → show the profile-completion gate.
- Network failures → retry button; preserve the cart/form state.
- Payment failure → show a clear failed state and keep the cart.
- Never leave a loading button or skeleton stuck after an error.

---

## 🧱 Architecture Rules

- Pages are containers; cart/checkout components are reusable.
- No business logic inside presentational components.
- No API calls inside components; use API modules and hooks/context.
- Keep the backend authoritative for prices, fees and status transitions.
- Reuse `apiClient`, `getApiErrorMessage`, `ProtectedRoute`, `ConfirmDeleteDialog`
  (or a generic confirm dialog), toasts and shadcn primitives.
- Do not change restaurant/admin dashboards in this feature.
- Update `context/progress-tracker.md` and the architecture docs after
  implementation.

---

## ⚠️ Backend Constraints

- Cart and checkout are authenticated customer-only.
- Every total is recalculated on the server.
- Every order is linked to a payment.
- Checkout must revalidate item availability and restaurant status, including a
  second read inside the transaction so a concurrent change cannot produce a
  stale immutable order.
- Order snapshots are immutable after creation.
- Do not clear the cart before payment success.
- Do not mark orders `placed` from the frontend or from checkout.
- Do not add notification logic here; feature 29 owns it.
- Do not expose another user's cart, payment or address.
- Keep the existing `POST /orders` behavior working, even though checkout is the
  canonical entry point.
- Do not add real payment-provider dependencies.

---

## 🚫 Out of Scope

- Real payment gateways (Stripe, Razorpay, etc.)
- Charging saved payment methods
- Refunds and partial refunds
- Customer cancellation (feature 29)
- Automatic notifications (feature 29)
- Coupons, promo codes, loyalty points or discounts
- Delivery-driver assignment or live tracking
- Guest checkout
- Guest cart merge
- Multi-currency
- Card tokenization and PCI scope
- Changes to restaurant order acceptance/rejection/status endpoints

---

## 🧪 Verification (REQUIRED)

Run these checks before marking the feature complete. Record the results in
`context/progress-tracker.md`.

### Backend

- [x] `npx tsc --noEmit` passes in `backend/`.
- [x] Unauthenticated requests to `/cart`, `/checkout` and payment routes
      return `401`.
- [x] A customer cannot read or mutate another customer's cart/payment.
- [x] `GET /cart` returns current prices, images, groups, summary and pending
      payment.
- [x] Unavailable items are visible but excluded from totals.
- [x] Cart add/update/remove/clear enforce the pending-payment guard.
- [x] Checkout rejects:
      - empty cart
      - missing name/phone
      - missing or foreign address
      - unavailable/deleted item
      - inactive/unapproved restaurant
- [x] Checkout creates one order per restaurant with correct subtotal, delivery
      fee, tax and total.
- [x] Checkout does not clear the cart.
- [x] A second checkout with a `PENDING` payment returns the same payment with
      `resumed: true` and creates no duplicate orders.
- [x] `demo-confirm SUCCESS` marks the payment `SUCCESS`, sets orders to
      `placed`, and clears the cart.
- [x] `demo-confirm FAILED` marks the payment `FAILED`, cancels `created`
      orders, and keeps the cart.
- [x] Duplicate demo-confirm calls are idempotent.
- [x] The demo endpoint is disabled when `ENABLE_DEMO_PAYMENTS` is not `true`.
- [x] The webhook rejects missing/invalid secrets and is idempotent.
- [x] `GET /payments/:id` is owner-scoped.
- [x] Legacy orders without breakdowns do not crash calculations.
- [x] Temporary test data is removed after smoke tests.

### Frontend

- [x] `npx tsc -b --noEmit` passes in `frontend/`.
- [x] `npm run build` succeeds.
- [x] Targeted ESLint on changed files is clean.
- [x] Guests cannot add to cart; they are prompted to log in/register.
- [x] `/cart` and `/checkout` redirect guests to `/login`.
- [x] Cart groups, quantities, removal, clear and totals reflect the backend.
- [x] Unavailable items show warnings and are excluded from totals.
- [x] The navbar badge matches the backend cart count and clears on logout.
- [x] Checkout blocks users without a phone or address and links to the correct
      profile tabs.
- [x] Address selection and delivery instructions are sent correctly.
- [x] Checkout displays backend totals only.
- [x] Demo success clears the cart and shows the success state.
- [x] Demo failure keeps the cart and shows the failure state.
- [x] Pending payment blocks cart edits and offers a completion path.
- [x] Loading, error, empty and retry states work.
- [x] No direct `fetch`, no localStorage cart and no hardcoded totals remain.

### Integration and data

- [x] A real restaurant owner sees the paid order after demo success.
- [x] Restaurant accept/reject/status still work after the checkout changes.
- [x] Admin order/stats views still render the new orders correctly.
- [x] Existing user dashboard profile/address/payment-method flows are
      unaffected.
- [x] `context/architecture.md` no longer describes the cart as
      localStorage-only.

---

## 📚 Documentation Sync (REQUIRED)

Update these files in the same change set:

- `context/progress-tracker.md` — current goal, completed work, verification
  results and open decisions.
- `context/backend-architecture.md` — cart response, pricing rules, checkout
  validation, Order fields, Payment demo endpoints and webhook secret.
- `context/frontend-architecture.md` — CartContext, cart/checkout/payment API
  modules, protected cart route and removal of localStorage cart state.
- `context/architecture.md` — replace the "currently implemented via
  localStorage" cart note and document backend-owned pricing.
- `backend-routes.md` — cart, checkout and payment contracts.
- `context/features/28-cart-checkout-payment.md` — update the contract if an
  approval changes scope.
- `.env.example` files if they are introduced in this change set; document
  `ENABLE_DEMO_PAYMENTS`, `MOCK_WEBHOOK_SECRET`, `DELIVERY_FEE_PER_RESTAURANT`
  and `TAX_RATE`.

Documentation must not lag behind implementation. If a new rule or constraint is
introduced, update the relevant standards file before continuing.

---

## ✅ Acceptance Checklist

- [x] Endpoint approvals are recorded in `context/progress-tracker.md`.
- [x] Order breakdown fields and pricing helper are implemented.
- [x] Cart is MongoDB-backed; localStorage cart is removed.
- [x] CartContext drives the cart page, add buttons and navbar badge.
- [x] Guests must log in/register before ordering.
- [x] Checkout requires name, phone and a saved address on both UI and backend.
- [x] Checkout revalidates items, restaurants, prices and address ownership.
- [x] Checkout revalidates the catalog inside the transaction and returns `409`
      if availability, visibility, price or delivery fee changed.
- [x] Backend totals are the only totals displayed.
- [x] Multi-restaurant checkout creates split orders with correct totals.
- [x] Checkout is idempotent while a payment is pending.
- [x] Demo success/failure transitions are server-side and idempotent.
- [x] Cart clears only after payment success.
- [x] Webhook secret verification is implemented.
- [x] Restaurant owners see paid orders after demo success.
- [x] No direct `fetch`, localStorage cart or client-side fee math remains.
- [x] Backend and frontend typechecks pass.
- [x] Targeted ESLint on changed files is clean.
- [x] `npm run build` succeeds.
- [x] Backend/frontend docs and the progress tracker are updated.

---

## 📝 Completion Record

**Completed:** 2026-11-23.

### Implemented

**Backend**

- Added `utils/pricing.ts` as the single money-math source:
  `calculateOrderTotals`, `sumOrderTotals`, `getConfiguredDeliveryFee`,
  `getConfiguredTaxRate` and `isDemoPaymentsEnabled`.
- Extended `Order` with `subtotal`, `deliveryFee`, `taxAmount` and
  `deliveryInstructions` (trimmed, max 300 chars). Legacy orders remain
  readable through `subtotal ?? totalAmount` and `deliveryFee ?? 0` fallbacks.
- Rebuilt `cart.service.ts`: current name/image/price rehydration (and
  persistence), per-restaurant groups, backend summary, `pendingPayment`,
  unavailable lines kept visible but excluded from totals, max quantity 99 and
  a `409` pending-payment guard on every mutation.
- Rebuilt checkout in `order.service.ts`: profile (`name` + `phone`), address
  ownership, cart contents, restaurant approval/activity and item
  availability/deletion are revalidated; one immutable order per restaurant is
  created with price/address snapshots and `deliveryInstructions`; a single
  `PENDING` payment is created; a second checkout returns the existing payment
  with `resumed: true`; the cart is never cleared here.
- Added `payment.service.ts` shared `finalizePayment` plus `getCustomerPayment`
  and `demoConfirmPayment`; `SUCCESS` marks the payment `SUCCESS`, orders
  `placed` and clears the cart; `FAILED` marks the payment `FAILED`, cancels
  `created` orders and keeps the cart; duplicate calls return the current state
  with `alreadyProcessed: true`.
- Added customer-owned `GET /payments/:id`, guarded
  `POST /payments/:id/demo-confirm` (only when `ENABLE_DEMO_PAYMENTS=true`) and
  secured `POST /payments/webhook` with a constant-time
  `x-mock-webhook-secret` check.
- Added optional transaction support: replica sets/mongos use a real
  transaction. Standalone MongoDB in development uses a resumable
  `finalizationState: 'APPLYING'` claim that is finished by startup/lazy
  reconciliation, with a warning; production fails closed when transactions are
  unavailable.
- Cart, checkout and order routes are customer-only; payment routes enforce
  ownership. Added env validation for the pricing/demo variables and created
  `backend/.env.example`.

**Frontend**

- Added `api/cart.api.ts`, `api/checkout.api.ts`, `api/payment.api.ts`,
  `context/CartContext.tsx` (+ `context/cart-context.ts`) and hooks
  `useCart`/`useCheckout`.
- Rewrote `cart-page.tsx`: real backend groups/totals, skeletons, unavailable
  warnings, pending-payment banner and mutation lock, quantity/remove/clear
  actions, clear confirmation, empty/error/retry states and the mobile footer.
- Rewrote `checkout-page.tsx`: profile-completeness gate, address selector
  (default preselected), delivery instructions, demo payment selector,
  backend totals, pending-payment resume, demo payment dialog, success/failure
  screens and retry.
- Added `AddToCartButton` with the guest **Sign in to order** dialog and return
  path; wired it into `DishCard`, which covers the Menus catalog and Restaurant
  Public menu. Removed the transitional catalog CTA.
- `CartProvider` fetches on customer login, clears on logout and drives the
  navbar/bottom-nav badge. `/cart` is protected for customers; guest cart links
  go to `/login` with a return path. Signup preserves the return path.
- Deleted `utils/cart-storage.ts`, `utils/dishes.ts` and
  `components/catalog/order-cta.tsx`; no `foodieflow_cart` writes remain.
- `ConfirmDeleteDialog` gained a `confirmLabel`; customer `401`s redirect to
  `/login` without changing owner/admin portal redirects.

### Verification

- Backend `npx tsc --noEmit`: clean.
- Backend API smoke test: **106 assertions passed**, covering enriched cart
  math/grouping, unavailable handling, quantity validation, pending guard,
  split checkout, resume/idempotency, demo success/failure/idempotency, cart
  clearing/retention, webhook secrets, ownership, and 400/401/404 cases.
- Demo-disabled path: `POST /payments/:id/demo-confirm` returned `404`
  `"Demo payments are disabled"` with `ENABLE_DEMO_PAYMENTS=false`.
- Frontend `npx tsc -b --noEmit`: clean.
- Targeted ESLint on every changed file: clean.
- `npm run build`: succeeds (only the pre-existing large-chunk and ineffective
  dynamic-import warnings).
- Browser smoke test (headless Edge against temporarily seeded data):
  **73 assertions passed**, covering guest add prompt, `/cart` protection,
  login return path, cart grouping/totals/quantity/removal/clear, unavailable
  exclusion and checkout block, profile gate, address selection, delivery
  instructions, demo failure (cart retained) and success (cart cleared),
  pending-payment lock/resume, navbar badge, order history and logout.
- Integration smoke: **25 assertions passed**. A real restaurant owner saw the
  paid split order (with instructions), accepted/prepared/handed off/delivered
  it; the admin order list and stats included the new order and delivered
  revenue.
- Temporary users, restaurants, menu items, carts, addresses, orders and
  payments were removed; the database was restored to its pre-test state
  (3 users, 3 restaurants, 3 menu items, no orders/payments/carts).

### Notes

- **Endpoint approvals:** all proposed endpoint/API changes were approved as
  instructed on 2026-11-23 and are recorded in `context/progress-tracker.md`
  under Architecture Decisions, following the feature 27 precedent.
- **Delivery fee:** each restaurant's own `deliveryFee` is used (so the
  catalog's displayed fee stays truthful), falling back to
  `DELIVERY_FEE_PER_RESTAURANT` (default `2.99`) for legacy restaurants.
- **Tax:** `TAX_RATE` (default `0.05`), rounded to two decimals at the final
  step.
- **`itemCount`** counts all cart quantities, including unavailable lines;
  monetary totals exclude unavailable lines only.
- **No optimistic quantity updates:** the cart always renders the server
  response so pricing rules are never duplicated in the client.
- **Transactional catalog revalidation:** the initial availability check
  is only a fast fail. The service re-reads the referenced menu items and
  restaurants inside the checkout transaction, revalidates
  `isApproved`/`isActive`/`isAvailable`/`isDeleted`, item price and delivery fee,
  and aborts with `409` before any order insert if anything changed. The
  transaction reads are sequential because two concurrent first operations on
  the same session would both send `startTransaction` and MongoDB rejects that.
- **Standalone MongoDB:** the local dev database can be a standalone `mongod`,
  so payment finalisation uses a development-only resumable claim
  (`finalizationState: 'APPLYING'`) and idempotent side effects; startup and
  lazy reads reconcile anything interrupted. A replica set is required in
  production and the server fails closed otherwise.
- **Demo payments locally:** `backend/.env` (gitignored) has
  `ENABLE_DEMO_PAYMENTS=true` and a generated `MOCK_WEBHOOK_SECRET`;
  `.env.example` documents safe defaults.
- Cancellation and notifications remain out of scope; feature 29 owns them.

