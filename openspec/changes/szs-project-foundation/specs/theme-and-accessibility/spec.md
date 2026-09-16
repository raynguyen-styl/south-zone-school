## ADDED Requirements

### Requirement: Two complete themes, dark by default, switchable in one keystroke

The interface SHALL provide a dark theme as the default and a light theme reachable by a
single key, plus a third state that follows the operating system. Neither theme SHALL be
a degraded version of the other.

#### Scenario: Dark is what opens

- **WHEN** the application is opened with no stored preference
- **THEN** the dark theme is applied

#### Scenario: One key switches for a projector

- **WHEN** the presenter presses the theme key
- **THEN** the theme cycles dark, light, system, and the active choice is shown in the
  status bar so the presenter can see the key landed

#### Scenario: Following the system is not the same as light

- **WHEN** the choice is system and the viewer's device is in dark mode
- **THEN** the dark theme is shown, because a third state that silently resolves to light
  is a defect rather than a default

#### Scenario: Preference survives, and its absence is not an error

- **WHEN** the preference cannot be read or written because storage is blocked
- **THEN** the applied theme is still correct and nothing is surfaced to the viewer

### Requirement: Contrast meets WCAG AA in both themes, and this is checked

Every text and status token SHALL meet WCAG AA contrast against every surface it is drawn
on, in both themes, and the ratios SHALL be verified by an automated check rather than by
inspection.

#### Scenario: A regression fails the build

- **WHEN** a colour token is changed such that any pairing falls below AA
- **THEN** the contrast check fails, naming the token, the surface and the measured ratio

#### Scenario: Both themes are checked, not just the default

- **WHEN** the contrast check runs
- **THEN** it evaluates the light theme as thoroughly as the dark one

### Requirement: Severity is stated as a word, never by colour alone

Every state shown in the interface SHALL be accompanied by its severity as text.

Required by DoD 5: a reviewer may be colour-blind, and a projector may render green and
amber almost identically.

#### Scenario: A map pin carries its word

- **WHEN** a campus is shown on the portfolio map
- **THEN** its severity is available as text and not conveyed by colour alone

#### Scenario: Stale is not a shade of warning

- **WHEN** a sensor is not reporting
- **THEN** it is presented as `STALE` with a treatment distinct from `WARNING`, because an
  absence of information is not a degraded reading

#### Scenario: Monochrome remains readable

- **WHEN** the interface is rendered without colour
- **THEN** every state is still identifiable from its text

### Requirement: Numerics are monospace with tabular figures

All numeric values SHALL be rendered in the monospace stack with tabular figures.

#### Scenario: Digits hold their column

- **WHEN** a value updates on the reporting interval
- **THEN** its digits do not shift horizontally, so a reader watching a value is not
  distracted by the layout moving

### Requirement: Zero values are suppressed and empty states say what they mean

The interface SHALL NOT print a bare zero where nothing has happened. An empty region
SHALL state its meaning.

#### Scenario: An empty queue explains itself

- **WHEN** a campus has no open work orders
- **THEN** the interface says so in words rather than showing `0`

#### Scenario: Quiet is stated positively

- **WHEN** nothing is in alarm
- **THEN** the interface states that all monitored points are within their thresholds,
  rather than showing an empty space indistinguishable from a failure to render

### Requirement: Every control in the shell is keyboard operable

Navigation, the theme toggle, the alert band and its overflow SHALL be reachable and
operable by keyboard, with a visible focus indicator meeting AA contrast.

#### Scenario: The demo can be driven without a mouse

- **WHEN** the presenter navigates using only the keyboard
- **THEN** every section and every alert-band control can be reached and activated

#### Scenario: Focus is visible in both themes

- **WHEN** an element receives keyboard focus
- **THEN** its focus indicator is visible and meets AA contrast in dark and light

### Requirement: No colour, space or size literal exists outside the token file

All colour, spacing, radius and type values SHALL be defined in `src/theme/tokens.css`,
and a check SHALL fail the build on a literal elsewhere.

#### Scenario: A hex literal in a module fails the build

- **WHEN** a colour literal is introduced outside the token file
- **THEN** the check fails, naming the file and line

#### Scenario: Re-skinning is a single-file change

- **WHEN** the palette must change between meetings
- **THEN** only the token file requires modification
