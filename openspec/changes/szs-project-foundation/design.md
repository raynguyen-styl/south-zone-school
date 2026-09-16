# Design — Application shell, design tokens and simulation disclosure

## Context

Vanilla JS + ESM + JSDoc, Vite, no framework. Two devDependencies, no runtime
dependencies, no backend. The shell renders with no data in it.

The precedent is `mpa-oob-monitoring-demo`, whose `src/ui/shell.js`, `rail.js`,
`alertBand.js` and `theme.js` solve exactly these problems and carry their reasoning in
comments. The structure is adopted; the palette is not, because that prototype chose
light-by-default for a projector and we are choosing dark-by-default for a
mission-control surface. That single inversion is the only substantive departure, and it
is why the contrast work has to be redone rather than inherited.

Serves DoD 5 directly. Enables DoD 3 and DoD 4 by giving alarms a place that exists
whether or not a view is rendered.

## Architecture

```
  index.html                   mount point, nothing else
        │
  main.js                      the ONLY reader of URL / Date.now() / timers
        │
  ┌─────┴───────────────────────────────────────────────┐
  │  ui/shell.js                                        │
  │    ├── header         zone identity, coverage        │
  │    ├── rail.js        section navigation             │
  │    ├── alertBand.js   reserved height, never moves   │
  │    ├── [view region]  one mounted view at a time     │
  │    └── status bar     sim disclosure · clock · theme │
  └─────┬───────────────────────────────────────────────┘
        │
  theme/tokens.css             every colour, space, radius, size
```

A view receives its region and a store handle. It does not reach into the header, the
rail, the band or the status bar. The band is fed by the store, not by whichever view
happens to be open — otherwise an alarm raised while the portfolio is showing would be
invisible until someone navigated, which is the failure DoD 3 exists to prevent.

## Key decisions

### D1. The alert band reserves its height

```
  WRONG                              RIGHT
  ┌──────────────┐                   ┌──────────────┐
  │ header       │                   │ header       │
  ├──────────────┤                   ├──────────────┤
  │              │                   │ all clear    │ ← band, always here
  │   content    │                   ├──────────────┤
  │              │                   │              │
  └──────────────┘                   │   content    │
        ↓ alarm                      │              │
  ┌──────────────┐                   └──────────────┘
  │ header       │                         ↓ alarm
  ├──────────────┤                   ┌──────────────┐
  │ ▓ ALARM ▓    │ ← pushes          │ header       │
  ├──────────────┤   everything      ├──────────────┤
  │   content    │   down            │ ▓ ALARM ▓    │ ← same place
  │              │                   ├──────────────┤
  └──────────────┘                   │   content    │
                                     └──────────────┘
```

An alert surface that moves is a surface the eye never learns. An alert surface that can
be scrolled away is not an alert surface, it is a panel near the top.

**Alternatives rejected.** A toast or a floating notification. Both disappear, and a
condition that stops being visible after four seconds was never an alert.

### D2. Mission-critical outranks severity in the band's ordering

A water leak and an ammonia exceedance come before a burnt corridor lamp, even when the
lamp is graded `HIGH` and the leak is graded `HIGH` too. The ordering is a declared rank
over conditions, stated once, rather than whatever order the store happens to return.

**Why these first.** Water damages the building while nobody is there. Ammonia is a
health exposure in a room children use. A dark corridor is a hazard, but it is a hazard
during hours when the corridor is empty. That reasoning belongs in one table with a
comment, not distributed across whichever view sorts last.

### D3. Dark by default, light by one key, system understood

Three states, not two. `system` **removes** the theme attribute rather than setting it to
a third value, because the media query is what implements it — setting
`data-theme="system"` matches neither branch and silently produces the wrong theme for a
dark-mode viewer.

```
  :root                                  dark tokens (the default)
  :root[data-theme="light"]              explicit light
  @media (prefers-color-scheme: light)
    :root:not([data-theme="dark"])       system-following light
```

`T` cycles dark → light → system. The active choice shows in the status bar, because a
presenter who has just pressed a key needs to know it landed.

**Why dark is the default.** This is an operations surface and it will be looked at for
hours by people who are not in a meeting. **Why light must exist anyway.** The pitch room
is not ours, its projector is not ours, and a washed-out dark theme in front of the buyer
is a self-inflicted wound with a one-keystroke fix.

**Alternatives rejected.** Dark only, on aesthetic grounds. It would have saved the
contrast work and staked the pitch on someone else's projector.

### D4. Contrast ratios are recorded next to the colours

Every status and text token carries its measured ratio against the surfaces it is drawn
on, in a comment, in both themes. `qa/wcag-contrast.mjs` recomputes them and fails on a
regression.

**Why bother recording them when a check exists.** The check tells you that you broke it.
The comment tells you how much room you had. The precedent prototype found that eleven of
its fourteen contrast failures came from one token that *looked* like a deliberate quiet
grey and was in fact unreadable — nobody spends a ratio they cannot see.

Particular care on the dark palette: the working wireframe's `#ef4444` on `#0a0d14` has
never been audited, and red-on-near-black is the combination most likely to fail. Expect
to lighten the critical tone rather than inherit it.

### D5. Severity is a word, and colour is decoration on top of it

`CRITICAL`, `WARNING`, `NORMAL`, `STALE` are rendered as text everywhere a state appears —
map pins, table rows, band chips, room cards. Colour never carries a state alone.

DoD 5 requires this. It is also simply correct: a reviewer may be colour-blind, and a
projector may render green and amber almost identically.

`STALE` gets a visual treatment distinct from `WARNING` rather than a shade of it. It is
an *absence of information*, not a degraded reading, and collapsing the two would
undermine DoD 3 at the level of the palette.

### D6. The disclosure is in the shell and checked in the bundle

The status bar states that no sensor exists and every reading is generated in the
browser. It is in the shell so no view can forget it, and the build asserts the string is
present in the built assets so no refactor can quietly drop it.

**Why a build gate for a sentence.** Because its absence turns a prototype into a
misrepresentation, and because the failure is invisible — a bundle missing the
disclosure looks completely normal.

The wording is chosen to stay true in every configuration. Claims like "no database is
connected" go stale the moment anything is wired up. The claim that always holds is about
provenance: no sensor exists, so nothing on screen is a measurement.

### D7. `main.js` owns time, and nothing else does

`advance(nowMs)` everywhere below. No module in `sim/`, `state/` or `ui/` calls
`Date.now()`.

**Why.** A test can step an hour in a millisecond; a browser check can advance a known
number of ticks and assert an exact value; a presenter can rehearse and get the same
behaviour twice. Presentation-only animation — CSS transitions — is exempt, because it
renders and never advances state.

The demo clock runs at a multiplier and **says so**. Sensors that report every ten
minutes are unwatchable in a meeting; quietly offering a five-second interval the
delivered system will never achieve is the alternative, and it is the one that cannot be
defended when the buyer asks what the real interval is.

## Simulated or stubbed after this change

Everything. The shell mounts an empty view region that states it is empty. No sensor, no
campus, no alarm, no map. The alert band renders its positively-stated quiet state
because there is nothing to put in it.

Named so a later change does not mistake it for finished: the band's mission-critical
rank table will be written with the demo's own conditions and must be revisited when
`szs-alarms-and-work-orders` introduces the real condition set.
