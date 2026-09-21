# One condition, one surface

## Why

A reviewer walking the running demo asked the question this change exists to answer:
*"why do we show 1 thing in three places?"*

They were looking at the Portfolio rail with the conditions drawer open, and they were
right about what they saw. Measured on the running build at that moment:

| Surface | Lists | Rows |
| --- | --- | --- |
| Alert band strip | conditions | 21 |
| Active Conditions drawer | the **same** conditions | 21 |
| Ranked by what needs attention | **campuses** | 48 |

Two separate defects produce one impression.

**The band and the drawer are the same component at two densities, and both are on
screen at once.** The drawer is the band expanded. Opening it does not replace the chip
row, it adds a second rendering of the identical 21 conditions directly beneath it —
and restates the same three counts in its own header while the band is still showing
them. The count `24 active · 24 unacknowledged · 1 not reporting` appears three times
simultaneously: band head, drawer head, status bar.

**The campus row impersonates a condition row.** `rowSummary` in `src/ui/portfolio.js`
builds a campus's summary as `` `${worst.location} — ${worst.summary}${tail}` `` — so
the campus *Gan Eng Seng School* introduces itself with the exact sentence its worst
condition uses. On screen the two lists are indistinguishable, even though one is 48
campuses and the other is 21 conditions across 16 of them.

The drawer then compounds it: at `position: absolute` it overlaps the ranked list by
**408px**, so each campus row is sliced mid-word and the ` · N more` tail — the only
token that marks the row as a campus rather than a condition — is the first thing cut.

## What this does NOT do, and why

The reviewer's first instinct was to delete the ranked list as a duplicate. It is not a
duplicate, and deleting it would cost more than it saves:

- **21 conditions live on 16 campuses. 32 of the 48 campus rows report
  `All sensors reporting, nothing above threshold`.** A conditions list structurally
  cannot show a healthy campus, because a healthy campus emits no condition. Deleting
  the ranked list deletes two thirds of the estate from the screen — and an FM
  contractor evaluating a 48-campus contract is buying "account for all 48", not only
  "show me the 16 that are broken".
- DoD 6 is measured on that ranking: the portfolio's urgency order must match a physical
  walk-through.
- The granularity is different and the campus grain is the correct one for dispatch.
  Ang Mo Kio's three failed lamps are three rows in the drawer and one row in the ranked
  list. Ranked by condition, the same campus would occupy the top three positions.

The band strip is also kept. It is the only persistent alert signal on Campus Twin,
Savings and Dispatch, none of which carry a conditions list; removing it would leave
four of five rails with no awareness of a live breach until somebody opened a panel.
That is the wrong trade for a mission-control surface.

## What changes

1. **The band and the drawer never render the same rows at the same time.** Opening the
   drawer collapses the band to its counts and its toggle; the chip row goes away. One
   entity, one surface, at every instant.
2. **The drawer stops restating what the band is already showing.** The band head keeps
   the live counts. The drawer header drops its duplicate counts line.
3. **The drawer stops clipping the view beneath it.** No half-rows of a second list
   bleeding out from behind an overlay.
4. **A campus row reads as a campus.** `rowSummary` states how many conditions the
   campus has and where the worst one is — `3 conditions · worst in Washroom A1-05` —
   instead of quoting a condition verbatim. The list of campuses answers *where do I
   go*; the drawer answers *what will I find*.

## Impact

- `src/ui/alertBand.js` — chip suppression while open, drawer header counts removed.
- `src/ui/portfolio.js` — `rowSummary` becomes campus-grained.
- `src/styles/components.css` — drawer overlay containment.
- Tests and smoke checks that assert the old row wording.
- `openspec/specs/condition-drill-down/` — the room a row names must still be the room
  its click opens; that property survives and is restated against the new wording.

No change to what is counted, to any threshold, to the topic contract, or to any figure.
The baseline must report `BASELINE UNCHANGED`.
