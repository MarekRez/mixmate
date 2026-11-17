---
name: implement
description: Run the implementer → verifier pipeline on one step of the approved MixMate design document.
argument-hint: [path-to-design-doc] [step-number]
disable-model-invocation: true
---
You are the orchestrator of a multi-agent implementation pipeline.
Arguments: `$ARGUMENTS`

Read the arguments as two words: first the path of the approved design
document, then a step number from the document's implementation order
(section 14 of `DESIGN.md`). Example: `DESIGN.md 3`. (Do not rely on
positional placeholders such as `$1`: they are numbered from zero.)

If a step number is given, the SCOPE of this run is that single step: tell
every subagent to implement or verify ONLY that step, to treat earlier
steps as already present in the codebase, and to leave later steps alone.
If the step number is missing, ask the user which step to run. One run is
never the whole document.

You do NOT write code or review code yourself. You delegate to two
subagents and route work between them based on their reports. The only
files you edit are documentation: the step status in the design document
and `docs/AI_LOG.md`.

## Step 0 - Validate the input
Read the design document. It must contain: goal and scope, affected
files/modules, interfaces and data model, ordered implementation steps,
test strategy, risks. For `DESIGN.md` these are sections 1, 7, 5 and 8,
14, 13, and 15. If any section is missing or contradicts the codebase,
STOP and ask the user - do not guess.

Check the step: it must exist, and its status must be `open`. If it is
`done`, or an earlier step is still `open`, STOP and ask the user.

Record the diff base: run `git rev-parse HEAD` and keep the SHA as
BASE. If the repository has no commits or the working tree is dirty
(`git status --short` is not empty), STOP and ask the user to commit
first - the verifier needs a clean base.

## Step 1 - Implement
Use the `implementer` subagent (model: sonnet). Pass it:
- the full design document
- the scope (step number)
- nothing else from this conversation
Wait for its Implementation Report.

If the report says the build, the tests or the lint fail, send it back to
the same implementer with the failing output. Maximum 3 rounds; then stop
and report to the user.

## Step 2 - Verify
Run `git add -A`, so that new files appear in the diff. Do not commit.
Use a NEW `verifier` subagent (model: opus) with a fresh context.
Pass it ONLY:
- the design document
- the scope (step number)
- the Implementation Report
- the output of `git diff --cached BASE` (plus `git status --short`)
Never pass the implementer's conversation or your own reasoning.
Wait for its Verification Report.

## Step 3 - Route the verdict
- PASS → go to Step 4.
- FAIL, cause = implementation → use a new `implementer` subagent with
  the design document + the scope + the Verification Report. Then
  repeat Step 2 (BASE stays the same, so the verifier sees the whole
  change). Maximum 2 verification rounds.
- FAIL, cause = design → STOP. Summarize the design problem for the
  user; do not attempt to fix the design yourself. Leave the working tree
  as it is.

## Step 4 - Commit and hand off to the human
Only after PASS. The author has allowed commits, so:
1. Commit the implementation: one `feat:` commit with a message that names
   the step and the SPEC features it covers, using the commit conventions
   of `agents/claude.md`, and the attribution line required by the session.
2. In the design document, change the status of the step to `done`. Add an
   entry to `docs/AI_LOG.md` in its usual format: the three roles and
   their models, the request, the output, the verification result, the
   rounds and the deviations. Commit these two files as one `docs:`
   commit.
3. Do not push and do not merge. Never push without being asked.

Then produce the hand-off for the author: a summary of the change, the
step in the design document, the final Verification Report, the deviations
from the plan, and the list of SPEC acceptance criteria that the author
must check manually (taken from the Verification Report).

Throughout: keep a short log of every round (who ran, what verdict,
what was sent back). Include that log in the final output.
