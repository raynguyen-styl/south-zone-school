# map-legibility Specification

## Purpose
TBD - created by archiving change szs-rehearsal-findings. Update Purpose after archive.
## Requirements
### Requirement: The map states in words what is under the pointer or the focus ring

Every map SHALL carry a caption region that states, in words, the campus currently hovered
or keyboard-focused: its name, its cluster, its severity as a word, and its counts.

Build Brief §12 describes the portfolio view as every South Zone school on one map
coloured by the worst open condition, and says plainly what it is for — this is where a
visit gets planned. A presenter cannot plan a visit from a dot they cannot name. The
accessible name for each marker already composes exactly this sentence; the only reader
not receiving it is the one standing in front of the room.

#### Scenario: Hovering a marker names it

- **WHEN** the pointer enters a campus marker
- **THEN** the caption states that campus's name, cluster, severity word and counts

#### Scenario: Keyboard focus names it too

- **WHEN** a campus marker receives keyboard focus
- **THEN** the caption states the same sentence it would state for a pointer

#### Scenario: A sighted reader and a screen reader receive the same sentence

- **WHEN** a marker is hovered or focused
- **THEN** the caption's text is the same string served as that marker's accessible name

#### Scenario: The caption states severity as a word

- **WHEN** any marker is hovered or focused
- **THEN** the severity is stated as a word and not conveyed by colour alone

#### Scenario: Nothing moves when the pointer enters the map

- **WHEN** the pointer enters and leaves markers repeatedly
- **THEN** no element below the map changes position, because the caption's height is
  reserved whether or not it is saying anything

#### Scenario: An empty caption says nothing rather than something empty

- **WHEN** nothing is hovered or focused
- **THEN** the caption region is silent and carries no placeholder value

### Requirement: Both rails that carry a map cross-highlight between map and list

On every rail where a map sits beside a list, hovering or focusing an entry in one SHALL
highlight the corresponding entry in the other.

Two pairs of campuses in the roster are genuinely co-located — a primary and a secondary
sharing one address — and four pairs sit closer together than a marker's pointer target.
The list is what disambiguates the map where the estate is densest, and it can only do
that if the two are visibly linked. The portfolio rail already links them; the dispatch
rail is passed no highlight callback at all, so hovering its map does nothing anywhere.

#### Scenario: Hovering the dispatch map highlights the stop in the route panel

- **WHEN** the pointer enters a stop's marker on the dispatch map
- **THEN** that stop is highlighted in the route panel

#### Scenario: Hovering a stop in the route panel highlights its marker

- **WHEN** the pointer enters a stop in the route panel
- **THEN** that stop's marker is highlighted on the map

#### Scenario: Highlighting is not selection

- **WHEN** an entry is highlighted by hover or focus in either direction
- **THEN** no navigation occurs and no selection changes until the entry is activated

### Requirement: The maps zoom and pan without a mapping library or a network request

Every map SHALL support zooming in and out and panning, by pointer and by keyboard, with a
single action that resets to the whole zone. It SHALL do so with no mapping library, no
tile service and no network request of any kind.

The prototype makes no outbound request at all, deliberately: a demonstration that needs
the venue's wifi is a demonstration that can fail in the room, and the failure mode of a
tile service is a grey rectangle at the moment of highest attention. A fully offline
mapping library is possible and was refused separately, on dependency and theming grounds
recorded in this change's design.

#### Scenario: Zooming keeps the point under the pointer

- **WHEN** the presenter zooms in with the pointer over a campus
- **THEN** that campus stays under the pointer

#### Scenario: Severity stays distinguishable as a shape at every level

- **WHEN** the map is at any zoom level
- **THEN** the critical, warning, normal and stale marks remain distinguishable by shape
  alone, at the same apparent size as they are at full zone

#### Scenario: The pointer target stays reachable at every level

- **WHEN** the map is at any zoom level
- **THEN** a campus marker's pointer target is the same apparent size as at full zone

#### Scenario: The scale bar re-reads at every level

- **WHEN** the map is zoomed
- **THEN** the scale bar's stated distance is recomputed for that level, so the bar and its
  caption continue to agree

#### Scenario: The zone cannot be lost off screen

- **WHEN** the presenter pans to the edge or zooms out
- **THEN** the estate remains within the frame, and zooming out stops at the whole zone

#### Scenario: A reset returns to the whole zone

- **WHEN** the presenter triggers the reset
- **THEN** the map returns to the full zone view in one action, reachable from the keyboard

#### Scenario: Panning the map does not open a campus

- **WHEN** the presenter drags the map and the drag finishes over a campus marker
- **THEN** the map has panned and no campus is opened
- **AND** a subsequent click on that marker without a drag opens it

#### Scenario: A repaint does not disturb the view

- **WHEN** the estate reports again while the map is zoomed or panned
- **THEN** the markers update and the zoom and pan are unchanged

#### Scenario: No request is made

- **WHEN** the application is loaded and every map is zoomed, panned and reset
- **THEN** no network request is made

### Requirement: Any geography drawn on the map is real, attributed, and otherwise absent

Geography drawn on a map beyond the campus positions SHALL come from a public dataset
bundled in the repository, carrying a provenance statement naming its source and its
licence. If no such dataset is available, the map SHALL draw no geography and SHALL
continue to state that the coastline is absent.

School names, addresses, postal codes and coordinates in this build are real and public
and must stay accurate, because an FM contractor bidding on MOE campuses knows the roster.
An approximated coastline beneath coordinates accurate to five decimal places would be the
one untrue thing on the screen, and drawn geography is not a thing this project is entitled
to invent.

#### Scenario: Drawn geography carries its provenance

- **WHEN** a coastline or boundary is drawn
- **THEN** the data module carries a provenance statement naming the dataset and its
  licence, and the attribution the licence requires appears with the map

#### Scenario: No dataset means no geography, stated

- **WHEN** no public geometry is bundled
- **THEN** the map draws none, and continues to state on screen that the coastline is
  absent rather than leaving a reader to assume the empty field is the sea

#### Scenario: Geography is drawn through the same projection as the campuses

- **WHEN** geography is drawn
- **THEN** it is projected by the same projection the campus positions use, so the outline
  and the markers cannot disagree about where a place is

#### Scenario: Geography never carries meaning that belongs to severity

- **WHEN** geography is drawn
- **THEN** it is rendered so that no part of it can be mistaken for a severity mark, and
  the severity marks remain the only coloured signal on the map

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

