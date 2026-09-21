# Change: the screens stop explaining themselves out loud

## Why

Walked the running build and measured every block of prose on every rail. The pitch is
in three days and the explanation is winning:

| rail | prose blocks | characters | vertical pixels |
| --- | --- | --- | --- |
| Savings | 8 (7 of them notes) | 1,690 | **488** |
| Dispatch | 9 | 1,085 | **418** |
| Campus twin, room panel | 6 | 811 | **470** |
| Housekeeping | 6 (3 of them notes) | 811 | **351** |
| Portfolio | 4 (3 are row summaries) | 330 | 125 |

On a 1280x720 projector Savings spends 488px — most of the vertical budget — on seven
paragraphs, three of which say variants of *these readings are simulated*. The two things
the screen exists to show, the buyer typing their own tariff and the list of rooms burning
money, are what that space was taken from. The room panel spends 315px on two
threshold-provenance paragraphs alone.

**Every one of those sentences is true and most of them are load-bearing.** This change
does not delete the platform's honesty. It stops printing all of it at once.

## What Changes

**The distinction this change rests on.** There are two different kinds of sentence on
these screens and they have been treated as one kind:

- **The simulation claim** — *nothing here is measured.* This is Rule 1 and DoD 1. It is
  already in the shell footer, on every rail, unconditionally, and this change does not
  touch it.
- **Methodology** — how a figure was derived, what counts as empty, which regulation a
  band came from, what the walking time assumes, where the service history came from.
  This is defensibility material for a technical evaluator. It has to be reachable on the
  screen the figure is on. It does not have to be read aloud to everybody who glances at
  the screen.

Methodology moves behind a labelled disclosure on the same screen. The simulation claim
and anything a buyer could bank — money, most of all — stays visible.

- NEW `src/ui/footnote.js` — one disclosure primitive, used by every rail. Collapsed it is
  a single line naming what it holds and how many notes there are. Expanded it shows them
  in place, bounded in height so it can never push the evidence off screen.
- MODIFIED Savings — five methodology notes become one disclosure line. The spread across
  campuses and the booked-share sentence stay visible, because those are findings and not
  disclaimers. A short qualifier stays beside the money.
- MODIFIED Housekeeping — the ranking-basis paragraph and the two footer notes become one
  disclosure, so the supervisor's list and **Raise the round** take the screen.
- MODIFIED Campus twin room panel — each condition's regulatory basis collapses behind its
  own affordance. The no-camera line stays visible.
- MODIFIED Dispatch — the walking assumption, the ordering basis and the schedule
  provenance become one disclosure. The per-job alarm-origin sentence is shortened, never
  hidden.
- MODIFIED Portfolio — the map's basemap note goes to one line. The ranked rows are
  already concise and are left alone.

## Out of scope

- **No change to any figure, threshold, ranking or derived number.** The baseline must
  come back unchanged; if it moves, this change is wrong.
- **No hover tooltips.** Rule 1 names a tooltip as the wrong place for a disclosure, and a
  tooltip also fails touch, fails the keyboard, and cannot be found by search. The
  disclosure is click and Enter, with `aria-expanded`.
- **Nothing is deleted.** Every sentence on screen today is still on the same screen
  afterwards. This change alters where it sits, not whether it exists.
- No change to the shell footer's simulation field.
- No new dependency; no framework, no tooltip library.

## What is real and what is simulated

Unchanged by this change, and that is the point. The campus names, addresses, postal codes
and coordinates stay real. Every reading, condition, work order and figure stays synthetic
and stays labelled as such. The labelling moves; the labelled thing does not.

## What the buyer concludes

Before: a platform that will not stop qualifying itself, on a screen where the qualifier
outweighs the number.

After: a platform that leads with the finding and can produce its basis on demand — which
is what a technical evaluator asking *"where did that come from?"* actually wants, and it
is a better answer when it arrives because they asked than when it was already shouting.
