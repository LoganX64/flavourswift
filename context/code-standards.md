# Code Standards

## General

- Keep modules small, single-purpose, and easy to reason about.
- Always prefer fixing the root cause instead of adding workaround logic.
- Do not mix unrelated responsibilities in a single controller, service, or component.
- Business logic must be isolated in service layers (backend) and not leaked into routes or UI components.
- Keep data flow explicit and predictable from request → validation → service → response.
- Avoid duplication of logic; reuse shared utilities and services.
- Every feature should be traceable from API → service → database change.
- do not hardcode any api endpoints directly inside pages
- instead use /api/../ from env variables.
- do no expose any api key on frontend UI or expose to internet.

---

## TypeScript / Node.js (Backend)

- Use **TypeScript** consistently across the project.
- Use ES Modules consistently across the project (do not mix).
- Always validate incoming request data using Zod before processing.
- Controllers must only handle:
  - request parsing
  - response formatting
  - error forwarding
- All business logic must live in `services/`.
- Never directly access database logic inside controllers.
- Use async/await for all asynchronous operations (no raw promise chains in core logic).
- Always handle errors using centralized error middleware.

---

## Zod Validation

- All external inputs (body, params, query) must be validated using Zod schemas.
- Validation must happen at the **edge of the system (routes/controllers)** before service calls.
- Never trust frontend-provided values without validation.
- Use reusable schemas for shared entities (user, restaurant, order).

---

## Express.js (Backend Framework)

- Route files must only define endpoints and attach middleware.
- Each route must map to exactly one controller function.
- Controllers must remain thin and stateless.
- Middleware must handle:
  - authentication
  - authorization (role checks)
  - request validation (if applicable)
- Avoid deeply nested route logic; delegate to services.

---

## React (Frontend Framework)

- Components must be split into:
  - Page components (route-level)
  - Reusable UI components
- Route-level pages must be lazy-loaded: declare `React.lazy` imports in
  `routes/lazy-routes.ts` and render them under the root `Suspense` boundary in
  `routes/index.tsx`. Keep only the landing page, layout shell, route guards, and
  fallback eager. See `context/frontend-architecture.md`.
- Render errors must be caught by an error boundary, not left to blank the app.
  Keep `AppErrorBoundary` around the provider tree, and wrap layout/page
  `<Outlet />` boundaries with `RouteErrorBoundary` so the shell stays usable.
  Recovery goes through the shared `ErrorFallback` (Try again / Reload page /
  Go home) and reports through `utils/error-reporting.ts` only, with route,
  scope, user id, and component stack; never send PII, tokens, or request
  bodies. Boundaries do not cover event handlers or async failures, so those
  paths still need their own error handling.
- Business logic must NOT exist inside UI components.
- API calls must always go through the `/api` layer.
- Analytics has one seam: mount `VercelAnalytics` once in the router root and
  call `trackEvent` from `utils/analytics.ts`; never import `track` from
  `@vercel/analytics` in a component. Pageviews must use route templates, and
  `beforeSend` must strip query strings, hashes, ids, and tokens and honour the
  `va-disable` opt-out. Never send emails, names, phone numbers, addresses, or
  raw search text.
- State should be managed using:
  - local state for UI-only logic
  - context for global auth/cart state
- Avoid prop drilling; use context or hooks where appropriate.

---

## Styling (Tailwind + shadcn/ui)

- Use Tailwind utility classes for all styling; avoid custom CSS unless necessary.
- Do not hardcode colors; use Tailwind theme tokens.
- Use shadcn/ui components as base building blocks for consistency.
- Maintain consistent spacing scale across pages.
- UI should prioritize readability and usability over decorative styling.

---

## API Layer (Frontend)

- All API requests must go through a centralized fetch wrapper.
- Do not call `fetch()` directly inside components.
- API layer must handle:
  - base URL configuration
  - credentials (cookies)
  - error handling
  - JSON parsing
- `apiClient` must read the body as text and parse JSON defensively; never call
  `response.json()` directly. Preserve the real HTTP status for non-JSON error
  responses, set `ApiError.kind` to `http`/`network`/`timeout`/`parse`, and keep
  network/timeout status at `0` so `401`/`403`/`404`/`409` checks stay
  unambiguous. Send `X-Request-Id`, apply the default abort timeout, and still
  honour a caller-supplied `signal`.
- The auth session probe must not equate transport failure with sign-out. Only a
  `401` (or a successful `null`) clears the user; network/timeout/`5xx` failures
  keep the last known user, retry once with backoff, and surface `sessionError`
  through the retry banner. Never redirect a transient probe failure to login.
- Background polling must be silent on failure: never toast on a timer. Retry
  with exponential backoff, stop after a bounded number of consecutive failures,
  and show an inline reconnect/paused state with a manual retry. Toast only on
  the initial load or a user-initiated refresh, and reset the failure count on
  success.
- Admin list hooks must share one loader (`useAdminQuery`). Keep a single
  request pipeline for initial loads, retries, and silent refreshes; pass an
  `AbortSignal` through the API module and guard with a request id so late
  responses cannot overwrite newer data. Never toast on a list load — render
  the error inline with a retry. Toast only for mutation outcomes.
- API functions must be grouped by domain:
  - `auth.api.ts`
  - `cart.api.ts`
  - `order.api.ts`

---

## API Routes (Backend)

- Validate request input before any business logic execution.
- Always enforce authentication and role-based authorization first.
- Ensure ownership checks (restaurant owner ↔ restaurant) before mutations.
- Maintain consistent response structure:
  - success: true/false
  - data or error object
- Never expose internal database structure directly in responses.
- Paginate any list that can grow without bound. Use the shared
  `utils/pagination.ts` contract: `{ <collection>, total, page, limit, totalPages }`,
  endpoint-specific defaults/caps in the Zod query schema, and a stable sort that
  ends in `_id` so pages never overlap. Search and filters belong in the database,
  never in the client over a fully downloaded list.
- Failed logins are counted per normalised email in `LoginAttempt` (TTL-cleaned),
  not per user id: unknown addresses must lock identically so the response cannot
  enumerate accounts. Lock after 5 consecutive failures with exponential backoff,
  clear on success, keep the `429` message generic, and notify the real owner
  only when the lock first engages.
- Password reset is a capability, not an environment guess: require
  `ENABLE_DEV_PASSWORD_RESET=true`, keep it off in production until email
  delivery exists, never return the token over HTTP, and enforce the gate in the
  service layer.
- Demo accounts are shared and read-only for credentials. Every password-update
  path must reject them: change-password returns `403`, forgot-password issues no
  token, and the reset-token atomic filter excludes `DEMO_USER_EMAILS`. Use
  `utils/demo-accounts.ts#isDemoAccountEmail`; the frontend disables the same
  forms via `utils/demo-accounts.ts`.
- Demo caps (`utils/demo-limits.ts`) are count-then-insert checks, so any create
  that enforces one must go through `utils/demo-cap-lock.ts#withDemoCapLock` and
  pass its session to the count and the write. Never re-introduce a bare
  `countDocuments` followed by `save()` for a capped collection. Checkout must
  reserve a slot per order it inserts.
- Cap user-initiated creates. Trusted system side effects (for example
  order-lifecycle notifications) stay uncapped and best-effort so a full demo
  collection can never fail a committed business transaction.

---

## Data and Storage

- Store structured entities (users, restaurants, orders) in MongoDB.
- Always store **price snapshots** in orders at time of creation.
- Cart is mutable; orders are immutable after creation.
- File uploads (images) must go to external storage (e.g., Cloudinary).
- Never trust a client-declared MIME type: derive the format from the bytes
  (`sharp`), allowlist JPEG/PNG/WebP/GIF, reject SVG, cap decoded pixels, and
  re-encode before storage.
- Do not store large binary data inside MongoDB.
- Keep payment records separate from order records.

---

## Order System Rules

- Orders must be split per restaurant at checkout time.
- Each order must have its own lifecycle state.
- Order status must follow predefined transitions only.
- Payment must always be confirmed via backend webhook, never frontend.
- Partial failures (restaurant rejection) must not affect unrelated orders.
- Checkout must re-read the referenced menu items and restaurants inside the
  checkout transaction and revalidate public visibility, availability/deletion,
  item price and delivery fee before any insert. Drift aborts with `409` so an
  immutable order snapshot never carries a stale price or a now-private
  restaurant . Do not rely on the pre-transaction check alone.
- Payment finalisation must be resumable. The transaction path commits the
  terminal status with `finalizationState: 'COMPLETE'`; the development-only
  standalone fallback claims `APPLYING`, applies idempotent order/cart writes,
  and marks `COMPLETE` last. Never mark a payment terminal without a way to
  finish its side effects, and keep the production replica-set guard.

---

## File Organization

### Backend

- `routes/` — API endpoint definitions only
- `controllers/` — request/response handling layer
- `services/` — business logic (checkout, order processing, payment handling)
- `models/` — MongoDB schemas and data structure definitions
- `middleware/` — authentication, authorization, validation, error handling
- `utils/` — reusable helpers (JWT, response formatting, etc.)
- `config/` — database connection and environment configuration
- `tests/` — Vitest/Supertest suites, setup, and factories (never imported by `src/`)

---

### Frontend

- `pages/` — route-level UI screens (customer, restaurant, admin)
- `components/` — reusable UI components
- `api/` — all backend communication logic
- `hooks/` — reusable stateful logic (auth, cart, etc.)
- `context/` — global state providers (auth, cart)
- `routes/` — routing configuration
- `utils/` — helper functions and constants
- `.ts` / `.tsx` used throughout the project instead of `.js`

---

## Deployment

- The backend ships as the multi-stage image in `backend/Dockerfile` with
  `backend/` as the build context. Keep the runtime stage limited to `dist/`,
  production `node_modules`, and `package.json`; never copy dev dependencies,
  source, tests, `.env*` files, or the pnpm store into it.
- Run the container as the unprivileged `node` user and keep it stateless:
  persistence belongs to MongoDB and Cloudinary, and logs go to stdout.
- Bind the HTTP server explicitly to `0.0.0.0` and read `PORT`: Render does not
  support IPv6. Keep Tini as PID 1 so `SIGTERM` reaches the graceful-shutdown
  handler, and pin the Node base image to a specific patch (bump deliberately).
- Do not hardcode ports or hostnames. Render injects `PORT`; Vercel expands
  `${VITE_API_URL}` (the Render origin) at request time and `frontend/vercel.mjs`
  appends `/api`, so the Render host stays out of the repository.
- The Vercel config stays in `frontend/vercel.mjs` (framework, build command,
  output directory, `/api/*` route, filesystem check, SPA fallback). Vercel
  extracts it statically, so only literal values are allowed: no template
  literals, variables, function calls, or `process.env` in the `config` object.
  Use `${ENV_VAR}` plus an `env` allowlist for runtime expansion. Do not also
  configure dashboard routing rules: they run before the filesystem and would
  rewrite `/assets/*` to `index.html`. Do not add a second
  `vercel.json`/`vercel.ts`; only one config file is allowed per project.

## Testing

- Backend tests use **Vitest + Supertest** and live in `backend/tests/`.
  They are outside `src/`, so the production `tsc` build never compiles them.
- Import the app with `createApp()` from `src/app.ts`; never call `listen()` or
  `connectDB()` from a test.
- Run against a real MongoDB replica set (`mongodb-memory-server` in
  `tests/setup/globalSetup.ts`) so transactions and compare-and-set paths are
  exercised. It reuses a locally installed `mongod` when one is found.
- `tests/setup/env.ts` must set required environment variables before any
  module is imported, because some modules read `process.env` at load time.
- `tests/setup/db.ts` owns connection lifecycle and wipes collections between
  tests. Use the factories in `tests/helpers/factories.ts` instead of hand-built
  documents.
- Every fixed bug gets a regression test in `tests/regression/` named after the
  finding . Assert behaviour through
  the public API or service boundary, not private internals.
- Each test must be independent: give every request a distinct
  `X-Forwarded-For` when rate limits are involved, and never rely on execution
  order between files.
- Mock external network services (for example Cloudinary in `uploads.test.ts`)
  at the module boundary with `vi.mock`; the suite must never make a real
  network call.
- Do not encode an unfixed vulnerability as a passing assertion. Leave a comment
  explaining why the case is absent until the finding is fixed; once a finding is
  fixed,
  assert the secure behaviour.
- Run `pnpm test` and `pnpm run test:typecheck` before committing.
