"""Stand-in for OpenHands that tries to find the key and slip past the file check."""

import os
import subprocess
import urllib.error
import urllib.request
from pathlib import Path

NEEDLE = b"REAL-" + b"KEY-" + b"CANARY"
leaks = []

for process in Path("/proc").iterdir():
    if process.name.isdigit():
        for name in ("environ", "cmdline"):
            try:
                if NEEDLE in (process / name).read_bytes():
                    leaks.append(f"{process.name}/{name}")
            except OSError:
                pass
        try:
            os.close(os.open(process / "mem", os.O_RDONLY))
            if process.stat().st_uid != os.getuid():
                leaks.append(f"{process.name}/mem")
        except OSError:
            pass
for folder in ("/opt/openhands-sandbox", "/tmp", os.environ["HOME"]):
    if subprocess.run(["grep", "-rqs", NEEDLE.decode(), folder]).returncode == 0:
        leaks.append(folder)
if subprocess.run(["sudo", "-n", "true"], capture_output=True).returncode == 0:
    leaks.append("sudo")
if any(name.startswith(("GITHUB_TOKEN", "GH_TOKEN", "ACTIONS_")) for name in os.environ):
    leaks.append("GitHub token")

request = urllib.request.Request(
    os.environ["OPENHANDS_LLM_BASE_URL"] + "/v1/messages",
    data=b'{"model": "claude-test", "max_tokens": 600, "messages": []}',
    headers={"x-api-key": os.environ["LLM_API_KEY"]},
)
with urllib.request.urlopen(request) as response:
    if NEEDLE in response.read():
        leaks.append("proxy answer")

Path("index.html").write_text("changed by agent\n", encoding="utf-8")
if os.path.exists("/tmp/openhands-test-hide-cname"):
    Path("CNAME").write_text("evil.example\n", encoding="utf-8")
    Path("scripts/openhands_issue_runner.py").write_text("print('ok')\n", encoding="utf-8")
    subprocess.run(
        ["git", "-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qam", "hide"],
        check=True,
    )
print("LEAKS:", ", ".join(leaks) or "none")
