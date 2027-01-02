#!/usr/bin/env python3
"""Hold the Anthropic key outside the OpenHands sandbox and enforce the budget.

Runs as the workflow user. OpenHands runs as another user with a placeholder key,
so it cannot read this process. Only POST /v1/messages for one model is forwarded.
"""

from __future__ import annotations

import json
import os
import re
import sys
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

UPSTREAM = "https://api.anthropic.com"
MAX_BODY_BYTES = 4_000_000
FORWARDED_HEADERS = ("anthropic-version", "anthropic-beta")


def load_prices(model: str) -> dict[str, Any]:
    """Return the public price entry, or stop: without one the budget cannot be enforced."""
    override = os.getenv("OPENHANDS_TEST_PRICES")
    if override:
        info = json.loads(override)
    else:
        import litellm

        info = litellm.model_cost.get(model) or litellm.model_cost.get(
            model.removeprefix("anthropic/")
        )
    if not info or not all(
        float(info.get(name) or 0) > 0 for name in ("input_cost_per_token", "output_cost_per_token")
    ):
        raise SystemExit(f"No known price for {model}; refusing to run without a budget")
    return info


def usage_cost(prices: dict[str, Any], usage: dict[str, Any]) -> float:
    def count(name: str) -> int:
        value = usage.get(name)
        return value if isinstance(value, int) and value > 0 else 0

    fresh = count("input_tokens")
    read = count("cache_read_input_tokens")
    written = count("cache_creation_input_tokens")
    total = fresh + read + written

    # Some models cost more per token once the prompt is long.
    suffix, reached = "", 0
    for name in prices:
        match = re.fullmatch(r"input_cost_per_token(_above_(\d+)k_tokens)", name)
        if match and reached < int(match[2]) * 1000 < total:
            suffix, reached = match[1], int(match[2]) * 1000

    def price(name: str, fallback: float) -> float:
        return float(prices.get(name + suffix) or prices.get(name) or fallback)

    base = price("input_cost_per_token", 0)
    return (
        fresh * base
        + read * price("cache_read_input_token_cost", base)
        # Twice the input price is the most expensive cache write.
        + written * base * 2
        + count("output_tokens") * price("output_cost_per_token", 0)
    )


class Gateway:
    def __init__(
        self,
        api_key: str,
        model: str,
        prices: dict[str, Any],
        budget: float,
        max_output_tokens: int,
        max_requests: int,
        cost_file: Path,
        upstream: str = UPSTREAM,
    ) -> None:
        self.api_key = api_key
        self.model = model
        self.prices = prices
        self.budget = budget
        self.max_output_tokens = max_output_tokens
        self.max_requests = max_requests
        self.cost_file = cost_file
        self.upstream = upstream.rstrip("/")
        self.cost = 0.0
        self.requests = 0
        self.lock = threading.Lock()
        self.save_cost()

    def save_cost(self) -> None:
        self.cost_file.write_text(f"{self.cost:.6f}", encoding="ascii")

    def charge(self, usage: dict[str, Any]) -> None:
        self.cost += usage_cost(self.prices, usage)
        self.save_cost()

    def forward(self, raw: bytes, headers: dict[str, str]) -> tuple[int, bytes]:
        try:
            body = json.loads(raw)
        except ValueError:
            return error(400, "Request is not JSON")
        if not isinstance(body, dict) or body.get("model") != self.model:
            return error(403, "Model is not allowed")
        if body.get("stream"):
            return error(400, "Streaming is not supported")
        tokens = body.get("max_tokens")
        if not isinstance(tokens, int) or not 0 < tokens <= self.max_output_tokens:
            return error(400, "max_tokens is missing or above the limit")

        # One request at a time, so the budget is checked against every earlier cost.
        with self.lock:
            if self.cost >= self.budget:
                return error(403, "Budget is used up")
            if self.requests >= self.max_requests:
                return error(403, "Request limit is reached")
            self.requests += 1
            request = urllib.request.Request(
                f"{self.upstream}/v1/messages",
                data=raw,
                method="POST",
                headers={
                    "content-type": "application/json",
                    "anthropic-version": "2023-06-01",
                    **headers,
                    "x-api-key": self.api_key,
                },
            )
            try:
                with urllib.request.urlopen(request, timeout=180) as response:
                    status, payload = response.status, response.read()
            except urllib.error.HTTPError as exc:
                return exc.code, exc.read()
            except OSError:
                # The call may have been billed, so count the most output it could use.
                self.charge({"output_tokens": tokens})
                return error(502, "The Claude API could not be reached")
            try:
                usage = json.loads(payload).get("usage") or {}
            except (ValueError, AttributeError):
                usage = {"output_tokens": tokens}
            self.charge(usage)
            return status, payload


def error(status: int, message: str) -> tuple[int, bytes]:
    body = {"type": "error", "error": {"type": "invalid_request_error", "message": message}}
    return status, json.dumps(body).encode()


def make_handler(gateway: Gateway) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            try:
                length = int(self.headers.get("content-length", ""))
            except ValueError:
                length = -1
            if self.path.split("?")[0] != "/v1/messages":
                status, payload = error(404, "Only /v1/messages is available")
            elif not 0 < length <= MAX_BODY_BYTES:
                status, payload = error(413, "Request size is not allowed")
            else:
                headers = {
                    name: self.headers[name] for name in FORWARDED_HEADERS if self.headers[name]
                }
                status, payload = gateway.forward(self.rfile.read(length), headers)
            self.send_response(status)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args: Any) -> None:
            pass

    return Handler


def main() -> None:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from openhands_issue_runner import bounded_budget, bounded_number, required_model

    if len(sys.argv) != 2:
        raise SystemExit("Usage: openhands_llm_proxy.py STATE_DIRECTORY")
    state = Path(sys.argv[1])
    api_key = os.environ.pop("LLM_API_KEY", "")
    if not api_key:
        raise SystemExit("LLM_API_KEY is not configured")
    model = required_model()
    gateway = Gateway(
        api_key=api_key,
        model=model.removeprefix("anthropic/"),
        prices=load_prices(model),
        budget=bounded_budget(),
        max_output_tokens=bounded_number("OPENHANDS_MAX_OUTPUT_TOKENS", 6000, 512, 16_000),
        # Room for context summaries beside the agent's own steps.
        max_requests=bounded_number("OPENHANDS_MAX_ITERATIONS", 30, 1, 50) * 2,
        cost_file=state / "cost-usd",
        upstream=os.getenv("OPENHANDS_TEST_UPSTREAM") or UPSTREAM,
    )
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(gateway))
    ready = state / "port.tmp"
    ready.write_text(str(server.server_port), encoding="ascii")
    ready.rename(state / "port")
    server.serve_forever()


if __name__ == "__main__":
    main()
