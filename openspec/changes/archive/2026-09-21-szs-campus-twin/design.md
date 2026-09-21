# Design — the campus twin

## Three panels, one selection

```
┌──────────────────────────────────────────────────────────────────────┐
│ Gan Eng Seng School · S4 · 1 Henderson Road    CRITICAL   62 devices │
├───────────────┬──────────────────────────────────────────────────────┤
│ Block A  L1 ▸ │                                    ┌───────────────┐ │
│          L2   │   ┌────┬─────┬──────┬────┐         │ Washroom A1-05│ │
│          L3   │   │    │     │      │    │         │ CRITICAL      │ │
│ Block B  L1   │   ├────┴─────┴──────┴────┤         ├───────────────┤ │
│          …    │   │  corridor            │         │ water-flow    │ │
│               │   ├────┬─────┬──────┬────┤         │  9.4 L/min    │ │
│ Domains       │   │    │     │      │    │         │  against 5    │ │
│  ▣ all        │   └────┴─────┴──────┴────┘         │  ▁▂▃▅▇█ 24    │ │
│  ▢ lighting   │                                     │ washroom-air  │ │
│  ▢ washroom   │   Synthetic layout — not a survey   │  38.4 ppm …   │ │
└───────────────┴─────────────────────────────────────┴───────────────┘
```

Left: a block/floor tree and the domain filter. Middle: the plan. Right: the selected
room. The right panel is the one that survives a narrow viewport, for the same reason the
portfolio's list does — it is the panel that can be read out loud.

## Why the plan is not pan-and-zoom

The reference implementation this project borrows from has a pan/zoom floor plan, and it
is the right call there because those plans are large. These are not: one floor is a
corridor spine and eight or nine rooms, and it fits at a readable size in the middle
panel. Adding pan/zoom would mean a presenter can arrive at a moment in the demo with the
plan scrolled somewhere unexpected, and recovering from that in front of the room costs
more than the feature is worth. `viewBox` with `preserveAspectRatio` does the whole job.

## Room colour

A room takes the severity of the worst condition among its devices, and `STALE` when every
one of its devices is silent but nothing has crossed a limit. That is the same derivation
the portfolio uses — `rollUpRoom` in `twin.js` — read at a different level. **The view
computes nothing.**

Severity is carried by fill AND by a corner mark, and the room's label states the word
when it is not normal. A plan that is only colour fails on a projector, and this plan is
the screen the caretaker in the room will look at hardest.

## The domain filter dims, it does not hide

Filtering to "lighting" draws the non-lighting rooms at low contrast rather than removing
them. A plan that loses rooms when a filter is applied is a plan whose shape changes under
the reader, and the shape is how they navigate. This also means a presenter can apply a
filter mid-sentence without the audience losing their place.

## Device rows

| Column | Source | Note |
|--------|--------|------|
| type | taxonomy `label` | not the raw id |
| reading | engine `last` | absent entirely when stale |
| threshold | `thresholdsFor` | the same table the condition used |
| reporting | `missedReports` | in reports, never in elapsed time |
| sparkline | engine `history` | absent when there is nothing to draw |

**The stale row is the one that matters.** It sits among siblings that are showing
numbers, and the column where a number would be is empty with the word `STALE` in it. An
evaluator checking DoD 3 will look exactly there.

## The sparkline

SVG, not Canvas. Twenty-four points at most, no axis, no grid, no tooltip. Canvas 2D is
the right tool for the savings view's real charts; for a twenty-four point line inside a
row that re-renders on a tick, an SVG polyline is less code, scales with the layout and
needs no device-pixel-ratio handling.

It is drawn only when the device has at least two readings. One point is not a line, and a
single dot in a row reads as a chart that failed to load.

## Navigation into a room

`main.js` holds the selection — campus, block, floor, room — because it is the module that
owns the URL, and the selection belongs in the URL so a presenter can return to a screen.
The alert band and the portfolio both call the same `openCampus(campusId, roomId?)`.

When a room id is given, the block and floor are derived from the registry rather than
passed, so a caller only ever has to know the two things a condition actually carries.

## Rejected

- **Pan and zoom.** See above.
- **A 3D or isometric building.** It would be the most impressive thing on screen and the
  least defensible: we do not have the building.
- **Showing a device's last-known value beside `STALE`, greyed out.** Tempting, and the
  exact failure DoD 3 names. A number on screen is read as a measurement however it is
  labelled.
- **A timestamp per device.** At 60x the clock, "last seen 14:32" is either confusing or
  wrong. Reports are the unit the system actually reasons in.
- **Room-level photos or camera tiles.** Never, in any build.
