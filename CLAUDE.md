# Den skal ses: project guide

A shared list where one family recommends films and series to each other and those who have seen them give one to five hats. The app is in Danish, used mostly on phones. Plain HTML, CSS and JavaScript on GitHub Pages, nothing to build; the list is stored in Firestore (Firebase's free plan) and titles are found through TMDB. The owner is a product manager, not a coder: explain in plain words, keep replies short.

This file is read in every session, so it holds only what every session needs. **Read the part for the job before you start it:**

| Before you... | Read |
|---|---|
| change anything | `harness/guide/everyday.md` |
| change what it does | the spec for that area, `openspec/specs/<area>/spec.md` |
| change how it looks | `harness/guide/design.md`, then the design system in `design/system/` |
| go live, undo a go-live, make a hotfix | `harness/guide/going-live.md` |
| do maintenance, change or update the harness | `harness/guide/maintenance.md` |
| review code | `guide/review.md` |

Specs say what it must do and why; past decisions are in `openspec/changes/archive/`. In a chat, run `node harness/run.js start` first.

## Links
- Production: https://emuen.github.io/den-skal-ses/
- Beta: https://emuen.github.io/den-skal-ses/beta/
- Demo with a made-up family: add `#demo` to either link

## Rules for this project
Only what is special here; the general rules are in `harness/guide/everyday.md`.
- **Never lose what somebody else said.** Nobody's recommendation or vote may disappear because another person tapped, or because the network failed. Every save names only the one thing it changes (`store.js`), and `firestore.rules` refuses anything wider.
- **One recommendation is a finished state.** Usually only one person has seen a title. Never show that as weak, waiting or incomplete, and never tell anyone to skip something a family member recommended.
- **The family link is the key.** Whoever has the 22-character code can see and vote. Never put a real family's link, names or TMDB key in this repo or in a test: the repo is public. The owner has made one exception: the surname in the title of the site's card (`index.html`). The TMDB key lives only in Cloudflare, as the secret `TMDB_KEY`, typed there by the owner.
- **The database is closed for new families** (31 December 2026). A new one is made by the owner in Firebase, never by opening the rule again.
- **`firestore.rules` is not published by itself.** After a change it goes into both Firebase projects (Firestore Database → Rules): `den-skal-ses-beta` when it is on beta, `den-skal-ses` at go-live. By the owner, or in his Chrome when he asks.
- **The relay is not published by itself either.** `relay/worker.js` runs as the Cloudflare Worker `den-skal-ses` in the owner's account. After a change it has to be put in there (Workers & Pages → den-skal-ses → Edit code → Deploy), by him or in his Chrome when he asks.
- **Beta has a database of its own,** the Firebase project `den-skal-ses-beta`, with a made-up family. Only the real site's exact address uses the family's list (`config.js`). Try things on beta or in the demo, never in the real family.
- **After changing a `.js` or `.css` file, run `node tests/stamp.js --write`,** so phones never mix old and new files. The Stamp check fails otherwise.
- **Text from outside is always text,** never markup: use `h()` in `app.js`.
- The rules check needs Google's emulator. It is skipped in sessions that can't download it and always runs on GitHub: look there before calling a rules change ready.

| File | What it is |
|---|---|
| `logic.js` | votes, order, names, links; no screen, no network |
| `store.js` | saving and loading |
| `sync.js` | keeps the screen in step with what is stored |
| `catalog.js` | search and facts about a title, through the relay |
| `relay/worker.js` | asks TMDB with the key, only for a real family; the page Messenger makes a card of |
| `app.js`, `style.css` | what the family sees |
| `config.js` | which Firebase project and relay; no project means demo only |
