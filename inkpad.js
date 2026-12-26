// The paper: the same touches give the same picture on the phone and on the big screen
export const W = 960, H = 720, PAPER = "#fffdf4", SIZES = [7, 16, 34, 74];
export const INKS = ["#2b1206", "#ffffff", "#8a94a4", "#8a4b22", "#f2b988", "#e8262e", "#ff7a1a", "#ffcb1f", "#46c35a", "#14784a", "#3cc4ff", "#2557e8", "#8a4be8", "#ff62b2", "rainbow"];
export const RUB = 99, SHAPES = ["o", "s", "t", "l", "x"];      // circle, square, triangle, line, star
const num = (v, a, b) => { v = Math.round(+v) || 0; return v < a ? a : v > b ? b : v; }, hue = i => "hsl(" + (i * 8 % 360) + ",95%,56%)", rainbow = c => INKS[c] === "rainbow";
export const inkColor = c => c === RUB ? PAPER : rainbow(c) ? "#ff62b2" : INKS[c] || INKS[0];

export function makeInk() {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", { willReadFrequently: true });
  const col = (c, i) => rainbow(c) ? hue(i) : inkColor(c);
  // the points a…b of a line; every piece is drawn by itself, so live drawing and repainting look the same
  function piece(o, a, b) {
    const p = o.p; g.lineCap = g.lineJoin = "round"; g.lineWidth = SIZES[o.w] || 16;
    for (let i = a; i < b; i++) {
      const x = p[2 * i], y = p[2 * i + 1]; g.strokeStyle = col(o.c, i); g.beginPath();
      if (!i) { g.moveTo(x, y); g.lineTo(x + .01, y); } else {
        const u = p[2 * i - 2], v = p[2 * i - 1], mx = (u + x) / 2, my = (v + y) / 2;
        if (i === 1) { g.moveTo(u, v); g.lineTo(mx, my); } else { g.moveTo((p[2 * i - 4] + u) / 2, (p[2 * i - 3] + v) / 2); g.quadraticCurveTo(u, v, mx, my); }
      }
      g.stroke();
    }
    o.n = b;
  }
  function tail(o) { const p = o.p, n = p.length / 2; if (n < 2) return; g.lineCap = "round"; g.lineWidth = SIZES[o.w] || 16; g.strokeStyle = col(o.c, n - 1); g.beginPath(); g.moveTo((p[2 * n - 4] + p[2 * n - 2]) / 2, (p[2 * n - 3] + p[2 * n - 1]) / 2); g.lineTo(p[2 * n - 2], p[2 * n - 1]); g.stroke(); }
  function flood(c, x, y) {
    const im = g.getImageData(0, 0, W, H), d = im.data, N = W * H, m = new Uint8Array(N), s = (y * W + x) * 4, r = d[s], e = d[s + 1], b = d[s + 2], same = i => { i *= 4; return Math.abs(d[i] - r) + Math.abs(d[i + 1] - e) + Math.abs(d[i + 2] - b) < 90; }, st = [y * W + x];
    while (st.length) {
      const i = st.pop(); if (m[i] || !same(i)) continue; const row = (i / W | 0) * W; let a = i, z = i; while (a > row && !m[a - 1] && same(a - 1)) a--; while (z < row + W - 1 && !m[z + 1] && same(z + 1)) z++; m.fill(1, a, z + 1);
      for (const o of [-W, W]) { if (a + o < 0 || a + o >= N) continue; let on = false; for (let k = a + o; k <= z + o; k++) { const ok = !m[k] && same(k); if (ok && !on) st.push(k); on = ok; } }
    }
    const t = document.createElement("canvas"); t.width = 1; t.height = H; const q = t.getContext("2d"); for (let j = 0; j < H; j += rainbow(c) ? 6 : H) { q.fillStyle = col(c, j / 9); q.fillRect(0, j, 1, H); } const k = q.getImageData(0, 0, 1, H).data;
    // one dot wider, so that no pale edge stays between the colour and the line
    for (let j = 0, i = 0; j < H; j++) for (let h = 0; h < W; h++, i++) if (m[i] || h && m[i - 1] || h < W - 1 && m[i + 1] || j && m[i - W] || j < H - 1 && m[i + W]) { d[i * 4] = k[j * 4]; d[i * 4 + 1] = k[j * 4 + 1]; d[i * 4 + 2] = k[j * 4 + 2]; }
    g.putImageData(im, 0, 0);
  }
  function trace(q, o) {
    const { x, y, a, b } = o, cx = (x + a) / 2, cy = (y + b) / 2, rx = Math.max(2, Math.abs(a - x) / 2), ry = Math.max(2, Math.abs(b - y) / 2); q.beginPath();
    if (o.k === "o") q.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); else if (o.k === "s") q.rect(cx - rx, cy - ry, rx * 2, ry * 2); else if (o.k === "t") { q.moveTo(cx, cy - ry); q.lineTo(cx + rx, cy + ry); q.lineTo(cx - rx, cy + ry); q.closePath(); }
    else if (o.k === "x") { for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .42 : 1; q[i ? "lineTo" : "moveTo"](cx + Math.cos(w) * rx * r, cy + Math.sin(w) * ry * r); } q.closePath(); } else { q.moveTo(x, y); q.lineTo(a, b); }
  }
  function shape(o, q = g) { trace(q, o); q.lineCap = q.lineJoin = "round"; q.lineWidth = SIZES[o.w] || 16; if (rainbow(o.c)) { const w = q.createLinearGradient(o.x, o.y, o.a, o.b + .01); for (let i = 0; i < 7; i++) w.addColorStop(i / 6, hue(i * 6.4)); q.strokeStyle = q.fillStyle = w; } else q.strokeStyle = q.fillStyle = col(o.c, 0); if (o.f && o.k !== "l") q.fill(); q.stroke(); }
  const blank = () => { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); };
  const draw = o => { if (o.t === "s") { piece(o, 0, o.p.length / 2); if (o.e) tail(o); } else if (o.t === "f") flood(o.c, o.x, o.y); else if (o.t === "h") shape(o); else if (o.t === "x") blank(); };
  const I = {
    cv, g, ops: [], v: 0, shape, live: {},
    begin(c, w, x, y, by) { const o = { t: "s", c: c === RUB ? RUB : num(c, 0, INKS.length - 1), w: num(w, 0, 3), p: [num(x, -40, W + 40), num(y, -40, H + 40)], by }; I.ops.push(o); I.live[by || 0] = o; piece(o, 0, 1); I.v++; return o; },
    more(o, L) { if (!o || o.e) return; const n = o.p.length / 2; for (let i = 0; i + 1 < L.length; i += 2) o.p.push(num(L[i], -40, W + 40), num(L[i + 1], -40, H + 40)); piece(o, n, o.p.length / 2); I.v++; },
    end(o) { if (!o || o.e) return; o.e = 1; tail(o); I.v++; },
    add(o) { I.ops.push(o); draw(o); I.v++; return o; },
    undo(by) { for (let i = I.ops.length; i--;) if (I.ops[i].by === by) { I.ops.splice(i, 1); I.paint(); return true; } return false; },
    paint(L) { if (L) I.ops = L; blank(); let from = 0; I.ops.forEach((o, i) => { if (o.t === "x") from = i; }); for (let i = from; i < I.ops.length; i++) draw(I.ops[i]); I.v++; },
    clear() { I.ops = []; I.live = {}; blank(); I.v++; },
    get empty() { for (let i = I.ops.length; i--;) { if (I.ops[i].t === "x") return true; return false; } return true; },
    // one small order from a phone: s start, m move, e end, f fill, h shape, u undo, x clean
    order(q, by) {
      const k = q[0]; if (k === "s") { I.end(I.live[by || 0]); return I.begin(q[1], q[2], q[3], q[4], by); } if (k === "m") return I.more(I.live[by || 0], q.slice(1)); if (k === "e") return I.end(I.live[by || 0]);
      if (k === "f") return I.add({ t: "f", c: num(q[1], 0, INKS.length - 1), x: num(q[2], 0, W - 1), y: num(q[3], 0, H - 1), by }); if (k === "h") return I.add({ t: "h", k: SHAPES.includes(q[1]) ? q[1] : "o", c: num(q[2], 0, INKS.length - 1), w: num(q[3], 0, 3), f: q[4] ? 1 : 0, x: num(q[5], -40, W + 40), y: num(q[6], -40, H + 40), a: num(q[7], -40, W + 40), b: num(q[8], -40, H + 40), by });
      if (k === "u") return I.undo(by); if (k === "x") return I.add({ t: "x", by });
    },
    copy(w = 480, h = 360) { const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(cv, 0, 0, w, h); return c; },
    // shows how a picture was drawn: f(0…1)
    replay(L) { L = L.slice(); let k = -1; L.forEach((o, i) => { if (o.t === "x") k = i; }); L = L.slice(k + 1); const cost = o => o.t === "s" ? 4 + o.p.length / 2 : 14, all = L.reduce((a, o) => a + cost(o), 0) || 1; I.clear(); let i = 0, done = 0, cur = null, at = 0; return f => { let tip = null; const want = f * all; while (i < L.length && done < want) { const o = L[i]; if (o.t === "s") { if (!cur) { cur = I.begin(o.c, o.w, o.p[0], o.p[1], "r"); at = 1; done += 4; } const n = o.p.length / 2, m = Math.min(n, at + Math.ceil(want - done)); if (m > at) { I.more(cur, o.p.slice(at * 2, m * 2)); done += m - at; at = m; } tip = [cur.p[cur.p.length - 2], cur.p[cur.p.length - 1], o.c]; if (at >= n) { I.end(cur); cur = null; i++; } } else { I.add({ ...o, by: "r" }); done += 14; tip = [o.a === undefined ? o.x : (o.x + o.a) / 2, o.b === undefined ? o.y : (o.y + o.b) / 2, o.c]; i++; } } return tip; }; }
  };
  blank(); return I;
}
// long pictures travel in pieces
export const pack = (ops, n = 9000) => { const s = JSON.stringify(ops.map(o => o.t === "s" ? [o.c, o.w, o.p] : o.t === "x" ? 0 : { ...o, by: undefined, n: undefined })), L = []; for (let i = 0; i < s.length || !i; i += n) L.push(s.slice(i, i + n)); return L; };
export const unpack = (L, by) => { try { return JSON.parse(L.join("")).map(o => Array.isArray(o) ? { t: "s", c: o[0], w: o[1], p: o[2], e: 1, by } : o === 0 ? { t: "x", by } : { ...o, by }); } catch (_) { return null; } };
export function gather(done) { let id = null, L = []; return m => { if (m.id !== id) { id = m.id; L = []; } L[m.i] = m.d; let k = 0; while (k < m.n && L[k] !== undefined) k++; if (k === m.n) { const all = L; id = null; L = []; done(all, m); } }; }
// orders may arrive in the wrong order or get lost: keep them in line, ask again when one is missing
export function inkLine(I, by, ask) {
  let next = 0, wait = new Map(), t0 = 0; const run = q => { for (const o of q || []) L.on(o, I.order(o, by)); };
  const L = { on() { }, get next() { return next; }, take(m) { if (m.i < next) return; if (m.i > next) { wait.set(m.i, m.q); t0 = t0 || performance.now(); return; } run(m.q); next++; while (wait.has(next)) { run(wait.get(next)); wait.delete(next); next++; } if (!wait.size) t0 = 0; }, tick() { if (t0 && performance.now() - t0 > 900) { t0 = performance.now(); ask(); } }, set(ops, i) { I.ops = [...I.ops.filter(o => o.by !== by), ...ops]; I.live[by || 0] = null; I.paint(); next = i; for (const k of [...wait.keys()]) if (k < next) wait.delete(k); t0 = wait.size ? performance.now() : 0; while (wait.has(next)) { run(wait.get(next)); wait.delete(next); next++; } } }; return L;
}
