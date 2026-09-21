# Provenance

| | |
| --- | --- |
| Upstream | https://github.com/Leonxlnx/taste-skill |
| Home page | https://www.tasteskill.dev/ |
| Skill | `skills/redesign-skill/SKILL.md` (install name `redesign-existing-projects`) |
| Commit | `3206dd44fce91412cbfd5b2dbead29fb29a91bb9` |
| Licence | MIT |
| Vendored | 18-Sep-2026 |

## Why this file was vendored rather than installed

The upstream install path is `npx skills add Leonxlnx/taste-skill`, which runs a
third-party CLI and pulls fourteen skills. This repository takes **one** file, and it
was read in full before it was added — a skill is agent instructions, so an unread one
is an unreviewed instruction set with the same reach as a commit.

The file was scanned before vendoring: no network calls, no shell execution, no
environment access, and no instruction-override language. The only command-shaped
strings upstream are a reference table of design-system install commands, none of which
apply here.

## Why `redesign-existing-projects` and not the flagship

The flagship skill (`design-taste-frontend`, 87 KB) opens by scoping itself out:

> Landing pages, portfolios, and redesigns. Not dashboards, not data tables, not
> multi-step product UI.

This build is a dashboard of data tables. That skill also mandates React or Next.js,
Tailwind v4, the Motion library, an icon package and generated or stock photography —
each one forbidden by `CLAUDE.md`, which allows no framework and no dependency and makes
no network request. Vendoring it would have put 87 KB of inapplicable instruction in
front of every future agent.

`redesign-existing-projects` is framework-agnostic, audits rather than rewrites, and
says in its own rules: *work with the existing tech stack, do not migrate frameworks,
do not break existing functionality, keep changes reviewable and focused.*

## Local modification

One block was inserted after the frontmatter, headed **READ THIS FIRST**, stating that
`CLAUDE.md` outranks this file and listing the upstream advice that is actively wrong
for a mission-control surface — webfonts, stock imagery, decorative texture, collapsing
severity colour to a single accent, and "messying" figures that are load-bearing. The
body below that block is upstream verbatim, so it still diffs cleanly against the commit
named above.
