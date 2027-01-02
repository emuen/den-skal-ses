# New behaviour: what it takes to get on beta

For a **new feature, a new or changed rule, and anything that touches what must never go wrong** in this project. It is normally tried in the lab first (`lab.md`), with only a short word on whether it is a good idea; what stands here comes when he wants it on beta. Not for small tweaks (a colour, a word, a size) or bugs where the page breaks a rule that already exists. In doubt, or when a "tweak" turns out to need a rule: it belongs here.

The owner expects you to think it through with him. He wants pushback, not agreement, also about something he has tried and likes. **Nothing reaches beta before step 3 is done.** What was not tried in the lab is not built before then either.

## 1. Challenge it
Read the specs it touches, how it works today and how the try works. Then look for:
- **The need behind it.** Does this solve it? Is there something simpler, or something already there?
- **Conflicts** with existing rules, and what it does to what must never go wrong.
- **Edge cases:** nothing there yet, too much, late, twice, in the wrong order, offline, halfway, a wrong setting, another person or another phone, and what happens when it ends or is undone.
- **What he takes for granted** that may not be true.

Check in the specs and the code what can be checked there; never ask him about that.

## 2. Tell him, on one phone screen
- Your honest view first: good idea, or what you would do instead and why. If nothing is wrong with it, say so; don't invent objections.
- The edge cases that matter, each with the answer you suggest.
- **At most three questions,** only those he alone can decide, each with a recommendation.

Then wait. If he says "just build it", choose the safest answers yourself and tell him what you assumed.
If he wants to explore an open idea rather than get something built, use the `openspec-explore` skill.

## 3. Write the rules and get his yes
In the open change, `openspec/changes/next-release` (create it with `openspec new change next-release`):
- **Spec deltas** in `specs/<area>/spec.md`: `## ADDED` / `## MODIFIED Requirements`, the full requirement, "Checked by:", a scenario for the normal case and one for each edge case that matters.
- **An entry in `thinking.md`,** exactly this shape:

```
### <what it is about>
- Rules: <requirement name>; <requirement name>
- Pushback: <what you questioned and what came of it, or "none">
- Edge cases:
  - <case>: <what happens>
- Assumed: <what you chose without asking him, or "nothing">
- Approved: <YYYY-MM-DD>, <his words>
```

Show him the rules in plain words, not the file. His yes, or "just build it", goes under Approved; never write it for him. If step 2 already stated the rules and he said yes, that is the approval.

`openspec validate next-release --strict` and `node harness/run.js check harness` must pass. The harness check fails for any rule without an entry, edge cases and approval.

## 4. Bring it to beta
From the lab: `node harness/run.js lab take <name>`, then make it do what the spec says and make the code ready (`lab.md`). Otherwise build what the spec says. A check for each scenario where possible, then the fast loop in `everyday.md`. If trying it on beta changes his mind, change the spec and the entry in the same push. If he drops it, take both out.
