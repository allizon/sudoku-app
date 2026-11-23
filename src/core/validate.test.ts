// Import validation (TASK-18; import.md §1, §4): pasted text is parsed, then
// checked in order — parse error, conflicting Givens, no solution, more than
// one solution — and the first failure rejects it. An accepted Puzzle comes
// with its Solution, found at import time from its Givens alone.
//
// Conflict messages name one duplicate: "two 5s in row 3", "two 5s in column
// 3", "two 5s in box 4", with boxes numbered 1–9 left to right, top to bottom.
// When the Givens conflict in several places, only the first is named: rows
// before columns before boxes, the lowest-numbered unit first, and within a
// unit the lowest duplicated digit first. The count is a word: "two", "three".
// (Approved by Alix in TASK-18.)
//
// The parse errors themselves are covered in parse.test.ts; here they only
// need to come through unchanged and ahead of every other check.
//
// Uses Vitest globals so this file imports only from src/core/. Puzzle text is
// inlined here rather than read from fixtures/, for the same reason as
// parse.test.ts.
import { parsePuzzle } from './parse';
import type { Puzzle } from './puzzle';
import { validateImport } from './validate';

/** import.md §6 Sample A, `0` for empty. */
const SAMPLE_A = '020060080700001009000809000072000600100000007005000930000307000300500004010020060';
/** import.md §6 Sample A in the site's permalink notation, `-` for empty. */
const SAMPLE_A_DASHES = '-2--6--8-7----1--9---8-9----72---6--1-------7--5---93----3-7---3--5----4-1--2--6-';
/** Sample A's verified Solution (import.md §6, checked 2026-10-24 by exhaustive search). */
const SAMPLE_A_SOLUTION = '923765481786241359451839276872493615139652847645178932264317598397586124518924763';

/** fixtures/puzzles/puzzle-1.txt, inlined. */
const PUZZLE_1 = '..3295...42..67..9.....18..57.1.4..6.4.5.9.2.3..6.2.74..84.....9..75..31...9136..';
/** fixtures/puzzles/puzzle-1.solution.txt, inlined. */
const PUZZLE_1_SOLUTION = '683295417421867359795341862572134986846579123319682574138426795964758231257913648';

const NO_SOLUTION_MESSAGE = 'This puzzle has no solution — check for a mistyped digit.';
const MANY_SOLUTIONS_MESSAGE = 'This puzzle has more than one solution — check for a missing digit.';

/** The text with the cell at a 0-based index (row * 9 + column) replaced. */
const withCell = (text: string, index: number, char: string) => text.slice(0, index) + char + text.slice(index + 1);

/** 81 empty cells with digits at the given 0-based indexes (row * 9 + column). */
function sparse(digits: Readonly<Record<number, string>>): string {
  return Array.from({ length: 81 }, (_, i) => digits[i] ?? '.').join('');
}

/**
 * Sample A with a 4 at row 1, column 1: no Given in that row, column, or box
 * is a 4, so nothing conflicts, but the Solution has a 9 there, so no
 * completion exists (checked with solvePuzzle).
 */
const SAMPLE_A_NO_SOLUTION = withCell(SAMPLE_A, 0, '4');

/** Sample A without its Given 2 at row 1, column 2: more than one Solution (checked with solvePuzzle). */
const SAMPLE_A_MANY_SOLUTIONS = withCell(SAMPLE_A, 1, '0');

/**
 * Sample A with an 8 at row 1, column 1: it duplicates the Given 8 at row 1,
 * column 8, and nothing in column 1 or box 1. It has no Solution either.
 */
const SAMPLE_A_TWO_8S_IN_ROW_1 = withCell(SAMPLE_A, 0, '8');

/** The rejection messages, in order; fails when the text is accepted. */
function rejectionOf(text: string): readonly string[] {
  const result = validateImport(text);
  if (result.ok) throw new Error('expected the import to be rejected, but it was accepted');
  return result.errors.map((error) => error.message);
}

/** The accepted Puzzle and its Solution; fails when the text is rejected. */
function acceptedOf(text: string) {
  const result = validateImport(text);
  if (!result.ok) throw new Error(`expected the import to be accepted: ${result.errors.map((e) => e.message).join('; ')}`);
  return result;
}

/** A Solution as 81 digits, read left to right, top to bottom. */
const solutionText = (solution: readonly (readonly number[])[]) => solution.flat().join('');

/** The Puzzle a parseable text describes. */
function parsed(text: string): Puzzle {
  const result = parsePuzzle(text);
  if (!result.ok) throw new Error('test puzzle does not parse');
  return result.puzzle;
}

describe('Import validation: Givens that conflict are rejected, naming the duplicate (AC #1)', () => {
  it('two 5s in row 3 (different columns and boxes) are rejected with "two 5s in row 3"', () => {
    // Row 3, columns 1 and 5: boxes 1 and 2.
    expect(rejectionOf(sparse({ 18: '5', 22: '5' }))).toEqual(['two 5s in row 3']);
  });

  it('two 5s in column 3 (different rows and boxes) are rejected with "two 5s in column 3"', () => {
    // Rows 1 and 5, column 3: boxes 1 and 4.
    expect(rejectionOf(sparse({ 2: '5', 38: '5' }))).toEqual(['two 5s in column 3']);
  });

  it('two 5s in box 4 (different rows and columns) are rejected with "two 5s in box 4"', () => {
    // Row 4, column 1 and row 5, column 2: both in box 4 (rows 4–6, columns 1–3).
    expect(rejectionOf(sparse({ 27: '5', 37: '5' }))).toEqual(['two 5s in box 4']);
  });

  it('boxes are numbered left to right, top to bottom: two 7s in the bottom-right box are "two 7s in box 9"', () => {
    // Row 7, column 7 and row 9, column 9.
    expect(rejectionOf(sparse({ 60: '7', 80: '7' }))).toEqual(['two 7s in box 9']);
  });

  it('a digit 1 is named in the plural like any other: "two 1s in column 9"', () => {
    // Rows 1 and 9, column 9: boxes 3 and 9.
    expect(rejectionOf(sparse({ 8: '1', 80: '1' }))).toEqual(['two 1s in column 9']);
  });

  it('two 5s that share both a row and a box are named by the row: "two 5s in row 1"', () => {
    expect(rejectionOf('55' + '.'.repeat(79))).toEqual(['two 5s in row 1']);
  });

  it('when one row holds duplicates of two digits, the lower digit is named: "two 3s in row 1"', () => {
    // Two 5s and two 3s, all in row 1 (and box 1): 3 is the lower digit.
    expect(rejectionOf('55.33' + '.'.repeat(76))).toEqual(['two 3s in row 1']);
  });

  it('three of a digit in one row are counted: "three 5s in row 1"', () => {
    expect(rejectionOf('555' + '.'.repeat(78))).toEqual(['three 5s in row 1']);
  });

  it('Sample A with an extra 8 that duplicates a Given in its row is rejected with "two 8s in row 1"', () => {
    expect(rejectionOf(SAMPLE_A_TWO_8S_IN_ROW_1)).toEqual(['two 8s in row 1']);
  });

  it('when Givens conflict in a row and in a column, only the row is named', () => {
    // Two 2s in row 7 (columns 4 and 8) and two 8s in column 1 (rows 2 and 6).
    expect(rejectionOf(sparse({ 57: '2', 61: '2', 9: '8', 45: '8' }))).toEqual(['two 2s in row 7']);
  });

  it('when Givens conflict in a column and in a box, only the column is named', () => {
    // Two 3s in column 9 (rows 1 and 9) and two 4s in box 1 (row 1, column 1 and row 2, column 2).
    expect(rejectionOf(sparse({ 8: '3', 80: '3', 0: '4', 10: '4' }))).toEqual(['two 3s in column 9']);
  });

  it('when two rows have conflicting Givens, only the lower-numbered row is named', () => {
    // Two 6s in row 8 (columns 1 and 9) and two 9s in row 2 (columns 2 and 6).
    expect(rejectionOf(sparse({ 63: '6', 71: '6', 10: '9', 14: '9' }))).toEqual(['two 9s in row 2']);
  });
});

describe('Import validation: a Puzzle with no Solution is rejected (AC #2)', () => {
  it(`Givens that do not conflict but leave no Solution are rejected with "${NO_SOLUTION_MESSAGE}"`, () => {
    expect(rejectionOf(SAMPLE_A_NO_SOLUTION)).toEqual([NO_SOLUTION_MESSAGE]);
  });
});

describe('Import validation: a Puzzle with more than one Solution is rejected (AC #3)', () => {
  it(`Sample A missing one Given is rejected with "${MANY_SOLUTIONS_MESSAGE}"`, () => {
    expect(rejectionOf(SAMPLE_A_MANY_SOLUTIONS)).toEqual([MANY_SOLUTIONS_MESSAGE]);
  });

  it('81 empty cells have more than one Solution, so they are rejected with the same message', () => {
    expect(rejectionOf('.'.repeat(81))).toEqual([MANY_SOLUTIONS_MESSAGE]);
  });

  it('a lone Given has more than one Solution, so it is rejected with the same message', () => {
    expect(rejectionOf('7' + '.'.repeat(80))).toEqual([MANY_SOLUTIONS_MESSAGE]);
  });
});

describe('Import validation: the checks run in order, and the first failure rejects (AC #4)', () => {
  it('a parse error is reported exactly as the parser reports it', () => {
    const text = SAMPLE_A.slice(0, 40) + 'x' + SAMPLE_A.slice(41, 79);
    const parse = parsePuzzle(text);
    if (parse.ok) throw new Error('test text should not parse');
    expect(rejectionOf(text)).toEqual(parse.errors.map((error) => error.message));
    expect(rejectionOf(text)).toEqual(['found 79 cells, expected 81', "unexpected 'x' at row 5, column 5"]);
  });

  it('a parse error comes before conflicting Givens: 79 cells holding two 5s in row 1 report only the count', () => {
    expect(rejectionOf('55' + '.'.repeat(77))).toEqual(['found 79 cells, expected 81']);
  });

  it('a parse error comes before conflicting Givens: a bad character after two 5s reports only the character', () => {
    expect(rejectionOf('55x' + '.'.repeat(78))).toEqual(["unexpected 'x' at row 1, column 3"]);
  });

  it('conflicting Givens come before no Solution: Sample A with a duplicate 8 names the duplicate, not "no solution"', () => {
    expect(rejectionOf(SAMPLE_A_TWO_8S_IN_ROW_1)).not.toContain(NO_SOLUTION_MESSAGE);
    expect(rejectionOf(SAMPLE_A_TWO_8S_IN_ROW_1)).toEqual(['two 8s in row 1']);
  });

  it('conflicting Givens come before more than one Solution: two 5s on an otherwise empty grid name the duplicate', () => {
    const text = sparse({ 18: '5', 22: '5' });
    expect(rejectionOf(text)).not.toContain(MANY_SOLUTIONS_MESSAGE);
    expect(rejectionOf(text)).toEqual(['two 5s in row 3']);
  });

  it('each rejection carries exactly one message once the text parses', () => {
    for (const text of [SAMPLE_A_TWO_8S_IN_ROW_1, SAMPLE_A_NO_SOLUTION, SAMPLE_A_MANY_SOLUTIONS]) {
      expect(rejectionOf(text)).toHaveLength(1);
    }
  });
});

describe("Import validation: an accepted Puzzle comes with its Solution (AC #5)", () => {
  it('Sample A is accepted, with its verified Solution', () => {
    expect(solutionText(acceptedOf(SAMPLE_A).solution)).toBe(SAMPLE_A_SOLUTION);
  });

  it('puzzle-1 is accepted, with the Solution in puzzle-1.solution.txt', () => {
    expect(solutionText(acceptedOf(PUZZLE_1).solution)).toBe(PUZZLE_1_SOLUTION);
  });

  it('the accepted Puzzle is the parsed Puzzle: its Givens in place and every other cell empty', () => {
    expect(acceptedOf(SAMPLE_A).puzzle).toEqual(parsed(SAMPLE_A));
  });

  it('Sample A in its --notation form is accepted with the same Puzzle and Solution', () => {
    const fromDashes = acceptedOf(SAMPLE_A_DASHES);
    expect(fromDashes.puzzle).toEqual(acceptedOf(SAMPLE_A).puzzle);
    expect(solutionText(fromDashes.solution)).toBe(SAMPLE_A_SOLUTION);
  });

  it('the Solution is nine rows of nine digits that agree with every Given', () => {
    const { puzzle, solution } = acceptedOf(PUZZLE_1);
    expect(solution).toHaveLength(9);
    solution.forEach((row, r) => {
      expect(row).toHaveLength(9);
      row.forEach((digit, c) => {
        const cell = puzzle.cells[r]?.[c];
        if (cell?.kind === 'given') expect(digit).toBe(cell.digit);
      });
    });
  });
});
