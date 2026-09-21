# Proposal — the eighth domain stops being empty

## Why

The platform claims eight sensor domains. Seven of them light up. `security-access` has
never raised anything, at any campus, on any seed — because `conditionsFrom` returns early
for every discrete sensor type, and `door-contact` is the only type in that domain.

This has been carried forward, written down and not fixed across three changes now
(`szs-campus-twin`, `szs-alarms-and-work-orders`, `szs-morning-dispatch`). It is the one
claim on screen that an evaluator can falsify in about forty seconds: filter the campus
twin by *Security & Access*, at any campus, and nothing is ever there.

The eight-domain figure is load-bearing — it came from the Build Brief §3 taxonomy and
it is repeated on the CP1 sheet. A domain that is declared and permanently silent is worse
than seven honest domains, because it invites the question of which of the other seven are
also decorative.

**Everything this needs is already in the repository and unused.** `thresholds.js` declares
a sustain period keyed `door-contact:held-open`. `taxonomy.js` declares three states for the
type and the reading model has only ever produced two. The taxonomy's own `decision` field
for `door-contact` reads *"Security monitoring after hours; held-open alarms on specialised
labs."* `engine.js` maps `door-contact` to the condition kind `security`, and
`dispatch.js` already carries a proposal for that kind — general trade, immediate, one
adjustable door closer. The rule is the only missing piece, and writing it connects five
things that were each built expecting it.

## What changes

A door contact raises a **held-open** condition. Not "a door is open" — a door being open
is a person walking through it, forty times a morning, at every campus. Held open is the
state the sensor itself declares after its own local timer, and it is the state the
taxonomy has been declaring since the taxonomy was written.

Severity comes from the room, which the device already carries: a plant room or a
laboratory held open is CRITICAL, anywhere else is WARNING. A propped riser door at a
school is a different fact from a propped staircase door, and the room kind is the only
thing that distinguishes them.

A fourth scripted scenario puts one plant room door in that state at a fourth campus, so
the domain is visible in the demonstration rather than merely reachable.

## What is deliberately NOT in this change

- **After-hours monitoring.** The taxonomy's decision line names it, and it needs a school
  calendar this prototype does not have: term dates, public holidays, examination periods,
  CCA evenings, and the caretaker who is legitimately in the building at 06:00. A rule that
  called every one of those a security incident would be demonstrated once and then
  switched off. Raising it needs the buyer's own schedule, and that is a conversation, not
  a commit.
- **Access control of any kind.** No badges, no card readers, no door release, no
  credentials. This platform observes a contact closure; it does not let anybody in or keep
  anybody out, and the screen must not suggest otherwise.
- **Anything at the level of a person.** `cubicle-occupancy` is the other discrete type and
  it continues to raise no condition at all. The obvious rule — a cubicle engaged for an
  unusually long time — is a surveillance feature pointed at children in a school toilet,
  and we are not offering it at any price. That is now a stated decision in the code rather
  than an accident of an early return. It follows the same line as the no-cameras rule in
  `CLAUDE.md`: student privacy is not a tradeoff.
- Door-open counts, dwell analytics, tailgating detection, perimeter zoning.

## Simulated versus real

Everything about the door is simulated, as everywhere else in this build, and the screens
that show it already carry the simulation disclosure — the status bar strip and the
scenario provenance line. **What is real** is the citation chain: the condition's `basis`
names the operational rule and the room kind that set its severity, exactly as the ammonia
condition names the WSH First Schedule. Nothing here claims a standard it does not have —
there is no published Singapore limit on how long a plant room door may stand open, and the
basis says in plain words that this is an operational rule rather than a regulation.

The fourth scenario finds its room by kind, never by name, like the other three.

## What the buyer concludes

That the taxonomy is a real structure rather than a diagram — that adding the rule for a
domain is a change to one function and a threshold entry, not a new module and not a new
screen. The held-open door appears in the alert band, on the campus twin, in the
*Security & Access* filter, as an acknowledgeable alarm, and as a general-trade job with a
door closer on the morning route, **without one line of code being written in any of those
five places**. That is the same argument as zero-new-code onboarding (DoD 2), made along the
other axis: a new campus costs nothing, and so does a new rule inside an existing domain.

It also answers a question the room has not asked yet: what happens the first time the
contractor wants a rule we did not think of.
