// Import validation (import.md §1, §4): pasted text is parsed, then checked in
// order — parse errors, conflicting Givens, no Solution, more than one
// Solution — and the first failure rejects it. An accepted Puzzle comes with
// its Solution, found at import time from its Givens alone.
import { firstConflict, type UnitConflict } from './conflict';
import { parsePuzzle, type ParseError } from './parse';
import type { Puzzle } from './puzzle';
import { solvePuzzle, type Solution } from './solve';

/** One reason an import was rejected, shown to the player as written. */
export type ImportError = ParseError;

/**
 * The accepted Puzzle and its one Solution, or every reason the import was
 * rejected: all parse errors when the text does not parse, otherwise one.
 */
export type ImportResult =
  | { readonly ok: true; readonly puzzle: Puzzle; readonly solution: Solution }
  | { readonly ok: false; readonly errors: readonly ImportError[] };

export const NO_SOLUTION_MESSAGE = 'This puzzle has no solution — check for a mistyped digit.';
export const MANY_SOLUTIONS_MESSAGE = 'This puzzle has more than one solution — check for a missing digit.';

const COUNT_WORDS: readonly string[] = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** A Conflict as the player reads it: "two 5s in row 3", "three 5s in box 4". */
function describeConflict({ unit, index, digit, count }: UnitConflict): string {
  return `${COUNT_WORDS[count] ?? String(count)} ${digit}s in ${unit} ${index + 1}`;
}

const rejected = (message: string): ImportResult => ({ ok: false, errors: [{ message }] });

/** Validates pasted text as an import (import.md §4). */
export function validateImport(text: string): ImportResult {
  const parsed = parsePuzzle(text);
  if (!parsed.ok) return parsed;

  const { puzzle } = parsed;
  // A freshly parsed Puzzle holds only Givens, so this checks the Givens.
  const conflict = firstConflict(puzzle);
  if (conflict !== undefined) return rejected(describeConflict(conflict));

  const result = solvePuzzle(puzzle);
  if (result.kind === 'none') return rejected(NO_SOLUTION_MESSAGE);
  if (result.kind === 'many') return rejected(MANY_SOLUTIONS_MESSAGE);
  return { ok: true, puzzle, solution: result.solution };
}
