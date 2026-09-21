## Context

The alert band is a `--band-h` (76px) grid row on every rail, showing three of twenty-four
conditions plus a count and a toggle. The counts are what needs permanent space; the
three-chip sample does not, because seeing the rest already costs a click.

`szs-conditions-one-surface` has just made the band stand its chips down whenever the
drawer is open. This change finishes that thought: if the chips are the part that yields,
they are the part that can go.

## Goals / Non-Goals

**Goals:**

- The three counts are visible continuously, on every rail, without opening anything.
- The drawer opens from the header with the same contract the band's toggle had.
- The replay caveat stays visible without interaction.
- Every rail gains 76px.

**Non-Goals:**

- Changing the drawer. It keeps all conditions, each with its severity word.
- Changing what is counted or any figure.
- Keeping a sample of conditions visible. That is the cost, and it is accepted.

## Decisions

### 1. The control is a button in the header, not a status-bar field

The status bar already prints the counts and would have been free. It is the wrong home:
it is a ledger of ambient facts — clock, interval, theme — read when someone goes looking,
and nothing in it is interactive. The conditions control is the one thing on this surface
a reader acts on without being asked, and burying an alarm affordance in a 30px strip of
grey monospace at the bottom of the screen inverts its priority.

The header is where the other global control already lives. The counts sit beside the
theme toggle, which is the only other thing in the header that does something.

The status bar keeps its own copy of the counts, as decided in
`szs-conditions-one-surface` design decision 2 — it is the copy present when the header
is not where the reader is looking.

### 2. The counts keep their words

`24 ACTIVE · 24 UNACKNOWLEDGED · 1 STALE`. Not `24 / 24 / 1`, and not three coloured
numerals. DoD 5 is about severity, and STALE in particular is a severity word — a count
of silent sensors rendered as a bare digit beside two other bare digits is exactly the
reading DoD 3 exists to prevent.

`ALL ACKNOWLEDGED` still replaces the unacknowledged count when it is zero, and the stale
count is still omitted rather than printed as zero, per the repository's rule that a zero
is suppressed and not shown.

### 3. The replay caveat goes where the counts went

`SHOWING NOW — not the report being replayed` was rendered into the band in all three of
its states. It moves into the header beside the control, visible whenever the twin is
scrubbed and without opening anything.

Rejected: leaving it only in the drawer. A caveat a reader must open a panel to find is a
caveat that was not made — the same argument that put the simulation disclosure in the
status bar rather than the README.

Rejected: leaving it only on the room panel, which already says conditions cannot be
reconstructed. That sentence is about the panel's own contents. The counts in the header
are a separate claim and need their own qualifier.

### 4. The module keeps its name for now

`alertBand.js` no longer renders a band. Renaming it touches every importer and every
test that names it, in a change whose subject is layout — so the rename is left out
deliberately rather than smuggled in. Noted as a follow-up.

## Risks / Trade-offs

- **A reader loses the at-a-glance sight of which conditions are worst.** Accepted and
  stated in the proposal. Mitigated: the counts are continuous and complete, the drawer
  is one click, and the portfolio's ranked list already names the worst campus and room
  without any interaction at all.
- **The header is 52px and now holds four things.** The zone line is the flexible one and
  must be allowed to shrink; the caveat is long and only appears while replaying, which is
  exactly when the header is most crowded. Must be measured at 1280 and below, not assumed.
- **Removing a grid row changes every rail's available height at once.** Anything that was
  measured against the old height — the smoke checks that assert no page scroll, the
  footnote's `22vh` bound — gets more room, not less, so the risk is a layout that was
  relying on being cramped. Measure all five rails.
- **Several tests reach for `.alert-band` by name.** Each must be re-read: some are
  asserting the counts exist, which is still true somewhere else, and some are asserting
  the strip, which is the thing being removed.
