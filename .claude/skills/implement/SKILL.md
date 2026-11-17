---
name: implement
description: Run the implementer → verifier pipeline on one step of the approved MixMate design document.
argument-hint: [path-to-design-doc] [step-number]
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
files you edit are documentation: the step status in the design document,
`docs/AI_LOG.md`, and a decision of the author that was made through
`AskUserQuestion` (see the next section).

## Asking the author
The subagents cannot ask the user. You can, with the `AskUserQuestion`
tool. Use it, instead of choosing yourself and instead of writing the
question as plain text, whenever a decision about the direction of the
implementation is needed that the design document does not make:
- an Implementation Report has `Status: partial` or open questions other
  than "none";
- a deviation changes or replaces an interface, a data model or a JSON
  format from the document. (An addition that leaves everything existing
  intact is not a question, unless the report says it is unsure.)
- a verifier finding is a design problem or a design gap: FAIL with cause
  design, the recommendation "send back to architect", or a design
  finding in a PASS that later steps depend on;
- step 0 finds a problem that has several fixes (a dirty working tree, a
  step that is not `open`);
- a limit is reached (3 implementer rounds, 2 verification rounds): ask
  whether to continue, change the design, or stop.

How to ask:
- One question per decision, with 2 to 4 options. Put the recommended
  option first and mark it "(Recommended)". Give each option its
  consequence in one short sentence. State the finding in the question
  itself, because the author may only see the dialog.
- Do not ask about trivia that the document or `agents/claude.md` already
  decides, and do not ask the same question twice in one run. Collect the
  questions of one moment into a single call.
- If the tool is not available (a non-interactive session), stop and write
  the question as text.

After the answer:
- If the chosen direction changes the design, write exactly that decision
  into `DESIGN.md`, as the smallest edit in the sections it concerns, and
  commit it as its own `docs:` commit. Record it in the AI log as a
  decision of the author. If the run stopped before implementation was
  finished, start again from Step 0 (BASE is the new HEAD).
- If the answer only confirms what the code already does, no design change
  is needed. Record the answer in the AI log.
- Never decide the question yourself, and never change `SPEC.md`.

## Step 0 - Validate the input
Read the design document. It must contain: goal and scope, affected
files/modules, interfaces and data model, ordered implementation steps,
test strategy, risks. For `DESIGN.md` these are sections 1, 7, 5 and 8,
14, 13, and 15. If any section is missing or contradicts the codebase,
STOP and ask the user (with `AskUserQuestion`) - do not guess.

Check the step: it must exist, and its status must be `open`. If it is
`done`, or an earlier step is still `open`, STOP and ask the user.

Record the diff base: run `git rev-parse HEAD` and keep the SHA as
BASE. If the repository has no commits or the working tree is dirty
(`git status --short` is not empty), STOP and ask the user what to do with
the changes (commit them, restore them, or stop) - the verifier needs a
clean base. Never commit or restore changes that you did not make without
the answer.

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
- FAIL, cause = design → STOP. Do not attempt to fix the design yourself.
  Leave the working tree as it is, summarize the design problem, and ask
  the author which direction to take with `AskUserQuestion` (options are
  the realistic fixes of the design, plus "stop here"). Then follow
  "After the answer" above.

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
4. If the Verification Report or the Implementation Report contains
   findings about the design that later steps depend on (gaps, unclear
   wording, additions to an interface), ask the author about them with
   `AskUserQuestion` now, in one call, and follow "After the answer"
   above. Leave out findings that are only about code details.

Then produce the hand-off for the author: a summary of the change, the
step in the design document, the final Verification Report, the deviations
from the plan, the paths of the screenshots from the verifier's screen
check (so that the author can look at them), and the list of SPEC
acceptance criteria that the author must check manually (taken from the
Verification Report). That list now holds only what a browser cannot show:
the device, the touch and native features.

Throughout: keep a short log of every round (who ran, what verdict,
what was sent back). Include that log in the final output.
