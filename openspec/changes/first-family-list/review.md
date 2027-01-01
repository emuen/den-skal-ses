# Review

Reviewed: 2027-01-01 · 36 files · Not ready: solid and well protected in normal use, but answers can be lost when the network fails, on quick taps and on undo, and the demo changes the real list
Commit: 88b2f2785f5e3435e850b60e4c93a937147bbb64

## Findings

### 1. "Fortryd" after "Fjern" can lose other people's answers
- Severity: bug
- Where: app.js, `remove`
- What: The title is put back from the copy on the remover's screen, which can be a minute old. Anything the others answered since is gone for good. Tried: Ida recommended a film after Far's phone had loaded, Far tapped Fjern and Fortryd, and Ida's answer was gone. If the network fails during Fortryd, the message disappears, there is no new Fortryd, and the title is lost with everybody's answers. This breaks the project's most important rule and the spec "Taking off and hiding". Fetch the title fresh just before removing it, and keep offering Fortryd until it has been saved.
- Outcome: fixed: a title is not removed until "Fortryd" has run out, so there is nothing to put back. Tested with an answer given in between

### 2. An answer that wasn't saved stays on the screen when there is no connection
- Severity: bug
- Where: app.js, `change` and `refresh`; tests/browser.js, "No connection"
- What: Tried: with no network, a tap on "Anbefaler" stays filled in and the card says "Du og Mor anbefaler den", under a note saying you see the list as it last was. After a reload the answer is gone. The same code leaves a title looking removed or added when it wasn't. The spec says it must be taken back on the screen. When a save fails and the list can't be fetched either, the screen must go back to what was last known to be stored. The browser test says it checks this, but only looks at the note and then reloads, so it passes anyway: it must check the button before the reload.
- Outcome: fixed: new sync.js shows the stored list plus changes still being saved, so a failed one disappears by itself. Tests check the button before the reload

### 3. The demo changes the real list on the same phone
- Severity: bug
- Where: app.js, `memory`, `setHidden`, `become` and the "OK" in `newsNote`
- What: The demo remembers hidden titles and the chosen name in the same place as the real family. Tried: hiding Druk in the demo also hid it in the real list, without a word, and choosing another name in the demo made the app ask "Hvem er du?" again in the real one. The hidden title was also still hidden when the demo was loaded again. Breaks the spec "The demo touches nothing". The demo should remember nothing, and a test should show it.
- Outcome: fixed: the demo remembers nothing. Tested on the same phone as the real list

### 4. Two quick taps can store the first answer instead of the last
- Severity: bug
- Where: app.js, `change`; store.js, `call` (the retry)
- What: Each tap is sent at once, without waiting for the one before. If the database asks the first to try again, it lands after the second. Tried with one such retry: "Anbefaler" and then "Ikke god" ended stored as "Anbefaler", the opposite of what the person meant. One phone should send its saves one at a time, in order. The quick taps test never has a retry, so it can't catch this.
- Outcome: fixed: saves go one at a time, in order (sync.js). Tested with a forced retry

### 5. A slow fetch can put an old list on the screen after a newer one
- Severity: risk
- Where: app.js, `refresh`
- What: If the regular fetch started before a tap and comes back after the answer was saved, the old list replaces the new one. Tried: the answer was stored, but the button went back to unpressed and stayed so until the next fetch, up to a minute later. Tapping again meanwhile looks like it is needed. Only the newest fetch should be allowed to draw, and a fetch begun before a save should be thrown away.
- Outcome: fixed: a fetch begun before a change or a newer fetch is thrown away (sync.js). Tested

### 6. The family link opened where the demo is open still shows the demo
- Severity: tidy
- Where: app.js, `isDemo` and the `hashchange` listener
- What: Tried: changing the address from the demo to the family's link in the same tab keeps the made-up family, though the address is the real one, so somebody may answer there and nothing is saved. Load the page again when the address moves between demo and family.
- Outcome: fixed: moving between the demo and the family link loads the page again. Tested

### 7. The spec promises something about the family code that isn't so
- Severity: tidy
- Where: openspec/changes/first-family-list/specs/search/spec.md, "The TMDB key stays hidden"
- What: It says the code is never in any address the app asks. Every call to Firestore has it in the address, and must. Only the calls to the relay keep it out. The browser test quietly leaves the storage calls out. Say "any address the app asks the relay or others than the database".
- Outcome: fixed: the spec now excepts the database's own address

### 8. Very dense lines in the screen code and its test
- Severity: craft
- Where: app.js (`refresh`, `remove`, `card`, `newsNote`, `draw`, `addSheet`, `people`); tests/browser.js
- What: 14 lines in app.js are over 200 characters, and several do three or four things, such as `refresh`, which fetches, compares, stores and draws on one line. Findings 2 and 5 sit in exactly such lines, where they are easy to miss.
- Suggestion: One step per line in `refresh`, `change` and `remove` when they are fixed for the findings above, and move the empty-list text and the filter bar out of `draw` into small functions.
- Size: small
- Outcome: open
