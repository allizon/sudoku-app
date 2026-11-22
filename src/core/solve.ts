// The solver: classifies the Puzzle's Givens by their number of solutions
// (import.md §4): no solution, exactly one, or more than one. Import
// validation (import.md §4) rejects a Puzzle with none or more than one;
// feedback (feedback.md §4, §5) consumes the found solution of a Puzzle with
// exactly one.
//
// The search is exhaustive backtracking: it keeps searching after the first
// solution and stops only when the search space is used up (proving exactly
// one solution, or none) or a second solution is found (proving more than
// one). Nothing accepts a first solution as final, so 'many' is always proven,
// never guessed.
import { GRID_SIZE, boxOf, type Digit, type Puzzle } from './puzzle';

/** One solved row: nine digits. */
export type DigitRow = readonly Digit[];

/** A solved grid: nine rows of nine digits. */
export type Solution = readonly DigitRow[];

/** What the exhaustive search proved about the Puzzle's Givens. */
export type SolverResult =
  | { readonly kind: 'none' }
  | { readonly kind: 'one'; readonly solution: Solution }
  | { readonly kind: 'many' };

const DIGITS: readonly Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Every digit's bit set: the digits open to a cell nothing constrains. */
const ALL_DIGITS = DIGITS.reduce((mask, digit) => mask | (1 << digit), 0);

/** The bit for a digit; a unit's or cell's digits are held as a bitmask. */
const bit = (digit: Digit): number => 1 << digit;

/** The number of digits set in a mask. */
function digitCount(mask: number): number {
  let count = 0;
  for (const digit of DIGITS) {
    if ((mask & bit(digit)) !== 0) count += 1;
  }
  return count;
}

/** A filled 81-cell grid as nine rows; every cell must hold a digit. */
function toSolution(grid: readonly (Digit | 0)[]): Solution {
  return Array.from({ length: GRID_SIZE }, (_, r) =>
    grid.slice(r * GRID_SIZE, (r + 1) * GRID_SIZE).map((digit) => {
      if (digit === 0) throw new Error('toSolution: grid has an empty cell');
      return digit;
    }),
  );
}

/** The entry at an index the solver computed itself; a miss is a solver bug. */
function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`solver: index ${index} out of range`);
  return item;
}

/** Cell index (0–80) for a 0-based row and column, read left to right. */
const indexOf = (r: number, c: number): number => r * GRID_SIZE + c;

/** The three units (row, column, box) of each cell, as indexes into a 27-mask array. */
const UNITS_OF: readonly (readonly [number, number, number])[] = Array.from(
  { length: GRID_SIZE * GRID_SIZE },
  (_, i): readonly [number, number, number] => {
    const r = Math.floor(i / GRID_SIZE);
    const c = i % GRID_SIZE;
    return [r, GRID_SIZE + c, 2 * GRID_SIZE + boxOf(r, c)];
  },
);

/** The nine cells of each unit (rows 0–8, columns 9–17, boxes 18–26). */
const CELLS_OF_UNIT: readonly (readonly number[])[] = Array.from({ length: 3 * GRID_SIZE }, (_, u) =>
  UNITS_OF.flatMap((units, i) => (units.includes(u) ? [i] : [])),
);

/**
 * Classifies the Puzzle by its Givens alone: the Solution agrees with
 * every Given (CONTEXT.md), so Placed digits and Candidates are ignored.
 * Returns 'none', 'one' with the found solution, or 'many'.
 */
export function solvePuzzle(puzzle: Puzzle): SolverResult {
  // grid[i]: the digit in cell i, or 0 while the cell is free.
  const grid = new Array<Digit | 0>(GRID_SIZE * GRID_SIZE).fill(0);
  // used[u]: the digits unit u (rows 0–8, columns 9–17, boxes 18–26) holds.
  const used = new Array<number>(3 * GRID_SIZE).fill(0);

  const unitsOf = (i: number): readonly [number, number, number] => at(UNITS_OF, i);
  const usedAt = (i: number): number => {
    const [row, column, box] = unitsOf(i);
    return at(used, row) | at(used, column) | at(used, box);
  };
  const setUnits = (i: number, digit: Digit, on: boolean): void => {
    for (const u of unitsOf(i)) {
      const mask = at(used, u);
      used[u] = on ? mask | bit(digit) : mask & ~bit(digit);
    }
  };

  let conflict = false;
  puzzle.cells.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (cell.kind !== 'given') return;
      const i = indexOf(r, c);
      // Conflicting Givens leave no solution (import.md §4).
      if ((usedAt(i) & bit(cell.digit)) !== 0) conflict = true;
      grid[i] = cell.digit;
      setUnits(i, cell.digit, true);
    });
  });
  if (conflict) return { kind: 'none' };

  let count = 0;
  let firstSolution: Solution | undefined;

  // open[i]: the digits still open to free cell i (0 for a filled cell),
  // refreshed at each step of the search.
  const open = new Array<number>(GRID_SIZE * GRID_SIZE).fill(0);

  /** Fills cell i with digit, searches on, then empties it again. */
  function tryPlacing(i: number, digit: Digit): void {
    grid[i] = digit;
    setUnits(i, digit, true);
    search();
    grid[i] = 0;
    setUnits(i, digit, false);
  }

  function search(): void {
    // Each step branches on the smallest forced choice it can find:
    //  - a free cell, over the digits open to it (the cell must hold one), or
    //  - a unit and a digit it lacks, over the unit's cells open to that
    //    digit (the unit must hold it somewhere; a hidden single when only
    //    one cell is open).
    // Either way the branches cover every completion, and a choice with no
    // options ends the branch, so the search stays exhaustive: it stops early
    // only once a second solution is proven.
    let bestCell = -1;
    let bestCellOpen = 0;
    let bestSize = GRID_SIZE + 1;
    let anyFree = false;
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i] !== 0) {
        open[i] = 0;
        continue;
      }
      anyFree = true;
      const cellOpen = ALL_DIGITS & ~usedAt(i);
      open[i] = cellOpen;
      const n = digitCount(cellOpen);
      if (n === 0) return; // a free cell no digit fits: no completion here
      if (n < bestSize) {
        bestCell = i;
        bestCellOpen = cellOpen;
        bestSize = n;
      }
    }
    if (!anyFree) {
      // No free cell left: the grid is complete, so this is a solution.
      count += 1;
      if (count === 1) firstSolution = toSolution(grid);
      return;
    }

    let bestUnit = -1;
    let bestDigit: Digit = 1;
    if (bestSize > 1) {
      for (let u = 0; u < CELLS_OF_UNIT.length; u += 1) {
        const unitUsed = at(used, u);
        const cells = at(CELLS_OF_UNIT, u);
        for (const digit of DIGITS) {
          if ((unitUsed & bit(digit)) !== 0) continue;
          let n = 0;
          for (const i of cells) {
            if ((at(open, i) & bit(digit)) !== 0) n += 1;
          }
          if (n === 0) return; // a digit with no cell left in this unit
          if (n < bestSize) {
            bestUnit = u;
            bestDigit = digit;
            bestSize = n;
          }
        }
      }
    }

    if (bestUnit === -1) {
      for (const digit of DIGITS) {
        if ((bestCellOpen & bit(digit)) === 0) continue;
        tryPlacing(bestCell, digit);
        if (count >= 2) return; // a second solution is proven; stop
      }
    } else {
      // Snapshot the options: open[] is overwritten by deeper steps.
      const cells = at(CELLS_OF_UNIT, bestUnit).filter((i) => (at(open, i) & bit(bestDigit)) !== 0);
      for (const i of cells) {
        tryPlacing(i, bestDigit);
        if (count >= 2) return; // a second solution is proven; stop
      }
    }
  }

  search();
  if (count >= 2) return { kind: 'many' };
  if (firstSolution !== undefined) return { kind: 'one', solution: firstSolution };
  return { kind: 'none' };
}
