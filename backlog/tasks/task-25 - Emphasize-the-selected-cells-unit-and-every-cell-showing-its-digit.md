---
id: TASK-25
title: Emphasize the selected cell's unit and every cell showing its digit
status: To Do
assignee: []
created_date: '2026-11-22T20:06:00Z'
labels: []
milestone: m-2
dependencies: []
documentation:
  - docs/spec/display.md
priority: medium
type: feature
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Scanning the board is easier when the selection shows its context: which cells share the ◆SELECTED CELL's row, column, and box, and everywhere else a digit it holds appears. The app already draws the ◆SELECTED CELL ring (keymap.md §4); this task adds two further, clearly lighter visual emphases that follow the selection — one for the cell's row, column, and box, and one for every other cell holding the same digit. It is purely visual: it changes no state and helps the player read constraints and placements, especially while checking where a digit can go or already sits. The emphases must stay distinct from the ◆SELECTED CELL ring and from ◆CONFLICT marks (feedback.md §2), and must not hide the focus flash: cells keep their current backgrounds, and every new color comes from a token in both color schemes (display.md §2).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 When a cell is the ◆SELECTED CELL, the cells sharing its row, column, or box are emphasized, whether or not that cell holds a digit.
- [ ] #2 When the ◆SELECTED CELL holds a digit (a ◆GIVEN or a ◆PLACED DIGIT), every other cell holding that same digit is emphasized, wherever it is on the board; cells carrying only a ◆CANDIDATE of that digit are not.
- [ ] #3 The emphasis tracks the ◆SELECTED CELL: it shows as soon as a cell is selected (including row 1, column 1 when a ◆PUZZLE opens, and on the empty grid), follows arrow-key and click movement, and stays with the one selected cell.
- [ ] #4 The emphasis is purely visual: it never changes ◆GIVENs, ◆PLACED DIGITs, ◆CANDIDATEs, or the selection, and is unaffected by undo, redo, and imports.
- [ ] #5 The emphasis looks clearly different from the ◆SELECTED CELL ring and from ◆CONFLICT marks; a cell can carry both an emphasis and a ◆CONFLICT mark at once, each keeping its own look (feedback.md §2).
- [ ] #6 The emphasis never hides a cell's contents or the focus flash: digits and ◆CANDIDATEs stay readable and the flash still shows through (display.md §2).
- [ ] #7 The emphasis colors come from CSS tokens defined in both color schemes, and the row-column-box emphasis is distinguishable from the matching-digit emphasis (display.md §2).
<!-- AC:END -->
