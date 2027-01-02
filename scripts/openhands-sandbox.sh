#!/usr/bin/env bash
# Run OpenHands as a separate user without sudo, GitHub tokens or the real API key,
# then hand its files back for checking by trusted code.
#
# Usage: openhands-sandbox.sh ISSUE_JSON STATE_DIRECTORY
# Leaves STATE_DIRECTORY/result (agent files) and STATE_DIRECTORY/cost-usd.
set -euo pipefail

issue=$(realpath "$1")
state=$2
root=$(cd "$(dirname "$0")/.." && pwd)
python=$(command -v python || command -v python3)
agent_script=${OPENHANDS_TEST_AGENT:-$root/scripts/openhands_issue_runner.py}
user=openhands-agent
box=/opt/openhands-sandbox
proxy_pid=

# Keep Python cache files out of the clean checkout.
export PYTHONDONTWRITEBYTECODE=1
install -d -m 700 "$state"
state=$(realpath "$state")

stop_agent() {
  sudo pkill -KILL -u "$user" 2>/dev/null || true
}
cleanup() {
  stop_agent
  if [ -n "$proxy_pid" ]; then
    kill "$proxy_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT

id "$user" >/dev/null 2>&1 || sudo useradd --system --create-home --shell /bin/bash "$user"
if sudo -u "$user" sudo -n true 2>/dev/null; then
  echo "The sandbox user must not have sudo" >&2
  exit 1
fi

sudo rm -rf "$box"
sudo install -d -m 755 "$box"
git clone --quiet --no-hardlinks "$root" "$state/work"
sudo mv "$state/work" "$box/work"
sudo chown -hR "$user:" "$box/work"
sudo install -m 644 "$issue" "$box/issue.json"
sudo install -m 644 "$agent_script" "$box/agent.py"

"$python" "$root/scripts/openhands_llm_proxy.py" "$state" &
proxy_pid=$!
# Nothing started after this line needs the key.
unset LLM_API_KEY OPENROUTER_API_KEY
for _ in {1..120}; do
  [ ! -f "$state/port" ] || break
  kill -0 "$proxy_pid" 2>/dev/null || { echo "The key proxy did not start" >&2; exit 1; }
  sleep 0.5
done
[ -f "$state/port" ] || { echo "The key proxy did not become ready" >&2; exit 1; }

# Agent output must not be read as workflow commands.
mute=$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')
echo "::stop-commands::$mute"
status=0
(
  cd "$box/work"
  sudo -u "$user" env -i \
    HOME="$(getent passwd "$user" | cut -d: -f6)" \
    PATH="$(dirname "$python"):/usr/local/bin:/usr/bin:/bin" \
    LANG=C.UTF-8 \
    PYTHONDONTWRITEBYTECODE=1 \
    GITHUB_REPOSITORY_OWNER="${GITHUB_REPOSITORY_OWNER:-}" \
    LLM_API_KEY=sandbox-placeholder \
    OPENHANDS_LLM_BASE_URL="http://127.0.0.1:$(cat "$state/port")" \
    OPENHANDS_LLM_MODEL="${OPENHANDS_LLM_MODEL:-}" \
    OPENHANDS_MAX_ITERATIONS="${OPENHANDS_MAX_ITERATIONS:-30}" \
    OPENHANDS_MAX_OUTPUT_TOKENS="${OPENHANDS_MAX_OUTPUT_TOKENS:-6000}" \
    OPENHANDS_MAX_BUDGET_USD="${OPENHANDS_MAX_BUDGET_USD:-0.50}" \
    timeout --kill-after=10 "${OPENHANDS_TIMEOUT_SECONDS:-900}" \
    "$python" "$box/agent.py" "$box/issue.json"
) || status=$?
echo
echo "::$mute::"

stop_agent
echo "OpenHands exit status: $status, cost: \$$(cat "$state/cost-usd") USD"
[ "$status" -eq 0 ] || exit "$status"

# Take the files away from the agent's user before trusted code reads them.
sudo mv "$box/work" "$state/result"
sudo chown -hR "$(id -u):$(id -g)" "$state/result"
