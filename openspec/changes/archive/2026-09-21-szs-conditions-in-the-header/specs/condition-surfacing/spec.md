# condition-surfacing

## ADDED Requirements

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
