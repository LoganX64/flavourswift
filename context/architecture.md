# Architecture

This document defines the technical architecture of the multi-restaurant food ordering system, including stack choices, system boundaries, data storage strategy, authentication model, and strict invariants that the system must always follow.

---

# 🧱 Stack Overview

| Layer      | Technology        | Role                                                       |
| ---------- | ----------------- | ---------------------------------------------------------- |
| Frontend   | React             | UI rendering, state management, user interactions          |
| Styling    | Tailwind CSS      | Utility-first styling system for UI consistency            |
| UI Kit     | shadcn/ui         | Prebuilt accessible UI components (forms, dialogs, tables) |
| Routing    | React Router      | Client-side routing for customer, restaurant, admin apps   |
| API Client | fetch             | HTTP communication with backend APIs                       |
| Backend    | Node.js + Express | REST API server, business logic orchestration              |
| Database   | MongoDB           | Primary data store for users, orders, restaurants, carts   |
| Validation | Zod               | Request validation and schema enforcement                  |
| Linting    | ESLint            | Code quality enforcement and consistency                   |

---

# 📦 System Boundaries (Folder Responsibilities)

## Backend (Express)

| Folder         | Responsibility                                                    |
| -------------- | ----------------------------------------------------------------- |
| `routes/`      | Defines API endpoints and maps them to controllers                |
| `controllers/` | Handles HTTP requests/responses only (no business logic)          |
| `services/`    | Core business logic (order splitting, checkout, payment handling) |
| `models/`      | MongoDB schemas and data structure definitions                    |
| `middleware/`  | Authentication, authorization, error handling                     |
| `utils/`       | Helper functions (JWT, response formatting, etc.)                 |
| `config/`      | Database connection, environment configuration                    |

### Rule:

- Business logic must NEVER exist in controllers or routes.
- Only services contain domain logic.

---

## Frontend (React)

| Folder        | Responsibility                        |
| ------------- | ------------------------------------- |
| `pages/`      | Route-level UI components (screens)   |
| `components/` | Reusable UI components                |
| `api/`        | All API calls using fetch wrapper     |
| `hooks/`      | Custom React hooks (auth, cart, etc.) |
| `context/`    | Global state (auth, cart state)       |
| `routes/`     | Route configuration                   |
| `utils/`      | Helper functions and constants        |

### Rule:

- API calls must NOT be written directly inside components.
- All API calls must go through `api/` layer.

---

# 🗄️ Storage Model

## MongoDB (Primary Database)

Stores all core application data:

### Collections:

- `users`
  - authentication data
  - roles (customer, restaurantOwner, admin)

- `restaurants`
  - restaurant profile
  - owner reference
  - approval status

- `menu_items`
  - food items per restaurant
  - price, availability

- `carts`
  - MongoDB-backed active user carts
  - one cart per customer, rehydrated with current menu names/images/prices on read
  - guest carts live only in browser `localStorage` as `{ menuItemId, quantity }`
    pairs and are priced by public `POST /cart/quote`; they merge into MongoDB
    through `POST /cart/merge` after customer login

- `orders`
  - split per restaurant
  - order lifecycle state

- `order_items`
  - frozen snapshot of product at order time

- `payments`
  - mock payment records and status

- `addresses`
  - user delivery locations

---

## File Storage (External)

Used for:

- user profile images (Cloudinary + Multer)

Restaurant cover images and menu item images are **URL strings only**: the
owner pastes an absolute `http://` or `https://` URL and the backend stores it
as-is. There is no menu-image upload path.

### Storage Provider:

- Cloudinary (profile images only)

---

## Demo Data (Seed-Managed)

Demo content is created only by `backend/src/scripts/seed-demo.ts` through
`pnpm seed:demo`. It is idempotent (upsert by natural keys) and
`pnpm seed:demo -- --reset` deletes only demo-scoped records. Non-demo data
is never deleted.

- Three approved restaurants in pincode `110001`, with 4 categories and 8 menu
  items each.
- Demo accounts for customer, owner, admin plus two seed-only owners. Passwords
  are bcrypt-hashed (cost 10) and documented in `README.md`.
- Orders, payments and notifications cover every status/type.
- Caps keep the dataset bounded: 10 restaurants, 10 active categories per
  restaurant, 10 non-deleted menu items per restaurant. Caps are enforced in
  backend services and return `409`.
- No schema field marks demo records; identity is natural keys plus fixed ids.

Customer and restaurant-owner demo credentials are shown for production
walkthroughs. Seed only a dedicated demo deployment isolated from real customer
data. Do not publish shared admin credentials; provision admin access privately.

---

## Cache (Not used in MVP)

- No Redis in MVP scope
- Future use: caching restaurants by pincode, sessions, or menu data

---

# 🔐 Authentication & Access Model

## Authentication Flow

- User logs in via `/auth/login`
- Backend issues JWT token
- Token is stored in **HTTP-only cookie**
- Each request validates the cookie and checks the user's current active status
  and role in MongoDB, so deactivation and role changes take effect immediately

---

## Authorization Model

### Roles:

- `customer`
- `restaurantOwner`
- `admin`

### Access Rules:

- Customers can:
  - browse restaurants
  - manage cart and orders

- Restaurant owners can:
  - manage their restaurant profile
  - manage menu
  - manage incoming orders

- Admin can:
  - approve/reject restaurants
  - manage users and restaurants

---

## Ownership Rules

- Each restaurant is linked to a user via `ownerId`
- A restaurant owner can ONLY access their own restaurant data
- Orders are scoped by `restaurantId`

---

# ⚙️ Background Processes / Async Behavior

## Payment Handling

- Checkout creates one `PENDING` mock payment for all split restaurant orders
- The frontend never marks a payment successful
- Demo confirmation (`POST /payments/:id/demo-confirm`, flag-guarded) or the
  secret-verified mock webhook (`POST /payments/webhook`) finalizes the payment
- `SUCCESS` moves orders to `placed` and clears the cart
- `FAILED` cancels `created` orders and keeps the cart intact
- A customer can cancel an unpaid (`created`) order group through
  `PUT /orders/:id/cancel`; this sets the payment to `CANCELLED`, cancels every
  still-`created` order in the group, keeps the cart and is impossible once an
  order is `placed`
- Payment/order transitions are idempotent and server-side only
- Customer order notifications are best-effort, created after commit and never
  roll back a transition

---

## Order Processing Flow

- Cart → checkout → split orders + `PENDING` payment (transactional where the
  MongoDB deployment supports transactions)
- Checkout recalculates every price, fee and tax server-side
- Orders are split per restaurant
- The cart is cleared only after payment success
- Each order independently progresses through its lifecycle

---

## Future (Not implemented in MVP)

- Background job queue (e.g., for retries, notifications)
- Email notifications
- Real-time updates (WebSockets)

---

# 📐 Invariants (Critical System Rules)

These rules must NEVER be violated in code.

---

## 1. Orders are immutable after creation

Once an order is created:

- product price cannot change
- order items cannot be modified
  Only status updates are allowed.

---

## 2. Cart and Order are separate systems

- Cart is mutable
- Order is immutable snapshot of cart at checkout time
- Guests may build a browser-only cart; placing an order always requires a
  customer session
- A guest cart merges into the customer cart after login and is priced only by
  the backend, never from stored browser prices

---

## 3. Payment must always be verified server-side

- Frontend cannot mark payment as successful
- Only backend payment services (demo-confirm or webhook) update payment status

---

## 4. Pricing is backend-authoritative

- Cart and checkout totals are calculated by `backend/src/utils/pricing.ts`
- Guest carts are priced by public `POST /cart/quote`, which rehydrates current
  menu data from MongoDB
- The frontend never computes fees, tax or totals
- Each restaurant order stores its own `subtotal`, `deliveryFee`, `taxAmount`
  and `totalAmount`

---

## 5. Cart clears only after payment success

- Checkout leaves the cart intact
- Failed payments keep the cart and cancel unpaid `created` orders
- Customer cancellation of an unpaid order keeps the cart and never refunds or
  mutates order items
- Successful payments clear the cart inside the payment finalization flow

---

## 6. Restaurant ownership must always be enforced

- A restaurant owner can only access their own restaurant
- All queries must be filtered by `ownerId`

---

## 7. Role-based access must be enforced at middleware level

- Never rely on frontend role checks
- Backend middleware is the only source of truth

---

## 8. Price must be frozen at order creation

- All order items must store `priceAtOrder`
- Menu price changes must NOT affect existing orders

---

## 9. Orders must always be linked to a payment record

- Every order group must reference a `paymentId`
- No orphan orders allowed

---

## 10. Invalid state transitions are forbidden

- Order status must follow defined lifecycle only
- Example: `DELIVERED → CANCELLED` is invalid

---

## 11. Demo data is seed-managed and bounded

- Only `backend/src/scripts/seed-demo.ts` writes demo records
- Caps are enforced in backend services and fail with `409`
- `--reset` deletes demo-scoped records only; non-demo data is never deleted
- Menu images are `http(s)` URLs; profile images remain Cloudinary uploads

## 12. Render and Vercel demo deployment

- The backend image is built by `backend/Dockerfile` from the `backend/` build
  context. It is a multi-stage, pinned `node:24.22.3-alpine` build: the runtime
  stage contains only `dist/`, production `node_modules`, and `package.json`,
  runs as the non-root `node` user, ships no npm/corepack/Yarn, and uses Tini as
  PID 1 so Render's `SIGTERM` reaches the graceful-shutdown handler. The server
  binds explicitly to `0.0.0.0` because Render does not support IPv6. Render
  injects `PORT`, probes `/api/health/ready`, and relies on MongoDB/Cloudinary
  for all persistence.
- Vercel serves the frontend and proxies `/api/*` to the Render backend using
  the `routes` in `frontend/vercel.mjs`; browser requests remain same-origin for
  cookie sessions. Vercel extracts `vercel.mjs` statically, so the config uses
  literal values and `${VITE_API_URL}` with an `env` allowlist; the Render host
  is expanded from the Vercel project environment at request time and never
  hardcoded. Dashboard routing rules are not used because they run before the
  filesystem and would shadow `/assets/*`.
- Render production startup requires the exact Vercel origin in `FRONTEND_URL`.
- User data must live in MongoDB replica-set storage and profile images in
  Cloudinary; Render Free local files are ephemeral.

---
