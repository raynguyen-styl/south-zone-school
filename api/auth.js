/**
 * auth.js — the login's settings, and the token proxy that holds the client secret.
 *
 * **THE SAME LOGIN AS BIBO-BUS TWIN**, against STYL CIAM's `demo` realm: discovery, then
 * Authorization Code with S256 PKCE and `scope=openid`, then a code exchange that carries the
 * confidential client's secret. The browser does the first two with `keycloak-js`; the third
 * comes through here, because a browser cannot hold a secret — everything in the bundle is
 * readable by whoever opens the page. bibo-bus twin does this step in its nginx; this
 * repository's secrets already live in the API's environment, so it is done here.
 *
 * **IT IS NOT A GENERAL WAY TO SPEND THE SECRET.** Only the two grants the browser needs, only
 * for the configured client, only form-encoded, and small. And it carries none of the
 * visitor's own request to the realm: no Origin (the realm refused the browser's with
 * `Invalid origin` on bibo-bus twin, 28 September 2026), no Cookie, no Referer.
 *
 * **THE API DOES NOT VERIFY TOKENS.** As in bibo-bus twin, the gate is in the browser. The
 * proposal says so and names the change that would close it.
 *
 * @module api/auth
 */

/** The realm's discovery document, when nothing else is configured. */
export const DEFAULT_OIDC_CONFIG_URL = 'https://ciam-uat.styl.solutions/realms/demo/.well-known/openid-configuration';

/** The CIAM client, when nothing else is configured. */
export const DEFAULT_OIDC_CLIENT_ID = 'demo-application';

/** Where the browser posts its token requests. Same origin, under the API's own prefix. */
export const TOKEN_PATH = '/api/auth/token';

/** The largest token request accepted. A code exchange is a few hundred bytes. */
export const TOKEN_BODY_LIMIT = 16 * 1024;

/** The grants the browser needs, and no others. */
const ALLOWED_GRANTS = Object.freeze(['authorization_code', 'refresh_token']);

/**
 * The login's settings, from the environment, with defaults.
 *
 * @param {Record<string, string|undefined>} env the environment
 * @returns {object} the settings, secret included — never send this object to a browser
 */
export function authSettings(env) {
  const configUrl = (env.SZS_OIDC_CONFIG_URL || DEFAULT_OIDC_CONFIG_URL).trim();
  return Object.freeze({
    enabled: env.SZS_AUTH_ENABLED === 'true' || env.SZS_AUTH_ENABLED === '1',
    oidcConfigUrl: configUrl,
    issuer: configUrl.replace(/\/\.well-known\/openid-configuration\/?$/, '').replace(/\/$/, ''),
    clientId: (env.SZS_OIDC_CLIENT_ID || DEFAULT_OIDC_CLIENT_ID).trim(),
    clientSecret: env.SZS_OIDC_CLIENT_SECRET ?? '',
    // Empty means "the page's own origin", which is what Keycloak's exact match wants for a
    // client registered with the bare site address.
    redirectUri: (env.SZS_OIDC_REDIRECT_URI ?? '').trim(),
    tokenEndpoint: (env.SZS_OIDC_TOKEN_ENDPOINT ?? '').trim(),
  });
}

/**
 * What the browser is told. Everything it needs to start a login, and nothing secret.
 *
 * @param {object} settings from `authSettings`
 * @returns {{enabled: boolean, oidcConfigUrl: string, clientId: string, redirectUri: string, tokenPath: string}} the public settings
 */
export function publicAuthSettings(settings) {
  return {
    enabled: settings.enabled,
    oidcConfigUrl: settings.oidcConfigUrl,
    clientId: settings.clientId,
    redirectUri: settings.redirectUri,
    tokenPath: TOKEN_PATH,
  };
}

/**
 * Whether a token request may be forwarded.
 *
 * @param {string} contentType the request's content type
 * @param {string} body the request body
 * @param {object} settings from `authSettings`
 * @returns {{ok: true, form: URLSearchParams}|{ok: false, error: string}} the verdict
 */
export function checkTokenRequest(contentType, body, settings) {
  if (!/^application\/x-www-form-urlencoded\b/i.test(contentType ?? '')) {
    return { ok: false, error: 'A token request is form-encoded.' };
  }
  if (Buffer.byteLength(body ?? '') > TOKEN_BODY_LIMIT) {
    return { ok: false, error: 'That token request is too large.' };
  }
  const form = new URLSearchParams(body ?? '');
  if (!ALLOWED_GRANTS.includes(form.get('grant_type') ?? '')) {
    return { ok: false, error: 'Only the authorization_code and refresh_token grants are proxied.' };
  }
  if (form.get('client_id') !== settings.clientId) {
    return { ok: false, error: 'That client is not the one this deployment signs in with.' };
  }
  return { ok: true, form };
}

/**
 * The headers the forwarded request carries.
 *
 * Built from nothing rather than copied from the visitor's request, so no Origin, Cookie or
 * Referer can travel to the realm by accident.
 *
 * @param {object} settings from `authSettings`
 * @returns {Record<string, string>} the headers
 */
export function upstreamHeaders(settings) {
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  };
  if (settings.clientSecret) {
    // `client_secret_basic`: the realm lists it among its token endpoint auth methods. Both
    // halves are form-encoded first, as RFC 6749 §2.3.1 requires.
    const pair = `${encodeURIComponent(settings.clientId)}:${encodeURIComponent(settings.clientSecret)}`;
    headers.Authorization = `Basic ${Buffer.from(pair).toString('base64')}`;
  }
  return headers;
}

/**
 * Builds the token proxy.
 *
 * @param {object} settings from `authSettings`
 * @param {object} [deps] dependencies
 * @param {typeof fetch} [deps.fetchImpl] the fetch to use
 * @returns {{tokenEndpoint: () => Promise<string>, forward: (contentType: string, body: string) => Promise<{status: number, body: string}>}} the proxy
 */
export function createTokenProxy(settings, { fetchImpl = globalThis.fetch } = {}) {
  /** @type {Promise<string>|null} */
  let endpoint = null;

  /**
   * The realm's token endpoint: configured, or from discovery, fetched once.
   * @returns {Promise<string>} the endpoint
   */
  function tokenEndpoint() {
    if (settings.tokenEndpoint) return Promise.resolve(settings.tokenEndpoint);
    endpoint ??= fetchImpl(settings.oidcConfigUrl, { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) throw new Error(`discovery answered ${res.status}`);
        const doc = await res.json();
        if (typeof doc.token_endpoint !== 'string') throw new Error('discovery named no token endpoint');
        return doc.token_endpoint;
      })
      .catch((err) => {
        endpoint = null; // try again on the next request rather than remember a failure
        throw err;
      });
    return endpoint;
  }

  return {
    tokenEndpoint,

    /**
     * Checks a token request and forwards it with the client's credentials.
     * @param {string} contentType the request's content type
     * @param {string} body the request body
     * @returns {Promise<{status: number, body: string}>} what to answer the browser
     */
    async forward(contentType, body) {
      const verdict = checkTokenRequest(contentType, body, settings);
      if (!verdict.ok) {
        return { status: 400, body: JSON.stringify({ error: 'invalid_request', error_description: verdict.error }) };
      }
      const url = await tokenEndpoint();
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: upstreamHeaders(settings),
        body: verdict.form.toString(),
        redirect: 'error',
      });
      return { status: res.status, body: await res.text() };
    },
  };
}
