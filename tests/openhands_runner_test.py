#!/usr/bin/env python3

import importlib.util
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock


RUNNER_PATH = Path(__file__).resolve().parents[1] / "scripts" / "openhands_issue_runner.py"
SPEC = importlib.util.spec_from_file_location("openhands_issue_runner", RUNNER_PATH)
assert SPEC and SPEC.loader
RUNNER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RUNNER)


def valid_issue() -> dict:
    return {
        "number": 13,
        "title": "v0.26",
        "state": "OPEN",
        "author": {"login": "owner"},
        "labels": [
            {"name": "ready"},
            {"name": "execution:openhands-cloud"},
        ],
        "body": "Implement the release safely.",
    }


class IssueValidationTests(unittest.TestCase):
    def write_issue(self, payload: object) -> Path:
        temporary = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", delete=False)
        with temporary as handle:
            json.dump(payload, handle)
        self.addCleanup(Path(temporary.name).unlink, missing_ok=True)
        return Path(temporary.name)

    def test_accepts_valid_issue(self) -> None:
        issue = RUNNER.load_issue(self.write_issue(valid_issue()))
        self.assertEqual(issue["number"], 13)

    def test_rejects_conflicting_execution_labels(self) -> None:
        issue = valid_issue()
        issue["labels"].append({"name": "execution:local-windows"})
        with self.assertRaisesRegex(SystemExit, "execution labels"):
            RUNNER.load_issue(self.write_issue(issue))

    def test_rejects_blocked_issue(self) -> None:
        issue = valid_issue()
        issue["labels"].append({"name": "blocked"})
        with self.assertRaisesRegex(SystemExit, "execution labels"):
            RUNNER.load_issue(self.write_issue(issue))

    def test_accepts_trusted_copilot_issue_author(self) -> None:
        issue = valid_issue()
        issue["author"]["login"] = "copilot-swe-agent[bot]"
        with mock.patch.dict(os.environ, {"GITHUB_REPOSITORY_OWNER": "owner"}):
            with mock.patch.object(RUNNER, "run_agent") as run_agent:
                with mock.patch.object(
                    sys,
                    "argv",
                    ["openhands_issue_runner.py", str(self.write_issue(issue))],
                ):
                    RUNNER.main()
                run_agent.assert_called_once_with(mock.ANY)

    def test_rejects_untrusted_issue_author(self) -> None:
        issue = valid_issue()
        issue["author"]["login"] = "external-user"
        with mock.patch.dict(os.environ, {"GITHUB_REPOSITORY_OWNER": "owner"}):
            with mock.patch.object(
                sys,
                "argv",
                ["openhands_issue_runner.py", str(self.write_issue(issue))],
            ):
                with self.assertRaisesRegex(SystemExit, "repository owner"):
                    RUNNER.main()


class DiffGuardTests(unittest.TestCase):
    def in_workspace(self, paths: list[str]):
        temporary = tempfile.TemporaryDirectory()
        old_cwd = Path.cwd()
        os.chdir(temporary.name)
        for path in paths:
            target = Path(path)
            if target.suffix:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text("test", encoding="utf-8")
        self.addCleanup(os.chdir, old_cwd)
        self.addCleanup(temporary.cleanup)
        return temporary

    def test_accepts_allow_listed_paths(self) -> None:
        paths = ["index.html", "docs/release.md", "tests/release_test.py"]
        self.in_workspace(paths)
        with mock.patch.object(RUNNER, "changed_paths", return_value=paths):
            self.assertEqual(RUNNER.verify_diff(), paths)

    def test_rejects_workflow_changes(self) -> None:
        path = ".github/workflows/unsafe.yml"
        self.in_workspace([path])
        with mock.patch.object(RUNNER, "changed_paths", return_value=[path]):
            with self.assertRaisesRegex(SystemExit, "disallowed path"):
                RUNNER.verify_diff()

    def test_rejects_path_traversal(self) -> None:
        with mock.patch.object(RUNNER, "changed_paths", return_value=["../secret"]):
            with self.assertRaisesRegex(SystemExit, "disallowed path"):
                RUNNER.verify_diff()

    def test_rejects_symlink(self) -> None:
        temporary = self.in_workspace(["index.html"])
        Path("docs").mkdir()
        Path("docs/link").symlink_to(Path(temporary.name) / "index.html")
        with mock.patch.object(RUNNER, "changed_paths", return_value=["docs/link"]):
            with self.assertRaisesRegex(SystemExit, "symbolic link"):
                RUNNER.verify_diff()


class LimitTests(unittest.TestCase):
    def test_accepts_budget_limit(self) -> None:
        with mock.patch.dict(os.environ, {"OPENHANDS_MAX_BUDGET_USD": "0.50"}):
            self.assertEqual(RUNNER.bounded_budget(), 0.5)

    def test_rejects_excessive_budget(self) -> None:
        with mock.patch.dict(os.environ, {"OPENHANDS_MAX_BUDGET_USD": "2"}):
            with self.assertRaisesRegex(SystemExit, "at most 1.00"):
                RUNNER.bounded_budget()


if __name__ == "__main__":
    unittest.main()
