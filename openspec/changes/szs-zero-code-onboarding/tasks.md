# Tasks — onboarding, live

Ordered so the application stays bootable after every group. Group 1 is the only group that
touches the estate's plumbing; everything after it is additive.

**The measure of this change is how little of `src/` it adds to.** Any file under `src/`
that is neither new nor in group 1 has to be justified at task 6.6.

## 1. Two lists instead of one

- [x] 1.1 `CAMPUSES` stays frozen at the 48 under contract and keeps its meaning. A
      separate mutable list holds campuses onboarded in this session.
- [x] 1.2 `allCampuses()` returns both, in contract order then onboarding order, and
      becomes what walks the estate. `campusById` resolves from both.
- [x] 1.3 `onboardCampus(record)` appends and freezes; `onboardedCampuses()` reads;
      `resetOnboarded()` exists for tests and for nothing else.
- [x] 1.4 `COVERAGE` still derives from `CAMPUSES` and still says 48. **If this number
      moves, the change is wrong.**
- [x] 1.5 Every consumer that meant "the whole estate" switches from `CAMPUSES` to
      `allCampuses()` — the store's roll-up and ranking, and the engine's campus list in
      `main.js`. Every consumer that meant "the contract" stays on `CAMPUSES`.

## 2. Validating a record before anything is built

- [x] 2.1 `src/data/onboarding.js`: `slugFor(name)` produces the identifier grammar
      `taxonomy.js` enforces, and nothing else.
- [x] 2.2 `parseCampusDraft(fields)` returns either a campus record or a rejection naming
      ONE field and saying what is wrong with it, in words a presenter can read aloud.
- [x] 2.3 Rejects: an empty or unsluggable name, a reserved segment, a level outside the
      three, a cluster outside S1–S7, an empty street, a postal code that is not six
      digits, a coordinate that is not a number or is outside Singapore.
- [x] 2.4 Rejects a duplicate against BOTH lists, naming the campus that already exists.
- [x] 2.5 Coordinates are OPTIONAL and their absence is not a rejection.
- [x] 2.6 The module carries its own provenance and the OneMap sentence, so a view cannot
      forget them.

## 3. The estate accepts a campus mid-run

- [x] 3.1 `engine.onboard(campusId)` builds the registry, opens the campus's own telemetry
      stream and registers its device states. It does not tick.
- [x] 3.2 It throws on a campus the engine already holds, rather than replacing one.
- [x] 3.3 `store.onboard(record)` validates, adds to the roster, tells the engine,
      rederives, and returns the campus with the evidence the panel needs — generated
      counts, an example topic, the subscription check.
- [x] 3.4 **No device reading is invented for a campus that has not ticked.** It reports
      nothing until the next interval, which is DoD 3's shape, not a special case.

## 4. Making the subscription claim checkable

- [x] 4.1 `matchesRollup(topic)` in `taxonomy.js`: a real match against
      `ROLLUP_WILDCARD`, implemented as MQTT wildcards are actually defined rather than as
      a `startsWith`.
- [x] 4.2 A test that every topic pattern the taxonomy can build matches it, and that a
      topic outside `styl/fm` does not.

## 5. The form and the evidence

- [x] 5.1 `src/ui/onboarding.js` — a panel opened from the portfolio, with the six fields,
      labelled and associated, keyboard reachable, and no school named anywhere in it.
- [x] 5.2 Rejections appear against the field, as text, not only as a colour. DoD 5.
- [x] 5.3 On confirm: the evidence block — elapsed seconds, blocks/rooms/devices generated,
      the example topic, the subscription check as *matched of tested*, the synthetic-estate
      provenance, and the session-only sentence.
- [x] 5.4 The portfolio brings the new row into view and marks it as onboarded in this
      session. **Its rank is not touched.**
- [x] 5.5 A campus with no coordinates is listed as located-not-set and given NO marker.
- [x] 5.6 The elapsed measurement is taken in `main.js`, the only module that may read a
      clock.
- [x] 5.7 Both themes, tokens only, no new colour.

## 6. Verification

- [x] 6.1 Unit tests for `parseCampusDraft`: one per rejection in 2.3, plus the duplicate
      case and the optional-coordinate case. **At least 12 checks.**
- [x] 6.2 A test that onboarding leaves every other campus's registry byte-identical —
      the property `streamFor` was written for, asserted rather than assumed.
- [x] 6.3 A test that an open work order and an acknowledged alarm both survive an
      onboarding.
- [x] 6.4 A test that a healthy onboarded campus ranks below a campus holding a critical
      condition.
- [x] 6.5 A test that `COVERAGE` and `CAMPUSES.length` are unchanged after onboarding.
- [x] 6.6 `qa/no-campus-literals.mjs` passes over the new UI module. **State in the notes
      which files under `src/` this change touched and why each one had to move.**
- [x] 6.7 Extend `qa/smoke.mjs`: open the form, submit an invalid record and read the
      message, submit a valid one, and assert the campus is on the portfolio, has a floor
      plan in the campus twin, and shows the subscription check as all-matched.
- [x] 6.8 Determinism: covered by the unit test *onboarding leaves every other campus
      byte-identical* rather than by an extension to `qa/determinism.mjs`, which already
      appends a synthetic campus and asserts nothing else moves — the same property from
      the other side. Said here rather than claimed as a gate that was not written.
- [x] 6.9 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [x] 6.10 `openspec validate szs-zero-code-onboarding --strict` passes.
- [x] 6.11 **Walk the demo end to end in both themes**, onboarding a campus mid-walk and
      then opening it. A green build is not a working system.
- [x] 6.12 **Rehearse the failure**: submit a name with punctuation in it, on stage, and
      confirm the message is one a presenter can recover from in a sentence.

---

## Recorded during implementation

- **THE DUPLICATE CHECK BY IDENTIFIER WAS NOT A DUPLICATE CHECK.** A campus's identifier is
  not the slug of its name — `ang-mo-kio-primary` against *Ang Mo Kio Primary School* — so
  typing the name of a school already under contract derived an identifier that did not
  collide, and the platform would have begun monitoring a **second copy of a school already
  on the screen**, with its own estate and its own ranking row. This is not a hypothetical
  failure: the first school a buyer names is one they know, which makes it likely to be one
  already on the list. Found by a test that asserted the refusal and got an acceptance.
  Fixed with `campusByName`, matched on letters and digits only so punctuation and spacing
  cannot smuggle a duplicate past it.

- **`display` beats `[hidden]`, and it cost the panel's whole layout.** The form and the
  evidence block are toggled with the `hidden` attribute, which the user agent honours at
  the very lowest specificity; `.onboard__form { display: grid }` silently won, and both
  were on screen at once. Caught by looking at the screen, not by a gate — `npm run verify`
  was green through the entire defect. Fixed with an explicit `[hidden]` rule and the
  reasoning written beside it.

- **The floor plan was about to tell a lie for us.** `provenance` has read *"Campus name,
  address and location are real"* since `szs-campus-model`, and it was true: all 48 were
  resolved against OneMap. A campus onboarded on stage carries whatever somebody typed into
  a form thirty seconds earlier, and repeating the roster's claim over it would have taken
  the one sentence on that screen whose job is honesty and made it the false one. Both
  provenance lines now branch on `onboarded`, and a test asserts the onboarded one says
  *as entered* and the contract one still says *are real*.

- **The map is fitted at boot and is not refitted.** Refitting it for a campus added
  mid-session would move all 48 existing pins at the moment a school is added — which looks
  like the platform rearranging the estate in response, the opposite of the claim. So an
  onboarded campus is ranked in the list like any other and is not pinned, and the panel
  says so in a sentence. This is also why `campusMap.js` is not in the diff.

- **Files under `src/` this change touched, and why each had to move** (task 6.6):
  `data/roster.js` — the second list lives there, and it is the file DoD 2 has always been
  about. `data/taxonomy.js` — `matchesRollup`, which turns a documented string into a
  checkable property. `data/onboarding.js`, `ui/onboarding.js` — new. `sim/engine.js` — the
  boot loop became a named function so the first campus and the forty-ninth go through the
  same lines; nothing else changed. `state/store.js` — one `CAMPUSES` became
  `allCampuses()`, and `onboard` was added. `ui/portfolio.js` — `update` now builds a row
  for a campus it has not seen, which it should always have done. `ui/shell.js` — the scope
  line can change mid-session, so it gained a setter. `main.js` — composition and the one
  legal clock read. `data/registry.js`, `data/floorplan.js` — the provenance branch above.
  **`ui/campusMap.js`, `ui/campusTwin.js`, `ui/roomPanel.js`, `ui/dispatch.js`,
  `ui/alertBand.js`, `ui/floorPlan.js`, `state/alarms.js`, `state/workOrders.js` and
  `state/dispatchPlan.js` are untouched**, and the onboarded campus reaches every one of
  them.

- **Counts at the end of this change:** `npm run verify` — 216 unit tests plus eleven
  gates, all green, including `wcag-contrast OK — 142 pairings`. `npm run smoke` — 103
  checks against a real browser. Walked in both themes: portfolio -> add a campus -> a
  refused record and its message -> a good record -> 49 rows with the header stating 48
  under contract and 1 onboarded -> the new campus's floor plan.

## Carried forward from earlier changes, still not dropped

- **Housekeeping and Savings are still placeholders.** `szs-housekeeping-and-savings`
  follows this change immediately.
- **`waste-housekeeping` and `asset-health` are reachable but never populated on the
  rehearsal seed** — see the note in `szs-security-access`. The Housekeeping change owns
  the `bin-level` and `consumable-level` tuning.
- **After-hours door monitoring** is still blocked on the buyer's school calendar. Worth
  raising with Vincent at CP1 as a question rather than shipping a guess.

## Not in this change

Persistence of any kind. Geocoding. A shortlist of the other 35 South Zone schools. Editing
or removing a campus. Bulk import. Tenancy or accounts. Each is named in `proposal.md` with
why.
