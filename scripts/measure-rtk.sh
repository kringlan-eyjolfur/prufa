#!/usr/bin/env bash
# Benchmark actual command outputs; do not replace release gate tests.
set -euo pipefail
export RTK_TELEMETRY_DISABLED=1 RTK_RECALL=0 RTK_SUPPRESS_HOOK_WARNING=1
export GIT_PAGER=cat NO_COLOR=1
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
summary="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
raw_total=0
compact_total=0

printf '## RTK OSS pilot\n\n' >> "$summary"
printf '| Git command | Original bytes | RTK bytes | Reduction |\n|---|---:|---:|---:|\n' >> "$summary"

measure() {
  local label="$1" raw_count compact_count reduction
  shift
  git "$@" > "$tmp/raw" 2>&1
  rtk git "$@" > "$tmp/compact" 2>&1
  raw_count="$(wc -c < "$tmp/raw")"
  compact_count="$(wc -c < "$tmp/compact")"
  if (( raw_count == 0 || compact_count == 0 )); then
    echo "Unexpected empty output: $label" >&2
    exit 1
  fi
  reduction=$((100 * (raw_count - compact_count) / raw_count))
  raw_total=$((raw_total + raw_count))
  compact_total=$((compact_total + compact_count))
  printf '| %s | %s | %s | %s%% |\n' "$label" "$raw_count" "$compact_count" "$reduction" >> "$summary"
  printf 'RTK_MEASUREMENT %s raw=%s compact=%s reduction=%s%%\n' "$label" "$raw_count" "$compact_count" "$reduction"
  echo "::group::Full $label output"
  cat "$tmp/raw"
  echo "::endgroup::"
  echo "::group::RTK $label output"
  cat "$tmp/compact"
  echo "::endgroup::"
}

rtk --version
measure 'git status' status
measure 'git log -n 15' log -n 15
measure 'git diff HEAD~1 HEAD' diff HEAD~1 HEAD

# A missing revision must still be visibly unsuccessful through the wrapper.
raw_exit=0
compact_exit=0
git show refs/heads/rtk-pilot-intentionally-missing > "$tmp/raw-error" 2>&1 || raw_exit=$?
rtk git show refs/heads/rtk-pilot-intentionally-missing > "$tmp/compact-error" 2>&1 || compact_exit=$?
printf 'RTK_ERROR_CHECK raw=%s compact=%s\n' "$raw_exit" "$compact_exit"
cat "$tmp/raw-error" "$tmp/compact-error"
if (( raw_exit == 0 || compact_exit != raw_exit )) || [[ ! -s "$tmp/compact-error" ]]; then
  echo "RTK did not preserve the nonzero Git exit code and diagnostic." >&2
  exit 1
fi

reduction=$((100 * (raw_total - compact_total) / raw_total))
printf '| **Total** | **%s** | **%s** | **%s%%** |\n\n' "$raw_total" "$compact_total" "$reduction" >> "$summary"
printf 'RTK_TOTAL raw=%s compact=%s reduction=%s%%\n' "$raw_total" "$compact_total" "$reduction"
printf 'Git failure preserved: exit %s. Bytes measured, not billed tokens. Full outputs are in the run log.\n' "$compact_exit" >> "$summary"
rtk gain
