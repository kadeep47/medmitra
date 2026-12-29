# Decisions

Append-only, newest first. Features added, changed, rejected or removed, pivots and design choices. Read this before proposing a feature. To reverse a decision, add a new entry; don't edit the old one.

## 2026-12-29: Enable `noUnusedLocals` and `noUnusedParameters` in TypeScript
- **Status:** added
- **Context:** the cleanup pass found 7 unused imports (`React` defaults and `beforeEach`) and unused scaffold compiler flags (`experimentalDecorators`, `useDefineForClassFields`). There is no ESLint config yet.
- **Decision and why:** enable both flags in `tsconfig.json` so dead imports and parameters are caught immediately by `npm run typecheck` without adding a new linter dependency.
- **Revisit when:** ESLint is added with equivalent rules.

## 2026-12-29: Rename `nanuRepo` to `demoRepo` and keep `assignedFamilyMemberId` / `backwardRelationship`
- **Status:** changed
- **Context:** `nanuRepo` still used the old nickname corrected in the 2026-12-26 wording pass (`Dadaji`), while `assignedFamilyMemberId` and `backwardRelationship` are populated in demo seed data and person records.
- **Decision and why:** rename `nanuRepo` to `demoRepo` (only 3 internal references in a private SPA) and remove clearly dead types/accessors (`Persona`, `reminderId`, `videoUrl`, `currentData`), while keeping `assignedFamilyMemberId` and `backwardRelationship` because they are active schema fields in demo/persisted records.
- **Revisit when:** a future feature either uses or explicitly removes those record fields with a data-version bump.

## 2026-12-26: Checks run on the owner's Mac, not on GitHub
- **Status:** changed
- **Context:** the shared rule book switched off GitHub Actions in every repo, because they share one small allowance.
- **Decision and why:** `scripts/push.sh` runs every check before pushing. `ci.yml` is kept up to date but stays off.
- **Revisit when:** the rule book changes, or other people start contributing.

## 2026-12-26: Real family messages go through WhatsApp, and the user presses send
- **Status:** added
- **Options considered:** accounts and a chat server; an SMS or WhatsApp business service; opening WhatsApp with the text filled in.
- **Decision and why:** the last one works today, needs no server, and keeps health data on the device until the user chooses to share it.
- **Revisit when:** a trial shows families need automatic missed-dose alerts.

## 2026-12-26: No AI pictures or videos of family
- **Status:** removed
- **Context:** adding a person made an AI portrait and sent their name, age and personality to Google or ui-avatars.com.
- **Decision and why:** a made-up face for a real relative is confusing next to real messages. Initials need no internet.

## 2026-12-26: No migration for schedules and dates saved before alarms existed
- **Status:** rejected
- **Context:** CodeRabbit suggested asking users to reconfirm old schedules, because the app used to guess 09:00 and "Daily", and to handle old UTC dates.
- **Decision and why:** not done. The repo has no hosted version or known users, and old dates only matter on the first day.
- **Revisit when:** someone other than the owner has saved data from before this date.

## 2026-12-26: The AI is open about being an AI
- **Status:** changed
- **Context:** the prompt said "Never say you are an AI. Stay in character completely", including for a family doctor.
- **Decision and why:** every AI chat and message is labelled, and the AI must say so when asked. An older person deciding about medicine should know who they are talking to.

## 2026-12-26: No imitation doctors
- **Status:** removed
- **Decision and why:** someone could act on made-up medical advice. Contacts with a medical role can't be chatted with, and the demo doctor is gone.

## 2026-12-26: Alarms never guess
- **Status:** added
- **Options considered:** treat unknown wording as daily; ask the AI to interpret it; give no alarm and say so.
- **Decision and why:** no alarm, with a clear note. Some medicines are weekly, and a daily alarm for one could cause an overdose.

## 2026-12-26: Reminders without a server
- **Status:** added
- **Options considered:** push notifications (needs a server and stores health data there), a native app, or alerts while open plus a calendar file.
- **Decision and why:** the last one works today and keeps health data on the device.
- **Revisit when:** there is a trial with real users, who will need alarms that ring when the app is closed.

## 2026-08-24: Tailwind is built at build time, not loaded from the Play CDN
- **Status:** changed
- **Context:** Commit `2af45ff`.
- **Decision and why:** Animation utilities did nothing under the CDN, and the CDN script blocked rendering.

## 2026-08-23: Demo images are stored in the repo, not hotlinked
- **Status:** changed
- **Context:** Commit `378bdd2`.
- **Decision and why:** The demo works offline and does not depend on a third party.

## 2026-08-22: Users can enter their own Gemini key in Profile
- **Status:** added
- **Context:** Commit `b3188c0`.
- **Decision and why:** A device-local key takes priority over the build-time one, so a demo can be deployed without baking a secret into the bundle.

## 2026-08-22: Video generation returns nothing instead of an empty string
- **Status:** changed
- **Context:** Commit `b3188c0`.
- **Decision and why:** The empty string was saved into message metadata and left a permanently broken button. The feature is marked pending until video access is available.

## 2026-08-18: AI-debugger telemetry removed and guarded against
- **Status:** removed
- **Context:** Commit `78ea7da`; guard in `.github/workflows/ci.yml`.
- **Decision and why:** The blocks sent error messages and stacks to a dead local endpoint on load and failure.

## 2026-08-17: Configuration uses Vite's `VITE_` variables
- **Status:** changed
- **Context:** Commit `4103fa3`.
- **Decision and why:** Replaced a custom `define` hack for `process.env` with Vite's native mechanism.
