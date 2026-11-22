---
id: TASK-17
title: Solver for import validation
status: Done
assignee:
  - '@claude'
created_date: '2026-11-01T16:25:00Z'
updated_date: '2026-11-22T18:00:00Z'
labels:
  - import
milestone: m-1
dependencies: []
references:
  - docs/spec/import.md
  - docs/spec/import.md §6
  - backlog/tasks/task-16 - Undo-and-redo.md
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M1: import validation (import.md §4) needs to know whether a puzzle set has zero, one, or many solutions — the app must know a puzzle's solution before feedback (feedback.md §4, §5) can work. This ticket is the pure solver; the validation that calls it is its own ticket. Pure src/core/, no UI imports. Exhaustive search, not a heuristic solver: multi-solution detection requires proving there is no second solution. Sample A (import.md §6) is the known one-solution case.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Classifies a ◆PUZZLE by its ◆GIVENs as having no ◆SOLUTION, exactly one ◆SOLUTION, or more than one ◆SOLUTION
- [x] #2 For a puzzle with exactly one solution (Sample A), the found solution matches the verified one in import.md §6
- [x] #3 A valid puzzle with a digit removed is classified as having more than one solution
- [x] #4 A puzzle with conflicting givens is classified as having no solution
- [x] #5 Multiple-solution classification is verified by exhaustive search, not a heuristic
- [x] #6 The solver lives in src/core/ with no imports from outside src/core/
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. test-writer: failing tests in src/core/solve.test.ts (Vitest globals, inlined puzzle strings per core-test convention) covering AC #1-#5; AC #6 stays enforced by the existing core-boundary-gaps scan.
2. implementer: src/core/solve.ts — exhaustive backtracking with bitmask row/column/box candidate sets, stopping the search once a second solution is proven (multi-solution detection requires proving no second solution, so no heuristic early acceptance).
3. Result: { kind: 'none' } | { kind: 'one', solution } | { kind: 'many' }; solution is a 9x9 grid of digits (rows of Digit), not a Puzzle.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Review record

### Round 1 (code-reviewer)
- **Major** — conflict tests (solve.test.ts:78-89) didn't exercise the conflict pre-check (solve.ts:85-96): deleting it failed nothing; a sparse conflict ran for minutes. **Fixed**: three sparse conflict tests (row, column, box), approved by Alix (5121eaa). Their 1000 ms timeouts can't fire on a synchronous solve; Alix chose to drop them.
- **Major** — some no-solution Puzzles took ~37 s and import waits for the solve. Spec question escalated; Alix put "the solve finishes in under a second" into import.md §4 (cbe3561). **Fixed**: elapsed-time test (5121eaa) and branching on the smallest forced choice incl. hidden singles (306a627); 42.9 s → 42 ms.
- **Minor** — "Puzzle set" isn't a glossary term. **Fixed** in solve.ts (be1155f); ticket AC #1 reworded; test header and commit subjects to be fixed in tidy.
- **Minor** — `??` defaults could hide a bad index. **Fixed** with a throwing `at()` helper (be1155f).
- **Minor** — ambiguous "feedback (§4, §5)" reference. **Fixed**: feedback.md §4, §5 (be1155f).
- **Minor** — separate fixture-fix commit after red commit. **Deferred** to step-6 tidy (fold into 5d7eaf2).
- Also settled by Alix: solver uses only the Givens (import.md §4, 86d9110).
- Spec contradiction raised for later tasks: TASK-22 AC #6 'no known solution' vs import.md §1. Not a TASK-17 blocker.

### Round 2 (code-reviewer)
- **Major (open, escalated)** — unit-digit branching (solve.ts:194-200) can drop cells and every test still passes: no fixture has a unit branch over 2+ cells with a 'many' or 'one' answer. Could turn 'many' into 'none' (concrete puzzle found) or, in principle, 'one'.
- **Minor** — timing test is one sample of a general rule; margin ~24-33x judged sound. Open; optional extra hard fixture.
- **Minor** — 306a627 should be `fix(import)`, not `feat`. To be retyped in tidy.
- No double-counting; round 1 fixes verified; no spec issues.

### Round 2 resolutions
- Major (unit branch can drop cells) — **Fixed** with Alix's approval: fixed 'many' fixture + comparison against a plain counter on a seeded batch of 80 sparse puzzles (commit 57f49ff). Drop-last-cell mutant fails both; try-first-cell-only mutant fails the fixture only (and only in this solver's search order). A batch that catches it took ~6.5 s; not added.
- Minor (timing test is one sample) — **Declined**: margin ~24-33x on this machine, 10 hard puzzles all under 31 ms; an extra fixture adds little.
- Minor (306a627 should be fix) — **Fixed** in tidy (now 4711048).
- Round 1 #6 — **Fixed** in tidy: fixture fix folded into the red commit (now 09e95b6).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Pure src/core/ solver (solve.ts) classifying a Puzzle by its Givens as none / one (with the Solution) / many, by exhaustive search that stops only once a second Solution is proven. Branches on the smallest forced choice (a cell's open digits, or the open cells for a digit a unit lacks), so the worst known no-solution fixture takes ~40 ms (was ~43 s). Spec: import.md §4 now says the solve uses only the Givens and finishes in under a second. Verified: 1221/1221 tests and typecheck on main; per-commit red→green check; comparison against a plain counter on a seeded batch of 80 sparse puzzles. Risks/follow-ups: the try-first-cell-only mutant is caught only by one fixture in the current search order; the under-a-second rule is tested on one fixture; TASK-22 'no known solution' vs import.md §1 still to settle in TASK-18/22.
<!-- SECTION:FINAL_SUMMARY:END -->
