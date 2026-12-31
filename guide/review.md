# What the reviewer must know about this project

Read by the `golive-reviewer` agent before its general checks. Keep it short.

**The most important rule:** nobody's recommendation or vote may be lost because somebody else tapped, or because the network failed.

**Check first:**
1. `store.js` and `firestore.rules`: does every save name only the one thing it changes? What if two phones save at the same instant, or the title was just removed?
2. `app.js`, `change` and `refresh`: does the screen always end with what is really stored, also after quick taps and errors?
3. Privacy: the repo is public. No family link, real names or TMDB key in it. Nobody without the link may read a family, list families or search through the relay, and the key must never leave `relay/worker.js`.

**Known traps:** titles without Danish description, poster or year; TMDB does not match half-typed words with æ, ø, å; original titles in other alphabets (JustWatch search); Firestore answers "refused" where one expects "missing" or "exists", because the rules are read first; localStorage is shared between beta and production; an iPhone shortcut has its own storage, so the code must stay in the address.
