# Air-gapped wasmCloud docs image. Builds the docs site with external
# integrations disabled (OFFLINE_BUILD=1 — see docusaurus.config.ts) and
# serves it from nginx:alpine. Published to ghcr.io/wasmcloud/docs:X.Y.Z
# when a `docs-v*` tag is pushed; see .github/workflows/release-docs.yml.
#
# Build:
#   docker build -t wasmcloud-docs:test .

# --- Stage 1: build the static site -------------------------------------------
# Built once on the build platform: the output is static files, the same for
# every target platform, so a multi-platform build needs no emulation.
# Base images are pinned by digest; Dependabot updates them.
FROM --platform=$BUILDPLATFORM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4 AS build

WORKDIR /repo

# Copy dependency manifests first so the `npm ci` layer is reused across
# doc-content-only rebuilds. Any change to package*.json busts the cache.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV OFFLINE_BUILD=1
RUN npm run build

# --- Stage 2: serve via nginx -------------------------------------------------
FROM nginx:alpine@sha256:15306c4d74667b1bc983f3683fd35331b2eceb1325c860df6905b568b3a0ebbb

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/build /usr/share/nginx/html

EXPOSE 80
