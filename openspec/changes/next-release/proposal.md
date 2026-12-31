## Why
The family wants one place to recommend films and series to each other.

## What Changes
- A shared list: find a film or series, add it, and everyone in the family can say "Anbefaler" or "Ikke god". Adding counts as recommending. Tapping the same thumb again takes the vote back.
- Each title shows a short description, who added it, who likes it and who doesn't, and a link to JustWatch's Danish search for it, to see where it streams. JustWatch has no open address book, so it is a search, not the exact page.
- Titles are found in TMDB, which is free for private use, with Danish text where it exists and English where not.
- No accounts: the family shares a secret link, and each person picks a name once per phone.
- Only the person who added a title is offered "Fjern", and it can be undone.
- Filter on films or series; order by newest or most recommended.
- A demo with a made-up family at #demo.
- Connected to the family database (Firebase project den-skal-ses, stored in Europe, free plan). Its rules were published on 31 December 2026.
- The TMDB key is hidden: searches go through a small relay on Cloudflare's free plan, which holds the key and only answers the family. The owner didn't want the key in browsers, as he has promised TMDB non-commercial use.
- Closed for strangers: the family exists, and nobody can start another one in this database. Without the family link the app only offers the demo.
- Search finds titles from half-typed words with æ, ø, å and accents. TMDB only guesses at plain letters, so such a search is asked both ways.
- Phones get a new version at once instead of keeping, or mixing in, old files for ten minutes.
- The harness's design part is switched on: a designer agent and rules for a design system. A component or colour is reused until there is a reason for a new one. The system itself is written once the owner has chosen a direction.
