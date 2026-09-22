## ADDED Requirements

### Requirement: The demonstration opens on where the contract is

The application SHALL provide an estate section, SHALL place it first in the rail, and
SHALL open on it when no section is named in the URL.

The portfolio answers what needs attention. Nothing answered the question that precedes
it — where this contract is — and South Zone is an administrative grouping rather than a
compass direction, so the room's own instinct about it is wrong. A presenter should not
have to assert the shape of the estate over a field of dots.

#### Scenario: A cold start lands on the estate

- **WHEN** the application is opened with no `?section`
- **THEN** the estate section is shown and marked current in the rail

#### Scenario: A named section still wins

- **WHEN** the application is opened with a valid `?section`
- **THEN** that section is shown, so a rehearsal or a screenshot can start anywhere

### Requirement: Every campus under contract stands on a real map of Singapore

The estate section SHALL draw Singapore's planning areas from published boundary data
embedded in the build, SHALL place one mark per campus at its roster coordinate, and SHALL
make no network request to do either.

A coastline is what turns forty-eight coordinates into an estate a reader can place. A
tile service would do it better and would end the offline guarantee the whole demonstration
rests on.

#### Scenario: The island is drawn without a basemap

- **WHEN** the estate section is rendered
- **THEN** the planning areas are drawn from embedded data and no request leaves the page

#### Scenario: Every campus is on land

- **WHEN** each campus in the roster is tested against the boundary data
- **THEN** every one falls inside a planning area

#### Scenario: A campus added to the roster appears with no code change

- **WHEN** a campus is added to the roster
- **THEN** it appears on the map and in the list, and no module outside the data layer is
  edited

### Requirement: A campus is identified by its own crest, or by its initials

The estate section SHALL draw each campus's crest where one is held in the build, SHALL
draw letters derived from the campus name where one is not, and SHALL state on screen
where the crests came from and that each remains its school's property.

A crest is how a school is recognised by the people who run it. Using one to identify a
campus is not the same as using it as a product mark, and the difference has to be visible:
attribution on the screen the crests are on.

#### Scenario: A campus with no crest file is still marked

- **WHEN** a campus has no crest in the build, including one onboarded during the session
- **THEN** it is drawn with letters derived from its name rather than a missing image

#### Scenario: The crests are attributed where they are shown

- **WHEN** the estate section is rendered
- **THEN** the source of the crests and the statement that each remains its school's
  property are visible without interaction

#### Scenario: No crest appears as the product's own mark

- **WHEN** any other screen is rendered
- **THEN** no school crest, ministry crest or state crest appears in the application's
  branding

### Requirement: The estate section states which campuses open and why the rest do not

The estate section SHALL determine from the roster which campuses can be opened, SHALL
draw the rest as unavailable by a means other than colour alone, SHALL keep them out of
the keyboard order, and SHALL state in words where such a campus can be opened instead.

A greyed mark with no way forward reads as a broken product. One that names the way
forward reads as a scoped one, and the scope is the truth: every campus is live on the
portfolio.

#### Scenario: A campus with an authored site plan opens its twin

- **WHEN** a campus whose roster entry names a site plan is activated
- **THEN** the campus twin opens at that campus

#### Scenario: A campus without one refuses, and says where to go

- **WHEN** a campus whose roster entry names no site plan is on screen
- **THEN** it is drawn greyed, is not reachable by Tab, and states that it is live in the
  portfolio

#### Scenario: The count of what opens is derived, not written

- **WHEN** the estate section states how many campuses open from it
- **THEN** that number is derived from the same answer that greys the others

### Requirement: The estate section reports no severity

The estate section SHALL NOT display a status, a severity, a condition count or a reading
for any campus.

Two screens ranking the same estate are two rankings that will eventually disagree, in
front of the buyer. It would also put an alarm colour on a school's own badge.

#### Scenario: A campus with a critical condition looks like any other

- **WHEN** a campus has a critical condition
- **THEN** its mark on the estate map is drawn no differently from a campus within
  thresholds
