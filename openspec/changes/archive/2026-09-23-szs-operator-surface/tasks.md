# Tasks — szs-operator-surface

## 1. Tokens and shared pieces

- [x] 1.1 Five trade colours in `src/theme/tokens.css`, dark and light, with one `--trade-ink`
      that reaches AA on every one of them.
- [x] 1.2 Trade colour resolved by `data-trade` in the stylesheet rather than by a token name
      in a view — **better than the plan**, which had views calling a `tradeColourToken()`
      helper. No view names a colour at all this way, which is what the rule actually asks
      for.
- [x] 1.3 A declared `capacity` on each caretaker in `src/data/caretakers.js`, and
      `qa/roster-validity.mjs`'s closed field list widened with the reason it is allowed in.
- [x] 1.4 A `glyph` on each of the twelve sensor types in `src/data/taxonomy.js`.
- [x] 1.5 The monogram reuses `monogram()` from `src/data/crests.js` — **no new module**,
      because the initials-from-a-name problem was already solved there.

## 2. The frame

- [x] 2.1 `src/ui/sidebar.js` rebuilt as the rail: identity, four areas with badges, and a
      foot holding the data source, the control board and the theme.
- [x] 2.2 `src/ui/navbar.js` stripped to the open counts, the source chip and the Sources
      control. Scope line, `Source` heading, `· showing` suffix, mode descriptions and the
      separate mode chip all removed.
- [x] 2.3 `scopeLine()` deleted from `src/main.js`.
- [x] 2.4 `sourceStatement()` in `src/data/sources.js`, keyed by mode exactly as the long
      sentences are, so this module compares no mode against a literal.
- [x] 2.5 The Sources panel, composed from `SOURCE_CREDITS` — which is itself built from the
      three attribution constants, so the wording cannot fork.
- [x] 2.6 The standing credit line removed from the estate; the package provenance stays
      inline at the school and room altitudes.
- [x] 2.7 Restyled in `src/styles/` with no literal; `--rail-w` re-measured from the widest
      control the foot now carries.
- [x] 2.8 **Not planned, found by the walk:** a data source that does not answer now explains
      itself without interaction, and the explanation survives the repaint that used to
      discard it half a second later.

## 3. The map

- [x] 3.1 School masses pickable in `src/scene/estateScene.js`, with a collider sized to what
      a reader thinks they are pointing at rather than to the 1.4-unit stem.
- [x] 3.2 **Reset view** in the stage corner, at every altitude, selection unchanged.
- [x] 3.3 `src/scene/tag.js` — the inspect control, added to the marker, the section tag, the
      room tag and the device tag by wrapping rather than nesting, so every selector already
      written against those labels still matches.
- [x] 3.4 The gestures split in `src/ui/views/twin.js`; `inspect` added to the address, so a
      detail opened in the scene and one opened from a list are one state.
- [x] 3.5 "Rooms needing attention" replaced by every room in the open section, worst first.
- [x] 3.6 The topic removed from the room panel's device rows.

## 4. The device detail card

- [x] 4.1 `src/ui/deviceDetail.js`: type, measure, room, reading-or-absence, the limit with
      its authority and published basis, interval, missed reports, reports remaining.
- [x] 4.2 The measured delivery figure, from an arrival clock the store is HANDED by
      `src/main.js` rather than reaching for — budgeted hops marked budget, never summed.
- [x] 4.3 The trend, from a bounded per-device history the store now keeps, stating its depth.
      `sparkline()` added to `src/ui/charts.js`; no charting dependency.
- [x] 4.4 The event log: both ledgers ordered together, each labelled, never merged.
- [x] 4.5 Silencing offered from the card where the platform is the publisher. An addition,
      not a move: the board keeps its silence scenario.
- [x] 4.6 The Integration disclosure, closed by default, carrying the topic and the payload
      shape.

## 5. The control board

- [x] 5.1 Switching to Live closes the board; the control that opens it carries the reason and
      the board stays reachable and inert.
- [x] 5.2 School (crest) → Section → Device, plus *or any* device of a chosen sensor type.
- [x] 5.3 The chosen device's scenarios as the working set; the rest on screen under a heading
      that says why they do not apply.
- [x] 5.4 The topic gone from the target note and the firing log; the room named instead.
- [x] 5.5 **Not planned:** the board now inherits the twin's selection, which the live spec
      already required and the flat picker had quietly dropped.

## 6. Operations

- [x] 6.1 The calendar rebuilt as a month grid with paging, trade-coloured and trade-worded,
      unpadded, keeping the move control and its refusal.
- [x] 6.2 The caretakers section, ordered by remaining capacity, with monogram, trade colour,
      trade word and a capacity bar.
- [x] 6.3 The issues section, worst severity first, each carrying the trade it dispatches to.
- [x] 6.4 `src/platform/ledgers/proposal.js` — eligible only, most remaining capacity,
      deterministic tie-break, load moving as the proposal is built, a job with nobody
      eligible left alone and the gap in the roster named.
- [x] 6.5 Auto-assign wired as propose-then-commit, per job overridable.
- [x] 6.6 `src/platform/ledgers/routes.js` — one stop per school, one round per trade, ordered
      by straight line from the roster's coordinates, and the screen says it is not a driving
      route.
- [x] 6.7 The parts manifest summed by part across each round's stops.

### What auto-assign found

Building it surfaced two defects that nothing else on the surface could have shown, because
nothing else asked the question:

- [x] 6.8 **A planned visit fell due at midnight.** `dueAt` was `startOfDay`, which is a date
      rather than an appointment — so every planned job in the estate was refused with a
      reason that was true of the deadline and absurd of the work. Visits now fall due at
      09:00, inside both the early and the day shift.
- [x] 6.9 **The shift test asked the wrong question, and the spec had always said so.**
      `mayAssign` refused anybody not on shift *at the instant a job is due*. A same-day job
      raised at 07:10 falls due at 15:10, and the caretaker who works 06:00–14:00 has seven
      hours in which to do it. `caretaker-roster`'s live requirement reads "is not on shift
      **within the job's due window**" and its scenario reads "whose shift does not overlap
      it" — so this is the code being brought into line with a spec that was already
      right, which is why it needs no delta. It now takes a window, and the refusal says
      which question it answered.

## 7. Devices and analysis

- [x] 7.1 The installed list grouped by sensor type, in the taxonomy's own order, each group
      carrying its glyph, its measure and its count — and a type with nothing installed says
      so in words rather than printing a zero.
- [x] 7.2 The health table names school, room and type instead of a topic.
- [x] 7.3 Every analysis chart divided by school, named, ordered by contribution.
- [x] 7.4 Avoidable draw coloured on the bars themselves, in its own hue rather than the alarm
      colour, with the word and the total in the document.

## 8. Verification

*A gate is an argument, not an assertion.*

- [x] 8.1 `qa/disclosure.mjs` extended to the compact clause in both sources — **11 phrases**,
      all of which must be in one built script. It immediately caught a real regression:
      tree-shaking had dropped the crest attribution when its last importer went.
- [x] 8.2 New `qa/attribution.mjs`: opens the Sources control at **3 altitudes** and asserts
      **4 named sources** at each, plus the generated interior labelled without interaction.
- [x] 8.3 New `qa/no-rendered-topics.mjs` — **a browser gate, not an extension of
      `no-topic-literals`**, which was the plan and was wrong: a static gate can see what a
      module BUILDS, never what it prints. **7 operator surfaces** plus the control board
      must print none, and the integration disclosure must still carry one that matches the
      contract.
- [x] 8.4 `qa/no-conflation.mjs` extended: presses auto-assign against a board holding both
      ledgers, checks that proposing writes nothing, accepts the whole proposal and proves
      no alarm moved — **4 new arguments**.
- [x] 8.5 `qa/wcag-contrast.mjs` extended to the trade palette: **326 pairings** and **70
      CIELAB separations**, so no trade colour can come to read as a severity.
- [x] 8.6 The board's firing check in `qa/smoke.mjs` now drives the *or any* control rather
      than hunting a flat list — **not `scenario-coverage`**, which is a platform gate and
      never touched the picker.
- [x] 8.7 `qa/smoke.mjs` updated in step with every removal. The attribution assertion opens
      the control instead of reading a caption; the theme control moved to the rail; two new
      assertions cover the gesture split and the way home. Nothing was dropped to make it
      pass.
- [x] 8.8 `npm run verify` — 18 gates, then 112 tests. Green.
- [x] 8.9 `npm run verify:served` — attribution, rendered topics, smoke, against the built
      bundle. Green.
- [ ] 8.10 **Rule 7**: `docker compose up`, both modes, every tile, the third school onboarded,
      both themes, walked by a person. **Not done here** — see below.

## 9. Documentation

- [x] 9.1 `CLAUDE.md`'s "Running it" section reconciled with what ships: four services, a
      profile, `cp env.example .env`. The note admitting the two halves described different
      repositories is gone because the disagreement is.
- [x] 9.2 Real `## Purpose` sections for all 24 live specs, replacing the `TBD - created by
      archiving change szs-twin-rebuild` placeholders.
- [x] 9.3 `CLAUDE.md`'s verification section updated for the served gates.

## Carried forward, again

Three requirements carried out of `szs-twin-rebuild` are carried past this change too. Each
needs a running store to verify and none is on the operator's surface. They stay out of
`openspec/specs/` until they are true.

| Capability | Requirement | Why not here |
| --- | --- | --- |
| `live-api` | A restarted API rebuilds its ledgers by replaying recorded events | Needs a ClickHouse round trip to prove; a unit test asserting it would be the grep-satisfiable gate the working agreement warns about |
| `clickhouse-history` | A question longer than the raw window is answered from aggregates that outlive it | Same, and it needs a seeded store older than the raw retention window |
| `device-management` | History depth beyond what one session holds | Depends on the two above |

Four carried requirements **were** built here — the trend card, the event log, the measured
delivery figure and silencing from the device list — because the device detail card is the
surface all four were specified against.

## Still open

- [ ] **Rule 7 has not been discharged.** Everything above was verified against `vite preview`
      and the Node gates. Nobody has run `docker compose up`, flipped both modes against a
      real API, fired every tile by hand, onboarded the third school on stage or walked the
      whole demonstration in both themes. A green build is not a working system, and this
      change should not be quoted as finished to anybody until somebody has done that walk.
