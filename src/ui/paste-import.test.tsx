// Pasting a Puzzle onto the grid (TASK-4, AC #1, #4, #5, #6, #9, #10, #11, #12,
// #13; import.md §2, §3, §6). Since TASK-18 a paste is also validated
// (import.md §4), so every Puzzle pasted here to load has exactly one Solution;
// validation itself is covered in import-validation.test.tsx.
//
// Cmd+V on macOS and Ctrl+V elsewhere both reach the page as the browser's
// `paste` event on the focused element, carrying the clipboard text; jsdom has
// no clipboard or shortcut handling, so these tests fire that paste event.
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import puzzle1 from '../../fixtures/puzzles/puzzle-1.txt?raw';
import puzzle2 from '../../fixtures/puzzles/puzzle-2.txt?raw';
import { App } from './App';
import {
  isDarkSchemeRule,
  isLightSchemeRule,
  parseColor,
  parseCss,
  propertyOf,
  resolveVars,
  schemeTokens,
} from './test-support/app-css';
import { boardOf } from './test-support/board';

/**
 * App.css as written. Read from disk because Vitest empties imported CSS, even
 * with ?raw; jsdom does no layout, so some rules can only be checked as text.
 */
const appCss = readFileSync(`${import.meta.dirname}/App.css`, 'utf8');

/** import.md §6 Sample A, `0` for empty. */
const SAMPLE_A_ZEROS = '020060080700001009000809000072000600100000007005000930000307000300500004010020060';
/** import.md §6 Sample A in the site's permalink notation, `-` for empty. */
const SAMPLE_A_DASHES = '-2--6--8-7----1--9---8-9----72---6--1-------7--5---93----3-7---3--5----4-1--2--6-';

/** How long a toast stays before dismissing itself (Alix, TASK-4 step 2). */
const TOAST_MS = 10_000;

/** The one live region that holds every toast (UX-6, approved by Alix). */
const toastRegion = () => screen.getByRole('alert');

/** Every toast on screen, in document order: the live region's children. */
const toastsOnScreen = () =>
  [...toastRegion().children].filter((toast): toast is HTMLElement => toast instanceof HTMLElement);

/** The single toast on screen; fails when there is not exactly one. */
function onlyToast(): HTMLElement {
  const toasts = toastsOnScreen();
  expect(toasts).toHaveLength(1);
  const [toast] = toasts;
  if (toast === undefined) throw new Error('expected one toast');
  return toast;
}

/** The text of every toast on screen, in document order. */
const toastTexts = () => toastsOnScreen().map((toast) => (toast.textContent ?? '').trim());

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

/**
 * puzzle-1 with its Solution's 6 added as a Given at row 1, column 1: still
 * exactly one Solution, with a Given in row 1, column 1, an empty cell beside
 * it, and an empty cell at row 9, column 9.
 */
const GIVEN_6_FIRST = '6' + normalized(puzzle1).slice(1);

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

describe('Paste import: pasting onto an empty grid loads the Puzzle', () => {
  it('the grid can take focus, so a paste can reach it', () => {
    focusGrid(renderApp());
  });

  it('pasting fixture puzzle-1 (nine lines of nine) while the grid has focus loads its Givens', () => {
    const grid = renderAndPaste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });

  it('pasting fixture puzzle-2 while the grid has focus loads its Givens', () => {
    const grid = renderAndPaste(puzzle2);
    expect(gridText(grid)).toBe(normalized(puzzle2));
  });

  it('pasting Sample A in 0-notation loads its 24 Givens in place', () => {
    const grid = renderAndPaste(SAMPLE_A_ZEROS);
    expect(gridText(grid)).toBe(normalized(SAMPLE_A_ZEROS));
    expect(cellsOf(grid).filter((cell) => /^[1-9]$/.test((cell.textContent ?? '').trim()))).toHaveLength(24);
  });

  it('Sample A loads identically from its 0-notation and its --notation forms', () => {
    const fromZeros = renderAndPaste(SAMPLE_A_ZEROS).innerHTML;
    cleanup();
    const fromDashes = renderAndPaste(SAMPLE_A_DASHES).innerHTML;
    expect(fromDashes).toBe(fromZeros);
  });

  it('puzzle-1 loads the same Puzzle from nine lines, one 81-character line, and comma-separated text', () => {
    const cells = puzzle1.replace(/\s/g, '');
    const forms = [puzzle1, cells, cells.split('').join(','), cells.split('').join(' ')];
    const grids = forms.map((text) => {
      cleanup();
      return renderAndPaste(text).innerHTML;
    });
    for (const html of grids) expect(html).toBe(grids[0]);
  });

  it('a Puzzle whose Givens conflict is rejected naming the duplicate, and the grid stays empty', () => {
    const grid = renderAndPaste('55' + '.'.repeat(79));
    expect(gridText(grid)).toBe('.'.repeat(81));
    expect(toastTexts()).toEqual(['two 5s in row 1']);
  });

  it('81 empty cells are rejected as having more than one Solution, the grid stays empty, and a later paste loads normally', () => {
    const grid = renderAndPaste('.'.repeat(81));
    expect(toastTexts()).toEqual(['This puzzle has more than one solution — check for a missing digit.']);
    expect(gridText(grid)).toBe('.'.repeat(81));
    focusGrid(grid);
    paste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });

  it('a successful paste shows no toast', () => {
    renderAndPaste(puzzle1);
    expect(toastsOnScreen()).toHaveLength(0);
    expect(toastRegion()).toBeEmptyDOMElement();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('pasting while the grid does not have focus loads nothing', () => {
    const grid = renderApp();
    (document.activeElement as HTMLElement | null)?.blur();
    fireEvent.paste(document.body, {
      clipboardData: { types: ['text/plain'], getData: () => puzzle1 },
    });
    expect(gridText(grid)).toBe('.'.repeat(81));
  });
});

describe('Paste import: Givens are drawn on the grid', () => {
  it('a Given shows its digit in its cell', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    expect(cellsOf(grid)[0]).toHaveTextContent(/^6$/);
  });

  it('a cell holding a Given is visibly distinct from an empty cell', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    const [givenCell, emptyCell] = cellsOf(grid);
    expect(emptyCell).toHaveTextContent(/^$/);
    expect(givenCell).not.toHaveTextContent(/^$/);
  });

  it('empty cells of a loaded Puzzle show nothing', () => {
    const grid = renderAndPaste(SAMPLE_A_DASHES);
    cellsOf(grid).forEach((cell, i) => {
      if (SAMPLE_A_DASHES[i] === '-') expect(cell).toHaveTextContent(/^$/);
    });
  });
});

describe('Paste import: a rejected paste shows a parse error and leaves the grid as it was', () => {
  it("a paste with a bad character shows a toast \"unexpected 'x' at row 5, column 5\"", () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41));
    expect(toastTexts()).toEqual(["unexpected 'x' at row 5, column 5"]);
  });

  it('a paste that leaves 79 cells shows a toast "found 79 cells, expected 81"', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    expect(toastTexts()).toEqual(['found 79 cells, expected 81']);
  });

  it('a paste with the wrong count and a bad character shows two toasts, the wrong-count error first', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    expect(toastTexts()).toEqual(['found 79 cells, expected 81', "unexpected 'x' at row 5, column 5"]);
  });

  it('a paste with several bad characters names only the first', () => {
    renderAndPaste('Z' + SAMPLE_A_ZEROS.slice(1, 40) + 'Q' + SAMPLE_A_ZEROS.slice(41));
    expect(toastTexts()).toEqual(["unexpected 'Z' at row 1, column 1"]);
  });

  it('a paste with a bad character leaves the empty grid exactly as it was', () => {
    const grid = renderApp();
    const before = boardOf(grid).innerHTML;
    focusGrid(grid);
    paste('Z' + SAMPLE_A_ZEROS.slice(1));
    expect(boardOf(grid).innerHTML).toBe(before);
    expect(gridText(grid)).toBe('.'.repeat(81));
  });

  it('a paste with the wrong number of cells leaves the empty grid exactly as it was', () => {
    const grid = renderApp();
    const before = boardOf(grid).innerHTML;
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 79));
    expect(boardOf(grid).innerHTML).toBe(before);
  });

  it('after a rejected paste, pasting a valid Puzzle onto the still-empty grid loads it', () => {
    const grid = renderApp();
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 79));
    focusGrid(grid);
    paste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });

  it('the parse error toast is outside the grid', () => {
    const grid = renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    const [toast] = toastsOnScreen();
    expect(toast).toBeDefined();
    expect(boardOf(grid).contains(toast ?? null)).toBe(false);
  });
});

describe('Paste import: toasts dismiss themselves after 10 seconds or when clicked', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Lets fake time pass, flushing any React updates it causes. */
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('a parse error toast is still shown just before 10 seconds', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    wait(TOAST_MS - 1);
    expect(toastTexts()).toEqual(['found 79 cells, expected 81']);
  });

  it('a parse error toast is gone at 10 seconds', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    wait(TOAST_MS);
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('a toast added later outlives the one that was already showing', () => {
    const grid = renderApp();
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 79)); // first parse error, at 0 s
    wait(5_000);
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79)); // second parse error, at 5 s
    const [first] = toastsOnScreen();
    wait(TOAST_MS - 5_000 - 1); // just before 10 s
    expect(first).toBeInTheDocument();
    expect(toastsOnScreen()).toHaveLength(3);
    wait(1); // 10 s: the first expires, the later ones remain
    expect(first).not.toBeInTheDocument();
    expect(toastsOnScreen()).toHaveLength(2);
  });

  it('clicking a toast dismisses it before 10 seconds', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    fireEvent.click(onlyToast());
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('clicking anywhere on a toast dismisses it, including its text', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    fireEvent.click(screen.getByText('found 79 cells, expected 81', { exact: false }));
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('with two toasts, clicking the first leaves the second', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    const [first] = toastsOnScreen();
    fireEvent.click(first as HTMLElement);
    expect(toastTexts()).toEqual(["unexpected 'x' at row 5, column 5"]);
  });

  it('a toast shown while another is showing stacks with it, and each keeps its own 10-second timer', () => {
    const grid = renderApp();
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 79)); // first parse error, at 0 s
    wait(5_000);
    focusGrid(grid);
    paste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79)); // second parse error, at 5 s
    expect(toastTexts()).toEqual([
      'found 79 cells, expected 81',
      'found 79 cells, expected 81',
      "unexpected 'x' at row 5, column 5",
    ]);
    const [firstWrong, secondWrong, badChar] = toastsOnScreen();

    wait(TOAST_MS - 5_000 - 1); // just before 10 s
    expect(toastsOnScreen()).toHaveLength(3);

    wait(1); // 10 s: the first toast is gone, the later ones remain
    expect(firstWrong).not.toBeInTheDocument();
    expect(secondWrong).toBeInTheDocument();
    expect(badChar).toBeInTheDocument();
    expect(toastTexts()).toEqual(['found 79 cells, expected 81', "unexpected 'x' at row 5, column 5"]);

    wait(5_000 - 1); // just before 15 s
    expect(secondWrong).toBeInTheDocument();
    expect(badChar).toBeInTheDocument();

    wait(1); // 15 s: 10 s after the second paste appeared
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('with two toasts, both are gone at 10 seconds', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    wait(TOAST_MS - 1);
    expect(toastsOnScreen()).toHaveLength(2);
    wait(1);
    expect(toastsOnScreen()).toHaveLength(0);
  });
});

describe('Paste import: toasts share one live region', () => {
  it('one live region is present before any toast, and empty', () => {
    renderApp();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('two toasts are two plain children of that one region', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(toastsOnScreen()).toHaveLength(2);
    for (const toast of toastsOnScreen()) expect(toast).not.toHaveAttribute('role');
  });

  it('the live region announces each new toast, not the whole stack again', () => {
    renderApp();
    expect(toastRegion()).toHaveAttribute('aria-atomic', 'false');
  });

  it('the live region is outside the grid', () => {
    const grid = renderApp();
    expect(boardOf(grid).contains(toastRegion())).toBe(false);
  });
});

describe('Paste import: the grid keeps focus, so a paste always lands', () => {
  it('the grid has focus as soon as the app opens', () => {
    const grid = renderApp();
    expect(grid.contains(document.activeElement)).toBe(true);
  });

  it('opening the app and pasting straight away loads the Puzzle', () => {
    const grid = renderApp();
    paste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });

  it('pressing the mouse on a toast does not move focus off the grid', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    const [toast] = toastsOnScreen();
    if (toast === undefined) throw new Error('expected a toast');
    // jsdom does not move focus on mousedown, so check that the browser's
    // focus change is cancelled.
    expect(fireEvent.mouseDown(toast)).toBe(false);
  });

  it('pressing and clicking a toast dismisses it, leaves the grid focused, and a later paste lands', () => {
    const grid = renderAndPaste(SAMPLE_A_ZEROS.slice(0, 79));
    const [toast] = toastsOnScreen();
    if (toast === undefined) throw new Error('expected a toast');
    fireEvent.mouseDown(toast);
    fireEvent.click(toast);
    expect(toast).not.toBeInTheDocument();
    expect(grid.contains(document.activeElement)).toBe(true);
    paste(puzzle1);
    expect(gridText(grid)).toBe(normalized(puzzle1));
  });
});

describe('Paste import: pressing the mouse keeps focus on the paste target', () => {
  it('pressing the mouse on the toast stack itself, between toasts, does not move focus', () => {
    renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    expect(fireEvent.mouseDown(toastRegion())).toBe(false);
  });

  it('pressing the mouse on the page background does not move focus', () => {
    renderApp();
    expect(fireEvent.mouseDown(screen.getByRole('main'))).toBe(false);
  });

  // The board itself cannot take focus (only the paste target input can), so
  // pressing the mouse on a cell must not let the browser move focus off it:
  // drags would otherwise lose focus, and every cell click would restart the
  // flash (import.md §2 keeps focus on the grid through clicks).
  it('pressing the mouse on a cell does not move focus off the paste target', () => {
    const grid = renderApp();
    const [cell] = cellsOf(grid);
    if (cell === undefined) throw new Error('expected a cell');
    expect(fireEvent.mouseDown(cell)).toBe(false);
    // jsdom does not move focus on mousedown, so this always passes; the
    // default-prevented check above is the one that guards the fix.
    expect(grid).toHaveFocus();
  });
});

describe('Paste import: Escape dismisses every toast', () => {
  it('pressing Escape while the grid has focus dismisses all the toasts', () => {
    const grid = renderAndPaste(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    expect(toastsOnScreen()).toHaveLength(2);
    fireEvent.keyDown(grid, { key: 'Escape' });
    expect(toastsOnScreen()).toHaveLength(0);
  });

  it('pressing Escape leaves the grid as it was', () => {
    const grid = renderApp();
    focusGrid(grid);
    const before = boardOf(grid).innerHTML;
    paste(SAMPLE_A_ZEROS.slice(0, 79));
    fireEvent.keyDown(grid, { key: 'Escape' });
    expect(boardOf(grid).innerHTML).toBe(before);
    expect(toastsOnScreen()).toHaveLength(0);
  });
});

describe('Paste import: Givens are marked for styling and for screen readers', () => {
  it('a cell holding a Given has the class given, and an empty cell does not', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    const [givenCell, emptyCell] = cellsOf(grid);
    expect(givenCell).toHaveClass('given');
    expect(emptyCell).not.toHaveClass('given');
  });

  it('each cell is labeled with its row, column, and contents', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    const cells = cellsOf(grid);
    expect(cells[0]).toHaveAccessibleName('Row 1, column 1, given 6');
    expect(cells[1]).toHaveAccessibleName('Row 1, column 2, empty');
    expect(cells[80]).toHaveAccessibleName('Row 9, column 9, empty');
  });

  it('a Given is read-only, and an empty cell is not', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    const [givenCell, emptyCell] = cellsOf(grid);
    expect(givenCell).toHaveAttribute('aria-readonly', 'true');
    expect(emptyCell).not.toHaveAttribute('aria-readonly');
  });

  it('the empty grid is described as "Paste a puzzle to start"', () => {
    expect(renderApp()).toHaveAccessibleDescription('Paste a puzzle to start');
  });

  it('once a Puzzle is loaded, the grid no longer asks for a paste', () => {
    expect(renderAndPaste(puzzle1)).toHaveAccessibleDescription('');
    expect(screen.queryByText('Paste a puzzle to start')).not.toBeInTheDocument();
  });
});

describe('Paste import: the empty grid shows a hint', () => {
  it('"Paste a puzzle to start" is shown on screen, not only to screen readers', () => {
    renderApp();
    expect(screen.getByText('Paste a puzzle to start')).not.toHaveClass('visually-hidden');
  });

  it('the hint sits below the grid, outside it', () => {
    const grid = renderApp();
    const hint = screen.getByText('Paste a puzzle to start');
    expect(boardOf(grid).contains(hint)).toBe(false);
    expect(boardOf(grid).compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('the hint takes its color from a token', () => {
    expect(appCss).toMatch(/\.hint\s*\{[^}]*color:\s*var\(--hint-text\)/);
    renderApp();
    expect(screen.getByText('Paste a puzzle to start')).toHaveClass('hint');
  });
});

describe('Paste import: the grid flashes when it takes focus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('the grid is flashing as soon as the app opens, since it takes focus then', () => {
    expect(boardOf(renderApp())).toHaveAttribute('data-flash');
  });

  it('focusing the grid again starts a flash', () => {
    const grid = renderApp();
    wait(1_000);
    expect(boardOf(grid)).not.toHaveAttribute('data-flash');
    act(() => grid.blur());
    act(() => grid.focus());
    expect(boardOf(grid)).toHaveAttribute('data-flash');
  });

  it('the flash ends after exactly 1 second', () => {
    const grid = renderApp();
    wait(999);
    expect(boardOf(grid)).toHaveAttribute('data-flash');
    wait(1);
    expect(boardOf(grid)).not.toHaveAttribute('data-flash');
  });

  it('a focus during a flash restarts it, with a fresh second', () => {
    const grid = renderApp();
    const first = boardOf(grid).getAttribute('data-flash');
    wait(600);
    // The window regaining focus refires focus on the grid.
    fireEvent.focus(grid);
    const second = boardOf(grid).getAttribute('data-flash');
    expect(second).not.toBeNull();
    // A changed value swaps the animation, so the browser starts it over.
    expect(second).not.toBe(first);
    wait(999);
    expect(boardOf(grid)).toHaveAttribute('data-flash');
    wait(1);
    expect(boardOf(grid)).not.toHaveAttribute('data-flash');
  });

  it('the flash leaves the Givens on screen', () => {
    const grid = renderAndPaste(GIVEN_6_FIRST);
    fireEvent.focus(grid);
    expect(boardOf(grid)).toHaveAttribute('data-flash');
    expect(cellsOf(grid)[0]).toHaveTextContent(/^6$/);
    // The flash is the grid's background, so nothing above it may paint one.
    for (const { selector, body } of cssRules()) {
      if (/\.(row|cell|given)\b/.test(selector)) expect(body, selector).not.toMatch(/\bbackground(-color)?\s*:/);
    }
  });
});

/** App.css's innermost rules, comments removed: each selector and its declarations. */
function cssRules(): { selector: string; body: string }[] {
  const css = appCss.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = '', body = '']) => ({
    selector: selector.trim(),
    body,
  }));
}

/** The from and to declarations of a @keyframes block in App.css. */
function keyframesOf(name: string): { from: string; to: string } {
  const css = appCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const block = new RegExp(`@keyframes ${name}\\s*\\{\\s*from\\s*\\{([^}]*)\\}\\s*to\\s*\\{([^}]*)\\}\\s*\\}`).exec(css);
  return { from: block?.[1] ?? '', to: block?.[2] ?? '' };
}

describe('Paste import: the flash and the missing focus ring, as CSS', () => {
  // jsdom runs no animations, so these check App.css as text.
  it('the focused paste target shows no outline', () => {
    const rule = /\.paste-target\s*\{([^}]*)\}/.exec(appCss);
    expect(rule?.[1]).toMatch(/outline:\s*none/);
    expect(appCss).not.toMatch(/\.grid:focus-visible/);
    for (const { selector, body } of cssRules()) {
      if (!/\.grid\b/.test(selector)) continue;
      for (const [, value = ''] of body.matchAll(/\boutline\s*:\s*([^;]*)/g)) expect(value.trim(), selector).toBe('none');
      expect(body, selector).not.toMatch(/\bbox-shadow\s*:/);
    }
  });

  it('the flash fades from var(--grid-focus-flash) over 1s', () => {
    expect(appCss).toMatch(/--grid-focus-flash:/);
    const flashRules = appCss.match(/\.grid\[data-flash='[^']+'\]\s*\{[^}]*\}/g) ?? [];
    expect(flashRules).toHaveLength(2);
    for (const rule of flashRules) expect(rule).toMatch(/animation:\s*\S+\s+1s\b/);
    for (const variant of ['a', 'b']) {
      const rule = new RegExp(`\\.grid\\[data-flash='${variant}'\\]\\s*\\{([^}]*)\\}`).exec(appCss);
      expect(rule?.[1]).toMatch(new RegExp(`animation:\\s*grid-focus-flash-${variant}\\s+1s\\b`));
      const { from, to } = keyframesOf(`grid-focus-flash-${variant}`);
      expect(from).toMatch(/var\(--grid-focus-flash\)/);
      expect(to).toMatch(/var\(--cell-background\)/);
    }
    const keyframes = appCss.match(/@keyframes grid-focus-flash-\w+\s*\{[^@]*?\n\}/g) ?? [];
    expect(keyframes).toHaveLength(2);
    for (const block of keyframes) expect(block).toMatch(/from\s*\{[^}]*var\(--grid-focus-flash\)/);
  });
});

// TASK-13: in a real browser (Firefox 160), pasting while the grid has focus
// did nothing. Firefox hands paste events and clipboard text only to an
// editable target, so with a plain focusable div the paste event fires on the
// page (document) with empty clipboard data, and a handler on the grid never
// runs. jsdom fires paste wherever a test aims it, which is why the tests
// above passed while the app was broken. jsdom cannot reproduce Firefox's
// behavior, so these tests pin down the parts of the fix it can check: the
// grid's focus is owned by a read-only input (an editable target, so the
// browser hands it the clipboard text), a paste is handled on the window
// wherever it is aimed while that input has focus, and the input lets no
// typing change it or the grid and shows no caret.
// The page-aimed pastes below carry full clipboard text, so they test the
// window-level listener, not Firefox's empty pre-fix page paste.
describe('Paste import: a paste reaches the Puzzle the way a real browser sends it (TASK-13)', () => {
  /** A paste aimed at the page rather than the grid, carrying the clipboard text: exercises the window-level listener. */
  function pasteOnPage(text: string): boolean {
    return fireEvent.paste(document.body, {
      clipboardData: {
        types: ['text/plain'],
        getData: (format: string) => (format === 'text/plain' || format === 'text' ? text : ''),
      },
    });
  }

  it('a paste the browser aims at the page still loads the Givens while the grid has focus', () => {
    const grid = renderApp();
    focusGrid(grid);
    pasteOnPage(SAMPLE_A_ZEROS);
    expect(gridText(grid)).toBe(normalized(SAMPLE_A_ZEROS));
  });

  it('a rejected paste the browser aims at the page still shows the parse error toasts', () => {
    const grid = renderApp();
    focusGrid(grid);
    pasteOnPage(SAMPLE_A_ZEROS.slice(0, 40) + 'x' + SAMPLE_A_ZEROS.slice(41, 79));
    expect(toastTexts()).toEqual(['found 79 cells, expected 81', "unexpected 'x' at row 5, column 5"]);
    expect(gridText(grid)).toBe('.'.repeat(81));
  });

  it('the paste target is a focusable input, so the browser hands it the clipboard text', () => {
    const target = renderApp();
    expect(target).toBeInstanceOf(HTMLInputElement);
    // A disabled input receives no paste; a read-only one does.
    expect(target).not.toBeDisabled();
    target.focus();
    expect(document.activeElement).toBe(target);
    paste(SAMPLE_A_ZEROS);
    expect(gridText(target)).toBe(normalized(SAMPLE_A_ZEROS));
  });

  it('typing into the paste target inserts no text: it is read-only and the cells stay empty', () => {
    const target = renderApp();
    expect(target).toBeInstanceOf(HTMLInputElement);
    expect(target).toHaveAttribute('readonly');
    target.focus();
    target.dispatchEvent(
      new InputEvent('beforeinput', { inputType: 'insertText', data: 'x', bubbles: true, cancelable: true }),
    );
    // jsdom never inserts beforeinput text, so this value check cannot fail
    // here; the readonly assertion above is the one with teeth (dropping
    // readOnly fails the test).
    expect((target as HTMLInputElement).value).toBe('');
    expect(gridText(target)).toBe('.'.repeat(81));
  });

  it('the paste target shows no caret, and its caret color comes from a token in both color schemes', () => {
    const rules = parseCss(appCss);
    expect(propertyOf(rules, '.paste-target', 'caret-color')).toMatch(/^var\(--grid-caret\)$/);
    // The board is not editable, so it needs no caret of its own.
    expect(propertyOf(rules, '.grid', 'caret-color')).toBeUndefined();
    const light = rules.filter(isLightSchemeRule).flatMap((rule) => rule.declarations);
    const dark = rules.filter(isDarkSchemeRule).flatMap((rule) => rule.declarations);
    expect(light.map((d) => d.property)).toContain('--grid-caret');
    expect(dark.map((d) => d.property)).toContain('--grid-caret');
    for (const scheme of ['light', 'dark'] as const) {
      const caret = resolveVars('var(--grid-caret)', schemeTokens(rules, scheme)).trim();
      // Invisible: fully transparent, so the caret cannot read as a focus indicator.
      const alpha = caret.toLowerCase() === 'transparent' ? 0 : parseColor(caret).a;
      expect(alpha, `${scheme}: --grid-caret is ${caret}`).toBe(0);
    }
  });
});
