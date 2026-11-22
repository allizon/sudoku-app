/**
 * The board: the element that holds the grid's rows and cells and draws the
 * grid (its background, border, and focus flash).
 *
 * The `grid` role sits on the element that owns keyboard focus. When that is a
 * focus proxy (TASK-13: a read-only input, which has no children), it points at
 * the board with `aria-owns`, the way assistive technology finds the rows; a
 * grid without `aria-owns` is the board itself. Tests reach rows, cells, and the
 * board's own markup through this, never through the focus element's children.
 */
export function boardOf(grid: HTMLElement): HTMLElement {
  const owned = grid.getAttribute('aria-owns');
  if (owned === null) {
    if (grid instanceof HTMLInputElement) throw new Error('the grid is an input but owns no board (no aria-owns)');
    return grid;
  }
  const board = grid.ownerDocument.getElementById(owned);
  if (board === null) throw new Error(`the grid's aria-owns names no element: ${owned}`);
  return board;
}
