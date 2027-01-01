# look Specification

## Purpose

TBD - created by archiving change first-family-list. Update Purpose after archive.

## Requirements

### Requirement: The design system is followed
The app SHALL look and behave as `design/system/` says. A new colour or component SHALL be added only when no existing one does the job.
Checked by: by eye

#### Scenario: Something new opens on top
- **WHEN** a new view is needed on top of the list
- **THEN** it is the same sheet as the others

### Requirement: Colour is never alone
What a colour says SHALL also be said in words.
Checked by: by eye

#### Scenario: Somebody who can't tell red from green
- **WHEN** they look at a card
- **THEN** the words tell them the verdict

### Requirement: Fits a small phone
Nothing SHALL be wider than the screen on a phone 320 pixels wide. Everything you tap SHALL be at least 44 pixels high.
Checked by: Browser for the width; the height by eye

#### Scenario: A small phone
- **WHEN** the app is opened on one
- **THEN** it can't be moved sideways

### Requirement: Every sheet comes and goes the same way
Everything that opens on top SHALL come up from the bottom and leave part of the list in sight. It SHALL close with ✕, with a pull down in its top and with a tap outside it. A short pull SHALL let it fall back.
Checked by: Browser

#### Scenario: Closing with the thumb
- **WHEN** you pull the top of a sheet well down and let go
- **THEN** it closes, and the list is where you left it
