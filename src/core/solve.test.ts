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

describe('the solve branches over every open cell of a unit', () => {
  it('a sparse puzzle whose search branches on a digit with several open cells in a unit classifies as many', () => {
    // 20 Givens, no conflicting Givens; a plain backtracking count also finds
    // two solutions. A solver that tries only some of a unit's open cells for
    // a digit misses every solution and answers none.
    const sparse = puzzleOf('.84..5............7..3..8......3...68.....12..1..8.5...3.4.6....6...8..1.........');
    expect(solvePuzzle(sparse)).toMatchObject({ kind: 'many' });
  });
});

describe('the solve agrees with a plain backtracking count', () => {
  /** The 20 cells sharing a row, column, or box with each cell (0-80). */
  const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const peers = new Set<number>();
    for (let k = 0; k < 9; k += 1) {
      peers.add(r * 9 + k);
      peers.add(k * 9 + c);
    }
    const br = r - (r % 3);
    const bc = c - (c % 3);
    for (let a = 0; a < 3; a += 1) {
      for (let b = 0; b < 3; b += 1) peers.add((br + a) * 9 + bc + b);
    }
    peers.delete(i);
    return [...peers];
  });

  /** Whether a digit fits cell i: no peer holds it. */
  const fits = (grid: readonly number[], i: number, digit: number): boolean =>
    (PEERS[i] ?? []).every((p) => grid[p] !== digit);

  /**
   * Deliberately simple reference: the first empty cell, digits 1-9 in
   * order, peers checked, stopping at the second solution. Returns the
   * number of solutions (0, 1, or 2 meaning two or more) and the first.
   */
  function referenceCount(givens: readonly number[]): { count: number; first?: string } {
    const grid = [...givens];
    if (grid.some((digit, i) => digit !== 0 && !fits(grid, i, digit))) return { count: 0 };
    let count = 0;
    let first: string | undefined;
    const search = (): void => {
      const i = grid.indexOf(0);
      if (i === -1) {
        count += 1;
        if (count === 1) first = grid.join('');
        return;
      }
      for (let digit = 1; digit <= 9; digit += 1) {
        if (!fits(grid, i, digit)) continue;
        grid[i] = digit;
        search();
        grid[i] = 0;
        if (count >= 2) return;
      }
    };
    search();
    return first === undefined ? { count } : { count, first };
  }

  /** mulberry32: a small seeded PRNG, so the batch is the same on every run. */
  function seededRandom(seed: number): () => number {
    let a = seed;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * 80 Puzzles from Sample A's and puzzle-1's Solutions, each blanked down to
   * 22-40 Givens; about a third have one Given changed to another digit that
   * conflicts with no Given, so puzzles with no solution appear. Seed and
   * sizes are chosen so the reference count stays fast; changing any of them
   * changes the batch.
   */
  function seededBatch(): number[][] {
    const random = seededRandom(2);
    const batch: number[][] = [];
    for (let k = 0; k < 80; k += 1) {
      const grid = [...(k % 2 === 1 ? SAMPLE_A_SOLUTION : PUZZLE_1_SOLUTION)].map(Number);
      const order = Array.from({ length: 81 }, (_, i) => i);
      for (let i = 80; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
      }
      const kept = 22 + Math.floor(random() * 19);
      for (const i of order.slice(kept)) grid[i] = 0;
      if (random() < 0.35) {
        const i = order[Math.floor(random() * kept)] ?? 0;
        const others: number[] = [];
        for (let digit = 1; digit <= 9; digit += 1) {
          if (digit !== grid[i] && fits(grid, i, digit)) others.push(digit);
        }
        if (others.length > 0) grid[i] = others[Math.floor(random() * others.length)] ?? 0;
      }
      batch.push(grid);
    }
    return batch;
  }

  it('a seeded batch of sparse puzzles gets the same classification, and the same Solution when there is one', () => {
    const KIND_OF_COUNT = ['none', 'one', 'many'] as const;
    const kinds = { none: 0, one: 0, many: 0 };
    for (const givens of seededBatch()) {
      const text = givens.join('');
      const expected = referenceCount(givens);
      const kind = KIND_OF_COUNT[expected.count] ?? 'many';
      kinds[kind] += 1;
      const result = solvePuzzle(puzzleOf(text));
      expect(result.kind, text).toBe(kind);
      if (result.kind === 'one' && expected.first !== undefined) {
        expect(result.solution, text).toEqual(solutionOf(expected.first));
      }
    }
    // The batch covers all three classifications, so it cannot drift into
    // testing only one of them.
    expect(kinds).toEqual({ none: 17, one: 5, many: 58 });
  });
});
