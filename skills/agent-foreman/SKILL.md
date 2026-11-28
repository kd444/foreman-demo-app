---
name: agent-foreman
description: How a coding agent (Claude Code, Cursor, any MCP client) should work with Agent Foreman Done Contracts on Jira work items through the Atlassian MCP server. Use whenever the task names a Jira issue key, acceptance criteria, a Done Contract, proof or evidence, or asks whether work is "done" or ready to close.
license: MIT
---

# Agent Foreman: coding-agent skill

Agent Foreman puts a **Done Contract** on a Jira work item: a short list of
acceptance criteria (C1, C2, ...). Each criterion is bound to a
human-approved browser test, pinned by its git blob SHA. A Jira workflow
validator refuses every move to Done (board, REST, app, Rovo, MCP) until
every criterion has fresh, checked proof.

Before Foreman accepts a passing test as proof, it checks that the test
**can fail**: it must fail on the base build, and it must fail when the
behaviour the criterion promises is sabotaged. A test that still passes is
stamped **HOLLOW**, and Done stays blocked.

You can read contracts and submit proof. You cannot approve tests, Challenge
proof, or mark anything proven. Humans do those in the Jira panel.

## Setup

1. A Jira admin installs Agent Foreman and enables **Expose tools to
   MCP-compatible apps** for it (Atlassian Administration → Apps). This is
   off by default.
2. Connect your MCP client to the Atlassian MCP server for that site. The
   Forge tools appear with a server prefix, for example
   `foreman__check-done-ready`.

## Tools

| Tool | Inputs | Use it to | Writes? |
| --- | --- | --- | --- |
| `get-contract` | `issueKey` | Read criteria, proof state, reject reasons, challenges | No |
| `check-done-ready` | `issueKey` | Ask "can this move to Done?" and list what blocks it | No |
| `submit-evidence` | `issueKey`, `criterionId`, `evidenceUrl` or `evidenceText`, optional `agentName` | Attach proof to one criterion | **Yes** |
| `get-foreman-settings` | none | Read the gate policy | No |

## Proof states

| State | Meaning | What you do |
| --- | --- | --- |
| `proven` | Checked proof for the current criterion version | Nothing |
| `missing` (NO PROOF) | Nothing submitted | Run the Foreman Verify job and submit its run URL |
| `rejected` | The pinned test failed; the reason quotes the assertion | Fix the code, not the test, then re-run |
| `hollow` | The test passed but also passed with the behaviour sabotaged | Report it. A human must approve a stronger test |
| `stale` | The criterion or its approved test changed after the proof | Re-run and resubmit |
| `unverified` | A link or text Foreman can't check, such as a doc or a sentence | A human reviews it |
| `challenged` | A reviewer rejected the proof in Jira | Quote the reason. Only new verified proof clears it |

## Rules

1. **Start with `check-done-ready`.** Before you say a task is finished,
   call it and repeat its summary exactly.
2. **Never claim Done.** Say "ready for Done" only when `check-done-ready`
   returns ready. Moving the ticket is the gate's decision, not yours.
3. **Fix the code, not the proof.** The criterion tests are protected and
   pinned by blob SHA. Editing them makes the proof stale; it never makes it
   pass. Don't weaken, skip or rewrite a criterion test.
4. **Submit real proof only.** Good proof is a Foreman Verify GitHub Actions
   run URL for that criterion. Never invent URLs, run IDs or results.
5. **Report results verbatim.** If a tool says `rejected`, `hollow`, `stale`
   or `challenged`, say that and quote the reason. Don't soften it.
6. **Human-only actions.** Approving a test and Challenging proof happen in
   the Jira panel. If asked to do either, say so and stop.

## Example

> **User:** Is FMN-6 done?
> *(calls `check-done-ready` with issueKey FMN-6)*
> **Agent:** Not ready. C3 "Check your inbox appears within 2 seconds" was
> rejected: the heading never appeared on the tested commit. C4 has no proof.
> **User:** Fix it and close it.
> *(fixes the page, pushes, waits for Foreman Verify, calls `submit-evidence`
> for C3 with the run URL, then `check-done-ready`)*
> **Agent:** C3 is now proven. FMN-6 is still blocked: C4 has no proof.
