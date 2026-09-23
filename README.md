# south-zone-schools

A **pre-award demonstration prototype** of a smart facilities management platform for the
Ministry of Education's South Zone school cluster in Singapore.

WI-037 / ENG-020.

---

## What this is, and what it is not

**It is not a deployment.** No sensor is installed anywhere. Every reading on every screen
is generated in the browser, on a seeded simulation, and the interface says so on the
screen where the number appears.

**It is an argument about a design.** An FM contractor has won the contract to manage
40–50 MOE South Zone campuses. Today their crews walk every school every morning to find
burnt lamps and choked toilets. This prototype exists to show that the walk can stop: that
overnight faults can be detected, converted into assignable work orders, and handed to a
technician at 06:00 as a van manifest and a route.

**What is real, and what is not.** School names, addresses, postal codes, coordinates,
education levels and MOE cluster assignments are real and public. Everything else about a
campus — its blocks, rooms, devices, readings, alarms and work orders — is synthetic.

## The three levels

1. **Portfolio** — every campus on one map of Singapore, ranked by what needs attention.
2. **Campus twin** — a live floor plan of one school, coloured by operational domain.
3. **Morning dispatch** — the overnight faults across the whole zone, resolved into the
   parts to pack and the route to drive.

The demonstration opens one step before all three, on **Estate**: the island in relief
with every campus under contract standing on it under its own school crest. It answers
where the contract is, which is the question that comes before what is wrong with it.
Singapore's planning-area boundaries are URA's, via data.gov.sg; the crests are each
school's own, via MOE SchoolFinder; the pilot campus is drawn on its real building
footprint from OpenStreetMap. Every one of those is named on the screen it appears on,
and the rooms inside that footprint are synthetic and say so.

**[docs/demo-run-of-show.md](docs/demo-run-of-show.md)** is the seven minutes, beat by
beat: what to click, what to say, and the answer to every question the room will ask.

## Running it

```bash
npm install
npm run dev
```

No broker, no database, no credentials, no login. It runs offline by construction.

Useful query parameters:

| Parameter | Effect |
| --- | --- |
| `?mode=sim` | Force simulation. The presenter's escape hatch; it is also the default. |
| `?seed=<int>` | Reproducible run, so a rehearsal matches the pitch. |
| `?interval=1\|5\|10` | Sensor reporting interval, in **minutes** — the real one. |
| `?speed=<int>` | Demo clock multiplier. The interface states it. |
| `?section=<id>` | Open a section directly, for a screenshot or a check. |
| `?paused=1` | Start paused. |

### Running it as it ships

```bash
docker compose build && docker compose up -d
```

Then `http://localhost:8300`. One nginx container serving the built bundle — no backend, no
second service, nothing to configure.

### Deploying it

```bash
# laptop
npm run push

# host
cd /data/south-zone-schools && git pull --ff-only \
  && docker compose build && docker compose up -d --no-deps
```

`origin` is the STYL GitLab and is the process of record; `github` is a private mirror that
exists only because the UAT host has no route to the VPN-only GitLab.

**[DEPLOY.md](DEPLOY.md)** is the runbook, and it is worth reading before the first deploy
rather than after: the host is `aarch64`, the port in the table has not been measured there
yet, and a build on that machine has previously degraded infrastructure other demos depend
on.

## Verifying it

```bash
npm run verify     # undefined refs, topic contract, grep gates, unit tests
npm run qa         # browser smoke check
```

A green build is not a working system. Boot it and walk the whole demo before calling a
change done.

## How the work is organised

`openspec/specs/` is the source of truth for behaviour; `openspec/changes/` holds work in
flight. Read [`CLAUDE.md`](CLAUDE.md) for the working agreement and
[`openspec/config.yaml`](openspec/config.yaml) for the domain constraints.

```bash
openspec list
openspec show <change>
openspec validate --strict
```

## The one rule worth reading before anything else

**Build one platform, not one dashboard per school.** The taxonomy is the product; a
school is configuration. If a school identifier appears outside `src/data/`, the change is
wrong — a screen that knows a school's name is a screen the next school needs code for.
