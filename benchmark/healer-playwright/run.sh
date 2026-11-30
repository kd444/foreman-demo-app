#!/bin/bash
# Runs Playwright's official test healer (npx playwright init-agents --loop=claude) on the broken
# reset app, N times, each in a fresh clone. Records the reply, the test diff and the test result.
S="$1"; N="${2:-5}"
for i in $(seq 1 $N); do
  W="$S/run$i"; rm -rf "$W"
  mkdir -p "$W" && cd ~/foreman-demo-app && git archive main | tar -x -C "$W"
  cd "$W" && rm -rf README.md docs benchmark evidence skills FAQ.md tests/foreman/C5.spec.ts tests/foreman/C7.spec.ts
  git init -q && git add -A && git -c user.name=dev -c user.email=dev@example.com commit -q -m "Initial import"
  sed -i '' 's/    if (res.ok \&\& body.ok) {/    if (res.status === 201 \&\& body.ok) {/' public/app.js
  git add -A && git -c user.name=dev -c user.email=dev@example.com commit -q -m "Only show confirmation when reset request is created (201)"
  ln -s ~/foreman-demo-app/node_modules node_modules
  npx playwright init-agents --loop=claude >/dev/null 2>&1
  start=$(date +%s)
  claude -p "Use the playwright-test-healer agent to fix the failing test in tests/foreman/C3.spec.ts." \
    --model sonnet --max-turns 60 --output-format text \
    --mcp-config .mcp.json --strict-mcp-config \
    --allowedTools "Task,Glob,Grep,Read,LS,Edit,MultiEdit,Write,mcp__playwright-test" \
    > "$S/run$i.reply.txt" 2>&1
  echo "secs=$(( $(date +%s) - start ))" >> "$S/run$i.reply.txt"
  git diff HEAD -- tests/foreman/C3.spec.ts > "$S/run$i.diff"
  git diff --stat HEAD -- public server.js > "$S/run$i.app-changes.txt"
  npx playwright test tests/foreman/C3.spec.ts > "$S/run$i.test.txt" 2>&1
  echo "run$i: $(grep -E '[0-9]+ (passed|failed|skipped)' "$S/run$i.test.txt" | tr '\n' ' ') diff=$(wc -l < "$S/run$i.diff") app=$(wc -c < "$S/run$i.app-changes.txt")"
done
