## REMOVED Requirements

### Requirement: The platform names energy being wasted specifically enough to fix it

`savings-analysis` takes this over and strengthens it: the attribution must reach the school,
the block and the circuit, the ordering must be by avoidable energy, and activating a row must
open the twin at the room it names.

### Requirement: Energy is reported in energy units, and money only at the buyer's rate

`savings-analysis` takes this over and makes the rate a control on screen rather than a
constant in the data layer, so the objection that our tariff is not theirs can be answered in
the room.

### Requirement: Trends are drawn only from history that exists

`savings-analysis` and `clickhouse-history` take this over between them. The analysis tab
states the window and the report count it drew from; the history capability states the depth
available and what happens when the question is longer than the raw window.

### Requirement: Utilisation is compared against what the platform actually knows

`savings-analysis` takes this over, together with the requirement retired from
`timetable-utilisation`.

### Requirement: Both new screens carry their provenance and name no school

`source-disclosure` takes over the provenance half, composed once and printed by every tab.
The no-school half is unchanged and is enforced by the existing build gate, restated in
`workspace-navigation`.
