# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Live Demo — Feature Complete

## Current Goal

- Maintain the live demo at https://flavourswift.vercel.app/ and iterate on
  optional post-MVP hardening (frontend/e2e tests, observability, real payment
  integration).

## Completed

- **Project completed and deployed live — release update:**
  - Live frontend: https://flavourswift.vercel.app/
  - Backend: Render Docker service (`flavorswift-api`) with `/api/health/ready`.
  - The React SPA calls the API through the same-origin `/api` proxy so the
    HTTP-only `SameSite=Strict` session cookie stays first-party.
  - README updated with the live link and completed status.

- **Site-wide viewport motion animations — UI update:**
  - Added shared `MotionReveal`, `MotionStagger`, and `MotionItem` components
    in `frontend/src/components/MotionReveal.tsx` backed by
    `frontend/src/utils/home-motion.ts` (`whileInView`, `once: true`, and
    `useReducedMotion()` support).
  - Extended motion-on-view animations beyond the homepage across all
    remaining pages:
    - Public & info pages: `frontend/src/pages/InfoPages.tsx` (`AboutUs` hero,
      SVG spark bursts & swoosh, Our Story, staggered Our Mission pillars, Why
      Choose FlavorSwift checklist/feast, plus `PageLayout` across Careers,
      Contact, Blog, Support, Safety, FAQs, Privacy, Terms, Cookies, and
      Accessibility), `frontend/src/pages/RestaurantPublic.tsx` (cover image,
      profile header, staggered menu dish cards, delivery sidebar cards), and
      `frontend/src/pages/NotFound.tsx`.
    - Customer flow & auth pages: `frontend/src/components/checkout-page.tsx`,
      `frontend/src/components/order-page.tsx`, and all 9 auth pages
      (`Login.tsx`, `Register.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`,
      `RestaurantLogin.tsx`, `RestaurantRegister.tsx`,
      `RestaurantForgotPassword.tsx`, `RestaurantResetPassword.tsx`,
      `AdminLogin.tsx`).
    - Dashboards: `frontend/src/pages/UserDashboard.tsx` (keyed tab reveal),
      `frontend/src/pages/AdminDashboard.tsx`, and
      `frontend/src/pages/RestaurantDashboard.tsx` (keyed route outlet reveal).
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`,
    and `pnpm run build` pass.

- **SEO, Open Graph image, and bot crawlability — frontend & build update:**
  - Generated branded `1200×630` PNG Open Graph share image at
    `frontend/public/og-image.png` matching FlavorSwift's warm cream
    (`#FFF6EC`), brand orange (`#F97316`), cloche badge, and biryani/pizza
    visual identity.
  - Added `frontend/public/robots.txt` allowing public discovery (`/`,
    `/restaurants`, `/menus`, `/restaurant/*`, info pages) while disallowing
    `/api/`, dashboards, auth token resets, cart, checkout, and orders, plus
    `frontend/public/site.webmanifest`.
  - Updated `frontend/vite.config.ts` with `seoAssetsPlugin` to resolve
    `VITE_SITE_URL` or Vercel's `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`
    at build time, injecting `og:image`, `twitter:image`, `og:url`,
    `rel="canonical"`, and `Organization` + `WebSite` (`SearchAction`) JSON-LD
    into `index.html`, emitting `dist/sitemap.xml` for all 14 public static
    routes, and appending `Sitemap:` to `dist/robots.txt`.
  - Updated `frontend/index.html` with full metadata, Open Graph (`1200×630`),
    Twitter `summary_large_image` tags, manifest link, and structured data
    placeholders; documented optional `VITE_SITE_URL` in
    `frontend/.env.example`.
  - Added `frontend/src/utils/seo.ts` and `frontend/src/components/RouteSeo.tsx`
    (mounted in `frontend/src/routes/index.tsx`) to sync `document.title`,
    `meta[name="description"]`, `meta[name="robots"]` (`noindex, nofollow` on
    private/auth/404 routes), canonical URLs, and Open Graph/Twitter tags on
    client-side navigation.
  - Updated `frontend/src/pages/RestaurantPublic.tsx` to set restaurant-specific
    titles, descriptions, OG images, and `Restaurant` JSON-LD structured data
    (with `noindex, nofollow` when not found).
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`,
    and `pnpm run build` pass (plus verified `dist/sitemap.xml`,
    `dist/robots.txt`, and `dist/index.html` output with `VITE_SITE_URL`).

- **Vercel Web Analytics + Speed Insights — observability feature:**
  - Added `@vercel/analytics@2.0.1` and `@vercel/speed-insights@2.1.1` to
    `frontend/package.json`.
  - Added `frontend/src/components/VercelAnalytics.tsx`, mounted once in the
    data-router root (`routes/index.tsx`). It renders `<Analytics>` and
    `<SpeedInsights>`, sends pageviews on client-side navigation with
    `useLocation`/`useMatches`, and uses route templates so raw ids never reach
    Vercel. Dynamic routes (`restaurant/:id`, `reset-password/:token`,
    `restaurant/reset-password/:token`) now declare an explicit `id` equal to
    their template.
  - Added `frontend/src/utils/analytics.ts` as the single analytics seam:
    `toRouteTemplate`, URL redaction, the `va-disable` opt-out, shared
    `beforeSend` handlers for both scripts, and a typed `trackEvent` wrapper
    that drops sensitive keys, nested values, and strings over 255 characters.
  - Funnel events: `add_to_cart` in `CartContext` (quantity, guest flag) and
    `checkout_started`, `purchase`, `payment_failed` in `useCheckout` (amount,
    order count). Each event stays within Pro's two-property limit. Custom
    events require Pro/Enterprise and fail silently otherwise.
  - `frontend/vercel.mjs` SPA fallback now uses `^/(?!_vercel/).*$`, so Vercel's
    `/_vercel/insights/*` and `/_vercel/speed-insights/*` routes are never
    rewritten to `index.html`.
  - Docs: README deployment steps, `context/frontend-architecture.md`, and
    `context/code-standards.md` describe activation, the single seam, PII
    redaction, and the opt-out.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    the analytics files, and `pnpm run build` pass. A Node smoke check against
    `utils/analytics.ts` covered static/dynamic route templates (restaurant ids,
    both reset-token paths, trailing slashes), query/hash stripping, and the
    browser-less `trackEvent` no-op. Full-repo lint is currently blocked by
    unrelated in-progress homepage motion edits.

- **Homepage viewport motion animations — UI update:**
  - Removed the splash overlay (`home-loader.tsx`) so the homepage loads
    immediately with no blocking screen, and added `whileInView`
    (`once: true`) motion-on-view animations across every homepage section
    using shared helpers in `frontend/src/utils/home-motion.ts` (`HOME_EASE`,
    `HOME_VIEWPORT`, `STATIC_REVEAL_VARIANTS`, `createStaggerVariants`,
    `createFadeUpVariants`):
    - `frontend/src/components/hero-section.tsx`: staggered headline,
      hand-drawn SVG swoosh path reveal, search bar, trust items, and subtle
      hero image zoom-fade (plus mobile location/search entrance).
    - `frontend/src/components/categories.tsx`: header fade-up, staggered
      cuisine tile reveals, and subtle hover lift on tiles.
    - `frontend/src/components/restaurants.tsx`: header fade-up and staggered
      restaurant card reveals for both desktop scroller and mobile list.
    - `frontend/src/components/why-choose-us.tsx`: panel fade-up, hand-drawn
      underline draw, and staggered feature items.
    - `frontend/src/components/app-promo.tsx`: tilted phone mockup slide-up,
      spark burst pop-in, dashed delivery route + pin reveal, and staggered
      copy/store badges.
  - All animations honor `useReducedMotion()` via `STATIC_REVEAL_VARIANTS`.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`,
    and `pnpm run build` pass.

- **Custom FlavorSwift app icon rollout — UI & asset update:**
  - Trimmed transparent margins from
    `frontend/public/assets/Dynamic Orange Cloche Delivery Icon.png` (keeping
    the original PNG untouched) and generated
    `frontend/public/assets/flavorswift-icon.webp` (256px wide, ~11.8 KB) and
    `frontend/public/favicon.png` (128×128, ~10.5 KB).
  - Replaced `UtensilsCrossed` / `ClocheLogo` brand icons with
    `/assets/flavorswift-icon.webp` across:
    - `frontend/src/components/navbar.tsx` (desktop/mobile header logo and
      mobile drawer brand header)
    - `frontend/src/components/footer.tsx` (footer brand lockup)
    - `frontend/src/components/app-promo.tsx` (`PhoneHomePreview` header;
      removed inline `ClocheLogo` SVG)
  - Updated `frontend/index.html` favicon to `/favicon.png`.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `src/components/navbar.tsx`, `src/components/footer.tsx`, and
    `src/components/app-promo.tsx`, and `pnpm run build` pass.

- **AppPromo phone mockup category tiles — UI change:**
  - `frontend/src/components/app-promo.tsx` (`PhoneHomePreview`): replaced the
    circular bordered/cropped category thumbnails and separate text labels with
    borderless `object-contain object-bottom` category images so each tile
    renders its full uncropped image and baked-in food name directly on the
    white phone canvas (`Pastry`, `Chinese`, `Pasta`), followed by the `More`
    dot-badge column.
  - Replaced `Copper Bowl Chicken Biryani.webp` with
    `Strawberry Kiwi Cream Pastry.webp` in `PHONE_CATEGORIES`.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `src/components/app-promo.tsx`, and `pnpm run build` pass.

- **Console/log noise cleanup — stale favicon and hero preloads:**
  - `frontend/index.html` no longer preloads
    `/assets/indian-food-thali-on-transparent-background.webp`. The image was
    left over from the old hero, is referenced nowhere in `src/`, and caused
    Chrome's "preloaded but not used" warning; the current hero renders
    `/assets/steaming-biryani-feast.webp` with `loading="eager"`.
  - `backend/src/app.ts` answers `GET /favicon.ico` with `204 No Content`
    instead of falling through to Express's HTML 404, so crawler/browser probes
    of the Render origin no longer log a `warn` `request.completed`.
  - `requestLogger.middleware.ts` treats `/favicon.ico` like the health probes
    (`debug` instead of `info`), keeping the root probe out of the normal log
    stream. Renamed `HEALTH_PATHS` to `QUIET_PATHS` to reflect the broader set.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm exec vitest run tests/regression/not-found-and-headers.test.ts`
    (3 tests) pass; the regression file now asserts the `204` favicon response.

- **Vercel routing moved back to `frontend/vercel.mjs`:** Dashboard project
  routing rules shadow the deployment filesystem, so a `/(.*)` fallback served
  `index.html` for `/assets/*.js` and broke module loading. Restored
  `frontend/vercel.mjs`, but Vercel reads the config statically: a template
  literal destination was dropped and produced
  `rewrites[0] missing required property destination`. The config now uses
  literal `routes`: `/api/(.*)` → `${VITE_API_URL}/api/$1` with
  `env: ['VITE_API_URL']`, a `filesystem` handle, then `/(.*)` → `/index.html`.
  `VITE_API_URL` is the Render origin in Vercel (no `/api`), so the route
  appends the API prefix. This keeps the Render host out of the repository.
  Remove any dashboard routing rules so they cannot override it.

- **Render Free Blueprint compatibility:** Removed `maxShutdownDelaySeconds`
  from `render.yaml` because Render rejects that property for Free services.
  The container still handles `SIGTERM` gracefully through Tini; Render Free
  uses its platform shutdown behavior without a configured extended delay.

- Demo caps — remaining create endpoints (security hardening):
  - Added `owners` (20), `addressesPerUser` (5, active only),
    `paymentMethodsPerUser` (5) and `notificationsPerUser` (50) to
    `utils/demo-limits.ts`, each with a documented `409` message.
  - `createAddress`, `addPaymentMethod` and the new
    `createUserNotification` run under `withDemoCapLock` with per-user scopes
    (`addresses:<userId>`, `payment-methods:<userId>`,
    `notifications:<userId>`).
  - `createUser` now caps self-service `restaurantOwner` registration under the
    shared `owners` lock; admins remain seed-provisioned and uncapped.
  - The internal `createNotification` stays uncapped so order lifecycle and
    failed-login lockout notifications can never be blocked; only
    `POST /api/notifications` is capped.
  - Added `backend/tests/regression/demo-caps-user-scope.test.ts` (4
    concurrency tests) and the new `DEMO_MAX_*` vars to `.env.example` /
    `tests/setup/env.ts`.
  - **Verification:** `tsc --noEmit`, `test:typecheck`, the new regression file
    (4/4) and `pnpm test` (29 files, 200 tests) pass.

- Deployment readiness — proxy hop fix:
  - `render.yaml` now sets `TRUST_PROXY=2`. Browser traffic reaches Express
    through the Vercel `/api` rewrite and Render's proxy, so production's
    single-hop default would make rate limiting key on the Vercel edge IP.
  - Documented the two-hop rationale in `README.md` under the Render deploy
    steps.
  - **Verification:** `render.yaml` parses as valid YAML; no application code
    changed.

- Demo-account password lock-down — security change:
  - Added `backend/src/utils/demo-accounts.ts` as the shared list of seeded
    demo emails (`DEMO_EMAILS`, `DEMO_OWNER_EMAILS`, `DEMO_USER_EMAILS`,
    `isDemoAccountEmail`) and made `scripts/seed-demo.ts` import it instead of
    keeping duplicate literals.
  - `services/auth.service.ts` now rejects `PUT /auth/update-password` for demo
    accounts with `403 Password changes are disabled for demo accounts.` before
    bcrypt comparison, returns `null` from `requestPasswordReset` without
    writing a token, and adds `email: { $nin: DEMO_USER_EMAILS }` to the
    `resetUserPassword` atomic filter so a pre-existing token cannot be used.
  - Frontend: added `isDemoAccountEmail` to `utils/demo-accounts.ts` (includes
    the seed-only owner emails), a shared `DemoAccountNotice`, and disabled
    password inputs/submit plus a submit guard in `user/SecurityTab.tsx`,
    `admin/SettingsView.tsx`, and `restaurant/Settings.tsx`.
  - Added `backend/tests/regression/demo-account-password.test.ts` covering the
    `403` change-password rejection, no reset token for demo accounts, and
    refusal of an existing reset token.
  - Docs updated: `README.md`, `context/features/30-demo-data.md`,
    `context/backend-architecture.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`.
  - **Verification:** backend `tsc --noEmit`, `test:typecheck`, and `pnpm test`
    (28 files, 196 tests) pass; frontend `tsc -b --noEmit`, `eslint .`, and
    `pnpm build` pass.

- Home mobile layout polish — UI change:
  - `frontend/src/components/categories.tsx`: the Popular Cuisines scroll
    arrows are now desktop-only (`hidden md:flex` on the arrow group), so
    mobile relies on native horizontal swipe without the chevron buttons.
  - `frontend/src/components/restaurants.tsx`: the "See All" link was
    extracted into a shared `seeAllButton` element; the desktop header
    placement (absolute right of the heading) is unchanged, while on mobile
    the link now renders once at the end of the section, centered below the
    restaurant list.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit` and targeted
    ESLint on `src/components/restaurants.tsx` and
    `src/components/categories.tsx` pass.

- Page scrollbar hidden (all viewports) — UI change:
  - `frontend/src/index.css`: the page-level vertical scrollbar is now hidden
    on every viewport via the base `html` rule (`scrollbar-width: none`,
    `-ms-overflow-style: none`, `scrollbar-gutter: auto`) plus
    `html::-webkit-scrollbar { display: none }`. Scrolling itself is unchanged
    (touch/trackpad/wheel/keyboard).
  - Removed the earlier mobile-only `@media (max-width: 767px)` block and the
    now-redundant `html:has(body[data-scroll-locked])` override; with a
    zero-width scrollbar the Radix/react-remove-scroll compensation is 0, so
    overlays no longer shift or shrink the page. The overlay comment in the
    file was updated to describe the new behavior.
  - **Verification:** frontend `pnpm run build` passes (existing chunk-size
    warnings only).

- Mobile page scrollbar hidden — UI change:
  - `frontend/src/index.css`: added a `@media (max-width: 767px)` block that
    hides the page-level vertical scrollbar (`scrollbar-width: none`,
    `::-webkit-scrollbar { display: none }`, `-ms-overflow-style: none`) and
    sets `scrollbar-gutter: auto` at that width. The page stays vertically
    scrollable; only the visible track/pill at the right edge is removed.
    Desktop scrollbar and the overlay scroll-lock compensation are untouched.
  - **Verification:** frontend `pnpm run build` passes (existing chunk-size
    warnings only).

- Mobile navbar simplification — UI change:
  - `frontend/src/components/navbar.tsx`: removed the cart and profile icon
    buttons from the mobile header row, leaving only the hamburger menu on the
    right. Cart and profile stay reachable on mobile via the bottom
    navigation (`frontend/src/components/bottom-nav.tsx`) and the drawer
    (`/profile` link and account section). Desktop header unchanged.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit` and targeted
    ESLint on `src/components/navbar.tsx` pass.

- About Us (`/about`) page redesign — UI change:
  - Rebuilt `AboutUs` in `frontend/src/pages/InfoPages.tsx` to match the
    supplied reference: a warm `#FFF6EC` hero with `About FlavorSwift`, spark
    burst, hand-drawn underline, right-bleeding `/assets/steaming-biryani-feast.webp`,
    and wavy white transition; an `Our Story` split featuring
    `/assets/Speedy Orange Food Delivery Rider.png` over an offset `#F97316`
    accent frame and the `"Great food. Greater convenience."` pill; an
    `Our Mission` 3-pillar row (`Delight Food Lovers`, `Deliver with Speed`,
    `Build Trust`) with soft `#FFEAD5` icon badges, vertical dividers, and a
    subtle `#FFF6EC` wave; and a bottom `#FFF4E8` `Why Choose FlavorSwift?`
    section with checklist, `Order Now` button (`/menus`), spark bursts, and
    `/assets/ultimate-fast-casual-feast.webp` (1200×600 WebP generated from
    `Ultimate Fast-Casual Feast.png`, keeping the original PNG untouched).
  - Updated `frontend/src/components/navbar.tsx` (`overHero` includes `/about`
    with `bg-transparent` before scroll, and `AboutUs` hero uses `-mt-16 pt-16`)
    so the warm `#FFF6EC` hero + biryani background extends cleanly behind
    the sticky navbar on `/about` without changing any navbar links or logo.
  - Updated `frontend/src/components/footer.tsx` and
    `frontend/src/components/site-layout.tsx` (`flex flex-1 flex-col` on
    `<main>`) so `/about` shares the seamless cream-to-dark-footer transition
    with zero white gap or extra mobile `pb-16`.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `src/pages/InfoPages.tsx`, `src/components/navbar.tsx`,
    `src/components/footer.tsx`, and `src/components/site-layout.tsx`, and
    `pnpm run build` pass; headless Edge screenshots of `vite preview` at
    `1440px` confirmed the transparent cream navbar, all sections/images, and
    the seamless cream-to-footer wave.

- Home & sitewide Footer redesign — UI change:
  - Updated `frontend/src/components/footer.tsx` (`Footer`) to match the
    wavy dark charcoal (`#262324`) footer design while preserving the
    existing `FlavorSwift` logo (`UtensilsCrossed` badge + `FlavorSwift`),
    tagline, social icons, link columns (`Company`, `For Customers`, `Legal`),
    and bottom copyright/credit row.
  - Removed the top white `Deliver to` / `$ USD` dropdown strip so the wavy
    `#262324` top edge meets `AppPromo`'s `#FFF4E8` backdrop directly on `/`
    (and `bg-background` on other routes), with `pb-16 md:pb-0` so the
    bottom row clears the mobile bottom navigation bar.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `src/components/footer.tsx`, and `pnpm run build` pass; headless Edge
    screenshot of `vite preview` at 1440px confirmed the wavy top edge, dark
    charcoal palette, preserved logo/columns, and bottom divider row.

- Home bottom "Get the FlavorSwift App" promo section — UI change:
  - Rebuilt `frontend/src/components/app-promo.tsx` (`AppPromo`) to match the
    supplied reference while leaving `frontend/src/components/footer.tsx`
    untouched for later.
  - Replaced the bottom orange gradient wave and dot accents with a gentle
    wavy `#FFF4E8` backdrop over `bg-background`, paired with a soft `#F4D3B4`
    city skyline, dashed delivery route, and orange map pin on the right.
  - Updated the tilted phone mockup (`-rotate-[8deg]`, centered top notch) to
    render the focused app preview: centered cloche `FlavorSwift` header,
    `"Search for restaurants..."` pill, four quick category circles
    (`Indian`, `Chinese`, `Italian`, `More`), and the golden `"Flat 50% OFF"`
    first-order promo card with an `Order Now` pill and pepperoni pizza image
    cropped at the bottom edge of the section, flanked by top-right and
    bottom-left orange spark bursts.
  - Kept the `"Get the FlavorSwift App"` heading, two-line subtitle, and
    App Store / Google Play badges on the right (stacked above the phone on
    mobile).
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `src/components/app-promo.tsx`, and `pnpm run build` pass; headless Edge
    screenshots of `vite preview` at 1440px (and initial 390px pass) confirmed
    the wave, phone mockup, bursts, badges, and skyline route.

- Home Popular Restaurants header matched to Categories â€” UI change:
  - `frontend/src/components/restaurants.tsx` now uses the same centered
    header language as `categories.tsx`: the `Popular Restaurants` title sits
    between the two gradient rules (`h-0.5 w-12` â†’ `md:h-[3px] md:w-20 lg:w-24`),
    and the delivery subtitle is centered below it.
  - `See All` keeps its underline link style but is absolutely positioned at
    the right edge on `md+` (vertically centered like the category arrows) and
    stacks centered under the subtitle on mobile.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit` and targeted ESLint
    on `restaurants.tsx` pass; headless Edge screenshots at 1440px and 390px
    confirmed the centered header and link placement.

- Home "Why Choose FlavorSwift?" section â€” UI change:
  - Added `frontend/src/components/why-choose-us.tsx` and rendered it below
    `<Restaurants />` in `frontend/src/pages/Home.tsx`.
  - The panel uses the hero cream (`#FFF6EC`) with a hand-drawn silhouette:
    an SVG `feTurbulence` + `feDisplacementMap` filter roughens the edges and
    uneven elliptical corner radii keep it from reading as a plain rounded
    rectangle.
  - Left column: "Why Choose / FlavorSwift?" with the hero's `text-primary`
    accent and `#F97316` hand-drawn underline, muted supporting copy, and an
    `Order Now` pill linking to `/menus`.
  - Right column: four features (Lightning Fast Delivery, 100% Secure Payments,
    Top Restaurants Nearby, 24/7 Support). Delivery uses the supplied
    `frontend/public/assets/Speedy Orange Food Delivery Rider.png` with
    `mix-blend-multiply`; the remaining icons are lucide `ShieldCheck`,
    `ChefHat` and `Headphones` in `text-primary`. Icons are 96px at desktop.
  - Dividers are 1px wide and 192px tall (`h-48`) at desktop, centered on the
    feature row; on mobile the features wrap to a 2Ã—2 grid with no dividers.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `why-choose-us.tsx` / `Home.tsx`, and `pnpm build` pass. Headless Edge
    screenshots at 1440px confirmed the panel, icons, and dividers.

- Desktop hero redesign â€” UI change (desktop-only, mobile untouched):
  - Rebuilt the desktop block in `frontend/src/components/hero-section.tsx` to
    the supplied reference: a full-bleed warm cream (`#FFF6EC`) section with
    the copy on the left and the biryani image bleeding off the right edge.
    The image is `frontend/public/assets/steaming-biryani-feast.webp`, generated
    from `Steaming Biryani Feast on Rustic Table.png` (the original PNG is kept
    untouched), and is rendered with `object-cover`, `mix-blend-multiply` and a
    left-to-right cream gradient so its studio background blends in.
  - Headline is `Delicious Food,` / `Delivered Fast`, with the second line in
    the primary orange. The decorative swoosh is a single hand-drawn
    brand-orange (`#F97316`) stroke under `Deli` (the first four letters of
    `Delivered`) with a shallow arc.
  - Search keeps the previous fields and behavior in one white pill: search
    input + location button + `Find Food`. Submitting a query navigates to
    `/menus?search=â€¦`; an empty submit scrolls to `#restaurants`; the location
    button opens the existing pincode dialog, and its validation/persistence
    are unchanged.
  - Trust row uses `Zap` (Fast Delivery), `ShieldCheck` (Secure Payments) and
    `Smile` (Great Taste).
  - Added a shallow white SVG wave at the bottom (`h-7`) so the hero flows into
    the Categories section while the wooden table stays visible.
  - `frontend/src/components/navbar.tsx` is transparent only on `/` at the top
    of the page (`useLocation` + a passive scroll listener, `scrollY > 8`) so
    the hero cream/image continues behind the 64px sticky navbar. It becomes
    solid `bg-background` after scrolling and on every other route; the hero
    uses `md:-mt-16 md:pt-16` to extend behind the navbar.
  - Removed the old carousel, auto-advance interval, framer-motion variants and
    unused icons. The mobile hero block (`md:hidden`) is unchanged.
  - **Verification:** `pnpm exec tsc -b --noEmit`, targeted ESLint on
    `hero-section.tsx` and `navbar.tsx`, and `pnpm build` pass. Headless Edge
    screenshots at 1440px and 1920px were used during the iteration; final
    visual approval of the swoosh and bottom wave is pending.
  - **Note:** `frontend/index.html` still preloads the old thali hero image;
    left untouched as an optional cleanup.

- Validation-only CI :
  - Added `.github/workflows/ci.yml` with independent backend and frontend jobs.
    Backend: `pnpm install --frozen-lockfile`, `tsc --noEmit`,
    `test:typecheck`, `build`, `pnpm test`. Frontend:
    `pnpm install --frozen-lockfile`, `tsc -b --noEmit`, `lint`, `build`.
  - Node `24.22.3` and pnpm `10.33.2` match `backend/Dockerfile`; both lockfiles
    are used as the pnpm cache key.
  - The backend test job sets `MONGOMS_DOWNLOAD_DIR` and caches the pinned
    `mongodb-memory-server` binary (`MONGOMS_VERSION=8.2.6`) so only the first
    run downloads it. No real MongoDB/Cloudinary credentials are needed.
  - Triggers on pull requests, pushes to `main`, and manual dispatch; uses
    `contents: read`, a concurrency group that cancels superseded runs, and
    **no deployment jobs, secrets, or Render/Vercel hooks**.
  - **Verification:** the workflow YAML parses; the backend commands
    (`tsc --noEmit`, `test:typecheck`, `build`, `pnpm test` â€” 27 files, 193
    tests) and frontend commands (`tsc -b --noEmit`, `lint`, `build`) all pass
    locally.

- Menu catalog layout fix â€” pages now show 8 dishes instead of 6:
  - `frontend/src/components/menus-page.tsx` sets `PAGE_SIZE = 8`, matching
    the four-column desktop grid (two complete rows) so pages no longer end
    with an empty half-row. The 24-dish demo catalog now paginates as 3 pages.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit` and `pnpm run lint`
    pass; `GET /api/menus?limit=8` returns 8 items with `totalPages: 3`.

- Security fix â€” explicit development password-reset capability :
  - Added `ENABLE_DEV_PASSWORD_RESET` (default `false`) to `backend/.env.example`.
    Both reset endpoints return `503` unless it is exactly `true` **and**
    `NODE_ENV` is not `production`, so a copied production environment cannot
    re-enable the flow.
  - Enforced the capability in `auth.service.ts`: `requestPasswordReset` and
    `resetUserPassword` share `isDevPasswordResetEnabled()`, so no token can be
    generated, logged, stored, or consumed while it is off. The controller no
    longer branches on `NODE_ENV`; the service owns the `503`.
  - The token remains HTTP-response-free and is logged only when the
    capability is active outside tests. Existing tokens in the database stop
    working when the flag is turned off.
  - **Verification:** backend `pnpm exec tsc --noEmit`, `pnpm run build`,
    `pnpm run test:typecheck`, and `pnpm test` (27 files, 193 tests) pass.
    `tests/regression/dev-password-reset.test.ts` adds three tests: disabled by
    default with no stored token, disabled in production even with the flag set,
    and enabled outside production issuing a token that resets the password.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, `context/progress-tracker.md`, `README.md`, and
    `backend-routes.md`.

- Render deployment best-practice alignment:
  - `backend/src/server.ts` binds explicitly to `0.0.0.0`; Render does not
    support IPv6.
  - `backend/Dockerfile` pins `node:24.22.3-alpine`, adds Tini as PID 1, and
    removes the unused Node entrypoint script. Tini forwards `SIGTERM`, so the
    graceful-shutdown handler still runs.
  - `render.yaml` probes `/api/health/ready`, which checks MongoDB and the
    shutdown flag, matching Render's readiness guidance.
  - **Verification:** backend `pnpm run build` and `docker build` pass; the
    image is ~75.9 MB compressed. In the running container Tini is PID 1 with
    Node as its child, `/api/health/ready` and `/api/health` return 200, and
    `docker stop` delivered `SIGTERM`, logged `shutdown.started` â†’
    `shutdown.completed`, and exited 0.

- Deployment packaging â€” minimal backend image and Render/Vercel wiring:
  - Added `backend/Dockerfile`: a four-stage Node 24 Alpine build (`base` â†’
    `prod-deps` â†’ `build` â†’ `runtime`). The runtime image contains only
    `dist/`, production `node_modules`, and `package.json` (required for
    `"type": "module"`), runs as the unprivileged `node` user (uid 1000), and
    removes `npm`/`npx`/`corepack`/Yarn. Production dependencies are installed
    in their own stage, and pnpm's store is a BuildKit cache mount rather than
    an image layer. `sharp` resolves its `linuxmusl-x64` prebuild from the
    existing lockfile, so no extra OS packages are installed. `PNPM_VERSION` is
    redeclared inside the `base` stage because ARGs declared before the first
    `FROM` are not visible to `RUN`.
  - Added `backend/.dockerignore` so `node_modules`, `dist`, tests, logs, and
    `.env*` files never enter the build context; the context is `backend/`.
  - Updated `render.yaml` to `runtime: docker` with
    `rootDir: backend`/`dockerfilePath: ./Dockerfile`, removed the native
    build/start commands, and kept `/api/health` plus a 30-second graceful
    shutdown window.
  - `frontend/vercel.mjs` now pins `framework: 'vite'`,
    `buildCommand: 'pnpm build'`, and `outputDirectory: 'dist'` alongside the
    existing `/api/*` proxy and SPA route.
  - Added the `seed:demo:prod` script (`node dist/scripts/seed-demo.js`) so the
    compiled seed can run without dev dependencies; `seed:demo` (tsx) remains
    dev-only.
  - Set `dotenv.config({ quiet: true })` in the five runtime/script entry points
    so dotenv's v17 startup banner no longer writes a non-JSON line into the
    Render log stream.
  - **Verification:** backend `pnpm run build` and frontend `pnpm run build`
    pass. A clean production-only `pnpm install --prod --frozen-lockfile
--ignore-scripts` in a temporary directory resolved 130 packages (41.5 MB
    `node_modules` on Windows) with the platform-specific sharp optional
    dependency; importing `dist/app.js` with only that prod dependency tree
    started the app, and a `sharp` PNG round-trip succeeded. `docker build
--progress=plain -t flavorswift-api:test ./backend` succeeds on
    `linux/amd64` with pnpm 10.33.2, producing a Node 24.22.3 image of about
    76 MB compressed (~314 MB unpacked; `node_modules` â‰ˆ54 MB, `dist/` <1 MB).
    Inside the built image, `sharp` completed a PNG round-trip, `createApp()`
    loaded `dist/app.js` with `NODE_ENV=production`, CORS read `FRONTEND_URL`,
    missing-env startup exited with the expected validation message (no dotenv
    banner), and `docker build` exited 0. The README container-run command was
    then corrected after a live test: `--env-file backend/.env` alone failed
    because production mode requires `FRONTEND_URL`, container `127.0.0.1` is
    not the host, and the local `PORT=5000` did not match `-p 3000:3000`. A
    gitignored `backend/.env.docker` (`NODE_ENV=development`, `PORT=3000`,
    `MongoDB_URL=host.docker.internal`) now supports running the image with
    only `--env-file backend/.env.docker`; `/api/health` returned 200 with
    `database: connected`.

- Backend/frontend low-severity hardening â€”:
  - Added `backend/src/utils/logger.ts`: a zero-dependency JSON-lines logger with
    `debug`/`info`/`warn`/`error` levels, ISO timestamps, cycle/depth-safe
    serialisation, and sensitive-key redaction (`password`, `secret`, `token`,
    `cookie`, `authorization`, API keys, JWT, signature, credential). `LOG_LEVEL`
    selects the threshold; tests are silent by default; production defaults to
    `info`, development to `debug`.
  - Added `backend/src/middleware/requestLogger.middleware.ts`: one
    `request.completed` line per response with the request id, method,
    query-free path, status, duration, client IP, and authenticated user id.
    Health probes log at `debug`; 4xx at `warn`; 5xx at `error`. Removed
    `morgan` and `@types/morgan`.
  - Replaced runtime `console.*` calls in `config/db.ts`, `error.middleware.ts`,
    `utils/cloudinary.ts`, `services/order-notification.service.ts`,
    `utils/transactions.ts`, `services/audit.service.ts`,
    `services/auth.service.ts`, `services/payment.service.ts`, and
    `utils/gracefulShutdown.ts` with the structured logger. CLI-only output
    (seed script, route table) intentionally stays on `console.*`.
  - Gated the API route table behind `DEBUG_ROUTES=true`; a normal boot logs only
    `server.started`.
  - Added `backend/src/utils/cors.ts`: `FRONTEND_URL` is parsed as a
    comma-separated list, normalised to `scheme://host[:port]`, and invalid
    entries are warned about and ignored. Production has no localhost fallback
    and fails closed. `CORS_ORIGIN_PATTERNS` optionally allows anchored
    preview-domain patterns. Options now set explicit methods, allowed/exposed
    headers, `maxAge: 600`, and `credentials: true`; rejected origins are
    warned. The effective allowlist is logged once at startup.
  - Extended `utils/envValidator.ts`: production requires at least one bare
    HTTPS `FRONTEND_URL` origin (no path/query/credentials), validates
    `CORS_ORIGIN_PATTERNS` as compilable regexes, and keeps the existing
    `TRUST_PROXY` check.
  - Rewrote `backend/.env.example` by concern with defaults and production
    guidance, including runtime logging, CORS/patterns, `TRUST_PROXY`, JWT and
    audit retention, pricing, all `DEMO_MAX_*` caps, `DEMO_ADMIN_PASSWORD`,
    demo-payment flags, and `PORT=3000`.
  - Frontend: aligned the `apiClient` development fallback to
    `http://localhost:3000/api`; replaced the wrong-role full-page `<a>` with a
    router `<Link to="/">`; read the payment banner from `useSearchParams`
    instead of `window.location`; deduped in-flight payment lookups in
    `useCheckout` with a per-payment controller/promise map, response-state
    dedupe, and abort-on-unmount, adding an optional `AbortSignal` to
    `paymentApi.getPayment`; deleted unused `frontend/src/App.css`.
  - Documented in `README.md` that `VITE_API_URL` is a request-time proxy
    target, that the browser always calls `/api` same-origin (keeping the
    `SameSite=Strict` cookie first-party), and that local ports are backend
    `3000` / Vite `5173`.
  - Added `tests/regression/cors-policy.test.ts` (5 tests) and
    `tests/regression/logger.test.ts` (3 tests) covering the allowlist,
    origin normalisation, fail-closed production behaviour, preview patterns,
    JSON output, redaction, stream routing, and circular context.
  - **Verification:** backend `pnpm exec tsc --noEmit`, `pnpm run build`,
    `pnpm test` (190 tests across 26 files), and `pnpm run test:typecheck` pass;
    frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `context/frontend-architecture.md`.

- Frontend UX fix â€” admin list hooks no longer duplicate loads or toast on
  every failure:
  - Added `hooks/useAdminQuery.ts`, one shared request lifecycle for
    `useAdminOrders`, `useAdminRestaurants`, `useAdminUsers`, and
    `useAdminRestaurantOptions`. Initial loads, retries, and silent refreshes
    now go through one effect-owned loader; retry/refresh only bump a reload
    token.
  - Every request has a monotonic id and its own `AbortController`. Changing
    filters cancels the previous request and clears stale rows, and late
    responses are ignored, so rapid filter changes cannot race.
  - Removed load-path toasts from all four hooks; only mutation outcomes toast.
    Load errors render through `AdminErrorState` plus the new compact
    `AdminInlineError` for refresh failures with existing rows. The
    restaurant-options failure in `OrderManagement` shows an inline retry.
  - `getAdminOrders`, `getAdminRestaurants`, and `getAdminUsers` now accept an
    optional `signal` and pass it to `apiClient`.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass. Permanent race/toast tests remain blocked on the
    frontend test runner .
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Frontend UX fix â€” restaurant order polling no longer toasts on every
  failure:
  - `hooks/useRestaurantOrders.ts` now tags each load as `initial`, `manual`, or
    `poll`. Only initial loads and explicit refreshes toast; background poll
    failures are logged with `console.warn` and reported through the inline
    banner, so a backend outage no longer produces a toast every 30 seconds.
  - Consecutive failures drive exponential backoff (normal interval, then `2Ã—`,
    `4Ã—`, â€¦ capped at 5 minutes). Automatic polling stops after 5 consecutive
    failures until a manual retry resets the counter; a successful load from any
    source also resets it.
  - The hook exposes `pollError`, `isReconnecting`, `isPollingPaused`, and a
    silent `retryPolling`. Added `components/restaurant/OrdersSyncBanner.tsx`
    (`role="status"`, themed, "Reconnectingâ€¦" / "Live updates paused" with
    Retry now) and rendered it above the live order board in `LiveOrders.tsx`.
    Hooks with `polling: false` (dashboard/history) never show the banner.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass. Permanent backoff tests remain blocked on the
    frontend test runner .
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Frontend resilience fix â€” render failures no longer blank the app:
  - Added `components/AppErrorBoundary.tsx` (class boundary with
    `getDerivedStateFromError`/`componentDidCatch`, reset support, optional
    custom fallback) and `components/ErrorFallback.tsx` (Try again / Reload page
    / Go home, `role="alert"`, development-only error details).
  - `App.tsx` wraps the provider tree in a top-level boundary scoped
    `app-root`, so a provider crash still renders recovery UI. `routes/index.tsx`
    wraps the root `ScrollRestoration`/`<Outlet />` in `RouteErrorBoundary`, and
    `SiteLayout`, `AdminDashboard`, and `RestaurantDashboard` wrap their own
    `<Outlet />` so a page crash leaves the navbar/sidebar usable.
  - `RouteErrorBoundary` reports the current pathname as the scope, passes the
    signed-in user id, resets on pathname changes, and navigates home through the
    router.
  - Added `utils/error-reporting.ts` as the single PII-free reporting seam for a
    future Sentry adapter. Reports include route, scope, user id, component
    stack, and error fields only; never form values, emails, cookies, tokens, or
    request bodies.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass. A permanent "throwing child renders the fallback"
    test remains blocked on the missing frontend runner.
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Frontend performance fix â€” routes and pages are code-split:
  - Added `routes/lazy-routes.ts` with component-only `React.lazy` declarations
    for every page/dashboard, including named-export adapters for
    `UserDashboard`, the eleven `InfoPages` screens, and the admin/restaurant
    dashboard children. Keeping them there satisfies the react-refresh rule.
  - `routes/index.tsx` keeps only `Home`, `SiteLayout`, `ProtectedRoute`, and
    `RouteFallback` eager, so the landing route still paints from the initial
    entry chunk. One root `<Suspense fallback={<RouteFallback />}>` covers the
    site layout and both dashboards; `RouteFallback` is an accessible spinner.
  - Shared UI/context/hook modules stay in common chunks. `recharts` moved into
    a lazy chart chunk loaded only by dashboard/analytics views. Route paths,
    guards, layouts, and redirects are unchanged.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass. The build emits per-page chunks and `dist/index.html`
    preloads only the entry plus shared `utils`, `apiClient`, and `query-params`
    chunks. The main entry remains large because it includes React, the router,
    and `framer-motion` used by the landing page; a manual vendor split is an
    optional follow-up. Chunk loading has no permanent frontend test because the
    frontend still has no test runner.
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Frontend auth fix â€” the session probe no longer signs users out on
  transient errors:
  - `AuthContext.checkSession` clears the user only on `401` (or a successful
    `null`). Network failures, timeouts, `5xx`, and unknown errors keep the last
    known user, so a Render cold start or proxy error cannot redirect a valid
    session to login or switch the cart to guest mode.
  - Transient failures retry once after a 1-second backoff. `authApi.getMe` uses
    a 20-second probe timeout so the retry fits before the general 30-second
    default.
  - `AuthContextType` now exposes `sessionError`. A persistent, accessible
    `SessionStatusBanner` (fixed bottom, `role="status"`, theme tokens) appears
    with a Retry button while the probe is unresolved.
  - `ProtectedRoute` shows a "We can't verify your session" panel with Try again
    and Go Home instead of redirecting when no user is known; `allowGuests`
    routes such as `/cart` remain usable.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass.
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Restaurant onboarding fix â€” registration is one atomic backend request:
  - Added `POST /api/auth/register-restaurant` (`restaurantOwnerRegistrationSchema`,
    `authIpRateLimiter`) and `registerRestaurantOwner`. The owner and restaurant
    are created inside `withDemoCapLock('restaurants', ...)`: one transaction on a
    replica set, and a compensating owner delete when the standalone/dev MongoDB
    path fails after the owner insert. The restaurant stays unapproved and the
    route never sets a cookie.
  - `insertRestaurantWithinCap` was extracted from `createRestaurant` so the
    atomic path shares the cap check and restaurant validation.
  - Resume support: retrying with an existing `restaurantOwner` email, the
    correct password and no restaurant creates the missing restaurant and returns
    `resumed: true`. An owner with a restaurant gets a specific `409`; wrong
    passwords and other duplicate emails get the generic duplicate-email `409`.
  - The frontend `AuthContext.registerRestaurant` now calls the single endpoint
    (the register â†’ login â†’ create â†’ logout chain is removed) and still redirects
    to `/restaurant/login`; `RestaurantRegisterForm` now sends the required
    `state` and `cuisines` payload fields.
  - **Verification:** backend `pnpm test` â†’ 24 files, 182 tests passed;
    `pnpm exec tsc --noEmit` and `pnpm run test:typecheck` pass. Frontend
    `pnpm exec tsc -b --noEmit` and `pnpm run lint` pass.
    `restaurant-onboarding.test.ts` adds eight tests covering atomic creation,
    no cookie, duplicate/weak/invalid input rejection, unapproved visibility,
    resume, the owner-with-restaurant `409`, the generic duplicate `409`, and
    owner rollback after a forced restaurant-insert failure.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/frontend-architecture.md`, `context/progress-tracker.md`, and
    `backend-routes.md`.

- Frontend API fix â€” `apiClient` preserves the real HTTP status and
  classifies failures:
  - Reads `response.text()` before `JSON.parse`, so proxy HTML/`502`/`413`
    bodies no longer collapse to a generic `500`. Non-JSON error responses keep
    the real status and a collapsed 160-character snippet; JSON envelopes keep
    the existing `message`/`errors` extraction.
  - `ApiError` now exposes `kind` (`http`/`network`/`timeout`/`parse`) and
    `requestId`; network and timeout failures use status `0`, leaving
    `401`/`403`/`404`/`409` checks intact. Empty successful bodies return `{}`
    like `204`.
  - Every request sends `X-Request-Id` (reusing a caller-supplied header) and
    gets a 30-second `AbortController` timeout, configurable with the new
    `ApiRequestOptions.timeoutMs`; caller signals are still honoured and
    caller aborts are re-thrown unchanged.
  - **Verification:** frontend `pnpm exec tsc -b --noEmit`, `pnpm run lint`, and
    `pnpm run build` pass. A one-off Vite SSR smoke check exercised 12 branches
    against the real module (JSON success/error, HTML `502`, plain `503`,
    non-JSON `200`, validation `errors[]`, network, timeout, caller abort,
    `204`/empty `200`, request-id generation/reuse, `FormData` headers).
  - Updated `current-issues.md`, `context/frontend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Payments fix â€” standalone payment finalisation is resumable and
  reconciled:
  - Added `Payment.finalizationState` (`NONE | APPLYING | COMPLETE`) with a
    partial index for `APPLYING`. The standalone-MongoDB fallback now claims the
    terminal status plus `APPLYING` in one atomic write, applies the order/cart
    writes idempotently (`created â†’ placed|cancelled`, cart cleared only on
    success), and marks `COMPLETE` last. A crash leaves a resumable claim
    instead of a terminal payment with stale orders.
  - `reconcilePaymentFinalization(paymentId)` finishes one interrupted payment;
    `reconcilePaymentFinalizations()` scans up to 100 at startup before the
    server listens and logs individual failures. `getCustomerPayment` and a
    replayed `finalizePayment` also reconcile lazily. The transaction path
    commits `COMPLETE` atomically, and the production replica-set guard is
    unchanged.
  - `cancelCustomerOrder` uses the same marker for its fallback. An interrupted
    `CANCELLED` claim is finished by reconciliation, while an error before the
    order writes complete restores the orders this request cancelled and
    releases the claim back to `PENDING`.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm run test:typecheck` pass. `pnpm test` â†’ 23 files, 174 tests passed.
    `payment-finalization-recovery.test.ts` adds eleven tests: transactional and
    standalone `SUCCESS`/`FAILED` mark `COMPLETE`; a simulated fallback write
    failure leaves the claim `APPLYING` and reconciliation finishes it;
    interrupted `SUCCESS`/`FAILED`/`CANCELLED` claims are repaired idempotently;
    the startup scan repairs every interrupted payment and ignores completed
    ones; replay and polling repair an interrupted claim; and cancellation marks
    `COMPLETE` and finishes an interrupted `CANCELLED` claim.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, `context/features/28-cart-checkout-payment.md`,
    and `context/progress-tracker.md`.

- Checkout fix â€” the catalog is revalidated inside the checkout
  transaction:
  - `placeOrderFromCart` still performs the initial availability/visibility
    pre-check, but now re-reads the referenced menu items and restaurants inside
    the transaction immediately before the order inserts. `loadCheckoutCatalog`
    is shared by both reads and `assertCheckoutCatalogUnchanged` revalidates
    `isApproved`, `isActive`, `isAvailable`, `isDeleted`, item price and
    delivery fee.
  - Any drift aborts with `409` before an order or payment is written:
    unavailable items reuse the existing message, price drift returns
    `Prices changed while checking outâ€¦`, and delivery-fee drift returns
    `Delivery fees changed while checking outâ€¦`. The pre-check remains a fast
    fail; the standalone-MongoDB fallback performs the same re-read.
  - The two transaction reads are sequential. Running them concurrently on one
    session makes both send `startTransaction` for the same transaction number,
    which MongoDB rejects.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm run test:typecheck` pass. `pnpm test` â†’ 22 files, 163 tests passed.
    `checkout-revalidation.test.ts` adds five tests: unchanged checkout still
    creates the order, and an item made unavailable, an item repriced, a
    restaurant deactivated, or a delivery fee changed between the pre-check and
    the transaction each return `409` with zero orders and zero payments.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/features/28-cart-checkout-payment.md`, `context/code-standards.md`,
    `backend-routes.md`, and `context/progress-tracker.md`.

- Demo-limits fix â€” caps are enforced atomically under concurrency:
  - Added `backend/src/models/DemoLock.ts` and
    `backend/src/utils/demo-cap-lock.ts#withDemoCapLock(key, work)`. On a
    replica set the count re-check and insert run inside a transaction that
    increments a per-scope lock document first, so concurrent cap operations
    conflict and the driver's `withTransaction` retries against committed data.
    The count is always recomputed, so soft deletes/reactivations cannot drift
    it.
  - `createRestaurant`, `createCategory`, `createMenuItem`, and `createUser`
    now run through the lock; the category path also serialises its
    duplicate-name lookup and reactivation. Standalone dev MongoDB falls back
    to an in-process keyed mutex; production refuses the fallback without a
    replica set.
  - Checkout now reserves a slot per order it will insert
    (`orderCount + groups.size - 1`), and the checkout catch treats transient
    write conflicts like pending-payment conflicts so concurrent checkouts
    resume the winner's payment instead of adding orders.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm run test:typecheck` pass. `pnpm test` â†’ 21 files, 158 tests passed.
    `demo-caps-concurrency.test.ts` adds seven tests: concurrent creates for
    categories, menu items, restaurants, and customer accounts never exceed
    their caps; a multi-restaurant checkout that would exceed the order cap is
    rejected; one below the cap inserts every order; and two concurrent
    checkouts produce one order plus one resumed payment.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Demo-limits fix â€” order cap is explicitly a lifetime cap:
  - `placeOrderFromCart` in `backend/src/services/order.service.ts` keeps
    counting every order for the customer, including `cancelled` and
    `rejected`, and now documents that this is intentional so cancelling
    cannot bypass the demo cap.
  - `orderLimitMessage()` in `backend/src/utils/demo-limits.ts` now says
    `... (cancelled orders count toward the limit).` so the `409` at checkout
    explains why a customer with only cancelled orders is still blocked.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm run test:typecheck` pass. `pnpm test` â†’ 20 files, 151 tests passed.
    `order-cap.test.ts` adds three tests: cancelled/rejected/delivered orders
    reach the cap and return the labelled `409`, checkout still succeeds below
    the cap with cancelled orders, and the cap is scoped per customer.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `context/progress-tracker.md`.

- Media fix â€” menu image cleanup runs after the database write:
  - `updateMenuItem` in `backend/src/services/menu.service.ts` now persists the
    new state with `findByIdAndUpdate` first, verifies the write returned a
    document, and only then deletes the previous asset. A failed or unmatched
    write leaves the existing image intact.
  - `deleteMenuItem` captures the old URL, performs the soft delete
    (`isDeleted`, `isAvailable: false`, `image: null`) first, verifies the
    write, and only then deletes the asset. A failed write leaves the item
    active with its image.
  - `deleteImage` stays best-effort (logs and never throws), so a Cloudinary
    outage cannot fail an already-committed database change.
  - **Verification:** backend `pnpm exec tsc --noEmit` and
    `pnpm run test:typecheck` pass. `pnpm test` â†’ 19 files, 148 tests passed.
    `menu-image-cleanup.test.ts` adds four tests with Cloudinary mocked:
    commit-before-delete on update, no deletion on a failed update,
    soft-delete-before-asset-delete, and no deletion on a failed soft-delete
    write.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `context/progress-tracker.md`.

- API-scale fix â€” scoped and capped cuisine facets:
  - `getDiscoverRestaurants` in `backend/src/services/restaurant.service.ts`
    now builds a `facetMatch` from every active filter except `cuisine`, so
    pincode/search/rating/fee/time narrow the facet while the cuisine
    selection itself is excluded (multi-select never collapses to the chosen
    value).
  - Cuisine values are trimmed and grouped case-insensitively, so
    `'  Pizza  '`, `'PIZZA'` and `'Pizza'` produce one facet entry.
  - The distinct list is ranked by restaurant count (then name), capped at
    `CUISINE_FACET_LIMIT = 50` (`backend/src/utils/catalog.ts`), and returned
    alphabetically. The public response shape is unchanged.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. `pnpm test` â†’
    18 files, 144 tests passed. `catalog-pagination.test.ts` adds three tests
    (pincode-scoped facets, trim/case de-duplication, 50-value cap); the
    existing cuisine-only facet test still passes.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/features/27-public-catalog.md`, `backend-routes.md`, and
    `context/progress-tracker.md`.

- Security fix â€” per-account failed-login lockout:
  - Added `backend/src/models/LoginAttempt.ts`: a TTL-cleaned counter keyed by
    normalised email (`failedAttempts`, `lastFailedAt`, `lockedUntil`,
    `expiresAt`).
  - `loginUser()` checks the lock before the user lookup, records failures
    atomically (`$inc`), and locks for 15 minutes after 5 consecutive failures.
    Further failures escalate exponentially (30 min at 10, 60 min at 15, â€¦
    capped at 24 h). A successful login deletes the counter; failures older than
    15 minutes are forgotten.
  - Unknown addresses are tracked exactly like real ones, so the generic `429`
    (`Too many failed login attempts. Please try again later.`) is identical for
    registered and unregistered emails and cannot be used for enumeration.
  - When a real account first locks, the owner receives one in-app `warning`
    notification; attempts during the lock do not stack more. CAPTCHA remains
    deferred (no provider/frontend challenge in the demo).
  - **Verification:** `backend/tests/regression/login-lockout.test.ts` (7 tests)
    covers the threshold lock, unknown-email parity, reset on success, lock
    expiry, the owner notification, the failure window, and the backoff curve.
    Backend 141 tests across 18 files; backend/frontend typecheck and frontend
    lint pass.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Security fix â€” paginated list endpoints:
  - Added `backend/src/utils/pagination.ts` with shared
    `DEFAULT_PAGE_SIZE = 20`, `MAX_PAGE_SIZE = 100`, and `paginationMeta()`.
  - `GET /api/notifications?page&limit` (max 50) returns
    `{ notifications, total, page, limit, totalPages }`, sorted by
    `createdAt`/`_id`; the notifications tab adds a "Load more" button.
  - `GET /api/users?page&limit&search&role&isActive` (max 100) moves admin
    search/filtering server-side and returns `{ users, ...meta }`; the users
    table debounces search and uses server pagination.
  - `GET /api/restaurant/orders?page&limit&group&status&search` (max 50)
    returns `{ orders, ...meta }`, scopes `live`/`history` status groups,
    searches by order id or customer, and always excludes unpaid orders.
    Live Orders requests `group=live&limit=50`; Order History uses server-side
    status/search/page/pageSize with a bounded CSV export; the dashboard uses
    the latest 100 orders plus `earnings.orderCount`.
  - Added compound indexes on `Notification`, `User`, and `Order`.
  - **Verification:** `backend/tests/regression/pagination.test.ts` (14 tests)
    covers pages, stable ordering, filters, unpaid exclusion, and `400` for
    invalid/oversized query params. Backend 134 tests across 17 files; backend
    and frontend typecheck plus frontend lint pass.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Security fix â€” non-enumerating password reset:
  - `POST /api/auth/forgot-password` now always returns `200` with the same
    generic message (`If an account exists with that email, a password reset
link has been sent.`) for registered and unregistered emails; the response
    never contains the reset token.
  - `requestPasswordReset()` returns `null` for an unknown account and only
    generates/stores a one-hour token when the account exists. Outside tests
    the token is written to the server log so the developer flow still works
    without email delivery.
  - Added `forgotPasswordEmailRateLimiter` (10 requests / 15 min per normalised
    email) after the existing per-IP limiter; every request counts because the
    endpoint always answers `200`.
  - **Verification:** `auth-sessions.test.ts` adds 3 tests (identical generic
    response for known/unknown, token stored only for existing accounts,
    per-email limit across IPs) and the reset-flow test now obtains the token
    from the service. Backend 120 tests across 16 files; backend typechecks and
    frontend lint pass.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Security fix â€” content-based upload validation:
  - Added `backend/src/utils/image-validation.ts`: `normalizeImage()` decodes
    the upload with `sharp`, derives the real format from the bytes, allows
    JPEG/PNG/WebP/GIF only (SVG rejected), caps decoded pixels at 25MP
    (including GIF frames), and re-encodes every accepted image to strip
    EXIF/metadata and polyglot payloads (JPEG is auto-oriented first).
  - `POST /api/users/profile-image` now runs `validateImageUpload` after
    multer; the declared-MIME check is only a pre-filter. Cloudinary uploads
    set `resource_type: 'image'`, restrict `allowed_formats`, and keep random
    public IDs.
  - The frontend `accept` list and client-side type check match the allowlist.
  - **Verification:** `uploads.test.ts` â†’ 13 tests (renamed HTML, SVG declared
    and disguised, truncated PNG, MIME mismatch, 25MP cap, JPEG/WebP/GIF
    re-encoding, replacement cleanup). Backend 120 tests across 16 files;
    backend/frontend typecheck and frontend lint pass.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/code-standards.md`, and `context/progress-tracker.md`.

- Quality fix â€” backend test harness and regression tier:
  - Extracted the Express app into `backend/src/app.ts` (`createApp()`);
    `backend/src/server.ts` now imports it, so tests exercise the real
    middleware/route stack without `listen()` or `connectDB()`.
  - Added Vitest 5 + Supertest 7 + `mongodb-memory-server` 11. Global setup
    starts one temporary replica set (needed for checkout/payment
    transactions) using the locally installed `mongod`
    (`MONGOMS_SYSTEM_BINARY`, or `where`/`which mongod`), and only downloads a
    binary when none is found.
  - `backend/tests/setup/env.ts` pins the test environment before modules load;
    `backend/tests/setup/db.ts` connects Mongoose, creates indexes, and wipes
    collections between tests; `backend/tests/helpers/*` provide factories and
    cookie-auth helpers.
  - 141 regression tests across 18 files protect the shipped fixes and the core
    flows: rate limits, cancel-vs-finalize race, headers and
    JSON 404, catalog visibility, atomic order transitions,
    session revocation, per-account login lockout,
    non-enumerating forgot-password, atomic reset-token claim, search
    caps, `auth-sessions.test.ts`
    (registration rules, login success/failure and generic errors, deactivated
    accounts, `/auth/me` probes, role guards and owner scoping,
    current-password enforcement, non-enumerating forgot-password, HTTP
    password-reset flow),
    `pricing.test.ts` (tax/fee/rounding unit tests), `checkout-pricing.test.ts`
    (server-authoritative pricing, multi-restaurant split, pending-payment
    resume, availability/address validation, cart locking),
    `payments-mock.test.ts` (demo-confirm flag gate, ownership, MOCK-only,
    SUCCESS/FAILED outcomes, webhook secret and idempotency),
    `catalog-pagination.test.ts` (pagination, four sort orders, facets,
    filters, escaped search, invalid queries), `admin-audit.test.ts`
    (moderation visibility + audit rows, password-gated user actions, self
    guards, user projections, audit feed, stats), `uploads.test.ts`
    (Cloudinary mocked; content validation, MIME/size gates and avatar
    replacement), `payload-limits.test.ts` (100kb parser caps and malformed
    JSON), `pagination.test.ts` ( list pagination, server-side filters,
    stable ordering, and invalid-query `400`s), `login-lockout.test.ts`
    ( threshold lock, unknown-email parity, reset/expiry, notification, and
    exponential backoff), `menu-image-cleanup.test.ts` (
    commit-before-delete ordering for menu updates and deletes),
    `order-cap.test.ts` (lifetime order cap counts cancelled orders), and
    `demo-caps-concurrency.test.ts` ( concurrent capped creates,
    multi-restaurant order accounting, and concurrent checkout serialisation).
  - Added `test`, `test:watch`, and `test:typecheck` scripts plus
    `backend/tsconfig.test.json`. Tests live outside `src/`, so the production
    build is unaffected; `morgan` is skipped when `NODE_ENV=test`.
  - **Verification:** `pnpm test` â†’ 21 files, 158 tests passed (~37s) against a
    temporary replica set using the installed MongoDB 8.0 binary;
    `pnpm exec tsc --noEmit` and `pnpm run test:typecheck` pass.
  - **Still open:** order read/cancel ownership, frontend Vitest + React
    Testing Library, Playwright e2e, and CI .
  - Updated `current-issues.md`, `context/code-standards.md`, and
    `context/progress-tracker.md`.

- Production-readiness fix â€” bounded public search:
  - `searchRestaurantsAndItems` in `backend/src/services/restaurant.service.ts`
    now hard-caps results at 10 restaurants and 20 menu items
    (`SEARCH_RESTAURANT_LIMIT`/`SEARCH_MENU_ITEM_LIMIT` in
    `backend/src/utils/catalog.ts`), so a broad query such as `q=a` can no
    longer return the whole catalog.
  - Restaurants use one `$facet` aggregation (`data` sorted by rating then `_id`
    with `$limit` and a public-field `$project`; `total` via `$count`).
  - Menu items now match the query independently of the restaurant filters and
    are joined to their owning restaurant with `$lookup`; the join is filtered
    on `isApproved`/`isActive` before the capped `$facet`, so items from
    non-public restaurants still never appear.
  - The response adds `totalRestaurants`, `totalMenuItems`, `limits`, and
    `hasMore`; the frontend `CatalogSearchResponse` type was extended.
  - **Verification:** backend `pnpm exec tsc --noEmit` and frontend
    `pnpm exec tsc -b --noEmit` pass. A live service-level smoke test against
    the development database (3 public restaurants, 24 public menu items)
    confirmed `q=a` returns 3 restaurants / 20 items with `totalMenuItems: 24`
    and `hasMore.menuItems: true`, `q=pizza` returns the matching restaurant
    plus 2 pizza items with restaurant metadata, and a no-match query returns
    empty arrays. No `ownerId`/`isDeleted` fields leaked and every returned item
    belonged to an approved + active restaurant. Regression coverage:
    `backend/tests/regression/search-caps.test.ts`.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `backend-routes.md`, and `context/progress-tracker.md`.

- Production-readiness fix â€” atomic password-reset token claim:
  - `resetUserPassword` in `backend/src/services/auth.service.ts` now performs
    the token claim and the password write in one atomic `findOneAndUpdate`:
    the token hash and future expiry are part of the filter, `$set` writes the
    new bcrypt hash, `$unset` clears `resetPasswordToken`/`resetPasswordExpires`,
    and `$inc` advances `tokenVersion` to revoke existing sessions.
  - bcrypt hashing happens before the claim, so a hashing failure leaves the
    token valid; a no-match result returns the same `400 Token is invalid or has
expired` as an unknown token, so concurrency losers and token reuse are
    indistinguishable from an invalid token.
  - Behaviour for callers is unchanged (same success payload, same `400`
    message, same session revocation).
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live test
    against the development database created a temporary user, requested a reset
    token, and ran two `resetUserPassword` calls concurrently: exactly one
    succeeded and one returned `400`. The new password was stored, the old one
    was rejected, both reset fields were removed, `tokenVersion` became `1`, and
    token reuse, an unknown token, and an expired token each returned `400`
    without changing the password. Regression coverage: `backend/tests/regression/reset-token.test.ts`.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `context/progress-tracker.md`.

- Production-readiness fix â€” cookie-only session authentication:
  - Removed the `Authorization: Bearer <jwt>` fallback from both
    `authenticate` and `optionalAuthenticate` in
    `backend/src/middleware/auth.middleware.ts`. The session JWT is now read
    only from the HTTP-only `token` cookie.
  - Deleted the dead commented-out token logging that lived beside the branch.
  - Middleware doc comments now state that auth is cookie-only by design, so a
    future native/mobile client gets a separate versioned token flow instead of
    re-adding a header fallback.
  - Signature verification, the `isActive` check, `tokenVersion` comparison,
    `req.user`, and `authorize(...)` are unchanged.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A direct
    middleware smoke test confirmed a bearer-only request is rejected `401` by
    `authenticate` and treated as a guest by `optionalAuthenticate`, while a
    malformed cookie still returns `401` and no token returns `401`/guest.
    Regression coverage: `backend/tests/regression/session-revocation.test.ts`.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `context/progress-tracker.md`.

- Production-readiness fix â€” admin privilege re-authentication:
  - Added `PUT /api/admin/users/:id/role` (`{ role, currentPassword }`). The
    acting admin's own password is bcrypt-verified before the role changes, so a
    stolen session cookie alone can no longer mint another admin.
  - Removed `role` from the generic user-update schema and from the `updateUser`
    service whitelist. `PUT /users/:id` now rejects `role` with `400` and accepts
    only `name`, `phone`, `isActive`, and `currentPassword`.
  - Any `isActive` change requires `currentPassword`; deactivation also evicts
    every session of the target via `tokenVersion`.
  - Blocked self-deletion and required `currentPassword` to delete another admin,
    because soft delete was otherwise an unguarded path to the same outcome.
  - Added `assertNotLastActiveAdmin`: a demotion or deactivation that would leave
    zero active admins returns `409`. Self-changes are blocked first, so this is
    a structural invariant made explicit.
  - Added the `user.role` audit action (success and failure entries) and included
    it in the `/admin/audit-logs` action filter.
  - Admin UI: `UserEditDialog` requires the acting admin's password at the
    confirmation step for role and status changes and calls the dedicated role
    endpoint; `useAdminUsers` exposes `updateUserRole`; `admin.api.ts` adds
    `updateAdminUserRole`.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes; frontend
    `pnpm exec tsc -b --noEmit` and `pnpm run lint` pass. Live HTTP smoke tests
    confirmed: `role` on `PUT /users/:id` â†’ `400`; role change with no/wrong
    password â†’ `400`; with the correct password â†’ `200`; self role change â†’
    `400`; `isActive` change with no password â†’ `400` and with the password â†’
    `200` (deactivate and reactivate); deleting another admin without a password
    â†’ `400`, with the password â†’ `200`; self-deletion â†’ `400`; deleting a
    customer still works without a password; audit entries record success with
    `changedFields: ['role']` and failures with their reasons. Temporary users
    and audit rows were removed.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/progress-tracker.md`, and `backend-routes.md`.

- Production-readiness fixes â€” auth/session revocation
  and cookie lifetime:
  - Added `User.tokenVersion` (`select: false`, default `0`). Every JWT now
    carries the value, and `authenticate`/`optionalAuthenticate` compare it with
    the database user. Tokens without the claim are treated as version `0` for
    backward compatibility.
  - Added `utils/authCookie.ts` as the single source of truth for the `token`
    cookie: `httpOnly`, `secure` in production, `SameSite=Strict`, `Path=/`.
    `setAuthCookie` uses the signed JWT's `exp` claim as an absolute `expires`
    date, and `clearAuthCookie` mirrors the same attributes. This fixes and
    keeps the cookie and JWT lifetimes aligned for any `JWT_EXPIRES_IN` value
    .
  - `revokeUserSessions` increments `tokenVersion`. Logout, authenticated
    password change, password reset, and admin deactivation/delete all revoke
    existing tokens. Because the counter is account-wide, logout and password
    changes sign the account out on every device (documented behavior).
  - A password change reissues a fresh token/cookie for the current device, so
    the user who changed the password stays signed in while other sessions are
    invalidated. `POST /auth/logout` now uses `optionalAuthenticate`, so an
    expired token can still clear the cookie.
  - Documented `JWT_EXPIRES_IN` (default `7d`) in `backend/.env.example`.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. Live HTTP smoke
    tests confirmed: with `JWT_EXPIRES_IN=1h`, `JWT_EXPIRES_IN=3600`, and with
    the default, the cookie `Expires` matched the JWT `exp` within 2 seconds;
    the clear cookie carried `HttpOnly`, `SameSite=Strict`, `Path=/`, and a past
    expiry; logout revoked every session for the account; a password change
    revoked the old token and the reissued cookie remained valid; password reset
    and admin deactivation invalidated existing tokens; a guest logout still
    cleared the cookie. Regression coverage:
    `backend/tests/regression/session-revocation.test.ts`.
  - Updated `current-issues.md`, `context/backend-architecture.md`,
    `context/progress-tracker.md`, and `backend-routes.md`.

- Production-readiness fix â€” public category authorization:
  - Added `getPublicCategoriesByRestaurantId` in `category.service.ts`. It
    requires the restaurant to be `isApproved: true` and `isActive: true` and
    returns `404 Restaurant not found` otherwise, so non-public category
    taxonomies cannot be enumerated.
  - The public controller now uses the guarded function. The owner-scoped
    `GET /categories/me` still uses `getCategoriesByRestaurantId` directly and
    remains usable for pending or deactivated restaurants.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live smoke test
    created temporary unapproved and inactive restaurants with active
    categories: both returned `404`; a public restaurant returned `200` with its
    categories; a missing id returned `404` with the standard JSON envelope; a
    malformed id returned `400`. Regression coverage:
    `backend/tests/regression/catalog-visibility.test.ts`.
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fix â€” JSON 404 for unknown API routes:
  - Added a catch-all handler after all `/api` routes and before
    `errorHandler` in `server.ts`, returning
    `404 { success: false, message: 'Not found' }`.
  - Unknown `/api/*` paths now return `Content-Type: application/json` with the
    standard API envelope instead of Express's HTML 404. Non-API paths are
    unchanged so the Vercel SPA rewrite still serves the frontend.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live server
    request to `/api/does-not-exist` returned `404`, `application/json`, and
    `{"success":false,"message":"Not found"}` with the security headers and
    `X-Request-Id` intact; a non-API path still returned the expected HTML 404.
    Regression coverage: `backend/tests/regression/not-found-and-headers.test.ts`.
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fix â€” graceful shutdown and readiness:
  - `server.ts` now captures the HTTP server and registers
    `setupGracefulShutdown(server)` from `utils/gracefulShutdown.ts`.
  - On `SIGTERM`/`SIGINT` the process marks itself not ready, stops accepting
    new connections, closes idle keep-alive sockets, drains in-flight requests,
    closes Mongoose with `mongoose.connection.close(false)`, and exits `0`.
    A 15-second timeout forces `closeAllConnections()` and exits `1`; repeated
    signals are ignored.
  - Added `GET /api/health/ready` (MongoDB connected and shutdown not started);
    the global rate limiter now skips it alongside `/health`.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live server
    returned `200 READY` from `/api/health/ready` and `200 UP` from
    `/api/health`; readiness returned `503 NOT_READY` during shutdown and with
    no database. Isolated signal tests (with and without Mongo) confirmed
    Not yet covered by the regression tier .
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fix â€” admin audit log:
  - Added `AuditLog` (`actorId`, `action`, `targetType`, `targetId`, `outcome`,
    `before`/`after` snapshots, `changedFields`, `error`, `ip`, `userAgent`,
    `requestId`, `createdAt`) with indexes and a TTL retention window controlled
    by `AUDIT_LOG_RETENTION_DAYS` (default 365).
  - Restaurant approve/reject/deactivate and admin user update/delete now write
    audit entries. Failed attempts (missing target, self-lockout, unexpected
    update failure) are recorded as `failure`.
  - Added best-effort `recordAuditLog` and paginated `getAuditLogs`, plus
    admin-only `GET /api/admin/audit-logs` with action/target/actor/outcome/date
    filters and pagination.
  - Added request-correlation middleware: preserves a valid inbound
    `X-Request-Id` or generates a UUID, echoes it, and stores it on audit rows.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. Live HTTP smoke
    test confirmed auth enforcement, success/failure entries, actor population,
    snapshots and `changedFields`, filters, pagination, request-id echo/persistence,
    and `400` for invalid filters. Temporary records were removed. Not yet
    covered by the regression tier .
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `backend/.env.example`.

- Production-readiness fix â€” atomic owner order transitions:
  - `updateOrderStatus` now uses one compare-and-set
    (`{ _id, restaurantId, status: expectedStatus }`) instead of read-then-save.
  - The customer notification is emitted only by the request that actually
    committed the transition.
  - Concurrent losers re-read the order and receive `409` with the current
    status; missing/foreign orders still return `404`.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live concurrency
    test with two simultaneous `accepted â†’ preparing` requests produced one
    success, one `409`, a persisted `preparing` status, and exactly one
    notification. Regression coverage: `backend/tests/regression/order-transition.test.ts`.
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fixes â€” user data exposure:
  - `User.password`, `resetPasswordToken`, and `resetPasswordExpires` are now
    `select: false`; `toJSON`/`toObject` transforms also strip them as defense
    in depth.
  - Added `PUBLIC_USER_FIELDS` in `utils/user.ts` and switched `/auth/me`,
    `/users/me`, `/users`, `/users/:id`, admin updates, and profile-image
    updates to the explicit positive projection.
  - `loginUser` and `updateUserPassword` opt into `+password` only where the
    hash is needed; `resetUserPassword` selects the reset fields before clearing
    them so the token is reliably unset.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live smoke test
    with a temporary user confirmed default reads/login expose no password or
    reset fields, password reset clears the token and rejects reuse, and
    authenticated password changes still work. Not yet covered by the regression tier .
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fix â€” public menu-item authorization:
  - `getMenuItemById` now requires the owning restaurant to be
    `isApproved: true` and `isActive: true`; non-public items return `404` so
    their existence is not leaked.
  - The response is normalized through `toPublicMenuItem(...)` with the
    restaurant name/image instead of returning the raw Mongoose document.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes. A live smoke test
    confirmed unapproved and inactive restaurant items return `404`, while a
    public item returns only public fields. Regression coverage:
    `backend/tests/regression/catalog-visibility.test.ts`.
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fix â€” security headers:
  - Added `backend/src/middleware/security.middleware.ts` using `helmet` 8.x
    and applied it in `server.ts` before logging, CORS, rate limiting and all
    routes.
  - `nosniff`, frameguard (`SAMEORIGIN`), referrer policy (`no-referrer`), COOP
    and CORP stay enabled; `X-Powered-By` is disabled.
  - HSTS (`max-age=15552000; includeSubDomains`) is emitted only in production;
    CSP is left to the Vercel edge because the API only returns JSON.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes; a production-mode
    smoke request confirmed the headers and the absence of `X-Powered-By`/CSP.
    Regression coverage: `backend/tests/regression/not-found-and-headers.test.ts`.
  - Updated `current-issues.md` and `context/backend-architecture.md`.

- Production-readiness fixes â€” backend hardening:
  - Added `backend/src/middleware/rateLimit.middleware.ts` using
    `express-rate-limit` 8.x: 300 requests/15 min per IP on `/api/*` (health
    probes and CORS preflights skipped), 10 failed logins/15 min per IP and per
    normalised email, 10 register/password-reset attempts/15 min per IP,
    30 webhook requests/min, and 60 public catalog/search requests/min.
    `429` responses use the standard `{ success: false, message }` envelope with
    `RateLimit-*` and `Retry-After` headers.
  - Added `TRUST_PROXY` (validated in `utils/envValidator.ts`; defaults to `1`
    in production and `0` locally) so `req.ip` and the limits key on the
    forwarded client IP behind Render/Vercel.
  - Cancellation and payment finalisation now claim a `PENDING` payment with a
    compare-and-set; order transitions use per-order compare-and-set updates
    and notify only the orders actually changed. The non-transaction fallback
    restores the payment claim if an order write fails, and transient write
    conflicts return a retryable `409`.
  - **Verification:** backend `pnpm exec tsc --noEmit` passes; a local smoke
    test confirmed the login limiter returns `429` on the 11th failed attempt.
    Regression coverage: `backend/tests/regression/rate-limit.test.ts` and `cancel-finalize-race.test.ts`.
  - Updated `current-issues.md`, `context/backend-architecture.md`, and
    `backend/.env.example`.

- Home page image payload reduced from ~31 MB to ~0.5 MB:
  - Converted the 16 category PNGs (~30 MB total) to 320 px WebP files
    (~290 KB total) and pointed `categories.tsx` at them.
  - Converted the four hero PNGs (~1.6 MB) to WebP (~214 KB) and preloaded the
    first hero image from `index.html` with `fetchpriority="high"`.
  - Hero images now use `eager`/`high` priority for the active slide and
    `lazy`/`low` for the rest; category tiles use `loading="lazy"` and
    `decoding="async"`.
  - Moved unused multi-megabyte source images out of `public/` into
    `frontend/assets-source/`; `public/` dropped from ~32 MB to ~1.5 MB and the
    production `dist/` from ~25 MB to ~3.2 MB.
  - Documented the asset policy in `context/frontend-architecture.md`.

- Guest session probe no longer logs a console 401:
  - `GET /auth/me` is now an optional-auth session probe: `optionalAuthenticate`
    attaches the user when a valid cookie is present and continues as a guest
    otherwise, and the controller responds `200` with `data: null` when signed
    out (or when the token references a deleted user).
  - `authApi.getMe()` now returns `User | null`; `AuthContext.checkSession()`
    already treats `null` as signed out, so routing behaviour is unchanged.
  - Guarded the restaurant Settings profile load against a missing session.
  - **Verification:** signed-out visitors no longer trigger the red
    "Failed to load resource: 401" entry for `/auth/me` in DevTools.

- Lint suppression cleanup â€” code quality:
  - Removed all inline ESLint suppression comments.
  - Added `frontend/src/context/auth-context.ts` and moved auth context/type
    exports out of the `AuthProvider` module.
  - Added `frontend/src/components/ui/sidebar-context.ts` and moved
    `SidebarContext`/`useSidebar` out of the component barrel module.
  - Updated the button, auth, and sidebar imports to use the dedicated modules.
  - **Verification:** `npm run lint` in `frontend/` passes with 0 errors.

- Lint baseline cleanup â€” code quality fixes:
  - `frontend/src/api/apiClient.ts`: replaced explicit `any` types with `unknown`
    and a narrow response shape for API error parsing.
  - `frontend/src/components/ui/badge.tsx` and
    `frontend/src/components/ui/navigation-menu.tsx`: removed unused constant
    exports so files remain component-only for React Fast Refresh.
  - `frontend/src/hooks/use-mobile.ts`: initialized mobile state directly and
    limited effect work to the media-query subscription.
  - **Verification:** `npm run lint` in `frontend/` passes with 0 errors.

- Navbar profile menu no longer shifts the page width â€” UI fix:
  - Cause: Radix `DropdownMenu` defaults to `modal`, so `react-remove-scroll`
    hid the page scrollbar and added `margin-right: <scrollbar-width>` to
    `<body>`. With `html { scrollbar-gutter: stable }` the gutter was already
    reserved, so the compensation double-counted and the whole page visibly
    shrank/shifted while the profile menu was open.
  - `frontend/src/components/navbar.tsx`: the desktop profile `DropdownMenu`
    now uses `modal={false}` (a nav menu doesn't need scroll locking).
  - `frontend/src/index.css`: added
    `html:has(body[data-scroll-locked]) { scrollbar-gutter: auto; }` so every
    Radix overlay (dialogs, sheets, selects, other menus) compensates
    correctly instead of double-compensating.
  - **Verification:** `npx tsc -b --noEmit`, `npx eslint
src/components/navbar.tsx` and `npm run build` are clean. Visual check
    pending.

- Profile image replacement now deletes the previous Cloudinary asset â€”
  backend change:
  - `backend/src/utils/cloudinary.ts`: `uploadImage` now returns
    `{ url, publicId }`; new `destroyImage(publicId)` deletes by ID;
    `deleteImage(url)` is retained as a legacy URL-parsing fallback. Both
    delete helpers are best-effort (log, never throw).
  - `backend/src/models/User.ts`: added `profileImagePublicId` next to
    `profileImage` so deletion uses Cloudinary's exact identifier.
  - `backend/src/services/user.service.ts`: `updateUserProfileImage` persists
    the URL and public ID in one write, then deletes the previous asset after
    success (stored public ID first, URL fallback for legacy rows). Failed DB
    writes clean up the freshly uploaded asset instead of orphaning it.
  - `backend/src/controllers/user.controller.ts`: passes the upload's
    `publicId` through and no longer has leftover debug logging/`debugger;`.
  - Hardened the profile update path: `profileImage` was removed from
    `userUpdateSchema` and the `updateUser` field whitelist, so the image can
    only change through the dedicated upload endpoint and the stored public ID
    can't drift out of sync. Profile images set at registration/seed still work
    via the legacy fallback.
  - The 5 MB Multer limit and image MIME filter are unchanged.
  - **Verification:** `npx tsc --noEmit` in `backend/` is clean. No app run or
    upload round-trip was performed.

- Dashboard data tables â€” UI redesign:
  - Rebuilt the shared table primitives in `frontend/src/components/ui/table.tsx`
    to the official shadcn `dashboard-01` look: `bg-muted` headers, roomier
    `px-4` cells, `text-sm` body text and selected/hover row states.
  - Added `frontend/src/components/ui/data-table.tsx` with the reusable
    `DataTableSurface` (`rounded-lg border`), `DataTableToolbar`,
    `DataTableFilters`, `DataTableColumnToggle` (real column visibility) and
    `DataTablePagination` (rows-per-page, selected count, first/prev/next/last).
  - Redesigned the admin `OrderManagement`, `UserManagement` and
    `RestaurantManagement` tables with toolbars, column toggles, row-selection
    checkboxes, ellipsis row actions and the new pagination. Admin status
    badges (`AdminStatusBadge.tsx`) are now dot-pill style with
    emerald/amber/red semantic colors.
  - Applied the same table language to the restaurant `OrderHistory` (search +
    status filters, column toggles, selection, client-side pagination, CSV
    export retained) and to the compact recent-orders/pending-queue/top-
    restaurants tables in both `DashboardOverview` pages and `AnalyticsView`.
    `restaurant/OrderStatusBadge.tsx` also moved to the dot-pill style.
  - Replaced the page-local `setState`-in-effect pagination resets with resets
    in the filter handlers to satisfy `react-hooks/set-state-in-effect`.
  - `AdminSidebar.tsx` now uses `collapsible="icon"` like the restaurant
    sidebar, with restaurant-style collapsed padding, brand-tile sizing, hidden
    labels and a hidden Back to Home row.
  - **Verification:** targeted ESLint on all touched files,
    `pnpm exec tsc -b --noEmit` and `pnpm build` are clean. Selection is
    currently informational (no bulk actions). Visual review is by the user.

- Admin dashboard stat cards â€” UI redesign:
  - Applied the same `dashboard-01` section-card layout to the four metrics in
    `frontend/src/components/admin/DashboardOverview.tsx`.
  - Extracted the trend helpers into `frontend/src/utils/trend.ts`
    (`percentChange`, `formatTrendPercent`, `getTrendDirection`,
    `getTrendSummary`, `TREND_BADGE_STYLES`) and reused them in both the
    restaurant and admin dashboards.
  - The admin dashboard now loads `useAdminStats('30d')` so it can compare the
    last 7 days with the previous 7 for real order/revenue percentages; the
    chart still renders only the last 7 points. Total Users and Active
    Restaurants use a neutral `Live` pill because they have no period series.
  - **Verification:** targeted ESLint, `pnpm exec tsc -b --noEmit` and
    `pnpm build` are clean.

- Restaurant dashboard stat cards â€” UI redesign:
  - Reworked the four stat cards in
    `frontend/src/components/restaurant/DashboardOverview.tsx` to the
    shadcn `dashboard-01` section-card layout: muted uppercase label, large
    tabular value, an outlined trend pill in the top-right, and a footer with
    a bold trend summary plus a context line.
  - Trend pills use real week-over-week data computed from delivered orders
    (last 7 days vs the previous 7) for revenue, delivered count and average
    order value; Active Orders shows a neutral `Live` pill instead of an
    invented percentage.
  - Trend accents use theme tokens (`primary` for up, `destructive` for down,
    muted for flat/live) rather than hardcoded colors.
  - Added `subtotal?: number` to the frontend `Order` type to match the
    backend revenue rule (`subtotal ?? totalAmount`).
  - **Verification:** targeted ESLint, `pnpm exec tsc -b --noEmit` and
    `pnpm build` are clean.

- Sidebar persistence & collapsed alignment â€” UI fix:
  - Added `frontend/src/utils/sidebar-state.ts` to read the existing
    `sidebar_state` cookie written by `SidebarProvider`.
  - `RestaurantDashboard`, `AdminDashboard` and `UserDashboard` now pass
    `defaultOpen={getSidebarDefaultOpen()}`, so the sidebar keeps its
    expanded/collapsed state after a page reload.
  - Collapsed restaurant sidebar header/footer padding now switches to `p-2`
    and the brand tile to `size-8`, aligning the brand and logout icons with
    the 32px nav icons instead of overflowing the 48px icon rail.
  - All three dashboards (`UserSidebar`, `AdminSidebar`, `RestaurantSidebar`)
    now render the signed-in user's `profileImage` in the top brand tile when
    available, otherwise their initials via the shared `getInitials` helper.
  - **Verification:** targeted ESLint on the touched files,
    `pnpm exec tsc -b --noEmit` and `pnpm build` are clean.

- Restaurant settings compact refresh â€” UI change:
  - Rebuilt `frontend/src/components/restaurant/Settings.tsx` in the customer
    dashboard card language: flat `rounded-2xl bg-card` surfaces with
    `shadow-sm` and no outer borders, compact `p-4 sm:p-5` padding, and a
    `max-w-3xl gap-4` page shell.
  - The profile header card is now pure white (removed the `bg-muted/40`
    header), uses a smaller avatar, an `sm:flex-row` compact layout and
    borderless status pills.
  - Account & Restaurant now uses the shared icon-tile header, `h-9` inputs
    without the muted fill, `gap-1.5` label spacing, a two-column field grid,
    a full-width description, and a three-column City/State/Zip row. The
    Street Address is now a description-sized textarea so the address block
    gets the same vertical weight as the profile fields. The
    previously empty right column is gone, and the Save action sits in a
    compact `h-10` footer.
  - Change Password now mirrors the customer Security tab: icon-tile header,
    `h-9` inputs with eye toggles on all three fields, live strength meter,
    `rounded-xl bg-primary/5` requirements panel with live check dots, and a
    full-width `h-10` submit button.
  - **Verification:** `pnpm exec eslint src/components/restaurant/Settings.tsx`,
    `pnpm exec tsc -b --noEmit` and `pnpm build` are clean. Visual review is by
    the user.

- Confirm-delete dialog compact refresh â€” UI change:
  - `frontend/src/components/ConfirmDeleteDialog.tsx` now matches the Add Item
    dialog language: `p-5`, `gap-4`, compact 440px width, header `gap-1` with the
    warning title and description, and a footer without the extra top margin.
  - **Verification:** `pnpm exec tsc -b --noEmit`, targeted ESLint and
    `pnpm build` are clean.

- Menu item dialog refresh â€” UI change:
  - Rebuilt `frontend/src/components/restaurant/MenuFormDialog.tsx` into a compact
    two-column dialog (`sm:max-w-[760px]`, `p-5`, `gap-4`, scrollable at
    `92dvh`): a large 280px-wide image preview card on the left and the URL,
    name/price and category fields on the right, with description and the
    veg/tags row below.
  - The preview now tracks the typed URL, shows a clear fallback when the URL is
    invalid or the image fails to load, and resets the error state on every edit.
  - Added a live `Veg` / `Non-Veg` badge with the vegetarian switch to the right
    of the Category label; the same green `Veg` badge overlays the top-left of
    the image preview only when vegetarian is on (no badge for non-veg). Removed
    the old standalone Vegetarian card and put Description + Tags in one compact
    row. Follow-up: moved the Veg/Non-Veg badge and switch inline to the right of
    the Category select instead of floating at the far right of the label row.
    Fixed the preview box resizing with the image: it now has a fixed 4:3 mobile /
    220px desktop height with the image absolutely filling it via `object-cover`.
    Kept the Veg/Non-Veg badge width fixed so the switch never moves, and used
    framer-motion to crossfade/slide the label and animate the badge while
    toggling (reduced-motion aware). Follow-up: replaced the single switch with
    side-by-side Veg and Non-Veg switches (mutually exclusive), widened the
    Category select, and the image overlay now shows a red `Non-Veg` badge as
    well as the green `Veg` badge.
  - **Verification:** `pnpm exec tsc -b --noEmit`, targeted ESLint and
    `pnpm build` are clean. Visual review is by the user.

- Live Orders smooth transitions â€” UI change:
  - Wrapped the restaurant Live Orders kanban board in a framer-motion `LayoutGroup`
    and gave each order card a shared `layoutId` (`restaurant-order-<id>`) with
    `layout="position"` plus spring layout transitions and enter/exit
    fade+scale, so accepting/preparing/handing-off an order animates the card
    sliding from one column to the next instead of jumping.
  - **Verification:** `pnpm exec tsc -b --noEmit`, `pnpm exec eslint` and
    `pnpm build` are clean. Visual review is by the user.

- Customer account cap â€” backend change:
  - Added a customer registration cap of 20 (`DEMO_MAX_CUSTOMERS`) in
    `backend/src/utils/demo-limits.ts`, enforced in `createUser`
    (`backend/src/services/user.service.ts`) with a `409` when 20 customer accounts
    already exist.
  - **Verification:** `pnpm exec tsc --noEmit` and `pnpm build` clean.

- Order cap â€” backend change:
  - Added a per-customer order cap of 20 (`DEMO_MAX_ORDERS_PER_CUSTOMER`) in
    `backend/src/utils/demo-limits.ts`, enforced in `placeOrderFromCart`
    (`backend/src/services/order.service.ts`) with a `409` when the customer
    already has 20 orders. Existing pending payments still resume regardless of
    the cap. The cap is lifetime: cancelled and rejected orders count too .
  - **Verification:** `pnpm exec tsc --noEmit` and `pnpm build` clean.

- Demo seed: more orders â€” data change:
  - Expanded `backend/src/scripts/seed-demo.ts` from 9 to 15 orders (13 payments,
    10 notifications) so the demo restaurants have richer order histories for
    testing pagination, filters, status transitions, earnings and multi-restaurant
    split checkouts. Added 6 orders (delivered, preparing, placed, accepted,
    out_for_delivery, delivered) plus a split Spice Route + Bella Napoli checkout,
    5 payments and 4 notifications. Idempotency and `--reset` verified; counts
    updated in `README.md`.
  - **Verification:** `npx tsc --noEmit` clean; `npm run seed:demo` and a
    re-run left counts at 15 orders / 13 payments / 10 notifications.

- Personal tab Home Address card refresh â€” UI change:
  - Rebuilt the default-address card in
    `frontend/src/components/user/DashboardOverview.tsx` to match the Saved
    Addresses / Payment Methods language: flat `rounded-2xl bg-card p-4
shadow-sm sm:p-5`, a peach rounded map-pin icon tile, a `text-sm` bold
    label with the `Default` pill, and a compact pencil action that opens the
    addresses tab.
  - Removed the large `Orange-Roofed Garden Home` illustration and the tall
    `h-11` full-width button. The illustration is back beside the address at
    `h-24 w-40 sm:h-28 sm:w-48` (wide, vertically centered with the text), and
    the address wraps fully with `break-words` / `leading-relaxed` instead of
    `truncate`, so long address lines are no longer cut off. The footer is a
    compact `h-9` outline `Manage Addresses` button.
  - The empty state now mirrors the sibling tabs (small illustration, bold
    title, subtitle, primary "Add your first address" button), and the grid
    and section gaps were tightened to `gap-3` / `gap-6`.
  - `PersonalInfo.tsx`: the header Edit action is now icon-only and matches the
    address card's pencil (`ghost`, `size-7`, muted â†’ primary tint on hover,
    `size-3.5` icon) with an `aria-label`/`title` of "Edit profile". The view
    and edit contents are stacked in one grid cell (`col-start-1 row-start-1`,
    inactive one `invisible` + `aria-hidden`), and Cancel/Save were compacted
    to `h-7` text-xs buttons, so toggling edit no longer changes the card's
    height.
  - **Verification:** targeted `pnpm exec eslint
src/components/user/DashboardOverview.tsx` and `pnpm exec tsc -b --noEmit`
    are clean. No app run or build was performed; visual review is by the user.

- Security tab refresh â€” UI change:
  - Rebuilt `frontend/src/components/user/SecurityTab.tsx` to match the Saved
    Addresses / Payment Methods card language: a heading + muted subtitle, then
    a single flat `rounded-2xl bg-card shadow-sm` card (`max-w-2xl`) holding
    both the change-password form and the password requirements.
  - The form uses the shared icon-tile header (peach lock tile, bold `text-sm`
    title, `text-xs` subtitle), `mt-4 gap-3` fields, `h-9` inputs, the inline
    strength meter, and an `h-10` full-width submit button.
  - The requirements block is an inset `rounded-xl bg-primary/5` panel inside
    the same card, below the form, listing each rule in a two-column grid with
    a live check dot that turns emerald as the typed password satisfies it.
    Validation is derived from the same `PASSWORD_RULES` array, and the
    strength score reuses those rules.
  - Eye toggles gained aria-labels; the `any` catch was replaced with
    `getApiErrorMessage`; removed the old `Card`/`CardContent`/`CardHeader`
    composition and the large centered requirement panel.
  - **Verification:** targeted `pnpm exec eslint
src/components/user/SecurityTab.tsx` and `pnpm exec tsc -b --noEmit` are
    clean. No app run or build was performed; visual review is by the user.

- Notifications tab refresh â€” UI change:
  - Rebuilt `frontend/src/components/user/Notifications.tsx` to match the Saved
    Addresses / Payment Methods card language: a `grid gap-3 sm:grid-cols-2`
    of flat `rounded-2xl` + `shadow-sm` cards with `p-4` padding and no border.
  - Each card shows a rounded icon tile (semantic tint per type: success,
    warning, promotion, info), the title with a `New` pill for unread items,
    a compact icon action row (mark as read, delete) and a 3-line message with
    the date below. Clicking an unread card still marks it read.
  - The header now uses the shared `text-2xl font-extrabold` title + `mt-1
text-sm` subtitle pattern with a `n new` count pill, and `Mark all as read`
    is an `h-10` outline button.
  - Loading skeleton and empty state match the sibling tabs (`h-32` grid
    skeletons, flat `shadow-sm` panel with an orange bell tile). Typed the three
    `any` catches with `getApiErrorMessage` and dropped the unused
    `Card`/`Badge` imports.
  - **Verification:** targeted `pnpm exec eslint
src/components/user/Notifications.tsx` and `pnpm exec tsc -b --noEmit` are
    clean. No app run or build was performed; visual review is by the user.

- Saved Addresses tab refresh â€” UI change:
  - Rebuilt `frontend/src/components/user/SavedAddresses.tsx` to match the
    dashboard card language: flat `rounded-2xl` + `shadow-sm` cards with no
    border or ring, compact `p-4` padding and a `gap-3` grid.
  - Each card shows a label-aware peach icon tile (Home/Work/Other), the label
    with a `Default` pill, the address lines, and an icon action row (star to
    set default, edit, delete). The redundant card subheading and footer strip
    were removed, so non-default addresses use the star action instead of a
    full-width button.
  - The empty state is a flat `shadow-sm` panel with an orange icon tile and an
    "Add your first address" action; the loading skeleton matches the new
    height and gap.
  - **Dialog:** replaced the native label `<select>` with a 3-way icon radio
    group (Home/Work/Other), moved the Address Line to the top as a
    `min-h-20` textarea, kept City/State in a two-column row and Pincode below,
    and compacted padding/gaps/control heights (`p-5`, `gap-4`, `gap-3`,
    `gap-1.5`, `h-9`). Copy is now `Set your delivery location` /
    `Make sure your order reaches the right place.` The dialog keeps the
    default checkbox and the shared `ConfirmDeleteDialog` for deletion.
  - Typed the error handlers with `getApiErrorMessage` (removed the three
    `any` catches), moved the address fetch into the mount effect, and added
    aria-labels to the icon actions.
  - **Verification:** `pnpm exec eslint
src/components/user/SavedAddresses.tsx` is clean. No app run or build was
    performed, and `context/progress-tracker.md` was updated only at the
    user's request.

- Dashboard shell & overview redesign â€” UI change:
  - **Sidebars (all three roles):** `components/user/UserSidebar.tsx`,
    `components/admin/AdminSidebar.tsx` and
    `components/restaurant/RestaurantSidebar.tsx` now share one visual
    language: an orange rounded square brand tile with a single-line title
    ("My Account", "Admin Panel", "Partner Portal"), a neutral `Back to Home`
    row that only gains the primary tint on hover (so it never looks selected
    alongside the active tab), 40px rounded nav rows with peach active state
    (`bg-primary/10`, `text-primary`) and the same primary tint on hover, plus
    an orange footer Logout (replacing destructive red).
    Header borders were removed; section separators remain subtle.
  - **Top bars:** `pages/UserDashboard.tsx`, `pages/AdminDashboard.tsx` and
    `pages/RestaurantDashboard.tsx` replace the breadcrumb/separator header
    with a 56px bar showing the active section label over a 2px primary
    underline. Admin/restaurant keep their existing right-side actions.
  - **Content surfaces:** dashboard shells and main areas switched from
    `bg-muted/*` to `bg-background`, matching the airy white reference; page
    headings are now `text-3xl md:text-4xl` extrabold with a muted subtitle.
  - **Customer overview:** rebuilt `components/user/DashboardOverview.tsx` to
    the reference layout: a two-column grid with the Personal Information card
    and a Home Address card (the `Orange-Roofed Garden Home` asset from
    `public/assets`, Default pill, full-width Manage Addresses button),
    followed by a headerless Recent
    Orders section with an orange bag icon and `View All Orders` link. Order
    rows are individual rounded cards with the restaurant image, name, status
    badge, item summary, timestamp and a View button.
  - **Personal Info card:** `components/user/PersonalInfo.tsx` now uses a
    circular icon-tiled header with Edit/Save/Cancel actions, a 96â€“112px
    initials avatar with camera badge, name, email/phone rows, and a peach
    Customer/Partner/Admin pill plus a `Member since <Month Year>` pill.
    Inline edit and image upload behavior is unchanged; the two `catch`
    handlers were typed.
  - **Admin/restaurant overviews:** metric cards use peach circular icon
    tiles and `text-3xl` values; section cards are `rounded-2xl` with
    `border-border/60`, `shadow-none` and `text-base` titles, keeping the flat
    card rule. All data hooks, tables and charts are unchanged.
  - **Order surfaces:** `components/user/orders/CustomerOrderCard.tsx`,
    `components/user/OrderHistory.tsx`, `components/order-page.tsx`, the
    restaurant `LiveOrders.tsx` / `OrderHistory.tsx` and the admin
    `OrderManagement.tsx` card now match the dashboard cards: `rounded-2xl` +
    `shadow-sm`, no outer border. The `/orders` filter panel, loading skeleton
    and empty state were updated the same way. Dialog, banner and inner
    dividers keep their semantic borders.
  - **Verification:** `pnpm exec tsc -b --noEmit` and targeted
    `pnpm exec eslint` on the seven touched dashboard files are clean; the
    Home Address image swap was re-checked with the same typecheck + ESLint.
    No app run or build was performed; visual review is by the user.

- Navbar identity cue & role badge cleanup â€” UI change:
  - `frontend/src/components/navbar.tsx`: the desktop profile trigger is
    icon-only again but now renders the signed-in user's profile image or
    initials in a tinted ring (`size-8`, `bg-primary/10`, `text-primary`)
    instead of the generic `UserCircle` glyph, so the control reads as an
    account. Guests keep the original `UserCircle` button.
  - The mobile top bar uses the same initials/photo circle in place of the
    `UserCircle` icon. An inline name was tried and removed at the user's
    request â€” the initials alone are the identity cue, and the full name/email
    remain in the desktop dropdown header.
  - Removed the role pill from the dropdown account header for customers: it
    now renders only for `restaurantOwner` ("Partner") and `admin` ("Admin").
    Customers no longer see a `CUSTOMER` tag.
  - **Customer account links:** reordered and trimmed in both the desktop
    dropdown and the mobile drawer to `Profile` (`/profile`), `My orders`
    (`/orders`) and `Saved addresses` (`/profile?tab=addresses`). The `Cart`
    row was removed because the navbar cart icon already covers it.
  - **Verification:** `pnpm exec tsc -b --noEmit` and targeted
    `pnpm exec eslint src/components/navbar.tsx` are clean. No app run or build
    was performed; visual review is by the user.

- Cart & add-button motion polish â€” UI change:
  - `frontend/src/components/cart-page.tsx` now uses framer-motion for cart
    mutations. Quantity changes crossfade/slide the number (no more
    spinner-in-place flicker) and dim the stepper while a request is pending.
  - Cart rows animate in and out with a height/fade transition
    (`AnimatePresence`, 220 ms) so adding or removing a line no longer jumps
    the list. Restaurant cards use `layout="position"` with `popLayout` exit
    animations, so removing a group slides the remaining groups up smoothly.
  - The last-line removal keeps the cart mounted for 260 ms so the exit
    animation completes before the empty state fades in; the empty state also
    gets a short fade/slide entrance. Reduced-motion preferences are respected.
  - `frontend/src/components/cart/add-to-cart-button.tsx` uses the same
    slide-and-fade motion for the Add â†” stepper swap and the same animated
    quantity counter, keeping the `/menus` and `/restaurants` add controls
    consistent with the cart.
  - **Verification:** targeted ESLint on both files, `pnpm exec tsc -b
--noEmit` and `pnpm build` pass. Visual review is by the user.

- Cart page compact layout â€” UI change:
  - Compacted `/cart` cards and vertical rhythm in
    `frontend/src/components/cart-page.tsx`: page padding `py-6 md:py-10`,
    header margin `mb-6 md:mb-8`, guest/pending banners `p-4` + `mb-6`, and
    the main grid gap reduced to `gap-6 lg:gap-8`.
  - Restaurant group cards now use `rounded-2xl` with zero card gap/padding
    and explicit `px-4` header/content padding, `text-lg` titles, `my-3`
    separators and `gap-y-1.5` totals; the stack gap is `gap-3`.
  - Item rows use `py-3`, smaller `size-14 sm:size-16` images, `text-sm
sm:text-base` names, a tighter `mt-1.5` action row and smaller quantity
    steppers/remove buttons.
  - Follow-up: the item thumbnail is now a square that matches the row's
    content height (`size-19 sm:size-20` = 76/80px, `object-cover`) instead of
    a fixed 64px square, and the image-to-text gap was reduced to
    `gap-2.5 sm:gap-3` so the text sits slightly further left.
  - Order summary card uses `rounded-2xl`, `px-4` sections, `gap-4` content,
    `gap-2.5` totals/footer rows, `text-2xl` total and an `h-12` checkout
    button. The loading skeleton was compacted to match.
  - **Verification:** targeted ESLint on `cart-page.tsx` and
    `pnpm exec tsc -b --noEmit` are clean. No app run or build was performed;
    visual review is by the user.

- Auth pages compact redesign â€” UI change:
  - Added `shadow-sm` to the auth cards on `/login`, `/register`,
    `/restaurant/login`, `/restaurant/register` and `/admin/login`, including
    the shared `DemoCredentials` card.
  - Compacted the page shells (`p-4 md:p-6`), form padding (`p-5 sm:p-6`),
    field gaps (`gap-4`) and label-to-control spacing (`gap-2`), control
    heights (`h-10`) and footer spacing; reduced heading sizes and
    image-overlay copy on the partner/admin login panels.
  - **Login layout:** the three login pages use a balanced three-column grid
    (`minmax(250px,1fr) / minmax(0,960px) / minmax(250px,1fr)`, `gap-4`) at
    `xl`. The login card fills the center column (max 960px; 640px below `lg`
    and 700px at `lg`â€“`xl`), so it stays horizontally centered, while the
    compact 230px demo card is pinned to the right edge of the left column,
    16px from the login card. Below `xl` the demo card stacks under the form.
  - **`DemoCredentials`:** removed the seed description, reduced padding and
    type, moved the copy button onto the label row and placed the email and
    password values below their labels.
  - Fixed the dark-on-dark overlay headings on the partner/admin login images
    by adding explicit `text-white`.
  - Cleaned the pre-existing lint errors in `RestaurantLoginForm.tsx` and
    `RestaurantRegisterForm.tsx` (type alias instead of empty interface, typed
    `catch`, removed the unused `apiClient` import).
  - **Verification:** targeted `pnpm exec eslint` on the five auth pages and
    six auth components is clean; an earlier `tsc -b --noEmit` and production
    build also passed. Final layout iterations were visually reviewed by the
    user; no app run or build was performed after the last spacing changes.

- Catalog cards, cart shadows & `/menus` refinement â€” UI change:
  - **Flat cards:** Removed `shadow-soft` from the shared
    `components/ui/card.tsx` and deleted the token from `index.css`.
    Customer-facing cards are now flat: no outer border, ring, or shadow.
    Auth cards (`login-form`, `signup-form`, admin/restaurant login and
    register), `order-page`, `CustomerOrderCard`, `InfoPages`, `UserNav` and
    `MenuEditor` cards lost their elevation too.
  - **Shadow exceptions:** Cart page cards use `shadow-sm`; the `/menus` filter
    panel, `Found N dishes` toolbar and bottom pagination also use `shadow-sm`.
    `CatalogPagination` gained an optional `className`, so `/restaurants`
    pagination stays flat.
  - **`FoodCard`:** Added `imageAspectClass` and a `bottomLeftBadge` image
    overlay, reserved a 2-line subtitle, compacted content padding to `p-3.5`
    and bottom-aligned the footer.
  - **`DishCard`:** Unified both catalog surfaces to `aspect-[3/2]`, a 2-line
    subtitle, one tag row and the same price/action footer. The restaurant name
    moved from a footer row to a bottom-left image badge when
    `showRestaurant` is true, so `/menus` and restaurant-page cards keep
    identical heights.
  - **`/menus` layout:** Compacted the filter (`p-4`, `gap-4`, compact
    `FilterSection`, 140px category scroller, `h-8` reset) and gave it
    `shadow-sm`. The desktop grid now uses a fixed 220px / 240px / 260px
    sidebar at `lg` / `xl` / `2xl` with the content filling the rest. The dish
    grid is 3 columns at `lg` and 4 at `xl`, keeping the price and fixed 88px
    stepper from crowding at 1024â€“1279px.
  - **Docs:** `context/ui-context.md` records the flat-card rule and the
    `shadow-sm` exceptions.
  - **Parsing fix:** Removed stray duplicate file tails (`og>` â€¦ in
    `checkout-page.tsx`, `;}` in `cart-page.tsx`) that broke ESLint parsing.
  - **Verification:** Targeted ESLint on all touched files is clean. The only
    remaining lint errors are pre-existing ones in `AuthContext.tsx`,
    `RestaurantLoginForm.tsx` and `RestaurantRegisterForm.tsx`. No build,
    typecheck, or app run was performed.

- Guest cart â€” full implementation (backend + frontend):
  - **Backend:** Added `quoteGuestCart` and `mergeGuestCart` in
    `backend/src/services/cart.service.ts`, exposed as public
    `POST /cart/quote` and customer `POST /cart/merge`. Guest lines are
    `{ menuItemId, quantity }` with a 100-line cap and 1â€“99 quantities. Quote
    rehydrates current names, images, prices, availability, delivery fees and
    tax through the shared pricing utility and returns
    `{ groups, summary, pendingPayment: null, removedItemIds }`. Merge sums
    duplicate lines, skips unavailable/deleted items (`skippedItemIds`) and
    still respects the pending-payment `409` lock. `backend-routes.md`
    documents both endpoints.
  - **Frontend storage:** Added `frontend/src/utils/guest-cart.ts` using the
    `flavorswift_guest_cart` key, with sanitization, quantity/line caps,
    cross-tab `storage` sync and a single-flight
    `mergeGuestCartIntoAccount()`. The guest key is cleared only after a
    successful merge; a rejected merge keeps the local items. This supersedes
    the feature 27/28 handoff: guests write only this key, never the legacy
    `foodieflow_cart`.
  - **Dual-source cart:** `CartContext` loads the MongoDB cart for customers
    and quotes localStorage for guests, merges the guest cart on sign-in, and
    toasts when items were skipped or the merge failed. Owner/admin accounts
    are blocked from cart mutations.
  - **Pages and nav:** `/cart` is guest-accessible through
    `ProtectedRoute allowGuests` and shows a guest banner plus
    `Sign in to checkout`; `/checkout` remains customer-only. Navbar and
    bottom-nav badges read the unified `CartContext.itemCount`.
  - **`AddToCartButton`:** Fixed 88Ã—32 slot with a Motion crossfade between
    Add and a persistent `âˆ’ n +` stepper, `bg-primary/10` / `text-primary` /
    `hover:bg-primary/20`, reduced-motion support, 1â€“99 clamping and the guest
    toast description `Sign in to place order`. Owner/admin accounts see a
    disabled `Customers only` control.
  - **Verification:** Targeted ESLint on the touched guest-cart files is clean.
    No build, typecheck, or app run was performed.

- Desktop profile dropdown redesign â€” UI change:
  - Replaced the old `w-56` desktop profile dropdown in
    `frontend/src/components/navbar.tsx` with a `w-80` rounded-2xl panel
    (`sideOffset={8}`) that matches the mobile drawer's visual language.
  - Added a gradient account header: profile image or initials, name, email and
    role badge (Customer / Partner / Admin) when signed in; a welcome panel with
    "Sign in to view your orders and favorites." for guests.
  - Grouped account links use icon tiles and focus styling: customer
    `My orders`, `Cart` with count badge, `Profile & addresses`; owner/admin
    `Dashboard`, `Settings`; guest `Log in`, `Create account`.
  - Added the primary "Become a partner" CTA card for guests/customers and a
    footer row with Help & support and Log out (or the FlavorSwift mark for
    guests). Links close the menu on selection and retain keyboard focus
    states.
  - Restored `user` from `useAuth` plus the shared `getInitials` and
    `ROLE_LABELS` helpers; added a reusable `ProfileMenuLink` row component.
  - **Verification:** `npx tsc -b --noEmit`, targeted ESLint on `navbar.tsx` and
    `npm run build` are clean. Visual review is by the user.

- Restaurants page refresh â€” UI change:
  - Rebuilt `frontend/src/pages/AllRestaurants.tsx` to match the `/menus`
    design system.
  - **Banner:** removed the orange `bg-primary/5` tint, bottom border and the
    delivery-area location pill. The banner now uses the same plain
    badge/heading/subtitle/back-button pattern as `/menus`; the subtitle reads
    "Discover trusted restaurants near you and find the perfect spot by
    cuisine, rating, or delivery time."
  - **Sidebar:** renamed to "Refine Restaurants" with a `Store` icon.
  - **Mobile filters:** replaced the left slide-out `Sheet` with the centered,
    scrollable `Dialog` (`max-h-[85dvh]`) used on `/menus`, with a title and
    screen-reader description.
  - **Toolbar:** merged the active filter chips into the `Found N restaurants`
    card, inline to the right of the count; removed the separate "Active
    filters" card and label. The count stays stable during requests via the new
    `usePublicRestaurants.lastTotal`; removed the `Loading restaurantsâ€¦` swap,
    `isSearchPending` and the "Â· updatingâ€¦" text. Sort is now the plain
    `Sort restaurants:` control.
  - **Transitions:** wrapped loading, error, results and empty states in
    framer-motion `AnimatePresence` (`mode="wait"`) with the same staggered card
    entrance and `useReducedMotion` support as `/menus`.
  - **Empty state:** distinguishes "No restaurants match these filters" (with
    reset action) from "No restaurants available yet"; removed the old footer
    note.
  - Location filtering still uses the saved delivery pincode; only the banner
    pill was removed.
  - **Verification:** `npx tsc -b --noEmit`, targeted ESLint on
    `AllRestaurants.tsx` / `usePublicRestaurants.ts` and `npm run build` are
    clean. Visual review is by the user.

- Mobile hero spacing fix â€” UI fix:
  - In `frontend/src/components/hero-section.tsx`, the mobile hero wrapper had
    `flex-col gap-4` but was missing the `flex` class, so it stayed a block
    container and the gap was ignored. Added `flex`, restoring the intended
    16px spacing between the "Delivering to" row and the search form. Desktop
    layout is unchanged.
  - **Verification:** `npx tsc -b --noEmit` and targeted ESLint on
    `hero-section.tsx` are clean. Visual review is by the user.

- Mobile navbar drawer redesign â€” UI change:
  - Rebuilt the mobile sandwich menu in `frontend/src/components/navbar.tsx`
    as a right-side drawer (`w-[88vw]`, max 360px) following the "combo
    navigation" pattern from Nielsen Norman Group research: the persistent
    bottom nav keeps primary destinations visible while the drawer exposes the
    full set of secondary options with clear labels and icons.
  - Added a branded header with the FlavorSwift logo mark/tagline and kept
    account actions in the grouped `Your account` / `Account` section. An
    account summary card was briefly added and then removed because it showed
    the account twice; the drawer header is now brand-only.
  - Grouped links into `Browse` (Home, All restaurants, Browse dishes) and
    `Your account` (customer: My orders, Cart with count badge, Profile &
    addresses; owner/admin: Dashboard, Settings) or `Account` (Log in, Create
    account) for guests. Links use `NavLink` active styling, 44px minimum touch
    targets and close the drawer on navigation.
  - Added a primary "Become a partner" CTA card for guests/customers plus a
    footer row with Help & support and Log out (or the brand for guests).
  - Drawer visibility is controlled (`Sheet open` / `onOpenChange`) and a
    screen-reader-only `SheetTitle` / `SheetDescription` was added for Radix
    accessibility.
  - **Verification:** `npx tsc -b --noEmit`, targeted ESLint on `navbar.tsx` and
    `npm run build` are clean. Visual review is by the user.

- Menus page refresh â€” UI change:
  - **Banner:** In `frontend/src/components/menus-page.tsx`, replaced the
    heading `Dine From Your Favorites` with `Discover Your Next Favorite` and
    rewrote the subtitle to `Explore delicious meals from trusted restaurants
and find the perfect bite by category, dietary preference, or price.`
    Removed the dish-count, category-count and delivery-area stat pills (and
    the unused `showCounts` flag, `MapPin` icon and `useDeliveryLocation`
    usage), the orange `bg-primary/5` tint and the bottom border. The banner
    now sits on the plain page background with no border.
  - **Loading transitions:** the results area is wrapped in framer-motion
    `AnimatePresence` (`mode="wait"`). The old grid fades out, the skeleton
    fades in and out, and the new grid enters with a 50 ms stagger per dish
    card. `useReducedMotion` switches to zero-duration variants.
  - **Image loading:** `frontend/src/components/ui/food-card.tsx` now shows a
    pulsing `Skeleton` over the image area and fades the image in on load
    (`onLoad`, with `onError` completing the state), respecting reduced motion.
    Applies to both `DishCard` and `RestaurantCard`.
  - **Toolbar:** removed the separate active-filter card. The removable filter
    chips and `Clear all` now render inside the `Found N dishes` toolbar card,
    inline to the right of the count; sort stays on the far right. The
    "Active filters" label was removed.
  - **Stable count:** the count no longer switches to `Loading dishesâ€¦`.
    `useMenuCatalog` exposes `lastTotal`, so the previous count stays visible
    while a request is in flight and only the number changes when the new
    results arrive. The badge uses a fixed min width and `tabular-nums` to
    avoid layout jitter; the "Â· updatingâ€¦" text was removed.
  - **Mobile filters:** replaced the left slide-out `Sheet` with a centered
    shadcn `Dialog` (`max-h-[85dvh]`, scrollable) opened by the same `Filters`
    button, with a title and screen-reader description. Desktop sidebar filters
    are unchanged.
  - **Verification:** `npx tsc -b --noEmit`, targeted ESLint on
    `menus-page.tsx` / `food-card.tsx` and `npm run build` passed for the
    transition, image and toolbar changes. The stable-count and mobile-dialog
    edits were subsequently covered by app-wide typecheck and production build;
    targeted ESLint was not re-run for those two edits. Visual review is by the
    user.

- Restaurant Public page refresh & dropdown behavior â€” UI change:
  - **Cover image:** In `frontend/src/pages/RestaurantPublic.tsx` the cover
    now uses the navbar container (`container mx-auto px-4 md:px-8`) instead of
    spanning the full viewport, has rounded corners (`rounded-2xl`,
    `md:rounded-3xl`) and is taller (`h-[240px]`, `md:h-[320px]`).
  - **Profile block:** Removed the name/cuisine overlay from the image and the
    overlapping `Card` wrapper; the profile content (logo tile, address,
    rating/minutes/delivery stats and description) now renders flat directly
    below the image, aligned to the same container. The duplicated restaurant
    name and cuisine line were removed because the name already appears on the
    image.
  - **Menu filters:** Removed the horizontal category tabs bar. Category
    filtering is now a `Select` dropdown next to the dish search input, listing
    `All ({count})` plus each category with its count. Search and category
    filters now combine; typing in search no longer resets the category.
  - **Dropdown defaults:** `frontend/src/components/ui/select.tsx` now defaults
    `SelectContent` to `position="popper"` with `sideOffset={0}` and no popper
    translate offset. All `Select` dropdowns in the app therefore open
    above/below the trigger based on available space (never item-aligned) and
    sit flush against it.
  - **Verification:** targeted ESLint on `RestaurantPublic.tsx` and
    `select.tsx` is clean. No app run or build was performed; visual review is
    by the user.

- Footer brand color tweak â€” UI change:
  - Changed the footer `FlavorSwift` wordmark in
    `frontend/src/components/footer.tsx` from `text-foreground` to
    `text-[#F97316]`, matching the navbar logo color.
  - A narrower `max-w-5xl` footer container and center-aligned footer columns
    were tried and then reverted at the user's request; footer width, layout and
    alignment are unchanged.
  - **Note:** `bg-footer-bg` on the main footer block has no matching token in
    `index.css`, so that class currently has no effect (the block renders on the
    page background). Left unchanged because it was outside this request.

- Catalog card refresh & Home copy polish â€” UI change:
  - Reworked the shared `FoodCard` used by `RestaurantCard` and `DishCard`:
    removed the outer border, ring and card shadows; removed the card/image
    hover effects and title color transition; inset the image with
    `rounded-2xl` corners and 8 px padding; removed footer divider borders.
  - Flattened in-card badges (no borders/shadows, pill-shaped) and updated
    `RestaurantCardSkeleton` and `CatalogGridSkeleton` to match the borderless,
    inset-image layout.
  - Added a subtle zoom-out hover effect (`hover:scale-[0.98]`, 300 ms
    ease-out) to `RestaurantCard` only.
  - Removed the left/right scroll arrows and the unused scroll handler/imports
    from the Home Popular Restaurants scroller; horizontal scrolling remains.
  - Renamed Home section subtitles: `Category shortcuts` â†’ `Pick Your Taste`
    and `Browse approved partner restaurants` â†’ `Restaurants You'll Love`.
  - **Verification:** `npx tsc -b --noEmit` and targeted ESLint on the touched
    catalog/Home files pass. No app run was performed; visual review is by the
    user.

- FlavorSwift rebrand â€” branding/data change:
  - Renamed the user-facing `FoodieFlow` brand to `FlavorSwift` in the navbar,
    customer login/signup, admin login, restaurant login/register, browser title
    and README heading. The admin email placeholder now uses
    `admin@flavorswift.com`.
  - Migrated the demo email domain from `@foodieflow.test` to
    `@flavorswift.test` in `seed-demo.ts`, `demo-accounts.ts`, README and
    `30-demo-data.md`, and updated the five demo user records in MongoDB. JWTs
    carry `userId`, so existing sessions are unaffected.
  - Updated the demo promotion notification title in the seed and in the
    existing DB record. The sample database name in `.env.example` is now
    `flavorswift`.
  - **Left unchanged intentionally:** the `foodieflow_delivery_location`
    localStorage key (renaming would reset saved locations) and historical
    `foodieflow_cart` references in old docs.
  - **Verification:** all visible brand strings now read FlavorSwift; the DB
    migration reported 5 users and 1 notification updated.

- Home category DB sync â€” data change:
  - Added the 11 missing Home shortcut categories to the demo restaurants with
    the idempotent `backend/src/scripts/add-home-categories.ts` script. The
    script upserts by `{ restaurantId, name }`, reactivates soft-deleted names
    and stops at the 10-active-categories-per-restaurant cap.
  - **Distribution:** Spice Route + North Indian, Dosa, Paratha, Rolls, Chinese,
    Sweets (10 active); Bella Napoli + Salads, Ice Cream, Pastry, Healthy
    (8 active); Burger Barn + Drinks (5 active). The other five Home names
    (Pizza, Burgers, Pasta, Desserts, Biryani) already existed.
  - All 16 Home categories now exist in the DB. The public `/menus` category
    facets are derived from menu items, so the new names show up in owner
    category management but have no dishes yet.
  - **Verification:** the script reported `11 created, 0 reactivated, 0
skipped`; a DB read confirmed the per-restaurant counts above.

- Landing page hero redesign â€” UI change (desktop only):
  - Rebuilt the desktop hero in `frontend/src/components/hero-section.tsx` as a
    two-column layout on the plain white page background (no card, panel tint,
    border or shadow), with the column gap removed.
  - **Left column:** eyebrow pill (`Multi-restaurant ordering`), a headline with
    `craving` in the primary color, the existing subtitle, an integrated search
    widget (search input + location selector + `Find Food` button in one
    bordered, rounded, shadowed card) and three trust chips
    (`Multi-restaurant cart`, `One secure checkout`, `Order tracking`).
  - **Right column:** a framer-motion image carousel (`framer-motion@14.14.0`)
    that shows one image at a time and auto-advances every 4 s with no arrows or
    scroll. The outgoing image shrinks, rotates back (`rotateY`), blurs to 16 px
    and fades out while the next image sharpens and grows forward. Scale/rotation
    use a slow spring (`stiffness 60`, `mass 1`) and opacity/filter use a 1 s
    ease. `prefers-reduced-motion` pauses auto-advance and removes the
    transition.
  - Slides use the user-supplied transparent PNGs directly from
    `frontend/public/assets/`:
    `indian-food-thali-on-transparent-background.png` (scaled 1.2Ã— to offset its
    transparent padding), `roasted-chicken-dinner-platter-delicious-feast.png`,
    `delicious-korean-fried-chicken-with-sesame-seeds-green-onions.png` and
    `delicious-sesame-chicken-wings-platter.png`. Images render with
    `object-contain` and a drop shadow; there are no circular crops, rings or
    checkerboard backgrounds. The 11.5 MB thali original and the other large
    source files are untouched.
  - Removed the earlier floating thumbnail images, the `hero-spin` keyframes and
    the optimized 480Ã—480 JPEG copies. Also removed the unused `@/assets/hero.png`
    import and the `Card`/`CardContent` usage. The compact mobile hero (location
    row + search bar) is unchanged because the redesigned block is desktop-only.
  - **Verification:** `pnpm exec tsc -b --noEmit` passes. No app run was
    performed for the final iteration per instruction; the user verifies the UI
    in their dev server.

- Navbar bottom border removal â€” UI tweak:
  - Removed the `border-b` class from the public navbar `<header>` in
    `frontend/src/components/navbar.tsx` and the `border-b` from the mobile
    slide-out menu's `SheetHeader`. A briefly added `shadow-sm` was also removed.
    The glass effect (`backdrop-blur`, translucent `bg-background/95` and
    `supports-[backdrop-filter]:bg-background/60`) was replaced with a solid
    `bg-background`. The navbar is now flat and opaque: no border, shadow, or
    blur; layout and stickiness are unchanged.

- Dark Mode Removal â€” Full implementation (frontend):
  - Removed `components/theme-provider.tsx` and `components/mode-toggle.tsx`,
    plus every `ModeToggle` usage (public navbar desktop/mobile and the three
    dashboard headers). The app no longer applies a theme class and no longer
    follows the OS color scheme.
  - Removed the `.dark` token block from `index.css`; kept the class-based
    `@custom-variant dark` so shadcn/ui's built-in `dark:` utilities stay inert,
    and set `color-scheme: light` so native controls stay light.
  - Forced Sonner toasts to light (`components/ui/sonner.tsx`) and removed the
    now-unused `next-themes` dependency and lockfile entries.
  - Removed feature-level `dark:` overrides from order status badges, auth
    imagery, catalog banners, restaurant settings/public page, payment method
    and payment-result surfaces.
  - **Docs:** Updated `context/ui-context.md` (replaced the Dark Mode tokens with
    a light-only rule) and this tracker.
  - **Verification:** `pnpm exec tsc -b --noEmit` and `pnpm build` pass.
    Targeted ESLint reports only pre-existing errors (`PaymentMethods.tsx`
    explicit `any`, `UserDashboard.tsx` unused imports). The built CSS contains
    no `.dark` token block, no `prefers-color-scheme` rules, and the bundle has
    no `foodieflow-theme` reference. A headless Edge check against `vite
preview` confirmed the home page renders without a `dark` class on `<html>`
    and without theme-toggle controls. Remaining `dark:` selectors come from
    untouched shadcn/ui primitives and cannot activate because no `.dark` class
    is ever applied.
  - **Notes:** Primitive shadcn/ui files were left untouched per the code
    standards, apart from the local `sonner` wrapper, which had to drop
    `next-themes`; their `dark:` utilities are dead code gated behind `.dark`.

- `30-demo-data.md` â€” Full implementation (backend + frontend):
  - **Seed CLI:** Added `backend/src/scripts/seed-demo.ts` and `npm run seed:demo`. Default run is a pure upsert by natural keys (user email, restaurant owner, category/menu `{ restaurantId, name }`, address `{ userId, label }`, payment method `{ userId, token }`, fixed ids for orders/payments/notifications) and empties the demo cart without deleting it. `--reset` deletes only demo-scoped records. Passwords use bcrypt cost 10 and are reset on every run; the script prints counts and credentials.
  - **Dataset:** 3 approved restaurants in pincode `110001` (Spice Route, Bella Napoli, Burger Barn) with 4 categories and 8 menu items each, 9 orders / 8 payments covering every status, 6 notifications covering all 4 types, 2 addresses, 2 payment methods, empty cart and one `PENDING` payment that keeps the cart locked. Images are validated Pexels URLs.
  - **Caps:** Added `backend/src/utils/demo-limits.ts`: 10 restaurants total, 10 active categories per restaurant, 10 non-deleted menu items per restaurant. Enforced in services on create (and category reactivation) with `409`; env overrides `DEMO_MAX_RESTAURANTS`, `DEMO_MAX_CATEGORIES_PER_RESTAURANT`, `DEMO_MAX_MENU_ITEMS_PER_RESTAURANT`. Updates and deletes are not capped.
  - **Menu images:** `POST /menus` and `PUT /menus/:id` accept JSON with an optional `image` `http(s)` URL; non-http(s) URLs return `400`. Menu file upload and FormData payloads were removed. Profile-image upload remains multipart + Cloudinary; `deleteImage` ignores external URLs.
  - **Frontend:** Added `utils/url.ts`, `utils/demo-accounts.ts` and `components/demo-credentials.tsx`. Login pages show role-specific copyable credentials. `api/menu.api.ts` / `useMenuEditor` use typed JSON payloads; `MenuFormDialog` has a URL field, preview and inline validation with no file input; `MenuEditor` shows `n/10` counters.
  - **One-time cleanup:** Removed orphaned `Gordon's Bistro` and `Demo` plus their orphaned categories/items; `The Gourmet Hub` was preserved.
  - **Docs:** Updated `context/backend-architecture.md`, `context/frontend-architecture.md`, `context/architecture.md`, `backend-routes.md`, `README.md`, the feature 30 completion record and this tracker.
  - **Verification:** Backend `npx tsc --noEmit` and `npm run build` clean. Seed run twice left identical counts (5 users, 3 restaurants, 12 categories, 24 menu items, 9 orders, 8 payments, 6 notifications, 2 addresses, 2 payment methods) and preserved non-demo data; `--reset` reinserted only demo records. API smoke passed catalog (3 restaurants / 24 dishes), all logins, owner menu/orders, all order statuses, all notification types, admin revenue, pending checkout resume and cart lock, JSON image create/update, `ftp://` rejection, profile multipart upload and Pexels image content checks. Cap tests passed on the main database and a scratch database with lowered env limits; temporary records were removed. Frontend `npx tsc -b --noEmit`, targeted ESLint and `npm run build` clean. Headless Edge DOM verified the demo cards on all three login pages, guest Home/Menus rendering the demo restaurants/dishes with Pexels images, and the owner menu editor Quick Create dialog showing the URL field, no file input, `n/10` counters and item images.
  - **Notes:** The seed never deletes non-demo data and no schema field marks demo records. `npm run seed:demo -- --reset` works through the script's `npm_config_reset` fallback on npm versions that do not forward the custom flag. Demo credentials are evaluation-only; remove the card and rotate/delete the accounts before production.

- `29-customer-orders-notifications.md` â€” Full implementation (backend + frontend):
  - **Endpoint approvals:** Approved as instructed on 2026-11-23, following the feature 27/28 precedent: populated `GET /orders` / `GET /orders/:id` with breakdowns, `PUT /orders/:id/cancel`, `Payment.status = CANCELLED` and automatic customer order notifications.
  - **Order reads:** Customer order reads are owner-scoped, newest first, populate restaurant `name`/`imageUrl` and return legacy fallbacks (`subtotal ?? totalAmount`, `deliveryFee: 0`, `taxAmount: 0`). Malformed ids return `400`; foreign/missing orders return `404`.
  - **Cancellation:** `PUT /orders/:id/cancel` allows only `created` orders, cancels every still-`created` order in the linked payment group, sets the payment to `CANCELLED`, keeps the cart and returns `409 Order can no longer be cancelled.` after placement. Repeats return `alreadyCancelled: true` without duplicate notifications.
  - **Notifications:** Added `order-notification.service.ts` for `placed`, `accepted`, `rejected`, `preparing`, `out_for_delivery`, `delivered`, `cancelled` and `payment_failed`. Wiring runs after commits; failures are logged and never roll back or change HTTP responses. Success notifies once per restaurant order; failure once per payment group; idempotent repeats add nothing.
  - **Earnings:** Delivered restaurant earnings use `subtotal ?? totalAmount`; admin platform revenue remains gross `totalAmount`.
  - **Frontend data layer:** Extended `api/order.api.ts`; added `useCustomerOrders` (25 s visible-tab polling, optimistic cancellation with rollback, refresh/retry) and `useReorder` (sequential `CartContext` adds with skipped-item reporting).
  - **Shared order UI:** Added `components/user/orders/` card, status badge, timeline, details dialog, cancel dialog and payment banner; extended `utils/order-status.ts` with customer labels/groups/guards.
  - **Screens:** `/orders` is fully API-backed with desktop filters, mobile tabs, 5-per-page pagination, skeletons/empty/error states, details, cancellation, reorder and payment banners with URL cleanup. Dashboard `OrderHistory`/`DashboardOverview` reuse the shared hook/components, and Restaurant Public shows real latest-three previous orders for customers plus a guest sign-in prompt. Checkout now hands payment outcomes to `/orders` and the inline result screens were removed.
  - **Docs:** Updated `context/backend-architecture.md`, `context/frontend-architecture.md`, `context/architecture.md`, `backend-routes.md`, the feature 29 completion record and this tracker.
  - **Verification:** Backend `npx tsc --noEmit` clean; API smoke passed ownership/auth/validation, populated and legacy orders, split-group cancellation/idempotency, failed/success demo payments, notification counts, `409` after placement, owner lifecycle notifications and subtotal earnings. Frontend `npx tsc -b --noEmit` clean, targeted ESLint clean and `npm run build` succeeds. Static review confirmed no static orders, fake previous orders or direct `fetch` in the customer order surfaces. Headless Edge browser smoke passed 72/72 assertions (real list/pagination, filters, banners/URL cleanup, details, cancellation + exactly one notification, reorder, dashboard, previous orders/guest prompt, mobile tabs). The browser pass caught and fixed a filter defect: `Cancelled / Rejected` had included delivered orders; shared `CUSTOMER_CLOSED_ORDER_STATUSES` now scopes both Cancelled filters. Typecheck, ESLint and build were re-run clean after the fix. Temporary smoke data was removed and the database restored to 3 users / 3 restaurants / 3 menu items with no orders, payments, carts or notifications.
  - **Notes:** The optional unread notification badge was skipped. Guests see a sign-in prompt instead of a hidden previous-orders panel. No new Notification fields, unapproved endpoints, refunds, pushed notifications or post-placement cancellation were added.

- `28-cart-checkout-payment.md` â€” Full implementation (backend + frontend):
  - **Endpoint approvals:** All proposed changes were approved as instructed on 2026-11-23 (following the feature 27 precedent): enriched `GET /cart`, cart mutation guard while a payment is pending, server-revalidated `POST /checkout`, idempotent checkout resume, `Order` breakdown fields, `GET /payments/:id`, `POST /payments/:id/demo-confirm`, secret-verified `POST /payments/webhook` and the protected `/cart` route.
  - **Pricing:** Added `backend/src/utils/pricing.ts` as the only money-math source. Each restaurant order uses that restaurant's `deliveryFee` (falling back to `DELIVERY_FEE_PER_RESTAURANT`, default `2.99`), tax from `TAX_RATE` (default `0.05`) and totals rounded to two decimals. `itemCount` counts all quantities, including unavailable lines; totals exclude unavailable lines.
  - **Models:** `Order` gained `subtotal`, `deliveryFee`, `taxAmount` and `deliveryInstructions` (max 300). Legacy orders use `subtotal ?? totalAmount` and `deliveryFee ?? 0` fallbacks.
  - **Cart backend:** `cart.service.ts` rehydrates current name/image/price (and persists them), returns per-restaurant groups + summary + `pendingPayment`, keeps unavailable items visible but excluded, enforces quantity `1â€“99` and returns `409 Complete or cancel the pending payment before changing the cart.` on every mutation while a payment is pending.
  - **Checkout backend:** Revalidates name/phone, address ownership, cart contents, restaurant approval/activity and item availability/deletion. Creates one immutable order per restaurant with price/address snapshots and delivery instructions, one `PENDING` payment, returns `resumed: true` for an existing pending payment and never clears the cart.
  - **Demo payment backend:** Added shared `finalizePayment`, customer-owned `GET /payments/:id` and `POST /payments/:id/demo-confirm` (guarded by `ENABLE_DEMO_PAYMENTS=true`). `SUCCESS` marks orders `placed` and clears the cart; `FAILED` cancels `created` orders and keeps the cart; duplicate calls are idempotent (`alreadyProcessed: true`). `POST /payments/webhook` now requires a constant-time-checked `x-mock-webhook-secret`.
  - **Transactions:** Added `utils/transactions.ts`. Replica sets/mongos run real transactions; standalone MongoDB in development uses a warning + compensating rollback; production fails closed. The local standalone database uses the development fallback.
  - **Frontend data layer:** Added `api/cart.api.ts`, `api/checkout.api.ts`, `api/payment.api.ts`, `context/CartContext.tsx` + `context/cart-context.ts`, `hooks/useCart.ts` and `hooks/useCheckout.ts`.
  - **Frontend cart:** Rewrote `cart-page.tsx` with backend groups/totals, skeletons, unavailable warnings, pending-payment banner/mutation lock, quantity/remove/clear actions, clear confirmation, empty/error/retry states and the mobile footer. Rewrote `checkout-page.tsx` with the profile gate, address selector, delivery instructions, demo payment selector, backend totals, pending resume, demo dialog, success/failure screens and retry.
  - **Add-to-cart and nav:** Added `AddToCartButton`; `DishCard` uses it (Menus catalog and Restaurant Public). Removed the transitional `order-cta.tsx`. Navbar and bottom nav read `CartContext.itemCount`. Deleted `utils/cart-storage.ts`, `utils/dishes.ts` and all `foodieflow_cart` writes. Signup preserves `location.state`; customer `401`s redirect to `/login` without changing owner/admin portals. **Superseded by the guest-cart entry above:** guests now add to a localStorage cart, `/cart` is guest-accessible, and `/checkout` remains customer-only.
  - **Docs:** Updated `context/backend-architecture.md`, `context/frontend-architecture.md`, `context/architecture.md`, `backend-routes.md`, `backend/.env.example` and the feature 28 completion record.
  - **Verification:** Backend `npx tsc --noEmit` clean; 106 API smoke assertions passed (cart math/grouping, unavailable handling, validation, split checkout, resume/idempotency, demo success/failure/idempotency, cart clearing/retention, webhook secrets, ownership, 400/401/404). Demo-disabled endpoint returned `404`. Frontend `npx tsc -b --noEmit` clean, targeted ESLint clean and `npm run build` succeeds. Headless Edge browser smoke passed 73 assertions (guest prompt, protection, cart/totals, unavailable, profile gate, addresses/instructions, demo failure/success, pending lock/resume, badge, order history, logout). Integration smoke passed 25 assertions (owner sees the paid split order and completes the lifecycle; admin orders/stats include it). Temporary data was removed and the database restored to 3 users / 3 restaurants / 3 menu items with no orders, payments or carts.
  - **Notes:** Endpoint approvals are recorded in Architecture Decisions below. Demo payments are enabled locally via the gitignored `backend/.env`; `.env.example` documents safe defaults. Unpaid-order cancellation and automatic notifications were subsequently delivered by feature 29. No optimistic quantity updates are used so the client never duplicates pricing rules.

- `27-public-catalog.md` â€” Full implementation (backend + frontend):
  - **Endpoint approvals:** The specification's proposed changes are approved for implementation as instructed: `GET /restaurants` filters/sort/pagination/facets + response envelope, `GET /restaurants/search`, public guards on `GET /restaurants/:id`, category filter on `GET /restaurants/:id/menu`, `GET /menus` catalog envelope, owner restaurant fields and menu editor fields.
  - **Models:** `Restaurant` gained `cuisines`, `imageUrl`, `deliveryFee` (default `2.99`), `estimatedDeliveryTime` (default `30`); `MenuItem` gained `isVeg` (default `false`) and `tags` (default `[]`).
  - **Validation:** Added owner create/update rules for the new fields, FormData-aware `isVeg` parsing (`"true"`/`"false"`) and tags parsing (JSON array string or repeated values, trimmed + deduplicated), plus strict public catalog query schemas.
  - **Public API:** `GET /restaurants` now returns `{ restaurants, total, page, limit, totalPages, facets: { cuisines } }`; `GET /menus` returns `{ items, total, page, limit, totalPages, facets: { categories, priceRange } }`; public detail/menu return 404 for unapproved/inactive restaurants and 400 for malformed ids; responses never expose `ownerId`; all search input is regex-escaped; missing-field defaults are normalized for pre-existing documents.
  - **Owner surfaces:** Restaurant Settings edits cuisines, cover URL, delivery fee and delivery time; the menu form edits the veg flag and tags and the editor renders Veg/tag badges.
  - **Frontend data layer:** Added `utils/query-params.ts`, `utils/delivery-location.ts`, `utils/catalog.ts`, extended `api/restaurant.api.ts` and `api/menu.api.ts`, and added `useCatalogQuery`, `usePublicRestaurants`, `usePublicRestaurant`, `useMenuCatalog`, `useRestaurantSearch`, `useDebouncedValue` and `useDeliveryLocation`.
  - **Shared catalog UI:** Added typed `RestaurantCard`, `DishCard`, `CatalogOrderCta`, skeleton/empty/error states, pagination, filter controls and local placeholder assets.
  - **Public pages:** Home shows real approved restaurants with a location dialog; All Restaurants has URL-canonical filters, 350 ms debounced search, real cuisine facets, chips, reset and server pagination; Menus has real dishes with veg/category/price filters, real price bounds and server pagination; Restaurant Public renders real detail/menu, derived category tabs, local menu search, real address/delivery cards and a not-found state. All fake profiles, reviews, previous orders, maps and hardcoded arrays were removed.
  - **Ordering handoff:** Guests get **Sign in to order** with a full return path; authenticated users get a disabled **Ordering is being upgraded** control. Catalog pages no longer write to the legacy `localStorage` cart. `utils/dishes.ts` remains only for the untouched cart/checkout pages (feature 28 removes it).
  - **Docs:** Updated `context/backend-architecture.md`, `context/frontend-architecture.md`, `backend-routes.md` and the feature 27 completion record.
  - **Verification:** Backend `npx tsc --noEmit` clean; 57 API smoke assertions passed (filters, sorting, pagination, facets, escaping, visibility guards, malformed ids, menu filters, no `ownerId`). Frontend `npx tsc -b --noEmit` clean, targeted ESLint clean and `npm run build` succeeds.
  - **Browser smoke test:** Headless Edge against temporarily seeded data verified Home visibility/location, All Restaurants filters/chips/pagination/empty state, Menus veg/category/price filters/pagination/empty state, Restaurant Public detail/menu/guest CTA/not-found (unapproved, malformed and missing ids), and delivery pincode persistence. Seed data was removed afterwards (database restored to 3 restaurants / 3 menu items).
  - **Notes:** `GET /restaurants` and `GET /menus` changed from arrays to envelopes; no existing frontend consumer relied on the old shapes. Filters live in the URL and survive refresh/back-forward; `useCatalogQuery` retains previous facets while loading so controls do not flicker.

- `01-user-endpoint.md` â€” Full implementation:
  - Auth: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
  - Profile: `GET /users/me`, `PUT /users/me`, `POST /users/profile-image`
  - System: `GET /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`
  - Password hashing with Bcrypt, JWT in HTTP-only cookies
  - Address: `GET /addresses`, `POST /addresses`, `PUT /addresses/:id`, `DELETE /addresses/:id` (Ownership enforced)
- `02-resturant-endpoint.md` â€” Full implementation:
  - `POST /restaurant` â€” create restaurant
  - `GET /restaurant` â€” fetch all restaurants
  - `GET /restaurant/:id` â€” fetch single restaurant
  - `PUT /restaurant/:id` â€” update restaurant
  - `DELETE /restaurant/:id` â€” soft delete restaurant
  - `GET /restaurant/me` â€” fetch owner's restaurant
  - `PUT /restaurant/me` â€” update owner's restaurant
  - `GET /restaurant/orders` â€” fetch all orders for owner's restaurant
  - `PUT /restaurant/orders/:id/accept` â€” accept order
  - `PUT /restaurant/orders/:id/reject` â€” reject order
  - `PUT /restaurant/orders/:id/status` â€” update order status
  - `models/Order.ts` â€” created Order model with schema and status enums
- `03-menu-endpoint.md` â€” Full implementation:
  - `POST /menu` â€” create menu item (with Cloudinary upload)
  - `GET /menu` â€” fetch all menu items
  - `GET /menu/:id` â€” fetch single menu item
  - `PUT /menu/:id` â€” update menu item (and Cloudinary image)
  - `DELETE /menu/:id` â€” soft delete menu item and remove image from Cloudinary
  - `models/MenuItem.ts` â€” created MenuItem model
  - Added Cloudinary configuration and Multer upload middleware
- `04-customer-endpoint.md` â€” Full implementation:
  - `GET /restaurants?pincode=` â€” fetch restaurants by pincode
  - `GET /restaurants/:id` â€” fetch single restaurant
  - `GET /restaurants/:id/menu` â€” fetch restaurant menu
  - Cart Module (`/cart`, `/cart/add`, `/cart/update`, `/cart/remove`, `/cart/clear`)
  - Order Module (`POST /orders`, `GET /orders`, `GET /orders/:id`)
  - Checkout Module (`POST /checkout`) â€” Dedicated entry point for cart-to-order creation
  - Payment Module (`POST /payment/webhook`)
  - `models/Cart.ts` and `models/Payment.ts` created
- `05-admin-endpoint.md` â€” Full implementation:
  - `GET /admin/restaurants` â€” paginated restaurant fetching with approval filtering
  - `POST /admin/restaurants/:id/approve` â€” approve a restaurant
  - `POST /admin/restaurants/:id/reject` â€” reject a restaurant
  - `PUT /admin/restaurants/:id/deactivate` â€” deactivate a restaurant
  - Applied `authenticate` and `authorize('admin')` middleware to all admin endpoints
  - Architectural Improvements:
    - Centralized error handling with `AppError` class
    - Standardized response format `{ success, data/error }`
    - JWT stored in HTTP-only cookies
    - Role-based authorization middleware (RBAC)
- `07-navbar-ui.md` â€” Full implementation:
  - Built Navbar desktop layout with Logo on left and Cart (with dynamic badge count) and Profile dropdown (Login, Register, Become a Partner) on the right.
  - **Mobile Refinement**: Updated layout to show brand logo/text on the left and sandwich icon on the right for better accessibility.
  - Mobile sandwich menu displays "Login", "Sign Up" and "Become a Partner" links.
  - Added `BottomNav` component for mobile with Home, Categories, Cart, and Profile links/icons.
  - Set up React Router with `Home`, `Login`, and `Register` pages.
  - Implemented shared `Layout` with sticky Navbar, BottomNav, and responsive container.
  - Integrated `login-form` and `signup-form` shadcn blocks.
  - Created `utils/cn.ts` for consistent utility usage.
  - Configured design tokens in `index.css` (Orange theme).
- `08-hero-section.md` â€” Full implementation:
  - Created `HeroSection` component with a responsive, premium design.
  - **Mobile Refinement**: Implemented mobile-specific view (hidden hero image, persistent location selector with "delivering to" text, and optimized search bar/button).
  - Integrated high-quality gourmet food background image for desktop with hover effects.
  - Implemented a centered search card for desktop with single-line title, subtitle, and search/location inputs.
  - Applied design refinements: rounded corners (`rounded-xl`), shadow effects, and optimized typography.
  - Updated `Home` page to include the `HeroSection`.
- `09-categories.md` â€” Full implementation:
  - Built `Categories` section with **infinite horizontal looping** functionality.
  - Displayed quick categories: Pizza, Burgers, Pasta, Desserts, Drinks, and Healthy.
  - Implemented category cards with image backgrounds and text overlays (bottom-left).
  - Added functional navigation buttons (Left/Right arrows) for easier browsing.
  - Integrated high-quality food photography and reliable fallback mechanisms for visuals.
- `10-restaurants.md` â€” Full implementation:
  - Built `Restaurants` section with **infinite horizontal scrolling** functionality.
  - Implemented restaurant cards featuring:
    - High-quality imagery with star rating overlays and no top/side padding.
    - Restaurant name, cuisine types, and a formatted footer with `Clock` icon, delivery time, and fee.
    - Horizontal divider separating content from delivery info.
    - Floating navigation arrows (Left/Right) centered over cards with hover effects.
  - Integrated `Badge` component for ratings.
  - Updated `Home` page to include the `Restaurants` section.
- `11-Footer.md` â€” Full implementation:
  - Built `Footer` component with a responsive layout and dropdown selectors.
  - Used a light peach/orange theme (`bg-[#fff1eb]`) with dark text to match the design reference.
  - Custom SVG components for missing `lucide-react` brand icons (Facebook, Twitter, Instagram, Youtube).
  - Integrated `Footer` into the `Home` page layout.
- `12-menus-page.md` â€” Full implementation:
  - Built `MenusPage` component with a responsive layout featuring sidebar filters for desktop and drawer/sheet filters for mobile.
  - Implemented dish cards with 'veg/non-veg' badges, image, details, and dynamic cart add/remove counters.
  - Integrated dummy data and UI for pagination, sorting, search, and category filtering.
  - Updated `Navbar` to show a back button specifically for the `/menus` route on mobile devices.
  - Set up `/menus` route in `index.tsx`.
  - **Add-to-Cart with localStorage**: Created `utils/cart-storage.ts` utility for persisting cart items in `localStorage` (no state management). Cart state initializes from localStorage and syncs on every update.
  - **Toast Notifications**: Integrated Sonner toaster (fixed for Vite â€” removed `next-themes` dependency). Shows "[Dish name] added to cart" toast with a `ShoppingCart` icon at top-center on every add action.
  - **Category Navigation**: Clicking a category on the Home page navigates to `/menus?category=Name` and pre-selects the filter checkbox.

- `13-view-cart.md` â€” Full implementation:
  - Built `CartPage` component with responsive desktop and mobile layouts.
  - Implemented grouped display of cart items by restaurant.
  - Developed an order summary card with dynamic subtotal, tax, and delivery fee calculations, plus a mock coupon system.
  - Added a "Recommended for you" section dynamically filtering out current cart items.
  - Used `localStorage` for robust state persistence without a backend.
  - Integrated `sonner` for user-friendly toast notifications on all cart operations (add, remove, quantity change, empty cart).
  - Set up `/cart` route in `index.tsx`.

- `14-checkout.md` â€” Full implementation:
  - Built `CheckoutPage` component with responsive desktop and mobile layouts.
  - Implemented delivery details card with address and delivery instructions (textbox).
  - Developed a payment methods card featuring selectable radio-style options (Credit/Debit Card, Cash on Delivery).
  - Designed an order summary card displaying the items from the cart, subtotal, taxes, delivery fee, and total.
  - Included a functional "Place Your Order" button and a fixed bottom footer for mobile users.
  - Integrated `lucide-react` icons and a back navigation button.
  - Set up `/checkout` route in `index.tsx`.

- `15-order-page.md` â€” Full implementation:
  - Built `OrderPage` component with a premium, structured card design (Header, Body, Footer).
  - Implemented desktop sidebar filters ("All Orders", "Orders in Progress", "Delivered", "Cancelled").
  - Implemented mobile toggle/tab buttons ("Active Orders", "Past Orders").
  - Order cards feature meta-info (ID, Date), status badges, high-quality images, and contextual action buttons.
  - Designed a functional pagination component using `lucide-react` icons and Shadcn UI buttons.
  - Set up `/orders` route in `index.tsx`.

- `16-admin-dashboard.md` â€” Full implementation:
  - Added shadcn components including `dashboard-01` block elements.
  - Built `AdminDashboard` page with `SidebarProvider` for desktop layout and a bottom navbar for mobile.
  - Created modular sub-components in `src/components/admin/`:
    - `DashboardOverview` (Metrics, Approval Queue, Recent Activity)
    - `UserManagement` (User table with search/filter UI)
    - `OrderManagement` (Order table with status badges)
    - `RestaurantManagement` (Restaurant directory)
    - `AnalyticsView` and `SettingsView`
    - `AddRestaurantWizard` (3-step form for basic info, address, and agreement)
  - Set up `/admin-dashboard` route in `index.tsx`.

- `17-user-dashboard.md` â€” Full implementation:
  - Built `UserDashboard` page with a side-by-side layout (Nav card on left, Content on right) for desktop.
  - Implemented modular dashboard components in `src/components/dashboard/`:
    - `PersonalInfo` (Profile details, default address card, and recent orders table)
    - `OrderHistory` (Tabbed filtering for Pending/Completed/Cancelled orders with status badges)
    - `SavedAddresses` (Address cards with default badge and management actions)
    - `PaymentMethods` (Secure card management cards with mock save functionality)
    - `Notifications` (System and promotional notifications with unread indicators)
    - `DashboardNav` (The "My Accounts" card used for sub-navigation)
  - Handled responsive layout: Stacked vertical layout for mobile with bottom navigation icons.
  - Set up `/profile` and `/user-dashboard` routes in `index.tsx`.
  - Integrated `searchParams` for deep-linking to specific dashboard tabs.

- Password Reset Flow â€” implementation :
  - `POST /auth/forgot-password` â€” generic `200`; issues a one-hour token only
    when the development capability is enabled, and never returns it over HTTP
  - `POST /auth/reset-password/:token` â€” validates the token atomically and
    updates the password, revoking existing sessions
  - Added `resetPasswordToken` and `resetPasswordExpires` to the `User` model
  - Added validation schemas in `validation.ts`
  - Fixed TypeScript type mismatch in `auth.controller.ts`
- Health Check â€” Implementation:
  - `GET /api/health` â€” Returns application status, uptime, and database connectivity.
  - Documented in `backend-routes.md` and `payload-sample.md`.
- Search Functionality â€” Implementation:
  - `GET /api/restaurants/search?q=...` â€” Searches both restaurants and menu items using regex.
- Restaurant Earnings Summary â€” Implementation:
  - `GET /api/restaurants/earnings` â€” Aggregates total revenue from delivered orders for owners.
- Advanced Discovery Filtering & Sorting â€” Implementation:
  - Updated `GET /api/restaurants` to support `minRating` filtering and `sort` (name/rating).
- Stability & Security Enhancements â€” Implementation:
  - **Environment Validation**: Added startup check for all critical `.env` variables to prevent misconfiguration.
  - **Security Strictness**: Refactored `Address`, `Cart`, and `Order` controllers to strictly use JWT-derived `userId`, eliminating potential ID spoofing via request body/query.

- `18-restaurant-dashboard.md` â€” Full implementation:
  - Built `RestaurantDashboard` page with `SidebarProvider` for desktop layout and a bottom navbar for mobile.
  - Created modular sub-components in `src/components/restaurant/`:
    - `DashboardOverview` (Metrics, Recent Orders, Top Items)
    - `LiveOrders` (Tabbed/Column view for Live, Preparing, and Ready orders)
    - `OrderHistory` (Detailed order log with status badges)
    - `MenuEditor` (Menu management UI with category filters)
    - `Settings` (Restaurant profile and address management)
    - `RestaurantSidebar` (Dedicated sidebar for restaurant owners)
  - Implemented responsive layout:
    - Desktop: Sticky sidebar with active tab highlighting.
    - Mobile: Top navbar with sandwich icon (Sheet) and bottom navigation for quick access.
  - Set up `/restaurant-dashboard` route in `index.tsx`.

- `19-menu-editor.md` â€” Full implementation:
  - Developed the complete, modular `MenuEditor` component in `src/components/restaurant/MenuEditor.tsx` aligning strictly with design specs.
  - Implemented the desktop left sidebar layout displaying all categories, with an interactive custom `+` trigger button opening a dialog to add new categories.
  - Built the new food item creation form with input fields for Name, Price, Description, and image upload simulator inside a beautifully rounded modal window.
  - Designed highly responsive item cards with custom tags (Spicy, Vegetarian, Popular, Seafood), prices, and functional available/sold-out toggle switches.
  - Implemented real-time search filtering within selected categories with gorgeous zero-state search fallback screens.

- Dashboard Separation Refactor â€” Full implementation:
  - Created `src/components/user/` as the dedicated namespace for all User/Customer dashboard components.
  - Renamed `DashboardNav` â†’ `UserNav` (`components/user/UserNav.tsx`) to remove naming ambiguity.
  - Moved all 5 user dashboard content components (`PersonalInfo`, `OrderHistory`, `SavedAddresses`, `PaymentMethods`, `Notifications`) from the generic `components/dashboard/` into `components/user/`.
  - Created `components/admin/AdminSidebar.tsx` â€” extracted and namespaced from the generic `app-sidebar.tsx`.
  - Updated `pages/UserDashboard.tsx` to import all components from `@/components/user/`.
  - Updated `pages/AdminDashboard.tsx` to use `AdminSidebar` instead of `AppSidebar`.
  - Deleted 15 orphaned shadcn scaffold files: `app-sidebar.tsx`, `section-cards.tsx`, `site-header.tsx`, `chart-area-interactive.tsx`, `data-table.tsx`, `nav-main.tsx`, `nav-user.tsx`, `nav-documents.tsx`, `nav-secondary.tsx`, and all 6 files from `components/dashboard/`.
  - **Mobile UI Unification**:
    - Implemented a consistent "Header + Bottom Nav" pattern across all three dashboards for mobile.
    - **User Dashboard**: Added a 4-tab bottom navbar (Profile, Orders, Addresses, Payment), removed the "hub-and-spoke" inline list menu, and simplified the top header.
    - **Restaurant Dashboard**: Added a 4-tab bottom navbar (Dashboard, Orders, Menu, Settings), hid the sidebar trigger on mobile, and wired the header icons to relevant tabs.
    - **Admin Dashboard**: Refined mobile layout by hiding the redundant sidebar trigger and tightening the top header.
  - TypeScript: zero errors post-refactor (`tsc --noEmit` clean).

- `25-Restaurant-dashboard.md` â€” Full API Wiring Implementation:
  - Created `src/api/restaurant.api.ts` and `src/api/menu.api.ts` clients.
  - Wired `DashboardOverview.tsx` to display real-time earnings and order counts.
  - Wired `Settings.tsx` for updating core restaurant profile information via `GET /restaurant/me` and `PUT /restaurant/me`.
  - Wired `LiveOrders.tsx` to handle the real-time order lifecycle (`PENDING` -> `ACCEPTED` -> `PREPARING` -> `HANDED_OFF`) with accept, reject (including reason notes), and status advance actions.
  - Wired `OrderHistory.tsx` to filter and display historical records (`DELIVERED`, `CANCELLED`, `REJECTED`).
  - Wired `MenuEditor.tsx` to execute full CRUD operations against `MenuItem` collections, including native `FormData` handling for Cloudinary image uploads.
  - Integrated `sonner` toasts for all API feedback and error handling.

- Auth Portal Role Guard & Restaurant Logout Bug Fix:
  - Extended `AuthContext.login()` with an optional expected role guard that clears the HTTP-only cookie and frontend auth state when credentials are submitted through the wrong portal.
  - Enforced customer-only login at `/login`, restaurant-owner-only login at `/restaurant/login`, and admin-only login at `/admin/login`.
  - Kept wrong-portal login errors generic so the UI does not reveal account role information.
  - Updated restaurant dashboard logout to use shared `AuthContext.logout()` so both backend cookie state and frontend auth state are cleared before redirecting to `/restaurant/login`.
  - Made the restaurant sidebar logout control an explicit button and close the mobile sidebar before logging out.

- Home Categories Carousel Arrows:
  - Replaced the always-visible desktop arrows in the Quick Categories section with viewport-aware arrows.
  - Arrows now render only when the category grid actually overflows its container, and hide again when a resize makes every category fit.
  - Left/right arrows disable at the scroll edges, and scroll state is kept in sync via `ResizeObserver`, window resize, and container scroll listeners.
  - Removed the old breakpoint-based (`hidden md:flex`) arrow visibility in `categories.tsx`.

- Cart Toast De-duplication Bug Fix:
  - Moved cart persistence and toast notifications out of React state updater callbacks in `menus-page.tsx`, `cart-page.tsx`, and `RestaurantPublic.tsx`.
  - Prevented React StrictMode from firing duplicate add/remove cart toast messages while preserving localStorage cart updates and navbar cart badge refresh events.
  - Removed an extra manual `cartUpdated` dispatch from reorder flow because `saveCartToStorage()` already emits the cart update event.

## In Progress

- None.

## Next Up

- Visual review of the desktop hero (swoosh, bottom wave, transparent home
  navbar, image blend) before finalising the design.
- Visual review of the redesigned dashboard shell and overviews (customer,
  admin and restaurant) against the supplied reference.
- Visual review of the navbar profile button (initials/photo instead of the
  generic icon) and the dropdown without the customer role pill.
- Visual review of the guest cart, the flat card refresh, the `/menus` filter,
  toolbar and pagination shadows, the 4-column dish grid, and the redesigned
  auth pages.
- Visual review of the redesigned Saved Addresses tab (compact flat cards,
  icon actions and the new delivery-location dialog).
- Await the next feature specification.
- Run the full frontend lint when the unrelated pre-existing lint errors are
  addressed.

## Open Questions

- None. The guest cart, the catalog/`/menus` refinements and the auth redesign
  are implemented; final visual review is by the user.

## Architecture Decisions

- **CI is validation-only (2026-11-30):** `.github/workflows/ci.yml` runs
  typecheck, lint, build, and tests on pull requests and pushes to `main`. It
  must not add deployment jobs, environment secrets, or Render/Vercel hooks;
  deployment stays manual/external. Keep the Node/pnpm versions aligned with
  `backend/Dockerfile` and cache `MONGOMS_DOWNLOAD_DIR` when changing the
  `mongodb-memory-server` version.

- **Structured runtime logging (2026-11-30):** Backend runtime logs go through
  `utils/logger.ts`, never `console.*`. One JSON object per line with `level`,
  `time`, `message`, and redacted context; `warn`/`error` write to `stderr`.
  `LOG_LEVEL` is `debug`|`info`|`warn`|`error`|`silent` (default `debug` in
  development, `info` in production, `silent` in tests). Request logs come from
  `requestLogger` and use the `requestId` middleware, omit query strings, and
  include `userId` when authenticated. CLI tools (seed, `DEBUG_ROUTES`) may use
  `console.*` because their output is for a human terminal.

- **CORS is a fail-closed allowlist (2026-11-30):** `utils/cors.ts` normalises
  comma-separated `FRONTEND_URL` values to bare origins; malformed values are
  ignored with a warning. Production has no localhost fallback and refuses to
  start without a valid HTTPS allowlist. Preview domains must be added through
  anchored `CORS_ORIGIN_PATTERNS`, never a credentialed wildcard. Do not return
  to `FRONTEND_URL || 'http://localhost:5173'`.

- **Frontend API error contract (2026-11-30):** `apiClient` reads the body as
  text before parsing, preserves the real HTTP status for non-JSON responses,
  and exposes `ApiError.kind` plus `requestId`; transport failures use status
  `0`. Every request carries `X-Request-Id` and a 30-second abort timeout that
  callers can override with `timeoutMs`. Do not call `response.json()` or
  `fetch()` directly.

- **Resumable payment finalisation (2026-11-30):** Payment consistency uses a
  small state machine rather than best-effort rollback. Terminal status is
  `PENDING â†’ SUCCESS|FAILED|CANCELLED`, and `finalizationState` records whether
  the order/cart side effects are applied. The transaction path commits
  `COMPLETE` with the status change. The development-only standalone fallback
  claims `APPLYING`, applies idempotent writes, then marks `COMPLETE`; startup
  and lazy reads reconcile anything left in `APPLYING`. Do not reintroduce a
  terminal status without a recovery path, and keep the production replica-set
  guard: reconciliation provides eventual consistency, not atomicity.

- **Dashboard shell (2026-11-27):** All three authenticated dashboards share
  one shell: orange square brand tile with a single-line title, a neutral
  `Back to Home` row, rounded nav rows with a peach active state and a primary
  tint on hover, an orange Logout in the footer, and a 56px top bar whose
  active-section label carries a 2px primary underline. `Back to Home` must not
  carry the active background, otherwise it looks selected alongside the real
  active tab. Dashboard content sits on `bg-background` (not `bg-muted`).
  Overview cards and the customer order surfaces use `shadow-sm` with no
  border (`rounded-2xl`); section titles use a peach circular icon tile where
  one exists.

- **Navbar account affordance (2026-11-27):** The public navbar profile
  trigger is icon-only. Authenticated users see their profile photo or
  initials; guests see the generic `UserCircle`. Do not add the user's name as
  text to the navbar (it was tried and rejected as clutter); the name and email
  live in the dropdown header. The role pill is shown only for Partner and
  Admin accounts, never for Customer.

- **Guest cart (2026-11-27):** Guests can add items without an account. Their
  cart lives in `localStorage` as `{ menuItemId, quantity }` and is priced only
  by the public `POST /cart/quote`; the browser never computes totals. On
  sign-in the local cart is merged through `POST /cart/merge` and cleared only
  after success. Ordering (`/checkout`) still requires a customer session;
  `/cart` is guest-accessible via `ProtectedRoute allowGuests`.
- **Card elevation (2026-11-27):** Customer-facing cards are flat: no outer
  border, ring, or shadow. `shadow-sm` is reserved for cart-page cards, the
  `/menus` filter panel, results toolbar, and bottom pagination, the auth
  pages (`/login`, `/register`, `/restaurant/login`, `/restaurant/register`,
  `/admin/login`), their demo-credentials cards, all three dashboard overview
  cards, the Saved Addresses tab cards/empty state and the customer order
  surfaces (`/orders` cards, filter panel, empty state). Dashboard/order cards
  drop the border and rely on `shadow-sm` + `rounded-2xl`. Admin and restaurant
  dashboards may keep a flat `border` with `shadow-none`.
- **Auth login layout (2026-11-27):** `/login`, `/restaurant/login` and
  `/admin/login` center the login card in a balanced three-column grid
  (`minmax(250px,1fr) / minmax(0,960px) / minmax(250px,1fr)`, `gap-4`). At
  `xl` the 230px demo-credentials card is right-aligned in the left column so
  it sits 16px from the login card; below `xl` it stacks under the form. The
  outer columns must stay equal so the login card remains centered.
- **`/menus` layout (2026-11-27):** Desktop uses a fixed 220px / 240px / 260px
  sidebar at `lg` / `xl` / `2xl`, with the content filling the remaining
  space. The dish grid is 3 columns at `lg` and 4 at `xl`, so the price and
  fixed 88px stepper do not crowd at 1024â€“1279px.

- **Select dropdown positioning (2026-11-25):** The shared
  `components/ui/select.tsx` defaults `SelectContent` to `position="popper"`
  with `sideOffset={0}` and no extra translate offset. Dropdowns open below the
  trigger or above it when space is short, never item-aligned, and render flush
  against the trigger. Feature code should not re-specify these props.

- **Light-only UI (2026-11-24):** Dark mode was removed. There is no theme
  provider, theme toggle, or `.dark` token set. `.dark` is never applied, so
  shadcn/ui dark utilities are inert; do not add feature-level `dark:`
  overrides. Toasts are forced to light and `color-scheme` is pinned to light.

- **Feature 30 demo data (2026-11-23):** Demo data is seed-only and bounded.
  Caps are 10 restaurants, 10 active categories per restaurant and 10
  non-deleted menu items per restaurant; they are enforced in backend services
  on create/reactivation and return `409`. No schema flag marks demo records.
- **Seed ownership:** `backend/src/scripts/seed-demo.ts` is the only writer of
  demo records. The default run upserts by natural keys; `--reset` deletes only
  demo-scoped records. Non-demo data is never deleted.
- **Menu images are URLs:** `POST /menus` / `PUT /menus/:id` accept JSON with an
  optional `http(s)` image URL; menu file upload was removed. Cloudinary remains
  only for profile-image uploads.
- **Demo credentials:** Customer and restaurant-owner credentials are shown on
  their login pages for evaluator walkthroughs. Admin credentials are privately
  provisioned and are not displayed. Keep walkthrough data isolated from real
  customer data.

- **Feature 29 endpoint approvals (2026-11-23):** Approved as instructed
  following the feature 27/28 precedent: populated customer order reads,
  `PUT /orders/:id/cancel`, `Payment.status = CANCELLED` and automatic customer
  order notifications. No additional endpoints or Notification fields were
  added.
- **Unpaid cancellation:** Only `created` orders can be cancelled. Cancelling
  one order cancels every still-`created` order in its payment group, marks the
  payment `CANCELLED`, keeps the cart and is idempotent. `placed` and later
  statuses return `409`. Ownership is always derived from the session.
- **Order notifications:** Created after the order/payment transition commits,
  scoped to the customer and best-effort. Failures are logged and never roll
  back state or alter the API response. Idempotent repeats do not duplicate.
- **Earnings vs gross revenue:** Restaurant earnings count delivered food
  subtotals (`subtotal ?? totalAmount`); admin platform revenue continues to
  count gross `totalAmount`.
- **Order polling:** `useCustomerOrders` polls active orders every 25 seconds
  only while the document is visible, pauses in hidden tabs and stops once every
  order is terminal. Dashboard consumers disable polling.

- **Feature 28 endpoint approvals (2026-11-23):** Approved as instructed
  following the feature 27 precedent: enriched `GET /cart`, the pending-payment
  cart mutation guard, server-revalidated `POST /checkout`, idempotent checkout
  resume, `Order.subtotal/deliveryFee/taxAmount/deliveryInstructions`,
  `GET /payments/:id`, `POST /payments/:id/demo-confirm`, secret-verified
  `POST /payments/webhook` and the protected `/cart` route.
- **Backend-owned pricing:** `utils/pricing.ts` is the only money-math source.
  The restaurant's `deliveryFee` wins (env fallback `2.99`), tax comes from
  `TAX_RATE` (default `5%`) and totals round to two decimals at the final step.
  The frontend displays only backend values and never computes fees or tax.
- **MongoDB-backed cart:** Cart state lives in MongoDB and is exposed through
  `CartContext`; `localStorage` is no longer a cart source of truth. The cart
  rehydrates current menu names/images/prices on every read and persists
  refreshed values.
- **Pending-payment lock:** A single `PENDING` payment blocks cart mutations
  with `409` and makes checkout return the existing payment (`resumed: true`).
  This prevents duplicate orders and cart drift.
- **Payment finalization:** `finalizePayment` is shared by demo-confirm and the
  webhook. Success clears the cart; failure cancels `created` orders and keeps
  the cart. Only the server transitions payment/order states.
- **Demo payment flag:** `ENABLE_DEMO_PAYMENTS` must be exactly `true`; the
  endpoint returns `404` otherwise. `MOCK_WEBHOOK_SECRET` is required for the
  webhook and compared in constant time.
- **Transaction fallback:** Production requires a replica set/mongos and fails
  closed if transactions are unavailable. Development on standalone MongoDB
  uses a resumable `finalizationState: 'APPLYING'` claim plus startup/lazy
  reconciliation with a warning, so local checkout can be exercised without
  leaving terminal payments with stale orders.

- **Centralized Error Handling**: Introduced `AppError` and a global error middleware to ensure all errors follow a consistent `{ success: false, error: message }` format and appropriate HTTP status codes.
- **JWT Storage**: JWTs are now stored in **HTTP-only cookies** for better security against XSS, as per the project architecture guidelines.
- **Zod Validation**: Standardized validation at the route level using a reusable `validate` middleware, ensuring all inputs are checked before reaching services.
- **Address Ownership**: Implemented user-scoped logic in `address.service.ts` to ensure users can only manage their own addresses.
- **Cloudinary Integration**: Used Cloudinary and Multer for profile-image uploads. Menu item images are URL-only as of feature 30.
- **Public Catalog Envelopes**: `GET /restaurants` and `GET /menus` now return
  paginated envelopes with facets instead of plain arrays. Public responses
  select an explicit field allow-list, never expose `ownerId`, and normalize
  missing legacy fields so older documents remain displayable.
- **Catalog URL State**: Public catalog filters are stored in URL search params
  and are the single source of truth. Search text updates the URL per keystroke
  but only the API query is debounced (350 ms).

- Refined `Categories` component in `frontend/src/components/categories.tsx` to strictly match `09-categories.md` requirements:
  - Updated category list (added Drinks, removed Sushi).
  - Implemented responsive design: rectangular cards with text overlays for desktop, circular images with labels for mobile.
  - Positioned navigation arrows to float over categories for better desktop UX.
  - Fixed "jumping effect" on arrow buttons by wrapping them in centered containers and preventing scroll reset logic during animations.
  - Ensured infinite horizontal looping logic is maintained and optimized.
- Refined `Restaurants` component in `frontend/src/components/restaurants.tsx` to match revised `10-restaurants.md` requirements:
  - Updated restaurant list to popular brands (Domino's, KFC, etc.).
  - Implemented vertical list layout for mobile and horizontal scroll for desktop.
  - Positioned navigation arrows (Chevrons) to float over the cards and vertically centered to the whole card height, matching the Categories component's layout.
  - Implemented RestaurantCard using shadcn/ui Card for better visual consistency and shadows.
  - Updated image aspect ratio to 4:3 and ensured no top/side padding for a "full" look.
  - Added underline and hover effects to "See All" action.
  - Added badges (popular, new, free delivery) as small corner boxes, heart icon overlays, and improved typography for name/rating/cuisine.
  - Optimized layout for mobile-first responsiveness with increased spacing between vertical cards.

- `20-Login.md` â€” Full implementation:
  - Created elegant and modern dedicated portal pages for Restaurant Owners (`/restaurant/login` and `/restaurant/register`) and Administrators (`/admin/login`).
  - Implemented premium user interface designs utilizing shadcn/ui components (`Card`, `Input`, `Label`, `Select`, `Checkbox`) alongside custom layouts and vibrant culinary/server backgrounds.
  - Retained the existing, familiar customer login/signup layouts at `/login` and `/register`, and introduced a sleek, professional portal switcher footer to both views, linking all three gateways seamlessly.
  - Built interactive form states and input validation for all forms with loading icons and simulated API delay.
  - Added custom success toast notifications using the `sonner` library on successful logins/signups.
  - Wired redirect destinations: logging in as a customer routes to the User Dashboard (`/user-dashboard`), partner routes to the Restaurant Dashboard (`/restaurant-dashboard`), and administrator routes to the Admin Dashboard (`/admin-dashboard`).
  - Modified the header `Navbar` component (desktop and mobile responsive) to direct the "Become a Partner" action specifically to `/restaurant/register`.
  - Confirmed 100% clean compilation across all new routes and components with zero build or TypeScript errors.

- `21-restaurant-public-page.md` â€” Full implementation:
  - Created a deep, high-fidelity public restaurant portal (`src/pages/RestaurantPublic.tsx`) loaded with rich merchant profiles (name, logo, rating, and delivery stats).
  - Integrated an interactive category-filterable shopping menu grid utilizing `localStorage` cart caching and dynamic window notifications to automatically update the global navigation badge.
  - Implemented an elegant Live Coordinate Satellite Grid Compass Map tracking HUD with reactive zoom indicators and WGS 84 spatial references.
  - Formed a dedicated "Previous Orders" sidebar panel displaying customer history, status trackers, and an interactive "Reorder" action button to load cart caches.
  - Applied strict shadcn container tokens with `!py-0` class overrides to completely eliminate the white padding gap above dish images.
  - Developed full mobile responsiveness: optimized text wrapping, stacked layouts, floating bottom bar, and overflow-x scrolling tabs with zero horizontal scrolling.
  - Wired Popular Restaurant cards on the homepage to route to `/restaurant/:id`.
  - Developed the **All Restaurants Directory** page (`src/pages/AllRestaurants.tsx`) at path `/restaurants`:
    - Responsive layout with left-hand filter sidebar for desktop and sliding sheet overlay drawer for mobile screen constraints.
    - Filtering by name/cuisines search, checkbox multiple selections, minimum star rating buttons, only-free-delivery, and fast-delivery.
    - Sorting by rating and delivery time, showing reactive search query indicators and total matches counters.
    - Custom pagination (6 items per page) with beautiful numbered buttons and disabled arrow controls across a rich database of 12 partner restaurants.
    - Wired the "See All" button on the homepage to navigate to this new page.
  - Modernized the **Menus Food Catalog** page (`src/components/menus-page.tsx`) at path `/menus` to match the exact high-fidelity design:
    - Added the gorgeous upper peach-orange header banner card with statistics and active location indicator.
    - Responsive split column layout with desktop filters sidebar and mobile sheet overlay drawer.
    - Developed search query filters, Vegetarian/Non-Vegetarian checkboxes, multiple category selectors, rating badges, price brackets, and a red 'Reset Filters' trigger.
    - Integrated standard `FoodCard` elements arranged in a dense, identical 3-column layout on desktop.
    - Preserved active `localStorage` cart counts, pop-up toasts, and counter buttons.
    - Added visual pagination ('Showing page X of Y') with numbered buttons supporting a rich database of 12 dishes.
    - Wired homepage Quick Categories section header to feature a matching "See All" button routing here.
  - Confirmed 100% clean type checks (`npx tsc --noEmit`) and perfect visual execution across all browser states.
  - Refined Mobile Navigation & Catalog UX:
    - Restructured mobile navigation on `/menus`: removed the static top-navbar back button, and introduced a floating circular back button styled identically to the restaurant public page's floating navigation control.
    - Resolved mobile "Categories" navbar click event behavior by routing the mobile bottom-nav icon path directly to `/menus`, providing seamless access to the full category-focused interactive catalog.
    - Added the matching premium floating mobile back button to the **All Restaurants** page (`src/pages/AllRestaurants.tsx`) at path `/restaurants` inside the upper orange banner card to unify navigation feel.
  - Homescreen Layout & Card Spacing Unification:
    - Unified restaurant card spacing on the homescreen (`src/components/restaurants.tsx`) on both desktop and mobile to use the **`gap-5`** grid layout, matching the exact spacing of the menus catalog page (mobile list gap reduced from a massive `gap-14` to `gap-5`).
    - Tightened spacing between the homepage sections (Searchbar, Quick Categories, and Popular Restaurants) on both mobile and desktop viewports, reducing vertical separation to build a gorgeous, premium, cohesive vertical flow.

- `22-login-wiring.md` â€” Full implementation:
  - Created centralized API client (`apiClient.ts`) ensuring `credentials: "include"` is supplied for secure HTTP-only cookie sessions.
  - Developed centralized `auth.api.ts` module with standard `login`, `register`, `logout`, and `getMe` requests.
  - Implemented robust `AuthContext` to manage and synchronize global user, role, and loading state across the application tree.
  - Implemented secure route barrier `ProtectedRoute` forcing unauthenticated guests back to their intended login portals while caching `location.state.from` routing metrics.
  - Displayed "Unauthorized Access" fallback panel with role rejection warnings for misaligned access tokens.
  - Configured layout router to wrap all dashboards and sensitive checkout pipelines in protected guards.
  - Re-wired Customer, Partner, and Admin Login/Signup forms away from local storage stubs and successfully mapped to synchronous backend operations.
  - Dynamically altered mobile and desktop Navbar links rendering contextual dashboard navigation depending on the authenticated role.
- 404 Not Found Page â€” Implementation:
  - Created a visually premium, responsive `NotFound` page (`frontend/src/pages/NotFound.tsx`).
  - Styled with custom Lucide icons (`AlertCircle`) and Tailwind classes.
  - Wired into `frontend/src/routes/index.tsx` as a catch-all route (`*`) underneath the global Layout for maximum consistency.
- `23-register.md` â€” Full implementation:
  - Extended `AuthContext` to provide distinct `registerCustomer` and `registerRestaurant` methods.
  - Implemented Customer Registration flow mapping to backend endpoint. Removed auto-login and redirected to login page on success. Added password confirmation validation.
  - Implemented Restaurant Owner Registration multi-step flow mapping to user and restaurant backend endpoints securely. Removed auto-login at the end and redirected to partner login on success. Added password confirmation validation.
  - Implemented Role-Based Login Redirection routing customers to `/`, restaurant owners to `/restaurant-dashboard`, and admins to `/admin-dashboard`.
  - Fixed application-wide Logout redirection to specifically route to the `/login` portal.

- **Bug Fix â€” Restaurant Registration (`POST /restaurant`):**
  - **Root Cause:** `backend/src/server.ts` was mounting the restaurant **owner** route handler (`restaurantRoutes`) at `/api/restaurants` (plural), but the frontend `AuthContext.registerRestaurant()` was calling `apiClient('/restaurant', ...)` (singular). This path mismatch caused Express to never match the `POST /restaurant` endpoint, returning the Vite HTML fallback page instead of JSON â€” which produced the `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` error on the frontend.
  - **Fix:** Changed the mount path in `server.ts` from `app.use('/api/restaurants', restaurantRoutes)` to `app.use('/api/restaurant', restaurantRoutes)`. The public discovery routes (`restaurantsRoutes`) remain correctly mounted at `/api/restaurants`.
  - **Verified:** End-to-end test confirmed user (`restaurantOwner` role) and linked restaurant record are correctly created in MongoDB. Frontend redirects to partner login on success.

- User Dashboard Polish & Feature Completion â€” Full implementation:
  - **Address Management:** Integrated full CRUD functionality into the `SavedAddresses` dashboard tab using the backend `/api/addresses` endpoint via a new API client.
  - **Dashboard Overview:** Redesigned the primary `?tab=personal` view into a unified `DashboardOverview` grid rendering the user's Personal Info, Default Address card, and top 3 Recent Orders spanning full-width below.
  - **Safe Deletions:** Engineered a reusable `ConfirmDeleteDialog` component powered by shadcn/ui. Wrapped all destructive dashboard actions (removing addresses, payment methods, notifications) inside this protected dialog to prevent accidental clicks.
  - **Scroll Restoration:** Implemented `react-router-dom` v6 `<ScrollRestoration />` provider at the root layout boundary to perfectly emulate native browser scroll-to-top and position restoration during SPA route navigation.
  - **Footer & Static Pages:** Constructed a unified `InfoPages.tsx` template engine and generated 11 responsive, highly-styled static pages (About Us, Careers, Contact, FAQs, Privacy Policy, etc.). Stripped dead anchor tags (`href="#"`) and the "Track Order" link from the Footer, replacing them with functional router `<Link>` elements mapped to the new info pages.
  - **Login UX Polish:** Integrated password visibility eye/eye-off toggle triggers across all login portal interfaces and resolved low-contrast text visibility bugs on authentication failure toasts.

- `25-Restaurant-dashboard.md` â€” Full API & Category Wiring Implementation:
  - **Settings UI & Sync:** Resolved schema mismatch by adding `state` to Zod validators on the backend, enabling successful profile updates.
  - **Change Password Card:** Integrated inline Change Password functionality within the Settings dashboard tab, complete with visibility toggle controls and clientside validation checks.
  - **Category Endpoint:** Created Category DB model, service methods, controllers, and Express routes scoped to the restaurant owner. Enabled unique categories per restaurant.
  - **Menu Editor Wiring:** Rewired frontend `MenuEditor.tsx` to dynamically query and manage categories. Updated food item creation modal to select from available categories and auto-assign `restaurantId` on the backend, securing the request pipeline.

- Restaurant & Admin Dashboard Toast and Safe Delete Polish:
  - **Mounted Toaster Component:** Added `<Toaster position="top-center" />` to both `RestaurantDashboard.tsx` and `AdminDashboard.tsx`. This enables all success, error, and status change toast notifications (such as settings updates, category additions, and menu item updates) to display correctly on the UI.
  - **Confirm Delete Dialogs:** Integrated the reusable `<ConfirmDeleteDialog />` component into the `MenuEditor.tsx` for deleting both categories and menu items, completely replacing browser-native `window.confirm` alerts.
  - **Safe Category Deletion:** Added validation checks to category deletion, preventing users from opening the confirmation dialog for non-empty categories. Shows a warning toast message directly when clicked.
  - **Settings Panel Optimizations:** Removed the redundant "Reset" button and implemented dirty-state tracking (`hasChanges`) on the restaurant settings profile form to disable the "Save Changes" button unless actual edits exist.
  - **Menu Editor Optimizations:** Added tracking for the original fields of menu items during edits to disable the "Update Item" button unless changes are made to the item's name, price, description, category, or a new image is selected.
- **Bug Fix â€” Category Soft-Delete / Re-create Conflict:**
  - **Root Cause:** `Category` deletion was a soft-delete (`isActive: false`), but the unique MongoDB index on `{ restaurantId, name }` still held the document. `createCategory` queried without filtering by `isActive`, so it found the soft-deleted record and incorrectly threw `'Category with this name already exists'`. Same issue existed in `updateCategory`'s rename uniqueness check.
  - **Fix â€” `createCategory`:** Now checks `isActive`. If a same-named record exists but is inactive, it is **reactivated** (and its description updated if provided) instead of throwing an error.
  - **Fix â€” `updateCategory`:** Added `isActive: true` to the rename uniqueness query so renaming a category to a previously-deleted name is no longer blocked.
  - Both backend changes verified with `npx tsc --noEmit` â€” zero errors.

- `25-Restaurant-dashboard.md` â€” Nested routing, order lifecycle and menu contract completion:
  - **Routing:** Replaced the tab-based `/restaurant-dashboard` shell with nested routes:
    `/restaurant/dashboard`, `/orders`, `/menu`, `/history`, `/settings`.
    The legacy `/restaurant-dashboard` path now redirects to `/restaurant/dashboard`.
    Login, navbar and sidebar/mobile navigation links were updated.
  - **Layout:** `RestaurantDashboard` is now a layout with `<Outlet />`, route-derived breadcrumbs, `NavLink` active states and a working Quick Create flow (`/restaurant/dashboard/menu?create=1`).
  - **Order contract:** The API keeps lowercase statuses; the UI displays uppercase labels (`placed` â†’ PENDING, `out_for_delivery` â†’ HANDED_OFF). `created` orders are excluded from the owner order list.
  - **Order lifecycle:** `accept` now moves `placed` â†’ `accepted`; a separate "Start Preparing" action moves `accepted` â†’ `preparing`. Status updates enforce `accepted â†’ preparing â†’ out_for_delivery â†’ delivered` and reject invalid transitions.
  - **Reject reasons:** Added optional `rejectionReason` / `rejectionNote` to the `Order` model and reject validation (`{ reason, note? }`). The reject dialog now uses predefined reasons plus an optional note, and the values persist in order history.
  - **Order data:** `GET /restaurant/orders` now populates the customer (`name email phone`), sorts newest first and returns the populated customer from accept/reject/status mutations.
  - **Menu visibility:** Added approved owner-scoped `GET /menus/me` returning all items including sold-out ones. Added `isDeleted` to `MenuItem` so soft-deleted items stay hidden while sold-out items remain editable.
  - **FormData booleans:** Replaced `z.coerce.boolean()` with a string-aware parser so `isAvailable="false"` correctly marks an item sold out.
  - **Frontend data layer:** Added `utils/order-status.ts`, `utils/api-error.ts`, `useRestaurantOrders` (polling, optimistic mutations, rollback) and `useMenuEditor` (menu/category CRUD, availability rollback).
  - **Orders UI:** Rebuilt the live board into New / Accepted / Preparing / Ready columns with per-action loading, skeletons, empty states and a real reject dialog. Rebuilt order history with search, status filtering, CSV export, rejection details and empty states.
  - **Dashboard:** Replaced hardcoded stats, chart and table data with real earnings/order data, 7-day aggregation, recent orders and skeletons.
  - **Menu UI:** Extracted reusable `MenuFormDialog` used by add, edit and Quick Create. Sold-out items remain visible, category management is wired, and hardcoded colors were replaced with theme tokens.
  - **Settings:** Fixed the Axios-style `error.response` bug (the client throws `ApiError`), added inline validation for profile/address/password, preserved form data on failure and added skeleton loading.
  - **Docs:** Updated `context/frontend-architecture.md`, `context/backend-architecture.md`, `backend-routes.md` and `context/features/25-Restaurant-dashboard.md`.
  - **Verification:** Backend `npx tsc --noEmit` clean; frontend `npx tsc -b --noEmit` clean; `npm run build` succeeds.
  - **Manual API smoke test:** Verified owner order listing with populated customer, `accept â†’ preparing â†’ out_for_delivery â†’ delivered`, reject reason/note persistence, invalid transition rejection (400), `GET /menus/me` including sold-out items, multipart `isAvailable=true/false`, and public menu 404 for sold-out items. Temporary test orders were removed afterward.
  - **Lint cleanup:** Removed all `react-hooks/set-state-in-effect` errors from the new dashboard files by deferring initial loads into async effects, deriving dialog/category state instead of syncing it in effects, and remounting dialog forms through keys. Targeted ESLint on the new dashboard files is clean. The full frontend lint still reports pre-existing errors in unrelated files.

- `26-admin-dashboard.md` â€” Full API-backed admin dashboard:
  - **Backend:** Added `GET /admin/orders` (paginated, status/restaurant/date/search filters, populated customer and restaurant, excludes `created`), `GET /admin/stats` (all-time totals, range totals, zero-filled daily UTC series, status breakdown, top restaurants by delivered revenue) and enhanced `GET /admin/restaurants` (owner population, `search`, `isActive`). `PUT /users/:id` now rejects self role/`isActive` changes with `400`. No new models or schemas; `POST /admin/restaurants` was not implemented.
  - **Data layer:** Added `api/admin.api.ts` plus `useAdminStats`, `useAdminOrders`, `useAdminRestaurants` and `useAdminUsers` hooks. Hooks own fetching/mutations; pages own filter and URL state. Admin list filters are stored in URL search params, and admin 401s redirect to `/admin/login`.
  - **Routing:** `/admin/dashboard` is now a nested layout with `<Outlet />`; child routes are `restaurants`, `orders`, `users`, `analytics` and `settings`. Legacy `/admin-dashboard` redirects to `/admin/dashboard`. The admin area uses route-aware `NavLink`s in `AdminSidebar` and a mobile bottom nav, and admin login/navbar links were updated.
  - **Screens:** Replaced all static placeholders with real data, loading skeletons, empty states, retryable errors and pagination. Restaurant approvals/rejections/deactivations use confirm dialogs; orders have detail dialogs; users have search/role/status filters and a role/status/profile edit dialog with self-protection; analytics renders range-scoped metrics, charts, status breakdown and top restaurants; settings manages the admin profile and password. `AddRestaurantWizard.tsx` and the Add Restaurant action were removed.
  - **Conventions:** Removed mock data, direct `fetch` calls and hardcoded colors from the admin feature. Extracted `utils/admin-status.ts` and `SiteLayout` for fast-refresh/lint compliance.
  - **Docs:** Updated `context/frontend-architecture.md`, `context/backend-architecture.md`, `backend-routes.md` and the feature 26 approval/completion record (status, verification results and checked acceptance items).
  - **Verification:** Backend `npx tsc --noEmit` clean. Frontend `npx tsc -b --noEmit` clean, targeted ESLint clean and `npm run build` succeeds. API smoke tests covered 401/403, pagination/filtering/search/date ranges, stats values and zero-fill, owner population, approve/reject/deactivate flags and self-demotion/deactivation rejection (`400`). Temporary smoke users, restaurants and orders were removed afterwards.

- **Account dropdown hover colors:** Explicitly set descendant text/icon hover and focus colors for login/create-account rows so Radix's dropdown item defaults cannot intermittently turn icons black. Also set both hover and focus descendant foreground colors on the restaurant CTA, preserving its orange background and white content.
- **Account dropdown hover timing:** Removed CSS transitions from the desktop profile dropdown rows and applied hover/focus foreground styles directly to the link rows so the color change occurs immediately.
- **Account dropdown hover correction:** Applied important hover/focus utilities to the Radix menu items and partner CTA to ensure the intended orange/white colors win over the shared menu defaults. Removed conflicting inherited link color styling.

- **Admin account provisioning hardening:** Removed the admin-only `POST /users`
  creation route; demo administrators are provisioned through `seed-demo.ts`.
  Public `POST /auth/register` now accepts only `customer` and
  `restaurantOwner` roles, preventing self-assignment of the admin role. Updated
  the backend route and architecture documentation.
- **Production P1 security fixes:** Login now returns the JWT only in its
  HTTP-only cookie. Password reset endpoints fail closed in production until an
  email delivery provider exists. Checkout now has a MongoDB partial unique index
  allowing one pending payment per user, recovers concurrent duplicate-key
  requests by returning the winning pending checkout, and waits for database
  and index initialization before listening. Backend TypeScript check passes;
  frontend check still reports existing errors in untouched `sidebar.tsx`
  (`SidebarContextProps`) and `toggle-group.tsx` (`toggleVariants` export).
  Resolve legacy duplicate pending payment records before deploying the new
  unique index.
- **Production demo walkthrough:** Customer and restaurant-owner credentials
  display on login pages and seeded accounts can authenticate in production.
  The seed script can populate the dedicated walkthrough deployment. Public
  admin demo credentials remain hidden; isolate the walkthrough database from
  real customer records.
- **Production review P2 fixes:** Authentication now checks current account
  activity and role against MongoDB on each authenticated request, immediately
  invalidating sessions for deactivated or demoted users. Removed the legacy
  public `/api/restaurant` GET endpoints that returned unfiltered records;
  `/api/restaurants` remains the filtered public discovery API. Production
  frontend builds now fail clearly when `VITE_API_URL` is missing instead of
  silently targeting localhost.
- **Render + Vercel free demo deployment:** Added a Render Blueprint for the
  backend and a Vercel programmatic config that proxies `/api/*` to the Render
  URL from `VITE_API_URL` and falls back to `index.html` for SPA routes. The
  frontend now calls same-origin `/api` in production, preserving strict
  HTTP-only cookies. Added Render/Vercel setup and free-tier limitations to the
  README, frontend/backend architecture, and local frontend `.env.example`.
  Fixed sidebar context type visibility and exported `toggleVariants`; frontend
  production build passes. Backend type check passes, but local emitted build
  hit `EPERM` writing pre-existing ignored `backend/dist` files.

- **Desktop hero reference match:** Tuned the landing hero typography, content width, vertical spacing, search control shadow, and benefit label sizing to align more closely with the supplied original reference while retaining existing search and location interactions.

- **Hero headline alignment:** Tightened headline tracking and adjusted the decorative underline height/weight to match the supplied close-up reference more accurately.

- **Hero heading reference correction:** Reduced desktop headline weight slightly and shortened the decorative swoosh to underline only the word Delivered, matching the original reference.

- **Hero underline curve:** Reshaped the underline into a shorter, shallow upward sweep beneath Delivered to match the original hero reference.

- **Desktop hero bottom transition:** Flattened and reduced the white SVG transition at the hero base so it no longer covers the biryani table image on wide screens.

- **Hero section transition curve refinement:** Restored a visible shallow wave at the hero bottom while keeping its height constrained to preserve the tabletop image.
- **Headline swoosh detail:** Moved the orange underline under the first four letters of Delivered, with a deeper arc and larger gap to match the original.
- **FlavorSwift brand color alignment:** Set the hero underline to inherit the headline's primary theme color, matching the FlavorSwift wordmark and orange headline.
- **Hero curve brand color:** Matched the underline stroke directly to the FlavorSwift wordmark color (#F97316).
- Hero swoosh endpoint: Raised the curve's right endpoint so the underline finishes higher.

- **Desktop hero (2026-11-30):** The home hero redesign is desktop-only; the
  mobile hero block stays separate and must not be restyled with desktop
  changes. Desktop uses a full-bleed cream section, the biryani WebP bleeding
  off the right edge with `mix-blend-multiply` + a left cream gradient, a
  transparent navbar only on `/` at `scrollY <= 8`, a shallow white bottom
  wave, and the brand-orange swoosh under `Deli` only. The hero uses
  `md:-mt-16 md:pt-16` so its background/image sits behind the 64px sticky
  navbar.
- **Hero description spacing:** Added top margin to the desktop description to create more room beneath the headline underline.

- **App promo reference match (2026-12-01):** Updated only the landing page app promo section to use a compact wide cream layout, angled cropped phone mockup, more prominent lower delivery-art backdrop, and tighter title/copy/store badge spacing to match the supplied design. Footer was left untouched.

- **App promo bottom corners:** Added a visible dark outline along the promo section’s lower edge and rounded corners so the bottom curve reads against the surrounding page background. Footer remains untouched.

- **App promo edge correction:** Removed the rounded bottom and outline treatment after comparing with the supplied reference; the promo now ends in a straight edge above the existing footer.

- **Promo skyline and delivery route:** Refined the promo art with a varied warm-toned city skyline, an angular dashed route beginning at the section’s bottom edge and leading to the location marker, and a smaller pin icon.

- **Promo delivery route curve:** Replaced the angular route with a continuous dashed, rising curve ending at the small location pin, matching the supplied promo reference.

- **Promo route endpoint spacing:** Shortened the dashed curve so it stops before the location pin, leaving the visible gap shown in the latest reference.

- **Promo route shortened:** Pulled back the final curve segment further to leave a larger visible gap before the pin, as requested.
