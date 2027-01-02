# Den skal ses: the design agreement

A family's film list that looks like a printed cinema poster: heavy wood-type letters, flat areas of ink, warm paper. Made for a phone in one hand on the sofa. Light only.

## Principles
- **The verdict is read first.** Colour says it, the words confirm it. Nothing else on a card may compete with it.
- **One recommendation is enough.** Most titles have one recommendation and nothing else, because nobody else has seen them yet. That is a finished, full-strength state. Never show it as waiting, faded, empty or incomplete.
- **Somebody close to you likes it.** So the app never says "skip it", also when opinions are split.
- **Reactions come from people.** Hats always stand with the name of who gave them, never as an average.
- **Earn the right to be different.** A component or colour is reused until there is a reason not to. All sheets, all buttons and all titles behave the same.

## Colours
Two lists, in `tokens.json`: the palette (one value per colour) and the roles (what a colour is for).
- Each strong colour has one job: green is recommended, gold is a lot of support, dusty blue is "vil se den". Split opinions are ink: neither good nor bad. There is no red: people read it as a warning, and the app never warns against a title. Ink is also for text, lines and ordinary buttons.
- Colour never stands alone: the words always say the same.
- Text has at least 4.5:1 against what it stands on (WCAG AA). White never stands on gold or dusty blue, only ink does. The unit tests measure it.
- Green and gold never carry small, thin text: at least 15 px, semi-bold.

## Type
- **Alfa Slab One** for what is said loudly: the app's name, verdicts, strips, film titles, sheet titles and the main button. Never for running text.
- **Libre Franklin** for everything else. Nothing under 14 px, except the credit line.

## Shape and space
- Square corners everywhere. Ink lines are 2 px; the note at the top has 4 px lines, like a poster's rules.
- Flat ink: no gradients. Only things that lie on top have a shadow: the strip and the button that floats.
- 16 px from the edge and between cards, 14 px inside a card. Everything you tap is at least 44 px high, answers 48.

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
| [Hat](components/Hat/README.md) | What somebody who has seen it thought, one to five |
| [Poster](components/Poster/README.md) | The title's poster, or its name in print |
| [People](components/People/README.md) | Who are you? |
| [Message](components/Message/README.md) | A short line at the bottom, with "Fortryd" when it can be undone |

## Outside the app
The invitation to the app shows a wide poster (1200 x 630, so that nothing is cut off) in Messenger: green, the name in paper-coloured slab type, the gold hat beside it, and a paper foot with five hats. The icon, in the tab and on the home screen, is the same gold hat on green. `design/share-card.js` makes both from `design/share-card.html` and `design/icon.html`. A link to a title shows that title's own poster.
