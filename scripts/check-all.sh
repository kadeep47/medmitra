#!/usr/bin/env bash
# Runs every check for this repo on this machine, all of them even if one fails. Commit first.
# Once: npm ci && npx playwright install chromium
# Usage: bash scripts/check-all.sh [base]   (base defaults to origin/main)
logs="$(mktemp -d)"
trap 'rm -rf "$logs"' EXIT
names=(); pids=()
start() { local name="$1"; shift; names+=("$name"); "$@" >"$logs/$name" 2>&1 & pids+=("$!"); }

start types npm run typecheck
start unit-tests npm test
start packages npm audit --audit-level=high
start browser-tests npm run test:e2e
start branch-name bash scripts/check-branch-name.sh
start large-files bash scripts/check-large-files.sh
start tracking bash scripts/check-tracking.sh "${1:-origin/main}"

bad=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then echo "ok      ${names[$i]}"
  else echo "FAILED  ${names[$i]}"; tail -40 "$logs/${names[$i]}"; bad=1; fi
done
[ "$bad" = 0 ] && echo "All checks passed."
exit "$bad"
