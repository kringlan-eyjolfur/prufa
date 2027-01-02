#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

ruby -ryaml -e '
  workflow = YAML.load_file(ARGV[0], aliases: true)
  abort "missing Actions dispatch permission" unless workflow.fetch("permissions").fetch("actions") == "write"
  prepare = workflow.fetch("jobs").fetch("prepare")
  abort "trusted Copilot actors are not allowed" unless prepare.fetch("if").include?(
    "copilot-swe-agent[bot]"
  )

  run = workflow.fetch("jobs").fetch("run")
  steps = run.fetch("steps")
  gate = prepare.fetch("steps").find { |step| step["id"] == "check" }
  abort "missing Copilot idempotency gate" unless gate.fetch("run").include?(
    "Copilot already owns this issue"
  )

  abort "missing single-run gate" unless gate.fetch("run").include?(
    "OpenHands already ran for this issue"
  )
  abort "missing existing-branch gate" unless gate.fetch("run").include?(
    "already exists"
  )
  abort "runs for one issue are not queued" unless workflow.fetch("concurrency")["cancel-in-progress"] == false

  agent = steps.find { |step| step["id"] == "agent" }
  abort "OpenHands failure is not recoverable" unless agent["continue-on-error"] == true
  abort "OpenHands timeout is not bounded" unless agent["timeout-minutes"] == 17

  verify = steps.find { |step| step["id"] == "verify" }
  abort "verification failure is not recoverable" unless verify["continue-on-error"] == true
  abort "verification timeout is not bounded" unless verify["timeout-minutes"] == 2

  abort "OpenHands does not run in the sandbox" unless agent.fetch("run").include?(
    "scripts/openhands-sandbox.sh"
  )
  abort "agent files are not checked from the clean checkout" unless verify.fetch("run").include?(
    "--collect"
  )
  keyed = steps.select { |step| step.to_s.include?("secrets.LLM_API_KEY") }
  abort "the key is exposed to more steps" unless keyed.map { |step| step["id"] } == %w[config agent]
  keyed = steps.select { |step| step.to_s.include?("secrets.OPENROUTER_API_KEY") }
  abort "the OpenRouter key is exposed to more steps" unless keyed.map { |step| step["id"] } == %w[config agent]
  keyed.each do |step|
    abort "both model keys can reach one run" unless step["env"]["LLM_API_KEY"].include?("!startsWith(") &&
      step["env"]["OPENROUTER_API_KEY"].include?("{ startsWith(")
  end
  abort "the agent step has a GitHub token" if agent.fetch("env").key?("GH_TOKEN")
  abort "test settings are used in the workflow" if workflow.to_s.include?("OPENHANDS_TEST_")

  handoff = steps.find do |step|
    step["name"] == "Hand off unsuccessful OpenHands run to Copilot"
  end
  abort "missing failure handoff" unless handoff
  abort "handoff is not gated by OpenHands failure" unless handoff.fetch("if").include?(
    "steps.agent.outcome =="
  )
  abort "handoff does not assign Copilot" unless handoff.fetch("run").include?(
    "--add-assignee"
  )

  pr = steps.find { |step| step["id"] == "pr" }
  condition = pr.fetch("if")
  abort "PR can run after failed agent" unless condition.include?(
    "steps.agent.outcome =="
  )
  abort "PR can run after failed verification" unless condition.include?(
    "steps.verify.outcome =="
  )
  abort "GITHUB_TOKEN-created PR does not trigger CI" unless pr.fetch("run").include?(
    "gh workflow run prufa-ci.yml"
  )
  release = workflow.fetch("jobs").fetch("release").fetch("steps").first.fetch("run")
  abort "green CI does not start the release" unless release.include?("gh workflow run auto-release.yml")
' .github/workflows/openhands.yml

ruby -ryaml -e '
  workflow = YAML.load_file(ARGV[0], aliases: true)
  triggers = workflow["on"] || workflow[true]
  abort "Prufa CI lacks workflow_dispatch" unless triggers.key?("workflow_dispatch")
' .github/workflows/prufa-ci.yml

echo 'OpenHands workflow tests passed'
