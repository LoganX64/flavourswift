const configuredApiUrl = process.env.VITE_API_URL;
// Vercel may inspect config before the New Project form's environment values
// are available. This is the current Render service URL for that initial pass;
// VITE_API_URL overrides it for builds and deployments.
const apiUrlValue = configuredApiUrl || 'https://flavorswift-api.onrender.com/api';
const apiUrl = new URL(apiUrlValue);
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
