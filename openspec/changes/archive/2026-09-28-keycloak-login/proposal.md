# Proposal — keycloak-login

## Why

Ray's direction of 28 September 2026: log in to this platform the same way bibo-bus twin
does, against STYL CIAM's `demo` realm, as its latest and current Keycloak setup. That setup,
confirmed against bibo-bus twin (`src/auth/authInit.js`, `docker/40-keycloak-token-proxy.sh`,
`nginx.conf`, commits `83cf498` and `03728aa`) and against the live realm on 28 September 2026:

1. Discovery from `https://ciam-uat.styl.solutions/realms/demo/.well-known/openid-configuration`
   (issuer, authorization, token and end-session endpoints; S256 PKCE supported;
   `client_secret_basic` accepted).
2. Authorization Code with PKCE, redirecting to the realm's `auth` endpoint with
   `client_id=demo-application`, `response_type=code`, `scope=openid`, and a `redirect_uri`
   that is exactly the site's bare origin.
3. `demo-application` is a confidential client: the code exchange and every refresh go to a
   server-side token proxy that adds the client secret (HTTP Basic) and strips the browser's
   Origin, Cookie and Referer, so the secret is never in the browser.

This repository's working agreement said "no login". That line is superseded by this
direction and is amended in `CLAUDE.md` and `openspec/config.yaml` in the same change.

## What Changes

- **A login gate before the application boots**, when enabled: `src/app/auth/auth.js` uses
  `keycloak-js` exactly as bibo-bus twin does (discovery, `check-sso`, S256 PKCE, `scope=openid`,
  the bare origin as redirect, tokens kept in `sessionStorage` for the tab and refreshed
  silently, login again when the refresh token has expired).
- **Configuration at runtime, from the API**, because this repository's images take no build
  argument: `GET /api/auth/config` returns whether login is on, the discovery URL, the client
  id and the redirect URI. Nothing about the login is compiled into the bundle.
- **The token proxy is the API**, not nginx: `POST /api/auth/token` accepts only the
  `authorization_code` and `refresh_token` grants for the configured client, adds the secret
  from the API's environment and forwards to the realm's token endpoint without the browser's
  Origin, Cookie or Referer.
- **Who is signed in, and Sign out**, in the session menu.
- **Environment, with defaults**: `SZS_AUTH_ENABLED` (default `false`), `SZS_OIDC_CONFIG_URL`
  (default the CIAM `demo` discovery URL), `SZS_OIDC_CLIENT_ID` (default `demo-application`),
  `SZS_OIDC_CLIENT_SECRET` (no default), `SZS_OIDC_REDIRECT_URI` (default: the page's origin),
  `SZS_OIDC_TOKEN_ENDPOINT` (default: from discovery). Documented in `env.example` and
  `DEPLOY.md`.

## Out of scope

- **The API does not verify tokens.** As in bibo-bus twin, the gate is in the browser: the
  static bundle and the API answer anyone who can reach them. Verifying the bearer token on
  `/api/*` (JWKS, audience, expiry, including the event stream) is a separate change and is
  recommended before this is reachable from the internet.
- Registering this deployment's address as a redirect URI and web origin on
  `demo-application` is done in CIAM by its administrator, not here.
- No roles or per-user permissions.

## Simulated and real

The login is real: a real identity provider and a real client. Nothing inside the platform
changes; every reading is still generated or read exactly as before.

## What the buyer concludes

The demonstration sits behind the same STYL sign-in as the other demonstrations on the host.
