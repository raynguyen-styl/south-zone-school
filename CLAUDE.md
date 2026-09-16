# CLAUDE.md — south-zone-schools

Read `README.md` first for what this is. This file is the working agreement.

**This is a pre-award demonstration prototype.** It will be shown to an FM contractor
who is deciding whether to buy. Everything on screen is a representation. That is the
reason for most of the rules below.

Project: WI-037 / ENG-020. Pitch: Monday 21-Sep-2026.

---

## The six rules that matter most here

**1. Anything simulated says so on screen.** On the screen where the number appears —
not only in the README, not only in a tooltip. A dashboard that reads as live telemetry
and is not is a misrepresentation to a buyer, not a rounding error. This includes the
morning dispatch plan: it is deterministic local logic, and it says so.

**2. One platform, not one dashboard per school.** The taxonomy is the product; a
school is configuration. Only the floor plan and the device registry change between
campuses. **If you find yourself writing a school id into a `ui/` module, the change is
wrong.** Onboarding a second campus must cost zero new code — that is Definition of
Done criterion 2, and we demonstrate it on stage rather than asserting it on a slide.

**3. A work order is not an alarm.** An alarm is a threshold crossing, owned by the rule
engine, for engineers. A work order is an assignable human task, owned by dispatch,
carrying a trade, a parts list, an assignee and a due time. Separate entities, separate
lifecycles. Acknowledging an alarm does not close a work order; closing a work order
does not clear an alarm. Conflating them fails DoD 4, and it is the thing a technical
evaluator in the room will check first.

**4. A silent sensor is never a zero.** A dead battery or a lost RF link raises an
explicit STALE / no-report condition, counted in **missed reports** rather than elapsed
milliseconds — anything that moves the demo clock makes an elapsed test unreliable.
Rendering absence as nominal would discredit the entire platform, which is why DoD 3
names it.

**5. The domain numbers are load-bearing.** 8 domains. 12 pilot sensor types. 7 MOE
clusters, S1 through S7. 83 South Zone schools, of which this demo covers 48. NH₃
thresholds at 25 ppm long-term and 35 ppm short-term. Do not round them, do not invent a
thirteenth sensor type to make a grid balance, and do not let a layout convenience
change a figure. Each came from the Build Brief, MOE's published cluster list, or a
published exposure standard.

**6. A green build is not a working system.** Boot it and walk the entire demo — all
seven minutes of it — before calling a change done. `npm run verify` passing is
necessary and not sufficient.

---

## Stack rules

Vanilla JS + ESM + JSDoc. Vite. SVG for the map and floor plans, Canvas 2D for charts.
**No framework, no TypeScript, no state library, no backend, no login.**

If a change seems to need one of those, that is a signal the change is wrong for a
prototype — raise it rather than adding the dependency.

- **Nothing hardcodes a colour, space or font size.** Every value comes from
  `src/theme/tokens.css`. A hex literal outside that file is a defect.
- **Both themes are real.** Dark is the default because this is a mission-control
  surface; light is one keystroke away because projectors wash out dark themes and the
  pitch room's projector is not ours. Both are audited to WCAG AA. Neither is a
  fallback.
- **Traffic-light colour is never the only signal.** Always pair it with the severity
  word — `CRITICAL`, `WARNING`, `NORMAL`, `STALE`. A reviewer may be colour-blind and a
  projector may render green and amber almost identically. DoD 5.
- **All numerics are monospace with tabular figures**, so digits do not jitter as values
  update on the interval.
- **Zero values are suppressed, not printed.** An empty state says what it means ("no
  open work orders at this campus"), it does not show `0`.
- **All synthetic data lives under `src/data/`.** A magic number inside a UI module is a
  defect — the data directory is the one place a reviewer should have to read to know
  what is fake.
- **Time is explicit.** `main.js` is the only module that reads the URL, calls
  `Date.now()` or holds a timer. Everything below takes time as an argument, which is
  what makes the simulation testable and replayable.
- **No cameras anywhere in the sensor model.** People counting is doorway thermal or
  mmWave. This is a school; student privacy is not a tradeoff we are offering.

## The topic contract

```
styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}
```

**A topic names its school and building before it names its sensor type.** That ordering
is not cosmetic — it is what lets the portfolio consume the whole cluster through
`styl/fm/+/#` instead of 48 point-to-point integrations. The literal `sensor/` segment
keeps room telemetry disambiguated from its siblings:

```
styl/fm/{schoolId}/{buildingId}/{roomId}/occupancy
styl/fm/{schoolId}/consumable/{deviceId}
styl/fm/{schoolId}/asset/{assetId}/telemetry
styl/fm/{schoolId}/alarm
styl/fm/{schoolId}/workorder
```

`qa/topic-contract.mjs` fails the build if a generated topic does not match, so this is
a checked property rather than a stated intention.

## Spec-driven workflow

`openspec/specs/` is the source of truth for behaviour. `openspec/changes/` holds work in
flight. Specify before building.

```bash
openspec list
openspec show <change>
openspec validate --strict
```

Slash commands: `/opsx:propose`, `/opsx:apply`, `/opsx:archive`. Read
`openspec/config.yaml` before writing a spec — it carries the domain constraints and the
per-artifact rules.

Where a requirement traces to the Build Brief or a Vincent directive, cite the section
(`Build Brief §4.3`, not "the brief says").

## Verification

```bash
npm run verify      # lint:undef, lint:colour, then node --test
npm run qa          # browser smoke check
```

`lint:undef` exists because vanilla ESM will not tell you about an undefined reference
until the line executes, and a demo has screens a smoke test may not reach.

## Confidentiality and accuracy

The Build Brief `.pptx` and the meeting notes are not in this repository and must not be
copied into it. Citing a section is fine; pasting its text is not.

School names, addresses, postal codes and coordinates **are** real and public, and must
stay accurate — an FM contractor bidding on MOE campuses knows this roster. Everything
else about a campus — its blocks, rooms, devices and readings — is synthetic and labelled
as such.

## Language

Chat may be Vietnamese. Every repository artifact — code, comments, specs, docs, commit
messages, UI copy — is English.
