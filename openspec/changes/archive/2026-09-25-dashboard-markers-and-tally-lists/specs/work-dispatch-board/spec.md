## ADDED Requirements

### Requirement: Each route carries a parts manifest, summed by part

Each route SHALL carry a manifest of the parts its jobs require, summed by part across its
stops.

The claim is that the van is loaded once, in the morning, for the whole round. That claim is
only demonstrated by a list that has been summed: four stops each needing two washers is one
line reading eight, not four lines reading two. A per-job parts list leaves the summing to
the caretaker, which is the work the platform is supposed to have removed.

#### Scenario: The same part across stops is one line

- **WHEN** three stops on one route each require the same part
- **THEN** the manifest holds one line for that part, with the summed quantity

#### Scenario: A route whose jobs need no parts says so

- **WHEN** no job on a route carries a part
- **THEN** the manifest states that no parts are required rather than showing an empty list

## REMOVED Requirements

### Requirement: Each route carries a parts manifest summed by part

**Reason**: The manifest no longer states that its catalogue is representative.
**Migration**: Replaced by "Each route carries a parts manifest, summed by part".
