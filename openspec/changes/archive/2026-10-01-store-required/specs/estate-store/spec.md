## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: With the store unreachable the API still starts, and says so

**Reason**: Ray, 1 October 2026: no fallback. Installing the build's schools without a store showed
an estate whose changes could not be kept.

**Migration**: Replaced by `clickhouse-history`'s *The store is required, and the API does not run
without it*.
