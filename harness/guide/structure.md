# How code is split

A file should be easy to open and understand without knowing the rest. What decides where something goes is **what it is**, never how long it is: there is no limit on size. Don't cut a file in two to make it shorter, and don't keep two things together because they are short.

The project's own layers stand in `harness.json` under `structure`, lowest first, and `CLAUDE.md` says what is in them. `node harness/run.js check structure` keeps the first five rules.

## The pattern
1. **One screen, one file.** A screen is something the user would call a place of its own.
2. **What two files need is a file of its own,** further down. A piece only one screen needs stays beside that screen, where it is easiest to read. Never copy a piece to avoid moving it.
3. **Use goes one way: down.** Screens use components, components use the rules. A component never knows which screen it is on: it gets what to show and what a tap does from whoever uses it. Screens don't use each other; the start file ties them together.
4. **Only storage talks to the outside.** Nothing above it fetches or saves by itself.
5. **The code has the same names as the design system.** Every component there has a file, and every component file is described there.

## What takes judgement
The reviewer looks at these. None of them is a mistake in itself:
- A screen with more than about five pieces of its own. Is one of them really a component? If not, it is fine.
- Two pieces that do nearly the same under different names.
- A file that does more than one thing. Length is only a hint to look.

## Written out
A formatter writes the code out, one step per line, and a check keeps it so. Nobody discusses spacing or line breaks. Use whole words as names, and say why in a comment where the code can't.
