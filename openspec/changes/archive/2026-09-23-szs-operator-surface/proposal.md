# szs-operator-surface

## Why

The platform is right and the surface is not. Every argument in `brief.md` is now reachable
— the taxonomy, the twin, the two ledgers, the seam, the third school — and a walkthrough
still feels like reading a specification rather than operating a building. This change is
the operator's pass over it: what a facilities supervisor does all day, made direct.

Four faults run through the whole surface.

**It explains itself instead of showing itself.** A standing scope line, a standing mode
description, a standing attribution line and a standing disclosure paragraph occupy the
frame at every moment of a twenty-minute pitch, in the region the reader's eye returns to
between every question. Each sentence was written to pre-empt an objection, and together
they crowd out the thing they are defending. The facts still have to be available — two of
them are licence conditions and one is working-agreement rule 1 — but standing prose is not
the only way to state a fact.

**It shows the implementation.** An MQTT topic on a room panel and on a device row is the
integration argument printed on the buyer's screen. The ordering rule in that topic is
genuinely load-bearing and an integrator will ask about it; a supervisor deciding whether a
toilet block needs a plumber will not.

**It makes the reader do the ranking.** A school view that lists sections worst-first and
then repeats a subset of the same ordering under "Rooms needing attention" has ranked the
same facts twice and still cannot open a room that is fine. A device list that prints a
reading and a state but no detail cannot answer the next question anybody asks, which is
"and what is it supposed to be". A calendar drawn as eight stacked week lists is not how
anybody reads a calendar.

**It couples zoom to selection.** One click both selects and flies, so the reader cannot
look at something without committing to it, cannot get back to the establishing shot once
they have orbited away, and — because only the HTML marker is wired and the mass under it
is not — cannot click the actual building.

## What changes

### The frame

- The persistent chrome becomes a single left rail: identity, the four working areas with
  their badges, and the session controls (data source, control board, theme) docked at its
  foot. The top bar keeps only what changes — the open counts, the compact source
  statement, and a Sources control.
- **Removed from the standing frame:** the scope line, the mode descriptions, the `Source`
  and `showing` labels, the standing attribution line and the standing disclosure
  paragraph.
- **Kept, in compact form:** the disclosure. Working-agreement rule 1 is not a style
  preference, and `qa/disclosure.mjs` fails the build without it. It becomes one chip that
  names the producer and, in Live, the host — `no sensor is installed` in Demo, the host
  name in Live — with the full sentence one interaction away. That chip also replaces the
  separate `Demo · in this browser` indicator, so the frame carries one statement of mode
  and source rather than two.
- **Kept, one interaction away:** the attribution. OpenStreetMap's ODbL and the Singapore
  Open Data Licence both require attribution for the footprints and the planning-area
  boundaries; dropping it would be a licence breach, not a tidy-up. It moves into a Sources
  panel reachable from every altitude, which is how every mapping product on the market
  discharges the same obligation.

### Topics

Topic strings leave every client-facing surface — the room panel, the device rows, the
control board's target note and its firing log. They remain in one place: an **Integration**
disclosure inside a device's detail, where a technical evaluator will look and a supervisor
will not. The ordering rule it demonstrates is the reason `styl/fm/+/#` works, so the fact
stays verifiable on screen; it stops being furniture.

### The map

- Picking a school's mass does what picking its marker does. The estate's meshes were never
  wired to selection, so the only way in was the label floating above the roof.
- Every scene offers a way back to its establishing shot, at every altitude.
- **Inspect and zoom become two acts.** Picking a thing's body frames it and shows its
  overview; a small inspect control on the thing itself opens its detail. That is what
  makes a NORMAL room, a NORMAL device and a NORMAL section openable at all — today detail
  is only reachable for something that is already wrong.
- The school panel lists **every** room in the open section, worst first, replacing "Rooms
  needing attention". One ordering, applied once, with nothing hidden behind being fine.

### The room

A device gets a detail card: what it measures, what it currently reads, the limit it is
judged against and that limit's published authority, its reporting interval and
missed-report count, the measured delivery figure for the last report, a trend drawn only
from held history and stating how deep that history is, and its own event log ordering the
two ledgers together without merging them. A device can also be silenced from
here, where the platform itself is the publisher — an addition, not a move, since absence is
part of the catalogue the control board has to reach.

### Operations

- The calendar becomes a month grid with a week view, the way a calendar is read.
- Two sections join it: **caretakers ordered by remaining capacity**, most free first, and
  **issues ordered by severity**, worst first.
- **Auto-assign** proposes an assignee for every unassigned job — the eligible caretaker
  with the most remaining capacity — and states its reasoning per job before it commits.
  Eligibility is the existing rule, refused with a reason: trade, cluster coverage, shift.
- Open work groups into one stop per school and one route per trade, ordered by straight
  line, carrying a parts manifest summed by part. *(Carried forward from `szs-twin-rebuild`,
  which specified these and did not build them.)*

### Caretakers and issues

Each trade takes a colour, used identically on the roster, on a job, on an issue and on the
calendar, so a reader can follow one trade across four surfaces. It is never the only
signal: the trade word sits beside it everywhere, exactly as severity does. Capacity becomes
a bar against a declared ceiling rather than a bare count. Each caretaker gets a monogram
disc, coloured by trade — **not a photograph and not a generated face**, because these are
invented people on a screen shown to a contractor who employs real ones.

### Devices

The installed list divides by sensor type, each type carrying a glyph, its measure and its
count, replacing one flat table of everything.

### Analysis

Every chart divides by school, and avoidable draw is coloured as avoidable directly on the
bars rather than being described underneath them.

## What this is not

- **Not a new tab, a new mode or a new dependency.** No framework, no TypeScript, no state
  library, no charting library, no login. The rail, the calendar grid, the trend card and
  the bars are all the same vanilla ESM and Canvas 2D the rest of the surface is.
- **Not a change to any judgement.** No threshold moves, no severity is recomputed in a
  view, no ordering is invented beside the platform's. Auto-assign proposes against the
  existing eligibility rule and the existing refusals; it does not relax them.
- **Not a relaxation of rule 1.** The disclosure gets shorter, not optional.
- **Not the removal of attribution.** It moves; it does not go.
- **Not a per-school surface.** Nothing here writes a school id into a `ui/` module.
- **Not the whole carried backlog.** Three requirements carried out of `szs-twin-rebuild`
  are carried again rather than built here, because each needs a running store to verify
  and none of them is on the operator's surface: the API rebuilding its ledgers by
  replaying recorded events, a question longer than the raw window answered from
  aggregates, and history depth beyond what a session holds. They stay out of
  `openspec/specs/` until they are true.

## What is simulated and what is real

Unchanged by this change, and restated because the surface moves: school names, addresses,
postal codes, clusters, coordinates and crests are real and public. Building footprints are
OpenStreetMap's. Everything inside a footprint — rooms, their use, their sensors, every
reading — is authored or generated. Caretakers are invented, their trade colours and
monograms are ours, and the roster says so. The tariff is a placeholder and says so. The
trade colours carry no meaning outside this product.

## What the buyer concludes

That they are looking at an operations console rather than a presentation of one. The two
tests are whether a supervisor can drive it without narration — pick a school, open a block,
look at a room that is fine, read a sensor, see who is free, assign the work — and whether
an evaluator can still find the integration argument when they ask for it. Today the first
is not possible and the second is unavoidable; this change swaps them round.

## Definition of Done criteria served

- **1, sensor-to-dashboard latency ≤ 30 s** — the measured delivery figure reaches the
  screen, on the device detail card. The envelope has carried `emittedAtMs` end to end since
  `szs-twin-rebuild`; nothing displayed it.
- **4, work order and alarm never conflated** — auto-assign, the route grouping and the
  device event log are the three places this change could most easily have broken it, and
  `qa/no-conflation.mjs` is extended to walk all three.
- **5, WCAG AA and severity as a word beside colour** — the trade colours are a new colour
  vocabulary and are audited by `qa/wcag-contrast.mjs` in both themes, each one paired with
  its trade word.
- **6, ranking matches a physical walk** — the school panel now applies the platform's
  ordering once rather than twice.

## Out of scope

- The three carried infrastructure requirements named above.
- Any change to `src/platform/rules.js`, `src/data/thresholds.js` or the roster.
- Login, roles or permissions. There is still no sign-in.
- Mobile layouts. The demonstration is driven on a laptop into a projector.
