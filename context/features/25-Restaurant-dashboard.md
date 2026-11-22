Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Implement a complete **Restaurant Owner Dashboard system** at:

/restaurant/dashboard

This dashboard allows restaurant owners to:

- Manage incoming orders (accept/reject/update status)
- Manage menu items (CRUD + image upload)
- View earnings (basic dashboard)
- Manage restaurant profile/settings
- Reset password
- Secure logout

---

## 🧭 Route Structure

Base Route:

/restaurant/dashboard

Pages:

- /restaurant/dashboard → Main dashboard
- /restaurant/dashboard/orders
- /restaurant/dashboard/menu
- /restaurant/dashboard/history
- /restaurant/dashboard/settings

---

## 🔐 Global Security Rules (STRICT)

- Owner can ONLY access their own restaurant data
- DO NOT send `restaurantId` or `userId` from frontend
- Backend MUST extract user from session (HTTP-only cookies)

If unauthorized:
- Return 403 Forbidden
- Show: "Unauthorized action"

---

## 🍽️ 1. Orders Management (CORE FEATURE)

### API Endpoints

- GET /restaurant/orders
- PUT /restaurant/orders/:id/accept
- PUT /restaurant/orders/:id/reject
- PUT /restaurant/orders/:id/status

---

### 🔄 Order Flow

API/database statuses are lowercase. The dashboard displays the uppercase
labels in brackets.

`placed` (PENDING) → `accepted` (ACCEPTED) → `preparing` (PREPARING) →
`out_for_delivery` (HANDED_OFF) → `delivered` (DELIVERED)

`placed` ↘ `rejected` (REJECTED)

`created` is an unpaid order and is never shown in the dashboard.

---

### 🧠 Behavior

#### PENDING
- Show:
  - Accept button
  - Reject button

---

#### ACCEPT ORDER

Call:
PUT /restaurant/orders/:id/accept

- Move order → `accepted` (ACCEPTED)
- A separate "Start Preparing" action moves it to `preparing`

---

#### REJECT ORDER

- Open dialog with:
  - Predefined reasons
  - Optional custom note

Call:
PUT /restaurant/orders/:id/reject

Body:
{
  "reason": "string",
  "note": "string (optional)"
}

---

#### UPDATE STATUS

Call:
PUT /restaurant/orders/:id/status

Body:
{
  "status": "preparing" | "out_for_delivery" | "delivered"
}

Allowed transitions:
- `accepted` → `preparing`
- `preparing` → `out_for_delivery`
- `out_for_delivery` → `delivered`

---

### 🧩 UI Rules

- Disable buttons during API call
- Optimistic UI update with rollback on failure
- Show toast feedback

Empty state:
No active orders

---

## 🍕 2. Menu Management

### API Endpoints

- POST /menus
- PUT /menus/:id
- DELETE /menus/:id
- GET /menus/me
- GET /categories/me
- GET /restaurant/me

---

### 🧠 Behavior

#### Fetch Menu

1. Call GET /restaurant/me
2. Call GET /menus/me (owner-scoped, includes sold-out items)
3. Call GET /categories/me

The public `GET /restaurants/:id/menu` endpoint only returns available items,
so the dashboard uses `/menus/me`.

---

#### Add Menu Item

- Upload image through the backend's multipart/Cloudinary flow
- Submit `multipart/form-data`:

POST /menus

Fields:
- `name` (string)
- `price` (number)
- `description` (string, optional)
- `category` (string, required)
- `image` (file, optional)
- `isAvailable` (`"true"` | `"false"`, optional)

---

#### Update Menu Item

PUT /menus/:id

---

#### Delete Menu Item

1. DELETE /menus/:id (soft delete)
2. DELETE image from Cloudinary

---

### 📂 Category Dropdown

The owner category API exists:

- GET /categories/me
- POST /categories
- DELETE /categories/:id

Categories are required for menu items. A category cannot be deleted while it
still contains items.

---

## ⚡ 3. Quick Create (Sidebar)

- Opens "Add Menu Item" modal
- Reuses Menu Form component
- No duplicate logic

---

## 📊 4. Dashboard (Home)

### API

GET /restaurant/earnings

---

### Behavior

- Show total earnings
- Show basic metrics

If missing data:
- Keep UI
- Show placeholders

---

## 📜 5. Orders History

### Behavior

- Display past orders

Empty state:
No order history

⚠️ If backend filtering not available:
- Handle basic filtering on frontend only

---

## ⚙️ 6. Settings Page

### API

- GET /restaurant/me
- PUT /restaurant/me

---

### Features

- Update restaurant details
- Form validation
- Success/error feedback

---

## 🔐 7. Password Management

### APIs

- POST /auth/forgot-password
- POST /auth/reset-password/:token

---

### Routes

- /restaurant/forgot-password
- /restaurant/reset-password

---

### Behavior

Forgot Password:
- Input: email
- Always return success message

Reset Password:
- Token from URL
- On success → redirect /restaurant/login

---

## 🚪 8. Logout

API:
POST /auth/logout

Behavior:
- Clear HTTP-only cookie
- Clear AuthContext
- Redirect → /restaurant/login

---

## 🧠 9. Service Layer (STRICT)

- No API calls inside components

Use the existing API modules (this project's service layer):

`src/api/`
  - restaurant.api.ts
  - menu.api.ts
  - category.api.ts
  - auth.api.ts

Dashboard business logic lives in hooks:

`src/hooks/`
  - useRestaurantOrders.ts
  - useMenuEditor.ts

Rules:
- Use environment-based base URL
- Always send credentials

---

## ❗ 10. Error Handling

Handle:

- 401 Unauthorized → redirect to login
- 403 Forbidden → show "Unauthorized action"
- Validation errors
- Network failures

---

### UI Fallbacks

- Preserve form data
- Disable actions during requests
- Provide retry options

---

## 🎨 11. UI/UX Rules

- Use Tailwind + shadcn
- Do NOT hardcode colors
- Follow UIcontext.md

Include:

- Loading states
- Skeleton loaders
- Empty states
- Toast notifications

---

## 🧱 12. Architecture Rules

- Pages = containers only
- Components = reusable
- No business logic in UI
- Use TypeScript everywhere

---

## ⚠️ 13. Backend Constraints

- DO NOT create new endpoints without permission
- If endpoint is missing:
  → STOP and ask for confirmation

- Approved endpoint added for this feature: `GET /menus/me`
- Keep UI intact even if backend is missing

---

## ✅ Expected Outcome

- Fully functional Restaurant Owner Dashboard
- Orders lifecycle fully working
- Menu management complete
- Secure session-based access
- Clean, scalable architecture
- Production-ready implementation