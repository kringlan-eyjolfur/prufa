#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

ruby -ryaml -e '
  workflow = YAML.load_file(ARGV[0], aliases: true)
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

  agent = steps.find { |step| step["id"] == "agent" }
  abort "OpenHands failure is not recoverable" unless agent["continue-on-error"] == true

  verify = steps.find { |step| step["id"] == "verify" }
  abort "verification failure is not recoverable" unless verify["continue-on-error"] == true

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
' .github/workflows/openhands.yml

echo 'OpenHands workflow tests passed'
