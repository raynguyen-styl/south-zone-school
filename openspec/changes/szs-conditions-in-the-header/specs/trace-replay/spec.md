# trace-replay

## MODIFIED Requirements

### Requirement: Replay never presents reconstructed alarms as historical fact

The platform SHALL NOT move the condition list when the twin is scrubbed, and SHALL state
that it has not, wherever the conditions are summarised, without the reader opening
anything.

A condition is a breach that has SUSTAINED across reports, and that accumulation exists
only at the live instant. A reconstructed alarm list sitting beside genuinely replayed
readings would be plausible and false.

The statement used to live on the alert band. The band has been replaced by a control in
the header holding the same counts, so the caveat moved with them: it belongs beside the
numbers it qualifies, and a caveat reachable only by opening a panel is a caveat that was
not made.

#### Scenario: The condition counts state that they are not replayed

- **WHEN** the twin is being replayed
- **THEN** the header states, beside the condition counts and without any interaction,
  that what is shown is the present and not the report being replayed

#### Scenario: The drawer states it too

- **WHEN** the twin is being replayed and the conditions drawer is open
- **THEN** the drawer also states that its contents are not being replayed

#### Scenario: The counts themselves do not move

- **WHEN** the twin is scrubbed to any historical position
- **THEN** the active, unacknowledged and not-reporting counts are the counts as at the
  live instant, and do not change as the position moves

#### Scenario: Work orders are not rewound

- **WHEN** the twin is scrubbed
- **THEN** the work order ledger is unchanged, because a work order is session state with
  its own timestamps and is not a function of a reading
