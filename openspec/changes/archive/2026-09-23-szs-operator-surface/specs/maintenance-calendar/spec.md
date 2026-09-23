## MODIFIED Requirements

### Requirement: Planned work is scheduled on a calendar the reader can see and move

The platform SHALL hold planned maintenance as dated visits, each naming the school, the
trade, the task and the interval that generates it, and SHALL render them on a calendar that
shows a month as a grid of weeks and days, offers a week view of the same visits, and allows
a visit to be moved to another date. Each visit SHALL carry its trade's colour and its
trade's word. The month SHALL be drawn in full, including days with nothing on them.

The contractor's year is already a calendar: quarterly tank inspections, termly lamp sweeps,
annual pump services. A platform that only shows what is wrong right now is arguing against
half of what the buyer does. Showing the planned year beside the live faults is what makes
the case that both come off one board.

A calendar is read by shape. Eight stacked week lists carry the same dates and cannot be
read that way at all — a reader cannot see that the third week of term is empty and the
fourth has five visits in it, which is the only question anybody brings to a maintenance
calendar. A grid is not decoration here; it is the thing that makes the data legible.

**Drawing the empty days is the point, not a cost.** The existing reasoning stands: a
calendar populated to look busy is the most convincing kind of fiction, because a reader
checks a calendar by scanning for density rather than by reading entries. A grid shows
emptiness more honestly than a list did, and a month with four visits should look like a
month with four visits.

#### Scenario: The month is a grid

- **WHEN** the calendar is rendered
- **THEN** the month is drawn as weeks of days, and every day in the month has a cell,
  including days carrying no visit

#### Scenario: The calendar shows the planned year

- **WHEN** the calendar is rendered
- **THEN** each planned visit appears in the cell for its due date with its school, trade and
  task

#### Scenario: A week can be read on its own

- **WHEN** the week view is opened
- **THEN** it shows the same visits for that week, from the same data, with no second
  ordering

#### Scenario: Trade colour is paired with the trade word

- **WHEN** a visit is rendered
- **THEN** its trade's word is in the document text beside its trade's colour

#### Scenario: A visit can be moved

- **WHEN** a planned visit is moved to another date
- **THEN** the calendar shows it on the new date
- **AND** an event records the old date, the new date, the actor and the instant

#### Scenario: The generating rule is stated

- **WHEN** a planned visit is inspected
- **THEN** it states the interval that generated it rather than appearing as a bare date

#### Scenario: An empty month is empty rather than filled

- **WHEN** a month holds no planned visit
- **THEN** the grid is drawn with every day empty and states that nothing is scheduled,
  rather than showing visits that were not scheduled
