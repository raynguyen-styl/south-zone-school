# Design — a URL the buyer can open

## The shape of it

```
   BUILD STAGE                          SERVE STAGE
   ─────────────────────────            ─────────────────────────
   node:22-alpine                       nginx:alpine
     npm ci            (lockfile)         nginx.conf → conf.d/
     npm run build     (vite)             dist/      → html/
     assert dist/      (4 files)          EXPOSE 8080
     assert disclosure (qa/ gate)         HEALTHCHECK wget /
   ─────────────────────────            ─────────────────────────
   discarded                            ← the only shipped layer.
                                          no node, no npm, no source
```

One container. No compose network, no second service, no shared volume, nothing to
resolve at startup. The whole of `docker-compose.yml` exists to declare the port, the
restart policy, the memory ceiling and the container name in a file rather than in
somebody's shell history.

## Why there is no SPA fallback

The baseline has `try_files $uri $uri/ /index.html`, and it cost that repository twice: it
silently swallowed `/api/sam/chat` for a while, and it makes a request for a **missing file
return HTTP 200 with the application shell**. The baseline's runbook then needs a whole
section teaching a reader how to verify a deploy *around* that behaviour — a bogus control
path first, then enumerating hashed assets out of the container, because a status code
proves nothing.

This application does not need the fallback. Every URL it produces is `/` with a query
string:

```
$ grep -rn "pathname\|pushState" src/
src/main.js:158:    window.history.replaceState(null, '', url);
```

`replaceState` with `?section=`, `?campus=`, `?room=`, `?mode=sim`. Nothing reads
`location.pathname`. There is no route to fall back to.

```
   WITH FALLBACK                     WITHOUT  (chosen)
   ─────────────────────────         ─────────────────────────
   GET /assets/gone.js               GET /assets/gone.js
     → 200 · text/html · 1.3 KB        → 404
       the shell, pretending

   verification needs a control      curl tells the truth.
   path, a container ls, and a       a 200 means the file is there.
   paragraph of warning
```

Dropping it makes verification honest instead of clever. The cost is that a deep link would
404 if path routing were ever added — and that failure is loud, immediate and points
straight at its own cause, which is the right direction for a failure to point. The
condition that would bring the fallback back is named in `nginx.conf` itself.

**This is the one deliberate departure from the golden baseline in this change.** Every
other line of the serving config is the baseline's, including the cache rules, which were
arrived at for reasons that apply here unchanged: fingerprinted assets are immutable for a
year, and `index.html` is `no-cache` because a demo gets redeployed between meetings and
the failure mode of a cached shell is telling somebody to clear their browser cache
mid-presentation.

## Zero build arguments, stated as a closed list

The baseline passes seven `VITE_*` arguments and carries a warning explaining that anything
passed to a browser bundle is compiled into the shipped JavaScript and readable by anyone
who opens the page — and that sibling demos in the estate pass broker and administrator
credentials this way, which means those values are not secrets once built.

This prototype has no identity provider, no history API and no broker. `src/config/env.js`
already says so:

> **NO SECRET IS READ HERE AND NONE MAY BE ADDED.** ... This prototype is easier than
> those: it has no backend, no broker and no identity provider, so there is nothing to
> configure that could be sensitive.

So the `Dockerfile` takes **no** `ARG`, and says in a comment that the list is closed at
zero and what to do instead if that ever changes — the credential goes in a server-side
container, never in this image. An empty list is a decision; an absent list is an
oversight, and the file should read as the former.

## The build asserts what it produced

Four existence checks and one content check, inside the build stage, so a bad bundle cannot
become an image:

```
test -f dist/index.html
test -d dist/assets
find dist/assets -name '*.js'  -print -quit   → non-empty
find dist/assets -name '*.css' -print -quit   → non-empty
node qa/disclosure.mjs                        → the sentence survived
```

The last one is the one that matters, and it is why the source is still present in the
build stage when it runs. `qa/disclosure.mjs` greps the built output for **"no sensor is
installed"** — the durable half of the disclosure, a claim about *provenance* rather than
connectivity, chosen so that it cannot go stale the way "no database is connected" would.

That gate exists today and runs only under `npm run verify:built`, which is in neither
`verify` nor any hook. A disclosure lost to a refactor or tree-shaken by a minifier produces
a build that looks completely normal — the only thing missing is the sentence that separates
a prototype from a misrepresentation. Moving the gate into the image makes it unskippable.

**Serves DoD criterion 5** in the sense that matters commercially: the honesty properties
are what let this be shown to a buyer at all. Demonstrated by deleting the constant and
watching `docker compose build` fail, which is task 5.4.

## The browser suite starts testing the artefact

```
   TODAY                                     AFTER
   ───────────────────────────────           ──────────────────────────────
   verify  → 12 gates, 234 tests             unchanged
             reads src/
   smoke   → 119 checks                      119 checks
             vite DEV server,                vite PREVIEW over dist/
             unbundled ES modules            the bytes that ship
   build   → dist/ 172 KB                    built first, by the script
             nothing tests it
```

The baseline learned this and its note is blunt: a browser suite that runs without building
first is *"not a false defect but a false PASS, about the change you just made."* Ours is
worse than stale — it has never run against a bundle at all.

`qa/smoke.mjs` spawns Vite with `--port --strictPort --host`, so the change is to spawn
`preview` instead of `dev` and to build first. Worth watching for: `preview` serves
`dist/`, so a stale `dist/` would produce exactly the false pass described above. The
script builds itself rather than trusting the caller to have done it.

Kept as `npm run smoke` with a `--dev` escape for iterating on a UI change, because a
rebuild per run is a slow inner loop and the point here is the pre-deploy check.

## The host facts, inherited rather than rediscovered

All of these come from `mpa-oob-monitoring-demo/DEPLOY.md`, measured against the live host.
They are recorded here so this change does not learn them the expensive way.

| | |
|---|---|
| Architecture | **`aarch64`** (AWS Graviton). Build **on the host**. An image built on an x86 laptop will not run. `node:22-alpine` and `nginx:alpine` are both multi-arch and vanilla JS has no native dependency, so building there is straightforward. |
| Load | ~**54 containers on 15 GiB**. A memory limit is not politeness. |
| Build cost | A `docker compose build` on that four-core host **has browned out the shared twin layer** every other demo depends on. Build when it is quiet; `--no-deps` keeps the operation to this service. |
| Blast radius | Nothing in the runbook targets another container, and nothing should. |
| TLS | Terminates at the load balancer. The container serves plain HTTP on 8080. |
| Reverse proxy | **No change required.** Static demos appear in the shared configuration zero times. |

## The port

The Build Brief says **8300**. The baseline surveyed the host with `ss -tln` on
**2026-08-26**:

```
   taken   22, 80, 3310, 8080–8091, 8095–8098, 8123
   free    8092, 8093, 8099 ← it took this,  8094 ← its fallback
   ────────────────────────────────────────────────────────────
   8300    outside the surveyed band. never measured.
```

Almost certainly free, and "almost certainly" is not a deploy. The first command on the
host is `ss -tln`, and whatever it says goes into `DEPLOY.md` **with the date**, the way
the baseline does it — a port table without a date is a port table nobody can trust three
weeks later, which is exactly the position this change is in now.

`SZS_HTTP_PORT` defaults to 8300 in compose so the survey result can override it inline
without editing a file.

## Alternatives rejected

### Build the full stack — nginx + FastAPI + InfluxDB + Redis + Mosquitto

Raised directly, and the honest first answer is that **the baseline does not do this
either**. Its `docker-compose.yml` has exactly two services: `web` (nginx, static) and
`edge` (~6 files of Node). InfluxDB, Solace, Keycloak and the SAM agent mesh are
**pre-existing shared platform infrastructure it connects to**. It did not build them, and
there is no equivalent platform provisioned for this demo — we would be standing five
services up from zero.

Rejected for four reasons, in order of how much they would hurt:

1. **Determinism dies, and it is load-bearing.** `qa/determinism.mjs` reproduces 200 ticks
   from seed 7. `qa/no-conflation.mjs` runs a simulated day and diffs the dispatch board.
   All 234 tests rest on a fixed seed. More immediately: the *rehearsal* dies. Today you
   know that clicking Portfolio puts the toilet leak at rank 1 and the silent sensor at
   rank 4. With a live broker and a real clock, what is on screen is whatever arrived, and
   the four scripted faults stop being findable on stage.
2. **Nine failure modes instead of one**, every one of them on somebody else's machine,
   on a host already running 54 containers, four days out.
3. **The buyer sees identical pixels.** Nobody in the room can tell whether a reading
   travelled over MQTT or came out of `engine.js` — unless we show them, which is the one
   real argument and is addressed below.
4. **The disclosure gets harder.** Real transport carrying synthetic readings is more
   difficult to label honestly than a page that says everything on it is simulated. The
   baseline needed `data.quality: "simulated"` and an Influx `source: "sim"` tag to manage
   exactly this.

### The narrow version of that, which is worth doing later

The genuine argument for real infrastructure is one screen wide: the topic contract **is**
the product. `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`, school and building
before sensor type, so 48 campuses arrive through one subscription. Today that is proven by
`qa/topic-contract.mjs` across **1060 generated topics** — convincing to an engineer
reading the repository, invisible in a meeting. Running `mosquitto_sub -t 'styl/fm/+/#'` on
a second screen while 960 telemetry topics stream past is DoD criterion 2 argued in
infrastructure instead of in JavaScript.

That is **two containers, not five**: a broker, and a small publisher importing
`src/sim/engine.js` directly the way the baseline's `edge` service does — the engine is
pure ESM with no DOM dependency and is already unit-tested in Node. Critically, the
dashboard would not depend on it: SIM stays the default, so a dead broker is invisible to
the demo.

Not in this change, and not before Monday. Recorded here so the argument is not re-derived
from scratch.

### Build the image locally and `docker save | ssh docker load`

Rejected on architecture. The host is `aarch64`; the baseline says explicitly *"do not build
an image on an x86 machine and push it."* `buildx --platform linux/arm64` under QEMU would
work and is slow and untested, and the week before a pitch is not when to find out.

### Skip compose and run `docker run -d -p 8300:8080`

Tempting for one container. Rejected: the port, the restart policy, the memory ceiling and
the container name then live in whoever-deployed-it's shell history rather than in the
repository, and the next person cannot reproduce the deploy from the checkout. Compose costs
one file and makes the deploy a property of the repo.

### Keep the disclosure gate as an optional script

Rejected. It has been optional since it was written and has never blocked anything. The
failure it guards is invisible by construction — a normal-looking build missing one
sentence. A gate that depends on somebody remembering is not a gate.

### Copy the baseline's `nginx.conf` unchanged

Rejected in one respect only: the SPA fallback, for the reasons above. Everything else is
taken as-is, deliberately. Re-deriving cache headers that already work would be inventing
risk.

## Still stubbed after this change

- **No public hostname is configured by this repository.** The service answers on
  `http://<host>:<port>`. The name is a load-balancer rule somebody else provisions, and
  which name it should be is an open question in `proposal.md`.
- **No rollback beyond checkout-and-rebuild.** No image registry, no tags, no previous
  image kept warm. `git checkout <sha> && docker compose build` is the rollback, which
  takes minutes rather than seconds. Acceptable for a demo; named so nobody discovers it
  under pressure.
- **No automated post-deploy check.** The runbook's verification is `curl` plus a manual
  walk. `qa/smoke.mjs` drives a local server, not a deployed URL. Pointing it at an
  arbitrary base URL is a small change and is deliberately not in scope here.
- **Deploying from a tarball leaves no provenance on the host** if the `scp` path is used —
  no `git log`, so no rollback by SHA. The runbook says so at the point of use.

## Which DoD criteria this serves

This change adds no feature, so it serves the six indirectly but not weakly:

- **All six become checkable by the buyer rather than demonstrable by us.** The properties
  were built to survive unsupervised inspection; a URL is what makes that possible. That is
  the whole argument of the change.
- **Criterion 5 (WCAG AA, severity as a word)** gains the most directly. Both themes exist
  because the pitch room's projector is not ours, and `szs-project-foundation` task 7.8 —
  *"boot it and look at it on a projector"* — is the last unticked box in the repository. It
  cannot be done from a dev server on a laptop at the back of the room.
- **The disclosure property that underwrites all of them** stops being optional. Shown by
  deleting the constant and watching the build fail, not by pointing at a passing script.
