#!/usr/bin/env bash
# Pushes the current branch: runs this repo's checks here first, then waits its turn, so only one
# repo on this machine pushes at a time. Use it instead of `git push`.
# Usage: bash scripts/push.sh   (from the repo root, after committing)
branch="$(git rev-parse --abbrev-ref HEAD)" || exit 1
stop() { echo "Not pushed: $1" >&2; exit 1; }

case "$branch" in main|master|dev|HEAD) stop "'$branch' changes only through a pull request; use a branch." ;; esac
[ -z "$(git status --porcelain)" ] || stop "commit your changes first, so what is checked is what is pushed."
[ -f scripts/check-all.sh ] || stop "scripts/check-all.sh is missing. It should run this repo's tests and the scripts/check-*.sh checks."
bash scripts/check-all.sh || stop "a check failed."

lock="${PUSH_LOCK:-$HOME/.cache/kadeep47-push.lock}"
mkdir -p "$(dirname "$lock")"
echo "Checks passed. Pushing when no other repo is..."
# perl because macOS has no flock command. The system drops the lock even if the push is killed.
perl -e 'use Fcntl ":flock"; open(F, ">>", shift) or die "lock: $!"; flock(F, LOCK_EX) or die "lock: $!"; exit(system(@ARGV) ? 1 : 0)' \
  "$lock" git push -u origin "$branch"
