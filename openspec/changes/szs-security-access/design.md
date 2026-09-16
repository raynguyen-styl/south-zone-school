# Design — a held-open door

## The shape of it

Five things already exist and expect each other. This change writes the one function that
joins them, and adds nothing structural.

```
taxonomy.js          door-contact, domain security-access,
                     states: closed | open | held-open      <- third state never produced
                     decision: "held-open alarms on specialised labs"

thresholds.js        SUSTAIN_MS['door-contact:held-open']   <- declared, never read
                     (no threshold entry — see below)

engine.js            readingFor()   -> { open }             <- emits no held-open signal
                     stateOf()      -> 'open' | 'closed'    <- cannot return the third
                     conditionsFrom() -> returns early for every discrete type   << THE GAP
                     CONDITION_KIND['door-contact'] = 'security'

dispatch.js          PROPOSAL_FOR.security = general / immediate / GEN-DOOR-CLS
```

Everything below `conditionsFrom` — the sustain rule, the alarm ledger, the alert band, the
campus twin's domain filter, the proposal form, the dispatch board's general route — is
generic over conditions and needs no change whatsoever. That is the point being
demonstrated, so any edit to those files in this change would be evidence against the
argument the change is making.

## Held open, not open

**A door being open is not a condition, and this is the whole design decision.**

The current reading model emits `{ open: busy > 0 && chance(0.15) }` — during school hours,
about one report in seven, at every door in the estate. If open raised a condition, the
demo would produce several hundred security alarms the moment the school day starts, which
is not a feature, it is the reason nobody trusts building alarm systems.

A real magnetic contact does not report "open" and leave the platform to reason about it.
It runs a local held-open timer and reports a distinct state when the door has not closed.
So the reading model gains a second signal, `held_open`, which normal traffic never sets:

```js
case 'door-contact':
  return {
    open: deviation?.open ?? (busy > 0 && rng.chance(0.15) ? 1 : 0),
    held_open: deviation?.held_open ?? 0,
  };
```

`held_open` implies `open` and the code asserts it rather than assuming it, so a deviation
that sets one and not the other cannot produce a door that is simultaneously closed and
held open.

### The two timers are different numbers and were the same number

`SUSTAIN_MS['door-contact:held-open']` was 300,000 ms. That figure is the **sensor's** local
held-open timer — five minutes is what a contact ships with — and it had been written into
the **platform's** sustain table, which answers a different question: how long a condition
must persist before the platform raises it.

At this build's ten-minute reporting interval, `sustainReports` turns 300,000 into
`max(1, ceil(0.5))` = **one report**, which is no debounce at all. A held-open door would
alarm on its first sample, and the sustain rule — the thing that separates a sensor
twitching at a limit from a room in trouble — would silently not apply to this one type.

Raised to 1,200,000 ms, which is two reports at the demo interval. Twenty minutes is also
the more defensible operational figure: five minutes is a delivery, twenty minutes is a
propped door. The sensor's own five-minute timer stays in the taxonomy where it belongs.

## Severity comes from the room

```js
const SECURED_KINDS = new Set(['plant-room', 'laboratory']);
severity = SECURED_KINDS.has(device.kind) ? 'CRITICAL' : 'WARNING';
```

`device.kind` is the room kind and is already on every device — `scheduledLit(at,
device.kind)` reads it for the lighting rule, so this introduces no new registry field and
no new lookup.

Plant rooms and laboratories, because those are the two kinds in this taxonomy that hold
something a school needs kept behind a door: switchgear, water plant, and chemicals. A
staircase door propped on a hot afternoon is a WARNING and should not compete with an
ammonia reading for the top of the list.

**This is an operational rule and the `basis` string says exactly that.** There is no
published Singapore standard on how long a plant room door may stand open, and inventing a
citation for one would be far worse than having none — the ammonia condition's authority
comes from being genuinely sourced, and a fake neighbour devalues it.

## No threshold entry, and why that is correct

Every other condition goes through `thresholdsFor()` and `classify()`. This one does not,
for the same reason the lighting rule does not: it is not a scalar crossing a limit. A door
is held open or it is not. `conditionsFrom` already has a precedent branch for exactly this
shape — `light-presence` returns early with a `classifyLighting` result — and the door
follows it rather than inventing a threshold of `held_open >= 1`, which would be arithmetic
theatre around a boolean.

The condition therefore carries `threshold: null`, which every view already handles: the
room panel's `limitPhrase` is written for it, because a stale device has no threshold
either.

## The fourth scenario

`plantRoomDoor(seed)` in `scenarios.js`, hosted at a fourth campus so the four scripted
faults are at four different schools and the portfolio's ranking has something to sort.

It finds an instrumented plant room by kind and takes its door contact. If a seed produces
a campus with no instrumented plant room it falls back to any room with a door contact, and
throws only if the campus has none at all — the same defensive shape `burntLighting` was
given after a hard requirement for three corridors crashed the application at boot for some
seeds. **A presenter reaching for `?seed=` mid-rehearsal must not be able to take the demo
down**, and that lesson was learned once already.

## Alternatives rejected

**Raise a condition on `open` and suppress it during school hours.** Cheaper — no new
signal, no reading-model change. Rejected because it makes the rule depend on a school
calendar the prototype does not have, and because the suppression window is where every
argument with the buyer would then happen. It is also exactly the after-hours rule this
change explicitly defers, arrived at by accident.

**Give `cubicle-occupancy` a long-engagement rule so both discrete types raise something.**
Symmetrical, and it would have closed the gap in one function instead of two. Rejected on
principle, and the principle is written into the code rather than left in this document: it
is a surveillance feature aimed at children in a school toilet. The same reasoning as the
no-cameras rule. It is not a capability we are withholding for a later phase — it is one we
are declining to build.

**Add a ninth "security" screen.** Rejected because it argues against the product. The
whole case is that a new rule inside an existing domain reaches every screen for free; a
dedicated screen would prove the opposite, and it would be the second-biggest new surface
in the build four days before the pitch.

**Implement the after-hours rule as well, since the taxonomy's decision line names it.**
Rejected on scope and honesty. See `proposal.md` — it needs the buyer's calendar. The
decision line stays as written because it describes the delivered system; this change
implements the half of it that can be implemented truthfully today.

## Which DoD criteria this serves, and how it is shown rather than asserted

- **DoD 2 — zero new code, along the rule axis.** Demonstrated by what this change does
  not touch. The held-open door appears in the alert band, the campus twin, the
  *Security & Access* filter, the alarm ledger and the dispatch board, and not one of
  those files is modified. `git show --stat` is the demonstration, and it is a stronger one
  than a screenshot.
- **DoD 4 — work order is not an alarm.** The new condition flows into the existing
  proposal path and produces a general-trade job carrying an adjustable door closer.
  Acknowledging it will not close that job; closing the job will not clear it, because the
  door is still open. `qa/no-conflation.mjs` covers the new kind with no change, since it
  iterates every condition the estate produces.
- **DoD 5 — severity as a word.** CRITICAL and WARNING are rendered as words by the
  components that already do so. The new surface to audit is none: no new colour, no new
  token, no new component.
- **DoD 6 — ranking matches a walk-through.** A campus with a held-open plant room door
  now outranks a quiet one, which is correct: somebody has to go and shut it.

## Still simulated after this change

The door, its state, and the scenario that props it. As with every other reading in the
build. The disclosure strip and the scenario provenance line already say so on every screen
this reaches, and no new screen is added that could fail to.
