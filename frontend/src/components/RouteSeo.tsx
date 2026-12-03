import { useEffect } from 'react';
import { useLocation, useMatches, type UIMatch } from 'react-router-dom';
import { toRouteTemplate } from '@/utils/analytics';
import {
  applyDocumentSeo,
  DEFAULT_OG_IMAGE_PATH,
  getSiteOrigin,
  resolveRouteSeo,
} from '@/utils/seo';

function findRouteTemplate(matches: UIMatch[]): string | undefined {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const id = matches[index].id;
    if (typeof id === 'string' && id.startsWith('/')) return id;
  }

  return undefined;
}

/**
 * Keeps document title, meta description, robots directive, canonical link, and
 * Open Graph / Twitter metadata synchronized across client-side navigations.
 */
export function RouteSeo() {
  const location = useLocation();
  const matches = useMatches();
  const routeTemplate =
    findRouteTemplate(matches) ?? toRouteTemplate(location.pathname);

  useEffect(() => {
    const seo = resolveRouteSeo(routeTemplate);
    const origin = getSiteOrigin();
    const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
    const pageUrl = origin ? `${origin}${normalizedPath}` : null;
    const ogImage = origin
      ? `${origin}${DEFAULT_OG_IMAGE_PATH}`
      : DEFAULT_OG_IMAGE_PATH;

    applyDocumentSeo({
      title: seo.title,
      description: seo.description,
      robots: seo.robots,
      ogType: seo.ogType,
      canonicalUrl: seo.robots === 'index, follow' ? pageUrl : null,
      ogUrl: pageUrl,
      ogImage,
    });
  }, [location.pathname, routeTemplate]);

  return null;
}
