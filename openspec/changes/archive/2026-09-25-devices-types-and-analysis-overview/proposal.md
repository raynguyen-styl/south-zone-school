# Proposal — devices-types-and-analysis-overview

## Why

Ray reviewed the Devices and Analysis tabs on 25 September 2026. Devices has four panels
where two carry the substance: the school filter sits above panels it does nothing to, Types
and Thresholds are two tables about the same twelve things, the types do not look like the
devices the room plan draws, and Health restates what the band and the clock line already
say. Analysis draws one chart per school, so with every school selected an operator scrolls
through a stack of near-identical charts and cannot compare schools at all; its colours do
not show where the saving is; and one of its charts plots a line across devices, which is
not a series of anything.

`brief.md`, *The Digital Twin Dashboard — Five views, backed by ClickHouse and ThingsBoard*,
gives the Analysis & savings view "energy and utilisation trend per school — the case for
scale-up", for the estates leadership, beside a portfolio view of "every school ranked". A
per-school comparison is what that audience reads; a stack of one chart per school is not.
This change makes the Analysis tab compare schools with every school selected, and makes the
Devices tab one list and one catalogue.

## What Changes

### Devices

- **The school filter is on the Installed panel only**, beside the list it narrows.
- **Types and Thresholds merge into one catalogue.** The twelve types, grouped by domain;
  activating a type opens its detail beside the list — what it measures, its unit or states,
  how often it reports, after how many missed reports it is silent, where it is installed,
  the decision it enables, its privacy basis, and every limit it is judged against with its
  authority and published basis, read-only. The type opened is carried in the address.
- **A type looks like the device the room plan draws**: the same icon, in a ring coloured by
  the worst status among the installed devices of that type, with the same count badges.
  The Installed list's group headings use the same mark.
- **The Health panel is removed.** Its content is on screen elsewhere already: the stream's
  state and the source in the clock line, the counts in the band, the silent devices under
  the band's Not reporting list and the Installed filter. The topic contract, which lived on
  it, moves to the type catalogue — the sheet an integrator reads — still once, still behind
  a closed disclosure.

### Analysis

- **With every school selected, the charts compare schools**, one row per school, rather
  than repeating a chart per school: device status by school, potential saving by school,
  and rooms against their timetable by school, each row opening that school. A short table
  names the largest single opportunities across the estate, down to the room.
- **With one school selected, the charts name the circuit**: every circuit's draw, ranked by
  what is avoidable; rooms against their timetable; and dispensers and bins by how soon they
  need a visit.
- **Potential saving is colour-coded on the bar**: avoidable draw in its own hue with a
  hatch, draw in a timetabled room in a neutral hue, and a legend naming both. Status charts
  use the severity colours with their words; utilisation uses neutral hues, because a room
  used differently from its booking is never an alarm.
- **The tab opens with the figures an operator compares**: potential saving in energy with
  its money at the reader's tariff, the share of current circuit draw that is avoidable,
  rooms off their timetable, refills and bins due, and the morning walk avoided with its
  assumption.
- **Removed**: the line chart drawn across devices, the separate money card (money now sits
  under the energy it prices), and the long notes repeated under every chart — each chart keeps a one-line window note.

## What the buyer concludes

With forty-eight schools on the contract, the first question is which one needs someone
today, and the Analysis tab now answers it on one screen. The Devices tab reads as the
integrator's sheet it is: every device, every type, every limit and its source, and the
format the estate publishes in.

## What is real and what is simulated

Unchanged. Every reading, count, saving and utilisation figure is computed from what the
store holds — generated in Demo, served by the API in Live. The thresholds are the published
figures in `src/data/thresholds.js`; the tariff is a placeholder the reader replaces; the
walk minutes are a stated assumption.

## Out of scope

- The Dashboard and the Operations tab.
- The rule engine, the thresholds themselves, the ledgers and the API.
- A type filter on the Installed list, and history beyond what the store holds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `device-management`: the Installed list's scope control is on that panel only, its group
  headings take the room plan's mark; types and thresholds become one catalogue with a
  detail per type; the System (Health) view is removed.
- `topic-contract`: the contract moves from the removed platform-health panel to the type
  catalogue, still once and closed.
- `savings-analysis`: all-schools comparison charts replace a chart per school; potential
  saving is colour-coded on the mark; the tab opens with a comparison figure strip.

## Impact

- `src/ui/views/devices.js`, `src/ui/views/analysis.js`, `src/ui/charts.js`, a shared
  device-icon helper under `src/ui/`, `src/ui/palette.js` if a token is added.
- `src/styles/components.css`.
- `qa/smoke.mjs`, `qa/no-rendered-topics.mjs`; unit tests for the analysis arithmetic.
- `CLAUDE.md` verification paragraph (the topic contract's home).
