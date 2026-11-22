---
id: TASK-13
title: Pasting a puzzle into the grid does nothing
status: Done
assignee:
  - '@claude'
created_date: '2026-10-26T01:31:00Z'
updated_date: '2026-11-22T20:42:00Z'
labels:
  - import
dependencies: []
references:
  - src/ui/App.tsx
documentation:
  - docs/spec/import.md
priority: high
type: bug
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Since the latest pushes to main (task-5, fill mode: bf57df0..46f49f1), pasting a ◆PUZZLE into the empty grid on the deployed app does nothing: the grid stays empty, and no parse-error or refusal toast appears. Paste worked after task-4 and task-3. The full Vitest suite (440 tests) still passes on main at 46f49f1, so the tests do not catch this, and the cause is not yet known. Task-5 changed the grid's keydown handler (src/ui/App.tsx: digit keys now call preventDefault, with Cmd, Ctrl and Alt left to the browser), the Cell type (added placed), and cell rendering. Those are the first places to look, but none has been confirmed as the cause.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Pasting a valid ◆PUZZLE into the empty grid with Cmd+V or Ctrl+V loads its ◆GIVENs, as in task-4 (import.md)
- [x] #2 Pasting invalid text into the empty grid shows the parse-error toasts again
- [x] #3 The bug is reproduced in a real browser before the fix, and the cause is written in the task notes
- [x] #4 A test that fails on 46f49f1 covers the cause, so the suite would catch it next time
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Repro + cause: real Firefox 160.0.1 (geckodriver, headed, pbcopy): paste on the non-editable grid lands on document with EMPTY data; grid onPaste never fires. Firefox hands paste events+text only to an editable target. [DONE]
2. Tests first: 5 tests modeling the real browser (page-aimed paste, editable paste target, caret token, no text insertion, toasts) — approved by Alix, red on 46f49f1.
3. Attempt A (contenteditable grid + window paste + guards): worked, but two review rounds surfaced composition-text, selection-highlight, then a Cmd+A+dead-key CRASH (blank page, React NotFoundError). Escalated.
4. Pivot — Alix chose B (hidden editable paste target, 2026-11-22). A visually-hidden readOnly input owns focus and receives pastes (role=grid, aria-owns the board div, aria-activedescendant); board div becomes a plain container; delete the beforeinput/input/compositionend repair machinery, --grid-selection/::selection, suppressContentEditableWarning. Window paste listener stays; guard moves to the input's focus. Flash stays on the board div. [tests + impl in progress]
5. Verify: real Firefox (headed, pbcopy) — Cmd+V loads Givens (CRITICAL: paste data on a readOnly input), invalid paste toasts, typing/chords/undo unchanged; Chromium a11y tree sanity (ux-reviewer).
6. Review, tidy (fold the test reshape so the history reads red → green), docs (import.md §2: focus-owning input, no focus indicator), hand off.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Deferred by Alix on 2026-11-16: skipped for now, revisit later. Repro attempt on branch task-13/paste-does-nothing: NOT reproducible in Playwright WebKit against the dev server or a production build (vite preview) — paste loads Givens correctly, toasts work, multiline paste works. Chrome is not installed on this machine, so Chrome/Safari real-browser behavior is untested. Playwright dispatches synthetic paste events, which may mask a real-browser-only cause. Alix's default browser is Firefox (installed on their machine) — test there when revisiting.

Reproduced by Alix on 2026-11-22 in a real browser: Firefox, on the live (production) site. Steps: clicked into the board, pressed Cmd+V with an 81-character puzzle string on the clipboard. Result, in Alix's words: "absolutely nothing happened". No Givens loaded and no toast appeared. Asked whether the board's pale-blue focus flash showed on click; the answer above doesn't separate that out, so confirm when revisiting. Lead, not yet verified: the paste handler is on a focusable non-editable div (src/ui/App.tsx:350, onPaste); check whether Firefox fires paste events on non-editable elements. Not yet implemented, per Alix.

Confirmed by Alix 2026-11-22: no pale-blue focus flash on clicking the board either, so the board may not be taking focus at all in Firefox — check focus before the paste event itself.

2026-11-22 follow-up (main session): REPRODUCED and CAUSE VERIFIED on branch task-13/paste-does-nothing. Real Firefox 160.0.1 (geckodriver 0.37.1, headed, puzzle on the real OS clipboard via pbcopy) against the production build (vite preview): clicking the board then Cmd+V fires keydown Meta/v, then a paste event on DOCUMENT with empty clipboardData; the grid's onPaste never fires; no Givens, no toast. The grid holds focus (document.activeElement is the grid, both before and after the click) — so the earlier 'no focus flash' observation is explained by the grid being auto-focused at mount (useEffect), not by broken focus. Scratch change (contentEditable={true} on the grid div) → paste fires on the grid WITH the full puzzle text, and the puzzle loads (24 Givens, no toast). Confirmed root cause: Firefox delivers paste events and clipboard text only to an EDITABLE target; the grid is a non-editable focusable div (src/ui/App.tsx). Chromium (Playwright, real input pipeline) pastes fine — matches 'works after task-3/4' across other browsers; jsdom synthetic paste on the grid cannot express Firefox's targeting, which is why all 440 tests pass.

Review round 1 (code-reviewer + ux-reviewer, scratch worktrees): 2 majors + 5 minors, 1 question.
- MAJOR (both): composition/dead-key text can still enter the editable grid — beforeinput can't cancel IME/dead-key composition; ux-reviewer OBSERVED in Chromium (CDP IME) that an accented char lands in a cell and survives digit entry, X, undo/redo and a fresh paste (only reload clears it); Firefox dead keys (Option+E/U/I/N) share the mechanism (reasoned; macOS blocked osascript keystroke sends). Sent to implementer.
- MAJOR (ux): selection highlight on digits is back — editable content ignores .cell user-select:none; Cmd+A and drag highlight digits in both browsers; breaks display.md cells-paint-no-background. Sent to implementer.
- MINOR (code): React contentEditable warning on every render — silence with suppressContentEditableWarning + comment once composition is settled.
- MINOR (code): the two page-aimed paste tests overstate what they prove (Firefox's pre-fix page paste carried EMPTY data; the tests paste full text and only exercise the window listener) — reword comments/names, keep assertions.
- MINOR (code): no test for a paste while the replace confirmation is open (behavior traced correct: focus on Cancel → guard returns; add a regression test).
- MINOR (ux): all cells now read as editable+"richtext" in Chromium's a11y tree; a Given reads as editable AND read-only; no ARIA remedy while contenteditable stays — recommend follow-up task + spec gap note.
- MINOR (ux): right-click menu now offers editing items; Paste from the menu imports (focus stays on grid) — arguably a bonus; question for Alix.
- Handoff items for main session: import.md §2 update (editable-for-paste grid, hidden caret + selection, no typed text), and record post-fix real-browser verification in notes.

Review round 2 (code-reviewer + ux-reviewer, scratch worktrees, branch tip 16a7fbd):
- Verified FIXED: composition text (normal case) — Chromium CDP IME: dead-key, CJK, multi-step compositions cleaned on compositionend; no stray nodes; focus/aria-activedescendant/Selected kept; arrows, digits, undo/redo, paste all work after. Selection highlight — Cmd+A and drag show no highlight (Chromium both schemes, real Firefox both schemes; ::selection computes rgba(0,0,0,0)); caret transparent. React warning suppressed. Page-aimed test wording corrected. New paste-while-dialog test guards the focus check (fails when the check is removed). Core flows re-verified in real Firefox: valid paste, invalid toasts, replace confirmation Esc/Enter, focus retention, typing, chords, undo.
- NEW MAJOR (both reviewers, independently): Cmd+A (or a drag spanning whole rows) followed by an IME/dead-key composition CRASHES the app to a blank page — uncaught NotFoundError: the composition's uncancellable beforeinput makes the browser delete React-owned .row elements; repair() then bumps row keys and React tries to remove rows that are gone; React unmounts the root. Observed in Chromium via CDP IME (7x NotFoundError, #root empty); reproduced in jsdom (row removed + text node → NotFoundError; row wrapped in a div → NotFoundError). Before the round-1 fix, the same steps left stray text but the app stayed alive — the crash is a regression introduced by the repair. Likely real-Firefox vector: Option+E/U/I/N dead keys over a Cmd+A selection (reasoned; scripted keystrokes can't produce dead keys).
- Round-2 minor: no test fires input/compositionend, so removing repair() leaves the suite green (a test would have caught the crash); and the new guard test lands green ('test:' not red — breaks AGENTS.md 'expected to fail on main'; acceptable as a guard, note in handoff).
- Everything else in round-1's checked-and-fine list still holds.

PIVOT (Alix, 2026-11-22): 'b' — hidden editable paste target. Round-2 crash (Cmd+A + dead-key/IME → blank page) closed the contenteditable approach: the repair bumps row keys and React removes rows the browser already deleted. The input design eliminates the whole class (no composition, no selection, no crash, no editable a11y announcement, no editing context menu). Test delta: 3 of the 5 approved tests reshape to the input mechanism (contenteditable-attribute test, beforeinput-on-grid test, caret-on-grid test); the 2 behavior tests (page-aimed paste, toasts) keep their shape. --grid-selection and the ::selection rule are deleted (nothing is selectable); --grid-caret moves to the input.

Review round 3 (pivot review; code-reviewer + ux-reviewer at c43efb6): both APPROVE WITH MINORS.
- Verified: mutation checks — dropping the paste focus guard fails 2, dropping readOnly fails 1, breaking aria-owns fails ~100, reverting preventDefault variants fails 1-2, dropping the input focus calls fails, removing role=grid fails many. Red→green per commit confirmed (e3f8d29: 5 red; 0f5565c: 3; 44f1d8e: 4; fixes green; the open-dialog guard test lands green by design).
- code-reviewer minors: (1) history holds the abandoned editable-grid approach — fixed in step-6 squash; (2) dead .grid:focus rule + its test — FIXED: .paste-target rule carries outline:none, test retargeted, .grid:focus deleted, comments refreshed; (3) two jsdom-toothless assertions (beforeinput value check, toHaveFocus after mouseDown) — comments added; (4) role=grid on an input is not allowed by HTML-ARIA, SR behavior unverified — see ux #1; (5) unconditional preventDefault will block the future I import field's mouse focus — recorded as a spec gap in import.md §2 (that task needs an exception).
- ux-reviewer minors: (1) a11y tree: Chromium IGNORES aria-owns on an input — rows/cells sit outside the grid node (invalid ARIA), table navigation lost, but aria-activedescendant still announces the selected cell (verified: after paste + arrows + 5 → 'Row 2, column 2, placed 5'), grid name + hint carry over; VoiceOver not verified — follow-up task + spec gap. (2) menu Paste not offered on a read-only input (same as main; not a regression) — note in import.md.
- Everything else observed in real Firefox + Chromium passes: paste flows, focus/flash, keys, no crash after Cmd+A + dead key, no highlight/caret/outline.

Merged to main 2026-11-22 (ff-only 5047ade..19d3d8c): suite 1227/1227 and typecheck clean on main. AC evidence: #1 paste-import tests (page-aimed + focus-owning input) + real Firefox 160 (headed geckodriver, real clipboard): Cmd+V loads 24 Givens; #2 real Firefox invalid paste shows both parse-error toasts, grid unchanged; #3 reproduced in real Firefox before the fix + verified cause in these notes; #4 test(import) commit 70134eb is red on main (7 failures: the TASK-13 set) and green at the fix.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: @claude
created: 2026-11-16T03:36:00Z

---

Deferred by Alix — not reproducible in Playwright WebKit (dev + prod build). Hypothesis: real-browser-only paste behavior (e.g. Safari not firing paste on non-editable elements). Firefox is Alix's default browser and is installed — test there next time.

---

created: 2026-11-22T18:09:00Z

---

2026-11-22: Alix reproduced it in Firefox on the live site — "absolutely nothing happened" (no Givens, no toast). Details in the notes. Alix asked not to implement yet.

---

author: @claude
created: 2026-11-22T18:41:00Z

---

Review round 1: 2 majors + 5 minors; majors sent to implementer

---

author: @claude
created: 2026-11-22T18:56:00Z

---

Round 2: majors from round 1 verified fixed; NEW major: Cmd+A + IME/dead-key composition crashes the app (blank page). Escalating the design decision to Alix.

---

author: @claude
created: 2026-11-22T19:16:00Z

---

Round 3 (pivot): approve with minors; a11y tree change (rows outside grid node in Chromium) becomes a follow-up task request; micro-fixes applied.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fixed pasting-a-puzzle-doing-nothing in real Firefox: Firefox hands paste events and clipboard text only to an editable target, so the old paste handler on a non-editable grid div never ran. The grid's keyboard focus now lives on a hidden read-only input (role=grid, aria-owns the board) that receives the paste; paste is handled on the window while the input has focus. An earlier contenteditable approach was abandoned after review found real-browser landmines (composition text, selection highlight, a Cmd+A+dead-key crash); the pivot removed that whole class (readOnly blocks all browser edits). Mouse presses never move focus; the flash, digits/chords/undo, and 'no focus indicator' look are unchanged; --grid-caret token added to both schemes. import.md §2 documents the paste target and focus rules. Follow-ups recorded: screen-reader grid-tree limitation (Chromium ignores aria-owns on an input; VoiceOver untested) proposed as a new task; the future I import field needs a mousedown exception.
<!-- SECTION:FINAL_SUMMARY:END -->
