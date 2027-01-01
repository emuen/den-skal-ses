# access Specification

## Purpose

TBD - created by archiving change first-family-list. Update Purpose after archive.

## Requirements

### Requirement: The family link is the way in
Whoever opens the family's link SHALL get in without an account, and pick or type their name once per phone. Nobody without it SHALL be able to see the list, or which families exist.
Checked by: Rules, Browser

#### Scenario: A new phone
- **WHEN** Ida opens the link for the first time
- **THEN** she picks her name and sees the list, and isn't asked again on that phone

### Requirement: Closed for strangers
Nobody SHALL be able to start a family in the database. Without a family link the app SHALL say that the list is for the family, and offer only the demo.
Checked by: Rules, Browser

#### Scenario: A stranger finds the app
- **WHEN** somebody opens the app without a link
- **THEN** they can only try the demo

### Requirement: The demo touches nothing
`#demo` SHALL show a made-up family that can be used freely. Nothing done there SHALL be saved or seen by anybody.
Checked by: Browser that it opens; the rest by eye

#### Scenario: Trying it out
- **WHEN** you answer and add titles in the demo and load it again
- **THEN** the list is back as it was

### Requirement: Never a mix of old and new
A phone SHALL get all the app's files from the same version.
Checked by: Stamp

#### Scenario: Just after a go-live
- **WHEN** a phone that used the app a minute ago opens the new version
- **THEN** it doesn't run old files with new ones
