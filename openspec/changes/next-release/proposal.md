## Why

You could recommend a film, but had to go somewhere else to find out anything about it.

## What Changes

- A tap on a title opens a sheet with picture, length, genres, the whole description, Danish streaming services, director and actors, from TMDB. Works for titles already on the list. TMDB's own score is left out on purpose: it would compete with the family's verdict. No trailer: the owner finds they are often just spoilers. (list, search)
- The description no longer unfolds on the card; the sheet has all of it. (list)
- Every sheet now comes up from the bottom and closes with ✕, a pull down or a tap outside, as the owner knows it from Delay Booth. (look)
- The relay answers a third question, `/title`. The owner has to put `relay/worker.js` into Cloudflare before go-live; until then the sheet says the rest can't be fetched.
- "Anbefaler" and "Ikke god" are replaced by one to five stars. Whoever adds a title recommends it and gives no stars; the others give stars when they have seen it, or say "Vil se den" when they haven't. "Vil se den" is not offered to somebody who has given stars. (verdict)
- The card shows each person's stars by name, no average. Green "Delte meninger" now means that somebody gave one or two stars. "Alle anbefaler den" is gone, as only whoever adds a title recommends it. "Mest anbefalet" sorts by stars. (verdict, list)
- Earlier answers are kept: "Anbefaler" still counts as recommending, "Ikke god" is shown in words until the person gives stars. (verdict)
- `firestore.rules` accepts stars, stored as 11 to 15, which the version in production doesn't notice. The owner has to publish the rules in Firebase before stars can be saved, on beta too.
- The filter bar fits a 320 pixel phone; the check for it could not fail and now can. (look)
