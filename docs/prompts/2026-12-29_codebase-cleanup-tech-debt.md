# Codebase cleanup, tech-debt removal and optimisation

- **Date:** 2026-12-29
- **Tool and model:** Antigravity, Gemini Helium (Medium)
- **Branch / PR:** `chore/2026-12-28_main/codebase-cleanup-tech-debt`, PR #7 into `main`

## Prompts
1. [prompt kept private] In short: run the staged codebase cleanup, tech-debt removal, and optimisation pass per `TODO.md` for `medmitra` (PR #7), keep untracked local files out of git, update tracking files, run all checks, commit with conventional commits, and push the branch without merging.

## Approach
Read every source, config, test, and doc file (the repo is small). Wrote a failing unit test first for `buildChatHistory` before fixing the AI chat history bug in `App.tsx`, then removed dead types/accessors/imports, enabled `noUnusedLocals`/`noUnusedParameters` in `tsconfig.json`, typed and memoised `StatsView` data, renamed `nanuRepo` to `demoRepo`, fixed `Avatar` `imgError` reset and `MedsView` undo hover style, aligned `AGENTS.md`/`README.md` with the actual file tree, and made `scripts/check-all.sh` and `scripts/push.sh` executable.

## Outcome
See `2026-12-29` in `CHANGELOG.md`, `TODO.md`, and `docs/decisions.md`.

## Handoff
- **Done:** cleanup pass, dead code removal, chat history bug fix (test-first), stricter TypeScript checks, docs/script alignment, and tracking updates.
- **Not verified:** physical phone behaviour, live Gemini API replies, and WhatsApp opening on a device (same as previous handoff).
- **Next:** owner reviews and merges PR #7; then proceed with physical-phone testing and server-side Gemini proxy.
