# Everyday work

The same in every project that uses the harness. Branch names below are the defaults; `harness.json` has the project's own.

## Where things are
- **Production** = `main`. It changes only through a pull request that the owner merges. His tap on Merge is the approval.
- **Beta** = `beta`. What is agreed and waits to go live, and the starting point for every review.
- **Lab** = `lab`. Beta with everything that is being tried on top. Put together by `node harness/run.js lab`, never by hand.

`node harness/run.js start` gets a session onto an up-to-date beta and prints what is pending. In Claude Code it runs by itself; in a chat, run it by hand. Deal with lines starting with `!` first.

## First: what is it?
- **Something to try** (a new feature, a new or changed rule, or a tweak to look or wording): in the lab, no spec. Read `lab.md` in this folder and follow it.
- **Something he wants on beta:** features and rules need their spec and his yes before they get there, `new-behaviour.md`; tweaks need his yes.
- **A bug that breaks a rule that already exists, or upkeep nobody notices:** straight to beta.

Say what you think also about a tweak: if it works against a rule or makes something worse, tell him before you build it.

## The fast loop
On a try in the lab, steps 1 to 3 in `lab.md`. On beta:
1. Make the change.
2. Run the checks that fit it: `node harness/run.js check <name> ...`. Fix and repeat until they pass, **at most three tries at the same problem**, then stop and tell the owner what is in the way. Never make a check pass by weakening it.
3. Commit and push.
4. Add one line to the running note, `openspec/changes/next-release/proposal.md` under "## What Changes". Create it with `openspec new change next-release` if it doesn't exist. The line starts with what it is, and the harness check fails otherwise:
   - `- New (rules: <requirement name>; <requirement name>): <what, and why if he said>`. The rules must be in the change's spec.
   - `- Tweak: ...`, `- Fix: ...` or `- Upkeep: ...`. Never call something a tweak to get around the spec: the review looks for it.

The owner tries it himself and replies in batches.

## Rules
- **The owner does not review code.** Never show him code or diffs. He judges behaviour; quality is on you, the checks and the review.
- **Fix the cause, not the example.** Find the rule behind a problem and fix the whole class of cases. Every bug fixed gets a test that would have caught it.
- **Everything new has to earn its place:** a component, a library, a file, a check. Reuse first.
- **A rule that matters gets a check.** Written rules are requests; a check is what stops a mistake. Write a rule down only when it takes judgement.
- **A new rule from the owner** goes into the spec now (`new-behaviour.md`), not only into a guide or the running note.
- **Only the owner makes a rule easier to pass:** raising a limit, dropping a check, adding a "not now". Ask first. The go-live pull request lists every such change.
- **Reports are a few lines:** what changed, the full link to try it on a line of its own, anything to decide. No recaps.
- **Tokens are the owner's budget.** Sessions and helper agents run on Sonnet; only the go-live reviewer runs on Opus. Make small and medium changes directly, and use no reviewer in the fast loop.
- **Never push to production.** Sessions can't delete branches either: give the owner the link, `https://github.com/<repo>/branches`.
- **If a push fails with an access error,** attach the repo with the `add_repo` tool (access `push`) and push again. `gh pr` doesn't work in Claude sessions; use `gh api`.
