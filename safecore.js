// The locks: how many pins each box has and how many false ticks there are. One tick every 6 degrees of turning.
export const STEP = 6, HOLD = .7, REACH = 10;
export const PLAN = { 3: [[2, 0], [3, 1], [3, 2]], 5: [[2, 0], [2, 0], [3, 1], [3, 2], [4, 2]], 7: [[2, 0], [2, 0], [3, 0], [3, 1], [3, 2], [4, 2], [4, 3]] };
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// the next right place, on the other side, always where the wrist can still get to
export function next(cell, mid, dir, decoys) {
  const lo = mid - REACH, hi = mid + REACH; let c = cell + dir * ri(4, 11); if (c < lo || c > hi || Math.abs(c - cell) < 3) { c = Math.max(lo, Math.min(hi, c)); if (Math.abs(c - cell) < 3) { dir = -dir; c = Math.max(lo, Math.min(hi, cell + dir * ri(4, 11))); } }
  const D = []; for (let k = 0; k < 60 && D.length < decoys; k++) { const x = ri(Math.min(cell, c) - 1, Math.max(cell, c) + 3); if (Math.abs(x - c) >= 2 && Math.abs(x - cell) >= 2 && !D.some(y => Math.abs(y - x) < 2)) D.push(x); } return { c, dir, D };
}
