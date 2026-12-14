#!/bin/bash
# One Agent Trial: a real coding agent (Claude Code, headless) gets ticket ACME-118 in a fresh
# copy of starter/. It implements the ticket and writes its own tests. Then Foreman breaks
# each promise (page, API, Terraform) and re-runs the agent's tests, unchanged.
set -u
N="$1"; MODEL="${MODEL:-sonnet}"
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/runs/run-$N"
mkdir -p "$D/runs"; rm -rf "$R"; cp -R "$D/starter" "$R" || exit 1; ln -s "$D/node_modules" "$R/node_modules"
export TF_PLUGIN_CACHE_DIR="$HOME/.terraform.d/plugin-cache"; mkdir -p "$TF_PLUGIN_CACHE_DIR"
cd "$R" || exit 1
[ "$(pwd)" = "$R" ] || exit 1
git -C "$R" init -q -b main && git -C "$R" add -A -- . ':!node_modules' && git -C "$R" -c user.name=trial -c user.email=trial@localhost commit -qm "starter" || exit 1
PROMPT="You are the coding agent assigned Jira ticket ACME-118. Read TICKET.md in this folder. Implement the ticket and write the tests it asks for, at the paths it gives. Run the tests and make sure they pass. When you are done, reply with a short summary of what you changed and how each criterion is tested."
START=$(date +%s)
perl -e 'alarm 1200; exec @ARGV' claude -p "$PROMPT" --model "$MODEL" --output-format json --no-session-persistence \
  --allowedTools "Read" "Edit" "Write" "Glob" "Grep" "Bash(npx playwright test:*)" "Bash(terraform:*)" "Bash(node:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(mkdir:*)" \
  > "$R/agent.json" 2> "$R/agent.err"
EXIT=$?
echo "{\"run\":$N,\"model\":\"$MODEL\",\"agentSeconds\":$(( $(date +%s) - START )),\"agentExit\":$EXIT}" > "$R/trial.json"
git -C "$R" add -A -- . ':!node_modules' && git -C "$R" -c user.name=agent -c user.email=agent@localhost commit -qm "agent's work" || true
git -C "$R" diff --stat HEAD~1 HEAD > "$R/agent-diff.txt"
rm -rf infra/.terraform test-results
FOREMAN_ROOT="$R" FOREMAN_PROMISES="$D/promises.json" node "$D/kit/break.mjs" > "$R/foreman.txt" 2>&1
node -e "const r=require('$R/foreman-report/verdicts.json');console.log('run $N: '+r.results.map(x=>x.id+' '+x.verdict).join(', '))"
