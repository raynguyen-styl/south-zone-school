/**
 * assistant.js — what the assistant panel says about itself, and what it offers to ask.
 *
 * **COPY AS DATA**, beside the other authored strings, so the panel and any later surface
 * cannot word the same statement two ways — and so a reviewer reading `src/data/` sees
 * everything the panel claims.
 *
 * **NO ANSWER LIVES HERE.** The suggestions are questions, not replies. When the page cannot
 * reach the agent the panel says it is not connected; nothing in this file stands in for it.
 *
 * @module data/assistant
 */

/**
 * The agent's topic domain. **PINNED, NOT CONFIGURED**: a sibling demonstration's env pasted
 * into this one carries its own domain, and following it would send this estate's questions to
 * that demonstration's agent.
 */
export const SAM_TOPIC_DOMAIN = 'south-zone-school';

/** The topic triple `changi-terminal-demo` and its siblings use, for this estate's domain. */
export const SAM_TOPICS = Object.freeze({
  request: `STYL/iot/${SAM_TOPIC_DOMAIN}/system/shared/v1/sam/chat/request`,
  response: `STYL/iot/${SAM_TOPIC_DOMAIN}/system/shared/v1/sam/chat/response`,
  error: `STYL/iot/${SAM_TOPIC_DOMAIN}/system/shared/v1/sam/chat/error`,
});

/** How the page names itself on the shared topics. The agent may branch on it. */
export const SAM_SOURCE = 'south-zone-schools';

/** Who answers, at the head of each reply. */
export const ASSISTANT_AGENT_NAME = 'South Zone Schools Analyst';

/**
 * `farm-monitoring`'s measured timeout: a history question is three to five tool calls through
 * the gateway and the database connector. Changi's is 25 s. Past it the question fails and a late
 * answer is discarded. The agent's own timeout on the SAM POC should be set BELOW it, so a slow
 * answer arrives as an error frame rather than as silence.
 */
export const SAM_TIMEOUT_MS = 40_000;

/** How long the panel's first check waits for the page's broker session to open. */
export const SAM_CONNECT_WAIT_MS = 10_000;

/** The panel's name, in the band and at the head of the panel. */
export const ASSISTANT_TITLE = 'Assistant';

/** What the panel says it can do, above an empty conversation. */
export const ASSISTANT_INTRO = 'Ask about anything on screen — why an alarm fired, why a job '
  + 'is late or unassigned, why a caretaker cannot take a job, what a sensor has been reading.';

/**
 * Where the answers come from, under the conversation.
 *
 * The agent reads the stored history and the platform's rules. Both sources are stored since
 * `broker-fed-both-modes`, each row naming its own, so the sentence no longer says the agent
 * cannot see Demo — that stopped being true when Demo stopped running in the browser.
 */
export const ASSISTANT_BASIS = 'Answers come from the stored history — Demo and Live, kept '
  + 'apart — and the platform’s rules. Check anything important against the screen.';

/** The connection states, as the words the panel prints. */
export const ASSISTANT_STATE = Object.freeze({
  CHECKING: Object.freeze({ id: 'checking', word: 'Checking' }),
  CONNECTED: Object.freeze({ id: 'connected', word: 'Connected' }),
  NOT_CONNECTED: Object.freeze({ id: 'not-connected', word: 'Not connected' }),
});

/** Why a question was not sent while the assistant is not connected. */
export const NOT_CONNECTED_SENTENCE = 'Not sent — the assistant is not connected yet. The '
  + 'question is kept here; try again once it is.';

/** What a stopped question says. */
export const STOPPED_SENTENCE = 'Stopped before an answer arrived.';

/**
 * Limits on what one question sends.
 *
 * A question is a sentence or a paragraph, not a document; the history is the last few turns,
 * enough for "and what about the other school" to mean something, and no more.
 */
export const ASSISTANT_LIMITS = Object.freeze({
  questionChars: 2000,
  historyTurns: 10,
});

/**
 * Suggested questions, chosen from what the reader has open.
 *
 * Worded about "this room", "this school" rather than naming one, because the context sent
 * with the question says which.
 */
export const SUGGESTIONS = Object.freeze({
  room: Object.freeze([
    'What is wrong in this room right now?',
    'Has any sensor in this room stopped reporting?',
  ]),
  school: Object.freeze([
    'What needs attention at this school?',
    'Which jobs at this school are overdue?',
  ]),
  operations: Object.freeze([
    'Which open jobs are overdue, and who holds them?',
    'Why was a job left unassigned by auto-assign?',
  ]),
  estate: Object.freeze([
    'Which school needs attention most, and why?',
    'Why does a school on the map show no data?',
  ]),
  always: Object.freeze([
    'Why can a caretaker not take a job on a given day?',
    'What is the difference between an alarm and a work order?',
  ]),
});
