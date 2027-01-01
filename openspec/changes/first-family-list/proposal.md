## Why
The family wants one place to recommend films and series to each other.

## What Changes
- A shared list: find a film or series, add it, and everyone in the family can answer "Vil se den", "Anbefaler" or "Ikke god", one answer each. Adding counts as recommending and can't be taken back: they put it on the list themselves. Others can tap their answer again to take it back.
- Each title shows a short description, who recommends it and who doesn't, and a link to JustWatch's Danish search for it, to see where it streams. JustWatch has no open address book, so it is a search, not the exact page.
- Titles are found in TMDB, which is free for private use, with Danish text where it exists and English where not.
- No accounts: the family shares a secret link, and each person picks a name once per phone.
- Only the person who added a title can take it off the list, for everybody, and undo it. Everybody else can hide it on their own phone ("Skjul"), so many recommendations from one person bother nobody and nobody can delete another's. There is no login, so this is a rule in the app, not in the database.
- Filter on films or series; order by newest or most recommended.
- A demo with a made-up family at #demo.
- Connected to the family database (Firebase project den-skal-ses, stored in Europe, free plan). Its rules were last published on 1 January 2027.
- The TMDB key is hidden: searches go through a small relay on Cloudflare's free plan, which holds the key and only answers the family. The owner didn't want the key in browsers, as he has promised TMDB non-commercial use.
- Closed for strangers: the family exists, and nobody can start another one in this database. Without the family link the app only offers the demo.
- Search finds titles from half-typed words with æ, ø, å and accents. TMDB only guesses at plain letters, so such a search is asked both ways.
- Phones get a new version at once instead of keeping, or mixing in, old files for ten minutes.
- The harness's design part is switched on: a designer agent and rules for a design system. A component or colour is reused until there is a reason for a new one.
- "Vil se den": a quick answer to the one who recommended, long before anybody has seen it. It never changes the verdict, goes away when you say what you think, and the recommender is told once at the top of the list.
- The verdict in words and colour: red with names when everybody who has seen it recommends it, green "Delte meninger" when somebody disagrees. One recommendation is full strength, because usually only one has seen it. The app never says to skip a title: somebody close recommended it.
- A new look with its own design system in design/system/: printed cinema posters, slab type, flat ink on paper.
- The link to JustWatch says what it answers: "Hvor kan den ses?".
- After the review: fetching and saving moved into sync.js, so quick taps, lost connections and undoing can't lose or misplace an answer, and the demo no longer touches the real list on the same phone.
