/**
 * verifyToken.js — is this the signed-in reader's CIAM access token, and whose.
 *
 * **EVERY WRITE FROM THE PAGE CARRIES ONE WHEN THE LOGIN IS ON** (broker-fed-both-modes, write
 * authorisation). Both modes now write to one shared store, so a write route that took anyone who
 * could reach the page would let a passer-by change the estate. The page sends the token
 * keycloak-js holds as `Authorization: Bearer`; this checks it against the realm's own published
 * keys before the API applies anything.
 *
 * **WHAT IS CHECKED, AND WHY EACH ONE**
 * - the algorithm is RS256 and nothing else — `none` and a shared-secret `HS256` are how forged
 *   tokens get through verifiers that trust the header;
 * - the signature, against the key the header's `kid` names in the realm's JWKS;
 * - the issuer is the realm's, from its own discovery document;
 * - the token has not expired, and is not used before `nbf` (30 s of clock skew allowed);
 * - it was issued to this site's client (`azp`, or `aud` containing it).
 *
 * Keys are cached for ten minutes; a token naming an unknown `kid` refetches them — at most once a
 * minute, so a stream of forged kids cannot make the API hammer the realm.
 *
 * `node:crypto` only; no dependency.
 *
 * @module api/verifyToken
 */

import { createPublicKey, verify as verifySignature } from 'node:crypto';

/** Clock skew tolerated on expiry and not-before, in milliseconds. */
const SKEW_MS = 30_000;

/**
 * A base64url segment, decoded.
 * @param {string} part the segment
 * @returns {Buffer} the bytes
 */
function b64url(part) {
  return Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

/**
 * A refusal.
 * @param {string} sentence why
 * @returns {{ok: false, sentence: string}} the verdict
 */
function refuse(sentence) {
  return { ok: false, sentence };
}

/**
 * Creates the verifier.
 *
 * @param {{oidcConfigUrl: string, clientId: string}} settings from `authSettings`
 * @param {object} [options] options
 * @param {typeof fetch} [options.fetchImpl] the fetch, for tests
 * @param {() => number} [options.now] the clock, for tests
 * @param {number} [options.cacheMs] how long keys are trusted without refetching
 * @returns {{verify: (authorization: string|undefined) => Promise<object>}} the verifier
 */
export function createTokenVerifier(settings, {
  fetchImpl = globalThis.fetch, now = () => Date.now(), cacheMs = 10 * 60_000,
} = {}) {
  let keys = null;
  let issuer = null;
  let fetchedAt = -Infinity;
  let lastForcedAt = -Infinity;

  /**
   * The realm's issuer and signing keys, fetched or cached.
   * @param {boolean} force refetch now, for an unknown kid
   * @returns {Promise<void>} once loaded
   */
  async function load(force) {
    const t = now();
    if (keys && !force && t - fetchedAt < cacheMs) return;
    if (force) {
      if (t - lastForcedAt < 60_000) return;
      lastForcedAt = t;
    }
    const discovery = await fetchImpl(settings.oidcConfigUrl);
    if (!discovery.ok) throw new Error(`the realm's discovery answered ${discovery.status}`);
    const doc = await discovery.json();
    if (typeof doc.jwks_uri !== 'string' || typeof doc.issuer !== 'string') {
      throw new Error('the realm published no keys or no issuer');
    }
    const jwksRes = await fetchImpl(doc.jwks_uri);
    if (!jwksRes.ok) throw new Error(`the realm's keys answered ${jwksRes.status}`);
    const jwks = await jwksRes.json();
    const next = new Map();
    for (const jwk of jwks.keys ?? []) {
      if (jwk.kty !== 'RSA' || (jwk.use && jwk.use !== 'sig') || typeof jwk.kid !== 'string') continue;
      try {
        next.set(jwk.kid, createPublicKey({ key: jwk, format: 'jwk' }));
      } catch {
        // A key this runtime cannot read is skipped, not trusted.
      }
    }
    keys = next;
    issuer = doc.issuer;
    fetchedAt = t;
  }

  return {
    /**
     * Verifies an Authorization header.
     * @param {string|undefined} authorization the header
     * @returns {Promise<{ok: true, subject: string, name: string}|{ok: false, sentence: string}>} the verdict
     */
    async verify(authorization) {
      const match = /^Bearer\s+([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(authorization ?? '');
      if (!match) return refuse('Sign in first: this write carries no access token.');
      const [, h, p, s] = match;
      let header;
      let claims;
      try {
        header = JSON.parse(b64url(h).toString('utf8'));
        claims = JSON.parse(b64url(p).toString('utf8'));
      } catch {
        return refuse('That access token is not readable.');
      }
      if (header.alg !== 'RS256') return refuse('That access token is not signed the way this realm signs.');

      try {
        await load(false);
        if (!keys.has(header.kid)) await load(true);
      } catch (err) {
        return refuse(`The sign-in service could not be reached to check the token (${err.message}).`);
      }
      const key = keys.get(header.kid);
      if (!key) return refuse('That access token was not signed by this realm.');

      const signed = Buffer.from(`${h}.${p}`, 'utf8');
      if (!verifySignature('RSA-SHA256', signed, key, b64url(s))) {
        return refuse('That access token\'s signature does not verify.');
      }
      if (claims.iss !== issuer) return refuse('That access token was issued by another realm.');
      const t = now();
      if (!Number.isFinite(claims.exp) || claims.exp * 1000 + SKEW_MS <= t) {
        return refuse('That sign-in has expired. Sign in again.');
      }
      if (Number.isFinite(claims.nbf) && claims.nbf * 1000 - SKEW_MS > t) {
        return refuse('That access token is not valid yet.');
      }
      const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
      if (claims.azp !== settings.clientId && !audience.includes(settings.clientId)) {
        return refuse('That access token was issued to another application.');
      }
      return {
        ok: true,
        subject: String(claims.sub ?? ''),
        name: String(claims.preferred_username || claims.email || claims.name || claims.sub || 'signed-in user'),
      };
    },
  };
}
