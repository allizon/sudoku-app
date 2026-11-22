---
id: TASK-13
title: Pasting a puzzle into the grid does nothing
status: To Do
assignee: []
created_date: '2026-10-26T01:31:00Z'
updated_date: '2026-11-22T18:10:00Z'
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
- [ ] #1 Pasting a valid ◆PUZZLE into the empty grid with Cmd+V or Ctrl+V loads its ◆GIVENs, as in task-4 (import.md)
- [ ] #2 Pasting invalid text into the empty grid shows the parse-error toasts again
- [ ] #3 The bug is reproduced in a real browser before the fix, and the cause is written in the task notes
- [ ] #4 A test that fails on 46f49f1 covers the cause, so the suite would catch it next time
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Deferred by Alix on 2026-11-16: skipped for now, revisit later. Repro attempt on branch task-13/paste-does-nothing: NOT reproducible in Playwright WebKit against the dev server or a production build (vite preview) — paste loads Givens correctly, toasts work, multiline paste works. Chrome is not installed on this machine, so Chrome/Safari real-browser behavior is untested. Playwright dispatches synthetic paste events, which may mask a real-browser-only cause. Alix's default browser is Firefox (installed on their machine) — test there when revisiting.

Reproduced by Alix on 2026-11-22 in a real browser: Firefox, on the live (production) site. Steps: clicked into the board, pressed Cmd+V with an 81-character puzzle string on the clipboard. Result, in Alix's words: "absolutely nothing happened". No Givens loaded and no toast appeared. Asked whether the board's pale-blue focus flash showed on click; the answer above doesn't separate that out, so confirm when revisiting. Lead, not yet verified: the paste handler is on a focusable non-editable div (src/ui/App.tsx:350, onPaste); check whether Firefox fires paste events on non-editable elements. Not yet implemented, per Alix.

Confirmed by Alix 2026-11-22: no pale-blue focus flash on clicking the board either, so the board may not be taking focus at all in Firefox — check focus before the paste event itself.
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
<!-- COMMENTS:END -->
