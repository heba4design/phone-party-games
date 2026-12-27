// رسمتكم تنقذهم: the troubles on the way and what a drawing is worth when it becomes real. No pictures here, only numbers; TV and phones use the same.
export const AREA = { x0: -4.6, x1: 4.6, y0: -2.2, y1: 6.2 }, THICK = [.2, .36], COST = [1, 1.7], STEP = .26, STRONG = [1.35, 3.4];
const rn = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => v < a ? a : v > b ? b : v;
// prof = the ground from the left to the right (two points with the same x are a wall); pit = water or mud; at = where the front one stands; ink = length of all thin lines together
export const TROUBLES = {
  gap: () => { const w = rn(2.9, 3.4), d = rn(-.3, .5); return { mode: "walk", th: "meadow", ti: "قدامهم حفرة!", how: "ارسموا لهم جسر", prof: [[-15, 0], [-w / 2, 0], [-w / 2, -4], [w / 2, -4], [w / 2, d], [15, d]], pit: { x0: -w / 2, x1: w / 2, y: -1.5 }, at: -w / 2 - .5, goal: w / 2 + .5, ink: 10 }; },
  rain: () => ({ mode: "carry", th: "rainy", ti: "المطر قوي!", how: "ارسموا مظلة فوقهم كلهم", prof: [[-15, 0], [15, 0]], at: 1.1, ink: 8.5, k: -.14 }),
  wall: () => { const h = rn(1.9, 2.3); return { mode: "walk", th: "desert", ti: "الجدار عالي!", how: "ارسموا لهم طلعة أو درج", prof: [[-15, 0], [.4, 0], [.4, h], [1.7, h], [1.7, 0], [15, 0]], at: -2.1, goal: 2.5, ink: 12, soft: [2.5, 0] }; },
  bees: () => ({ mode: "sit", th: "garden", ti: "النحل جاي!", how: "ارسموا حولهم بيت ما فيه ولا فتحة", prof: [[-15, 0], [15, 0]], at: 1.05, ink: 9.5 }),
  wide: () => ({ mode: "walk", th: "canyon", ti: "الوادي عريض!", how: "جسر قوي: خط ثخين أو طبقتين", prof: [[-15, 0], [-2.45, 0], [-2.45, -4], [2.45, -4], [2.45, 0], [15, 0]], pit: { x0: -2.45, x1: 2.45, y: -1.6 }, at: -2.95, goal: 2.95, ink: 16 }),
  fruit: () => ({ mode: "sit", th: "orchard", ti: "البرتقال يطيح عليهم!", how: "ارسموا سقف قوي فوقهم", prof: [[-15, 0], [15, 0]], at: 1.05, ink: 13 }),
  slide: () => ({ mode: "slide", th: "snow", ti: "وصّلوهم للجهة الثانية!", how: "ارسموا زحليقة للزلاجة", prof: [[-15, 3.9], [-2.9, 3.9], [-2.9, -4], [2.3, -4], [2.3, .3], [15, .3]], pit: { x0: -2.9, x1: 2.3, y: -1.5 }, at: -3.7, goal: 2.7, ink: 12 }),
  sun: () => ({ mode: "carry", th: "beach", ti: "الشمس تذوّب آيسكريمهم!", how: "ارسموا ظل، والشمس جاية من اليمين", prof: [[-15, 0], [15, 0]], at: 1.1, ink: 9.5, k: .85 }),
  rock: () => ({ mode: "sit", th: "mountain", ti: "صخرة تتدحرج عليهم!", how: "ارسموا حاجز مغروز بالأرض", prof: [[-15, 0], [1.9, 0], [3.1, .4], [8.6, 4.6], [15, 4.6]], at: -1.7, ink: 10.5 }),
  pillar: () => ({ mode: "walk", th: "sea", ti: "البحر بينهم وبين الجزيرة!", how: "فيه عمود بالنص، استفيدوا منه", prof: [[-15, 0], [-3.1, 0], [-3.1, -4], [-.4, -4], [-.4, -.3], [.4, -.3], [.4, -4], [3.1, -4], [3.1, .3], [15, .3]], pit: { x0: -3.1, x1: 3.1, y: -1.4 }, at: -3.6, goal: 3.6, ink: 15 }),
  camel: () => ({ mode: "walk", th: "desert2", ti: "معهم جمل ثقيل!", how: "ارسموا جسر يشيل الجمل", prof: [[-15, 0], [-1.7, 0], [-1.7, -4], [1.7, -4], [1.7, 0], [15, 0]], pit: { x0: -1.7, x1: 1.7, y: -1.5, mud: 1 }, at: -2.2, goal: 2.2, ink: 13, heavy: 3 }),
  cliff: () => ({ mode: "walk", th: "mountain", ti: "البيت فوق الجبل!", how: "ارسموا درج طويل وقوي", prof: [[-15, 0], [1.3, 0], [1.3, 3], [15, 3]], at: -2.9, goal: 1.9, ink: 15 }),
};
export const ORDER = { 5: [["gap"], ["rain", "sun"], ["bees", "fruit"], ["wall", "slide"], ["camel", "rock"]], 8: [["gap"], ["rain"], ["wall"], ["bees"], ["slide"], ["fruit", "sun"], ["rock"], ["camel", "pillar"]], 12: [["gap"], ["rain"], ["wall"], ["bees"], ["slide"], ["fruit"], ["wide"], ["sun"], ["rock"], ["camel"], ["cliff"], ["pillar"]] };

// ---------------------------------------------------------------- the ground
export function top(prof, x) { let y = -9; for (let i = 0; i + 1 < prof.length; i++) { const [a, b] = prof[i], [c, d] = prof[i + 1]; if (c - a < 1e-6 || x < a || x > c) continue; y = Math.max(y, b + (d - b) * (x - a) / (c - a)); } return y; }

// ---------------------------------------------------------------- lines: a list of points becomes short pieces { ax, ay, bx, by, t (thickness), w (0 thin, 1 thick), by (whose) }
export function even(P, step = STEP) { // the same line with points of equal distance, a little smoother
  const n = P.length; if (n < 2) return P.slice(); const Q = P.map((p, i) => i && i < n - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p), O = [Q[0]]; let left = step, a = Q[0];
  for (let i = 1; i < n; i++) { let b = Q[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= left) { const k = left / d; a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; O.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); left = step; } left -= d; a = b; }
  const e = O[O.length - 1], z = Q[n - 1]; if (Math.hypot(e[0] - z[0], e[1] - z[1]) > step * .35 || O.length < 2) O.push(z); return O;
}
export const length = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
export function cut(P, w, by, id) { const O = even(P), L = []; for (let i = 1; i < O.length; i++) L.push({ ax: O[i - 1][0], ay: O[i - 1][1], bx: O[i][0], by: O[i][1], t: THICK[w], w, p: by, s: id }); return L; }
const pd = (px, py, s) => { const x = s.bx - s.ax, y = s.by - s.ay, l = x * x + y * y, k = l ? cl(((px - s.ax) * x + (py - s.ay) * y) / l, 0, 1) : 0; return Math.hypot(px - s.ax - x * k, py - s.ay - y * k); }, side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
export const far = pd;
export function apart(a, b) { if (side(a.ax, a.ay, a.bx, a.by, b.ax, b.ay) * side(a.ax, a.ay, a.bx, a.by, b.bx, b.by) < 0 && side(b.ax, b.ay, b.bx, b.by, a.ax, a.ay) * side(b.ax, b.ay, b.bx, b.by, a.bx, a.by) < 0) return 0; return Math.min(pd(a.ax, a.ay, b), pd(a.bx, a.by, b), pd(b.ax, b.ay, a), pd(b.bx, b.by, a)); }
// pieces that touch each other are one thing
export function weld(L) { const f = L.map((_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], q = (a.t + b.t) / 2 + .05; if (Math.min(a.ax, a.bx) - q > Math.max(b.ax, b.bx) || Math.min(b.ax, b.bx) - q > Math.max(a.ax, a.bx) || r(i) === r(j)) continue; if (apart(a, b) < q) f[r(i)] = r(j); } const m = new Map(); L.forEach((s, i) => { const k = r(i); if (!m.has(k)) m.set(k, []); m.get(k).push(s); }); return [...m.values()]; }
export const inGround = (s, prof) => { for (const [x, y] of [[s.ax, s.ay], [s.bx, s.by], [(s.ax + s.bx) / 2, (s.ay + s.by) / 2]]) if (y < top(prof, x) - .03) return true; return false; };

// ---------------------------------------------------------------- walking on lines
// the highest place to stand at x that is not higher than lim → [height, piece] or null
export function stand(L, x, lim) { let y = -99, q = null; for (const s of L) { const a = Math.min(s.ax, s.bx) - s.t * .4, b = Math.max(s.ax, s.bx) + s.t * .4; if (x < a || x > b) continue; const w = s.bx - s.ax; let h; if (Math.abs(w) < .05) h = Math.max(s.ay, s.by) + s.t / 2; else { const k = cl((x - s.ax) / w, 0, 1), c = Math.abs(w) / Math.hypot(w, s.by - s.ay); h = s.ay + (s.by - s.ay) * k + s.t / 2 / Math.max(.45, c); } if (h <= lim && h > y) { y = h; q = s; } } return q ? [y, q] : null; }
// is something in the way of a body that stands at x with its middle between y0 and y1?
export const blocked = (L, x, y0, y1) => { for (const s of L) { const a = Math.min(s.ax, s.bx) - s.t * .4, b = Math.max(s.ax, s.bx) + s.t * .4; if (x < a || x > b) continue; const w = s.bx - s.ax; if (Math.abs(w) < .05) { if (Math.max(s.ay, s.by) > y0 && Math.min(s.ay, s.by) < y1) return s; continue; } const h = s.ay + (s.by - s.ay) * cl((x - s.ax) / w, 0, 1); if (h + s.t / 2 > y0 && h - s.t / 2 < y1) return s; } return null; };

// ---------------------------------------------------------------- how strong it is
// where the thing rests on the ground
export function rests(L, prof) { const X = []; const add = x => { if (!X.some(q => Math.abs(q - x) < .05)) X.push(x); }; for (const s of L) { for (const [x, y] of [[s.ax, s.ay], [s.bx, s.by]]) if (y - s.t / 2 < top(prof, x) + .08) add(x); for (const [x, y] of prof) if (x > Math.min(s.ax, s.bx) - .1 && x < Math.max(s.ax, s.bx) + .1 && y > -3 && pd(x, y, s) < s.t / 2 + .09) add(x); } return X.sort((a, b) => a - b); }
// what a cut at x can hold: thin and thick lines, and two layers with air between them are much stronger
export function holds(L, x) { let w = 0, a = 99, b = -99, n = 0; for (const s of L) { const p = Math.min(s.ax, s.bx), q = Math.max(s.ax, s.bx); if (x < p || x >= q) continue; const h = s.ay + (s.by - s.ay) * (x - s.ax) / (s.bx - s.ax); w += STRONG[s.w]; n++; a = Math.min(a, h); b = Math.max(b, h); } return n ? w + (n > 1 ? 5 * Math.min(.8, b - a) : 0) : 0; }
// the weakest place under the loads [{ x, w }] → { x, k }; k above 1 breaks
export function weakest(L, X, loads) {
  if (!X.length) return { x: 0, k: 0 }; let lo = 99, hi = -99, best = { x: 0, k: 0 }; for (const s of L) { lo = Math.min(lo, s.ax, s.bx); hi = Math.max(hi, s.ax, s.bx); } const W = loads.concat(L.map(s => ({ x: (s.ax + s.bx) / 2, w: .11 * Math.hypot(s.bx - s.ax, s.by - s.ay) * COST[s.w] })));
  const Q = W.map(o => { let a = null, b = null; for (const x of X) { if (x <= o.x + .02) a = x; if (b === null && x >= o.x - .02) b = x; } let q = 1; if (a !== null && b !== null && b - a > .3) { let m = -99, e = -99; for (const s of L) { const x = (s.ax + s.bx) / 2; if (x > a && x < b) m = Math.max(m, s.ay, s.by); if (Math.abs(x - a) < .3 || Math.abs(x - b) < .3) e = Math.max(e, Math.min(s.ay, s.by)); } q = 1 - .62 * cl((m - e) / (b - a) / .3, 0, 1); } return { x: o.x, w: o.w, a, b, q }; });
  for (let x = lo + .1; x < hi - .05; x += .11) { let m = 0; for (const o of Q) { if (o.a !== null && o.b !== null) { const l = o.b - o.a; if (l < .05 || x <= o.a || x >= o.b) continue; m += o.q * o.w * (x < o.x ? (o.b - o.x) * (x - o.a) : (o.x - o.a) * (o.b - x)) / l; } else if (o.a !== null) { if (x > o.a && x < o.x) m += o.w * (o.x - x); } else if (x < o.b && x > o.x) m += o.w * (x - o.x); } if (m < .05) continue; const h = holds(L, x); if (!h) continue; const k = m / h; if (k > best.k) best = { x, k }; } return best;
}
// a push from the side at height y (the rock)
export function stops(L, y) { let w = 0, a = 99, b = -99, n = 0; for (const s of L) { const p = Math.min(s.ay, s.by), q = Math.max(s.ay, s.by); if (y < p || y >= q) continue; const x = s.ax + (s.bx - s.ax) * (y - s.ay) / (s.by - s.ay); w += STRONG[s.w]; n++; a = Math.min(a, x); b = Math.max(b, x); } return n ? w + (n > 1 ? 5 * Math.min(.8, b - a) : 0) : 0; }

// ---------------------------------------------------------------- rain and sun: drops fly along x = u + k·y. The highest line above u, or -99
export function roof(L, u, k) { let y = -99; for (const s of L) { const a = s.ax - k * s.ay, b = s.bx - k * s.by, e = s.t * .5; if (u < Math.min(a, b) - e || u > Math.max(a, b) + e) continue; const w = b - a, h = Math.abs(w) < .04 ? Math.max(s.ay, s.by) : s.ay + (s.by - s.ay) * cl((u - a) / w, 0, 1); if (h > y) y = h; } return y; }
// how much of somebody at x is not covered, 0 … 1
export const wetness = (L, x, y, k) => { let n = 0; for (let i = -2; i <= 2; i++) if (roof(L, x + i * .11 - k * (y + .9), k) < y + .75) n++; return n / 5; };

// ---------------------------------------------------------------- bees look for a hole: the way through the air from the hive to a person, or null
export function hole(L, prof, from, to) {
  const c = .13, x0 = -7, w = 108, h = 56, B = new Uint8Array(w * h), id = (x, y) => { const i = Math.round((x - x0) / c), j = Math.round(y / c); return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; };
  for (const s of L) { const r = s.t / 2 + .06, a = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - r - x0) / c)), b = Math.min(w - 1, Math.ceil((Math.max(s.ax, s.bx) + r - x0) / c)), d = Math.max(0, Math.floor((Math.min(s.ay, s.by) - r) / c)), e = Math.min(h - 1, Math.ceil((Math.max(s.ay, s.by) + r) / c)); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) if (pd(x0 + i * c, j * c, s) < r) B[j * w + i] = 1; }
  for (let i = 0; i < w; i++) { const y = top(prof, x0 + i * c); for (let j = 0; j < h && j * c < y + .05; j++) B[j * w + i] = 1; }
  const S = id(from[0], from[1]), T = id(to[0], to[1]); if (S < 0 || T < 0 || B[S]) return null; const F = new Int32Array(w * h).fill(-1), Q = [S]; F[S] = S; for (let q = 0; q < Q.length; q++) { const n = Q[q]; if (n === T) break; const i = n % w, j = n / w | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= w || y >= h) continue; const m = y * w + x; if (F[m] >= 0 || B[m] || a && b && (B[j * w + x] || B[y * w + i])) continue; F[m] = n; Q.push(m); } }
  if (F[T] < 0) return null; const P = []; for (let n = T; ; n = F[n]) { P.push([x0 + n % w * c, (n / w | 0) * c]); if (n === S) break; } return P.reverse();
}
