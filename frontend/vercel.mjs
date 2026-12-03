// Vercel project configuration.
//
// Vercel reads this file statically (AST), not by executing it. Only literal
// values survive extraction: strings, numbers, booleans, arrays, and objects.
// Template literals, variables, function calls, and `process.env` are dropped,
// so every value below must be a literal.
//
// The Render upstream stays out of the repository through Vercel's runtime
// environment expansion: `${VITE_API_URL}` is replaced from the project
// environment, and `env` whitelists the variable. `VITE_API_URL` is the Render
// origin (no `/api`); the route appends `/api` before forwarding. This works in
// the `routes` form; in `rewrites`, Vercel URL-encodes the braces before
// expansion.
export const config = {
  framework: 'vite',
  buildCommand: 'pnpm build',
  outputDirectory: 'dist',
  routes: [
    // Vite emits content-hashed files under /assets, so they can be cached
    // forever. `continue` lets the request fall through to the filesystem.
    {
      src: '^/assets/(.*)$',
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
      continue: true,
    },
    // /api/health/ready -> https://<render>/api/health/ready
    {
      src: '^/api/(.*)$',
      dest: '${VITE_API_URL}/api/$1',
      env: ['VITE_API_URL'],
    },
    // Serve real files before falling back to the SPA shell.
    { handle: 'filesystem' },
    // Client-side routes fall back to the app shell. Vercel owns /_vercel/*
    // for Web Analytics and Speed Insights; those requests must keep routing
    // instead of being rewritten to index.html.
    {
      src: '^/(?!_vercel/).*$',
      dest: '/index.html',
    },
  ],
};
