# Design — devices-types-and-analysis-overview

## Context

`src/ui/views/devices.js` renders four panels (Installed, Types, Thresholds, Health) under a
tab bar that also holds the school scope. `src/ui/views/analysis.js` renders three figure
cards and then, for each measure, one canvas chart per school via `src/ui/charts.js`
(`barChart`, `lineChart`). The room plan draws each device as its type's icon (paths in
`src/data/deviceIcons.js`) in a ring coloured by status, with badges from
`src/ui/plan/markers.js`.

Constraints: Canvas 2D for charts (CLAUDE.md stack rules), no charting library, no hex outside
`tokens.css`, charts readable without colour and carrying their data as a table, no campus
literal in `ui/`, utilisation never styled or raised as an alarm, energy before money and money
only at the reader's tariff.

## Goals / Non-Goals

**Goals:** Devices as one list and one catalogue; the catalogue's marks identical to the room
plan's; Analysis comparing schools on one screen with every school selected; the avoidable
share visible on the marks themselves.

**Non-Goals:** new data, new thresholds, history the store does not hold, an HTML chart
renderer.

## Decisions

### 1. Two Devices panels; the scope belongs to the Installed panel

`PANELS` becomes Installed and Types. The scope control moves from the tab bar into the
Installed heading, beside the attention filter; the Types panel is estate-wide, since a type's
limits do not depend on a school. An address carrying `panel=thresholds` or `panel=health`
falls back to Installed, as any unknown panel does.

### 2. One mark for a device type, shared with the room plan

A small `src/ui/deviceMark.js` builds the mark: an inline SVG of the type's icon path from
`DEVICE_ICONS` (no `<use>`, because the Devices tab has no plan `<defs>`) inside the same
`.marker__disc` ring the room plan uses, with `data-status` set to the worst status among the
devices counted and the same badges (`badgeRow`). The Installed group headings and the
catalogue rows both use it, so a reader learns one mark.

### 3. The catalogue is a list and a detail, and the detail is in the address

The Types panel is a two-column layout: the twelve types grouped by domain on the left, the
opened type's detail on the right (stacked below on a narrow screen). Activating a type writes
`inspect=<typeId>` — the router already parses `inspect` as a safe identifier — and the detail
opens the first type when none is named. The detail carries the facts table, the privacy note,
the thresholds for that type (computed from `thresholdsFor`, never retyped, with the
read-only statement), and a link to the Installed list.

The topic contract moves to the top of this panel, closed, with the same content.
`qa/no-rendered-topics.mjs` follows it.

### 4. Analysis computes once, then lays out by scope

A pure module, `src/ui/analysisFigures.js`, turns the store's held readings for the scoped
schools into plain figures: per circuit (draw, rated, in use, avoidable), per school (draw,
avoidable, device status counts, rooms busier and emptier than booked, refills and bins due),
and the headline totals. The view then chooses a layout:

- **All schools:** the figure strip; *Device status by school* (stacked by status);
  *Potential saving by school* (avoidable and in-use draw stacked, money per school day at the
  tariff as the trailing label); *Rooms against their timetable, by school* (busier and
  emptier stacked); *Largest opportunities across the estate* (the top circuits, naming school,
  block and room, each opening its room). A school row opens that school's scope.
- **One school:** the figure strip; *Circuit draw* (every circuit, avoidable first, stacked
  avoidable/in-use); *Rooms against their timetable*; *Dispensers and bins* (by level, coloured
  by the device's status).

Keeping the arithmetic in a pure module is what lets it be unit-tested without a browser, and
it removes the duplicated reductions the view carried.

### 5. One stacked-bar chart for all of it

`charts.js` gains `stackedBars`: horizontal bars, each a stack of segments in declared series,
a legend of swatches with labels, an optional hatch on a series (the avoidable one), a trailing
label per row, rows clickable on the canvas (the row under the pointer, from its vertical
position) as well as through the table's Open button, and the data table. A single-series
chart is a stacked chart of one series, so `barChart` and `lineChart` have no remaining users
and `lineChart` is removed.

Colours come from tokens through `readPalette`: status tokens for status, `avoidable` hatched
for avoidable draw, `energy-typical` for draw in a timetabled room, `energy-high` and
`energy-low` for busier and emptier than booked. Readability without colour: every series is
named in the legend and the table, the avoidable series also carries a hatch, and the totals
are text.

## Risks / Trade-offs

- **The canvas does not repaint on theme change by itself** → the view already re-renders on
  every repaint, and the theme change triggers one.
- **Clickable canvas rows are not keyboard-reachable** → the table's Open buttons are the
  keyboard path, as today.
- **Comparing two schools is a short chart** → it scales to forty-eight rows, which is the
  point; the cap note states anything beyond the bar limit.

## Migration Plan

Single deploy. Old addresses with `panel=thresholds` or `panel=health` open Installed.
Rollback is reverting the commit.

## Open Questions

None.
