# The conditions band becomes a control in the header

## Why

The alert band is a full-width strip holding three condition chips, a count, and a
control that opens the drawer. It occupies `--band-h` — 76px — of every rail, on all
five, permanently.

Asked for directly: *"can we only show button [23 ACTIVE 23 UNACKNOWLEDGED 1 STALE] and
move it in to the header near the [dark/light] button"*.

It is the right call, and the reason is the arithmetic. The strip shows **three** of the
current twenty-four conditions. To see the rest a reader opens the drawer, which is the
same gesture they would make from a header button — so the strip is spending 76px on
every rail, forever, to save one click on a partial list. On a 720p projector that 76px
is the difference between the ranked list ending above or below the fold, and the
density review earlier in this project was fought over less.

The counts are the part that earns permanent space. `24 ACTIVE · 24 UNACKNOWLEDGED ·
1 STALE` is a complete statement — nothing is elided, there is no "+21 more" — and it is
the thing a reader needs continuously. The conditions themselves are a click away.

## What changes

1. **The band region is removed from the shell grid**, and its 76px row with it. Every
   rail gains that height.
2. **A control appears in the header, beside the theme toggle**, stating the three counts
   and opening the conditions drawer. It is the same toggle the band's `+N more` was,
   with the same `aria-expanded` / `aria-controls` contract.
3. **The replay caveat moves with the counts.** `SHOWING NOW — not the report being
   replayed` was on the band. A scrubbed twin beside an unqualified condition count reads
   as one moment, and it is not one — so the sentence goes where the counts went and
   stays visible without opening anything.
4. **The chips go.** With them go `.alert-chip` on the band and the quiet-state strip.

## Impact

- `src/ui/shell.js` — header gains two mounts, the band region goes.
- `src/ui/alertBand.js` — renders a compact control instead of a strip; the drawer is
  unchanged.
- `src/styles/layout.css` — the grid loses a row.
- `src/styles/components.css` — the control's appearance; the chip rules go.
- `openspec/specs/trace-replay/` — the caveat's home is named in a scenario.
- `openspec/specs/condition-surfacing/` — the counts' home is named.
- Tests and smoke checks that reach for the band by name.

## What this does not do

- It does not change what is counted, any threshold, or any figure. The baseline must
  report `BASELINE UNCHANGED`.
- It does not touch the drawer, which keeps every condition, each with its severity word.
- It does not remove a statement. The caveat is rehomed, not dropped.

## The cost, stated plainly

A reader loses the at-a-glance sight of **which** three conditions are worst. They keep
the counts, continuously, and every condition is one click away. That is the trade being
made deliberately, not a side effect.
