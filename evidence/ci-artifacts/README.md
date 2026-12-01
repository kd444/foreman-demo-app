# Saved CI evidence

GitHub keeps Foreman Verify artifacts for 30 days. These are permanent copies of the artifacts behind the demo work items, downloaded unchanged from the runs below.

| File | Run | What it shows |
| --- | --- | --- |
| `hollow-run46196544196-…zip` | [46196544196](https://github.com/kd444/foreman-demo-app/actions/runs/46196544196) | The agent's API-only test passing, including on the sabotaged page → HOLLOW |
| `rejected-run46196990438-…zip` | [46196990438](https://github.com/kd444/foreman-demo-app/actions/runs/46196990438) | The reviewer's test failing on the agent's code: screenshot and video show $100.00 → REJECTED |
| `proven-run46197129899-…zip` | [46197129899](https://github.com/kd444/foreman-demo-app/actions/runs/46197129899) | The same test passing on the fix and failing when "$80.00" is erased → PROVEN |
| `password-reset-rejected-run43764139646-…zip` | [43764139646](https://github.com/kd444/foreman-demo-app/actions/runs/43764139646) | The password-reset test failing → REJECTED |
| `proven-split-api-run46302394893-…zip` | [46302394893](https://github.com/kd444/foreman-demo-app/actions/runs/46302394893) | SAVE20 proven with the discount API started from its own repo (FOREMAN-DEPENDS in the log) → PROVEN |
| `healer-hollow-run46348199975-…zip` | [46348199975](https://github.com/kd444/foreman-demo-app/actions/runs/46348199975) | The password-reset test after a hand-written, healer-style edit, still passing with 'Check your inbox' erased → HOLLOW |
| `hollow-on-fixed-run46676250196-…zip` | [46676250196](https://github.com/kd444/foreman-demo-app/actions/runs/46676250196) | The agent's API-only test on the fixed checkout: the page shows $80.00, and the test still passes with it erased → HOLLOW |

Open one:

```bash
unzip rejected-run46196990438-foreman-C5-6a562da1156d.zip -d rejected
npx playwright show-report rejected/playwright-report
```
