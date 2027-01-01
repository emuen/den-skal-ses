# Review

Reviewed: 2027-01-01 · 36 files · Not ready: solid and well protected in normal use, but answers can be lost when the network fails, on quick taps and on undo, and the demo changes the real list
Commit: 88b2f2785f5e3435e850b60e4c93a937147bbb64

Reviewed: 2027-01-01 · 12 files · Not ready: the seven fixes work, but they bring three new bugs, two of which can lose somebody's answers
Commit: a286c27c64f9a2f59d530659f3567e1d5fe52c80

Reviewed: 2027-01-01 · 4 files · Not ready: the cases tried in the last round are fixed, but three close relatives remain, two of which can lose somebody's answers
Commit: 7a009d0d201b859d4ef27b7ef9ad147885cbe4a3

Reviewed: 2027-01-01 · 4 files · Nearly ready: findings 12, 13 and 14 are solved and no new fault was found in the app, but the normal way a title is removed is no longer tested
Commit: d5785ceeae3b5f22d23f124ae2656aef67093208

Reviewed: 2027-01-01 · 1 files · Ready: finding 15 is solved, the new test fails when "Fjern" stops removing, and nothing new was found
Commit: 49720b88692eeaec46842680c74fd0ff75489427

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
- Outcome: backlog M-001

### 9. An answer waiting to be saved goes to the wrong person if the name is changed
- Severity: bug
- Where: app.js, `answer` and `answering` (`s.me` and `s.store` are read when the save is sent, not when you tap)
- What: Saves now wait in line, and each one looks up who you are only when its turn comes. Tried on a slow connection: Mor answered two films and then chose "Ida" under "Hvem er du?". Her second answer, "Ikke god", was stored as Ida's and replaced Ida's own "Anbefaler", and Mor's was never stored. This breaks the project's most important rule, and is new with the fix of finding 4. Settle the person and the store at the tap, before the save is put in line, and test a change of name with a save waiting.
- Outcome: fixed: who tapped and which list it is for are settled at the tap, in one place for every save. Tested with a slow connection and a change of person

### 10. An old note about "Fjern" can remove a title that was added again
- Severity: bug
- Where: app.js, `finishFromLastTime`
- What: The phone notes which title is being taken off, and clears the note when the database has replied. If the app is closed after the title is removed but before the reply, the note stays, and opening the app doesn't clear it when the title is no longer there. Tried: the same person added the film again later, two others answered, and the next time her app opened, the film and all the answers were removed without anybody asking. Leaving the app is exactly what sends the removal, so this can happen on a phone. Clear the note on opening when it is for this family and the title is not on the list, and test it.
- Outcome: fixed: the note is dropped when the title is not on the list, and when it is added again. Tested both ways

### 11. The note about "Fjern" is cleared too early
- Severity: bug
- Where: app.js, `takeOff`
- What: When a removal is done, the note is cleared even if it is by then about another title. Tried: "Fjern" on two titles in a row, then loading the page again before "Fortryd" ran out on the second. The second was never removed and came back on the list, though the app had said it was removed for everybody. The spec "Taking off and hiding" promises it is removed at the latest when the app opens again. The note is also cleared when the removal failed (read in the code, not tried): if the connection drops as the app is left, the title comes back and the message about it has gone before anybody sees it. Clear the note only when it is still about that title and the removal was saved, or the person has been shown that it failed. Test two removals in a row.
- Outcome: fixed: one note for each title, each dropped only by its own removal. Tested with two in a row and a reload

### 12. An old note about "Fjern" can remove a title somebody else has added since
- Severity: bug
- Where: app.js, `finishFromLastTime`
- What: The note is dropped when the title is missing on opening, or when it is added again on the same phone. It is not dropped when the title is added again from another phone. Tried: Mor's removal reached the database, but her app closed before the reply, so the note stayed. Far then added the same film on his phone. When Mor's app opened, his film and his recommendation were removed without anybody asking. Until this fix, the app checked that the title was the person's own before finishing a removal; that check is gone, so this case is new. It breaks the project's most important rule. Putting the check back is not enough, as the same person can add it again from another phone: let the note also hold when the title was added (`at`), and remove it only if that still matches. Test it with two phones.
- Outcome: fixed by taking the notes away altogether: nothing is removed later. Shutting the app right after "Fjern" leaves the title. Tested

### 13. Adding a title can still give an answer in the wrong person's name
- Severity: bug
- Where: app.js, `addSheet`, the "Tilføj" button in `hit`
- What: "Tilføj" looks up who you are twice after waiting: when the description has been fetched, and when the title turns out to be on the list already and the tap becomes a recommendation. Tried on a slow connection: Mor tapped "Tilføj" on a film Far had just added, closed the window and chose "Ida" under "Hvem er du?". Ida's "Ikke god" was replaced with "Anbefaler", and Mor's recommendation was never stored. If the description is slow, the title could likewise be added in the wrong name (read in the code, not tried). It is the same fault as finding 9, left in this one place. Settle the person and the list at the tap, before the first wait, and use them for both saves. Test a change of person while adding.
- Outcome: fixed: person, store and list are taken once at the tap and used for everything it leads to. Tested with two phones and a change of person

### 14. A removal that fails after the app is left is forgotten without a word
- Severity: bug
- Where: app.js, `takeOff`
- What: The second half of finding 11 is not fixed. The note is dropped also when the removal failed, because the message has been shown, but leaving the app is what sends the removal, so nobody is looking. Tried: "Fjern", then the app put in the background with no connection, and opened again later with one. The film was back on the list with no message, though the app had said it was removed for everybody. The spec "Undoing loses nothing" promises it is removed at the latest when that phone opens the app again. Keep the note when the removal fails while the app is hidden (`document.hidden`), so it is tried again on opening, and test it. Do this together with finding 12, as notes then live longer.
- Outcome: fixed: no note is needed; the title comes back, and the message waits until the phone is looked at. Tested

### 15. No test notices if "Fjern" stops removing anything
- Severity: tidy
- Where: tests/browser.js, the part about "Fjern" after "Adding belongs to whoever tapped"
- What: The app does this right today, but the test of two removals in a row (finding 11) was deleted together with the notes, and the only removal still tested is the one that happens when the phone is put away. Tried in a copy: with the waiting time never ending in a removal, and with the first of two removals forgotten, the browser check still passed. Either fault would mean that the app says "er fjernet for alle" while the title stays for everybody. Test that a title is gone from the database when "Fortryd" has run out with the app open, and that two titles removed right after each other are both gone.
- Outcome: fixed: a browser test takes off two titles in a row with the app open. Tried against both faults in a copy of the code: it fails on each
