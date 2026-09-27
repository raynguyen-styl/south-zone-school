# work-dispatch-board Specification

## Purpose
Open work as an assignable, routable morning: who does it, in what order, carrying what
parts. The answer to the alarm, and deliberately a different entity from it.

## Requirements

### Requirement: Every job on the board was raised by a visible action, and the board says which one

The platform SHALL record, on every work order, the action that raised it, being an
operator action, a control board injection, or planned work seeded at boot, and the
dispatch board SHALL state that origin on the job. No work order SHALL be created by a
scripted scenario fired at start-up.

The board this one replaces opened with jobs a script had written, so the honest answer to
where a job came from was that we typed it in. A buyer who can trace every job back to a
reading somebody watched cross a threshold, or to a person who pressed something, reads the
board as an operational surface; a board whose jobs appear from nowhere reads as a slide
with buttons on it.

#### Scenario: A job raised from a condition names the operator and the condition

- **WHEN** an operator raises a work order from an active condition
- **AND** the job is shown on the board
- **THEN** the job states the role that raised it and the condition it was raised from

#### Scenario: Nothing on the board at boot claims an origin it does not have

- **WHEN** the application finishes booting
- **THEN** every open work order carries the planned origin and is marked planned
- **AND** no job on the board references a condition that no visible action raised

#### Scenario: The board can be filtered to what this session produced

- **WHEN** the board is filtered to jobs raised since the application started
- **THEN** each remaining job names the action that raised it, and the jobs seeded as
  planned work are removed by the filter

### Requirement: The board carries work-order operations only

The dispatch board SHALL offer only operations that change a work order, and SHALL NOT
offer any control that acknowledges, clears, shelves or suppresses an alarm. Where a job
names the condition it was raised from, that reference SHALL be text a reader can follow to
the condition and SHALL NOT be a control that changes it.

Definition of Done criterion 4 is the one a technical evaluator checks first, and this is
the single screen with both a condition and a job on it, so it is where a conflation would
show. A board that cleared the ammonia alarm because the plumbing crew closed the job would
report a washroom as safe while the reading was unchanged.

#### Scenario: Closing a job leaves its condition on screen

- **WHEN** a job raised from an active condition is closed on the board
- **THEN** the job leaves the open list
- **AND** the condition is still shown as active at its room, with its severity word
  unchanged

#### Scenario: No control on the board changes an alarm

- **WHEN** the board's controls are enumerated
- **THEN** none of them sets the status of an alarm

#### Scenario: A condition that clears leaves the job on the board

- **WHEN** a condition clears while the job raised from it is still open
- **THEN** the job is still on the board and still on its route

### Requirement: Planned work appears on the board and is treated as any other job

The board SHALL include work orders raised from no condition, SHALL mark them as planned,
and SHALL treat them identically to condition-driven work in routing, in assignment, in
their parts manifest and in every status they can take. Planned work SHALL be produced
deterministically from the seeded data, so that the same jobs appear at the same rooms on
every run.

Most of a facilities contractor's book is preventive maintenance, so a board carrying only
condition-driven jobs describes a purely reactive operation the buyer does not run. It is
also the plainest statement this product can make about Definition of Done criterion 4,
because a work order that never had an alarm behind it cannot be the same entity as one.

#### Scenario: A planned job exists with no condition behind it

- **WHEN** the board is first shown
- **THEN** at least one open job is marked planned and references no condition

#### Scenario: A planned job is dispatched like any other

- **WHEN** a planned job is assigned, started and closed
- **THEN** it moves through the same statuses as a condition-driven job, appears on the
  route for its trade, and contributes its parts to that route's manifest

#### Scenario: The same seed produces the same planned work

- **WHEN** the application is started twice with the same seed
- **THEN** the same planned jobs are produced, at the same schools and the same rooms

### Requirement: Activating a job takes the twin to the place the job names

The board SHALL make every job activate the same selection the twin uses, at the school,
block, floor and room the job names, and the place shown SHALL be the place the job's row
states.

The brief's first job for this product is that a caretaker gets a work order rather than a
data dump, and a task nobody can walk to is a data dump with a due time on it. A board and a
twin that disagreed about where the work is would be read, correctly, as two systems
stitched together for a demonstration.

#### Scenario: A job leads back to its evidence

- **WHEN** a job on the board is activated
- **THEN** the twin opens at that school with that room selected and its panel open
- **AND** the breadcrumb names the same block, floor and room the job's row states

#### Scenario: Selecting the room finds the job

- **WHEN** a room with an open job is selected in the twin
- **THEN** that job is highlighted on the board without the reader searching for it

### Requirement: An empty board states what it means rather than showing a zero

Where no work order is open, at a school or across the estate, the board SHALL say so in
words and SHALL NOT render a zero, an empty list or an empty region.

A zero is read either as a value that has not loaded or as a screen that is broken, and the
board is shown at the moment of highest attention in the room. A sentence that names the
state is read as a working system with nothing outstanding.

#### Scenario: Nothing outstanding anywhere

- **WHEN** no work order is open at any school
- **THEN** the board states that there is no outstanding work, and shows no route, no zero
  and no empty list

#### Scenario: One school with nothing outstanding

- **WHEN** work is open elsewhere in the estate but not at the selected school
- **THEN** that school is absent from every route, and its panel states that there are no
  open work orders at this campus rather than showing a zero

### Requirement: The time the plan avoids is stated with its assumption and claims no money

Where the board states the time a plan avoids, it SHALL show beside the figure the
minutes-per-campus assumption it rests on, SHALL identify that assumption as an assumption
made for this demonstration rather than a measurement, SHALL state that a contractual
inspection round is not removed, and SHALL express the claim in stops and time with no
price, cost or rate.

This is the one figure on the board that is an argument rather than a reading, and an
argument whose assumption sits on another screen is an argument that gets quoted back at us
with the assumption missing. The figure is 25 minutes per campus, held in
`src/data/dispatch.js`, and its authority is this demonstration itself rather than any
published or measured source, which is exactly why it has to be printed beside the number.

#### Scenario: The assumption is beside the figure

- **WHEN** the avoided time is displayed
- **THEN** the minutes-per-campus assumption is displayed with it, without interaction, and
  is identified as an assumption rather than a measurement

#### Scenario: The claim is bounded

- **WHEN** the avoided time is displayed
- **THEN** the screen states that a contractual inspection round is not removed

#### Scenario: No money is claimed

- **WHEN** the avoided time is displayed
- **THEN** it is expressed in stops and in time, and no cost, price or rate appears with it

### Requirement: Auto-assign proposes against the eligibility rule and a person commits

The board SHALL offer assigning every unassigned job in one action. That action SHALL
produce a **proposal** rather than an assignment: for each job, the eligible caretaker with
the most remaining capacity, with the reason stated, and nothing written to the ledger until
the operator accepts. The operator SHALL be able to accept the proposal as a whole, override
any single job within it, or dismiss it entirely.

Eligibility SHALL be the existing rule, unrelaxed: the right trade, coverage of the school's
cluster, and on shift before the job is due. Ties SHALL be broken by fewest overdue jobs and
then by identifier, so that the same board proposes the same assignment every time.

The supervisor's morning is thirty jobs and eleven people, and doing that by hand in front of
a buyer is the argument against the product rather than for it. But a control that assigns
thirty jobs the instant it is pressed has made thirty decisions nobody saw, and the first
question in the room will be what rule it used. Proposing shows the rule working; accepting
is one further click and the click is the operator's.

Auto-assign SHALL NOT relax a refusal. A rule that bends when it is inconvenient is not a
rule, and the refusals are the part of this surface that proves there is one.

#### Scenario: Every proposal is an eligible caretaker

- **WHEN** a proposal is produced for a board of open jobs
- **THEN** every proposed caretaker holds the job's trade, covers that school's cluster and
  is on shift before it is due

#### Scenario: The proposal goes to the most free eligible caretaker

- **WHEN** two caretakers are eligible for a job and one holds fewer open jobs against their
  declared capacity
- **THEN** that one is proposed

#### Scenario: Nothing is written until it is accepted

- **WHEN** a proposal is produced and dismissed
- **THEN** no work order's assignee has changed

#### Scenario: A single job can be overridden inside the proposal

- **WHEN** one job's proposed caretaker is changed and the proposal is accepted
- **THEN** that job takes the override and every other job takes its proposal

#### Scenario: The same board proposes the same thing twice

- **WHEN** a proposal is produced twice from an unchanged board
- **THEN** the two proposals are identical

#### Scenario: Auto-assign never touches an alarm

- **WHEN** a proposal is accepted on a board holding open alarms
- **THEN** no alarm's status, acknowledgement or severity has changed

### Requirement: A job with no eligible caretaker is left unassigned and says why

Where no caretaker is eligible for a job, the proposal SHALL leave that job unassigned and
SHALL state which condition could not be met — trade, cluster coverage or shift — naming the
condition rather than reporting a failure.

This is the case the feature exists to surface. An auto-assign that always succeeds has
quietly assigned somebody unqualified, or has hidden the finding the supervisor most needed:
that this cluster has no plumber on nights. Saying so turns a gap in the roster into
something the buyer can see their own operation in.

#### Scenario: An uncovered cluster is named, not silently skipped

- **WHEN** a job is at a school in a cluster no caretaker of its trade covers
- **THEN** the job is left unassigned and the proposal states that no caretaker of that trade
  covers that cluster

#### Scenario: An out-of-shift gap is named as a shift gap

- **WHEN** every caretaker of the right trade covering that cluster is off shift before the
  job is due
- **THEN** the job is left unassigned and the proposal states that

#### Scenario: An unassignable job does not block the rest

- **WHEN** a proposal contains both assignable and unassignable jobs and is accepted
- **THEN** every assignable job is assigned and the unassignable ones remain open and
  explained

### Requirement: Open work groups into one stop per school and one route per trade

The board SHALL group open work into one stop per school and one route per trade, SHALL show
each route's stops in order, and SHALL state for each route the number of stops and the
number of jobs it carries.

The argument the brief makes is that the morning walk stops. A flat list of thirty jobs does
not make it; a plumber's route with four stops on it does. Grouping by trade and then by
school is how the work is actually dispatched — one person, one van, one round — and it is
the shape that lets a supervisor see at a glance that one trade is carrying the morning.

#### Scenario: One stop per school, however many jobs it holds

- **WHEN** a school holds three open jobs of one trade
- **THEN** that trade's route carries one stop for that school, stating three jobs

#### Scenario: One route per trade

- **WHEN** open work spans four trades
- **THEN** four routes are shown and no job appears on a route of another trade

#### Scenario: A trade with no open work shows no route

- **WHEN** a trade holds no open job
- **THEN** no route is drawn for it and no zero is printed

### Requirement: The order of stops is straight-line, and the screen says so

Stops within a route SHALL be ordered by straight-line distance computed from the roster's
coordinates, and the board SHALL state on screen that the order is a straight-line order and
not a driving route.

The coordinates are real, so the ordering is real and is genuinely more useful than the
arbitrary one it replaces. What we do not have is a routing engine, traffic, or any knowledge
of Singapore's road network, and a stop order presented without qualification will be read as
drive-time optimised. An FM contractor knows the difference between those two things better
than we do, and will ask.

Saying what it is costs one clause and converts the weakest thing on the panel into a
statement of exactly how far the claim goes.

#### Scenario: Stops are ordered by straight-line distance

- **WHEN** a route holds stops at three schools
- **THEN** they are ordered by straight-line distance from the first

#### Scenario: The basis of the order is on screen

- **WHEN** a route is shown
- **THEN** the board states that the order is straight-line and is not a driving route

#### Scenario: The order is computed from the roster

- **WHEN** the module that orders stops is searched for a coordinate
- **THEN** none is found, and the coordinates came from the roster

### Requirement: Issues are ordered by severity and carry their trade colour beside its word

The board SHALL present the open conditions ordered worst severity first, each carrying the
colour of the trade it would be dispatched to **and** that trade's word, alongside its own
severity word.

A supervisor scanning for what is worst and a supervisor scanning for what is theirs are two
different scans, and one ordered list with two vocabularies serves both. The trade colour is
what lets the second scan happen without reading, which is the whole reason for a colour.

It is never the only signal. The trade word sits beside it here as the severity word sits
beside severity colour everywhere else, and for the same two reasons: a projector flattens
tint, and a reader may not see colour at all.

#### Scenario: The order is worst severity first

- **WHEN** the issues section holds critical, stale and warning conditions
- **THEN** they appear in that order

#### Scenario: Trade colour is paired with the trade word

- **WHEN** an issue is rendered
- **THEN** its trade word is in the document text beside its trade colour

#### Scenario: Trade colour is not a severity colour

- **WHEN** the trade palette and the severity palette are compared
- **THEN** no trade colour is the same as, or indistinguishable from, a severity colour in
  either theme

### Requirement: Each route carries a parts manifest, summed by part

Each route SHALL carry a manifest of the parts its jobs require, summed by part across its
stops.

The claim is that the van is loaded once, in the morning, for the whole round. That claim is
only demonstrated by a list that has been summed: four stops each needing two washers is one
line reading eight, not four lines reading two. A per-job parts list leaves the summing to
the caretaker, which is the work the platform is supposed to have removed.

#### Scenario: The same part across stops is one line

- **WHEN** three stops on one route each require the same part
- **THEN** the manifest holds one line for that part, with the summed quantity

#### Scenario: A route whose jobs need no parts says so

- **WHEN** no job on a route carries a part
- **THEN** the manifest states that no parts are required rather than showing an empty list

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
