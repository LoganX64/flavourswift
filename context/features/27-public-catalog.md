# 27 — Public Catalog API Integration

> **Status:** ✅ Complete — backend contracts and all four public catalog surfaces are API-backed and verified.
> **Depends on:** Feature 26 complete.
> **Blocks:** Feature 28 (cart, checkout and demo payment).

Read `AGENTS.md` before starting. If `AGENTS.md` is present, follow it strictly.

---

## 🧩 Task

Replace every hardcoded public food catalog with real backend data.

The following surfaces are currently demo-only and contain local arrays of
restaurants and dishes:

- Home → Popular Restaurants (`components/restaurants.tsx`)
- Home → Quick Categories (`components/categories.tsx`)
- All Restaurants (`pages/AllRestaurants.tsx`)
- Menus catalog (`components/menus-page.tsx`)
- Restaurant Public page (`pages/RestaurantPublic.tsx`)
- Shared dish catalog (`utils/dishes.ts`)

After this feature, a customer can browse real restaurants, search, filter,
sort, paginate and open a real restaurant menu. The Page must not show any
invented restaurant, dish, rating, delivery fee, review or order.

Ordering is not part of this feature. Feature 28 replaces the temporary
catalog CTA with the authenticated cart and checkout flow.

---

## 🚦 Workflow Gate (STRICT)

This document is a specification, not an implementation approval. Before
writing code:

1. Read the context files listed in `AGENTS.md` in order:
   `project-overview.md` → `architecture.md` → `backend-architecture.md` →
   `frontend-architecture.md` → `ui-context.md` → `code-standards.md` →
   `ai-workflow-rules.md` → `progress-tracker.md`.
2. Confirm that feature 26 is complete. Update the tracker's **Current Goal**
   to this feature before coding.
3. Get explicit confirmation for every endpoint or API behavior change listed
   in **Endpoint Approval Gate** below.
4. Implement the backend first, verify it end-to-end, then build the frontend
   against the working API.
5. Keep the change set limited to this feature. Do not refactor dashboards or
   ordering code that is outside the public catalog.
6. Update the documentation listed in **Documentation Sync** before marking
   the feature complete.

---

## 🧭 Route Structure

No new routes are required. The existing public routes are wired to real data:

- `/` → Home
- `/restaurants` → All Restaurants directory
- `/menus` → Global menus catalog
- `/restaurant/:id` → Restaurant Public page (`id` is now a MongoDB ObjectId)

Query-state conventions:

- `/restaurants?search=&cuisine=&minRating=&freeDelivery=&fastDelivery=&sort=&page=`
- `/menus?search=&category=&veg=&minPrice=&maxPrice=&sort=&page=`
- Home search → `/menus?search=<query>`
- Home category tile → `/menus?category=<category>`
- Home location selector → persists the delivery pincode locally; it is also
  sent as `pincode` to restaurant discovery.

Invalid restaurant ids (not a Mongo ObjectId or not found) render the existing
`NotFound` experience with a **Browse restaurants** link.

---

## 🔐 Security and Data Rules (STRICT)

- Public catalog endpoints require no authentication.
- Never expose `ownerId`, internal role data or unpublished restaurants.
- Public responses must only include restaurants where `isApproved: true` and
  `isActive: true`.
- Public menu responses must only include items where `isAvailable: true` and
  `isDeleted` is not `true`.
- Do not trust client-provided restaurant ids, prices, ratings or filter
  values. Validate all query input with Zod.
- Escape all user search text before building a regex.

---

## 📌 Product Decisions (Confirmed 2026-11-23)

These decisions are fixed for this feature and downstream features:

1. **Add the missing catalog fields.** Extend `Restaurant` and `MenuItem`
   rather than inventing UI-only values.
2. **The backend owns catalog data.** No hardcoded restaurant, dish, rating,
   delivery fee or time values may remain in the public pages.
3. **The Home category tiles remain a curated navigation taxonomy.** Categories
   are restaurant-scoped in the data model. The tile list (`Pizza`, `Burgers`,
   `Pasta`, `Desserts`, `Drinks`, `Healthy`) is UI navigation, not fake data.
   Each tile links to `/menus?category=<name>` and shows an honest empty state
   when no restaurant has that category.
4. **No fake reviews, maps or order history.** Reviews are out of scope.
   Feature 29 replaces the fake previous-orders panel. The decorative satellite
   map with invented coordinates is removed from the restaurant page.
5. **Ordering is not wired in this feature.** Feature 28 owns the authenticated
   cart. Do not write numeric dish ids into the legacy localStorage cart. See
   **Catalog-to-Cart Handoff**.

---

## 🧱 Data Model Changes

### `Restaurant`

Add these fields:

| Field | Type | Rules |
| :--- | :--- | :--- |
| `cuisines` | `string[]` | Default `[]`; max 10 entries; each 1–40 chars; trimmed; deduplicated |
| `imageUrl` | `string` (optional) | Absolute `http(s)` URL; used as the cover image |
| `deliveryFee` | `number` | Default `2.99`; min `0`; rounded to 2 decimals |
| `estimatedDeliveryTime` | `number` | Default `30`; minutes; min `1`; max `240` |

Notes:

- `rating` already exists. It stays at `0` until a review system exists.
  Public UI displays **New** when `rating === 0`; it must not invent a rating.
- `isApproved` and `isActive` continue to control public visibility.
- `imageUrl` is a URL field in this phase. Restaurant cover-image upload to
  Cloudinary is out of scope. Owners can paste a Cloudinary/HTTPS URL.

### `MenuItem`

Add these fields:

| Field | Type | Rules |
| :--- | :--- | :--- |
| `isVeg` | `boolean` | Default `false`; used for the veg/non-veg badge and filter |
| `tags` | `string[]` | Default `[]`; max 5 entries; each 1–24 chars; trimmed |

Notes:

- `category` remains the restaurant-scoped category name (string). No global
  category collection is introduced.
- Dish ratings are not added. The menus catalog must not show a dish rating.
- `image` remains the Cloudinary URL populated by the owner menu editor.

### Schema compatibility

- New fields must have defaults so existing documents remain valid.
- Do not rename or remove existing fields.
- Update `IRestaurant` / `IMenuItem` TypeScript interfaces and Mongoose schemas
  in the same change set.

---

## 🛂 Endpoint Approval Gate

Decisions recorded before implementation. The endpoint list below is the
approval request; implementation must not start until it is confirmed.

| Change | Why it is needed | Status |
| :--- | :--- | :--- |
| `GET /restaurants` — filters, sorting, pagination, facets | All Restaurants directory and Home strip | Proposed |
| `GET /restaurants` — public response envelope | Server pagination and facet data | Proposed (breaking change) |
| `GET /restaurants/search?q=` — escaped search + new fields | Home search and restaurant search | Proposed |
| `GET /restaurants/:id` — new fields, public visibility guard | Restaurant Public page | Proposed |
| `GET /restaurants/:id/menu` — new menu fields, category filter | Restaurant menu tabs | Proposed |
| `GET /menus` — filters, sorting, pagination, facets | Global menus catalog | Proposed |
| `Restaurant.cuisines`, `imageUrl`, `deliveryFee`, `estimatedDeliveryTime` | Real catalog cards and filters | Confirmed product decision |
| `MenuItem.isVeg`, `MenuItem.tags` | Real diet badges and dish tags | Confirmed product decision |
| Restaurant owner settings support for the new restaurant fields | Owners must be able to edit them | Proposed |
| Menu editor support for `isVeg` and `tags` | Owners must be able to edit them | Proposed |

Rules:

- If an item is not approved, do not implement it.
- Do not add endpoint, query parameter or response fields beyond this spec
  without explicit confirmation.
- The `GET /restaurants` response envelope is a breaking change. The current
  public page does not consume it yet, so it is safe to change now; document
  it before implementation.
- If an approval changes the contract, update this spec before coding.

---

## 📡 Required API Contracts

All responses use the existing `{ success: true, data: ... }` envelope.

### `GET /restaurants`

Query parameters:

- `pincode` (optional string)
- `search` (optional string; restaurant name, cuisines or city)
- `cuisine` (optional comma-separated list; match any selected cuisine)
- `minRating` (optional number `0–5`)
- `maxDeliveryFee` (optional number; `0` means free delivery)
- `maxDeliveryTime` (optional number of minutes)
- `sort` — `rating` | `name` | `delivery_time` | `newest` (default `newest`)
- `page` (default `1`)
- `limit` (default `12`, max `50`)

Data shape:

```json
{
  "restaurants": [
    {
      "_id": "string",
      "name": "string",
      "description": "string",
      "cuisines": ["Pizza", "Italian"],
      "imageUrl": "https://…",
      "addressLine": "string",
      "city": "string",
      "state": "string",
      "pincode": "string",
      "rating": 4.5,
      "deliveryFee": 2.99,
      "estimatedDeliveryTime": 30,
      "isApproved": true,
      "isActive": true,
      "createdAt": "ISO date"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 12,
  "totalPages": 4,
  "facets": {
    "cuisines": ["Burgers", "Desserts", "Pizza"]
  }
}
```

Requirements:

- Base query: `{ isApproved: true, isActive: true }`.
- Do not select `ownerId` in public responses.
- `search` matches restaurant name, city or cuisines; escape regex input.
- `cuisine` matches any entry in `cuisines` (case-insensitive).
- `facets.cuisines` is computed across **all** approved/active restaurants
  that match the active non-cuisine filters (pincode, search, rating, fee,
  time), not only the current page, so filter controls do not jump between
  pages. The cuisine selection is excluded from the facet match so choosing
  one cuisine never hides the others. Values are trimmed, grouped
  case-insensitively, and capped at 50 (`CUISINE_FACET_LIMIT`) by restaurant
  count.
- Sort `delivery_time` ascending, `rating` descending, `name` ascending,
  `newest` by `createdAt: -1`.
- `page`/`limit` are validated and return an empty page when out of range.
- Restaurants with no `imageUrl` return `imageUrl: null`; the frontend renders
  a local placeholder, not a fake restaurant photo.

### `GET /restaurants/search?q=`

Keep the existing endpoint but upgrade it:

```json
{
  "restaurants": [ /* public restaurant shape, max 10 */ ],
  "menuItems": [
    {
      "_id": "string",
      "restaurantId": "string",
      "restaurantName": "string",
      "name": "string",
      "description": "string",
      "price": 12.99,
      "image": "https://…",
      "category": "Pizza",
      "isVeg": true,
      "tags": ["Popular"]
    }
  ],
  "totalRestaurants": 3,
  "totalMenuItems": 24,
  "limits": { "restaurants": 10, "menuItems": 20 },
  "hasMore": { "restaurants": false, "menuItems": true }
}
```

Requirements:

- `q` is required, trimmed, 1–100 characters.
- Escape the regex before use.
- Only approved/active restaurants and available/non-deleted menu items.
- Exclude menu items whose restaurant is not public (join the owner and require
  `isApproved`/`isActive`).
- Menu items match the query independently of the restaurant filters.
- Hard-cap the response (10 restaurants, 20 menu items) and return
  `totalRestaurants`, `totalMenuItems`, `limits`, and `hasMore`.
- Populate the restaurant name for menu results.

### `GET /restaurants/:id`

Return the public restaurant shape from the list contract.

Requirements:

- Return `404` for missing, unapproved or inactive restaurants.
- Return `400` for malformed ObjectIds (existing controller behavior).
- Do not return `ownerId` or internal flags beyond `isApproved`/`isActive`.

### `GET /restaurants/:id/menu`

Query parameters:

- `category` (optional string; exact case-insensitive category name)

Data shape:

```json
[
  {
    "_id": "string",
    "restaurantId": "string",
    "name": "string",
    "description": "string",
    "price": 12.99,
    "image": "https://…",
    "category": "Pizza",
    "isVeg": true,
    "tags": ["Spicy", "Popular"],
    "isAvailable": true
  }
]
```

Requirements:

- Only available, non-deleted items.
- Verify the restaurant exists and is public before returning its menu.
- Preserve the owner-scoped `GET /menus/me` behavior; it must still include
  sold-out items.

### `GET /menus`

Query parameters:

- `search` (optional string; item name or description)
- `category` (optional string; exact case-insensitive category name)
- `restaurantId` (optional ObjectId)
- `isVeg` (optional boolean)
- `minPrice` / `maxPrice` (optional numbers)
- `sort` — `price_asc` | `price_desc` | `name` | `newest` (default `newest`)
- `page` (default `1`)
- `limit` (default `12`, max `50`)

Data shape:

```json
{
  "items": [
    {
      "_id": "string",
      "restaurantId": "string",
      "restaurantName": "string",
      "restaurantImageUrl": "https://…",
      "name": "string",
      "description": "string",
      "price": 12.99,
      "image": "https://…",
      "category": "Pizza",
      "isVeg": true,
      "tags": ["Popular"]
    }
  ],
  "total": 24,
  "page": 1,
  "limit": 12,
  "totalPages": 2,
  "facets": {
    "categories": ["Burgers", "Desserts", "Pizza"],
    "priceRange": { "min": 4.99, "max": 24.99 }
  }
}
```

Requirements:

- Only available/non-deleted items from approved/active restaurants.
- `facets.categories` is computed across all public menu items, not just the
  current page.
- `facets.priceRange` is computed across all public menu items.
- Escape search input.
- Populate restaurant name and cover image without returning the whole
  restaurant document.

### Owner write contracts

Extend the existing owner restaurant and menu contracts; do not add new
endpoints.

- `POST /restaurant` and `PUT /restaurant/me` accept
  `cuisines`, `imageUrl`, `deliveryFee`, `estimatedDeliveryTime` with the
  validation rules above.
- `POST /menus` and `PUT /menus/:id` accept `isVeg` and `tags`.
  Multipart form data sends booleans and arrays as strings:
  - `isVeg` accepts `"true"` / `"false"`.
  - `tags` accepts a JSON array string or repeated values; document the chosen
    parser in the route contract.
- Invalid values return `400` with the existing validation response shape.
- Owner responses include the new fields immediately after creation/update.

---

## 🧮 Backend Implementation Notes

### Models

- `Restaurant`: add `cuisines`, `imageUrl`, `deliveryFee`,
  `estimatedDeliveryTime`.
- `MenuItem`: add `isVeg`, `tags`.
- Add Mongoose defaults so existing documents remain valid.
- Do not add indexes unless a measured query requires one. Existing pincode,
  status and restaurant-id filters are sufficient for the demo.

### Validation

Add or extend Zod schemas:

- Public restaurant query schema.
- Public menu catalog query schema.
- Restaurant create/update schema additions.
- Menu create/update schema additions (including FormData string coercion).
- Validate `page >= 1`, `1 <= limit <= 50`, `minRating` in `0–5`,
  `minPrice <= maxPrice`, and enum values.
- Guard against negative prices, delivery fees and delivery times.

### Services

- Extend `getDiscoverRestaurants` with search, cuisine, delivery and pagination
  filters; return `{ restaurants, total, page, limit, totalPages, facets }`.
- Extend `searchRestaurantsAndItems` to escape the regex and exclude menu items
  from non-public restaurants.
- Extend `getAllMenuItems` / add a catalog query for `/menus` with filters,
  pagination and facets. Do not overload the owner-scoped `getMyMenuItems`.
- Use `.select()` / `.populate()` so public responses never leak `ownerId`.
- Use `.lean()` for reads.
- Keep business logic in `services/`; controllers stay thin.

### Search safety

- Escape regex metacharacters before constructing `RegExp`.
- Never pass raw `req.query` values into a query object.
- Reject empty search strings where a search is required.

---

## 🧱 Implementation Order (STRICT)

Follow `context/ai-workflow-rules.md`: backend first, then frontend.

### Phase 1 — Models and validation

1. Add `Restaurant` fields and defaults.
2. Add `MenuItem` fields and defaults.
3. Update TypeScript interfaces.
4. Add/extend Zod schemas.
5. Update owner restaurant and menu services for the new fields.

### Phase 2 — Public backend contracts

6. Extend `GET /restaurants` with filters, pagination and facets.
7. Extend `GET /restaurants/search`.
8. Add public visibility guards to `GET /restaurants/:id`.
9. Extend `GET /restaurants/:id/menu`.
10. Extend `GET /menus` with filters, pagination and facets.
11. Verify with API smoke tests before touching the frontend.

### Phase 3 — Owner editing surfaces

12. Add the new fields to restaurant settings.
13. Add `isVeg` and tags to the menu editor form.
14. Verify that saved values appear in public responses.

### Phase 4 — Frontend data layer

15. Add public API functions and hooks.
16. Verify each hook against the running API.

### Phase 5 — Public pages

17. Home restaurant strip and location-aware discovery.
18. All Restaurants directory.
19. Menus catalog.
20. Restaurant Public page.
21. Remove dead static datasets and unused imports.

### Phase 6 — Documentation and verification

22. Update the docs listed in **Documentation Sync**.
23. Run the full verification checklist.
24. Record the result in `context/progress-tracker.md`.

Each phase must be independently verifiable. Do not start a phase until the
previous phase passes its checks.

---

## 🧠 Frontend Data Layer (STRICT)

No direct `fetch` inside components. No hardcoded catalog arrays.

Add to `src/api/`:

- `restaurant.api.ts` or a new `catalog.api.ts`:
  - `getPublicRestaurants(params)`
  - `getPublicRestaurant(id)`
  - `searchCatalog(q)`
- `menu.api.ts`:
  - `getPublicMenuCatalog(params)`
  - `getRestaurantMenu(restaurantId, params?)` (existing function is kept and
    extended)

Add hooks in `src/hooks/`:

- `usePublicRestaurants.ts` — filters, pagination, loading/error/retry
- `usePublicRestaurant.ts` — detail + menu
- `useMenuCatalog.ts` — filters, pagination, facets
- `useRestaurantSearch.ts` — debounced query

Rules:

- Use the existing `apiClient` and `getApiErrorMessage`.
- Keep filter/page state in URL search params where practical.
- Clear stale results when filters change; show skeletons during loading.
- Debounce text search by 300–400 ms.
- Do not keep two sources of truth; the URL is the canonical filter state.

### Delivery location

Create `src/utils/delivery-location.ts` (or an equivalent hook) that persists:

```ts
{ pincode: string; label: string }
```

Rules:

- Priority: URL `pincode` → saved location → logged-in customer's default
  address pincode → no pincode (browse all).
- Guests may set a pincode without logging in.
- Do not send a pincode to endpoints that do not support it.
- Location is a browsing filter only; checkout uses a saved address (feature 28).

---

## 🖥️ Screen Requirements

### 1. Home

- **Popular Restaurants** fetches `GET /restaurants?sort=rating&limit=6`.
- Cards display real name, cuisines, rating or **New**, delivery fee, delivery
  time and cover image. Missing images use a local placeholder.
- Show skeleton cards while loading; show an honest empty state when no
  restaurants match the saved pincode.
- **See All** navigates to `/restaurants`.
- **Quick Categories** remains the curated navigation taxonomy and is labelled
  as category shortcuts. Each tile routes to `/menus?category=...`.
- The hero search navigates to `/menus?search=...`.
- The hero location selector saves the pincode and refreshes the restaurant
  strip when it changes.
- Remove the `RESTAURANTS` static array and all fake ratings/badges derived from
  it. Badges may be derived from real data:
  - `Free delivery` when `deliveryFee === 0`
  - `Popular` when `rating >= 4.5`
  - `New` when `createdAt` is within 14 days
  - No badge when none applies

### 2. All Restaurants (`/restaurants`)

- Server-side search, cuisine, minimum rating, free delivery, fast delivery
  (`maxDeliveryTime=30`), sort and pagination.
- Cuisine options come from `facets.cuisines`.
- Search is debounced and reflected in the URL.
- Show the active filter chips and a working **Reset filters** action.
- Desktop left filter sidebar and mobile filter sheet stay as designed, but
  use real values.
- Empty state: **No restaurants match these filters** with a reset action.
- Cards must handle missing `imageUrl` and `rating === 0`.
- Remove `ALL_RESTAURANTS_DATA` and all hardcoded pagination math.

### 3. Menus (`/menus`)

- Server-side search, category, veg-only, price range, sort and pagination.
- Categories come from `facets.categories`; price bounds come from
  `facets.priceRange`.
- Cards show the real dish name, price, description, image, category, veg badge,
  tags and restaurant name. Do not show a dish rating.
- The upper banner keeps the location indicator, but its counts must come from
  the real response (for example `total` and `facets.categories.length`), not
  invented statistics.
- Empty state: **No dishes match these filters** with a reset action.
- Remove the `DISHES` catalog and `utils/dishes.ts` once nothing imports it.

### 4. Restaurant Public (`/restaurant/:id`)

- Load the restaurant from `GET /restaurants/:id` and the menu from
  `GET /restaurants/:id/menu`.
- Display real name, description, cuisines, address, price/delivery data,
  rating or **New**, delivery fee, delivery time and cover image.
- Menu tabs are derived from the real menu categories; **All** shows every item.
- Search within the menu filters the already-loaded real items.
- Handle invalid/not-found restaurant ids with a clear not-found state.
- Remove:
  - `RESTAURANT_PROFILES` and all per-id static arrays.
  - Fake reviews.
  - Fake previous orders (feature 29 replaces this with real data when the
    customer is authenticated).
  - The satellite map with invented coordinates; show the real address card.
- Ordering controls must follow **Catalog-to-Cart Handoff** below.

---

## 🛒 Catalog-to-Cart Handoff (Transitional Rule)

Feature 27 removes the numeric dish ids that the legacy localStorage cart
depends on. To avoid a silently broken cart:

- Do not call `saveCartToStorage` from catalog pages.
- Do not write backend ObjectIds into the numeric localStorage cart.
- Replace add-to-cart controls with an honest, non-mutating CTA:
  - Guest: **Sign in to order** → `/login` with a return path.
  - Authenticated: **Ordering is being upgraded** (disabled) OR a CTA to the
    upcoming cart flow if feature 28 is implemented in the same release.
- Remove stale catalog entries from localStorage only if the user explicitly
  clears them; feature 28 owns the migration and removal of the old cart key.
- Feature 28 replaces this CTA with the real authenticated cart. Features 27
  and 28 are expected to ship back-to-back; 27 is not a standalone ordering
  milestone.

---

## 🎨 UI/UX Rules

- Use Tailwind + shadcn/ui and the design tokens in `context/ui-context.md`.
- Do not hardcode colors.
- Preserve the existing responsive layouts and visual hierarchy.
- Include loading skeletons, empty states and error retries on every data
  surface.
- Disable pagination/filter controls while a request is in flight.
- Keep restaurant and dish card props typed; do not pass `any` catalog objects
  into shared UI components.
- Use the existing `FoodCard` where possible, extending its props instead of
  creating a second unrelated card.
- Cover images must use `object-cover`, a stable aspect ratio and a local
  fallback; do not hotlink a random restaurant image for missing data.

---

## ❗ Error Handling

- `400` → show the backend validation message.
- `404` on a restaurant page → not-found state with a browse link.
- Network failure → retry button; preserve current filters.
- Empty results → honest empty state, never fake fallback rows.
- Do not leave skeletons or disabled controls stuck after an error.
- Log unexpected errors in development only; do not expose internals in the UI.

---

## 🧱 Architecture Rules

- Pages are containers; reusable cards and filter controls live in components.
- No API calls inside presentational components.
- Keep API calls in `src/api/` and stateful data logic in `src/hooks/`.
- Reuse `apiClient`, `getApiErrorMessage`, `FoodCard`, shadcn primitives and the
  existing route layout.
- Do not change dashboard routes or authentication behavior in this feature.
- Update `context/progress-tracker.md` and the architecture docs after
  implementation.

---

## ⚠️ Backend Constraints

- Public endpoints must filter to approved + active restaurants and available,
  non-deleted menu items.
- Never expose `ownerId` or unpublished data in public responses.
- Public list responses must be deterministic and paginated.
- Do not add endpoints beyond the approved table.
- Do not break owner-scoped endpoints (`GET /restaurants/me`,
  `GET /menus/me`, restaurant order routes).
- Admin endpoints must continue to see unapproved/inactive restaurants.
- Existing order, cart and payment code must not be changed in this feature.

---

## 🚫 Out of Scope

- Cart, checkout and payment integration (feature 28)
- Customer order history and cancellation (feature 29)
- Restaurant reviews and ratings submission (reviews are outside project scope)
- Restaurant cover-image upload to Cloudinary
- Global admin-managed category taxonomy
- Real map/GPS integration
- Delivery distance calculation or live tracking
- Recommendation engine
- Changes to admin or restaurant dashboard routing

---

## 🧪 Verification (REQUIRED)

Run these checks before marking the feature complete. Record the results in
`context/progress-tracker.md`.

### Backend

- [x] `npx tsc --noEmit` passes in `backend/`.
- [x] `GET /restaurants` filters by pincode, search, cuisine, rating, delivery
      fee and delivery time.
- [x] `GET /restaurants` paginates, sorts correctly and returns stable facets.
- [x] Unapproved/inactive restaurants never appear in public list, search,
      detail or menu responses.
- [x] `GET /restaurants/:id` returns `404` for missing/unapproved/inactive
      restaurants and `400` for malformed ids.
- [x] `GET /restaurants/:id/menu` returns only available, non-deleted items.
- [x] `GET /menus` filters, paginates, sorts and returns menu facets.
- [x] Search input is regex-escaped; searching `.*` does not match everything.
- [x] New restaurant and menu fields are accepted by owner create/update
      endpoints and persisted.
- [x] FormData `isVeg="true"|"false"` and tags parsing behave correctly.
- [x] Existing owner and admin endpoints still pass their smoke tests.

### Frontend

- [x] `npx tsc -b --noEmit` passes in `frontend/`.
- [x] `npm run build` succeeds.
- [x] Targeted ESLint on changed files is clean.
- [x] Home shows real restaurants and responds to location changes.
- [x] All Restaurants filters, sorts, paginates and resets correctly.
- [x] Menus filters, sorts, paginates and resets correctly.
- [x] Restaurant Public renders real details and menu items.
- [x] Invalid restaurant ids show a not-found state.
- [x] Missing images and zero ratings render honest placeholders.
- [x] Loading skeletons, empty states and retryable errors work on every page.
- [x] URL search params survive refresh and back/forward navigation.
- [x] No hardcoded restaurant/dish/review/order arrays remain in the public
      catalog surfaces.
- [x] No add-to-cart action writes incompatible ids into the legacy cart.
- [x] Guest **Sign in to order** CTA routes to `/login` and preserves the
      return path.

### Integration and data

- [x] Restaurant settings can save the new fields and public pages show them.
- [x] Menu editor can save `isVeg` and tags and public pages show them.
- [x] Existing restaurant and admin dashboards are unaffected.
- [x] Temporary test restaurants and menu items are removed after smoke tests.

---

## 📚 Documentation Sync (REQUIRED)

Update these files in the same change set:

- `context/progress-tracker.md` — current goal, completed work, verification
  results and any open decisions.
- `context/backend-architecture.md` — new `Restaurant` and `MenuItem` fields,
  public query parameters, response envelopes and public visibility rules.
- `context/frontend-architecture.md` — public API modules, hooks, catalog pages
  and URL query-state conventions.
- `backend-routes.md` — new public query parameters and response shapes.
- `context/architecture.md` — only if a structural rule changes.
- `context/features/27-public-catalog.md` — update the contract if an approval
  changes scope, endpoints or data shapes.

Documentation must not lag behind implementation. If a new rule or constraint is
introduced, update the relevant standards file before continuing.

---

## ✅ Acceptance Checklist

- [x] Endpoint approvals are recorded in `context/progress-tracker.md`.
- [x] `Restaurant.cuisines`, `imageUrl`, `deliveryFee` and
      `estimatedDeliveryTime` are implemented with defaults and validation.
- [x] `MenuItem.isVeg` and `tags` are implemented with defaults and validation.
- [x] Owners can edit the new restaurant fields in Settings.
- [x] Owners can edit `isVeg` and tags in the menu editor.
- [x] `GET /restaurants` supports the approved filters, sort and pagination.
- [x] `GET /restaurants/search` is escaped and only returns public data.
- [x] `GET /restaurants/:id` and its menu only return public data.
- [x] `GET /menus` supports the approved filters, sort and pagination.
- [x] Home, All Restaurants, Menus and Restaurant Public use real APIs.
- [x] No hardcoded restaurant, dish, review, previous-order or fake-coordinate
      content remains.
- [x] Search, filters, sorting, pagination and reset work on all four surfaces.
- [x] Loading, empty and error states are present.
- [x] Guest ordering CTA routes to login; no incompatible cart writes remain.
- [x] Backend and frontend typechecks pass.
- [x] Targeted ESLint on changed files is clean.
- [x] `npm run build` succeeds.
- [x] Backend/frontend docs and the progress tracker are updated.

---

## 📝 Completion Record

**Completed:** 2026-11-23

### Implemented

- **Backend data model:** `Restaurant.cuisines`, `imageUrl`, `deliveryFee` (default `2.99`) and `estimatedDeliveryTime` (default `30`); `MenuItem.isVeg` (default `false`) and `tags` (default `[]`). Owner create/update validation accepts the new fields, FormData `isVeg` (`"true"`/`"false"`) and tags (JSON array string or repeated values).
- **Public API:** `GET /restaurants` (pincode, search, cuisine, minRating, delivery fee/time, sort, pagination, cuisine facets), `GET /restaurants/search?q=`, `GET /restaurants/:id`, `GET /restaurants/:id/menu?category=` and `GET /menus` (search, category, veg, price range, restaurant, sort, pagination, category/price facets). Public responses use envelopes, never expose `ownerId`, normalize missing legacy fields, escape all regex input and only include approved + active restaurants with available, non-deleted menu items.
- **Owner surfaces:** Restaurant Settings edits cuisines, cover URL, delivery fee and delivery time; the menu editor/dialog edits the veg flag and comma-separated tags and renders them as badges.
- **Frontend data layer:** `utils/query-params.ts`, `utils/delivery-location.ts`, `utils/catalog.ts`, extended `api/restaurant.api.ts` and `api/menu.api.ts`, plus `useCatalogQuery`, `usePublicRestaurants`, `usePublicRestaurant`, `useMenuCatalog`, `useRestaurantSearch`, `useDebouncedValue` and `useDeliveryLocation`.
- **Shared catalog UI:** Typed `RestaurantCard`, `DishCard`, `CatalogOrderCta`, skeleton/empty/error states, pagination, filter controls and local placeholder assets.
- **Public pages:** Home (real restaurant strip, location dialog, honest empty state), All Restaurants (URL-canonical filters, debounced search, facets, chips, pagination), Menus (real dishes, veg/price/category filters, real bounds) and Restaurant Public (real detail/menu, local menu search, derived category tabs, real address/delivery cards, not-found state). All fake profiles, reviews, previous orders, maps and hardcoded arrays were removed, including the remote category fallbacks.
- **Ordering handoff:** Catalog cards use **Sign in to order** (login preserves the full return path) for guests and a disabled **Ordering is being upgraded** control for authenticated users. Catalog pages no longer write to the legacy numeric `localStorage` cart. `utils/dishes.ts` remains only for the untouched legacy cart/checkout pages (feature 28 owns removal).

### Verification

- **Backend:** `npx tsc --noEmit` clean. 57 API smoke assertions passed: filters, sorting, pagination, facets, regex escaping (`.*` does not match everything), public visibility guards, `400` for malformed ids, `404` for missing/unapproved/inactive restaurants, menu filters and no `ownerId` leakage. Temporary records were removed.
- **Frontend:** `npx tsc -b --noEmit` clean, targeted ESLint clean, `npm run build` succeeds.
- **Browser smoke test (headless Edge against temporarily seeded data):** Home showed only approved restaurants and honored a URL pincode; All Restaurants filters/chips/pagination/empty state worked; Menus veg/category/price filters, pagination and empty state worked and hid sold-out/unapproved dishes; Restaurant Public rendered real details and menu, exposed the guest login CTA, and rendered not-found for unapproved, malformed and missing ids. A saved pincode persisted across navigation. Seed data was cleaned up afterwards (database restored to 3 restaurants / 3 menu items).

### Notes

- `GET /restaurants` and `GET /menus` are breaking changes from arrays to envelopes; no existing frontend consumer depended on the old shapes.
- Text search updates the URL on every keystroke (`replace: true`) while only the API query value is debounced for 350 ms. `useCatalogQuery` keeps the previous facets while a new request loads so filter controls do not flicker.
- Pre-existing documents missing the new fields are normalized on read (`deliveryFee 2.99`, `estimatedDeliveryTime 30`, `isVeg false`, `tags []`).
- Ordering, reviews and maps remain out of scope; feature 28 replaces the transitional catalog CTA.
