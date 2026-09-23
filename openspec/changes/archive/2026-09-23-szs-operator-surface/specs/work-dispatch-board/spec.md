## ADDED Requirements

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

### Requirement: Each route carries a parts manifest summed by part

Each route SHALL carry a manifest of the parts its jobs require, summed by part across its
stops, and SHALL state that the parts list is a representative maintenance schedule rather
than a priced catalogue.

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

#### Scenario: The manifest states what its catalogue is

- **WHEN** a manifest is shown
- **THEN** it states that the parts are a representative schedule and are not priced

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
