# Tasks — keycloak-login

## 1. API

- [x] 1.1 `api/auth.js`: settings from the environment with defaults; the public settings; the token-request check; the forwarded headers
- [x] 1.2 `GET /api/auth/config` and `POST /api/auth/token` in `api/index.js`
- [x] 1.3 `docker-compose.yml`: the `SZS_AUTH_*` / `SZS_OIDC_*` variables on the API, with defaults

## 2. Browser

- [x] 2.1 `keycloak-js` ^25.0.6, as bibo-bus twin pins it
- [x] 2.2 `src/app/auth/auth.js`: the gate — settings from the API, discovery, token endpoint rewritten to the proxy, `check-sso` + S256 PKCE + `scope=openid`, session storage, refresh, login, sign out
- [x] 2.3 `src/main.js`: ask the gate before booting; pass the identity to the band
- [x] 2.4 Session menu: who is signed in, and Sign out

## 3. Docs and working agreement

- [x] 3.1 `env.example`: the login variables with their defaults and a placeholder secret
- [x] 3.2 `DEPLOY.md`: turning login on, registering the redirect URI and web origin in CIAM
- [x] 3.3 `CLAUDE.md` and `openspec/config.yaml`: "no login" amended to the CIAM login

## 4. Gates and tests

- [x] 4.1 Unit tests for `api/auth.js`: defaults, public settings carry no secret, grant and client checks, Basic header, no Origin
- [x] 4.2 Smoke still passes with login off (the default)

## 5. Verification

- [x] 5.1 `npx openspec validate keycloak-login --strict`
- [x] 5.2 `npm run verify`, `npm run verify:built`, `npm run verify:served`
- [x] 5.3 With login on locally, the browser is redirected to the CIAM authorization endpoint with the expected parameters

Verified on 28 September 2026 against the compose stack with `SZS_AUTH_ENABLED=true` and no
secret: `/api/auth/config` served the defaults and no secret; the proxy refused
`client_credentials` and another client with 400 and forwarded a bogus code, which the realm
answered `401 unauthorized_client — Invalid client or Invalid client credentials` (the client is
confidential and the secret is required); loading the page redirected to
`…/realms/demo/protocol/openid-connect/auth` with `client_id=demo-application`,
`response_type=code`, `scope=openid`, `code_challenge_method=S256`, a code challenge and a state,
and built nothing before sign-in.

## Carried forward

Not done here, and each is blocked on somebody named:

- **On the CIAM administrator:** add this deployment's exact origin to `demo-application`'s
  Valid Redirect URIs and Web Origins. On 28 September 2026
  `https://school-facility-uat.stylpoc.com` was refused (`Invalid parameter: redirect_uri`);
  of the addresses tried only `https://bibo-bus.stylpoc.com` was accepted.
- **On Ray:** the client secret, set in the UAT host's `.env` only, with `SZS_AUTH_ENABLED=true`.
- **Then:** a full sign-in walked on the UAT host.
- **Recommended next change:** verify the bearer token on `/api/*`, including the event stream,
  so the API is not reachable without a session.
