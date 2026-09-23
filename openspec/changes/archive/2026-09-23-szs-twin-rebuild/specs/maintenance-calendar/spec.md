## ADDED Requirements

### Requirement: Planned work is scheduled on a calendar the reader can see and move

The platform SHALL hold planned maintenance as dated visits, each naming the school, the
trade, the task and the interval that generates it, and SHALL render them on a calendar that
shows a week and a month and allows a visit to be moved to another date.

The contractor's year is already a calendar: quarterly tank inspections, termly lamp sweeps,
annual pump services. A platform that only shows what is wrong right now is arguing against
half of what the buyer does. Showing the planned year beside the live faults is what makes
the case that both come off one board.

#### Scenario: The calendar shows the planned year

- **WHEN** the calendar is rendered
- **THEN** each planned visit appears on its due date with its school, trade and task

#### Scenario: A visit can be moved

- **WHEN** a planned visit is moved to another date
- **THEN** the calendar shows it on the new date
- **AND** an event records the old date, the new date, the actor and the instant

#### Scenario: The generating rule is stated

- **WHEN** a planned visit is inspected
- **THEN** it states the interval that generated it rather than appearing as a bare date

### Requirement: A planned visit becomes a work order when it falls due, and not before

The platform SHALL raise a work order from a planned visit when the demonstration instant
reaches its due date, SHALL NOT create that work order in advance, and SHALL carry the visit's
identifier onto the work order so the board can say where the job came from.

A calendar that writes every future visit into the work board as an open job makes the board
useless: it would open with a year of work in it and the six real faults would be invisible.
Raising at the due date is also what the delivered system would do, and the link back to the
visit is what lets the board distinguish planned work from a fault without a separate list.

#### Scenario: A future visit raises nothing

- **WHEN** a visit is dated after the current instant
- **THEN** no work order exists for it

#### Scenario: A visit falling due raises one work order

- **WHEN** the instant reaches a visit's due date
- **THEN** exactly one work order is raised, carrying the visit's identifier

#### Scenario: The board says where a planned job came from

- **WHEN** a work order raised from a visit is shown on the board
- **THEN** it states that it is planned work and names the visit

#### Scenario: A moved visit does not raise twice

- **WHEN** a visit that has already raised a work order is moved
- **THEN** no second work order is raised for the same visit occurrence

### Requirement: Planned work and alarm-driven work are shown together and stay distinguishable

The calendar and the board SHALL show planned work beside work raised from alarms, SHALL mark
which is which by a word rather than by colour alone, and SHALL NOT merge them into one
undifferentiated list of tasks.

The argument the demonstration makes is that one board carries both. The risk it runs is that
a buyer concludes the platform cannot tell them apart — which would mean it cannot report on
reactive versus planned load, the number their own contract is measured on.

#### Scenario: Origin is stated as a word

- **WHEN** a job is rendered on the board or the calendar
- **THEN** it states whether it is planned or raised from a condition, in document text

#### Scenario: Both kinds are counted separately

- **WHEN** the operations tab states its totals
- **THEN** planned and condition-raised work are counted separately as well as together

### Requirement: The calendar schedules against caretaker availability

The calendar SHALL show, for any day, which caretakers are on shift and how many jobs each
already holds that day, and SHALL apply the same assignment rules the board applies when a
visit is assigned from the calendar.

A schedule that ignores who is available is a wall planner. The value of putting the planned
year beside the roster is that the supervisor can see the week where three quarterly
inspections land on the one plumber, which is a decision they make today on paper.

#### Scenario: A day states who is on shift

- **WHEN** a day is inspected
- **THEN** the caretakers on shift that day are listed with their job counts for that day

#### Scenario: Assigning from the calendar obeys the same rules

- **WHEN** a visit is assigned to a caretaker from the calendar
- **THEN** the trade, coverage and shift rules are applied and a refusal states which failed

#### Scenario: A day with nobody on shift says so

- **WHEN** a day has no caretaker on shift
- **THEN** the day states that in words rather than showing an empty list

### Requirement: The calendar shows no date the platform did not schedule

The calendar SHALL render only visits the platform holds and work orders the ledgers hold,
and SHALL NOT fill an empty week with illustrative entries, sample appointments or placeholder
work.

A calendar populated to look busy is the most convincing kind of fiction, because a reader
checks a calendar by scanning for density rather than by reading entries. An empty February
is a truthful February, and the screen can say why it is empty.

#### Scenario: An empty period says what it means

- **WHEN** a rendered period holds no visits and no work orders
- **THEN** the calendar states that nothing is scheduled in that period

#### Scenario: Every rendered entry resolves to a held record

- **WHEN** an entry is activated
- **THEN** it resolves to a planned visit or a work order the platform holds
