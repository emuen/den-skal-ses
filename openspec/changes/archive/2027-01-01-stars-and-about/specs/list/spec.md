## MODIFIED Requirements

### Requirement: Filter and order
The list SHALL show all titles, only films or only series, newest first or most recommended first. Most recommended SHALL go by the stars: four and five count for a title, one and two against it, and recommending it counts as much as five. Wanting to see it SHALL NOT count.
Checked by: Unit, Browser

#### Scenario: Only series
- **WHEN** you choose "Serier"
- **THEN** only series are shown

## ADDED Requirements

### Requirement: About a title
A tap on a title SHALL open a page about it with what TMDB knows: picture, kind, year, length, genres, the whole description, the Danish services that have it, who made it and up to five actors. JustWatch SHALL be named as the source of the services. What is missing SHALL be left out. It SHALL show neither a trailer, which often gives too much away, nor a score from people outside the family.
Checked by: Unit, Relay, Browser

#### Scenario: Deciding whether to see it
- **WHEN** Ida taps a film Far has recommended
- **THEN** she reads what it is about and where it can be seen in Denmark, without leaving the app

#### Scenario: TMDB can't be reached
- **WHEN** the page is opened and the rest can't be fetched
- **THEN** the description from the list is still there, and the page says the rest can't be fetched right now
