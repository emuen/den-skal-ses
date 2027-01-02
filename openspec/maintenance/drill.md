# Sabotage drill

Last run: 2027-01-02 · `node harness/run.js drill` · planted bugs the tests caught, per file.

A bug that got through is a gap in the tests: add a test that fails with it (normal case, boundary, missing data), or, if it changes nothing anyone could see, leave it.

| File | Planted | Caught | Got through | Score |
| --- | --- | --- | --- | --- |
| logic.js | 536 | 496 | 40 | 93% |
| sync.js | 37 | 32 | 5 | 86% |

## logic.js: what got through

- **fromDetails** (13): line 176 MethodExpression → `(x || []).map(p => p.name)`; line 176 ArrayDeclaration → `["Stryker was here"]`; line 179 StringLiteral → `"Stryker was here!"`; line 181 StringLiteral → `""`; line 181 StringLiteral → `""`; line 181 StringLiteral → `"Stryker was here!"`; …
- **(top level)** (11): line 10 EqualityOperator → `vote >= HATS`; line 17 ConditionalExpression → `true`; line 17 LogicalOperator → `b < 224 || out.length < n`; line 17 ConditionalExpression → `true`; line 17 EqualityOperator → `b <= 224`; line 17 EqualityOperator → `b >= 224`; …
- **news** (5): line 111 MethodExpression → `fresh.map(p => nameOf(members, p))`; line 111 ArrowFunction → `() => undefined`; line 124 Regex → `/\P{L}|\d/u`; line 124 Regex → `/\p{L}|\D/u`; line 134 StringLiteral → `""`
- **servicesOf** (5): line 160 MethodExpression → `lists.flatMap(l => l || []).map(p => p.p`; line 161 ArrayDeclaration → `["Stryker was here"]`; line 166 ConditionalExpression → `true`; line 166 StringLiteral → `""`; line 168 ConditionalExpression → `true`
- **mergeHits** (3): line 217 MethodExpression → `s.normalize('NFC').toLowerCase().split(/`; line 217 MethodExpression → `s.normalize('NFC').toUpperCase()`; line 220 Regex → `/[^\p{L}\p{N}]/u`
- **arrange** (1): line 54 StringLiteral → `"Stryker was here!"`
- **verdict** (1): line 75 EqualityOperator → `yes.length >= 3`
- **fromTmdb** (1): line 146 StringLiteral → `"Stryker was here!"`

## sync.js: what got through

- **change** (3): line 39 UpdateOperator → `round--`; line 48 StringLiteral → `""`; line 51 UpdateOperator → `round--`
- **start** (1): line 10 BooleanLiteral → `true`
- **refresh** (1): line 23 UpdateOperator → `--round`
