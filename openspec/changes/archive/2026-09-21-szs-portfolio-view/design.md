# Design — the portfolio view

## The projection

Singapore spans about 0.2° of latitude. Over that span the difference between an
equirectangular projection and a proper conformal one is smaller than a pin, so the map is
a linear scale of longitude to x and latitude to y, with the x axis compressed by
`cos(latitude)` so the aspect ratio is not stretched. The bounds come from
`rosterBounds()`, so adding a campus outside the current span rescales the map rather than
pushing a pin off the edge.

No coastline. Drawing one would mean either shipping a boundary dataset — which is a
licensing question nobody has asked — or fetching one, which breaks the offline rule. The
pins carry the shape of the zone on their own: the S1 cluster around Ang Mo Kio sits
visibly apart from the Telok Blangah group, and that separation is the point being made
about an administrative zone that is not a compass direction.

## Why markers are a shape language, not a palette

Four states have to be distinguishable on a washed-out projector, in grayscale, and to a
colour-blind reader:

| State    | Shape              | Why |
|----------|--------------------|-----|
| CRITICAL | filled circle, ring | largest and heaviest; it should be findable in peripheral vision |
| WARNING  | filled circle       | same footprint, no ring |
| NORMAL   | small hollow circle | recedes; 45 of these must not dominate the screen |
| STALE    | dashed hollow circle | the same dashed edge the alert chip uses, because absence is not a severity |

A campus can be both — a critical threshold crossing and a silent sensor — so staleness is
drawn as a second mark rather than replacing the first. A campus whose only problem is
silence is drawn as STALE.

## Layout

A two-column split: map on the left taking the larger share, ranked list on the right at a
fixed readable width. Below a narrow viewport the map moves above the list. The list is the
column that survives, because the list is the one that can be read out loud.

The header row above both carries the tally — how many campuses in each state — composed
from `store.tally()`. Zero values are suppressed rather than printed as `0`, per the
working agreement.

## Hover, focus and selection are one concept

A campus is either highlighted or it is not, and the highlight is driven from one place
regardless of whether it arrived from a pointer on the map, a pointer on the row, or the
keyboard. Two independent highlight states produce the bug where the map is showing one
campus and the list another, and in a bid meeting that reads as the two views not being
connected — which is precisely the claim the screen exists to make.

## What the list row states

School name, cluster, severity word, and the specific conditions in short form. Not a
device count as its headline: "48 devices" is a number about us, and "ammonia above the
short-term limit in a washroom" is a number about them.

## Performance

48 markers and 48 rows, rerendered on the reporting interval — roughly every ten seconds at
the demo multiplier. That is small enough that the whole view can be rebuilt on each tick
rather than diffed, EXCEPT for the focus: rebuilding a focused element loses the focus
ring, and a presenter tabbing through the list while it reticks would be thrown out of the
list every ten seconds. So the rows are built once and their contents updated in place.

## Rejected

- **A slippy tile map.** Needs the network. See the proposal.
- **Clustering pins at low zoom.** There are 48 pins and no zoom. Clustering would hide
  exactly the thing the screen exists to show.
- **A heat map.** It would imply a density of measurement that does not exist, and it
  cannot state a severity as a word.
- **Animating a pin when a condition is raised.** Tempting for the moment a scenario fires
  live, and rejected: motion on a mission-control surface trains the eye to wait for
  motion, and the conditions that matter most here are the ones that arrive quietly.
