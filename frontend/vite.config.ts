import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const SITEMAP_ROUTES: Array<{
  path: string
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  priority: string
}> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/restaurants', changefreq: 'daily', priority: '0.9' },
  { path: '/menus', changefreq: 'daily', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/blog', changefreq: 'weekly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/support', changefreq: 'monthly', priority: '0.6' },
  { path: '/careers', changefreq: 'monthly', priority: '0.5' },
  { path: '/safety', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/cookies', changefreq: 'yearly', priority: '0.3' },
  { path: '/accessibility', changefreq: 'yearly', priority: '0.3' },
]

function normalizeOrigin(raw?: string): string {
  const trimmed = raw?.trim()
  if (!trimmed) return ''

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  try {
    const parsed = new URL(withProtocol)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return ''
    }
    return parsed.origin
  } catch {
    return ''
  }
}

function resolveSiteOrigin(mode: string): string {
  const env = loadEnv(mode, __dirname, '')
  return (
    normalizeOrigin(env.VITE_SITE_URL) ||
    normalizeOrigin(process.env.VITE_SITE_URL) ||
    normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeOrigin(process.env.VERCEL_URL)
  )
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildSiteSchemaJson(siteOrigin: string): string {
  const searchTarget = siteOrigin
    ? `${siteOrigin}/menus?search={search_term_string}`
    : '/menus?search={search_term_string}'

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'FlavorSwift',
        ...(siteOrigin ? { url: siteOrigin } : {}),
        logo: siteOrigin ? `${siteOrigin}/favicon.png` : '/favicon.png',
      },
      {
        '@type': 'WebSite',
        name: 'FlavorSwift',
        ...(siteOrigin ? { url: siteOrigin } : {}),
        potentialAction: {
          '@type': 'SearchAction',
          target: searchTarget,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  })
}

function seoAssetsPlugin(mode: string): Plugin {
  const siteOrigin = resolveSiteOrigin(mode)
  const outDir = path.resolve(__dirname, 'dist')

  return {
    name: 'flavorswift-seo-assets',
    transformIndexHtml(html) {
      const ogImageUrl = siteOrigin
        ? `${siteOrigin}/og-image.png`
        : '/og-image.png'
      const originTags = siteOrigin
        ? `<link rel="canonical" href="${siteOrigin}/" />\n    <meta property="og:url" content="${siteOrigin}/" />`
        : ''

      return html
        .replace(/__OG_IMAGE_URL__/g, ogImageUrl)
        .replace('<!-- __SEO_ORIGIN_TAGS__ -->', originTags)
        .replace('__SITE_SCHEMA_JSON__', buildSiteSchemaJson(siteOrigin))
    },
    closeBundle() {
      if (!siteOrigin || !fs.existsSync(outDir)) return

      const lastmod = new Date().toISOString().slice(0, 10)
      const urlEntries = SITEMAP_ROUTES.map(
        ({ path: routePath, changefreq, priority }) =>
          `  <url>\n    <loc>${escapeXml(`${siteOrigin}${routePath}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
      ).join('\n')

      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8')

      const robotsPath = path.join(outDir, 'robots.txt')
      if (fs.existsSync(robotsPath)) {
        const currentRobots = fs.readFileSync(robotsPath, 'utf8')
        if (!/^Sitemap:/m.test(currentRobots)) {
          const suffix = currentRobots.endsWith('\n') ? '' : '\n'
          fs.writeFileSync(
            robotsPath,
            `${currentRobots}${suffix}\nSitemap: ${siteOrigin}/sitemap.xml\n`,
            'utf8',
          )
        }
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), seoAssetsPlugin(mode)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}))
