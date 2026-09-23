## REMOVED Requirements

### Requirement: One block's washrooms are readable at a glance

`school-twin-3d` takes this over. The washroom block is now a section of the massed school
carrying its own worst status, so readability at a glance is a property of the twin's section
altitude rather than of a separate screen that had to be navigated to.

### Requirement: Cubicle detail travels inside one device's payload

`school-twin-3d` takes this over in its room-panel requirement, which states every cubicle's
state and every dispenser's level as reported. The payload shape itself is now fixed by
`data-source-seam`, which closes the envelope kinds.

### Requirement: The cluster states severity as a word and suppresses zero

`school-twin-3d` and `workspace-navigation` take this over. Severity as a word is now a
property of every altitude of the twin rather than of one screen, and zero suppression is
stated where the navigation counts are defined.

### Requirement: A silent cubicle sensor is not an empty washroom

`data-source-seam` takes this over, generalised: staleness is counted in missed reports for
every device type, and a silent device produces no reading at all rather than a zero. The
cubicle case was the clearest example of the rule and is no longer the only place it is
stated.

### Requirement: The cluster is a campus surface, not a per-school screen

`workspace-navigation` takes this over. There is no per-school screen left to be confused
with: the school is an altitude of the one twin tab, and no view module may name a school.

### Requirement: The cluster states that its readings are generated

`source-disclosure` takes this over. The sentence is composed in one place, names the producer
and the rule engine's host, and is printed by every tab without interaction.

### Requirement: The cluster shows no camera-derived data

`school-twin-3d` takes this over in its no-camera requirement, and the existing build gate is
unchanged. The rule applies to the whole twin at every altitude rather than to one screen.
