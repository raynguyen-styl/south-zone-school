## REMOVED Requirements

### Requirement: The morning plan groups open work into stops and routes by trade

`work-dispatch-board` takes over grouping and per-trade routing, but it cannot inherit this requirement's premise that a plan exists at boot: the scripted overnight job is deleted, so every job on the board was raised by a visible action and the board is built from the ledger rather than from a prepared morning.

### Requirement: The route is ordered by straight-line proximity and says so on screen

`work-dispatch-board` takes over route ordering and its honesty statement, which must now be worded through the single composed source line rather than as a surface-local sentence, and must rank its first stop by the estate's new default ordering rather than by the deleted portfolio's.

### Requirement: Planned maintenance appears on the board alongside alarm-driven work

`work-dispatch-board` holds planned work and `control-board` raises it, because the rebuild's answer to DoD 4 is a planned-maintenance tile fired in front of the room rather than deterministic planned jobs generated from a seed before anyone is watching.

### Requirement: Each route carries a parts manifest aggregated by part

`work-dispatch-board` takes over the manifest, which now aggregates jobs whose parts come from a package `registry.csv` rather than from a generated registry, so the requirement's scenarios cannot be carried across the change in data provenance unaltered.

### Requirement: The board states the saving as an illustration with its assumptions visible

`work-dispatch-board` takes over the saving claim, and it cannot be carried forward as written because it counts stops against 48 campuses under contract while only the onboarded schools now carry any work at all, which would make the stated assumption arithmetically wrong on screen.

### Requirement: The board opens the campus twin at the room a job is about

`school-twin-3d` owns the destination and `work-dispatch-board` the activation, because a job now opens a block, floor, room and device in the massing built from the real footprint rather than a campus and a room on an SVG plan.

### Requirement: An empty board says what it means

`work-dispatch-board` takes over the empty state, which must now distinguish an onboarded school with no open work from the 46 catalogue schools that can never have any, a case the old requirement's single "no outstanding work" sentence does not admit.
