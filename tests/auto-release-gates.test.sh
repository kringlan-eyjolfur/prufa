#!/usr/bin/env bash
set -euo pipefail

source "$(dirname "$0")/../scripts/auto-release-gates.sh"

assert_issue() {
  local expected=$1 body=$2 actual
  actual=$(release_issue_number "$body")
  [[ "$actual" == "$expected" ]]
}

assert_no_issue() {
  ! release_issue_number "$1" >/dev/null 2>&1
}

assert_issue 26 'Issue #26'
assert_issue 26 'issue #26'
assert_issue 26 'Fixes #26'
assert_issue 26 'CLOSES #26'
assert_issue 26 'Resolves #26'
assert_no_issue 'No issue reference'
assert_no_issue 'Issue #26 and Fixes #27'

release_labels_valid '["ready","execution:openhands-cloud"]'
release_labels_valid '["ready","execution:local-windows"]'
! release_labels_valid '["execution:openhands-cloud"]'
! release_labels_valid '["ready","execution:openhands-cloud","execution:local-windows"]'
! release_labels_valid '["ready","execution:unknown"]'
! release_labels_valid '["ready","execution:openhands-cloud","blocked"]'
release_labels_blocked '["Blocked"]'
! release_labels_blocked '["ready"]'

release_changed_files_allowed index.html README.md docs/auto-release.md
! release_changed_files_allowed
! release_changed_files_allowed AGENTS.md
! release_changed_files_allowed .github/workflows/auto-release.yml
! release_changed_files_allowed CNAME

[[ $(release_version '<span data-testid="version">v0.26</span>') == v0.26 ]]
[[ $(release_version '<span data-testid="version">v0.26.1</span>') == v0.26.1 ]]
[[ -z $(release_version '<span data-testid="version">v0.26.1.2</span>') ]]

page='<span data-testid="version">v0.26</span><meta content="0123456789abcdef"><p>Nú er komið árið 2027</p>'
release_page_matches "$page" v0.26 0123456789abcdef
! release_page_matches "$page" v0.26 fedcba9876543210
! release_page_matches "$page" v0.26.1 0123456789abcdef

echo 'auto-release gate tests passed'
