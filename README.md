# FlavorSwift — Online Food Delivery Platform 🍔

[![Live Demo](https://img.shields.io/badge/Live%20Demo-flavourswift.vercel.app-brightgreen)](https://flavourswift.vercel.app/)
![Status](https://img.shields.io/badge/Status-Completed-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)

A comprehensive, multi-restaurant food ordering system where users can browse restaurants based on location, add items from multiple restaurants to a single cart, and execute a unified checkout that splits into restaurant-specific orders.

> **Live demo:** **https://flavourswift.vercel.app/**
>
> The project is feature-complete and deployed via Render (backend Docker image) and Vercel (frontend). The frontend calls the API through a same-origin `/api` proxy so HTTP-only session cookies stay first-party; see [Free demo deployment](#free-demo-deployment-render--vercel) for the topology and local Docker commands.

## 🌐 Live Demo

**https://flavourswift.vercel.app/**

The live demo runs the React SPA on Vercel and the Express API on Render, with the browser calling the API through the same-origin `/api` proxy. Render Free may sleep after 15 minutes of inactivity, so the first request can take about a minute to wake.

## 🏗 Architecture & Features

This platform supports three primary roles—**Customer**, **Restaurant Owner**, and **Admin**—enforced by strict Role-Based Access Control (RBAC).

### Key Features

- **Multi-Restaurant Cart & Checkout:** Users can mix items from different restaurants in one cart. The backend intelligently splits a single checkout transaction into separate orders per restaurant.
- **Robust Authentication:** JWT-based authentication stored securely in **HTTP-only cookies** to prevent XSS attacks.
- **Role-Based Dashboards:**
  - **Customers** can manage profiles, addresses, and track order lifecycles.
  - **Restaurant Owners** can manage menus (menu images are external URLs), view incoming orders, and update order statuses.
  - **Admins** approve/reject restaurant applications and monitor platform activity.
- **Location-Based Discovery:** Users can filter and search for restaurants and food items based on their pincode.
- **Centralized Error Handling:** Consistent API responses utilizing a custom `AppError` class and global error middleware.

## 🤖 AI-Assisted Development Workflow

This project was built from the ground up using **Antigravity** (an advanced AI coding agent) driven by a highly structured **Spec-First AI Workflow**.

Rather than relying on ad-hoc prompts, the AI's behavior is strictly governed by the `context/` directory in this repository.

- **`ai-workflow-rules.md`**: Imposes strict scoping—the AI is forced to work on one isolated feature at a time, preventing hallucinations and scope creep.
- **`architecture.md` / `project-overview.md`**: Provides the AI with the immutable boundaries of the system (e.g., stateless backend, strict HTTP-only cookies).
- **`progress-tracker.md`**: Acts as the system's memory, ensuring the AI and the developer are perfectly aligned on what is finished and what is next.

This approach demonstrates how to effectively manage, govern, and scale AI-generated code in complex, multi-layered software systems.

## 💻 Tech Stack

**Backend:**

- Node.js & Express
- TypeScript
- MongoDB & Mongoose
- JWT (HTTP-Only Cookies) & Bcrypt
- Zod (Schema Validation)
- Cloudinary & Multer (profile image uploads)

**Frontend:**

- React (Vite)
- TypeScript
- Tailwind CSS & Shadcn/ui (UI Components)
- React Router

## 🎬 Demo Video

https://github.com/user-attachments/assets/39952738-2a34-4988-b916-9fc1b4c6cbbc

## 🧪 Demo Data

An idempotent seed populates the app so every dashboard, catalog and order
screen has realistic data. Run it only against the local/demo database.

### Seed command

Requirements: MongoDB is running and `backend/.env` has a valid `MongoDB_URL`.

```bash
cd backend
pnpm seed:demo
```

The seed script may be run against a dedicated production demo deployment to
populate the evaluator walkthrough. Do not run `--reset` against a deployment
containing real customer data. Shared customer and restaurant-owner demo
credentials are shown on their login pages; admin credentials are kept private.
Before production seeding, set `DEMO_ADMIN_PASSWORD` through the deployment
secret manager to a password of at least 16 characters. The seed prints the
admin email but never prints this password.

- The default run **upserts** demo records. Non-demo users, restaurants,
  categories and menu items are never modified or deleted.
- Running it again is safe and leaves the same counts.
- To delete demo-scoped records and reinsert them:

```bash
pnpm seed:demo -- --reset
```

`--reset` deletes only the demo users, restaurants owned by demo owners, their
categories/menu items, and demo user-scoped orders, payments, notifications,
cart, addresses and payment methods. If your npm version warns that `--reset`
is an unknown config, run `npx tsx src/scripts/seed-demo.ts --reset` from
`backend/` instead.

### Demo logins

| Role                       | Email                            | Password           |
| :------------------------- | :------------------------------- | :----------------- |
| Customer                   | `demo.customer@flavorswift.test` | `DemoCustomer123!` |
| Restaurant owner (primary) | `demo.owner@flavorswift.test`    | `DemoOwner123!`    |
| Admin                      | provisioned privately            | not published      |

Seed-only owners (not shown on the login card):

| Restaurant   | Email                                | Password              |
| :----------- | :----------------------------------- | :-------------------- |
| Bella Napoli | `demo.owner.bella@flavorswift.test`  | `DemoOwnerBella123!`  |
| Burger Barn  | `demo.owner.burger@flavorswift.test` | `DemoOwnerBurger123!` |

The customer and owner credentials appear in a copyable card on `/login` and
`/restaurant/login`. Admin credentials are not publicly displayed. Passwords
are bcrypt-hashed with cost 10 and reset to these values on every seed run.
Password changes are disabled for every demo account: `PUT
/auth/update-password` returns `403`, no reset token is issued, and the
settings forms are disabled. Re-run the seed to restore credentials.

### What gets seeded

- **3 approved restaurants** in pincode `110001` (New Delhi): Spice Route,
  Bella Napoli and Burger Barn, each with a Pexels cover image.
- **12 categories** (4 per restaurant) and **24 menu items** (8 per restaurant,
  2 per category), with external image URLs, veg flags and tags.
- **15 orders and 13 payments** covering every order and payment status, including
  one pending payment and several multi-restaurant split checkouts.
- **10 customer notifications** covering all four types (`success`, `info`,
  `warning`, `promotion`).
- **2 addresses** and **2 payment methods** for the demo customer, plus an empty
  cart.

The seeded `PENDING` payment keeps the demo cart locked until it is paid or
cancelled. Opening checkout returns the existing payment (`resumed: true`);
cart mutations return `409 Complete or cancel the pending payment before changing the cart.`

### Demo caps

| Scope                                 | Cap | Override                             |
| :------------------------------------ | :-- | :----------------------------------- |
| Restaurants (total)                   | 10  | `DEMO_MAX_RESTAURANTS`               |
| Active categories per restaurant      | 10  | `DEMO_MAX_CATEGORIES_PER_RESTAURANT` |
| Non-deleted menu items per restaurant | 10  | `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT` |
| Customer accounts                     | 20  | `DEMO_MAX_CUSTOMERS`                 |
| Restaurant owner accounts             | 20  | `DEMO_MAX_OWNERS`                    |
| Orders per customer (lifetime)        | 20  | `DEMO_MAX_ORDERS_PER_CUSTOMER`       |
| Active addresses per account          | 5   | `DEMO_MAX_ADDRESSES_PER_USER`        |
| Payment methods per account           | 5   | `DEMO_MAX_PAYMENT_METHODS_PER_USER`  |
| User-created notifications per account | 50  | `DEMO_MAX_NOTIFICATIONS_PER_USER`    |

Caps are enforced by the backend on create (and category reactivation) and
return `409` with a `Demo limit reached:...` message. Update and delete
operations are not capped. The menu editor shows `n/10` counters.

System-generated notifications (order lifecycle, lockout warnings) bypass the
notification cap: they are best-effort side effects and must never be blocked.
Only the exposed `POST /api/notifications` endpoint is capped.

### Images

Menu item images are **URL-only**: owners paste an absolute `http://` or
`https://` URL, with preview and inline validation. There is no menu file
upload. Profile-image upload (`POST /users/profile-image`) remains multipart +
Cloudinary and is unchanged.

### One-time cleanup

The initial rollout removed two orphaned restaurants (`Gordon's Bistro` and
`Demo`) plus their orphaned categories/items. This was a manual, one-time step,
not part of the repeatable seed. Existing legitimate non-demo data (for example
`The Gourmet Hub`) was preserved.

### Production note

The demo credentials card and seeded accounts are for evaluation only. Demo
accounts cannot change their password from the app; re-run the seed to reset
them. Keep the walkthrough deployment isolated from real customer data, and keep
`ENABLE_DEMO_PAYMENTS` disabled on deployments that must not allow simulated
payments.

## 🚀 Setup & Installation

The project is divided into:

- `/backend`: Contains the Express server and API endpoints.
- `/frontend`: Contains the React Vite application.
- `/context`: Contains the system architecture, UI tokens, and AI workflow constraints.

Local development does not require Docker: run `pnpm dev` in `backend/` and
`pnpm dev` in `frontend/` as before.

Password reset is disabled by default. To exercise the local reset flow, set
`ENABLE_DEV_PASSWORD_RESET=true` in `backend/.env`; the one-hour token is written
to the server log and is never returned in the HTTP response. The flag is
ignored in production, where reset stays disabled until email delivery exists.

### Backend Docker image

`backend/Dockerfile` builds a small production image. The image defaults to
`NODE_ENV=production`, and your local `backend/.env` is written for running Node
directly on the host. Use a container-specific env file instead
(`backend/.env.docker`, gitignored):

```bash
# From the repository root
docker build -t flavorswift-api ./backend
docker run --rm -p 3000:3000 --env-file backend/.env.docker flavorswift-api
```

Create `backend/.env.docker` as a copy of `backend/.env` with only these values
changed:

- `NODE_ENV=development` — production mode requires an HTTPS `FRONTEND_URL`
  and rejects `http://localhost`.
- `PORT=3000` — matches `-p 3000:3000` and the frontend's dev fallback.
- `MongoDB_URL=mongodb://host.docker.internal:27017/flavorswift` — `127.0.0.1`
  inside a container is the container itself, not your machine.

Keep `JWT_KEY`, Cloudinary, and the other values in sync with `backend/.env`.
On Linux add `--add-host=host.docker.internal:host-gateway` to `docker run`;
Docker Desktop provides that hostname automatically. If you are already in
`backend/`, use `.` for the build context and `--env-file .env.docker`.

If you do not want a second env file, pass the differences on the command line:

```bash
docker run --rm -p 3000:3000 --env-file backend/.env -e NODE_ENV=development -e PORT=3000 -e MongoDB_URL=mongodb://host.docker.internal:27017/flavorswift flavorswift-api
```

For a production-like run, use a file that contains `NODE_ENV=production`, an
HTTPS `FRONTEND_URL`, a replica-set `MongoDB_URL` (for example Atlas),
`JWT_KEY`, and the Cloudinary credentials (`PORT=3000` to match the mapping):

```bash
docker run --rm -p 3000:3000 --env-file .env.production flavorswift-api
```

Image-size choices:

- Multi-stage build: the final image contains only `dist/`, production
  `node_modules`, and `package.json` (needed for `"type": "module"`).
- `node:24.22.3-alpine` runtime (Node 24 LTS, musl), pinned to a specific patch
  so Render's image cache cannot serve a stale mutable tag. `sharp` ships a
  matching `linuxmusl-x64` prebuild, so profile-image validation works without
  extra OS packages.
- Production dependencies are installed in a separate stage, so TypeScript,
  Vitest, mongodb-memory-server, and other dev tooling never reach the image.
- `npm`, `npx`, `corepack`, and Yarn are removed from the runtime stage; only
  `node` remains, which also removes every package manager from the attack
  surface.
- Tini runs as PID 1 and forwards Render's `SIGTERM` to Node, so the
  graceful-shutdown handler runs; the server binds explicitly to `0.0.0.0`
  because Render does not support IPv6.
- `pnpm`'s store is mounted as a BuildKit cache instead of being copied into a
  layer, and the app runs as the image's unprivileged `node` user (uid 1000).
- The server never writes to the container filesystem; structured logs go to
  stdout and all persistence lives in MongoDB/Cloudinary.

To measure the result locally:

```bash
docker image ls flavorswift-api
docker image inspect flavorswift-api --format '{{.Size}}'
```

Measured on `linux/amd64` with Docker Desktop: about **76 MB compressed** (what
Render downloads) and about **314 MB uncompressed on disk** for Node 24.22.3.
Of that, production `node_modules` is roughly 54 MB and `dist/` under 1 MB; the
rest is the Alpine + Node base image.

Override `NODE_VERSION` or `PNPM_VERSION` with `--build-arg` when upgrading.
The seed script is compiled too, so a container (or a paid Render shell) can run
`node dist/scripts/seed-demo.js`; locally after `pnpm build` the same entry point
is available as `pnpm seed:demo:prod`.

## Free demo deployment (Render + Vercel)

The repository includes `render.yaml` for the backend and `frontend/vercel.mjs`
for Vercel routing. This setup proxies browser API traffic through the Vercel
origin, preserving the HTTP-only `SameSite=Strict` session cookie on Render's
and Vercel's separate free domains.

### Deploy the backend to Render

Choose the Vercel project name first so you can enter its expected canonical
origin (for example, `https://your-project.vercel.app`) for `FRONTEND_URL` when
creating the Blueprint. Then create a Blueprint from the repository and use the
`flavorswift-api` web service. Its root directory is `backend`, the runtime is
`docker`, and Render builds `backend/Dockerfile` automatically; there are no
separate build or start commands. The `/api/health/ready` health check path and the
graceful-shutdown window are declared in `render.yaml`. Set the prompted
environment values in Render. `MongoDB_URL` must point to a replica-set
deployment (for example, a dedicated MongoDB Atlas database), and Cloudinary
credentials are required by backend startup validation. Render supplies `PORT`
automatically; the container serves on it and listens on all interfaces.
The Blueprint sets `TRUST_PROXY=2` because each request passes through both the
Vercel rewrite and Render's proxy before reaching Express; without it, rate
limiting would key on the proxy IP instead of the real client.

### Deploy the frontend to Vercel

Create a Vercel project with root directory `frontend`, framework preset Vite,
build command `pnpm build` and output directory `dist`. (These are also pinned
in `frontend/vercel.mjs`.) Set `VITE_API_URL` in Vercel's Production environment
to the Render **origin** (no `/api`), for example
`https://your-service.onrender.com`. The config references it as
`${VITE_API_URL}`, and Vercel expands it at request time; the `/api/(.*)` route
forwards to `${VITE_API_URL}/api/$1`. The frontend itself calls `/api` on its
own origin. For local development, `VITE_API_URL` is the full API base
including `/api` (see `frontend/.env.example`).

`frontend/vercel.mjs` is read statically by Vercel, so its `config` object must
contain only literal values. Do not compute routes with template literals,
variables, function calls, or `process.env`: those properties are dropped
during extraction. Keep the Render host out of the repository by using
`${VITE_API_URL}` in a `routes` destination with an
`env: ['VITE_API_URL']` allowlist. The `rewrites` form URL-encodes the braces
and will not expand correctly.

Do **not** add routing rules under **CDN → Routing Rules**. Dashboard rules run
before the deployment filesystem and a catch-all there rewrites `/assets/*.js`
to `index.html`, breaking module loading. The `routes` in `frontend/vercel.mjs`
already provide the API proxy, filesystem check, and SPA fallback. If any
dashboard rules exist, delete them and publish.

> **`VITE_API_URL` is a request-time proxy target, not the browser API base.**
> In Vercel it is the Render origin; `frontend/vercel.mjs` appends `/api` and
> forwards `/api/*` to Render, so the browser stays on the Vercel origin and the
> `SameSite=Strict` session cookie remains first-party. Do not point the browser directly at Render or at a different
> preview origin: login would appear to succeed and every later request would be
> unauthenticated. If a preview deployment must call the API, add its origin to
> Render's `FRONTEND_URL` allowlist (or a tightly scoped
> `CORS_ORIGIN_PATTERNS` value) and redeploy; do not use a wildcard with
> credentials.

### Enable Vercel Web Analytics and Speed Insights

The frontend already mounts `@vercel/analytics` and `@vercel/speed-insights`
through `frontend/src/components/VercelAnalytics.tsx`. After the first deploy:

1. Open the Vercel project → **Analytics** → **Enable** (Web Analytics).
2. Open **Speed Insights** → **Enable**.
3. Redeploy (or promote the latest deployment) so Vercel adds the
   `/_vercel/insights/*` and `/_vercel/speed-insights/*` routes. Data only
   appears after that deployment.
4. Visit a few pages and confirm a request to `/_vercel/insights/view` in the
   browser Network tab.

Web Analytics and Speed Insights are available on the Hobby plan within their
included limits (50,000 Web Analytics events per month and 10,000 Speed Insights
events over a rolling 30-day window). **Custom events require Pro or
Enterprise**; the app sends `add_to_cart`, `checkout_started`, `purchase`, and
`payment_failed` and keeps working when the plan does not support them. Each
event uses at most two properties, which fits the Pro limit (eight with Web
Analytics Plus or Enterprise).

Analytics is anonymous and PII-free: pageviews use route templates
(`/restaurant/:id`, `/reset-password/:token`), and the shared `beforeSend`
handlers strip query strings, hashes, ids, and tokens before sending. To add an
event, call `trackEvent` from `frontend/src/utils/analytics.ts`; never import
`track` directly in a component. Set
`localStorage.setItem('va-disable', '1')` in the browser console to opt that
browser out of both scripts.

Do not add `/_vercel/*` routing rules in the dashboard. `frontend/vercel.mjs`
excludes that prefix from the SPA fallback so Vercel can serve the analytics
scripts and collect events.

After the first Vercel deploy, confirm its canonical origin matches Render's
`FRONTEND_URL`; if it differs, update Render and redeploy. Use the origin only,
with no trailing slash. Local `.env` files are git-ignored; values needed by
deployed services must also be entered in the Render or Vercel environment
settings. Vite variables are public build-time values, so never put secrets in
`VITE_*` variables.

For local development the backend defaults to `PORT=3000` (see
`backend/.env.example`) and the Vite dev server runs on `http://localhost:5173`,
which is the default `VITE_API_URL` fallback.

### Seed the walkthrough data

Use a dedicated database for the demo. From the local `backend` folder, set
`NODE_ENV=production`, `MongoDB_URL` to that database, and `DEMO_ADMIN_PASSWORD`
to a private password of at least 16 characters, then run `pnpm seed:demo`.
Keep `ENABLE_DEMO_PAYMENTS=true` only for this walkthrough deployment. Never
run the seed's `--reset` against real customer data.

### Free-tier limitations

Render Free sleeps after 15 minutes without traffic and may take about a minute
to wake; its filesystem is ephemeral. This app keeps user data in MongoDB and
profile images in Cloudinary, so it does not rely on local disk persistence.
Use this setup for an evaluator/demo deployment; it is not suitable for a
reliability-sensitive production service.

---
