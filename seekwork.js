// The place finder on a second track of the phone, so the picture stays smooth. Without workers it runs on the first track.
//   const E = eyes(); E.set("lama", [{ d, x, y, h, a }…]); const r = await E.see(rgba, w, h, { mark: [x, y, r], pack: true, only: id }) → { feats, lum, hits: [{ id, n, x, y, h, a, k }], worth, d }
import { seekCore } from "./seekcore.js?v=1798380721";
// what it does with a message. K: the places by name, each a few pictures with the point where the character is (x, y), its height h and its turn a
function desk(C) {
  const K = new Map(); return m => {
    if (m.t === "set") { K.set(m.id, m.L.map(k => ({ f: C.unpack(k.d), x: k.x, y: k.y, h: k.h, a: k.a }))); return { q: m.q }; } if (m.t === "drop") { if (m.id) K.delete(m.id); else K.clear(); return { q: m.q }; }
    const g = C.gray(new Uint8ClampedArray(m.b), m.w, m.h), f = C.find(g, m.w, m.h, m.max || 400), o = { q: m.q, feats: f.n, hits: [], lum: 0 }; let s = 0; for (let i = 0; i < g.length; i += 97) s += g[i]; o.lum = s / Math.ceil(g.length / 97);
    for (const [id, L] of K) { if (m.only && m.only !== id) continue; let b = null; L.forEach((k, i) => { const h = C.fit(k.f, f, C.match(k.f, f)); if (h && (!b || h.n > b.n)) { const [x, y] = C.at(h.m, k.x, k.y); b = { id, n: h.n, x, y, h: k.h * h.s, a: k.a + h.r, k: i, s: h.s }; } }); if (b) o.hits.push(b); }
    if (m.mark) o.worth = C.worth(f, m.mark[0], m.mark[1], m.mark[2]); if (m.pack) o.d = C.pack(f, 230); return o;
  };
}
export function eyes() {
  const wait = new Map(); let W = null, D = null, n = 0; try { const b = new Blob(["const D=(" + desk.toString() + ")((" + seekCore.toString() + ")());onmessage=e=>{postMessage(D(e.data))}"], { type: "text/javascript" }), u = URL.createObjectURL(b); W = new Worker(u); W.onmessage = e => { const f = wait.get(e.data.q); wait.delete(e.data.q); if (f) f(e.data); }; W.onerror = () => { W = null; D = desk(seekCore()); for (const [q, f] of wait) { wait.delete(q); f({ q, hits: [], feats: 0, lum: 128, worth: 0, bad: true }); } E.lost && E.lost(); }; setTimeout(() => URL.revokeObjectURL(u), 9000); } catch (_) { W = null; D = desk(seekCore()); }
  const ask = (m, tr) => new Promise(done => { m.q = ++n; if (W) { wait.set(m.q, done); W.postMessage(m, tr || []); } else setTimeout(() => done(D(m)), 0); }), E = { set: (id, L) => ask({ t: "set", id, L }), drop: id => ask({ t: "drop", id }), see: (im, w, h, o = {}) => ask({ t: "see", b: im.data.buffer, w, h, ...o }, [im.data.buffer]), close() { if (W) W.terminate(); W = null; D = null; wait.clear(); }, get second() { return !!W; }, lost: null }; return E;
}
// how far the whole picture moved between two small grey pictures: sums of the columns and rows, laid over each other
export function drift() {
  let a = null; const c = document.createElement("canvas"), W = c.width = 72, H = c.height = 112, g = c.getContext("2d", { willReadFrequently: true });
  const line = (A, B, n, m) => { let best = 1e18, k = 0; const S = []; for (let d = -m; d <= m; d++) { let s = 0, q = 0; for (let i = Math.max(0, -d); i < Math.min(n, n - d); i++) { const v = A[i] - B[i + d]; s += v * v; q++; } s /= q; S.push(s); if (s < best) { best = s; k = d; } } const l = S[k + m - 1], r = S[k + m + 1], o = S[k + m]; return k + (l !== undefined && r !== undefined && l + r - 2 * o > 1e-6 ? Math.max(-.5, Math.min(.5, (l - r) / (2 * (l + r - 2 * o)))) : 0); };
  return { reset() { a = null; }, step(C) { if (!C.paint(g, W, H)) return [0, 0]; const d = g.getImageData(0, 0, W, H).data, X = new Float32Array(W), Y = new Float32Array(H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const v = d[i] + 2 * d[i + 1] + d[i + 2]; X[x] += v; Y[y] += v; } const f = (Z, n) => { const o = new Float32Array(n); for (let i = 1; i < n - 1; i++) o[i] = Z[i + 1] - Z[i - 1]; return o; }, b = [f(X, W), f(Y, H)]; let r = [0, 0]; if (a) r = [line(a[0], b[0], W, 9) / W, line(a[1], b[1], H, 13) / H]; a = b; return r; } };
}
