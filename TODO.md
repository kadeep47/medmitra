# TODO

## Basic information

This file tracks what this project still needs: features to build and
implementation work to do. Every entry, in either section, must say:

- **Why** — why this is needed at all.
- **When** — when it is needed (the trigger, milestone or date that makes it due).
- **Timeline** — the expected timeline to do it once it is due.

Add new entries under the right section, keep the checkboxes honest, and move
finished entries to the bottom with the date they were done. Record the work in
the commits and in `CHANGELOG.md` where this repo has one.

## Features

Feature work: new capabilities this project should gain. One entry per feature.

<!--
### <Feature name>

- [ ] <What to build, in one or two lines.>
  - **Why:** <why this feature is needed>
  - **When:** <when it is needed — trigger, milestone or date>
  - **Timeline:** <expected timeline once due>
-->

_No feature entries yet._

## Implementation

Implementation work: building, fixing, cleaning up and improving what exists.
One entry per piece of work, each with why, when and timeline as above.

_No open implementation entries._

## Done

- [x] **Codebase cleanup, tech-debt removal and optimisation** (done `2026-12-29`) —
  cleaned up this codebase end to end: removed dead code, unused imports and
  types, fixed AI chat history duplication and minor UI/state bugs, tightened
  TypeScript compiler checks, aligned docs and script permissions, and verified
  with `typecheck`, `test`, `audit`, `build`, `test:e2e`, `check-branch-name`,
  `check-large-files` and `check-tracking`.
  - **What changed & verified:** see `2026-12-29` in `CHANGELOG.md`,
    `docs/decisions.md`, and `docs/prompts/2026-12-29_codebase-cleanup-tech-debt.md`.
  - **Why:** every idea here has gone through multiple iterations and changes
    without a dedicated cleanup pass, so debt and misalignment accumulate.
  - **When:** before the next feature iteration on this repo, or whenever an
    agent next picks this repo up — whichever comes first.
  - **Timeline:** one focused pass; small repos in a single sitting, larger
    ones split into reviewed commits on the same branch.
