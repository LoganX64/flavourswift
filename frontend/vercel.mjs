// Vercel project configuration.
//
// Rewrites live here instead of the dashboard because project-level routing
// rules run before the deployment's filesystem and will shadow static assets
// (a catch-all there serves index.html for /assets/*.js). Deployment-level
// rewrites below keep the filesystem check, so real files win.
//
// The Render upstream comes from the Vercel project environment so the host is
// never committed to the repository.
const configuredApiUrl = process.env.VITE_API_URL;

if (!configuredApiUrl) {
  throw new Error(
    'VITE_API_URL must be set in the Vercel project environment to the Render API URL ending in /api.'
  );
}

const apiUrl = new URL(configuredApiUrl);

if (apiUrl.protocol !== 'https:') {
  throw new Error('VITE_API_URL must be an HTTPS URL.');
}

let apiPath = apiUrl.pathname.replace(/\/+$/, '');

if (!apiPath.endsWith('/api')) {
  apiPath = `${apiPath}/api`;
}

const apiBase = `${apiUrl.origin}${apiPath}`;

export const config = {
  framework: 'vite',
  buildCommand: 'pnpm build',
  outputDirectory: 'dist',
  rewrites: [
    // /api/health/ready -> https://<render>/api/health/ready
    {
      source: '/api/:path*',
      destination: `${apiBase}/:path*`,
    },
    // SPA fallback for client-side routes. Deployment-level rewrites run after
    // the filesystem check, so /assets/* and other real files are untouched.
    {
      source: '/(.*)',
      destination: '/index.html',
    },
  ],
  headers: [
    {
      source: '/assets/(.*)',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      ],
    },
  ],
};
