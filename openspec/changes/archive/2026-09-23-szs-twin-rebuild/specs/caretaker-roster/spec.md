## ADDED Requirements

### Requirement: Caretakers are declared data, and every assignment resolves to one of them

The platform SHALL hold the people who do the work as records in the data layer, each
carrying an identifier, a display name, a trade, the schools they cover and the shift they
work, and SHALL resolve every work-order assignment to one of those records rather than to a
free-typed string.

The board the buyer is being shown exists to replace a morning walk, and a walk is done by a
named person on a shift. A work order assigned to typed text cannot be checked against who is
on duty, cannot be counted per person, and cannot be refused when it is wrong — so the screen
would show an assignment the delivered system could not honour.

#### Scenario: Assignment names a record

- **WHEN** a work order is assigned
- **THEN** the assignee is a caretaker record identifier
- **AND** the board shows that caretaker's name and trade

#### Scenario: The roster is data, not a view

- **WHEN** a caretaker is added, has a trade corrected or leaves
- **THEN** the data layer is edited and no view module changes

#### Scenario: No view names a caretaker

- **WHEN** a view module is searched for a caretaker's name
- **THEN** none is found

### Requirement: The roster carries only what dispatch needs, and nothing that identifies a real person

A caretaker record SHALL carry no value shaped like a national identity number, a personal
telephone number, a home address, a photograph or a date of birth, and the demonstration
roster SHALL be composed of plainly fictional people stated as such on the screen that lists
them.

This is a demonstration shown to a contractor who employs real caretakers, and a roster that
looks like exported staff data invites the question of whose data it is. Keeping the record
to a trade, a shift and a coverage list is also the honest shape: those three fields are
genuinely all a dispatch decision needs, so the narrow record is the correct design and not
only the safe one.

#### Scenario: The roster states that its people are fictional

- **WHEN** the caretaker list is rendered
- **THEN** it states that the people shown are illustrative and not employees

#### Scenario: No identifying field exists

- **WHEN** a caretaker record is inspected
- **THEN** it carries an identifier, a name, a trade, a coverage list and a shift, and no
  other personal field

#### Scenario: The seed check fails on an identity-shaped value

- **WHEN** a caretaker record carries a value shaped like a national identity number or a
  telephone number
- **THEN** the build fails and names the record

### Requirement: An assignment is refused with a reason rather than quietly accepted

The platform SHALL refuse to assign a work order to a caretaker who does not hold the trade
the job requires, who does not cover the school the job is at, or who is not on shift within
the job's due window, and SHALL state which of those three the refusal is about.

A board that accepts every assignment is a board that has no model of the work. The three
refusals are the three questions a supervisor actually asks before handing over a job, and
answering them on screen is the difference between a task list and a dispatch system. Stating
which rule refused is what lets the presenter override it deliberately in front of the room.

#### Scenario: A trade mismatch is refused

- **WHEN** a job requiring one trade is assigned to a caretaker of another
- **THEN** the assignment is refused and the refusal names the trade required and the trade
  held

#### Scenario: A coverage mismatch is refused

- **WHEN** a job at one school is assigned to a caretaker who does not cover it
- **THEN** the assignment is refused and the refusal names the school

#### Scenario: An off-shift assignment is refused

- **WHEN** a job due inside a window is assigned to a caretaker whose shift does not overlap it
- **THEN** the assignment is refused and the refusal names the shift

#### Scenario: A refusal changes nothing

- **WHEN** an assignment is refused
- **THEN** the work order keeps the assignee it had, and no event is recorded

### Requirement: A caretaker's load is stated as counts of open work, never as a score

The roster SHALL state, for each caretaker, the number of open work orders assigned, the
number overdue and the schools those jobs are at, and SHALL NOT render a productivity score,
a ranking of people, a completion percentage or any figure that compares one caretaker
against another.

Counting open jobs is operations. Scoring people is a claim about their performance derived
from simulated data, shown to their employer, and it is both indefensible and unnecessary —
the dispatch decision needs to know who is loaded, not who is best.

#### Scenario: The roster states open and overdue counts

- **WHEN** the caretaker list is rendered
- **THEN** each row states the caretaker's open count and overdue count

#### Scenario: No comparative figure appears

- **WHEN** the caretaker list is rendered
- **THEN** no score, rank, rating or percentage comparing caretakers is present

#### Scenario: A zero load is stated in words

- **WHEN** a caretaker has no open work
- **THEN** the row states that in words rather than printing a zero

### Requirement: Assignment is a work-order operation and never touches an alarm

Assigning, reassigning and unassigning SHALL act on the work-order ledger alone, SHALL leave
every alarm untouched, and SHALL be recorded as work-order events carrying the actor and the
instant.

Rule 4 of the working agreement, at the surface that most invites breaking it: the natural
thing to build is an "assign" button on an alarm. An alarm is a threshold crossing and has no
assignee; giving it one would make acknowledging it look like doing the work.

#### Scenario: Assigning leaves alarms untouched

- **WHEN** a work order is assigned
- **THEN** no alarm changes state

#### Scenario: The alarm surface offers no assignee

- **WHEN** an alarm is inspected
- **THEN** it offers acknowledgement and offers no assignment

#### Scenario: The assignment is recorded with its actor

- **WHEN** a work order is assigned
- **THEN** a work-order event records the assignee, the actor and the instant

### Requirement: The roster behaves identically in both modes

Caretaker records, assignment rules and refusals SHALL be the same code in demonstration and
live mode, and only the ledger's host SHALL differ.

If assignment worked in one mode and not the other, the mode toggle would be showing two
products. The rule engine and the ledgers already live in the platform module; assignment
belongs there with them rather than in whichever view happened to need it first.

#### Scenario: The same assignment is refused in both modes

- **WHEN** the same invalid assignment is attempted in each mode
- **THEN** both refuse it for the same stated reason

#### Scenario: The ledger's host is the only difference

- **WHEN** an assignment is made in live mode
- **THEN** the command is answered by the API, and the resulting event reaches the browser on
  the same stream as every other event
