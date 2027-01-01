## Why

You could recommend a film, but had to go somewhere else to find out anything about it.

## What Changes

- A tap on a title opens a sheet with picture, length, genres, the whole description, Danish streaming services, director and actors, from TMDB. Works for titles already on the list. TMDB's own score is left out on purpose: it would compete with the family's verdict. No trailer: the owner finds they are often just spoilers. (list, search)
- The description no longer unfolds on the card; the sheet has all of it. (list)
- Every sheet now comes up from the bottom and closes with ✕, a pull down or a tap outside, as the owner knows it from Delay Booth. (look)
- The relay answers a third question, `/title`. Put into Cloudflare on 1 January 2027 and seen working on beta.
- "Anbefaler" and "Ikke god" are replaced by one to five stars. Whoever adds a title recommends it and gives no stars; the others give stars when they have seen it, or say "Vil se den" when they haven't. "Vil se den" is not offered to somebody who has given stars. (verdict)
- The card shows each person's stars by name, no average. Green "Delte meninger" now means that somebody gave one or two stars. "Alle anbefaler den" is gone, as only whoever adds a title recommends it. "Mest anbefalet" sorts by stars. (verdict, list)
- "Ikke god" from before the stars is dropped: the owner wants it simple, and there is hardly any data yet. `firestore.rules` still accepts a stored -1, because a title that holds one could otherwise never be answered again. (verdict)
- `firestore.rules` accepts stars, stored as 11 to 15, which the version in production doesn't notice. Published in Firebase on 1 January 2027.
- The filter bar fits a 320 pixel phone; the check for it could not fail and now can. (look)
