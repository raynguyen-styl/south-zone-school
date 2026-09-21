# Sensor taxonomy, topic contract and twin model

## Why

Build Brief §6 Step 1 is *"Ratify the taxonomy"*, and it is Step 1 for a reason: every
later step instantiates it. Build Brief §2 states the position the whole commercial
argument rests on — **"the taxonomy is the product; a school is configuration"** — and
Definition of Done criterion 2 turns that from a slogan into a test: a second campus
must onboard with **zero new code**.

That test cannot be passed retroactively. If the canonical names for schools, buildings,
rooms, sensor types and topics are settled late, the first campus's peculiarities get
baked into UI modules and the second campus needs code. Every FM platform that ended up
with one dashboard per site got there this way.

This change therefore ships no pixels. It ships the contract that Checkpoint 1 on
17-Sep-2026 exists to ratify: the 8 operational domains, the 12 pilot sensor types, the
topic hierarchy, the Ditto-compatible twin model, and the InfluxDB-compatible history
shape. It is the artefact Vincent Low and Trương Nguyễn need in front of them to agree
what gets built, and it is what makes the Atlantic reuse conversation concrete rather
than aspirational.

Nothing here is simulated, because nothing here produces a reading. It is naming, and
naming is the part that is expensive to change later.

## What Changes

Everything is new; the repository holds an OpenSpec scaffold and nothing else.

- **The 8 operational domains**, grouped by the decision each enables rather than by
  physical wiring, per Build Brief §4.1: lighting & energy, washroom & hygiene, air
  quality & comfort, occupancy & space, water & plumbing, security & access, waste &
  housekeeping, asset & building health.
- **The 12 pilot sensor types** of Build Brief §4.2, each carrying its unit, its decimal
  places, its domain, the operational decision it enables, and its threshold basis.
  People counting is doorway thermal or mmWave — **no cameras anywhere in the model**,
  because these are schools.
- **The topic contract** of Build Brief §4.3, with the ordering rule stated as a rule:
  a topic names its school and building **before** its sensor type, so the portfolio
  rolls up through `styl/fm/+/#` rather than through 48 point-to-point integrations.
  The literal `sensor/` segment is retained — it is what keeps room telemetry
  disambiguated from the consumable, asset, occupancy, alarm and work-order siblings
  under the same wildcard.
- **A three-level digital twin model**, Ditto-compatible: `school:facility:{schoolId}`,
  `school:room:{roomId}`, `school:device:{sensorId}`. Hierarchy lives in `attributes`,
  live values in `features`. The portfolio is a query over facility things and the
  campus twin is a query over room things — Build Brief §5.1's *"three zoom levels, one
  data model"*, made literal.
- **The telemetry history shape**, InfluxDB line-protocol compatible, with `school`,
  `building` and `room` as tags so a cluster-wide aggregate is a `GROUP BY` rather than
  a join. `lighting_power` carries `watts`, `lux` and `expected_lux` together, because
  a burnt lamp is three signals agreeing and not one reading being low.
- **Threshold definitions with clear bands**, per sensor type, sourced rather than
  invented. Ammonia sits at 25 ppm long-term and 35 ppm short-term, following the ACGIH
  values that Singapore's WSH permissible exposure levels are built on.
- **`qa/topic-contract.mjs`**, which fails the build if any generated device topic does
  not match the contract, or if the `styl/fm/+/#` wildcard fails to reach every one of
  them. The ordering rule is the commercial argument; a checked property beats a stated
  intention.

Deliberately **not** in this change: any UI, any simulated reading, any campus floor
plan, any school roster data, any alarm or work-order logic, and any connection to
Solace, ThingsBoard or ClickHouse. This change defines names and shapes. Later changes
put values in them.

## Capabilities

### New Capabilities

- `sensor-taxonomy`: the 8 domains and 12 pilot sensor types, each with unit, precision,
  domain, enabled decision and threshold basis; the rule that a sensor is classified by
  the decision it enables; the no-cameras constraint.
- `topic-contract`: the canonical topic hierarchy, the school-and-building-before-type
  ordering rule, the sibling patterns for occupancy, consumables, assets, alarms and
  work orders, identifier grammar, and the wildcard rollup guarantee.
- `digital-twin-model`: the three thing types, the attributes/features split, the
  hierarchy encoding, and the rule that a twin's staleness is a property of the twin
  rather than of the view reading it.
- `telemetry-history`: measurement names, tag sets, field sets, retention window,
  interval semantics, and the requirement that a missing point is representable as
  missing rather than as zero.

### Modified Capabilities

None. `openspec/specs/` is empty; this is the first change.

## Impact

**Code.** New: `src/data/taxonomy.js` (domains, sensor types, topic builders),
`src/data/thresholds.js`, `src/data/twin.js`. New `test/taxonomy.test.js` and
`qa/topic-contract.mjs`. No `src/ui/`, no `src/sim/`, no `src/state/` — deliberately.

**Dependencies.** None added.

**Shared platform.** None. Nothing connects. The topic strings and twin shapes are
designed to be Solace- and Ditto-compatible so that a later integration is a transport
change rather than a remodel, but no integration happens here.

**Checkpoint 1.** This change is the CP1 material. Its specs are what gets ratified, and
the two open questions below are what CP1 must answer.

**Downstream.** Blocks `szs-school-roster`, `szs-telemetry-simulation` and everything
after them. Nothing else can start until the names are settled, which is the point.

## What the buyer would conclude

Nothing, directly — they will never see this change. But they will see its consequence
twice in the pitch: when a room drill-down prints its own topic string on screen and the
school and building are visibly named before the sensor type, and when a second campus
is provisioned live from a JSON file with no code written. Both moments are only
possible if this change is right.

## Decisions taken, 16-Sep-2026

1. **The topic root is `styl/fm/`**, exactly as Build Brief §4.3 specifies. No
   estate-reserved prefix is substituted. The taxonomy goes to Trương at CP1 as ratified
   rather than proposed.
2. **`schoolId` follows the identifier grammar defined in this change**, not Atlantic's
   ThingsBoard tenancy grammar. Should tenancy later impose one, it is translated at that
   boundary — a topic and a history series are keyed on `schoolId`, and renaming it
   afterwards is a migration rather than an edit.
3. **Ammonia thresholds are Singapore statute.** WSH (General Provisions) Regulations,
   First Schedule: PEL(TWA) 25 ppm, PEL(STEL) 35 ppm. This matters to the pitch, not only
   to the spec — the scenario's 38.4 ppm exceeds the statutory short-term limit, so the
   copy states a legal exceedance rather than a comfort judgement, and the figure survives
   being challenged in the room.

## Open questions

1. **Does the pilot campus registry instantiate all 12 sensor types, or the 6 that carry
   the demo scenarios?** The taxonomy defines 12 regardless — that is the product. The
   question is only how many the pilot registry populates, which affects the credibility
   of its stated device count. A default is chosen in `tasks.md` and stated rather than
   assumed.
