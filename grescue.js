// رسمتكم تنقذهم: a journey of 5, 8 or 12 stops. At every stop the phones draw, then the drawing becomes a real thing and its shape decides what happens.
// Two kinds of stops take turns: everybody draws for their own character (rescueown.js: wheels, a boat, a parachute …) and all draw one thing together (rescueteam.js: a bridge, a roof, a ship …).
// Here is what both need: the lines on the screen, the pens, the computer's own little ones, the pictures for the end, and the way from stop to stop.
import { game, loadRapier } from "./pickkit.js?v=1798818600";
import { TROUBLES, OWN, PAIR, cut } from "./rescuecore.js?v=1798818600";
import { build } from "./rescueplaces.js?v=1798818600";
import { owner } from "./rescueown.js?v=1798818600";
import { together } from "./rescueteam.js?v=1798818600";
const MAX = 900, TEAM = Object.keys(TROUBLES), ALONE = Object.keys(OWN), ALL = [...TEAM, ...ALONE];
// how hard the stops are: 1 comes early, 3 late
const LEVEL = { gap: 1, rain: 1, wall: 1, sun: 1, bees: 2, slide: 2, fruit: 2, goat: 2, parts: 2, pool: 2, rock: 3, camel: 3, pillar: 3, wide: 3, cliff: 3, ark: 3, fire: 3, boat: 1, chute: 1, hat: 1, wing: 2, hook: 2, balloon: 2, wheel: 2, legs: 3 };
// what the drawing was, for the vote at the end
const WHAT = { wheel: "عجلة", legs: "رجول", boat: "قارب", chute: "مظلة", wing: "جناح", hook: "خطاف", hat: "قبعة", balloon: "بالون" };
export default async function () {
  let K = null, R = null; const rap = loadRapier().then(r => R = r, () => null); const X = await game({
    game: "rescue", title: "رسمتكم تنقذهم", people: "1–4 لاعبين", min: 1, max: 4, bots: false,
    steps: [["draw", "ارسموا الحل", "عجلة، قارب، جسر.."], ["watch", "رسمتكم تصير حقيقية", "وشكلها يقرر وش يصير"], ["tap", "انقذوا شخصياتكم", "وساعدوها بالجوال"]],
    opts: [{ k: "n", label: "المحطات", items: [[5, "خمس"], [8, "ثمان"], [12, "اثنعش"]] }, { k: "s", label: "وقت الرسم", items: [[42, "مريح"], [26, "سريع"]] }], defaults: { n: 8, s: 42 },
    make(p) { p.len = p.used = p.best = p.saves = 0; p.dn = false; p.art = []; }, menu, play, clean, message, podium: [0, 0, 2.6], left: p => { p.wk = null; }, changed: p => { if (p.wk && p.fig) { p.wk.f = p.fig; p.wk.s = p.wk.anim = ""; } },
    spot: (p, i, n) => { const on = K && K.phase !== "setup"; return on && p.wk ? null : { size: 1, at: [(i - (n - 1) / 2) * 1.25, 0, 2.4] }; },
  }), { S, G, THREE, Ease, Acts } = X, put = await X.things(); K = X.K; X.deck("rescue", ALL); let run = 0, mode = null, stars = 0, want = null, shots = [], lane = [];

  // ---------------------------------------------------------------- the drawn lines: an open box for every piece, round ends, a dark edge behind them, and eyes. A piece: { ax, ay, bx, by, t (thick), zz (place in depth), dd (how deep), c (colour), eye (size) }
  const face = (at, turn) => [new THREE.PlaneGeometry(1, 1), 0xffffff, at, turn], box = S.many([face([0, .5, 0], [-Math.PI / 2, 0, 0]), face([0, -.5, 0], [Math.PI / 2, 0, 0]), face([0, 0, .5], [0, 0, 0]), face([0, 0, -.5], [0, Math.PI, 0])], [[0, -90, 0]], { max: MAX, colors: Array(MAX).fill(0xffffff), ink: 0 }), cap = S.many([[G.cyl(.5, .5, 1, 14), 0xffffff, [0, 0, 0], [Math.PI / 2, 0, 0]]], [[0, -90, 0]], { max: MAX * 2, colors: Array(MAX * 2).fill(0xffffff), ink: 0 });
  const edge = S.flat(0x2b1206), two = g => [[g, 0xffffff, [0, 0, .5]], [g, 0xffffff, [0, 0, -.5]]], box2 = S.many(two(new THREE.PlaneGeometry(1, 1)), [[0, -90, 0]], { max: MAX, ink: 0, mat: edge, cast: false }), cap2 = S.many(two(new THREE.CircleGeometry(.5, 16)), [[0, -90, 0]], { max: MAX * 2, ink: 0, mat: edge, cast: false });
  const eye = S.many([[G.ball(.5, 16), 0xffffff, [0, 0, 0], null, [1, 1, .5]]], Array.from({ length: 64 }, () => [0, -90, 0]), { ink: .9, cast: false }), pupil = S.many([[G.ball(.26, 12), 0x1a0c04, [0, 0, 0], null, [1, 1, .5]], [G.ball(.08, 8), 0xffffff, [-.09, .1, .12]]], Array.from({ length: 64 }, () => [0, -90, 0]), { ink: 0, cast: false }), all = [box, cap, box2, cap2, eye, pupil]; for (const m of all) m.show(0);
  const red = S.C(0xff2a1a), tone = S.C(0xffffff), paints = new Map(), paint = c => { let q = paints.get(c); if (!q) { q = S.C(c); paints.set(c, q); } return q; }, hue = id => paint((K.players.get(id) || {}).color || old.get(id) || "#ff8a3a"), old = new Map();
  function lines(L) {
    const t = S.t, n = Math.min(MAX, L.length); let k = 0, e = 0, px = NaN, py = NaN, pz = NaN; for (let i = 0; i < n; i++) {
      const s = L[i], o = s.o, q = o ? o.k : 0, j = q > .6 && o.w ? Math.sin(t * 46 + s.ax * 9) * .022 * Math.min(1.4, q) : 0, dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), z = s.zz, d = s.dd, w = s.t + .085, f = d * .97; box.put(i, [(s.ax + s.bx) / 2, (s.ay + s.by) / 2 + j, z, [0, 0, a], [l, s.t, d]]); box2.put(i, [(s.ax + s.bx) / 2, (s.ay + s.by) / 2 + j, z, [0, 0, a], [l, w, f]]);
      tone.copy(typeof s.c === "object" ? s.c : paint(s.c)); if (o && q > .5) tone.lerp(red, clamp((q - .5) / .45, 0, 1) * clamp(1.15 - Math.abs((s.ax + s.bx) / 2 - o.at) / 1.7, 0, 1)); box.setColorAt(i, tone);
      const c1 = (x, y) => { cap.put(k, [x, y + j, z, 0, [s.t, s.t, d * .998]]); cap2.put(k, [x, y + j, z, 0, [w, w, f]]); cap.setColorAt(k++, tone); }; if (Math.abs(s.ax - px) + Math.abs(s.ay - py) > 1e-4 || z !== pz) c1(s.ax, s.ay); c1(s.bx, s.by); px = s.bx; py = s.by; pz = z;
      // two eyes that roll downwards
      if (s.eye && e < 62) { const r = s.eye, b = Math.sin(t * 1.1 + i) > .985 ? .12 : 1, x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2 + j; for (const u of [-1, 1]) { const ex = x + u * r * .86, lx = Math.sin(t * .9 + i) * .16; eye.put(e, [ex, y, z + d / 2 + .02, 0, [r * 1.7, r * 1.7 * b, r * 1.4]]); pupil.put(e++, [ex + lx * r, y - r * .26 * b, z + d / 2 + .02 + r * .32, 0, [r * 1.5, r * 1.5 * b, r]]); } }
    }
    box.show(n); box2.show(n); cap.show(k); cap2.show(k); eye.show(e); pupil.show(e); for (const m of all) m.instanceMatrix.needsUpdate = true; if (box.instanceColor) box.instanceColor.needsUpdate = cap.instanceColor.needsUpdate = true;
  }
  const bare = () => { for (const m of all) m.show(0); };

  // ---------------------------------------------------------------- pens, guests, pictures
  const pens = Array.from({ length: 4 }, () => { const g = X.grp({}); g.visible = false; return { g, m: null, c: "", x: 0, y: 0, tx: 0, ty: 0, t: -9 }; }), guests = [];
  function pen(i, color) { const q = pens[i]; if (q.c !== color) { q.c = color; if (q.m) S.drop(q.m); q.m = S.solid([[G.cone(.13, .3, 7), 0xffe0b0, [0, .15, 0], [Math.PI, 0, 0]], [G.cone(.05, .11, 7), 0x2b1206, [0, .05, 0], [Math.PI, 0, 0]], [G.cyl(.13, .13, 1.15, 7), [S.shade(color, .85), S.shade(color, 1.15)], [0, .87, 0]], [G.cyl(.135, .135, .12, 14), 0xc8d0e0, [0, 1.5, 0]], [G.cyl(.125, .125, .16, 14), 0xff8fc8, [0, 1.64, 0]]], { to: q.g }); } return q; }
  const spare = i => { while (guests.length <= i) { const f = S.figure({ look: Mochi.guest(), color: ["#9ad8ff", "#ffc4e0", "#cdbcff", "#b8efc0"][guests.length % 4] }); f.root.visible = false; guests.push(f); } return guests[i]; };
  // a picture of the scene right now, without the writing over it
  function take() { const q = want; want = null; S.draw(0); const s = S.renderer.domElement, c = document.createElement("canvas"), k = Math.max(640 / s.width, 360 / s.height), w = 640 / k, h = 360 / k; c.width = 640; c.height = 360; c.getContext("2d").drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 640, 360); shots = shots.filter(o => o.r !== q.r); shots.push({ r: q.r, id: q.id, c }); }
  let stop = 0; const T = {
    X, put, R: () => R, run: () => run, hue, lines, spare, colorOf: i => (lane[i] || {}).color || "#9ad8ff", men: L => { lane = L; },
    pens: (L, at) => pens.forEach((q, i) => { const p = L && L[i]; q.g.visible = !!p; if (!p) return; pen(i, p.color); const [x, y] = at(i); q.x = q.tx = x; q.y = q.ty = y; q.t = -9; }), pen: (i, x, y) => { const q = pens[i]; if (!q) return; q.tx = x; q.ty = y; q.t = S.t; },
    // the best moment of a stop: the last one wins
    photo: (id, wait = 0) => { want = { r: stop, id, t: S.t + wait }; },
    async result(ti, got, sub, q = {}) { K.big(ti, "⭐".repeat(got) || sub || "", got > 1 ? "#ffe45c" : "#ffb84a", 2300); if (!q.quiet) X.note(ti, got ? "⭐".repeat(got) : sub || ""); if (got) { sfx.great(); if (got === 3) S.confetti([q.x || 0, q.y || 4.4, 1], 60); say("good", { chance: .4 }); } else { sfx.aww(); say("bad", { chance: .3 }); } await S.wait(2.5); },
  }, own = owner(T), team = together(T);

  // ---------------------------------------------------------------- the menu: a drawn bridge, a drawn parachute, a drawn boat
  let demo = null; function menu() {
    bare(); demo = { g: X.grp({}), L: [] }; const d = { th: "meadow", prof: [[-15, 0], [-5, 0], [-5, -4], [-2.1, -4], [-2.1, 0], [15, 0]], pit: { x0: -5, x1: -2.1, y: -1.4 }, front: 3.5 }; build(X, put, demo.g, "menu", d); const add = (P, w, c, q = {}) => demo.L.push(...cut(P, w, "m", "m" + demo.L.length, q.step, q.t).map(s => Object.assign(s, { zz: q.z || 0, dd: q.d || 1.1, c, fl: q.fl || 0 }))); add(Array.from({ length: 24 }, (_, i) => { const x = -5.8 + i / 23 * 4.6; return [x, .12 + Math.sin((i / 23) * Math.PI) * .75]; }), 1, "#ff5a5a"); demo.L[8].eye = .17; add([[-5.4, .2], [-5.2, -.7], [-3.55, .7], [-1.9, -.7], [-1.7, .2]], 0, "#35a7ff");
    const D = Array.from({ length: 25 }, (_, i) => [Math.cos(Math.PI * (1 - i / 24)) * 1.15, .55 + Math.sin(Math.PI * i / 24) * .85]), n0 = demo.L.length; for (const P of [D, [[-1.15, .55], [0, -.05], [1.15, .55]]]) add(P, 0, "#ffb800", { step: .17, t: .15, z: -.6, d: .5, fl: 1 }); demo.L[n0 + 9].eye = .17;
    for (let i = 0; i < 3; i++) { const f = spare(i); f.root.visible = true; f.root.scale.setScalar(.95); f.root.rotation.set(0, .7, 0); f.root.position.set(-4.1 + i * .95, i ? .92 : .95, 0); f.act = i ? Acts.cheer : Acts.dance; f.base("joy"); if (i === 2) { f.act = (b, t) => { b.reset(); b.put("aL", .22, 1.24, .1).put("aR", -.22, 1.24, .1); const w = Math.sin(t * 4) * .1; b.set("fL", .12, .06, w).set("fR", -.12, .06, -w); }; f.root.rotation.y = .2; } } const q = pen(0, "#35a7ff"); q.g.visible = true; q.g.position.set(-1.75, .3, .5); q.g.rotation.set(.3, 0, -.6); for (const p of K.team) if (p.fig) p.fig.root.scale.setScalar(1); S.cut([-2.6, 2.7, 10], [-.9, 1.9, -1], 42); S.offset(.2, .02, true); S.handheld(1); S.lit(0, 1.5, 0, 12);
  }
  function show(dt) { const t = S.t, x = -4.7 + Math.sin(t * .5) * .5, y = 3.15 + Math.sin(t * .9) * .25, a = Math.sin(t * .9 + 1) * .13, c = Math.cos(a), s = Math.sin(a), f = guests[2]; lines(demo.L.map(e => e.fl ? Object.assign({}, e, { ax: x + e.ax * c - e.ay * s, ay: y + e.ax * s + e.ay * c, bx: x + e.bx * c - e.by * s, by: y + e.bx * s + e.by * c }) : e)); if (f) { f.root.rotation.set(0, .2, a); f.root.position.set(x + 1.16 * s, y - 1.2 * c, -.6); } void dt; }
  const undemo = () => { if (demo) { S.drop(demo.g); demo = null; } };
  function clean() { run++; mode = null; want = null; own.drop(); team.drop(); undemo(); bare(); for (const q of pens) q.g.visible = false; for (const n of ["wind", "river", "waves", "deep", "blow"]) Snd.loop(n, 0); for (const f of guests) { f.root.visible = false; f.root.rotation.order = "XYZ"; f.root.rotation.set(0, 0, 0); } for (const p of K.players.values()) { if (p.wk && p.fig) { p.fig.root.rotation.order = "XYZ"; p.fig.root.scale.setScalar(1); p.fig.root.rotation.set(0, 0, 0); if (p.fig.name) p.fig.name.visible = true; } p.wk = null; } for (const g of extra) S.drop(g); extra.length = 0; }
  const extra = []; let only = null;

  // ---------------------------------------------------------------- the way: alone, together, alone … nothing comes back before everything was seen
  function journey(n) {
    if (only) return only.slice(); const a = Math.ceil(n / 2), b = n - a, level = L => L.sort((x, y) => LEVEL[x] - LEVEL[y]), O = level(X.fresh("rescue", ALONE, a, { all: ALL })), Q = level(X.fresh("rescue", TEAM.filter(k => K.team.length > 1 || !PAIR.includes(k)), b, { all: ALL })); return Array.from({ length: n }, (_, i) => i % 2 ? Q[i >> 1] : O[i >> 1]).filter(Boolean);
  }
  async function play() {
    const my = run; if (!R) { K.big("لحظة..", "نجهّز الرسم", "#fff2b0", 4000); await rap; if (my !== run) return; if (!R) { K.toast("ما قدرنا نحمّل اللعبة، تأكدوا من النت"); return K.toMenu(); } } undemo(); bare(); for (const q of pens) q.g.visible = false; for (const f of guests) f.root.visible = false; stars = 0; shots = []; old.clear(); for (const p of K.team) { p.len = p.used = p.best = p.saves = 0; p.art = []; old.set(p.id, p.color); }
    const L = journey(K.opts.n); for (let r = 0; r < L.length; r++) { if (r) K.flash("#fff4e4", 1, 520); stop = r; own.drop(); team.drop(); bare(); mode = OWN[L[r]] ? own : team; const s = await mode.round(my, r, L.length, L[r]); if (my !== run) return; if (want) take(); if (!K.team.length) return K.toMenu(); stars += s; }
    await vote(my); if (my === run) over(L.length);
  }

  // ---------------------------------------------------------------- the strangest drawing: one of everybody, the phones choose
  function sketch(a, color) { const c = document.createElement("canvas"), g = c.getContext("2d"), B = OWN[a.id].box, W = 420, H = 420; c.width = W; c.height = H; g.fillStyle = "#fffaf0"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(60,120,180,.16)"; g.lineWidth = 2; for (let i = 30; i < W; i += 30) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } const k = Math.min(W / (B[2] - B[0]), H / (B[3] - B[1])) * .92, x = v => W / 2 + (v - (B[0] + B[2]) / 2) * k, y = v => H / 2 - (v - (B[1] + B[3]) / 2) * k; g.lineCap = "round"; for (const [w, s] of [[.085, "#2b1206"], [0, color]]) { g.strokeStyle = s; for (const e of a.L) { g.lineWidth = (e.t + w) * k; g.beginPath(); g.moveTo(x(e.ax), y(e.ay)); g.lineTo(x(e.bx), y(e.by)); g.stroke(); } } return c; }
  // the same small, for the buttons of the phones
  function mini(a, color) { const B = OWN[a.id].box, k = Math.min(92 / (B[2] - B[0]), 92 / (B[3] - B[1])), f = (x, y) => Math.round(50 + (x - (B[0] + B[2]) / 2) * k) + " " + Math.round(50 - (y - (B[1] + B[3]) / 2) * k), P = []; for (const e of a.L) { const s = f(e.ax, e.ay), t = f(e.bx, e.by), q = P[P.length - 1]; if (q && q[q.length - 1] === s) q.push(t); else P.push([s, t]); } const n = Math.ceil(a.L.length / 80), d = P.map(q => "M" + q.filter((_, i) => i % n === 0 || i === q.length - 1).join("L")).join(""); return '<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '" stroke="#2b1206" stroke-width="13"/><path d="' + d + '" stroke="' + color + '" stroke-width="7"/></svg>'; }
  async function vote(my) {
    const L = K.team.filter(p => p.art && p.art.length); if (K.team.length < 3 || L.length < 3) return; own.drop(); team.drop(); bare(); mode = null; K.board(null); K.clock(""); const g = X.grp({}); extra.push(g); build(X, put, g, "end", { th: "meadow", prof: [[-15, 0], [15, 0]], front: 5 }); S.offset(0, 0, true); S.handheld(.4); S.cut([0, 2.5, 12.6], [0, 2.1, 0], 32); S.lit(0, 2, 0, 11); const n = L.length, t = X.title("أغرب رسمة؟", "اختاروا من جوالاتكم", "itm");
    L.forEach((p, i) => { const bad = p.art.filter(a => !a.ok), a = p.pick = pick(bad.length ? bad : p.art), x = (i - (n - 1) / 2) * 2.5, s = X.sign({ w: 2.05, h: 2.05, px: 420, at: [x, 2.35, 0], to: g, frame: p.color }); s.image(sketch(a, p.color)); S.solid([[G.cyl(.06, .07, 1.5, 8), [0x6a4020, 0xa87444], [x, .7, -.1]]], { to: g }); S.text((i + 1) + "  " + WHAT[a.id] + " " + p.name, { h: .34, at: [x, 3.75, 0], to: g, pill: true, color: p.color }); if (p.fig) { p.fig.root.visible = true; p.fig.root.scale.setScalar(.8); p.fig.root.position.set(x - .0, 0, .9); p.fig.act = Acts.idle; p.fig.base("happy"); if (p.fig.name) p.fig.name.visible = false; } }); sfx.page(1);
    const A = await X.ask({ ti: "أغرب رسمة؟", tx: "ما تقدرون تختارون رسمتكم", o: L.map(p => ({ t: WHAT[p.pick.id] + " " + p.name, i: mini(p.pick, p.color) })), secs: 16, right: (i, p) => L[i] !== p, give: () => 0, line: "تصويت" }); if (my !== run) return; t.off(); K.clock(null); const V = L.map(() => 0), all = []; for (const [p, a] of A) if (L[a.i] !== p) all.push([p, a.i, V[a.i]++]);
    // every vote is a star in the colour of whoever gave it
    for (const [p, j, k] of all) { const h = X.grp({}); g.add(h); h.position.set((j - (n - 1) / 2) * 2.5 + (k - (V[j] - 1) / 2) * .62, 1.42, .2); S.text("⭐", { h: .46, to: h, pill: true, color: p.color }); sfx.pop(1 + k * .25); S.tween(.3, q => h.scale.setScalar(Math.max(.01, q)), Ease.back); await S.wait(.3); if (my !== run) return; }
    const top = Math.max(...V), W = L.filter((_, i) => V[i] === top && top > 0), one = W.length === 1; for (const p of W) { p.score += 2; p.weird = true; if (p.fig) { p.fig.act = Acts.dance; p.fig.base("joy"); X.points(p, 0); } } if (W.length) { const x = one ? (L.indexOf(W[0]) - (n - 1) / 2) * 2.5 : 0, names = W.map(p => p.name).join(" و"); await S.wait(.3); if (my !== run) return; if (one) S.glide([x, 2.5, 8.8], [x, 2, 0], 32, .8); S.confetti([x, 4, 1], 70); sfx.tada(); X.title(one ? names : "تعادل!", one ? "أغرب رسمة" : names, "itm"); X.note("أغرب رسمة", names); await S.wait(3); }
  }
  function over(N) {
    const most = N * 3, won = stars >= most * .45, M = X.most, w = K.team.filter(p => p.weird), a = M("saves", 1), b = M("len", 3), c = M("used", 2), q = stars >= most * .8 ? "مهندسين درجة أولى!" : won ? "أنقذتوهم!" : "الرسم يحتاج تدريب!"; for (const p of K.team) { p.note = "أنقذوا شخصيتهم " + times(p.saves); p.weird = false; } const rows = [...K.team].sort((x, y) => y.score - x.score).map(p => ({ p, score: p.score, note: p.note })); own.drop(); team.drop(); bare(); mode = null;
    X.overTeam({ won, title: q, sub: stars + " من " + most + " نجمة", rows, awards: [w.length === 1 && X.award("🤪", "أغرب رسمة", w[0]), a && X.award("🛟", "أكثر من نجا", a, times(a.saves)), b && X.award("✏️", "أكثر رسم", b, Math.round(b.len) + " متر"), c && X.award("🌉", "أنفع خطوط", c, Math.round(c.used) + " ثانية")].filter(Boolean).slice(0, 3), at: [0, 0, 2.6] }); const g = X.grp({}); extra.push(g); build(X, put, g, "end", { th: "meadow", prof: [[-15, 0], [15, 0]], front: 5 });
    // the pictures of the way, on a line behind them
    const L = shots.slice().sort((x, y) => x.r - y.r).slice(-6), n = L.length, per = n > 3 ? Math.ceil(n / 2) : n; L.forEach((s, i) => { const row = i < per ? 0 : 1, m = row ? n - per : per, x = ((i - row * per) - (m - 1) / 2) * 2.75 , y = n > 3 ? 4.25 - row * 1.75 : 3.3, k = X.sign({ w: 2.45, h: 1.38, px: 640, at: [x, y, -1.6], turn: [0, 0, rnd(-.035, .035)], to: g, frame: 0xfff8ea }); k.image(s.c); S.solid([[G.box(.16, .24, .1, .03), [0xe5484d, 0xffc23d, 0x35a7ff, 0x57d16b][i % 4], [x, y + .78, -1.48]]], { to: g }); }); shots = [];
  }
  const times = n => !n ? "ولا مرة" : n === 1 ? "مرة" : n === 2 ? "مرتين" : n < 11 ? n + " مرات" : n + " مرة";

  function message(p, m) { if (m.t === "act" && mode) mode.message(p, m); }
  function update(dt) {
    if (demo) return show(dt); const t = S.t; if (mode) mode.update(dt); pens.forEach((q, i) => { if (!q.g.visible) return; const w = t - q.t < .5; q.x += (q.tx - q.x) * Math.min(1, dt * 14); q.y += (q.ty - q.y) * Math.min(1, dt * 14); q.z = (q.z || 0) + ((w ? .35 : 1.3) - (q.z || 0)) * Math.min(1, dt * 9); q.g.position.set(q.x, q.y + (w ? 0 : .25 + Math.sin(t * 2 + i) * .08), q.z); q.g.rotation.set(.35, 0, -.55 + (w ? Math.sin(t * 24) * .07 : 0)); }); if (want && t >= want.t) take();
  }
  X.go(update, { message, T, own, team, over, vote, journey, get cur() { return mode && mode.cur; }, get stars() { return stars; }, get shots() { return shots; }, get only() { return only; }, set only(v) { only = v; } });
}
