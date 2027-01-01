## MODIFIED Requirements

### Requirement: Filter and order
The list SHALL show all titles, only films or only series, newest first or most recommended first. Most recommended SHALL go by the hats: four and five count for a title, one and two against it, and recommending it counts as much as five. Wanting to see it SHALL NOT count.
Checked by: Unit, Browser

#### Scenario: Only series
- **WHEN** you choose "Serier"
- **THEN** only series are shown

### Requirement: Where to see it
The card SHALL name the first Danish service where the title can be seen without paying extra, as "Streames på Netflix", with "m.fl." when there are more. When there is none, or it can't be fetched, nothing SHALL stand there. The page about the title SHALL have all the services and a link to JustWatch's Danish search for it, on the original title, or the Danish one when the original is in another alphabet. JustWatch SHALL be named as the source.
Checked by: Unit, Browser

#### Scenario: On two services
- **WHEN** a film is on Disney Plus and Viaplay
- **THEN** the card says "Streames på Disney Plus m.fl.", and the page about it names both

#### Scenario: Only to rent
- **WHEN** a film can only be rented or bought
- **THEN** the card says nothing about it, and the page about it says where

#### Scenario: A Korean film
- **WHEN** the original title is written in Korean
- **THEN** the link searches for the Danish title
