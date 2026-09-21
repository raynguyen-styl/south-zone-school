# per-campus-savings Specification

## Purpose
TBD - created by archiving change szs-brief-parity. Update Purpose after archive.
## Requirements
### Requirement: The energy picture is available per campus, not only for the estate

`store.energy()` SHALL return, alongside the estate totals it returns today, a breakdown by
campus carrying each campus's draw, its wasted draw and the number of rooms in its figure.

Build Brief §19 makes this an acceptance sentence: *"I can show the second school's
principal exactly what the first one saved, in the first one's own numbers."* The
accumulation already iterates campus by campus and discards the boundary at the end; the
requirement is to keep what is already being computed.

#### Scenario: Each campus appears with its own figures

- **WHEN** the energy picture is computed
- **THEN** it includes one entry per campus that has at least one reporting device counted
  in the estate figure, each carrying that campus's own draw, wasted draw and room count

#### Scenario: The breakdown sums to the estate figure

- **WHEN** the per-campus entries are summed
- **THEN** the totals equal the estate-wide figures reported alongside them

#### Scenario: A campus with nothing wasted is not listed as zero

- **WHEN** a campus has no room counted as wasting
- **THEN** it carries no wasted figure rather than a zero, consistent with the rule that
  zero values are suppressed and empty states say what they mean

#### Scenario: A campus onboarded during the session appears like any other

- **WHEN** a campus is added while the application is running and its devices report
- **THEN** it appears in the breakdown on the same terms as a campus under contract

### Requirement: The savings screen states the spread across campuses, not a single figure

The savings screen SHALL present the range of the per-campus figures alongside the estate
total, and state how many campuses the figure covers.

Build Brief §18 closes the Definition of Done with the habit this requirement enforces:
*"never present the pilot school's numbers as the zone's numbers … quote the range, not the
average of one."* A single estate number invites the question *"is that typical?"* and
cannot answer it.

#### Scenario: The range is shown with the total

- **WHEN** the savings screen renders with more than one campus reporting
- **THEN** it shows the highest and lowest per-campus wasted figure and the number of
  campuses counted, beside the estate total

#### Scenario: One campus is not described as a range

- **WHEN** only one campus is counted
- **THEN** the screen names that campus rather than presenting its figure as an estate
  range

### Requirement: Selecting a campus carries through to the rate arithmetic

When a campus is selected on the savings screen, the money arithmetic SHALL use that
campus's figures and name the campus in its result sentence.

The screen's refusal to name a currency until the buyer types a rate is what makes the
figure credible. A selection that changes the headline but not the arithmetic would leave
the strongest sentence in the product describing the estate while the screen describes one
school.

#### Scenario: The arithmetic follows the selection

- **WHEN** a campus is selected and a rate has been entered
- **THEN** the result sentence is computed from that campus's wasted draw and names the
  campus

#### Scenario: Clearing the selection returns to the estate

- **WHEN** the selection is cleared
- **THEN** the arithmetic returns to the estate figure and the sentence no longer names a
  campus

#### Scenario: No money appears until a rate is entered

- **WHEN** a campus is selected and no rate has been entered
- **THEN** no monetary figure appears anywhere on the screen, for the campus or the estate

#### Scenario: The basis of the figure is stated for a campus as it is for the estate

- **WHEN** a campus's figures are shown
- **THEN** the screen states the same basis it states for the estate, so that a figure
  attached to a named school carries its own provenance

