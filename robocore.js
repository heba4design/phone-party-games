// «الروبوت العطلان»: what the TV and the phones both know about the rooms: furniture, names, tasks, faults, and how one gets past things.
// Everything in metres, the middle of a room is 0,0, x to the right, z towards the people on the sofa. A turn is a quarter: 0 looks at them, 1 to the right, 2 away, 3 to the left.
export const HALF = 4.5, R = .36, REACH = 1.02, NEAR = .5, N = 30, CELL = .3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// n: name, w × d: the place it takes, r: round, h: how high things can stand on it, s: what it sounds like, put: "حطّه …", act: something to be done there
const K = (n, w, d, s, o) => Object.assign({ n, w, d, s }, o || {});
export const KIND = {
  fridge: K("الثلاجة", 1, .85, "metal", { put: "داخل الثلاجة", act: "سكّر باب الثلاجة" }), counter: K("المجلى", 2.6, .8, "wood", { h: .93, put: "على المجلى", act: "سكّر الحنفية" }), stove: K("الفرن", .95, .8, "metal", { put: "على الفرن", act: "طفّ الفرن" }),
  bin: K("الزبالة", 0, 0, "metal", { r: .33, v: "ارم", put: "بالزبالة" }), table: K("الطاولة", 0, 0, "wood", { r: .82, h: .78, put: "على الطاولة" }), chair: K("الكرسي", .52, .52, "wood"), cooler: K("البرادة", .52, .52, "water", { act: "شغّل البرادة" }), trolley: K("العربة", 1.1, .6, "metal", { h: .8, put: "على العربة" }),
  plant: K("الزرعة", 0, 0, "leaf", { r: .34 }), crate: K("صندوق الخضار", .95, .7, "wood", { put: "بصندوق الخضار" }),
  tv: K("التلفزيون", 2.2, .5, "glass", { act: "شغّل التلفزيون" }), sofa: K("الكنبة", 2.5, .95, "soft", { put: "على الكنبة" }), coffee: K("الطاولة", 1.35, .8, "wood", { h: .44, put: "على الطاولة" }), arm: K("الكرسي الكبير", .98, .95, "soft", { put: "على الكرسي" }), lamp: K("الأباجورة", 0, 0, "metal", { r: .27, act: "شغّل الأباجورة" }),
  books: K("رف الكتب", 1.8, .45, "wood", { put: "على رف الكتب" }), fish: K("حوض السمك", 1.3, .5, "glass"), console: K("الكونسول", 1.5, .45, "wood", { h: .82, put: "على الكونسول" }), shoes: K("رف الجزم", 1.3, .42, "wood", { h: .5, put: "على رف الجزم" }),
  bed: K("السرير", 2.1, 2.4, "soft", { put: "على السرير" }), night: K("الكومدينا", .56, .5, "wood", { h: .58 }), wardrobe: K("الدولاب", 1.9, .7, "wood", { put: "داخل الدولاب", act: "سكّر الدولاب" }), dresser: K("التسريحة", 1.4, .5, "glass", { h: .8, put: "على التسريحة" }), basket: K("سلة الغسيل", 0, 0, "soft", { r: .36, put: "بسلة الغسيل" }),
  pouf: K("البف", 0, 0, "soft", { r: .46, h: .42 }), desk: K("المكتب", 1.5, .68, "wood", { h: .78, put: "على المكتب" }), chest: K("الصندوق", 1.4, .62, "wood", { put: "داخل الصندوق", act: "سكّر الصندوق" }), hanger: K("الشماعة", 0, 0, "wood", { r: .3 }),
  washer: K("الغسالة", .86, .8, "metal", { put: "داخل الغسالة", act: "شغّل الغسالة" }), dryer: K("النشافة", .86, .8, "metal", { act: "طفّ النشافة" }), sink: K("المغسلة", 1.3, .6, "stone", { act: "سكّر حنفية المغسلة" }), tub: K("البانيو", 2.2, 1, "water", { put: "داخل البانيو" }), rack: K("المنشر", 1.9, .6, "metal", { put: "على المنشر" }),
  iron: K("طاولة الكوي", 1.6, .5, "metal", { h: .86, put: "على طاولة الكوي", act: "طفّ المكواة" }), shelf: K("الرف", 1.4, .45, "wood", { h: .72, put: "على الرف" }), heater: K("سخان الموية", 0, 0, "metal", { r: .36, act: "شغّل سخان الموية" }), soap: K("كرتون الصابون", 1, .62, "box", { h: .5 }),
  bunk: K("السرير", 1.25, 2.3, "wood", { put: "على السرير" }), toybox: K("صندوق الألعاب", 1.25, .66, "wood", { put: "بصندوق الألعاب" }), tent: K("الخيمة", 0, 0, "soft", { r: .98, put: "داخل الخيمة" }), train: K("طاولة القطار", 1.9, 1.1, "wood", { act: "شغّل القطار" }), slide: K("الزحليقة", .86, 2, "metal"), pit: K("حوض الكور", 0, 0, "soft", { r: 1, put: "بحوض الكور" }),
  seat: K("الجلسة", 4.4, .85, "soft", { put: "على الجلسة" }), seat2: K("الجلسة", 3.3, .85, "soft", { put: "على الجلسة", as: "seat" }), wjar: K("الوجار", 1.9, .72, "stone", { h: .62, put: "على الوجار", act: "ولّع الوجار" }), low: K("الطاولة", 1.7, 1, "wood", { h: .4, put: "على الطاولة" }), burner: K("المبخرة", 0, 0, "wood", { r: .28, act: "ولّع المبخرة" }), lantern: K("الفانوس", 0, 0, "glass", { r: .3, act: "شغّل الفانوس" }), jar: K("الزير", 0, 0, "stone", { r: .42 }),
  car: K("السيارة", 1.95, 3.6, "metal", { put: "داخل السيارة", act: "سكّر باب السيارة" }), bench: K("طاولة العدة", 2.4, .8, "wood", { h: .94, put: "على طاولة العدة" }), rackm: K("الرف", 1.8, .5, "metal", { h: .72, put: "على الرف" }), tires: K("الكفرات", 0, 0, "rubber", { r: .52 }), barrel: K("البرميل", 0, 0, "metal", { r: .4, put: "داخل البرميل" }), bike: K("السيكل", 1.7, .46, "metal"),
  tools: K("صندوق العدة", .92, .56, "metal", { h: .8, act: "سكّر صندوق العدة" }), boxes: K("الكراتين", 1.25, .95, "box"), gen: K("المولّد", .95, .7, "metal", { act: "شغّل المولّد" }),
  tall: K("رف الكتب", 2.5, .5, "wood", { put: "على رف الكتب", as: "books" }), mid: K("رف الكتب", 2.2, .5, "wood", { h: 1.02, put: "على رف الكتب", as: "books" }), globe: K("الكرة الأرضية", 0, 0, "wood", { r: .44, act: "لفّ الكرة الأرضية" }), ladder: K("السلم", .62, .7, "wood"), ret: K("صندوق الإعارة", .9, .62, "wood", { put: "بصندوق الإعارة" }),
  tank: K("خزان الموية", 0, 0, "water", { r: .95, act: "سكّر خزان الموية" }), ac: K("المكيّف", .98, .56, "metal", { act: "شغّل المكيّف" }), dish: K("الدش", 0, 0, "metal", { r: .5, act: "لفّ الدش" }), line: K("حبل الغسيل", 2.7, .3, "soft", { put: "على حبل الغسيل" }), bbq: K("الشواية", .95, .55, "metal", { h: .86, put: "على الشواية", act: "طفّ الشواية" }), shade: K("المظلة", 0, 0, "soft", { r: .3 }),
  pool: K("المسبح", 2.9, 1.9, "water", { put: "بالمسبح", v: "ارم" }), palm: K("النخلة", 0, 0, "wood", { r: .36 }), swing: K("المرجيحة", 2.1, 1, "metal", { put: "على المرجيحة", act: "هزّ المرجيحة" }), barrow: K("العربية", 1.4, .72, "metal", { put: "بالعربية" }), hedge: K("الشجيرات", 2.1, .6, "leaf"),
};
// what a bump says, and the colours of what flies off
export const SOUND = { metal: ["دنق!", ["#dfe8f2", "#9fb2c8", "#ffffff"]], wood: ["طق!", ["#c98548", "#8a4f2a", "#ffd98a"]], soft: ["بوف!", ["#ffffff", "#ffe3ef", "#fff4e4"]], glass: ["دِنق!", ["#bff2ff", "#ffffff", "#7fd8ff"]], water: ["ترش!", ["#5fd0ff", "#bff2ff", "#ffffff"]], leaf: ["خش!", ["#57c95f", "#2f8f45", "#a6e67a"]], stone: ["طاخ!", ["#c9b8a8", "#8f8078", "#ffffff"]], rubber: ["بوينق!", ["#4a4458", "#8a84a0", "#ffffff"]], box: ["طب!", ["#d9a765", "#b9824a", "#fff0cc"]], wall: ["طاخ!", ["#fff0cc", "#e8c896", "#ffffff"]] };

// things to carry: name, f = feminine
export const THING = { cup: ["كوب"], plate: ["صحن"], pot: ["قدر"], pillow: ["مخدة", 1], book: ["كتاب"], vase: ["مزهرية", 1], bag: ["شنطة", 1], shoe: ["جزمة", 1], towel: ["منشفة", 1], bucket: ["سطل"], sock: ["شرّاب"], ball: ["كورة", 1], cube: ["مكعب"], toycar: ["سيارة لعبة", 1], finjan: ["فنجان"], dallah: ["دلّة", 1], can: ["علبة صبغ", 1], helmet: ["خوذة", 1], bulb: ["لمبة", 1], flower: ["وردة", 1], brolly: ["شمسية", 1], pen: ["قلم"] };
export const COLOR = { r: ["#ff4b4b", "أحمر", "حمرا"], b: ["#2f9bff", "أزرق", "زرقا"], y: ["#ffcb2e", "أصفر", "صفرا"], g: ["#43c95c", "أخضر", "خضرا"], p: ["#a55cf2", "بنفسجي", "بنفسجية"] };
const the = s => "ال" + s;
export const thing = (k, c) => { const t = THING[k], w = t[0].split(" "), q = COLOR[c]; return w.length > 1 && k === "can" ? "علبة الصبغ " + the(q[2]) : w.length > 1 ? "السيارة اللعبة " + the(q[2]) : the(t[0]) + " " + the(q[t[1] ? 2 : 1]); };
export const thingPlain = (k, c) => { const t = THING[k], q = COLOR[c]; return t[0] + " " + q[t[1] ? 2 : 1]; };

// a fault: its name and what it means for the players
export const FAULT = {
  dark: ["الكهرباء مقطوعة", "الروبوت ما يشوف قدامه شي"], limp: ["رجله تعرج", "يميل على جنب وهو يمشي"], loose: ["إيده رخوة", "أي خبطة تطيّح اللي معه"], fuzz: ["عيونه تشوّش", "الخريطة تروح وتجي"], cross: ["أسلاكه مقلوبة", "يمين يصير يسار، وفوق يصير تحت"],
  deaf: ["سمعه يقطّع", "حروف المهمة ناقصة"], oil: ["زيت تحت رجوله", "يتزحلق وما يوقف بسرعة"], loud: ["خطوته عالية", "المكنسة تسمعه إذا ركض، امشوا بشويش"], brake: ["الفرامل خربانة", "ما يوقف أبد، بس يلفّ"], all: ["كل شي خربان", "مع كل ماس كهربائي يخرب شي جديد"],
};
export const MIX = ["limp", "loose", "fuzz", "cross", "deaf", "oil", "loud"];

// ten rooms: name, fault, things that lie around, furniture [kind, x, z, turn]
export const ROOMS = [
  { id: "kitchen", n: "المطبخ", f: "dark", it: ["cup", "plate", "pot"], F: [["fridge", -3.95, -4.05, 0], ["counter", -1.95, -4.08, 0], ["stove", .05, -4.08, 0], ["bin", 1.15, -4.08, 0], ["table", .9, .35, 0], ["chair", .9, 1.62, 2], ["chair", 2.18, .35, 3], ["cooler", 4.2, -2.5, 3], ["trolley", -4.15, .7, 1], ["crate", -3.95, 4.1, 2], ["plant", 4.05, 4.05, 0]] },
  { id: "living", n: "الصالة", f: "limp", it: ["pillow", "book", "vase"], F: [["tv", 0, -4.2, 0], ["sofa", .1, 1.75, 2], ["coffee", .1, -.55, 0], ["arm", -3.05, -.7, 1], ["lamp", -4.1, -4.1, 0], ["books", -4.22, 2.5, 1], ["plant", 4.05, -4.05, 0], ["fish", 4.2, -1.9, 3], ["console", 4.24, 1.5, 3], ["shoes", 2.6, 4.25, 2]] },
  { id: "bed", n: "غرفة النوم", f: "loose", it: ["bag", "shoe", "pillow"], F: [["bed", -.55, -3.25, 0], ["night", -2.1, -4.2, 0], ["night", 1, -4.2, 0], ["wardrobe", 3.45, -4.12, 0], ["dresser", -4.22, -1.1, 1], ["basket", -4.05, 1.4, 0], ["pouf", 1.7, .7, 0], ["desk", 4.12, 1.8, 3], ["hanger", -4.1, 4.05, 0], ["chest", -.6, 4.15, 2]] },
  { id: "wash", n: "غرفة الغسيل", f: "fuzz", it: ["towel", "sock", "bucket"], F: [["washer", -4.05, -4.08, 0], ["dryer", -3.05, -4.08, 0], ["sink", -.6, -4.18, 0], ["tub", 3.2, -3.98, 0], ["rack", -.7, .35, 0], ["iron", -3.55, 1.85, 1], ["shelf", 4.24, .3, 3], ["basket", 2.3, 1.9, 0], ["heater", -4.1, 4.1, 0], ["soap", 3.9, 4.15, 2]] },
  { id: "kids", n: "غرفة الأطفال", f: "cross", it: ["ball", "cube", "toycar"], F: [["bunk", -3.85, -3.3, 0], ["toybox", -1.3, -4.14, 0], ["desk", 1.15, -4.12, 0], ["tent", 3.45, -3.45, 0], ["train", .15, -.1, 0], ["slide", 4.02, 1.3, 0], ["pit", -3.3, 2.1, 0], ["shoes", 1, 4.25, 2]] },
  { id: "majlis", n: "المجلس", f: "deaf", it: ["finjan", "dallah", "pillow"], F: [["wjar", -3.5, -4.1, 0], ["seat", 1.6, -4.05, 0], ["seat2", 4.05, -.8, 3], ["low", -.2, -.9, 0], ["jar", -4.02, -1.5, 0], ["burner", -1.9, 2, 0], ["seat2", -4.05, 2.1, 1], ["lantern", 4.1, 4.1, 0], ["chest", 1.2, 4.15, 2]] },
  { id: "garage", n: "الكراج", f: "oil", it: ["can", "helmet", "bucket"], F: [["car", -3.05, -2.55, 0], ["barrel", -1.35, -4.05, 0], ["bench", 1.3, -4.08, 0], ["rackm", 4.24, -2.4, 3], ["tires", 3.95, .7, 0], ["bike", .7, .35, 0], ["tools", 1.35, -1.7, 0], ["boxes", -3.8, 3.95, 2], ["gen", 3.95, 4.1, 2]] },
  { id: "library", n: "المكتبة", f: "loud", it: ["book", "pen", "bulb"], F: [["tall", -3.2, -4.22, 0], ["tall", 0, -4.22, 0], ["globe", 3.95, -3.95, 0], ["mid", -2.6, -1.7, 0], ["mid", 1.4, -1.7, 0], ["desk", -1, 1.4, 2], ["chair", -1, .55, 0], ["arm", 3.95, .6, 3], ["ladder", -4.15, 1.2, 1], ["lamp", 4.1, 2, 0], ["ret", 2, 4.15, 2], ["plant", -4.05, 4.05, 0]] },
  { id: "roof", n: "السطح", f: "brake", it: ["towel", "bucket", "ball"], F: [["tank", -3.4, -3.4, 0], ["ac", -.9, -4.18, 0], ["ac", .45, -4.18, 0], ["dish", 3.9, -3.9, 0], ["line", .2, -.9, 0], ["seat2", -4.05, 1.4, 1], ["bbq", 4.18, .9, 3], ["shade", 1.4, 2.1, 0], ["plant", 4.05, 4.05, 0], ["crate", -1.2, 4.1, 2]] },
  { id: "yard", n: "الحوش", f: "all", it: ["brolly", "flower", "ball"], F: [["pool", -2.7, -3.2, 0], ["swing", 1.7, -3.85, 0], ["palm", 4, -3.95, 0], ["table", .9, .3, 0], ["bbq", 4.18, -.9, 3], ["barrow", -3.75, .9, 1], ["bin", 4.08, 1.9, 0], ["hedge", -2.4, 4.15, 2], ["chair", 2.15, .3, 3], ["plant", 1.6, 4.05, 0]] },
];

// ---------------------------------------------------------------- a room as something one bumps into
export function world(i, mir) {
  const q = ROOMS[i], F = q.F.map(([k, x, z, t], j) => { const s = KIND[k], o = t % 2; return { j, k, as: s.as || k, x: mir ? -x : x, z, t: mir && o ? 4 - t : t, w: s.r ? s.r * 2 : o ? s.d : s.w, d: s.r ? s.r * 2 : o ? s.w : s.d, r: s.r || 0, h: s.h || 0, s: s.s, n: s.n }; });
  const w = { i, id: q.id, mir: !!mir, F, ok: new Uint8Array(N * N) }; for (let j = 0; j < N; j++) for (let a = 0; a < N; a++) w.ok[j * N + a] = fits(w, mid(a), mid(j), R + .045) ? 1 : 0; return w;
}
export const mid = i => -HALF + (i + .5) * CELL;
const idx = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
// how far a point is from the edge of a piece of furniture (less than 0: inside), and the way out
export function gap(f, x, z) {
  const dx = x - f.x, dz = z - f.z; if (f.r) { const l = Math.hypot(dx, dz) || 1e-6; return [l - f.r, dx / l, dz / l]; } const a = Math.abs(dx) - f.w / 2, b = Math.abs(dz) - f.d / 2, sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1;
  if (a > 0 && b > 0) { const l = Math.hypot(a, b); return [l, sx * a / l, sz * b / l]; } return a > b ? [a, sx, 0] : [b, 0, sz];
}
export function fits(w, x, z, r) { const e = HALF - r; if (Math.abs(x) > e || Math.abs(z) > e) return false; for (const f of w.F) if (gap(f, x, z)[0] < r) return false; return true; }
// moves p = {x, z} by dx, dz and out of everything again. What was touched: [{f: piece or null for a wall, nx, nz}]
export function slide(w, p, dx, dz, r) {
  const hit = [], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)), e = HALF - r, note = (f, nx, nz) => { if (!hit.some(h => h.f === f && h.nx * nx + h.nz * nz > .7)) hit.push({ f, nx, nz }); };
  for (let k = 0; k < n; k++) { p.x += dx / n; p.z += dz / n; for (let q = 0; q < 2; q++) for (const f of w.F) { const [g, nx, nz] = gap(f, p.x, p.z); if (g < r) { p.x += nx * (r - g); p.z += nz * (r - g); note(f, nx, nz); } } if (p.x > e) { p.x = e; note(null, -1, 0); } if (p.x < -e) { p.x = -e; note(null, 1, 0); } if (p.z > e) { p.z = e; note(null, 0, -1); } if (p.z < -e) { p.z = -e; note(null, 0, 1); } } return hit;
}

// ---------------------------------------------------------------- ways through a room: how far every place is from one point
export const cellOf = (w, x, z) => { const a = idx(x), b = idx(z); if (w.ok[b * N + a]) return b * N + a; let best = -1, d = 1e9; for (let i = 0; i < N * N; i++) if (w.ok[i]) { const e = Math.hypot(mid(i % N) - x, mid(i / N | 0) - z); if (e < d) { d = e; best = i; } } return best; };
export function field(w, x, z) {
  const D = new Float32Array(N * N).fill(1e6), s = cellOf(w, x, z); if (s < 0) return D; D[s] = 0; const ok = w.ok; let on = true, k = 0;
  while (on && k++ < 14) { on = false; for (let s4 = 0; s4 < 4; s4++) { const fx = s4 & 1, fz = s4 & 2; for (let jj = 0; jj < N; jj++) { const j = fz ? N - 1 - jj : jj; for (let ii = 0; ii < N; ii++) { const i = fx ? N - 1 - ii : ii, c = j * N + i; if (!ok[c]) continue; let v = D[c]; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const x1 = i + a, z1 = j + b; if (x1 < 0 || z1 < 0 || x1 >= N || z1 >= N) continue; const o = z1 * N + x1; if (!ok[o] || a && b && (!ok[j * N + x1] || !ok[z1 * N + i])) continue; const q = D[o] + (a && b ? 1.4142 : 1); if (q < v - 1e-3) v = q; } if (v < D[c]) { D[c] = v; on = true; } } } } } return D;
}
export const away = (w, D, x, z) => { const c = cellOf(w, x, z); return c < 0 ? 1e6 : D[c] * CELL; };
// the next place on the way down a field, a few steps ahead
export function next(w, D, x, z, ahead = 2) {
  let c = cellOf(w, x, z); if (c < 0) return null; for (let k = 0; k < ahead; k++) { const i = c % N, j = c / N | 0; let best = c; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x1 = i + a, z1 = j + b; if (x1 < 0 || z1 < 0 || x1 >= N || z1 >= N) continue; const o = z1 * N + x1; if (!w.ok[o] || a && b && (!w.ok[j * N + x1] || !w.ok[z1 * N + i])) continue; if (D[o] < D[best]) best = o; } if (best === c) break; c = best; } return { x: mid(c % N), z: mid(c / N | 0), left: D[c] * CELL };
}

// ---------------------------------------------------------------- one stage: where everything lies and what has to be done
const TOP = (f, rnd) => { const k = f.r ? 0 : (rnd() < .5 ? -1 : 1) * .28, o = f.t % 2; return { x: f.x + (o ? 0 : k * f.w), z: f.z + (o ? k * f.d : 0), y: f.h }; };
export function make(i, q = {}) {
  const rnd = q.rnd || Math.random, pick = a => a[Math.floor(rnd() * a.length)], mix = a => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }, room = ROOMS[i];
  for (let tries = 0; ; tries++) {
    const w = world(i, q.mir === undefined ? rnd() < .5 : q.mir), nj = q.jobs || 3, kinds = mix(room.it).slice(0, q.items > 5 ? 3 : 2), start = mix(Array.from({ length: N * N }, (_, c) => c).filter(c => w.ok[c] && fits(w, mid(c % N), mid(c / N | 0), .7) && Math.abs(mid(c % N)) < 3))[0]; if (start === undefined) continue;
    const S = { x: mid(start % N), z: mid(start / N | 0), a: 0 }, D = field(w, S.x, S.z), far = (x, z) => away(w, D, x, z);
    // places: on the floor with some room around, or on a low piece of furniture that can be reached
    const spots = [], add = (s, min) => { if (spots.some(o => Math.hypot(o.x - s.x, o.z - s.z) < min)) return false; spots.push(s); return true; }, want = q.items || 5, reach = (x, z) => { for (let c = 0; c < N * N; c++) if (w.ok[c] && D[c] < 1e5 && Math.hypot(mid(c % N) - x, mid(c / N | 0) - z) < REACH - .16) return true; return false; };
    for (const f of mix(w.F.filter(f => f.h))) { if (spots.length >= Math.min(3, want >> 1)) break; const s = TOP(f, rnd); if (reach(s.x, s.z) && Math.hypot(s.x - S.x, s.z - S.z) > 1.7) { s.f = f.as; add(s, 1.5); } }
    for (const c of mix(Array.from({ length: N * N }, (_, c) => c))) { if (spots.length >= want) break; const x = mid(c % N), z = mid(c / N | 0); if (w.ok[c] && D[c] < 1e5 && fits(w, x, z, .5) && far(x, z) > 2) add({ x, z, y: 0 }, tries > 20 ? 1.2 : 1.55); } if (spots.length < want) continue;
    const names = [], cols = Object.keys(COLOR); for (const k of kinds) for (const c of mix(cols).slice(0, 2)) names.push([k, c]); while (names.length < want) { const k = pick(kinds), c = pick(cols); if (!names.some(n => n[0] === k && n[1] === c)) names.push([k, c]); } const places = mix(spots), items = mix(names).slice(0, want).map(([k, c], n) => ({ n, k, c, x: places[n].x, z: places[n].z, y: places[n].y, f: places[n].f || "" }));
    // targets that can be reached and are not where the thing already lies
    const by = f => { for (let c = 0; c < N * N; c++) if (w.ok[c] && D[c] < 1e5 && gap(f, mid(c % N), mid(c / N | 0))[0] < R + NEAR - .16) return true; return false; }, put = mix([...new Set(w.F.filter(f => KIND[f.k].put && by(f)).map(f => f.as))]), act = mix([...new Set(w.F.filter(f => KIND[f.k].act && by(f)).map(f => f.as))]);
    const jobs = [], used = new Set(), seen = new Set(), get = () => { for (const it of mix(items)) { if (used.has(it.n) || !items.some(o => o !== it && o.k === it.k)) continue; const f = put.find(p => !seen.has(p) && p !== it.f && w.F.filter(o => o.as === p).every(o => gap(o, it.x, it.z)[0] > 1.5)); if (!f) continue; used.add(it.n); seen.add(f); jobs.push({ t: "get", n: it.n, f }); return true; } return false; }; let good = true;
    for (let k = 0; k < nj && good; k++) if (k === 1 && nj > 2 && act.length) { const f = act.find(a => !seen.has(a)); if (f) { seen.add(f); jobs.push({ t: "do", f }); } else good = get(); } else good = get(); if (!good) { if (tries < 200) continue; }
    // the vacuum cleaner sleeps as far away as it can
    let dock = null, dd = -1; for (const c of mix(Array.from({ length: N * N }, (_, c) => c))) if (w.ok[c] && D[c] < 1e5 && D[c] > dd + 2) { dd = D[c]; dock = { x: mid(c % N), z: mid(c / N | 0) }; } return { i, w, mir: w.mir, start: S, dock, items, jobs, fault: room.f, tries };
  }
}
const kindOf = as => { for (const k in KIND) if (k === as) return KIND[k]; return null; };
// the words of a job: [what to do, where to]
export const words = (st, job) => { const q = kindOf(job.f); if (job.t === "do") return [q.act, ""]; const it = st.items[job.n], f = THING[it.k][1]; return ["جيب " + thing(it.k, it.c), "و" + (q.v || "حطّ") + (f ? "ها " : "ه ") + q.put]; };

// ---------------------------------------------------------------- who does what: [name, what one has, what one lacks]. Two players share, four split the body
export const ROLE = {
  eye: ["العيون", "تشوفون الغرفة كلها: قولوا وين يروح ووين الأغراض", "ما تعرفون المطلوب ولا مكان المكنسة"], ear: ["الأذن", "تجيكم المهمة ومؤشر المكنسة: قولوها بصوت عالي", "ما تشوفون الغرفة"], body: ["الجسم", "تحرّكون الروبوت وتمسكون", "ما عندكم أي معلومة، اسمعوا الباقين"],
  legs: ["الرجلين", "تمشّون الروبوت", "المسكة عند اليدين، اسمعوا الباقين"], hands: ["اليدين", "توجّهون يد الروبوت وتمسكون", "المشي عند الرجلين، اسمعوا الباقين"], eyeear: ["العيون والأذن", "عندكم الخريطة والمهمة ومؤشر المكنسة", "الروبوت يحرّكه الجوال الثاني"], all: ["كل شي", "الباقين انقطعوا، كمّلوا لين يرجعون", ""],
};
export const roleOf = r => r.length > 3 ? "all" : r.length === 2 ? r.includes("eye") ? "eyeear" : "body" : r[0];
export const deal = n => n < 2 ? [["eye", "ear", "legs", "hands"]] : n === 2 ? [["eye", "ear"], ["legs", "hands"]] : n === 3 ? [["eye"], ["ear"], ["legs", "hands"]] : [["eye"], ["ear"], ["legs"], ["hands"]];
// line pictures, 48 × 48: a map, headphones, a joystick, a boot, a claw, a spark
export const ICON = {
  eye: '<path d="M6 13l11-5 14 5 11-5v27l-11 5-14-5-11 5zM17 8v27M31 13v27"/>', ear: '<path d="M9 29v-5a15 15 0 0 1 30 0v5"/><rect x="5" y="27" width="10" height="14" rx="4"/><rect x="33" y="27" width="10" height="14" rx="4"/>', body: '<circle cx="24" cy="12" r="7"/><path d="M24 19v12M8 31h32v10H8z"/>',
  legs: '<path d="M15 6h14v19l9 4q6 3 6 8v5H15zM15 35h28M15 13h14"/>', hands: '<path d="M24 45V32M24 32C9 30 7 15 15 5l6 5c-5 7-3 13 3 14 6-1 8-7 3-14l6-5c8 10 6 25-9 27z"/>', bolt: '<path d="M28 4L9 27h13l-4 17 21-25H25z"/>',
};
export const icons = r => { const k = roleOf(r); return k === "eyeear" ? ["eye", "ear"] : k === "all" ? ["eye", "ear", "body"] : [k]; };
