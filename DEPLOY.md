# Deploying south-zone-schools

A static bundle in one nginx container. No backend, no database, no broker, no identity
provider, nothing sensitive to configure. The whole of `dist/` is about 172 KB.

| | |
|---|---|
| Host | the shared IoT UAT VM, `ec2-user@<vm-ip>` |
| Host port | **8300** — from Build Brief §5, **not yet measured on the host**. See *Port allocation*. |
| Container port | 8080 |
| Container name | `szs-facilities-web` |
| Repo path on host | `/data/south-zone-schools` |
| Shared reverse proxy | **no change required** — see *Routing* |
| TLS | terminated at the load balancer. The container serves plain HTTP. |
| Public hostname | **open question** — see *Routing* |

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
npm run verify     # 12 gates, 297 unit tests
npm run smoke      # builds, then drives dist/ in a real browser — 174 checks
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

**There is exactly one variable, and that is not an accident.** No `.env` file is required
and none should be added.

| Variable | Default | Purpose |
|---|---|---|
| `SZS_HTTP_PORT` | `8300` | Host port. Override inline if the survey shows it taken. |

```bash
SZS_HTTP_PORT=8301 docker compose up -d --no-deps
```

There are npm aliases for the container commands, so the same words work on a laptop and
on the host:

```bash
npm run docker:up        # build and start
npm run docker:logs      # follow
npm run docker:down      # stop
npm run docker:rebuild   # force a clean rebuild
```

They are a convenience, not the contract — `docker compose up -d --no-deps` on the shared
host is still the form to use there, because `--no-deps` keeps the operation to this one
service on a box running fifty containers.

**The image takes no build arguments, and the list is closed at zero.** A value passed into
a browser bundle is compiled into the shipped JavaScript and readable by anyone who opens
the page — sibling demos in this estate pass broker and administrator credentials that way,
which means those values are not secrets once built. This prototype has no broker, no
identity provider and no history API, so it has nothing to configure that could be
sensitive. If that ever changes, the credential belongs in a server-side container holding
it as runtime environment, not in this image.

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

Effectively nothing at runtime. Comparable static demos on this host sit at **0.00 % CPU
and 4–40 MiB** of memory, and the container carries a 256 MiB limit so that a fault here
cannot affect the other demos on a machine running fifty of them on fifteen gigabytes.

This service opens no broker session, makes no twin or time-series request, needs no
identity client, joins no shared network and adds no proxy route.

**The cost is the build, not the runtime.** See the warning above about building while the
host is busy.

Record `docker stats --no-stream szs-facilities-web` after the first deploy, so the next
demo on that host knows what this one actually costs rather than what a sibling cost.
