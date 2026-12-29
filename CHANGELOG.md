# Changelog

All notable changes to MediMitra are documented here. This file exists so any
developer (human or AI agent) can understand what was broken, what was done
about it, and what remains.

Format: Keep-a-Changelog-ish, newest first. Commit hashes refer to this repo's `main`.

---

## 2026-12-29
### Changed
- Tightened `tsconfig.json` with `noUnusedLocals` and `noUnusedParameters`, and removed unused scaffold options `experimentalDecorators` and `useDefineForClassFields`.
- Renamed `nanuRepo` to `demoRepo` to match the `2026-12-26` wording fix (`Dadaji` instead of `Nanu`).
- Typed AI chat history (`ChatHistoryItem[]`) and `StatsView` chart data, memoising chart aggregation with `useMemo` instead of recomputing on every render.
- Replaced `state: any` in `components/views.test.tsx` with `DoseState`.
- Aligned `AGENTS.md` and `README.md` project layout descriptions with actual files (`services/alerts.ts`, form/alert components, `scripts/`), and made `scripts/check-all.sh` and `scripts/push.sh` executable.

### Fixed
- Sending a chat message to the AI previously included the new user message in `history` and passed it again to `sendMessage`, duplicating the prompt, and passed `system` error notices back to Gemini as `model` replies. Extracted `buildChatHistory` in `lib/persona.ts` with unit tests.
- `Avatar` now resets `imgError` when `src` changes, so a newly valid photo can render after a previous load failure.
- `MedsView` undo button had a no-op `hover:text-slate-600`; updated to `hover:text-slate-900`.

### Removed
- Unused `Persona` type and unused `Message.metadata.reminderId` / `Message.metadata.videoUrl` fields from `types.ts`.
- Unused `Repository.currentData` getter from `services/repository.ts`.
- Unused `React` default imports across 6 components and unused `beforeEach` import in `services/alerts.test.ts`.

## 2026-12-26 (third update)
### Added
- Real messages to family: a phone number per person, a message window with an optional list of today's medicines, WhatsApp and call buttons.
- Add a reminder without AI, and remove one.
- Your own emergency contact, and a 112 button.
- 36 browser tests that open every tab and window, with accessibility checks. `scripts/check-all.sh` runs them with every other check, and `scripts/push.sh` pushes only if all pass.

### Fixed
- "AI chat" in the Family tab did nothing.
- "Reset demo" never finished.
- Two open tabs overwrote each other's changes, so a dose marked in one could be undone by the other.
- Older messages showed only a time, so they looked like today's.
- A picture sent with a text message was never shown.
- The 30-day chart showed 0% on days with nothing recorded.
- Without a Gemini key, what the user typed was still sent to Google with a dummy key.
- Pale text, small tab labels, unnamed buttons, and chats that could not be scrolled with a keyboard.
- A reminder could be hidden behind an open window. Both can now be used, and the keyboard stays inside the window.
- A background tab could write its older copy over a newer change, and an open form could undo a phone number changed in another tab.
- Resetting the demo kept old snoozes.
- After midnight, a second tap on last night's dose was saved for the next night, which silenced its alarm. A wrong tap could not be undone.
- Reloading while a dose was due closed its notification for good.
- Doctors appeared in the AI chat list. They can be messaged from Family.
- Wording: Aarav is a son's son, so he now says "Dadaji" and not "Nanu". Rohan and Priya's ages fit a ten-year-old's parents.
- `es-toolkit` and `vitest` updated for known security problems. Node 22.12 or newer is now needed.

### Removed
- The demo's emergency number, which could belong to a stranger. It is also removed from saved data.
- The made-up "Status: Stable".
- Sending names to ui-avatars.com, and AI portraits of family. Initials are shown.
- The AI video button, which never worked, and the search and menu icons, which did nothing.

## 2026-12-26 (second update)
### Fixed
Found by CodeRabbit in the review of PR 4:
- A notification stayed on screen after the dose was marked, which could lead to a second dose. It now closes.
- A notification that was blocked or failed counted as sent. It is now tried again while the dose is due.
- A dose or snooze that crossed midnight was dropped, or recorded on the wrong day.
- Snoozing in one browser tab could be undone by another tab.
- Sound could not be unlocked with a keyboard.
- Medical roles such as "Midwife" and "डॉक्टर" were not recognised, and "Geologist" was treated as medical.
- The calendar note did not say that instructions are included too.

## 2026-12-26
### Added
- Reminders now alert: a large on-screen card, a sound, and a system notification while the app is open, with Taken, Skip and a 10-minute snooze.
- "Add to my calendar" exports repeating alarms for when the app is closed.
- Notes on each reminder that is late, snoozed, has no alarm, or needs several times a day.

### Changed
- The AI says it is an AI. Its instructions used to say "Never say you are an AI". Chats, messages and the chat list are now labelled, and the AI must not give medical advice.
- Failed AI replies say so. They used to answer "Ok, I understand."

### Removed
- The demo doctor chat, and chatting with any contact who has a medical role.
- `generatePersonaMessage`, which was unused and wrote messages as a doctor.
- Phone and video icons in the chat header, which did nothing.

### Fixed
- "Today" used the UTC date, so before 05:30 in India a dose was saved under the day before.
- A reminder with an unclear time was silently set to 09:00, and one without a frequency was set to daily. The first is now refused and the second gets no alarm.

## 2026-12-23
### Added
- Tracking files and checks: prompt log, decision log, changelog, `GEMINI.md`, repo-check scripts, CI workflow and PR template.

### Fixed
- CI: the branch name reaches `check-branch-name.sh` through an environment variable instead of being written into the shell command, so a crafted branch name can't run code. The check also accepts `master`, and `check-tracking.sh` is executable.
- `README.md` and `CHANGELOG.md` linked to `ANALYSIS.md`, which is not in the repo.
- `.gitignore` did not cover `.env` files (only `*.local`).

## 2026-12-10
### Added
- `AGENTS.md` and `CLAUDE.md` with rules for AI agents.

---

## [0.1.0] — 2026-08-26 — "Repair & Foundation" release

Starting point: commit `61f4ccd` ("Fix multiple issues: React version conflict,
API key access…"), audited in a separate review (not kept in this repo). At audit time the repo
**could not be installed or built at all**, shipped debugger telemetry, and had
several dead/broken features. Every finding in that review has been addressed
unless listed under *Remaining work* below.

### 4103fa3 — fix(deps): repair broken dependency manifest and standardize env config

**Problem:** `npm install` failed two ways: `@google/genai@0.1.0` never existed
on npm (ETARGET), and `lucide-react@0.263.1` / `recharts@2.12.0` peer-capped at
React 18 while the app used React 19 (ERESOLVE).

- Bumped to real, React-19-compatible versions: `@google/genai ^2.19.0`,
  `lucide-react ^1.34.0`, `recharts ^3.10.1`
- Added `@types/react`, `@types/react-dom`, `vitest`; scripts `typecheck`,
  `test`, `test:watch`; `build` now runs `tsc --noEmit` first; `engines.node >=20`
- Committed `package-lock.json` (reproducible installs; CI uses `npm ci`)
- **API key migration:** was injected via a `vite.config.ts` `define` hack as
  `process.env.API_KEY`. Now uses Vite's native mechanism:
  **`VITE_GEMINI_API_KEY`** in `.env.local` (see `.env.example`). The old names
  no longer work.
- Added `vite-env.d.ts`; Gemini client is now cached instead of recreated per call

> Agent note: if you change dependencies, run `npm install` and commit the
> updated lockfile in the same commit.

### 78ea7da — chore: strip AI-debugger telemetry, debug logging and dead stub files

- Removed all 26 `fetch('http://127.0.0.1:7242/ingest/...')` "agent log" blocks
  (they fired on every load/error, shipping stacks to a dead localhost endpoint)
  from `App.tsx`, `index.tsx`, `geminiService.ts`, `repository.ts`
- Removed `[DEBUG]` console logging added in 61f4ccd
- Deleted empty placeholder files: `untitled-1.tsx`, `assets/images.ts`,
  `services/demoData.ts`, `data/ram_prasad/relations/aarav/photo.ts`
- Dropped unused lucide imports; typed the `ErrorBoundary`

> Agent note: CI has a grep guard (`127.0.0.1:<port>/ingest`) that fails the
> build if telemetry like this is ever reintroduced.

### 914986d — refactor(ui): hoist all view components out of App()

**Problem:** six view components were declared inside the `App()` function body,
so every state change remounted the entire tab subtree → lost input focus,
chat scroll jumps. `ChatDetailView` also called hooks inside a nested component.

- Views now live in `components/` with explicit typed props:
  `ChatsView`, `ChatDetailView`, `FamilyView`, `MedsView`, `StatsView`,
  `ProfileView`, plus shared `Avatar`, `Modal`, `LoadingOverlay`
- `ChatDetailView` is top-level (hooks legal); message input is controlled state
  (was `document.getElementById`)
- `statsViewMode` state moved into `StatsView`
- Fixed dead unread-count logic in `handleSendMessage` (condition was always true)
- Fixed meds sort comparator so completed items reliably sort to the bottom

### 889dfe9 — fix(data): robust repository, no reload loop, fresh demo history

**Problems fixed:**
1. If `localStorage` threw (private mode), load-failure called `reset()` which
   called `window.location.reload()` → infinite reload loop with no error shown.
2. Demo adherence history came from a stale CSV (2025-11→2026-02), so stats
   charts rendered zeros forever.

- All `localStorage` access guarded; `save()` failures warn instead of crashing
- `reset()` only clears storage — callers reload. App shows a fatal-error screen
  with an explicit **"Reset data & restart"** button
- New deterministic generator `data/ram_prasad/adherence.ts`: per-reminder seeded
  history for the last 30 days **ending yesterday** (today stays actionable);
  deleted `history_csv.ts`
- `UserData.meta.version?: number` added to types (`@ts-ignore` removed);
  **`DATA_VERSION` bumped 3 → 4** (existing installs re-seed once)

### e8729d2 — feat(meds): wire AI schedule parsing; CSV escaping; unit tests

- The flagship feature did nothing: textarea/button had **no handlers** and
  `parseSchedule` was imported but never called. Now wired end-to-end:
  free text → Gemini structured output → validated reminders appended
  (HH:mm check, medicine/lifestyle normalization); busy state on button
- CSV export escapes fields per RFC 4180 and downloads via Blob URL
  (names with commas/quotes previously produced malformed rows)
- New `lib/utils.ts` + `lib/utils.test.ts` (Vitest): CSV escaping, avatar URL
  encoding, adherence generator determinism/date bounds — **11 tests**

### b3188c0 — feat(app): AI avatars, honest video-stub failure, profile completeness, BYO key

- Add-Member now calls `generateAvatar` (was exported but unused) with a safe
  initials-avatar fallback (`getFallbackAvatarUrl`, URL-encoded)
- `generatePersonaVideo` used to return `""` that got persisted into message
  metadata — fake spinner, permanently broken button. It now returns `null`,
  persists nothing, and the UI explains Veo access is required
  (**pending feature**, see below). Dead `chatHealthAssistant` placeholder removed
- Profile renders conditions/allergies (data existed, was never displayed) and
  gained a **Gemini API Key section**: device-local key (localStorage
  `mm_gemini_api_key`) that overrides the build-time key — lets you deploy a
  demo without baking secrets into bundles

### 378bdd2 — fix(assets): replace corrupted local images with real downloaded photos

- The four tracked `.jpg`s were binary-mangled through UTF-8 conversion
  (files started with replacement characters); commit history showed a revert
  to Unsplash hotlinks as a workaround
- Downloaded all referenced photos as verified JPEGs and import them locally
  (offline-safe demo): profile `nanu.jpg`, portraits per relation, chat article
  images; fixed the `arrav.jpg` filename typo
- First working production build 🎉 (~1 MB JS bundle — see Remaining work)

### 2af45ff — build(styling): Tailwind Play CDN → build-time Tailwind v4

- `tailwindcss` + `@tailwindcss/vite` + `tw-animate-css`; new root `index.css`
- `animate-in` / `zoom-in-95` utilities now actually exist (they silently did
  nothing under the CDN); `pb-safe` defined via `env(safe-area-inset-bottom)`
- CDN script removed from `index.html` (no render-blocking third-party request)

### 79b666b — chore(scaffold): strict TypeScript, LICENSE, README, CI

- `"strict": true` enabled — passes with zero errors
- MIT `LICENSE`; README rewritten from AI Studio boilerplate into real docs
  (setup, scripts, architecture, security notes, roadmap, troubleshooting)
- `.github/workflows/ci.yml`: `npm ci → typecheck → test → build` on push/PR +
  anti-telemetry grep guard

### 88439cc — docs: add CHANGELOG.md documenting the full repair history

- Chronological record of every fix since `61f4ccd` (with commit hashes,
  root causes, and agent-facing notes)
- Verification results, remaining work in suggested priority order, and
  repo conventions established going forward

---

## Verification status (at time of writing)

| Check | Command | Status |
|---|---|---|
| Clean install | `rm -rf node_modules && npm ci` | ✅ |
| Typecheck (strict) | `npm run typecheck` | ✅ |
| Unit tests | `npm test` | ✅ 11 passed |
| Production build | `npm run build` | ✅ |

---

## Remaining work (suggested order for the next agent)

1. **Bundle size** — ~1 MB minified JS (recharts + genai SDK dominate). Code-split
   `StatsView` (recharts) via `React.lazy`, and consider manualChunks.
2. **Veo video generation** — `generatePersonaVideo` is an intentional stub;
   needs an AI Studio project with Veo allowlisting. Wire it, keep the null-return
   contract (never persist empty URLs).
3. **Server-side key proxy** — client-only SPA means build-time keys are
   extractable. For anything public, proxy Gemini behind a serverless function;
   until then rely on the Profile BYO-key path.
4. **ESLint + Prettier** — not configured yet. Recommended: flat config with
   `typescript-eslint` + `eslint-plugin-react-hooks`.
5. **Component/E2E tests** — only pure-function unit tests exist (`lib/utils.test.ts`).
   Next: Testing Library tests for MedsView actions and ChatDetailView send flow.
6. **Auth & real backend** — health PII sits unencrypted in localStorage under a
   single hardcoded user (`ram_prasad`). Multi-user support requires auth + server.
7. **Profile editing UI** — MedicalProfile fields are display-only.
8. **Decorative chrome** — search, phone/video-call buttons do nothing;
   image/audio message composition is render-only; `Reminder.assignedFamilyMemberId`
   is stored but not displayed anywhere.

## Conventions established in this repo

- Commits: Conventional Commits (`fix:`, `feat:`, `refactor:`, `chore:`, `build:`)
  with a body explaining the *why*; one logical concern per commit.
- Env vars: **only `VITE_`-prefixed** vars reach the client; document them in
  `.env.example`. Never reintroduce `define`-based injection.
- Never persist sentinel values ("", null-as-string) into entity metadata to
  signal failure — return `null`/throw and handle it where the data is consumed.
- Any new dependency must be committed together with its lockfile changes.
- Run `npm run typecheck && npm test && npm run build` before committing.
