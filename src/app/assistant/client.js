/**
 * client.js — the one place the browser talks to the assistant, and only through our API.
 *
 * **THE BROWSER NEVER HOLDS THE ASSISTANT'S ADDRESS OR KEY.** Anything in the shipped bundle is
 * readable by whoever opens the page, so the agent platform is reached by the API, with its
 * configuration in the API's environment, and the browser asks the API. The same rule as the
 * Dockerfiles taking no build arguments.
 *
 * **A MISSING ENDPOINT IS A STATE, NOT A FAILURE.** The demonstration must run with nothing but
 * a browser. With no API, or an API that has no assistant route yet, `status()` resolves to
 * not connected and the rest of the application does not notice.
 *
 * The contract, for the API routes to implement:
 *
 *     GET  /api/assistant/status → { connected: boolean, name?: string }
 *     POST /api/assistant/ask    ← { question, context, history: [{ role, text }] }
 *                                → { answer: string (Markdown) } | { error: string }
 *
 * @module app/assistant/client
 */

/** Where the routes are, under the API base. */
const STATUS_PATH = '/api/assistant/status';
const ASK_PATH = '/api/assistant/ask';

/**
 * Builds the assistant client.
 *
 * @param {object} options options
 * @param {string} options.base the API base, as the Live transport uses it
 * @param {typeof fetch} [options.fetchImpl] the fetch to use, for tests
 * @returns {{status: () => Promise<object>, ask: (q: object) => Promise<string>}} the client
 */
export function createAssistantClient({ base, fetchImpl = globalThis.fetch?.bind(globalThis) }) {
  return {
    /**
     * Whether the assistant can be asked.
     * @returns {Promise<{connected: boolean, name?: string, reason?: string}>} never rejects
     */
    async status() {
      if (!fetchImpl) return { connected: false, reason: 'This browser cannot make requests.' };
      try {
        const res = await fetchImpl(`${base}${STATUS_PATH}`, {
          headers: { accept: 'application/json' },
        });
        if (!res.ok) {
          return {
            connected: false,
            reason: res.status === 404
              ? 'The assistant has not been wired to this deployment yet.'
              : `The API answered ${res.status}.`,
          };
        }
        const body = await res.json();
        return {
          connected: body?.connected === true,
          name: typeof body?.name === 'string' ? body.name : undefined,
          reason: body?.connected === true ? undefined : (body?.reason ?? 'The API reports the '
            + 'assistant is not configured.'),
        };
      } catch {
        // No API at all — the browser-only demonstration. Not an error worth a sentence more.
        return { connected: false, reason: 'There is no API behind this page.' };
      }
    },

    /**
     * Asks one question.
     * @param {object} q the question
     * @param {string} q.question what the reader typed
     * @param {object|null} q.context what the reader is looking at, or null
     * @param {Array<{role: string, text: string}>} q.history earlier turns
     * @param {AbortSignal} [q.signal] to stop it
     * @returns {Promise<string>} the answer, as Markdown
     */
    async ask({
      question, context, history, signal,
    }) {
      const res = await fetchImpl(`${base}${ASK_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ question, context, history }),
        signal,
      });
      let body = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      if (!res.ok) {
        throw new Error(body?.error ?? `The assistant could not answer (${res.status}).`);
      }
      if (typeof body?.answer !== 'string' || body.answer.trim() === '') {
        throw new Error('The assistant sent back an empty answer.');
      }
      return body.answer;
    },
  };
}
