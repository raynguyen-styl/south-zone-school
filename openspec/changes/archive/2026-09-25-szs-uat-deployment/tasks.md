# Tasks — a URL the buyer can open

Ordered so the repository stays deployable after every group, and so the two groups that
need somebody else's answer come last rather than blocking the rest.

Group 1 is the only group that can be done without touching the host. Groups 1 to 4 are
entirely local and produce a checkout that is ready to deploy; group 5 verifies it; groups
6 and 7 need the host and, in two places, an answer from Vincent or the environment owner.

## 1. The build closes the verification gap first

Before anything is packaged, the thing being packaged has to be tested. Doing this first
means the image build inherits a bundle that has been checked rather than one that has not.

- [x] 1.1 `qa/smoke.mjs` builds, then serves `dist/` with `vite preview`, rather than
      spawning the dev server. Keep `--port --strictPort --host` — the reason those flags
      are there has not changed.
- [x] 1.2 A `--dev` flag runs it against the dev server for a fast inner loop, and the
      summary line states which of the two it ran against. A check that does not say what
      it tested is a check somebody will misread.
- [x] 1.3 **All 119 checks pass against the bundle.** Any that do not are defects in the
      bundle — record each one and its cause in the notes. Do not adjust a check to make a
      bundled page pass.
- [x] 1.4 `npm run smoke` stays the command. It stays out of `npm run verify`, for the
      reason already written at the top of the file: it needs a browser binary.

## 2. The image

- [x] 2.1 `Dockerfile` — two stages, `node:22-alpine` then `nginx:alpine`. The final image
      carries nginx and `dist/` and nothing else.
- [x] 2.2 Copy the manifests alone before the source, so a source-only change reuses the
      install layer. `npm ci`, not `npm install` — strict about the lockfile on purpose.
- [x] 2.3 **No `ARG`, and a comment saying the list is closed at zero** and what to do
      instead if that ever changes. An empty list must read as a decision, not an
      oversight — see `design.md`.
- [x] 2.4 Build-stage assertions: entry document, assets directory, at least one script,
      at least one stylesheet.
- [x] 2.5 `node qa/disclosure.mjs` runs inside the build stage. A bundle that has lost the
      sentence cannot produce an image.
- [x] 2.6 `EXPOSE 8080` and a health check that requests the document root from inside the
      container.
- [x] 2.7 State the `aarch64` constraint in a comment at the top. Somebody reading the
      `Dockerfile` before the runbook should still learn it.

## 3. Serving

- [x] 3.1 `nginx.conf` — listen on 8080, plain HTTP. TLS terminates at the load balancer,
      so this container needs no certificate and the config must not pretend otherwise.
- [x] 3.2 Fingerprinted assets: immutable, one year. Entry document: no-cache.
- [x] 3.3 gzip for CSS, JavaScript, JSON and SVG.
- [x] 3.4 Access log to stdout, error log to stderr, so `docker logs` is the whole story.
- [x] 3.5 **No SPA fallback**, with the reasoning in the file and the condition that would
      reintroduce one named explicitly. This is the one deliberate departure from the
      golden baseline in this change; `design.md` carries the argument.
- [x] 3.6 Confirm by inspection that nothing in `src/` reads `location.pathname`. If
      anything does, stop — 3.5 is wrong and the fallback is required.

## 4. Declaring the deployment

- [x] 4.1 `docker-compose.yml` — one service. Container name, image name, restart policy.
- [x] 4.2 `SZS_HTTP_PORT` defaulting to 8300, mapped to the container's 8080, so the port
      survey result can override it inline without editing a file.
- [x] 4.3 A memory limit. Comparable static demos on this host sit at 4–40 MiB; the limit
      is headroom, not an estimate. The host runs about fifty containers on fifteen
      gigabytes and an unbounded one there affects all of them.
- [x] 4.4 A health check on the service as well as in the image, so `docker ps` reports it.
- [x] 4.5 Extend `.dockerignore` if the build context needs it. It already excludes
      `openspec`, `qa`, `test` and `node_modules` — **check that excluding `qa` does not
      break task 2.5**, which needs `qa/disclosure.mjs` inside the build stage. If it does,
      fix the ignore file rather than moving the gate.

## 5. Verifying it locally, before the host

- [x] 5.1 `docker compose build` succeeds on this machine. Note the build duration — it is
      the number that decides whether the host build is a risk.
- [x] 5.2 `docker compose up -d`, then walk all five rails in the container in both
      themes. A green build is not a working system (CLAUDE.md rule 6).
- [x] 5.3 A request for a path with no file behind it returns **404**, not 200 with the
      shell. This is the property that makes the runbook's verification honest.
- [x] 5.4 **Delete the disclosure constant, build, and watch it fail.** Then restore it.
      The gate is only worth having if its failure has been observed once.
- [x] 5.5 Confirm the final image contains no `node` binary and no `src/`.
- [x] 5.6 Record the image size in the notes.

## 6. The runbook

- [x] 6.1 `DEPLOY.md` — the host, the ports, the container name, the repository path on
      the host, and a statement that no reverse-proxy change is required.
- [x] 6.2 **Never memorise the host address.** The baseline records that the VM takes a new
      public IP when it restarts. The runbook must say to get today's address from the
      environment owner rather than pasting one from an old document.
- [x] 6.3 Before-you-deploy: `npm ci --dry-run` locally, because the image uses `npm ci`
      and a lockfile mismatch otherwise fails minutes into a build on a shared host. Then
      `npm run verify` and `npm run smoke`.
- [x] 6.4 Both transport paths, side by side, with the tradeoff at the point of use: the
      git path, and the `git archive` + `scp` path that needs nothing but SSH. Say plainly
      that the tarball path leaves no `git log` on the host, so rollback by revision is not
      available with it. **Blocked on question 7.1 for which is the process of record —
      document both regardless.**
- [x] 6.5 The deploy sequence, chained with `&&` so that a failed pull rebuilds nothing and
      leaves the running container alone.
- [x] 6.6 **Build when the host is quiet**, and `--no-deps`. A build on that four-core host
      has browned out the shared twin layer every other demo depends on.
- [x] 6.7 Verification that does not rest on a status code: a control request for a path
      that does not exist, then the real assets enumerated from inside the container, with
      content type and size checked on each.
- [x] 6.8 The manual walk. **Step one is the disclosure**, and it says that a missing
      disclosure means taking the demo down. Then: the portfolio ranks 48 campuses and the
      four scripted faults are at the top; a chip in the band opens the room it names; an
      acknowledged alarm does not clear; the round reaches the cleaning route; no money
      appears on the savings screen until a rate is typed.
- [x] 6.9 Rollback, scoped to this service, naming no other container.
- [x] 6.10 A configuration table: every variable, its default, and what it does. There is
      only one, and the table should say so rather than implying there might be more.
- [x] 6.11 The port table, **with the date it was measured**, and the fallback.
- [x] 6.12 The architecture section: `aarch64`, build on the host, do not push an x86 image.
- [x] 6.13 A routing section recording the domain semantics and the two naming rules, so
      the hostname question is not re-derived from scratch next time. **Blocked on question
      7.2 for the name itself.**
- [x] 6.14 Update `README.md` so the deploy is discoverable from the front door. One
      paragraph and a link, not a second copy of the runbook.

## 7. Questions that need an answer, and from whom

Each is recorded rather than guessed. None blocks groups 1 to 5.

- [x] 7.1 **How does the source reach the host? — half answered, 2026-09-21.** A remote
      has since been provisioned: `origin` is the STYL GitLab, and `git ls-remote origin`
      answers from this development machine, so the "nowhere to push" half of this question
      is settled and `DEPLOY.md` path A is live. **The host half is not.** Nobody has run
      `git ls-remote` from the VM, and the baseline's note that the host has no route to
      GitLab was never retested — a route from here says nothing about a route from there.
      Carried to 7.6 rather than closed silently, because deploying on the assumption that
      the host can clone is exactly the assumption this group exists to stop.
- [ ] 7.6 **Can the deployment host reach `origin`?** One command from the VM settles it:
      `git ls-remote origin`. If it answers, path A works end to end and the mirror is
      unnecessary. If it does not, the clone needs a mirror or path B, and the runbook
      already documents both. **Whoever has SSH to the VM.** Split out of 7.1 on
      2026-09-21, when the local half of it stopped being true.

- [ ] 7.2 **Is `stylpoc.com` a real domain in the estate, and is `-uat` settled?** The
      baseline records `*.stylfleet.com` for DEV and POC, `*.styluat.com` for UAT and
      `*.styl.solutions` for production, with `stylpoc.com` absent from that list — and two
      rules learned by pushback: a name must not claim to be a customer's UAT, and must not
      name the Authority. That survey is dated 2026-08-26 and may be stale. **Vincent, or
      the environment owner.** The deployment does not depend on the answer.
- [ ] 7.3 **Who runs the deploy?** If it is us, `DEPLOY.md` is a runbook; if it is the
      environment owner, it is a handover document and should name what they need from us.
      **Vincent.**
- [ ] 7.4 **Is host port 8300 free?** Never measured — the baseline's survey covered
      8080–8123 and did not reach 8300. First command on the host is `ss -tln`. **Measured,
      not asked.**
- [ ] 7.5 **Should Dispatch be reframed as the morning plan asked for at 06:00**, with an
      explicit generate action, rather than a screen that is simply already populated? Build
      Brief §15 describes the plan as something a supervisor asks for at the start of a
      shift; the screen presents it as a standing fact. Raised before `szs-brief-parity` and
      never answered. **Vincent.** Rehoused here on 18-Sep-2026 from `szs-rehearsal-findings`
      task 8.4 — this is the change that holds what waits on a person rather than on code,
      and a carried item inside an archived change is a lost item. Does not block the
      deployment.

## 8. Deploying it

Cannot start before 7.1 and 7.4 have answers.

- [ ] 8.1 `ss -tln` on the host. Record the result and the date in `DEPLOY.md`, replacing
      the placeholder from 6.11.
- [ ] 8.2 Get the source onto the host by whichever path 7.1 settled.
- [ ] 8.3 `docker compose build` while the host is quiet.
- [ ] 8.4 `docker compose up -d --no-deps`.
- [ ] 8.5 Run the verification from 6.7 — the control request first.
- [ ] 8.6 Walk the manual check from 6.8 in a browser against the deployed URL, in both
      themes.
- [ ] 8.7 Record `docker stats` for the container in the notes, so the next demo on that
      host knows what this one costs.
- [ ] 8.8 **Look at it on a projector.** This closes `szs-project-foundation` task 7.8, the
      last unticked box in the repository, and it is the reason the light theme exists.
      Carry it forward if no projector is available, and say so rather than ticking it.

## Closed on 25-Sep-2026 — superseded, archived without syncing its specs

This change planned **one static container** reached by a git clone **or** a tarball over
`scp`. What ships now is two containers, the page and the API, from one compose file
(`openspec/specs/one-compose-deployment`), and the host reaches the source one way only: a
clone of the GitHub mirror, tracking `szs-twin-rebuild`. `DEPLOY.md` was rewritten on this
date to say so, and the tarball path was removed from it.

**Its delta specs are not synced**, because the central requirement, a self-contained
static image with no other service, is no longer true. What in them still holds is either
already in the specs or carried by a file:

- the disclosure asserted inside the image build → `source-disclosure`, *The disclosure is
  proved present in the built script, inside the image build*;
- no build arguments → `one-compose-deployment`, *No image takes a build argument…*;
- honest 404s, cache headers, memory limits, the aarch64 note, verification that does not
  rest on a status code, rollback scoped to this service, nothing added to shared
  infrastructure → `nginx.conf`, `docker-compose.yml` and `DEPLOY.md`, unchanged in substance.
- **no longer true:** `qa/smoke.mjs` does not build first and has no `--dev` flag. It drives
  whatever `SZS_SMOKE_BASE` points at, the preview of `dist/` by default.

Where each open item went:

- **7.2 the hostname** → `DEPLOY.md`, *The hostname is an open question*. Still Vincent's
  or the environment owner's.
- **7.3 who runs the deploy** → answered: Ray runs the host steps; `DEPLOY.md` is a
  runbook, not a handover.
- **7.4 port 8300** → `DEPLOY.md`, *Port allocation*: first command on the host, recorded
  with its date.
- **7.5 Dispatch as a morning plan** → still open, and not a deployment question. Raise it
  with Vincent against the Operations tab.
- **7.6 can the host reach `origin`** → answered, no: `ssh -T git@git.styl.solutions` does
  not resolve from the VM. Hence the mirror.
- **8.1–8.7 the deploy** → `DEPLOY.md`, *First-time setup*, *Verifying a deploy* and
  *Manual smoke check*.
- **8.8 the projector** → still `szs-project-foundation` 7.8.

## Recorded on 18-Sep-2026, closing out the rehearsal work

- **`DEPLOY.md` had gone stale and was corrected.** It promised "12 gates, 234 unit tests"
  and "119 checks"; the build produces 297 and 174. A runbook that understates the counts
  is a runbook whose follower stops and wonders whether they have the wrong source, on the
  morning that is the worst time to wonder it.
- **A seventh manual step was added**, for what the text-density change made newly possible
  to get wrong: the basis disclosures must be shut, must open from the keyboard, and the
  count in the collapsed label is the check — it is the only on-screen evidence that those
  sentences were folded rather than dropped.
- **Docker Desktop is still not running on this machine**, so the image build has not been
  rehearsed locally since `szs-brief-parity`. Groups 1 to 6 are unchanged and were green
  when they were written; nothing since has touched the Dockerfile, the compose file or the
  nginx configuration. Worth one local `docker compose build` before the host is touched.
- **Still no git remote.** Twelve commits became sixteen. Task 7.1 is unchanged and the
  tarball path in `DEPLOY.md` remains the only route that needs nothing provisioned.

## Recorded during implementation

### 1.3 — the bundle passed on the first run

All **119 checks passed against `dist/` served by `vite preview`**, first attempt, with no
adjustment to any check. So the answer to "has bundling been quietly breaking something for
the whole of this project" is no — but that was worth establishing rather than assuming,
and it is now checked on every run instead of hoped for.

`--dev` verified separately: same 119 checks, and the summary line reads *"against the DEV
server (src/, unbundled) — not what deploys"*, so a run that proves nothing about a deploy
says so.

### 5.4 — THE DISCLOSURE GATE DID NOT WORK, AND ONLY BREAKING IT FOUND THAT OUT

This is the finding of the change. Task 5.4 said to delete the disclosure constant and
watch `docker compose build` fail. It did not fail.

```
$ # DISCLOSURE replaced with 'Live facilities telemetry'
$ docker compose build
#16 [build 8/8] RUN node qa/disclosure.mjs
#16 0.385 disclosure OK — "no sensor is installed" present in 1 of 3 built assets.
#16 DONE 0.4s
 Image szs-facilities-web Built
```

The one asset was **`index.html`'s `<meta name="description">` tag**, which no visitor ever
sees. The on-screen disclosure had been deleted outright and the gate was satisfied by
invisible metadata.

CLAUDE.md rule 1 is that anything simulated says so **on screen**. `qa/disclosure.mjs`
asked only whether the phrase appeared *somewhere* in the output, and it has been answering
that weaker question since `szs-project-foundation` — the same class of defect the gate was
written to catch, sitting inside the gate.

Fixed by counting script matches separately and failing when the phrase survives only
outside the JavaScript, with a message that names the meta tag as the likely reason. The
status bar is drawn by the bundle, so the sentence has to reach the bundle.

Re-tested both directions:

```
healthy   → disclosure OK — present in 2 of 3 built assets, 1 of them a script.  → built
broken    → the disclosure is in the built output but NOT in any script           → REFUSED
```

The gate had never failed once in its life. It has now failed for the right reason, which
is the only evidence worth having about a gate.

### 4.5 — `.dockerignore` would have silently removed the gate

`qa` was excluded wholesale, so `qa/disclosure.mjs` was not in the build context and the
`RUN node qa/disclosure.mjs` step would have failed on a missing file — or worse, been
"fixed" by moving the gate somewhere less specific. Replaced with `qa/*` plus an explicit
`!qa/disclosure.mjs`, and the reason is written in the file so the exception is not tidied
away later. Verified: `qa/disclosure.mjs` is in the context, every other `qa/` file and all
of `test/` and `openspec/` stay out.

### 3.5 / 3.6 — no SPA fallback, measured rather than assumed

```
$ grep -rn "location.pathname" src/
(nothing)
```

Confirmed before writing the config and again after. Measured against the running
container:

| request | result |
|---|---|
| `/` | 200 · text/html · **1311 B** (= `dist/index.html`, 1.31 kB) |
| `/definitely-not-a-real-file.js` | **404** · 153 B (nginx's own page, not the shell) |
| `/campus/gan-eng-seng` | **404** · 153 B |

A 200 from this deployment means the file is there. The baseline's runbook needs a
paragraph of warnings on exactly this point; ours does not need one, and `DEPLOY.md` says
why and tells the reader to re-confirm it rather than trust the claim.

### 5.1, 5.5, 5.6 — the image

| | |
|---|---|
| Build, cold, 8-core x86 laptop | **18.7 s** |
| Image size | **102 MB** (52.3 MB of it the `nginx:alpine` base; the bundle is **201 kB**) |
| Healthy after | 6–8 s |
| Runtime cost | **0.00 % CPU, 7.6 MiB / 256 MiB** |
| `node` / `npm` in the shipped layer | absent |
| `/app`, `/src` in the shipped layer | absent |
| Served | `50x.html`, `assets/`, `index.html` — nothing else |

7.6 MiB against a 256 MiB ceiling, which is the headroom the limit was chosen to be rather
than an estimate that happened to fit. 18.7 s here says nothing certain about the shared
four-core host, but it does say the build is small enough that the browning-out warning is
about contention rather than about this build being heavy.

### 3.2, 3.3, 3.4 — serving, verified against the container

```
/assets/index-B2SkVeKY.js   200  application/javascript  124212 B
                            Cache-Control: max-age=31536000, public, immutable
/assets/index-liVy6JLV.css  200  text/css                 44192 B
/                           200  text/html                 1311 B
                            Cache-Control: max-age=0, no-cache, must-revalidate
gzip                        124 kB → 45.7 kB on the wire
access log                  reaches `docker logs`
```

Two `Cache-Control` headers appear on each response — one from `expires`, one from
`add_header`. They combine per RFC 9110 into exactly the intended directive, and this is
the baseline's own config, so it is left alone rather than rewritten to look tidier.

### 5.2 — walked in the container, both themes

All five rails render from the container, none shows the failure state:

| rail | evidence |
|---|---|
| Portfolio | 48 rows, header reads the contract sentence, 3 chips on the band |
| Campus Twin | Gan Eng Seng, 19 rooms drawn, the CRITICAL washroom highlighted, both conditions citing their basis |
| Housekeeping | 15 stops, *Raise the round — 15 stops* |
| Savings | 3 figures |
| Dispatch | 3 stops |

DoD 4 re-confirmed against the container rather than the dev server: acknowledged the
ammonia condition, it recorded the acknowledgement and **stayed CRITICAL**.

Light theme checked on the housekeeping round — the one screen where a severity word does
the work a colour would otherwise do.

### Deliberately not done

- **Task 8.x — the host deploy.** Blocked on 7.1 (no git remote) and 7.4 (8300 unmeasured).
  Nothing in groups 1–6 depends on either.
- **Task 8.8 / `szs-project-foundation` 7.8 — the projector.** Still the only unticked box
  outside this change. Carried forward rather than ticked.
- **The local image is x86_64.** Rancher Desktop on this laptop; the host is `aarch64`.
  This build proves the `Dockerfile` is correct, not that this image can be shipped —
  `DEPLOY.md` says to build on the host and this run does not change that.

## Carried forward from earlier changes

- **`szs-project-foundation` task 7.8** — *"boot it and look at it on a projector if one is
  available."* Addressed by task 8.8 above. Still the only unticked box outside this change.
- **After-hours door monitoring** is blocked on the buyer's school calendar — term dates,
  public holidays, CCA evenings, the caretaker on site at 06:00. A question for Vincent
  rather than a guess to ship.
- **`asset-health` is reachable but never populated on the rehearsal seed.** The vibration
  model never takes a bearing past 4.5 mm/s inside the demo window. No screen needs it yet,
  so it stays recorded rather than fixed.

## Not in this change

Each is named in `proposal.md` with why, and the first has its full argument in `design.md`
under *Alternatives rejected* so that it is not re-derived from scratch.

A backend of any kind — no MQTT broker, no InfluxDB, no Redis, no API service. TLS, the
load-balancer rule or DNS. Any change to the shared reverse proxy. CI or automated
deployment. Provisioning a git remote, repository or mirror. An image registry or tagged
releases. Pointing `qa/smoke.mjs` at a remote URL. Any feature, retune or restyle.
