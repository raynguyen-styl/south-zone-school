# condition-surfacing Specification

## Purpose
TBD - created by archiving change szs-conditions-one-surface. Update Purpose after archive.
## Requirements
### Requirement: A condition is rendered on at most one surface at any instant

The platform SHALL NOT display the same condition on two surfaces simultaneously. Where
one component offers a collapsed and an expanded rendering of the same conditions, the
expanded rendering SHALL replace the collapsed one rather than appear alongside it.

A reviewer walking the running demo asked "why do we show 1 thing in three places?" — the
band strip and the conditions drawer were rendering the identical twenty-one conditions
one above the other. Two renderings of one list do not make an operator twice as informed;
they make the operator check whether the two lists agree, which is work the platform
created for itself. This is also what made a second, subtler duplication invisible: a
campus row that reads like a condition row is hard to notice next to a condition row that
genuinely is one.

#### Scenario: Expanding the list stands the strip down

- **WHEN** the conditions drawer is open
- **THEN** the alert band renders no condition chips, and the drawer is the only surface
  listing conditions

#### Scenario: Collapsing the list brings the strip back

- **WHEN** the conditions drawer is closed
- **THEN** the alert band renders its chips again and the drawer lists nothing

#### Scenario: The control that opens the list survives the collapse

- **WHEN** the conditions drawer is open and the band has stood its chips down
- **THEN** the band still renders its counts and the control that closes the drawer, so
  the drawer can always be dismissed from the surface that opened it

#### Scenario: The unreplayable caveat is never stood down with the chips

- **WHEN** the twin is being replayed and the conditions drawer is open
- **THEN** the statement that conditions are not being replayed is still visible, because
  a caveat that disappears when a list collapses is a caveat that was not made

### Requirement: A count is stated once per screen

Where two surfaces visible at the same time both know a count, only one SHALL print it.

The count `24 active · 24 unacknowledged · 1 not reporting` appeared three times at once —
band head, drawer head and status bar. A number printed three times invites a reader to
look for the difference between the three.

#### Scenario: The drawer does not restate the band's counts

- **WHEN** the conditions drawer is open beneath the alert band
- **THEN** the drawer header states its title and its close control, and does not print
  the active, unacknowledged or not-reporting counts that the band above it is showing

#### Scenario: The persistent ledger keeps its own copy

- **WHEN** any rail is shown
- **THEN** the status bar states the condition counts, because it is the copy that is
  present when neither the band's attention nor the drawer is engaged

### Requirement: An overlay never leaves the content beneath it partly readable

A panel drawn over a view SHALL either cover what is beneath it or sit beside it, and
SHALL NOT leave a partially visible list bleeding out at its edge.

The drawer overlapped the ranked campus list by 408px, so every campus row was sliced
mid-word. Two lists of near-identical rows, one of them cut in half, is what produced the
impression of the same thing rendered twice badly.

#### Scenario: No row behind the drawer is shown cut

- **WHEN** the conditions drawer is open over a rail carrying its own list
- **THEN** no row of the underlying list is rendered partly visible at the drawer's edge

### Requirement: A surface that names a different entity reads differently

Where the platform lists campuses and also lists conditions, the campus rendering SHALL
NOT be phrased as a condition. A campus row SHALL state how many conditions the campus
holds and where the most urgent one is, and SHALL NOT quote that condition's reading.

The campus list answers *where do I go*; the conditions list answers *what will I find*.
The campus row was built from `${worst.location} — ${worst.summary}`, which is the
condition's own sentence, so the two lists were indistinguishable although one held 48
campuses and the other held 21 conditions across 16 of them. Thirty-two of those campus
rows report that everything is fine, which is a fact no conditions list can carry.

#### Scenario: A campus with several conditions states the number and the worst place

- **WHEN** a ranked campus holds more than one open condition
- **THEN** its summary states the count of conditions and names the room holding the lead
  condition, and states no reading, threshold or measured value

#### Scenario: A campus with one condition still states a count

- **WHEN** a ranked campus holds exactly one open condition
- **THEN** its summary states that it holds one condition and names that condition's room

#### Scenario: A healthy campus is unchanged

- **WHEN** a ranked campus holds no open condition
- **THEN** its summary states that its sensors are reporting and nothing is above
  threshold, or that it is not yet instrumented, as before

#### Scenario: The distinguishing token cannot be clipped away

- **WHEN** a campus row is truncated by the width available to it
- **THEN** the count of conditions remains visible, because it leads the string rather
  than trailing it

### Requirement: The condition counts are stated continuously in the header

The platform SHALL state the number of active conditions, the number unacknowledged, and
the number not reporting, in the application header, on every rail, without any
interaction. That statement SHALL be the control that opens the full list.

The counts were on a 76px strip that also showed three of twenty-four conditions. The
counts are what earns permanent space, because they are complete — nothing is elided and
there is no "and more". A sample of three does not earn it, because seeing the rest
already costs the same click that a header control costs.

#### Scenario: The counts are present on every rail without interaction

- **WHEN** any rail is opened
- **THEN** the active, unacknowledged and not-reporting counts are visible in the header
  without expanding, hovering or scrolling

#### Scenario: The counts are the control that opens the list

- **WHEN** the reader activates the header's condition counts
- **THEN** the conditions drawer opens, and activating it again closes it

#### Scenario: The counts state their words

- **WHEN** the counts are shown
- **THEN** each is accompanied by its word — active, unacknowledged, not reporting — and
  no count is rendered as a bare numeral distinguished only by colour

#### Scenario: A count of zero is not printed

- **WHEN** no condition is unacknowledged
- **THEN** the header states that all are acknowledged rather than printing a zero, and
  when no sensor is silent the not-reporting count is omitted rather than shown as zero

#### Scenario: No rail spends permanent height on a sample of conditions

- **WHEN** any rail is shown and the drawer is shut
- **THEN** no strip of individual conditions occupies the layout above the view

