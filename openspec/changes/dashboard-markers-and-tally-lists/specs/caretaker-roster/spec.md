## ADDED Requirements

### Requirement: A caretaker record carries only what dispatch needs, and nothing that identifies a real person

A caretaker record SHALL carry no value shaped like a national identity number, a personal
telephone number, a home address, a photograph or a date of birth, and the demonstration
roster SHALL be composed of plainly fictional people.

This is a demonstration shown to a contractor who employs real caretakers, and a roster that
looks like exported staff data invites the question of whose data it is. Keeping the record
to a trade, a shift and a coverage list is also the honest shape: those three fields are
genuinely all a dispatch decision needs. The roster no longer captions itself as fictional
on screen (Ray, 24 September 2026); the record's shape is what keeps it from being mistaken
for staff data.

#### Scenario: No identifying field exists

- **WHEN** a caretaker record is inspected
- **THEN** it carries an identifier, a name, a trade, a coverage list and a shift, and no
  other personal field

#### Scenario: The seed check fails on an identity-shaped value

- **WHEN** a caretaker record carries a value shaped like a national identity number or a
  telephone number
- **THEN** the build fails and names the record

## REMOVED Requirements

### Requirement: The roster carries only what dispatch needs, and nothing that identifies a real person

**Reason**: The roster no longer captions itself as fictional on screen (Ray, 24 September 2026).
**Migration**: Replaced by "A caretaker record carries only what dispatch needs, and nothing that identifies a real person".
