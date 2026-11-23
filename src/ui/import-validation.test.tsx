// Import validation as the player sees it (TASK-18, AC #1, #2, #3, #4, #6, #7;
// import.md §4, §5): a paste that parses but whose Givens conflict, or that has
// no Solution or more than one, is rejected with a toast saying why, and the
// current Puzzle stays exactly as it was. The checks themselves are unit-tested
// in src/core/validate.test.ts; these tests cover the toasts and the grid.
//
// jsdom has no clipboard, so these tests fire the browser's `paste` event on
// the focused paste target, as paste-import.test.tsx does.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import puzzle1 from '../../fixtures/puzzles/puzzle-1.txt?raw';
import { App } from './App';
import { boardOf } from './test-support/board';

/** import.md §6 Sample A, `0` for empty. */
const SAMPLE_A_ZEROS = '020060080700001009000809000072000600100000007005000930000307000300500004010020060';

/** The text with the cell at a 0-based index (row * 9 + column) replaced. */
const withCell = (text: string, index: number, char: string) => text.slice(0, index) + char + text.slice(index + 1);

/** Sample A with an 8 at row 1, column 1, duplicating the Given 8 at row 1, column 8. */
const SAMPLE_A_TWO_8S_IN_ROW_1 = withCell(SAMPLE_A_ZEROS, 0, '8');
/** Sample A with a 4 at row 1, column 1: no Given conflicts, but no Solution exists. */
const SAMPLE_A_NO_SOLUTION = withCell(SAMPLE_A_ZEROS, 0, '4');
/** Sample A without its Given 2 at row 1, column 2: more than one Solution. */
const SAMPLE_A_MANY_SOLUTIONS = withCell(SAMPLE_A_ZEROS, 1, '0');

const NO_SOLUTION_MESSAGE = 'This puzzle has no solution — check for a mistyped digit.';
const MANY_SOLUTIONS_MESSAGE = 'This puzzle has more than one solution — check for a missing digit.';

/** Every rejected-but-parseable paste, with the one toast it must show. */
const REJECTIONS = [
  ['Givens that conflict', SAMPLE_A_TWO_8S_IN_ROW_1, 'two 8s in row 1'],
  ['no Solution', SAMPLE_A_NO_SOLUTION, NO_SOLUTION_MESSAGE],
  ['more than one Solution', SAMPLE_A_MANY_SOLUTIONS, MANY_SOLUTIONS_MESSAGE],
] as const;

/** The one live region that holds every toast. */
const toastRegion = () => screen.getByRole('alert');

/** The text of every toast on screen, in document order. */
const toastTexts = () =>
  [...toastRegion().children]
    .filter((toast): toast is HTMLElement => toast instanceof HTMLElement)
    .map((toast) => (toast.textContent ?? '').trim());

function renderApp() {
  render(<App />);
  return screen.getByRole('grid');
}

/** The 81 cells of the grid, left to right, top to bottom. */
function cellsOf(grid: HTMLElement): HTMLElement[] {
  return within(boardOf(grid))
    .getAllByRole('row')
    .flatMap((row) => within(row).getAllByRole('gridcell'));
}

/** The grid as 81 characters: a cell's digit, or `.` for a cell showing nothing. */
function gridText(grid: HTMLElement): string {
  return cellsOf(grid)
    .map((cell) => (cell.textContent ?? '').trim() || '.')
    .join('');
}

/** The Puzzle text with whitespace removed and every empty-cell character as `.`. */
const normalized = (text: string) => text.replace(/[\s,]/g, '').replace(/[0-]/g, '.');

/** Gives the grid focus, as a player tabbing or clicking onto it would. */
function focusGrid(grid: HTMLElement) {
  grid.focus();
  expect(grid.contains(document.activeElement)).toBe(true);
}

/** Pastes text (Cmd+V / Ctrl+V) onto whatever has focus. */
function paste(text: string) {
  const target = document.activeElement ?? document.body;
  fireEvent.paste(target, {
    clipboardData: {
      types: ['text/plain'],
      getData: (format: string) => (format === 'text/plain' || format === 'text' ? text : ''),
    },
  });
}

/** Renders the app, focuses the grid, and pastes text onto it. */
function renderAndPaste(text: string) {
  const grid = renderApp();
  focusGrid(grid);
  paste(text);
  return grid;
}

/** Presses and releases a key on whatever has focus (usually the grid). */
function pressKey(key: string, options?: Omit<KeyboardEventInit, 'key'>) {
  const target = document.activeElement ?? document.body;
  fireEvent.keyDown(target, { key, ...options });
  fireEvent.keyUp(target, { key, ...options });
}

/** Whether the replace-puzzle confirmation is on screen. */
const hasConfirmationDialog = () => screen.queryByRole('alertdialog') !== null;

describe('Import validation: a rejected paste shows one toast saying why (AC #1, #2, #3, #7)', () => {
  it('pasting Givens that conflict shows the toast "two 8s in row 1"', () => {
    renderAndPaste(SAMPLE_A_TWO_8S_IN_ROW_1);
    expect(toastTexts()).toEqual(['two 8s in row 1']);
  });

  it('pasting two 5s in column 3 on an otherwise empty grid shows the toast "two 5s in column 3"', () => {
    const text = '..5' + '.'.repeat(35) + '5' + '.'.repeat(42); // rows 1 and 5, column 3
    renderAndPaste(text);
    expect(toastTexts()).toEqual(['two 5s in column 3']);
  });

  it(`pasting a Puzzle with no Solution shows the toast "${NO_SOLUTION_MESSAGE}"`, () => {
    renderAndPaste(SAMPLE_A_NO_SOLUTION);
    expect(toastTexts()).toEqual([NO_SOLUTION_MESSAGE]);
  });

  it(`pasting a Puzzle with more than one Solution shows the toast "${MANY_SOLUTIONS_MESSAGE}"`, () => {
    renderAndPaste(SAMPLE_A_MANY_SOLUTIONS);
    expect(toastTexts()).toEqual([MANY_SOLUTIONS_MESSAGE]);
  });

  it('pasting 81 empty cells shows the more-than-one-Solution toast', () => {
    renderAndPaste('.'.repeat(81));
    expect(toastTexts()).toEqual([MANY_SOLUTIONS_MESSAGE]);
  });

  it('the rejection toast is outside the grid, in the one live region', () => {
    const grid = renderAndPaste(SAMPLE_A_NO_SOLUTION);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(boardOf(grid).contains(toastRegion())).toBe(false);
    expect(toastRegion()).not.toBeEmptyDOMElement();
  });

  it('a rejection toast is dismissed by Escape, like a parse error toast', () => {
    renderAndPaste(SAMPLE_A_MANY_SOLUTIONS);
    expect(toastTexts()).toEqual([MANY_SOLUTIONS_MESSAGE]);
    pressKey('Escape');
    expect(toastTexts()).toEqual([]);
  });

  it('pasting the same rejected text twice shows exactly one toast, not two', () => {
    renderAndPaste(SAMPLE_A_TWO_8S_IN_ROW_1);
    paste(SAMPLE_A_TWO_8S_IN_ROW_1);
    expect(toastTexts()).toEqual(['two 8s in row 1']);
  });

  it('a valid paste after a rejected one loads the Puzzle and leaves no toast behind', () => {
    const grid = renderAndPaste(SAMPLE_A_NO_SOLUTION);
    expect(toastTexts()).toEqual([NO_SOLUTION_MESSAGE]);
    paste(SAMPLE_A_ZEROS);
    expect(gridText(grid)).toBe(normalized(SAMPLE_A_ZEROS));
    expect(toastTexts()).toEqual([]);
  });

  it('Sample A, which has exactly one Solution, still loads with no toast', () => {
    const grid = renderAndPaste(SAMPLE_A_ZEROS);
    expect(gridText(grid)).toBe(normalized(SAMPLE_A_ZEROS));
    expect(toastTexts()).toEqual([]);
  });
});

describe('Import validation: the first failure is the one shown (AC #4)', () => {
  it('79 cells holding conflicting Givens show only the parse error', () => {
    renderAndPaste('55' + '.'.repeat(77));
    expect(toastTexts()).toEqual(['found 79 cells, expected 81']);
  });

  it('conflicting Givens with no Solution show only the conflict', () => {
    renderAndPaste(SAMPLE_A_TWO_8S_IN_ROW_1);
    expect(toastTexts()).toEqual(['two 8s in row 1']);
  });

  it('conflicting Givens on an otherwise empty grid show only the conflict, not the many-Solutions toast', () => {
    renderAndPaste('55' + '.'.repeat(79));
    expect(toastTexts()).toEqual(['two 5s in row 1']);
  });
});

describe('Import validation: a rejected paste leaves the current Puzzle exactly as it was (AC #6)', () => {
  it.each(REJECTIONS)('a paste with %s leaves the empty grid exactly as it was, hint included', (_label, text) => {
    const grid = renderApp();
    const before = boardOf(grid).innerHTML;
    focusGrid(grid);
    paste(text);
    expect(boardOf(grid).innerHTML).toBe(before);
    expect(gridText(grid)).toBe('.'.repeat(81));
    expect(screen.getByText('Paste a puzzle to start')).toBeInTheDocument();
  });

  it.each(REJECTIONS)(
    'a paste with %s over a Puzzle of only Givens leaves that Puzzle in place, without asking',
    (_label, text, message) => {
      const grid = renderAndPaste(puzzle1);
      const before = boardOf(grid).innerHTML;
      paste(text);
      expect(hasConfirmationDialog()).toBe(false);
      expect(boardOf(grid).innerHTML).toBe(before);
      expect(toastTexts()).toEqual([message]);
    },
  );

  it.each(REJECTIONS)(
    'a paste with %s over a Puzzle in progress shows no confirmation and leaves its Placed digits in place',
    (_label, text, message) => {
      const grid = renderAndPaste(puzzle1);
      pressKey('7', { code: 'Digit7' }); // place a 7 in row 1, column 1
      const before = boardOf(grid).innerHTML;
      paste(text);
      expect(hasConfirmationDialog()).toBe(false);
      expect(boardOf(grid).innerHTML).toBe(before);
      expect(gridText(grid)).toBe('7' + normalized(puzzle1).slice(1));
      expect(toastTexts()).toEqual([message]);
    },
  );

  it('a rejected paste leaves the undo history intact: undo still removes the Placed digit', () => {
    const grid = renderAndPaste(puzzle1);
    pressKey('7', { code: 'Digit7' });
    paste(SAMPLE_A_MANY_SOLUTIONS);
    pressKey('z', { code: 'KeyZ', metaKey: true });
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });

  it('a rejected paste leaves the Selected cell in place', () => {
    const grid = renderAndPaste(puzzle1);
    pressKey('ArrowRight');
    pressKey('7', { code: 'Digit7' });
    paste(SAMPLE_A_NO_SOLUTION);
    expect(grid).toHaveAttribute('aria-activedescendant', 'cell-1-2');
  });

  it('a rejected paste leaves the Entry mode in place', () => {
    renderAndPaste(puzzle1);
    pressKey('n', { code: 'KeyN' }); // center mode
    paste(SAMPLE_A_TWO_8S_IN_ROW_1);
    expect(screen.getByText(/mode$/i)).toHaveTextContent('Center mode');
  });

  it('after a rejected paste, pasting a valid Puzzle onto the still-empty grid loads it', () => {
    const grid = renderAndPaste(SAMPLE_A_NO_SOLUTION);
    focusGrid(grid);
    paste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });
});

describe('Import validation: an earlier rejection never outlives the next import (milestones.md M0)', () => {
  it('a valid paste confirmed over a Puzzle in progress loads it and leaves no toast from the earlier rejection', () => {
    const grid = renderAndPaste(puzzle1);
    paste(SAMPLE_A_NO_SOLUTION);
    expect(toastTexts()).toEqual([NO_SOLUTION_MESSAGE]);
    pressKey('7', { code: 'Digit7' }); // a Placed digit, so the next import asks first
    paste(SAMPLE_A_ZEROS);
    expect(hasConfirmationDialog()).toBe(true);
    pressKey('Enter');
    expect(hasConfirmationDialog()).toBe(false);
    expect(gridText(grid)).toBe(normalized(SAMPLE_A_ZEROS));
    expect(toastTexts()).toEqual([]);
  });
});

describe('Import validation: a repeated rejection replaces its toast with a fresh 10 seconds (milestones.md M0)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Lets fake time pass, flushing any React updates it causes. */
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('pasting the same rejected text 6 seconds later keeps its toast showing 6 seconds after that', () => {
    renderAndPaste(SAMPLE_A_TWO_8S_IN_ROW_1);
    wait(6_000);
    paste(SAMPLE_A_TWO_8S_IN_ROW_1);
    wait(6_000); // 12 seconds after the first paste: its old timer would have fired
    expect(toastTexts()).toEqual(['two 8s in row 1']);
  });
});
