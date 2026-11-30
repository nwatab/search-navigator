import { findGridNeighbor, type Box } from '../src/services/grid-navigation';

const box = (left: number, top: number, height: number, width = 100): Box => ({
  left,
  top,
  width,
  height,
});

// A 3-column masonry grid in DOM order, with drifting rows:
//
//   x=0        x=110      x=220
//   [0] 0-100  [1] 0-60   [2] 0-150
//   [3] 110-160[4] 70-250 [5] 160-200
//   [6] 170-300           [7] 210-260
const grid: Box[] = [
  box(0, 0, 100),
  box(110, 0, 60),
  box(220, 0, 150),
  box(0, 110, 50),
  box(110, 70, 180),
  box(220, 160, 40),
  box(0, 170, 130),
  box(220, 210, 50),
];

describe('findGridNeighbor', () => {
  it('moves down and up within the same column, not in DOM order', () => {
    expect(findGridNeighbor(grid, 0, 'down')).toBe(3);
    expect(findGridNeighbor(grid, 3, 'down')).toBe(6);
    expect(findGridNeighbor(grid, 6, 'up')).toBe(3);
    expect(findGridNeighbor(grid, 2, 'down')).toBe(5);
    expect(findGridNeighbor(grid, 5, 'down')).toBe(7);
  });

  it('returns null at the top and bottom of a column', () => {
    expect(findGridNeighbor(grid, 0, 'up')).toBeNull();
    expect(findGridNeighbor(grid, 4, 'down')).toBeNull();
  });

  it('moves sideways to the vertically closest item in the adjacent column', () => {
    // [6] centre y=235 → column 2 holds [1] (30) and [4] (160): pick [4].
    expect(findGridNeighbor(grid, 6, 'right')).toBe(4);
    // [4] centre y=160 → column 3: [2] 75, [5] 180, [7] 235: pick [5].
    expect(findGridNeighbor(grid, 4, 'right')).toBe(5);
    // [7] centre y=235 → column 2: [4] (160) is closer than [1] (30).
    expect(findGridNeighbor(grid, 7, 'left')).toBe(4);
    // Skips nothing: from column 1, left is the edge.
    expect(findGridNeighbor(grid, 3, 'left')).toBeNull();
    expect(findGridNeighbor(grid, 5, 'right')).toBeNull();
  });

  it('goes to the nearest column, not one further away', () => {
    expect(findGridNeighbor(grid, 0, 'right')).toBe(1);
  });

  it('ignores hidden (zero-size) items', () => {
    const withHidden = [...grid, box(0, 120, 0, 0)];
    expect(findGridNeighbor(withHidden, 0, 'down')).toBe(3);
  });

  it('falls back to DOM order when the current item has collapsed', () => {
    const collapsed = grid.map((b, i) => (i === 3 ? box(0, 0, 0, 0) : b));
    expect(findGridNeighbor(collapsed, 3, 'down')).toBe(4);
    expect(findGridNeighbor(collapsed, 3, 'right')).toBe(4);
    expect(findGridNeighbor(collapsed, 3, 'up')).toBe(2);
    expect(findGridNeighbor(collapsed, 3, 'left')).toBe(2);
  });

  it('returns null for an out-of-range index', () => {
    expect(findGridNeighbor(grid, 99, 'down')).toBeNull();
    expect(findGridNeighbor([], 0, 'down')).toBeNull();
  });
});
