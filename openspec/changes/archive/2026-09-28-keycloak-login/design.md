# Design — keycloak-login

## Context

bibo-bus twin gates its bundle with `keycloak-js` and bakes its settings in with `VITE_*`
build arguments; its nginx adds the client secret on `/auth/token`. This repository cannot copy
either half literally: `qa/no-build-args.mjs` forbids build arguments, and the page's nginx is
a static server whose only upstream is the API. The API already carries every other runtime
configuration and every other secret.

## Decisions

### Same flow, same library

`keycloak-js` 25, as bibo-bus twin pins it, with the same options: the discovery document as
`oidcProvider` (token endpoint rewritten to the proxy), `onLoad: 'check-sso'`,
`pkceMethod: 'S256'`, `checkLoginIframe: false`, `scope: 'openid'`, and
`redirectUri` = the configured redirect or the bare origin, because Keycloak matches a client's
redirect URI exactly. Tokens persist in `sessionStorage` under `kc-tokens:{issuer}:{client}` so
a reload refreshes silently instead of redirecting; a stored refresh token that has expired is
discarded before `init` rather than spent on a doomed refresh. A hand-written OIDC client
would be less code to bundle and more code to get wrong.

### Settings at runtime, from `GET /api/auth/config`

The API answers `{ enabled, oidcConfigUrl, clientId, redirectUri, tokenPath }` from its
environment. `main.js` asks before it builds anything. With no API — the browser-only
demonstration — or `enabled: false`, the application boots as it always has. That is a
deliberate fail-open for the gate: without the API nothing is served but the generator in the
browser, and the API is the thing a gate protects.

### The API is the token proxy

`POST /api/auth/token`:

- form-encoded only, 16 KiB at most;
- `grant_type` must be `authorization_code` or `refresh_token`, and `client_id` must be the
  configured client — the route is not a general-purpose way to spend the secret;
- forwarded with `Authorization: Basic base64(client_id:secret)` when a secret is set, and
  with no Origin, Cookie or Referer (Keycloak refused the browser's Origin with
  `Invalid origin` on bibo-bus twin on 28 September 2026);
- the upstream status and JSON body are returned as they are, with `Cache-Control: no-store`.

The token endpoint is `SZS_OIDC_TOKEN_ENDPOINT` if set, else the discovery document's,
fetched once and kept.

### Time

`main.js` hands the auth module its clock (`nowMs`) for the refresh-token expiry check, so the
module holds no clock of its own. `keycloak-js` keeps its own timers, as a library.

### Identity on screen

The session menu gains a row: the signed-in email or username, set with `textContent`, and
*Sign out*, which clears the stored tokens and goes to the realm's end-session endpoint.

## Alternatives rejected

- **nginx template as in bibo-bus twin.** Puts a second secret-holding component in the stack
  and a shell script in the web image, when the API already holds the secrets.
- **`VITE_*` build arguments.** Forbidden here, for the reason they are dangerous there: a
  build argument is compiled into the bundle.
- **Public client, no secret.** `demo-application` is confidential in CIAM; the realm decides.

## Simulated or stubbed

Nothing. The API does not verify the token (see the proposal's out of scope).

## Definition of Done criteria served

None of the six directly. It must not break any: with login off, every gate and the smoke walk
behave as before, and with it on, the platform behind it is unchanged.
