/**
 * Spatial navigation for masonry grids (Google Images).
 *
 * Google Images lays results out in fixed-width columns whose items have
 * varying heights, so "rows" drift apart while columns stay aligned. Moving
 * up/down therefore stays within the current column, and moving left/right
 * picks the item in the neighbouring column whose vertical centre is closest.
 * Positions are read from the live layout on every move, so this also works
 * when the grid reflows (e.g. 5 → 3 columns while the preview panel is open).
 */

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export type GridDirection = 'up' | 'down' | 'left' | 'right';

const centerX = (b: Box): number => b.left + b.width / 2;
const centerY = (b: Box): number => b.top + b.height / 2;
const isVisible = (b: Box): boolean => b.width > 0 && b.height > 0;

/** Two boxes share a column when they overlap horizontally by more than half
 * of the narrower one. */
const sameColumn = (a: Box, b: Box): boolean => {
  const overlap =
    Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  return overlap > Math.min(a.width, b.width) / 2;
};

interface Candidate {
  readonly index: number;
  readonly box: Box;
}

const minBy = <T>(items: readonly T[], score: (t: T) => number): T | null =>
  items.reduce<T | null>(
    (best, item) => (best === null || score(item) < score(best) ? item : best),
    null
  );

const findVertical = (
  candidates: readonly Candidate[],
  from: Box,
  direction: 'up' | 'down'
): Candidate | null => {
  const sign = direction === 'down' ? 1 : -1;
  const inColumn = candidates.filter(
    (c) =>
      sameColumn(c.box, from) && sign * (centerY(c.box) - centerY(from)) > 0
  );
  return minBy(inColumn, (c) => sign * (centerY(c.box) - centerY(from)));
};

const findHorizontal = (
  candidates: readonly Candidate[],
  from: Box,
  direction: 'left' | 'right'
): Candidate | null => {
  const sign = direction === 'right' ? 1 : -1;
  const onSide = candidates.filter(
    (c) =>
      !sameColumn(c.box, from) && sign * (centerX(c.box) - centerX(from)) > 0
  );
  // Nearest column first, then the item closest vertically within it.
  const nearest = minBy(onSide, (c) => sign * (centerX(c.box) - centerX(from)));
  if (nearest === null) return null;
  const column = onSide.filter((c) => sameColumn(c.box, nearest.box));
  return minBy(column, (c) => Math.abs(centerY(c.box) - centerY(from)));
};

/**
 * Index of the item to move to from `fromIndex` in `direction`, or null when
 * there is none (edge of the grid). Pure: reads only the given boxes.
 */
export const findGridNeighbor = (
  boxes: readonly Box[],
  fromIndex: number,
  direction: GridDirection
): number | null => {
  const from = boxes[fromIndex];
  if (from === undefined) return null;
  const candidates = boxes
    .map((box, index) => ({ box, index }))
    .filter((c) => c.index !== fromIndex && isVisible(c.box));
  if (!isVisible(from)) {
    // The current item collapsed (e.g. hidden by a re-render), so it has no
    // usable position: fall back to the nearest visible item in DOM order.
    const forward = direction === 'down' || direction === 'right';
    const ordered = forward
      ? candidates.filter((c) => c.index > fromIndex)
      : candidates.filter((c) => c.index < fromIndex).reverse();
    return ordered[0]?.index ?? null;
  }
  const found =
    direction === 'up' || direction === 'down'
      ? findVertical(candidates, from, direction)
      : findHorizontal(candidates, from, direction);
  return found?.index ?? null;
};
