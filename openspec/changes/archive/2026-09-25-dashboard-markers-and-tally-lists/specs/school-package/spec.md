## MODIFIED Requirements

### Requirement: A package states where its footprint came from and that everything inside it is generated

A package SHALL record the OpenStreetMap way and relation identifiers its footprint was
derived from and SHALL state that the rooms, their use and their sensors are a
representative arrangement, and each plan sheet the package exports SHALL carry the
OpenStreetMap attribution and that statement on its border. The application's screens SHALL
attribute the footprint on the session menu's licence row and SHALL NOT caption the
arrangement.

This build does not survey buildings, and a plan sheet is the artefact most likely to leave
the room on its own and be read as a survey drawing, so the sheet keeps its border. On screen
the caption came off at Ray's direction of 24 September 2026.

#### Scenario: The footprint names its source

- **WHEN** a package's footprint file is inspected
- **THEN** it carries the OpenStreetMap way and relation identifiers it was derived from

#### Scenario: A plan sheet carries the sentence on its own

- **WHEN** a plan sheet from a package is opened outside the application
- **THEN** its border carries the OpenStreetMap attribution and the statement that the
  arrangement inside the footprint is representative and not a drawing of record

#### Scenario: A footprint with no stated source is refused

- **WHEN** a package's footprint carries no source identifiers
- **THEN** validation fails and names the missing provenance
