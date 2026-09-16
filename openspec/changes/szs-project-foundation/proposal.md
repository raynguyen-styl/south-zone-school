# Application shell, design tokens and simulation disclosure

## Why

Five views sit on top of this change, and every one of them needs the same three things:
a place that always shows what is wrong, a colour and type system that does not get
re-invented per screen, and a statement on screen that the numbers are simulated.

Each is cheap now and expensive later.

**The alert surface.** The Build Brief asks for a *"persistent alert band"* on the school
twin (§5.2). A band that appears when an alarm is raised pushes the whole dashboard down
at the exact moment the reader is trying to read it, and the reader's eye never learns
where to look because the place keeps moving. The band must reserve its height when
nothing is wrong. That is a layout decision, and layout decisions do not get retrofitted
across five views.

**The theme.** DoD 5 requires WCAG AA and requires severity to be stated as a word
alongside colour, *"legible in bright office lighting and on mobile screens"*. We are
shipping a mission-control dark surface, which is right for the product and wrong for a
projector in a meeting room we do not control. Both themes therefore have to be real, and
both have to be audited. Retrofitting a second theme onto hardcoded colours is a
search-and-replace across every module; defining tokens first costs nothing.

**The disclosure.** Every reading in this demo is generated in the browser. A dashboard
that reads as live telemetry and is not is a misrepresentation to a buyer. The disclosure
belongs in the shell so that no later view can forget it, and it should be checked at
build time so that no later refactor can quietly drop it.

This change ships a running application with no data in it. That is deliberate: it makes
the frame verifiable before anything interesting is drawn on it.

## What Changes

- **`src/theme/tokens.css`** as the single source of every colour, space, radius, type
  size and layout metric. A hex literal anywhere else is a defect, enforced by a grep
  gate rather than by review.
- **Dark as the default theme, light one keystroke away.** `T` cycles dark → light →
  system, with the active choice shown in the status bar and remembered per browser.
  Both palettes derived to WCAG AA contrast, with the measured ratios recorded in the
  token file so the next person changing a colour knows what they are spending.
- **`src/ui/shell.js`** — the frame: header, section rail, active-view region, status
  bar. Views mount into it and own nothing outside it.
- **`src/ui/alertBand.js`** — the alert surface that never moves. Reserved height. Sorted
  by mission-critical rank first and severity second, so a water leak outranks a burnt
  corridor lamp regardless of how each is graded. Never hides a count it knows about.
- **`src/ui/theme.js`** — three states, not two. `system` removes the theme attribute
  rather than setting it to a third value, because the media query is what implements it.
  Every storage read and write wrapped, because a private window throws rather than
  returning null.
- **The simulation disclosure**, rendered in the status bar on every view, stating that
  no sensor exists and every reading is generated in the browser.
- **`src/config/env.js`** with `?mode=sim` as the default and the presenter's escape
  hatch, plus the demo clock parameters (`?seed`, `?speed`, `?interval`, `?paused`).
- **`src/main.js`** as the only module that reads the URL, calls `Date.now()` or holds a
  timer. Everything below takes time as an argument, which is what makes the simulation
  testable and replayable.
- **Verification gates**: no colour literal outside tokens; the disclosure string present
  in the built bundle; AA contrast measured across both themes; keyboard reachability of
  every control in the shell.

Deliberately **not** in this change: any of the five views, any sensor data, any map, any
floor plan, any alarm logic, authentication, and any backend. The shell renders an empty
state that says it is empty.

## Capabilities

### New Capabilities

- `application-shell`: the frame, the section rail, view mounting, the status bar, and the
  rule that a view owns nothing outside its region.
- `theme-and-accessibility`: dual themes, the toggle, AA contrast as a checked property,
  severity stated as a word, monospace tabular numerics, and keyboard operability.
- `persistent-alert-band`: reserved height, mission-critical ordering, overflow that
  states its count, and a positively-stated quiet state.
- `simulation-disclosure`: what is stated, where, and the build-time gate that stops it
  being lost.

### Modified Capabilities

None.

## Impact

**Code.** New: `index.html`, `src/main.js`, `src/config/env.js`, `src/theme/tokens.css`,
`src/styles/{base,layout,components}.css`, `src/ui/{shell,rail,alertBand,theme}.js`. New
`qa/no-colour-literals.mjs`, `qa/wcag-contrast.mjs`, `qa/smoke.mjs`.

**Dependencies.** Vite and `@playwright/test`. Nothing else, and nothing at runtime.

**Shared platform.** None. No broker, no identity provider, no history API, no
credentials. There is no `edge/` service in this repository and no `auth/` module,
because a demo that needs a login is a demo that can fail in front of the buyer.

**Downstream.** Every view change mounts into this shell and draws from these tokens.

## What the buyer would conclude

From the shell alone, two things. That the system has somewhere alarms always are — which
is the difference between a dashboard and an operations surface. And that we are telling
them what is simulated without being asked, which is the cheapest trust available in a
pre-award conversation and is usually skipped.

## Open questions

1. **Who drives the demo** — a presenter narrating, or an evaluator clicking
   unaccompanied? It changes how much explanation the shell must carry, and whether the
   section rail needs affordances beyond labels. **For Vincent, at CP1.**
2. **Does the pitch room's display favour dark or light?** The default is set to dark on
   product grounds; if the room is known to be bright with a weak projector, the default
   should flip and the toggle stays regardless. **For Terry, before Monday.**
3. **Is a mobile breakpoint in scope for the pitch?** DoD 5 names mobile legibility. A
   caretaker's phone is a real use case and a real day of work. Currently assumed
   desktop-first with type sized so it survives a phone, not a full responsive layout.
