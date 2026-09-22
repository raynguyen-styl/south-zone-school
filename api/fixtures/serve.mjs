/**
 * serve.mjs — replays the recorded session over Server-Sent Events.
 *
 * **IT SPEAKS THE SHAPE THE REAL API WILL SPEAK, WHICH IS THE ONLY REASON IT IS WORTH
 * HAVING.** Same event names, same envelope JSON, same heartbeat, same `Last-Event-ID`
 * behaviour. A scene built against this and then pointed at the real API should notice
 * nothing, and if it does notice something then one of the two is wrong and it is better to
 * find that out now than during the week everything lands at once.
 *
 * Deliberately about thirty lines of actual logic and no dependencies. It is scaffolding,
 * not a second implementation to keep in step.
 *
 * Run: `npm run fixtures` then point a client at http://127.0.0.1:8402/api/stream
 *
 * @module api/fixtures/serve
 */

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import process from 'node:process';

const PORT = Number(process.env.SZS_FIXTURE_PORT ?? 8402);
const FILE = new URL('./stream.ndjson', import.meta.url);
/** How fast the recording replays. Ten reports a minute is watchable while building. */
const STEP_MS = Number(process.env.SZS_FIXTURE_STEP_MS ?? 600);

if (!existsSync(FILE)) {
  console.error(
    'api/fixtures/stream.ndjson is missing. Record one first:\n'
    + '  node api/fixtures/record.mjs > api/fixtures/stream.ndjson\n',
  );
  process.exit(1);
}

const lines = readFileSync(FILE, 'utf8').split(/\r?\n/).filter(Boolean);
const envelopes = lines.map((l) => JSON.parse(l));

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, fixture: true, envelopes: envelopes.length }));
    return;
  }

  if (url.pathname !== '/api/stream') {
    res.writeHead(404).end();
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    // Without this a proxy buffers the stream and every event arrives at once, at the end,
    // which looks exactly like a frozen screen.
    'X-Accel-Buffering': 'no',
  });

  // A reconnecting client says where it got to, and the replay resumes rather than
  // restarting. The real API serves the same header from a ring buffer.
  const resumeFrom = Number(req.headers['last-event-id'] ?? -1);
  let i = Number.isFinite(resumeFrom) && resumeFrom >= 0 ? resumeFrom + 1 : 0;

  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 5_000);
  const tick = setInterval(() => {
    if (i >= envelopes.length) i = 0; // loop, so a long build session never runs dry
    const e = envelopes[i];
    res.write(`id: ${i}\nevent: ${e.kind}\ndata: ${JSON.stringify(e)}\n\n`);
    i += 1;
  }, STEP_MS);

  req.on('close', () => {
    clearInterval(tick);
    clearInterval(heartbeat);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `fixture stream on http://127.0.0.1:${PORT}/api/stream — ${envelopes.length} recorded `
    + `envelopes, one every ${STEP_MS} ms, looping. This is a RECORDING of the repository's `
    + 'own generator, not live data and not hand-written.',
  );
});
