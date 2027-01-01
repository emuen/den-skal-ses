## Why

You could recommend a film, but had to go somewhere else to find out anything about it.

## What Changes

- A tap on a title opens a sheet with trailer, picture, length, genres, the whole description, Danish streaming services, director and actors, from TMDB. Works for titles already on the list. TMDB's own score is left out on purpose: it would compete with the family's verdict. (list, search)
- The description no longer unfolds on the card; the sheet has all of it. (list)
- Every sheet now comes up from the bottom and closes with ✕, a pull down or a tap outside, as the owner knows it from Delay Booth. (look)
- The relay answers a third question, `/title`. The owner has to put `relay/worker.js` into Cloudflare before go-live; until then the sheet says the rest can't be fetched.
