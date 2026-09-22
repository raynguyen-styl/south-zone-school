# Gap analysis — the build against the Build Brief

Checked 22-Sep-2026, against the Build Brief and against the two reference
implementations named in `context.md`: TreeTilt (`tree-digital-twin`) for the estate map,
and MPA out-of-band (`mpa-oob-monitoring-demo`) for the floor map and device management.

Verified by reading the code, not the specs: `npm run verify` (12 gates, 377 tests),
`npm run smoke` (227 browser checks) and direct inspection of both reference repositories.

---

## 1 · Correct — built, and matching the brief

| Brief item | Where it lives | Evidence it holds |
| --- | --- | --- |
| Eight sensor domains, grouped by the decision they enable | `src/data/taxonomy.js` | All eight present; all eight have devices at the pilot |
| Twelve pilot sensor types | `src/data/taxonomy.js` | Exactly twelve, names matching the brief's table |
| No cameras; people counting is doorway thermal or mmWave | taxonomy + `qa/no-camera-types.mjs` | The gate reads the data rather than grepping the prose |
| All six topic contracts, school and building before type | `src/data/taxonomy.js` | 1,060 generated topics, every one reached by `styl/fm/+/#` |
| Three zoom levels, one data model | `src/data/twin.js` | Device, room and facility things; roll-up, never recomputation |
| A work order is not an alarm | `src/state/alarms.js`, `src/state/workOrders.js` | `qa/no-conflation.mjs` runs a simulated day to prove it |
| A silent sensor is never a flat zero | `src/data/twin.js` | Counted in missed reports; no value, no unit, no sparkline |
| Second-school onboarding with zero new code | onboarding + `qa/no-campus-literals.mjs` | Measured 0.1 s, 43 of 43 topics reached, integrations added: none |
| Both themes, WCAG AA, severity stated as a word | `src/theme/tokens.css` | 290 pairings audited in both themes, lowest 3.54:1 |
| Washroom cluster, energy overlay, replay | three modules under `src/ui/` | Three of the twin's six elements, complete |
| Housekeeping and consumables view | `src/ui/housekeeping.js` | Dispensers and bins ranked, routed into a round |
| Analysis and savings view | `src/ui/savings.js` | Rate field ships empty; the arithmetic uses the buyer's own number |
| Thresholds anchored to published standards | `src/data/thresholds.js` | ACGIH ammonia, SS 531 illuminance, ISO 10816-3 vibration |

---

## 2 · Half — present, but not answering the brief's question

| Brief item | What exists today | What is missing |
| --- | --- | --- |
| **"The campus in plan — buildings and blocks coloured by the worst open condition inside them"** | The authored site draws every block of the pilot | Blocks are plain outlines. Only the selected floor's rooms carry colour. This is the twin's **first** element and the one not done. |
| **"Rooms by state — tinted by occupancy against timetable and by CO₂"** | Timetable data exists; booked-versus-occupied appears on the device row and in Savings | The plan has severity and energy overlays only. A stuffy, over-timetabled room does **not** "stand out without a click". |
| **"Portfolio ranked by open work orders and today's energy trend"** | Ranked by condition severity, then staleness, then warning count | Neither open work orders nor an energy trend appears on a portfolio row. Defensible — Definition of Done says the ranking must match a manual walk-through, and a walk finds conditions rather than tickets — but the brief says "open work orders" twice, so this should be a recorded decision rather than a drift. |
| **Question 2: "Is this room fit to teach in, right now?"** | CO₂ is readable per room; the Air Quality domain filter works | No screen asks the question. You must already know which room to click. |
| **Question 4: "Which asset is about to fail, and where?"** | Vibration thresholds exist, plant rooms are instrumented, conditions are raised | No ranked asset-health view across the estate. One asset device at the pilot. |
| **"Second school onboarding: register devices and a floor plan"** | Registers a campus and generates the whole estate from its identifier | The form takes no floor plan. Stronger for the demonstration, weaker against the brief's literal wording. |
| **Replay** | Twenty-four reports held in browser memory, and the screen says so | The brief asks for any day at any school from ClickHouse. An honest gap, disclosed on screen. |
| **The alert band** | A conditions control fixed in the header, plus a drawer | The brief asks for it "fixed in the frame whatever else is on screen", which the header satisfies. Note the repo quotes it as a "persistent alert band", wording that does not appear in the brief. |

---

## 3 · Not built, deliberately

| Brief item | Status |
| --- | --- |
| Solace Event Mesh, ThingsBoard CE, ClickHouse + History, Command Central | None present. The prototype is simulation-first and offline by construction. Correct for pre-award — but this is the entire delivery architecture, so the room must not leave believing it is built. |
| The Three.js twin framework | The twin is SVG. The brief allows "floor plan **or** 3D massing". See §5: the reference does not use Three.js either. |
| Per-school ThingsBoard tenant, rule engine, escalation | Thresholds and work orders are simulated in the browser. A work order carries trade, priority, parts, assignee, due time and overdue state, but there is no escalation chain. |

---

## 4 · Needs adjusting regardless of the brief

| Issue | Why it matters |
| --- | --- |
| `ONBOARDING_CAMPUS_ID` names a campus already under contract | Following the old comment would have the onboarding demonstration refused as a duplicate, at the climax of the pitch. The comment and the run of show are corrected; the constant still points at a school inside the forty-eight. |
| Brief citations do not resolve | The repo cites §15, §18 and §19; the brief document runs to thirteen pages. Probably slide numbers against page numbers, but a reviewer cannot check a citation, which is the whole purpose of the citation rule in `CLAUDE.md`. |
| The Build Brief sits in the working directory | `brief.md` and the longer conversion are both in the repo folder. Git ignores them, but the working agreement says they must not be copied in at all. |

---

## 5 · The estate map against TreeTilt

Context.md: *"Reference how it's done on TreeTilt, but replace the tree icons with the school crests."*

| Dimension | TreeTilt | This build | Verdict |
| --- | --- | --- | --- |
| Perspective | **Flat, top-down.** No tilt. `three.js` is a declared dependency that **nothing imports** — dead code, replaced by a 2D canvas compass | Oblique tilted extrusion of the planning areas | This build goes further than the reference. There was no 3D there to copy. |
| Geography | MapLibre GL with CARTO raster tiles, fetched live from a CDN on every pan | Bundled URA planning-area polygons, drawn in SVG, offline | Correct divergence. Theirs goes blank on a bad network and discloses the viewport to a third party. |
| Marker | Canvas sprite per appearance key: status colour, owner shape, node-count badge | School crest on a white plate on a stem | The crest swap is done as asked. |
| **Status on the marker** | **Yes.** Four statuses, colour *and* shape, with missing-data outranking over-threshold | **None, by design** | **The one open decision.** Severity was kept off this screen so the portfolio stays the only ranking of the estate. The reference carries it. |
| Overlap | Supercluster clustering into donut rings showing the status mix, one badge per status | Discs lift their stems; crests become dots when zoomed out | A different answer to the same problem. This build keeps true positions; theirs aggregates. |
| Legend | Yes, bottom-left, with live counts per status | None | A gap, though a smaller one while no status is shown. |
| Click | Opens a floating draggable window over the live map; the camera does not move | Navigates to the Campus Twin rail | Theirs is better for comparing two sites side by side. |
| Tokens | Status colours are hex literals duplicated outside the token file | Every value from tokens, gate-enforced | This build is stricter. Do not copy theirs. |
| Disclosure | None on the map; silently substitutes mock data when the API fails | Attribution and provenance on screen, gate-enforced | This build is stricter. Do not copy theirs. |

---

## 6 · The campus twin against MPA out-of-band

Context.md: *"a scaled down version with a floor map and device management."*

| Dimension | MPA | This build | Verdict |
| --- | --- | --- | --- |
| Floor plan technology | Canvas 2D, fit-to-bounds, no pan or zoom | SVG, per-floor window, no pan or zoom | Equivalent. SVG suits the theming and hit-testing here. |
| Plan basis | The buyer's own dimensioned drawing, in millimetres, with the single unmeasured dimension labelled "(assumed)" on screen | Real OpenStreetMap footprint, synthetic interior, both stated on screen | The same honesty discipline. |
| Room and marker encoding | Shape for kind, treatment for severity (ring, halo, dash), colour on top | Room fill, corner wedge or pennant, and the severity word | Parity. |
| Label collision | Single-link clustering plus an eight-candidate placement search, collapsing to "N points" | Hide-on-collision, largest rooms keep their names | Theirs is better. |
| Sections | Room · Boards · **Sensors** · **Events** · **System** · **Analysis** | Estate · Portfolio · Campus Twin · Housekeeping · Savings · Dispatch | |
| **Device management** | A **Sensors** section: every sensor, behind a Table and Trends toggle, one row per sensor; selecting a row highlights it on the plan | Devices appear **only** inside one selected room's panel | **Not started. The largest gap against context.md.** |
| Event log | An **Events** section: what changed and when it was known | None | Missing |
| Thresholds, exports, recipients | An **Analysis** section holding all three | Thresholds are data and not editable; no export | Missing |
| Monitoring-system health | A **System** section: the monitoring system's own state and its independence from the site | None | Missing |
| Drill-down | Click an electrical marker, get a modal with the single-line diagram or the DIN rail | Click a room, get the room panel with its devices | Parity, at a different altitude. |

---

## 7 · What to do about it

**Three things, in this order.**

1. **A Sensors list reachable from the twin.** Every device at a campus, as a table and as
   trend cards, with selection highlighting the room on the plan. This is the biggest gap
   against context.md and it is the screen an evaluator asks for when they want to know
   whether the platform really knows its estate.
2. **Colour the blocks by their worst open condition.** The site layer already draws every
   block; it just carries no state. This is the twin's first element in the brief.
3. **Decide the two open questions and record them.** Whether the crest pins carry status,
   and whether the portfolio ranks by conditions or by open work orders. Either answer is
   defensible. Neither should stay accidental.

**Below the line, if there is time.** An occupancy-versus-timetable overlay on the plan,
which answers the brief's second question and makes a stuffy over-timetabled room visible
without a click. An event log. A ranked asset-health view.
