# Design — onboarding as a runtime fact

## Which DoD criteria this serves

**Criterion 2 — second-school onboarding with zero new code — directly and as its whole
purpose.** It is demonstrated by adding a campus in front of the room without reloading
the page, and the evidence for "zero new code" is that it happens after the build, from a
form, with the developer tools closed.

**Criterion 6 — the portfolio ranking matches a walk-through — as a consequence.** The
onboarded campus is ranked by the same `rankedRows()` derivation as the other 48. If it
appeared pinned to the bottom of the list, or above a campus with worse conditions, the
ranking would be a property of the roster's order rather than of the estate's state.

**Criterion 3 — a silent sensor is never a zero — incidentally.** A campus onboarded at
07:04 has no reading history at all, and the panel must not print zeros while it waits for
its first tick. It shows the estate it generated and says the first reading is pending;
after one interval it has readings like everything else.

## The shape

```
     the form                the data layer              what already existed
  ┌──────────────┐        ┌──────────────────┐        ┌──────────────────────┐
  │ name         │        │ parseCampusDraft │        │ registryFor(id,seed) │
  │ level        │──────▶ │  → validate      │──────▶ │ streamFor(id,seed)   │
  │ cluster      │        │  → slug an id    │        │ topicFor(...)        │
  │ street       │        └────────┬─────────┘        │ rankedRows()         │
  │ postal code  │                 │                  │ buildPlan()          │
  │ lat/lng (opt)│        ┌────────▼─────────┐        └──────────────────────┘
  └──────────────┘        │ onboardCampus()  │                  ▲
                          │  roster.js       │                  │
                          └────────┬─────────┘                  │
                                   │                            │
                          ┌────────▼─────────┐                  │
                          │ engine.onboard() │──────────────────┘
                          │ store.onboard()  │
                          └──────────────────┘
```

Everything in the right-hand column is untouched. That column is the change's entire
argument, so any line added to it is a line that has to be justified in the tasks file.

## The decisions

### The contract roster and the onboarded list are two lists, not one

`CAMPUSES` stays frozen at 48 and keeps its meaning: *the campuses under this FM
contract*. Onboarded campuses go into a separate, mutable list, and `allCampuses()`
returns the concatenation for everything that walks the estate.

The alternative — pushing onto `CAMPUSES` — is one line shorter and wrong in a way that
would show up on screen. `COVERAGE.sentence` reads "48 campuses under this FM contract",
and it is derived from `CAMPUSES.length` precisely so it cannot drift from the data. Make
the roster mutable and the header starts claiming the contract covers 49 schools the
moment we add one on stage. That is a false statement about the buyer's own contract, made
in the header, in front of the buyer.

Holding them apart also gives the header something true and useful to say: *48 under
contract · 1 onboarded in this session*.

**Alternatives rejected.** (a) Mutating `CAMPUSES` — above. (b) A `provisional: true` flag
on a single list — every consumer then has to remember to filter, and the ones that forget
are the ones that produce the wrong number. Two lists make the distinction structural.

### The campus id is derived from the name, and the derivation is strict

`slugFor(name)` lowercases, strips anything that is not a letter, digit or space, and joins
with single hyphens — producing exactly the identifier grammar `taxonomy.js` already
enforces. The result is fed straight to `assertIdentifier`, so a name that cannot become a
legal identifier is rejected **at the form**, with the reason, rather than throwing three
layers down inside `topicFor` after the campus is half-added.

This matters more than it looks. The id becomes a topic segment at every level of the
hierarchy and a key in four maps. A name with a slash in it would silently add a level to
the topic tree.

**Alternatives rejected.** Asking the presenter to type the id as well — two fields that
must agree, one of which is a machine concern, typed under stage pressure.

### A campus with no coordinates onboards anyway

The registry, the devices, the conditions, the ranking and the dispatch board need a campus
id. Only the map pin needs a position. Making coordinates mandatory would mean the
demonstration fails when the buyer names a school whose coordinates nobody in the room
knows — which is most schools.

So `lat`/`lng` are optional. A campus without them is ranked and drilled into normally, and
the portfolio lists it beside the map under a heading that says its location is not set. It
is **not** given a default pin: a marker in the Singapore Strait is a visible error, and a
marker at the zone's centroid is an invisible lie.

**Alternatives rejected.** (a) Geocoding from the postal code's sector — the sector-to-area
mapping is real and published, but a sector centroid is not a school and we would be
drawing a pin we invented. (b) Calling OneMap live — the build makes no network request by
design, and a demo that needs the venue's wifi is a demo that can fail in the room. OneMap
is named on screen as the delivered system's answer, which is true and costs nothing.

### The evidence panel checks its claims instead of stating them

Three of the four figures on the panel are computed at the moment they are shown:

- **Generated counts** come from the registry that was just built.
- **The example topic** is taken from a real device on the new campus.
- **The subscription check** runs every generated topic through a new
  `matchesRollup(topic)` in `taxonomy.js` and reports how many matched. If the topic
  contract were ever broken, this would print a number less than the total, on stage.

Only the elapsed time is measured rather than derived, and it is measured in `main.js`,
which is the only module allowed to read a clock.

`matchesRollup` is nine lines and it makes `ROLLUP_WILDCARD` — until now a documented
string — into something the product can be held to. That is worth the nine lines
independently of this change.

**Alternatives rejected.** A hardcoded "0 files changed" line. It would be true and it
would be worth nothing, because it is exactly what a slide says.

### The form lives on the portfolio, not in the rail

The rail is the pitch order (Build Brief §5.2) and a sixth entry would break it. More
importantly, onboarding is a thing you do *to the estate*, and the estate is the portfolio:
the new pin appears on the same screen, in the same frame, as the button that created it.
Putting it behind a rail section would separate the action from its result by a navigation.

### Nothing about onboarding reaches a view that is not the onboarding form

`qa/no-campus-literals.mjs` already fails the build if a `ui/` module names a school. The
onboarding form must pass it too: it takes a record and knows nothing about which school it
is. The pilot and the onboarding target keep being read from `roster.js`.

## What is simulated or stubbed after this change

- **The onboarded estate**, like every other estate here. Same `provenance` string, shown
  at the moment of creation as well as on the floor plan.
- **Persistence** — nothing is written anywhere. Stated on the panel.
- **Geocoding** — not performed. Named as OneMap, marked as not implemented in this build.
- **The first reading** — a campus onboarded between ticks has no readings for up to one
  reporting interval. This is the honest behaviour of a device that has not reported yet,
  and it is the same shape DoD 3 already requires: no value rather than a zero.

## The risk this change carries

The onboarded campus is ranked against the other 48 by the same derivation — which means
that if its generated estate happens to be healthy, it sorts to the bottom of a list of 49
and the presenter has to scroll to find the thing they just created. The portfolio must
therefore **bring the newly onboarded campus into view and mark it**, without changing its
rank. Marking it is a presentation concern; moving it would break criterion 6 to make a
demo easier, which is the wrong trade and would be spotted.
