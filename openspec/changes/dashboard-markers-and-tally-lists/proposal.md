# Proposal — dashboard-markers-and-tally-lists

## Why

Ray reviewed the flat Dashboard and the estate-marker design board
(`design/estate-markers.html`) on 24 September 2026 and asked for that design at every
altitude, for the frame to stop narrating itself, and for the counts in the band to be
something a presenter can act on rather than only read. The plates, words and inspect
buttons printed on every plan make a busy estate look like a wall of labels; the control
board still behaves like the drawer it used to be; and the band says *two critical* without
offering a way to get to either of them.

`brief.md Part 03 — Portfolio, school and room are the same twin, viewed at different
distances` is served better by this, not less: moving between altitudes becomes a zoom the
reader watches rather than a redraw, and every altitude reads the same way — status as
colour and shape, counts as badges, the name one hover away.

## What Changes

- **The estate markers lose their plates.** An onboarded school is its crest in a status
  ring, with count badges at fixed corners: solid for critical (top right), outlined for
  warning (bottom right), dashed for not reporting (bottom left). No badge means nothing is
  open. The name, cluster and counts in words come up on hover or keyboard focus. Where two
  markers collide they lift onto a short stem and fan apart; ground points never move.
- **The same design at every other altitude.** A block on the site plan and a room on the
  floor plan keep their status tint and hatch, carry the same badges at their centre, and
  name themselves on hover. A device on the room plan is its icon in a status ring with a
  corner dot for its state; its reading, its word and its missed-report count move into the
  hover card. The floor picker shows each level's badges. No plan prints a label, a code, a
  severity word or a reading as standing text.
- **The severity word stays on the screen, in the panel.** The side panel, which cannot be
  hidden, lists every school, block, room or device at the current altitude with its word,
  and every marker's accessible name carries the word and the counts. Definition of Done
  criterion 5 is met by the panel beside the plan rather than by print on the plan.
- **Moving between altitudes zooms.** Activating a school, block or room zooms into it;
  a breadcrumb, the Dashboard area or a level change zooms or cross-fades back. Reduced motion
  removes the animation and nothing else.
- **The inspect control goes, everywhere on the Dashboard.** Activating a thing opens it.
  The panel opens with a summary of the place on screen, and a device's detail is shown when
  the device is selected.
- **Crests in the school lists.** The ranked list and the catalogue carry each school's
  crest, as the control board already does.
- **The control board is a panel, not a drawer.** Its close button and its coverage line
  ("0 of 32 fired this session · …") go. The target is chosen school → section → **level →
  room** → device, so a presenter can point at a floor and a room directly. The "Or any"
  random-device picker goes.
- **The band's counts open lists.** Critical, Not reporting, Warning, Work open and Overdue
  each open a list of the alarms or jobs behind the figure, and activating one takes the
  reader to its room on the Dashboard.
- **The frame stops saying it is simulated.** Every caption, note and qualifier that
  describes the product as generated, synthetic, illustrative or not real is removed: the
  generated-interior caption on the plans, the provenance lines under the licences, the
  analysis window's generated-share note, a reading's "This reading is simulated", the
  caretaker and dispatch provenance notes, and the onboarding sequence's provenance
  paragraph. The source sentence in the session menu stops saying "no sensor is installed"
  and says what drives the readings. **BREAKING** for CLAUDE.md rule 1 as written, which
  this change rewrites.

### What stays, and why

- **The data-source word in the clock line** — `Demo`, or `Live` and its host. It is one
  word, it is not a disclaimer, and it is what stops a screenshot of generated readings
  from being read as a live estate. Removing it too would make the demonstration
  misrepresent itself to the buyer, which the rest of this list does not.
- **The licence row in the session menu.** OpenStreetMap's ODbL and the Singapore Open Data
  Licence require attribution; that is a legal obligation, not a disclosure, and a layout
  request cannot discharge it.
- **The stream-state words** ("stream stopped", "waiting for the first report"). They say
  what the feed is doing, not what the product is.

### What is real and what is simulated

Unchanged by this change: school names, addresses, coordinates, crests, planning-area
boundaries and building footprints are real and public. Rooms, their use, their furniture,
their sensors, every reading, every caretaker and every job are authored or generated. The
package files still record that, and a package's exported plan sheet still prints it; what
changes is only that the application's screens no longer caption it.

### Out of scope

- The package data, the package validator's provenance check and the plan sheet a package
  exports. They are files, not the screen.
- The quality field on every reading (`measured` or `simulated`), on the bus, in the store,
  in ClickHouse and as a column of the analysis export. It is the data contract, not copy.
- The Devices tab's own detail link, which is a labelled link rather than an inspect glyph.
- Any change to the rule engine, the ledgers, the roll-up, the seam or the API.

## What the buyer concludes

A plan that reads at a glance: where the trouble is, how much of it, and — one hover
away — what it is called. A presenter who can go from *two critical* in the band to the
room holding them in one click, and a control board that points at a floor and a room the
way the buyer would describe them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard-plan-2d`: badges and hover cards replace standing words at every altitude; the
  severity word lives in the panel; inspect is removed; moving between altitudes zooms; the
  generated-interior caption goes; the school lists carry crests.
- `estate-scene`: plates replaced by crest markers with badges and a hover card; colliding
  markers lift and fan instead of moving plates; the severity-word requirement moves to the
  panel and the accessible name.
- `control-board`: the coverage meter is removed; the target is chosen down to level and
  room; the random-of-a-type picker and the close control are removed.
- `workspace-navigation`: the tally's cells open lists that navigate; the data-source
  statement no longer requires the session menu's sentence to say no sensor is installed.
- `source-disclosure`: the per-figure simulation qualifiers are removed; the source word and
  the attribution row stay; the durable-phrase gate checks the phrases that remain.
- `basis-disclosure`: the simulation claim is the data-source word alone.
- `caretaker-roster`: the roster no longer states on screen that its people are fictional;
  the record is still restricted to non-identifying fields.
- `work-dispatch-board`: the parts manifest no longer states that its catalogue is
  representative.
- `savings-analysis`: the export carries the data-source word instead of the generated-rows
  sentence and share.
- `school-package`: the representative-arrangement statement is required of the package and
  its plan sheet, not of every screen drawn from it.

## Impact

- `src/ui/plan/` — a marker overlay shared by all four plans, the zoom motion, and the
  estate, site, floor and room plans rebuilt around it.
- `src/ui/views/dashboard.js`, `src/ui/controlBoard.js`, `src/ui/navbar.js`,
  `src/ui/shell.js`, `src/main.js`, `src/ui/deviceDetail.js`, `src/ui/onboarding.js`,
  `src/ui/views/analysis.js`, `src/ui/views/operations.js`.
- `src/data/sources.js`, `src/app/source.js`, `src/app/transport/modes.js`.
- `src/styles/components.css`, `src/styles/layout.css`, `src/theme/tokens.css` (marker and
  badge sizes).
- `qa/smoke.mjs`, `qa/disclosure.mjs`, `qa/wcag-contrast.mjs`; `test/seam.test.js`.
- `CLAUDE.md` rule 1, `README.md`, `openspec/config.yaml`.
