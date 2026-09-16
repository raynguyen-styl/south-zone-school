# Checkpoint 1 — Sensor taxonomy, topic contract and twin model

**South Zone Schools · WI-037 / ENG-020**  
Generated from `src/data/taxonomy.js` and `src/data/thresholds.js`.
Do not edit by hand — run `npm run docs:cp1`.

---

## The rule the whole platform rests on

> **Build one platform, not one dashboard per school.**  
> The taxonomy is the product; a school is configuration.

Everything below is built once and instantiated per campus. Only the floor plan and
the device registry change between schools. That is Definition of Done criterion 2,
and it is a property of the naming rather than of anything downstream.

## The 8 operational domains

Grouped by the **decision each enables**, not by wiring, protocol or vendor. The
campus twin colours one floor plan by domain — one plan, eight lenses — and a lens
built from wiring groups would mean nothing to an estates manager.

| # | Domain | The question it answers | Sensor types |
| :-: | --- | --- | :-: |
| 1 | **Lighting & Energy** | Where is energy being wasted, and which fitting has failed? | 2 |
| 2 | **Washroom & Hygiene** | Which toilet block needs attention right now? | 3 |
| 3 | **Air Quality & Comfort** | Is this room fit to teach in, right now? | 2 |
| 4 | **Occupancy & Space** | Is this room being used the way the timetable says it is? | 1 |
| 5 | **Water & Plumbing** | Is water escaping anywhere on this campus? | 1 |
| 6 | **Security & Access** | Is anything open after hours that should be closed? | 1 |
| 7 | **Waste & Housekeeping** | Which bins actually need collecting today? | 1 |
| 8 | **Asset & Building Health** | Which asset is about to fail, and where? | 1 |

## The 12 pilot sensor types

`Interval` is the **real** reporting interval of the proposed hardware. The demo
clock runs faster than real time and says so on screen; offering an interval the
delivered system cannot achieve would set an expectation we then miss.

`Stale after` is counted in **missed reports, never elapsed time** — anything that
moves the clock makes an elapsed-time rule unreliable, and the demo clock moves.

| # | Sensor type | Domain | Measures | Unit | Interval | Stale after |
| :-: | --- | --- | --- | :-: | :-: | :-: |
| 1 | **Occupancy-linked light sensor** | Lighting & Energy | PIR/mmWave presence + ambient illuminance | lx | 5 min | 4 missed |
| 2 | **Circuit-level energy sensor** | Lighting & Energy | Non-invasive current clamp per DB way / AC unit | W | 1 min | 4 missed |
| 3 | **People-counting sensor** | Occupancy & Space | Thermal or mmWave doorway count | persons | 5 min | 4 missed |
| 4 | **Toilet cubicle occupancy sensor** | Washroom & Hygiene | Door contact + PIR per cubicle | — | 15 min | 3 missed |
| 5 | **Consumable level sensor** | Washroom & Hygiene | Fill level on soap, paper and sanitiser dispensers | % | 1 h | 2 missed |
| 6 | **Washroom air-quality sensor** | Washroom & Hygiene | VOC index and ammonia (NH₃) concentration | ppm | 10 min | 3 missed |
| 7 | **Classroom CO₂ sensor** | Air Quality & Comfort | NDIR carbon dioxide concentration | ppm | 10 min | 3 missed |
| 8 | **Temperature & humidity sensor** | Air Quality & Comfort | Ambient temperature and relative humidity | °C | 10 min | 3 missed |
| 9 | **Water leak / flow sensor** | Water & Plumbing | Flow rate at pipe risers and rooftop tanks | L/min | 1 min | 4 missed |
| 10 | **Door / window contact sensor** | Security & Access | Magnetic contact on labs, stores and perimeter | — | 1 h | 2 missed |
| 11 | **Bin fill-level sensor** | Waste & Housekeeping | Ultrasonic level on high-traffic waste bins | % | 1 h | 2 missed |
| 12 | **Asset vibration & run-hour sensor** | Asset & Building Health | Vibration velocity (RMS) and cumulative run-hours | mm/s | 15 min | 3 missed |

### The decision each one enables

- **Occupancy-linked light sensor** — Auto-off in unoccupied corridors, stores and toilets; detection of burnt lamps when the circuit is scheduled ON.
- **Circuit-level energy sensor** — Identify and rank electrical wastage across circuits and campuses.
- **People-counting sensor** — Compare real room utilisation against the timetable without compromising student privacy.
- **Toilet cubicle occupancy sensor** — Live engaged/vacant state; queue visibility during recess.
- **Consumable level sensor** — Dynamic refill dispatch based on actual depletion, eliminating fixed walk rounds.
- **Washroom air-quality sensor** — Objective, demand-driven cleaning trigger before odour complaints occur.
- **Classroom CO₂ sensor** — Verification of room ventilation adequacy before lessons commence.
- **Temperature & humidity sensor** — Comfort maintenance, mould risk prevention and AC fault detection.
- **Water leak / flow sensor** — Immediate alarm on abnormal continuous flow or off-hours pipe bursts.
- **Door / window contact sensor** — Security monitoring after hours; held-open alarms on specialised labs.
- **Bin fill-level sensor** — Waste collection routed by actual fill level rather than a rigid schedule.
- **Asset vibration & run-hour sensor** — Predictive maintenance on pumps and motors prior to catastrophic failure.

> **Privacy.** Doorway thermal/mmWave count. No camera, no image, no recording. These are schools; this is a constraint, not a
> tradeoff. `qa/no-camera-types.mjs` fails the build if an imaging type ever appears.

## The topic contract

```
styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}
```

**A topic names its school and building before it names its sensor type.**

That ordering is the commercial argument. It lets the portfolio consume the whole
cluster through one subscription — `styl/fm/+/#` — instead of one integration
per campus, so onboarding the 49th school changes no subscription, no rule and no
code. A type-first hierarchy cannot do this, and it is the shape every estate that
ended up with one dashboard per site adopted first.

### The six patterns

| Pattern | Topic |
| --- | --- |
| Room telemetry | `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}` |
| Room occupancy | `styl/fm/{schoolId}/{buildingId}/{roomId}/occupancy` |
| Consumable dispenser | `styl/fm/{schoolId}/consumable/{deviceId}` |
| Asset health | `styl/fm/{schoolId}/asset/{assetId}/telemetry` |
| Alarms (rule engine) | `styl/fm/{schoolId}/alarm` |
| Work orders (dispatch) | `styl/fm/{schoolId}/workorder` |

The literal `sensor/` segment is not decoration: it is what stops room telemetry
colliding with room occupancy under the rollup wildcard.

Alarms and work orders are **separate topics** because they are separate things.
An alarm is a threshold crossing for the rule engine; a work order is an assignable
human task with a trade, a parts list and a due time. DoD 4 says they are never
conflated — two subscribers with two different jobs is what that means at the
transport layer.

## The digital twin model

Three thing types, one data model, three zoom levels (Build Brief §5.1):

```
  school:facility:{schoolId}   →  portfolio view is a query over these
  school:room:{roomId}         →  campus twin is a query over these
  school:device:{sensorId}     →  room drill-down is a query over these
```

Ditto-shaped: `attributes` holds durable structure and identity, `features` holds
what telemetry changes. A later migration onto Atlantic's twin layer is then a
transport change rather than a remodel.

Roll-up is defined once: a room is the worst of its devices, a facility the worst of
its rooms. **Staleness is carried separately from status**, so a campus cannot render
all-clear while one of its sensors is silent.

## Thresholds, and where every figure comes from

Every threshold carries a **basis**. A figure nobody can source is a figure that gets
challenged, and one challenged figure puts every other number on the screen in doubt.

| Metric | Warn | Alarm | Clear | Authority | Basis |
| --- | :-: | :-: | :-: | :-: | --- |
| `consumable-level:level_pct` | 25 | 10 | 40 | operational | Operational rule. 25 per cent is roughly one school day of consumption at a high-traffic block, which is the lead time a refill round needs to be routed rather than scrambled. |
| `washroom-air:nh3_ppm` | 25 | 35 | 20 | statute | Workplace Safety and Health (General Provisions) Regulations, First Schedule: permissible exposure level 25 ppm long-term (TWA) and 35 ppm short-term (STEL). A reading above 35 ppm is a statutory exceedance, not a comfort judgement. |
| `washroom-air:voc_mgm3` | 2 | 3 | 1.5 | operational | Operational rule. No statutory limit applies to mixed VOC in a washroom, so this band exists to corroborate the ammonia signal and trigger inspection, never to assert an exposure breach on its own. |
| `classroom-co2:co2_ppm` | 1000 | 1500 | 850 | standard | SS 554 code of practice for indoor air quality in air-conditioned buildings treats 1,000 ppm CO₂ as the ventilation-adequacy threshold. 1,500 ppm is where Build Brief §5.3's question — is this room fit to teach in — answers no. |
| `temp-humidity:temp_c` | 30 | 32 | 29 | operational | Operational rule for naturally-ventilated Singapore classrooms. Above 32 °C an AC fault or a ventilation failure is the likeliest explanation, which makes this a maintenance signal rather than a weather report. |
| `temp-humidity:rh_pct` | 70 | 80 | 65 | operational | Operational rule. Sustained relative humidity above 70 per cent is the mould-risk threshold used in tropical building maintenance; 80 per cent is where visible growth on porous surfaces becomes likely within a term. |
| `water-flow:flow_lpm` | 2 | 5 | 0.2 | operational | Operational rule from Build Brief §4.2 #9. Bands taken from a normal cistern refill (about 2 L/min) and a failed dual-flush valve (about 5 L/min). It is the DURATION outside scheduled occupancy that makes this a leak rather than a flush — see SUSTAIN_MS below. |
| `bin-level:level_pct` | 75 | 90 | 60 | operational | Operational rule. 75 per cent is the fill at which a bin is worth routing into a collection round; 90 per cent is where overflow before the next round becomes likely. |
| `asset-vibration:vib_mms` | 4.5 | 7.1 | 3.5 | standard | ISO 10816-3 vibration severity, Group 2 medium machines (15–300 kW) on flexible support: Zone B/C boundary 4.5 mm/s RMS, Zone C/D boundary 7.1 mm/s RMS. Zone D is "vibration of sufficient severity to cause damage". |

### The lighting rule is not a threshold

A burnt lamp is **three signals agreeing**: the schedule says the circuit should be
on, the circuit draws nothing, and the lux sensor reads dark. Any one alone has an
innocent explanation — someone flipped a switch, the sensor is dirty, it is daytime —
and alerting on one would train the caretaker to ignore the system.

| Schedule | Light | Draw | Classification | What the technician packs |
| --- | --- | --- | --- | --- |
| OFF | dark | — | `NORMAL` | nothing — darkness at night is correct |
| ON | lit | normal | `NORMAL` | nothing |
| ON | dark | none | `LAMP_FAULT` | a replacement tube |
| ON | dark | normal | `LUMINAIRE_FAULT` | a driver — and look at the sensor |

## Decisions ratified, 16-Sep-2026

1. **Topic root is `styl/fm/`**, exactly as Build Brief §4.3 specifies. No
   estate-reserved prefix substituted.
2. **`schoolId` follows the identifier grammar defined here**, not a ThingsBoard
   tenancy grammar. Should tenancy later impose one, it is translated at that
   boundary — a topic and a history series are keyed on `schoolId`, so renaming it
   afterwards is a migration rather than an edit.
3. **Ammonia thresholds are Singapore statute**: WSH (General Provisions)
   Regulations, First Schedule — PEL(TWA) 25 ppm, PEL(STEL) 35 ppm. The demo
   scenario's 38.4 ppm exceeds the short-term limit, so the copy states a legal
   exceedance rather than a comfort judgement.

## Still open

- **Does the pilot registry instantiate all 12 sensor types, or the 6 that carry the
  demo scenarios?** The taxonomy defines 12 regardless — that is the product. The
  question is only how many the pilot campus populates, which affects the credibility
  of its stated device count.

## For Trương — Atlantic reuse

| Atlantic component | Role here | Needed for the pitch? |
| --- | --- | :-: |
| Solace Event Mesh | Transport for the six patterns above | architecture only |
| ThingsBoard CE | Device registry, rule engine, alarms | architecture only |
| Command Central | Digital twin rendering | **library unavailable — 2D SVG instead** |
| ClickHouse + History | Time-series and savings analytics | architecture only |

The demo is self-contained and runs in simulation with no broker, database or login.
That is deliberate: a demo that depends on a reachable platform is a demo that can
fail in front of the buyer.

