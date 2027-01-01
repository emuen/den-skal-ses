# Review

Reviewed: 2027-01-01 · 20 files · Saving and privacy are sound; three small things in the new sheet and the stars must be closed first
Commit: 27da7f40c693538b5974515f19ca980e4e58d53e
Reviewed: 2027-01-01 · 5 files · Follow-up: all five findings are solved, and nothing new is broken
Commit: d07c2d22c8f680b68718bde24468feaf6f0edef5

## Findings

### 1. A short pull can close the sheet
- Severity: bug
- Where: app.js, `pullable`
- What: The speed is kept from the last movement and never falls while the finger is still. Pull a sheet 50 pixels down quickly, hold it still for a second and let go: it closes, though the spec says a short pull lets it fall back. Seen in the browser. The check in tests/browser.js does not catch it, because its `pull` waits and then sends an extra movement to the same place, which sets the speed to zero. Fix: count the speed as zero when the last movement is more than about 100 ms before the finger lets go, and let the check pull quickly, hold still and release.
- Outcome: fixed. The speed no longer counts once the finger has been still for 100 ms. The check pulls quickly, holds still and lets go.

### 2. "Fortryd" is out of reach when a sheet is opened after "Fjern"
- Severity: risk
- Where: app.js, `sheet` and `toast`
- What: A message already on the screen stays behind a sheet that is opened afterwards. Tap "Fjern", then tap a title within seven seconds: "Fortryd" lies under the sheet and can't be tapped, and the title is removed for everybody, with its answers, when the time runs out. Seen in the browser. The other sheets had this before, but now most of every card opens one, so it is much easier to hit. Fix: move the message into the sheet when it opens, as `toast` already does for new messages, and add a check.
- Outcome: fixed. A message already on the screen moves into the sheet that opens. Checked in the demo with a sheet on top of "Fortryd".

### 3. A second recommender is asked as if they had said nothing
- Severity: risk
- Where: app.js, `card` and `answers`
- What: When two people add the same title at once, the second counts as recommending it. Their card says "Du og Mor anbefaler den", but below it asks "Set den?" and offers "Vil se den" with nothing marked. One tap on "Vil se den" replaces their recommendation, and nothing in the app can give it back. Seen in the browser. The same goes for anybody whose "Anbefaler" from before the stars is still stored; the owner has accepted losing those, but the two-at-once case stays. Fix: offer no answers to somebody whose own answer is a recommendation, as for whoever added the title, and add a check.
- Outcome: fixed, a little differently than suggested. "Vil se den" is not offered to somebody who recommends it too, so a stray tap can't take it away. They can still give stars ("Giv stjerner"): they have seen it, and the owner wants everybody but the one who added it to be able to. Checked.

### 4. Two comments stacked over the wrong function
- Severity: craft
- Where: logic.js, above `servicesOf`
- What: The comment "What TMDB knows about one title..." describes `fromDetails`, but stands above `servicesOf` together with that function's own comment, so a reader is told the wrong thing first.
- Suggestion: Move the first comment down to just above `fromDetails`.
- Size: small
- Outcome: fixed. The comment stands above `fromDetails`.

### 5. Very long lines in the new code
- Severity: craft
- Where: app.js, `titleSheet`, `answers` and `whoIsIn`; tests/browser.js, `pull` and the steps around it
- What: Several lines hold four or five steps or nested conditions each. The last line of `titleSheet` mixes what is shown when the facts arrive with what is shown when they don't, so it is easy to change one and break the other.
- Suggestion: Split `titleSheet` into an early "couldn't be fetched" branch and the normal one, and give each step its own line in the others.
- Size: small
- Outcome: fixed. `titleSheet` has a branch of its own for when the facts can't be fetched, and the others have a line for each step.
