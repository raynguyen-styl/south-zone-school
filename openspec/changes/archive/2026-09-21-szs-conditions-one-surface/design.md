## Context

The application renders a condition on two surfaces — the alert band strip and the
conditions drawer — and both are visible simultaneously when the drawer is open. A third
surface, the portfolio's ranked list, renders a *different* entity (a campus) using a
condition's own sentence, so all three read as one list shown three times.

Measured on the running build: 21 conditions across 16 campuses, 48 campus rows of which
32 are clean, drawer overlapping the ranked list by 408px, and the count triple printed
in three places at once.

The governing rule this violates is not written down anywhere yet, which is why the
defect was able to accumulate in four separate commits without anyone catching it. This
change writes it down.

## Goals / Non-Goals

**Goals:**

- One entity is rendered on at most one surface at any instant.
- A surface that names a different entity must read differently enough that a reviewer
  glancing at both cannot mistake one for the other.
- An overlay never leaves a partially-visible list bleeding out from behind it.
- A count is stated once per screen, not once per component that happens to know it.

**Non-Goals:**

- Removing the ranked campus list. It carries 32 campuses no conditions list can show,
  DoD 6 is measured on it, and its grain (one row per campus) is the correct grain for
  dispatch. See the proposal.
- Removing the band strip. It is the only persistent alert signal on four of five rails.
- Changing what counts as a condition, any threshold, the topic contract, or any figure.
- Making the drawer permanently open on Portfolio. A drawer that cannot be closed is not
  a drawer, and permanently covering the rail's primary content with an overlay trades
  one presentation defect for a worse one.

## Decisions

### 1. The band collapses to its head while the drawer is open

The band and the drawer are one component at two densities, so the rule is *the denser
one wins and the other stands down*. While `drawerOpen`, the band renders its head —
counts, replay caveat, toggle — and omits the chip row entirely.

Rejected: hiding the *band* wholesale. The head carries the toggle that closes the
drawer and the replay caveat that must never be unsaid; removing it would strand both.

Rejected: hiding the *drawer* and making the strip scroll. Twenty-one conditions in a
one-row horizontal scroller is the problem the drawer was built to solve.

### 2. The drawer header states the title, not the counts

With the band head visible directly above it, the drawer restating
`24 active · 24 unacknowledged · 1 not reporting` is a second printing of a number the
reader is already looking at. The band keeps it, because the band is the surface that
persists when the drawer is shut. The drawer keeps its title and its close control.

The status bar keeps its own copy. That is deliberate and is not a third printing in the
same sense: the status bar is the persistent ledger read across every rail, it is the
only copy visible when both band and drawer are absent from the reader's attention, and
it is the surface a presenter points at to say "this is live".

### 3. A campus row states a count and a place, never a reading

`rowSummary` returns:

| Conditions | Summary |
| --- | --- |
| 0, instrumented | `All sensors reporting, nothing above threshold` (unchanged) |
| 0, not instrumented | `Not yet instrumented` (unchanged) |
| 1 | `1 condition · Washroom A1-05` |
| n > 1 | `n conditions · worst in Washroom A1-05` |

The reading — `flow lpm 9.4 L/min against 5 L/min` — moves out of the campus row and
stays in the drawer and the room panel, which are the surfaces that describe a
condition. The division of labour becomes legible: **the campus list answers *where do I
go*, the conditions list answers *what will I find*.**

The room is still named, because `openspec/specs/condition-drill-down` requires the row
to name the room its click opens, and a test asserts `rowDestination` equals the room
`rowSummary` displays. That property is preserved, not weakened — it is now the only
location in the string, so it cannot drift.

### 4. The overlay contains itself

The drawer is `position: absolute` over the view. The defect is not the overlay, it is
that the content beneath it is wider than it and shows through at the seam, sliced
mid-word. The drawer gets a containing backdrop so nothing behind it is half-read.

## Risks / Trade-offs

- **The campus row loses the reading, which some reviewers liked.** Mitigated: the
  reading is one click away in the room panel, and it is still on screen in the band
  chip and the drawer. The row gains a fact it never had — *how many* conditions — which
  is what a dispatcher actually ranks on.
- **Collapsing the chips changes the band's height while the drawer is open**, and the
  band has a reserved height (`--band-h: 76px`) that several smoke checks measure. The
  head must keep that reservation so the view below does not jump. This is the most
  likely way to break the build and must be measured, not assumed.
- **Roughly 27 test references and 16 smoke checks touch the ranked row wording.** They
  are assertions about the old sentence, and each must be re-read rather than
  bulk-replaced — some of them are asserting the drill-down property, not the wording,
  and those must keep passing unchanged.
- **The `· N more` tail disappears.** It was the only marker distinguishing a campus row,
  and it was also the thing the overlay clipped first. The new wording leads with the
  count, so the distinguishing token is now at the start of the string where a clip
  cannot take it.
