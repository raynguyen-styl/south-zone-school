## ADDED Requirements

### Requirement: One shell, one mounted view, no view reaching outside its region

The shell SHALL own the header, the section rail, the alert band, the view region and the
status bar. A view SHALL render only into the view region.

Build Brief §8: *"Every school looks the same on my screen — I don't relearn the dashboard
when I walk into a different building."* A view that draws its own header is a view that
will eventually draw a different one.

#### Scenario: Chrome is constant across views

- **WHEN** the reader moves between any two views
- **THEN** the header, rail, alert band and status bar are unchanged in position and
  content except for the active-section indicator

#### Scenario: A view cannot modify the shell

- **WHEN** a view is mounted
- **THEN** it receives its region and a state handle, and has no access to elements
  outside that region

### Requirement: Sections are declared, and navigation states where the reader is

The rail SHALL present the sections as a declared list, indicate the active one, and
support direct entry by URL.

#### Scenario: A section can be opened directly

- **WHEN** the application is opened with a section named in the URL
- **THEN** that section is mounted on load, so a rehearsal or a screenshot can start
  anywhere

#### Scenario: The active section is evident

- **WHEN** a section is mounted
- **THEN** the rail indicates it by more than colour alone

### Requirement: The shell renders correctly with no data

The shell SHALL mount and render before any data exists, and the empty view region SHALL
state that it is empty.

#### Scenario: An empty frame is legible

- **WHEN** the shell is mounted with no view and no data
- **THEN** it renders the header, rail, quiet alert band and status bar, and the view
  region states that no section is open

#### Scenario: A failure to load is distinguishable from an empty state

- **WHEN** a view fails to mount
- **THEN** the region says so, rather than remaining blank in a way indistinguishable
  from having nothing to show

### Requirement: Only the composition module reads the URL, the clock or a timer

`main.js` SHALL be the sole module that reads query parameters, calls the wall clock or
holds a simulation timer. All modules below SHALL take time as an argument.

Presentation-only animation is exempt: it renders, it never advances state.

#### Scenario: A test can step time without a browser

- **WHEN** a test advances the system by a known number of intervals
- **THEN** state advances deterministically with no reference to the wall clock

#### Scenario: No module below composition reads the clock

- **WHEN** the repository is checked for wall-clock calls outside the composition module
- **THEN** none are found in the simulation, state or view layers

### Requirement: The presenter has an escape hatch and reproducible controls

The application SHALL default to simulation mode and SHALL accept query parameters for
mode, seed, reporting interval, clock speed and paused state.

#### Scenario: Simulation is the default, not a fallback

- **WHEN** the application is opened with no parameters
- **THEN** it runs its own simulation with no external service required

#### Scenario: A rehearsal reproduces

- **WHEN** the application is opened twice with the same seed and parameters
- **THEN** the same values appear in the same order

#### Scenario: The escape hatch overrides configuration

- **WHEN** `?mode=sim` is supplied
- **THEN** simulation is used regardless of any build-time configuration, so a presenter
  can recover from a misbehaving live path mid-meeting

### Requirement: The shell carries no buyer or institutional branding

The interface SHALL NOT display the MOE crest, the Singapore state crest, a school crest,
or any institution's name used as the product name.

#### Scenario: Neutral identity

- **WHEN** the header is rendered
- **THEN** it carries STYL's own identity and describes the zone factually, rather than
  presenting as a document issued by the Ministry or by a school
