# 29 — Customer Orders, Cancellation and Notifications

> **Status:** ✅ Completed — 2026-11-23.
> **Depends on:** Feature 28 complete.

Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Replace the static customer orders page with real API-backed order history,
status tracking, pre-placement cancellation, reorder and automatic in-app
notifications.

This feature delivers:

- A real `/orders` page backed by `GET /orders`
- Order details with the payment breakdown and delivery snapshot
- Customer cancellation **only while an order is unpaid (`created`)**
- Reorder with real availability checks
- Real previous orders on the Restaurant Public page
- Automatic order notifications for the customer

After this feature, the customer can track every order from payment to
delivery, cancel only an unpaid order, and receive notifications for every
restaurant action.

---

## 🚦 Workflow Gate (STRICT)

This document is a specification, not an implementation approval. Before
writing code:

1. Read the context files listed in `AGENTS.md` in order:
   `project-overview.md` → `architecture.md` → `backend-architecture.md` →
   `frontend-architecture.md` → `ui-context.md` → `code-standards.md` →
   `ai-workflow-rules.md` → `progress-tracker.md`.
2. Confirm that feature 28 is complete. Update the tracker's **Current Goal**
   to this feature before coding.
3. Get explicit confirmation for every endpoint or API behavior change listed
   in **Endpoint Approval Gate** below.
4. Implement the backend first, verify it end-to-end, then build the frontend
   against the working API.
5. Keep the change set limited to this feature. Do not change checkout totals,
   cart behavior or restaurant order acceptance rules.
6. Update the documentation listed in **Documentation Sync** before marking
   the feature complete.

---

## 🧭 Route Structure

No new page routes are required.

- `/orders` → real customer order history (protected customer route)
- `/profile?tab=orders` → dashboard order history (reuses the same data and
  shared order components)
- `/restaurant/:id` → real previous-orders panel for the authenticated
  customer; hidden for guests
- `/profile?tab=notifications` → existing notifications tab, now populated by
  real order events

Success/failure handoff from checkout:

- `/orders?payment=<paymentId>&status=success`
- `/orders?payment=<paymentId>&status=failed`

The orders page reads these params once, shows a success/failure banner, then
removes the params from the URL.

---

## 🔐 Security and Ownership Rules (STRICT)

- Customers can only read their own orders.
- Never accept `userId` from the frontend; derive it from the HTTP-only cookie.
- Cancellation must verify order ownership and the exact allowed status.
- The backend must reject cancellation after placement with `409`.
- Notifications are scoped to the authenticated user; never expose another
  user's notifications.
- Do not trust client-provided status values.
- Do not allow the frontend to create arbitrary order notifications.
- A `401` redirects to `/login`; a `403` shows `Unauthorized action`.

---

## 📌 Product Decisions (Confirmed 2026-11-23)

1. **Cancellation is allowed only before placement.** An order with status
   `created` (unpaid) may be cancelled. Once the payment succeeds and the order
   becomes `placed`, cancellation is not available.
2. **The backend owns cancellation.** It validates ownership, status and the
   linked payment group.
3. **Order notifications are automatic and customer-facing.** The customer is
   notified for placed, accepted, rejected, preparing, out for delivery,
   delivered and cancelled events.
4. **No fake previous orders.** The Restaurant Public page uses real customer
   orders or hides the panel.
5. **No reviews.** Restaurant reviews remain out of project scope and must not
   be reintroduced.

---

## 🧱 Data Model Changes

### `Payment`

Add `CANCELLED` to the status enum:

```ts
status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED'
```

Rules:

- `CANCELLED` means the customer cancelled the unpaid order group.
- `FAILED` continues to mean a demo/gateway payment failure.
- Existing values remain unchanged.

### `Order`

No new fields are required in this feature. Order breakdown fields
(`subtotal`, `deliveryFee`, `taxAmount`, `totalAmount`,
`deliveryInstructions`) were added in feature 28.

### `Notification`

No schema change is required. Use the existing fields:

- `userId`
- `title`
- `message`
- `type`: `success | info | warning | promotion`
- `isRead`

Optional future enhancement (not in this feature): store an `orderId` link.
Do not add it unless explicitly approved.

---

## 🧮 Notification Events

Create a small notification helper, for example
`backend/src/services/order-notification.service.ts`:

```ts
notifyOrderEvent(userId, order, event)
```

It wraps `createNotification` from `notification.service.ts`.

Events:

| Event | Type | Example title | Example message |
| :--- | :--- | :--- | :--- |
| Payment success → orders `placed` | `success` | Order placed | Your order from **{restaurant}** has been placed. |
| Accepted | `info` | Order accepted | **{restaurant}** accepted your order. |
| Rejected | `warning` | Order rejected | **{restaurant}** rejected your order: {reason}. |
| Preparing | `info` | Preparing your order | **{restaurant}** is preparing your order. |
| Out for delivery | `info` | On the way | Your order from **{restaurant}** is on the way. |
| Delivered | `success` | Order delivered | Your order from **{restaurant}** was delivered. Enjoy! |
| Cancelled by customer | `info` | Order cancelled | Your unpaid order from **{restaurant}** was cancelled. |
| Payment failed (demo) | `warning` | Payment failed | Your payment failed and the order was cancelled. Your cart is still available. |

Rules:

- Create notifications **after** the order/payment transaction commits.
- Notification failure must not roll back the order or payment transition.
  Catch and log the error.
- Do not create duplicate notifications for idempotent repeated requests.
- Only notify the customer who owns the order.
- Do not create owner notifications in this feature; the restaurant dashboard
  already polls for new orders and has no notification UI.
- Keep messages short and free of sensitive data.

Call sites:

- `payment.service.finalizePayment` on `SUCCESS` and `FAILED`
- `restaurant.service.acceptOrder`
- `restaurant.service.rejectOrder`
- `restaurant.service.updateOrderStatus` for `preparing`,
  `out_for_delivery`, `delivered`
- the new customer cancellation service

---

## 🛂 Endpoint Approval Gate

Decisions recorded before implementation. The endpoint list below is the
approval request; implementation must not start until it is confirmed.

| Change | Why it is needed | Status |
| :--- | :--- | :--- |
| `GET /orders` — populate restaurant and include breakdown fields | Real order cards and details | Approved 2026-11-23 |
| `GET /orders/:id` — populate restaurant and include breakdown fields | Order details dialog | Approved 2026-11-23 |
| `PUT /orders/:id/cancel` | Cancel unpaid orders only | Approved 2026-11-23 |
| `Payment.status` — add `CANCELLED` | Correct cancellation semantics | Approved 2026-11-23 |
| Automatic order notifications | Customer notification history | Approved 2026-11-23 |
| `GET /notifications` — no change | Reuses the existing endpoint | No change |
| `POST /notifications` — no change | Admin/system creation only | No change |

Rules:

- If an item is not approved, do not implement it.
- Do not add endpoints, status values or response fields beyond this spec
  without explicit confirmation.
- Do not change restaurant accept/reject/status contracts other than creating
  notifications after a successful transition.
- If an approval changes the contract, update this spec before coding.

---

## 📡 Required API Contracts

All responses use the existing `{ success: true, data: ... }` envelope.

### `GET /orders`

Authentication: customer.

Response: an array (preserve the existing shape consumed by the user
dashboard).

Each order includes:

```json
{
  "_id": "string",
  "restaurantId": {
    "_id": "string",
    "name": "string",
    "imageUrl": "https://…"
  },
  "items": [
    {
      "menuItemId": "string",
      "name": "string",
      "priceAtOrder": 12.99,
      "quantity": 2
    }
  ],
  "subtotal": 25.98,
  "deliveryFee": 2.99,
  "taxAmount": 1.3,
  "totalAmount": 30.27,
  "status": "placed",
  "rejectionReason": "string (optional)",
  "rejectionNote": "string (optional)",
  "deliveryInstructions": "string (optional)",
  "addressSnapshot": {
    "addressLine": "string",
    "city": "string",
    "pincode": "string"
  },
  "createdAt": "ISO date",
  "updatedAt": "ISO date"
}
```

Requirements:

- Populate `restaurantId` with `name` and `imageUrl`.
- Sort newest first.
- Preserve the array response so `orderApi.getMyOrders()` and the user
  dashboard continue to work.
- Include every customer order, including `created` and `cancelled` orders.
  The frontend decides which tabs to show.
- Do not expose another customer's orders.
- Legacy orders without breakdown fields must return safe fallbacks
  (`subtotal ?? totalAmount`, `deliveryFee: 0`, `taxAmount: 0`).

### `GET /orders/:id`

Authentication: customer who owns the order.

- Return the populated order shape above.
- Return `404` for orders that do not belong to the customer.
- Return `400` for malformed ids.

### `PUT /orders/:id/cancel`

Authentication: customer who owns the order.

Request body: none.

Success response:

```json
{
  "orders": [
    {
      "_id": "string",
      "restaurantId": { "_id": "string", "name": "string" },
      "status": "cancelled",
      "totalAmount": 30.27
    }
  ],
  "payment": {
    "_id": "string",
    "status": "CANCELLED"
  },
  "alreadyCancelled": false
}
```

Rules:

- Allow cancellation only when the target order status is `created`.
- If the order status is `placed`, `accepted`, `preparing`,
  `out_for_delivery`, `delivered`, `rejected` or `cancelled`, return `409`:
  `Order can no longer be cancelled.`
- Verify the order belongs to the authenticated customer.
- Resolve the linked payment group by `order.paymentId`.
- Cancel every order in the same payment group that is still `created`.
- Set the payment status to `CANCELLED`.
- If the linked payment is missing, cancel only the order.
- If the payment is already `SUCCESS`, reject the cancellation with `409`.
- Do not touch the cart.
- Idempotency:
  - If the order is already `cancelled` and the payment is `CANCELLED`, return
    the current state with `alreadyCancelled: true`.
  - Do not create duplicate notifications.
- Use a transaction for the order/payment updates where a payment exists.

### `GET /notifications`

No contract change. Existing behavior:

- Returns the authenticated user's notifications, newest first.
- Supports mark-one-read, mark-all-read and delete.

### `POST /notifications`

No contract change. Existing behavior:

- Authenticated user-scoped creation endpoint.
- Used by system/demo flows, not by the orders page.

### Restaurant order endpoints

No contract changes. Add notification creation after a successful transition:

- `PUT /restaurant/orders/:id/accept`
- `PUT /restaurant/orders/:id/reject`
- `PUT /restaurant/orders/:id/status`

Notification failures must not change the HTTP response or roll back the order.

---

## 🧮 Backend Implementation Notes

### Customer order service

- Add `getCustomerOrderDetails` population for `restaurantId`.
- Preserve the existing ownership checks.
- Add `cancelCustomerOrder(userId, orderId)`.
- Keep business logic out of controllers.
- Use `.lean()` for reads.

### Cancellation

- Start a transaction.
- Load the order by `_id` and `userId`.
- Validate status `created`.
- If `paymentId` exists:
  - load the payment by `_id` and `userId`
  - reject if status is `SUCCESS`
  - set payment to `CANCELLED` if `PENDING`
  - cancel all orders in `payment.orderIds` that are still `created`
- If no payment exists, cancel the single order.
- Commit, then create the cancellation notification outside the transaction.
- Return the updated order(s) and payment.

### Notifications

- Import notification creation only in service modules; do not call it from
  controllers.
- Add the helper after the state transition succeeds.
- Use `Promise.allSettled` if multiple notifications are created, and log
  rejected promises.
- Do not block the API response on notification creation if it can be safely
  fire-and-forget; if awaited, catch errors.
- Use the restaurant name, not the restaurant id, in messages.

### Earnings

Feature 28 adds per-order breakdowns. Ensure restaurant earnings use the food
subtotal, not the gross total including platform fees/tax:

- `getEarningsSummary` should sum `order.subtotal ?? order.totalAmount` for
  delivered orders.
- Admin platform revenue continues to use `totalAmount` (gross).
- Document this in `context/backend-architecture.md`.

### Migration and compatibility

- Existing `created` orders with no payment are cancellable.
- Existing orders with no breakdown fields display safe fallbacks.
- Do not rewrite historical order documents unless a one-off migration is
  explicitly approved.

---

## 🧱 Implementation Order (STRICT)

Follow `context/ai-workflow-rules.md`: backend first, then frontend.

### Phase 1 — Backend order data

1. Populate restaurant data in `GET /orders` / `GET /orders/:id`.
2. Ensure new Order breakdown fields are returned with legacy fallbacks.
3. Update restaurant earnings to use `subtotal ?? totalAmount` for delivered
   orders.
4. Verify with API smoke tests.

### Phase 2 — Backend cancellation

5. Add `CANCELLED` to the Payment enum.
6. Implement `cancelCustomerOrder`.
7. Add the controller and `PUT /orders/:id/cancel` route.
8. Verify ownership, status rules, payment-group cancellation and idempotency.

### Phase 3 — Notifications

9. Add `order-notification.service.ts`.
10. Wire payment success/failure, accept, reject and status updates.
11. Ensure notification failures never roll back order transitions.
12. Verify exactly one notification per event.

### Phase 4 — Frontend data layer

13. Extend `order.api.ts` types and add `cancelOrder`.
14. Add `useCustomerOrders`.
15. Add shared order status/status-timeline components.
16. Verify against the running API.

### Phase 5 — Customer orders UI

17. Replace the static `/orders` page.
18. Add detail dialog, cancellation and reorder.
19. Add the payment success/failure banner.
20. Add active-order polling.
21. Update the user dashboard order history to reuse the shared components.

### Phase 6 — Restaurant public previous orders

22. Load real customer orders for the restaurant when authenticated.
23. Hide the panel for guests.
24. Wire reorder and remove the fake data.

### Phase 7 — Documentation and verification

25. Update the docs listed in **Documentation Sync**.
26. Run the full verification checklist.
27. Record the result in `context/progress-tracker.md`.

Each phase must be independently verifiable. Do not start a phase until the
previous phase passes its checks.

---

## 🧠 Frontend Data Layer (STRICT)

No direct `fetch` inside components.

### `src/api/order.api.ts`

Extend the `Order` type:

- `restaurantId` may be populated with `{ _id, name, imageUrl }`
- `subtotal`, `deliveryFee`, `taxAmount`
- `deliveryInstructions?`
- `rejectionReason?`, `rejectionNote?`

Add:

- `cancelOrder(id)`

Keep:

- `getMyOrders()`
- `getOrderById(id)`

### Hooks

`src/hooks/useCustomerOrders.ts`

State:

- `orders`
- `isLoading`
- `error`
- `isRefreshing`
- `cancellingId`
- `reorderingId`

Actions:

- `refresh()`
- `cancelOrder(id)` with optimistic status update and rollback
- `reorder(order)` — add available items through `CartContext`
- `retry()`

Rules:

- Poll active orders every 20–30 seconds while the page is visible and at least
  one order is active (`created`, `placed`, `accepted`, `preparing`,
  `out_for_delivery`).
- Pause polling when `document.hidden` is true.
- Stop polling when every order is in a terminal state.
- Clear timers on unmount.
- Do not poll the dashboard and `/orders` simultaneously if both are mounted;
  one page owns its timer.
- Use `CartContext` for reorder; do not call cart API directly from components.

### Shared components

Create reusable customer order components, for example under
`src/components/user/orders/`:

- `CustomerOrderCard`
- `OrderStatusTimeline`
- `OrderDetailsDialog`
- `CancelOrderDialog`
- `OrderPaymentBanner`

Reuse the existing `utils/order-status.ts` for labels and badge colors. Extend
it with the `created` label **Awaiting payment** if needed.

Rules:

- The `/orders` page and the user dashboard order history must not duplicate
  status mapping or dialog markup.
- Keep components presentational; data comes from the hook.

---

## 🖥️ Screen Requirements

### 1. Customer Orders (`/orders`)

- Protected customer route.
- Fetch real orders; remove the static `ORDERS` array.
- Desktop filters:
  - All Orders
  - Orders in Progress (`created`, `placed`, `accepted`, `preparing`,
    `out_for_delivery`)
  - Delivered
  - Cancelled / Rejected
- Mobile tabs:
  - Active Orders
  - Past Orders (`delivered`, `rejected`, `cancelled`)
- Order cards show:
  - Restaurant name and cover image
  - Order id and formatted date
  - Status badge
  - Item summary and item count
  - Total amount
  - Contextual actions
- `created` order card:
  - **Awaiting payment** status
  - **Complete payment** → `/checkout` (the pending payment resumes there)
  - **Cancel order** → confirmation dialog
- `placed`/in-progress order card:
  - **View details**
  - **Track order** scrolls to / opens the status timeline
  - No cancel action
- `delivered` order card:
  - **Reorder**
  - **View details**
- `rejected` order card:
  - Show rejection reason/note
  - **Reorder** if any item is still available
- `cancelled` order card:
  - **Reorder**
- Pagination: 5 orders per page, client-side, with the existing button style.
- Empty state:
  - No orders yet → **Browse restaurants** link
  - No results for the selected filter → reset filter action
- Loading skeleton cards and retryable error state.

### 2. Order Details Dialog

- Restaurant name and image.
- Status badge and timeline:
  - Created → Placed → Accepted → Preparing → Out for delivery → Delivered
  - Rejected / Cancelled displayed as terminal states with reason.
- Item table:
  - name, quantity, unit price snapshot, line total
- Payment breakdown:
  - subtotal, delivery fee, tax, total
- Delivery address snapshot.
- Delivery instructions if present.
- Order id and timestamps.
- Action footer:
  - Cancel only when status is `created`
  - Reorder when status is delivered/rejected/cancelled (or any terminal state)
  - Close

### 3. Cancellation

- Only show the cancel action for `created` orders.
- Confirmation dialog copy must be explicit:
  **You can only cancel before payment. Once the order is placed, it cannot be
  cancelled.**
- Call `PUT /orders/:id/cancel`.
- On success:
  - update the order status to `cancelled` in the list
  - show a toast
  - create/refresh the notification list if the notifications tab is open
- On `409`:
  - refresh the order list
  - show the backend message
- Disable the action while pending.

### 4. Reorder

- Add every item from the order to the cart through `CartContext`.
- The cart API validates current availability and restaurant status.
- If some items are unavailable:
  - add the available items
  - show a toast listing the skipped items
- If no items can be added, show an error toast and keep the user on the page.
- On success, navigate to `/cart`.
- Do not copy old prices; the cart uses current prices.
- Reorder does not bypass the login gate; the page is already protected.

### 5. Payment result banner

- On `/orders?payment=<id>&status=success`:
  - show **Payment successful — your order has been placed.**
  - refresh the order list
- On `status=failed`:
  - show **Payment failed — your cart is still available.**
  - link to `/cart`
- Remove the query params after displaying the banner once.

### 6. Notification feedback

- The existing Notifications tab must show the new order notifications.
- Mark-as-read, mark-all-read and delete continue to work.
- Add an unread count badge to the user sidebar/notifications nav item if it is
  low-risk and the current layout supports it; otherwise leave the list-only
  behavior.
- Do not add a new notifications page or push/WS infrastructure.

### 7. User dashboard order history

- Reuse the shared order components.
- Keep the existing tabs but align them with the same status groups.
- Show the new breakdown fields and delivery instructions in the detail dialog.
- Provide a **View all orders** link to `/orders`.
- Cancellation may be offered for `created` orders, but it must use the same
  hook/dialog and backend rule.

### 8. Restaurant Public previous orders

- If the visitor is an authenticated customer:
  - fetch their real orders
  - filter to the current restaurant
  - show the latest 3 with status and total
  - **Reorder** adds that order's items to the cart
- If the visitor is a guest:
  - hide the panel or show **Sign in to see your previous orders**
- Remove all fake `previousOrders` data.
- Do not reintroduce fake reviews.

---

## 🎨 UI/UX Rules

- Use Tailwind + shadcn/ui and `context/ui-context.md` tokens.
- Do not hardcode colors.
- Keep the existing order-card visual language and responsive layout.
- Show skeletons during initial loads and while cancelling/reordering.
- Disable action buttons while their request is pending.
- Use confirmation dialogs for cancellation.
- Show clear, honest empty and error states.
- Use the existing money and date formatting patterns.
- Keep the status timeline readable on mobile (horizontal scroll or stacked).
- Do not show a cancel button on any order that is not `created`.

---

## ❗ Error Handling

- `401` → redirect to `/login`.
- `403` → show `Unauthorized action`.
- `404` order → remove it from the list and refresh.
- `409` cancellation → refresh the order and show the backend message.
- Reorder failures → show which items failed and keep the user on the page.
- Network failure → retry button; preserve the selected filter/page.
- Notification failures must not surface as order failures.
- Do not leave loading buttons or timers stuck after an error or unmount.

---

## 🧱 Architecture Rules

- Pages are containers; order cards/dialogs are reusable components.
- No API calls inside presentational components.
- Keep data fetching and polling in hooks.
- Keep cancellation and notification logic in backend services.
- Reuse `apiClient`, `getApiErrorMessage`, `ProtectedRoute`, `CartContext`,
  `ConfirmDeleteDialog` (or a generic confirm dialog), toasts and shadcn
  primitives.
- Do not change restaurant order acceptance rules or checkout totals.
- Update `context/progress-tracker.md` and the architecture docs after
  implementation.

---

## ⚠️ Backend Constraints

- Customers can only access and cancel their own orders.
- Cancellation is allowed only for `created` orders.
- After payment success (`placed`), cancellation is impossible.
- Cancellation of a split payment group must cancel all still-`created` orders
  in that group.
- Notifications are best-effort after commit; never roll back order state.
- Do not create notifications from controllers.
- Do not add a new Notification model field unless explicitly approved.
- Do not change the existing restaurant accept/reject/status HTTP contracts.
- Do not add refunds, real gateway calls or driver assignment.

---

## 🚫 Out of Scope

- Cancellation after placement / after payment success
- Refunds and partial refunds
- Customer editing an order
- Reviews and ratings submission
- Owner notification UI (the restaurant dashboard already polls orders)
- Push notifications, email, SMS or WebSocket delivery
- Live GPS/driver tracking
- Real payment gateways
- Reorder discounts or coupons
- Admin changing customer order statuses
- Order chat

---

## 🧪 Verification (REQUIRED)

Run these checks before marking the feature complete. Record the results in
`context/progress-tracker.md`.

### Backend

- [x] `npx tsc --noEmit` passes in `backend/`.
- [x] Unauthenticated order requests return `401`.
- [x] A customer cannot read or cancel another customer's order (`404`/`403`).
- [x] `GET /orders` returns only the authenticated customer's orders, newest
      first, with a populated restaurant and breakdown fields.
- [x] Legacy orders without breakdown fields return safe fallbacks.
- [x] `PUT /orders/:id/cancel` cancels a `created` order and its payment group.
- [x] Cancelling a `placed`/in-progress/delivered order returns `409`.
- [x] Cancellation is idempotent and does not duplicate notifications.
- [x] `Payment.status` accepts `CANCELLED`.
- [x] Demo payment failure still cancels `created` orders and keeps the cart.
- [x] Restaurant earnings use `subtotal ?? totalAmount` for delivered orders.
- [x] Notification rows are created exactly once for:
      placed, accepted, rejected, preparing, out for delivery and delivered.
- [x] Notification failure does not change the order HTTP response.
- [x] Owner order acceptance/rejection/status transitions still work.
- [x] Temporary test orders/notifications are removed after smoke tests.

### Frontend

- [x] `npx tsc -b --noEmit` passes in `frontend/`.
- [x] `npm run build` succeeds.
- [x] Targeted ESLint on changed files is clean.
- [x] `/orders` shows real orders; no static `ORDERS` array remains.
- [x] Desktop filters and mobile tabs work.
- [x] Order detail dialog shows items, breakdown, address, instructions, status
      and rejection details.
- [x] Cancel is visible only for `created` orders and works with confirmation.
- [x] No cancel action is available after `placed`.
- [x] Reorder adds available items at current prices and navigates to `/cart`.
- [x] Unavailable reorder items are reported honestly.
- [x] Payment success/failure banners work and are dismissed from the URL.
- [x] Active orders poll while visible and stop at terminal states.
- [x] User dashboard order history reuses the shared components and compiles.
- [x] Restaurant Public previous orders are real for authenticated customers
      and hidden for guests.
- [x] Notifications tab shows the new events and existing read/delete actions
      still work.
- [x] Loading, empty, error and retry states work.
- [x] No direct `fetch` or fake order/review data remains.

### Integration and data

- [x] Full customer journey works:
      browse → login → cart → checkout → demo pay → orders → restaurant
      accepts → preparing → out for delivery → delivered.
- [x] The customer sees status updates and notifications for each event.
- [x] Cancelling an unpaid order frees the cart for a new checkout.
- [x] Admin order/stats views still render the orders.
- [x] Restaurant dashboard live orders/history still work.
- [x] No regressions to auth, addresses, payment methods or catalog browsing.

---

## 📚 Documentation Sync (REQUIRED)

Update these files in the same change set:

- `context/progress-tracker.md` — current goal, completed work, verification
  results and open decisions.
- `context/backend-architecture.md` — `GET /orders` population, cancellation
  endpoint, `Payment.CANCELLED`, notification events and earnings rule.
- `context/frontend-architecture.md` — orders API/hook, shared order
  components, polling behavior and restaurant previous-orders behavior.
- `context/architecture.md` — only if the cancellation or payment-state rule is
  structural.
- `backend-routes.md` — add `PUT /orders/:id/cancel` and document order
  population.
- `context/features/29-customer-orders-notifications.md` — update the contract
  if an approval changes scope.

Documentation must not lag behind implementation. If a new rule or constraint is
introduced, update the relevant standards file before continuing.

---

## ✅ Acceptance Checklist

- [x] Endpoint approvals are recorded in `context/progress-tracker.md`.
- [x] `GET /orders` and `GET /orders/:id` populate the restaurant and include
      breakdown fields.
- [x] `PUT /orders/:id/cancel` is implemented and owner-scoped.
- [x] Only `created` orders can be cancelled; `placed`+ returns `409`.
- [x] Split payment groups cancel all still-`created` orders.
- [x] `Payment.status` supports `CANCELLED`.
- [x] Automatic customer notifications are created for every order event.
- [x] Duplicate/idempotent requests do not create duplicate notifications.
- [x] Notification failures never roll back order state.
- [x] Restaurant earnings use food subtotal for delivered orders.
- [x] `/orders` is fully API-backed with filters, tabs, pagination, details,
      cancellation and reorder.
- [x] Payment success/failure banners work.
- [x] Active orders poll safely and stop polling when appropriate.
- [x] User dashboard order history reuses the shared components.
- [x] Restaurant Public previous orders are real or hidden for guests.
- [x] No static orders or fake reviews remain.
- [x] Backend and frontend typechecks pass.
- [x] Targeted ESLint on changed files is clean.
- [x] `npm run build` succeeds.
- [x] Backend/frontend docs and the progress tracker are updated.

---

## 📝 Completion Record

**Completed:** 2026-11-23.

### Implemented

- **Endpoint approvals:** Approved for implementation as instructed on
  2026-11-23, following the feature 27/28 precedent: `GET /orders` and
  `GET /orders/:id` population/breakdowns, `PUT /orders/:id/cancel`,
  `Payment.status = CANCELLED` and automatic customer order notifications.
- **Order reads:** `GET /orders` returns only the authenticated customer's
  orders, newest first, with `restaurantId` populated (`name imageUrl`) and safe
  legacy fallbacks (`subtotal ?? totalAmount`, `deliveryFee: 0`,
  `taxAmount: 0`). `GET /orders/:id` uses the same shape and returns `400` for
  malformed ids and `404` for missing/foreign orders.
- **Cancellation:** `PUT /orders/:id/cancel` verifies ownership, allows only
  `created` orders, cancels every still-`created` order in the linked payment
  group, sets the payment to `CANCELLED`, keeps the cart and returns
  `409 Order can no longer be cancelled.` afterwards. Repeats return
  `alreadyCancelled: true` without duplicate notifications. Transactional where
  supported, with the existing standalone fallback.
- **Notifications:** Added `order-notification.service.ts` with best-effort
  events for `placed`, `accepted`, `rejected`, `preparing`,
  `out_for_delivery`, `delivered`, `cancelled` and `payment_failed`. Calls occur
  after commits; failures are caught and logged. Payment success notifies once
  per restaurant order; payment failure and idempotent repeats do not duplicate.
- **Earnings:** Delivered restaurant earnings now sum
  `order.subtotal ?? order.totalAmount`; admin revenue remains gross
  `totalAmount`.
- **Frontend data layer:** Extended `api/order.api.ts`, added
  `useCustomerOrders` (25 s visible-tab polling, optimistic cancellation with
  rollback, retry/refresh) and `useReorder` (sequential `CartContext` adds with
  honest skipped-item reporting).
- **Shared order UI:** Added `components/user/orders/` components for the card,
  status badge, timeline, details dialog, cancel dialog and payment banner.
  Extended `utils/order-status.ts` with customer labels (`created` → Awaiting
  payment), active/past groups and guard helpers.
- **`/orders`:** Replaced the static page with real API data, desktop filters,
  mobile tabs, 5-per-page pagination, skeletons, empty/error states, details,
  cancel/reorder and payment result banners with URL cleanup.
- **Dashboard reuse:** Rewrote user `OrderHistory` and recent orders in
  `DashboardOverview` to reuse the shared hook/components and added a
  **View all orders** link.
- **Restaurant Public:** Replaced fake previous orders with the signed-in
  customer's latest three real orders for that restaurant, reorder support and a
  sign-in prompt for guests. No reviews or fake data were reintroduced.
- **Checkout handoff:** `useCheckout` now navigates to
  `/orders?payment=<id>&status=success|failed`; the inline success/failure
  screens were removed.
- **Docs:** Updated `context/backend-architecture.md`,
  `context/frontend-architecture.md`, `context/architecture.md`,
  `backend-routes.md`, this completion record and the progress tracker.

### Verification

- Backend `npx tsc --noEmit` — clean.
- Backend API smoke (temporary seed, removed afterwards) passed:
  `401` for anonymous requests; ownership isolation (`404`); malformed id
  (`400`); populated orders; legacy fallbacks; split-group unpaid cancellation
  with `Payment.CANCELLED`; idempotent repeat; failed demo payment cancelling
  `created` orders and keeping the cart; one `Payment failed` notification per
  group; successful payment placing every order; one `Order placed`
  notification per restaurant order; `409` cancellation after `placed` and
  `delivered`; owner accept → preparing → out_for_delivery → delivered with
  exactly one notification each; rejection reason notification; earnings using
  subtotal and legacy `totalAmount`.
- Frontend `npx tsc -b --noEmit` — clean.
- Targeted ESLint on every changed file — clean.
- `npm run build` — succeeds.
- Static review confirmed no static `ORDERS` array, fake previous orders or
  direct `fetch` calls remain in the customer order surfaces.
- **Headless Edge browser smoke (temporary seed, removed afterwards) passed
  72/72 assertions:** empty customer `/orders` and restaurant prompt; real
  order list and three-page pagination; desktop filters; success/failure
  payment banners with URL cleanup; details dialog items, breakdown, delivery
  snapshot and timeline; unpaid cancellation through the confirmation dialog
  (order and payment became cancelled, and exactly one `Order cancelled`
  notification appeared in the dashboard); reorder from `/orders` and
  Restaurant Public; dashboard recent orders and order-history filters;
  authenticated latest-three previous orders and the guest sign-in prompt;
  mobile Active/Past tabs and pagination.
- **Browser smoke caught a filter defect:** `Cancelled / Rejected` previously
  used the broader past-status group and included delivered orders. The shared
  `CUSTOMER_CLOSED_ORDER_STATUSES` group now scopes the `/orders` and dashboard
  Cancelled filters to `rejected`/`cancelled`. After the fix,
  `npx tsc -b --noEmit`, targeted ESLint and `npm run build` are clean.

### Notes

- The optional unread notification badge was skipped because it was explicitly
  low-risk/optional and the current sidebar layout did not already support it.
- Guests see a sign-in prompt in the Restaurant Public previous-orders panel
  rather than a hidden panel; both behaviors were allowed by the spec.
- No new Notification fields, endpoints beyond the approved list, refunds,
  post-placement cancellation or push/WebSocket delivery were added.
