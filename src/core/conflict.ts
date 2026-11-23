// Conflicts (CONTEXT.md): a digit that duplicates another digit in the same
// row, column, or box. Detectable without knowing the Solution.
import { GRID_SIZE, boxOf, type Digit, type Puzzle } from './puzzle';

/** The kind of unit a Conflict lies in. */
export type UnitKind = 'row' | 'column' | 'box';

/**
 * One duplicated digit within one unit: the unit's kind and 0-based index
 * (boxes numbered left to right, top to bottom), the digit, and how many
 * cells of the unit hold it (two or more).
 */
export type UnitConflict = {
  readonly unit: UnitKind;
  readonly index: number;
  readonly digit: Digit;
  readonly count: number;
};

const UNIT_ORDER: readonly UnitKind[] = ['row', 'column', 'box'];

const DIGITS: readonly Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** The unit of a kind that holds the cell at a 0-based row and column. */
function unitIndexOf(unit: UnitKind, row: number, column: number): number {
  if (unit === 'row') return row;
  if (unit === 'column') return column;
  return boxOf(row, column);
}

/**
 * The first Conflict among the Puzzle's digits (Givens and Placed digits),
 * searching rows, then columns, then boxes, lowest index first, and within a
 * unit the lowest digit first; undefined when there is none.
 */
export function firstConflict(puzzle: Puzzle): UnitConflict | undefined {
  for (const unit of UNIT_ORDER) {
    // counts[index][digit]: how many cells of that unit hold that digit.
    const counts = Array.from({ length: GRID_SIZE }, () => new Array<number>(GRID_SIZE + 1).fill(0));
    puzzle.cells.forEach((cells, r) => {
      cells.forEach((cell, c) => {
        if (cell.kind !== 'given' && cell.kind !== 'placed') return;
        const unitCounts = counts[unitIndexOf(unit, r, c)];
        if (unitCounts !== undefined) unitCounts[cell.digit] = (unitCounts[cell.digit] ?? 0) + 1;
      });
    });
    for (const [index, unitCounts] of counts.entries()) {
      for (const digit of DIGITS) {
        const count = unitCounts[digit] ?? 0;
        if (count >= 2) return { unit, index, digit, count };
      }
    }
  }
  return undefined;
}
