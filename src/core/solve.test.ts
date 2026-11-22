// The solver classifying a Puzzle's Givens by their number of solutions (TASK-17;
// import.md §4): no solution, exactly one, or more than one. Import validation
// (TASK-18) calls this at import time; feedback (TASK-22, TASK-23) consumes the
// found solution later.
//
// The classification of a many-solution puzzle is itself the proof of
// exhaustive search (AC #5): returning 'many' requires having found a second
// solution, so a solver that stops at the first solution would answer 'one'
// and fail these tests.
//
// Uses Vitest globals so this file imports only from src/core/. Puzzle text is
// inlined here rather than read from fixtures/, for the same reason as
// parse.test.ts.
import { createEmptyPuzzle } from './puzzle';
import { parsePuzzle } from './parse';
import { solvePuzzle } from './solve';
import type { Digit, Puzzle } from './puzzle';

/** import.md §6 Sample A, `0` for empty. */
const SAMPLE_A = '020060080700001009000809000072000600100000007005000930000307000300500004010020060';
/** Sample A's verified solution (import.md §6, checked 2026-10-24 by exhaustive search). */
const SAMPLE_A_SOLUTION = '923765481786241359451839276872493615139652847645178932264317598397586124518924763';

/** fixtures/puzzles/puzzle-1.txt, inlined. */
const PUZZLE_1 = '..3295...42..67..9.....18..57.1.4..6.4.5.9.2.3..6.2.74..84.....9..75..31...9136..';
/** fixtures/puzzles/puzzle-1.solution.txt, inlined. */
const PUZZLE_1_SOLUTION = '683295417421867359795341862572134986846579123319682574138426795964758231257913648';

/** Splits an 81-character solution string into nine rows of nine digits. */
function solutionOf(text: string): readonly Digit[][] {
  return Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c): Digit => Number(text[r * 9 + c]) as Digit),
  );
}

/** The Puzzle a parseable 81-character string describes (Givens and empties). */
function puzzleOf(text: string): Puzzle {
  const result = parsePuzzle(text);
  if (!result.ok) throw new Error(`test puzzle does not parse: ${result.errors[0]?.message}`);
  return result.puzzle;
}

describe('a puzzle with exactly one solution', () => {
  it('Sample A (import.md §6) classifies as one', () => {
    expect(solvePuzzle(puzzleOf(SAMPLE_A))).toMatchObject({ kind: 'one' });
  });

  it('the found solution matches the verified one in import.md §6 (AC #2)', () => {
    const result = solvePuzzle(puzzleOf(SAMPLE_A));
    if (result.kind !== 'one') throw new Error(`expected one solution, got ${result.kind}`);
    expect(result.solution).toEqual(solutionOf(SAMPLE_A_SOLUTION));
  });

  it('puzzle-1 classifies as one and matches its verified solution', () => {
    const result = solvePuzzle(puzzleOf(PUZZLE_1));
    if (result.kind !== 'one') throw new Error(`expected one solution, got ${result.kind}`);
    expect(result.solution).toEqual(solutionOf(PUZZLE_1_SOLUTION));
  });
});

describe('a puzzle with more than one solution', () => {
  it('Sample A with the Given at row 1, column 2 removed classifies as many (AC #3)', () => {
    const removed = puzzleOf(SAMPLE_A.replace(/^02/, '00'));
    expect(solvePuzzle(removed)).toMatchObject({ kind: 'many' });
  });

  it('the empty grid classifies as many', () => {
    expect(solvePuzzle(createEmptyPuzzle())).toMatchObject({ kind: 'many' });
  });

  it('a grid with a single Given classifies as many', () => {
    const single = puzzleOf('.'.repeat(81).slice(0, 40) + '5' + '.'.repeat(40));
    expect(solvePuzzle(single)).toMatchObject({ kind: 'many' });
  });
});

describe('a puzzle with no solution', () => {
  it('conflicting Givens in a row classify as none (AC #4)', () => {
    // puzzle-1 row 1 gains a second 5 in column 2 (next to the 5 in column 6).
    const conflict = puzzleOf('.53295...42..67..9.....18..57.1.4..6.4.5.9.2.3..6.2.74..84.....9..75..31...9136..');
    expect(solvePuzzle(conflict)).toMatchObject({ kind: 'none' });
  });

  it('conflicting Givens in a box classify as none', () => {
    // puzzle-1 top-left box gains a second 2 at row 3, column 3 (the first is
    // at row 2, column 2); neither the row nor the column holds a 2.
    const conflict = puzzleOf('..3295...42..67..9..2..18..57.1.4..6.4.5.9.2.3..6.2.74..84.....9..75..31...9136..');
    expect(solvePuzzle(conflict)).toMatchObject({ kind: 'none' });
  });

  // The three sparse conflicts below have many completions apart from the
  // conflict, so only the conflict check stops the search. Without the check
  // these tests never pass (the search runs for minutes).
  it('two equal Givens in a row, every other cell empty, classify as none', () => {
    // A 5 at row 1, column 1 and a 5 at row 1, column 5; nothing else.
    const conflict = puzzleOf('5...5............................................................................');
    expect(solvePuzzle(conflict)).toMatchObject({ kind: 'none' });
  });

  it('two equal Givens in a column, every other cell empty, classify as none', () => {
    // A 5 at row 1, column 1 and a 5 at row 5, column 1; nothing else.
    const conflict = puzzleOf('5...................................5............................................');
    expect(solvePuzzle(conflict)).toMatchObject({ kind: 'none' });
  });

  it('two equal Givens in a box, sharing neither row nor column, every other cell empty, classify as none', () => {
    // A 5 at row 1, column 1 and a 5 at row 2, column 2, both in the top-left
    // box; nothing else.
    const conflict = puzzleOf('5.........5......................................................................');
    expect(solvePuzzle(conflict)).toMatchObject({ kind: 'none' });
  });

  it('a puzzle with no conflicting Givens but no solution classifies as none', () => {
    // Sample A with a 4 added at row 1, column 1: the 4 conflicts with no
    // Given, but the exhaustive search proves no solution completes the set.
    const unsolvable = puzzleOf('420060080700001009000809000072000600100000007005000930000307000300500004010020060');
    expect(solvePuzzle(unsolvable)).toMatchObject({ kind: 'none' });
  });
});

describe('the solve finishes in under a second (import.md §4)', () => {
  // A sparse Puzzle with no conflicting Givens and no Solution: only a
  // search that proves no completion quickly finishes in time. The time is
  // checked with an explicit assertion, because Vitest's timeout cannot
  // interrupt a synchronous call; the generous `it` timeout lets a slow solve
  // finish and fail on the time assertion instead.
  it('a sparse puzzle with no conflicting Givens and no solution classifies as none in under a second', () => {
    const unsolvable = puzzleOf('.....5.8....6.1.43..........1.5........1.6...3.......553.....61........4.........');
    const start = performance.now();
    const result = solvePuzzle(unsolvable);
    const elapsed = performance.now() - start;
    expect(result).toMatchObject({ kind: 'none' });
    expect(elapsed).toBeLessThan(1000);
  }, 120_000);
});
