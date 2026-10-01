/**
 * assistant.js — the chat panel: ask the platform about what is on screen.
 *
 * **IT ASKS; IT NEVER ANSWERS FOR THE ASSISTANT.** Every answer comes back through the client
 * from the API. Until the assistant is wired, the panel says *Not connected* and marks a
 * question sent anyway as not sent — a canned reply would be a fabricated answer on an
 * operator's screen, which is the thing the disclosure rule exists to prevent.
 *
 * **IT IS HANDED WHAT THE READER IS LOOKING AT.** The context is composed by `main.js` from
 * the selection, shown in the panel as "Asking about …", and sent with each question unless the
 * reader switches it off. The panel reads no URL and no store, and names no school.
 *
 * **IT HOLDS NO CLOCK.** No timestamps, no timer; the waiting state is a CSS animation and the
 * stop control aborts the request.
 *
 * @module ui/assistant
 */

import {
  ASSISTANT_BASIS, ASSISTANT_INTRO, ASSISTANT_LIMITS, ASSISTANT_STATE, ASSISTANT_TITLE,
  NOT_CONNECTED_SENTENCE, STOPPED_SENTENCE, SUGGESTIONS,
} from '../data/assistant.js';
import { renderAnswer } from './assistantText.js';

/**
 * @typedef {object} AssistantContext
 * @property {string} label    the place, as the reader reads it
 * @property {string} kind     `room`, `school`, `operations` or `estate`
 * @property {object} payload  what is sent with the question
 */

/**
 * Builds the chat panel.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.client the assistant client
 * @param {() => void} [options.onClose] the panel was closed
 * @returns {object} the panel
 */
export function createAssistantPanel({ doc, client, onClose = () => {} }) {
  /** @type {AssistantContext} */
  let context = { label: '', kind: 'estate', payload: {} };
  let includeContext = true;
  /** @type {{connected: boolean, name?: string, reason?: string}|null} */
  let status = null;
  let checking = false;
  /**
   * The conversation.
   * @type {Array<{id: number, role: string, text: string, state: string, error?: string}>}
   */
  const messages = [];
  let nextId = 1;
  /** @type {AbortController|null} */
  let inFlight = null;

  const element = doc.createElement('section');
  element.className = 'assistant';
  element.setAttribute('aria-label', ASSISTANT_TITLE);

  // --- head ----------------------------------------------------------------------
  const head = doc.createElement('header');
  head.className = 'assistant__head';
  const title = doc.createElement('h2');
  title.className = 'assistant__title';
  title.textContent = ASSISTANT_TITLE;
  const state = doc.createElement('button');
  state.type = 'button';
  state.className = 'assistant__state';
  state.title = 'Check the connection again';
  state.addEventListener('click', () => checkStatus());
  const reset = doc.createElement('button');
  reset.type = 'button';
  reset.className = 'assistant__action';
  reset.textContent = 'New conversation';
  reset.addEventListener('click', () => {
    inFlight?.abort();
    messages.length = 0;
    paint();
    field.focus();
  });
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'assistant__close';
  close.textContent = '✕';
  close.setAttribute('aria-label', `Close the ${ASSISTANT_TITLE.toLowerCase()}`);
  close.addEventListener('click', () => api.close());
  head.append(title, state, reset, close);
  element.appendChild(head);

  // --- what the question will be about ---------------------------------------------
  const about = doc.createElement('div');
  about.className = 'assistant__about';
  const aboutText = doc.createElement('p');
  aboutText.className = 'assistant__aboutText';
  const aboutSwitch = doc.createElement('label');
  aboutSwitch.className = 'assistant__aboutSwitch';
  const aboutBox = doc.createElement('input');
  aboutBox.type = 'checkbox';
  aboutBox.checked = true;
  aboutBox.addEventListener('change', () => {
    includeContext = aboutBox.checked;
    paintAbout();
  });
  aboutSwitch.append(aboutBox, doc.createTextNode(' Include what I am looking at'));
  about.append(aboutText, aboutSwitch);
  element.appendChild(about);

  // --- the conversation -----------------------------------------------------------
  const log = doc.createElement('div');
  log.className = 'assistant__log';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  element.appendChild(log);

  // --- the composer ---------------------------------------------------------------
  const form = doc.createElement('form');
  form.className = 'assistant__composer';
  const field = doc.createElement('textarea');
  field.className = 'assistant__field';
  field.rows = 2;
  field.maxLength = ASSISTANT_LIMITS.questionChars;
  field.placeholder = 'Ask a question';
  field.setAttribute('aria-label', 'Your question');
  const send = doc.createElement('button');
  send.type = 'submit';
  send.className = 'assistant__send';
  const hint = doc.createElement('p');
  hint.className = 'assistant__hint';
  hint.textContent = 'Enter to send · Shift+Enter for a new line';
  form.append(field, send, hint);
  element.appendChild(form);

  const basis = doc.createElement('p');
  basis.className = 'assistant__basis';
  basis.textContent = ASSISTANT_BASIS;
  element.appendChild(basis);

  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  field.addEventListener('input', () => paintSend());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (inFlight) {
      inFlight.abort();
      return;
    }
    const question = field.value.trim().slice(0, ASSISTANT_LIMITS.questionChars);
    if (!question) return;
    field.value = '';
    ask(question);
  });
  element.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      api.close();
    }
  });

  // --- behaviour --------------------------------------------------------------------

  /** Asks the API whether the assistant can be asked. */
  async function checkStatus() {
    if (checking) return;
    checking = true;
    paintState();
    status = await client.status();
    checking = false;
    paintState();
  }

  /**
   * Sends one question, or marks it not sent.
   * @param {string} question the question
   * @param {object} [existing] the message being retried
   * @returns {Promise<void>}
   */
  async function ask(question, existing = null) {
    const user = existing ?? { id: nextId++, role: 'user', text: question, state: 'sent' };
    if (!existing) messages.push(user);
    user.state = 'sent';
    delete user.error;

    if (!status?.connected) await checkStatus();
    if (!status?.connected) {
      user.state = 'unsent';
      user.error = NOT_CONNECTED_SENTENCE;
      paint();
      return;
    }

    const reply = { id: nextId++, role: 'assistant', text: '', state: 'pending' };
    messages.splice(messages.indexOf(user) + 1, 0, reply);
    inFlight = new AbortController();
    paint();

    try {
      reply.text = await client.ask({
        question,
        context: includeContext ? context.payload : null,
        history: historyBefore(user),
        signal: inFlight.signal,
      });
      reply.state = 'done';
    } catch (err) {
      if (err?.name === 'AbortError') {
        reply.state = 'stopped';
        reply.error = STOPPED_SENTENCE;
      } else {
        reply.state = 'failed';
        reply.error = err?.message ?? String(err);
      }
    } finally {
      inFlight = null;
      paint();
    }
  }

  /**
   * The answered turns before a message, most recent last, capped.
   * @param {object} upTo the message
   * @returns {Array<{role: string, text: string}>} the history
   */
  function historyBefore(upTo) {
    const before = messages.slice(0, messages.indexOf(upTo))
      .filter((m) => m.state === 'done' || (m.role === 'user' && m.state === 'sent'))
      .map((m) => ({ role: m.role, text: m.text }));
    return before.slice(-ASSISTANT_LIMITS.historyTurns * 2);
  }

  // --- painting -----------------------------------------------------------------------

  /** Repaints the connection word. */
  function paintState() {
    let s = ASSISTANT_STATE.NOT_CONNECTED;
    if (checking) s = ASSISTANT_STATE.CHECKING;
    else if (status?.connected) s = ASSISTANT_STATE.CONNECTED;
    state.dataset.state = s.id;
    state.textContent = s.word;
    state.setAttribute(
      'aria-label',
      // A reason is a sentence with its own full stop; the label does not add a second one.
      `${s.word}${status?.reason && !status.connected ? `. ${status.reason.replace(/\.\s*$/, '')}` : ''}. Check again.`,
    );
    if (status?.reason && !status.connected) state.title = `${status.reason} Select to check again.`;
  }

  /** Repaints what the question will be about. */
  function paintAbout() {
    aboutText.replaceChildren();
    const lead = doc.createElement('span');
    lead.className = 'assistant__aboutLead';
    lead.textContent = includeContext ? 'Asking about' : 'Not sending what is on screen';
    aboutText.appendChild(lead);
    if (includeContext && context.label) {
      const where = doc.createElement('span');
      where.className = 'assistant__aboutWhere';
      where.textContent = context.label;
      aboutText.appendChild(where);
    }
  }

  /** Repaints the send control. */
  function paintSend() {
    send.textContent = inFlight ? 'Stop' : 'Send';
    send.dataset.stop = String(Boolean(inFlight));
    send.disabled = !inFlight && field.value.trim() === '';
  }

  /** Repaints the conversation. */
  function paintLog() {
    log.replaceChildren();
    if (messages.length === 0) {
      log.appendChild(emptyState());
      return;
    }
    for (const m of messages) log.appendChild(bubble(m));
    log.scrollTop = log.scrollHeight;
  }

  /** Repaints everything. */
  function paint() {
    paintState();
    paintAbout();
    paintLog();
    paintSend();
  }

  /**
   * The empty conversation: what the panel can do, and somewhere to start.
   * @returns {HTMLElement} the block
   */
  function emptyState() {
    const box = doc.createElement('div');
    box.className = 'assistant__empty';
    const intro = doc.createElement('p');
    intro.textContent = ASSISTANT_INTRO;
    box.appendChild(intro);

    const list = doc.createElement('ul');
    list.className = 'assistant__suggestions';
    const picks = [...(SUGGESTIONS[context.kind] ?? []), ...SUGGESTIONS.always];
    for (const q of picks) {
      const li = doc.createElement('li');
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'assistant__suggestion';
      b.textContent = q;
      b.addEventListener('click', () => ask(q));
      li.appendChild(b);
      list.appendChild(li);
    }
    box.appendChild(list);
    return box;
  }

  /**
   * One message.
   * @param {object} m the message
   * @returns {HTMLElement} the bubble
   */
  function bubble(m) {
    const item = doc.createElement('article');
    item.className = 'bubble';
    item.dataset.role = m.role;
    item.dataset.state = m.state;

    const who = doc.createElement('p');
    who.className = 'bubble__who';
    who.textContent = m.role === 'user' ? 'You' : (status?.name ?? ASSISTANT_TITLE);
    item.appendChild(who);

    const body = doc.createElement('div');
    body.className = 'bubble__body';
    if (m.role === 'assistant' && m.state === 'done') {
      body.appendChild(renderAnswer(doc, m.text));
    } else if (m.role === 'assistant' && m.state === 'pending') {
      const dots = doc.createElement('span');
      dots.className = 'bubble__pending';
      dots.textContent = 'Thinking';
      body.appendChild(dots);
    } else {
      body.textContent = m.text;
    }
    item.appendChild(body);

    if (m.error) {
      const why = doc.createElement('p');
      why.className = 'bubble__error';
      why.textContent = m.error;
      item.appendChild(why);
    }

    const actions = doc.createElement('div');
    actions.className = 'bubble__actions';
    if (m.state === 'unsent') {
      actions.appendChild(action('Try again', () => ask(m.text, m)));
    }
    if (m.role === 'assistant' && (m.state === 'failed' || m.state === 'stopped')) {
      const question = messages[messages.indexOf(m) - 1];
      if (question) {
        actions.appendChild(action('Try again', () => {
          messages.splice(messages.indexOf(m), 1);
          ask(question.text, question);
        }));
      }
    }
    if (m.role === 'assistant' && m.state === 'done') {
      const copy = action('Copy', async () => {
        try {
          await doc.defaultView?.navigator?.clipboard?.writeText(m.text);
          copy.textContent = 'Copied';
        } catch {
          copy.textContent = 'Copy failed';
        }
      });
      actions.appendChild(copy);
    }
    if (actions.childNodes.length > 0) item.appendChild(actions);
    return item;
  }

  /**
   * A small text button.
   * @param {string} label what it says
   * @param {() => void} onClick what it does
   * @returns {HTMLElement} the button
   */
  function action(label, onClick) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'linkButton';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  const api = {
    element,

    /**
     * Restates what the reader is looking at.
     * @param {AssistantContext} next the context
     * @returns {void}
     */
    setContext(next) {
      const changed = next.label !== context.label || next.kind !== context.kind;
      context = next;
      if (!changed) return;
      paintAbout();
      // The suggestions follow the selection only while nothing has been asked.
      if (messages.length === 0) paintLog();
    },

    /** Opens the panel and puts the cursor in the question field. */
    open() {
      element.hidden = false;
      if (status === null) checkStatus();
      paint();
      field.focus();
    },

    /** Closes the panel. */
    close() {
      element.hidden = true;
      onClose();
    },

    /** @returns {boolean} whether the panel is open */
    isOpen: () => !element.hidden,
  };

  element.hidden = true;
  paint();
  return api;
}
