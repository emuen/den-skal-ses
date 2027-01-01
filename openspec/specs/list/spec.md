# list Specification

## Purpose

TBD - created by archiving change first-family-list. Update Purpose after archive.

## Requirements

### Requirement: One shared list
Everybody in the family SHALL see the same list of films and series. It SHALL catch up by itself when the app is opened or looked at again, and about once a minute while it is open.
Checked by: Browser

#### Scenario: Somebody else adds a title
- **WHEN** Far adds a film on his phone and Mor opens the app
- **THEN** the film is on her list

### Requirement: Nobody's words are lost
A save SHALL change only the one thing the person did. Nobody's recommendation or answer SHALL disappear because somebody else tapped at the same time, or because the network failed. When somebody taps several times, the last tap SHALL be the one that is stored, and always as the person who tapped. What the screen shows SHALL end as what is really stored.
Checked by: Store, Sync, Rules, Browser

#### Scenario: Two people answer at the same moment
- **WHEN** Mor and Far answer about the same film at once
- **THEN** both answers are kept

#### Scenario: No connection
- **WHEN** an answer can't be saved
- **THEN** it is taken back on the screen, and the app says there is no connection

### Requirement: The same title only once
A title that is already on the list SHALL NOT be added again. If two people add it at the same moment, the second SHALL count as recommending the first.
Checked by: Store, Rules for the first part; the second by eye

#### Scenario: Already on the list
- **WHEN** you search for a film that is on the list
- **THEN** it says "På listen" and can't be added

### Requirement: Taking off and hiding
Only whoever put a title on the list SHALL be offered "Fjern", which takes it off for everybody. Everybody else SHALL be offered "Skjul", which hides it on their own phone only. Hidden titles SHALL be able to come back later. There is no login, so this is kept by the app, not by the database.
Checked by: Browser

#### Scenario: Too many recommendations from one person
- **WHEN** Far hides a film Mor put on the list
- **THEN** it is gone from his phone and still on hers

### Requirement: Undoing loses nothing
"Fjern" and "Skjul" SHALL offer "Fortryd" right away. A title SHALL NOT be removed until that chance is gone. Putting the phone away ends the chance. If the app is shut before the title is removed, the title SHALL stay on the list. A removal that fails SHALL bring the title back and say so.
Checked by: Browser

#### Scenario: An answer in between
- **WHEN** Mor takes a film off, Far answers it, and Mor taps "Fortryd"
- **THEN** the film is back with Far's answer

### Requirement: Filter and order
The list SHALL show all titles, only films or only series, newest first or most recommended first.
Checked by: Unit, Browser

#### Scenario: Only series
- **WHEN** you choose "Serier"
- **THEN** only series are shown

### Requirement: Where to see it
Every title SHALL have the link "Hvor kan den ses?" to JustWatch's Danish search for it, on the original title, or the Danish one when the original is in another alphabet.
Checked by: Unit, Browser

#### Scenario: A Korean film
- **WHEN** the original title is written in Korean
- **THEN** the link searches for the Danish title
