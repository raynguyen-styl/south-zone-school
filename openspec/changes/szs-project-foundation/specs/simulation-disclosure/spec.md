## ADDED Requirements

### Requirement: Every screen states that its readings are simulated

The interface SHALL state, on every view, that no sensor is installed and that every
reading is generated in the browser.

A dashboard shown to a buyer that reads as live telemetry and is not is a
misrepresentation, not a rounding error.

#### Scenario: The disclosure travels with the numbers

- **WHEN** any view showing values is open
- **THEN** the disclosure is visible on that screen, not only in the README or a tooltip

#### Scenario: The disclosure cannot be dismissed

- **WHEN** the reader interacts with the interface
- **THEN** there is no control that hides the disclosure

### Requirement: The disclosure's wording stays true in every configuration

The disclosure SHALL make a claim about provenance rather than about connectivity.

Claims such as "no database is connected" go stale the moment anything is wired up. The
claim that holds in every configuration is that no sensor exists, so nothing on screen is
a measurement.

#### Scenario: Wiring something up does not make the disclosure false

- **WHEN** a later change connects any external service
- **THEN** the disclosure remains accurate without rewording

### Requirement: The disclosure's presence is checked at build time

The build SHALL fail if the disclosure is absent from the built assets.

#### Scenario: A refactor cannot silently drop it

- **WHEN** the disclosure is removed or its durable wording changed
- **THEN** the build fails, because a bundle missing the disclosure looks completely
  normal and would ship

### Requirement: Generated values are visually marked as generated

Values produced by the simulation SHALL carry a consistent visual marker, so that
synthetic origin is a property of the interface rather than a footnote.

#### Scenario: Real and synthetic fields are distinguishable

- **WHEN** a campus shows its real name and address beside its simulated device count and
  energy figure
- **THEN** the simulated figures are marked and the real ones are not

### Requirement: The demo clock discloses its multiplier

Where the demo clock runs faster than real time, the interface SHALL state the multiplier
and the sensor reporting interval.

Offering an unrealistically fast interval would set an expectation the delivered system
cannot meet, and DoD 1 is a latency commitment we have to be able to defend.

#### Scenario: The multiplier is visible

- **WHEN** the demo clock runs at a multiplier
- **THEN** the multiplier and the reporting interval are both stated in the status bar

#### Scenario: The interval is the real one

- **WHEN** the reporting interval is displayed
- **THEN** it is the interval the proposed hardware would actually achieve, not one
  chosen to make the screen move

### Requirement: Derived and planned output is labelled as generated

Composed output SHALL state that it was generated locally. This covers anything the
system assembles rather than measures, including a maintenance plan, a dispatch route
and a savings projection.

#### Scenario: The dispatch plan does not claim to be a remote service

- **WHEN** the morning dispatch plan is shown
- **THEN** it states that it was generated locally and is simulated, because the
  capability being demonstrated is real and the intelligence layer is scripted, and
  claiming otherwise in a pre-award artefact is the one error that survives winning the
  room
