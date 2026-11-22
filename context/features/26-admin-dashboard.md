# 26 — Admin Dashboard

> **Status:** ✅ Complete — implemented and verified on 2026-11-22.
> See the completion record at the end of this document.

Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Implement a complete, API-backed **Admin Dashboard** at:

`/admin/dashboard`

The dashboard allows administrators to:

- Monitor platform health and key metrics
- Approve, reject and deactivate restaurants
- View all orders across the platform
- Manage users and their roles/status
- Review analytics
- Manage their own profile and password
- Log out securely

At the start of this feature, the `components/admin/*` screens were static
placeholders. They have been replaced with real data, loading states and error
handling.

---

## 🚦 Workflow Gate (STRICT)

This document is a specification, not an implementation approval. Before
writing code:

1. Read the context files listed in `AGENTS.md` in order:
   `project-overview.md` → `architecture.md` → `backend-architecture.md` →
   `frontend-architecture.md` → `ui-context.md` → `code-standards.md` →
   `ai-workflow-rules.md` → `progress-tracker.md`.
2. Confirm that feature 25 is complete. If the tracker still lists feature 25
   as the current goal, update the Current Goal to this feature before coding.
3. Get explicit confirmation for every endpoint or API behavior change listed
   in **Endpoint Approval Gate** below. Do not add endpoints or query
   parameters by assumption.
4. Implement the backend first, verify it end-to-end, then build the frontend
   against the working API.
5. Keep the change set limited to this feature. Do not refactor unrelated
   modules.
6. Update the documentation listed in **Documentation Sync** before marking
   the feature complete.

---

## 🧭 Route Structure

Base route:

`/admin/dashboard`

Pages:

- `/admin/dashboard` → Dashboard overview
- `/admin/dashboard/restaurants` → Restaurant management
- `/admin/dashboard/orders` → Order management
- `/admin/dashboard/users` → User management
- `/admin/dashboard/analytics` → Analytics
- `/admin/dashboard/settings` → Admin settings

Legacy route:

- `/admin-dashboard` → redirect to `/admin/dashboard`

### Route implementation

- Convert `AdminDashboard` into a layout component with `<Outlet />`.
- Convert `AdminSidebar` from tab state (`activeTab` / `setActiveTab`) to
  route-aware `NavLink` items.
- Keep the admin layout outside the public site layout.
- Add a catch-all child route that redirects to `/admin/dashboard`.
- Update `AdminLoginForm`, the desktop navbar and the mobile navbar to use
  `/admin/dashboard`.
- Update any role-based redirect that still sends admins to
  `/admin-dashboard`.

### Architecture documentation reconciliation

`context/frontend-architecture.md` currently documents the admin area as a
single `/admin-dashboard` route. This spec supersedes that entry. Update the
Admin section of `frontend-architecture.md` to list the nested routes in the
same change set. Do not leave the architecture doc describing the old
tab-based shell.

---

## 🔐 Global Security Rules (STRICT)

- Admin-only access. Use `ProtectedRoute allowedRoles={['admin']}`.
- Never send `adminId` or `role` from the frontend.
- The backend must extract the admin from the HTTP-only cookie session.
- Do not trust client-provided ownership or role values.
- A `401` must redirect to `/admin/login`.
- A `403` must show `Unauthorized action`.
- Admin mutations must be idempotent and safe to retry.

---

## 🧱 Backend State

Implemented for this feature:

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/admin/restaurants?page=&limit=&isApproved=&isActive=&search=` | Paginated restaurant list with owner population |
| POST | `/admin/restaurants/:id/approve` | Approve a restaurant |
| POST | `/admin/restaurants/:id/reject` | Reject a restaurant |
| PUT | `/admin/restaurants/:id/deactivate` | Deactivate a restaurant |
| GET | `/admin/orders?page=&limit=&status=&restaurantId=&search=&from=&to=` | Admin-wide paid order list |
| GET | `/admin/stats?range=7d\|30d\|90d` | Platform totals and analytics |
| GET | `/users` | List all users |
| GET | `/users/:id` | Fetch one user |
| PUT | `/users/:id` | Update user fields; self role/`isActive` changes rejected with `400` |
| DELETE | `/users/:id` | Soft-deactivate a user |
| GET | `/auth/me` | Current admin session |
| PUT | `/users/me` | Update own profile |
| PUT | `/auth/update-password` | Change own password |

Not implemented (rejected in the approval gate):

- `POST /admin/restaurants` — admin-created restaurant + owner account.
  The Add Restaurant UI action was removed.

### Remaining limitations

- `GET /users` returns the full user list without pagination or search;
  user search and filtering are client-side.
- `Restaurant` has no `isDeleted` field. Pending and rejected restaurants are
  distinguished by `isApproved` + `isActive`:
  - pending: `isApproved: false`, `isActive: true`
  - rejected: `isApproved: false`, `isActive: false`
  - approved active: `isApproved: true`, `isActive: true`
  - approved inactive: `isApproved: true`, `isActive: false`

---

## 🛂 Endpoint Approval Gate

Decisions recorded before implementation. Approved items are implemented;
rejected items are not.

| Change | Why it is needed | Status |
| :--- | :--- | :--- |
| `GET /admin/orders` | Admin-wide order list, search and filters | Approved 2026-11-22 |
| `GET /admin/stats` | Dashboard metrics, charts and analytics | Approved 2026-11-22 |
| `GET /admin/restaurants` owner population | Show owner name, email and phone | Approved 2026-11-22 |
| `GET /admin/restaurants` `search` param | Server-side search by restaurant/owner | Approved 2026-11-22 |
| `GET /admin/restaurants` `isActive` param | Distinguish pending from rejected | Approved 2026-11-22 |
| `POST /admin/restaurants` | Functional Add Restaurant wizard | Rejected — not implemented; Add Restaurant action removed |

Rules:

- If an item is not approved, do not implement it.
- Keep the UI honest: hide or disable the dependent action and show a clear
  placeholder/empty state instead of fake data.
- Do not add any endpoint, query parameter or response field that is not in
  this spec without explicit confirmation.
- If an approval changes the contract, update this spec before coding.

Decision record: the required endpoints and restaurant query enhancements were
approved on 2026-11-22. The optional `POST /admin/restaurants` endpoint was
rejected, so the admin UI has no Add Restaurant action.

---

## 📡 Required API Contracts

### `GET /admin/orders`

Query parameters:

- `page` (default `1`)
- `limit` (default `20`, max `100`)
- `status` (optional order status)
- `restaurantId` (optional)
- `search` (optional: order id, customer name/email, restaurant name)
- `from` / `to` (optional ISO dates)

Response:

```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "_id": "string",
        "userId": {
          "_id": "string",
          "name": "string",
          "email": "string",
          "phone": "string"
        },
        "restaurantId": {
          "_id": "string",
          "name": "string"
        },
        "items": [
          {
            "menuItemId": "string",
            "name": "string",
            "priceAtOrder": 12.5,
            "quantity": 2
          }
        ],
        "totalAmount": 25,
        "addressSnapshot": {
          "addressLine": "string",
          "city": "string",
          "pincode": "string"
        },
        "status": "placed",
        "createdAt": "ISO date",
        "updatedAt": "ISO date"
      }
    ],
    "total": 123,
    "page": 1,
    "limit": 20,
    "totalPages": 7
  }
}
```

Requirements:

- Populate customer (`name email phone`) and restaurant (`name`).
- Exclude `created` unpaid orders from the admin order list.
- Sort newest first.
- Validate `status`, `page`, `limit`, `restaurantId` and date filters.
- Allowed `status` values: `placed`, `accepted`, `preparing`,
  `out_for_delivery`, `delivered`, `rejected`, `cancelled`.
- Admin-only access.

Search behavior:

- If `search` is a valid ObjectId, match it against `_id`.
- Otherwise resolve matching customer IDs from `User` by name/email and
  matching restaurant IDs from `Restaurant` by name, then combine with `$or`.
- Escape regex input before use.
- Never pass raw search text into an unsafe query operator.

---

### `GET /admin/stats`

Query parameters:

- `range` — `7d` | `30d` | `90d` (default `30d`)

Response:

```json
{
  "success": true,
  "data": {
    "range": "30d",
    "totals": {
      "orders": 1234,
      "revenue": 45678.9,
      "users": 500,
      "activeRestaurants": 42,
      "pendingApprovals": 3
    },
    "rangeTotals": {
      "orders": 120,
      "revenue": 3456.7
    },
    "series": [
      {
        "date": "2026-11-16",
        "orders": 12,
        "revenue": 345.6
      }
    ],
    "statusBreakdown": [
      {
        "status": "delivered",
        "count": 900
      }
    ],
    "topRestaurants": [
      {
        "restaurantId": "string",
        "name": "string",
        "orders": 120,
        "revenue": 3456.7
      }
    ]
  }
}
```

Definitions:

- `totals` is an all-time platform snapshot.
- `totals.orders` = count of orders where `status != 'created'`.
- `totals.revenue` = sum of `totalAmount` for `delivered` orders.
- `totals.users` = total number of users.
- `totals.activeRestaurants` = restaurants where `isApproved: true` and
  `isActive: true`.
- `totals.pendingApprovals` = restaurants where `isApproved: false` and
  `isActive: true` (rejected restaurants are excluded).
- `rangeTotals` is scoped to the requested `range`:
  - `orders` = non-`created` orders in range.
  - `revenue` = delivered revenue in range.
- `series` is daily, covers the requested range, includes days with zero
  orders, and is sorted ascending.
- `statusBreakdown` is range-scoped and excludes `created`.
- `topRestaurants` returns the top 5 by delivered revenue in the requested
  range and includes the restaurant name.

---

### Existing restaurant endpoint enhancement

`GET /admin/restaurants` must support these additional query parameters:

- `search` — optional; matches restaurant name or owner name/email.
- `isActive` — optional boolean; filters the active flag.
- `page` / `limit` / `isApproved` — existing behavior is preserved.

It must populate the owner:

```json
{
  "_id": "string",
  "name": "string",
  "description": "string",
  "addressLine": "string",
  "city": "string",
  "state": "string",
  "pincode": "string",
  "rating": 4.5,
  "isApproved": true,
  "isActive": true,
  "ownerId": {
    "_id": "string",
    "name": "string",
    "email": "string",
    "phone": "string"
  },
  "createdAt": "ISO date"
}
```

---

### Optional `POST /admin/restaurants`

Only implement if explicitly approved.

> **Decision (2026-11-22):** Not approved. This endpoint was not implemented
> and the Add Restaurant action was removed from the admin UI. This section is
> retained for reference only.

Request body:

```json
{
  "owner": {
    "name": "string",
    "email": "string",
    "password": "string",
    "phone": "string"
  },
  "restaurant": {
    "name": "string",
    "description": "string",
    "addressLine": "string",
    "city": "string",
    "state": "string",
    "pincode": "string"
  }
}
```

Rules:

- Create the owner with role `restaurantOwner`.
- Create the restaurant linked to that owner.
- Set `isApproved: true` and `isActive: true`.
- Validate the owner password with the existing password policy.
- Reject duplicate owner emails.
- Return `201` with the created restaurant.
- Avoid orphaned owner accounts: roll back the owner if restaurant creation
  fails.
- If this endpoint is not approved, remove/hide the **Add Restaurant** action.

---

## 🧮 Backend Implementation Notes

### Query validation

- Validate every query parameter with Zod before the service call.
- Coerce `page`/`limit` to numbers and enforce `page >= 1`,
  `1 <= limit <= 100`.
- Validate `status` against the allowed `Order` statuses, excluding `created`.
- Validate `restaurantId` as an ObjectId.
- Validate `from`/`to` as ISO dates and reject `from > to`.
- Validate `range` as `7d | 30d | 90d`.
- Validate `isApproved`/`isActive` as booleans.

### `GET /admin/orders`

- Base query: `{ status: { $ne: 'created' } }`.
- Apply `status`, `restaurantId` and date filters.
- Populate `userId` (`name email phone`) and `restaurantId` (`name`).
- Sort by `createdAt: -1`.
- Return `total`, `page`, `limit` and `totalPages`.
- Use `.lean()` for read-only responses.

### `GET /admin/stats`

- Use MongoDB aggregation; do not load all orders into memory.
- `totals` is an all-time snapshot.
- `rangeTotals`, `series`, `statusBreakdown` and `topRestaurants` are scoped to
  the requested `range`.
- Zero-fill days with no orders.
- Count only `delivered` orders toward revenue.

### `GET /admin/restaurants` enhancements

- Populate `ownerId` with `name email phone`.
- For `search`, resolve matching owner IDs from `User` first, then query with
  `$or` against restaurant name and owner ID; escape regex input.
- Apply `isActive` alongside `isApproved`.
- Sort newest first by default.
- Return the same pagination envelope.
- Handle missing populated references gracefully (`userId`/`ownerId` may be
  null if the referenced record was removed).

### `PUT /users/:id` self-protection

- If the target user is the authenticated admin, reject changes to `role` or
  `isActive` with `400`.
- This prevents an admin from locking themselves out.
- `PUT /users/me` already strips `role` and `isActive`; keep that behavior.

---

## 🧱 Implementation Order (STRICT)

Follow `context/ai-workflow-rules.md`: backend first, then frontend.

### Phase 1 — Backend

1. **Models** — No new model is expected. `Order`, `User` and `Restaurant`
   already contain the required fields. Do not change schemas unless an
   approved requirement cannot be met otherwise.
2. **Validation** — Add Zod query schemas for the new endpoints and the
   enhanced restaurant list (`adminOrderQuerySchema`,
   `adminStatsQuerySchema`, `adminRestaurantQuerySchema`).
3. **Services** — Add read-only query/aggregation functions to
   `admin.service.ts`. Keep business logic out of controllers.
4. **Controllers** — Add thin handlers that read validated input and call
   services. Preserve the `{ success, data }` response shape.
5. **Routes** — Mount the new handlers on `admin.routes.ts`. The router already
   applies `authenticate` and `authorize('admin')`.
6. **Backend verification** — Typecheck and run API smoke tests before touching
   the frontend.

### Phase 2 — Frontend data layer

7. Add `src/api/admin.api.ts`.
8. Add admin hooks for stats, orders, restaurants and users.
9. Verify the hooks against the running API.

### Phase 3 — Frontend routing and layout

10. Convert `AdminDashboard` into a nested layout with `<Outlet />`.
11. Rewrite `AdminSidebar` to use `NavLink` and route paths.
12. Add the legacy `/admin-dashboard` redirect and update login/navbar links.

### Phase 4 — Screens

13. Dashboard overview.
14. Restaurant management.
15. Order management.
16. User management.
17. Analytics.
18. Settings and logout.

### Phase 5 — Documentation and verification

19. Update the docs listed in **Documentation Sync**.
20. Run the full verification checklist.
21. Record the result in `context/progress-tracker.md`.

Each phase must be independently verifiable. Do not start a phase until the
previous phase passes its checks.

---

## 🧠 Frontend Data Layer (STRICT)

No API calls inside components. Add an admin API module and hooks.

`src/api/admin.api.ts`

- `getAdminStats(range)`
- `getAdminOrders(params)`
- `getAdminRestaurants(params)` — supports `page`, `limit`, `isApproved`,
  `isActive` and `search`
- `approveAdminRestaurant(id)`
- `rejectAdminRestaurant(id)`
- `deactivateAdminRestaurant(id)`
- `getAdminUsers()`
- `updateAdminUser(id, data)` — use `{ isActive }` for deactivate/reactivate

Use `PUT /users/:id` with `{ isActive: false }` / `{ isActive: true }` for
deactivate/reactivate. Do not use `DELETE /users/:id` unless the UI explicitly
labels the action as deactivation.

`src/hooks/`

- `useAdminStats.ts` — range state, loading/error/retry
- `useAdminOrders.ts` — filters and detail selection
- `useAdminRestaurants.ts` — pagination/filter state and mutation refresh
- `useAdminUsers.ts` — search/filter state and mutation refresh

Rules:

- Use the existing `apiClient` and `getApiErrorMessage`.
- Always send credentials through `apiClient`.
- Keep pagination/filter state in the URL where practical.
- Optimistic updates are allowed for approve/reject/deactivate with rollback.
- Show toast feedback for every mutation.

Reuse `src/utils/order-status.ts` for order labels and badge colors.

---

## 🖥️ 1. Dashboard Overview

### Data

- `GET /admin/stats?range=7d`
- `GET /admin/restaurants?isApproved=false&isActive=true&limit=5`
- `GET /admin/orders?limit=5`

### UI

Four metric cards:

- Total Orders
- Total Revenue
- Total Users
- Active Restaurants

Secondary information:

- Pending approvals count
- Restaurant approval queue with **Review** actions
- Recent orders table
- Revenue/orders chart for the last 7 days

### States

- Skeleton cards and chart while loading
- Empty state for no pending approvals
- Empty state for no recent orders
- Error toast and retry button

---

## 🏪 2. Restaurant Management

### Features

- Paginated restaurant table
- Search by restaurant name, owner name or email
- Filter by status: All / Pending / Approved / Rejected
- Show owner contact details
- Approve, reject and deactivate actions
- Confirmation dialog for destructive actions
- Restaurant detail dialog with address and status

### Rules

- Pending = `isApproved: false`, `isActive: true`.
- Rejected = `isApproved: false`, `isActive: false`.
- Approved = `isApproved: true` (active or inactive).
- Approving sets `isApproved: true` and `isActive: true`.
- Rejecting sets `isApproved: false` and `isActive: false`.
- Deactivating sets `isActive: false`; only allow this for approved
  restaurants.
- Approved inactive restaurants must display as **Inactive**, not **Rejected**.
- Disable the active row action while its request is pending.
- Refresh the current page after a successful mutation.
- Do not allow deactivating an already inactive restaurant.

---

## 📦 3. Order Management

### Features

- Paginated table of all paid orders
- Search by order id, customer or restaurant
- Filter by status and restaurant
- Optional date range filter
- Order detail drawer/dialog:
  - Customer name, email and phone
  - Restaurant name
  - Item list with quantity and price snapshot
  - Total amount
  - Delivery address snapshot
  - Status and timestamps

### Rules

- Read-only. Admins do not change order status from this screen.
- Display uppercase labels for lowercase API statuses:
  - `placed` → PENDING
  - `accepted` → ACCEPTED
  - `preparing` → PREPARING
  - `out_for_delivery` → HANDED_OFF
  - `delivered` → DELIVERED
  - `rejected` → REJECTED
  - `cancelled` → CANCELLED
- Exclude `created` orders.

---

## 👥 4. User Management

### Features

- Table of all users
- Search by name or email
- Filter by role and active status
- Show name, email, phone, role, status and join date
- Edit name, phone, role and active status
- Deactivate/reactivate users

### Rules

- Prevent the admin from deactivating or demoting their own account.
- Backend `PUT /users/:id` must also reject self-demotion/self-deactivation
  with `400`; do not rely on the UI alone.
- Role changes require a confirmation dialog.
- Use `PUT /users/:id` for role and `isActive` changes.
- `GET /users` returns all users; client-side search/filter is acceptable for
  now. If the list grows, pagination requires an approved endpoint
  enhancement.
- Passwords are never returned by the API.
- Refresh the list after a successful mutation.

---

## 📊 5. Analytics

### Data

- `GET /admin/stats?range=7d|30d|90d`

### UI

- Range selector
- Revenue and order trend chart
- Order status breakdown
- Top restaurants by revenue
- Summary cards for the selected range

### States

- Skeleton chart while loading
- Empty state when there is no data for the range
- Error state with retry

---

## ⚙️ 6. Admin Settings

### Features

- View and update admin name and phone
- Email is read-only
- Change password with current/new/confirm fields
- Inline validation
- Success/error toasts
- Preserve form values when a request fails

### APIs

- `GET /auth/me`
- `PUT /users/me`
- `PUT /auth/update-password`

### Out of scope

Platform-wide settings (site name, global fees, etc.) are not supported by the
current backend. Do not fake them. Remove the placeholder platform settings
form or replace it with the admin profile/password forms.

---

## 🚪 7. Logout

- Call `POST /auth/logout`.
- Clear `AuthContext`.
- Redirect to `/admin/login`.
- Close the mobile sidebar after logout.

---

## 🎨 UI/UX Rules

- Use Tailwind + shadcn/ui.
- Use design tokens from `context/ui-context.md`; do not hardcode colors.
- Use the existing sidebar, header and mobile bottom-nav patterns.
- Include loading skeletons, empty states and toast notifications.
- Disable actions while their request is pending.
- Keep tables responsive: hide secondary columns on small screens.
- Use `NavLink` active states and route-derived page titles/breadcrumbs.
- Preserve filter/search state when navigating between pages where practical.

---

## ❗ Error Handling

- `401` → redirect to `/admin/login`.
- `403` → show `Unauthorized action`.
- Validation errors → show the backend message.
- Network failures → show a retry option.
- Preserve form data on failed submissions.
- Never leave a loading skeleton or disabled button stuck after an error.

---

## 🧱 Architecture Rules

- Pages are containers; components are reusable.
- No business logic inside presentational components.
- Use TypeScript everywhere.
- Keep API calls in `src/api/` and dashboard logic in hooks.
- Reuse the existing `apiClient`, `ProtectedRoute`, toast and UI primitives.
- Keep the admin dashboard route outside the public site layout.
- Update `context/progress-tracker.md` and the relevant architecture docs after
  implementation.

---

## ⚠️ Backend Constraints

- All endpoint proposals in this document require explicit approval before
  implementation. See **Endpoint Approval Gate**.
- Required new endpoints (if approved):
  - `GET /admin/orders`
  - `GET /admin/stats`
- Required enhancements to `GET /admin/restaurants` (if approved):
  - Populate `ownerId` (`name email phone`).
  - Add `search`.
  - Add `isActive`.
- Optional endpoint (not approved):
  - `POST /admin/restaurants`.
- Add a self-protection guard to `PUT /users/:id` (no new endpoint).
- Do not change existing models unless an approved requirement cannot be met
  otherwise.
- Do not expose passwords or internal fields in responses.
- If an endpoint is not approved, keep the UI intact but hide or disable the
  dependent action and show a clear placeholder state.

---

## 🚫 Out of Scope

- Admin self-registration
- Payment webhook authentication
- Customer checkout changes
- Restaurant menu editing
- Admin changing order statuses
- Platform-wide configuration/settings without backend support
- Admin-created restaurants unless `POST /admin/restaurants` is approved

---

## 🧪 Verification (REQUIRED)

Run these checks before marking the feature complete. Record the results in
`context/progress-tracker.md`.

**Completed 2026-11-22 — all checks passed.** Results are summarized in the
completion record at the end of this document.

### Backend

- [x] `npx tsc --noEmit` passes in `backend/`.
- [x] Unauthenticated request to each new admin endpoint returns `401`.
- [x] Authenticated non-admin request returns `403`.
- [x] `GET /admin/orders` paginates, filters by status/restaurant/date,
      searches correctly, and excludes `created` orders.
- [x] `GET /admin/stats` returns correct totals, range totals, zero-filled
      series, status breakdown and top restaurants.
- [x] `GET /admin/restaurants` populates the owner and supports `search` and
      `isActive`.
- [x] Approve/reject/deactivate update the correct flags and timestamps.
- [x] `PUT /users/:id` rejects self-demotion/self-deactivation with `400`.
- [x] Temporary test data is removed after smoke tests.

### Frontend

- [x] `npx tsc -b --noEmit` passes in `frontend/`.
- [x] `npm run build` succeeds.
- [x] Targeted ESLint on changed files is clean.
- [x] All nested routes render; `/admin-dashboard` redirects.
- [x] 401 redirects to `/admin/login`; 403 shows `Unauthorized action`.
- [x] Loading skeletons, empty states, error retries and toasts work.
- [x] Mutations refresh the list and disable the active action while pending.
- [x] Settings saves profile/password and preserves form data on failure.
- [x] Logout clears the session and redirects to `/admin/login`.
- [x] No mock data, hardcoded colors or direct `fetch` calls remain in the
      admin feature.

### Integration and data

- [x] Existing customer, restaurant and auth flows are unaffected.
- [x] Revenue counts only `delivered` orders.
- [x] Pending approvals exclude rejected restaurants.
- [x] Order price snapshots and address snapshots render unchanged.

---

## 📚 Documentation Sync (REQUIRED)

Update these files in the same change set:

- `context/progress-tracker.md` — after each meaningful change: current goal,
  completed work, verification results and any open decisions.
- `context/frontend-architecture.md` — replace the single `/admin-dashboard`
  entry with the nested admin routes; update admin API/hook/component notes if
  they change.
- `context/backend-architecture.md` — add `GET /admin/orders` and
  `GET /admin/stats`, document the `GET /admin/restaurants` query parameters
  and owner population, and record the stats definitions.
- `backend-routes.md` — add the new endpoints and the enhanced restaurant query
  parameters.
- `context/features/26-admin-dashboard.md` — update the contract if an approval
  changes scope, endpoints or data shapes.
- `context/architecture.md` — only if the change is structural (new model,
  new system boundary, or changed auth flow).

Documentation must not lag behind implementation. If a new rule or constraint
is introduced, update the relevant standards file before continuing.

---

## ✅ Acceptance Checklist

- [x] Endpoint approvals are recorded in `context/progress-tracker.md`.
- [x] Backend is implemented and smoke-tested before frontend integration.
- [x] `/admin/dashboard` and all nested routes render correctly.
- [x] `/admin-dashboard` redirects to `/admin/dashboard`.
- [x] Admin login, desktop navbar and mobile navbar use the new route.
- [x] `AdminDashboard` is a nested layout with `<Outlet />`.
- [x] `AdminSidebar` uses route-aware `NavLink` items.
- [x] Dashboard metrics, approval queue and recent orders use real APIs.
- [x] `GET /admin/orders` and `GET /admin/stats` are implemented as approved.
- [x] `GET /admin/restaurants` populates the owner and supports `search` and
      `isActive`.
- [x] Pending and rejected restaurants are distinguished correctly.
- [x] Restaurant approve/reject/deactivate work and refresh the list.
- [x] Order management supports pagination, search and status filtering.
- [x] User management supports search, role/status updates and self-protection.
- [x] `PUT /users/:id` rejects self-demotion/self-deactivation with `400`.
- [x] Analytics uses the stats endpoint and handles empty ranges.
- [x] Settings updates the admin profile and password.
- [x] Logout clears the session and redirects to `/admin/login`.
- [x] 401/403/network errors are handled without crashes.
- [x] No hardcoded colors, mock data or direct `fetch` calls remain.
- [x] Backend and frontend typechecks pass.
- [x] Targeted ESLint on changed files is clean.
- [x] `npm run build` succeeds.
- [x] `context/frontend-architecture.md` no longer documents `/admin-dashboard`
      as the only admin route.
- [x] `context/backend-architecture.md` and `backend-routes.md` are updated.
- [x] `context/progress-tracker.md` records the completed work and verification.

---

## 📝 Completion Record

**Completed:** 2026-11-22

### Implemented

- Backend: `GET /admin/orders`, `GET /admin/stats`, enhanced
  `GET /admin/restaurants` (owner population, `search`, `isActive`) and the
  `PUT /users/:id` self-protection guard.
- Frontend: `api/admin.api.ts`, four admin hooks, a nested `/admin/dashboard`
  layout with six routes, route-aware sidebar and mobile navigation, and all
  six API-backed screens.
- Docs: `context/frontend-architecture.md`, `context/backend-architecture.md`,
  `backend-routes.md`, `context/progress-tracker.md` and this feature document.
- `POST /admin/restaurants` was not implemented; `AddRestaurantWizard.tsx` was
  removed and no Add Restaurant action remains.

### Verification

- Backend `npx tsc --noEmit` — passed.
- Frontend `npx tsc -b --noEmit` — passed.
- Targeted ESLint on changed files — passed.
- `npm run build` — passed.
- API smoke tests — passed for 401/403, pagination/filtering/search/date ranges,
  stats totals and zero-fill, owner population, approve/reject/deactivate and
  self-protection `400`.
- Temporary smoke users, restaurants and orders were removed after testing.
- `git diff --check` — no whitespace errors.

### Notes

- Admin mutations are idempotent (`findByIdAndUpdate`) and safe to retry.
- Admin list filters are stored in URL search params. User search/filtering is
  client-side because `GET /users` is unpaginated.
