# Decisions

Append-only, newest first. Features added, changed, rejected or removed, pivots and design choices. Read this before proposing a feature. To reverse a decision, add a new entry; don't edit the old one.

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
