#!/usr/bin/env bash
set -euo pipefail

source "$(dirname "$0")/../scripts/auto-release-gates.sh"

assert_issue() {
  local expected=$1 body=$2 actual
  actual=$(release_issue_number "$body")
  [[ "$actual" == "$expected" ]]
}

assert_failure() {
  if "$@" >/dev/null 2>&1; then
    printf 'Expected command to fail: %s\n' "$*" >&2
    exit 1
  fi
}

assert_issue 26 'Issue #26'
assert_issue 26 'issue #26'
assert_issue 26 'Fixes #26'
assert_issue 26 'CLOSES #26'
assert_issue 26 'Resolves #26'
assert_failure release_issue_number 'No issue reference'
assert_failure release_issue_number 'Issue #26 and Fixes #27'

release_labels_valid '["ready","execution:openhands-cloud"]'
release_labels_valid '["ready","execution:local-windows"]'
assert_failure release_labels_valid '["execution:openhands-cloud"]'
assert_failure release_labels_valid '["ready","execution:openhands-cloud","execution:local-windows"]'
assert_failure release_labels_valid '["ready","execution:unknown"]'
assert_failure release_labels_valid '["ready","execution:openhands-cloud","blocked"]'
release_labels_blocked '["Blocked"]'
assert_failure release_labels_blocked '["ready"]'

release_changed_files_allowed index.html README.md docs/auto-release.md
assert_failure release_changed_files_allowed
assert_failure release_changed_files_allowed AGENTS.md
assert_failure release_changed_files_allowed .github/workflows/auto-release.yml
assert_failure release_changed_files_allowed CNAME

[[ $(release_version '<span data-testid="version">v0.26</span>') == v0.26 ]]
[[ $(release_version '<span data-testid="version">v0.26.1</span>') == v0.26.1 ]]
[[ -z $(release_version '<span data-testid="version">v0.26.1.2</span>') ]]

page='<span data-testid="version">v0.26</span><meta content="0123456789abcdef"><p>Nú er komið árið 2027</p>'
release_page_matches "$page" v0.26 0123456789abcdef
assert_failure release_page_matches "$page" v0.26 fedcba9876543210
assert_failure release_page_matches "$page" v0.26.1 0123456789abcdef

echo 'auto-release gate tests passed'
