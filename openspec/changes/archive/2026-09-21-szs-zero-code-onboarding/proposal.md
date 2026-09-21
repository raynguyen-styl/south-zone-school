# Proposal — let the buyer name the school

## Why

Definition of Done criterion 2 is *"second-school onboarding with ZERO NEW CODE"*, and it
is the only one of the six that is currently **asserted rather than demonstrated**.

The property genuinely holds. `registryFor(campusId, seed)` is a pure function of a campus
identifier and knows no school's name. Every topic names its school before it names its
sensor type, so the whole estate rolls up through one subscription, `styl/fm/+/#`. A
campus's random stream is seeded from its own id, so campus 49 cannot move campus 12's
rooms. Three separate pieces of the build were shaped by this requirement.

**None of that is visible from the buyer's chair.** What an evaluator sees is 48 campuses
that were in the repository when the page loaded. The claim that a 49th costs nothing is
exactly the kind of claim every FM platform vendor makes on a slide, and the room has heard
it before. Build Brief §2 — *"build ONE platform, NOT one dashboard per school"* — is the
commercial argument of the whole bid: it is what separates a platform the contractor buys
once from an integration they pay for 48 times. Leaving it on a slide wastes it.

The version that cannot be faked is the one where **the buyer names the school**. Vincent
names a campus that is not on the screen, it is typed in, and it is live — ranked, drilled
into, instrumented, on the morning route — before he has finished the sentence. Nothing
about that can be pre-rehearsed, and that is the point.

## What changes

A campus can be added **while the application is running**, from the estate view, by
entering what the roster actually holds: name, level, cluster, street, postal code and —
optionally — coordinates. Nothing is rebuilt, nothing is reloaded, no file is edited.

What comes back is a complete campus: blocks, floors, rooms, instrumented devices, live
readings, conditions, a place in the portfolio ranking and a place on the dispatch board,
all generated from the identifier by code that has existed since `szs-campus-model`.

Beside it, an **evidence panel** that states what did *not* happen, in checkable terms
rather than as a boast: the elapsed seconds, the counts of what was generated, an example
topic from the new campus, and the confirmation — computed, not typed — that every one of
those topics is already reached by the one subscription the portfolio uses.

The 48 stay 48. An onboarded campus is held separately from the contract roster and the
header says so, because *"48 campuses under this FM contract"* is a factual claim about the
buyer's contract and a campus we added on stage is not part of it.

## What is deliberately NOT in this change

- **Persistence.** There is no backend and no login in this prototype, so an onboarded
  campus lives until the page is reloaded. The panel says that in plain words. Pretending
  otherwise would be the first dishonest thing on the screen.
- **Geocoding.** The delivered system would resolve a postal code through OneMap, the
  Singapore Land Authority's public geocoding service. This build makes no network request
  at all, so coordinates are typed if the buyer has them and omitted if not. **A campus
  with no coordinates still onboards completely** and is listed beside the map rather than
  given a pin somewhere plausible. An invented pin is an invented fact.
- **A shortlist of the other 35 South Zone schools.** MOE's zone has 83 schools and this
  contract covers 48. Shipping the remaining names with addresses and coordinates we have
  not verified would break the repository's one accuracy rule — school identity is real,
  everything else is synthetic — in the file a bidding FM contractor is most likely to
  check. The form takes the buyer's own record instead.
- **Editing or removing a campus**, bulk import, CSV upload, and any notion of a tenant or
  an account. All of those are delivered-system concerns and none of them argues DoD 2.
- **Changing what the 48 are.** `CAMPUSES` stays frozen at the contract roster, and
  `COVERAGE` keeps saying 48.

## Simulated versus real

The onboarded campus's **estate is synthetic**, exactly as the other 48 are, and it carries
the same provenance line that every generated floor plan already carries — the panel repeats
it at the moment of creation so nobody can miss it.

**What is real is the mechanism.** The registry generator, the topic builder, the wildcard
matcher, the ranking and the dispatch plan that the new campus flows through are the same
code paths the existing campuses use; there is no onboarding-only path anywhere. The
evidence panel's subscription check is a real match of every generated topic against
`styl/fm/+/#` rather than a sentence asserting it.

**What is the buyer's** is the campus record. We do not claim a school's cluster or its
address; those are typed by whoever knows them.

## What the buyer concludes

That the 49th school is a line in a roster, and the 83rd is too. That the number they were
quoted for onboarding a site is a number about our deployment process, not about our
software — because they just watched a site onboard in the time it took to type it.

And, for a contractor whose bid may grow from 48 campuses to the whole zone mid-term, that
the cost of that growth is knowable. That is the question behind DoD 2, and Build Brief §2
is explicit that it should be demonstrated on stage rather than asserted on a slide.
