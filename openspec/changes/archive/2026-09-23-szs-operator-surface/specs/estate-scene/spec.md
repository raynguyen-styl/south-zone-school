## ADDED Requirements

### Requirement: A school's mass is pickable, and picking it does what picking its marker does

Picking a school's geometry in the estate SHALL have the same effect as picking its marker:
an onboarded school is selected, and a school with no package begins onboarding. No school
SHALL be reachable only through its marker.

The marker is a label floating above the roof; the school is the thing on the ground with
the crest on it. A reader points at the building. Wiring only the label meant that every
click that missed a small piece of HTML did nothing at all, which reads as a scene that is
decorative — the single most damaging thing an evaluator can conclude about a
three-dimensional view, because it is the conclusion they are already half expecting.

#### Scenario: Picking an onboarded school's mass opens it

- **WHEN** an onboarded school's geometry is picked
- **THEN** that school is selected, exactly as picking its marker would

#### Scenario: Picking a school with no package begins onboarding

- **WHEN** the geometry of a school under contract with no package is picked
- **THEN** onboarding begins for that school, exactly as picking its marker would

#### Scenario: Nothing is reachable only by its marker

- **WHEN** every pickable thing in the estate is enumerated
- **THEN** each has both a pickable body and a marker, and both lead to the same place

### Requirement: Every altitude offers a way back to its establishing shot

Each altitude SHALL offer a visible control that returns the camera to that altitude's
establishing shot, without changing the selection. The control SHALL be present whether or
not the camera has been moved.

The camera stopped following every repaint so that a presenter could orbit a building for
longer than one reporting interval. That fix removed the only thing that ever recentred the
view, so a presenter who orbits away — or opens a section and wants the whole school back —
has no way home but to leave the altitude and return to it, which loses their selection and
their place.

It does not change the selection, because returning the camera and abandoning what you were
looking at are two different intentions and a reader who wanted one and got both will not
press it again.

It is a control rather than a keystroke because a presenter's hands are on a trackpad in
front of a room, and a keystroke nobody can see is not a feature in a pitch.

#### Scenario: The estate returns to its establishing shot

- **WHEN** the camera has been orbited at the estate and the control is activated
- **THEN** the establishing shot of the estate is framed and the selection is unchanged

#### Scenario: A school returns to its whole-school shot with a section still open

- **WHEN** a section is open, the camera has been moved, and the control is activated
- **THEN** the whole school is framed, the section stays open and the selection is unchanged

#### Scenario: The control is present before the camera has been moved

- **WHEN** an altitude is first drawn
- **THEN** the control is present and activating it leaves the frame where it already was
