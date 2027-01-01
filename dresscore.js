// لبّسوها مثله!, what the TV and the phones share: which clothes there are, which of them look alike, the poses, and how a look is put together.
// A value is the number of a piece ("12"), or a piece in another colour ("12:f54a51"); "0" = nothing. All of them suit everybody: no clothes of a country or of a faith, no dresses
const L = s => s.split(" "), pickOf = (A, r) => A[Math.floor(r() * A.length)], mix = (A, r) => { A = A.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
export const SLOTS = L("h t b s k f w"), NAME = { h: "الراس", t: "اللبس فوق", b: "السروال", s: "الحذاء", k: "الظهر", f: "النظارة", w: "الوقفة" }, ASK = { h: "وش كان على راسه؟", t: "وش كان لابس فوق؟", b: "أي سروال كان لابس؟", s: "أي حذاء كان لابس؟", k: "وش كان على ظهره؟", f: "وش كان على وجهه؟", w: "كيف كان واقف؟" };
// families: pieces of one family are easily mixed up
export const FAM = {
  h: [L("2 19 23 24 29"), L("3 4 8 18 20 28"), L("21 25 26 27"), L("31 32 33 34"), L("35 36 37 38"), L("1 6 7 10"), L("22 39 40 30")],
  t: [L("4 7 10 12 13"), L("16 20 21 24 26"), L("3 5 22 32 27"), L("1 2 9 11 14 6"), L("23 37 31 36 38"), L("33 34 35 39 40"), L("8 17 18 25 28 29 30 15")],
  b: [L("1 3 10 14 15 16 39"), L("4 6 9 11 13 18 20"), L("5 7 8 12 17 19"), L("31 34 35 36 37 46"), L("32 33 40 42"), L("41 43 44 45 49")],
  s: [L("1 2 3 4 10 48"), L("11 12 13 14 15 17"), L("16 18 19 20 50"), L("31 32 33 34 35"), L("36 37 38 39 40"), L("41 42 43 44 45"), L("46 47 49 23 24")],
  k: [L("1 3 4 6 9 31"), L("7 8 38 39 28 26"), L("11 12 13 14 15 16 17"), L("18 19 20"), L("21 22 24 25 27 47"), L("41 42 44"), L("30 34 35 37 40 46"), L("29 32 33 48 50")],
  f: [L("11 13 15 18"), L("12 14 16")],      // no stickers: on a cheek they are too small to be seen from the sofa
};
export const COLOURS = L("f54a51 ff8b36 ffda55 1fc45c 64bfff 2263c4 9a62e6 ff85c3 ffffff 2b2833");
const PLAIN = { h: L("1 2 3 6 7 8"), t: L("1 2 5 7 9 10 11 13 20"), b: L("1 3 4 6 8 14 18 20"), s: L("1 2 4 11 13 14 17"), k: L("1 4 12 41"), f: L("11 12 13 14 15") }, NEAR = [L("f54a51 ff8b36"), L("ff8b36 ffda55"), L("64bfff 2263c4"), L("9a62e6 2263c4"), L("ff85c3 f54a51")];
// arms: 0 down, 1 out, 2 up (beside the head, or they would not be seen); the head leans to its left (1), right (-1) or not
export const POSES = [[0, 0, 0], [2, 2, 0], [2, 0, 0], [0, 2, 0], [1, 1, 0], [2, 1, 1], [1, 2, -1], [0, 1, -1], [1, 0, 1], [0, 0, 1]];
export const flat = i => { const p = POSES[i] || POSES[0], A = [-.12, .72, 1.58]; return [A[p[0]], -A[p[1]], p[2] * .22]; };                                                                  // for Mochi.paint
export const solid = i => { const p = POSES[i] || POSES[0], A = [[.3, .42, .03], [.6, .72, .04], [.56, 1.14, .08]]; return (b, t) => { b.reset(); const s = Math.sin(t * 2.4) * .012; b.set("aL", A[p[0]][0], A[p[0]][1] + s, A[p[0]][2]); b.set("aR", -A[p[1]][0], A[p[1]][1] + s, A[p[1]][2]); b.q[8] = -p[2] * .24; b.q[1] = .42 + s * .5; }; };

// the tiles of one part: [the values, the right one]. sim: how often a wrong one is of the same family, col: chance that some are the same piece in other colours
export function tiles(slot, n, sim, col, r = Math.random, not = []) {
  if (slot === "w") { const A = mix(POSES.map((_, i) => String(i)).slice(1), r).slice(0, n); return [A, pickOf(A, r)]; }
  const F = FAM[slot], id = v => String(v).split(":")[0], all = [].concat(...F), dye = PLAIN[slot] && r() < col; let v = null; for (let i = 0; i < 60 && (!v || not.includes(id(v))); i++) v = pickOf(dye ? PLAIN[slot] : all, r); const A = []; let own = "";
  if (dye) { own = pickOf(COLOURS, r); A.push(v + ":" + own); const near = NEAR.filter(p => p.includes(own)).map(p => p.find(c => c !== own)), C = mix(COLOURS.filter(c => c !== own && !near.includes(c)), r), k = Math.ceil(n / 2); if (near.length && r() < sim) A.push(v + ":" + pickOf(near, r)); while (A.length < k) A.push(v + ":" + C.pop()); } else A.push(v);
  const right = A[0], fam = F.find(f => f.includes(v)), same = mix(fam.filter(x => x !== v), r), rest = mix(all.filter(x => !fam.includes(x)), r); while (A.length < n) { const x = same.length && r() < sim ? same.pop() : rest.pop() || same.pop(); if (!x) break; A.push(dye && PLAIN[slot].includes(x) && r() < .5 ? x + ":" + own : x); }
  return [mix(A, r), right];
}
// the parts of round i of n, and what is new in it
export function plan(i, n, lv) {
  const P = [["htb", 0, 0, "ثلاث قطع بس"], ["htbs", .15, 0, "والحذاء بعد"], ["htbs", .15, .7, "انتبهوا للألوان!"], ["htbsk", .35, .3, "وعلى الظهر شي"], ["htbskf", .7, .3, "قطع تشبه بعض!"], ["htbskfw", .4, .3, "وحتى الوقفة!"], ["htbskfw", .7, .6, "كل شي يلخبط"], ["htbskfw", .9, .8, "الجولة الأخيرة!"]];
  const at = n <= 4 ? [0, 2, 4, 5][i] : n <= 6 ? [0, 1, 2, 3, 4, 5][i] : i, q = P[Math.min(P.length - 1, at + (lv === "hard" ? 1 : 0))]; return { slots: q[0].split(""), sim: Math.min(1, q[1] + (lv === "hard" ? .2 : lv === "easy" ? -.15 : 0)), col: q[2], say: q[3], n: lv === "easy" ? 4 : lv === "hard" || at > 1 ? 6 : 4 };      // four or six: they fill two rows
}
// a piece onto a parsed look. M = Mochi
export function put(o, slot, val, M) { if (slot === "w") return o; const [n, c] = String(val).split(":"); o[slot] = +n; delete o.paint[slot]; if (c && +n) { const A = M.colours(M.code(o), slot); if (A.length) o.paint[slot] = { [A[0][0]]: c }; } return o; }
// body: a look of which only shape, colour and mouth stay. v: the chosen values. Parts that are not in the game are the same for everybody
export function wear(body, v, slots, M) { const b = M.parse(body) || M.parse("A8ed1ff.m1"), o = M.parse(b.shape + b.skin + ".m" + b.m + ".t0.b0.s" + (slots.includes("s") ? 0 : 1)); for (const s of slots) if (v[s] !== undefined) put(o, s, v[s], M); return M.code(o); }
// so much longer are the legs in this game (the chest a third of that): a shirt leaves nearly nothing to be seen of the trousers of a short character
export const TALL = 120;
// from where a piece is looked at: [turned, from above]. The back is seen from behind
export const VIEW = { h: [-.42, .1], f: [-.24, .02], t: [-.3, .12], b: [-.4, .1], s: [-.66, .36], k: [Math.PI - .42, .1] };
// the whole piece as large as the square allows: where its points are in the picture, seen from there. -> { mid, half } for Mochi.paint
function frame(mo, yaw, pit, more) {
  const P = mo.P, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pit), b = Math.sin(pit); for (let i = 0; i < P.length; i++) { const j = i % 3; if (P[i] < lo[j]) lo[j] = P[i]; if (P[i] > hi[j]) hi[j] = P[i]; }
  let mid = lo.map((v, j) => (v + hi[j]) / 2), half = 1; for (let n = 0; n < 2; n++) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 3) { const X = P[i] - mid[0], Y = P[i + 1] - mid[1], Z = P[i + 2] - mid[2], x = X * c + Z * s, z = Z * c - X * s, y = Y * a - z * b, w = 1 - (z * a + Y * b) / 3000, u = x / w, v = y / w; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; } const u = (x0 + x1) / 2, v = (y0 + y1) / 2, d = -v * b; mid = [mid[0] + u * c - d * s, mid[1] + v * a, mid[2] + d * c + u * s]; half = Math.max(x1 - x0, y1 - y0) / 2; }
  return { mid, half: half * more };
}
// the picture of a piece (of a pose: a character that wears nothing, so that the arms are seen) on a square canvas of px × px
export function pic(M, slot, val, body, px) {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"), b = M.parse(body), draw = (mo, q) => { const cv = M.paint(mo, { w: px * 2, h: px * 2, ...q, ink: q.half * .021 }); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, px, px); return c; };
  if (slot === "w") return draw(M.model(b.shape + b.skin + ".m" + b.m + ".t0.b0.s0"), { yaw: 0, pitch: .04, mid: [0, 306, 0], half: 352, mood: "happy", pose: flat(+val) });
  const o = M.parse(b.shape + b.skin + ".m" + b.m + ".t0.b0.s0"), [yaw, pitch] = VIEW[slot]; put(o, slot, val, M); const look = M.code(o), own = M.model(look, { only: slot, tall: TALL }), q = frame(own, yaw, pitch, slot === "f" ? 1.2 : 1.1);
  // hats and glasses: on a head, or nobody would know what they are
  if (slot === "f") q.half = Math.max(q.half, 172); return draw(slot === "h" || slot === "f" ? M.model(look, { only: "#" + slot, tall: TALL }) : own, { yaw, pitch, mid: q.mid, half: q.half, mood: slot === "h" ? "happy" : null });
}
