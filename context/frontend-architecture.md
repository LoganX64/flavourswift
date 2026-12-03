# Frontend Architecture

This document defines the frontend structure, routing system, and UI architecture.

Production builds require `VITE_API_URL` to be configured. In Vercel it is the
HTTPS Render origin (no `/api`); `frontend/vercel.mjs` maps `/api/*` to
`${VITE_API_URL}/api/$1` and falls back to `index.html` for client-side routes.
It also pins the Vercel build (`framework: 'vite'`, `buildCommand: 'pnpm build'`,
`outputDirectory: 'dist'`).
Vercel reads `vercel.mjs` statically, so the `config` object must contain only
literal values. The Render host is kept out of the repository by writing
`${VITE_API_URL}` in the `routes` destination and whitelisting it with
`env: ['VITE_API_URL']`; Vercel expands it at request time. Template literals,
variables, and `process.env` are dropped by the static extractor.
Routing stays in `vercel.mjs` rather than dashboard routing rules because
project-level rules run before the deployment filesystem and would rewrite
`/assets/*.js` to `index.html`; the config's `handle: 'filesystem'` route
preserves the filesystem check.
Production browser code calls same-origin `/api`, keeping auth cookies
first-party. `VITE_API_URL` is the Render origin for the Vercel proxy, the
development API base (including `/api`), and the production build guard.
Development falls back to `http://localhost:3000/api`, matching the backend
default `PORT`; the Vite dev server runs on `http://localhost:5173`.

---

# 🧱 Stack Overview

| Layer      | Technology   | Role                  |
| ---------- | ------------ | --------------------- |
| Frontend   | React        | UI rendering          |
| Styling    | Tailwind CSS | Styling system        |
| UI Kit     | shadcn/ui    | Component library     |
| Routing    | React Router | Client-side routing   |
| API Client | fetch        | Backend communication |
| Icons      | lucide-react | Icon system           |

---

# 📦 System Boundaries

| Folder        | Responsibility            |
| ------------- | ------------------------- |
| `pages/`      | Route-level UI            |
| `components/` | Reusable UI components    |
| `api/`        | API calls (fetch wrapper) |
| `hooks/`      | Custom hooks              |
| `context/`    | Global state (auth, cart) |
| `routes/`     | Route configuration       |
| `utils/`      | Helpers                   |

---

# 🗂️ Component Namespacing

Each dashboard role owns its components under a dedicated sub-folder. No cross-role imports are allowed.

| Folder                   | Owner Role         | Key Components                                                                                                                                                                                                                                                                    |
| ------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/user/`       | Customer           | `UserNav`, `PersonalInfo`, `OrderHistory`, `SavedAddresses`, `PaymentMethods`, `Notifications`, `orders/*` shared customer-order components                                                                                                                                       |
| `components/admin/`      | Admin              | `AdminSidebar`, `DashboardOverview`, `RestaurantManagement`, `OrderManagement`, `UserManagement`, `AnalyticsView`, `SettingsView`, `AdminFeedback`, `AdminPagination`, `AdminStatusBadge`, `ConfirmActionDialog`, `OrderDetailDialog`, `RestaurantDetailDialog`, `UserEditDialog` |
| `components/restaurant/` | Restaurant Owner   | `RestaurantSidebar`, `DashboardOverview`, `LiveOrders`, `MenuEditor`, `OrderHistory`, `Settings`                                                                                                                                                                                  |
| `components/ui/`         | Shared (shadcn/ui) | Primitive components only — no business logic                                                                                                                                                                                                                                     |

> **Rule:** If a component is only used in one dashboard context, it lives in that role's folder. Shared primitives go in `components/ui/` only.

---

# 🧭 Pages & Routes

## Public

- `/` → Home (restaurant listing)
- `/login`
- `/register`
- `/forgot-password`
- `/reset-password/:token`
- `/restaurant/login`
- `/restaurant/register`
- `/restaurant/forgot-password`
- `/restaurant/reset-password/:token`
- `/admin/login`
- Static/Info Pages: `/about`, `/careers`, `/contact`, `/blog`, `/support`, `/safety`, `/faq`, `/privacy`, `/terms`, `/cookies`, `/accessibility`

Customer and restaurant-owner login pages render role-specific demo credentials
from `utils/demo-accounts.ts` in production walkthrough builds. Keep these
constants in sync with `backend/src/scripts/seed-demo.ts`. The admin login page
does not display shared demo credentials; admin access is provisioned privately.
`isDemoAccountEmail` in the same module also drives the password-form guard:
customer, restaurant-owner and admin settings disable their password inputs and
show `DemoAccountNotice` for seeded demo accounts, matching the backend `403`.

Restaurant self-registration at `/restaurant/register` is one atomic backend
request: `AuthContext.registerRestaurant` calls
`POST /auth/register-restaurant` with `{ owner, restaurant }` and does not sign
the owner in. On success the form clears and navigates to `/restaurant/login`
with a success message; the restaurant stays unapproved until an admin approves
it. The old register → login → create restaurant → logout chain is gone, so a
failure cannot leave a half-onboarded owner account. A legacy owner account
without a restaurant is resumed by the same request (the backend returns
`resumed: true`). See `context/features/23-register.md` for the UX contract.

---

## Global / Edge

- `/*` → NotFound (catch-all route)

---

## Customer

- `/restaurant/:id` → Menu view
- `/restaurants` → All restaurants directory
- `/menus` → Global menus catalog
- `/cart` → Guest `localStorage` cart or authenticated MongoDB cart (guests allowed)
- `/checkout` → Profile gate, address selection and demo payment (protected)
- `/orders` → API-backed customer order history, details, cancellation, reorder and payment result banners (protected)
- `/user-dashboard` → Profile, addresses, payment methods, notifications

`/cart` is public: guests can add items and see backend-quoted totals without an
account. `/checkout` stays customer-only; guests who try to check out are sent
to `/login` with a `/checkout` return path and their cart merges on sign-in.
Signup preserves the same return path. Add-to-cart is available on the Menus
catalog and Restaurant Public menu through `AddToCartButton` for guests and
customers; owner/admin accounts are blocked. Once a dish is in the cart the
card replaces the Add button with a persistent `− n +` stepper backed by
`CartContext`, so the added state and quantity stay visible on every catalog
card and can be adjusted without opening the cart. Cart contents survive sign-in:
`AuthContext` merges the guest cart into MongoDB immediately after a customer
login, and `CartContext` retries the merge defensively.

`/orders` is customer-only and reads `GET /orders`, which is paginated,
filterable (`group`) and searchable (restaurant name or full order id) on the
server. Checkout hands payment results over as
`/orders?payment=<id>&status=success|failed`; the page shows the banner once,
refreshes on success and removes those params. The dashboard `OrderHistory` tab
(5 per page) and `DashboardOverview` recent orders (3) reuse the same hook and
components. Restaurant Public shows the signed-in customer's latest three
orders for that restaurant and a sign-in prompt for guests; no fake previous
orders or reviews exist.

---

## Restaurant Owner

- `/restaurant/dashboard` → Dashboard overview
- `/restaurant/dashboard/orders` → Live orders board
- `/restaurant/dashboard/menu` → Menu editor (supports `?create=1` for Quick Create)
- `/restaurant/dashboard/history` → Order history
- `/restaurant/dashboard/settings` → Restaurant profile and password
- `/restaurant-dashboard` → redirects to `/restaurant/dashboard`

The menu editor uses JSON payloads (`MenuItemPayload`) for create, update and
availability toggles. `MenuFormDialog` exposes an image **URL** field with a
live preview and inline `isValidHttpUrl` validation; there is no file input.
The shared helper in `utils/url.ts` mirrors the backend `http(s)` rule and is
also used by the restaurant cover-image field. `MenuEditor` renders `n/10`
counters for active categories and non-deleted menu items.

---

## Admin

- `/admin/dashboard` → Dashboard overview (metrics, approval queue, recent orders)
- `/admin/dashboard/restaurants` → Restaurant approval and access management
- `/admin/dashboard/orders` → Platform-wide read-only order list and detail dialog
- `/admin/dashboard/users` → User search, role and active-status management
- `/admin/dashboard/analytics` → Range-scoped revenue, order and restaurant analytics
- `/admin/dashboard/settings` → Admin profile and password
- `/admin-dashboard` → redirects to `/admin/dashboard`

The admin area is a nested layout (`AdminDashboard` + `<Outlet />`) outside the
public site layout. `AdminSidebar` uses route-aware `NavLink` items and the
mobile bottom nav mirrors the primary sections.

---

# 🔄 Routing Rules

- Public routes → no auth
- Customer routes → require login
- Restaurant routes → require `restaurantOwner`
- Admin routes → require `admin`
- Route-level code splitting: only `Home`, `SiteLayout`,
  `ProtectedRoute`, and `RouteFallback` are imported eagerly in
  `routes/index.tsx`. Every other page and dashboard child is declared with
  `React.lazy` in `routes/lazy-routes.ts` (component-only, so the react-refresh
  lint rule stays happy) and rendered under one root `<Suspense>` boundary.
  Add new pages to `lazy-routes.ts`; never re-add static page imports to
  `routes/index.tsx`. Named page exports need the
  `.then((module) => ({ default: module.X }))` adapter. Shared UI, contexts, and
  hooks are hoisted into common chunks by Vite, and `recharts` stays in a lazy
  dashboard chunk.
- Error boundaries: `App.tsx` wraps the whole provider tree in
  `AppErrorBoundary`, and the root router element plus `SiteLayout`,
  `AdminDashboard`, and `RestaurantDashboard` wrap their `<Outlet />` in
  `RouteErrorBoundary`. The shared `ErrorFallback` offers Try again, Reload
  page, and Go home, and only shows raw error text in development. Report
  through `utils/error-reporting.ts`, the single PII-free reporting seam for a
  future Sentry adapter. Boundaries do not catch event-handler or async errors;
  those paths keep their own inline/toast handling.

---

# 🔐 Authentication Flow

- Login → backend sets HTTP-only cookie
- Frontend uses:
  - `fetch` with `credentials: "include"`
- Session fetched via `/auth/me` (responds `200` with `data: null` for guests)
- The session probe (`AuthContext.checkSession`) treats only `401` or a
  successful `null` as signed out. Network failures, timeouts, `5xx`, and unknown
  errors keep the last known user, retry once after a 1-second backoff, and set
  `sessionError`. A persistent `SessionStatusBanner` offers a manual retry, and
  `ProtectedRoute` shows a "cannot verify" panel instead of redirecting when no
  user is known. `authApi.getMe` uses a 20-second timeout so the retry fits
  inside a cold start.

---

# 🖼️ Static Assets & Image Loading

- Local food imagery ships as WebP: hero images stay at their 500×500 source
  size (~214 KB for all four) and category tiles are resized to 320 px wide
  (~290 KB for all sixteen) instead of the original ~30 MB of PNGs.
- The first hero image is preloaded in `index.html` with high fetch priority;
  the remaining hero images load eagerly at low priority.
- Below-the-fold images (category tiles, restaurant/dish cards) use
  `loading="lazy"` and `decoding="async"` so the home page paints without
  waiting for the full image set.
- Add new local images as WebP and keep the rendered size in mind; do not ship
  multi-megabyte PNGs for small tiles.
- Unoptimized source images live in `frontend/assets-source/` (outside
  `public/`, so they are never served); only optimized files belong in
  `public/`.

---

# 📈 Analytics

- `components/VercelAnalytics.tsx` is the only place that mounts
  `@vercel/analytics` and `@vercel/speed-insights`. It renders inside the data
  router root in `routes/index.tsx`, so `useLocation`/`useMatches` emit a
  pageview on every client-side navigation.
- Pageviews use route templates, never raw ids or tokens. Dynamic routes declare
  an explicit `id` equal to their template (`/restaurant/:id`,
  `/reset-password/:token`, `/restaurant/reset-password/:token`); static routes
  fall back to `toRouteTemplate` in `utils/analytics.ts`.
- `beforeSend` handles both scripts: it strips the query string and hash,
  collapses dynamic segments, and returns `null` when the visitor has set any
  `va-disable` value in `localStorage`. Search text, pincodes, payment ids and
  reset tokens therefore never leave the browser.
- Custom events go through `utils/analytics.ts#trackEvent` only. It drops
  sensitive keys (email, phone, name, address, token, password, secret,
  search/query), ignores nested values, and truncates strings to 255 characters.
  The funnel emits `add_to_cart` (`CartContext`), `checkout_started`,
  `purchase`, and `payment_failed` (`useCheckout`).
- Web Analytics and Speed Insights must be enabled in the Vercel dashboard and
  the project redeployed. Custom events require Pro/Enterprise; pageviews and
  Speed Insights work on all plans. `frontend/vercel.mjs` keeps `/_vercel/*` out
  of the SPA fallback so the scripts and event endpoints are never rewritten to
  `index.html`.

---

# 🌐 API Layer

- All API calls go through `/api`
- API modules live in `src/api/*.api.ts` (the project's service layer)
- `apiClient` is the single fetch wrapper: it sends cookies and an
  `X-Request-Id`, reads the body as text before `JSON.parse`, preserves the real
  HTTP status for non-JSON error pages, classifies failures as
  `http`/`network`/`timeout`/`parse` on `ApiError.kind`, and applies a
  30-second abort timeout (override with `timeoutMs`, disable with `0`). The
  `/auth/me` session probe overrides this with a 20-second timeout for its
  single retry. Never call `fetch()` directly in a component, hook, or API
  module.
- Cart data and mutations are owned by `useCart` over `api/cart.api.ts`;
  guests quote through public `POST /cart/quote`, customers use the
  authenticated cart routes, and login calls `POST /cart/merge`. Checkout and
  the demo payment flow are owned by `useCheckout` over `api/checkout.api.ts`
  and `api/payment.api.ts`. Payment lookups are deduped per payment id: the
  auto-resume effect and explicit actions share one in-flight request, apply a
  `paymentId:status` response only once, and abort pending lookups on unmount.
  Do not call `paymentApi.getPayment` directly from a component.
- Customer orders are owned by `useCustomerOrders` over `api/order.api.ts`.
  It takes `page`, `limit`, `group`, `search` and `restaurantId`, returns
  `{ orders, total, page, totalPages }` and exposes
  `refresh`/`retry`/`cancelOrder`/`reorder`. Changing the filter, search or
  restaurant clears the previous page and shows skeletons; changing only the
  page keeps the current list mounted (dimmed via `isPaging`) so the layout does
  not collapse and jump to the top. Stale responses are ignored. Polling runs
  every 25 seconds only while at least one order on the current page is active
  and the document is visible. Polling stops in hidden tabs and terminal
  states. When a page falls past the end (for example after a cancellation) the
  hook fetches the last real page and reports it as `page`.
  `useReorder` adds items sequentially through `CartContext`, reports skipped
  unavailable items and never copies old prices.
- Shared customer order UI lives in `components/user/orders/`
  (`CustomerOrderCard`, `CustomerOrderStatusBadge`, `OrderStatusTimeline`,
  `OrderDetailsDialog`, `CancelOrderDialog`, `OrderPaymentBanner`,
  `OrderPagination`). Status labels/groups/timeline helpers live in
  `utils/order-status.ts`; the `/orders` page and dashboard do not duplicate
  them.
- Dashboard data and mutations are owned by hooks (`useRestaurantOrders`, `useMenuEditor`, `useAdminStats`, `useAdminOrders`, `useAdminRestaurants`, `useAdminUsers`). The admin list hooks (`useAdminOrders`, `useAdminRestaurants`, `useAdminUsers`, and `useAdminRestaurantOptions`) share `useAdminQuery`: one effect-owned loader for initial loads/retries/silent refreshes, request-id plus `AbortController` cancellation, stale-response guards, filter-change row clearing, and inline load errors. List loads never toast; only mutation outcomes do.
- `useRestaurantOrders` polls the owner order board every 30 seconds. Only the
  initial load and manual refreshes toast on failure; background polls are silent
  and retry with exponential backoff (capped at 5 minutes) before pausing after 5
  consecutive failures. The hook exposes `isReconnecting`/`isPollingPaused`/
  `pollError`/`retryPolling`, and `OrdersSyncBanner` renders the inline
  "Reconnecting…" / "Live updates paused" notice above the live board. A
  successful load or manual refresh resets the backoff. Do not re-add a toast to
  the background poll path.
- Menu create/update/availability calls in `api/menu.api.ts` send JSON
  `MenuItemPayload` bodies. `useMenuEditor` owns the mutations and the
  `MenuFormDialog` only builds the payload.
- Shared URL validation lives in `utils/url.ts` (`isValidHttpUrl`); do not
  duplicate the protocol check in forms.
- Public catalog data is owned by `usePublicRestaurants`, `usePublicRestaurant`,
  `useMenuCatalog` and `useRestaurantSearch`; shared request lifecycle
  (loading/error/retry/cancellation) lives in `useCatalogQuery`
- `useDeliveryLocation` resolves the browsing pincode in this order: URL
  `?pincode=` → guest-saved `localStorage` location → customer default address
  → none
- Public catalog filters are the URL source of truth (`search`, `cuisine`,
  `minRating`, `freeDelivery`, `fastDelivery`, `sort`, `page` on
  `/restaurants`; `search`, `category`, `veg`, `minPrice`, `maxPrice`, `sort`,
  `page` on `/menus`). Text search updates the URL immediately and debounces
  only the API query value (350 ms). Controls are disabled while requests are
  in flight.
- Admin pagination and filters are kept in URL search params where practical
- No direct fetch inside components

---

# 🛒 State Management

- Auth → Context
- Cart → `CartContext` with two sources: guests use a `localStorage` cart
  (`flavorswift_guest_cart`, only `{ menuItemId, quantity }`) priced by the
  backend quote endpoint; customers use the authenticated MongoDB cart.
  `useCart` exposes groups, summary, `pendingPayment`, loading/error state and
  mutations for both.
- Guest cart helpers live in `utils/guest-cart.ts`: sanitize, add/update/remove
  lines, cross-tab `storage` sync, and `mergeGuestCartIntoAccount` (clears the
  local key only after a successful merge; failures keep local items).
- On customer login `AuthContext` merges the guest cart through `POST /cart/merge`
  and toasts skipped unavailable items; `CartContext` repeats the merge
  defensively before loading the account cart. Logout clears in-memory state.
- The cart drives the navbar and mobile bottom-nav item-count badge for guests
  and customers; the badge reads the backend-quoted summary.
- Money is display-only: totals, fees and tax come from the backend and are
  never computed in the client
- While a payment is `PENDING`, cart mutations are disabled and the checkout
  page resumes the existing payment
- Public catalog → server state via catalog hooks; filters in URL search params
- UI → local state only

The legacy `foodieflow_cart` helpers were removed in feature 28. The current
guest cart intentionally stores only item ids and quantities, never prices or
totals, so backend pricing stays authoritative.

---

# 🎨 UI System

- shadcn/ui components
- Neutral base + orange theme
- Light mode only — no theme provider, toggle or dark tokens
- Consistent spacing & typography

---

# 📐 Rules

- No business logic in UI
- No API calls in components
- Pages act as containers only
- Components must be reusable

---

# 🧠 UX Flow

Customer:
Browse → Cart → Checkout → Orders

Restaurant:
Orders → Accept → Prepare → Complete

Admin:
Approve → Monitor → Control
