# Tasks — Application shell, design tokens and simulation disclosure

Ordered so each group leaves the application bootable. Depends on `szs-sensor-taxonomy`
only for the repository scaffold (its tasks 1.1–1.4); the two can proceed in parallel
after that.

## 1. Tokens

- [x] 1.1 `src/theme/tokens.css` — dark palette on `:root` as the default. Surfaces, text,
      borders, status, accent, simulation marker, scroll, focus.
- [x] 1.2 Light palette under `:root[data-theme="light"]` and under
      `@media (prefers-color-scheme: light) :root:not([data-theme="dark"])`. The
      system-following branch must not be reachable when an explicit choice exists.
- [x] 1.3 Type scale, weights, leading. Two families only: a sans stack and a mono stack
      with tabular figures.
- [x] 1.4 Space scale on a 4px base. Radii. Layout metrics — rail width, band height —
      defined here because two files will need them and a second copy drifts.
- [x] 1.5 Status tokens for `CRITICAL`, `WARNING`, `NORMAL`, `STALE`. **`STALE` is not a
      shade of `WARNING`** — it is an absence of information and gets its own treatment.
- [x] 1.6 Record the measured contrast ratio beside every text and status token, for both
      themes. Expect to lighten the critical red: the working wireframe's `#ef4444` on
      `#0a0d14` has never been audited and red-on-near-black is the most likely failure.

## 2. Shell

- [x] 2.1 `index.html` — mount point and nothing else.
- [x] 2.2 `src/ui/shell.js` — header, rail region, alert band region, view region, status
      bar. A view receives its region and a state handle, and nothing else.
- [x] 2.3 `src/ui/rail.js` — declared section list, active indicator by more than colour,
      keyboard operable.
- [x] 2.4 Section routing by URL parameter so a rehearsal or screenshot can start
      anywhere.
- [x] 2.5 Empty states: no section open, and a view that failed to mount. The two must be
      distinguishable — a blank region that could mean either is the defect.
- [x] 2.6 Header carries STYL identity and a factual zone description. No MOE crest, no
      state crest, no school crest, no institution name as a product name.

## 3. Theme control

- [x] 3.1 `src/ui/theme.js` — three states. `system` **removes** the attribute rather than
      setting a third value, because the media query is what implements it.
- [x] 3.2 `T` cycles dark → light → system. Active choice shown in the status bar.
- [x] 3.3 Every storage read and write wrapped in try/catch. A private window throws
      rather than returning null, and a blocked preference is not an error worth
      surfacing — the applied theme is still correct.
- [x] 3.4 Unit tests: `system` resolves by media query and not to light; an explicit
      choice wins in both directions; blocked storage still applies a correct theme.

## 4. Alert band

- [x] 4.1 `src/ui/alertBand.js` — reserved height, held whether or not anything is active.
- [x] 4.2 `CRITICAL_RANK` — the mission-critical ordering, declared in one place with the
      reasoning in a comment. Water and ammonia above lighting. **Revisit when
      `szs-alarms-and-work-orders` introduces the real condition set** — this table is
      written against the demo's three scenarios and is not yet complete.
- [x] 4.3 Overflow states its count and expands. The band never knows about a condition
      and fails to mention it.
- [x] 4.4 Active and unacknowledged counts always visible.
- [x] 4.5 Quiet state stated positively in words.
- [x] 4.6 An entry names its campus and its location, and navigates there when activated.
- [x] 4.7 Fed from state, not from the mounted view — a condition at another campus still
      appears.

## 5. Composition and configuration

- [x] 5.1 `src/config/env.js` — `?mode=sim` default and override, `?seed`, `?interval`,
      `?speed`, `?paused`, `?section`. No secret is read here and none may be added.
- [x] 5.2 `src/main.js` — the only reader of the URL, the wall clock and the simulation
      timer. Everything below takes time as an argument.
- [x] 5.3 Status bar: simulation disclosure, demo clock with its multiplier, reporting
      interval, active theme, active and unacknowledged counts.
- [x] 5.4 Disclosure wording makes a claim about **provenance**, not connectivity — "no
      sensor is installed; every reading is generated in the browser". A claim about what
      is connected goes stale the first time anything is wired up.

## 6. Styles

- [x] 6.1 `src/styles/base.css` — reset, typography, focus ring meeting AA in both themes.
- [x] 6.2 `src/styles/layout.css` — the shell grid. Band height reserved in the grid
      itself, not by a child's content.
- [x] 6.3 `src/styles/components.css` — chips, cards, tables, buttons, severity labels.
- [x] 6.4 Severity labels render the word in every context: pin, row, chip, card.

## 7. Verification

Concrete counts, so a green run means something specific.

- [x] 7.1 `qa/no-colour-literals.mjs` — fails on any colour, radius or type-size literal
      outside `src/theme/tokens.css`. Wired into `npm run verify`.
- [x] 7.2 `qa/wcag-contrast.mjs` — computes every text-on-surface and status-on-surface
      pairing in **both** themes; fails below AA naming token, surface and ratio.
      **At least 30 pairings.**
- [x] 7.3 Build gate: the durable half of the disclosure sentence is present in the built
      assets. Its absence is invisible in a bundle that otherwise looks normal.
- [x] 7.4 `qa/smoke.mjs` — shell boots; band renders its quiet state; `T` cycles all three
      themes; every rail section is reachable by keyboard; focus ring visible in both
      themes.
- [x] 7.5 Grep gate: no wall-clock call outside `src/main.js`.
- [x] 7.6 `npm run lint:undef` passing. `node --test` green: **at least 12 assertions**
      across §3.4 and the band's ordering and overflow behaviour.
- [x] 7.7 `openspec validate --strict` passes for this change.
- [ ] 7.8 **Boot it and look at it on a projector if one is available.** A green build is
      not a working system, and the entire case for shipping two themes is a room we have
      not seen yet.

---

## Blocked, and on whom

- **BLOCKED 2.5 and rail affordances** — whether a presenter narrates or an evaluator
  clicks unaccompanied. It changes how much explanation the shell carries. A default is
  chosen (presenter-driven, minimal explanation) and stated. **For Vincent, at CP1.**
- **BLOCKED 1.1 (a default, not the work)** — whether the pitch room favours dark or
  light. Dark is chosen on product grounds and the toggle exists regardless; if the room
  is known to be bright with a weak projector the default flips, which is a one-line
  change. **For Terry, before Monday.**
- **BLOCKED 6.2 (scope, not the work)** — whether a mobile breakpoint is in scope. DoD 5
  names mobile legibility and a caretaker's phone is a real use case. Currently assumed
  desktop-first with type sized to survive a phone, not a responsive layout. **For
  Vincent.**

## Not in this change

Any of the five views. Any sensor data, map, floor plan or campus. Alarm or work-order
logic. Authentication. Any backend, broker or history service. Each is named in
`proposal.md` with why.
