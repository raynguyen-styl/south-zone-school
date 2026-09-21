## Context

The type scale in `src/theme/tokens.css` has seven steps. Three of them carry 89% of the
application, and two of those three are one pixel apart:

```
--text-2xs  10px  ████████████████████████████████████████  41
--text-xs   11px  █████████████████████████████████████████  42
--text-sm   13px  █████████████████████████████████  34
--text-base 15px  █████  5
--text-lg   18px  ███████  7
--text-xl   24px  (none)  0
--text-2xl  32px  ███  3
```

Nothing here was decided badly on purpose. The scale is fine on paper; it drifted in use,
one component at a time, each one reaching for the smallest thing that fit. The
cumulative result is a surface with no hierarchy and a floor two steps below where a
dashboard shown on someone else's projector can live.

The consequence that matters is not aesthetic. Thirteen of the forty-one declarations at
the floor are **simulation disclosures** — the statements CLAUDE.md rule 1 requires on
the screen where the number appears. They are on the screen, and they are 10px.

## Goals / Non-Goals

**Goals:**

- No text on this surface below 11px, and no *prose* below 12px.
- A simulation disclosure is never set at the floor of the scale, and never shares a
  token with a record identifier.
- Adjacent steps are far enough apart to be seen as different. A hierarchy a reader
  cannot perceive is not a hierarchy.
- Headings read as headings, which is a leading decision as much as a size one.
- Everything still fits: five rails, three widths, two themes, drawer open and shut.

**Non-Goals:**

- No colour changes, so the AA audit is not reopened.
- No layout restructuring. If a screen cannot hold the larger text, that is a finding to
  report, not a licence to rearrange it in this change.
- No font change, and no webfont — the map prints a claim that nothing is fetched.
- No change to any domain figure. `BASELINE UNCHANGED` or the change is wrong.
- Not a full visual redesign. This is the type layer. Spacing rhythm, alignment
  near-misses (Dispatch shares left edges at 891, 904 and 924px) and panel density are
  real and are deliberately left for a separate change, so that if this one has to be
  reverted before a pitch it reverts cleanly.

## Decisions

### 1. Seven steps stay seven steps; the small end stops lying

| token | was | becomes | ratio to previous | what it is for |
| --- | --- | --- | --- | --- |
| `--text-2xs` | 10px | **11px** | — | mono, uppercase, tracked labels ONLY: `CRITICAL`, `ACTIVE`, a work-order id. Never a sentence. |
| `--text-xs` | 11px | **12px** | 1.09 | secondary sans meta, and the smallest a sentence may be set |
| `--text-sm` | 13px | **14px** | 1.17 | the working body size of the application |
| `--text-base` | 15px | **16px** | 1.14 | prose meant to be read rather than scanned — including every disclosure |
| `--text-lg` | 18px | **20px** | 1.25 | section and panel headings |
| `--text-xl` | 24px | **24px** | 1.20 | a campus name, a view title |
| `--text-2xl` | 32px | **32px** | 1.33 | a headline figure |

`--text-2xs` and `--text-xs` stay close because they are not competing: one is uppercase
mono with `--tracking-label`, which reads a size larger than its pixels, and the other is
sentence-case sans. The rule that keeps them honest is not their ratio, it is that **2xs
may not hold a sentence**.

**Alternatives rejected.** Collapsing 2xs into xs, which was the obvious cheap fix for
"two sizes one pixel apart": it puts `CRITICAL` and the row's meta at the same size, and
the severity word is the one thing DoD 5 requires a reader to find without reading. It
needs to look like a label, and tracked uppercase one step down is how. Rejected.

**Also rejected:** scaling everything by a single multiplier. It preserves the defect —
the floor comes up but the disclosures stay on the floor, and 10/11 becomes 11.5/12.5.

### 2. A disclosure is prose, and is sized as prose

Thirteen classes move off `--text-2xs`. Not to the next step — to `--text-base`, 16px,
the size chosen for text meant to be read:

`.campus-map__note`, `.floor-plan__note`, `.device-row__privacy`,
`.device-row__booking-note`, `.dispatch__basis`, `.dispatch__provenance`,
`.replay__note`, `.room-panel__note`, `.proposal__note`, `.work-order__scripted`

Two nearby classes are deliberately NOT promoted, because they are not disclosures:
`.condition-row__ack` and `.alert-drawer__ack` are state badges ("acknowledged"), which
belong with the labels at 2xs.

**This is the decision a reviewer should argue with**, so the reasoning is stated plainly:
a disclosure at 16px is larger than the body text around it in some panels. That is
correct and it is the point. The cost of a reader missing "this reading is simulated" is
that the entire platform is misrepresented to a buyer; the cost of the line being a
little prominent is that a screen looks slightly less tidy. Rule 1 is not a tiebreak, it
is the reason the rule list opens with it.

**Alternatives rejected.** Setting them at `--text-xs` (12px), one step off the floor:
cheaper, less disruptive to every layout, and it fails the actual test — 12px grey text
under a map is still the thing an eye skips. If the line is not read the rule is not
satisfied, and "technically on screen" is the position this change exists to reject.

### 3. Leading follows size, instead of 1.5 for nearly everything

`--leading-normal` (1.5) is used 20 times, `--leading-tight` (1.2) eight, `--leading-snug`
(1.35) three. Everything at `--text-lg` and above takes `--leading-tight`; body prose
keeps `--leading-normal`; single-line labels take `--leading-snug`. A heading set at 1.5
occupies the vertical rhythm of body copy, which is most of why the headings on these
screens do not announce themselves.

### 4. The floor is enforced, not just set

A rule that lives only in a design document drifts back, one component at a time — which
is precisely how the current state arose. Two checks:

- `qa/smoke.mjs` measures the **computed** font size of every disclosure on every rail
  and fails below 16px. Computed, not declared, because a declaration says what was
  intended and the cascade says what the room sees.
- A second check walks every text-bearing node in the view and fails on anything under
  11px, so a new component cannot reintroduce a floor below the floor.

**Alternatives rejected.** A CSS lint on declared values, like `lint:colours`. It cannot
see the cascade, it cannot see an inline style, and it would have passed the current code
happily — every one of those 10px disclosures is spelled `var(--text-2xs)`, correctly, in
the one file that is allowed to hold the value.

## Risks / Trade-offs

**The whole risk is overflow, and it is not hypothetical.** Raising 63% of the
application's text by 1–2px and thirteen notes by 6px in fixed grids, a 52px header, a
30px status bar and a 27rem drawer will push something past its box. Mitigation is
measurement, not hope: every rail at 1280, 1440 and 1600 in both themes, drawer open and
shut, live and replaying, checked for clipping, for horizontal scroll, and for any text
node whose scroll size exceeds its client size.

**Where a screen cannot hold it, the finding is reported rather than absorbed.** The
temptation will be to shave a padding token to make one card fit. That is how the current
state was reached — each individual concession was reasonable. If Dispatch cannot hold
16px provenance, that is the honest output of this change and it goes in the tasks file
as a measurement, not as a quiet revert to 12px.

**Density is a real thing being traded away.** A mission-control surface earns something
from fitting more on screen, and this gives some of that back. The trade is accepted for
one reason: the audience is a buyer in a room with a projector that is not ours, not an
operator at a desk. If this platform is later built for operators at desks, the floor is
worth revisiting for that context.

**DoD criteria this serves, and how it is shown rather than asserted:**

- **DoD 5 (WCAG AA, severity always a word).** The severity word is the signal; a signal
  at 10px is a signal a colour-blind reader is being asked to find at the size the
  colour-sighted reader uses for a record id. Demonstrated by reading `CRITICAL` off the
  back of the room, and by the under-11px check returning nothing.
- **DoD 3 (a silent sensor is never a zero).** `STALE` and the missed-report count are
  in the promoted set. The whole point is that absence is *conspicuous*.
- **CLAUDE.md rule 1**, which is not a DoD criterion but is the first rule in the file,
  and is the actual subject of this change.

**Nothing here is simulated or stubbed.** This change adds no data, no fixture and no
placeholder; it only changes the size at which existing text is set. The data underneath
remains exactly as synthetic as it was, and says so — more legibly.
