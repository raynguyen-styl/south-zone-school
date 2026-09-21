## Context

Three Build Brief commitments have no answer on screen. Walking the running demo and
grepping the repository for each of the six Definition of Done criteria gives:

| Criterion | Mentions in code, tests and gates |
| --- | --- |
| DoD 3 — a silent sensor is never a zero | 60 |
| DoD 4 — a work order is not an alarm | 48 |
| DoD 2 — a second campus costs no new code | 22 |
| DoD 5 — severity is always a word | 21 |
| DoD 6 — ranking matches a physical walk | 16 |
| **DoD 1 — sensor to dashboard under 30 s** | **1, and it is in a proposal** |

The other two gaps — the washroom cluster and the energy overlay, both Build Brief §13 —
were deferred explicitly in `szs-brief-parity` against the 21-Sep deadline. That deadline
has moved.

Existing shape this design has to fit:

```
main.js ──────── the only clock in the system
   │             (Date.now, setInterval, the URL)
   │  reads params, ticks, passes instants DOWNWARD as arguments
   ▼
config/clock.js ── pure arithmetic, decides nothing about staleness
data/twin.js ───── reportingStateOf(device) -> REPORTING | STALE, by MISSED REPORTS
data/registry.js ─ ROOM_KINDS table -> one device per type per room
ui/floorPlan.js ── roomState(row) -> NONE | NORMAL | WARNING | CRITICAL | STALE
                   fill + corner wedge + severity word, per room
ui/campusTwin.js ─ head · aside (floors, domains) · plan · room panel
```

Two constraints bound almost every decision below:

- **`qa/no-wall-clock.mjs`** — nothing but `src/main.js` may read a clock.
- **`qa/topic-contract.mjs`** — a device address is
  `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`, checked at build.

## Goals / Non-Goals

**Goals:**

- Answer DoD 1 on the screen where it is doubted, with the measured part measured and the
  rest labelled as intent.
- Make washroom servicing — the lead use case of the brief — workable from one surface for
  one block, with per-cubicle and per-dispenser detail.
- Put the energy view on the twin's own plan, switchable, without adding a rail.
- Leave the repository record of what is done and what is blocked honest.

**Non-Goals:**

- Any end-to-end latency measurement. There is no transport to measure.
- Any elapsed-time staleness, anywhere, including in the new surfaces.
- Any tariff, currency or metered-consumption claim on the overlay.
- Any per-cubicle device in the registry.
- Any new dependency, any framework, any map library.
- Closing `szs-uat-deployment`, whose boxes are not ours to close.

## Decisions

### 1. Latency is two figures and a hop budget, not one number

The status bar gains a second field beside `Reporting`. The two read as different
quantities because they are labelled as different quantities:

```
Reporting  every 10 min          how often a device speaks
Delivery   < 30 s to screen      how long after it speaks this screen shows it
```

The hop decomposition lives in the basis disclosure, marked hop by hop:

```
sensor -> gateway    LoRaWAN / BLE uplink        budget       ~2 s
gateway -> broker    cellular or campus LAN      budget       ~3 s
broker -> browser    MQTT over WebSocket         budget       ~5 s
tick -> repaint      THIS PROTOTYPE, MEASURED    measured     <n> ms
                                                 ───────────────────
                                                 within the 30 s commitment
```

Only the last line is real, and it says so on the line rather than in a caveat underneath.

**How it is demonstrated rather than asserted:** the measured figure moves. It is taken
across the interval tick and the repaint that follows, in `src/main.js`, and passed down
as a number — so it responds to a slower machine and to a heavier screen, which a single
hardcoded string would not. A presenter can open the Campus rail, watch the number sit in
single-digit milliseconds, and say that the platform hop costs a thousandth of its budget.

*Alternatives rejected.* A per-device "last reported 14:32:05", which is the obvious move
and is the one both `roomPanel.js` and `clock.js` already refuse in their own docstrings:
at `?speed=60` the timestamp is wrong, and it would sit in the same table as the
missed-report count it contradicts. A single hardcoded `< 30 s` badge, which is a slide,
not a demonstration, and would be the first thing a technical evaluator dismissed.

**Serves DoD 1, and protects DoD 3** by keeping every elapsed figure out of the device
table.

### 2. Cubicle detail is a payload, not six devices

```
BEFORE                                  AFTER
washroom A1-05                          washroom A1-05
  cubicle-occupancy  state: engaged       cubicle-occupancy
                                            cubicles: [vacant, engaged, vacant,
                                                       out-of-service, vacant, vacant]
                                            rollup:   6 cubicles · 1 out of service
```

One device, one topic, six points inside it. `.../A1-05/sensor/cubicle-occupancy` stays
unique and the topic gate stays green.

*Alternatives rejected.* One device per cubicle — six devices in one washroom share one
topic, so the contract stops addressing them and `qa/topic-contract.mjs` fails. A
`cubicle-01` suffix on the type segment — that makes the type segment not a type, and the
portfolio rollup through `styl/fm/+/#` depends on the segment meaning what it says.
Building the cubicle list in the view — `src/data/` is the one directory a reviewer must
read to know what is fake, and a magic number in a UI module is a defect by the rule the
project already holds.

Cubicle count comes from the existing washroom `capacity: [4, 8]`, which already reads as
a cubicle count. Dispensers stay on `styl/fm/{schoolId}/consumable/{deviceId}`, which the
contract already provides for.

**Serves DoD 3** — a stale controller shows six cubicles in no-report, not six vacant
ones, which is the criterion tested in the densest room on the campus. **Serves DoD 2** —
the view reads the selected campus registry and holds no identifier.

### 3. The overlay is a mode on `roomState`, and unknown stays unknown

`floorPlan.js` already resolves a room to one of five states and paints fill, corner wedge
and word from it. The overlay generalises the classifier, not the renderer:

```
mode = 'severity'   ->  NONE | NORMAL | WARNING | CRITICAL | STALE
mode = 'energy'     ->  NONE | LOW | TYPICAL | HIGH | STALE
                        └── no circuit-energy sensor in this room kind
```

`NONE` is the existing hatch. This matters more than it looks: only corridors, halls and
plant rooms carry `circuit-energy`, so most of a floor has no value. Painting those at the
bottom of the scale would say they draw no power. Hatching them says the platform does not
know — the same answer the plan already gives for rooms phase one has not reached, and the
same principle as DoD 3 applied to a different absence. The overlay states its own
coverage in a line beneath the plan.

*Alternatives rejected.* A second plan beside the first, which halves the width each gets
on a projector and makes the viewer match two geometries. A continuous heat gradient,
which cannot be paired with a word and so fails DoD 5. Inferring energy for uninstrumented
rooms from floor area, which would be an invented number presented on the most
credible-looking surface in the prototype.

**Serves DoD 5** — bands carry words and a second channel, and both themes go through the
contrast gate. **Serves DoD 2** — the overlay is a mode on the shared plan, so a second
campus gets it for free.

### 4. Process debt: archive what is closed, leave what is blocked

Changes whose tasks are closed and whose specs are live get archived. `szs-uat-deployment`
stays open with its thirteen boxes, because they are blocked on Vincent and on the host,
and a tick placed from here would make the repository record false at the moment it most
needs to be true.

## Risks / Trade-offs

**A measured millisecond figure invites a wrong inference.** A buyer who reads
`Delivery 3 ms` may hear "this platform delivers in three milliseconds", which is not the
claim. Mitigation: the surface figure states the commitment (`< 30 s to screen`) and the
measured hop is named inside the basis, on its own line, marked as the hop this prototype
runs. This is the single largest misreading risk in the change and the reason the hop
table exists at all. **Worth checking against a real reader during rehearsal.**

**The washroom cluster is the surface most likely to be mistaken for live telemetry.** It
looks exactly like an operations board because it is modelled on one. Mitigation: the
simulation sentence is on the surface, not in the disclosure, and it is sized to the 16px
prose floor rather than to the 10px it would have been before the typographic pass.

**The cubicle payload changes the shape of a device row**, which the room panel, the twin
rollup and several tests read. Contained by keeping one device per washroom: the row gains
a field, it does not change identity, and `reportingStateOf` is untouched.

**A sparse energy overlay may read as a broken feature** rather than as honest coverage,
particularly at a glance from the back of a room. Mitigation: the coverage line states the
count explicitly. If it still reads badly on a projector, the fallback is to restrict the
overlay to floors with meaningful circuit coverage — but that is a rehearsal finding, not
a decision to take now.

**Scope.** Three capabilities in one change is the same shape as the original
`szs-brief-parity`, which carried 45 tasks. The risk is a long-lived branch. Mitigation:
the three are independent — latency touches no plan code, the cluster touches no overlay
code — so each can land and be verified on its own.

### Still simulated after this change

Every cubicle state, every dispenser level, every circuit reading, every floor plan, and
every hop budget except the browser hop. The registry, the room kinds and the thresholds
remain generated from seed. School names, addresses, postcodes and coordinates remain
real, and remain the only real thing about a campus.
