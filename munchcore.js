// The maps of munch.html: six ways to lay one out, finding the way through it, and seeing across it.
"use strict";
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// each one gets set(x, y, open) and fills the inside of a cols x rows board (both odd); the outer ring stays wall
const LAYOUTS = {
  hedge(c, r, set) {                                     // a winding maze with many loops
    const n = (c - 1) / 2, m = (r - 1) / 2, seen = new Set(["0,0"]), st = [[0, 0]]; set(1, 1, 1);
    while (st.length) {
      const [i, j] = st[st.length - 1], d = mix(DIRS).find(q => i + q[0] >= 0 && i + q[0] < n && j + q[1] >= 0 && j + q[1] < m && !seen.has((i + q[0]) + "," + (j + q[1])));
      if (!d) { st.pop(); continue; }
      set(2 * i + 1 + d[0], 2 * j + 1 + d[1], 1); set(2 * (i + d[0]) + 1, 2 * (j + d[1]) + 1, 1); seen.add((i + d[0]) + "," + (j + d[1])); st.push([i + d[0], j + d[1]]);
    }
    for (let k = n * m * .45; k > 0; k--) Math.random() < .5 ? set(2 * ri(1, n - 1), 2 * ri(0, m - 1) + 1, 1) : set(2 * ri(0, n - 1) + 1, 2 * ri(1, m - 1), 1);
  },
  aisles(c, r, set, all) {                               // long shelves with gaps
    all(1); const flat = Math.random() < .35;
    if (flat) for (let y = 2; y < r - 2; y += 2) { let x = ri(2, 3); while (x < c - 3) { const l = ri(3, 6); for (let k = 0; k < l && x + k < c - 2; k++) set(x + k, y, 0); x += l + ri(1, 2); } }
    else for (let x = 3; x < c - 2; x += 3) { let y = ri(2, 3); while (y < r - 2) { const l = ri(2, 4); for (let k = 0; k < l && y + k < r - 2; k++) set(x, y + k, 0); y += l + 1; } }
  },
  blocks(c, r, set, all, get) {                          // scattered chunks, always a way around each
    all(1); const P = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], [[0, 0]]];
    for (let k = 0; k < 700; k++) {
      const p = P[k > 500 ? 7 : ri(0, 6)], x = ri(2, c - 3), y = ri(2, r - 3);
      if (p.every(([a, b]) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (x + a > c - 3 || y + b > r - 3 || !get(x + a + i, y + b + j)) return false; return true; })) for (const [a, b] of p) set(x + a, y + b, 0);
    }
  },
  rooms(c, r, set, all) {                                // rooms with two doors on every side
    all(1); const vx = [], hy = [], nx = c > 27 ? 4 : 3, ny = r > 14 ? 3 : 2;
    for (let i = 1; i < nx; i++) vx.push(Math.round(i * (c - 1) / nx)); for (let i = 1; i < ny; i++) hy.push(Math.round(i * (r - 1) / ny));
    for (const x of vx) for (let y = 1; y < r - 1; y++) set(x, y, 0); for (const y of hy) for (let x = 1; x < c - 1; x++) set(x, y, 0);
    const xs = [0, ...vx, c - 1], ys = [0, ...hy, r - 1];
    for (const x of vx) for (let j = 0; j < ny; j++) for (const y of mix([...Array(ys[j + 1] - ys[j] - 1)].map((_, k) => ys[j] + 1 + k)).slice(0, 2)) set(x, y, 1);
    for (const y of hy) for (let i = 0; i < nx; i++) for (const x of mix([...Array(xs[i + 1] - xs[i] - 1)].map((_, k) => xs[i] + 1 + k)).slice(0, 2)) set(x, y, 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (xs[i] + xs[i + 1]) >> 1, y = (ys[j] + ys[j + 1]) >> 1; set(x, y, 0); if (Math.random() < .5) set(x + 1, y, 0); if (Math.random() < .4) set(x, y - 1, 0); }
  },
  rings(c, r, set, all) {                                // one ring inside another
    all(1);
    for (let i = 2; i < r / 2 - .5; i += 2) {
      const ring = []; for (let x = i; x < c - i; x++) { ring.push([x, i]); if (r - 1 - i !== i) ring.push([x, r - 1 - i]); } for (let y = i + 1; y < r - 1 - i; y++) ring.push([i, y], [c - 1 - i, y]);
      for (const [x, y] of ring) set(x, y, 0); for (const [x, y] of mix(ring).slice(0, Math.max(4, Math.round(ring.length / 5)))) set(x, y, 1);
    }
  },
  cave(c, r, set, all, get) {                            // round, natural holes
    all(1); const spots = []; for (let k = 0; k < 900 && spots.length < c * r / 13; k++) { const q = [ri(2, c - 3), ri(2, r - 3)]; if (spots.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > 3.1)) spots.push(q); }
    for (const q of spots) { set(q[0], q[1], 0); for (const d of mix([...DIRS, [1, 1], [-1, 1]]).slice(0, ri(2, 4))) { const x = q[0] + d[0], y = q[1] + d[1]; if (spots.every(o => o === q || Math.max(Math.abs(o[0] - x), Math.abs(o[1] - y)) > 2 || Math.hypot(o[0] - x, o[1] - y) > 2.3)) set(x, y, 0); } }
    for (let x = 1; x < c - 1; x++) { set(x, 1, 1); set(x, r - 2, 1); } for (let y = 1; y < r - 1; y++) { set(1, y, 1); set(c - 2, y, 1); }
  },
};
function makeMap(kind, cols, rows) {
  const open = new Uint8Array(cols * rows), at = (x, y) => y * cols + x, get = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && open[at(x, y)] === 1, inner = (x, y) => x > 0 && y > 0 && x < cols - 1 && y < rows - 1;
  const set = (x, y, v) => { if (inner(x, y)) open[at(x, y)] = v; }, all = v => { for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) set(x, y, v); };
  LAYOUTS[kind](cols, rows, set, all, get);
  const list = () => { const l = []; for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (get(x, y)) l.push([x, y]); return l; };
  const flood = (x, y) => { const s = new Set([at(x, y)]), q = [[x, y]]; for (let h = 0; h < q.length; h++) for (const [a, b] of DIRS) { const c = q[h][0] + a, d = q[h][1] + b; if (get(c, d) && !s.has(at(c, d))) { s.add(at(c, d)); q.push([c, d]); } } return s; };
  for (let k = 0; k < 80; k++) {                         // every corner can be reached
    const l = list(), s = flood(...l[0]), lost = l.find(c => !s.has(at(c[0], c[1]))); if (!lost) break;
    const near = l.filter(c => s.has(at(c[0], c[1]))).reduce((a, b) => Math.abs(b[0] - lost[0]) + Math.abs(b[1] - lost[1]) < Math.abs(a[0] - lost[0]) + Math.abs(a[1] - lost[1]) ? b : a); let [x, y] = lost;
    while (x !== near[0]) { x += Math.sign(near[0] - x); set(x, y, 1); } while (y !== near[1]) { y += Math.sign(near[1] - y); set(x, y, 1); }
  }
  for (let k = 0; k < 300; k++) {                        // and nobody gets trapped in a dead end
    const e = list().find(([x, y]) => DIRS.filter(d => get(x + d[0], y + d[1])).length < 2); if (!e) break;
    const w = mix(DIRS).filter(d => inner(e[0] + d[0], e[1] + d[1]) && !get(e[0] + d[0], e[1] + d[1])); if (!w.length) break;
    const d = w.find(q => get(e[0] + 2 * q[0], e[1] + 2 * q[1])) || w[0]; set(e[0] + d[0], e[1] + d[1], 1);
  }
  const M = { cols, rows, open, at, free: get, cells: list(), fields: new Map() };
  M.field = (x, y) => {                                  // steps from every tile to this one; kept, since the walls never move
    const k = at(x, y); let f = M.fields.get(k); if (f) return f;
    f = new Int16Array(cols * rows).fill(9999); f[k] = 0; const q = [[x, y]];
    for (let h = 0; h < q.length; h++) { const [a, b] = q[h], v = f[at(a, b)] + 1; for (const [dx, dy] of DIRS) { const c = a + dx, e = b + dy; if (get(c, e) && f[at(c, e)] > v) { f[at(c, e)] = v; q.push([c, e]); } } }
    M.fields.set(k, f); return f;
  };
  M.near = (x, y) => M.cells.reduce((b, c) => Math.hypot(c[0] - x, c[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? c : b);
  M.sees = (a, b, r = .3) => {                           // is the straight way between two points free for a body this wide
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * r, ny = dx / d * r, n = Math.ceil(d / .25);
    for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, y = a[1] + dy * i / n; for (const s of [-1, 1]) if (!get(Math.floor(x + nx * s), Math.floor(y + ny * s))) return false; } return true;
  };
  M.push = (e, r) => {                                   // keep a round body out of the walls; true when it touched one
    let hit = false; const cx = Math.floor(e.x), cy = Math.floor(e.y);
    for (let pass = 0; pass < 2; pass++) for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (get(x, y)) continue; const qx = Math.max(x, Math.min(x + 1, e.x)), qy = Math.max(y, Math.min(y + 1, e.y)), dx = e.x - qx, dy = e.y - qy, d = Math.hypot(dx, dy);
      if (d >= r) continue; hit = true; if (d > 1e-4) { e.x = qx + dx / d * r; e.y = qy + dy / d * r; } else { const c = M.near(e.x - .5, e.y - .5); e.x = c[0] + .5; e.y = c[1] + .5; }
    }
    return hit;
  };
  return M;
}
