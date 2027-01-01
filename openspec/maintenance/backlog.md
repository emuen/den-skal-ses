# Maintenance backlog

Craft findings: the code works, but is harder to maintain than it should be. How to work on them: harness/guide/maintenance.md.

## Open

### M-001 Very dense lines in the screen code and its test
- Where: app.js (`refresh`, `remove`, `card`, `newsNote`, `draw`, `addSheet`, `people`); tests/browser.js
- What: 14 lines in app.js are over 200 characters, and several do three or four things, such as `refresh`, which fetches, compares, stores and draws on one line. Findings 2 and 5 sit in exactly such lines, where they are easy to miss.
- Suggestion: One step per line in `refresh`, `change` and `remove` when they are fixed for the findings above, and move the empty-list text and the filter bar out of `draw` into small functions.
- Size: small
- From: go-live first-family-list

## Done
