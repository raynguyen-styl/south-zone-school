## REMOVED Requirements

### Requirement: The timetable is declared data, not a condition inside the simulation

`savings-analysis` takes this over. The timetable remains declared data in the data layer; the
requirement moves because the comparison it exists for now lives on the analysis tab rather
than inside a simulation that no longer exists in that form.

### Requirement: Occupancy is compared against the timetable and the comparison is shown

`savings-analysis` takes this over unchanged in intent, with the privacy note about doorway
counting attached to the figure rather than to the screen.

### Requirement: A utilisation mismatch is an observation and never an alarm

`savings-analysis` takes this over unchanged. It is restated there because the analysis tab is
the surface that would most plausibly be tempted to raise one.

### Requirement: The savings screen distinguishes wasted rooms that were timetabled

`savings-analysis` takes this over in its requirement that waste is attributed to a named
school, block and circuit specifically enough to act on.
