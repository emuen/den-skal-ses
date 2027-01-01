# verdict Specification

## Purpose

TBD - created by archiving change first-family-list. Update Purpose after archive.

## Requirements

### Requirement: One recommendation is enough
A title that somebody recommends and nobody disagrees about SHALL be shown in full strength, in red and with names, however many have answered. It SHALL never look weak, waiting or incomplete.
Checked by: Unit for the words; the look by eye

#### Scenario: Only one has seen it
- **WHEN** Far has added a film and nobody else has answered
- **THEN** the card says "Far anbefaler den" in the same red as "Alle anbefaler den"

### Requirement: Split opinions
When at least one person who has seen a title doesn't find it good, the card SHALL be green, say "Delte meninger" and name who thinks what. The app SHALL never advise against a title, because somebody in the family recommended it.
Checked by: Unit, Browser

#### Scenario: One disagrees
- **WHEN** Mor recommends a film and Ida answers "Ikke god"
- **THEN** the card says "Delte meninger" and "Mor anbefaler den. Ikke noget for Ida."

### Requirement: One answer each
Everybody except whoever put the title on the list SHALL have one answer: "Vil se den", "Anbefaler" or "Ikke god". A new answer SHALL take the place of the old one, and tapping your answer again SHALL take it back.
Checked by: Unit, Browser

#### Scenario: From wish to opinion
- **WHEN** Far has said "Vil se den" and later answers "Anbefaler"
- **THEN** he is no longer among those who want to see it

### Requirement: Whoever put it on the list stands by it
Putting a title on the list SHALL count as recommending it, and that recommendation SHALL NOT be taken back or turned round, by anybody. The database refuses it too.
Checked by: Unit, Rules, Browser

#### Scenario: Your own title
- **WHEN** you look at a title you added
- **THEN** it says "Du anbefaler den" and offers no answers

### Requirement: Wanting to see it
Who wants to see a title SHALL be shown by name on the card, and SHALL never change the verdict. When nobody does, nothing SHALL be shown.
Checked by: Unit, Browser

#### Scenario: Two want to see it
- **WHEN** Ida and Oscar answer "Vil se den"
- **THEN** the card carries "Ida og Oscar vil se den!"

### Requirement: The recommender hears about it
Whoever recommended a title SHALL be told at the top of the list who wants to see it, once for each person on each phone, until they tap "OK".
Checked by: Unit, Browser

#### Scenario: Told once
- **WHEN** Mor has tapped "OK" on "Far vil se Druk, som du anbefalede."
- **THEN** it is not shown again when she opens the app next time
