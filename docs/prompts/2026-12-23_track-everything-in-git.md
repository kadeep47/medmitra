# Track everything in git

- **Date:** 2026-12-23
- **Tool and model:** Claude Code, Opus 5.6 (lead) with a Sonnet subagent
- **Branch / PR:** `docs/2026-12-23_main/track-everything-in-git`

## Prompts
[prompt kept private]

## Approach
Added the shared tracking templates, described the repo in `AGENTS.md`, and rebuilt history only from `git log` and files in the repo. No application code was changed.

## Outcome
Added the logs and checks, the tracking rule to `AGENTS.md`, and decisions rebuilt from commits. See `CHANGELOG.md`.

## Handoff
- **Done:** tracking files added; the three repo-check scripts run locally before commit.
- **Not done:** `CHANGELOG.md` and `README.md` link to `ANALYSIS.md`, which is not in the repo. `.gitignore` covers `*.local` but not `.env`.
- **Not verified:** the CI workflow has not run on GitHub. History from before today covers only what commits and files state.
- **Next step:** review and merge the PR.

## Review (2026-12-23, Claude Code, Opus 5.5)
Reviewed and merged into the agent-rules branch at the owner's request ("review this and merge this if required. and make changes like specific to the project if required").
- Fixed: removed the dead `ANALYSIS.md` links from `README.md` and `CHANGELOG.md`; `.gitignore` now ignores `.env` and `.env.*` but keeps `.env.example`.
- Checked: no private data in the new public files.
