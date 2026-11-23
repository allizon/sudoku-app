import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { loadColorScheme, saveColorScheme, type ColorScheme } from '../core/color-scheme';
import { centerMarksOf, cornerMarksOf } from '../core/candidates';
import { clearCell, clearLayer } from '../core/clear';
import { activeEntryMode, holdLetter, NONE_HELD, releaseLetter, type HeldLetters } from '../core/chord';
import { enterDigit, INITIAL_ENTRY_MODE, nextEntryMode, type EntryMode } from '../core/entry-mode';
import { chordLetterFromCode, digitFromCode } from '../core/keys';
import { boxOf, createEmptyPuzzle, hasPlayerInput, isEmptyPuzzle, type Cell, type Puzzle } from '../core/puzzle';
import type { Solution } from '../core/solve';
import { moveSelection, type Direction, type Position } from '../core/selection';
import { applyWithUndo, emptyHistory, redo, undo, type History } from '../core/undo';
import type { Store } from '../core/store';
import { validateImport } from '../core/validate';
import { createBrowserStore } from '../storage/browser-store';
import { useToastPlacement } from './toast-placement';
import { Toasts, useToasts } from './Toasts';
import './App.css';

/** How long the grid's focus flash lasts, matching its animation in App.css. */
const FLASH_MS = 1_000;

/** What the Entry mode line says in each Entry mode (keymap.md §2). */
const ENTRY_MODE_NAMES: Readonly<Record<EntryMode, string>> = {
  fill: 'Fill mode',
  center: 'Center mode',
  corner: 'Corner mode',
};

/**
 * What a cell's accessible name says it holds, e.g. "given 7", or
 * "center marks 1 2, corner marks 3 9". Candidates hidden under a Placed
 * digit are not named.
 */
function cellContents(cell: Cell): string {
  switch (cell.kind) {
    case 'empty':
      return 'empty';
    case 'given':
      return `given ${cell.digit}`;
    case 'placed':
      return `placed ${cell.digit}`;
    case 'candidates': {
      const parts: string[] = [];
      const centerMarks = centerMarksOf(cell);
      const cornerMarks = cornerMarksOf(cell);
      if (centerMarks.length > 0) parts.push(`center marks ${centerMarks.join(' ')}`);
      if (cornerMarks.length > 0) parts.push(`corner marks ${cornerMarks.join(' ')}`);
      return parts.join(', ');
    }
  }
}

/** A cell's accessible name, e.g. "Row 1, column 1, given 7". */
function cellLabel(cell: Cell, row: number, column: number): string {
  return `Row ${row + 1}, column ${column + 1}, ${cellContents(cell)}`;
}

/**
 * What a cell draws: its digit, or its Candidates (Center marks small in the
 * middle, Corner marks in the corners). Candidates hidden under a Placed
 * digit are left out of the page.
 */
function CellContents({ cell }: { readonly cell: Cell }) {
  switch (cell.kind) {
    case 'empty':
      return null;
    case 'given':
    case 'placed':
      return cell.digit;
    case 'candidates': {
      const centerMarks = centerMarksOf(cell);
      const cornerMarks = cornerMarksOf(cell);
      return (
        <>
          {centerMarks.length > 0 && <span className="center-marks">{centerMarks.join('')}</span>}
          {cornerMarks.length > 0 && (
            <span className="corner-marks">
              {cornerMarks.map((mark) => (
                <span className="corner-mark" key={mark}>
                  {mark}
                </span>
              ))}
            </span>
          )}
        </>
      );
    }
  }
}

const ARROW_DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

/** A cell's stable id, for the grid's aria-activedescendant. */
function cellId(row: number, column: number): string {
  return `cell-${row + 1}-${column + 1}`;
}

type AppProps = {
  /** Where saved state is kept; browser storage when not given. */
  readonly store?: Store;
};

export function App({ store: givenStore }: AppProps) {
  const [store] = useState<Store>(() => givenStore ?? createBrowserStore());
  // The color scheme: the app starts light unless dark was chosen; the system
  // setting is not used (display.md §2).
  const [colorScheme, setColorScheme] = useState<ColorScheme>(() => loadColorScheme(store));
  // The Puzzle in progress and its undo and redo history (keymap.md §6).
  const [{ puzzle, history }, setGame] = useState<{ puzzle: Puzzle; history: History }>(() => ({
    puzzle: createEmptyPuzzle(),
    history: emptyHistory,
  }));
  // The current Puzzle's Solution, found from its Givens when it was imported
  // (import.md §4); null until a Puzzle is loaded. Undo and redo never change
  // it. Held in memory only for now; nothing reads it until feedback
  // (feedback.md §4, §5) is built, so only the setter is named here.
  const [, setSolution] = useState<Solution | null>(null);
  // An accepted import, with its Solution, waiting for the player to confirm
  // replacing the current Puzzle.
  const [pendingImport, setPendingImport] = useState<{ puzzle: Puzzle; solution: Solution } | null>(null);
  const { toasts, showRejection, dismissToast, dismissAllToasts } = useToasts();
  // Exactly one cell is always selected; a Puzzle opens at row 1, column 1 (keymap.md §4).
  const [selected, setSelected] = useState<Position>({ row: 0, column: 0 });
  // The Sticky mode: fill on every start, not saved across reloads (keymap.md §2).
  const [entryMode, setEntryMode] = useState<EntryMode>(INITIAL_ENTRY_MODE);
  // The chord letters held down, which override the Sticky mode (keymap.md §3).
  const [held, setHeld] = useState<HeldLetters>(NONE_HELD);
  // undefined while C and S are both held: digit presses then do nothing.
  const activeMode = activeEntryMode(entryMode, held);
  // The board draws the grid; the paste target is the hidden input that owns
  // keyboard focus and receives pastes (import.md §2).
  const gridRef = useRef<HTMLDivElement>(null);
  const pasteTargetRef = useRef<HTMLInputElement>(null);
  const empty = isEmptyPuzzle(puzzle);
  // Each focus starts a 1-second flash (import.md §2). focusCount tells one
  // focus from the next, so a focus mid-flash restarts the timer.
  const [focusCount, setFocusCount] = useState(0);
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (!flashing) return;
    const timer = setTimeout(() => setFlashing(false), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flashing, focusCount]);

  function handleFocus() {
    setFocusCount((count) => count + 1);
    setFlashing(true);
  }

  const toastPlacement = useToastPlacement(gridRef);

  /**
   * A grid change: one undo step for it, none for a change that alters
   * nothing, which keeps the redo history (keymap.md §6). Selection and
   * Sticky-mode changes never come through here, so moving or pressing N
   * between two changes is no step, and a change cannot move either one.
   */
  function changePuzzle(change: (current: Puzzle) => Puzzle) {
    setGame(({ puzzle, history }) => applyWithUndo(history, puzzle, change));
  }

  // A chord ends when its letter comes up, wherever focus is in the page and
  // whatever modifiers are down, and every chord ends when the window loses
  // focus, so a chord cannot get stuck (keymap.md §3, rules 4 and 7).
  useEffect(() => {
    function handleKeyUp(event: globalThis.KeyboardEvent) {
      // macOS reports no keyup for a letter let go while Cmd is down, so
      // letting go of Cmd ends every chord; a letter still held is pressed
      // again to resume (keymap.md §3, rule 7).
      if (event.key === 'Meta' || event.code === 'MetaLeft' || event.code === 'MetaRight') {
        setHeld(NONE_HELD);
        return;
      }
      const letter = chordLetterFromCode(event.code);
      if (letter !== undefined) setHeld((current) => releaseLetter(current, letter));
    }
    function handleBlur() {
      setHeld(NONE_HELD);
    }
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // App.css keys each scheme's tokens on the root element, and color-scheme
  // tells the browser to draw its own parts (scrollbars) to match. A layout
  // effect applies both before the browser paints.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-color-scheme', colorScheme);
    root.style.setProperty('color-scheme', colorScheme);
    return () => {
      root.removeAttribute('data-color-scheme');
      root.style.removeProperty('color-scheme');
    };
  }, [colorScheme]);

  // The toggle is a mouse control, so it hands keyboard focus back to the
  // grid even when the grid had lost it (keymap.md §1).
  function toggleColorScheme() {
    const next = colorScheme === 'light' ? 'dark' : 'light';
    setColorScheme(next);
    saveColorScheme(store, next);
    pasteTargetRef.current?.focus();
  }

  // The grid has focus from the start, so a paste works without a click first.
  useEffect(() => {
    pasteTargetRef.current?.focus();
  }, []);

  // Paste imports onto an empty grid directly, asks before replacing a Puzzle
  // the player has worked on, and loads a Puzzle of only Givens without asking.
  // A rejected paste leaves the grid as it was and never shows the confirmation.
  // A paste counts only while the grid has focus (import.md §2).
  function handlePaste(event: globalThis.ClipboardEvent) {
    if (document.activeElement !== pasteTargetRef.current) return;
    event.preventDefault();
    // Parsed and validated (import.md §3, §4); every rejection is a toast.
    // Pasting the same rejection again replaces its earlier toasts instead of
    // stacking more (milestones.md M0).
    const result = validateImport(event.clipboardData?.getData('text/plain') ?? '');
    if (!result.ok) {
      showRejection('rejection', result.errors.map((error) => error.message));
      return;
    }
    // A newly opened Puzzle selects row 1, column 1 (keymap.md §4), starts
    // in fill mode (import.md §5), and has nothing to undo: its undo history
    // starts empty. An accepted import clears the toasts left by rejected
    // pastes (milestones.md M0).
    if (empty || !hasPlayerInput(puzzle)) {
      dismissAllToasts();
      setGame({ puzzle: result.puzzle, history: emptyHistory });
      setSolution(result.solution);
      setSelected({ row: 0, column: 0 });
      setEntryMode(INITIAL_ENTRY_MODE);
    } else {
      setPendingImport({ puzzle: result.puzzle, solution: result.solution });
    }
  }

  // The browser may aim a paste at the grid or at the page, so the window
  // listens. The ref points at this render's handler, so the listener never
  // acts on a stale Puzzle; it is added once.
  const pasteHandlerRef = useRef(handlePaste);
  useLayoutEffect(() => {
    pasteHandlerRef.current = handlePaste;
  });
  useEffect(() => {
    function onPaste(event: globalThis.ClipboardEvent) {
      pasteHandlerRef.current(event);
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') dismissAllToasts();
    // Digits go by physical key, so Shift is fine; Cmd, Ctrl and Alt belong to
    // the browser, and auto-repeat must not toggle (keymap.md §1).
    const digit = digitFromCode(event.code);
    if (digit !== undefined) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      event.preventDefault();
      // Until a Puzzle is loaded, digit keys do nothing in every mode (keymap.md
      // §2): a mark on the empty grid would make the next paste ask to replace a
      // puzzle the player never started.
      if (empty) return;
      if (activeMode !== undefined) changePuzzle((current) => enterDigit(current, selected, activeMode, digit));
      return;
    }
    // C and S start a chord, by physical key and with or without Shift; a
    // repeat starts none, since only a first press holds the letter (keymap.md §3).
    const letter = chordLetterFromCode(event.code);
    if (letter !== undefined) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      event.preventDefault();
      setHeld((current) => holdLetter(current, letter));
      return;
    }
    // Delete and Backspace clear one layer of the Selected cell, chosen by the
    // active mode; with C and S both held no mode applies, so they do nothing.
    // X clears everything, by physical key, whatever the mode. Shift is fine;
    // Cmd, Ctrl and Alt are left to the browser, so Cmd+X still cuts. Clearing
    // ends no chord and needs no repeat check (keymap.md §5).
    if (event.key === 'Delete' || event.key === 'Backspace' || event.code === 'KeyX') {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      if (event.code === 'KeyX') changePuzzle((current) => clearCell(current, selected));
      else if (activeMode !== undefined) changePuzzle((current) => clearLayer(current, selected, activeMode));
      return;
    }
    // Undo and redo the last grid change, by physical key: Z with Cmd
    // (macOS) or Ctrl undoes, Z with that and Shift redoes, and Y with Ctrl
    // redoes (keymap.md §6). With both Cmd and Ctrl held, or any other
    // command combination of those keys, they are left to the browser.
    // The app handles the keys itself, preventDefault included, whether or not
    // anything is undone or redone (keymap.md §5, rule 6, likewise for §6),
    // so the browser's own undo/redo never runs. Undo and redo touch history
    // only: they do not move the Selection or the Sticky mode (§6).
    if (event.code === 'KeyZ' && event.metaKey !== event.ctrlKey && !event.altKey) {
      event.preventDefault();
      const applied = event.shiftKey ? redo(history, puzzle) : undo(history, puzzle);
      if (applied !== undefined) setGame(applied);
      return;
    }
    if (event.code === 'KeyY' && event.ctrlKey && !event.shiftKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const applied = redo(history, puzzle);
      if (applied !== undefined) setGame(applied);
      return;
    }
    // N cycles the Sticky mode, by physical key and with or without Shift,
    // like a digit (keymap.md §1, §2).
    if (event.code === 'KeyN') {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      event.preventDefault();
      setEntryMode(nextEntryMode);
      return;
    }
    // Modified arrows are left to the browser (and to later features).
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = ARROW_DIRECTIONS[event.key];
    if (direction !== undefined) {
      event.preventDefault();
      setSelected((position) => moveSelection(position, direction));
    }
  }

  // Pressing the mouse anywhere, cells included, must not move focus off the
  // paste target, or a paste would then do nothing (import.md §2). The board
  // itself cannot take focus, so every press is held back; clicks still fire,
  // so a cell click still selects and buttons still work.
  function handleMouseDown(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
  }

  function confirmImport() {
    if (pendingImport === null) return;
    dismissAllToasts();
    setGame({ puzzle: pendingImport.puzzle, history: emptyHistory });
    setSolution(pendingImport.solution);
    setSelected({ row: 0, column: 0 });
    setEntryMode(INITIAL_ENTRY_MODE);
    setPendingImport(null);
  }

  function cancelImport() {
    setPendingImport(null);
  }

  // Return focus to the grid when the confirmation dialog closes.
  useEffect(() => {
    if (pendingImport === null) pasteTargetRef.current?.focus();
  }, [pendingImport]);

  // Clicking a cell selects it and keeps keyboard focus on the grid (keymap.md §1).
  function selectCell(row: number, column: number) {
    setSelected({ row, column });
    pasteTargetRef.current?.focus();
  }

  return (
    <main className="app" onMouseDown={handleMouseDown}>
      <h1 className="visually-hidden">Sudoku</h1>
      {/*
       * Firefox hands paste events and clipboard text only to an editable
       * target (TASK-13), so focus lives on this input rather than on the
       * board. Read-only, it still receives pastes, but the browser can write
       * nothing into it. It carries the grid's role and name, and aria-owns
       * points assistive technology at the board's rows.
       */}
      <input
        className="paste-target"
        role="grid"
        aria-label="Sudoku grid"
        id="paste-target"
        aria-owns="sudoku-grid"
        aria-activedescendant={cellId(selected.row, selected.column)}
        aria-describedby={empty ? 'grid-help' : undefined}
        tabIndex={0}
        readOnly
        spellCheck={false}
        ref={pasteTargetRef}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
      />
      <div
        className="grid"
        id="sudoku-grid"
        ref={gridRef}
        // Alternating a and b swaps the animation, so a focus mid-flash restarts it.
        data-flash={flashing ? (focusCount % 2 === 0 ? 'a' : 'b') : undefined}
      >
        {puzzle.cells.map((row, r) => (
          <div className="row" role="row" key={r}>
            {row.map((cell, c) => (
              // data-box numbers the boxes 1–9 for people reading the markup.
              <div
                className={cell.kind === 'empty' ? 'cell' : `cell ${cell.kind}`}
                role="gridcell"
                id={cellId(r, c)}
                data-box={boxOf(r, c) + 1}
                aria-label={cellLabel(cell, r, c)}
                aria-selected={r === selected.row && c === selected.column}
                onClick={() => selectCell(r, c)}
                aria-readonly={cell.kind === 'given' ? true : undefined}
                key={c}
              >
                <CellContents cell={cell} />
              </div>
            ))}
          </div>
        ))}
      </div>
      {/*
       * Always shown, so the player can see what a digit key will do: the
       * chord's mode while its letter is held, else the Sticky mode (keymap.md §2).
       * With C and S both held no mode applies, and the line keeps the Sticky mode.
       */}
      <p className="entry-mode-line" data-entry-mode={activeMode ?? entryMode} aria-live="polite">
        {ENTRY_MODE_NAMES[activeMode ?? entryMode]}
      </p>
      {empty && (
        <p className="hint" id="grid-help">
          Paste a puzzle to start
        </p>
      )}
      <Toasts toasts={toasts} placement={toastPlacement} onDismiss={dismissToast} />
      {pendingImport !== null && (
        <form
          className="import-confirmation"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="import-confirmation-title"
          onSubmit={(event) => {
            event.preventDefault();
            confirmImport();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              confirmImport();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              cancelImport();
            }
          }}
        >
          <div className="import-confirmation-content">
            <h2 id="import-confirmation-title">Replace the current puzzle?</h2>
            <p>Importing will replace the puzzle you are working on.</p>
            <div className="import-confirmation-actions">
              <button type="button" autoFocus onClick={cancelImport}>
                Cancel
              </button>
              <button type="submit">Import</button>
            </div>
          </div>
        </form>
      )}
      {/*
       * Mouse-only: out of the Tab order, and the mousedown handler above
       * keeps focus on the grid when it is clicked (display.md §2).
       */}
      <button
        type="button"
        className="color-scheme-toggle"
        tabIndex={-1}
        aria-label="Dark color scheme"
        aria-pressed={colorScheme === 'dark'}
        onClick={toggleColorScheme}
      >
        {/* A filled or empty dot shows the state by shape as well as color. */}
        <span className="color-scheme-toggle-mark" aria-hidden="true">
          {colorScheme === 'dark' ? '●' : '○'}
        </span>{' '}
        Dark
      </button>
    </main>
  );
}
