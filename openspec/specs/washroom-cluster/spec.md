# washroom-cluster Specification

## Purpose
TBD - created by archiving change szs-brief-gaps. Update Purpose after archive.
## Requirements
### Requirement: One block's washrooms are readable at a glance

The platform SHALL present, for a single selected block, every cubicle and every
dispenser in that block's washrooms on one surface without further navigation.

Build Brief §13 asks for exactly this, and washroom servicing is the brief's lead use
case: it is the round the buyer's staff walk every morning. A supervisor deciding where
to send the next cleaner should not have to open eight rooms to find out.

#### Scenario: The cluster covers the block, not one room

- **WHEN** a block containing more than one washroom is selected
- **THEN** every washroom in that block is represented on the surface

#### Scenario: Every cubicle is individually represented

- **WHEN** the cluster is shown for a block
- **THEN** each cubicle in each of its washrooms is shown as its own item with its own
  state

#### Scenario: Every dispenser is individually represented

- **WHEN** the cluster is shown for a block
- **THEN** each dispenser is shown with its fill level and what it dispenses

### Requirement: Cubicle detail travels inside one device's payload

The platform SHALL model a washroom's cubicle occupancy as one device per washroom whose
reading carries the state of each cubicle, and SHALL NOT create one device per cubicle.

The topic contract addresses a device as
`styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`. Two devices of the same type in
one room have the same address, so per-cubicle devices would make the contract
ambiguous — and `qa/topic-contract.mjs` fails the build on it. A multi-point controller
reporting its points in one payload is also how the hardware in this category actually
behaves.

#### Scenario: The topic contract is unchanged

- **WHEN** the repository's topic gate is run after this change
- **THEN** every generated topic still matches the contract

#### Scenario: One washroom, one cubicle device

- **WHEN** a washroom's devices are listed
- **THEN** exactly one of them reports cubicle occupancy

#### Scenario: Dispensers keep their own addresses

- **WHEN** a dispenser's topic is generated
- **THEN** it is addressed as a consumable by device id, not as a room sensor

### Requirement: The cluster states severity as a word and suppresses zero

The platform SHALL state every cubicle and dispenser condition as a word alongside any
colour, and SHALL replace a count of zero with a sentence saying what is absent.

Definition of Done criterion 5. A reviewer may be colour-blind, and the pitch room's
projector renders green and amber almost identically. The zero rule is CLAUDE.md's: an
empty state says what it means.

#### Scenario: A colour is never the only signal

- **WHEN** any cubicle or dispenser is rendered in a condition colour
- **THEN** the same condition is also stated as a word

#### Scenario: A block with nothing wrong says so

- **WHEN** a block's washrooms have no cubicle out of service and no dispenser low
- **THEN** the surface says so in a sentence rather than showing a zero

### Requirement: A silent cubicle sensor is not an empty washroom

The platform SHALL show a cubicle whose sensor has gone silent as a no-report condition
and SHALL NOT render it as vacant, as occupied, or as absent from the cluster.

Definition of Done criterion 3, asked of the densest room on the campus. A washroom that
renders as fully vacant because its controller is dead is the exact failure this platform
claims to prevent.

#### Scenario: A stale controller is stated, not resolved

- **WHEN** a washroom's cubicle controller has missed enough reports to be stale
- **THEN** each of its cubicles is shown in a no-report state stated as a word
- **AND** none of them is shown as vacant

#### Scenario: The stale washroom stays on the surface

- **WHEN** a washroom's controller is stale
- **THEN** that washroom is still listed in the cluster

### Requirement: The cluster is a campus surface, not a per-school screen

The platform SHALL render the cluster from the selected campus's own registry and SHALL
NOT contain any school identifier, room identifier or campus-specific figure in its view
module.

CLAUDE.md rule 2 and Definition of Done criterion 2: onboarding a second campus costs
zero new code. A washroom view that knows which school it is looking at is the defect
that criterion exists to prevent.

#### Scenario: A second campus needs no new code

- **WHEN** the cluster is opened on a campus other than the one it was built against
- **THEN** it renders that campus's washrooms with no code change

#### Scenario: No school identifier in the view

- **WHEN** the cluster's view module is inspected
- **THEN** it contains no hardcoded school, building or room identifier

### Requirement: The cluster states that its readings are generated

The platform SHALL state on the cluster surface itself, without interaction, that the
cubicle states and dispenser levels shown are simulated.

CLAUDE.md rule 1: on the screen where the number appears, not only in the README and not
only in a tooltip. The cluster is the surface most likely to be read as a live operations
board, which makes it the surface that most needs the sentence.

#### Scenario: The claim needs no interaction

- **WHEN** the cluster is opened
- **THEN** a statement that its readings are generated is visible without expanding,
  hovering or scrolling

### Requirement: The cluster shows no camera-derived data

The platform SHALL derive cubicle state from door contact and passive infrared and SHALL
NOT introduce any image, video or camera-derived signal into the washroom model.

This is a school. Student privacy is a design constraint here and not a tradeoff on
offer, and a washroom is the room where that is least negotiable.

#### Scenario: The sensing basis is stated

- **WHEN** the cluster explains how a cubicle is sensed
- **THEN** it names door contact and passive infrared
- **AND** names no camera

