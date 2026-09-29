# Run of show

Written for the presenter. Twenty minutes, six moves, and one question you want asked.

Everything below has been walked against the built product. Where a room or a figure is
named, it is the one the screen will show you at seed 7.

---

## Before the room

```bash
cp env.example .env          # edit it once; nothing else differs between machines
docker compose up -d --build
```

Open **http://localhost:8300**. Check three things and nothing else:

1. The navigation bar says **Demo · showing**.
2. Two crests on the island stand well above the rest, ringed and named.
3. The line along the bottom ends *"…no sensor is installed and no server is involved."*

**Have the third school's floor plan file on this machine**:
`onboarding/radin-mas-primary.floorplan.json` from the repository (GitLab,
`presales-prototypes/atlantic-platform/south-zone-schools`, branch `szs-twin-rebuild`). Move 5
uploads it. Put it somewhere the file dialog opens quickly, such as the desktop.

If the projector is washing the screen out, press **Light theme** now rather than mid-demo.
Both themes are audited to WCAG AA; neither is a fallback.

**Demo mode needs nothing but the browser.** No API, no database, no network. If the
container will not start in the room, `npm run dev` and the same demonstration runs. The
only thing you lose is Live mode, and Live is move 6.

---

## The shape of it

> Today a crew walks every school every morning to find what is wrong.
> This platform already knows, and it can tell you before they leave the depot.

Six moves. Each one answers the objection the last one raises.

| # | Move | The objection it answers |
|---|---|---|
| 1 | The island | *Is this about my estate, or a demo school?* |
| 2 | Into a school | *Do you actually know my buildings?* |
| 3 | Into a room | *Or is it a coloured map?* |
| 4 | The control board | *What about the thing you did not rehearse?* |
| 5 | Onboard the third school | *What does it cost to add the other forty-six?* |
| 6 | Demo → Live | *Is any of this a real system?* |

---

## Move 1 — the island · 2 minutes

**Land on the Estate twin tab.** Say nothing for a moment and let them find their own
schools.

- **48 crests, at their real coordinates, under their real badges.** Point out that South
  Zone runs from Telok Blangah up to Ang Mo Kio and across to Serangoon — it is an
  administrative zone, not a compass direction. The map makes that argument for you.
- **Two stand above the rest.** Gan Eng Seng School and Gan Eng Seng Primary, both cluster
  S4, both onboarded, each ringed by its worst open severity with the severity word beside
  it in text.
- **Forty-six are small and grey.** Say the sentence on the screen out loud: *under
  contract, not instrumented.* No device exists at any of them and none of them shows a
  reading, a severity or a count. This is the honesty the rest of the demonstration rests
  on, and it costs you nothing to say early.

**The panel on the right is the ranking.** Every onboarded school, ordered by what needs
attention. It is the same judgement the crests carry, read rather than recomputed — a
school cannot be red on the map and green in the list.

> If asked where the map came from: URA Master Plan 2019 through data.gov.sg, crests as
> published on MOE SchoolFinder. Both are on screen, at the bottom.

---

## Move 2 — into a school · 3 minutes

**Click the Gan Eng Seng School crest.**

The island falls away and the school rises from its own footprint. Let the camera settle.

- **This is the real building.** The outline is OpenStreetMap's, converted to metres: the
  arena ring is a ring, with its courtyard cut out of it; the west wing is a wing; the
  sports hall is where the sports hall is. Somebody who has stood in that car park will
  recognise it.
- **Four sections, each coloured by the worst thing inside it**, each labelled with the
  severity word. The panel lists the same four with their room and device counts: 121 rooms,
  235 devices.
- **Say what is generated.** The line at the bottom does it for you: *"Synthetic layout
  inside it — rooms, their use and their sensors are a representative arrangement, not a
  drawing of record."* Nobody is being invited to think we surveyed the inside.

**Click Block A · Arena ring.** The four floors separate. Rooms that need attention carry a
label; the quiet ones do not, because four hundred labels is an unreadable screen.

> The drag here is worth doing: orbit the building. A report lands every ten seconds and the
> camera does not move — it follows you, not the clock.

---

## Move 3 — into a room · 3 minutes

**Click a washroom** — `Washroom A1-05` is on level one of the arena ring — or pick one off
the panel.

The room draws with its devices where they would actually be: air at head height, flow at
the floor, consumables at hand height, lighting at the ceiling. Six devices, because the
room kinds table says a washroom reports cubicle occupancy, air, flow, consumables, lighting
and a head count.

**Click a device.** The panel gives you the reading, the limit it is judged against, and
where that limit comes from. For ammonia that is *25 ppm long-term, 35 ppm short-term, per
the ACGIH values Singapore's WSH permissible exposure levels follow.*

> **This is the moment to make the point about thresholds.** Every number this platform
> judges against is traceable to a published standard, and the screen carries the citation.
> A limit somebody typed into a box is a limit that gets challenged in a room like this one.

**While you are here, say the privacy sentence.** The head count is doorway thermal or
millimetre-wave. There is no camera anywhere in the sensor model, and the screen says so
beside the figure. In a school, that objection is the correct one to have, and answering it
before it is asked is worth a minute.

---

## Move 4 — the control board · 5 minutes · **the one that wins it**

**Press Control board** in the navigation bar.

> This is where a normal demo stops and says "and of course it also does X". Do not say
> that. Hand them the board.

- **32 scenarios**, derived from the twelve sensor types and the published threshold table
  rather than written by hand. All eight domains. Every declared sensor state.
- **Every tile says what it will do before you press it**: the limit it will cross, the
  severity it expects, how many reports it will take, and where the limit comes from.

**Ask the room to choose one.** That is the whole point of this move — a scripted
demonstration cannot answer *what happens when my school does something you did not
rehearse*, and this one can. If nobody bites, fire these three:

1. **Washroom air-quality sensor — nh3 ppm critical**, at the washroom you just opened.
   Read the tile aloud first. Watch the room turn, the section turn, the crest turn, and the
   alarm arrive on the Operations tab. Four altitudes, one judgement.
2. **Stop this device reporting**, at any device. Nothing happens for two reports, then the
   device says **NOT REPORTING** and shows no number at all — not a zero, not its last value
   in grey. *A silent sensor is never a zero* is the one failure that would discredit
   everything else here, and it is a button.
3. **Asset vibration — vib mms critical**, at `Plant room A1-06`. A pump about to fail, six
   weeks before it does.

**Then go to Operations.** The alarm is there with its published basis. Acknowledge it —
and point out that the work board did not move. **Raise a work order** from it, assign it to
a caretaker, and try to assign it to the wrong one: the platform refuses and says which
rule refused. *Trade, coverage, shift.*

> If they push on the alarm-versus-work-order distinction, that is a good sign. Acknowledging
> says somebody has read it. Closing a job says somebody has done it. Neither does the
> other's work, and `npm run verify` fails the build if they ever start to.

---

## Move 5 — onboard the third school · 4 minutes

**Back to the Estate twin. Click Radin Mas Primary School** — 1 Bukit Purmei Avenue, cluster
S4. It leads the catalogue and reads *Staged*.

The onboarding sequence opens with the school's identity already filled in from the contract
roster. Nothing is typed, because the school already exists; what it does not have is its
floor plan.

**Choose the floor plan file** — `radin-mas-primary.floorplan.json`. This build carries no package
for the school; the file is the only way in. **Read the evidence card.** It is computed from
the file, not written:

- 6 blocks, 24 levels, 168 rooms
- Devices: none — they are fitted room by room once the school exists
- Digest: sha256 matches the manifest — this is the file that was tested
- Geometry check: passed on every level — every room inside its building, no overlaps, no slivers
- **Code added: 0 lines · Integrations added: 0 · Views changed: 0**

**Press Create Radin Mas Primary School**, then **Open on the dashboard.** The school is on the
island with its six blocks and 168 rooms, and it reads **NOT INSTRUMENTED** everywhere — not
normal, not zero — because no device has been fitted.

**Fit it.** Click a block. The panel shows **Fit a device**: the twelve sensor types. Drag
**Washroom air-quality sensor** onto a washroom on the floor plan — the room lights up under the
drag, and the panel says *Fitted a washroom air-quality sensor to Washroom A1-04*. The room now
reads **NO REPORT YET**, and reports on the next interval like everything else. Open the room
and drag, or just click, a few more types; a type the room already holds reads *Fitted* and is
not offered again.

> **If a file is refused**, the screen lists the reasons — wrong school, edited after its
> manifest was written, a room outside its building. That is the product behaving correctly;
> read the first reason out and move on.

> **Say the persistence sentence.** In Demo the school lives in this browser tab and a reload
> returns you to two. Against the API it lives in the API process, and a restart of the API
> returns you to two. The screen says both before you press the button.

---

## Move 6 — Demo → Live · 2 minutes

**Press Live** in the navigation bar.

The screen empties and refills. Same tabs, same twin, same rooms, same rules — the estate is
now being read from the API's store instead of generated in the browser.

- The chip names the host.
- The source line is **the server's own sentence**, printed verbatim: what is producing the
  readings, where the rule engine is running, how deep the history goes.
- The control board is **disabled and says why**: it drives the in-browser generator, and
  here the readings come from the API's producer.
- The clock line drops the speed multiplier, because Live runs at real time.

> **This is the architectural claim and it is worth one sentence.** It is not two
> applications that agree. It is one module — the rule engine, the thresholds, both ledgers,
> the twin — imported by the browser in one mode and by the API container in the other. A
> test boots it from both and fails the build if they ever disagree.

---

## The questions you will get, and where the answer is on screen

| Question | Where |
|---|---|
| *Is this real data?* | Bottom of every tab, without clicking anything. |
| *Where does 25 ppm come from?* | On the device row, and on the board tile before you press it. |
| *What happens when a sensor dies?* | Control board → **Stop this device reporting**. |
| *Are those real schools?* | Yes. Names, addresses, postal codes, coordinates and crests are real and public. Everything inside a building is generated and labelled. |
| *Are those real people?* | No. Operations → Caretakers says so on the screen. |
| *Is there a camera in a toilet?* | No camera anywhere in the model. The head count is doorway thermal or mmWave and the screen states it. |
| *What does adding a school cost?* | Move 5, in front of them, with the evidence card computed. |
| *What is it saving?* | Analysis. Energy in kWh first, money only at a tariff you can change on screen, and avoided walking stated as time with its assumption — never as money. |
| *How fresh is the data?* | Status bar: reporting interval and the demonstration multiplier, stated separately, always. |

---

## What not to do

- **Do not leave it on Live if the API is not up.** The screen will say the source did not
  answer, which is correct and is not a good look. Check move 6 works before the room fills.
- **Do not promise the MQTT source.** `SZS_PRODUCER=mqtt` is a documented stub: the seam is
  named and the adapter is not written. The source sentence on screen says which producer is
  running, so do not say something it contradicts.
- **Do not quote the money figure without the tariff.** It is on the screen beside it for a
  reason, and it is a placeholder until they give you theirs.
- **Do not run the `local` compose profile on the shared host.** It brings up ClickHouse.
  That machine runs on the order of fifty containers on fifteen gigabytes. See `DEPLOY.md`.

---

## If something goes wrong

| Symptom | What it is | What to do |
|---|---|---|
| The twin is lists, not a scene | The machine refuses WebGL | Nothing. Every altitude, section and device is still reachable, and the screen says why. |
| A tab shows "did not open" | One view threw | Use the other three; they are unaffected. |
| The chip says **stream stopped** | Live lost the API | Switch to Demo. Nothing on the screen was claiming to be current — that is what the sentence is for. |
| Everything is green and dull | Nothing is wrong at either school | That is an ordinary morning. Use the control board; that is what it is for. |

---

*Seed 7. Every figure above reproduces exactly on a fresh boot; `npm run verify` proves it
over 200 reports.*
