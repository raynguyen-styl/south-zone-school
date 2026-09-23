# Deploying south-zone-schools

**Two containers on the shared host, and a third that must never run there.** A static
bundle behind nginx, and a small Node API beside it. No broker, no identity provider.

| | |
|---|---|
| Host | the shared IoT UAT VM, `ec2-user@<vm-ip>` |
| Host port | **8300** — from Build Brief §5, **not yet measured on the host**. See *Port allocation*. |
| Containers | `szs-facilities-web` (nginx, 8080) and `szs-facilities-api` (node, 8401) |
| Published to the host | **the web container only.** The API is reachable through nginx's `/api/` proxy, on the compose network, and from nowhere else. |
| Repo path on host | `/data/south-zone-schools` |
| Shared reverse proxy | **no change required** — see *Routing* |
| TLS | terminated at the load balancer. The containers serve plain HTTP. |
| Public hostname | **open question** — see *Routing* |

> ### The `local` compose profile must never run on this host
>
> It brings up ClickHouse, which wants a gigabyte and a persistent volume. That machine runs
> on the order of **fifty containers on fifteen gigabytes**, and a column store serving one
> demonstration is not a reasonable thing to put on it.
>
> **`COMPOSE_PROFILES` must be empty in the host's `.env`**, and the deploy commands below
> pass no `--profile`. With no store configured the API runs an in-memory window and the
> screen states that depth honestly rather than implying a database — which is the intended
> production configuration, not a degraded one.
>
> `docker compose ps` on the host should show **two** services. If it shows `clickhouse`,
> somebody copied a developer's `.env`; stop it and fix the file.

> **Never memorise the VM address.** The host takes a new public IP when it restarts. Get
> today's address from whoever owns the environment; do not paste one from an old runbook.

> **The host is `aarch64`** (AWS Graviton). Build **on the host**. An image built on an x86
> laptop will not run there. See *Architecture*.

---

## Before you deploy

Run all of it locally. The build on the host is the slowest part of this process and the
worst place to discover a problem.

```bash
npm ci --dry-run   # lockfile drift fails HERE rather than inside the image build
npm run verify     # 18 gates, then the test suite
npm run build && npm run smoke   # drives the BUILT bundle in a real browser
```

Better still, bring the whole thing up locally first and walk it. `npm run verify` passing
is necessary and is not sufficient — three of the defects fixed during the last rebuild were
invisible to every gate and obvious within ten seconds of opening the page.

```bash
cp env.example .env
COMPOSE_PROFILES=local docker compose up -d --build
SZS_SMOKE_BASE=http://127.0.0.1:8300 npm run smoke
```

`npm ci --dry-run` is not optional politeness. The `Dockerfile` uses `npm ci`, which is
strict about the lockfile, and a mismatch fails several minutes into a build on a
four-core shared host.

`npm run smoke` **builds first and drives the bundle**, not the dev server. That matters
here: the dev server serves unbundled ES modules off `src/`, so a check that passed there
was never a statement about what deploys. The summary line says which one it drove — if it
says `the DEV server`, somebody passed `--dev` and the run tells you nothing about a
deploy.

---

## Getting the source onto the host

**The host's route to GitLab was the open question in an earlier version of this runbook.
It has been answered, and the answer is no.** The git server is behind the VPN and the VM
is not on it:

```
$ ssh -T git@git.styl.solutions
ssh: Could not resolve hostname git.styl.solutions: Name or service not known
```

So the host cannot clone `origin`, and it never will from where it sits. The repository is
mirrored to a **private GitHub repo** that the VM *can* reach, and the host deploys by
pulling from the mirror. The sibling demos on this VM do the same, for the same reason.

| Remote | Role |
|---|---|
| `origin` | `git@git.styl.solutions:presales-prototypes/atlantic-platform/south-zone-schools.git` — **the process of record.** Name this one, and a commit on it, in anything written outside this checkout. |
| `github` | A private mirror. It exists for exactly one reason: the VM has to pull from somewhere. Never cite it as the source. |

```bash
npm run push        # pushes to origin, then github
```

**`origin/main` is what gets mirrored, so a stale `origin/main` deploys stale code.**
Pushing the branch is not enough — the branch sat on the remote for four days while
`origin/main` still pointed at 17-Sep, which would have put a prototype on the host with
none of the current work in it.

### First-time setup

**1. The mirror.** Create a private, empty GitHub repo — private because this is
pre-award material for a named MOE cluster and `ideation/` carries the brief it was
written against. Then:

```bash
git remote add github git@github.com:raynguyen-styl/south-zone-school.git
git push github main
```

Until that remote exists, `npm run push` fails on the second half. That is deliberate: it
fails loudly rather than half-pushing in silence.

**2. The host's access.** The box deploys more than one project, so it needs a credential
that spans repositories. A **deploy key does not** — GitHub binds one to a single repo and
refuses to add it to a second.

Use a **fine-grained personal access token**, read-only, scoped to the repos that box
deploys, with an expiry date. On GitHub: Settings → Developer settings → Fine-grained
tokens → resource owner `raynguyen-styl`, *Only select repositories*,
**Contents: Read-only**.

```bash
# On the host, once for every repo it will ever pull.
curl -sI https://github.com | head -1          # confirm the host can reach it

git config --global credential.helper store
git config --global user.name  "uat-deploy"
git config --global user.email "uat-deploy@styl.solutions"
```

The token is entered once, at the first clone, and stored for the rest:

```bash
cd /data
git clone https://github.com/raynguyen-styl/south-zone-school.git
#   Username: raynguyen-styl
#   Password: <the token, not the account password>

chmod 600 ~/.git-credentials                   # plaintext on disk; lock it down
```

Read-only, revocable on its own, and it expires — so a forgotten UAT box stops being a
standing grant. **Never put a personal account SSH key on that box**: anyone with
`ec2-user` would gain write access to every repo you own, and it is a shared machine.

### Why the clone, and not `scp` of a tarball

An earlier version of this runbook offered `git archive | scp` as a co-equal path. It
works, and it is what you fall back to if GitHub is unreachable from the host — but it is
strictly worse and the cost is specific: **there is no `git log` on the host, so rollback
by revision is not available.** A clone lets the box answer "what is running here?" for
itself, and makes the rollback target a commit hash rather than whichever tarball somebody
remembered to keep.

If you do fall back to it:

```bash
# Local
git archive --format=tar.gz -o /tmp/szs.tar.gz HEAD          # ~200 KB
scp /tmp/szs.tar.gz ec2-user@<vm-ip>:/tmp/

# On the host
mkdir -p /data/south-zone-schools && cd /data/south-zone-schools
tar xzf /tmp/szs.tar.gz
```

`git archive HEAD` exports committed state only, so uncommitted work will not be in it —
the right default, but it has surprised people.

---

## Every deploy

```bash
# laptop
npm run push

# host
cd /data/south-zone-schools \
  && git pull --ff-only \
  && docker compose build \
  && docker compose up -d --no-deps
```

Chained with `&&` on purpose: if the pull fails, nothing is rebuilt, and the running
container is left alone.

`--ff-only` on purpose too: a host that cannot fast-forward has diverged from the mirror,
and the right response is to look at why rather than to let git merge on a deployment box.

**Build when the host is quiet.** A `docker compose build` on this four-core host has
itself browned out the shared twin layer that every other demo depends on. `--no-deps`
keeps the operation to this service.

**Touch nothing else.** The host runs on the order of fifty containers for a dozen demos.
No command in this document targets another container, and none should.

---

## Verifying a deploy

```bash
docker ps --filter name=szs-facilities-web      # expect Up (healthy)
curl -sI http://127.0.0.1:8300/ | head -3       # expect 200, text/html
```

**A 200 here means what it says, and that is deliberate.** `nginx.conf` has **no
single-page fallback** — this application routes on query parameters and nothing reads
`location.pathname`, so there is no route to fall back to. A request for a missing file
therefore returns a real 404.

That is the opposite of the golden baseline, whose SPA fallback makes a missing file return
200 with the application shell, and whose runbook needs a paragraph of warnings about it.
Confirm the property holds rather than trusting this paragraph:

```bash
# Control: a path that definitely does not exist. Expect 404. If this returns 200 with
# HTML, the fallback is back and every check below is worthless.
curl -s -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' \
  http://127.0.0.1:8300/definitely-not-a-real-file.js

# The real assets, listed from the container rather than read out of index.html.
docker exec szs-facilities-web ls -la /usr/share/nginx/html/assets/

# Each one its own content type and its own size, not the shell.
curl -s -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' \
  http://127.0.0.1:8300/assets/<the-js-file-from-above>
```

Note what the container's health check does **not** prove: nginx answering on `/` does not
mean the assets are there. That is why the asset checks above are separate.

Then open it in a browser and walk the manual check.

---

## Manual smoke check

Seven steps. Step 1 is the one that matters most. Do it in **both themes** — `T` cycles dark,
light, system — because the light theme exists for a projector that is not ours.

1. **The simulation disclosure is visible**, in the status bar: *"SIMULATED — no sensor is
   installed; every reading is generated in the browser."* If it is missing, **take the
   demo down.** Its absence turns a prototype into a misrepresentation, and it is the only
   property here whose failure could not be explained away afterwards. The image build
   asserts this too (`qa/disclosure.mjs` runs inside it), so a missing disclosure means
   something is wrong beyond the bundle.
2. **The portfolio ranks 48 campuses** and the header reads *"48 campuses under this FM
   contract across South Zone"*. The four scripted faults are at the top: the toilet leak
   at Gan Eng Seng, the held-open plant-room door at Bartley, the silent sensor at Radin
   Mas, the burnt lamps at Ang Mo Kio.
3. **A chip in the alert band opens the room it names.** Click the ammonia chip; it lands
   on the washroom floor plan with that room selected.
4. **Acknowledge an alarm and watch it not clear.** It records an actor and a timestamp and
   stays CRITICAL. Then close the work order beside it: the alarm is still there. That is
   DoD 4, and it is the thing a technical evaluator checks first.
5. **Housekeeping raises a round onto the cleaning route.** Press *Raise the round*, then
   go to Dispatch and pick the cleaning trade: the stops are there with a consumable refill
   pack on the manifest.
6. **Savings shows no money until a rate is typed.** The rate field is empty and nothing in
   any currency is on screen. Type `0.28` and the arithmetic appears with its own inputs
   beside it.

7. **The basis disclosures are shut, and they open.** Savings shows one line reading
   *"Basis and assumptions (5)"* rather than five paragraphs. Open it with the keyboard —
   Tab to it and press Enter — and five notes appear; Escape closes it. **The count in the
   label is the check:** it is the only on-screen evidence that those sentences were folded
   rather than dropped, so a label with no count where one is expected means the notes are
   gone, not tidy. Methodology may be behind a control. The simulated-readings claim beside
   the money may not, and step 1's status-bar sentence never may.

Reload before leaving it for somebody else — the onboarding form and any raised work orders
are session state and do not persist.

---

## Rollback

The image is rebuilt from the checkout, so rolling back is a checkout and a rebuild.

```bash
cd /data/south-zone-schools
git log --oneline -5
git checkout <previous-good-sha>
docker compose build && docker compose up -d --no-deps
```

**This requires the clone.** If the source arrived as a tarball there is no history on the
host — keep the previous archive and re-extract it. That asymmetry is the main reason the
mirror is worth setting up.

There is no image registry and no tagged release, so rollback takes a rebuild (minutes)
rather than a container restart (seconds). Acceptable for a demo; worth knowing before you
need it.

To take it down entirely without disturbing anything else:

```bash
docker compose down     # this service only
```

---

## Routing

**A static demo adds nothing to the shared reverse proxy.** No server block, no path
prefix, no upstream, no hostname. That was verified against the live shared configuration
for the baseline: the newer frontend demos appear in it zero times.

A public hostname is instead a load-balancer rule mapping the name to this host port, with
its own certificate. That is provisioned outside this repository — ask whoever owns the
environment.

You would only touch the shared proxy configuration if this demo later needed a server-side
API route. Avoid it: that file is bind-mounted, so a running container serves a stale copy
until it is force-recreated, and recreating it briefly interrupts **every** demo's routing.

### The hostname is an open question

Build Brief §5 names **`school-facility-uat.stylpoc.com`**. Before that is provisioned it
is worth checking, for two reasons recorded in the baseline's own runbook.

**The estate's domains carry meaning:**

| | |
|---|---|
| `*.stylfleet.com` | DEV and POC |
| `*.styluat.com` | UAT |
| `*.stylstag.com` | staging |
| `*.styl.solutions`, `*.styl.com.sg` | **PRODUCTION** |

`stylpoc.com` is not in that list. This is a pre-award proof-of-concept, which by that
scheme belongs on `stylfleet.com`.

**And two rules learned by being pushed back on:**

- **A name must not claim to be anyone's UAT.** The environment owner has queried exactly
  this before — a name like `sodexo-uat` was challenged because it was not in fact that
  customer's UAT environment. This is our demo of a proposed system, and the name should
  say so. `school-facility-uat` has the same problem.
- **A name must not name the Authority.** A public DNS record advertises which tender we
  are bidding, and a hostname carrying an agency's name reads as endorsement. The
  repository, the container and the Redmine issue keep their names; the public record does
  not. `school-facility` is fine on this count; `south-zone` would not be, since that is
  MOE's own cluster terminology.

That domain list was recorded **2026-08-26**, so it may simply be out of date and
`stylpoc.com` may be new. **Ask Vincent or the environment owner before provisioning.** If
a new name is needed, `school-facility-monitor.stylfleet.com` fits the scheme.

Nothing technical is blocked on this. The service answers on `http://<host>:<port>`
whatever the name turns out to be.

---

## Configuration

**`.env` is the only file that differs between a laptop and this host**, which is the point:
what you tested is what you shipped. Copy `env.example`, edit it, and never add a second
compose file or an override.

```bash
cp env.example .env
docker compose up -d --build
```

The variables that matter on this host:

| Variable | On this host | Why |
|---|---|---|
| `COMPOSE_PROFILES` | **empty** | See the warning at the top. Anything else brings up ClickHouse. |
| `SZS_HTTP_PORT` | `8300` | Override if the survey shows it taken. |
| `SZS_PUBLIC_NAME` | the public hostname | It is printed on screen in the source sentence, so it should be a name somebody in the room would recognise. |
| `SZS_CLICKHOUSE_URL` | **empty** | No store here. The API runs an in-memory window and says so. |
| `SZS_WRITE_TOKEN` | **see below** | Empty means every write route fails closed. |
| `SZS_DISABLE_WRITES` | `1` when parked | The kill switch, for a demonstration left somewhere public between meetings. |

### The write door

The API's command routes — acknowledge, assign, onboard, silence a device — are protected by
an **origin allow-list and a shared token**, both read from the API container's runtime
environment, plus a kill switch.

**That is an envelope, not authentication, and this runbook says so in those words.** It
keeps a passer-by from firing a scenario at a demonstration. It is not a security control
anybody should rely on, there is no login in this build, and the write routes should not be
publicly reachable without one.

**With `SZS_WRITE_TOKEN` empty, every write route fails closed** and the screen states that
it is read-only. That is the correct state for a deployment nobody should be able to change
from a browser, and it is the default in `env.example`.

> **Open question for whoever owns the environment:** whether these routes may be publicly
> reachable on this shared host at all. Until that is answered, deploy with the token empty.

Generate one, if the answer is yes and somebody needs to drive the demonstration:

```bash
openssl rand -hex 32
```

Put it in the host's `.env` only. It is never in an image layer, never in the browser
bundle, and never in anything `/api/config` serves.

### No build arguments, and the list is closed at zero

A value passed into a browser bundle at build time is compiled into the shipped JavaScript
and readable by anyone who opens the page — sibling demos in this estate pass broker and
administrator credentials that way, which means those values are not secrets once built.

`qa/no-build-args.mjs` fails the build on an `ARG` in either Dockerfile or an `args:` in the
compose file. Configuration reaches the API from its runtime environment and reaches the
browser from the API, at runtime, which is the only direction it is allowed to travel.

### Convenience aliases

```bash
npm run docker:up        # build and start
npm run docker:logs      # follow
npm run docker:down      # stop
npm run docker:rebuild   # force a clean rebuild
```

They are a convenience, not the contract — `docker compose up -d --no-deps` on the shared
host is still the form to use there, because `--no-deps` keeps the operation to this
project on a box running fifty containers.

---

## Port allocation

**8300 has not been measured on this host.** The figure comes from Build Brief §5. The
survey below was taken for a sibling demo and covered 8080–8123 only; it never reached
8300.

| Measured | Result |
|---|---|
| 2026-08-26, `ss -tln`, 54 containers | **taken** 22, 80, 3310, 8080–8091, 8095–8098, 8123 · **free** 8092, 8093, 8099 (taken by `mpa-oob-demo-web` since), 8094 |
| 8300 | **never measured** |

**First command on the host, before anything else:**

```bash
ss -tln | sort -t: -k2 -n
```

Then replace this table with what it says **and the date**, the way the row above is
written. A port table with no date is a port table nobody can trust three weeks later,
which is precisely the position this one is in.

If 8300 is taken, 8301 is the fallback; record whichever you use.

---

## Architecture

The host is **aarch64** (AWS Graviton). The flow above builds on the host, so that is
handled — but **do not build an image on an x86 machine and push it.** `node:22-alpine` and
`nginx:alpine` are both multi-arch and vanilla JavaScript has no native dependency, so
building on the host is straightforward.

The build stage installs with `npm ci --ignore-scripts`. The only dependencies are Vite and
`@playwright/test`, and playwright's install hook exists to download browser binaries — the
build stage runs a bundler and never opens a browser, so that download would be tens of
megabytes for nothing on a host where build cost is the real cost.

---

## What this costs the shared platform

**More than the last version of this service, and the figures are estimates until somebody
measures them.**

| Container | Limit | Expected | Why |
|---|---|---|---|
| `szs-facilities-web` | 256 MiB | 4–40 MiB | nginx serving a static bundle. Comparable demos on this host sit at 0.00 % CPU. |
| `szs-facilities-api` | 512 MiB | **not measured** | It holds two schools' registries and a rolling window of readings in memory, and ticks once every ten minutes. |
| `szs-clickhouse` | 2 GiB | — | **Does not run here.** See the warning at the top. |

The API opens no broker session, needs no identity client, joins no shared network and adds
no proxy route. With no store configured it makes no outbound connection at all.

**The cost is the build, not the runtime.** Two images now rather than one.

Record both after the first deploy, so the next demo on that host knows what this one
actually costs rather than what a sibling cost:

```bash
docker stats --no-stream szs-facilities-web szs-facilities-api
```
