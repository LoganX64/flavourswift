import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { useLocation, useMatches } from 'react-router-dom';
import type { UIMatch } from 'react-router-dom';
import {
  analyticsBeforeSend,
  speedInsightsBeforeSend,
  toRouteTemplate,
} from '@/utils/analytics';

/**
 * Dynamic routes declare an explicit `id` (the route template). Static routes
 * fall back to the real pathname, which is already a stable template.
 */
function findRouteTemplate(matches: UIMatch[]): string | undefined {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const id = matches[index].id;
    if (typeof id === 'string' && id.startsWith('/')) return id;
  }

  return undefined;
}

/**
 * Mounts Vercel Web Analytics and Speed Insights once, inside the data router,
 * so client-side navigations emit pageviews. The `path` prop is the real
 * pathname, which makes back-to-back detail pages emit separate pageviews; the
 * shared `beforeSend` handlers collapse it to a route template
 * (`/restaurant/:id`) and strip query strings and hashes before anything leaves
 * the browser.
 */
export function VercelAnalytics() {
  const location = useLocation();
  const matches = useMatches();
  const route =
    findRouteTemplate(matches) ?? toRouteTemplate(location.pathname);
  const isProduction = import.meta.env.PROD;

  return (
    <>
      <Analytics
        mode={isProduction ? 'production' : 'development'}
        debug={!isProduction}
        route={route}
        path={location.pathname}
        beforeSend={analyticsBeforeSend}
      />
      <SpeedInsights
        route={route}
        beforeSend={speedInsightsBeforeSend}
      />
    </>
  );
}
