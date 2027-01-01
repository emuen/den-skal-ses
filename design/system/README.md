# Den skal ses: the design agreement

A family's film list in three colours: white, black felt and strong orange, with heavy poster letters and hats instead of stars. Made for a phone in one hand on the sofa. Light only.

## Principles
- **The verdict is read first.** Colour says it, the words confirm it. Nothing else on a card may compete with it.
- **One recommendation is enough.** Most titles have one recommendation and nothing else, because nobody else has seen them yet. That is a finished, full-strength state. Never show it as waiting, faded, empty or incomplete.
- **Somebody close to you likes it.** So the app never says "skip it", also when opinions are split.
- **Reactions come from people.** Hats always stand with the name of who gave them, never as an average.
- **Everything you need is on the card.** Hardly anybody finds the page about a title by themselves. Recommending, hats, "Vil se den", split opinions, length and where to see it are never hidden there.
- **Earn the right to be different.** A component or colour is reused until there is a reason not to. All sheets, all buttons and all titles behave the same.

## Colours
Two lists, in `tokens.json`: the palette (one value per colour) and the roles (what a colour is for).
- **Orange** is what the family recommends, and the app's own colour: the top of the page and the main button.
- **Felt**, a green-black, is text, lines and hats, and the ground for those who didn't care for a title. Split opinions are told by splitting the field in two, not by a colour that means good or bad.
- There is no red or green: people read them as bad and good. Every other colour comes from the posters. Always strong, never muted.
- Colour never stands alone: the words always say the same.
- On orange, text is felt, never white: white is only for the band of a hat and the number in it.

## The hat
One soft felt hat, a nod to the old Danish film programme Bogart. Our own drawing, and the same for everybody: no hat or colour per person, no characters. One to five hats say how good a title is. In a verdict each person has one hat with their number in the crown; in the answers there are five to tap.

## Type
- **Archivo Black** for what is said loudly: the app's name, verdicts, strips, film titles, the question to you, sheet titles and the main button. Never for running text.
- **Archivo** for everything else. Nothing under 14 px, except the credit line.

## Shape and space
- Cards, strips, fields and answers have square corners and a 3 px felt line. What floats or chooses is round: the main button, your name, filters and people. A sheet has round top corners.
- Flat colour: no gradients. Only the button that floats has a shadow.
- 16 px from the edge, 12 for cards, 18 between cards, 14 inside a card. Everything you tap is at least 44 px high, answers 52.

## Motion
A new strip is stuck on, once, in under a quarter of a second. A sheet comes up from the bottom in 0.3 seconds and goes down in 0.22. Nothing else moves. Nothing moves for people who have asked for less motion.

## Voice
Danish, short, as you would say it at home: "Far anbefaler den", "Ida og Oscar vil se den!", "Delte meninger". You are "du", and always named first.

## Components
| Name | What it is |
|---|---|
| [Card](components/Card/README.md) | One title on the list |
| [Verdict](components/Verdict/README.md) | The coloured top of a card |
| [Strip](components/Strip/README.md) | Who wants to see it, stuck on the card |
| [Answers](components/Answers/README.md) | Hats when you have seen it, "Vil se den" when you haven't |
| [Button](components/Button/README.md) | Main button, ordinary button, quiet button |
| [Sheet](components/Sheet/README.md) | Everything that opens on top |
