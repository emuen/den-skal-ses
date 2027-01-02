## Why
The family uses the app now, so beta has to be a safe place to try things.

## What Changes
- Upkeep: the app's code is split into screens, components and the layers under them, instead of one big file. Nothing looks or behaves differently. The owner asked for it: he found one file with every screen hard for a person to read, and wants a pattern to be checked rather than a limit on size. The pattern is in `harness/guide/structure.md`.
- Upkeep: two new checks: Structure (the code follows the pattern) and Format (it is written out, one step per line). `relay/worker.js` is only written out, so it doesn't have to be put into Cloudflare again for this.
- Upkeep: way of working (owner asked, 2 January 2027): new things are tried in the lab first, quick and without a spec. Features and rules need their spec and his yes before they reach beta, tweaks only his yes. Harness 2.0.0.
- Fix: a link shared from the lab leads to the test family, like one from beta. It would have said that it doesn't fit any family.

### From before the lab
These reached beta before lines had to say what they are. They still need their rules at go-live.

- Beta has a database of its own, the Firebase project den-skal-ses-beta (free plan, stored in Europe, the same rules), with a made-up family. Only the real site's exact address uses the family's list; anything else gets the test database, so a mistake ends there.
- The relay searches for families in either database, but a link made on beta only fits the test family, and a real one only the real family.
- The code of the real family no longer works on beta: it says that the link doesn't fit any family.
