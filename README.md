# MediMitra 🩺

A senior-friendly medicine & lifestyle reminder app with AI-powered schedule
parsing, real messages to family, clearly labelled AI chats, and adherence statistics.
Built as a client-only React SPA (Google AI Studio scaffold) using the Gemini API.

## Features

- **Medication & habit reminders** that show, ring and send a notification while the
  app is open, with Taken, Skip and "Remind me in 10 minutes"
- **Add to my calendar** — an `.ics` file with repeating alarms, for when the app is closed
- **Daily tracking** of taken/skipped doses, with undo
- **AI schedule parsing** — type "Iron pill daily at 10am" and Gemini turns it
  into structured reminders (`parseSchedule`)
- **Family-style AI chats** — replies in a warm style, clearly labelled as AI. The AI
  is told to say so when asked, not to give medical advice, and never to imitate a doctor
- **Real messages to family** on WhatsApp, with today's medicines if you want to add them. The
  app opens WhatsApp with the text filled in; you press send. Or call them with one tap
- **Add or remove reminders without AI**, with no key or internet needed
- **Emergency buttons** for 112 and your own contact
- **Adherence statistics** — 7-day and 30-day charts (Recharts) + CSV export
- **Demo mode** — seeded demo user (`ram_prasad`) with relative-date history so
  charts always show data; state persists in `localStorage`
- **Bring-your-own API key** — paste a Gemini key in Profile; stored only on
  the device

## Tech Stack

| Layer      | Choice                                             |
|------------|----------------------------------------------------|
| Framework  | React 19 + TypeScript (strict), Vite 6             |
| Styling    | Tailwind CSS v4 (build-time, `@tailwindcss/vite`) + tw-animate-css |
| Icons      | lucide-react                                       |
| Charts     | Recharts 3                                         |
| AI         | `@google/genai` (gemini-2.5-flash)  |
| Tests      | Vitest, Playwright + axe (accessibility)           |

## Getting Started

**Prerequisites:** Node.js ≥ 22.12, npm

```bash
npm install                 # installs from package-lock.json
cp .env.example .env.local  # then paste your key into VITE_GEMINI_API_KEY
npm run dev                 # http://localhost:3000
```

Get a free Gemini API key at <https://aistudio.google.com/apikey>.
Alternatively, start the app without a key and enter one under
*Profile → Gemini API Key* (stored in `localStorage` on that device only).

## Scripts

| Command           | Purpose                                  |
|-------------------|------------------------------------------|
| `npm run dev`     | Dev server (port 3000)                   |
| `npm run build`   | Typecheck + production build to `dist/`  |
| `npm run preview` | Serve the production build               |
| `npm run typecheck` | `tsc --noEmit`                         |
| `npm test`        | Run Vitest unit tests                    |
| `npm run test:watch` | Vitest in watch mode                  |
| `npm run test:e2e` | Build, then browser tests. First run `npx playwright install chromium` |

## Project Structure

```
├── App.tsx                     # Orchestrator: state, handlers, tab routing
├── components/                 # One file per view, forms, alert banner + shared UI
│   ├── ChatsView.tsx / ChatDetailView.tsx / FamilyView.tsx
│   ├── MedsView.tsx / StatsView.tsx / ProfileView.tsx
│   ├── PersonForm.tsx / RealMessage.tsx / ReminderForm.tsx / ReminderAlert.tsx
│   └── Avatar.tsx / Modal.tsx / LoadingOverlay.tsx
├── services/
│   ├── geminiService.ts        # All Gemini API calls (schedule parsing,
│   │                           #   family-style chat)
│   ├── repository.ts           # localStorage persistence + demo seeding
│   └── alerts.ts               # Sound and system notifications
├── data/ram_prasad/            # Demo seed data (profile, meds, relations)
│   └── adherence.ts            # Deterministic relative-date history generator
├── lib/                        # Pure helpers (reminders, calendar, phone, persona, CSV) + tests
├── e2e/                        # Browser tests of the built app
├── scripts/                    # Local check and push scripts (check-all.sh, push.sh)
├── types.ts                    # Shared domain types
└── index.css                   # Tailwind v4 entry + custom utilities
```

### Data & persistence

All data lives under the `mm_user_` localStorage prefix. The repository stamps
a `meta.version`; bumping `DATA_VERSION` in `services/repository.ts` force-resets
clients to freshly-seeded demo data. Demo medication history is generated
relative to "today" (see `data/ram_prasad/adherence.ts`) so stats views are
never stale.

## Security Notes (read before deploying)

- This is a **client-only SPA**: any `VITE_GEMINI_API_KEY` set at build time is
  embedded in the shipped JavaScript and extractable by anyone. Use a throwaway
  key for public demos, or proxy Gemini calls behind a serverless function.
- Health data (profile conditions, emergency contact, chats) is stored
  unencrypted in `localStorage` — fine for a demo, not acceptable for real
  patients. Adding auth + a backend is prerequisite for production.

## Known Limitations / Roadmap

- Real messages open WhatsApp on the same device. The app can't tell whether one was sent or read
- **Reminders ring only while the app is open.** Phones may pause a tab in the background.
  Ringing when it is closed needs a push server or a native app; until then use the calendar file
- Alarms work for "Daily" and named weekdays only. Anything else ("Weekly", "every 2 days")
  shows "No alarm" instead of guessing
- Family can't see the app or get alerts by themselves; that needs accounts and a server
- Only the emergency contact can be edited in Profile
- A reminder can't be edited; remove it and add it again
- No ESLint config yet; `bash scripts/check-all.sh` runs every check. GitHub Actions is switched off

See [CHANGELOG.md](CHANGELOG.md) for the full repair/feature history.

## Troubleshooting

- **Charts are empty** → you may have old persisted data; use *Profile →
  Reset demo*
- **AI features fail instantly** → no API key configured (see Getting Started);
  check the console for `No Gemini API key is set`
- **App stuck loading** → private-browsing storage blocking shows a clear
  error screen with a manual reset button instead of reloading forever
