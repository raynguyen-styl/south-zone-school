## ADDED Requirements

### Requirement: A report can be taken away, and names its data source

The analysis tab SHALL produce a report of what is on screen as a file the reader can keep,
and that file SHALL carry the period, the tariff, the scope and the data source's word, and
each row's quality, without the reader adding them.

This is the one artifact of the demonstration most likely to be forwarded to somebody who was
not in the room. The data-source word travels with the figures for the same reason it stands
in the clock line.

#### Scenario: The export carries the data source

- **WHEN** a report is exported
- **THEN** the file names the data source the figures came from

#### Scenario: The export carries the window and the tariff

- **WHEN** a report is exported
- **THEN** the file states the period aggregated and the tariff applied

## REMOVED Requirements

### Requirement: A report can be taken away, and carries its own provenance

**Reason**: The export carries the data-source word in place of the generated-rows sentence and share.
**Migration**: Replaced by "A report can be taken away, and names its data source".
