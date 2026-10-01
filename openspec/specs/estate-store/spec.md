# estate-store Specification

## Purpose
The estate — the roster, each onboarded school's plan, its blocks, rooms and devices — is held
in ClickHouse, so both data sources describe one estate and what a presenter onboards or fits is
still there after a reload or a restart.

## Requirements

### Requirement: The estate's structure is held in the store and read from it at start

The store SHALL hold the roster, each onboarded school's plan, its rooms and its devices. At
start the API SHALL build every onboarded school from its stored plan and its stored devices, and
install it for both data sources. When the store holds no plan, the API SHALL seed it from the
packages the build installs at boot and seed the roster from the repository's roster, once.

Ray's direction of 30 September 2026: the data is in the database in both modes.

#### Scenario: The first start seeds the estate

- **WHEN** the API starts against a store holding no plans
- **THEN** the store afterwards holds the roster, the two installed schools' plans, their rooms
  and their derived devices, and the screen shows those two schools

#### Scenario: A second start reads rather than reseeds

- **WHEN** the API restarts against a store that already holds plans
- **THEN** it builds the estate from the store and writes no seed rows

#### Scenario: The rooms are queryable by name

- **WHEN** the `rooms` table is queried for a school
- **THEN** every room is returned with its block, level, kind and the label the screen shows

### Requirement: Onboarding and device changes are written to the store and survive a restart

Onboarding a school SHALL write its plan and its rooms to the store before it is installed in
either source or announced, and adding, editing or removing a device SHALL write a new version of
that device's row before the change is applied. A change the store refuses SHALL NOT be applied in
either source, and the reader SHALL be told it was not made. A removed device SHALL be recorded as
removed, not deleted in place. After an API restart the estate SHALL be the estate as last written,
in both data sources.

A change applied in memory that the store never took would be on screen until the next restart and
then gone, which is the fallback `store-required` removes.

#### Scenario: An onboarded school is still there tomorrow

- **WHEN** a school is onboarded from its floor plan file and the API is restarted
- **THEN** the school is on the island with its blocks and rooms and the devices fitted to it

#### Scenario: A fitted device survives a reload

- **WHEN** a device is dragged onto a room and the page is reloaded
- **THEN** the room still holds that device, with its label and settings

#### Scenario: A structure change applies to both sources

- **WHEN** a device is added while the screen shows Demo
- **THEN** the device is also registered for Live, where it reads *no report yet* until a real
  reading arrives

#### Scenario: A change the store refuses is not made

- **WHEN** an onboarding or a device change is sent and the store refuses the write
- **THEN** neither source holds the change, nothing is announced, and the reader is told the store
  did not take it
