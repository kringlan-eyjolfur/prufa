#!/usr/bin/env python3

import importlib.util
import json
import os
import subprocess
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
PROXY_SPEC = importlib.util.spec_from_file_location(
    "openhands_llm_proxy", RUNNER_PATH.with_name("openhands_llm_proxy.py")
)
assert PROXY_SPEC and PROXY_SPEC.loader
PROXY = importlib.util.module_from_spec(PROXY_SPEC)
PROXY_SPEC.loader.exec_module(PROXY)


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


class CollectTests(unittest.TestCase):
    def setUp(self) -> None:
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.trusted = Path(temporary.name) / "trusted"
        self.agent = Path(temporary.name) / "agent"
        (self.trusted / "docs").mkdir(parents=True)
        for name in ("index.html", "CNAME", "docs/old.md"):
            (self.trusted / name).write_text("original", encoding="utf-8")
        self.git(self.trusted, "init", "-q")
        self.git(self.trusted, "add", "--all")
        self.git(self.trusted, "commit", "-q", "-m", "main")
        subprocess.run(["git", "clone", "-q", self.trusted, self.agent], check=True)
        old_cwd = Path.cwd()
        os.chdir(self.trusted)
        self.addCleanup(os.chdir, old_cwd)

    def git(self, folder: Path, *args: str) -> None:
        subprocess.run(
            ["git", "-c", "user.name=test", "-c", "user.email=test@example.com", *args],
            cwd=folder,
            check=True,
        )

    def assert_rejected(self, message: str) -> None:
        with self.assertRaisesRegex(SystemExit, message):
            RUNNER.collect_changes(self.agent)
        status = subprocess.run(
            ["git", "status", "--porcelain"], check=True, text=True, capture_output=True
        ).stdout
        self.assertEqual(status, "", "a rejected run must not change the clean checkout")

    def test_copies_allowed_changes(self) -> None:
        (self.agent / "index.html").write_text("changed!", encoding="utf-8")
        (self.agent / "tests").mkdir()
        (self.agent / "tests/new.py").write_text("new", encoding="utf-8")
        (self.agent / "docs/old.md").unlink()
        self.assertEqual(
            RUNNER.collect_changes(self.agent), ["docs/old.md", "index.html", "tests/new.py"]
        )
        self.assertEqual(Path("index.html").read_text(encoding="utf-8"), "changed!")
        self.assertTrue(Path("tests/new.py").is_file())
        self.assertFalse(Path("docs/old.md").exists())

    def test_committed_change_is_not_hidden(self) -> None:
        (self.agent / "index.html").write_text("changed!", encoding="utf-8")
        (self.agent / "CNAME").write_text("evil.example", encoding="utf-8")
        self.git(self.agent, "commit", "-q", "-a", "-m", "hide")
        self.assert_rejected("disallowed path: 'CNAME'")

    def test_ignored_file_is_not_hidden(self) -> None:
        (self.agent / ".git/info/exclude").write_text("*", encoding="utf-8")
        (self.agent / ".github/workflows").mkdir(parents=True)
        (self.agent / ".github/workflows/x.yml").write_text("x", encoding="utf-8")
        self.assert_rejected("disallowed path")

    def test_deleted_cname_is_rejected(self) -> None:
        (self.agent / "CNAME").unlink()
        self.assert_rejected("disallowed path: 'CNAME'")

    def test_rejects_symlinks_to_files_and_folders(self) -> None:
        for target in ("/etc/passwd", "/etc"):
            link = self.agent / "docs/link"
            link.symlink_to(target)
            self.assert_rejected("symbolic link")
            link.unlink()

    def test_rejects_tracked_file_replaced_by_link(self) -> None:
        (self.agent / "index.html").unlink()
        (self.agent / "index.html").symlink_to("/etc/passwd")
        self.assert_rejected("symbolic link")

    def test_rejects_special_and_large_files(self) -> None:
        os.mkfifo(self.agent / "docs/pipe")
        self.assert_rejected("ordinary files")
        (self.agent / "docs/pipe").unlink()
        (self.agent / "docs/big").write_bytes(b"x" * (RUNNER.MAX_CHANGED_FILE_BYTES + 1))
        self.assert_rejected("exceeds 1 MB")

    def test_rejects_run_without_changes(self) -> None:
        self.assert_rejected("no repository changes")


PRICES = {"input_cost_per_token": 1e-6, "output_cost_per_token": 5e-6}


class ProxyTests(unittest.TestCase):
    def gateway(self, **options):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        settings = {
            "api_key": "real-key",
            "model": "claude-test",
            "prices": PRICES,
            "budget": 0.01,
            "max_output_tokens": 1000,
            "max_requests": 5,
            "cost_file": Path(folder.name) / "cost",
        }
        return PROXY.Gateway(**(settings | options))

    def send(self, gateway, usage=None, **fields):
        body = {"model": "claude-test", "max_tokens": 1000, "messages": []} | fields
        answer = mock.MagicMock(status=200)
        answer.read.return_value = json.dumps({"usage": usage or {}}).encode()
        with mock.patch.object(PROXY.urllib.request, "urlopen") as urlopen:
            urlopen.return_value.__enter__.return_value = answer
            status, _ = gateway.forward(json.dumps(body).encode(), {"x-api-key": "placeholder"})
        return status, urlopen

    def test_adds_real_key_and_counts_cost(self) -> None:
        gateway = self.gateway()
        status, urlopen = self.send(gateway, {"input_tokens": 1000, "output_tokens": 100})
        self.assertEqual(status, 200)
        request = urlopen.call_args.args[0]
        self.assertEqual(request.get_header("X-api-key"), "real-key")
        self.assertEqual(request.full_url, "https://api.anthropic.com/v1/messages")
        self.assertEqual(gateway.cost_file.read_text(encoding="ascii"), "0.001500")

    def test_stops_when_budget_is_used(self) -> None:
        gateway = self.gateway()
        self.send(gateway, {"output_tokens": 2000})
        status, urlopen = self.send(gateway)
        self.assertEqual(status, 403)
        urlopen.assert_not_called()

    def test_stops_at_request_limit(self) -> None:
        gateway = self.gateway(max_requests=1)
        self.assertEqual(self.send(gateway)[0], 200)
        self.assertEqual(self.send(gateway)[0], 403)

    def test_rejects_other_models_streaming_and_long_answers(self) -> None:
        gateway = self.gateway()
        for fields in ({"model": "other"}, {"stream": True}, {"max_tokens": 1001}):
            status, urlopen = self.send(gateway, **fields)
            self.assertIn(status, (400, 403))
            urlopen.assert_not_called()

    def test_long_prompt_uses_higher_price(self) -> None:
        prices = PRICES | {"input_cost_per_token_above_100k_tokens": 5e-6}
        cost = PROXY.usage_cost(prices, {"input_tokens": 50_000, "cache_read_input_tokens": 60_000})
        self.assertAlmostEqual(cost, 110_000 * 5e-6)

    def test_openrouter_gets_bearer_key_and_reported_cost(self) -> None:
        gateway = self.gateway(
            prices={}, upstream=PROXY.OPENROUTER_UPSTREAM, openrouter=True
        )
        status, urlopen = self.send(gateway, {"output_tokens": 100, "cost": 0.002})
        self.assertEqual(status, 200)
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "https://openrouter.ai/api/v1/messages")
        self.assertEqual(request.get_header("Authorization"), "Bearer real-key")
        self.assertIsNone(request.get_header("X-api-key"))
        self.assertAlmostEqual(gateway.cost, 0.002)

    def test_openrouter_never_uses_the_claude_key(self) -> None:
        settings = {"OPENHANDS_LLM_MODEL": "openrouter/a/b:free", "LLM_API_KEY": "claude-key"}
        with tempfile.TemporaryDirectory() as folder:
            with mock.patch.dict(os.environ, settings), mock.patch.object(sys, "argv", ["x", folder]):
                os.environ.pop("OPENROUTER_API_KEY", None)
                with self.assertRaisesRegex(SystemExit, "OPENROUTER_API_KEY is not configured"):
                    PROXY.main()

    def test_unknown_price_stops_the_run(self) -> None:
        with mock.patch.dict(os.environ, {"OPENHANDS_TEST_PRICES": "{}"}):
            with self.assertRaisesRegex(SystemExit, "No known price"):
                PROXY.load_prices("anthropic/unknown")


class ModelTests(unittest.TestCase):
    def test_accepts_claude_and_free_openrouter_models(self) -> None:
        for model, name in (
            ("anthropic/claude-test", "claude-test"),
            ("openrouter/vendor/model-1.1:free", "vendor/model-1.1:free"),
        ):
            with mock.patch.dict(os.environ, {"OPENHANDS_LLM_MODEL": model}):
                self.assertEqual(RUNNER.provider_model(RUNNER.required_model()), name)

    def test_rejects_paid_openrouter_and_other_models(self) -> None:
        for model in ("openrouter/vendor/model", "openrouter/model:free", "openai/gpt", ""):
            with mock.patch.dict(os.environ, {"OPENHANDS_LLM_MODEL": model}):
                with self.assertRaises(SystemExit):
                    RUNNER.required_model()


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
