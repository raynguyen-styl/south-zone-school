## ADDED Requirements

### Requirement: Each trade carries a colour, used identically everywhere, never alone

Each trade SHALL carry one colour, defined in the theme tokens for both themes, and that
colour SHALL be used for that trade identically on the roster, on a work order, on an issue
and on a calendar entry. The trade's word SHALL appear beside its colour on every one of
those surfaces. No trade colour SHALL be a severity colour, and each SHALL be
distinguishable from every severity colour in both themes.

A supervisor following one trade across four surfaces is doing the scan the product exists
to make fast, and colour is the only thing that makes a scan possible without reading. It
only works if the colour means the same thing in all four places; a palette applied on one
screen and not the next is worse than none, because the reader learns it and then it lies.

It is never the only signal, for the two reasons the severity palette is never the only
signal: a pitch-room projector flattens tint, and a reader may not see colour at all.

Keeping the two palettes apart matters more than either palette. A plumbing job tinted amber
beside a WARNING badge reads as urgent, and then the trade colour has silently become a
second severity vocabulary saying something nobody meant.

#### Scenario: One trade is the same colour on four surfaces

- **WHEN** a plumbing job appears on the roster, on the work board, in the issues list and on
  the calendar
- **THEN** it carries the same trade colour in all four places

#### Scenario: The word is always beside the colour

- **WHEN** any surface renders a trade colour
- **THEN** the trade's word is in the document text beside it

#### Scenario: The palette reaches AA in both themes

- **WHEN** each trade colour is measured against the surface it is drawn on
- **THEN** it reaches WCAG AA in both the dark and the light theme

#### Scenario: No trade colour collides with a severity colour

- **WHEN** the five trade colours are compared against the severity colours
- **THEN** none is the same as, or indistinguishable from, a severity colour in either theme

#### Scenario: No view names a colour token

- **WHEN** the view modules are searched for a trade colour
- **THEN** none is found, and every surface resolved its colour through the one mapping in
  the data layer

### Requirement: A caretaker is pictured by a monogram, never by a face

The roster SHALL picture each caretaker with a monogram of their initials on a disc filled
with their trade colour. It SHALL NOT use a photograph, a generated face, an avatar
resembling a person, or any image sourced from outside this repository.

A picture makes a roster scannable, and that is a real gain on a board of eleven people. But
every person in this file is invented, and the screen is being shown to a contractor who
employs real caretakers. A plausible face is the point at which an illustrative roster stops
looking illustrative and starts looking like exported staff data — which invites exactly the
question the narrow record was designed to avoid: whose data is this.

A monogram is legible at a glance, carries the trade colour for free, and could not be
mistaken for a photograph of anybody.

#### Scenario: The monogram carries the trade colour

- **WHEN** the roster is rendered
- **THEN** each caretaker's monogram is filled with their trade's colour

#### Scenario: No image is loaded for a caretaker

- **WHEN** the roster is rendered
- **THEN** no image request is made for any caretaker and no face is drawn

#### Scenario: The monogram is not the only identification

- **WHEN** a caretaker is rendered
- **THEN** their name and their trade word appear beside the monogram

## MODIFIED Requirements

### Requirement: A caretaker's load is stated as counts of open work, never as a score

The roster SHALL state, for each caretaker, the number of open work orders assigned, the
number overdue, the schools those jobs are at, and their load against the capacity declared
for them in the roster data, shown as a proportion as well as in words. It SHALL order the
roster by remaining capacity, most free first. It SHALL NOT render a productivity score, a
ranking by performance, a completion percentage or any figure that compares one caretaker's
work against another's.

Counting open jobs is operations. Scoring people is a claim about their performance derived
from simulated data, shown to their employer, and it is both indefensible and unnecessary —
the dispatch decision needs to know who is loaded, not who is best.

A bare count of five does not answer the only question a supervisor asks it, which is
*five out of what*. A declared capacity turns it into a proportion a reader can act on, and
it is the figure auto-assign proposes against, so the screen shows the same quantity the rule
uses rather than a second one.

**Ordering by remaining capacity is not ranking people.** It orders the roster by who can
take the next job, which is a fact about the board; a ranking orders people by how well they
work, which is a claim about them. The distinction is the same one between an open count and
a completion rate, and this requirement continues to forbid the second.

The capacity is declared data, illustrative like every other field in that file, and the
roster's existing provenance sentence covers it.

#### Scenario: The roster states open and overdue counts

- **WHEN** the caretaker list is rendered
- **THEN** each row states the caretaker's open count and overdue count

#### Scenario: Load is shown against a declared capacity

- **WHEN** a caretaker holds three open jobs against a declared capacity of six
- **THEN** the row shows that proportion and states both figures in words

#### Scenario: The roster is ordered by who is most free

- **WHEN** the caretaker list is rendered
- **THEN** the caretaker with the most remaining capacity is first

#### Scenario: No comparative figure appears

- **WHEN** the caretaker list is rendered
- **THEN** no score, rank by performance, rating or completion percentage is present

#### Scenario: A zero load is stated in words

- **WHEN** a caretaker has no open work
- **THEN** the row states that in words rather than printing a zero

#### Scenario: A caretaker over their capacity is stated, not hidden

- **WHEN** a caretaker holds more open jobs than their declared capacity
- **THEN** the row states that in words and the proportion does not silently clamp
