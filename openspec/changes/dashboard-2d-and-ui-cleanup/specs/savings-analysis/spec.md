## ADDED Requirements

### Requirement: Every figure and chart follows a school scope

The Analysis working area SHALL offer a control that scopes it to all onboarded schools or
to one of them, SHALL read and write that scope through the one selection the address
carries, SHALL compute every figure, chart and window note from the scoped readings alone,
and SHALL state the scope beside the figures. The exported report SHALL carry the scope it
was exported under.

A saving stated across two schools is not the saving either school's estates manager asked
about. Scoping the figures to the school under discussion is what lets the number be quoted
in that school's meeting, and stating the scope beside it is what stops it being quoted in
the wrong one.

#### Scenario: Scoping to one school

- **WHEN** one onboarded school is chosen in the scope control
- **THEN** the avoidable-energy figure, the money figure, the walk figure and every chart are
  computed from that school's readings only, and the heading names the school

#### Scenario: All schools

- **WHEN** the scope is set to all schools
- **THEN** the figures and charts cover every onboarded school and the heading says so

#### Scenario: The export names its scope

- **WHEN** the report is exported under a school scope
- **THEN** the export states which school it covers and contains that school's rows only

#### Scenario: The scope is the selection

- **WHEN** a school is chosen in the Devices scope and the reader moves to Analysis
- **THEN** Analysis is scoped to the same school without any further choice
