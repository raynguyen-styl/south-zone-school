/**
 * meshConfig.js — the API's Solace session settings, read under this repository's names or under
 * `iot-platform`'s.
 *
 * **THE SESSION CARRIES LIVE'S READINGS** (`styl/fm/>`, broker-fed-both-modes). It used to carry
 * the assistant's questions too; since `assistant-direct-to-mesh` the page asks the SAM agent over
 * its own session, as `changi-terminal-demo` does, and this module holds no assistant setting.
 *
 * **COPY THE ENV, NOT THE CODE.** The SAM POC's broker login is already written down on the EC2
 * host, in `iot-platform`'s environment, as `SOLACE_URL` / `SOLACE_VPN` / `SOLACE_USER` /
 * `SOLACE_PASSWORD` (its services) and `VITE_SOLACE_*` (its front ends, and farm-monitoring's).
 * Those lines can be pasted into this repository's `.env` unchanged and the API reads them. The
 * `SZS_*` name wins when both are set, which is how the API keeps the broker's `tcps://` SMF
 * address while the page is built with its `wss://` one.
 *
 * Pure: a function of the environment it is handed. Names settings in its sentences, never values.
 *
 * @module api/meshConfig
 */

/**
 * The first non-empty value among the names given.
 * @param {Record<string, string|undefined>} env the environment
 * @param {string[]} names the names, in precedence order
 * @returns {string} the value, or ''
 */
function first(env, names) {
  for (const name of names) {
    const v = env[name];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

/** Where each setting may come from, this repository's name first. */
export const SETTING_NAMES = Object.freeze({
  url: ['SZS_SOLACE_URL', 'SOLACE_URL', 'VITE_SOLACE_URL'],
  vpn: ['SZS_SOLACE_VPN', 'SOLACE_VPN', 'VITE_SOLACE_VPN'],
  user: ['SZS_SOLACE_USER', 'SOLACE_USER', 'VITE_SOLACE_USER'],
  password: ['SZS_SOLACE_PASSWORD', 'SOLACE_PASSWORD', 'VITE_SOLACE_PASSWORD'],
});

/**
 * The session's settings, and why it cannot open when it cannot.
 *
 * @param {Record<string, string|undefined>} env the environment
 * @returns {{settings: {url: string, vpn: string, user: string, password: string},
 *   off: string|null}} the settings; `off` is the sentence the log states, or null
 */
export function meshSettings(env) {
  const get = (key) => first(env, SETTING_NAMES[key]);
  const settings = {
    url: get('url'),
    // Every broker has a message VPN; one nobody configured is the built-in `default`.
    vpn: get('vpn') || 'default',
    user: get('user'),
    password: get('password'),
  };
  const missing = ['url', 'user'].filter((k) => !settings[k]).map((k) => SETTING_NAMES[k].join(' / '));
  if (missing.length > 0) {
    return { settings, off: `No event mesh is configured on this deployment (${missing.join('; ')} not set).` };
  }
  // The schemes solclientjs accepts. Under Node it also has a TCP transport, so the broker's SMF
  // port (tcps://…:55443, tcp://…:55555) works as well as its WebSocket one.
  if (!/^(tcps?|wss?|https?):\/\//i.test(settings.url)) {
    return { settings, off: 'The broker address must start with tcps://, tcp://, wss://, ws://, https:// or http://.' };
  }
  return { settings, off: null };
}
