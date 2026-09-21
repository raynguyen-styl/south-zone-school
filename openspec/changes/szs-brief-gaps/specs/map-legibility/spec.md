## ADDED Requirements

### Requirement: The legibility rules bind every plan encoding, not only severity

Every encoding the floor plan offers SHALL pair its colour with a word, SHALL distinguish
its categories by a second channel that survives a projector, and SHALL state a category
it does not know rather than defaulting it to the bottom of its scale.

These rules were written for the severity encoding and are the strongest accessibility
evidence this prototype has. An overlay exempt from them would let the same defect back
in through a mode switch, and the audit would still read as passing.

#### Scenario: A second channel beyond colour

- **WHEN** any plan encoding is active
- **THEN** its categories are distinguishable without colour

#### Scenario: Unknown is a category, not a floor value

- **WHEN** a plan encoding has no value for a room
- **THEN** that room is drawn in an unknown convention rather than the encoding's lowest
  band

#### Scenario: Every encoding is audited in both themes

- **WHEN** the contrast gate is run
- **THEN** every colour any plan encoding can draw is included in the audit
