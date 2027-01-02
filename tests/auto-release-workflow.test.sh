#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

ruby -ryaml -e '
  workflow = YAML.load_file(ARGV[0], aliases: true)
  job = workflow.fetch("jobs").fetch("release")
  abort "missing same-repository CI guard" unless job.fetch("if").include?(
    "github.event.workflow_run.head_repository.full_name == github.repository"
  )
  steps = job.fetch("steps")
  ci = steps.find { |step| step["id"] == "ci" }
  abort "release does not confirm the CI run" unless ci.fetch("run").include?("prufa-ci.yml") &&
    ci.fetch("run").include?(".head_repository.full_name == env.GITHUB_REPOSITORY")
  abort "gates run before the CI run is confirmed" unless steps.index(ci) <
    steps.index { |step| step["id"] == "gates" }
  merge = steps.find { |step| step["id"] == "merge" }
  abort "merge is not tied to the tested commit" unless merge.fetch("env").fetch("HEAD_SHA") ==
    "${{ steps.ci.outputs.head_sha }}"
  verify = steps.find { |step| step["id"] == "verify" }
  abort "missing GH_TOKEN" unless verify.fetch("env").fetch("GH_TOKEN") == "${{ github.token }}"
  report = steps.find { |step| step["name"] == "Report release status" }
  abort "skipped gates must not report" unless report.fetch("if").include?(
    "steps.gates.outputs.eligible != '\''skip'\''"
  )
  print steps.find { |step| step["id"] == "gates" }.fetch("run")
' .github/workflows/auto-release.yml > "$tmp/gates.sh"

export GITHUB_REPOSITORY=owner/repo HEAD_BRANCH=copilot/example HEAD_SHA=abc123 RUN_ID=1
export GH_TOKEN=test-token MOCK_DIR="$tmp"

gh() {
  case "$1 $2" in
    'api --method')
      [[ " $* " == *" head=owner:copilot/example "* ]] || return 1
      if [[ ${MOCK_LIST:-same} == none ]]; then
        printf '[]\n'
      else
        printf '[{"number":99,"head":{"repo":{"full_name":"fork/repo"},"ref":"copilot/example"}}'
        if [[ ${MOCK_LIST:-same} == same ]]; then
          printf ',{"number":12,"head":{"repo":{"full_name":"owner/repo"},"ref":"copilot/example"}}'
        fi
        printf ']\n'
      fi
      ;;
    'pr view')
      [[ $3 == 12 ]] || return 1
      local count=0 mergeable=MERGEABLE sha=$HEAD_SHA
      [[ ! -f $MOCK_DIR/views ]] || count=$(cat "$MOCK_DIR/views")
      count=$((count + 1))
      echo "$count" > "$MOCK_DIR/views"
      ((count > ${MOCK_UNKNOWN:-0})) || mergeable=UNKNOWN
      if [[ ${MOCK_STALE:-no} == yes || ( ${MOCK_STALE:-no} == after && $count -gt 1 ) ]]; then
        sha=newer
      fi
      jq -nc --arg title "${MOCK_TITLE:-Ready}" --arg sha "$sha" \
        --arg mergeable "$mergeable" --argjson cross "${MOCK_CROSS:-false}" \
        '{number:12,title:$title,body:"Issue #11",isDraft:true,isCrossRepository:$cross,headRefOid:$sha,labels:[],mergeable:$mergeable,baseRefName:"main"}'
      ;;
    'issue view')
      printf '%s\n' '{"state":"OPEN","labels":[{"name":"ready"},{"name":"execution:openhands-cloud"}],"url":"https://github.com/owner/repo/issues/11"}'
      ;;
    'api --paginate')
      printf '%s\n' 'index.html'
      ;;
    *) printf 'Unexpected gh call: %s\n' "$*" >&2; return 1 ;;
  esac
}
sleep() { printf '%s\n' "$1" >> "$MOCK_DIR/sleeps"; }
export -f gh sleep

run_gates() {
  rm -f "$tmp/views" "$tmp/sleeps"
  export GITHUB_OUTPUT="$tmp/output"
  : > "$GITHUB_OUTPUT"
  bash "$tmp/gates.sh" > "$tmp/log"
}
expect_output() { grep -Fxq "$1" "$GITHUB_OUTPUT"; }
expect_views() { [[ $(cat "$tmp/views") == "$1" ]]; }

run_gates
expect_output eligible=true
expect_views 1

export MOCK_LIST=fork
run_gates
expect_output eligible=skip
[[ ! -f $tmp/views ]]

export MOCK_LIST=none
run_gates
expect_output eligible=skip
[[ ! -f $tmp/views ]]
unset MOCK_LIST

export HEAD_BRANCH=main
run_gates
expect_output eligible=skip
[[ ! -f $tmp/views ]]
export HEAD_BRANCH=copilot/example

export MOCK_CROSS=true
run_gates
expect_output eligible=skip
unset MOCK_CROSS

export MOCK_STALE=yes
run_gates
expect_output eligible=skip
unset MOCK_STALE

export MOCK_UNKNOWN=2
run_gates
expect_output eligible=true
expect_views 3
[[ $(wc -l < "$tmp/sleeps") == 2 ]]

export MOCK_UNKNOWN=99
run_gates
expect_output eligible=false
expect_views 7
[[ $(wc -l < "$tmp/sleeps") == 6 ]]

export MOCK_STALE=after
run_gates
expect_output eligible=skip
expect_views 2
unset MOCK_STALE MOCK_UNKNOWN

export MOCK_TITLE='[WIP] Working'
export MOCK_STALE=after
run_gates
expect_output eligible=skip
expect_views 2
unset MOCK_STALE

run_gates
expect_output eligible=false
expect_views 31
[[ $(wc -l < "$tmp/sleeps") == 30 ]]
unset MOCK_TITLE

echo 'auto-release workflow tests passed'
