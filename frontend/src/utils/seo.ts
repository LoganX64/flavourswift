export interface RouteSeoConfig {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType?: 'website' | 'article';
}

export const SITE_NAME = 'FlavorSwift';
export const DEFAULT_OG_IMAGE_PATH = '/og-image.png';

export const DEFAULT_SEO: RouteSeoConfig = {
  title: 'FlavorSwift — Delicious Food, Delivered Fast',
  description:
    'Browse top local restaurants, explore fresh menus, and order your favorite dishes from multiple kitchens in one unified checkout with FlavorSwift.',
  robots: 'index, follow',
  ogType: 'website',
};

const PRIVATE_SEO = (title: string, description: string): RouteSeoConfig => ({
  title: `${title} | ${SITE_NAME}`,
  description,
  robots: 'noindex, nofollow',
  ogType: 'website',
});

export const NOT_FOUND_SEO: RouteSeoConfig = PRIVATE_SEO(
  'Page Not Found',
  'The page you requested could not be found on FlavorSwift.',
);

const ROUTE_SEO_MAP: Record<string, RouteSeoConfig> = {
  '/': DEFAULT_SEO,
  '/restaurants': {
    title: `Restaurants Near You | ${SITE_NAME}`,
    description:
      'Discover approved local restaurants, filter by cuisine, rating, and delivery speed, and order fresh meals delivered to your door.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/menus': {
    title: `Explore Menus & Dishes | ${SITE_NAME}`,
    description:
      'Browse dishes across popular cuisines, filter by category, vegetarian options, or price, and add items from multiple restaurants to one cart.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/restaurant/:id': {
    title: `Restaurant Menu | ${SITE_NAME}`,
    description:
      'Explore restaurant menu items, prices, and estimated delivery times on FlavorSwift.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/about': {
    title: `About Us | ${SITE_NAME}`,
    description:
      'Learn how FlavorSwift connects hungry diners with local kitchens for fast, reliable, multi-restaurant food delivery.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/careers': {
    title: `Careers | ${SITE_NAME}`,
    description:
      'Explore career opportunities at FlavorSwift and help build seamless online food ordering experiences.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/contact': {
    title: `Contact Us | ${SITE_NAME}`,
    description:
      'Get in touch with FlavorSwift customer support, restaurant partnerships, or general inquiries.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/blog': {
    title: `Blog | ${SITE_NAME}`,
    description:
      'Culinary highlights, local kitchen stories, and product updates from FlavorSwift.',
    robots: 'index, follow',
    ogType: 'article',
  },
  '/support': {
    title: `Customer Support | ${SITE_NAME}`,
    description:
      'Get help with orders, delivery updates, payments, and account questions on FlavorSwift.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/safety': {
    title: `Food Safety & Standards | ${SITE_NAME}`,
    description:
      'Read about FlavorSwift safety guidelines, partner verification, and food hygiene practices.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/faq': {
    title: `Frequently Asked Questions | ${SITE_NAME}`,
    description:
      'Answers to common questions about multi-restaurant carts, delivery pincodes, order tracking, and payments on FlavorSwift.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/privacy': {
    title: `Privacy Policy | ${SITE_NAME}`,
    description:
      'Learn how FlavorSwift collects, protects, and uses your account, delivery address, and order information.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/terms': {
    title: `Terms of Service | ${SITE_NAME}`,
    description:
      'Read the terms and conditions governing the use of the FlavorSwift platform.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/cookies': {
    title: `Cookie Policy | ${SITE_NAME}`,
    description:
      'Understand how FlavorSwift uses essential HTTP-only authentication cookies and local cart preferences.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/accessibility': {
    title: `Accessibility Statement | ${SITE_NAME}`,
    description:
      'FlavorSwift is committed to ensuring accessible online food ordering for everyone.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/login': PRIVATE_SEO('Sign In', 'Sign in to your FlavorSwift customer account.'),
  '/register': PRIVATE_SEO(
    'Create Account',
    'Create a FlavorSwift account to save delivery addresses and track orders.',
  ),
  '/forgot-password': PRIVATE_SEO(
    'Forgot Password',
    'Reset your FlavorSwift account password.',
  ),
  '/reset-password/:token': PRIVATE_SEO(
    'Reset Password',
    'Choose a new password for your FlavorSwift account.',
  ),
  '/restaurant/login': PRIVATE_SEO(
    'Partner Sign In',
    'Sign in to manage your restaurant menu and incoming orders on FlavorSwift.',
  ),
  '/restaurant/register': PRIVATE_SEO(
    'Partner Registration',
    'Register your restaurant on FlavorSwift.',
  ),
  '/restaurant/forgot-password': PRIVATE_SEO(
    'Partner Forgot Password',
    'Reset your FlavorSwift restaurant partner password.',
  ),
  '/restaurant/reset-password/:token': PRIVATE_SEO(
    'Partner Reset Password',
    'Choose a new password for your FlavorSwift partner account.',
  ),
  '/admin/login': PRIVATE_SEO('Admin Sign In', 'FlavorSwift admin access.'),
  '/cart': PRIVATE_SEO('Your Cart', 'Review your FlavorSwift cart items before checkout.'),
  '/checkout': PRIVATE_SEO('Checkout', 'Complete your FlavorSwift order.'),
  '/orders': PRIVATE_SEO('Your Orders', 'Track and manage your FlavorSwift orders.'),
  '/profile': PRIVATE_SEO('Your Profile', 'Manage your FlavorSwift profile and addresses.'),
  '/user-dashboard': PRIVATE_SEO(
    'Customer Dashboard',
    'Manage your FlavorSwift profile, addresses, and orders.',
  ),
  '/admin/dashboard': PRIVATE_SEO('Admin Dashboard', 'FlavorSwift platform administration.'),
  '/restaurant/dashboard': PRIVATE_SEO(
    'Restaurant Dashboard',
    'Manage live orders, menu items, and restaurant settings.',
  ),
};

export function resolveRouteSeo(routeTemplate: string): RouteSeoConfig {
  const normalized = routeTemplate.replace(/\/+$/, '') || '/';
  if (ROUTE_SEO_MAP[normalized]) {
    return ROUTE_SEO_MAP[normalized];
  }

  if (
    normalized.startsWith('/admin/dashboard') ||
    normalized.startsWith('/restaurant/dashboard')
  ) {
    return normalized.startsWith('/admin/dashboard')
      ? ROUTE_SEO_MAP['/admin/dashboard']
      : ROUTE_SEO_MAP['/restaurant/dashboard'];
  }

  return NOT_FOUND_SEO;
}

export function getSiteOrigin(): string {
  const configured = import.meta.env.VITE_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(
        /^https?:\/\//i.test(configured) ? configured : `https://${configured}`,
      ).origin;
    } catch {
      // Fall back to runtime window origin below.
    }
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }

  return '';
}

function upsertMeta(
  attribute: 'name' | 'property',
  key: string,
  content: string,
): void {
  let meta = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

function upsertCanonical(href: string | null): void {
  const existing = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );

  if (!href) {
    existing?.remove();
    return;
  }

  if (existing) {
    existing.setAttribute('href', href);
    return;
  }

  const link = document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  document.head.appendChild(link);
}

export interface DocumentSeoInput {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType?: 'website' | 'article';
  canonicalUrl?: string | null;
  ogUrl?: string | null;
  ogImage?: string | null;
}

export function applyDocumentSeo({
  title,
  description,
  robots,
  ogType = 'website',
  canonicalUrl,
  ogUrl,
  ogImage,
}: DocumentSeoInput): void {
  if (typeof document === 'undefined') return;

  document.title = title;

  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', robots);

  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:type', ogType);

  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);

  if (ogImage) {
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('name', 'twitter:image', ogImage);
  }

  if (ogUrl) {
    upsertMeta('property', 'og:url', ogUrl);
  }

  upsertCanonical(canonicalUrl ?? null);
}

export function setJsonLd(
  id: string,
  data: Record<string, unknown> | null,
): void {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }

  const script =
    existing instanceof HTMLScriptElement
      ? existing
      : document.createElement('script');

  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);

  if (!existing) {
    document.head.appendChild(script);
  }
}
