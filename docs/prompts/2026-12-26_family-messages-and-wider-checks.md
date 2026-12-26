# Family messages, wider checks and a wording pass

- **Date:** 2026-12-26
- **Tool and model:** Claude Code, Opus 5.6
- **Branch / PR:** `feat/2026-12-26_main/family-messages-and-wider-checks`, PR into `main`

## Prompts
1. [prompt kept private] In short: keep adding checks for everything, including wording, tabs, doctors, calendar and messages to actual family; act on CodeRabbit's findings; fix CI; push and merge; and do what is best for the project.

## Approach
Browser tests were written first: 15 of the first 18 failed. Every screen was then read, which found more problems than the tests did. Accessibility is checked with axe on every tab and window. A second agent then reviewed the change and found eight more problems, mostly around midnight, phone numbers and reloads. CodeRabbit then found ten smaller ones, about open tabs and windows. All were fixed test-first.

## Outcome
See "2026-12-26 (third update)" in `CHANGELOG.md`, and `docs/decisions.md`.

## Handoff
- **Done:** the above, with unit and browser tests.
- **Not verified:** a physical phone, a live Gemini reply, and WhatsApp opening on a phone. Tests check the link, not WhatsApp.
- **Next:** try it on an Android phone, then host a demo that keeps the Gemini key on a server.
