# The twin rebuild: two schools in three dimensions, one system, two data sources

## Why

The prototype answers the Build Brief on paper and contradicts it on screen.

**The demonstration is a script.** Four faults are hard-wired into `src/sim/scenarios.js`,
fired at boot, and re-fired with the `r` key. A presenter can show those four things and
nothing else. The brief specifies 8 domains and 12 sensor types; the demonstration exercises
four of them. There is no way to show a bin filling, a pump about to fail, a classroom that
is not fit to teach in, or a door held open, because nobody wrote a script for those. A
scripted demonstration also cannot answer the only question the room actually has — *what
happens when my school does something you did not rehearse* — and the honest answer today
is that nothing happens.

**There is no system underneath.** Every reading is generated in the browser, which was the
right call for a first prototype and is now the ceiling. There is no store, no history
beyond twenty-four reports held in a tab, no API, and therefore no Live mode at all. The
brief's component map names Solace, ThingsBoard and ClickHouse; the prototype has a
comment saying they are out of scope. `docs/brief-gap-analysis.md` catalogued the
consequences: no device management, no event log, no thresholds view, no system health, and
a portfolio that ranks by conditions where the brief asks for open work orders.

**The twin is a diagram.** The brief asks for "the floor plan or 3D massing of one school,
live", and for the campus in plan with "buildings and blocks coloured by the worst open
condition inside them". What exists is one SVG floor at a time, with the other blocks drawn
as empty outlines carrying no state. Forty-eight campuses arrive at it as the same generated
corridor spine. A buyer with an estate in their head is asking whether this thing knows
their buildings, and the answer is visibly no.

None of that is fixable by extension. The data layer is right — the taxonomy, the published
thresholds, the twin roll-up, the two ledgers and the topic contract are the defensible
parts and they survive intact. Everything above them is built for a demonstration that is
being deleted.

## The shape of it, and why

**One platform module, hosted twice.** `src/platform/` holds the reading generator, the rule
engine, the staleness sweeper, both ledgers and the registry. It imports no view, touches no
DOM and reads no clock. The browser hosts it in Demo; the API container hosts it in Live.
That is the answer to *is Live really the same system* — it is the same file, and
`qa/platform-purity.mjs` fails the build if it ever stops being. Three architectures were
designed and judged independently; each judge picked a different one, and the disagreement
was entirely about where this module runs. Hosting it twice is what makes all three judges
right.

**Demo needs nothing but a browser.** No API, no database, no Docker, no network request. A
pitch that depends on a container starting is a pitch that can fail in the room, and the
brief's own note says the demonstration must survive a borrowed laptop. Live adds one
process and one store; it never becomes a prerequisite for showing the product.

**A control board instead of a script.** Every scenario the platform supports, derived from
the taxonomy rather than authored, grouped by the brief's eight domains, fired at whatever
the presenter has on screen. Each tile states the threshold it will cross, the published
basis of that threshold, the severity it expects, and how many reports it will take. Two
build gates make "all possibilities" checkable rather than claimed: one fails if any of the
12 types, any of the 8 domains or any declared discrete state is unreachable from the board;
the other boots the platform headlessly and fails unless every tile produces exactly the
severity it promises.

**Two schools onboarded, a third in the presenter's hand.** Gan Eng Seng School and Gan Eng
Seng Primary are real schools on their real OpenStreetMap footprints, cut into wings and
validated. Radin Mas Primary is packaged and staged rather than installed, so onboarding
happens on stage: a data package, validated on import, with an evidence card the machine
computes. The other 46 South Zone schools stay on the map as a greyed catalogue and carry no
telemetry at all — a build gate fails if a device ever exists for one of them.

**Singapore in three dimensions, under school crests.** The estate map is the establishing
shot the brief asks for and the reference implementation you named: a crest on every school,
the onboarded ones ringed by their highest open severity with the severity word in text.
Click a crest and the school's massing rises from its real footprint; click a block and its
floors separate; click a floor, then a room, and the devices are there. Four altitudes, one
data model, which is the brief's own sentence.

**Four tabs, and the drill is one of them.** The workspace being replaced had six rail
entries named after the modules that rendered them, two of which showed the same conditions
twice. The replacement has four, each answering a different question, and the estate, the
school and the room are three altitudes of the first one rather than three destinations:

- **Twin** — the estate under crests, a school massed from its own footprint, a room with its
  devices. Activating a school that has no package starts onboarding it rather than greying
  out, because *any school is one package away* is the argument and it costs one click to
  show.
- **Operations** — every school ranked by what needs attention, with acknowledge and assign
  in place; the caretakers who do the work, with trade, coverage and shift; and the
  maintenance calendar the planned year sits on. One tab because they are one decision.
- **Devices** — the registry, the types, the thresholds read-only with their published basis,
  and the platform's own health.
- **Analysis** — energy attributed to a named circuit, utilisation against the timetable,
  and a report that carries its own disclosure when it leaves the room.

Caretakers, the calendar and the analysis tab are new capabilities in this revision; the
first version of this change specified the twin, the board and the devices and stopped there.

**The screen always states its data source.** Composed in one place, server-side in Live, and
printed by the chip, the legend, every tab footer and the room panel. Every reading carries
a quality of measured or simulated, and the API refuses a payload without one.

## What the buyer would conclude

That this is a platform they could run, not a slideshow of one. Their two schools are on
their island under their own badges; a problem shows itself at every altitude down to the
device; the third school onboards in front of them with a machine-computed evidence card
reading *no code added, no integrations added*; and when the presenter is asked for
something nobody rehearsed, the board has a tile for it.

## What this change does not do

- **It does not deploy ClickHouse to the shared host.** The database is behind a compose
  profile for local development. On the shared host the API runs with an in-memory window
  and the screen states that depth rather than implying a database.
- **It does not add a login.** The write routes are protected by an origin allow-list, a
  fail-closed token and a demonstration kill switch. That is an envelope, not
  authentication, and the runbook says so.
- **It does not make thresholds editable.** They ship read-only with their authority and
  published basis, and the screen says why.
- **It does not claim a Solace or ThingsBoard integration.** The MQTT source is real and runs
  against a local broker behind a profile; the ThingsBoard and Solace adapters are documented
  stubs with the seam named.
- **It does not survey a building.** Footprints are OpenStreetMap's and attributed on screen;
  every room inside one is generated and labelled as a representative arrangement.
- **It does not keep the scripted demonstration.** `src/sim/scenarios.js`, the scripted
  overnight job, the scripted morning route and the re-fire key are deleted. The assignable
  half of dispatch survives as a work board.

## What it carries forward rather than claims

**Nine requirements were written for this change and are not built by it.** They were removed
from its deltas rather than left in, because a requirement in `openspec/specs/` is a
statement that the product does the thing, and these would have been nine false ones in the
document a buyer is asked to trust.

They are carried into `szs-operator-surface`, which builds them: the dispatch route and its
parts manifest, the device trend card, the event log, the measured delivery figure, silencing
a device from the device list, the API rebuilding its ledgers on restart, and the aggregate
query that answers a question longer than the raw retention window.

The MQTT producer remains what the component map above said it would be: a named seam with a
documented stub behind it, and a source sentence on screen that says which producer is
actually running.

## What it supersedes

Sixteen existing capabilities are retired because their subject has been replaced rather than
extended: `telemetry-simulation`, `morning-dispatch`, `campus-twin`, `map-legibility`,
`plan-overlay`, `portfolio-view`, `trace-replay`, `telemetry-history`, `condition-surfacing`,
`condition-drill-down`, `zero-code-onboarding`, `housekeeping`, `washroom-cluster`,
`timetable-utilisation`, `savings` and `per-campus-savings`. Each retired requirement names
the capability that takes it over, in its own removal delta, so nothing is dropped silently.

Eight capabilities are untouched and remain the foundation everything above them stands on:
`sensor-taxonomy`, `topic-contract`, `digital-twin-model`, `campus-model`, `school-roster`,
`alarms-and-work-orders`, `basis-disclosure` and `security-access`. They are the part of the
prototype that was right.
