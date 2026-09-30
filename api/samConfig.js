/**
 * samConfig.js — the assistant's settings, read under this repository's names or under
 * `iot-platform`'s.
 *
 * **COPY THE ENV, NOT THE CODE.** The SAM POC's broker login is already written down on the
 * EC2 host, in `iot-platform`'s environment, as `SOLACE_URL` / `SOLACE_VPN` / `SOLACE_USER` /
 * `SOLACE_PASSWORD` (its services) and `VITE_SOLACE_*` / `VITE_SAM_*` (its front ends, and
 * farm-monitoring's, which uses the same names). Those
 * lines can be pasted into this repository's `.env` unchanged and the API reads them. The
 * `SZS_*` name wins when both are set.
 *
 * **ONE DELIBERATE DIFFERENCE.** In `iot-platform` the `VITE_*` values are compiled into the
 * browser bundle. Here the API reads them at run time and the page never holds them — the
 * repository's rule, and the reason nothing in `src/` imports the broker.
 *
 * **THE TOPICS ARE NOT COPIED.** `VITE_SOLACE_TOPIC_DOMAIN` and `VITE_SAM_SOLACE_TOPIC_*` name
 * `iot-platform`'s own domain and its own agent; pasted here they would send South Zone's
 * questions to that agent. So only `SZS_SAM_TOPIC_*` sets the topics, and the default is
 * `STYL/iot/south-zone-school/system/shared/v1/sam/chat/{request,response,error}`.
 *
 * Pure: a function of the environment it is handed. Names settings in its sentences, never
 * values.
 *
 * @module api/samConfig
 */

import { SAM_TIMEOUT_MS, samTopicsFor } from './sam.js';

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
  mode: ['SZS_SAM_MODE', 'VITE_SAM_MODE'],
  timeoutMs: ['SZS_SAM_TIMEOUT_MS', 'VITE_SAM_TIMEOUT_MS'],
  requestShape: ['SZS_SAM_REQUEST_SHAPE', 'VITE_SAM_SOLACE_REQUEST_SHAPE'],
  // farm-monitoring's switch, off unless set to "true". iot-platform's
  // VITE_SAM_SINGLE_PENDING_FALLBACK is deliberately NOT read: it defaults ON there, so pasting
  // its env would quietly loosen the matching here.
  lenientCorrelation: ['SZS_SAM_LENIENT_CORRELATION', 'VITE_SAM_LENIENT_CORRELATION'],
  name: ['SZS_ASSISTANT_NAME'],
});

/**
 * The assistant's settings, and why it is off when it is.
 *
 * @param {Record<string, string|undefined>} env the environment
 * @returns {{settings: object, off: string|null}} the settings; `off` is the sentence the panel
 *   shows when the assistant is not configured, or null when it is
 */
export function assistantSettings(env) {
  const get = (key) => first(env, SETTING_NAMES[key]);
  const shape = get('requestShape').toLowerCase();
  const settings = {
    url: get('url'),
    // Every broker has a message VPN; one nobody configured is the built-in `default`.
    vpn: get('vpn') || 'default',
    user: get('user'),
    password: get('password'),
    mode: get('mode').toLowerCase(),
    name: get('name') || 'South Zone Schools Analyst',
    timeoutMs: Number(get('timeoutMs')) || SAM_TIMEOUT_MS,
    requestShape: ['payload', 'message'].includes(shape) ? shape : 'flat',
    // STRICT BY DEFAULT, as farm-monitoring learned on its deployment: two tabs each rendered
    // the other's answer. Only "true" lets a reply with NO id reach the single waiting question;
    // a reply carrying another question's id is never delivered, whatever this says.
    singlePendingFallback: get('lenientCorrelation').toLowerCase() === 'true',
    topics: {
      ...samTopicsFor(first(env, ['SZS_SAM_TOPIC_DOMAIN']) || 'south-zone-school'),
      ...(first(env, ['SZS_SAM_TOPIC_REQUEST']) ? { request: first(env, ['SZS_SAM_TOPIC_REQUEST']) } : {}),
      ...(first(env, ['SZS_SAM_TOPIC_RESPONSE']) ? { response: first(env, ['SZS_SAM_TOPIC_RESPONSE']) } : {}),
      ...(first(env, ['SZS_SAM_TOPIC_ERROR']) ? { error: first(env, ['SZS_SAM_TOPIC_ERROR']) } : {}),
    },
  };

  // `iot-platform`'s modes: `solace` is the one that reaches the agent. `mock` answers in the
  // agent's voice from the page, which this repository does not do, so anything but `solace`
  // (or unset) leaves the assistant off and says why.
  if (settings.mode && settings.mode !== 'solace') {
    return { settings, off: `The assistant is switched off here (${SETTING_NAMES.mode[1]} or ${SETTING_NAMES.mode[0]} is "${settings.mode}", not "solace").` };
  }
  const missing = ['url', 'user'].filter((k) => !settings[k]).map((k) => SETTING_NAMES[k].join(' / '));
  if (missing.length > 0) {
    return { settings, off: `No agent is configured on this deployment (${missing.join('; ')} not set).` };
  }
  // The schemes solclientjs accepts. Under Node it also has a TCP transport, so the broker's
  // SMF port (tcps://…:55443, tcp://…:55555) works as well as its WebSocket one.
  if (!/^(tcps?|wss?|https?):\/\//i.test(settings.url)) {
    return { settings, off: 'The broker address must start with tcps://, tcp://, wss://, ws://, https:// or http://.' };
  }
  return { settings, off: null };
}
