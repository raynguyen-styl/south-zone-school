# Design — Sensor taxonomy, topic contract and twin model

## Context

No code exists yet. This change defines names and shapes only, so its decisions are
almost entirely about what is expensive to change later rather than what is expensive to
build now.

The nearest precedent in the estate is `mpa-oob-monitoring-demo`, whose `src/data/`
holds the whole site model and whose rule — *a magic number inside a UI module is a
defect* — is adopted here verbatim. That prototype has one site and 23 points. This one
has 48 campuses and a claimed 5,019 devices, so the same rule matters roughly two orders
of magnitude more.

Serves DoD 2 (zero-new-code onboarding) and DoD 3 (a silent sensor is never a zero)
directly, and is a precondition for DoD 4 and DoD 6.

## Architecture

```
  data/taxonomy.js        DOMAINS   SENSOR_TYPES   topicFor()   parseTopic()
        │                     │           │
        │                     └─────┬─────┘
        │                           │
  data/thresholds.js          thresholdsFor(type, context)
        │                           │
  data/twin.js              facilityThing()  roomThing()  deviceThing()
        │
        ▼
  everything else in the repository consumes these and adds nothing
```

One direction of dependency. `taxonomy.js` imports nothing from the project.
`thresholds.js` imports the sensor types. `twin.js` imports both. No module above
`data/` may define a sensor type, a topic segment, a unit or a threshold.

## Key decisions

### D1. A sensor is classified by the decision it enables, not by its wiring

Build Brief §4.1 is explicit about this and it is easy to lose. A water-flow sensor at a
riser and a leak-detection sensor under a cistern are the same physics and different
decisions; a PIR in a corridor and a PIR in a cubicle likewise.

**Why it matters here.** The campus twin colours the floor plan *by domain* — one plan,
eight lenses. If domains were wiring groups, the lens would be meaningless to an estates
manager, who does not think in circuits. The eight domains are the eight conversations
the buyer already has with their own staff.

**Alternatives rejected.** Grouping by protocol (LoRaWAN / Modbus / BACnet) would have
been easier to generate a registry from, and would have produced a taxonomy that only an
integrator could read.

### D2. The literal `sensor/` segment stays

Build Brief §4.3 gives `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}` and four
sibling patterns that share the same first three segments. Dropping `sensor/` — as an
early draft of this work did — makes `.../{roomId}/{type}` collide with
`.../{roomId}/occupancy` under any wildcard that reaches both.

```
  styl/fm/sz-ges/blk-a/wr-a202/sensor/voc-nh3     telemetry
  styl/fm/sz-ges/blk-a/wr-a202/occupancy          room occupancy
  styl/fm/sz-ges/consumable/disp-a202-soap        dispenser
  styl/fm/sz-ges/asset/pump-roof-01/telemetry     asset health
  styl/fm/sz-ges/alarm                            rule engine out
  styl/fm/sz-ges/workorder                        dispatch out
                 ▲
                 └── school named before anything else, always
```

**Alternatives rejected.** Flattening to `.../{roomId}/{type}` reads marginally cleaner
and costs a disambiguation segment that the wildcard rollup needs. Not worth it.

### D3. Ordering is a rule, and it is checked

*A topic names its school and building before it names its type.* This is the sentence
that wins the architecture argument, because it is what makes the portfolio a single
wildcard subscription instead of 48 integrations — and therefore what makes the 49th
school free.

`qa/topic-contract.mjs` asserts every generated topic matches the grammar and that
`styl/fm/+/#` reaches all of them. A rule nobody can violate accidentally is worth more
than a rule written down.

**Alternatives rejected.** Documenting the rule in the README and trusting review. The
first time someone adds a sensor type in a hurry on the Sunday before a Monday pitch,
the rule loses.

### D4. Hierarchy lives in `attributes`, live values in `features`

Ditto's model splits durable structure from changing state, and following it means a
later migration onto Atlantic's twin layer is a transport change rather than a remodel.

```
  school:facility:sz-ges          school:room:wr-a202        school:device:nh3-wr-a202-01
  attributes                      attributes                 attributes
    cluster       S4                facility  sz-ges           facility  sz-ges
    level         Secondary         building  blk-a            room      wr-a202
    lat / lng     …                 kind      washroom         type      voc-nh3
    postal        159561            capacity  6 cubicles       topic     styl/fm/…
  features                        features                   features
    status        CRITICAL          worstStatus  CRITICAL      nh3_ppm      38.4
    openWorkOrders   2              nh3_ppm      38.4          voc_mgm3      2.9
    todayEnergyKWh 389.0            leakFlow     5.2           battery_pct    87
    devicesReporting 114/114        occupancy    1 of 6        lastSeenMs     …
```

The portfolio view is then a query over facility things, the campus twin a query over
room things, and the room drill-down a query over device things. Build Brief §5.1's
*"three zoom levels, one data model"* stops being a claim and becomes the file layout.

**Alternatives rejected.** A single nested school document containing its rooms and
devices. Simpler to author by hand, and it makes the portfolio load every device in the
zone to render 48 dots.

### D5. Staleness is a property of the twin, not of the view

A device thing carries `lastSeenMs` and a derived `reportingState` of `REPORTING` or
`STALE`. The room and facility things aggregate it. **No view computes staleness.**

**Why.** DoD 3 says a silent sensor must never render as a flat zero. If staleness is
computed in a view, then a view that is not rendered cannot notice — which is exactly
the failure mode `mpa-oob-monitoring-demo` was built to argue against, and which its
`state/alarms.js` solves by counting **missed reports** rather than elapsed
milliseconds. Elapsed-time staleness breaks the moment a demo clock runs faster than
real time, and ours will.

So: `STALE` is computed from *N consecutive missed expected reports*, where N and the
expected interval are properties of the device type. A value of zero and an absence of a
value are different states in the model, and there is no code path that can flatten one
into the other.

### D6. Thresholds are sourced, with a stated basis per type

Every threshold carries a `basis` string naming where the number came from. Ammonia:
25 ppm long-term and 35 ppm short-term, following the ACGIH TLV-TWA and TLV-STEL values
that Singapore's WSH permissible exposure levels are built on. The demo's scenario value
of 38.4 ppm therefore exceeds even the short-term limit, which is a stronger and more
defensible sentence than "exceeded comfort threshold".

**Why the `basis` field exists at all.** Someone in the pitch will ask "where does 25
come from?" A field that answers it is cheaper than a colleague remembering.

Lighting is the interesting case. A burnt lamp is not one reading being low, it is
**three signals agreeing**: the schedule says the circuit should be ON, the circuit
draws no current, and the lux sensor reads dark. Any one alone has an innocent
explanation — someone flipped a switch, a sensor is dirty, it is daytime. All three
together is a fault. `lighting_power` therefore carries `watts`, `lux` and
`expected_lux` in the same point so the rule is evaluable without a join.

**Alternatives rejected.** A single global warn/alarm multiplier per domain. It would
have made `thresholds.js` a third of the size and made every threshold indefensible.

### D7. Clear bands, not bare thresholds

Clearing requires the value to return past a band inside the threshold, not merely to
cross back over it. Otherwise a value hovering at its limit produces forty identical
alarms and the log becomes unreadable.

Specified here rather than in the alarm change because the band is a property of the
sensor type, and `szs-alarms-and-work-orders` should consume it rather than invent it.

## Simulated or stubbed after this change

Everything, still. This change produces no readings, no campuses, no devices and no
screens. It defines what those will be called and what shape they will have.

The one thing worth naming for a later change: `thresholds.js` will carry figures for
all 12 sensor types, but the demo scenarios exercise 6. The other 6 are defined and
untested against real behaviour until a later change instantiates them. That is honest
and it should stay visible rather than being quietly dropped to 6 types — the taxonomy
is the product, and a 6-type taxonomy is a smaller product.
