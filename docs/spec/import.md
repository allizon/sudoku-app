# Import

Status: **draft, all sections decided** — awaiting Alix's review.
Terms (◆GIVEN, ◆SOLUTION, ◆CONFLICT, …) are defined in [`CONTEXT.md`](../../CONTEXT.md).

## 1. Principles

- Every accepted ◆PUZZLE has exactly one ◆SOLUTION, and the app knows it. [`feedback.md`](./feedback.md) relies on this for ◆MISTAKEs (§4) and ◆SOLVED (§5).
- A rejected import explains what is wrong, specifically enough for the player to fix the pasted text.

## 2. Starting an import

- Pasting (Cmd+V on macOS, Ctrl+V elsewhere) while the grid has focus imports the clipboard text.
- The grid's keyboard focus lives on a hidden, read-only text input that plays the grid's part in the page: it carries the grid's role and label, and it is where the browser delivers pasted text. The input is read-only, so no typed or composed text can enter it or the board; the board itself shows the ◆GIVENs and cannot take focus.
- The grid has focus when the app opens, so a paste works straight away. Clicking anywhere in the page — a cell, the background, a toast — leaves focus on the paste target: the app keeps it there, because the board itself could not hold it. (This is also why the `I` import field is the one place a mouse press is allowed to move focus, once it exists.)
- No focus ring or text caret is drawn anywhere. Instead, whenever the paste target receives focus, the grid's background flashes a very pale blue and fades back to normal over one second.
- While the grid is empty, a hint below it reads "Paste a puzzle to start". It disappears once a ◆PUZZLE is loaded.
- `I` opens a visible import text field, for reviewing pasted text or typing a ◆PUZZLE by hand; submitting it imports its contents. The same field is reachable with the mouse.
- Both routes go through the same parsing (§3) and validation (§4).
- The replace-puzzle confirmation (§5) is keyboard-driven: Enter confirms, Escape cancels, and focus starts on cancel.
- Screen readers: the selected cell is announced through `aria-activedescendant`, and the grid's role and label are announced. Known limitation, tracked as a follow-up: some engines' accessibility trees do not place the board's rows under the grid node (`aria-owns` on a text input is not universally honored), so grid table navigation is not available to screen reader users.

## 3. Formats

The player pastes one ◆PUZZLE as text. The parser:

1. Removes all whitespace (spaces, tabs, line breaks) and commas.
2. Expects exactly 81 characters to remain, read left to right, top to bottom.
3. Reads `1`–`9` as ◆GIVENs, and `.`, `0`, and `-` as empty cells.

Any other character is a parse error naming the character and its position. This one rule accepts an 81-character string, row-by-row text (nine lines of nine), and comma- or space-separated variants.

Details:

- "Whitespace" is every character JavaScript's `\s` matches, including non-breaking spaces, other Unicode spaces, and the byte order mark (U+FEFF).
- Every character left after step 1 counts as a cell, including ones that aren't allowed.
- Positions count only the characters left after step 1, nine to a row.

Parse errors, in this order:

| Problem                                   | Message                                                    |
|-------------------------------------------|------------------------------------------------------------|
| other than 81 cells                       | `found 79 cells, expected 81`                              |
| a character that isn't allowed            | `unexpected 'x' at row 5, column 5`                        |
| …that falls after the 81st cell           | `unexpected 'x' after the 81st cell`                       |
| …that can't be seen (control, format, combining, or blank characters) | `unexpected U+200B (zero-width space) at row 5, column 5`, or the code alone (`U+2800`) when the character has no common name |

- When both problems apply, both errors are shown, the count first.
- Only the first character that isn't allowed is named.

### Not in this version

- Bordered grids (using `|`, `+`, and `---` lines): `-` would be ambiguous between an empty cell and a border.
- `.sdm` bundles (many ◆PUZZLEs, one per line): planned for a later milestone, together with a ◆PUZZLE library to hold them.
- Built-in ◆PUZZLEs: planned for M2. A curated set of rated ◆PUZZLEs shipped with the app, so the player can start a new ◆PUZZLE without importing. Source: the [Sudoku Exchange puzzle bank](https://github.com/grantm/sudoku-exchange-puzzle-bank) (stated free of copyright; rated by Sukaku Explainer, "Diabolical" = 5.0+; one ◆PUZZLE per line as hash, 81 digits, rating).

## 4. Validation

Every imported ◆PUZZLE is checked in this order; the first failure rejects it.

| The pasted ◆PUZZLE…                      | Result                                                                                          |
|-----------------------------------------|-------------------------------------------------------------------------------------------------|
| can't be parsed                          | Rejected, saying what was found (e.g. "found 79 cells, expected 81")                            |
| has ◆GIVENs that ◆CONFLICT                 | Rejected, naming the duplicate (e.g. "two 5s in row 3")                                          |
| has no ◆SOLUTION                          | Rejected: "This puzzle has no solution — check for a mistyped digit."                           |
| has more than one ◆SOLUTION               | Rejected: "This puzzle has more than one solution — check for a missing digit."                 |
| has exactly one ◆SOLUTION                 | Accepted; that ◆SOLUTION becomes the ◆PUZZLE's ◆SOLUTION.                                          |

- The solve runs at import time, and the import waits for it to finish. The solve finishes in under a second, so the import needs no busy state.
- The solve uses only the ◆GIVENs. It ignores ◆PLACED DIGITs and ◆CANDIDATEs, so a wrong ◆PLACED DIGIT never changes the ◆PUZZLE's ◆SOLUTION; it stays something for feedback to flag.
- An accepted ◆PUZZLE keeps its ◆SOLUTION in the app's state beside the ◆PUZZLE from import on; nothing recomputes it. Durable saving of the ◆PUZZLE comes with autosave.
- Conflict messages name a box by its number: boxes are numbered 1–9 left to right, top to bottom, so the message "two 5s in box 4" is unambiguous.

## 5. Replacing the current puzzle

The app holds one ◆PUZZLE at a time.

- When the current ◆PUZZLE is unfinished (at least one digit or ◆CANDIDATE entered, and not ◆SOLVED), an accepted import first asks the player to confirm replacing it.
- When the current ◆PUZZLE is ◆SOLVED, or nothing has been entered, an accepted import replaces it without asking.
- An accepted import starts the new ◆PUZZLE fresh: its ◆GIVENs, an empty undo history, fill mode, and row 1, column 1 selected.
- A rejected import leaves the current ◆PUZZLE exactly as it was.

## 6. Test samples

- **Sample A** — extremesudoku.info "Evil" tier, 24 ◆GIVENs, verified 2026-08-26:
  `020060080700001009000809000072000600100000007005000930000307000300500004010020060`
  - Same ◆PUZZLE in the site's permalink notation (`-` for empty):
    `-2--6--8-7----1--9---8-9----72---6--1-------7--5---93----3-7---3--5----4-1--2--6-`
  - Exactly one ◆SOLUTION (checked 2026-10-24 by exhaustive search):
    `923765481786241359451839276872493615139652847645178932264317598397586124518924763`
