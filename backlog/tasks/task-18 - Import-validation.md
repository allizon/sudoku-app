---
id: TASK-18
title: Import validation
status: Done
assignee:
  - '@claude'
created_date: '2026-11-01T16:25:00Z'
updated_date: '2026-11-23T03:43:00Z'
labels:
  - import
milestone: m-1
dependencies:
  - TASK-13
  - TASK-17
references:
  - docs/spec/import.md
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M1: no more importing puzzles the app cannot solve. M0 accepted any puzzle set that parsed; now pasted text is validated before it loads, in the order import.md §4 sets out: parse, then conflict over the givens, then solve. Rejection messages are exact. A rejection leaves the grid exactly as it was. When accepted, the found solution is kept with the puzzle so Mistakes and Solved can use it. Depends on the paste bug (TASK-13) being fixed, and on the solver (TASK-17).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Pasted text with conflicting givens is rejected with a message naming the duplicate (e.g. two 5s in row 3)
- [x] #2 Parsed text with no solution is rejected: This puzzle has no solution — check for a mistyped digit.
- [x] #3 Parsed text with more than one solution is rejected: This puzzle has more than one solution — check for a missing digit.
- [x] #4 Validation order per import.md §4: parse error, then conflicting givens, then no solution, then many solutions
- [x] #5 An accepted puzzle's solution is found at import time and stored with the puzzle as its known solution
- [x] #6 A rejected import leaves the current puzzle exactly as it was
- [x] #7 Validation lives in src/core/ with unit tests; the rejection toasts are covered by UI tests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Step-2 checkpoint, approved by Alix 2026-11-22: (1) conflict wording as test-writer proposed — first conflict only, rows→cols→boxes, 'two/three N in row/column/box N', boxes 1-9 reading order; (2) validation rejections reuse the SAME toasts as parse errors (no new toast kind, no cell coloring for imports — Alix initially said 'no toasts, just cell coloring' then corrected: that was about something else); (3) AC #5 --solution held in memory beside the puzzle (Store only persists the color scheme today; durable puzzle persistence is TASK-24); UI half of AC #5 not yet testable until feedback consumes the solution. Core validation unaffected by the display decision.

Review round 1 (code-reviewer + ux-reviewer, scratch worktrees at 9e9fa45): both APPROVE WITH MINORS. Mutation checks pass (order swap, box-first, unit-highest-first, triple-rule, parse-only rollback each caught). Minor findings:
- code#1 (Alix decision): two approved decisions have NO test — lowest-duplicate-digit-first ordering, and a count of 3+ ('three 5s'). Code correct today; tests frozen/approved so adding cases needs Alix's OK.
- code#2 (handoff): the stored --solution has no test (3 mutations pass; nothing reads it yet) — recommend the feedback task that first reads it (TASK-22) adds a 'replace confirmation then the new --solution applies' test.
- code#3 (step 6): history needs tidy — chore cd45b48 sits between the test commit and the code; core feat 896eec4 leaves 22 UI tests red (mid-green seam); fold the two feats into one; move chore first.
- code#4 (step 6): co-author trailers inconsistent (test/chore commits lack them).
- code#5 (step 6): validate.test.ts header comment still says the conflict ordering was 'flagged for Alix' — outdated, tidy.
- code#6 (optional): pendingImport could reuse an AcceptedImport type.
- ux#1 (observed): repeated rejected pastes STACK identical toasts (pre-existing behavior, more likely now); empty-grid and in-progress cases verified in Chromium + real Firefox Cmd+V.
- ux#2 (reasoned): a stale error toast survives a subsequent VALID paste, so a corrected paste can look like it failed.
- ux spec Q3: box numbering (1-9 reading order) not documented — add a line to import.md §4.
- ux spec Q4: 81 empties get the 'missing digit' message (deliberate, keep).
- ux#1+#2 scope decision was deferred to Alix (toast-clearing is outside TASK-18's ACs).

Review round 1 resolutions + round 2 (code-reviewer, at 9f9745b then 0da4e61): approve with minors; all addressed.
- code#1 (wording tests): FIXED — lowest-duplicate-digit-first ('55.33'+76 dots → 'two 3s in row 1') and a count of three ('555'+78 dots → 'three 5s in row 1') added to validate.test.ts; mutation-verified.
- code#2 (solution storage): DECLINED for this task — nothing reads the --solution yet; TASK-22 must add 'replace confirmation then the new --solution applies'. Recorded in handoff.
- code#3/#6 (history/type): FIXED in step-6 tidy (reconstructed to chore → test(red) → feat(green) → docs; the core-only feat seam folded).
- code#4 (trailers): FIXED in tidy (consistent Co-Authored-By across branch commits).
- code#5 (stale comment): FIXED — validate.test.ts header now states the approved conflict rules.
- ux#1/#2 (toast stacking / stale toast): FIXED with Alix-approved rules (b)+(c), whole-paste interpretation: an accepted import (direct or via the replace confirmation) clears toasts; a rejected paste whose full message list equals the previous rejected paste's replaces that set (fresh 10 s each) instead of stacking; different rejections still stack per milestones.md. Browser-verified (Chromium): same bad text twice → one toast; bad then valid → loads with no toasts; two different bad texts → two stacked.
- Round-2 minors: #2 confirm-path-clear guard test and #3 fresh-10s-on-replace guard test ADDED; #4 order-sensitivity test DECLINED (rare, synthetic; 'in order' noted in the spec wording); #5 milestones wording updated ('in the same order' + accepted-import parenthetical); #6 fix/test subjects reworded; #7 comment fixed; #8 toast kind renamed 'parse-error' → 'rejection'.
- ToastKind renamed to 'rejection' (refactor, green).
- Final suite: 1282/1282, typecheck clean.

Merged to main 2026-11-22 (ff-only): suite 1282/1282 + typecheck clean on main. AC evidence: #1 conflict message exact + toast (core + UI tests, real Firefox 'two 8s in row 1'); #2 no-solution message exact (core + UI + real Firefox); #3 many-solutions exact, incl. 81 empties (core + UI + real Firefox); #4 order pinned by core tests (parse-first, conflict-first over no-solution); #5 accepted result carries the verified solution in core + App holds it beside the puzzle (UI half not yet consumable — TASK-22 adds the consuming test); #6 rejected import leaves puzzle as-is incl. no confirmation (UI tests, three puzzle states); #7 validate/conflict in src/core with unit tests; rejection toasts covered by UI tests.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: @claude
created: 2026-11-22T23:53:00Z

---

Round 1: approve with minors. Toast-clearing + two no-test decisions need Alix's scope call.

---

author: @claude
created: 2026-11-23T03:40:00Z

---

Round 2: approve with minors; all fixed or declined with reasons. Tidy in progress.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
M1 validation: pasted puzzles are checked in import.md §4 order (parse, conflicting Givens, no Solution, more than one, then accept). Exact rejection messages; one toast set per rejection; an accepted import clears earlier rejection toasts; a repeated identical rejection replaces its set (milestones.md M0); box numbering 1-9 and the in-memory Solution documented (import.md §4). New src/core/validate.ts + conflict.ts (firstConflict reusable by TASK-20); App holds the found Solution beside the puzzle, untouched by undo/redo. Review: two rounds, approve with minors; two declines recorded (solution-UI test deferred to TASK-22; order-sensitivity toast test).
<!-- SECTION:FINAL_SUMMARY:END -->
