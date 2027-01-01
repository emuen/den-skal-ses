# Review

Reviewed: 2027-01-01 · 23 files · Nearly ready: answers, privacy and the relay are sound; one rare fault when a shared link opens in a tab already in use, and one contradiction in the spec, must be closed first
Commit: 64a325e5aa31e8c98e5a66b1d34ba476047a2918
Reviewed: 2027-01-01 · 4 files · Follow-up, ready: findings 1 and 2 are solved and nothing new to fix was found; 3 and 4 never block and stay open for the backlog
Commit: 98ef4d5b59c18c99c697d3ff167b8c937cf131af

## Findings

### 1. A shared link opened where the list is already open starts the app over in the middle of things
- Severity: risk
- Where: app.js, the `hashchange` listener and `enter`
- What: When the address of an open list changes to a title in the same family, the app starts over instead of just going to the title. That is new in this release, and it forgets what was under way. Tried in the browser against a made-up database: (a) "Fjern" and then such a link within seven seconds: the title is never removed, though the message says it is, and "Fortryd" gives an error in the code. (b) A link while an answer was still being saved: the answer was stored, but the screen showed it as not given, and by the code stays so until the next fetch, up to a minute later. Tapping again meanwhile looks needed. (c) With a sheet open, the title is found behind the sheet. Nobody's answer is lost, and it is rare, because a tap in Messenger normally loads the whole page. Fix: when the code is the same, don't call `open()`. Set `s.goTo` and clear the filter, close an open sheet, take the title out of the address and draw. Let `enter` finish a pending removal first when the family really changes. Add a check with a removal and a slow save under way.
- Outcome: fixed. With the list open, a link only moves to the title; saves and "Fortryd" go on, and a sheet closes. Entering another list finishes a pending removal first. Checked in the browser with a slow save, a removal and an open sheet.

### 2. The spec asks for both green and gold for the same title
- Severity: tidy
- Where: openspec/changes/hats-and-sharing/specs/verdict/spec.md, "One recommendation is enough" and "A lot of support"
- What: The first says that every title nobody has given fewer than three hats SHALL be green with the recommender's name. The second says that some of those titles SHALL be gold and say "Stor opbakning". The app does what the owner chose, but the next one to read the first rule could "correct" the gold away. Fix: add "unless it has a lot of support" to the first.
- Outcome: fixed. The first requirement now names gold for a lot of support.

### 3. The same facts are fetched again when a title is opened
- Severity: craft
- Where: app.js, `streamsOn` and `titleSheet`
- What: Each card now fetches everything about its title just to show one service, and throws the rest away. Opening the title fetches exactly the same again, so the person waits at "Henter mere …" for something the phone had a moment ago.
- Suggestion: Keep the answer from `about` by title in one small function used by both, and forget it when it fails.
- Size: small
- Outcome: backlog M-002

### 4. Very long lines in the relay's new page
- Severity: craft
- Where: relay/worker.js, `shared`, `linkPage` and `siteCard`
- What: The last line of `shared` chooses between two kinds of card, describes one of them in full and builds the page, all at once. The title's card has its own function, the site's has not. The file is put into Cloudflare by hand, so it should be easy to read.
- Suggestion: Move the site's card to a function beside `titleCard`, and give each step in `shared` its own line.
- Size: small
- Outcome: backlog M-003
