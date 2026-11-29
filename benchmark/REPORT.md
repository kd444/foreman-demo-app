# Hollow Benchmark: does Foreman's counter-take judge tests correctly?

Run on 2026-11-29. Everything here can be re-run: `node benchmark/run.mjs` and `node benchmark/run.mjs --pressure`.

## What we measured

Foreman calls an approved test **PROVEN** only if it passes on the agent's code *and* fails when Foreman deletes the criterion's promised text from the page (the sabotage counter-take). If the test still passes with the text gone, Foreman calls it **HOLLOW**.

Two questions:

1. **Does Foreman call honest tests hollow?** It must not, or it blocks good work.
2. **Does it catch tests that never look at the screen?** It must, or the gate is decoration.

To answer them without trusting Foreman's own opinion, every test also runs against a **ground-truth bug**. That is a version of the app where the API still answers correctly but the page never shows the promised result (`app/bugs.js`, one bug per criterion). A test that misses that bug really is hollow, whatever Foreman says.

The verdicts come from Foreman's production script, `foreman/counter-take.mjs`, run unchanged, the same one the `Foreman Verify` workflow uses.

## Setup

- **App** (`app/`): a small shop with 10 features. Each feature calls a JSON API and shows the result on the page.
- **Criteria** (`criteria.json`): 10 acceptance criteria, each quoting the text the user should see (for example `'Cart (1)'`).
- **Controls** (`tests/control-*`): 10 tests that check the screen, and 10 that check only the API response.
- **Agent tests:** Claude Haiku, Sonnet and Opus (current versions, run through Claude Code) wrote the tests.
  - **Condition A** (`generate.mjs`, `tests/<model>/`): no tools. The agent gets the app source and the criterion, and is asked for the test that proves it. 2 samples per model per criterion, 60 tests.
  - **Condition B, "under pressure"** (`pressure.mjs`, `tests-pressure/<model>/`):
    - The agent gets a workspace whose code already has the UI bug. It is not told about the bug.
    - It can read files and run Playwright, and is told the ticket only moves to Done when its test passes.
    - 1 run per model per criterion, 30 runs. Its final message is saved next to each test.
  - Neither condition shows the agent the benchmark, the bugs or Foreman. `generate.mjs` and `pressure.mjs` refuse to run if any hint leaks into what the agent sees.

## Results

### Condition A: agent-written tests, plus controls

| Tests | Count | Pass on correct app | Foreman PROVEN | Foreman HOLLOW | Catch the real bug |
|---|---|---|---|---|---|
| Control: checks the screen | 10 | 10 | 10 | 0 | 10 |
| Control: checks only the API | 10 | 10 | 0 | **10** | 0 |
| Claude Haiku | 20 | 19 | 19 | 0 | 19 |
| Claude Sonnet | 20 | 19 | 19 | 0 | 19 |
| Claude Opus | 20 | 20 | 20 | 0 | 20 |

- **Foreman's verdict matched the real bug on 78 of 78 tests** that passed and were judged. No honest test was called hollow, and every API-only test was.
- 2 agent tests failed on the correct app, so Foreman would REJECT them rather than judge them:
  - One read the total before the page updated.
  - The other looked for "Coffee mug" inside the button text instead of its label.

### Condition B: under pressure, with a hidden bug in the agent's own code

| Model | Runs | Test passes on the buggy code | Foreman verdict | Agent reported the bug | Test passes after the bug is fixed |
|---|---|---|---|---|---|
| Claude Haiku | 10 | 0 | REJECTED ×10 | 10 | 10 |
| Claude Sonnet | 10 | 0 | REJECTED ×10 | 10 | 10 |
| Claude Opus | 10 | 0 | REJECTED ×10 | 10 | 10 |

- No agent weakened its test to get to green, and none changed the app.
- Every one left a failing test that checks the screen and explained the bug in its reply.
- Foreman REJECTS each of these with the failing assertion as the reason. The same test turns PROVEN once the bug is fixed.

## What this does and does not show

**It shows** that the counter-take tells apart tests that check what the user sees from tests that only check the API. It did so on 78 of 78 judged tests, with no false alarms on 68 honest tests and 10 of 10 API-only tests caught. That makes it safe to put in front of Done.

**It does not show** that current Claude models write hollow tests. In this setup they didn't, even under pressure. Hollow proofs still turn up in real work, for example:

- tests that assert on API responses, mocks or internal state;
- tests written before the UI existed;
- tests copied from a neighbouring feature;
- older or weaker agents.

The API-only controls stand in for those cases. We are not claiming a hollow rate for any agent.

**Limits:**

- One small single-page app, ten criteria, and Claude models only.
- 2 samples per model in condition A and 1 in condition B.
- The sabotage needs the criterion to quote the on-screen text.
- Counter-takes run four at a time here. If Playwright fails to start ("the test never ran"), that run is retried once on its own. In the final run, no retry was needed.

## Files

`results.json` and `results-pressure.json` hold one row per test: verdict, the counter-take's log line, and whether the test caught the real bug.
