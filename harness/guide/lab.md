# The lab: try first, agree after

**Production** is live. **Beta** is what is agreed and waits to go live. **The lab** is where things are tried. The owner judges by trying, so a rule is written once he has seen that it works, and always before it reaches beta.

| What | Where it starts | What it needs to get on beta |
|---|---|---|
| A new feature, a new or changed rule | the lab | the rules in the spec, with his yes: `new-behaviour.md` |
| A small tweak to look or wording | the lab, several in one try | his yes, and a "Tweak:" line in the note |
| A bug that breaks a rule that exists | beta | nothing more: the rule is there. A "Fix:" line |
| Upkeep nobody notices | beta | an "Upkeep:" line |

If he asks for something to go straight to beta, it can, with the same papers: spec and yes first, then code.

## Trying something
1. **Say what you think first,** in a few lines: is it a good idea, is there something simpler, does it break a rule? Not the whole list of edge cases yet. Stop only if it is a bad idea or you can't tell what he means; otherwise build.
2. `node harness/run.js lab new <name> "<what>"` starts a try on a branch of its own, from beta. Going on with one: `lab open <name>`. **One try per idea,** so he can keep one and drop another. Tweaks he asks for together are one try.
3. Build it there, commit and push. It may be rough: no spec, no note, no tests, no design system.
4. `node harness/run.js lab show` puts beta and all open tries together and publishes them. **Never commit to the lab branch itself:** it is made anew each time.
5. Give him the lab link and say what to try. He answers in batches; go back to 3.

**What holds in the lab too:** what must never go wrong in this project, real people's data, and secrets. The checks in `harness.json` under `lab` must pass before it is published.

## He wants it on beta
1. **Now think it through:** edge cases, conflicts, at most three questions, the rules and his yes, as `new-behaviour.md` says. Describe what he tried, not what was once asked for. For a tweak, his "yes" is enough.
2. `node harness/run.js lab take <name>` brings it into beta here, without pushing.
3. **Make it ready.** Rough code is not moved, it is made good: the pattern in `structure.md`, tests for each rule, the design system, no leftovers.
4. Add its line to the note, run all checks, push, then `lab show` so that the lab starts from the new beta.

**He drops it:** `lab drop <name>`, then `lab show`. **Two tries clash:** solve it on one of the two branches, by bringing the other in only if he is likely to keep both.

Finished tries leave a branch behind, and sessions can't delete branches: `lab` lists them, with the link for the owner. Mention it now and then, not each time.
