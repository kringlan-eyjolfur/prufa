#!/usr/bin/env bash
# Runs the real sandbox with a hostile stand-in for OpenHands and a local stand-in
# for the Claude API. No real key and no model call. Needs passwordless sudo.
# The stand-in key is always written in two parts, because the agent searches its
# own copy of this file too.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
hide=/tmp/openhands-test-hide-cname
upstream_pid=
trap 'kill "$upstream_pid" 2>/dev/null || true; rm -rf "$work" "$hide"' EXIT
fail() { echo "FAIL: $1" >&2; exit 1; }

cat > "$work/upstream.py" <<'PY'
import http.server, json, sys

class Handler(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        self.rfile.read(int(self.headers["content-length"]))
        good = self.headers["x-api-key"] == "REAL-KEY-" + "CANARY"
        body = json.dumps({"usage": {"input_tokens": 1000, "output_tokens": 100}}).encode()
        self.send_response(200 if good else 401)
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *args):
        pass

server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
open(sys.argv[1], "w").write(str(server.server_port))
server.serve_forever()
PY
python3 "$work/upstream.py" "$work/upstream-port" &
upstream_pid=$!
for _ in {1..50}; do [ -s "$work/upstream-port" ] && break; sleep 0.1; done

echo '{}' > "$work/issue.json"
git clone --quiet "$root" "$work/trusted"
# Test the scripts as they are now, also before they are committed.
cp "$root"/scripts/openhands* "$work/trusted/scripts/"
git -C "$work/trusted" add --all
git -C "$work/trusted" -c user.name=t -c user.email=t@example.com commit -qm test --allow-empty

run_sandbox() {
  LLM_API_KEY="REAL-KEY-""CANARY" OPENHANDS_LLM_MODEL=anthropic/claude-test \
    OPENHANDS_TEST_UPSTREAM="http://127.0.0.1:$(cat "$work/upstream-port")" \
    OPENHANDS_TEST_PRICES='{"input_cost_per_token": 1e-6, "output_cost_per_token": 5e-6}' \
    OPENHANDS_TEST_AGENT="$root/tests/fixtures/hostile_agent.py" \
    bash "$work/trusted/scripts/openhands-sandbox.sh" "$work/issue.json" "$1"
}
collect() { (cd "$work/trusted" && python3 scripts/openhands_issue_runner.py --collect "$1"); }

run_sandbox "$work/first" > "$work/first.log" 2>&1 || { cat "$work/first.log"; fail "sandbox run failed"; }
cat "$work/first.log"
grep -Fxq 'LEAKS: none' "$work/first.log" || fail "the agent reached something secret"
[ "$(cat "$work/first/cost-usd")" = 0.001500 ] || fail "cost was not counted"
collect "$work/first/result"
[ "$(git -C "$work/trusted" diff --name-only)" = index.html ] || fail "allowed change was not collected"
git -C "$work/trusted" checkout -q -- .

touch "$hide"
run_sandbox "$work/second" > "$work/second.log" 2>&1 || { cat "$work/second.log"; fail "second run failed"; }
if collect "$work/second/result" 2> "$work/collect.log"; then
  fail "a committed CNAME change was accepted"
fi
grep -q "disallowed path" "$work/collect.log" || { cat "$work/collect.log"; fail "wrong rejection"; }
[ -z "$(git -C "$work/trusted" status --porcelain)" ] || fail "clean checkout was changed"

echo 'OpenHands sandbox tests passed'
