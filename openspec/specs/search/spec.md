# search Specification

## Purpose

TBD - created by archiving change first-family-list. Update Purpose after archive.

## Requirements

### Requirement: Finding a title
Films and series SHALL be found while you type, with title, kind, year, poster and a short description. The description SHALL be Danish where there is one, and otherwise English once the title is added. People and adult films SHALL NOT be among the hits.
Checked by: Unit, Relay, Browser

#### Scenario: No Danish description
- **WHEN** you add a film that has no Danish description
- **THEN** the card shows the English one

### Requirement: Danish letters
Half-typed words with æ, ø, å or accents SHALL find titles just as plain ones do. Hits that have what was typed SHALL come first.
Checked by: Unit, Browser

#### Scenario: Half a word
- **WHEN** you have typed "Kærl"
- **THEN** titles with "Kærlighed" are found

### Requirement: The TMDB key stays hidden
The key to TMDB SHALL never reach a browser, the repo or the family's list. Searches SHALL go through the relay, which only answers somebody who knows a real family's code, and only the questions the app asks. The family code SHALL NOT be in any address the app asks, except the database's own.
Checked by: Relay, Browser

#### Scenario: A stranger tries the relay
- **WHEN** somebody without a family's code asks it
- **THEN** they are refused, and TMDB is not asked
