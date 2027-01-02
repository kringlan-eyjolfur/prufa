#!/usr/bin/env python3
"""Run one allow-listed OpenHands task from a validated GitHub issue payload."""

from __future__ import annotations

import json
import os
import re
import stat
import subprocess
import sys
from pathlib import Path
from typing import Any

MAX_ISSUE_BYTES = 18_000
ALLOWED_ROOT_FILES = {"index.html", "browser.cjs", "README.md"}
ALLOWED_DIRECTORIES = ("docs/", "tests/")
MAX_CHANGED_FILE_BYTES = 1_000_000
# Left behind by Git and test tools; never copied out of the sandbox.
IGNORED_DIRECTORIES = {".git", "node_modules", "__pycache__"}
OPENROUTER_PREFIX = "openrouter/"
TRUSTED_BOT_AUTHORS = {"Copilot", "copilot-swe-agent[bot]"}


def fail(message: str) -> "None":
    raise SystemExit(message)


def bounded_number(name: str, default: int, minimum: int, maximum: int) -> int:
    raw = os.getenv(name, str(default))
    try:
        value = int(raw)
    except ValueError:
        fail(f"{name} must be an integer")
    if not minimum <= value <= maximum:
        fail(f"{name} must be between {minimum} and {maximum}")
    return value


def bounded_budget() -> float:
    raw = os.getenv("OPENHANDS_MAX_BUDGET_USD", "0.50")
    try:
        value = float(raw)
    except ValueError:
        fail("OPENHANDS_MAX_BUDGET_USD must be numeric")
    if not 0 < value <= 1.0:
        fail("OPENHANDS_MAX_BUDGET_USD must be greater than 0 and at most 1.00")
    return value


def load_issue(path: Path) -> dict[str, Any]:
    if not path.is_file() or path.stat().st_size > MAX_ISSUE_BYTES:
        fail("Issue payload is missing or exceeds 18 KB")
    try:
        issue = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        fail(f"Issue payload is invalid: {exc}")
    if not isinstance(issue, dict):
        fail("Issue payload must be a JSON object")
    if issue.get("state") != "OPEN":
        fail("Issue is not open")
    if not isinstance(issue.get("number"), int):
        fail("Issue number is missing")
    if not isinstance(issue.get("title"), str) or not issue["title"].strip():
        fail("Issue title is missing")
    if not isinstance(issue.get("body"), str) or not issue["body"].strip():
        fail("Issue body is missing")
    if len(issue["body"].encode("utf-8")) > MAX_ISSUE_BYTES:
        fail("Issue body exceeds 18 KB")

    labels = issue.get("labels")
    if not isinstance(labels, list):
        fail("Issue labels are missing")
    names = {item.get("name") for item in labels if isinstance(item, dict)}
    executions = {name for name in names if isinstance(name, str) and name.startswith("execution:")}
    if "ready" not in names or "blocked" in names or executions != {"execution:openhands-cloud"}:
        fail("Issue is missing the required execution labels")

    author = issue.get("author")
    if not isinstance(author, dict) or not isinstance(author.get("login"), str):
        fail("Issue author is missing")
    return issue


def required_model() -> str:
    model = os.getenv("OPENHANDS_LLM_MODEL", "").strip()
    if model.startswith(OPENROUTER_PREFIX):
        # Free models only, so this route can never add a cost.
        if not re.fullmatch(r"openrouter/[\w.~-]+/[\w.-]+:free", model, re.ASCII):
            fail("OpenRouter models must look like openrouter/<vendor>/<model>:free")
    elif not model.removeprefix("anthropic/") or not model.startswith("anthropic/"):
        fail("OPENHANDS_LLM_MODEL must look like anthropic/<model>")
    return model


def provider_model(model: str) -> str:
    """Return the model name that the provider expects in the request."""
    return model.removeprefix(OPENROUTER_PREFIX).removeprefix("anthropic/")


def read_agent_file(path: Path, name: str) -> bytes:
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode):
        fail(f"OpenHands can only create ordinary files: {name}")
    if info.st_size > MAX_CHANGED_FILE_BYTES:
        fail(f"Changed file exceeds 1 MB: {name}")
    return path.read_bytes()


def agent_files(source: Path) -> dict[str, Path]:
    """List everything the agent left, without using its Git metadata."""
    found: dict[str, Path] = {}
    for folder, directories, files in os.walk(source, followlinks=False):
        base = Path(folder)
        directories[:] = [
            name
            for name in directories
            if name not in IGNORED_DIRECTORIES or (base / name).is_symlink()
        ]
        links = [name for name in directories if (base / name).is_symlink()]
        for name in files + links:
            path = base / name
            found[path.relative_to(source).as_posix()] = path
    return found


def collect_changes(source: Path) -> list[str]:
    """Copy allowed changes from the agent's folder into this clean checkout.

    File contents are compared with the files checked out from main, so commits,
    ignore rules or Git settings made by the agent cannot hide a change.
    """
    tracked = subprocess.run(
        ["git", "ls-files", "-z"], check=True, text=True, capture_output=True
    ).stdout.split("\0")
    original = {name for name in tracked if name}
    found = agent_files(source)
    if ".git" in found:
        fail("OpenHands replaced the Git folder")

    changes: dict[str, bytes | None] = {name: None for name in original - set(found)}
    for name, path in found.items():
        if path.is_symlink():
            fail(f"OpenHands cannot create a symbolic link: {name}")
        if name in original and path.is_file():
            if path.stat().st_size == Path(name).stat().st_size:
                if path.read_bytes() == Path(name).read_bytes():
                    continue
        changes[name] = b""
    if not changes:
        fail("OpenHands produced no repository changes")

    for name in changes:
        if name not in ALLOWED_ROOT_FILES and not name.startswith(ALLOWED_DIRECTORIES):
            fail(f"OpenHands changed a disallowed path: {name!r}")
        if not name.isprintable():
            fail(f"OpenHands used a disallowed file name: {name!r}")
    for name in changes:
        if name in found:
            changes[name] = read_agent_file(found[name], name)

    for name, content in changes.items():
        target = Path(name)
        if content is None:
            target.unlink()
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
    return sorted(changes)


def run_agent(issue: dict[str, Any]) -> None:
    from openhands.sdk import Conversation, LLM
    from openhands.tools.preset.default import get_default_agent

    api_key = os.environ.pop("LLM_API_KEY", "")
    model = required_model()
    if not api_key:
        fail("LLM_API_KEY is not configured")

    max_iterations = bounded_number("OPENHANDS_MAX_ITERATIONS", 30, 1, 50)
    max_output_tokens = bounded_number("OPENHANDS_MAX_OUTPUT_TOKENS", 6000, 512, 16_000)
    max_budget = bounded_budget()
    base_url = os.getenv("OPENHANDS_LLM_BASE_URL", "").strip()
    if not base_url.startswith("http://127.0.0.1:"):
        fail("OpenHands may only reach the model through the local key proxy")

    llm_config: dict[str, Any] = {
        # Both providers accept the Anthropic message format.
        "model": f"anthropic/{provider_model(model)}",
        "api_key": api_key,
        "usage_id": f"prufa-issue-{issue['number']}",
        "drop_params": True,
        "num_retries": 0,
        "timeout": 180,
        "max_output_tokens": max_output_tokens,
        "base_url": base_url,
    }

    llm = LLM(**llm_config)
    del api_key
    agent = get_default_agent(llm=llm, cli_mode=True)
    conversation = Conversation(
        agent=agent,
        workspace=Path.cwd(),
        max_iteration_per_run=max_iterations,
        max_budget_per_run=max_budget,
    )

    prompt = f"""You are OpenHands working on a single GitHub issue in this repository.

Read AGENTS.md and the directly relevant documentation before editing. Implement the
validated issue below exactly and avoid unrelated work. Do not commit, create a branch,
push, open a pull request, merge, close an issue, change DNS, or deploy. Do not change
AGENTS.md, .github/, CNAME, lockfiles, package manifests, or production infrastructure.
Never inspect, print, request, or expose credentials. Do not use external network requests
from the website or add services, paid APIs, AI calls, storage, cookies, or analytics.
Use only repository-provided commands for tests. Finish only after the relevant change is
implemented and the changed paths have been checked.

Issue #{issue['number']}: {issue['title']}

<issue-body>
{issue['body']}
</issue-body>
"""
    try:
        conversation.send_message(prompt)
        conversation.run()
    finally:
        cost = float(llm.metrics.accumulated_cost)
        conversation.close()

    print(f"OpenHands completed with SDK-reported cost: ${cost:.6f} USD")


def main() -> None:
    if len(sys.argv) == 3 and sys.argv[1] == "--collect":
        print("Allowed changed paths: " + ", ".join(collect_changes(Path(sys.argv[2]))))
        return
    if len(sys.argv) != 2:
        fail("Usage: openhands_issue_runner.py ISSUE_JSON")
    issue = load_issue(Path(sys.argv[1]))
    owner = os.getenv("GITHUB_REPOSITORY_OWNER", "")
    if owner and issue["author"]["login"] not in TRUSTED_BOT_AUTHORS | {owner}:
        fail("Issue author is not the repository owner")
    run_agent(issue)


if __name__ == "__main__":
    main()
