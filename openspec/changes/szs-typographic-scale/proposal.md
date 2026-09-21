## Why

**The disclosures that keep this demonstration honest are the smallest text on the
screen.**

CLAUDE.md rule 1 says anything simulated says so on screen, on the screen where the
number appears. Every one of those statements obeys it in letter and is defeated in
practice, because every one is set at `--text-2xs` — 10px, the floor of the scale:

| Disclosure | Set at |
| --- | --- |
| `Real coordinates, no basemap, no network request.` | 10px |
| The floor plan's `Synthetic layout — a representative arrangement` | 10px |
| `Doorway thermal/mmWave count. No camera, no image, no identity.` | 10px |
| The dispatch route's `deterministic local logic` basis | 10px |
| `6 reports held in memory. The delivered system would…` | 10px |
| The room panel's simulated-reading caveat | 10px |

They share that token with `.work-order__id`, `.dispatch-job__due` and
`.portfolio__row-tag` — things nobody is required to read. A buyer who cannot read the
provenance has been shown a dashboard that looks live, and the one line saying it is not
was rendered at a size the room cannot resolve. That is the exact failure rule 1 exists
to prevent, arrived at by a different route.

**Underneath it is a scale that is not being used.** Counted across `styles/` and
`theme/`, 132 font-size declarations resolve as:

| token | px | declarations |
| --- | --- | --- |
| `--text-2xs` | 10 | 41 |
| `--text-xs` | 11 | 42 |
| `--text-sm` | 13 | 34 |
| `--text-base` | 15 | **5** |
| `--text-lg` | 18 | 7 |
| `--text-xl` | 24 | **0** |
| `--text-2xl` | 32 | 3 |

83 of 132 — 63% — are 10px or 11px, two sizes one pixel apart that no reader can tell
apart, so they carry no hierarchy while costing two tokens. The nominal body size is used
five times in the entire application. `--text-xl` is never used at all: the scale jumps
18 → 32 with nothing in between, which is why a section heading and a headline figure
look like unrelated decisions.

Measured on the running app at 1440×900, the Portfolio rail renders 30 nodes at 10px and
18 at 11px against 18 at 13px. That is not a dense dashboard; it is one size of text with
a rounding error.

**Why now.** The pitch is postponed and unconfirmed, which is the only reason there is
time to change a scale rather than patch a screen. CLAUDE.md already argues that the
light theme exists because *"projectors wash out dark themes and the pitch room's
projector is not ours"* — legibility under someone else's projector is a stated project
value, and 10px does not survive one.

## What Changes

**1. The floor comes up and the middle opens.** Seven steps stay seven steps; the small
end stops pretending 10 and 11 are different, and the gap between a heading and a
headline gets a rung.

**2. Provenance stops sharing a token with record identifiers.** A statement that the
data is synthetic is not a caption. It gets a size chosen for being read, not for fitting.

**3. Leading follows size.** Everything above the body size currently sits at
`--leading-normal` (1.5), including the 18px section headings, so a heading occupies the
vertical space of body copy and stops reading as a heading.

## Capabilities

### New Capabilities

- `typographic-scale`: what the type scale is, what each step is for, the floor below
  which nothing on this surface is set, and the rule that a simulation disclosure is
  never set at the floor.

### Modified Capabilities

<!-- None. No behaviour changes: nothing here alters what is computed, counted,
     dispatched or displayed as a value — only the size it is set at. The existing specs
     for condition-surfacing, condition-drill-down, basis-disclosure, map-legibility,
     per-campus-savings, timetable-utilisation and trace-replay are untouched. -->

## Impact

- `src/theme/tokens.css` — the type scale's values, and the leading tokens' assignments.
- `src/styles/components.css` — reassignment of the disclosure classes off the floor.
  ~40 declarations read `--text-2xs`; the change is which token they name, not new values.
- `qa/wcag-contrast.mjs` — **unaffected.** No colour changes, so the 230 audited pairings
  and the 3.54:1 floor stand. WCAG 1.4.4 (resize) and 1.4.12 (text spacing) improve; no
  criterion regresses.
- `qa/smoke.mjs` — a new check that no simulation disclosure is set below the floor, so
  this cannot silently come back.
- **Layout risk is the whole risk.** Larger text in a fixed grid overflows. The header,
  the five rails, the drawer and the room panel are all measured at 1280, 1440 and 1600
  in both themes before this is called done.

### Explicitly out of scope

- **No colour changes.** Both themes are audited AA today and the audit is not reopened.
- **No layout restructuring.** No grid, column count or panel arrangement changes. If a
  screen cannot hold the larger text, that is reported rather than fixed by moving things.
- **No font change.** `system-ui` and `ui-monospace` stay. A webfont is a network request,
  and this application makes none — that claim is printed on the map.
- **No change to any figure.** The 8 domains, 12 sensor types, 7 clusters, 48 campuses and
  the NH₃ thresholds at 25/35 ppm are load-bearing; the baseline check must report
  `BASELINE UNCHANGED` or the change is wrong.
- **No framework and no UI library.** This was raised as the alternative and declined: a
  rendering model does not change a pixel, and a component library brings its own colours,
  which would reopen the AA audit that is currently the strongest evidence in the room.
