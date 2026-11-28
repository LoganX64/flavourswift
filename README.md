# FlavorSwift — Online Food Delivery Platform 🍔

![Development Status](https://img.shields.io/badge/Status-In%20Development-yellow)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)

A comprehensive, multi-restaurant food ordering system where users can browse restaurants based on location, add items from multiple restaurants to a single cart, and execute a unified checkout that splits into restaurant-specific orders.

> **Note:** This project is currently in active development. The backend API is fully structured, and the frontend UI is currently being built. The philosophy for this project is _"First make it work, then make it beautiful."_ Currently, the frontend and backend run independently and will be wired together in an upcoming phase.

## 🏗 Architecture & Features

This platform supports three primary roles—**Customer**, **Restaurant Owner**, and **Admin**—enforced by strict Role-Based Access Control (RBAC).

### Key Features (Completed & In-Progress)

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

## Demo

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

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `demo.customer@flavorswift.test` | `DemoCustomer123!` |
| Restaurant owner (primary) | `demo.owner@flavorswift.test` | `DemoOwner123!` |
| Admin | provisioned privately | not published |

Seed-only owners (not shown on the login card):

| Restaurant | Email | Password |
| :--- | :--- | :--- |
| Bella Napoli | `demo.owner.bella@flavorswift.test` | `DemoOwnerBella123!` |
| Burger Barn | `demo.owner.burger@flavorswift.test` | `DemoOwnerBurger123!` |

The customer and owner credentials appear in a copyable card on `/login` and
`/restaurant/login`. Admin credentials are not publicly displayed. Passwords
are bcrypt-hashed with cost 10 and reset to these values on every seed run.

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

| Scope | Cap | Override |
| :--- | :--- | :--- |
| Restaurants (total) | 10 | `DEMO_MAX_RESTAURANTS` |
| Active categories per restaurant | 10 | `DEMO_MAX_CATEGORIES_PER_RESTAURANT` |
| Non-deleted menu items per restaurant | 10 | `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT` |

Caps are enforced by the backend on create (and category reactivation) and
return `409` with a `Demo limit reached:...` message. Update and delete
operations are not capped. The menu editor shows `n/10` counters.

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

The demo credentials card and seeded accounts are for evaluation only. Keep the
walkthrough deployment isolated from real customer data, and keep
`ENABLE_DEMO_PAYMENTS` disabled on deployments that must not allow simulated
payments.

## 🚀 Setup & Installation (Coming Soon)

Docker configuration will be added soon to allow running both the frontend, backend, and database in a single command.

Currently, the project is divided into:

- `/backend`: Contains the Express server and API endpoints.
- `/frontend`: Contains the React Vite application.
- `/context`: Contains the system architecture, UI tokens, and AI workflow constraints.

---

_Designed and developed with 💡 and Antigravity AI._
