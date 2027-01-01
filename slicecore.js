// Shapes, cutting and the look of the food for the cutting game (gslice.js). A shape is a list of [x, y] points, about -1..1, y downwards.
export const TAU = Math.PI * 2, PIVOT = 1.9, FALL = .85;      // PIVOT: the hook the board hangs from, above its middle. FALL: seconds from the board into the monster's mouth
const polar = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU - Math.PI / 2, r = f(a, i); return [Math.cos(a) * r, Math.sin(a) * r]; });
// cuts the corners of a hand-drawn shape so it looks soft
function soften(p, times = 2) {
  for (let k = 0; k < times; k++) {
    const o = [];
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push([a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2], [a[0] * .2 + b[0] * .8, a[1] * .2 + b[1] * .8]); }
    p = o;
  }
  return p;
}
function crescent() {                        // a circle with another circle bitten out of its right side
  const o = [];
  for (let i = 0; i <= 34; i++) { const a = .777 + i / 34 * (TAU - 1.554); o.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i < 22; i++) { const a = -1.343 - i / 22 * (TAU - 2.686); o.push([.55 + Math.cos(a) * .72, Math.sin(a) * .72]); }
  return o;
}
function cloud() {
  const o = [], cs = [[-.6, .25, .45], [-.3, -.3, .5], [.35, -.35, .55], [.75, .2, .42], [.1, .4, .5]];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU; let R = .4;
    for (const [x, y, r] of cs) { const b = x * Math.cos(a) + y * Math.sin(a), q = b * b - (x * x + y * y - r * r); if (q > 0) R = Math.max(R, b + Math.sqrt(q)); }
    o.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  return o;
}
const SHAPES = [
  ["نجمة", () => soften(polar(10, (a, i) => i % 2 ? .56 : 1.1), 1)],
  ["قلب", () => Array.from({ length: 48 }, (_, i) => { const t = i / 48 * TAU; return [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15]; })],
  ["وردة", () => polar(60, a => .82 + .2 * Math.cos(5 * (a + Math.PI / 2)))],
  ["زائد", () => soften([[-.38, -1], [.38, -1], [.38, -.38], [1, -.38], [1, .38], [.38, .38], [.38, 1], [-.38, 1], [-.38, .38], [-1, .38], [-1, -.38], [-.38, -.38]], 1)],
  ["هلال", crescent],
  ["سداسي", () => soften(polar(6, () => 1.05), 1)],
  ["مثلث", () => soften([[0, -1.05], [1.15, .9], [-1.15, .9]], 2)],
  ["بيت", () => soften([[0, -1.05], [1.05, -.2], [.8, -.2], [.8, .95], [-.8, .95], [-.8, -.2], [-1.05, -.2]], 1)],
  ["سهم", () => soften([[0, -1.05], [1.05, .05], [.45, .05], [.45, 1], [-.45, 1], [-.45, .05], [-1.05, .05]], 1)],
  ["قطوة", () => soften([[-.9, -1.05], [-.35, -.72], [.35, -.72], [.9, -1.05], [1, .1], [.78, .7], [.3, .98], [-.3, .98], [-.78, .7], [-1, .1]], 2)],
  ["سمكة", () => soften([[1.1, 0], [.6, -.6], [0, -.75], [-.5, -.42], [-1.1, -.8], [-.95, 0], [-1.1, .8], [-.5, .42], [0, .75], [.6, .6]], 2)],
  ["غيمة", cloud],
  ["ترس", () => polar(64, (a, i) => i % 8 < 4 ? 1.05 : .8)],
  ["برق", () => soften([[.3, -1.1], [-.8, .2], [-.12, .2], [-.45, 1.1], [.85, -.3], [.15, -.3], [.65, -1.1]], 1)],
  ["فراشة", () => soften([[0, -.42], [.55, -1], [1.1, -.75], [.95, -.1], [.6, .08], [.9, .5], [.6, .95], [.12, .5], [0, .62], [-.12, .5], [-.6, .95], [-.9, .5], [-.6, .08], [-.95, -.1], [-1.1, -.75], [-.55, -1]], 2)],
  ["فطر", () => soften([[-1.05, .1], [-.95, -.5], [-.5, -.95], [.5, -.95], [.95, -.5], [1.05, .1], [.42, .15], [.5, .95], [-.5, .95], [-.42, .15]], 2)],
  ["تاج", () => soften([[-1.05, -.65], [-.5, -.05], [0, -.95], [.5, -.05], [1.05, -.65], [.85, .85], [-.85, .85]], 1)],
  ["بقعة", () => { const p = [0, 0, 0].map(() => Math.random() * TAU); return polar(56, a => .85 + .16 * Math.cos(2 * a + p[0]) + .12 * Math.cos(3 * a + p[1]) + .07 * Math.cos(5 * a + p[2])); }],
];
const UPRIGHT = ["قطوة", "بيت", "قلب", "تاج", "فطر"];
export const areaOf = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export function centroid(p) {
  let s = 0, x = 0, y = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }
  return Math.abs(s) < 1e-9 ? p[0].slice(0, 2) : [x / (3 * s), y / (3 * s)];
}
export function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}
export function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
export const edgeDist = (p, x, y) => { let d = 9; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; d = Math.min(d, segDist(x, y, a[0], a[1], b[0], b[1])); } return d; };
function bounds(p) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; }
// the roomiest spot of a piece
export function roomiest(p) {
  const [x0, x1, y0, y1] = bounds(p), c = centroid(p); let best = { r: 0, x: c[0], y: c[1] };
  for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { const x = lerp(x0, x1, (i + .5) / 18), y = lerp(y0, y1, (j + .5) / 18); if (inside(p, x, y)) { const r = edgeDist(p, x, y); if (r > best.r) best = { r, x, y }; } }
  return best;
}
export function newShape(avoid) {
  let s; do s = pick(SHAPES); while (avoid.includes(s[0]) && avoid.length < SHAPES.length);
  let p = s[1](); const rot = UPRIGHT.includes(s[0]) ? rnd(-.15, .15) : rnd(-.5, .5), flip = Math.random() < .5 ? -1 : 1, c = Math.cos(rot), n = Math.sin(rot);
  p = p.map(([x, y]) => { x *= flip; return [x * c - y * n, x * n + y * c]; });
  const [x0, x1, y0, y1] = bounds(p), k = 2 / Math.max((x1 - x0) / 1.12, y1 - y0);
  return { name: s[0], poly: p.map(([x, y]) => [(x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k]) };
}

// ------------------------------------------------------------------ cutting
// v: a piece as [x, y, side of the line]
function crossings(v) {
  const hits = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length];
    if ((a[2] > 0) === (b[2] > 0)) continue;
    const k = a[2] / (a[2] - b[2]);
    hits.push({ i, x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k });
  }
  return hits;
}
export function lineOf(A, B) {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l];
  return { A: [A[0] + 1.7e-5, A[1] - 2.3e-5], d, len: l };      // a hair off, so the line never runs exactly through a corner
}
export const mark = (p, L) => p.map(([x, y]) => [x, y, L.d[0] * (y - L.A[1]) - L.d[1] * (x - L.A[0])]);
// the stretches of the line that lie inside the piece and that the part t0..t1 touches
export function spans(v, L, t0, t1) {
  const h = crossings(v); for (const q of h) q.t = (q.x - L.A[0]) * L.d[0] + (q.y - L.A[1]) * L.d[1];
  h.sort((a, b) => a.t - b.t);
  const out = []; for (let k = 0; k + 1 < h.length; k += 2) if (Math.min(h[k + 1].t, t1) - Math.max(h[k].t, t0) > .01) out.push([h[k], h[k + 1]]);
  return out;
}
export function cutPiece(p, L, t0, t1) {
  const done = [], todo = [mark(p, L)]; let guard = 0;
  while (todo.length && guard++ < 40) {
    const v = todo.pop(), s = spans(v, L, t0, t1);
    if (!s.length) { done.push(v); continue; }
    let [a, b] = s[0]; if (a.i > b.i) [a, b] = [b, a];
    const side = Math.sign(v[(a.i + 1) % v.length][2]) * 1e-7;
    todo.push([[a.x, a.y, side], ...v.slice(a.i + 1, b.i + 1), [b.x, b.y, side]], [[b.x, b.y, -side], ...v.slice(b.i + 1), ...v.slice(0, a.i + 1), [a.x, a.y, -side]]);
  }
  return done.concat(todo).map(v => v.map(q => [q[0], q[1]]));
}

// ------------------------------------------------------------------ what the shapes are made of
const one = c => typeof c === "string" ? c : pick(c);
const dots = (g, n, r0, r1, col) => { for (let i = 0; i < n; i++) { g.fillStyle = one(col); g.beginPath(); g.arc(rnd(-1.15, 1.15), rnd(-1.15, 1.15), rnd(r0, r1), 0, TAU); g.fill(); } };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const seed = (g, x, y, a, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
export const FOODS = [
  { name: "بطيخة", base: "#f0384a", side: "#a81f30", rim: ["#2f8f3a", .12, "#d9f2b4", .05], juice: ["#ff5a6a", "#f0384a", "#2b1206"], draw(g) {
    dots(g, 40, .2, .4, "rgba(255,255,255,.03)"); for (let i = 0; i < 60; i++) seed(g, rnd(-1, 1), rnd(-1, 1), rnd(0, 6), .018, .034, "#2b1206"); } },
  { name: "بيتزا", base: "#ffc94a", side: "#b86a1e", rim: ["#d98a36", .13, "#e8542a", .04], juice: ["#ffc94a", "#e8542a", "#4f9a3a"], draw(g) {
    dots(g, 50, .05, .16, ["rgba(255,236,160,.7)", "rgba(240,160,40,.4)"]);
    for (let i = 0; i < 16; i++) { const x = rnd(-.95, .95), y = rnd(-.95, .95), r = rnd(.1, .14); disc(g, x, y + .012, r, "#a92a17"); disc(g, x, y, r * .9, "#dc4527"); }
    g.strokeStyle = "#4f9a3a"; g.lineWidth = .025; g.lineCap = "round"; for (let i = 0; i < 26; i++) { const a = rnd(0, 6); g.beginPath(); g.arc(rnd(-1, 1), rnd(-1, 1), .05, a, a + 1.8); g.stroke(); } } },
  { name: "كوكيز", base: "#d99a52", side: "#8d5524", rim: ["#b97434", .06], juice: ["#d99a52", "#5a2d12", "#f0c489"], draw(g) {
    dots(g, 90, .02, .07, ["rgba(255,225,170,.35)", "rgba(130,75,30,.25)"]);
    for (let i = 0; i < 34; i++) { g.save(); g.translate(rnd(-1, 1), rnd(-1, 1)); g.rotate(rnd(0, 6)); g.fillStyle = "#4a210c"; g.beginPath(); g.roundRect(-.055, -.045, .11, .09, .03); g.fill(); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(-.03, -.03, .04, .02); g.restore(); } } },
  { name: "جبنة", base: "#ffd23f", side: "#c78d10", rim: ["#f0a81c", .06], juice: ["#ffd23f", "#fff0a8"], draw(g) {
    for (let i = 0; i < 26; i++) { const x = rnd(-1, 1), y = rnd(-1, 1), r = rnd(.04, .15); disc(g, x, y, r, "#d99a12"); disc(g, x + r * .12, y + r * .2, r * .84, "#efb826"); } } },
  { name: "دونات", base: "#ff8fc0", side: "#a85a2a", rim: ["#e0a05a", .08], juice: ["#ff8fc0", "#fff", "#4dc9e6"], draw(g) {
    dots(g, 12, .15, .3, "rgba(255,255,255,.1)"); g.lineCap = "round"; g.lineWidth = .035;
    for (let i = 0; i < 150; i++) { const x = rnd(-1.1, 1.1), y = rnd(-1.1, 1.1), a = rnd(0, 6); g.strokeStyle = pick(["#fff", "#4dc9e6", "#ffe14d", "#8a5bff", "#ff4f4f", "#5fd068"]); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * .06, y + Math.sin(a) * .06); g.stroke(); } } },
  { name: "كيوي", base: "#8fce3b", side: "#5c431f", rim: ["#7a5a2c", .07, "#b6e26a", .05], juice: ["#8fce3b", "#e6f7b0", "#20300c"], draw(g) {
    const q = g.createRadialGradient(0, 0, .1, 0, 0, 1.1); q.addColorStop(0, "#f3fbd0"); q.addColorStop(.28, "#c9ec7d"); q.addColorStop(.6, "#8fce3b"); q.addColorStop(1, "#7cbb2c"); g.fillStyle = q; g.fillRect(-1.3, -1.3, 2.6, 2.6);
    g.strokeStyle = "rgba(243,251,208,.5)"; g.lineWidth = .02; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * .3, Math.sin(a) * .3); g.lineTo(Math.cos(a) * 1.1, Math.sin(a) * 1.1); g.stroke(); }
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r = rnd(.34, .55); seed(g, Math.cos(a) * r, Math.sin(a) * r, a, .034, .014, "#20300c"); } } },
  { name: "شوكولاتة", base: "#6b3517", side: "#341505", rim: ["#532409", .05], juice: ["#6b3517", "#a5683c", "#341505"], draw(g) {
    for (let x = -1.2; x < 1.2; x += .3) for (let y = -1.2; y < 1.2; y += .3) { g.fillStyle = "#4b2009"; g.fillRect(x, y, .3, .3); g.fillStyle = "#85461f"; g.beginPath(); g.roundRect(x + .02, y + .02, .26, .26, .04); g.fill(); g.fillStyle = "#6b3517"; g.beginPath(); g.roundRect(x + .05, y + .055, .2, .2, .03); g.fill(); } } },
  { name: "برتقالة", base: "#ff9d1f", side: "#c45c05", rim: ["#ff7a1a", .07, "#fff0cf", .06], juice: ["#ff9d1f", "#ffd07a"], draw(g) {
    g.fillStyle = "#fff0cf"; g.fillRect(-1.3, -1.3, 2.6, 2.6);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .04, b = (i + 1) / 10 * TAU - .04, m = (a + b) / 2; g.fillStyle = "#ffa62b"; g.beginPath(); g.moveTo(Math.cos(m) * .1, Math.sin(m) * .1); g.arc(0, 0, 1.5, a, b); g.fill();
      g.strokeStyle = "rgba(255,221,150,.6)"; g.lineWidth = .02; for (let k = 1; k < 5; k++) { const c = a + (b - a) * k / 5, r = rnd(.6, 1.05); g.beginPath(); g.moveTo(Math.cos(c) * .35, Math.sin(c) * .35); g.lineTo(Math.cos(c) * r, Math.sin(c) * r); g.stroke(); } } } },
];
export const TEX = 1.3;        // a texture covers -TEX..TEX
export function paintFood(food, poly, px) {
  const cv = document.createElement("canvas"); cv.width = cv.height = Math.max(64, Math.min(1500, Math.ceil(px * TEX * 2)));
  const g = cv.getContext("2d"); g.scale(cv.width / TEX / 2, cv.width / TEX / 2); g.translate(TEX, TEX);
  g.fillStyle = food.base; g.fillRect(-TEX, -TEX, TEX * 2, TEX * 2); food.draw(g);
  const path = new Path2D(); poly.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath();
  const [c1, w1, c2, w2] = food.rim; g.lineJoin = "round";
  if (c2) { g.strokeStyle = c2; g.lineWidth = (w1 + w2) * 2; g.stroke(path); }
  g.strokeStyle = c1; g.lineWidth = w1 * 2; g.stroke(path);
  return cv;
}

// A board may swing: where the phones point (board) and where that is on the food (slab) differ by a turn about the hook
const swung = (b, x, y, s) => { const c = Math.cos(b.rot * s), n = Math.sin(b.rot * s), v = y + PIVOT; return [x * c - v * n, x * n + v * c - PIVOT]; };
export const onSlab = (b, x, y) => swung(b, x, y, -1), onBoard = (b, x, y) => swung(b, x, y, 1);
