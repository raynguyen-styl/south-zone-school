# Deploying south-zone-schools

**Two containers on the shared host, and a database on the platform's own ClickHouse.** A
static bundle behind nginx, and a small Node API beside it. No broker, no identity provider,
no database server of its own.

| | |
|---|---|
| Host | the shared IoT UAT VM, `ec2-user@<vm-ip>` |
| Host port | **8300** — from Build Brief §5, **not yet measured on the host**. See *Port allocation*. |
| Containers | `szs-facilities-web` (nginx, 8080) and `szs-facilities-api` (node, 8401) |
| Published to the host | **the web container only.** The API is reachable through nginx's `/api/` proxy, on the compose network, and from nowhere else. |
| Store | the shared `clickhouse` on the platform network `solace-pubsub-geo-filtering_backend`: database **`szs`**, user **`szs_api`**. See *The database*. |
| Source on the host | a clone of the GitHub mirror at `/data/south-zone-schools`, on branch **`szs-twin-rebuild`** — see *Which branch the host runs* |
| Shared reverse proxy | **no change required** — see *Routing* |
| TLS | terminated at the load balancer. The containers serve plain HTTP. |
| Public hostname | **open question** — see *Routing* |

> ### No database server of our own
>
> The host already runs a shared ClickHouse, the atlantic stack's `clickhouse`, on the
> platform network `solace-pubsub-geo-filtering_backend`. The API joins that network and
> keeps its history in a database of its own there, `szs`, as a user that can only read and
> append in it. It is the arrangement `smartbuddy` and `bibo-bus` already use on this box.
>
> The laptop mirrors it: bibo-bus's local ClickHouse sits on a network of the same name, so
> the store address is `http://clickhouse:8123` in both places and the two `.env` files
> differ in the password and little else.
>
> `docker compose ps` on the host shows **two** services, `api` and `web`. There is no
> database container in this stack to start by mistake.

> **Never memorise the VM address.** The host takes a new public IP when it restarts. Get
> today's address from whoever owns the environment; do not paste one from an old runbook.

> **The host is `aarch64`** (AWS Graviton). Build **on the host**. An image built on an x86
> laptop will not run there. See *Architecture*.

---

## Before you deploy

Run all of it locally. The build on the host is the slowest part of this process and the
worst place to discover a problem.

```bash
npm ci --dry-run          # lockfile drift fails HERE rather than inside the image build
npm run verify            # 18 gates, then the test suite
npm run build && npm run preview      # serves dist/ on 4173; leave it running
npm run verify:served     # in a second terminal: 3 browser gates against the BUILT bundle
```

Better still, bring the whole thing up locally first and walk it. `npm run verify` passing
is necessary and is not sufficient — three of the defects fixed during the last rebuild were
invisible to every gate and obvious within ten seconds of opening the page.

```bash
cp env.example .env
sh db/clickhouse/provision.sh backend-clickhouse-1   # once: szs on bibo-bus's local ClickHouse
docker compose up -d --build
SZS_SMOKE_BASE=http://127.0.0.1:8300 npm run verify:served
```

That needs bibo-bus's backend up with its local ClickHouse (`COMPOSE_PROFILES=local` in
*its* `.env`); `docker ps` names the container, and `backend-clickhouse-1` is the default.
It also needs the platform network, which bibo-bus's README creates once per machine:
`docker network create solace-pubsub-geo-filtering_backend`.

`npm ci --dry-run` is not optional politeness. The `Dockerfile` uses `npm ci`, which is
strict about the lockfile, and a mismatch fails several minutes into a build on a
four-core shared host.

`npm run smoke` **drives whatever `SZS_SMOKE_BASE` points at** — the preview of `dist/` on
4173 by default, or a deployment. It never starts a server and never reads `src/`, so what
it passes is what ships.

---

## Getting the source onto the host

**The host cannot reach GitLab.** The git server is behind the VPN and the VM is not on it:

```
$ ssh -T git@git.styl.solutions
ssh: Could not resolve hostname git.styl.solutions: Name or service not known
```

So the repository is mirrored to a **private GitHub repo** that the VM *can* reach, and the
host clones it over HTTPS and deploys by pulling. The sibling demos on this VM do the same,
for the same reason.

**This is the only way the source reaches the host.** An earlier version of this runbook
also offered a tarball copied over `scp`. It was removed on 2026-09-25: a tarball leaves no
history on the host, so the box cannot say which commit it is running and cannot roll back
by revision. If the host cannot reach GitHub, fix that rather than copying files onto it.

| Remote | Role |
|---|---|
| `origin` | `git@git.styl.solutions:presales-prototypes/atlantic-platform/south-zone-schools.git` — **the process of record.** Name this one, and a commit on it, in anything written outside this checkout. |
| `github` | `https://github.com/raynguyen-styl/south-zone-school.git` — a private mirror. It exists for exactly one reason: the VM has to pull from somewhere. Never cite it as the source. |

```bash
npm run push        # pushes the branch you are on to origin, then to github
```

### Which branch the host runs

**`szs-twin-rebuild`, never `main`** (decided 25 September 2026). `main` on both remotes is
still at `d9e6edf` (21 September 2026), behind every change since, and is not deployed
anywhere. Push from `szs-twin-rebuild`, because `npm run push` sends the branch you are on
and the host only sees the branch it tracks.

**The mirror's default branch is still `main`.** So a `git clone` without
`-b szs-twin-rebuild`, or this file read on the GitHub front page, gets the stale `main` and
its old runbook. Always clone with `-b`, and check before building:

```bash
cd /data/south-zone-schools && test "$(git branch --show-current)" = szs-twin-rebuild \
  && echo "on szs-twin-rebuild" || echo "WRONG BRANCH: git switch szs-twin-rebuild"
```

### First-time setup

**1. The mirror**, once per checkout. The GitHub repo is private because this is pre-award
material for a named MOE cluster and `ideation/` carries the brief it was written against.

```bash
git remote add github https://github.com/raynguyen-styl/south-zone-school.git
git push github szs-twin-rebuild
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

**If the box already pulls a sibling demo, it already holds a token.** Edit that token on
GitHub and add `south-zone-school` to its repositories rather than making a second one: the
`store` helper keeps one credential per host, so a second token for `github.com` replaces
the first and breaks the sibling's next pull.

```bash
# On the host. Look; do not print the credential file.
curl -sI https://github.com | head -1          # expect HTTP/2 200
git config --global credential.helper          # "store" if a sibling demo set it up
ls -l ~/.git-credentials                       # present and -rw------- if so
```

Only if nothing is set up yet:

```bash
git config --global credential.helper store
git config --global user.name  "uat-deploy"
git config --global user.email "uat-deploy@styl.solutions"
```

**Never put a personal account SSH key on that box**: anyone with `ec2-user` would gain
write access to every repo you own, and it is a shared machine.

**3. The clone.** The mirror is named `south-zone-school`, singular; clone it into the
plural path so every command in this runbook works as written.

```bash
cd /data
git clone -b szs-twin-rebuild https://github.com/raynguyen-styl/south-zone-school.git south-zone-schools
#   Asked only if no stored credential covers this repo:
#   Username: raynguyen-styl
#   Password: <the token, not the account password>

chmod 600 ~/.git-credentials                   # plaintext on disk; lock it down
```

Read-only, revocable on its own, and it expires — so a forgotten UAT box stops being a
standing grant.

**4. The host's `.env`.** Start from `env.example` and change two lines. Replace
`<PUBLIC_NAME>` with the name people will open it by — the hostname once one exists, or
`<vm-ip>:8300` until then — because it is printed in the clock line after *Live*. The store
address, `http://clickhouse:8123`, is already right.

```bash
cd /data/south-zone-schools
cp env.example .env
sed -i \
  -e 's/^SZS_HTTP_PORT=.*/SZS_HTTP_PORT=8300/' \
  -e 's/^SZS_PUBLIC_NAME=.*/SZS_PUBLIC_NAME=<PUBLIC_NAME>/' \
  .env
chmod 600 .env
grep -E '^(SZS_HTTP_PORT|SZS_PUBLIC_NAME|SZS_CLICKHOUSE_URL|SZS_CLICKHOUSE_USER|SZS_DISABLE_WRITES)=' .env
```

`SZS_WRITE_TOKEN` stays empty, so every write fails closed. See *The write door*.

**5. The database.** Once per host, and see *The database* below for what it does:

```bash
docker ps --filter name=^clickhouse$ --format '{{.Names}} {{.Status}}'   # the shared instance
docker network ls --format '{{.Name}}' | grep -x solace-pubsub-geo-filtering_backend
sh db/clickhouse/provision.sh clickhouse
```

**6. Build and start**, when the host is quiet:

```bash
docker compose build && docker compose up -d --no-deps
```

**7. History, if you want some on the first day.** Optional. It writes three days of
readings, every row marked seeded and simulated, and refuses if the store already holds any:

```bash
docker compose run --rm seed
```

Then *Verifying a deploy*.

### The database

`db/clickhouse/provision.sh <container>` gives this stack its claim on a ClickHouse it does
not own, and nothing more:

- **the `szs` database** and the tables `init.sql` declares: readings kept 30 days, daily
  aggregates, alarms and work orders kept 400 days, and the onboarding log;
- **a `szs_api` user** allowed SELECT and INSERT on `szs.*` and nothing else, and at most
  1 GB of memory for any one query, so this stack cannot touch another demo's database or
  starve the instance.

It runs `clickhouse-client` **inside that ClickHouse container, as the admin the container
was started with**, so nobody types the instance's admin password and it never enters this
checkout. It generates this stack's password into `.env` when that line is empty or still the
placeholder, prints no password, and ends by connecting as `szs_api` to prove the one in
`.env` works. Running it again changes nothing, which also makes it the fix when the API
logs an authentication error: it brings the user's password back in line with `.env`.

**It is somebody else's instance.** Tell whoever owns the atlantic stack that `szs` and
`szs_api` are there, the way `smartbuddy` and `bibo-bus` are. To remove this stack from it
entirely, as that admin:

```bash
docker exec -it clickhouse sh -c 'clickhouse-client --user "$CLICKHOUSE_USER" --password "$CLICKHOUSE_PASSWORD" -q "DROP DATABASE szs; DROP USER szs_api"'
```

### Replacing an earlier copy on the host

Earlier versions of this runbook put the source on the host as a tarball, and the first
version of this demo ran as one container, `szs-facilities-web`. If `/data/south-zone-schools`
already exists, find out what it is before touching it:

```bash
cd /data/south-zone-schools
git remote -v 2>/dev/null || echo "not a clone"
docker ps -a --filter name=szs- --format '{{.Names}}\t{{.Status}}\t{{.Image}}'
```

**A clone of the mirror** needs only `git fetch && git switch szs-twin-rebuild`. Then
compare its `.env` with step 4, run step 5, and build.

**Anything else** is replaced. Stop this project's containers, move the copy aside, and
clone in its place — steps 3 to 6:

```bash
cd /data/south-zone-schools && docker compose down    # this project's containers only
docker ps -a --filter name=szs-                       # expect nothing
cd /data && mv south-zone-schools south-zone-schools.old
```

If `docker compose down` finds no compose file, remove the containers by name —
`docker rm -f szs-facilities-web` — and nothing else. The new services reuse that name, so
`up` fails while the old container exists.

**Delete the old copy once the new one has passed its verification**, not before:

```bash
rm -rf /data/south-zone-schools.old
```

The rebuild retags `szs-facilities-web`, leaving the old image untagged. Leave it:
`docker image prune` acts on every project's images on this host, not only this one's.

---

## Every deploy

```bash
# laptop, on szs-twin-rebuild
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
cd /data/south-zone-schools
git log --oneline -1                           # what is running, by commit
docker compose ps                              # exactly two, api and web, both Up (healthy)
curl -sI http://127.0.0.1:8300/ | head -3      # expect 200, text/html
curl -s http://127.0.0.1:8300/api/health; echo # through nginx: "ok":true, "schools":2, "store":"reachable"
```

`"store":"reachable"` is the check that the API found the shared ClickHouse and signed in.
`"unreachable"` is the network or the password: `docker compose logs api` says which, and
re-running `provision.sh clickhouse` fixes the second. `"none"` means `SZS_CLICKHOUSE_URL` is
empty and the API is holding an in-memory window.

**A 200 here means what it says, and that is deliberate.** `nginx.conf` has **no
single-page fallback** — this application routes on query parameters and nothing reads
`location.pathname`, so there is no route to fall back to. A request for a missing file
therefore returns a real 404. Confirm the property holds rather than trusting this
paragraph:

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

Note what the containers' health checks do **not** prove: nginx answering on `/` does not
mean the assets are there. That is why the asset checks above are separate.

From a laptop, the same address through an SSH tunnel, if the port is not open to you:

```bash
ssh -i <KEY.pem> -L 8300:127.0.0.1:8300 ec2-user@<vm-ip>
# then http://localhost:8300
```

Then open it in a browser and walk the manual check.

---

## Manual smoke check

Eight steps. Step 1 is the one that matters most. Do it in **both themes** — the session
menu (☰, top right) carries *Light theme* and *Dark theme* — because the light theme exists
for a projector that is not ours.

1. **The data source is named**, in the clock line at the foot of every screen: *Demo* at
   the plain address, and *Live* followed by `SZS_PUBLIC_NAME` at `?mode=live`. If the word
   is missing, **take the demo down.** Its absence turns a prototype into a
   misrepresentation, and it is the only property here whose failure could not be explained
   away afterwards. The captions that used to say "generated" came off on purpose
   (24 September 2026); the word did not. The image build asserts the source sentence too
   (`qa/disclosure.mjs` runs inside it).
2. **The island draws all 48 schools of the roster**, and two carry badges: Gan Eng Seng
   School and Gan Eng Seng Primary School. Every other school is drawn as a school, with no
   badge and no status. Hovering a crest names the school.
3. **The four altitudes zoom.** A school opens its site plan, a block its floors, a room its
   plan, each with the zoom; the breadcrumb zooms back out.
4. **A figure in the band opens its list, and an item opens its room.** Critical, Warning,
   Work open and Overdue.
5. **The control board fires.** Side panel → *Control board*, narrow it to a room, fire a
   tile: the room takes the severity the tile promised.
6. **An acknowledged alarm does not clear**, and closing a work order does not clear an
   alarm. That is the thing a technical evaluator checks first.
7. **Radin Mas Primary School onboards.** At the island, pick it from *Under contract, not
   instrumented*, where it is first and marked *Staged*, and confirm: its site plan draws. In one of its rooms, add a device, edit its label, remove it.
8. **Live refuses writes in words.** At `?mode=live`, try to acknowledge an alarm or add a
   device: with `SZS_WRITE_TOKEN` empty the screen answers *"No write token is configured…"*
   and changes nothing.

Reload before leaving it for somebody else. In Demo, onboarding, device changes and raised
work orders are session state and go with the reload. In Live, an onboarding is logged in
the store and survives `docker compose restart api`; device changes are the API's memory and
do not. With no store configured, an onboarding lasts until the API restarts too.

---

## Rollback

The image is rebuilt from the checkout, so rolling back is a checkout and a rebuild.

```bash
cd /data/south-zone-schools
git log --oneline -5
git checkout <previous-good-sha>               # leaves the branch; pulls stop until you return
docker compose build && docker compose up -d --no-deps
```

Back to the branch once the fix is pushed:

```bash
git switch szs-twin-rebuild && git pull --ff-only \
  && docker compose build && docker compose up -d --no-deps
```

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
what you tested is what you shipped. Step 4 of *First-time setup* writes the host's; never
add a second compose file or an override.

The variables that matter on this host:

| Variable | On this host | Why |
|---|---|---|
| `SZS_HTTP_PORT` | `8300` | Override if the survey shows it taken. |
| `SZS_PUBLIC_NAME` | the public hostname, or `<vm-ip>:8300` until one exists | It is printed on screen after *Live*, so it should be a name somebody in the room would recognise. |
| `SZS_CLICKHOUSE_URL` | `http://clickhouse:8123` | The shared instance, by its name on the platform network. The same value as on a laptop. |
| `SZS_CLICKHOUSE_USER` | `szs_api` | Created by `provision.sh`. |
| `SZS_CLICKHOUSE_PASSWORD` | written by `provision.sh` | Generated on the host, in `.env` only. Never typed, never printed. |
| `SZS_WRITE_TOKEN` | **empty** — see below | Empty means every write route fails closed. |
| `SZS_DISABLE_WRITES` | `1` when parked | The kill switch, for a demonstration left somewhere public between meetings. |

### The write door

The API's command routes — acknowledge, assign, onboard, silence a device, add, edit or
remove a device — are protected by an **origin allow-list and a shared token**, both read
from the API container's runtime environment, plus a kill switch.

**That is an envelope, not authentication, and this runbook says so in those words.** It
keeps a passer-by from firing a scenario at a demonstration. It is not a security control
anybody should rely on. The CIAM login (below) gates the page, not the API, so the write
routes should still not be publicly reachable on this token alone.

**With `SZS_WRITE_TOKEN` empty, every write route fails closed** and the screen states that
it is read-only. That is the correct state for a deployment nobody should be able to change
from a browser, and it is the default in `env.example`. Demo mode is unaffected: it runs in
the browser and writes nothing to the API.

> **Open question for whoever owns the environment:** whether these routes may be publicly
> reachable on this shared host at all. Until that is answered, deploy with the token empty.

Generate one, if the answer is yes and somebody needs to drive Live:

```bash
openssl rand -hex 32
```

Put it in the host's `.env` only. It is never in an image layer, never in the browser
bundle, and never in anything `/api/config` serves.

### The login

The page signs in the same way bibo-bus twin does, against STYL CIAM's `demo` realm:

1. The page asks `GET /api/auth/config`, then reads the realm's discovery document
   (`https://ciam-uat.styl.solutions/realms/demo/.well-known/openid-configuration`).
2. An unauthenticated reader is sent to the realm's `…/protocol/openid-connect/auth` with
   `client_id=demo-application`, `response_type=code`, `scope=openid`, an S256 PKCE challenge,
   and `redirect_uri` = this page's origin.
3. The code exchange and every refresh go to `POST /api/auth/token`. The API adds
   `demo-application`'s secret as HTTP Basic and forwards to the realm's token endpoint
   without the browser's Origin, Cookie or Referer. The secret is never in the page.

| Variable | Default | Notes |
|---|---|---|
| `SZS_AUTH_ENABLED` | `false` | `true` on the UAT host. Off on a laptop, so the smoke walk runs unattended. |
| `SZS_OIDC_CONFIG_URL` | `https://ciam-uat.styl.solutions/realms/demo/.well-known/openid-configuration` | The realm's discovery document. |
| `SZS_OIDC_CLIENT_ID` | `demo-application` | The CIAM client. |
| `SZS_OIDC_CLIENT_SECRET` | *(none)* | From the CIAM administrator. `.env` only. The client is confidential: without it the realm answers `Invalid client credentials`. |
| `SZS_OIDC_REDIRECT_URI` | *(the page's origin)* | Set only if CIAM registered something other than the bare site address. |
| `SZS_OIDC_TOKEN_ENDPOINT` | *(from discovery)* | Override only if the realm's token endpoint must be reached another way. |

**Register the address in CIAM before turning it on.** Keycloak matches the redirect URI
exactly. On 28 September 2026 `demo-application` accepted `https://bibo-bus.stylpoc.com` and
refused `https://school-facility-uat.stylpoc.com` with *Invalid parameter: redirect_uri*. Ask
the CIAM administrator to add this deployment's exact origin — scheme, host, and port if not
443, no trailing slash — to the client's **Valid Redirect URIs** and **Web Origins**
(the latter also covers the end-session redirect). Check it before a deploy:

```bash
curl -s -o /dev/null -w '%{http_code}\n' \
  'https://ciam-uat.styl.solutions/realms/demo/protocol/openid-connect/auth?client_id=demo-application&response_type=code&scope=openid&redirect_uri=https%3A%2F%2F<PUBLIC_HOST>'
# 200 = registered; 400 = not registered
```

**The gate is in the browser.** As in bibo-bus twin, the static bundle and the API answer
anyone who can reach them; the login decides only whether the page builds. Verifying the
bearer token on `/api/*` is a separate change, and is the one to make before this is
reachable from the internet.

### The assistant

The Ask panel reaches a SAM agent over the event mesh, with the topic convention
`changi-terminal-demo`, `iot-platform` and `farm-monitoring` use. The API holds one broker session and relays; the page asks
`/api/assistant/status` and `/api/assistant/ask` and never sees the broker.

| Topic | Direction |
|---|---|
| `STYL/iot/south-zone-school/system/shared/v1/sam/chat/request` | API → SAM gateway → agent |
| `STYL/iot/south-zone-school/system/shared/v1/sam/chat/response` | agent → API |
| `STYL/iot/south-zone-school/system/shared/v1/sam/chat/error` | agent → API |

**In `.env`:** `SZS_SOLACE_URL` (as the API container reaches the broker: `tcps://…:55443`,
`tcp://…:55555`, or the WebSocket port, `wss://…` / `ws://…`),
`SZS_SOLACE_USER` and the user's password in `SZS_SOLACE_PASSWORD`; `SZS_SOLACE_VPN` only if the
broker uses a VPN other than the built-in `default`. That
client username needs publish on the request topic and subscribe on the response and error
topics, and nothing else. With the URL or the user unset the panel says *Not connected*.

**Or copy `iot-platform`'s environment as it is.** The SAM POC's login is already on the host in
`iot-platform`'s `.env`. Its lines can be pasted into this repository's `.env` unchanged, because
the API service reads the whole `.env` (`env_file` in `docker-compose.yml`, that service only) and
accepts these names:

| Setting | Read from, first wins |
|---|---|
| Broker address | `SZS_SOLACE_URL`, `SOLACE_URL`, `VITE_SOLACE_URL` |
| Message VPN | `SZS_SOLACE_VPN`, `SOLACE_VPN`, `VITE_SOLACE_VPN`; else `default` |
| Username | `SZS_SOLACE_USER`, `SOLACE_USER`, `VITE_SOLACE_USER` |
| Password | `SZS_SOLACE_PASSWORD`, `SOLACE_PASSWORD`, `VITE_SOLACE_PASSWORD` |
| Mode | `SZS_SAM_MODE`, `VITE_SAM_MODE` — `solace` or unset is on; anything else (`mock`) is off |
| Timeout | `SZS_SAM_TIMEOUT_MS`, `VITE_SAM_TIMEOUT_MS` |
| Request shape | `SZS_SAM_REQUEST_SHAPE`, `VITE_SAM_SOLACE_REQUEST_SHAPE` |
| Lenient correlation | `SZS_SAM_LENIENT_CORRELATION`, `VITE_SAM_LENIENT_CORRELATION` (farm's) — off unless `true` |

`iot-platform`'s `VITE_SAM_SINGLE_PENDING_FALLBACK` is **not** read: it defaults on there, and
pasting it would loosen the matching here.

**The topics are not copied.** `VITE_SOLACE_TOPIC_DOMAIN` and `VITE_SAM_SOLACE_TOPIC_*` name
`iot-platform`'s own agent and are ignored; only `SZS_SAM_TOPIC_*` moves this repository's topics.
The `VITE_*` values are read by the API at run time here, never compiled into this bundle.

**On the SAM side** — the agent and the event rule in the SAM POC console — follow
[`docs/sam-poc-setup.md`](docs/sam-poc-setup.md): the rule's topics and switches, the
Additional Instructions that make the agent reply with ONE raw JSON object echoing
`correlationId`, and how to watch it on the wire.

**Strict correlation.** A reply that does not carry the question's `correlationId` inside its body
is shown to nobody: the response topic is shared by every reader, and `farm-monitoring` made
strict its default after two tabs on its deployment each rendered the other's answer. A rule that
appends the id to the topic path, or an agent that answers without it, times out.
`SZS_SAM_LENIENT_CORRELATION=true` lets an id-less reply reach a lone waiting question — for a
gateway that cannot echo the id, and unsafe with two readers.

The request the agent receives:

```json
{ "correlationId": "szs-…", "text": "why is this work order late?",
  "context": { "tab": "operations", "panel": "attention", "schoolId": null, "schoolName": null,
               "cluster": null, "blockId": null, "level": null, "roomId": null, "deviceId": null,
               "place": "Operations · Attention", "dataSource": "Live",
               "history": [{ "role": "user", "text": "…" }, { "role": "assistant", "text": "…" }] },
  "ts": 1790000000000, "source": "south-zone-schools" }
```

That is the estate's flat request, the shape the gateway's *Try Me* takes, with the conversation
inside `context` as `iot-platform` sends it. `SZS_SAM_REQUEST_SHAPE=payload` or `message` wraps
it one level down, for a gateway configured to read it there.

**What the API waits through.** The gateway's receipt (*"Request received by gateway…"*),
progress frames, and A2A frames marked `final: false` or still `working`; the answer is read from
`reply`, `text`, `answer`, `content`, `output`, or an A2A frame's `message.parts`. A reply
carrying SAM's own `[Template Error …]` is reported as a failure, not shown as the answer. A raw
line break inside the agent's JSON — the commonest malformation — is repaired before parsing.

**Bounded, not authenticated per reader.** The route answers anyone who can reach the page, as
every read route here does until the API verifies CIAM tokens. So a question is capped at the
panel's length, at most four wait at once and twenty are accepted a minute, and the answer times
out at `SZS_SAM_TIMEOUT_MS` (40 s, farm's measured figure; set the agent's own timeout below it). The agent's own ClickHouse connector should be the read-only
`szs_agent` user described in `agent-draft/szs-agent-config.md`, never `szs_api`.

**Check it:** `curl -s http://<host>/api/assistant/status` reads `"connected": true` once the
session is up; the API logs `assistant: broker session up`.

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
| `szs` on the shared `clickhouse` | 1 GB per query | small | Two schools reporting every ten minutes. Readings expire after 30 days, aggregates and ledgers after 400. |

The API opens no broker session, needs no identity client and adds no proxy route. It joins
one shared network, the platform's, for its store; the web container does not.

**The cost is the build, not the runtime.** Two images now rather than one.

Record both after the first deploy, so the next demo on that host knows what this one
actually costs rather than what a sibling cost:

```bash
docker stats --no-stream szs-facilities-web szs-facilities-api
```
