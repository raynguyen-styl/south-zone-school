# The portfolio view

## Why

The estate has a pulse and **nobody can see it.** Six conditions are live across 48
campuses right now, and the only evidence of them on screen is three chips in the alert
band above a placeholder that says "Portfolio — not in this build."

This is the first screen the room sees. Checkpoint 1 with Vincent and Trương is tomorrow,
17-Sep-2026, and the pitch is Monday the 21st. The single most useful thing that can exist
by tomorrow is a portfolio that opens on the real South Zone, with the three faults
already on it, so that the rest of the conversation is about what the platform does rather
than about what it will look like.

It also carries the DoD criterion nothing else can:

- **DoD 6** — the portfolio's urgency ranking matches what a crew would find walking the
  campus. `store.ranked()` computes it; until it is drawn, the criterion is a claim in a
  spec file.

## The shape of it, and why

**A map and a list, side by side, reading from the same derivation.** Not a choice
between them. The map answers "where" — which is the question an operations manager with
48 sites actually asks first — and the list answers "in what order do I deal with these".
A campus highlighted in one is highlighted in the other. Both take their status from
`store.ranked()` and neither computes anything, which is what stops the map and the list
from ever disagreeing on screen.

**The map is an SVG projection of the real coordinates, not a tile service.** Every
coordinate in `roster.js` was resolved against OneMap and is accurate to five decimal
places; plotting them in an equirectangular projection scaled to the roster's own bounds
puts 48 pins in recognisably the right places relative to one another. The alternative —
a slippy map from a tile provider — needs the network, and **a demo that depends on a
reachable service is a demo that can fail in front of the buyer.** It would also be the
only part of this prototype that phones out, for a backdrop.

The cost is honest: there is no coastline, so the pins float on a plain field with a scale
bar. A viewer who knows Singapore will recognise the cluster shapes; a viewer who does not
will read the list. That is an acceptable trade for a screen that cannot fail offline, and
the map says what it is.

**Nothing on this screen names a school.** Every label comes from `roster.js` through the
store. `qa/no-campus-literals.mjs` already fails the build otherwise, and that gate is the
mechanical form of the promise we are making: onboarding campus 49 costs no new code.

**Severity is a word before it is a colour.** Every pin carries a shape as well as a hue,
every row states `CRITICAL`, `WARNING`, `NORMAL` or `STALE` in text, and the ranking is
legible in a grayscale screenshot. DoD 5, and the pitch room's projector is not ours.

## What this change does not do

- **No campus drill-down.** Clicking a campus is the next change, `szs-campus-twin`.
  Until it exists, activating a campus must do something honest rather than something that
  looks like a broken navigation.
- **No work orders, no assignment, no dispatch.** A condition is a threshold crossing.
  DoD 4, and it stays true on this screen.
- **No history and no trend.** There is no stored series to draw, and a sparkline over
  fabricated history would be the one claim on this screen that is not defensible.
- **No tile map, no coastline, no basemap imagery.** See above.
