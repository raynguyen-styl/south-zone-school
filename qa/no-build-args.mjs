/**
 * no-build-args.mjs — nothing is compiled into the bundle but the assistant's six settings.
 *
 * Anything passed to a browser bundle at build time is compiled into the shipped JavaScript and
 * readable by anyone who opens the page. For every setting this prototype has but one, there is
 * somewhere better to put it: the API serves `GET /api/config` at runtime, so the browser learns
 * the host, the source line and the retention depth when it asks, not when it was built, and a
 * credential stays in the api container's environment.
 *
 * **THE ONE EXCEPTION IS THE ASSISTANT'S SOLACE SESSION** (`assistant-direct-to-mesh`). Ray
 * decided on 30 September 2026 that the page asks the SAM agent over its own broker session, as
 * `changi-terminal-demo` and `farm-monitoring` do, with the broker login as build arguments of the
 * web image — accepting, after it was named, that the login is public once built.
 *
 * So the list is closed at those six names, not opened: every `ARG` in any Dockerfile and every
 * key under an `args:` block in the compose file must be one of them, and anything else fails the
 * build. That is what keeps the store's password, the write token and the sign-in client secret
 * out of the bundle by construction rather than by care.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** The page's assistant settings — `src/config/env.js` `assistantSettings()` reads exactly these. */
export const ALLOWED = Object.freeze([
  'VITE_SAM_MODE',
  'VITE_SOLACE_URL',
  'VITE_SOLACE_VPN',
  'VITE_SOLACE_USER',
  'VITE_SOLACE_PASSWORD',
  'VITE_SAM_TIMEOUT_MS',
]);

const failures = [];
const checked = [];
const seen = new Set();

/**
 * Every Dockerfile in the tree, wherever it lives.
 * @param {string} dir the directory
 * @param {string[]} found accumulator
 * @returns {string[]} the paths
 */
function findDockerfiles(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
      findDockerfiles(full, found);
      continue;
    }
    if (name === 'Dockerfile' || name.startsWith('Dockerfile.')) found.push(full);
  }
  return found;
}

for (const file of findDockerfiles(ROOT)) {
  const rel = relative(ROOT, file).split('\\').join('/');
  checked.push(rel);
  readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
    // A comment may explain why. An instruction may introduce only an allowed name.
    if (/^\s*#/.test(line)) return;
    const arg = line.match(/^\s*ARG\s+([A-Za-z_][A-Za-z0-9_]*)/);
    if (!arg) return;
    seen.add(arg[1]);
    if (!ALLOWED.includes(arg[1])) {
      failures.push(`  ${rel}:${i + 1}  declares the build argument ${arg[1]}\n      ${line.trim()}`);
    }
  });
}

for (const name of ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml']) {
  const file = join(ROOT, name);
  if (!existsSync(file)) continue;
  checked.push(name);
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  let block = null; // the indentation of the `args:` key being read, or null outside one
  lines.forEach((line, i) => {
    if (/^\s*(#|$)/.test(line)) return;
    const indent = line.match(/^\s*/)[0].length;
    if (block !== null && indent <= block) block = null;
    const opens = line.match(/^(\s*)args\s*:\s*(.*)$/);
    if (opens) {
      // An inline mapping or list (`args: { … }`) cannot be read line by line, so it is refused.
      if (opens[2].trim() !== '') {
        failures.push(`  ${name}:${i + 1}  passes build arguments inline, which this gate cannot read\n      ${line.trim()}`);
      }
      block = opens[1].length;
      return;
    }
    if (block === null) return;
    // `- NAME`, `- NAME=value` or `NAME: value`.
    const key = line.match(/^\s*(?:-\s*)?["']?([A-Za-z_][A-Za-z0-9_]*)/)?.[1];
    if (!key) return;
    seen.add(key);
    if (!ALLOWED.includes(key)) {
      failures.push(`  ${name}:${i + 1}  passes the build argument ${key}\n      ${line.trim()}`);
    }
  });
}

if (failures.length > 0) {
  console.error('\na build argument outside the assistant\'s six has appeared\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nAnything passed at build time is compiled into the shipped JavaScript and is readable by '
    + 'anyone who opens the page. Only the assistant\'s Solace session is configured that way, by '
    + `decision (${ALLOWED.join(', ')}). Everything else reaches the browser from the API at `
    + 'runtime through GET /api/config, and a credential belongs in the api container\'s '
    + 'environment where `docker history` cannot reach it.\n',
  );
  process.exit(1);
}

console.log(
  `no-build-args OK — ${checked.length} build file(s) checked (${checked.join(', ')}); `
  + `${seen.size} build argument name(s) in use, every one of them the assistant's.`,
);
