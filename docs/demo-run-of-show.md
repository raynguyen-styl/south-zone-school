# Run of show — seven minutes

For whoever is driving the laptop. Read it once before the room and keep the cheat sheet
at the end open on a phone.

---

## What you are demonstrating

One argument, in one sentence: **the morning walk can stop.**

The buyer sends crews through forty-eight schools every morning to find burnt lamps and
choked toilets. You are showing that the faults can be found overnight, turned into
assignable work, and handed to a technician at 06:00 as a parts list and a route — from
one platform, not forty-eight dashboards.

Everything on screen is generated in the browser and every screen says so. **Say that once,
early, in your own words.** It costs ten seconds and it is the difference between a
prototype and a misrepresentation. After that you never have to defend it, because each
screen repeats it without you.

Three things you are quietly proving while you talk:

1. **One platform, not one dashboard per school.** A school is configuration.
2. **A work order is not an alarm.** The technical evaluator in the room will check this.
3. **A silent sensor is never a zero.** Absence is a state, not a reading.

---

## Before the room

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` and leave it on the estate map.

- **Press `T` once and look at the projector.** It cycles dark → light → system. Dark is the
  default because this is a mission-control surface; light exists because the pitch room's
  projector is not ours. Decide which one survives that projector before anyone is in the
  room, not during.
- **Reload before you start.** Work orders you raised in rehearsal and campuses you added
  are session state. A reload puts the estate back to forty-eight.
- **The clock starts at 07:00 and runs at sixty times real time.** The status bar says so.
  That is deliberate: readings arrive while you talk.
- If you want a rehearsal that matches the pitch exactly, add `?seed=7`. It is the default.

---

## The seven minutes

### 1 · Where the contract is — 45 seconds

**Screen:** Estate (opens here).

Singapore, raised off the page, with a school crest standing on every campus under
contract. The list on the right is the same forty-eight by cluster.

**Do:** nothing yet. Let them look at it for three seconds.

**Say:**

> These are your forty-eight campuses, on their real coordinates. South Zone is an
> administrative cluster, not a compass direction — it runs from Telok Blangah up to Ang
> Mo Kio and across to Serangoon. Seven superintendent clusters, S1 to S7.

**Then point at the note under the map** and say the boundaries are URA's published
planning areas and the crests are each school's own, from MOE SchoolFinder. It takes five
seconds and it buys you the rest of the demo: you have just shown them that you say where
things come from.

> **Why this screen exists:** the room's instinct about "South Zone" is wrong, and a
> scatter of dots on an empty field cannot correct it. This can.

### 2 · Into one school — 30 seconds

**Screen:** Estate → Campus Twin.

One crest is in full colour with a heavier ring and its name on the map: **Gan Eng Seng
School**. The other forty-seven are greyed.

**Do:** hover one greyed crest — the caption under the map reads out the school, its level,
its address, and *"No authored site plan in this build. Open it from the Portfolio, where
every campus is live with a generated layout."* Then click **Gan Eng Seng School**.

**Say:**

> Every campus is live. One of them we have drawn on its real building footprint, and that
> is the one I want to take you into.

**If asked why only one:** answer it straight. Drawing a campus on its real footprint is
about a day of work per school and no MOE school publishes its floor plans, so what is
real here is the building outline from OpenStreetMap and what is synthetic is every room
inside it. The plan says both on its face. Doing forty-eight would be the delivery
project, not the prototype.

### 3 · The building — 60 seconds

**Screen:** Campus Twin, Block A · Arena ring · Level 1.

The plan is the real footprint of 1 Henderson Road: the arena ring around its courtyard,
the west wing, the south block with its light-well, the sports hall. North is marked
because the site is turned to fit the screen. There is a 20-metre scale bar.

**Do:**

1. Read the line under the plan out loud, or at least point at it. *"Building footprint
   from OpenStreetMap. Synthetic layout inside it."*
2. Click down the **Blocks and floors** list — Level 2, Level 3, Level 4. The plan pans
   between floors, it does not resize.
3. Stop on the one room drawn in red: **Washroom A1-05**, worded `CRITICAL`.

**Say:**

> Hatched rooms are the ones phase one does not reach. We are not hiding them and we are
> not colouring them as healthy — that is what phase two looks like, in the same drawing.

> **The point to make here:** the word `CRITICAL` is next to the colour on every surface in
> this product. A projector that flattens red and amber, or a reviewer who is colour-blind,
> still reads the screen.

### 4 · The reading that crossed a limit — 60 seconds

**Screen:** Campus Twin, room panel on the right.

**Do:** click **Washroom A1-05**. The right panel fills with its six devices.

**Show two rows and nothing else:**

- **The air-quality row.** `38.4 ppm`, and beside it *"warn above 25 ppm · alarm above 35
  ppm"*. Point at the limits, not at the reading.

  > Those figures are not ours. Twenty-five ppm long-term, thirty-five short-term — the
  > ACGIH values Singapore's WSH permissible exposure limits follow. A threshold we
  > invented is a threshold you would be right to challenge.

- **The water-flow row.** `9.4 L/min` against 5. Two sensors, one conclusion.

  > Overnight flow in an empty washroom with the ammonia climbing. That is a running tap
  > or a failed flush valve, and nobody was in the building to hear it.

**Then, the check the engineer in the room is waiting for.** Press **Acknowledge** on the
condition. It records who and when — and stays `CRITICAL`.

> Acknowledging says a person has seen it. It does not fix a tap. The alarm clears when the
> reading comes back inside the limit, and not before.

### 4b · The sensor that stopped — 30 seconds

**This is the one a careful evaluator is really waiting for, and it is at another school.**

**Do:** open the conditions control in the header — it reads *"21 ACTIVE · 21
UNACKNOWLEDGED · 1 STALE"*. Click the row worded `STALE`:

> **Radin Mas Primary School · Washroom A3-04** — *No report for 6 consecutive intervals —
> reading unknown, not zero.*

It lands you at that school, in that room. The consumable row reads `STALE`, **6 reports
missed**, and the three dispensers say `NO REPORT` — no number, no unit, no sparkline.

**Say:**

> A dead battery or a lost radio link does not report an empty dispenser. It reports
> nothing. Counted in reports missed, not minutes — which is why it still means something
> on a screen running at sixty times real time. A dashboard that drew this as a flat line
> at zero would be the most dangerous thing in this room.

**And you have just crossed to a second campus without mentioning it.** Say so:

> That was a different school, and I did not change dashboard. Same platform, same
> taxonomy, same screen.

Its plan is the generated layout rather than a drawn footprint, which is the honest
difference between the pilot and the other forty-seven.

### 5 · Turning it into work — 60 seconds

**Screen:** Campus Twin → Dispatch.

**Do:**

1. In the room panel, press **Raise** on the proposed work order. It carries a trade, a
   parts list and a due time. Confirm it.
2. Go to **Dispatch**.
3. Pick the plumbing trade. The stops are there, with **Load before leaving** listing the
   parts.
4. Press **Open the room** on a stop — you land back on the twin, at that room.

**Say:**

> An alarm is a threshold crossing, owned by the rule engine, for engineers. A work order
> is an assignable human task, with a trade, parts, an assignee and a due time. Separate
> things, separate lifecycles. Close this job and the alarm is still there; the tap is still
> leaking.

**Close the job in front of them and show the alarm still standing.** That is ten seconds
and it is the single most convincing thing in the demo for a technical evaluator.

Note the route line under the map says it is straight-line order, **not a road route**.
Say that before anyone asks.

### 6 · The money, at their rate — 45 seconds

**Screen:** Savings.

**Do:** point at the rate field — it is **empty**, and there is no currency anywhere on
screen. Type `0.28`. The arithmetic appears with its inputs beside it.

**Say:**

> We have not shipped a tariff. A saving computed from a rate we assumed is the most
> challengeable number on any bid, and defending it would eat the part of this meeting that
> should be about the platform. Put your contracted rate in and the arithmetic is done here.

Beside the money it says *"Your rate, applied to simulated readings — not metered
consumption."* Point at it.

### 7 · The forty-ninth school — 60 seconds

**Screen:** Portfolio.

This is the close. Do not skip it and do not rush it.

**Do:**

1. Go to **Portfolio**. Note the header: *"48 campuses under this FM contract across South
   Zone."*
2. Press **Add a campus**.
3. Ask the room: **"Name a campus on your contract that isn't on this list."** Type what
   they say.
4. Read the evidence panel out loud.

**If nobody offers one**, use **Kheng Cheng School** — a real Toa Payoh primary that is
genuinely not among the forty-eight:

| Field | Value |
| --- | --- |
| School name | Kheng Cheng School |
| Level | Primary |
| Cluster | S3 — where the roster puts the neighbouring Toa Payoh campus |
| Street address | 15 Lorong 3 Toa Payoh |
| Postal code | 319580 |
| Latitude / longitude | leave both blank |

> **Do not type Gan Eng Seng Primary.** It is already one of the forty-eight, and the form
> will correctly refuse it as a duplicate. That refusal is a good answer to a different
> question — it proves the roster is real — but it is not the moment you want here. If you
> want to show it deliberately, do it *before* the real one and say what it proves.

**Leaving the coordinates blank is the better demo, not a shortcut.** The campus is
monitored exactly like the others and simply has no pin; the panel says the delivered
system resolves an address through OneMap and that this build makes no network request.
Honesty about a limitation, at the moment of the biggest claim, is worth more than a pin.

**What the evidence panel shows**, for Kheng Cheng School, measured:

| Line | Reads |
| --- | --- |
| Took | `0.1 s` |
| Estate generated | 3 blocks · 88 rooms · 43 instrumented devices |
| A topic it now publishes | `styl/fm/kheng-cheng-school/block-c/c4-03-washroom/sensor/light-presence` |
| Reached by `styl/fm/+/#` | 43 of 43 topics |
| Integrations added | **none — the estate subscription already reaches it** |

Read the last two lines out loud. They are the argument.

**Say:**

> That is the whole commercial argument. The topic names the school and the building before
> it names the sensor type, so the estate subscribes once — `styl/fm/+/#` — and the
> forty-ninth school is an entry in a roster, not a project. No deployment, no new
> integration, no developer.

Note the header now reads *"48 campuses under this FM contract … 1 onboarded in this
session"*. **The two counts are never added together.** Point at that if you want the
subtlest compliment in the demo: we will not overstate your contract by one school, in the
one line you can check.

Then go back to **Estate** and show it in the list, greyed, with its initials where a crest
would be, saying it is live in the Portfolio.

> It is monitored exactly like the other forty-eight. What it does not have is a hand-drawn
> site plan, and the screen says so rather than pretending.

---

## Questions you will get, and the honest answer

**"Is this live?"**
No. Every reading is generated in this browser, on a seeded simulation, and every screen
says so. There is no broker, no database and no login — it runs with the wifi off, which is
also why it will not fail in this room.

**"Is that really our school?"**
The name, the address, the postal code, the coordinates and the cluster are real and
public. The building outline at Gan Eng Seng is OpenStreetMap's. Everything inside the
outline — the rooms, what they are used for, which ones have sensors — is ours, and the
plan says so on its face.

**"Where did the thresholds come from?"**
Published standards. Ammonia at 25 ppm long-term and 35 ppm short-term, per the ACGIH
values Singapore's WSH permissible exposure limits follow. Lighting is compared against SS
531 practice for each space type.

**"How many sensors per school?"**
Between forty and eighty, depending on level — a phase-one rollout instruments washrooms,
corridors, plant rooms and refuse points, which is what drives the morning walk. The
classroom estate is phase two. That is why most of the plan is hatched.

**"Are there cameras?"**
No, anywhere in the model. People counting is doorway thermal or mmWave. It is a school.
The device row says so on screen.

**"How fast does a reading reach the screen?"**
Under thirty seconds, and the status bar carries two figures rather than one: how often a
device reports, and how long after it reports the screen has it. Open the delivery
disclosure in the status bar and it breaks the path into hops, marking which one is
measured here and which are budgets.

**"Can you show us last Tuesday?"**
Not in this build, and the screen says why. Drag the replay slider on the twin — it holds
the reports in this browser's memory and states how many. The delivered system replays any
day at any school from ClickHouse.

**"What happens when a sensor dies?"**
Point back at the `STALE` row. It is counted in missed reports, not elapsed minutes, which
is why it works at sixty times real time.

---

## If something goes wrong

| What | Do this |
| --- | --- |
| You talked over a fault and it cleared | Press **`r`**. It re-fires the scripted faults without reloading. |
| The projector has washed the screen out | Press **`T`**. Dark → light → system. |
| You have scrubbed the replay and lost the live view | Press **Escape**. The band says when you are replaying. |
| The estate map is somewhere unexpected | The **⌂** button frames the contract; **◌** shows the whole island. |
| You clicked into the wrong campus | The rail is always there. Estate is the top entry. |
| Anything looks broken | Reload. Nothing persists, and the URL carries the section, campus and room — you land back where you were. |

**One thing to check before you present and never during:** the disclosure sentence is on
every screen. If any screen has lost it, do not show that screen. It is the only property
here whose absence could not be explained away afterwards.

---

## Cheat sheet

```
Estate     → say where the contract is. URA boundaries, MOE crests. 45s
Twin       → click Gan Eng Seng. Real footprint, synthetic rooms.    90s
Room       → Washroom A1-05. 38.4 ppm vs 35, 9.4 L/min vs 5.        60s
            Acknowledge → it does NOT clear.
Header     → conditions → the STALE row → Radin Mas Primary,        30s
            Washroom A3-04. 6 reports missed. No number.
Dispatch   → Raise → trade → parts → Open the room.                  60s
            Close the job → the alarm is still there.
Savings    → rate field is empty. Type 0.28.                         45s
Portfolio  → Add a campus → a school NOT in the 48.                   60s
            Fallback: Kheng Cheng School / Primary / S3 /
                      15 Lorong 3 Toa Payoh / 319580, no coordinates.
            Integrations added: none. styl/fm/+/#

Keys:  T theme   r re-fire   ← → replay   Esc live
URL:   ?section= ?campus= ?room= ?seed= ?speed= ?interval= ?paused=1
```

**The last thing you say should be the first thing you said.** The walk can stop. Everything
in between was the evidence.
