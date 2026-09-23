/**
 * vite.config.js — the inner loop, and nothing the deployment depends on.
 *
 * **THE ONLY THING HERE IS A DEVELOPMENT PROXY.** In the compose deployment nginx puts the
 * page and the API on one origin, which is what lets the browser reach `/api` with no
 * cross-origin request and no knowledge of where the API is. `npm run dev` and
 * `npm run preview` have no nginx, so they need the same arrangement made locally — and it
 * has to be the same arrangement, because a development setup where the API is at a
 * different origin would hide exactly the class of bug the deployment can have.
 *
 * **NO `define`, NO ENVIRONMENT, NO BUILD-TIME CONFIGURATION.** Anything injected here is
 * compiled into the shipped bundle and readable by anyone who opens the page.
 * `qa/no-build-args.mjs` closes the same door at the Docker end; this file simply has
 * nothing in it that would want opening.
 *
 * @module vite.config
 */

import process from 'node:process';

/** Where the API is during development. The compose deployment never uses this. */
const API = process.env.SZS_DEV_API ?? 'http://127.0.0.1:8401';

/**
 * The proxy both the dev server and the preview server use.
 *
 * `ws` is off and buffering is not a concern here, but the long timeout is: a report can be
 * ten minutes apart, and a proxy that drops a quiet event stream would make the heartbeat
 * look like a bug in the application rather than in the proxy.
 */
const proxy = {
  '/api': {
    target: API,
    changeOrigin: false,
    timeout: 0,
    proxyTimeout: 0,
  },
};

export default {
  server: { proxy },
  preview: { proxy },
  build: {
    // three.js is most of the bundle and it is a single vendored library rather than
    // something that benefits from splitting. The warning is noise here, so the ceiling is
    // raised deliberately rather than the warning being suppressed.
    chunkSizeWarningLimit: 1200,
  },
};
