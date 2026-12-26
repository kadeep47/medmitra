# MediMitra: guide for AI agents

Shared rules: [kadeep47/agents-workflow](https://github.com/kadeep47/agents-workflow) `AGENTS.md` (a private rule book; if you can't open it, the rules below are enough to work here). This file adds what is specific to this repo and wins on conflicts.

## What this is
A senior-friendly medicine and lifestyle reminder app: a client-only React SPA (Vite, TypeScript) that uses the Gemini API to turn plain-text schedules into reminders, reply in family-member personas, and show adherence statistics. State lives in `localStorage`; users bring their own Gemini key.

## Layout
- `App.tsx`, `index.tsx`: app shell.
- `components/`: views (meds, chats, family, stats, profile) and shared UI.
- `services/`: `geminiService.ts` (AI calls), `repository.ts` (local storage).
- `lib/`: utilities with tests (`utils.test.ts`).
- `data/`: seeded demo user.

## Commands
- Install: `npm ci`
- Test: `npm test` (vitest); types: `npm run typecheck`
- Run: `npm run dev` (http://localhost:3000)
- Build: `npm run build`

## Default stack status
| Service | Status |
|---|---|
| Trigger.dev | not set up |
| PostHog | not set up |
| Upstash | not set up |
| Sentry | not set up |
| Resend | not set up |

## Repo rules
1. Test first; `npm run typecheck`, `npm test` and `npm run build` must pass (same as CI).
2. Public repo: anyone can read it. Never commit secrets, `.env` files, personal data or employer code, and open a PR for every change; the owner reviews and merges.
3. The Gemini key comes from `.env.local` (`VITE_GEMINI_API_KEY`, see `.env.example`) or the Profile screen. Never commit or log a key; remember the key ships in the client bundle.
4. Demo data stays fictional. Never add real patients' names, medicines or health data.
5. Keep the UI readable for older users: large text, high contrast, simple flows. Screenshots (desktop + phone) in PRs for visual changes.
6. Branch per change named `<type>/<YYYY-MM-DD>_main/<short-description>`, PR into `main`.
7. Track everything in git (shared `guides/project-memory.md`): prompts in `docs/prompts/`, decisions and rejections in `docs/decisions.md`, every change and fix in `CHANGELOG.md`. Start from the last handoff; run `bash scripts/check-tracking.sh origin/main` before finishing.
