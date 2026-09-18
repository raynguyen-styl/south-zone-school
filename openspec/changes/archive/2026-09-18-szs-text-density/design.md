# Design: the screens stop explaining themselves out loud

## Decision 1 — a disclosure, not a tooltip

**Decided:** a button that toggles a region in place, with `aria-expanded` and
`aria-controls`, activated by click or Enter or Space.

**Rejected — a hover tooltip**, which is what the review asked for by name. Three reasons,
in order of weight:

1. **CLAUDE.md Rule 1 names it.** *"On the screen where the number appears — not only in
   the README, not only in a tooltip."* The rule exists because this is a pre-award
   representation to a buyer. A methodology note is not the simulation claim, so a tooltip
   is not strictly forbidden for it — but building the app's one disclosure primitive as
   the exact mechanism the working agreement calls out is how the next note, which *is* a
   Rule 1 note, quietly ends up in a tooltip too.
2. **A hover has no keyboard and no touch.** A projector-room laptop with a trackpad is
   the good case. A reviewer on a tablet, or one driving by keyboard, gets nothing.
3. **Hover text cannot be found.** A technical evaluator hunting for the NH₃ basis with
   Ctrl+F finds nothing, and neither does a screen reader reading the document.

A disclosure keeps all three and costs one line of collapsed height.

## Decision 2 — collapsed height is one line, expanded height is bounded

```
   COLLAPSED                                     EXPANDED
   ┌────────────────────────────────────┐        ┌────────────────────────────────────┐
   │ ⓘ Basis and assumptions (5)      ⌄ │        │ ⓘ Basis and assumptions (5)      ⌃ │
   └────────────────────────────────────┘        ├────────────────────────────────────┤
              ▲ 22px, one line                   │ A room counts as empty only where  │
                                                 │ its own people-counting sensor …   │▒
                                                 │ Counted across rooms that have a … │▒
                                                 └────────────────────────────────────┘
                                                      ▲ max 160px, scrolls past that
```

**Bounded and scrolling, rather than growing to fit.** Five paragraphs unbounded is the
488px this change exists to remove, just one click later. 160px is enough for two notes at
a glance and makes the rest a scroll rather than a reflow of the whole screen.

**Rejected — an absolutely positioned popover** that disturbs no layout at all. Every card
that would host one (`.campus-map`, `.savings__panel`, the room panel) sits inside an
ancestor with `overflow: hidden`, so a popover would be clipped on exactly the narrow
viewports where the space matters most. Measured, not assumed.

## Decision 3 — what stays visible, decided per sentence and not per screen

The cut is by **what kind of claim** a sentence makes, not by how long it is:

| sentence | verdict | why |
| --- | --- | --- |
| shell footer simulation field | **untouched** | Rule 1, DoD 1. Already one line, already on every rail |
| Savings: spread across campuses | **visible** | A finding. Build Brief §18 — never present one school's numbers as the zone's |
| Savings: none of these were booked | **visible** | A finding, and the sharpest sentence on the screen |
| Savings: money qualifier | **visible, shortened** | A buyer can bank a currency figure. The only number on the app worth guarding this hard |
| Savings: what counts as empty | disclosure | Methodology |
| Savings: utilisation basis, tariff basis, trend window, energy provenance | disclosure | Methodology |
| Housekeeping: ranking basis | disclosure | Methodology |
| Housekeeping: service history, dispatch provenance | disclosure | Methodology |
| Room panel: each condition's regulatory basis | disclosure, per row | Methodology, and the largest single block in the app at 165px |
| Room panel: no camera, no image, no recording | **visible** | A differentiator and a promise about children, not a disclaimer. 64 characters |
| Dispatch: per-job alarm origin | **visible, shortened** | DoD 4. The first thing a technical evaluator checks |
| Dispatch: walking assumption, ordering basis, schedule provenance | disclosure | Methodology |
| Portfolio: ranked row summaries | **untouched** | Already concise; they are the ranking's evidence |

## Decision 4 — the count goes in the collapsed label

`Basis and assumptions (5)` rather than `Basis and assumptions`. A disclosure that does not
say how much it holds is a disclosure nobody opens, and the count is also the honest
signal that five things were folded away rather than dropped.

## Decision 5 — the primitive takes text, never builds it

`createFootnotes(mount, { label, notes })` receives strings. Every note keeps living where
it lives now — `src/data/dispatch.js`, `src/data/energy.js`, the threshold model. **A
disclosure that owned its own copy would put UI text in a `ui/` module**, which is the
inversion CLAUDE.md's data rule exists to prevent, and would make the same sentence
editable in two places.

## Definition of Done mapping

| criterion | how this change touches it |
| --- | --- |
| 1 — sensor to dashboard ≤ 30s | untouched; no data path changes |
| 2 — second school, zero new code | untouched; no school id enters a `ui/` module |
| 3 — a silent sensor is never a zero | the no-report sentences stay visible; only their derivation collapses |
| 4 — work order is not an alarm | the per-job origin sentence stays visible, shortened, never hidden |
| 5 — WCAG AA, severity as a word | every severity word stays visible. The disclosure adds `aria-expanded`, a focus ring and two new contrast pairings |
| 6 — urgency ranking matches a walk-through | untouched; the ranking's own basis is what collapses, not the ranking |

## Risks

1. **A reviewer never opens the disclosure and thinks the basis is absent.** Mitigated by
   the count in the label and by putting it directly under the figure it qualifies. Accepted:
   this is the trade the change is making, deliberately.
2. **The expand pushes the evidence list.** Bounded at 160px and measured at three viewport
   sizes in both themes.
3. **A presenter opens one mid-demo and cannot find how to close it.** The trigger stays in
   place and its chevron flips; Escape also closes.
4. **Shortening the money qualifier weakens Rule 1.** The single highest risk here. The
   shortened line must still say the readings are simulated, in words, beside the money —
   not merely rely on the footer.
5. **A note becomes unreachable by Ctrl+F when collapsed.** Real: a collapsed region is not
   searchable. Accepted because the trigger names what it holds and the count is on screen;
   the alternative is printing 488px of prose to keep Ctrl+F working.

## Open questions

1. Should the disclosure remember being open across a rail change? Leaning no — same
   reasoning as the replay anchor: changing rail is changing subject.
2. Is 160px the right bound, or should it be a fraction of the pane? A fraction is more
   correct and needs a measurement on the 1024x700 case, where the panes are already tight.
3. Does the room panel want one disclosure for all conditions rather than one per row?
   Per row is proposed because the basis differs per condition, but three rows means three
   triggers.
