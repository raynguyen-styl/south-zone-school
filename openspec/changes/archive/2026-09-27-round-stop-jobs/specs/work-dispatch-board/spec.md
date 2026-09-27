## ADDED Requirements

### Requirement: A stop on a round opens to the jobs it holds

Each stop on a round SHALL be a disclosure that, when activated, lists the open jobs of that
round's trade at that school, earliest due first, and closes again when activated a second
time. Each listed job SHALL state in words what the job is, the room it names, its priority,
who it is assigned to or that nobody is yet, that it is overdue when it is, and the parts it
needs when it needs any. Each listed job SHALL offer a control that brings that job's row on
the work board into view with focus on it, and a control that opens the room the job names on
the dashboard. The stop SHALL carry no control that assigns, starts or closes a job, and no
alarm. A stop the reader has opened SHALL stay open across repaints until the reader closes it
or the stop leaves the round. The work-board row a job was followed to SHALL stay marked across
repaints until the reader acts elsewhere on the panel. Every row on the work board SHALL be
reachable by scrolling the panel; no section of the panel SHALL be shrunk to fit the screen. The
Rounds section's note SHALL tell the reader that a stop opens to its jobs.

A count of jobs at a school says how much is waiting there and not what. The reader of a round
is deciding who takes the van, and that decision needs the jobs by name — `brief.md Part 01 —
1 · A caretaker gets a work order, not a data dump`. The board stays the one place a job is
changed, so the round remains a reading of the work rather than a second board to keep in
step.

#### Scenario: Opening a stop lists its jobs

- **WHEN** a round's stop at a school holding two open jobs of that trade is activated
- **THEN** both jobs are listed under the stop, earliest due first, each naming the job, its
  room, its priority and its assignee or that it is not assigned yet

#### Scenario: A stop lists only its own trade and school

- **WHEN** a school holds open jobs of two trades
- **THEN** each trade's stop at that school lists only that trade's jobs

#### Scenario: A job with no parts prints nothing about parts

- **WHEN** a listed job carries no part
- **THEN** no parts line and no zero is shown for it

#### Scenario: A listed job leads to its row on the work board

- **WHEN** a listed job's work-board control is activated
- **THEN** that job's row on the work board is in view and holds focus

#### Scenario: The followed row stays marked through a repaint

- **WHEN** a job has been followed to the work board and the next report repaints the screen
- **THEN** the same row is still marked, until the reader acts elsewhere on the panel

#### Scenario: Every job on the board can be reached

- **WHEN** the board holds more jobs than fit on the screen
- **THEN** the panel scrolls to every one of them, and the board's list is not clipped

#### Scenario: A listed job leads to its room

- **WHEN** a listed job's room control is activated
- **THEN** the dashboard opens at the school and room the job names

#### Scenario: An opened stop survives a repaint

- **WHEN** a stop is open and the next report repaints the screen
- **THEN** the stop is still open

#### Scenario: The round changes no job and no alarm

- **WHEN** the controls of an opened stop are examined
- **THEN** none assigns, starts or closes a job, and none acknowledges an alarm
