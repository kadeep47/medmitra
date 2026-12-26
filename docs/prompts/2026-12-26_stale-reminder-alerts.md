# Fix the reminder problems found in review

- **Date:** 2026-12-26
- **Tool and model:** Claude Code, Opus 5.6
- **Branch / PR:** `fix/2026-12-26_main/stale-reminder-alerts`, PR into `main`

## Prompts
1. > Merge it

This was about PR 4. CodeRabbit's review of it arrived during the merge, and this branch fixes the findings that hold up.

## Approach
Each finding was checked against the code. Failing tests came first. A dose now carries its own date, so midnight is no longer a special case.

## Outcome
See "2026-12-26 (second update)" in `CHANGELOG.md`, and `docs/decisions.md` for the findings not acted on.

## Handoff
- **Done:** the fixes and tests.
- **Not verified:** a real system notification and a physical phone.
- **Next:** try it on an Android phone, then host a demo that doesn't expose the Gemini key.
