# typographic-scale

## ADDED Requirements

### Requirement: The type scale SHALL have a floor, and no text on the surface SHALL be set below it

The scale SHALL define seven steps in `src/theme/tokens.css` and nothing else in the
application SHALL declare a font size. The smallest step SHALL be 11px, and it SHALL be
reserved for uppercase monospace labels carrying `--tracking-label` — a severity word, a
column head, a record identifier. The smallest step SHALL NOT hold a sentence.

#### Scenario: Every rendered text node clears the floor

- **WHEN** each of the five rails is rendered at 1440×900 and every text-bearing node in
  the view is measured by its COMPUTED font size
- **THEN** no node is below 11px
- **AND** no node containing a sentence is below 12px

#### Scenario: The scale is the only source of a font size

- **WHEN** `src/styles/` is searched for a font-size declaration
- **THEN** every one names a `--text-*` token
- **AND** no literal pixel, point or rem value appears outside `src/theme/tokens.css`

#### Scenario: Adjacent steps are distinguishable

- **WHEN** the seven steps are listed in order
- **THEN** each step is at least 1.09× the one below it
- **AND** no two steps resolve to the same rendered size

### Requirement: A simulation disclosure SHALL be set as prose, never at the floor

A statement of provenance SHALL be set at `--text-base` or larger, and SHALL NOT share a
font-size token with a record identifier, a state badge or a column head. A statement of
provenance is any text saying that a layout is synthetic, that a reading is generated,
that a route is deterministic local logic, that no network request is made, or that a
count uses no camera. CLAUDE.md rule 1 requires these on the screen where the number
appears; this requirement is what makes that mean read rather than present.

#### Scenario: Every disclosure on every rail is set as prose

- **WHEN** each rail is rendered and every element carrying a provenance statement is
  measured by its computed font size
- **THEN** each is at 16px or larger
- **AND** each is at least one step above the smallest text on the same screen

#### Scenario: A disclosure is readable rather than merely present

- **WHEN** the map's basemap note, the floor plan's provenance, the room panel's
  simulated-reading caveat, the replay depth note, the dispatch route basis and the
  people-count privacy note are each measured
- **THEN** none is set below the body size of the panel it sits in

#### Scenario: A state badge is not a disclosure

- **WHEN** an acknowledged condition renders its badge
- **THEN** the badge is set at the label step, not promoted to prose
- **AND** the requirement above does not apply to it, because it states a status rather
  than the provenance of the data

### Requirement: Leading SHALL follow size

Steps at `--text-lg` and above SHALL take `--leading-tight`, prose SHALL take
`--leading-normal`, and single-line labels SHALL take `--leading-snug`. A heading set at
body leading occupies the vertical rhythm of body copy and stops reading as a heading.

#### Scenario: Headings are set tighter than the prose beneath them

- **WHEN** a panel heading and the prose below it are measured on any rail
- **THEN** the heading's line-height ratio is lower than the prose's
- **AND** the heading's rendered size is at least one step above the prose

### Requirement: The floor SHALL be enforced by an automated check rather than by convention

The floor SHALL be measured by the smoke suite rather than left to convention, because a
rule that is documented but not measured SHALL be assumed to drift. The current state was
reached one well-formed component at a time, each correctly naming a token from the one
file allowed to hold values.

#### Scenario: The smoke suite fails when a disclosure drops below prose size

- **WHEN** any provenance statement is set below 16px computed
- **THEN** `npm run smoke` fails and names the element and its measured size

#### Scenario: The smoke suite fails when any text drops below the floor

- **WHEN** any text-bearing node in any view is rendered below 11px computed
- **THEN** `npm run smoke` fails and names the element and its measured size

#### Scenario: The check measures what is rendered, not what is declared

- **WHEN** an element's size is set by a more specific rule, by inheritance or inline
- **THEN** the check reads the computed value and applies the same threshold, because a
  declaration states an intention and only the computed value states what the room sees
