## Why

First feedback from the family, 1 January 2027: well received. The owner wants hats instead of stars, a nod to the old Danish film programme Bogart.

The family recommends films in a Messenger thread. The app keeps track of them, but nobody is told when something new is added, and answering is further away than in the thread. So Messenger is the doorbell and the app is the memory.

## What Changes

- New colours for the verdict, because red read as bad and green as good: recommended is green, split opinions are ink (neither good nor bad), and there is no red. (verdict, look)
- A third verdict, which the family expected: "Stor opbakning", in gold, when at least three stand behind a title (they recommend it or give four or five hats) and nobody gives one or two. (verdict)
- The link "Hvor kan den ses?" is gone from the card. The page about the title has it already, with the services and the link to JustWatch. In its place stands the first service that streams the title, "Streames på Netflix m.fl.", fetched when the card comes near the screen. (list)
- The strip "vil se den!" and the pressed "Vil se den" are dusty blue (#a3bfce), chosen by the owner among five blues: the wooden colour looked like a faded version of the gold. (look)
- Contrast is measured by the unit tests (WCAG AA), and the focus ring can be seen on dark areas too. (look)
- One to five felt hats take the place of the stars, on the card and in the answers. The same hat for everybody. What is stored, the order and the rules in Firebase stay as they are, so nobody loses an answer. (verdict, list)
- "Fortæl familien" on the titles you recommend yourself, where others have their answers. It opens the phone's share menu with a link to that title. The owner wants it always in sight: core functions must not be hidden.
- The link becomes a card in Messenger, decided by the owner: the poster, the title, where it streams and the genres (up to two), as "Klaus på Netflix · Animation, Familie". All of it stands in the card's title, because Messenger shows no description (seen on the owner's Android phone). Nothing that changes with the family's answers, because a card already sent is never updated.
- Only the link is sent, no text beside it. Text was tried on beta and turned down by the owner: Messenger then shows text, link and card, which is messy. The price is that a share can arrive as a bare link if Messenger sends it before the card is ready; sending it again helps.
- A link to the site itself also becomes a card: a printed poster with the app's name and the hats, called "Familien Rasmussen anbefaler film", asked for by the owner. He chose to have the surname there, which makes it public. The icon in the tab and on the home screen is the gold hat on green. "Inviter med link" sends only the link, like "Fortæl familien".
- The invitation goes through the relay as well. Messenger on the owner's phone made no card of a link straight to the app, though Meta's own preview tool did.
- The link opens the app at that title, also when it was hidden or filtered away. If it has been taken off the list, the app says so.
- The card is made by the relay, which was put into Cloudflare on 1 January 2027, before this went live. The family's code is in the path of the link, because some phones cut off what comes after ? or #. Strangers get no card.
- The poster is used as it is. The owner said no to an outside service that would have put it on a wide background; Messenger on his phone shows it whole.

## Tried on beta and turned down by the owner, 1 January 2027

- Green for recommended and mustard for split.
- A whole new look: white, black and orange, big posters, numbered hats, a split field for "Delte meninger", length and streaming on the card. "Et vildt spor." He went back to the look that is live.
- Hats from whoever recommends went with it; it also needed a new rule in Firebase.

## Still open from the feedback

Recommending and five hats are hard to tell apart; whoever recommends can't say how good it is; nobody finds the page about a film by themselves. Wait for the owner before doing anything about these.

## Gold, chosen by the owner

The gold is #f0b41c. A lighter one (#f4e185) was tried and was too quiet against the paper. Of six ways to make "Stor opbakning" stand out (round 9 on the mood board) he chose the simplest: the same card, only with the darker gold.
