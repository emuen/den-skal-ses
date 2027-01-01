# sharing Specification

## Purpose

TBD - created by archiving change hats-and-sharing. Update Purpose after archive.

## Requirements

### Requirement: Tell the family
Whoever put a title on the list SHALL have "Fortæl familien" on its card, always in sight, where the others have their answers. It SHALL open the phone's own share menu with a link to that title and nothing else. Where there is no share menu, the link SHALL be copied. The app SHALL never send anything by itself.
Checked by: Browser

#### Scenario: A new recommendation
- **WHEN** Mor has added a film and taps "Fortæl familien"
- **THEN** she chooses the family's thread in the share menu, and the link to that film is sent

#### Scenario: Somebody else's recommendation
- **WHEN** Far looks at a film Mor has added
- **THEN** he has his answers there, and no "Fortæl familien"

### Requirement: The card in the thread
The link SHALL show the poster and, in one line, the title, the first Danish service that streams it without extra pay ("m.fl." when there are more) and up to two genres. The line SHALL stand in the card's title, because Messenger shows no description. What is missing SHALL be left out. The family's answers SHALL NOT be on it, because a card that is sent is never updated.
Checked by: Relay; how Messenger draws it by eye

#### Scenario: A film on Netflix
- **WHEN** Klaus is shared
- **THEN** the card shows its poster and "Klaus på Netflix · Animation, Familie"

#### Scenario: Only to rent
- **WHEN** a film can only be rented or bought
- **THEN** the card shows the title and the genres

### Requirement: Straight to the title
The link SHALL open the app at that title, also when it is hidden on that phone or filtered away. Somebody new on the phone SHALL first pick their name. If the title has been taken off the list, the app SHALL show the list and say so. If the facts about the title can't be fetched, the link SHALL still lead there.
Checked by: Browser, Relay

#### Scenario: From the thread
- **WHEN** Ida taps the card in Messenger
- **THEN** the list opens with that film at the top of the screen, and she can answer at once

### Requirement: The shared link is for the family
A shared link SHALL only give a card, and lead to the list, with the family's own code in it. With any other code it SHALL show nothing about a title.
Checked by: Relay

#### Scenario: A wrong code
- **WHEN** somebody tries a link with another code
- **THEN** they are told that it doesn't fit any family

### Requirement: A card for the site
The invitation SHALL show a card with the app's own poster and "Familien Rasmussen anbefaler film". It SHALL NOT name any person or any title on the list, because it is the same for everybody. "Inviter med link" SHALL send only the link, and it SHALL open the family's list.
Checked by: Relay, Browser; how Messenger draws it by eye

#### Scenario: Inviting somebody
- **WHEN** Mor sends the invitation to Ida in Messenger
- **THEN** Ida sees the poster, and the link opens the family's list
