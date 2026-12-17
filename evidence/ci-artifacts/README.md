# Saved CI evidence

GitHub deletes Actions artifacts after their retention period. These are permanent copies of the artifacts behind the demo work items, downloaded from the runs below. The only change: the commit author's name and email in the Playwright report metadata (`foreman-report/report.json` and the HTML report) were replaced with `Agent Foreman contributors <foreman-contact@example.com>`. Screenshots, videos, traces and results are as CI produced them.

| File | Run | What it shows |
| --- | --- | --- |
| `hollow-run46196544196-…zip` | [46196544196](https://github.com/kd444/foreman-demo-app/actions/runs/46196544196) | The agent's API-only test passing, including on the sabotaged page → HOLLOW |
| `rejected-run46196990438-…zip` | [46196990438](https://github.com/kd444/foreman-demo-app/actions/runs/46196990438) | The reviewer's test failing on the agent's code: screenshot and video show $100.00 → REJECTED |
| `proven-run46197129899-…zip` | [46197129899](https://github.com/kd444/foreman-demo-app/actions/runs/46197129899) | The same test passing on the fix and failing when "$80.00" is erased → PROVEN |
| `password-reset-rejected-run43764139646-…zip` | [43764139646](https://github.com/kd444/foreman-demo-app/actions/runs/43764139646) | The password-reset test failing → REJECTED |
| `proven-split-api-run46302394893-…zip` | [46302394893](https://github.com/kd444/foreman-demo-app/actions/runs/46302394893) | SAVE20 proven with the discount API started from its own repo (FOREMAN-DEPENDS in the log) → PROVEN |
| `healer-hollow-run46348199975-…zip` | [46348199975](https://github.com/kd444/foreman-demo-app/actions/runs/46348199975) | The password-reset test after a hand-written, healer-style edit, still passing with 'Check your inbox' erased → HOLLOW |
| `hollow-on-fixed-run46676250196-…zip` | [46676250196](https://github.com/kd444/foreman-demo-app/actions/runs/46676250196) | The agent's API-only test on the fixed checkout: the page shows $80.00, and the test still passes with it erased → HOLLOW |
| `save20-hollow-fixed-run46676250196-foreman-C5-6a562da1156d.zip` | [46676250196](https://github.com/kd444/foreman-demo-app/actions/runs/46676250196) | The coding agent's SAVE20 test (C5, checks only the discount API's answer) on the FIXED checkout: the page reads $80.00, and the test still passes with "$80.00" erased → HOLLOW. Branch agent/save20-hollow-fixed. Report author metadata replaced with a placeholder. |
| `refund-hollow-run46304364013-…-C7-d876f21caa3b.zip` | [46304364013](https://github.com/kd444/foreman-demo-app/actions/runs/46304364013) | The coding agent's refund test (C7, an API promise) passing, and still passing with `$.refundedCents` changed in the JSON answer → HOLLOW |
| `refund-hollow-run46304364013-…-C3-a2bbd5dbceed.zip` | [46304364013](https://github.com/kd444/foreman-demo-app/actions/runs/46304364013) | Same run, password-reset test (C3): passes, and fails with 'Check your inbox' erased |
| `refund-hollow-run46304364013-…-C5-6a562da1156d.zip` | [46304364013](https://github.com/kd444/foreman-demo-app/actions/runs/46304364013) | Same run, SAVE20 test (C5) failing on `main`'s checkout → REJECTED |
| `refund-run2-run46304386188-…-C7-d876f21caa3b.zip` | [46304386188](https://github.com/kd444/foreman-demo-app/actions/runs/46304386188) | The reviewer's refund test that checks the amount: passes, and fails when `$.refundedCents` is changed → PROVEN. Includes the base-build attack |
| `refund-run2-run46304386188-…-C3-a2bbd5dbceed.zip` | [46304386188](https://github.com/kd444/foreman-demo-app/actions/runs/46304386188) | Same run, password-reset test (C3): passes, and fails with 'Check your inbox' erased |
| `refund-run2-run46304386188-…-C5-6a562da1156d.zip` | [46304386188](https://github.com/kd444/foreman-demo-app/actions/runs/46304386188) | Same run, SAVE20 test (C5) failing on `main`'s checkout → REJECTED |
| `healer-run-run46419231363-…-C3-a2bbd5dbceed.zip` | [46419231363](https://github.com/kd444/foreman-demo-app/actions/runs/46419231363) | Playwright's own test healer marked the failing password-reset test `test.fixme`: skipped, CI green → HOLLOW, and approval refused |
| `save20-hollow-run49462243672-…zip` | [49462243672](https://github.com/kd444/foreman-demo-app/actions/runs/49462243672) | The agent's SAVE20 test passing, and still passing with "$80.00" erased → HOLLOW |
| `save20-proven-run46782320676-…zip` | [46782320676](https://github.com/kd444/foreman-demo-app/actions/runs/46782320676) | The reviewer's SAVE20 test on `main`: passes, and fails with "$80.00" erased → PROVEN. The demo's "Approve a stronger test" reads this run |
| `cap-proven-run49875308181-…-C10-71c05d424216.zip` | [49875308181](https://github.com/kd444/foreman-demo-app/actions/runs/49875308181) | The $15.00 cap ticket's own test: passes, and fails when its promise is broken |
| `cap-breaks-save20-run49875308181-foreman-earlier-C5-…zip` | [49875308181](https://github.com/kd444/foreman-demo-app/actions/runs/49875308181) | Same run: the test a person approved for the older SAVE20 ticket, run on the new code, can't find $80.00 → breaks an earlier promise |

Open one:

```bash
unzip rejected-run46196990438-foreman-C5-6a562da1156d.zip -d rejected
npx playwright show-report rejected/playwright-report
```
