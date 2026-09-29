## MODIFIED Requirements

### Requirement: Activating a school with no package begins onboarding rather than refusing

The estate SHALL treat activation of a school that has no installed package as a request to
onboard that school, SHALL open the onboarding sequence with that school's roster identity
already filled in and a control to choose the school's floor plan file, and SHALL NOT present a
dead marker, a disabled control with no explanation, or a message that offers the reader nothing
to do. A school for which a floor plan file is prepared SHALL lead the catalogue and SHALL be
marked *Staged*.

A greyed crest that does nothing is the most common way a demonstration tells a buyer that
the product only works for the schools in the demonstration. The opposite reading — that any
school on the map is one file away — is both true and the argument the pitch is making,
and it costs one activation to show rather than one slide to assert.

#### Scenario: A catalogue school opens the onboarding sequence

- **WHEN** a school with no installed package is activated on the estate
- **THEN** the onboarding sequence opens with a control to choose a floor plan file
- **AND** the school's name, cluster, address and coordinates are already present from the
  roster

#### Scenario: The staged school leads the catalogue

- **WHEN** the estate's catalogue is shown
- **THEN** Radin Mas Primary School is its first entry and reads *Staged*

#### Scenario: Nothing is offered to create until a file validates

- **WHEN** the onboarding sequence is open and no valid file has been chosen
- **THEN** no create control is offered, and a refused file's problems are listed

#### Scenario: Onboarding completes into the altitude that started it

- **WHEN** a floor plan file is accepted for that school and creation is confirmed
- **THEN** the twin tab shows that school's own twin
- **AND** the estate shows it as onboarded without a reload

#### Scenario: A school with no package carries no telemetry before onboarding

- **WHEN** the onboarding sequence is open and no package has been accepted
- **THEN** no reading, severity or count is shown for that school anywhere
