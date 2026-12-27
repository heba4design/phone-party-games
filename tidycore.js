// كانت كذا!: the rooms, what stands in them, and the rules of the floor. The same on the TV and on the phones.
// The floor has GW × GD squares. A piece lies at (x, z) = its first square (left, back); r = quarter turns: 0 looks to the front, 1 to the right, 2 to the wall, 3 to the left.
export const GW = 7, GD = 6, EL = 52 * Math.PI / 180, SI = Math.sin(EL), CO = Math.cos(EL), PPU = 120, WALL = 1.95;
// key of the toy box, name, its settings, squares wide and deep, size; o: f = "w" stands at a wall, s = 1 looks the same from everywhere, 2 = the same after half a turn, y = lifted by
const T = (k, n, p, w, d, z, o = {}) => ({ k, n, p, w, d, z, f: o.f || "f", s: o.s || 0, y: o.y || 0, h: o.h || 0 });
const RED = 0xe8483c, BLU = 0x2f8fe8, YEL = 0xffc22e, GRN = 0x3fb56a, PUR = 0x8a5be0, ORG = 0xff8a3a, PNK = 0xff7fb0, TEAL = 0x18b0a8, WOOD = 0xc98a4e, CRM = 0xfff0d0, GREY = 0x8fa0b8;
export const ROOMS = [
  { id: "living", name: "الصالة", door: 5, win: 1.1, rug: [2, 2, 3, 2], things: [
    T("sofa", "الكنبة", { c: ORG, c2: YEL }, 2, 1, .82, { f: "w" }), T("tv", "التلفزيون", { c: 0x4a5578 }, 2, 1, 1.02, { f: "w" }), T("table", "الطاولة", { c: WOOD }, 1, 1, .6, { s: 1 }), T("lamp", "اللمبة", { c: YEL, on: 1 }, 1, 1, .72, { s: 1, h: 1 }), T("plant", "الصبّارة", { c: BLU }, 1, 1, .95, { s: 1 }), T("chair", "الكرسي الأحمر", { c: RED }, 1, 1, 1.05), T("chair", "الكرسي الأزرق", { c: BLU }, 1, 1, 1.05), T("radio", "الراديو", { c: TEAL }, 1, 1, .84), T("fan", "المروحة", { c: PNK }, 1, 1, .74), T("cushion", "المخدة", { c: PUR, c2: YEL }, 1, 1, 1, { s: 2 }), T("stack", "الكتب", { n: 4, c: GRN }, 1, 1, 1.2, { s: 1 }), T("dallah", "الدلة", { c: 0xf0b82e }, 1, 1, .72), T("telescope", "التلسكوب", { c: BLU }, 1, 1, .85), T("globe", "الكرة الأرضية", { c: 0x57b0f0, c2: GRN }, 1, 1, 1, { s: 1 })] },
  { id: "kitchen", name: "المطبخ", door: 0, win: 3.6, rug: [3, 4, 3, 1], things: [
    T("fridge", "الثلاجة", { c: 0x7fd0e8 }, 1, 1, .7, { f: "w", h: 1 }), T("stove", "الفرن", { c: 0xf4f0e8 }, 1, 1, .74, { f: "w" }), T("table", "طاولة الأكل", { c: WOOD }, 2, 2, 1.12, { s: 1 }), T("chair", "الكرسي الأصفر", { c: YEL }, 1, 1, 1.05), T("chair", "الكرسي الأخضر", { c: GRN }, 1, 1, 1.05), T("bin", "الزبالة", { c: 0x5a7a9a }, 1, 1, 1.08), T("bucket", "السطل", { c: RED }, 1, 1, 1.12, { s: 1 }), T("basket", "السلة", { c: WOOD }, 1, 1, 1.02, { s: 1 }), T("barrel", "البرميل", { c: 0xb8743a }, 1, 1, 1, { s: 1 }), T("crate", "صندوق الفواكه", { c: WOOD }, 1, 1, .98, { s: 2 }), T("sack", "كيس الرز", { c: 0xe8cfa0, c2: RED }, 1, 1, 1.05, { s: 1 }), T("amphora", "الجرّة", { c: 0xd87a4a }, 1, 1, .98, { s: 1 }), T("boxes", "الكراتين", { c: 0xd8a468, n: 3 }, 2, 1, 1.15, { s: 2 }), T("counter", "الكاونتر", { c: TEAL }, 2, 1, [.61, .78, .84], { f: "w" })] },
  { id: "bed", name: "غرفة النوم", door: 6, win: 2.2, rug: [2, 3, 2, 2, 1], things: [
    T("bed", "السرير", { c: BLU, c2: YEL }, 2, 2, [1, .86, .67], { f: "w" }), T("desk", "المكتب", { c: WOOD }, 2, 1, 1.02, { f: "w" }), T("chair", "الكرسي البنفسجي", { c: PUR }, 1, 1, 1.05), T("lamp", "الأباجورة", { c: PNK, on: 1 }, 1, 1, .72, { s: 1, h: 1 }), T("teddy", "الدبدوب", { c: 0xc98a4e, c2: 0xf4d0a0 }, 1, 1, .9), T("backpack", "الشنطة", { c: RED, c2: YEL }, 1, 1, 1.2), T("chest", "الصندوق", { k: 0, c: 0xb8683a }, 1, 1, .78), T("vase", "المزهرية", { c: TEAL, fc: PNK }, 1, 1, .85, { s: 1 }), T("fanoos", "الفانوس", { c: YEL, on: 1 }, 1, 1, 1, { s: 1 }), T("football", "الكورة", { c: 0x2b3350 }, 1, 1, 1.15, { s: 1 }), T("gift", "الهدية", { c: PNK, c2: YEL }, 1, 1, 1, { s: 1 }), T("boxes", "الكراتين", { c: 0xd8a468, n: 2 }, 2, 1, 1.15, { s: 2 }), T("sofa", "الكنبة", { c: GRN, c2: CRM }, 2, 1, .82, { f: "w" }), T("fan", "المروحة", { c: BLU }, 1, 1, .74)] },
  { id: "toys", name: "غرفة الألعاب", door: 3, win: 4.9, rug: [0, 3, 2, 2, 1], things: [
    T("@tent", "الخيمة", { c: ORG, c2: 0xfff0d0 }, 2, 2, 1, { f: "w", s: 1 }), T("slide", "الزحليقة", { c: RED, c2: BLU }, 2, 1, .82, { f: "w" }), T("sail", "المركب", { c: TEAL, c2: 0xffffff }, 1, 1, .47, { s: 2, h: 1 }), T("train", "القطار", { c: GRN }, 2, 1, 1.08), T("rocket", "الصاروخ", { c: 0xf4f0f0 }, 1, 1, .8, { s: 1, h: 1 }), T("blocks", "المكعبات", { c: RED }, 1, 1, .92), T("rings", "الحلقات", { c: BLU }, 1, 1, .98, { s: 1 }), T("drum", "الطبل", { c: PUR, c2: YEL }, 1, 1, 1.08, { s: 1 }), T("beachball", "الكورة الكبيرة", { c: PNK, c2: BLU }, 1, 1, 1.15, { s: 1 }), T("car", "السيارة", { c: YEL }, 2, 1, .86), T("teddy", "الدبدوب", { c: 0x8a5a3a, c2: 0xe8c090 }, 1, 1, .9), T("chest", "الصندوق", { k: 0, c: TEAL }, 1, 1, .78), T("abacus", "العدّاد", { c: ORG }, 1, 1, .92), T("bike", "الدراجة", { c: RED }, 2, 1, 1.08)] },
  { id: "yard", name: "الحوش", door: 5, win: -1, rug: [1, 3, 2, 2], things: [
    T("bench", "الكرسي الطويل", { c: WOOD }, 2, 1, 1.05, { f: "w" }), T("fountain", "النافورة", { c: 0xd8d0c8 }, 2, 2, .88, { s: 1 }), T("bike", "الدراجة", { c: BLU }, 2, 1, 1.08), T("mower", "الحشّاشة", { c: RED }, 1, 1, .72), T("can", "الرشّاش", { c: GRN }, 1, 1, .85), T("bucket", "السطل", { c: YEL }, 1, 1, 1.12, { s: 1 }), T("cooler", "الثلاجة الصغيرة", { c: BLU }, 1, 1, 1), T("pumpkin", "القرعة", { c: ORG }, 1, 1, 1.35, { s: 1 }), T("deckchair", "كرسي البحر", { c: PNK, c2: CRM }, 1, 1, .73), T("barrel", "البرميل", { c: 0x9a6a3a }, 1, 1, 1, { s: 1 }), T("flowers", "الورد", { c: PNK }, 2, 1, 1.06, { f: "w", s: 2 }), T("birdhouse", "بيت العصافير", { c: RED, c2: YEL }, 1, 1, .64, { h: 1 }), T("football", "الكورة", { c: 0x2b3350 }, 1, 1, 1.15, { s: 1 }), T("table", "الطاولة", { c: 0xf4f0e8 }, 1, 1, .6, { s: 1 })] },
  { id: "camp", name: "المخيم", door: 1, win: -1, rug: [3, 2, 3, 2], things: [
    T("@tent", "الخيمة", { c: 0x2f8fa8, c2: CRM }, 2, 2, 1, { f: "w", s: 1 }), T("jeep", "الجيب", { c: 0xe0b060 }, 2, 1, .84, { f: "w" }), T("fire", "النار", { n: 3 }, 1, 1, .85, { s: 1 }), T("telescope", "التلسكوب", { c: RED }, 1, 1, .85), T("cooler", "الثلاجة الصغيرة", { c: ORG }, 1, 1, 1), T("logs", "الحطب", { n: 3 }, 1, 1, .92, { s: 2 }), T("signpost", "اللوحة", { c: WOOD, n: 1 }, 1, 1, .78, { h: 1 }), T("cushion", "المخدة الحمرا", { c: RED, c2: YEL }, 1, 1, 1, { s: 2 }), T("cushion", "المخدة الزرقا", { c: BLU, c2: CRM }, 1, 1, 1, { s: 2 }), T("dallah", "الدلة", { c: 0xf0b82e }, 1, 1, .72), T("fanoos", "الفانوس", { c: GRN, on: 1 }, 1, 1, 1, { s: 1 }), T("backpack", "الشنطة", { c: PUR, c2: YEL }, 1, 1, 1.2), T("barrel", "البرميل", { c: 0x4a90c0 }, 1, 1, 1, { s: 1 }), T("cactus", "الصبّارة", { n: 2, c: GRN }, 1, 1, .85, { s: 1 })] },
];
export const wide = (t, r) => r % 2 ? t.d : t.w, deep = (t, r) => r % 2 ? t.w : t.d;
export const mid = (t, x, z, r) => [x + wide(t, r) / 2 - GW / 2, z + deep(t, r) / 2 - GD / 2];              // the middle of a piece on the floor, in the room's own measure
const hits = (a, ax, az, ar, b, bx, bz, br) => ax < bx + wide(b, br) && bx < ax + wide(a, ar) && az < bz + deep(b, br) && bz < az + deep(a, ar);
// L = the pieces [{ t, x, z, r, up }]; may piece i lie there? the square before the door stays free
export function free(L, R, i, x, z, r) {
  const t = L[i].t; if (x < 0 || z < 0 || x + wide(t, r) > GW || z + deep(t, r) > GD) return false; if (z === 0 && x <= R.door && R.door < x + wide(t, r)) return false;
  for (let j = 0; j < L.length; j++) if (j !== i && !L[j].up && L[j].x >= 0 && hits(t, x, z, r, L[j].t, L[j].x, L[j].z, L[j].r)) return false; return true;
}
// the free place whose middle is nearest to (cx, cz)
export function near(L, R, i, cx, cz, r, most = 99) {
  let best = null, bd = most; const t = L[i].t; for (let z = 0; z <= GD - deep(t, r); z++) for (let x = 0; x <= GW - wide(t, r); x++) { const [mx, mz] = mid(t, x, z, r), d = Math.hypot(mx - cx, mz - cz); if (d < bd && free(L, R, i, x, z, r)) { bd = d; best = [x, z]; } } return best;
}
const any = a => a[Math.floor(Math.random() * a.length)], mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// which pieces: n of them, at least two big ones, never two that share a name; the order = from large to small
export function choose(R, n) { const big = mix(R.things.map((t, i) => i).filter(i => R.things[i].w > 1)), few = mix(R.things.map((t, i) => i).filter(i => R.things[i].w < 2)), k = Math.min(big.length, n > 8 ? 3 : 2), a = big.slice(0, k); return a.concat(few.slice(0, n - k)).sort((a, b) => R.things[b].w * R.things[b].d - R.things[a].w * R.things[a].d); }
// a tidy room: the big ones along the walls looking into the room, the rest where nothing hides it
// hs = how high every thing of the room is: a low one never stands right behind a high one
export function tidy(R, ids, hs) {
  for (let go = 0; go < 400; go++) {
    const L = ids.map(i => ({ i, t: R.things[i], x: -1, z: -1, r: 0, up: 0 })); let ok = true;
    for (let i = 0; i < L.length && ok; i++) {
      const t = L[i].t, C = []; for (const r of t.s === 1 ? [0] : t.s === 2 ? [0, 1] : [0, 1, 3]) for (let z = 0; z <= GD - deep(t, r); z++) for (let x = 0; x <= GW - wide(t, r); x++) {
        if (!free(L, R, i, x, z, r)) continue; const b = z === 0, l = x === 0, e = x + wide(t, r) === GW; if (t.f === "w" && !(r === 0 && b || r === 1 && l || r === 3 && e || t.s === 2 && (b || l || e))) continue; if (t.f !== "w" && (r === 1 && x > 3 || r === 3 && x < 3)) continue; if (z === GD - 1 && Math.random() < .5) continue;
        let bad = false; for (let j = 0; j < i; j++) { const o = L[j], over = x < o.x + wide(o.t, o.r) && o.x < x + wide(t, r); if (!over) continue; const H = q => hs ? hs[R.things.indexOf(q)] : q.h ? 1.6 : 1, hide = (f, b) => H(f) > .55 && H(b) < H(f) + .3; if (go < 260 && (z + deep(t, r) === o.z && hide(o.t, t) || o.z + deep(o.t, o.r) === z && hide(t, o.t))) bad = true; } if (!bad) C.push([x, z, r]);
      }
      if (!C.length) ok = false; else [L[i].x, L[i].z, L[i].r] = any(C);
    }
    if (ok) return L.map(o => [o.i, o.x, o.z, o.r]);
  }
  return null;
}
// the same pieces, everything somewhere else and turned round
export function mess(R, goal) {
  for (let go = 0; go < 300; go++) {
    const L = goal.map(([i]) => ({ i, t: R.things[i], x: -1, z: -1, r: 0, up: 0 })); let ok = true;
    for (let i = 0; i < L.length && ok; i++) { const t = L[i].t, g = goal[i], [gx, gz] = mid(t, g[1], g[2], g[3]), C = []; for (const r of t.s === 1 ? [0] : t.s === 2 ? [0, 1] : [0, 1, 2, 3]) for (let z = 0; z <= GD - deep(t, r); z++) for (let x = 0; x <= GW - wide(t, r); x++) { const [mx, mz] = mid(t, x, z, r); if (Math.hypot(mx - gx, mz - gz) < 2.2 || !free(L, R, i, x, z, r)) continue; C.push([x, z, r]); } if (!C.length) ok = false; else [L[i].x, L[i].z, L[i].r] = any(C); }
    if (ok) return L;
  }
  return goal.map(([i, x, z, r]) => ({ i, t: R.things[i], x, z, r, up: 0 }));
}
export const same = (t, a, b) => t.s === 1 || (a - b) % (t.s === 2 ? 2 : 4) === 0;
// 2 = right, 1 = close by (or turned wrong), 0 = wrong
export function rate(o, g) { const [ax, az] = mid(o.t, o.x, o.z, o.r), [bx, bz] = mid(o.t, g[1], g[2], g[3]), d = Math.max(Math.abs(ax - bx), Math.abs(az - bz)); return d < .1 && same(o.t, o.r, g[3]) ? 2 : d < 1.1 ? 1 : 0; }
export const stars = k => k >= .8 ? 3 : k >= .55 ? 2 : k >= .3 ? 1 : 0;
