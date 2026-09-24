# Tasks — szs-watch-floor

The appearance is specified by `design/operator-surface.html`, which was reviewed and
accepted. What is written here is the work, and the places where building it forced a
decision the mock did not answer.

## 1. Tokens

- [x] 1.1 `--chrome` and `--chrome-line` in both themes: the chassis the dock and the band are
      mounted in, and what stops those two regions reading as more cards.
- [x] 1.2 `--text-3xl` (2.75rem): the display step. Used once per region and nowhere else.
- [x] 1.3 `--switch-thumb` in both themes. It needs its own value because the pair it sits
      between differs per theme — in the dark it is a step above the panel, in the light it is
      white on a grey track.
- [x] 1.4 `--rail-w` re-measured from what the dock now carries.
- [x] 1.5 Extend `qa/wcag-contrast.mjs` to all four.

## 2. The dock

- [x] 2.1 `src/ui/sidebar.js` loses its session foot entirely: identity and four areas.
- [x] 2.2 Areas sit on the chassis; the active one is a filled block with an inset bar.
- [x] 2.3 Wider, so a label is not squeezed against its own badge.

## 3. The band

- [x] 3.1 `src/ui/navbar.js` becomes three regions: place, tally, session menu.
- [x] 3.2 `setPlace({ crumbs, title })` on the shell, so a view can say where it is. This is
      why the change is not purely a stylesheet: the twin drew its own path inside itself
      while the band above it sat half empty.
- [x] 3.3 The tally: even cells, divided, display step, severity word beneath, zero suppressed,
      and a sentence when everything is clear.
- [x] 3.4 The session menu: data source, theme, control board, built on `<details>` so it needs
      no focus management written by hand.

## 4. The strip

- [x] 4.1 The disclosure chip, `Credits` and `Reset view` group into one strip at the foot of
      the content area.
- [x] 4.2 `Sources` renames to `Credits`. Two meanings of one word, three centimetres apart.
- [x] 4.3 **The mock put the strip on the floor of the SCENE, which only exists on the twin.**
      The disclosure has to be on every tab without interaction, so the strip is the shell's
      footer on all four. Same reading position, and it does not disappear on Operations.

## 5. The twin

- [x] 5.1 The path moves out of the view and into the band.
- [x] 5.2 The panel collapses from a chevron in its own header, replacing the `Hide panel`
      button that sat among the scene's controls where nobody could tell what it acted on.
- [x] 5.3 The scene takes the whole content area.

## 6. Lists and cards

- [x] 6.1 Hairline rows with a severity spine and a hover fill, replacing bordered cards, on
      the ranked list, the section list, the room list and the device list.
- [x] 6.2 The severity word at the label step, semibold, letterspaced.
- [x] 6.3 One hero reading per detail card at the display step, with the severity word under
      it and everything else as supporting matter.

## 7. Verification

- [x] 7.1 `qa/smoke.mjs`: every selector that moved. The theme control, the mode control and
      the attribution control are all inside the session menu now, so the walk must open it —
      which is also the check that the menu works.
- [x] 7.2 A new assertion that the active source is a word in the document **without** opening
      anything, because that is the requirement the menu put at risk.
- [x] 7.3 `qa/attribution.mjs`: the control is called `Credits` and lives in the strip.
- [x] 7.4 `qa/no-rendered-topics.mjs`: the walk navigates the same way.
- [x] 7.5 `npm run verify` — 18 gates, then `node --test`.
- [x] 7.6 `npm run build`, serve, `npm run verify:served`.
- [ ] 7.7 **Rule 7**: `docker compose up`, both modes, every tile, the third school, both
      themes, walked by a person. **Not done** — see below.

## Carried forward, again

Unchanged from `szs-operator-surface`: the API replaying its ledgers on restart, a question
longer than the raw window answered from aggregates, and history deeper than one session. All
three need a running store to verify and none is on the operator's surface.


## What building it forced, that the mock did not answer

- **The strip is the shell's footer, not the floor of the scene.** The mock put the
  disclosure, Credits and Reset view over the scene. The scene only exists on the twin and
  the disclosure has to be on every tab without interaction, so it is the footer instead:
  the same reading position, and it does not vanish on Operations. Reset view stayed in the
  stage corner, because unlike the other two it acts on the scene rather than describing it.
- **The theme needed a `set`, and the store a breakdown.** A two-state switch has to say
  which value IS in force, and `toggle()` only offered "the other one". The tally needed
  critical and warning counted apart from each other and from stale, which the store rolled
  into one `alarmsActive`. Neither is a new decision; both were shapes the existing code
  could not express.
- **`<details>` toggles, and two gates were clicking it blindly** — open on one pass, shut
  on the next. They set `open` by state now, which is what they meant.
- **The panel is docked and collapsible, not floating.** Board 02 of the mock asked which,
  and recommended floating; that question was never answered. Docked is what shipped, and
  the chevron gives most of what floating was for — the presenter can still clear the
  screen to the estate alone. Say the word and it floats.

## Still open

- [ ] **Rule 7 has not been discharged.** Everything above was verified against `vite
      preview` and the Node gates: 18 source gates, 112 tests, and the three served gates.
      Nobody has run `docker compose up`, flipped both modes against a real API, fired every
      tile by hand, onboarded the third school or walked it in both themes. A green build is
      not a working system.
