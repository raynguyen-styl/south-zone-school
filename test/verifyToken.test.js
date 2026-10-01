/**
 * verifyToken.test.js — a write is taken only with a token this realm signed for this site.
 *
 * Against a fake realm: a real RSA key pair, a discovery document and a JWKS served by a fake
 * fetch, and tokens signed the way Keycloak signs them — and the ways a forger would not.
 */

import assert from 'node:assert/strict';
import { createSign, generateKeyPairSync } from 'node:crypto';
import test from 'node:test';

import { createTokenVerifier } from '../api/verifyToken.js';

const ISSUER = 'https://ciam.example/realms/demo';
const CLIENT = 'demo-application';
const NOW = Date.UTC(2026, 8, 30, 3, 0, 0);

const realmKey = generateKeyPairSync('rsa', { modulusLength: 2048 });
const forgerKey = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...realmKey.publicKey.export({ format: 'jwk' }), kid: 'k1', use: 'sig', alg: 'RS256' };

const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

/** @returns {string} a signed token */
function token(claims, { key = realmKey.privateKey, alg = 'RS256', kid = 'k1' } = {}) {
  const head = b64({ alg, kid, typ: 'JWT' });
  const body = b64({
    iss: ISSUER, azp: CLIENT, sub: 'u-1', preferred_username: 'ray', exp: NOW / 1000 + 300, ...claims,
  });
  const signer = createSign('RSA-SHA256');
  signer.update(`${head}.${body}`);
  return `Bearer ${head}.${body}.${signer.sign(key).toString('base64url')}`;
}

let fetches = 0;
const fetchImpl = async (url) => {
  fetches += 1;
  const doc = url.endsWith('openid-configuration')
    ? { issuer: ISSUER, jwks_uri: `${ISSUER}/protocol/openid-connect/certs` }
    : { keys: [jwk] };
  return { ok: true, status: 200, json: async () => doc };
};

const verifier = createTokenVerifier(
  { oidcConfigUrl: `${ISSUER}/.well-known/openid-configuration`, clientId: CLIENT },
  { fetchImpl, now: () => NOW },
);

test('the realm\'s token for this site is accepted, and names the reader', async () => {
  const out = await verifier.verify(token({}));
  assert.deepEqual(out, { ok: true, subject: 'u-1', name: 'ray' });
});

test('forged, foreign, expired and wrong-audience tokens are refused in words', async () => {
  const cases = [
    [undefined, /carries no access token/],
    ['Bearer not.a-token', /carries no access token/],
    [token({}, { key: forgerKey.privateKey }), /signature does not verify/],
    [token({}, { alg: 'HS256' }), /not signed the way/],
    [token({}, { kid: 'unknown' }), /not signed by this realm/],
    [token({ iss: 'https://evil.example/realms/demo' }), /another realm/],
    [token({ exp: NOW / 1000 - 3600 }), /expired/],
    [token({ nbf: NOW / 1000 + 3600 }), /not valid yet/],
    [token({ azp: 'someone-else', aud: 'account' }), /another application/],
  ];
  for (const [header, pattern] of cases) {
    const out = await verifier.verify(header);
    assert.equal(out.ok, false, String(header).slice(0, 40));
    assert.match(out.sentence, pattern);
  }
});

test('an unsigned token is refused', async () => {
  const head = b64({ alg: 'none', kid: 'k1' });
  const body = b64({ iss: ISSUER, azp: CLIENT, exp: NOW / 1000 + 300 });
  const out = await verifier.verify(`Bearer ${head}.${body}.x`);
  assert.equal(out.ok, false);
});

test('keys are cached, and an unknown kid refetches at most once a minute', async () => {
  const before = fetches;
  await verifier.verify(token({}));
  await verifier.verify(token({}));
  assert.equal(fetches, before, 'a cached key was fetched again');
  await verifier.verify(token({}, { kid: 'rotated' }));
  const afterOne = fetches;
  await verifier.verify(token({}, { kid: 'rotated-again' }));
  assert.equal(fetches, afterOne, 'a second unknown kid inside a minute refetched');
});
