/**
 * auth.js — the login gate: STYL CIAM, the same way bibo-bus twin signs in.
 *
 * **THE FLOW.** Ask the API whether login is on and with what; fetch the realm's discovery
 * document; point its token endpoint at the API's proxy, which adds the confidential client's
 * secret; then `keycloak-js` with `check-sso`, S256 PKCE and `scope=openid`, returning to the
 * bare origin because Keycloak matches a client's redirect URI exactly. An unauthenticated
 * reader is sent to sign in and the application is not built until they come back.
 *
 * **NOTHING IS COMPILED IN.** The settings come from `GET /api/auth/config` at runtime; this
 * repository's images take no build argument, and the secret is never in the browser at all.
 *
 * **NO API, NO GATE.** The browser-only demonstration has no API to ask and nothing behind one
 * to protect, so a settings request that fails boots the application as it always has.
 *
 * **NO CLOCK OF ITS OWN.** `main.js` hands it `nowMs` for the one question that needs time —
 * whether a stored refresh token has expired. `keycloak-js` keeps its own timers, as a library.
 *
 * @module app/auth/auth
 */

import Keycloak from 'keycloak-js';

const SETTINGS_PATH = '/api/auth/config';

/**
 * Whether a JWT stays valid for a while yet.
 * @param {string} jwt the token
 * @param {number} nowMs the instant
 * @param {number} [skewSec] how long it must still have
 * @returns {boolean} true when it does
 */
export function isJwtUsable(jwt, nowMs, skewSec = 15) {
  try {
    const part = String(jwt).split('.')[1];
    const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 > nowMs + skewSec * 1000;
  } catch {
    return false;
  }
}

/**
 * The realm's issuer from its discovery URL; either form is accepted.
 * @param {string} configUrl the discovery URL or the issuer
 * @returns {string} the issuer
 */
export function issuerOf(configUrl) {
  return String(configUrl ?? '').trim()
    .replace(/\/\.well-known\/openid-configuration\/?$/, '')
    .replace(/\/$/, '');
}

/**
 * Asks the API for the login's settings.
 * @param {string} base the API base
 * @returns {Promise<object|null>} the settings, or null when there is no API to ask
 */
async function settingsFrom(base) {
  try {
    const res = await fetch(`${base}${SETTINGS_PATH}`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Starts the login, or decides there is none.
 *
 * Resolves with `{ auth: null }` when login is off, `{ auth }` when the reader is signed in, and
 * never resolves when the reader has been sent to sign in — the page is leaving.
 *
 * @param {object} options options
 * @param {string} options.base the API base
 * @param {string} options.origin the page's origin
 * @param {() => number} options.nowMs the clock
 * @param {Storage|null} options.storage the tab's session storage, if the browser gives one
 * @returns {Promise<{auth: object|null}>} the outcome
 */
export async function startAuth({
  base, origin, nowMs, storage,
}) {
  const settings = await settingsFrom(base);
  if (!settings?.enabled) return { auth: null };

  const issuer = issuerOf(settings.oidcConfigUrl);
  const res = await fetch(`${issuer}/.well-known/openid-configuration`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`The sign-in service's discovery answered ${res.status}.`);
  const provider = await res.json();
  // THE SECRET IS ADDED ON THE WAY, BY THE API. Every other endpoint stays the realm's own.
  provider.token_endpoint = new URL(settings.tokenPath, origin).href;

  const clientId = settings.clientId;
  const redirectUri = settings.redirectUri || origin;
  const kc = new Keycloak({ oidcProvider: provider, clientId });

  // A RETURNING READER IS RESUMED WITH A REFRESH, not a redirect. Kept for the tab only.
  const key = `kc-tokens:${issuer}:${clientId}`;
  const read = () => {
    try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
  };
  const persist = () => {
    try {
      if (kc.token && kc.refreshToken) {
        storage?.setItem(key, JSON.stringify({
          token: kc.token, refreshToken: kc.refreshToken, idToken: kc.idToken,
        }));
      }
    } catch { /* a browser that refuses storage just signs in again next time */ }
  };
  const forget = () => {
    try { storage?.removeItem(key); } catch { /* nothing to forget */ }
  };

  const stored = read();
  // An expired refresh token would make init spend a refresh that cannot succeed.
  const resumable = Boolean(stored?.token && stored?.refreshToken
    && isJwtUsable(stored.refreshToken, nowMs()));
  if (stored && !resumable) forget();

  await kc.init({
    onLoad: 'check-sso',
    pkceMethod: 'S256',
    checkLoginIframe: false,
    redirectUri,
    scope: 'openid',
    ...(resumable
      ? { token: stored.token, refreshToken: stored.refreshToken, idToken: stored.idToken }
      : {}),
  });

  if (!kc.authenticated) {
    await kc.login({ redirectUri, scope: 'openid' });
    // The page is leaving for the sign-in; nothing below should build.
    return new Promise(() => {});
  }

  persist();
  kc.onAuthSuccess = persist;
  kc.onAuthRefreshSuccess = persist;
  kc.onAuthLogout = forget;
  kc.onTokenExpired = () => {
    kc.updateToken(30).then(persist).catch(() => {
      forget();
      kc.login({ redirectUri, scope: 'openid' });
    });
  };

  return {
    auth: {
      /** @returns {{name: string, email: string, username: string}} who is signed in */
      profile: () => ({
        name: kc.tokenParsed?.name ?? '',
        email: kc.tokenParsed?.email ?? '',
        username: kc.tokenParsed?.preferred_username ?? '',
      }),
      /**
       * The access token a write carries (broker-fed-both-modes), refreshed first when it is
       * within thirty seconds of expiring. The API verifies it against the realm.
       * @returns {Promise<string|null>} the token, or null if the session could not be kept
       */
      bearer: async () => {
        try {
          await kc.updateToken(30);
          return kc.token ?? null;
        } catch {
          return null;
        }
      },
      /** Ends the session here and at the realm. */
      signOut: () => {
        forget();
        kc.logout({ redirectUri: origin });
      },
    },
  };
}
