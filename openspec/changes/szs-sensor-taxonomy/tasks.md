# Tasks — Sensor taxonomy, topic contract and twin model

Ordered so each group leaves the repository checkable. Nothing here renders anything; the
verification is tests and grep gates, not screenshots.

Nothing depends on an answer we do not have, except where marked **BLOCKED**.

## 1. Repository scaffold

- [x] 1.1 `package.json` — `type: module`, Vite as the only devDependency beyond
      `@playwright/test`. No runtime dependencies. Scripts: `dev`, `build`, `preview`,
      `test`, `verify`, `qa`.
- [x] 1.2 `.gitignore`, `.dockerignore`, `.gitattributes`. `.gitignore` carries entries
      to catch an accidental copy of the Build Brief `.pptx` or the meeting notes.
- [x] 1.3 `README.md` — what this is, that it is a pre-award prototype, that every
      reading is simulated, and how to run it.
- [x] 1.4 `git init`, first commit. The repository is currently not under version
      control at all, which is the single largest risk on a five-day build.

## 2. The taxonomy

- [x] 2.1 `src/data/taxonomy.js` — `DOMAINS`, eight frozen entries, each with id, label
      and the operational question it answers.
- [x] 2.2 `SENSOR_TYPES`, twelve frozen entries, each with: id, domain, measured
      parameter, unit, decimal places, expected reporting interval, enabled decision, and
      whether it is continuous, discrete or cumulative.
- [x] 2.3 Assert at module construction that every type names a valid domain and that
      every domain has at least one type. Throw on lookup of an unknown type — a silently
      absent type renders as a blank tile that looks like a healthy quiet one.
- [x] 2.4 No camera, image or video type exists. A grep gate in §6 enforces it rather
      than trusting review.

## 3. The topic contract

- [x] 3.1 `topicFor({ schoolId, buildingId, roomId, type })` and the five sibling
      builders: `occupancyTopicFor`, `consumableTopicFor`, `assetTopicFor`,
      `alarmTopicFor`, `workOrderTopicFor`.
- [x] 3.2 `parseTopic(topic)` returning the pattern name and its parts, or null.
- [x] 3.3 Identifier validation: lowercase, hyphen-separated, no separator, no
      whitespace. Construction throws on a violation rather than emitting a topic with an
      extra level.
- [x] 3.4 Unit tests: round trip for all six patterns; a type-first ordering is
      rejected; an identifier containing `/` throws; `.../{roomId}/sensor/{type}` and
      `.../{roomId}/occupancy` are distinguishable under `styl/fm/+/#`; no generated
      topic matches two patterns.

## 4. Thresholds

- [x] 4.1 `src/data/thresholds.js` — `thresholdsFor(typeId, context)` returning
      `{ warn, alarm, clear, basis }`.
- [x] 4.2 Every entry carries a non-empty `basis`. Validation fails the module on an
      empty one.
- [x] 4.3 Ammonia: 25 ppm long-term, 35 ppm short-term. `basis` cites **WSH (General
      Provisions) Regulations, First Schedule — PEL(TWA) 25 ppm, PEL(STEL) 35 ppm**.
      Singapore statute, so the scenario copy can say "above the statutory short-term
      permissible exposure level" rather than "exceeded comfort threshold".
- [x] 4.4 Lighting: the three-signal rule. `expected_lux` from schedule, `watts` from
      circuit, `lux` measured. Distinguish burnt lamp from switched-off circuit — the
      parts a technician packs differ.
- [x] 4.5 Clear band strictly inside the alarm level for every continuous type.
- [x] 4.6 Unit tests: every type has thresholds; every basis is non-empty; every clear
      band sits inside its alarm level; a value oscillating at the limit does not reach
      the clear level.

## 5. The twin model

- [x] 5.1 `src/data/twin.js` — `facilityThing()`, `roomThing()`, `deviceThing()`.
      Attributes hold hierarchy and identity; features hold changing values.
- [x] 5.2 `reportingStateOf(device)` — `REPORTING` or `STALE`, derived from consecutive
      **missed expected reports**, never from elapsed wall-clock time.
- [x] 5.3 Roll-up: room status is the worst of its devices, facility status the worst of
      its rooms. Defined once, consumed everywhere.
- [x] 5.4 A registry entry the twin model cannot build throws at construction.
- [x] 5.5 Unit tests: worst-condition roll-up; a stale device propagates to room and
      facility; a demo clock multiplier does not change the missed-report count required
      to go stale; a genuine zero and an absent reading are distinguishable; device count
      is derived rather than literal.

## 6. Verification

Concrete counts, so a green run means something specific.

- [x] 6.1 `qa/topic-contract.mjs` — enumerates every topic the system can generate,
      asserts each matches exactly one of the six patterns, asserts `styl/fm/+/#` reaches
      all telemetry topics, and asserts school and building precede type in all of them.
      **Wired into `npm run verify`, not only `npm run qa`** — this rule is the
      commercial argument and must not be checkable only on demand.
- [x] 6.2 Grep gate: no topic-shaped string literal outside `src/data/`.
- [x] 6.3 Grep gate: no `camera`, `cctv`, `image` or `video` sensor type anywhere in the
      taxonomy.
- [x] 6.4 `npm run lint:undef` wired and passing.
- [x] 6.5 `node --test` green: **at least 24 assertions** across §3.4, §4.6 and §5.5.
- [x] 6.6 `openspec validate --strict` passes for this change.

## 7. Checkpoint 1 material (17-Sep-2026)

- [x] 7.1 One-page summary of the eight domains and twelve types for Vincent and Trương —
      generated from `taxonomy.js` rather than transcribed, so the page cannot drift from
      the code.
- [x] 7.2 The topic hierarchy diagram with the ordering rule stated as a rule and the
      wildcard rollup shown.
- [x] 7.3 ~~The three open questions from `proposal.md`, written as questions to be
      answered in the meeting.~~ **Superseded:** all three were resolved on 16-Sep before
      this task ran. The sheet carries a *"Decisions ratified"* section instead, plus the
      one question still open (pilot registry: 6 types or 12) and an Atlantic reuse table
      for Trương. Recorded rather than silently re-scoped.

---

## Resolved, 16-Sep-2026

Recorded here rather than deleted, so that a later reader knows these were decided rather
than defaulted.

- **RESOLVED 3.1 — the topic root is `styl/fm/`.** Taken exactly as the Build Brief §4.3
  specifies, with no estate-reserved prefix substituted. This taxonomy is presented to
  Trương at CP1 as ratified rather than proposed.
- **RESOLVED 3.3 — `schoolId` follows the identifier grammar defined here**, not a
  ThingsBoard tenancy grammar. If Atlantic's tenancy model later imposes one, it is
  translated at that boundary rather than propagated back through every topic and history
  series.
- **RESOLVED 4.3 — the ammonia figures are Singapore statute, not a foreign guideline.**
  Confirmed by the project owner against the **Workplace Safety and Health (General
  Provisions) Regulations, First Schedule**: PEL long-term (TWA) 25 ppm, PEL short-term
  (STEL) 35 ppm. The scenario value of 38.4 ppm therefore exceeds the short-term
  permissible exposure level, which is a statutory statement rather than a comfort
  judgement. `basis` strings cite the First Schedule.

## Decided, and stated rather than assumed

- **Pilot registry populates 6 of the 12 sensor types** — the ones the demo scenarios
  exercise (occupancy-linked light, circuit energy, washroom air quality, water leak,
  door contact, consumable level). The taxonomy defines all twelve regardless: the
  taxonomy is the product, and a six-type taxonomy is a smaller product. If the "devices
  reporting" figure on the pilot campus needs to reach its stated count, it is made up of
  those six types at realistic per-room multiplicities, not by inventing types.

## Not in this change

Any UI. Any simulated reading. Any campus floor plan. Any school roster data. Alarm or
work-order logic. Any connection to Solace, ThingsBoard or ClickHouse. Each is named in
`proposal.md` with why.
