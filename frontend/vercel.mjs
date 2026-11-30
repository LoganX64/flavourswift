const configuredApiUrl = process.env.VITE_API_URL;

if (!configuredApiUrl) {
  throw new Error(
    'Set VITE_API_URL in Vercel to the Render API URL ending in /api.'
  );
}

const apiUrl = new URL(configuredApiUrl);
const apiPath = apiUrl.pathname.replace(/\/$/, '');

if (apiUrl.protocol !== 'https:' || !apiPath.endsWith('/api')) {
  throw new Error('VITE_API_URL must be an HTTPS URL ending in /api.');
}

const apiBase = `${apiUrl.origin}${apiPath}`;

export const config = {
  framework: 'vite',
  buildCommand: 'pnpm build',
  outputDirectory: 'dist',
  rewrites: [
    {
      source: '/api/:path*',
      destination: `${apiBase}/:path*`,
    },
    {
      source: '/(.*)',
      destination: '/index.html',
    },
  ],
  // Vite emits content-hashed files under /assets, so they can be cached
  // forever. index.html is left to Vercel's default revalidation.
  headers: [
    {
      source: '/assets/(.*)',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      ],
    },
  ],
};
