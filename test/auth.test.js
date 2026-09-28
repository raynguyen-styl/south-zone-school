/**
 * auth.test.js — the login's settings default to CIAM's demo realm, the browser is told nothing
 * secret, and the token proxy spends the secret on exactly two grants for exactly one client.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  authSettings, checkTokenRequest, createTokenProxy, DEFAULT_OIDC_CLIENT_ID,
  DEFAULT_OIDC_CONFIG_URL, publicAuthSettings, upstreamHeaders,
} from '../api/auth.js';
import { isJwtUsable, issuerOf } from '../src/app/auth/auth.js';

/** A secret that is obviously not one. */
const FAKE_SECRET = 'test-only-not-a-secret';

const FORM = 'application/x-www-form-urlencoded';

test('with nothing set, login is off and points at the CIAM demo realm', () => {
  const s = authSettings({});
  assert.equal(s.enabled, false);
  assert.equal(s.oidcConfigUrl, DEFAULT_OIDC_CONFIG_URL);
  assert.equal(s.oidcConfigUrl, 'https://ciam-uat.styl.solutions/realms/demo/.well-known/openid-configuration');
  assert.equal(s.clientId, DEFAULT_OIDC_CLIENT_ID);
  assert.equal(s.clientId, 'demo-application');
  assert.equal(s.issuer, 'https://ciam-uat.styl.solutions/realms/demo');
  assert.equal(s.redirectUri, '');
  assert.equal(authSettings({ SZS_AUTH_ENABLED: 'true' }).enabled, true);
});

test('the browser is told nothing secret', () => {
  const pub = publicAuthSettings(authSettings({ SZS_AUTH_ENABLED: 'true', SZS_OIDC_CLIENT_SECRET: FAKE_SECRET }));
  assert.ok(!JSON.stringify(pub).includes(FAKE_SECRET));
  assert.deepEqual(Object.keys(pub).sort(), ['clientId', 'enabled', 'oidcConfigUrl', 'redirectUri', 'tokenPath']);
  assert.equal(pub.tokenPath, '/api/auth/token');
});

test('only the code and refresh grants, for the configured client, form-encoded, are forwarded', () => {
  const s = authSettings({});
  assert.equal(checkTokenRequest(FORM, 'grant_type=authorization_code&client_id=demo-application&code=x', s).ok, true);
  assert.equal(checkTokenRequest(FORM, 'grant_type=refresh_token&client_id=demo-application&refresh_token=x', s).ok, true);
  assert.equal(checkTokenRequest(FORM, 'grant_type=client_credentials&client_id=demo-application', s).ok, false);
  assert.equal(checkTokenRequest(FORM, 'grant_type=password&client_id=demo-application', s).ok, false);
  assert.equal(checkTokenRequest(FORM, 'grant_type=authorization_code&client_id=someone-else', s).ok, false);
  assert.equal(checkTokenRequest('application/json', '{}', s).ok, false);
  assert.equal(checkTokenRequest(FORM, `grant_type=authorization_code&client_id=demo-application&x=${'a'.repeat(20000)}`, s).ok, false);
});

test('the secret travels as HTTP Basic, and no Origin, Cookie or Referer is sent', () => {
  const h = upstreamHeaders(authSettings({ SZS_OIDC_CLIENT_SECRET: FAKE_SECRET }));
  assert.equal(h.Authorization, `Basic ${Buffer.from(`demo-application:${FAKE_SECRET}`).toString('base64')}`);
  for (const k of ['Origin', 'Cookie', 'Referer']) assert.ok(!(k in h), `${k} must not be forwarded`);
  assert.ok(!('Authorization' in upstreamHeaders(authSettings({}))));
});

test('the proxy forwards to the discovered token endpoint and refuses without forwarding', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('openid-configuration')) {
      return { ok: true, json: async () => ({ token_endpoint: 'https://idp.example/token' }) };
    }
    return { status: 200, text: async () => '{"access_token":"a"}' };
  };
  const proxy = createTokenProxy(authSettings({ SZS_OIDC_CLIENT_SECRET: FAKE_SECRET }), { fetchImpl });

  const refused = await proxy.forward(FORM, 'grant_type=client_credentials&client_id=demo-application');
  assert.equal(refused.status, 400);
  assert.equal(calls.length, 0);

  const ok = await proxy.forward(FORM, 'grant_type=authorization_code&client_id=demo-application&code=c');
  assert.equal(ok.status, 200);
  const post = calls.find((c) => c.url === 'https://idp.example/token');
  assert.ok(post);
  assert.equal(post.init.method, 'POST');
  assert.match(post.init.headers.Authorization, /^Basic /);
});

test('the browser side reads the issuer and the refresh token’s expiry', () => {
  assert.equal(issuerOf(DEFAULT_OIDC_CONFIG_URL), 'https://ciam-uat.styl.solutions/realms/demo');
  const jwt = (exp) => `h.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.s`;
  assert.equal(isJwtUsable(jwt(2_000), 1_000_000), true);
  assert.equal(isJwtUsable(jwt(1_000), 1_000_000), false);
  assert.equal(isJwtUsable('garbage', 0), false);
});
