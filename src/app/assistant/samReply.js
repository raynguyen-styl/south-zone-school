/**
 * samReply.js — whatever the SAM gateway publishes, as `{ correlationId, reply }`.
 *
 * **PORTED FROM `changi-terminal-demo/src/dashboard/samClient.js`**, which is the shape the
 * event-mesh gateways in this estate are already configured against. The parser is forgiving on
 * purpose, because the gateway genuinely produces every one of these:
 *
 * - raw JSON, a fenced ```json block, or a bare string;
 * - the body wrapped in `payload` or `message`, or not;
 * - the text under `reply`, `text`, `answer` or `content`;
 * - an envelope nested inside the text field as a string, which is how a reader once ended up
 *   reading `{"correlationId":…,"reply":"…"}` as the answer;
 * - the `«correlationId: x» «reply: y»` template form, from `mpa-oob-monitoring-demo`'s edge.
 *
 * Pure: no broker, no clock. It lived in `api/` while the API relayed the question; it moved
 * with the question into the page (`assistant-direct-to-mesh`), unchanged.
 *
 * @module app/assistant/samReply
 */

/** The longest frame text parsed as structure; the broker's own messages are far smaller. */
const MAX_FRAME_CHARS = 256 * 1024;

/** How deep an envelope inside an envelope is unwrapped. */
const MAX_UNWRAP = 3;

/**
 * A fenced block's body, or the text trimmed.
 * @param {unknown} str the text
 * @returns {string} the text
 */
function stripFence(str) {
  const t = typeof str === 'string' ? str.trim() : '';
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m ? m[1].trim() : t;
}

/**
 * The first balanced JSON object in text that may carry something either side of it.
 * @param {string} text the text
 * @returns {object|null} the object
 */
function jsonObjectIn(text) {
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/**
 * The last resort: lift the reply out of an envelope no parser would take.
 * @param {string} text the text
 * @returns {string|null} the reply
 */
function replyFieldIn(text) {
  const m = /"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(text);
  if (!m) return null;
  try {
    return JSON.parse(`"${m[1]}"`);
  } catch {
    return m[1];
  }
}

/**
 * The template form, `«correlationId: x» «reply: y»`.
 * @param {string} text the text
 * @returns {{correlationId: string|undefined, reply: string}|null} the parts
 */
function templateIn(text) {
  if (!text.includes('«')) return null;
  const corr = text.match(/«\s*correlationId\s*:\s*([^»]+?)\s*»/i);
  const reply = text.match(/«\s*reply\s*:\s*([^»]*?)\s*»/i);
  if (!corr && !reply) return null;
  return { correlationId: corr?.[1]?.trim(), reply: reply?.[1]?.trim() ?? '' };
}

/**
 * The text of an A2A message's parts — where SAM's agent-to-agent frames carry the answer.
 * From `iot-platform/front-end-patient-rtls/src/dashboard/samClient.js`.
 * @param {unknown} parts the parts
 * @returns {string} the text, or ''
 */
function textFromParts(parts) {
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => (typeof part?.text === 'string' ? part.text : (part?.data?.text ?? '')))
    .filter((t) => typeof t === 'string' && t.trim())
    .join('\n');
}

/**
 * The answer text of an A2A frame, wherever the frame nests its message.
 * @param {object} body the frame
 * @returns {string} the text, or ''
 */
function a2aTextIn(body) {
  return textFromParts(body?.result?.status?.message?.parts)
    || textFromParts(body?.status?.message?.parts)
    || textFromParts(body?.result?.message?.parts)
    || textFromParts(body?.message?.parts);
}

/**
 * Whether an A2A frame says more is coming: `final: false`, a status update that is not
 * `completed`, or a working/submitted state with nothing to show yet.
 * @param {object} body the frame
 * @param {boolean} hasText whether it carries answer text
 * @returns {boolean} yes
 */
function isUnfinished(body, hasText) {
  if (body?.result?.final === false || body?.final === false) return true;
  const state = String(body?.result?.status?.state ?? body?.status?.state ?? '').toLowerCase();
  const kind = String(body?.result?.kind ?? body?.kind ?? '').toLowerCase();
  const final = body?.result?.final === true || body?.final === true;
  if (kind === 'status-update' && state !== 'completed' && !final) return true;
  return !hasText && (kind === 'status-update' || ['working', 'submitted', 'input-required'].includes(state));
}

/** The gateway's receipt, published before the agent has answered anything. */
const GATEWAY_RECEIPT = /^\s*Request received by gateway/i;

/** SAM's own response-template failure, which the agent's text is not. */
const TEMPLATE_ERROR = /\[Template Error[^\]]*\]/i;

/**
 * What a frame is.
 * - `answer`: the agent's reply, in `reply`;
 * - `waiting`: a receipt, a progress frame or an unfinished A2A frame — the question keeps waiting;
 * - `templateError`: SAM failed to render its own response template — a failure, not an answer.
 * @typedef {'answer'|'waiting'|'templateError'} FrameKind
 */

/**
 * Normalises one frame from the response or error topic.
 * @param {unknown} payload the decoded frame
 * @returns {{correlationId: string|undefined, reply: string, kind: FrameKind}} the parts
 */
export function parseSamReply(payload) {
  // BOUNDED BEFORE ANY PATTERN RUNS. A frame is an answer of a few kilobytes; one past this is
  // taken as text as it is, so no fence or template pattern ever scans an unbounded string.
  if (typeof payload === 'string' && payload.length > MAX_FRAME_CHARS) {
    return { correlationId: undefined, reply: payload.slice(0, MAX_FRAME_CHARS), kind: 'answer' };
  }
  const out = readFrame(payload);
  let kind = out.kind ?? 'answer';
  if (kind === 'answer' && (!out.reply.trim() || GATEWAY_RECEIPT.test(out.reply))) kind = 'waiting';
  if (kind === 'answer' && TEMPLATE_ERROR.test(out.reply)) kind = 'templateError';
  return { correlationId: out.correlationId, reply: out.reply, kind };
}

/**
 * The id and text of a frame, before it is classified.
 * @param {unknown} payload the decoded frame
 * @returns {{correlationId: string|undefined, reply: string, kind?: FrameKind}} the parts
 */
function readFrame(payload) {
  let body = payload;
  if (typeof body === 'string') {
    const s = stripFence(body);
    const template = templateIn(s);
    if (template) return template;
    let parsed = null;
    try {
      parsed = JSON.parse(s);
    } catch {
      // A RAW LINE BREAK, CARRIAGE RETURN OR TAB INSIDE A JSON STRING makes the whole frame
      // unparseable — the agent's commonest malformation, and `farm-monitoring` repairs it the
      // same way: escape them and try again, then look for an object inside prose.
      const controlSafe = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
      try {
        parsed = JSON.parse(controlSafe);
      } catch {
        parsed = jsonObjectIn(s) ?? jsonObjectIn(controlSafe);
      }
    }
    if (parsed === null || typeof parsed !== 'object') {
      return { correlationId: undefined, reply: replyFieldIn(s) ?? s };
    }
    body = parsed;
  }
  if (body && typeof body === 'object') {
    // The wrappers the estate's gateways use, `result` and `body` from `farm-monitoring`.
    const inner = body.payload ?? body.message ?? body.data ?? body.body
      ?? (body.result && typeof body.result === 'object' && !body.result.status ? body.result : null)
      ?? body;
    const source = inner && typeof inner === 'object' ? inner : body;
    let reply = source.reply ?? source.text ?? source.answer ?? source.content ?? source.output
      ?? (typeof inner === 'string' ? inner : '');
    if (typeof reply !== 'string' || !reply.trim()) reply = a2aTextIn(body) || (typeof reply === 'string' ? reply : '');
    let correlationId = source.correlationId ?? source.correlation_id ?? body.correlationId ?? body.correlation_id;
    for (let depth = 0; depth < MAX_UNWRAP && typeof reply === 'string'
      && (/^\s*[{[]/.test(stripFence(reply)) || reply.includes('«')); depth += 1) {
      const nested = readFrame(stripFence(reply));
      if (!nested.reply || nested.reply === reply) break;
      reply = nested.reply;
      correlationId = correlationId ?? nested.correlationId;
    }
    const text = typeof reply === 'string' ? reply : JSON.stringify(reply);
    return {
      correlationId: correlationId === undefined || correlationId === null ? undefined : String(correlationId),
      reply: text,
      ...(isUnfinished(body, Boolean(text.trim())) ? { kind: 'waiting' } : {}),
    };
  }
  return { correlationId: undefined, reply: String(body ?? '') };
}
