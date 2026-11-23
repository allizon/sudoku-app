# Sudoku App — Learning Log

A running record of how this project is being planned and built, kept to learn from the *process*, not just ship the app.

**Why this project exists (the real goal):** practice using AI agentic tools for app development, specifically getting better at (1) thinking through and writing specs, and (2) breaking work down into manageable, orderable chunks. Agents mostly drive the implementation; Alix may do some hands-on work.

Each entry: what we did, what was decided, and what we learned about specs/breakdown. When an agent's output goes sideways, trace it back to the spec or the chunk and note it here.

---

## 2026-10-23 — Reframing the project

**Where things stood**
- Existing note (`alixnotes/1. Projects/Sudoku App.md`, created 2026-08-26) was dormant. Alix's assessment: "not a spec, it's barely a project sketch."
- `sudoku-app/` folder is empty; no code yet.

**Decided**
- The learning goal is agentic development practice; sudoku is the practice field, chosen because it's the most enticing project available. Fun matters.
- Focus skills: spec-writing and work breakdown, which also apply to Alix's day job as an engineering manager.
- Agents mostly drive; planning matters more than hands-on coding.
- Keep this log in the project folder.

**Working principles (Alix's own words)**
- Keep particular tasks pretty focused when possible; bigger chunks are sometimes necessary.
- Goal: make the work plan detailed *without being micro-manage-y*.

**Inconsistencies found in the sketch (unresolved)**
- sudoku.com is listed as the seed-puzzle source under "Decisions locked," but called a "source of LAST resort" under "import specifics."
- Color semantics: "Open questions" already narrows it (a single toggle color in v1), but "Actions" still lists "Decide color semantics."
- "In (QI / cheap)" vs. "In Q1" — typo or meaning?
- "Which technique set should the keyboard support first?" — the question itself is unclear.

**Open questions to carry forward**
- Where is the line between a scope note and a spec? (A test to apply to every chunk.)
- What makes a chunk "manageable" for an agent vs. for an experienced engineer?
- What separates "detailed" from "micro-manage-y" in a work plan?

**Next**
- Grill-me session on the spec, one branch at a time (keymap, data model, import, feedback).

## 2026-10-23 — Grill-me session, branch 1: how tasks get written

**Q1: Of *what*, *how*, and *done*, which get specified up front?**
- Agreed: spell out *what* (player-facing behavior) and *done* (acceptance criteria an agent can check on its own, ideally tests) in full. Leave *how* open apart from a short list of constraints.
- Alix: will eventually want to give direction over the code, but likely as suggestions *afterwards*, not up front, and possibly by pointing other skills (e.g. review skills) at the repo.
- Observation (Claude): this makes code review a planned phase of the loop rather than an afterthought. Worth deciding when it happens (per chunk? per milestone?).

**Q2: Stack — the one *how* decided up front?**
- Decided: TypeScript, Vite, Vitest, test-driven development.
- Alix, on framework: torn between Angular and React/Next.js. Wanted to learn Angular for work, but that's now less likely; work already uses React.
- Alix's idea: make the "back end" (game logic, even though it's all one app) usable by either framework, as an experiment/comparison.
- Observation (Claude): Next.js adds server-side features a local-only app doesn't need; plain React + Vite is the lighter React option. A framework-free core is good design regardless; a second UI is a scope question (see Q3).

**Q3: Second (Angular) UI — in parallel or later?**
- Decided: later milestone. Start with React.
- Constraint carried forward: the core may not import any UI framework (enforce with a lint rule or test).
- Alix: had suggested Next.js so it could deploy to their Vercel instance; also has their own hosting service. Still just for personal use. The goal is not being tied to one computer to use it.
- Observation (Claude): a static Vite build deploys to Vercel or any static host, so hosting doesn't require Next.js. But "not tied to one computer" raises a data question: localStorage is per browser (see Q4).

**Q4: Does state need to follow Alix across devices?**
- Decided: no — keep state in app/browser storage, per device. Static deploy to any host.
- Carried forward (proposed, not yet confirmed as a spec constraint): saved state goes through a single storage interface in the core, so sync could be added later by swapping one module. Manual portability via puzzle strings / exported game state.

**Q5: In the TDD loop, who writes tests and where does Alix step in?**
- Decided (as an experiment): Alix writes plain-language acceptance criteria (Given/When/Then) → agent writes failing tests → Alix approves the tests before implementation → agent makes them pass.
- Alix: likes it because "part of this is about refining my ability to define the work"; agrees it might get tedious — "we'll see."
- Watch for: does the test checkpoint feel tedious on small chunks? Note when it does, and when it catches a misunderstanding.

## 2026-10-23 — Branch 2: what gets built first

**Q6: What's Milestone 1?**
- Proposed M1: paste import, grid with locked givens, keyboard play (arrows, digits, N toggle, delete), candidates, conflict flag, undo/redo, autosave, deployed. Out: coloring, "solution checking," timer, streaks, other import formats.
- Alix: mostly agrees, but "solution checking" has to be in M1 — if it means "I have solved the puzzle successfully" or even "this number is in a correct cell."
- **Lesson: the term "solution checking" was ambiguous.** Claude used it to mean legal-but-wrong flagging (the sketch's "wrong-solution-flag"); Alix read it as possibly including puzzle-complete detection. Two readers, one term, two meanings — exactly the kind of gap an agent would fill with a guess.
- Alix's response: pause and nail down terminology in a domain-modeling session before continuing.

## 2026-10-23 — Terminology (domain-modeling), feeding `CONTEXT.md`

- Started `CONTEXT.md` at the repo root: a glossary only, no implementation details. Terms are added as each one is resolved.
- Checked `alixnotes/Sudoku Concepts.md` (solving-technique terms, nothing about app feedback) and `Sudoku App — Keymap.md` (empty).

**Q7: What did "solution checking" actually mean?**
- Split into Conflict (duplicate in row/col/box), Mistake (no Conflict, but doesn't match the Solution), and Solved (full grid, Givens intact, no Conflicts).
- Key point: Solved is detectable *without* knowing the Solution; only Mistake requires one.
- Added to glossary: Given, Solution, Conflict, Solved.
- Alix on Mistake: "I'd rather know when I enter the candidate that it's wrong." Decision: spec it out, then decide M1 vs. M2.
- Open: "candidate" there may mean a placed digit or a pencil mark; these lead to very different features (see Q8).

**Q8: Mistake on a placed digit or on a candidate?**
- Alix: meant a *placed* digit. Flagging candidates would reveal the answer.
- Rejected: flagging when the player removes the correct candidate. Alix: "I don't think I like that idea."
- Added to glossary: Mistake (placed digits only; candidates are never compared to the Solution).
- **Lesson:** Alix said "candidate" while meaning "placed digit" — in a single sentence about the very feature being defined. Even the spec's author slips between terms; a glossary is how the agent (and Alix) catch it.
- M1 vs. M2 for Mistake still to be decided once it's specced.

**Q9: What do Center marks and Corner marks mean?**
- Decided: follow the common convention. Center mark = "this cell could be this digit"; Corner mark = Snyder notation, "this digit must go in one of these marked cells in the box." Alix: the swapped version in `Sudoku Concepts` was a misunderstanding.
- Decided: "Candidate" is the umbrella term for both.
- Alix: hasn't yet been able to use Snyder notation — "one of the impetuses behind building this app."
- Added to glossary: Candidate, Center mark, Corner mark.
- Observation (Claude): that makes Corner marks a third reason to build, alongside keyboard and coloring, and a strong M1 candidate. It also means "N toggles fill/notes" now has three modes to cover (see Q10).

**Q10: How does the keyboard reach the three modes (fill, center, corner)?**
- Decided: `N` is a three-way sticky toggle (fill → center → corner → fill), current mode always visible.
- Decided: digits are identified by physical key, not typed character (Shift+1 sends `!` on many layouts).
- Alix's change to the proposal: instead of Shift+digit / Ctrl+digit, use letter chords — **C + digit = Center mark**, **S + digit = Corner mark (Snyder)**.
- Carried forward from proposal: avoid Cmd+digit (the browser owns it on macOS).
- Observation (Claude): letter chords are less standard than modifier keys, so they need edge cases spelled out (held-key repeat, lost focus, C/S pressed alone). See Q11.

**Q11: Letter-chord edge cases**
- Agreed, all six:
  1. A chord lasts while the letter is held (hold C, press 1/4/7 → three Center marks toggled).
  2. C or S pressed alone does nothing — *for now*.
  3. Auto-repeat from a held letter is ignored.
  4. Losing window focus releases the chord.
  5. A chord overrides the sticky mode for that keypress only; the sticky mode is unchanged.
  6. C and S held together → neither applies; digits do nothing.
- Alix on #2: hadn't considered bare C for color; will pick another letter for color if/when it comes up.
- Observation (Claude): decisions are accumulating only in this log. They need a home in the spec (see Q12).

**Q12: Where does the spec live, and who drafts it?**
- Decided: the repo is the source of truth. Proposed shape: `CONTEXT.md` (glossary), `LEARNING-LOG.md` (story), `AGENTS.md` (standing rules for every task), `docs/spec/*.md` (one file per feature area, plus `milestones.md`). Files are created as they're needed.
- Decided: spec drafting happens Q&A style — Claude asks, Alix answers, Claude writes it down, Alix reviews. Alix: "that's likely how I'd do it in a 'real world' scenario."
- Started `docs/spec/keymap.md` from the decisions in Q10–Q11; remaining sections marked _Open_.
- The vault's `Sudoku App — Keymap` note is still empty; it could become a pointer to the repo (Alix's call).

**Q13: A digit in fill mode on a non-empty cell**
- Agreed: Given → nothing; same digit → removed (toggle); different digit → replaces; Candidates only → digit placed, Candidates hidden (not deleted) and restored if the digit is removed.
- Agreed: in center/corner mode or with a chord, a digit press on a filled cell does nothing.
- Why hidden-not-deleted: a wrong placement shouldn't wipe out Candidates the player worked out — consistent with "no penalty."
- Written into `keymap.md` §7.

**Q14: What do Delete/Backspace clear?**
- Agreed: clearing follows the active mode, as digits do (fill → placed digit; center/`C` → Center marks; corner/`S` → Corner marks). Nothing on a Given.
- Alix: fully resetting a cell is "pretty rare," but added **`X` = clear everything from the cell and start over.**
- Letters now spoken for: `N`, `C`, `S`, `X`.
- Written into `keymap.md` §5.

**Q15: Undo/redo — keys and granularity**
- Agreed: standard Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, Ctrl+Y. One step per grid change; selection moves and mode changes aren't undoable; undo restores exactly; history survives refresh; a new change discards redo.
- Alix on chords: one step per digit — "if I've gone C-1-2-3, then we should undo C-3-2-1 in order."
- Why persist history: without it, a refresh would be a hidden penalty.
- Written into `keymap.md` §6.

**Q16: Movement**
- Agreed: arrows move one cell; same-row/same-column wrap; Givens are selectable; always one selected cell (row 1, column 1 at start); no letter-key movement.
- Agreed: multi-cell selection is pushed to a later milestone, even though it would help Snyder marking; start with one cell at a time.
- `keymap.md` now has every section decided (§4 written; added §8 reserved keys and §9 not-in-this-version). Awaiting Alix's review.
- Observation (Claude): the keymap went from one line in the sketch ("N toggles note/fill") to nine sections in about an hour of Q&A, and most of the new content is edge cases. That ratio is probably typical for an agent-ready spec.

## 2026-10-23 — Repo setup and development process

- Repo initialized on `main` (matching Alix's other repos: local identity, Node `.gitignore` adapted for Vite, `.nvmrc` 24.15.0, README). First commit `0dbb761`, pushed to https://github.com/allizon/sudoku-app.
- Practical note: the sandbox on Alix's computer can't reach GitHub over SSH, so Claude pushes from its own workspace (via a git bundle).

**Branching and merging**
- Alix: as the only human on the project, doesn't need PRs to get work into `main`. Agents must work in branches or worktrees; once Alix approves the work, it can be merged straight to `main` without a PR.
- Open: what "approve" consists of, and what has to be true before a merge (see next question).
- Decided (as an experiment; "we can always go back to PRs later"): two checkpoints per chunk — (1) approve tests before implementation, (2) a "ready to merge" handoff afterwards: what changed, test results, anything the agent decided that the spec didn't cover, and a pointer to the diff.
- Alix's inclination for merge style: squash merges. Discussing trade-offs.
- Decided (as an experiment): **fast-forward merges** to start. Alix: "that process is new to me, so I want to see how it feels." Squash stays an option to revisit.
- Consequence: every branch commit lands on `main`, so commit hygiene on branches matters (see next question).

**Commit conventions on branches**
- Agreed: one commit per TDD step — `test:` (approved, failing tests) → `feat:`/`fix:` (passes) → optional `refactor:`. Conventional-commit style, as in Alix's other repos, with the spec section named (e.g. `feat(keymap): mode-aware clearing (§5)`).
- Agreed: no wip/typo commits; the agent tidies the branch, rebases onto `main` before the handoff, and merges with `--ff-only`.
- Alix: OK with `test:` commits failing on `main` temporarily — the red → green history is worth it. (If bisecting later, `git bisect skip` those commits.)

**`AGENTS.md` (process half)**
- Written earlier than planned, while the process was fresh, so the first real task can test whether it works. `CLAUDE.md` is one line, `@AGENTS.md`, as in `draft-zero`.
- Contents: sources of truth (`CONTEXT.md`, `docs/spec/`), stack, the core boundary, the 7-step task workflow with a checkpoint per step, and commit conventions. Feature behavior stays in `docs/spec/`.
- Claude's own call, flagged for review: ask about spec gaps that affect tests during the test step; record smaller ones as "spec gaps" in the handoff.
- Left out on purpose: the single storage interface (still unconfirmed), and commands (no `package.json` yet — the environment should be the source of truth for those).
- Awaiting Alix's review before committing — the first use of the "approve, then merge" flow, applied to the process doc itself.
- Alix's review:
  1. Spec-gap rule (ask if it affects tests; otherwise record in the handoff): approved.
  2. Branch naming `<area>/<short-slug>`: fine for now. Alix will likely adopt **Backlog.md** (https://github.com/MrLesk/Backlog.md/) for repo-local issue tracking; branch names should then tie to its tickets. Installing it is likely the next task.
  3. Single storage interface: add it as a rule now, even though its details aren't worked out. Now confirmed (supersedes "proposed" in Q4).
- Backlog.md install deferred to Alix's computer: the npm registry is blocked from both Claude's workspace and the computer's sandbox.

## 2026-10-23 — Agent personas

- Alix wants different agent personas for different parts of the process, each "really focused in on their jobs." First ideas: a TypeScript pro, a React pro, a code reviewer ("preferably fairly antagonistic"), a UI/UX pro. Unsure what else is needed. Has barely used personas; wants guidance on best practices and setup.
- Setup: Claude Code subagents, one Markdown file each in `.claude/agents/`; `description` decides when it's used, `tools` limits what it can do, each runs in a fresh context.
- Guidance discussed: focus comes from a narrow job, a defined output, and restricted tools more than from persona framing; a reviewer's independence (fresh context, sees only spec + diff) matters more than its tone; every agent is a file to maintain, so start small.
- Decided: organize agents **by workflow step, not by technology**, "especially to start while I'm figuring out what I'm doing with them." Proposed set: test-writer (step 2), implementer (steps 4–5; carries the TypeScript/React expertise), code-reviewer (adversarial, read-only, before step 6), ux-reviewer (UI chunks only, read-only).
- Why separate test-writer from implementer: one agent writing both tends to write tests that fit the code it already has in mind.

**Who coordinates the agents?**
- Agreed: a main session coordinates and dispatches each agent; Alix keeps the two checkpoints (approve tests, approve merge).
- Alix: code-reviewer findings go back to implementer automatically, but the issues found and their resolutions are logged. "I would indeed like to be able to see what the discussion looks like, but don't need to be involved with every bit of it (just like a real manager!)"
- Open: where that review record lives, and when a back-and-forth escalates to Alix.
- Decided: the review record lives in the task's Backlog.md ticket (until it's installed, `docs/reviews/<branch>.md`), one short entry per round: each finding, its severity, and fixed/declined with a reason. The checkpoint-2 handoff summarizes it.
- Decided escalation rules: (1) at most two review rounds, then remaining major findings go to Alix; (2) findings the implementer declines are listed at checkpoint 2; (3) spec contradictions (reviewer says code is wrong per spec, implementer says the spec is wrong) go to Alix immediately — they're spec gaps, not for agents to settle.

**Drafts written (uncommitted, for Alix's review alongside the Backlog.md install)**
- Agent files: `test-writer.md`, `implementer.md`, `code-reviewer.md`, `ux-reviewer.md` — parked in `_drafts/claude-agents/` because remote tools can't write into `.claude/`; Alix moves them to `.claude/agents/`. Reviewers have no edit tools. Each ends on a checkpoint; the reviewers' checkpoint requires checking every relevant rule before an empty findings list counts.
- `AGENTS.md`: new "Agents" section (who does which step); workflow grew from 7 to 8 steps with a **Review** step (5); handoff now includes a review summary with every declined finding; new "Review record" section.
- Claude's own calls, flagged for review: the implementer may not change approved tests (it stops and reports instead); the ux-reviewer's five review areas (keyboard, visible state, feedback, accessibility, clarity), with WCAG AA as the contrast bar; reviewers flag disagreements with the spec as "spec questions."

## 2026-10-24 — Backlog.md installed, agent files moved

- Alix installed Backlog.md, moved the agent files to `.agents/claude-agents/`, and pushed everything to origin.
- Backlog.md config: `task_prefix: "task"`, statuses To Do / In Progress / Done, `auto_commit: false`.
- `backlog init` appended a `<CRITICAL_INSTRUCTION>` block to `AGENTS.md`: run `backlog instructions overview` at the start of each conversation, read task-specific guides before lifecycle actions, and change tickets only via the `backlog` CLI, never by editing their files.
- Observations (Claude), raised for discussion:
  - `AGENTS.md` says the subagents live in `.claude/agents/`, which is where Claude Code looks for them; they're now in `.agents/claude-agents/`.
  - History has a merge commit (`d9e0ad1`): the Backlog.md commit landed on `main` while `agent-personas` was open, so a fast-forward wasn't possible without a rebase first. Also one commit with the message `[agent-personas] -m`.
  - The Backlog.md rule "only via the CLI" affects the review record: agents must write review rounds into tickets with `backlog` commands. Claude's cloud workspace can't run the CLI (npm is blocked), but local sessions can.
- Alix's responses:
  - `.agents/` was deliberate: Alix wants the setup to be agent-agnostic. Asked whether the docs should point at `.agents/` instead.
  - On the merge commit: "I didn't do the process right, that's on me. New mistakes next time!"
  - On the Backlog.md block: asked for a recommended fix.
- **Lesson:** the first time the process met real work, the human skipped a step (rebase before merge). The checkpoints only work if they're actually followed — for people as much as for agents.

**Fixes (branch `tooling/agents-dir-and-backlog`)**
- `.agents/` is the agent-agnostic source of truth for agent definitions; Claude Code reads them via a `.claude/agents → ../.agents/claude-agents` symlink (Alix created it). `AGENTS.md` now points at `.agents/`.
- The main session owns all Backlog.md ticket operations, including the review record; subagents skip the Backlog.md workflow. Written in our "Agents" section, outside the Backlog-managed block so upgrades won't overwrite it.
- Review record: written into the ticket via the `backlog` CLI by default; when the CLI is unavailable (cloud sessions), `docs/reviews/<branch>.md` on the branch, flagged in the handoff. Alix: will work *mostly* on the Mac, sometimes in cloud sessions — hence the fallback.
- Branch naming: `task-<n>/<short-slug>`, from Backlog.md's `task` prefix.
- Backlog tickets added to "Sources of truth" as the home of tasks and acceptance criteria.
- This change itself went through a branch and the merge checkpoint.

## 2026-10-24 — Branch 3: feedback (`docs/spec/feedback.md`)

**Conflict behavior**
- Proposed and not objected to: mark every cell involved (placed digits strongly, Givens lightly); Conflicts are live, recalculated after every change; Conflict takes priority over Mistake; candidates are never Conflicts. Written into `feedback.md` §2.
- Alix: relies on current apps removing candidates after a placement — "mainly for removing tedium (and potential mistakes later in the puzzle)." So candidate elimination is a real M1 need, not an assist to defer.
- Open: Alix said "after a *successful* placement." Does successful mean conflict-free, or correct per the Solution? (See next question.)

**Which placements trigger Elimination?**
- Options: (a) any placement, (b) any conflict-free placement, (c) only placements matching the Solution.
- Decided: **(b)**. (c) would leak Mistakes (no removal = wrong digit) and depend on the solver; (a) would rearrange the grid around a Conflict.
- Agreed: remove both Center and Corner marks of the digit from the placed cell's Peers; placement + Elimination is one undo step; removing/replacing the digit later (not via undo) doesn't restore Candidates; always on, no setting in M1.
- Added to glossary: **Peer**, **Elimination**. Written into `feedback.md` §3; `keymap.md` §6 now points to it for the undo rule.
- **Lesson:** "successful" was a third hidden term. Each adjective in a requirement ("successful," "correct," "wrong") is a candidate for a glossary entry or a decision.

**Mistakes: behavior and milestone**
- Proposed and not objected to: flagged immediately on placement; visually distinct from Conflicts; live (re-evaluated after every change); blocks nothing; when there's no known Solution, no Mistakes are shown and the app says checking is unavailable.
- Decided: **Mistakes are in M1.** This brings a solver and import-time handling of puzzles with no or multiple solutions into M1 — to be specified in `import.md`.
- Written into `feedback.md` §4.

**What happens when Solved?**
- Agreed: clear on-screen announcement; grid locks; selection and movement still work; undo still works and unlocks; Solved state survives refresh.
- Alix: "I wouldn't mind a *little* pizzazz to the 'solved' message, but confetti isn't necessary :)" — exact treatment left as a design decision; motion must respect reduced-motion.
- Dependency recorded: "Solved never contains a Mistake" holds only if every puzzle with a known Solution has exactly one solution; `import.md` must guarantee it.
- `feedback.md`: all sections decided, awaiting review.

## 2026-10-24 — Branch 4: import (`docs/spec/import.md`)

**Validation at import**
- Decided: solve every puzzle at import; accept only puzzles with exactly one solution. Alix: "I don't want multi-solution puzzles."
- Rejection order: unparseable → conflicting Givens → no solution → multiple solutions; each with a specific message.
- Decided: import can wait for the solve (no background thread).
- Written into `import.md` §3; Sample A carried over from the sketch as §4.
- Claude checked Sample A by exhaustive search: exactly one solution; the permalink form is the same puzzle. Both forms and the solution added to §4 as fixtures.

**Paste formats in M1**
- Conflict found in the sketch: `-` means "empty" in Sample A's notation but is also a border character in grid-style text.
- Agreed: one rule — strip whitespace and commas, expect 81 characters; `1`–`9` Givens; `.`/`0`/`-` empty; anything else is a parse error with character and position. Covers 81-char strings, row-by-row text, and comma/space variants.
- Out of M1: bordered grids; `.sdm` bundles. Alix wants `.sdm` in a future milestone.
- Alix hadn't heard of `.sdm` — though it was in the sketch's format list. Written into `import.md` §2.
- Observation (Claude): a spec can accumulate requirements nobody actually chose. Possible check for future specs: "who wanted this, and why?"

**Replacing the current game**
- Agreed: one game at a time in M1 — Alix: "one-game-at-a-time is perfect."
- Proposed and not objected to: confirm before replacing an unfinished game; no prompt if Solved or empty; fresh game state on import; a rejected import changes nothing. Written into `import.md` §5 (renumbered).

**Starting an import from the keyboard**
- Gap found between spec files: `keymap.md` promises full keyboard play, but nothing said how an import starts.
- Agreed: paste (Cmd/Ctrl+V) on the grid imports the clipboard; `I` opens a visible import field; the replace confirmation is keyboard-driven with focus on cancel. Written into `import.md` §2; `I` added to reserved keys in `keymap.md` §8.
- Alix asked whether there's a service to fetch puzzles automatically, or a good source to link to from the app.
- Claude's research (2026-10-24): free JSON APIs exist (YouDoSudoku, Dosuku at sudoku-api.vercel.app) and include solution and difficulty, but top out around "hard" and add a network dependency. The Sudoku Exchange puzzle bank (github.com/grantm/sudoku-exchange-puzzle-bank) has several hundred thousand puzzles, stated free of copyright, rated with Sukaku Explainer; "Diabolical" = rating 5.0+. One puzzle per line: hash, 81 digits, rating.
- Decided: **built-in puzzles from the Sudoku Exchange bank in M2** (Alix: "number three sounds fantastic"). Recorded in `import.md` "Not in this version" with the source details.
- `import.md`: all sections decided, awaiting review. `feedback.md` cross-references now point at `import.md` §4.

## 2026-10-24 — Milestones (`docs/spec/milestones.md`)

- Observation (Claude): M1 had roughly doubled since the first sketch (Corner marks, Elimination, Mistakes, solver all added). Proposed one milestone with a "first playable" point partway through.
- Alix's alternative: a **Milestone 0** — a board that's keyboard-traversable, with all keys and input methods *working*, but not solvable: nothing is checked. "Just to make sure everything is working together correctly." M1 then makes it playable/solvable and adds feedback, undo, etc.
- Observation (Claude): this is a walking skeleton / tracer bullet — it proves the whole stack end to end before any game logic. Exact M0 boundary still to settle.
- Agreed M0: project setup + core boundary test, deployed, grid rendering, the whole keymap except undo, Givens unchangeable, paste import with parsing only (no validation).
- Agreed M1: undo/redo, import validation, `I` field + replace confirmation, all feedback (Conflicts, Elimination, Mistakes, Solved), autosave.
- Three boundary calls confirmed: undo in M1 (it's history, entangled with Elimination and autosave); paste in M0 minus validation; deploy in M0.
- The "first playable point" idea is no longer needed — M0 plays that role.
- `milestones.md` drafted with M0, M1, M2 (built-in puzzles, library, `.sdm`; coloring open), and a "Later" list.

**Deploy target**
- Decided: **Vercel**, via its GitHub integration — every push to `main` auto-deploys. Alix: that auto-deploy isn't available with their own hosting provider.
- Consequence: Alix's merge approval is now also the release decision. Added to `AGENTS.md` step 8 so agents know pushing `main` ships.

---

_The entries from here to "2026-10-25 — Moving to Claude Code" were written afterwards from the written records: Backlog.md tickets (descriptions, review records, final summaries), commit messages, and spec diffs. Things said only in conversation and never written down aren't here. Quotes from Alix are only included where a record quotes them._

## 2026-10-24 — From milestones to tickets

- Milestones M0–M2 entered into Backlog.md (`d873ef4`); M0 split into task-1 to task-8 (`9f99822`), later joined by task-9 (Vercel setup, Alix's own), task-10 (grid size and color schemes) and task-11 (focus flash).
- Tickets labelled `afk` (an agent can do it alone) or `hitl` (needs Alix, e.g. connecting Vercel in its dashboard).
- Each ticket names its dependencies, so Backlog.md shows the order: task-1 first, then deploy, selection, and paste in parallel, then fill mode, then modes, chords, and clearing.

**Glossary and spec changes made while writing the tickets**
- "Puzzle" replaces "game" everywhere; new terms: Placed digit, Selected cell, Entry mode (`57feae2`), later Sticky mode and Entry mode line (`6cc6281`).
- Keymap §1: the mouse is allowed but never required; clicking a cell selects it (`9f99822`).
- Keymap §5: Delete never removes hidden Candidates; only `X` does (`9442219`).
- M0 paste rules: paste only onto an empty grid; errors and the refusal appear as a top-right toast, as an interim choice.
- New spec file `display.md`: grid size cap, light/dark schemes with a mouse-only toggle, where the Entry mode line goes (`0711e14`, `c6a5031`). Every color comes from a CSS token so a future skin can restyle the app (`e2ac312`).
- Writing convention: glossary terms are marked ◆CAPITALS in specs, tickets, and guides; code, tests, and commit messages stay plain (`912d261`). This log was left out of that change.
- Observation (Claude): writing tickets turned up questions the specs hadn't answered (mouse use, Delete on hidden Candidates, grid size, dark mode). Breaking the work into tasks is also a review of the spec.

## 2026-10-24 — task-1: scaffold and core boundary

- First task through the full 8-step workflow. The main session set up the toolchain (npm scripts, Vite, Vitest, strict TypeScript) before test-writer started, so the tests had something to run on.
- Alix approved the tests; decisions made then: Node built-ins and type-only imports count as boundary violations; DOM globals are flagged in `src/core/`; the storage interface will live in `src/core/` with the browser implementation outside it.
- Two review rounds, five major findings, all in the boundary checker (template-literal imports, triple-slash references, globals reached through `globalThis`/`self`). Fixed by adding a second check: `src/core/` is also type-checked with no DOM or Node types.
- A reviewer asked a spec question about commit scope for setup work; Alix settled it: `(setup)` / `(§M0)`.
- UX review raised three questions for later: grid size cap, dark mode, where the Entry mode line goes. These became `display.md` and task-10.
- Observation (Claude): every major finding was about the tool that enforces the architecture rule, not about the grid. An adversarial reviewer will dig into wherever the code is most complicated, and that won't always be where the product risk is.

## 2026-10-24 — task-9 and task-2: deploying

- Alix connected the repo to Vercel (task-9, `hitl`). task-2 checked it: GitHub showed "Vercel: success" for a push to `main` with no manual step, and the live site served the same files as a local build. Production: https://sudoku-app-navy.vercel.app/.
- Review: the README claimed the type-check runs on every deploy, but nothing in the repo made that true. Fixed with `vercel.json` pinning the build command (`a6b2b60`). The record notes the main session made this fix itself rather than sending it to implementer, "given size" — a small departure from the workflow.
- No tests: a README and config-only task.

## 2026-10-24/25 — task-4: paste import (parsing only)

**Settled with Alix at the tests checkpoint** (all spec gaps)
- Fixture puzzles: `fixtures/puzzles/puzzle-{1,2}.txt` with solutions, built by `scripts/generate-puzzle.py`.
- Error wording: "unexpected 'x' at row R, column C"; "found N cells, expected 81"; both errors at once → two toasts, count first.
- Refusal text, toast lifetime (10 s, click to dismiss, stacked), no toast on success, 81 empty cells don't count as loaded.

**Review**
- Round 1: two majors, both about focus: clicking a toast moved focus off the grid, so the next paste silently did nothing; and the grid wasn't focused on load, so the first Cmd+V did nothing. Fixed, Alix choosing how in several places (grid focused on load, Escape dismisses toasts, one shared announcement area for screen readers, invisible characters named by code point).
- Round 2: no majors. Two minors declined because they contradicted earlier choices of Alix's (toasts covering the grid on narrower windows; positions past row 9), so they went to Alix in the handoff.
- Alix's decisions after round 2: toasts move below the grid when there's no room beside it; a bad character past cell 81 is "after the 81st cell"; a visible "Paste a puzzle to start" hint; a softer red for the refusal toast.
- task-11 (replace the always-on focus ring with a one-second pale-blue flash) was folded into task-4 at Alix's request, then got its own one-round review.

**Lesson: decisions were piling up in the ticket, not the spec.** By the end of task-4, a dozen behavior decisions existed only in ticket notes and the handoff. Alix: "yes, add them to the spec to keep it up-to-date." They went into `import.md`, `milestones.md`, and `keymap.md` (`d44e63e`), and the rule since then is that settled behavior is written into `docs/spec/` on the task's branch. Otherwise a later task (e.g. the M1 replace dialog, which also uses Escape) could be built without knowing about them.

- Observation (Claude): the escalation rule worked as designed. Agents declined findings that clashed with Alix's earlier choices rather than overriding them, and Alix then changed two of those choices once the reviewers' evidence was in front of them.

## 2026-10-25 — task-3: Selected cell and movement

- One review round, two majors, both fixed: an accepted paste didn't reset the selection to row 1, column 1 (the existing test for it couldn't fail), and screen readers weren't told which cell was selected.
- Modified arrows (Shift/Alt/Ctrl/Cmd) now do nothing and are left to the browser, since keymap §9 puts Shift+arrow off until later.
- Declined minors flagged for Alix: the selection ring's size on small cells; no dark scheme yet; "no cell background" will clash with future Conflict/Mistake tints.
- Observation (Claude): a test that couldn't fail is a pattern now seen in task-3 and task-4. Reviewers catch these; the test-approval checkpoint doesn't, because a test's name can read correctly while its assertion checks nothing.

## 2026-10-25 — task-5: fill mode

- Keymap §1 grew during the task: numpad digits count, Ctrl/Alt+digit and key repeat are ignored (`0fdd370`). code-reviewer flagged the spec edit as made without approval; declined, because the main session made it on Alix's instructions. The process check fired even though nothing was wrong.
- ux-reviewer: Placed digits and Givens differ only by weight in forced-colors mode. Fixed by making Placed digits italic — then Alix had the italics dropped (`d059731`), so that finding is open again.
- Observation (Claude): a reviewer's fix can be a design choice in disguise. The italics answered an accessibility finding but changed how the grid looks, which is Alix's call.

**After merging: paste broke in production (task-13)**
- After task-5 was deployed, pasting into the empty grid on the live app did nothing — no puzzle, no toast. All 440 tests still passed. Filed as a high-priority bug; cause not yet known.
- **Lesson:** the tests run in a simulated browser (jsdom), and the agents' summaries said so each time ("not exercised in a real browser"). task-13 is the first time that gap let a regression reach production. Its acceptance criteria require reproducing the bug in a real browser and a test that would have caught it.

**task-12 written: confirm before replacing a puzzle**
- Open point for Alix before tests: `import.md` §5 asks for confirmation only once a digit or Candidate has been entered; Alix had described the trigger as "non-empty cells," which could include Givens.
- Observation (Claude): the same kind of gap as "solution checking" and "successful" earlier — an everyday phrase standing in for a precise rule.

## 2026-10-25 — task-10: grid size and color schemes

- Introduced `Store` (`src/core/store.ts`), the single storage interface, with the browser implementation in `src/storage/`. The color scheme is the first saved state.
- Spec question settled by Alix: a dark-scheme player saw a light flash on every reload. A small read-only script in `index.html` now reads the saved scheme before the app loads — the first exception to "only `Store` touches saved state," recorded in `AGENTS.md` and `display.md` §2 with the reason (the scheme is closer to a browser setting than to game state).
- Round 1 major: toasts went below the grid on any window under 1448px wide, even with room beside it. Fixed by measuring the drawn grid.
- Round 2: no majors; Alix approved removing an obsolete test. Trade-off noted: on short windows a toast can cover the hint while shown; `milestones.md` now says toasts may cover the Entry mode line (`707ca87`).
- Contrast checked by calculation, not by eye; Alix's manual checks were listed in the handoff.
- Test count so far: 104 (task-1) → 246 (task-4) → 306 (task-3) → 440 (task-5) → 606 (task-10).

## 2026-10-25 — Moving to Claude Code

- Work moved from the Claude desktop app to Claude Code, and the log stopped being updated: nothing past the milestones entry until this backfill.
- Decided: the log is kept up to date as we work, not just at the end. The rule is now in `AGENTS.md` so any agent, in any tool, follows it, not just one Claude Code setup.
- Claude's own calls, flagged for review: the main session writes the log (subagents report to it, as with Backlog.md); log updates are committed on the branch of the work they describe; glossary terms stay plain here, as in the earlier entries, rather than taking the ◆ marking.

**Same day: when the log gets committed**
- Alix: the log "should live in git, but can be updated/pushed once a day, not with every accepted commit or push."
- Supersedes the earlier call to commit log updates on each task's branch. Now: entries stay uncommitted in the main checkout during the day; once a day they go straight to `main` as one `docs(log)` commit and are pushed, with no branch or approval. Written into `AGENTS.md` ("Learning log", plus a note on step 8).
- Claude's own calls, flagged for review: the first session on a new day commits any leftover entries; cloud sessions, which can't leave changes uncommitted, commit theirs on their branch.
- Observation (Claude): every log commit was going to trigger a production deploy, because pushing `main` deploys. Batching the log once a day keeps deploys for actual changes to the app.

## 2026-10-26 — task-6: Entry modes and Candidates

- Started on branch `task-6/entry-modes-and-candidates`; test-writer dispatched with ACs, keymap §1/§2/§7, display §2, and the glossary.
- Observation (Claude): task-13 (paste broken in production, high priority) is still To Do while task-6 starts. task-6 doesn't depend on it, but paste is how a Puzzle with Givens gets onto the grid in the live app.
- test-writer: 176 failing tests in 4 files, no existing tests changed. On the first run, 17 UI tests passed only because N did nothing (the app stayed in fill mode); the test-writer caught and fixed them before handing back. It also ran the core tests against throwaway stubs to show they can fail.
- Observation (Claude): that's the "test that can't fail" pattern from task-3 and task-4, caught this time by the test-writer itself, because the brief asked it to check.
- Open for Alix at the test checkpoint: N by physical key or typed letter; Shift+N; exact wording of the Entry mode line; whether a grid with only Candidates refuses a paste; screen-reader announcement of mode changes.
- Alix approved the tests ("approved") without answering the five questions. Claude's own call, flagged for review: took that as approval of the tests as written — N by physical key, Shift+N cycles, a grid with only Candidates refuses a paste, line wording left to the implementer (only the mode name is checked), and no screen-reader announcement of mode changes. The last two differ from Claude's recommendations and go in the handoff as spec gaps.
- Committed red: 176 new tests failing, the 606 existing ones passing.
- Green in one pass (`dcc3681`): 782 tests, typecheck clean, no tests changed. Candidates live in a new `'candidates'` cell kind plus a hidden field on `'placed'`, so "empty" still means "holds nothing".
- The implementer added `aria-live="polite"` to the Entry mode line, though Alix hadn't asked for it (it was question 5, left unanswered). Nothing in the tests forbade it. Flag for Alix in the handoff.
- Observation (Claude): the implementer noticed that the existing grid-size test measures only the hint line, so it can't catch the new Entry mode line pushing the page into scrolling. Another test that looks like it covers something it doesn't. Sent to code-reviewer to assess.
- Review round 1: code-reviewer found no wrong behavior but two major test gaps, both "tests that can't fail" again. The grid-size test ignores the Entry mode line. The test meant to show Center and Corner marks look different compares the unresolved `var(...)` strings, which always differ, while both tokens actually resolve to the same gray. Position, the real difference, wasn't tested at all.
- Both reviewers independently found that Corner marks sit on the Selected cell's ring on cells under about 75px, down to about 4:1 contrast (calculated, not seen in a browser).
- ux-reviewer: an accepted paste didn't reset to fill mode, though import.md §5 says it should. The spec covered it; the tests didn't.
- **Lesson:** "the tests pass" and "the test checks what its name says" are different claims. Comparing CSS strings instead of resolved values is a new way a test can look right and check nothing.
- Review round 2: no majors, and all round 1 fixes checked out. Three new minors went back to the implementer. Two of the new grid-size tests could never fail on their own. A correct fix to the grid-size model had loosened an approved test by 24px without changing any of its assertions. And the 7px floor added to keep Corner marks clear of the ring made Corner marks 1 and 9 overlap on phone-sized cells.
- Observation (Claude): every review fix this task added new tests, and round 2 still found tests among them that couldn't fail. Fixing a test gap doesn't make the next test trustworthy.
- **Lesson:** "no assertion was changed" isn't enough to say a test kept its strength. A test can get weaker when the helper it measures through changes.
- Round 2 fixes (`04551b0`): all three fixed. Fixing the 1-and-9 overlap turned up a second one (marks 1 and 7) on tiny cells. The fix caps the Corner mark size there, down to about 4.6px text on a 30px cell. That's for Alix to look at on a phone.
- Tidy: the branch was already on current main. Reworded the round 1 commit subject to name import §5. 844 tests green. Handing off.
- Alix: "approved for all" — the merge, the two strengthened approved tests, and the spec gaps as listed (including the unrequested screen-reader announcement).
- Caught at merge: the settled decisions were only in the handoff, not in `docs/spec/`, which Alix had asked for on task-4. Added `9c69593` (keymap §2, new display §3 for Candidates) before merging.
- **Lesson:** the rule was in memory, not in AGENTS.md's workflow steps, so the checklist I was following didn't prompt for it. Worth a line in step 7: check that settled decisions are in the spec before handing off.
- Merged and pushed (deploys). Still open for Alix: whether every letter key goes by physical key; a stray mark before any puzzle blocks paste with misleading text; hidden Candidates aren't announced; a real-browser look at mark layout on small cells.

## 2026-10-27 — after task-6: follow-ups settled

- Alix: letter keys don't need a layout rule — "since this is for me, that's overkill." N stays as built.
- Alix: "don't worry about screen readers … this is for me." Existing ARIA stays; no more effort on it, and reviewers shouldn't raise it. Saved as a standing preference.
- Alix: "ignore any marks before the puzzle loads." Exact behavior still to confirm before it becomes a ticket.
- Alix looked in a real browser: "everything fits," but doesn't like how a full set of Corner marks looks. Filed as task-14 (bug).
- Observation (Claude): two of the four open questions turned out not to matter for a one-person app. Knowing who the app is for up front would have kept them off the test checkpoint.
- Alix confirmed: until a Puzzle is loaded, digit keys do nothing in every Entry mode, placed digits included (not "paste wipes them"). Filed as task-15.
- Alix approved adding to AGENTS.md step 7: check that settled decisions are written into docs/spec/ before handing off. The rule was only in Claude's memory before, so the workflow didn't prompt for it during task-6.

## 2026-10-28 — task-7: letter chords

- First session of the day: committed the 2026-10-27 entries to main as `8b2e414` before branching.
- Branched `task-7/letter-chords`. Sent test-writer the criteria with three things fenced off up front: the both-held Entry mode line (Alix's deliberate gap), clearing during a chord (task-8), and screen-reader work (single-player scope). Undo was also excluded since it isn't built yet.
- test-writer's first draft had ~45 UI tests that already passed before any chord code existed, because they only checked that nothing happened. It fixed them by first asserting the chord took effect (line shows the chord's mode, or a mark appears), then the "nothing else" part. I re-ran the suite: 89 new tests red, 844 existing green.
- **Lesson:** a "does nothing" criterion makes a test that is green on day one. Pair each one with a check that the thing under test is actually live. Worth adding to the test-writer brief.
- Open questions brought to Alix at the test checkpoint: releasing one letter while both are held; modifier keys on C/S; a repeat keydown with no first press; blur of the window vs. focus leaving the grid; N during a chord.
- Alix approved the tests ("approved") without answering the questions individually; I took that as accepting my recommendations on 1–4 and wrote them into keymap §3 (`docs(keymap)` commit). Q5 (N during a chord) stays untested; the implementer follows my suggestion and it goes in the handoff as a spec gap.
- **Lesson:** when a checkpoint carries a question that needs a choice ("add a test, or leave it as a gap?"), a bare approval leaves it to me. Putting a default on every question means "approved" always resolves cleanly.
- implementer went green in one commit (`6f39735`): 985 pass, typecheck clean, approved tests untouched (checked with `git diff 4fb33f6 HEAD` on the two test files).
- Observation (Claude): the total jumped 933 → 985. The 52 core chord tests didn't count as individual failures at the red checkpoint because the file couldn't load without `./chord`. Still red for the right reason, but "89 failing" understated what was red. Next time, report a file that fails to load separately from the test counts.
- Code review and UX review dispatched in parallel (round 1).
- UX review round 1: one major, two minor, all three questions about the spec. Major: on macOS the browser sends no key-release for a letter let go while Cmd is down, so "hold S, press Cmd, release S, release Cmd" leaves the chord stuck. The tests fake a release with Cmd down that a real Mac never sends, which is why they pass. That breaks keymap §3 rule 7 as I worded it earlier today. Escalated to Alix straight away (AGENTS.md: a spec-is-wrong finding goes to Alix immediately).
- **Lesson:** I wrote rule 7 ("releasing ends the chord whatever modifiers are held") from the test-writer's interpretation without checking that a browser can deliver it. A rule about key events needs a reality check against how real browsers behave, not just a jsdom test.
- Code review round 1 found the same stuck-chord major on its own, and framed the choice for Alix: (a) letting go of Cmd ends every chord, or (b) accept a chord can stay stuck until the letter is tapped again. Plus three minor test gaps: no test that the release is heard off the grid, the "any modifier on release" rule is tested only with Shift, and nothing tests that the window listeners are removed.
- Observation (Claude): two reviewers with different briefs landed on the same major. That's a useful signal it's real, though neither has seen it in a browser.
- Alix settled round 1: "(a)", so letting go of Cmd ends every chord. Also kept arrows doing nothing while Shift is held, reworded §3 rule 5, and asked for the three missing tests. Spec committed as `1227cb6`, review round 1 recorded in the ticket, fixes sent back to implementer.
- Round 1 fixes landed as a red test commit then a fix (`351c6f2`, `95055e3`). I checked out the test commit: the 5 Cmd tests fail there, and the other 5 pass (they guard behavior that already worked). Full suite is 995 green. Round 2 review dispatched.
- Review round 2: no majors. Three minors: two test-strength notes from code review (the Cmd tests send key and code together, so they can't tell the two checks apart; the cleanup test counts window listeners exactly), and a UX note recording the cost of Alix's rule (a stray Cmd tap ends a chord early, but the line shows it). Sent to implementer to fix or decline.
- Observation (Claude): code-reviewer is meant to be read-only, but it temporarily checked out the pre-fix `App.tsx` to confirm the new tests catch the bug, then restored it. A useful check, but it touched the working tree. Worth deciding whether reviewers may do that (e.g. in a scratch worktree only).
- Round 2 closed: two test fixes (`271812a`), one declined (the cost of Alix's Cmd rule). 996 green. No rebase needed; main hasn't moved since the branch was cut.
- Alix on reviewers swapping files: "the reviewer may make swaps like that for checking, and they must be reverted afterwards. just no direct code changes." To be written into code-reviewer.md and ux-reviewer.md after the merge.
- Alix approved the merge ("go for it"). Fast-forwarded main to `271812a`, re-ran the suite on main (996 green), marked task-7 Done (`f46b0d2`), wrote Alix's reviewer rule into code-reviewer.md and ux-reviewer.md (`c5ee738`), pushed (deploys), deleted the branch.
- Still open for Alix: a real-browser check of the Cmd fix (hold S, press Cmd, let go of S, let go of Cmd → the line should revert).

## 2026-10-28 — task-8: clearing with Delete, Backspace, and X

- Branched `task-8/clear-cells` from main (996 green) and set TASK-8 to In Progress.
- Observation (Claude): this session runs in the cloud, linked to Alix's Mac. The Linux shell it gets there can't run the Mac's `node_modules` (macOS-only native bindings) and has no network to install Linux ones. Desktop Commander gives a real macOS shell, so tests and the `backlog` CLI run there instead. Subagents were told to use it too.
- The test-writer brief carried task-7's lessons up front. Each "does nothing" test is paired with a check that the same key works first. A file that fails to load is reported apart from the failing count. Every spec-silent question comes with a default, so a bare "approved" settles it.
- test-writer: 110 new tests. 78 UI tests fail and 996 existing tests pass. The 32 core tests are red because `./clear` doesn't exist yet (so the file fails to load). Against a no-op stub, 3 of them passed at first. Two passed because `centerMarksOf` also returns marks hidden under a Placed digit, so "revealed" couldn't be seen. The test-writer fixed all 3 and the re-run was 32/32 red. I re-ran the suite myself and the counts match.
- **Lesson:** a helper that reads hidden and visible Candidates the same way can't tell "revealed" from "still hidden". A test about visibility has to check the cell's kind, not only its marks.
- Open for Alix at the test checkpoint (each tested with a default): modifier keys with Delete/Backspace/X; X by physical key; Delete with C and S both held; clearing doesn't end a chord; no auto-repeat handling; clearing the last Candidates leaves a truly empty cell; the app prevents the browser's default for these keys; Sticky mode and Selected cell unchanged.
- Alix approved the tests ("all approved"). Every question had a default, so the bare approval settled all eight cleanly (task-7's lesson worked). Wrote them into keymap §5 as Rules 1–7 (`43f9327`) before committing red (`523cc40`).
- implementer went green in one commit (`0115233`): 1106 pass, typecheck clean, approved tests unchanged.
- Review round 1, both reviewers in parallel: no majors. The code reviewer broke the code on purpose 7 ways, and the tests caught 6. The miss: auto-repeat (rule 7) had no test. Both reviewers separately flagged rule 6 as ambiguous. I'd written "on any cell it clears", but the code prevents the default on every unmodified press. The UX reviewer raised three player-facing questions: X sits next to S and C with no undo yet, fill-mode Delete on marks-only cells silently does nothing, and a future import field must sit outside the grid.
- **Lesson:** a rule I wrote to settle a question was itself ambiguous, and it took two reviewers to see it. Wording a decision is a step where a gap can slip in, just like the original spec.
- The connection to the Mac dropped while the implementer had a bug injected on purpose to check a test. Nothing was committed, and the file state was unknown. When it came back, I checked `git diff` before anything else: App.tsx was clean and the test edit was intact. I re-ran the bug check myself and committed it (`81bff85`).
- **Lesson:** "inject a bug, test, restore" in one long command is risky over a remote link. Keep each step its own call, so a drop leaves a state you can see.
- Alix: "approved" on all four round 1 questions. Rule 6 reworded to match the code (`9e545a7`), plus 8 tests pinning it (`c5c0573`). X and fill-mode Delete stay as written. The import-field note went on TASK-12.
- Review round 2 (code reviewer only, since the fixes were tests and spec wording): no majors. One minor in my rule 6 wording: it implied X does nothing with C and S both held, though rule 2 says X still clears. Fixed with a fixup squashed into the docs commit (`64044f3`).
- Tidy: main hadn't moved. Autosquash rebase, 6 commits, 1117 green. Handing off.
- Alix approved the merge ("approved, commit and push everything"). Fast-forwarded main to `b6c71a0`, re-ran the suite on main (1117 green), marked task-8 Done with all 8 criteria checked (`2368e3c`, which also carries the TASK-12 note), committed this log, pushed (deploys), and deleted the branch. That's the last keymap task for M0.
- Still open for Alix: a real-browser check of delete, fn+delete and X on a Mac, on a cell with Candidates hidden under a Placed digit.

## 2026-11-01 — planning milestone 1 tickets

- Planned the M1 tickets from milestones.md with Alix. Four already existed (TASK-12, 13, 14, 15); TASK-14 turned out Done meanwhile. Created nine new ones: TASK-16 undo/redo, TASK-17 solver, TASK-18 import validation, TASK-19 import field, TASK-20 conflicts, TASK-21 elimination, TASK-22 mistakes, TASK-23 solved, TASK-24 autosave.
- Alix approves big-ticket decisions in one word, then moves on: on ordering, autosave staging, and the interim-toast transition the answers were "order is fine", "leave it", "i think this is ok". Writing each Open question with a clear default keeps bare approvals unambiguous (task-7/task-8 lesson held).
- Claude's own call, flagged for review: TASK-16's "history survives a refresh" criterion from keymap §6 can't be met before the storage interface exists, so refresh survival is deferred to TASK-24 with this stated in both tickets. The AC list still says what keymap §6 requires; TASK-24 makes it true.
- Please read me: Red flag to self — I nearly wrote "the import waits for the solve" as a UI test, before noticing a synchronous core solve needs no waiting at all. Ordering spec rules by who produces them (core vs UI) keeps tests honest.
- Claude's own call, flagged for review: elimination (TASK-21) depends on undo (TASK-16) because bundling placement+elimination into one step changes what TASK-16's engine counts as a step. Revisiting a shipped rule is how a dependency likes to look; it's cheaper than designing undo around a future rule.
- **Lesson:** when a spec criterion belongs to two tickets (undo history surviving a refresh is §6's business but Store's delivery), point both tickets at it rather than splitting the wording. The ticket that makes it true should own the criterion.

## 2026-11-01 — task-16: undo and redo

- Branched `task-16/undo-redo`; marked TASK-16 In Progress with the engine plan on the ticket.
- test-writer: 69 new tests (34 core in `undo.test.ts`, 35 UI in `undo.test.tsx`), all red on first run; 1108 existing green.
- Alix answered three questions and then "do whatever would be commonly expected" on the last two: a no-op keypress does not discard redo history; undo never moves the selection or Sticky mode; the undo/redo keys call preventDefault (an unsolicited edit to §6, like §5's rule); and after place A → undo → place B, redo dies but a further undo restores A — text-editor behavior. Alix's one-word style carried; each question had a default.
- The revised tests found a genuine slip in the approved tests themselves: the "nothing to redo" priming pressed Cmd+Z where its own comment said "brings the placement back" (a redo). Fixed and re-settled with Alix rather than silently edited.
- Review round 1, both reviewers in parallel: no majors. Six minors, three fixed (a wrong invariant comment; a Cmd+Ctrl+Z guard/comment mismatch, with a new test; a missing length-2 discard test that caught a real order bug — laid-back steps must be reversed). Declined/settled in session: commit scope `(undo)` reworded to `(keymap)` during tidy; auto-repeat (holding Cmd+Z keeps undoing), undo while a chord is held, and Ctrl+Y on all platforms go to the handoff as spec gaps.
- test-revision and tidy kept a truthful red→green sequence by rebasing the revised tests before the semantic fix, and rewording commit scopes to the spec area.
- **Mistake (Claude, repaired):** while committing the docs rule I ran `git checkout LEARNING-LOG.md`, briefly discarding Alix's uncommitted log entries and the TASK-12 note. Recovered verbatim from a dangling autostash commit found by `git fsck`. **Lesson:** don't resolve "dirt" with a checkout; the log's uncommitted state is load-bearing, and stash recovery worked only because the stash commits were still dangling. Never run destructive git against the log before checking `git status` output carefully.
- **Lesson (test-writer convention working as designed):** every "does nothing" test primed with a live undo/redo is what turned a tiny helper slip into a caught contradiction the same day, instead of a wrong spec heading to production. The engine's first take had to be rewritten once for trail semantics and once for multi-step discard order; the tests caught both.
- Merged and pushed (deploys), branch deleted. Marked TASK-16 Done with all 7 criteria checked and the final summary on the ticket. Today's log entries left uncommitted for the once-a-day commit.


## 2026-11-16 — task-13 repro attempt, then task-15

- Alix asked what's next; TASK-13 (paste does nothing) was up first. Repro attempt on branch task-13/paste-does-nothing: NOT reproducible in Playwright WebKit against the dev server or a production build (`vite preview`) — paste loads Givens, toasts work, multiline paste works. Chrome is not installed on this machine, so its real-browser behavior is untested.
- Alix: "i don't even remember how we got task-13 — i think it was found by a previous agent run. i'm happy to skip that for now"; also "firefox *is* installed on this computer, and is in fact my default browser". TASK-13 put back on the board with the repro notes and deferred.
- **Lesson:** Playwright fires synthetic paste events, which can mask real-browser-only clipboard behavior; a synthetic-only "cannot reproduce" is not a clean bill. When revisiting TASK-13, test in Alix's Firefox first.
- Alix picked TASK-15 next. test-writer produced 10 tests (6 red, 4 green regression guards); Alix approved with "sure" after one preventDefault judgment call was stated.
- The green step surfaced the scale the ticket implied but didn't state: ~142 existing tests across 4 files encode the old behavior (digits working before a puzzle loads) and had to load a puzzle first. A shared `renderApp` change per file (paste the seed fixture) kept the diff small.
- Claude's own call, flagged for review: the seed fixture is puzzle-1 with the Givens blanked at the 8 cells tests touch — a first take with a single Given would be rejected by TASK-18's future import validation (no solution) and re-break everything. Verified uniquely solvable (33 Givens, 1 solution) with a throwaway script.
- Review round 1 (in-session; this harness has no subagent dispatch): 1 major (the seed, fixed), 2 minors (1 fixed, 1 declined — per-file helper convention). Recorded on the ticket.
- Committed the log-bearing chore on main mid-task (TASK-12 status flip, TASK-13 deferral), and accidentally committed `.playwright-cli/` snapshots with it; removed and gitignored in a follow-up chore. **Lesson:** `git add -A` before a chore commit sweeps browser-session droppings into main; exclude the tool's cache dirs explicitly.

## 2026-11-22 — task-17 solver, picking up mid-task

- Alix asked where TASK-17 stood. The red commit was in, but an uncommitted solver draft hung the tests (no output after 2+ minutes), and the two conflicting-Givens tests had been edited after the red commit.
- Observation (Claude): the hang traced to an inverted bit test in the solver's candidate count: it counted the digits a cell can't take, so the search picked the least constrained cell and pruned the wrong branches. Nothing failed, the tests just never finished.
- Observation (Claude): the committed red fixtures were broken: the row case overwrote most of row 1, and the box case had no conflict at all. They would have "failed" for the wrong reason, or passed against a correct solver for no reason. **Lesson:** a red test only proves something if its fixture holds the condition the test is named for; check the fixture, not just that the test fails.
- Alix approved the edited fixtures ("test changes approved, go ahead"); committed as their own `test(import)` commit. The implementer was sent the suspected bug.
- Committed the 2026-11-16 log entries to main from a temporary worktree, so the task branch stayed checked out.
- The implementer found a second bug the draft hid behind the hang: the all-digits mask was `(1 << 9) - 2` (510), which covers digits 1-8, so 9 was never a candidate. Fixing only the first bug would have turned a hang into wrong answers. Suite green: 1215/1215, solver file ~100 ms.
- Claude's own call (implementer), flagged for review: the solver looks only at Givens and ignores Placed digits and Candidates (the draft fixed Placed digits too). This matters for TASK-22/23: a wrong Placed digit would otherwise make the puzzle classify as "none".
- Alix: "givens only is right, write it into the spec". Added to import.md §4 as a docs(import) commit on the branch.
- Review round 1 (code-reviewer): 2 majors, 4 minors. The reviewer tested the tests by swapping in broken solvers: stop-at-first-solution, skip-9 and no-dead-end-pruning versions all failed, but deleting the conflict pre-check failed nothing, because both conflict fixtures are near-complete puzzles that have no completion anyway. A sparse conflict (two 5s, nothing else) then ran for minutes. **Lesson:** a fixture can be valid and still not test the code it's named for; break the code on purpose to see if the tests notice (mutation testing by hand).
- Second major: a known no-solution puzzle (Norvig's) took 36.9 s, and import.md §4 says the import waits for the solve, with no time limit or busy state. Escalated to Alix as a spec question.
- Reviewer also raised a spec contradiction for later tasks: TASK-22 AC #6 mentions "a puzzle with no known solution", but import.md §1 says every accepted puzzle has exactly one known solution. Escalated.
- Round 1 minors 3-5 fixed by the implementer (glossary wording, throwing index reads, feedback.md reference), none declined; suite still 1215/1215. "Puzzle set" also survives in the frozen test header, two commit subjects and the ticket's AC #1 wording; the ticket text was the source.
- Alix: "all three conflict tests approved" (row, column, box; two clashing Givens on an empty grid). Sent to test-writer with a 1 s per-test timeout so a missing pre-check fails fast instead of hanging. They'll pass on arrival (the pre-check exists), so the proof they bite is disabling the pre-check and watching them fail.
- Alix: "yes to faster search, and fix the wording". import.md §4 now says the solve finishes in under a second, so import needs no busy state (docs commit on the branch). TASK-17 AC #1 reworded from "puzzle set" to the Puzzle's Givens; the test-file header and commit subjects get fixed in the step-6 tidy.
- Claude's claim was wrong: the 1 s per-test timeout Claude proposed for the conflict tests can't fire, because `solvePuzzle` is synchronous and Vitest's timer only runs once the call returns. With the pre-check disabled, the tests hung (one still running at about 9 minutes) instead of failing fast. test-writer caught it by actually breaking the code. **Lesson:** a test timeout doesn't bound synchronous CPU-bound code; for a speed rule, measure elapsed time and assert on it.
- So the solve-time test asserts elapsed time with `performance.now()` instead of relying on a timeout.
- Faster search: the solver now branches on the smallest forced choice, either a cell's open digits or the open cells for a digit a unit lacks (hidden singles). Timing fixture went from 42.9 s to 42 ms. The implementer cross-checked 3000 random puzzles against the old exhaustive solver, and every result matched. Claude asked for under 100 ms instead of just under the spec's 1 s, because CI machines are slower. Suite 1219/1219 (Claude re-ran it).
- Review round 2 started.
- Alix: "A, drop the timeouts". The conflict tests stay as regression guards that can't pass without the pre-check (they hang rather than fail); their ineffective 1000 ms timeouts were removed. Committed with the timing test; step 6 will move this commit ahead of the faster-search feat so the history reads red → green.
- Claude's own solver-test run during round 2 died with exit 144, probably because the reviewer was briefly swapping in broken solvers in the same checkout. **Lesson:** a read-only reviewer that mutation-tests in the shared working tree isn't really read-only; give it a scratch copy or worktree.
- Review round 2: the new search is correct (no double-counting, 0 disagreements against a plain counter on 3000 + 400 puzzles), but the tests don't cover it. A solver that tries only the first open cell in a unit branch passes every test, because no fixture forces a choice among 2+ cells with a 'one' or 'many' answer. The faster search arrived without a test that exercises its new code path. **Lesson:** when an optimization adds a code path, ask what test would fail if that path were wrong; a speed test can't, since breaking the path only makes it faster. Major still open after two rounds, so escalated to Alix per the workflow. Review record written to the ticket.
- Alix: "yes" to both new tests: the reviewer's 'many' fixture and a comparison test against a simple inline counter on a seeded batch of sparse puzzles. Mutation checks this time run in a scratch worktree, not the shared checkout.
- The comparison test catches the "drop the last open cell" mutant but not "try only the first open cell"; only the fixed 'many' fixture catches that one, and only in this solver's search order (the test-writer's 40 symmetry variants of it all passed under the mutant). Catching it in the batch would take a ~6.5 s test. Claude's own call, flagged for review: accepted as is; the batch still guards general agreement.
- Step 6 tidy: rebased onto main with a scripted todo (fixture fix and header-wording fix folded into the red commit, "puzzle set" dropped from subjects, faster search retyped as fix(import)). `--autostash` conflicted on popping the log because the 2026-11-16 entries were now on main as well; resolved by taking the stashed copy. Then ran the suite at every commit in a scratch worktree to confirm the red → green sequence.
- Per-commit check: red commit 1206 passed with solve.test.ts failing to load (no solver yet); every later commit green except the timing-test commit (1 failed, as intended); final 1221/1221. Handed off to Alix.
- Alix: "approved". Fast-forwarded main, re-ran the suite (1221/1221) and typecheck on main, marked TASK-17 Done with all six ACs checked, pushed main, and deleted the branch.
- Observation (Claude): the merge checkout clashed with uncommitted ticket edits because the earlier session's red commit had also carried a ticket update (status and plan). Harmless, but it mixed ticket bookkeeping into a test commit. **Lesson:** keep Backlog.md ticket changes out of task-branch commits, the same way the log is kept out.

## 2026-11-22 — task-13 seen in the wild

- Alix tried pasting an 81-character string into the live site (clicked the board, Cmd+V) and nothing happened. Alix: "i might not be doing it right". They were doing exactly what import.md §2 specifies.
- Alix confirmed: Firefox, live site, "absolutely nothing happened". This is the first real-browser repro of TASK-13, after the 2026-11-16 Playwright WebKit attempt couldn't reproduce it. Added to the TASK-13 notes and comments. Alix: "don't implement yet".
- Lead, unverified: the paste handler sits on a focusable non-editable div; whether Firefox fires paste there is the first thing to check. **Lesson:** this confirms the 2026-11-16 lesson: the synthetic-event "cannot reproduce" was a false all-clear.
- Alix confirmed there was no focus flash either, so in Firefox the board may not be taking focus at all; that changes where to look first (focus, then the paste event). Noted on TASK-13 and committed to main.

## 2026-11-22 — task-13 diagnosed and tests red

- TASK-13 branch started from current main. First attempt at a real-browser repro used Playwright's bundled Firefox: headless and headed both die with `sandbox_extension_issue_file_to_process ... Operation not permitted` (playwright's patched Nightly build, on this Mac); `MOZ_DISABLE_CONTENT_SANDBOX=1` didn't help, and `channel: 'firefox'` also refused to launch. **Lesson:** Playwright's Firefox is not a reliable stand-in for the installed browser on macOS; when the bug is browser-specific, drive the browser the user actually runs.
- What worked: `brew install geckodriver`, a minimal W3C WebDriver client in Node (fetch + JSON), the real OS clipboard via `pbcopy`, and real Cmd+V key events on headed Firefox 160.0.1. Headed matters: headless Firefox returned empty clipboardData for every paste, headed delivered the text.
- Confirmed cause: pre-fix, Firefox fires the paste event on `document` with empty clipboard data; the grid's `onPaste` (non-editable div) never runs. The grid does hold focus, so the earlier "no focus flash" lead was revised: the flash is skipped because the grid auto-focuses at mount, not because focus is broken.
- One-line scratch change (`contentEditable` on the grid) made Firefox fire paste on the grid with the full text, and the puzzle loaded: mechanism confirmed before any test was written.
- False reading along the way: a "givens: 0" probe used the CSS class `.gridcell`, which doesn't exist (cells are `class="cell given"` + `role="gridcell"`) — the puzzle was loading fine. **Lesson:** when a DOM probe returns an impossible answer, doubt the probe before the app. (Hint-disappearance and the aria-label were the reliable signals.)
- test-writer caught (and I confirmed): `transparent` is not in the token checker's named-color list, so `--grid-caret: transparent` would silently not count as a color and trip the light/dark token-equality tests; `--grid-caret: #0000` avoids it. **Lesson:** test-support parsers have blind spots; pick token values the project's own checker understands.
- test-writer drafted five tests modeling the real browser (page-aimed paste with grid focus, editable paste target, no text insertion, caret token) — 5 red / 1221 green, everything failing for the named reason. Alix approved the list and the fix ("go for it!").

## 2026-11-22 — task-13 pivots to a focus-owning paste input

- Review round 1 (code + ux, scratch worktrees): the contenteditable fix passed its tests but failed real browsers in sequence — composition text entered cells (beforeinput can't cancel IME/dead keys), selection highlight came back (editable content ignores user-select: none), and the repair for the first (remount rows on input) made Cmd+A + a dead key CRASH the app to a blank page (React NotFoundError: the browser deleted React-owned rows, then the key-bump tried to remove them again). Observed in Chromium via CDP IME, reproduced in jsdom.
- Observation (Claude): the crash was a regression I introduced — before the repair, the same steps left stray text but the app stayed alive. The fix kept compounding browser-quirk guards.
- Escalated to Alix at the two-round cap with a design fork. Alix: "b" — a hidden, read-only input owns focus and receives pastes; the grid is a plain board again. The pivot deleted the whole repair machinery and the whole bug class with it. **Lesson:** when a mechanism produces a third distinct real-browser landmine in a row, the finding is the mechanism, not the bugs; change shape instead of adding the next guard.
- The input design turns the requirement around: Firefox needs an EDITABLE target for paste data, so the target is editable enough to receive events+text (an input) but too locked-down to be typed into (readOnly) — no composition, no selection deletion, no crash surface. The readOnly paste-input is now the pattern to reach for, not contenteditable.
- Test reshapes + a suite-wide helper sweep: role=grid moved onto the input, so every test helper that read cells within(grid) broke (an input has no DOM children; testing-library doesn't follow aria-owns). The sweep added `boardOf(grid)` in test-support that follows aria-owns and throws without it — turning the input's aria-owns link into an enforced contract (~100 tests fail if it's missing).
- The mouse contract changed with the mechanism: the board can't take focus, so the app now preventDefaults every mouse press (not just outside the board). The implementer caught the real symptoms (drag lost focus; every cell click restarted the flash) and found an approved test ("pressing the mouse on a cell is left to the browser") whose PREMISE died. **Lesson:** a mechanism change can invalidate a behavior test's premise while its assertions still run; re-read what the test is really asserting when the design shifts. The test was reshaped with the new contract.
- Review round 3 (the pivot): both reviewers approve with minors; mutation checks confirmed each guard has teeth. The one real change a player could meet: Chromium ignores aria-owns on an input, so the board's rows sit outside the grid node in the a11y tree (table navigation lost), though aria-activedescendant still announces the selected cell and the grid name/hint carry over. VoiceOver unverified → follow-up task + spec gap, recorded in import.md §2.
- Micro-fixes by the main session after round 3: retargeted the "no focus ring" CSS test to .paste-target and deleted the dead .grid:focus rule; added comments to the two jsdom-toothless assertions (beforeinput value check; toHaveFocus after mousedown) so nobody trusts them later.
- Step 6 tidy: history had the abandoned contenteditable approach (fix, fix, reversal). Squashed via reset --soft to chore(backlog) → test(import) → fix(import) → docs(import): the test commit is red (7) on main, the fix is green (1227/1227), docs records the decisions. Cleaned the reviewers' /tmp/t13rev-* scratch copies.

## 2026-11-22 — task-18 import validation

- Opened task-18/import-validation from main. test-writer produced 22 red tests (core validate + UI toasts + reshaped M0-era tests: "conflicting Givens load as-is" and "81 empty cells load" both died, since validation rejects them now). **Lesson:** a feature that removes a previous feature's assumptions invalidates old tests; reshaping them to the new contract is part of the red work, not a side effect.
- Alix's step-2 calls: conflict wording ("two/three 5s in row/column/box N", first conflict, rows→cols→boxes, lowest digit first), and a surprise: "validation rejections should not have toasts, just a coloring difference in the cell" — then corrected: "i'm sorry, i thought we were talking about something else: yes, failed imports do re-use the same toast notifications". Toasts stayed; nothing was rewritten.
- Implementer made it green (validate.ts reusing parsePuzzle + solvePuzzle, new conflict.ts with firstConflict, solution kept in its own useState untouched by undo/redo). Review round 1: approve with minors; mutation checks caught order/digit-priority/triple-rule mutants.
- Alix approved "clear toasts on each paste" for the stacked-rejection finding; the implementer STOPPED because it breaks milestones.md's "Toasts stack, each with its own 10 seconds" and two approved stacking tests. **Lesson:** a fix that contradicts a documented spec decision is a spec change — surface it, don't silently rewrite the tests (the implementer did exactly the right thing; my brief was wrong, not the code).
- Alix chose (b)+(c); then the implementer's per-message dedupe still broke the two stacking tests (identical messages from different pastes stack BY DESIGN), and it proposed the whole-paste reading: a rejection is its full message list; the same list again replaces that set. That's the only version meeting all constraints, so the main session approved it. **Lesson:** the granularity of "a repeat of an identical rejection" is where the meaning lives; the implementer's question surfaced it.
- Round 2: approve with minors; the two guard-test gaps (confirm-path clears toasts; a replaced set gets fresh 10 s) were proven by mutation, then added; ToastKind renamed parse-error → rejection; stale comment fixed.
- Step-6 tidy: reconstructed the history (reset --soft) to chore → test (26 red) → feat (1282 green) → docs×2, with consistent co-author trailers; red→green verified per commit in a scratch worktree.
- Alix's decisions recorded: box numbering 1–9 in import.md §4; the in-memory solution (autosave is TASK-24); the toast rules in milestones.md M0; declined findings: the solution-UI test (defer to TASK-22, which first reads the solution) and an order-sensitivity toast test (rare, synthetic).
