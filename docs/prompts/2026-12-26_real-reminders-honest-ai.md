# Working reminders and an honest AI

- **Date:** 2026-12-26
- **Tool and model:** Claude Code, Opus 5.6
- **Branch / PR:** `feat/2026-12-26_main/real-reminders-honest-ai`, on top of `docs/2026-12-10_main/agent-rules-files`

## Prompts
1. > Fix both

This answered: "Fix MediMitra's reminders and AI honesty before you send anything?"

## Approach
Tests first. Alarm rules are plain functions in `lib/reminders.ts`, and a small hook watches the clock. Sound and notifications are in `services/alerts.ts`.

## Outcome
See the 2026-12-26 entries in `CHANGELOG.md` and `docs/decisions.md`.

## Handoff
- **Done:** both fixes, plus the date and guessing bugs found on the way.
- **Not verified:** a live Gemini reply (no key was used), a real system notification, and any physical phone. The calendar file was not imported into a calendar app.
- **Next:** try it on an Android phone, then host a demo that doesn't expose the Gemini key.
