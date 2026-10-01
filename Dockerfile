# south-zone-schools — a static prototype behind nginx.
#
# Two stages: build the bundle, then serve it. The final image contains no node runtime, no
# package manager and no application source, because a static prototype that needs a
# process is a prototype that can fall over mid-meeting.
#
# BUILD ARGUMENTS: SIX, ALL THE PAGE'S ASSISTANT, AND THE LIST IS CLOSED AT THEM.
#
# Anything passed to a browser bundle at build time is compiled into the shipped JavaScript and
# readable by anyone who opens the page or fetches the asset. Until `assistant-direct-to-mesh`
# this image took none. Since Ray's decision of 30 September 2026 the page asks the SAM agent
# over its own Solace session, as changi-terminal-demo and farm-monitoring do, and the six
# arguments below are that session's settings — INCLUDING THE BROKER LOGIN, which is therefore
# public once built. That was named and accepted; a chat-only broker user limited to the
# assistant's three topics is what reduces it.
#
# Every other credential — the store's, the write token, the sign-in client secret — belongs in
# the api container's RUNTIME environment, where `docker history` cannot show it and no bundle
# can carry it. `qa/no-build-args.mjs` fails the build on any `ARG` not listed below, and
# `.dockerignore` keeps `.env` out of this build, so these six are the only way in.
#
# ARCHITECTURE: build this ON the target host. The UAT host is aarch64 (AWS Graviton).
# node:22-alpine and nginx:alpine are both multi-arch and vanilla JS has no native
# dependency, so building there is straightforward — but an image built on an x86 laptop
# will not run. See DEPLOY.md.

# --------------------------------------------------------------------------- build
FROM node:22-alpine AS build

WORKDIR /app

# The manifests alone first, so a source-only change reuses the install layer. On a
# four-core shared host that difference is minutes.
COPY package.json package-lock.json ./

# `npm ci` rather than `npm install`: strict about the lockfile on purpose. Run
# `npm ci --dry-run` locally before deploying, or a lockfile mismatch fails only in here,
# several minutes into a build on a busy host.
#
# `--ignore-scripts` because the only dependencies are vite and @playwright/test, and
# playwright's install hook exists to download browser binaries. This stage runs a bundler
# and never opens a browser, so that download would be tens of megabytes and a network
# round trip for nothing — on a host where build cost is the real cost.
RUN npm ci --ignore-scripts

COPY . .

# The assistant's settings, read by `src/config/env.js` `assistantSettings()` and nothing else.
# An ARG is in the environment of the RUN lines of its stage, which is where Vite reads it; it
# never reaches the nginx stage below except as what the bundle was built with.
ARG VITE_SAM_MODE
ARG VITE_SOLACE_URL
ARG VITE_SOLACE_VPN
ARG VITE_SOLACE_USER
ARG VITE_SOLACE_PASSWORD
ARG VITE_SAM_TIMEOUT_MS

RUN npm run build

# --------------------------------------------------------------------------- assert
#
# Fail the build if the bundle is not what we expect. A missing asset produces a page that
# loads and is WRONG, which is worse than a build that fails.
RUN test -f /app/dist/index.html \
 && test -d /app/dist/assets \
 && test -n "$(find /app/dist/assets -name '*.js'  -print -quit)" \
 && test -n "$(find /app/dist/assets -name '*.css' -print -quit)"

# THE ASSERTION THAT MATTERS. `qa/disclosure.mjs` greps the BUILT output for the durable
# half of the simulation disclosure — "no sensor is installed" — a claim about provenance
# rather than about connectivity, chosen so it cannot go stale the way "no database is
# connected" would the first time anything is wired up.
#
# CLAUDE.md rule 1: anything simulated says so on screen. The failure mode this guards is
# invisible by construction — a refactor drops the constant, or a minifier tree-shakes it,
# and the build looks completely normal. The only thing missing is the sentence that
# separates a prototype from a misrepresentation to a buyer.
#
# This gate has existed since `szs-project-foundation` and ran only under the optional
# `npm run verify:built`, which is in no chain and no hook. Here it cannot be skipped: a
# bundle that has lost the sentence cannot become an image. `.dockerignore` carries an
# explicit exception to keep this one file in the build context.
RUN node qa/disclosure.mjs

# --------------------------------------------------------------------------- serve
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# Plain HTTP. TLS terminates at the load balancer in front of the host, so this container
# needs no certificate — see the routing section of DEPLOY.md.
EXPOSE 8080

# Requests the document root from inside the container, so `docker ps` reports something
# more useful than "Up". Note what this does NOT prove: nginx answering does not mean the
# assets are there. DEPLOY.md verifies that separately, and for the reason given there.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null 2>&1 || exit 1
