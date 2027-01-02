# Maintenance backlog

Craft findings: the code works, but is harder to maintain than it should be. How to work on them: harness/guide/maintenance.md.

## Open

### M-001 Very dense lines in the screen code and its test (on beta)
- Where: app.js (`refresh`, `remove`, `card`, `newsNote`, `draw`, `addSheet`, `people`); tests/browser.js
- What: 14 lines in app.js are over 200 characters, and several do three or four things, such as `refresh`, which fetches, compares, stores and draws on one line. Findings 2 and 5 sit in exactly such lines, where they are easy to miss.
- Suggestion: One step per line in `refresh`, `change` and `remove` when they are fixed for the findings above, and move the empty-list text and the filter bar out of `draw` into small functions.
- Size: small
- From: go-live first-family-list

### M-002 The same facts are fetched again when a title is opened
- Where: components/card.js, `streamsOn`, and screens/title.js, `openTitle`
- What: Each card now fetches everything about its title just to show one service, and throws the rest away. Opening the title fetches exactly the same again, so the person waits at "Henter mere …" for something the phone had a moment ago.
- Suggestion: Keep the answer from `about` by title in one small function used by both, and forget it when it fails.
- Size: small
- From: go-live hats-and-sharing

### M-003 Very long lines in the relay's new page (on beta)
- Where: relay/worker.js, `shared`, `linkPage` and `siteCard`
- What: The last line of `shared` chooses between two kinds of card, describes one of them in full and builds the page, all at once. The title's card has its own function, the site's has not. The file is put into Cloudflare by hand, so it should be easy to read.
- Suggestion: Move the site's card to a function beside `titleCard`, and give each step in `shared` its own line.
- Size: small
- From: go-live hats-and-sharing

## Done
