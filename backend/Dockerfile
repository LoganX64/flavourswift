# syntax=docker/dockerfile:1.7
#
# Minimal production image for the FlavorSwift API.
#
# Build context is `backend/`:
#   docker build -t flavorswift-api ./backend
#
# Layout:
#   1. base      — Node 24 LTS on Alpine + pinned pnpm
#   2. prod-deps — production dependencies only (includes sharp's linux-musl binary)
#   3. build     — full dependencies + `tsc` output
#   4. runtime   — fresh Alpine Node, dist + prod node_modules, non-root
#
# Keeping the runtime stage separate from the pnpm-enabled stages means the
# final image ships no package manager, no dev dependencies, no source, and no
# tests.

# Pinned to a specific Node 24 LTS patch. Render caches public images and a
# mutable tag can resolve to a stale cached build; bump this deliberately (and
# re-run the smoke tests) for Node updates.
ARG NODE_VERSION=24.22.3
ARG PNPM_VERSION=10.33.2

FROM node:${NODE_VERSION}-alpine AS base
# ARGs declared before the first FROM are only available to FROM lines. They
# must be redeclared inside a stage to be usable by RUN.
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:${PATH} \
    CI=true
# `corepack` cannot be relied on across Node majors, so install the exact pnpm
# version instead. The layer lives only in the build stages.
RUN npm install --global pnpm@${PNPM_VERSION} \
 && npm cache clean --force
WORKDIR /app

# ── Production dependencies ──────────────────────────────────────────────────
# Only package.json + the lockfile are copied first so this layer is cached
# until dependencies actually change. Render/BuildKit caches the pnpm store
# between builds; the store itself never reaches the final image.
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store

# ── Build ────────────────────────────────────────────────────────────────────
# `tsc` needs the dev dependencies (TypeScript + @types), so the build stage
# installs the full workspace.
FROM base AS build
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store
COPY tsconfig.json ./
COPY src ./src
RUN pnpm run build

# ── Runtime ──────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Tini runs as PID 1 and forwards SIGTERM/SIGINT to Node. Node was not designed
# to run as PID 1, and Render stops instances by sending SIGTERM.
RUN apk add --no-cache tini

# The app only needs the `node` binary. Removing npm, corepack, Yarn, and the
# unused entrypoint shaves size and removes every package manager from the
# attack surface.
RUN rm -rf \
      /usr/local/lib/node_modules/npm \
      /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm \
      /usr/local/bin/npx \
      /usr/local/bin/corepack \
      /opt/yarn-v* \
      /usr/local/bin/yarn \
      /usr/local/bin/yarnpkg \
      /usr/local/bin/docker-entrypoint.sh

# Read-only, root-owned files. The process never writes to the filesystem
# (MongoDB and Cloudinary own all persistence).
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Required at runtime: `"type": "module"` tells Node to load dist/*.js as ESM.
COPY package.json ./

# Built-in unprivileged user from the official Node image (uid 1000).
USER node

# Informational only; Render injects PORT and the server binds to it.
EXPOSE 3000

# Tini is PID 1; it forwards Render's SIGTERM to Node so the graceful-shutdown
# handler in dist/server.js runs. Exec form avoids an npm/shell wrapper.
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/server.js"]
