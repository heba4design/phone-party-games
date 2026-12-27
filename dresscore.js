// لبّسوها مثله!, what the TV and the phones share: which clothes there are, which of them look alike, the poses, and how a look is put together.
// A value is the number of a piece ("12"), or a piece in another colour ("12:f54a51"); "0" = nothing. All of them suit everybody: no clothes of a country or of a faith, no dresses
const L = s => s.split(" "), pickOf = (A, r) => A[Math.floor(r() * A.length)], mix = (A, r) => { A = A.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
export const SLOTS = L("h t b s k f w"), NAME = { h: "الراس", t: "اللبس فوق", b: "اللبس تحت", s: "الحذاء", k: "الظهر", f: "النظارة", w: "الوقفة" };
// families: pieces of one family are easily mixed up
export const FAM = {
  h: [L("2 19 23 24 29"), L("3 4 8 18 20 28"), L("21 25 26 27"), L("31 32 33 34"), L("35 36 37 38"), L("1 6 7 10"), L("22 39 40 30")],
  t: [L("4 7 10 12 13"), L("16 20 21 24 26"), L("3 5 22 32 27"), L("1 2 9 11 14 6"), L("23 37 31 36 38"), L("33 34 35 39 40"), L("8 17 18 25 28 29 30 15")],
  b: [L("1 3 10 14 15 16 39"), L("4 6 9 11 13 18 20"), L("5 7 8 12 17 19"), L("31 34 35 36 37 46"), L("32 33 40 42"), L("41 43 44 45 49")],
  s: [L("1 2 3 4 10 48"), L("11 12 13 14 15 17"), L("16 18 19 20 50"), L("31 32 33 34 35"), L("36 37 38 39 40"), L("41 42 43 44 45"), L("46 47 49 23 24")],
  k: [L("1 3 4 6 9 31"), L("7 8 38 39 28 26"), L("11 12 13 14 15 16 17"), L("18 19 20"), L("21 22 24 25 27 47"), L("41 42 44"), L("30 34 35 37 40 46"), L("29 32 33 48 50")],
  f: [L("11 12 13 14 15"), L("2 4 5 8 9")],
};
export const COLOURS = L("f54a51 ff8b36 ffda55 1fc45c 64bfff 2263c4 9a62e6 ff85c3 ffffff 2b2833");
const PLAIN = { h: L("1 2 3 6 7 8"), t: L("1 2 5 7 9 10 11 13 20"), b: L("1 3 4 6 8 14 18 20"), s: L("1 2 4 11 13 14 17"), k: L("1 4 12 41") }, NEAR = [L("f54a51 ff8b36"), L("ff8b36 ffda55"), L("64bfff 2263c4"), L("9a62e6 2263c4"), L("ff85c3 f54a51")];
// arms: 0 down, 1 out, 2 up; the head leans to its left (1), right (-1) or not
export const POSES = [[0, 0, 0], [2, 2, 0], [2, 0, 0], [0, 2, 0], [1, 1, 0], [2, 1, 1], [1, 2, -1], [0, 1, -1], [1, 0, 1], [0, 0, 1]];
export const flat = i => { const p = POSES[i] || POSES[0], A = [0, .8, 2.05]; return [A[p[0]], -A[p[1]], p[2] * .22]; };                                                                  // for Mochi.paint
export const solid = i => { const p = POSES[i] || POSES[0], A = [[.3, .42, .03], [.6, .74, .04], [.4, 1.16, .06]]; return (b, t) => { b.reset(); const s = Math.sin(t * 2.4) * .012; b.set("aL", A[p[0]][0], A[p[0]][1] + s, A[p[0]][2]); b.set("aR", -A[p[1]][0], A[p[1]][1] + s, A[p[1]][2]); b.q[8] = -p[2] * .24; b.q[1] = .42 + s * .5; }; };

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
  const at = n <= 4 ? [0, 2, 4, 5][i] : n <= 6 ? [0, 1, 2, 3, 4, 5][i] : i, q = P[Math.min(P.length - 1, at + (lv === "hard" ? 1 : 0))]; return { slots: q[0].split(""), sim: Math.min(1, q[1] + (lv === "hard" ? .2 : lv === "easy" ? -.15 : 0)), col: q[2], say: q[3], n: (lv === "easy" ? 4 : lv === "hard" ? 6 : at > 3 ? 6 : at > 0 ? 5 : 4) };
}
// a piece onto a parsed look. M = Mochi
export function put(o, slot, val, M) { if (slot === "w") return o; const [n, c] = String(val).split(":"); o[slot] = +n; delete o.paint[slot]; if (c && +n) { const A = M.colours(M.code(o), slot); if (A.length) o.paint[slot] = { [A[0][0]]: c }; } return o; }
// body: a look of which only shape, colour and mouth stay. v: the chosen values. Parts that are not in the game are the same for everybody
export function wear(body, v, slots, M) { const b = M.parse(body) || M.parse("A8ed1ff.m1"), o = M.parse(b.shape + b.skin + ".m" + b.m + ".t0.b0.s" + (slots.includes("s") ? 0 : 1)); for (const s of slots) if (v[s] !== undefined) put(o, s, v[s], M); return M.code(o); }
// the picture of a piece (of a pose: the whole character) on a square canvas of px × px
export function pic(M, slot, val, body, px, yaw) {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); if (slot === "w") { const mo = M.model(body), cv = M.paint(mo, { w: px * 2, h: px * 2, yaw: 0, pitch: .04, mid: [0, 318, 0], half: 365, ink: 6, mood: "happy", pose: flat(+val) }); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, px, px); return c; }
  const n = String(val).split(":")[0], b = M.parse(body), o = M.parse(b.shape + b.skin + ".m" + b.m + ".t0.b0.s0"); put(o, slot, val, M); const q = { paint: o.paint[slot] || undefined }; if (yaw !== undefined) q.yaw = yaw; M.thumb(g, px, slot + n, M.code(o), q); return c;
}
