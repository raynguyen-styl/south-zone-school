# szs-watch-floor

## Why

`design/operator-surface.html` is a design proposal that was reviewed and accepted. This
change builds it. The mock is the specification for the appearance; this document is the
argument for the parts that are behaviour, because four of them are.

The surface `szs-operator-surface` delivered is correct and reads as a specification rather
than as an operations console. Four faults, all of them typographic or spatial rather than
functional:

**Everything is the same weight.** Cards, tables and panels all carry a one-pixel border and
a near-identical ground, so nothing on screen says *look here first*. A reader entering the
estate has no idea what the estate's condition is until they have read four eleven-pixel
numbers in a corner.

**The scene — the thing that wins the pitch — is boxed in.** The twin and the panel are two
columns of equal weight, and the three-dimensional view that is this product's strongest
single image gets about half the screen.

**The frame states the same fact twice.** The data-source toggle and the disclosure chip both
said which source was running, at opposite corners, in two registers. So did the section
band and the panel row beneath it, and so did a breadcrumb and the title directly under it.

**Controls are grouped by where there was room.** Identity, the source, the board and the
theme were spread across a rail foot and a top bar, and a reader looking for *how do I change
what I am looking at* had to learn three addresses.

## What changes

### The chassis

- **The dock keeps one job: *where am I*.** Identity and the four areas. Its foot — the data
  source, the control board, the theme — goes. It gets **wider**, not narrower: with the foot
  gone there is no reason to squeeze a label against its own badge, which is why "Estate twin"
  was wrapping to two lines.
- **The band carries a place and a condition.** Crumbs and a title on the left, the tally on
  the right, and one burger for the three settings. The rule is that **the crumbs are how you
  got here and the title is where you are**, and neither says anything the screen below is
  already saying.
- **The open counts become a tally**: four cells of one width, centred, divided, at a new
  display step, each with its severity word beneath it. A zero is still never printed.

### The three settings, behind one burger

Data source, control board and theme are settings rather than instruments: chosen in the
first minute of a demonstration, then left alone. They collapse into one menu.

**This is the one behavioural change in this document and it needs the argument made.** The
live requirement says the active data source is stated as a word rather than by the position
of a switch. Behind a burger, the word `Demo` is not in the document until the menu is
opened. What *is* in the document, without interaction, on every tab, is the disclosure chip:
`Generated in this browser — no sensor is installed` or `Read from the API — served by
{host}`. That is the same fact in a stronger form — a sentence a buyer can read rather than a
segment they have to interpret — and it is the one that survives a screenshot.

So the requirement is modified rather than broken: **one control, and the active source
stated as a word without interaction — by the disclosure rather than by the control.** It
also removes the duplicate: the source was being stated twice, and the chip is the copy worth
keeping.

### The scene

- **Full-bleed**, with the panel floating over it as a glass column, collapsed by a chevron
  in its own header. The chevron replaces a `Hide panel` button that sat among the scene's
  controls, where nobody could tell what it acted on.
- **`Sources` becomes `Credits`.** It was called Sources on a screen that also had a control
  labelled Source meaning Demo-or-Live: two meanings of one word, three centimetres apart.
  What it does is unchanged and so is its obligation — OpenStreetMap's ODbL and the Singapore
  Open Data Licence both require attribution.
- The disclosure chip, Credits and Reset view group into one strip on the floor of the
  content area, because all three are statements *about* the screen rather than parts of it.

### The lists and the cards

- **Hairlines, not boxes.** Every list becomes rows with a separator, a severity spine and a
  hover fill: roughly twice the rows before a scroll, and it reads as an operations list
  rather than a form.
- **The severity word earns its size** — the label step at semibold, which is what makes it
  readable when a projector flattens the tint to grey.
- **One hero reading per detail card**, at the display step, with the severity word under it
  and the limit, the authority, the reporting state, the delivery figure, the trend and the
  event log as supporting matter beneath.

### Where the breadcrumb goes

The twin drew its own path inside itself while the band above it sat half empty. The path
moves into the band, which means the shell gains a way for a view to say where it is. That
is why this is not purely a stylesheet change.

## What this is not

- **Not a new dependency.** No framework, no TypeScript, no state library, no charting
  library, no icon set. Vanilla ESM, the existing tokens plus four, and CSS.
- **Not a change to any judgement.** No threshold moves, no severity is recomputed in a view,
  no ordering is invented beside the platform's.
- **Not a relaxation of rule 1.** The disclosure is on every tab without interaction and is
  now the *only* statement of the source, which makes it load-bearing rather than decorative.
- **Not the removal of attribution.** `Credits` is a rename.
- **Not a per-school surface.** Nothing here writes a school id into a `ui/` module.

## Four new tokens

`--chrome` and `--chrome-line` are the chassis the dock and the band are mounted in, and
they are what stops those two regions reading as more cards. `--text-3xl` is the display
step, used once per region and nowhere else. `--switch-thumb` is the thumb of a two-state
switch, which needs its own value because the pair it sits between differs per theme.

Every one is defined for both themes and audited by `qa/wcag-contrast.mjs`.

## What the buyer concludes

That they are looking at a watch floor rather than a report about one. The test is whether
somebody can walk in halfway through and read the estate's condition before anybody explains
anything — which today takes a sentence of narration and after this takes a glance.

## Out of scope

- The three requirements carried past `szs-operator-surface`: the API replaying its ledgers,
  aggregates outliving the raw window, and history deeper than a session.
- Mobile layouts. The demonstration is driven on a laptop into a projector.
