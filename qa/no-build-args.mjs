/**
 * no-build-args.mjs — nothing is compiled into the bundle that a runtime could carry.
 *
 * The existing Dockerfile already states this rule at length and the reasoning has not
 * changed: anything passed to a browser bundle at build time is compiled into the shipped
 * JavaScript and readable by anyone who opens the page. Sibling demonstrations in this estate
 * pass broker and administrator credentials that way, which means those values stopped being
 * secrets the moment they were built.
 *
 * What HAS changed is that this prototype now has somewhere better to put configuration. The
 * API serves `GET /api/config` at runtime, so the browser learns the host, the source line
 * and the retention depth when it asks, not when it was built. Once that exists, a build
 * argument is no longer a tradeoff between convenience and exposure — it is only exposure.
 *
 * So the rule is absolute and the list is closed at zero: no `ARG` in any Dockerfile, no
 * `args:` under any compose service. A reviewer can then read `docker history` on the image
 * and find nothing, which is a stronger statement than any promise in a document.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const failures = [];
const checked = [];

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
    // A comment may explain why there are none. An instruction may not introduce one.
    if (/^\s*#/.test(line)) return;
    if (/^\s*ARG\s+\S/.test(line)) {
      failures.push(`  ${rel}:${i + 1}  declares a build argument\n      ${line.trim()}`);
    }
  });
}

for (const name of ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml']) {
  const file = join(ROOT, name);
  if (!existsSync(file)) continue;
  checked.push(name);
  readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*#/.test(line)) return;
    if (/^\s*args\s*:/.test(line)) {
      failures.push(`  ${name}:${i + 1}  passes build arguments\n      ${line.trim()}`);
    }
  });
}

if (failures.length > 0) {
  console.error('\na build argument has appeared\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nAnything passed at build time is compiled into the shipped JavaScript and is readable '
    + 'by anyone who opens the page. There is somewhere better for it now: the API serves its '
    + 'configuration at runtime through GET /api/config, and a credential belongs in the api '
    + "container's environment where `docker history` cannot reach it.\n",
  );
  process.exit(1);
}

console.log(
  `no-build-args OK — ${checked.length} build file(s) checked (${checked.join(', ')}), no ARG `
  + 'and no args:, so nothing configurable is baked into the bundle.',
);
