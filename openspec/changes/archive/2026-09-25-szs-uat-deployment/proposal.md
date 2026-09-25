# Proposal — a URL the buyer can open

## Why

Five rails are built and verified. Twelve gates, 234 unit tests, 119 browser checks. And
there is no way for anybody outside this laptop to look at any of it.

```
$ git ls-files | grep -iE 'docker|nginx|deploy'
.dockerignore
```

A `.dockerignore` and nothing else. Somebody prepared for this and never wrote it.

The Build Brief names the target: a multi-stage `node` → `nginx` image on host port
**8300**, reachable at **school-facility-uat.stylpoc.com**. Until that exists, the only way
to show this work is to screen-share a laptop running `npm run dev` — which reads as a
prototype on somebody's machine rather than a platform, and which puts the pitch at the
mercy of one person's Wi-Fi.

The distance is small. `npm run build` produces **172 KB total, 39.5 kB gzipped**, with no
runtime dependencies, no backend, no broker, no identity provider and nothing to configure.
There is genuinely nothing hard here. It has simply never been done, and it is now the only
thing standing between the work and the room.

The pitch is **Monday 21-Sep-2026**. This is the change that has to land first.

## What changes

Four files, a runbook, and one gap closed in the verification chain.

**The image.** A two-stage build: `node:22-alpine` compiles the bundle, `nginx:alpine`
serves it. The final image carries no Node runtime, because a static prototype that needs a
process is a prototype that can fall over mid-meeting.

**Zero build arguments, and the list is closed at zero.** The golden baseline
(`mpa-oob-monitoring-demo`) passes seven, and its `Dockerfile` carries a long warning about
why none of them may be a secret. This prototype has no identity provider, no history API
and no broker, so it has nothing to configure that could be sensitive. That is an advantage
worth writing into the file so nobody spends it later.

**The serving config, without an SPA fallback.** This is the one place the change
deliberately departs from the baseline, and the reasoning is in `design.md`.

**A runbook (`DEPLOY.md`)** that records the port *with the date it was measured*, the
`aarch64` constraint, the rollback, and a manual walk whose first step is the disclosure.

**The disclosure gate moves inside the image build.** `qa/disclosure.mjs` already greps the
built bundle for the sentence that keeps this prototype honest — but only when somebody
remembers to type `npm run verify:built`. Running it inside the build stage means a bundle
that has lost the sentence **cannot produce an image**. CLAUDE.md rule 1 stops depending on
anybody's memory.

**The browser suite starts testing what ships.** `qa/smoke.mjs` spawns the Vite **dev
server**, which serves unbundled ES modules. All 119 checks have therefore never once run
against the artefact we would deploy. Pointing it at `vite preview` over `dist/` closes
that.

## What is simulated, and what is real

**Real in this change, and the first thing in this repository that is:** the image, the
nginx configuration, the port binding, the health check, the memory limit, the build-time
assertions and the runbook. These are actual infrastructure. Nothing about them is
illustrative.

**Still entirely simulated, and unchanged by this change:** every reading on every screen.
This change ships the same browser simulation to a different address. It adds no broker, no
database, no API and no sensor. A reading served over HTTPS from a container is not one
inch closer to being a measurement, and the disclosure gate is strengthened here precisely
so that deploying it cannot blur that.

**The claim the deployment itself makes** is narrow and worth stating: that STYL can package
and host this. Not that any part of it is live.

## What the buyer would conclude

That they can open it themselves, on their own phone, without us.

That matters more than it sounds. A demonstration driven by the vendor's cursor on the
vendor's laptop is a performance; the buyer watches it once and remembers an impression.
A URL is something Vincent can send to a colleague who was not in the room, and something a
technical evaluator can poke at unsupervised — click into a floor plan, acknowledge an
alarm and watch it not clear, type a school that is not on the roster.

The prototype was built to survive that kind of inspection. Every screen states what is
simulated; a silent sensor never renders as a zero; a work order never closes an alarm.
Those properties only start earning anything once somebody can go looking for them without
us standing over the keyboard.

## Out of scope

Named explicitly, because several of these are things a reader will expect to find here.

- **TLS, the load-balancer rule, and DNS.** TLS terminates in front of the host; the
  container serves plain HTTP and needs no certificate. A public hostname is a
  load-balancer rule provisioned outside this repository. This change makes the service
  answer on `http://<host>:<port>`; it does not make a name point at it.
- **The public hostname itself.** `school-facility-uat.stylpoc.com` comes from the Build
  Brief, and there is reason to think it needs revisiting before it is provisioned — see
  the open question below. The deployment works regardless of what the name ends up being,
  so nothing here is blocked on it.
- **Any change to the shared reverse proxy.** The baseline verified that static demos add
  nothing to it, and recorded that the file is bind-mounted, so force-recreating it briefly
  interrupts *every* demo's routing. This change touches it zero times.
- **A real backend of any kind** — no MQTT broker, no InfluxDB, no Redis, no API service.
  Considered and rejected for this change; the reasoning and the version that would be
  worth doing later are both in `design.md` under *Alternatives rejected*.
- **CI or automated deployment.** The deploy is a documented manual sequence. Four days
  before a pitch, a pipeline is a second thing that can be broken.
- **Any git remote, repository or mirror.** Provisioning those is an account action outside
  this repository. The runbook documents deploying both with and without one.
- **Retuning, restyling or adding any feature.** The bundle that deploys is the bundle that
  exists.

## Open questions, and who answers them

Three, all recorded in `tasks.md` against the person who can settle them. None of them
blocks starting.

1. **How does the source reach the host?** — *half answered on 2026-09-21.* A remote has
   since been provisioned: `origin` is the STYL GitLab and this development machine can
   reach it, so the local half is settled. What is still open is whether the **host** can:
   the baseline's note that it has no route to GitLab predates the remote and has not been
   retested, and a route from here is not a route from there. One command from the VM
   settles it. The runbook documents both the git path and a `git archive` + `scp` path
   that needs nothing but SSH. **Whoever has SSH to the VM.**

2. **Is `stylpoc.com` a real domain in the estate, and is `-uat` settled?** The baseline's
   runbook records the estate's domain semantics — `*.stylfleet.com` for DEV and POC,
   `*.styluat.com` for UAT, `*.styl.solutions` for production — and `stylpoc.com` is not in
   that list. It also records two naming rules learned by being pushed back on: a name must
   not claim to be a customer's UAT (`sodexo-uat` was queried on exactly that ground), and
   must not name the Authority. That list was recorded 2026-08-26, so it may simply be out
   of date. **Vincent, or whoever owns the environment.**

3. **Who runs the deploy?** If it is us, `DEPLOY.md` is a runbook. If it is the environment
   owner, it is a handover document and should name what they need from us. The content
   differs. **Vincent.**

## Cited

- **Build Brief §5** — multi-stage `node` → `nginx` image, host port 8300, mapped to
  `school-facility-uat.stylpoc.com`.
- **CLAUDE.md rule 1** — anything simulated says so on screen. The reason the disclosure
  assertion moves into the image build rather than staying an optional script.
- **CLAUDE.md rule 6** — a green build is not a working system. The reason `DEPLOY.md`
  carries a manual walk and not only a `curl`.
- **`mpa-oob-monitoring-demo/DEPLOY.md`** — the host is `aarch64`; ~54 containers on
  15 GiB; a build there has browned out the shared twin layer; the port survey of
  2026-08-26; the SPA-fallback verification trap; the domain semantics.
