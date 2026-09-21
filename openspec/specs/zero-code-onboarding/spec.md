# zero-code-onboarding Specification

## Purpose
TBD - created by archiving change szs-zero-code-onboarding. Update Purpose after archive.
## Requirements
### Requirement: A campus can be added while the application is running

The platform SHALL accept a new campus record at runtime and SHALL produce a complete
campus from it without a rebuild, a reload or an edit to any file.

This is Definition of Done criterion 2. The property already holds in the code — the
registry generator is a pure function of a campus identifier — but until it can be
exercised from the running application it is a claim on a slide rather than a
demonstration, and Build Brief §2 asks for the demonstration.

#### Scenario: A campus entered at runtime gets a complete estate

- **WHEN** a valid campus record is submitted from the running application
- **THEN** that campus has blocks, rooms and instrumented devices generated for it, and it
  appears in the portfolio without the page being reloaded

#### Scenario: The generated estate is produced by the same code as the other campuses

- **WHEN** an onboarded campus's registry is compared with a campus from the contract
  roster
- **THEN** both were produced by the same registry generator from their identifier and the
  run seed, and no onboarding-specific code path exists

#### Scenario: The new campus reaches every surface

- **WHEN** a campus has been onboarded
- **THEN** it is ranked in the portfolio, can be opened in the campus twin, contributes any
  conditions it has to the alert band, and is eligible for the morning dispatch plan

### Requirement: Onboarding a campus does not disturb the campuses already present

The platform SHALL leave every existing campus's estate, readings, conditions, alarms and
work orders unchanged when a campus is onboarded.

A campus's random stream is seeded from its own identifier for this reason. If onboarding
moved another school's rooms, then onboarding would not be free — it would be a change to
the whole estate, and the demonstration would be showing the opposite of what it claims.

#### Scenario: Existing estates are byte-identical after an onboarding

- **WHEN** a campus is onboarded
- **THEN** every other campus's registry is identical to what it was before

#### Scenario: Open work orders and acknowledged alarms survive

- **WHEN** a campus is onboarded while work orders are open and alarms are acknowledged
- **THEN** those work orders remain open and those acknowledgements remain recorded

### Requirement: The contract roster stays at the campuses under contract

The platform SHALL hold onboarded campuses separately from the contract roster, and the
coverage statement SHALL continue to describe the contract rather than the session.

`COVERAGE` is a factual claim about the buyer's own contract, derived from the roster so it
cannot drift. A campus added on stage is not part of that contract, and a header that said
otherwise would be making a false statement about the buyer's business in front of the
buyer.

#### Scenario: The coverage sentence does not change when a campus is onboarded

- **WHEN** a campus is onboarded
- **THEN** the coverage statement still names the number of campuses under contract, and
  that number has not changed

#### Scenario: The screen distinguishes contract campuses from onboarded ones

- **WHEN** at least one campus has been onboarded
- **THEN** the estate scope on screen states both counts separately, and the onboarded
  campus is marked as onboarded in this session wherever it is listed

### Requirement: A campus record is validated before anything is created

The platform SHALL validate a campus record and SHALL reject it with a stated reason,
naming the field at fault, before any registry, topic or device is created for it.

The campus identifier becomes a segment of every topic on that campus and a key in several
maps. A name that cannot become a legal identifier must fail at the form, in words a
presenter can act on, rather than throwing inside the topic builder once the campus is
half-added.

#### Scenario: The identifier is derived from the name and must be legal

- **WHEN** a campus name is submitted
- **THEN** an identifier is derived from it as lowercase alphanumerics separated by single
  hyphens, and the record is rejected if the result is not a legal identifier or is a
  reserved topic segment

#### Scenario: A duplicate campus is refused

- **WHEN** a record is submitted whose derived identifier already names a campus, whether
  from the contract roster or from an earlier onboarding in this session
- **THEN** the record is refused and the reason names the existing campus

#### Scenario: Required fields are required and stated

- **WHEN** a record is submitted with a missing or malformed name, level, cluster, street
  or postal code
- **THEN** it is refused, the message names the field, and nothing has been created

#### Scenario: A malformed coordinate is refused rather than accepted and drawn

- **WHEN** a record is submitted with a coordinate that is not a number, or that falls
  outside Singapore
- **THEN** it is refused and names the coordinate field, rather than placing a marker
  somewhere plausible

### Requirement: A campus without coordinates onboards completely

The platform SHALL onboard a campus whose coordinates are not given, and SHALL NOT assign
it a default position on the map.

Most schools' coordinates are not known to anybody in the room. Making them mandatory would
mean the demonstration fails at exactly the moment the buyer names a school. Only the map
pin needs a position; nothing else does.

#### Scenario: The campus is fully monitored without a position

- **WHEN** a campus is onboarded with no coordinates
- **THEN** it has an estate, readings, a portfolio rank and dispatch eligibility, exactly
  as a campus with coordinates does

#### Scenario: It is listed rather than pinned

- **WHEN** a campus with no coordinates is shown on the portfolio
- **THEN** it is listed with its location stated as not set, and no marker is drawn for it
  at any position

### Requirement: The onboarding states what was generated and what was not done

The platform SHALL present, at the moment a campus is onboarded, the counts of what was
generated, an example topic from the new campus, the result of checking those topics
against the estate subscription, and the elapsed time.

The figures SHALL be computed from the campus just created rather than stated as fixed
text.

An evaluator's objection to this demonstration is that it was prepared. The answer is not a
louder claim, it is a panel whose numbers are derived in front of them — including one, the
subscription check, that would visibly fail if the topic contract were ever broken.

#### Scenario: The subscription check is a real match

- **WHEN** the evidence is shown
- **THEN** every topic generated for the new campus has been tested against the estate
  rollup subscription, and the number that matched is reported against the number tested

#### Scenario: The example topic comes from the new campus

- **WHEN** the evidence is shown
- **THEN** the example topic names the new campus and one of its rooms, and is a topic the
  platform actually generated rather than a template

#### Scenario: Nothing claims that files were unchanged

- **WHEN** the evidence is shown
- **THEN** it reports what was generated and what was matched, and makes no unverifiable
  claim about the build

### Requirement: The onboarding states plainly that it does not persist

The platform SHALL state, where a campus is onboarded, that the campus exists for this
session only and is not written anywhere.

There is no backend and no login in this prototype. An onboarding that silently implied
persistence would be the first untrue thing on the screen, and it would be discovered by
the first person who reloaded the page.

#### Scenario: The session-only limit is on the screen, not in a document

- **WHEN** a campus is onboarded
- **THEN** the screen states that it lasts for this session only

#### Scenario: Geocoding is named as not performed

- **WHEN** the coordinate fields are shown
- **THEN** the screen states that the delivered system resolves a postal code through a
  public geocoding service and that this build makes no network request

### Requirement: The onboarded campus is ranked by the same rule as every other campus

The platform SHALL rank an onboarded campus by the same derivation as the contract
campuses, and SHALL NOT give it a position it has not earned.

Criterion 6 says the ranking matches a physical walk-through. A campus floated to the top
because it is new would be a ranking that describes our demonstration rather than the
estate, and it is the kind of thing a technical evaluator checks by scrolling.

#### Scenario: A healthy onboarded campus does not outrank a campus in alarm

- **WHEN** a campus with no conditions is onboarded while other campuses hold critical
  conditions
- **THEN** it is ranked below them

#### Scenario: It is brought into view without being moved

- **WHEN** a campus is onboarded
- **THEN** the portfolio brings its row into view and marks it, and its position in the
  ranking is unchanged by that marking

### Requirement: No view learns the name of a school from this change

The platform SHALL onboard a campus through code that names no school, and the existing
prohibition on a school identifier appearing in a `ui/` module SHALL continue to hold.

Criterion 2 is a claim about the whole codebase, not about one entry point. A form that
worked only because it had been rehearsed with one school would be the failure it exists to
disprove.

#### Scenario: The onboarding form contains no school identifier

- **WHEN** the repository's campus-literal check is run over the user interface modules
- **THEN** it passes, including for the modules added by this change

