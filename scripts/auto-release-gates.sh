#!/usr/bin/env bash

release_issue_number() {
  local matches
  matches=$(grep -Eio '(issue|close[sd]?|fix(e[sd])?|resolve[sd]?)[[:space:]]+#[0-9]+' <<<"$1" \
    | grep -Eo '[0-9]+' | sort -u || true)
  [[ -n "$matches" && $(wc -l <<<"$matches") -eq 1 ]] || return 1
  printf '%s\n' "$matches"
}

release_labels_valid() {
  jq -e '
    [ .[] | ascii_downcase ] as $labels
    | ($labels | index("ready") != null)
      and ([$labels[] | select(startswith("execution:"))] | length == 1)
      and any($labels[]; . == "execution:local-windows" or . == "execution:openhands-cloud")
      and all($labels[]; . != "blocked")
  ' <<<"$1" >/dev/null
}

release_labels_blocked() {
  jq -e 'any(.[]; ascii_downcase == "blocked")' <<<"$1" >/dev/null
}

release_changed_files_allowed() {
  (($# > 0)) || return 1
  local path
  for path in "$@"; do
    case "$path" in
      index.html|browser.cjs|README.md|docs/*) ;;
      *) return 1 ;;
    esac
  done
}

release_version() {
  grep -Eo 'data-testid="version">v[0-9]+\.[0-9]+(\.[0-9]+)?<' <<<"$1" \
    | head -n 1 | sed -E 's/.*>(v[0-9]+\.[0-9]+(\.[0-9]+)?)</\1/'
}

release_page_matches() {
  local html=$1 version=$2 commit=$3
  [[ $(release_version "$html") == "$version" ]] \
    && grep -Fq "$commit" <<<"$html" \
    && grep -Fq 'Nú er komið árið 2027' <<<"$html"
}
