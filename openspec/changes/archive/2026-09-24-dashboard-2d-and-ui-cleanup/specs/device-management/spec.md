## ADDED Requirements

### Requirement: The installed list follows a school scope

The Devices working area SHALL offer a control that scopes it to all onboarded schools or to
one of them, SHALL read and write that scope through the one selection the address carries
so that the school open on the Dashboard is the school the list shows, SHALL apply the scope
to the installed list, its type groupings and its counts, and SHALL state the scope in the
list's heading. The control SHALL offer only schools that are onboarded and SHALL name them
from the roster, never from a literal.

Two schools' devices interleaved in one table read as one school's, and a reader who wanted
the other one had to scroll for it. A scope shared through the selection means one question
— *which school am I looking at* — has one answer across the product.

#### Scenario: Scoping to one school

- **WHEN** one onboarded school is chosen in the scope control
- **THEN** every row in the installed list belongs to that school, the type groupings count
  only its devices, and the heading names the school

#### Scenario: All schools

- **WHEN** the scope is set to all schools
- **THEN** every onboarded school's devices are listed and the heading states how many
  schools

#### Scenario: The scope is the selection

- **WHEN** a school is open on the Dashboard and the reader moves to Devices
- **THEN** the list is scoped to that school without any further choice

#### Scenario: No school is named in the view

- **WHEN** the Devices module is searched for a school identifier or name
- **THEN** none is found, and every name offered came from the roster
