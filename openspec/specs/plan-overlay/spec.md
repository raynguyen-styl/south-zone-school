# plan-overlay Specification

## Purpose
TBD - created by archiving change szs-brief-gaps. Update Purpose after archive.
## Requirements
### Requirement: One plan carries both encodings, switchable

The platform SHALL let a viewer switch what the campus floor plan encodes between
condition severity and circuit energy, and SHALL draw both on the same plan rather than
on a second plan beside it.

Build Brief §13 asks for the energy view "switchable over the same plan". Two plans side
by side would halve the room each gets on a projector and would ask the viewer to match
one geometry against another, which is the work the single plan exists to remove.

#### Scenario: The plan is one plan in both modes

- **WHEN** the overlay is switched
- **THEN** the same rooms in the same positions are redrawn with a different encoding

#### Scenario: Severity is the mode the plan opens in

- **WHEN** the campus twin is opened
- **THEN** the plan encodes condition severity

#### Scenario: Switching changes no reading

- **WHEN** the overlay is switched at a fixed seed and a held clock
- **THEN** every reading, condition and count elsewhere on the screen is unchanged

### Requirement: An energy band is always paired with a word

The platform SHALL state every energy band as a word on the plan and SHALL NOT rely on
fill colour alone to distinguish one band from another.

Definition of Done criterion 5, which already binds the severity encoding. An overlay
that answered it with colour alone would reintroduce, in a new mode, the defect the plan
was built to avoid.

#### Scenario: Every drawn band carries its word

- **WHEN** the energy overlay is active
- **THEN** each room drawn in a band also states that band as a word

#### Scenario: The bands pass the contrast audit in both themes

- **WHEN** the contrast gate is run in dark and in light
- **THEN** every energy band's text meets the project's contrast floor against its fill

### Requirement: A room with no energy sensor is drawn as unknown, not as idle

The platform SHALL draw a room that has no circuit-energy sensor using the same
convention it already uses for rooms outside phase one, and SHALL NOT draw it in the
lowest energy band.

Only some room kinds carry a circuit-energy sensor. Painting the rest at the bottom of
the scale would claim that they are drawing no power, which is false and is the same
class of error as rendering a silent sensor as a zero. The plan already hatches what it
does not know, and the overlay reuses that answer.

#### Scenario: Uninstrumented rooms are hatched, not banded

- **WHEN** the energy overlay is active
- **THEN** every room without a circuit-energy sensor is drawn in the unknown convention

#### Scenario: The overlay states its own coverage

- **WHEN** the energy overlay is active
- **THEN** the plan states how many of the floor's rooms carry a circuit-energy sensor

#### Scenario: A silent energy sensor is not a low reading

- **WHEN** a room's circuit-energy sensor is stale
- **THEN** that room is drawn as no-report rather than in any energy band

### Requirement: The overlay states that its energy figures are generated

The platform SHALL state on the plan, without interaction, that the energy values the
overlay draws are simulated and are not metered consumption.

CLAUDE.md rule 1. An energy overlay on a floor plan is the single most credible-looking
surface in this prototype, and it is one a facilities buyer may photograph. It says what
it is.

#### Scenario: The claim is on the plan without interaction

- **WHEN** the energy overlay is activated
- **THEN** a statement that the values are simulated and not metered is visible without
  expanding or hovering

#### Scenario: No money appears on the overlay

- **WHEN** the energy overlay is active
- **THEN** it states load, and states no currency figure and no tariff

### Requirement: The overlay control is reachable by keyboard

The platform SHALL make the overlay switch operable by keyboard and SHALL report the
active mode to assistive technology.

Every other control on this surface meets this bar, and an accessibility audit that holds
everywhere except the newest control is the one a reviewer will find.

#### Scenario: The switch works without a pointer

- **WHEN** the overlay control is focused and activated from the keyboard
- **THEN** the overlay changes

#### Scenario: The active mode is announced

- **WHEN** the overlay control is inspected by assistive technology
- **THEN** it reports which mode is active

