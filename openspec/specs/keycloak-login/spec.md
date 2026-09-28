# keycloak-login Specification

## Purpose
The platform signs readers in the same way bibo-bus twin does, against STYL CIAM's `demo` realm:
discovery, Authorization Code with S256 PKCE and `scope=openid`, and a code exchange through the
API, which alone holds the confidential client's secret. The settings reach the browser at
runtime from the API, and with login off — or no API — the application runs as before. The gate
is in the browser; the API does not yet verify tokens.

## Requirements

### Requirement: When login is enabled, nothing renders before the reader is signed in

When the API reports login enabled, the application SHALL send an unauthenticated reader to the
realm's authorization endpoint using Authorization Code with S256 PKCE, `scope=openid`, the
configured client id and the configured redirect URI (the page's origin by default), and SHALL
build no part of the application until the reader returns signed in. When the API reports login
disabled, or there is no API, the application SHALL boot without a login.

#### Scenario: An unauthenticated reader is sent to sign in

- **WHEN** login is enabled and the reader has no session
- **THEN** the browser is redirected to the realm's authorization endpoint with `response_type=code`, `scope=openid`, the client id, the redirect URI and an S256 code challenge

#### Scenario: A returning reader in the same tab is not redirected

- **WHEN** login is enabled and the tab holds a refresh token that has not expired
- **THEN** the session is resumed with a refresh and the application boots without a redirect

#### Scenario: Login off leaves the application as it was

- **WHEN** login is disabled, or no API answers
- **THEN** the application boots with no login and no request to the identity provider

### Requirement: The login settings reach the browser at runtime and the secret never does

The API SHALL serve the login settings — enabled, discovery URL, client id, redirect URI and the
token path — at `GET /api/auth/config`, from its environment. The client secret SHALL be held
only in the API's environment and SHALL appear in no response, image layer or bundle.

#### Scenario: The settings come from the environment

- **WHEN** `SZS_OIDC_CLIENT_ID` is changed and the API restarted
- **THEN** `/api/auth/config` reports the new client id without rebuilding the page

#### Scenario: The secret is in no response and no bundle

- **WHEN** `/api/auth/config` and the built bundle are searched for the client secret
- **THEN** it is found in neither

### Requirement: The token exchange goes through the API, which adds the secret

`POST /api/auth/token` SHALL accept only a form-encoded body of at most 16 KiB with
`grant_type` `authorization_code` or `refresh_token` and the configured `client_id`, SHALL
forward it to the realm's token endpoint with the client's credentials as HTTP Basic when a
secret is configured and with no Origin, Cookie or Referer header, and SHALL return the
upstream's status and body.

#### Scenario: Another grant is refused

- **WHEN** the route receives `grant_type=client_credentials`
- **THEN** it answers 400 and forwards nothing

#### Scenario: Another client is refused

- **WHEN** the route receives a `client_id` other than the configured one
- **THEN** it answers 400 and forwards nothing

#### Scenario: The secret is added on the way

- **WHEN** a valid code exchange is forwarded and a secret is configured
- **THEN** the upstream request carries `Authorization: Basic` for the configured client and no Origin header

### Requirement: The session menu says who is signed in and offers to sign out

When the reader is signed in, the session menu SHALL show their email or username as text and a
*Sign out* control that clears the tab's stored tokens and ends the session at the realm.

#### Scenario: The identity is shown as text

- **WHEN** the signed-in reader opens the session menu
- **THEN** their email or username is shown, and markup in it is shown as text
