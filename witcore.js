// الشاهد والرسام, what the TV and the phones share: the parts of a thief, which pieces there are to choose from, twelve ways to walk (the same numbers move the 3D figures
// and draw the shadows on the phones), who sees and who draws what, and how alike the people in the street are.
const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), up = v => Math.max(0, v);

// ---------------------------------------------------------------- the parts. C colour of the body, m mouth, h hair or hat, f glasses, t b s above, below, shoes, k on the back, w the walk
export const ORDER = "ChftbskmwX".replace("X", "").split(""), SLOT = { C: "اللون", h: "الراس", f: "النظارة", m: "الفم", t: "فوق", b: "تحت", s: "الحذاء", k: "الظهر", w: "المشية" };
export const ICON = {
  C: '<path d="M24 5c8 10 13 17 13 24a13 13 0 0 1-26 0c0-7 5-14 13-24z"/>', h: '<path d="M7 34c0-15 7-24 17-24s17 9 17 24z"/><path d="M4 34h40"/><circle cx="24" cy="8" r="3"/>', f: '<circle cx="14" cy="26" r="8"/><circle cx="34" cy="26" r="8"/><path d="M22 25c1-2 3-2 4 0M6 24l-3-5M42 24l3-5"/>', m: '<path d="M8 18c4 20 28 20 32 0z"/>',
  t: '<path d="M17 8l-13 8 5 9 5-3v19h20V22l5 3 5-9-13-8c-2 5-12 5-14 0z"/>', b: '<path d="M13 7h22l3 34H27l-3-20-3 20H10z"/>', s: '<path d="M6 14v22h36c1-8-5-10-12-11-5-1-7-5-8-11z"/><path d="M6 30h34"/>', k: '<rect x="11" y="14" width="26" height="28" rx="7"/><path d="M18 14c0-9 12-9 12 0M16 28h16v8H16z"/>',
  w: '<circle cx="27" cy="8" r="4.500"/><path d="M25 16l-3 13 8 6 1 9M22 29l-6 7-7 1M25 17l-9 5-2 7M26 18l6 7 7 1"/>',
};
// what a group of parts is called, on its own
export const partName = L => { const s = k => L.includes(k), face = s("C") && L.length > 1 || s("m"), all = L.length > 5 && s("w") && s("h"); return all ? "اللص كله" : s("w") ? (s("t") ? "اللبس والمشية" : "المشية") : face ? "الوجه" : s("C") ? "اللون" : s("h") ? "الراس" : s("f") ? "النظارة" : s("t") ? s("b") ? "اللبس" : "اللبس فوق" : s("b") ? "اللبس تحت" : s("s") ? "الحذاء" : s("k") ? "الظهر" : "الشكل"; };
export const iconOf = L => L.includes("w") ? "w" : L.includes("C") && L.length > 1 ? "m" : L[0];
// what the artist is asked for
export const LONG = { C: "لون الجسم", h: "الراس", f: "النظارة", m: "الفم", t: "اللبس فوق", b: "اللبس تحت", s: "الحذاء", k: "الظهر", w: "المشية" };

// n players: who has which parts. The stage decides which parts there are at all (active), so that everybody has one
const GROUPS = [0, ["ChfmtbskW"], ["Cmfh", "tbskw"], ["Cmfh", "tbs", "wk"], ["Cmf", "h", "tbs", "wk"], ["Cmf", "h", "t", "bs", "wk"], ["Cm", "h", "f", "t", "bs", "wk"], ["Cm", "h", "f", "t", "bs", "k", "w"], ["Cm", "h", "f", "t", "b", "s", "k", "w"]];
const GROW = "ChtbwfksM".toLowerCase().replace("c", "C").split("");
export const active = (n, i) => { const k = clamp(Math.max(n > 5 ? n : 5, 5 + i), 5, 9); return GROW.slice(0, n === 8 && k < 8 ? 8 : k); };
export const groups = (n, act) => { const L = GROUPS[clamp(n, 1, 8)].map(g => g.replace("W", "w").split("").filter(s => act.includes(s))).filter(g => g.length); while (L.length < n) { let b = 0; L.forEach((g, i) => { if (g.length > L[b].length) b = i; }); if (L[b].length < 2) break; L.push(L[b].splice(Math.ceil(L[b].length / 2))); } return L; };

// ---------------------------------------------------------------- the ten stages. view: seconds, tiles: how many to choose from, sim: how often a tile is the same piece in another colour, diff: in how many parts the others are different
const ST = [
  { n: "محل الحلويات", s: "انسرقت صينية الكنافة!", r: "رجعت صينية الكنافة!", l: "tray" }, { n: "سوق الخضار", s: "انسرقت أكبر بطيخة!", r: "رجعت البطيخة!", l: "melon" }, { n: "محل الألعاب", s: "انسرق الدبدوب العملاق!", r: "رجع الدبدوب!", l: "bear" }, { n: "الكورنيش", s: "انسرق أطول آيس كريم!", r: "رجع الآيس كريم!", l: "cone" }, { n: "محطة القطار", s: "انسرقت ساعة المحطة!", r: "رجعت الساعة!", l: "clock" },
  { n: "سوق السجاد", s: "انسرقت السجادة الحمرا!", r: "رجعت السجادة!", l: "rug" }, { n: "النادي", s: "انسرق كاس البطولة!", r: "رجع الكاس!", l: "cup" }, { n: "المقهى", s: "انسرقت الدلة الكبيرة!", r: "رجعت الدلة!", l: "pot" }, { n: "قاعة الأفراح", s: "انسرقت كيكة الفرح!", r: "رجعت الكيكة!", l: "cake" }, { n: "المتحف", s: "انسرقت اللؤلؤة الكبيرة!", r: "رجعت اللؤلؤة!", l: "pearl" },
];
export const STAGES = ST, VIEW = [2, 2, 1.8, 1.65, 1.5, 1.35, 1.2, 1.1, 1, .9], PEOPLE = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14], TILES = [4, 4, 5, 6, 6, 6, 6, 8, 8, 8], SIM = [0, 0, 0, .2, .3, .4, .5, .5, .6, .6], DIFF = [[3, 4], [3, 4], [2, 4], [2, 3], [2, 3], [1, 3], [1, 2], [1, 2], [1, 2], [1, 1]], DRAW = [50, 50, 55, 60, 60, 60, 65, 65, 65, 65], CHASE = [60, 60, 65, 65, 70, 70, 75, 75, 80, 80];
export const LEVEL = { easy: { view: 1.6, time: 1.5, more: -1 }, mid: { view: 1, time: 1, more: 0 }, hard: { view: .7, time: .75, more: 1 } };

// ---------------------------------------------------------------- what the thief can wear: things one can describe, no clothes of a country or of a faith. A value is a piece ("47"), or a piece in another colour ("47:f54a51"), 0 = nothing
const L = s => s.split(" ");
export const POOL = {
  g: { h: L("43 47 48 50 46 62 65 1 4 5 8 9 10 22 30 31 32 33 36 37 38 39 40"), t: L("2 4 6 9 11 12 14 15 18 21 30 32 33 34 35 39 40"), b: L("6 8 13 17 20 22 28 30 42 43 44 45 50 18"), s: L("2 8 10 11 12 17 30 31 34 35 36 37 41 42 43 44 45"), k: L("0 2 6 8 11 12 15 16 18 19 20 22 25 26 27 28 30 37 42 45 47 48"), f: L("0 11 12 13 14 15") },
  b: { h: L("41 42 44 45 49 54 63 53 2 6 7 18 19 20 21 24 25 26 27 28 29 34 35"), t: L("1 3 5 7 8 10 13 17 20 23 25 26 27 28 29 31 36 37 38"), b: L("1 2 3 4 5 7 9 11 12 14 31 34 35 36 37 38 40 41 46"), s: L("1 4 9 13 15 16 19 20 32 33 38 39 40 46 47 48 49 50"), k: L("0 1 3 7 9 10 13 14 17 21 23 24 29 31 32 33 34 35 36 40 41 46 50"), f: L("0 11 13 15 16 18") },
};
// pieces that look right in any colour
const PLAIN = { h: L("1 8 43 47 48 46 2 6 44 45 54 7 42"), t: L("2 4 9 14 12 15 1 5 7 10 13 20"), b: L("6 8 20 22 18 1 2 3 4 11 14"), s: L("2 8 11 17 1 4 9 13") };
export const TINTS = L("f54a51 ff8b36 ffda55 1fc45c 64bfff 2263c4 9a62e6 ff85c3 ffffff 2b2833"), SKINS = L("f2464f ff8420 ffd733 5fdc7f 12e0d8 2b8cf5 9b5ce2 ff72b6 ffffff 7b8597"), MOUTHS = L("1 3 4 6 7 9 2 10");
// pieces that look nearly the same (measured with twins() of dev/wit.html): never two of them side by side. The same colour on two plain pieces counts as well
const ALIKE = {
  gh: "43~43:ff85c3 46~46:9a62e6 46~65 1~1:ff85c3 8~8:ffda55", gt: "4~4:ffda55 4~9:ffda55 4~12 4~12:ffda55 4:f54a51~33 4:ffda55~12 4:ff85c3~9 9~9:ff85c3 9~12:ff85c3 9:ffda55~12 9:ffffff~21 12~12:ffda55",
  gb: "6~6:ff85c3 6~20:ff85c3 6~18:ff85c3 8~13 8~20 8:64bfff~45 13~20 20:64bfff~45 22~22:f54a51 45~18:64bfff", gs: "2~2:9a62e6 2:f54a51~2:ff8b36 8~35 8:f54a51~37 8:ffda55~34 8:64bfff~45 8:ff85c3~31 11~11:f54a51 11~11:ff8b36 11~11:ffda55 11:f54a51~11:ff8b36 11:ff8b36~11:ffda55 12~17:64bfff 17~17:ff85c3 17:f54a51~17:ff8b36",
  bh: "42~42:ffffff 44~44:9a62e6 45~45:64bfff 45~54:64bfff 54~54:2b2833 54:f54a51~54:ff8b36 54:ffda55~24 2~2:2263c4 2:f54a51~2:ff8b36 2:ff8b36~2:ffda55 2:ff8b36~24 2:ffda55~24 6~6:2263c4 6:f54a51~6:ff8b36 7~7:f54a51 7~7:ff8b36 7~7:ffda55 7:f54a51~7:ff8b36 7:ff8b36~7:ffda55", bt: "1~1:ff8b36 5~5:f54a51 10~10:1fc45c 13~13:2263c4",
  bb: "1:64bfff~2 1:64bfff~14 2~2:64bfff 2~14 2~14:64bfff 2:1fc45c~40 2:64bfff~14 2:ffffff~38 3:f54a51~4 3:ffda55~12 3:64bfff~14 3:ffffff~38 4~4:f54a51 4~14:f54a51 4:ffda55~12 4:64bfff~14 4:2263c4~36 4:ffffff~38 11~11:64bfff 14~14:64bfff 14:ffffff~38", bs: "1~1:ff85c3 1~1:ffffff 1:f54a51~1:ff8b36 1:ff8b36~1:ffda55 1:ff8b36~1:ff85c3 4:64bfff~39 9~9:ffda55 13~13:ff8b36 13~13:ffda55 13:f54a51~13:ff8b36 13:ff8b36~13:ffda55",
}, twin = new Set(); for (const k in ALIKE) for (const p of ALIKE[k].split(" ")) { const [a, b] = p.split("~"); twin.add(k + a + "~" + b); twin.add(k + b + "~" + a); }
export const alike = (side, slot, a, b) => { if (a === b || twin.has(side + slot + a + "~" + b)) return true; const [i, c] = String(a).split(":"), [j, d] = String(b).split(":"); return i !== j && !!c && c === d; };
const near = { "5fdc7f": "0f9548", "2b8cf5": "8ed1ff", "9b5ce2": "c6a5ff", f2464f: "ff9cc2", ffd733: "fff6c2", "12e0d8": "00908b", "7b8597": "2c2836" };

const apart = { ff9cc2: "ff72b6", fff6c2: "ffffff" };
const pickOf = (A, r) => A[Math.floor(r() * A.length)], mix = (A, r) => { A = A.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
// the tiles of one part: [the values, the right one]. was: a value that must not be the right one again (the thief changed it)
export function tiles(slot, side, n, sim, r = Math.random, was) {
  if (slot === "w") { const A = mix(WALKS.map((_, i) => String(i)), r).slice(0, n); return [A, pickOf(A, r)]; }
  if (slot === "C") { const v = pickOf(SKINS, r), A = [v]; if (sim && near[v] && r() < sim + .2) A.push(near[v]); for (const c of mix(SKINS, r)) if (A.length < n && !A.includes(c) && !A.some(x => apart[x] === c)) A.push(c); return [mix(A, r), v]; }
  if (slot === "m") { const A = mix(MOUTHS.slice(0, 6), r).slice(0, Math.min(n, 6)); return [A, pickOf(A, r)]; }
  const P = POOL[side][slot], id = v => String(v).split(":")[0], plain = v => (PLAIN[slot] || []).includes(id(v)), tint = v => plain(v) ? id(v) + ":" + pickOf(TINTS, r) : v; let v; do { v = pickOf(P, r); if (sim && r() < .5) v = tint(v); } while (v === was || (was !== undefined && id(v) === id(was)) || (v === "0" && r() < .7));
  const A = [v], used = new Set([id(v)]); let guard = 0; while (A.length < Math.min(n, P.length) && guard++ < 400) { let q; if (sim && plain(v) && r() < sim && A.filter(x => id(x) === id(v)).length < 1 + n / 2) q = tint(v); else { q = pickOf(P, r); if (used.has(q)) continue; if (sim && r() < .35) q = tint(q); } if (!A.some(x => alike(side, slot, x, q))) { A.push(q); used.add(id(q)); } } return [mix(A, r), v];
}
// everything about a new thief: v the right values, T the tiles
export function thief(slots, n, sim, r = Math.random) { const q = { shape: pickOf(["A", "C", "D"], r), side: r() < .5 ? "g" : "b", v: {}, T: {} }; for (const s of slots) { const [A, v] = tiles(s, q.side, n, sim, r); q.T[s] = A; q.v[s] = v; } return q; }

// ---------------------------------------------------------------- values -> a look for the character kit (M = Mochi)
export const GREY = "b9b4c6", DARK = "2a2044";
export function put(o, slot, val, M) { if (slot === "w") return o; if (slot === "C") { o.skin = val; return o; } const [n, c] = String(val).split(":"); o[slot] = +n; delete o.paint[slot]; if (c && +n) { const A = M.colours(M.code(o), slot); if (A.length) o.paint[slot] = { [A[0][0]]: c }; } return o; }
const plainDark = (o, slot, M) => { o[slot] = 1; o.paint[slot] = {}; for (const [i] of M.colours(M.code(o), slot)) o.paint[slot][i] = DARK; };
// the drawing on the TV: what nobody has chosen yet is grey and bare
export function sketch(shape, v, M) { const o = M.parse(shape + (v.C || GREY) + ".m" + (v.m || (v.C ? 1 : 0)) + ".t0.b0.s0"); for (const s of "hftbsk") if (v[s] !== undefined) put(o, s, v[s], M); return M.code(o); }
// somebody in the street: a part that this stage does not have is the same for everybody (base)
export function person(shape, v, base, M) { const o = M.parse(shape + (v.C || base.C) + ".m" + (v.m || 1)); for (const s of "hftbsk") put(o, s, v[s] !== undefined ? v[s] : base[s], M); return M.code(o); }
// what a witness sees: only the own parts have colours, the rest is a dark shape
export function glimpse(shape, v, slots, M) { const has = s => slots.includes(s), face = has("C") || has("m"), o = M.parse(shape + (has("C") ? v.C : has("m") || has("f") ? "8a80a8" : DARK) + ".m" + (has("m") ? v.m : 0) + ".t0.b0.s0"); void face; for (const s of "tbs") if (has(s)) put(o, s, v[s], M); else plainDark(o, s, M); for (const s of "hfk") if (has(s)) put(o, s, v[s], M); return M.code(o); }
export const baseOf = (side, r = Math.random) => ({ C: pickOf(SKINS, r), m: "1", f: "0", k: "0", h: pickOf(POOL[side].h, r), t: pickOf(POOL[side].t, r), b: pickOf(POOL[side].b, r), s: pickOf(["1", "2", "4"], r) });

// ---------------------------------------------------------------- the people in the street. The thief is one of them; if the drawing has a mistake, somebody looks exactly like the drawing
const WEIGHT = { h: 3, t: 3, C: 2.6, b: 2, f: 2, k: 2, w: 2, s: 1.3, m: 1 };
export function crowd(v, poster, T, slots, n, [lo, hi], r = Math.random) {
  const key = q => slots.map(s => q[s]).join("|"), out = [{ v: Object.assign({}, v), thief: true }], seen = new Set([key(v)]), wrong = slots.filter(s => poster[s] !== undefined && poster[s] !== v[s]); if (wrong.length) { const q = Object.assign({}, v); for (const s of wrong) q[s] = poster[s]; if (!seen.has(key(q))) { seen.add(key(q)); out.push({ v: q, twin: true }); } }
  let first = mix(slots.filter(s => T[s] && T[s].length > 1), r), at = 0, guard = 0; const heavy = first.slice().sort((a, b) => WEIGHT[b] - WEIGHT[a]); if (hi > 2) first = heavy;
  while (out.length < n && guard++ < 900) { const d = clamp(lo + Math.floor(r() * (hi - lo + 1)), 1, first.length), S = [first[at++ % first.length]]; while (S.length < d) { const s = pickOf(first, r); if (!S.includes(s) && r() < WEIGHT[s] / 3) S.push(s); } const q = Object.assign({}, v); for (const s of S) q[s] = pickOf(T[s].filter(x => x !== v[s]), r); if (seen.has(key(q))) continue; seen.add(key(q)); out.push({ v: q, diff: S }); }
  return mix(out, r);
}

// ---------------------------------------------------------------- twelve ways to walk. f(q, set, t): q the 27 numbers of a figure (stage3d.js: 1 height of the hips, 3–5 lean, turn, roll, 6–8 the neck, 21 22 toes, 23 squash), set(limb, x, y, z).
// v: how fast it moves over the ground (m/s), back: it goes the other way than it looks, turn(t): it also turns round
export const WALKS = [
  { n: "عادي", v: .95, f(q, set, t) { const w = t * 9.5, s = Math.sin(w), c = Math.cos(w); q[1] = .41 + Math.abs(c) * .03; q[3] = .06; set("fL", .11, .08 + up(c) * .13, s * .34); set("fR", -.11, .08 + up(-c) * .13, -s * .34); q[21] = -up(c) * .45; q[22] = -up(-c) * .45; set("aL", .3, .44, -s * .26); set("aR", -.3, .44, s * .26); q[4] = s * .14; } },
  { n: "يعرج", v: .75, f(q, set, t) { const w = t * 6.6, s = Math.sin(w), c = Math.cos(w), d = up(c); q[1] = .45 - d * .13; q[3] = .1 + d * .14; q[5] = d * .34; q[8] = -d * .2; set("fL", .12, .08 + d * .17, s * .36); set("fR", -.15, .08 + up(-c) * .03, -s * .17); q[21] = -d * .5; set("aL", .46, .52 + d * .16, -.06); set("aR", -.2, .2, .2); } },
  { n: "على أطراف أصابعه", v: .6, f(q, set, t) { const w = t * 5.2, s = Math.sin(w), c = Math.cos(w); q[1] = .5 + Math.abs(s) * .02; q[3] = .26; q[6] = -.16; q[7] = Math.sin(w * .5) * .55; set("fL", .1, .12 + up(c) * .36, s * .3 + .05); set("fR", -.1, .12 + up(-c) * .36, -s * .3 + .05); q[21] = q[22] = .55; set("aL", .2, .74 + s * .09, .36); set("aR", -.2, .74 - s * .09, .36); q[23] = 1.04; } },
  { n: "ينطنط", v: .9, f(q, set, t) { const j = Math.abs(Math.sin(t * 5.6)); q[1] = .4 + j * .34; q[3] = .06; set("fL", .13, .08 + j * .34, .03); set("fR", -.13, .08 + j * .34, .03); set("aL", .38, .44 + j * .5, .06); set("aR", -.38, .44 + j * .5, .06); q[23] = .86 + j * .26; q[21] = q[22] = j * .5; } },
  { n: "زي البطريق", v: .7, f(q, set, t) { const w = t * 7, s = Math.sin(w), c = Math.cos(w); q[1] = .41 + Math.abs(s) * .03; q[5] = s * .36; q[8] = -s * .18; q[4] = c * .24; set("fL", .15, .08 + up(s) * .16, c * .12); set("fR", -.15, .08 + up(-s) * .16, -c * .12); set("aL", .52, .28 + up(s) * .1, -.02); set("aR", -.52, .28 + up(-s) * .1, -.02); } },
  { n: "عسكري", v: 1.05, f(q, set, t) { const w = t * 7.4, c = Math.cos(w), a = up(c), b = up(-c); q[1] = .45 + Math.abs(Math.sin(w)) * .02; q[3] = -.1; q[6] = -.12; set("fL", .11, .08 + a * .4, a * .62 - b * .16); set("fR", -.11, .08 + b * .4, b * .62 - a * .16); q[21] = -a * .5; q[22] = -b * .5; set("aL", .27, .44 + b * .4, b * .5 - a * .22); set("aR", -.27, .44 + a * .4, a * .5 - b * .22); } },
  { n: "محني لتحت", v: .7, f(q, set, t) { const w = t * 8.5, s = Math.sin(w), c = Math.cos(w); q[1] = .38 + Math.abs(c) * .02; q[2] = -.08; q[3] = .92; q[6] = -.1; q[7] = Math.sin(t * 1.7) * .4; set("fL", .13, .08 + up(c) * .1, s * .24 - .06); set("fR", -.13, .08 + up(-c) * .1, -s * .24 - .06); set("aL", .2, .1 + up(s) * .08, .4 + s * .1); set("aR", -.2, .1 + up(-s) * .08, .4 - s * .1); } },
  { n: "على ورا", v: .7, back: 1, f(q, set, t) { const w = -t * 8, s = Math.sin(w), c = Math.cos(w); q[1] = .41 + Math.abs(c) * .03; q[3] = -.12; q[7] = .85; set("fL", .11, .08 + up(c) * .13, s * .34); set("fR", -.11, .08 + up(-c) * .13, -s * .34); set("aL", .38, .48, -s * .2); set("aR", -.38, .48, s * .2); q[4] = s * .14; } },
  { n: "يرقص", v: .7, f(q, set, t) { const w = t * 6.4, s = Math.sin(w), c = Math.cos(w); q[0] = s * .1; q[1] = .4 + Math.abs(c) * .07; q[4] = s * .55; q[5] = -s * .2; q[8] = s * .24; set("aL", .38, .5 + up(s) * .8, .1); set("aR", -.38, .5 + up(-s) * .8, .1); set("fL", .14, .08 + up(s) * .2, .06); set("fR", -.14, .08 + up(-s) * .2, .06); } },
  { n: "يتزحلق", v: 1.25, f(q, set, t) { const w = t * 3.4, s = Math.sin(w); q[1] = .36 + Math.abs(s) * .03; q[3] = .34; q[5] = -s * .22; q[4] = s * .2; set("fL", .14, .08 + up(-s) * .16, s * .6); set("fR", -.14, .08 + up(s) * .16, -s * .6); q[21] = up(-s) * .7; q[22] = up(s) * .7; set("aL", .56, .6 - s * .2, -s * .3); set("aR", -.56, .6 + s * .2, s * .3); } },
  { n: "يلف حول نفسه", v: .75, turn: t => t * 4.6, f(q, set, t) { const w = t * 12, s = Math.sin(w); q[1] = .44 + Math.abs(s) * .02; set("fL", .12, .08 + up(s) * .09, .02); set("fR", -.12, .08 + up(-s) * .09, .02); set("aL", .56, .72, 0); set("aR", -.56, .72, 0); q[21] = q[22] = .3; q[8] = .12; } },
  { n: "كأنه نايم", v: .5, f(q, set, t) { const w = t * 4.4, s = Math.sin(w), c = Math.cos(w); q[1] = .4 + Math.abs(c) * .02; q[5] = s * .1; q[6] = .34; q[8] = .24 + s * .06; set("fL", .13, .08 + up(c) * .07, s * .26); set("fR", -.13, .08 + up(-c) * .07, -s * .26); set("aL", .17, .66 + s * .03, .66); set("aR", -.17, .66 - s * .03, .66); } },
];
const I = { aL: 9, aR: 12, fL: 15, fR: 18 }, REST = [0, .42, 0, 0, 0, 0, 0, 0, 0, .3, .42, .03, -.3, .42, .03, .115, .08, 0, -.115, .08, 0, 0, 0, 1, 0, 0, 0];

// ---------------------------------------------------------------- the shadow of somebody who walks, for a phone (the numbers of stage3d.js, seen from the side and a little from the front)
// (x, y) the point on the ground, k pixels per metre, a: how far it is turned (0 = looks at us, PI / 2 = to the right)
export function shadow(g, x, y, k, i, t, a = 1, col = {}) {
  const W = WALKS[i] || WALKS[0], q = REST.slice(), set = (n, ...v) => { v.forEach((e, j) => { q[I[n] + j] = e; }); }; W.f(q, set, t); if (W.back) a += PI; if (W.turn) a += W.turn(t);
  const dark = col.fill || "#1b1233", edge = col.edge || "#7a63b8", sq = q[23], wide = 1 / Math.sqrt(sq), rot = (rx, ry, rz) => { const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz); return [[cy * cz + sy * sx * sz, sy * sx * cz - cy * sz, sy * cx], [cx * sz, cx * cz, -sx], [cy * sx * sz - sy * cz, sy * sz + cy * sx * cz, cy * cx]]; }, mul = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), add = (p, o) => [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
  const R = rot(q[3], q[4], q[5]), lift = q[1] - .42, body = [q[0], .2 + (lift < 0 ? lift * .7 : lift), q[2]], at = (X, Y, Z) => add(mul(R, [X * wide, Y * sq, Z * wide]), body), H0 = rot(q[6] * .85, q[7], q[8]), up3 = v => mul(R, mul(H0, v)), hq = 1 + (sq - 1) * .5, neck = at(0, .306, 0), head = add(up3([0, .409 * hq, 0]), neck), belly = at(0, .131, 0), ca = Math.cos(a), sa = Math.sin(a);
  const P = v => [x + (v[0] * ca + v[2] * sa) * k, y - (v[1] + (v[2] * ca - v[0] * sa) * -.06) * k, v[2] * ca - v[0] * sa], hand = s => { const j = s > 0 ? 9 : 12, sh = at(s * .234, .234, 0), old = add(mul(R, [s * .185 * wide, .32 * sq, 0]), [q[0], q[1] * 0 + lift + .0, q[2]]), e = [q[j] - old[0], q[j + 1] - old[1] - .02, q[j + 2] - old[2]].map(n => n * .95), l = Math.hypot(...e) || 1, c = l > .56 ? .56 / l : 1; return [sh, add(sh, e.map(n => n * c))]; };
  const foot = s => { const j = s > 0 ? 15 : 18, rise = q[j + 1] - .08, Y = .08 + (lift > 0 ? Math.min(rise, lift) + Math.max(0, rise - lift) * .6 : rise * .6); return [at(s * .1685, .021, 0), [q[0] * .6 + (q[j] - q[0] * .6 - s * .115) * .8 + s * .1685, Y, q[2] * .6 + (q[j + 2] - q[2] * .6) * .75], s > 0 ? q[21] : q[22]]; };
  g.save(); g.lineCap = g.lineJoin = "round"; const e = k * .022, blob = (c, u, rw, rh) => { const p = P(c), o = P(add(c, u)); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(o[0] - p[0], p[1] - o[1])); g.beginPath(); g.ellipse(0, 0, rw * k, rh * k, 0, 0, TAU); g.fillStyle = dark; g.fill(); g.lineWidth = e; g.strokeStyle = edge; g.stroke(); g.restore(); };
  const bar = (p, o, w) => { p = P(p); o = P(o); for (const [c, d] of [[edge, w * k + e * 2], [dark, w * k]]) { g.strokeStyle = c; g.lineWidth = d; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(o[0], o[1]); g.stroke(); } }, legs = s => { const [h, f, tilt] = foot(s), p = P(f), dir = sa * Math.cos(tilt); bar(h, f, .2); g.save(); g.translate(p[0] + dir * k * .045, p[1] + k * .015); g.rotate((sa >= 0 ? 1 : -1) * tilt * .8); g.beginPath(); g.ellipse(0, 0, k * (.11 + .055 * Math.abs(sa)), k * .078, 0, 0, TAU); g.fillStyle = dark; g.fill(); g.lineWidth = e; g.strokeStyle = edge; g.stroke(); g.restore(); }, arm = s => { const [p, o] = hand(s); bar(p, o, .17); };
  const far = sa >= 0 ? 1 : -1; legs(far); arm(far); blob(belly, mul(R, [0, 1, 0]), Math.hypot(.295 * ca, .23 * sa) * wide, .222 * sq); legs(-far); const front = P(hand(-far)[1])[2] < 0 && Math.abs(ca) > .4; if (front) arm(-far); blob(head, up3([0, 1, 0]), Math.hypot(.442 * ca, .41 * sa) / Math.sqrt(hq), .423 * hq); if (!front) arm(-far);
  // the mouth shows where the front is
  const m = [-1, 0, 1].map(j => { const u = j * .3, d = up3([Math.sin(u) * .4, -.17 - (j ? 0 : .035), Math.cos(u) * .375]); return P(add(head, d)); }); if (m[1][2] > P(head)[2] + .02) { g.strokeStyle = edge; g.lineWidth = k * .04; g.beginPath(); g.moveTo(m[0][0], m[0][1]); g.quadraticCurveTo(m[1][0], m[1][1] + k * .05, m[2][0], m[2][1]); g.stroke(); } g.restore();
}
// a walker on a floor that runs under it: for a tile or a big picture
export function walkOn(g, w, h, i, t, col = {}) {
  const W = WALKS[i] || WALKS[0], k = Math.min(h / 1.95, w / 1.7), y = h * .5 + k * .72, d = .42, o = ((t * W.v * k) % (d * k) + d * k) % (d * k); g.strokeStyle = col.floor || "rgba(43,18,6,.35)"; g.lineCap = "round"; g.lineWidth = k * .045; for (let x = -o; x < w + d * k; x += d * k) { g.beginPath(); g.moveTo(x, y + k * .1); g.lineTo(x + k * .16, y + k * .1); g.stroke(); } const j = W.back ? 1 : 0; void j; shadow(g, w / 2, y, k, i, t, .95, col);
}
