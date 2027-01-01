// «قصّ ولا تلمسه»: a piece of food on a board, something alive that runs about on it, and a hungry monster underneath. Only what is cut off falls into the big mouth.
// One or two people: each with an own monster, or both at the same shape. The phone points at the screen like a remote control: press for the beginning of a cut, let go for its end.
// Shapes and cutting are in slicecore.js, the 3D world in slice3d.js (x sideways, y away from the camera, z up); the rules, the cutters (the players' own characters), the camera and what is drawn over the picture are here.
import { game, TAU, INK, FONT, BOLD, rr0 } from "./pickkit.js?v=1798818600";
import { createKitchen, S as UNIT, Z0, HALF } from "./slice3d.js?v=1798818600";
import { FALL, areaOf, edgeDist, mark, centroid, inside, segDist, roomiest, newShape, lineOf, spans, cutPiece, FOODS, onSlab, onBoard } from "./slicecore.js?v=1798818600";

// n: how many creatures in each of the five shapes, v: their speed, goal: how small the shape must get, laser: cutting speed, swing: how far a swinging board goes (radians)
const LEVELS = {
  easy: { n: [1, 1, 1, 2, 1], v: .36, goal: .24, laser: 3.5, swing: .07, kinds: ["spike", "spike", "hop", "spike", "hop"] },
  mid: { n: [1, 2, 2, 2, 2], v: .5, goal: .19, laser: 3, swing: .1, kinds: ["spike", "hop", "chase", "chase", "spike"] },
  hard: { n: [2, 2, 3, 3, 3], v: .66, goal: .17, laser: 2.6, swing: .14, kinds: ["hop", "chase", "spike", "chase", "hop"] },
};
const ROUNDS = 5, VS_TIME = 90, WISH_SECS = 9, TWISTS = { stars: ["نجوم ذهبية", "كل نجمة تطيح مع قطعتها فيها 60 نقطة"], swing: ["الشكل يتمرجح!", "وقّتوا القصّة مع المرجيحة"], dark: ["طفت الأنوار!", "مؤشركم صار هو الكشّاف"], boss: ["جاكم الزعيم!", "إذا صغر الشكل ينقسم نصين"] };
const WISHES = { big: ["أبغى لقمة كبيرة!", "قصّة وحدة 16% أو أكثر"], small: ["لقمة صغيرة بس!", "قصّة أقل من 8%"], quick: ["بسرعة بسرعة!", "قصّتين ورا بعض"], close: ["قريب منه!", "قصّة جنب المخلوق"] }, GIFTS = { ice: "تجمّد المخلوق!", bolt: "ليزر سريع × 3", heart: "قلب زيادة!", fire: "جنّنتوا مخلوق خصمكم!" };
// the computer players. v: how fast the hand is, think: seconds before a cut, tries: lines they look at before they take the best one, want: how big a piece they dare to cut off, care: how well they see where the creature will be, slip: how often they do not look at all
const BOT = { easy: { v: 1.3, think: [1.9, 3.5], tries: 4, want: .15, care: .3, slip: .2, wait: 3.4 }, mid: { v: 2.1, think: [1, 2.1], tries: 4, want: .24, care: .6, slip: .1, wait: 2.8 }, hard: { v: 2.8, think: [.7, 1.6], tries: 6, want: 1, care: 1, slip: .04, wait: 2 } };
const AIR = [["boil", .6], ["fry", .5], ["boil", .45]], FOV = 34, TV = Math.tan(FOV * Math.PI / 360), RY = 1.22, TURN = .74, SHOW = 1.27;      // RY: how far up and down a phone reaches, in units of a shape. TURN: how far the cutters turn from us to the board. SHOW: how much of a shape a phone without sensors shows
const hex = c => parseInt(c.slice(1), 16), ease = (dt, r) => 1 - Math.exp(-dt * r), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const pointsN = n => arNum(n, "نقطة", "نقطتين", "نقاط", "نقطة"), cutsN = n => arNum(n, "قصّة وحدة", "قصّتين", "قصّات", "قصّة"), touchesN = n => n ? arNum(n, "لمسة وحدة", "لمستين", "لمسات", "لمسة") : "ولا لمسة", heartsOf = n => "♥".repeat(Math.max(0, n)) + "♡".repeat(Math.max(0, 3 - n));

// ------------------------------------------------------------------ sounds
const jingle = (l, gap, type, v, d) => Snd.run(l, gap, type, v, d, .25);
const A = {
  aim: () => Snd.tone(700, 900, .06, "sine", .07), laser: () => { Snd.noise(.5, 3000, 900, .1, "bandpass"); Snd.tone(1200, 420, .45, "sawtooth", .035); sfx.zap(.4); }, empty: () => Snd.noise(.12, 900, 2400, .06, "bandpass"),
  cut: big => { Snd.noise(.16, 5200, 700, .3, "highpass"); Snd.tone(big ? 300 : 420, big ? 900 : 760, .16, "triangle", .15); sfx.swish(.9); }, fall: () => { Snd.tone(520, 130, .6, "sine", .08, .05); setTimeout(() => sfx.plop(.6), 330); }, nom: () => { for (let i = 0; i < 3; i++) setTimeout(() => sfx.chomp(.8), i * 170); },
  burp: () => { Snd.tone(150, 70, .5, "sawtooth", .12, .25); Snd.noise(.4, 500, 160, .11, "lowpass", .25); }, hit: () => { sfx.punch(.9); sfx.zap(.5); }, bounce: () => Snd.tone(rnd(170, 210), 130, .05, "sine", .04), gift: () => { jingle([784, 988, 1319, 1568], .06, "triangle", .12, .12); sfx.coin(.6); }, star: k => jingle([1047, 1319, 1568].map(f => f * (1 + k * .06)), .05, "triangle", .13, .14),
  wish: () => jingle([659, 988], .09, "sine", .1, .12), freeze: () => sfx.ice(.9), near: () => jingle([1175, 1760], .07, "square", .04, .09), split: () => sfx.unpop(), come: () => Snd.tone(1200, 1600, .1, "sine", .06), win: () => { sfx.tada(); sfx.clap(.9); }, lose: () => { jingle([523, 466, 392, 294], .17, "triangle", .13, .3); sfx.aww(.7); },
};
document.head.insertAdjacentHTML("beforeend", '<style id="cutcss">#cutov { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; } body #board.wide .pc { width: calc(var(--u) * 19); }</style>');

export default async function () {
  let K = null, R = null, boards = [], floats = [], round = 0, vs = false, twist = "", twists = [], wishes = [], used = [], roundT = 0, clock = 0, on = false, star = null, joy = 0, boardAt = 0, lastPlace = -1;
  let cam = "menu", shot = null, from = null, cutT = 0, cutD = 0, push = 0, night = 0, W = innerWidth, H = innerHeight, U = 1, clear = true;
  const OV = document.createElement("canvas"), g = OV.getContext("2d"), shade = document.createElement("canvas"); OV.id = "cutov"; document.body.appendChild(OV);
  const RX = () => vs ? 1.25 : 1.6;      // how far sideways a phone reaches, in units of a shape
  const X = await game({
    game: "slice", title: "قصّ ولا تلمسه", people: "1–2 لاعبين", min: 1, max: 2, bots: true, podium: [0, 0, 3.6],
    steps: [["aim", "وجّهوا الجوال", "مثل الريموت، ومؤشركم يمشي على الشكل"], ["hold", "ارسموا خط القص", "اضغطوا مطوّل، وجّهوا للطرف الثاني، وفكّوا"], ["watch", "أطعموا الوحش", "كل قطعة تطيح بفمه، بس لا يلمس الليزر المخلوق!"]],
    defaults: { level: "easy", duo: "vs", place: "auto" },
    opts: [
      { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
      { k: "duo", label: "لو اثنين", items: [["vs", "كل واحد ووحشه"], ["coop", "سوا على شكل واحد"]] },
      { k: "place", label: "المكان", items: [["auto", "مفاجأة"], ["0", "المطبخ"], ["1", "السوق"], ["2", "الحلويات"]] },
    ],
    make: p => { zero(p); }, keep: o => o.k === "st" ? "st" : undefined,
    spot: (p, i) => ({ at: [i ? 1.46 : -1.46, 0, 2.5], turn: i ? -.2 : .2, act: rest(p) }),
    message, menu, play, clean, left, optChanged: k => { if (R && K.phase === "setup" && k === "place") idle(); },
  }), { S, THREE, v3, Acts } = X; K = X.K; R = createKitchen(THREE, S);

  function zero(p) { Object.assign(p, { x: 0, y: 0, dx: 0, dy: 0, slab: false, hold: null, upAt: -9, cool: 0, cuts: 0, big: 0, hits: 0, wins: 0, combo: 0, fast: 0, warn: 0, warnAt: 0, plan: null, best: 0, fine: 0, ouch: -9, tip: null, ai: null, arc: null }); }
  function message(p, m) {
    if (typeof m.x === "number" && typeof m.y === "number") { p.x = clamp(m.x, -1.1, 1.1) * RX(); p.y = clamp(m.y, -1.1, 1.1) * RY; p.slab = !!m.f; }      // f: drawn with the finger on the phone's own picture of the shape
    if (m.t === "aim") {      // what the finger does is in every one of these, in case a press or its end got lost on the way
      if (m.d && !p.hold && clock - p.upAt > .35) { down(p); if (p.hold) p.hold.late = true; } else if (p.hold) p.hold.end = m.d ? 0 : p.hold.end || clock; return;
    }
    if (m.t !== "act") return; if (m.k === "down") { p.hold = null; down(p); } else if (m.k === "up") up(p); else if (m.k === "off") { p.hold = null; p.upAt = clock; }
  }
  const told = (p, o) => K.tell(p, Object.assign({ t: "b", k: "res" }, o)), running = () => on && K.phase === "play" && !K.paused;
  // what the phone knows of its own board: hearts, how full the monster is, and the shape as it is now (a phone without sensors draws on it)
  function state(p) {
    const b = boardOf(p); if (!b || p.bot) return; const sh = b.pieces.map(q => { const o = []; let l = null; for (const v of q) { if (l && Math.hypot(v[0] - l[0], v[1] - l[1]) < .045) continue; l = v; o.push(Math.round(v[0] / RX() * 100), Math.round(v[1] / RY * 100)); } return o; });
    K.tell(p, { t: "b", k: "st", h: Math.max(0, b.hearts), f: Math.round(fullOf(b) * 100), s: p.score, n: p.fast, e: b.state === "play" ? "" : b.state, z: [+(SHOW / RX()).toFixed(3), +(SHOW / RY).toFixed(3)], c: [b.food.base, b.food.rim[0]], sh });
  }

  // ------------------------------------------------------------------ the boards
  const boardOf = p => boards.find(b => b.team.includes(p)), fullOf = b => clamp((1 - b.area) / (1 - b.goal), 0, 1), pt = (l, t) => [l.L.A[0] + l.L.d[0] * t, l.L.A[1] + l.L.d[1] * t];      // full = 1: the shape is small enough
  const aimOn = (b, p) => p.slab ? [p.x, p.y] : onSlab(b, p.x, p.y);      // a board may swing: where a phone points and where that is on the food differ by a turn about the hook
  function makeBoard(team, shape, food, n, lv, hearts) {
    const b = { team, shape, food, pieces: [shape.poly], total: areaOf(shape.poly), area: 1, shown: 0, hearts, state: "play", falls: [], lasers: [], burns: [], foes: [], gifts: [], stars: [], giftAt: rnd(6, 9), wish: null, wishAt: 7, wishN: 0, freeze: 0, rage: 0, angry: 1, flash: 0, shake: 0, heat: 0, goal: lv.goal, laser: lv.laser, swing: twist === "swing" ? lv.swing : 0, rot: 0, kick: 0, t: 0, chew: 0, joy: 0, sad: 0 };
    for (let i = 0; i < n; i++) { const boss = twist === "boss" && i === 0, q = free(b, .17), r = boss ? .15 : .112; b.foes.push({ kind: boss ? "chase" : lv.kinds[(i + round - 1) % 5], boss, x: q.x, y: q.y, a: rnd(0, TAU), v: lv.v * (1 + .06 * (round - 1)) * (boss ? .8 : 1), r0: r, r, hop: rnd(1, 3), dash: 0, warn: 0, sq: 0, laugh: 0, piece: null, room: null }); }
    if (twist === "stars") for (let i = 0; i < 3; i++) { let s = free(b, .12); for (let k = 0; k < 30 && b.stars.some(o => Math.hypot(o.x - s.x, o.y - s.y) < .45); k++) s = free(b, .12); b.stars.push({ x: s.x, y: s.y, t: rnd(0, 3) }); }
    b.foes.forEach(f => fit(b, f)); return b;
  }
  function free(b, far) { for (let k = 0; k < 200; k++) { const p = pick(b.pieces), x = rnd(-1.1, 1.1), y = rnd(-1.1, 1.1); if (inside(p, x, y) && edgeDist(p, x, y) > far * (1 - k / 250) && b.foes.every(f => Math.hypot(f.x - x, f.y - y) > .3 * (1 - k / 200))) return { x, y }; } return roomiest(b.pieces[0]); }      // a place inside, away from the edges
  function fit(b, f) {      // which piece a creature is in, and whether it has room there
    let i = b.pieces.findIndex(q => inside(q, f.x, f.y)); if (i < 0) { let d = 9; b.pieces.forEach((q, k) => { const e = edgeDist(q, f.x, f.y); if (e < d) { d = e; i = k; } }); }
    f.piece = b.pieces[i]; f.room = roomiest(f.piece); f.r = Math.min(f.r0, f.room.r * .62);
  }
  const fly = (b, c, text, color, size = 1) => floats.push({ b, x: c[0], y: c[1], text, color, size, t: 0 });

  // ------------------------------------------------------------------ aiming and cutting
  function down(p) { const b = boardOf(p); if (!running() || !b || b.state !== "play" || p.cool > clock || p.hold) return; const [x, y] = aimOn(b, p); p.hold = { x, y, at: clock }; A.aim(); }
  function plan(b, p) {      // where the cut would run if the finger let go now
    const h = p.hold, a = [h.x, h.y], z = aimOn(b, p); if (Math.hypot(z[0] - a[0], z[1] - a[1]) < .12) return null;
    const L = lineOf(a, z); let t0 = 99, t1 = -99; for (const q of b.pieces) for (const [i, o] of spans(mark(q, L), L, 0, L.len)) { t0 = Math.min(t0, i.t); t1 = Math.max(t1, o.t); } return t1 > t0 ? { L, t0, t1 } : null;
  }
  function split(b, c) {      // what stays and what drops when this line is cut
    const keep = [], gone = []; for (const q of b.pieces) { const r = cutPiece(q, c.L, c.t0 - .001, c.t1 + .001); if (r.length === 1) keep.push(q); else for (const s of r) (b.foes.some(f => inside(s, f.x, f.y)) ? keep : gone).push(s); }
    return { keep, gone, part: gone.reduce((s, q) => s + areaOf(q), 0) / b.total };
  }
  const gap = (b, c, f) => { const a = pt(c, c.t0), z = pt(c, c.t1); return segDist(f.x, f.y, a[0], a[1], z[0], z[1]) - f.r; }, risky = (b, c) => b.foes.some(f => gap(b, c, f) < f.r * .2);      // somebody stands on the line right now
  function up(p) {
    const b = boardOf(p), h = p.hold; p.upAt = clock; p.hold = null; if (!h || !running() || !b || b.state !== "play") return; p.hold = h; const c = plan(b, p); p.hold = null; p.warn = 0; if (!c) { A.empty(); told(p, { r: "short" }); return; }
    b.lasers.push({ p, L: c.L, t0: c.t0, t1: c.t1, t: c.t0, near: 9, v: b.laser * (p.fast > 0 ? 2.4 : 1) }); if (p.fast > 0) p.fast--; A.laser(); told(p, { r: "go" });
  }
  function finishCut(b, l) {
    const p = l.p, { keep, gone, part } = split(b, l), mid = pt(l, (l.t0 + l.t1) / 2); if (!keep.length) return;      // cannot happen while something moves inside
    b.pieces = keep; b.area = keep.reduce((s, q) => s + areaOf(q), 0) / b.total; for (const f of b.foes) fit(b, f); p.cuts++; b.burns.push({ a: pt(l, l.t0), b: pt(l, l.t1), t: 0 }); b.kick = Math.min(.05, .012 + part * .12) * (Math.random() < .5 ? -1 : 1); FX.cut(b, l, part);
    gone.sort((q, r) => areaOf(r) - areaOf(q)).forEach((q, i) => {
      b.falls.push({ poly: q, c: centroid(q), t: -.1 * i, rot: b.rot, spin: rnd(-1, 1) }); for (const u of b.gifts) if (!u.got && inside(q, u.x, u.y)) { u.got = true; gift(b, p, u); }
      for (const s of b.stars) if (!s.got && inside(q, s.x, s.y)) { s.got = true; const n = 3 - b.stars.filter(o => !o.got).length; p.score += n === 3 ? 160 : 60; A.star(n); FX.star(b, s); fly(b, [s.x, s.y], n === 3 ? "كل النجوم! +160" : "نجمة +60", "#ffd43b", n === 3 ? 1.5 : 1.1); told(p, { r: "gift", tx: n === 3 ? "جمعتوا كل النجوم!" : "نجمة ذهبية!" }); }
    });
    b.gifts = b.gifts.filter(u => !u.got); b.stars = b.stars.filter(s => !s.got); if (part < .002) { fly(b, mid, "انفصلوا!", "#fff"); A.cut(false); b.team.forEach(state); return; }
    p.combo++; p.best = Math.max(p.best, part); const big = part >= .22; let pts = Math.round(part * 1000) + Math.min(p.combo - 1, 8) * 5; A.cut(big); A.fall(); b.shake = big ? 1 : .35; if (big) S.shake(.3); if (p.fig) p.fig.feel(big ? "joy" : "grin", 1);
    if (big) { p.big++; pts += 50; fly(b, [mid[0], mid[1] - .22], "قصّة ضخمة!", "#ffc23d", 1.5); say("good", { chance: .5, every: 40 }); } else if (gone.length > 1) { pts += 30; fly(b, [mid[0], mid[1] - .2], gone.length === 2 ? "قطعتين بقصّة!" : gone.length + " قطع بقصّة!", "#8dffcf", 1.2); }
    if (l.near < .1) { pts += 30; p.fine++; A.near(); fly(b, [mid[0], mid[1] + .2], "على الشعرة! +30", "#8dffcf", 1.1); } p.score += pts; fly(b, mid, "+" + pts, p.color, big ? 1.6 : 1.15); told(p, { r: big ? "big" : "cut", pts }); wished(b, p, part, l.near);
    const boss = b.foes.find(f => f.boss); if (boss && b.area < .52 && b.area > b.goal) {      // the chief breaks in two
      boss.boss = false; boss.r0 = .105; boss.kind = "hop"; boss.sq = 1; b.foes.push(Object.assign({}, boss, { kind: "spike", a: boss.a + Math.PI, hop: 2 })); b.foes.forEach(f => fit(b, f)); A.split(); FX.split(b, boss); fly(b, [boss.x, boss.y - .2], "انقسم!", "#ff8a5c", 1.4);
    }
    if (b.area <= b.goal + .0005) winBoard(b, p); b.team.forEach(state);
  }
  function wished(b, p, part, near) {      // did this cut give the monster what it asked for?
    const w = b.wish; if (!w || part < .008) return; w.n++; if (w.k === "big" ? part < .16 : w.k === "small" ? part > .08 : w.k === "quick" ? w.n < 2 : near > .16) return;
    b.wish = null; b.wishAt = rnd(8, 12); b.joy = 1.6; b.freeze = Math.max(b.freeze, 3); p.score += 80; A.gift(); fly(b, [0, .62], "تم الطلب! +80", "#ffd43b", 1.4); told(p, { r: "gift", tx: "الوحش مبسوط وجمّد لكم المخلوق!" });
  }
  function hurt(b, l, f) {
    const p = l.p, c = pt(l, l.t); b.hearts--; b.flash = 1; b.shake = 1.3; b.heat = .5; S.shake(.55); p.hits++; p.combo = 0; p.cool = clock + .7; p.hold = null; p.ouch = clock; f.laugh = 1.4; f.sq = 1; b.sad = 1.3; A.hit(); say("bad", { chance: .4, every: 32 }); FX.hurt(b, f);
    fly(b, [c[0], c[1] - .12], "لمسه الليزر!", "#ff6b6b", 1.5); told(p, { r: "hit", h: b.hearts }); if (p.fig) { p.fig.feel("sad", 1.4); const r = p.fig.root.position; S.puff([r.x, r.y + 1.5 * p.fig.size, r.z + .2], { n: 12, size: .34, v: 1.6, colors: [0x6f6a75, 0x9b96a0, 0xd8d2dc] }); } b.team.forEach(state); if (b.hearts <= 0) loseBoard(b);
  }
  function gift(b, p, u) {
    if (u.k === "ice") { b.freeze = 5; A.freeze(); } else A.gift(); if (u.k === "bolt") p.fast = 3; if (u.k === "heart") b.hearts = Math.min(3, b.hearts + 1); if (u.k === "fire") for (const o of boards) if (o !== b) { o.rage = 6; fly(o, [0, -.3], "المخلوق انجن!", "#ff9a4a", 1.4); }
    p.score += 20; FX.gift(b, u); fly(b, [u.x, u.y - .15], GIFTS[u.k], "#fff4e4", 1.2); told(p, { r: "gift", tx: GIFTS[u.k] });
  }

  // ------------------------------------------------------------------ sparks
  const world = (b, x, y) => { const [u, v] = onBoard(b, x, y); return [xOf(b) + u * UNIT, -HALF, Z0 - v * UNIT]; }, spark = (b, q, n, c, v, o) => { const [x, y, z] = world(b, q.x, q.y); R.burst(x, y - .3, z, n, c, v, o || { size: .4 }); };
  const FX = {
    cut(b, l, part) { const n = part > .12 ? 26 : 14; for (let i = 0; i < n; i++) { const [x, y, z] = world(b, ...pt(l, lerp(l.t0, l.t1, (i + .5) / n))); R.smash(x, y - .15, z, part > .12 ? 3 : 2, b.food.juice, 3.4, .55, -1); if (i % 3 === 0) R.burst(x, y - .2, z, 3, hex(l.p.color), 2.2, { size: .4, life: .4 }); } },
    spark(b, c) { const [x, y, z] = world(b, c[0], c[1]); R.burst(x, y - .1, z, 3, 0xffffff, 3, { size: .3, life: .32 }); R.burst(x, y - .1, z, 2, 0xffc23d, 4, { size: .24, life: .4 }); }, hurt(b, f) { spark(b, f, 60, 0xff4d4d, 6); spark(b, f, 26, 0xffd43b, 5); }, split(b, f) { spark(b, f, 60, 0xff8a5c, 6, { size: .45 }); },
    gift(b, u) { spark(b, u, 44, { ice: 0x9fe4ff, bolt: 0xffc23d, heart: 0xff5a7a, fire: 0xff7a2a }[u.k], 5); }, star(b, s) { spark(b, s, 40, 0xffd43b, 5, { size: .4, up: 1 }); }, eaten(b) { const m = (R.rigs[boards.indexOf(b)] || {}).mon; if (!m) return; const v = m.mouth(); R.smash(v.x, -v.z - .3, v.y + .1, 12, b.food.juice, 3.6, .6, -1); },
    won(b) { const x = xOf(b); R.confetti(4, x, 0); for (let i = 0; i < 4; i++) S.soon(.2 + i * .38, () => R.burst(x + rnd(-3, 3), .6, rnd(3, 5.4), 60, pick([0xffd23b, 0xff4f6d, 0x3aa0ff, 0x8dffcf]), 7, { size: .34, life: 1 })); },
  };

  // ------------------------------------------------------------------ a match
  function idle(i) { vs = false; twist = ""; round = 1; floats = []; star = null; place(i !== undefined ? i : K.opts.place === "auto" ? pick([0, 1, 2].filter(k => k !== lastPlace)) : +K.opts.place); boards = [makeBoard([], newShape([]), pick(FOODS), 2, LEVELS.easy, 3)]; S.lit(0, 2, 0, 7); }
  function place(i) { lastPlace = i; R.place(i); }
  function menu() { cam = "menu"; S.eye = null; S.noFit = false; idle(); S.cut([-1.2, 3.9, 16.4], [-.5, 2.5, 0], 34); S.offset(.215, .02, true); S.handheld(1); }
  function clean() { on = false; cam = "menu"; shot = from = star = null; push = night = 0; S.eye = null; S.noFit = false; boards = []; floats = []; for (const p of K.players.values()) { p.hold = p.plan = p.arc = p.tip = null; if (p.fig) p.fig.rate = .07; } wipe(); }
  function left(p) {      // somebody goes away for good in the middle of it
    if (!R || !["intro", "countdown", "play"].includes(K.phase)) return; for (const b of boards) { b.lasers = b.lasers.filter(l => l.p !== p); if (!vs) b.team = b.team.filter(q => q !== p); } if (!K.team.length) K.toMenu(); else if (vs) finish(true);
  }
  async function play(team) {
    const o = K.opts, mix = shuffle(["stars", "swing", "dark"]); vs = team.length === 2 && o.duo === "vs"; round = 0; used = used.slice(-6); twists = vs ? ["", ...mix, ...mix] : ["", ...mix, "boss"]; joy = 0; for (const p of team) { zero(p); p.score = 0; }
    place(o.place === "auto" ? pick([0, 1, 2].filter(k => k !== lastPlace)) : +o.place); S.noFit = true; S.offset(0, 0, true); S.handheld(0); R.lit(); X.air(...AIR[lastPlace]); await newRound();
  }
  async function newRound() {
    round++; roundT = 0; floats = []; star = null; on = false; const first = round === 1, old = boards[0], lv = LEVELS[K.opts.level], team = K.team, shape = newShape(used), food = pick(FOODS.filter(f => !old || f !== old.food)), n = vs ? lv.n[2] : lv.n[round - 1], hearts = !vs && !first ? Math.min(3, old.hearts + 1) : 3; cam = "play";
    used.push(shape.name); if (used.length > 9) used.shift(); twist = twists[round - 1] || ""; boards = vs ? team.map(p => makeBoard([p], shape, food, n, lv, 3)) : [makeBoard([...team], shape, food, n, lv, hearts)];
    if (vs) { const [a, b] = boards; b.foes = a.foes.map(f => Object.assign({}, f)); b.stars = a.stars.map(s => Object.assign({}, s)); b.giftAt = a.giftAt; }      // a fair start: the same creatures in the same places
    wishes = Array.from({ length: 14 }, () => pick(Object.keys(WISHES))); goTo(first ? "open" : "next", first ? 0 : 1);
    for (const p of team) { Object.assign(p, { hold: null, plan: null, cool: 0, combo: 0, fast: 0, warn: 0, ai: null, x: 0, y: 0, dx: 0, dy: 0 }); post(p, !first); K.tell(p, { t: "q", k: "cut", ti: food.name + " على شكل " + shape.name, mi: vs ? "وجّهوا لنص لوحتكم" : "وجّهوا لنص الشاشة", v: [36 * unitPx() * RX() / W, 36 * unitPx() * RY / W] }); state(p); }
    if (!first) { K.phase = "intro"; K.refresh(); } K.ribbon(twist ? TWISTS[twist][0] : food.name + "!", twist ? TWISTS[twist][1] : "على شكل " + shape.name, 1800); await S.wait(2.15); if (K.phase !== "intro") return;
    K.count(() => { on = true; }, "قصّوا!", first ? vs ? "وجّهوا جوالاتكم لنص لوحتكم" : "وجّهوا جوالاتكم لنص الشاشة" : food.name + " على شكل " + shape.name);
  }
  function winBoard(b, p) {
    b.state = "won"; b.heat = .9; b.lasers = []; b.wish = null; b.joy = 9; A.win(); A.burp(); S.shake(.35); FX.won(b); joy = 1; const bonus = b.hearts * 50 + Math.max(0, Math.round(60 - roundT)) * 2; for (const q of b.team) { q.score += Math.round(bonus / b.team.length); told(q, { r: "won" }); }
    if (vs) { b.team[0].wins++; const o = boards.find(x => x !== b); o.state = "late"; o.lasers = []; o.sad = 9; endRound("وحش " + p.name + " شبع أول!", p.color, tally(), b); }
    else endRound(pick(["شبع الوحش!", "قصّ نظيف!", "خلّصتوا الشكل!"]), "#ffc23d", "+" + pointsN(bonus) + " · باقي " + ["", "قلب واحد", "قلبين", "3 قلوب"][b.hearts], b);
  }
  function loseBoard(b) {
    b.state = "lost"; b.lasers = []; b.heat = .9; b.wish = null; b.sad = 9; A.lose(); for (const q of b.team) told(q, { r: "lost" }); for (const f of b.foes) f.laugh = 9;
    if (vs) { const o = boards.find(x => x !== b); o.state = "won"; o.lasers = []; o.wish = null; o.joy = 9; o.team[0].wins++; FX.won(o); joy = 1; endRound(o.team[0].name + " يفوز بالشكل!", o.team[0].color, "خلصت قلوب " + b.team[0].name + " · " + tally(), o); } else endRound("خلصت القلوب!", "#ff6b6b", "الوحش باقي جوعان", b);
  }
  function timeUp() {
    const [a, b] = boards.slice().sort((p, q) => p.area - q.area), won = b.area - a.area > .005; for (const x of boards) { x.state = "late"; x.lasers = []; x.wish = null; } if (won) { a.team[0].wins++; a.state = "won"; a.joy = 9; b.sad = 9; FX.won(a); joy = 1; }
    say("timeup", { chance: .7 }); A.win(); endRound(won ? "وحش " + a.team[0].name + " أكل أكثر!" : "تعادل!", won ? a.team[0].color : "", "خلص الوقت · " + tally(), won ? a : null);
  }
  const tally = () => K.team.map(p => p.name + " " + p.wins).join(" - ");
  function endRound(title, color, sub, b) { on = false; star = b; for (const p of K.team) { p.hold = p.plan = null; state(p); } K.big(title, sub, color, 2900); goTo("end", .9); for (const p of K.team) after(p); S.soon(3.5, next); }      // star: the board the camera goes to
  function next() { const b = boards[0]; if (!K.team.length) return K.toMenu(); if (vs ? Math.max(...K.team.map(p => p.wins)) < 2 && round < ROUNDS : b.state === "won" && round < ROUNDS) newRound(); else finish(vs || b.state === "won"); }
  function finish(won) {
    const o = K.opts, l = [...K.team].sort((a, b) => b.wins - a.wins || b.score - a.score), duo = l.length > 1, note = p => cutsN(p.cuts) + " · " + touchesN(p.hits), hearts = boards[0] ? boards[0].hearts : 1, mine = (vs ? l.map(boardOf) : boards).map(b => ({ col: vs ? hex(b.team[0].color) : 0x8a5bff, full: fullOf(b), joy: vs ? b.team[0].wins === l[0].wins : won, two: !vs && duo })); on = false; for (const p of l) { p.hold = null; K.tell(p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" }); }
    const B = X.most("best", .05), C = X.most("fine", 1), calm = p => p.cuts > 3 && !p.hits ? p.cuts : 0, D = X.most(calm, 1), awards = duo ? [X.award("🍽️", "أكبر لقمة", B, B && Math.round(B.best * 100) + "% بقصّة وحدة"), X.award("✂️", "على الشعرة", C, C && arNum(C.fine, "مرة", "مرتين", "مرات", "مرة")), X.award("🧊", "يد ثابتة", D, D && cutsN(D.cuts) + " بدون لمسة")] : [];
    if (vs) X.over({ rows: l.map(p => ({ p, score: p.wins, note: note(p) + " · " + pointsN(p.score) })), tie: duo && l[0].wins === l[1].wins, awards });
    else {
      const sum = l.reduce((s, p) => s + p.score, 0), key = "sliceBest" + o.level, old = +(localStorage.getItem(key) || 0), rec = sum > old, done = won ? ROUNDS : round - 1, sub = (won ? "خلّصتوا الخمسة أشكال" : "خلّصتوا " + done + " من " + ROUNDS) + " · " + (rec ? "رقم قياسي جديد: " + pointsN(sum) : "أعلى نتيجة هنا " + pointsN(old)), title = won ? ["", "كسبتوا على الحافة!", "قصّ محترف!", "ملوك القص!"][clamp(hearts, 1, 3)] : "وصلتوا للشكل " + round, rows = l.map(p => ({ p, score: p.score, note: note(p) })); if (rec) try { localStorage.setItem(key, sum); } catch (_) { void _; }
      if (duo) X.overTeam({ won, title, sub, rows, awards }); else X.over({ rows, title, sub, tie: false, prize: won || rec && done > 0 });
    }
    scenery(mine);
  }
  // the end: the monsters stand beside the winners, full or still hungry
  function scenery(L) { twist = ""; round = 1; boards = L.map((q, i) => Object.assign(makeBoard([], newShape([]), pick(FOODS), 0, LEVELS.easy, 3), { col: q.col, x: 0, bare: true, mon: [q.two ? 2.85 : L.length < 2 ? 2.55 : i ? 3.2 : -2.7, -.4], shown: q.full, area: lerp(1, LEVELS.easy.goal, q.full), joy: q.joy ? 1e9 : 0, sad: q.joy ? 0 : 1e9 })); }

  // ------------------------------------------------------------------ the creatures
  function moveFoe(b, f, dt) {
    f.sq = Math.max(0, f.sq - dt * 5); f.laugh = Math.max(0, f.laugh - dt); if (b.freeze > 0) return; let v = f.v * b.angry * (b.rage > 0 ? 1.8 : 1);
    if (f.kind === "hop") { f.hop -= dt; f.warn = f.hop < .45 ? 1 : 0; if (f.hop <= 0) { f.a = rnd(0, TAU); f.hop = rnd(1.8, 3.4); f.dash = .5; f.warn = 0; } if (f.warn) v *= .25; if (f.dash > 0) { f.dash -= dt; v *= 1.9; } }      // dashes off in a new direction every now and then, after a short warning
    if (f.kind === "chase" && b.lasers.length) { const c = pt(b.lasers[0], b.lasers[0].t), w = Math.atan2(c[1] - f.y, c[0] - f.x) - f.a; f.a += clamp(Math.atan2(Math.sin(w), Math.cos(w)), -2.4 * dt, 2.4 * dt); }      // drawn to the laser
    const steps = Math.max(1, Math.ceil(v * dt / (f.r * .3 + .002))), P = f.piece;
    for (let s = 0; s < steps; s++) {
      let vx = Math.cos(f.a), vy = Math.sin(f.a), hit = false; const ox = f.x, oy = f.y; f.x += vx * v * dt / steps; f.y += vy * v * dt / steps;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], c = P[(i + 1) % P.length], ex = c[0] - a[0], ey = c[1] - a[1], t = clamp(((f.x - a[0]) * ex + (f.y - a[1]) * ey) / (ex * ex + ey * ey || 1e-9), 0, 1); let nx = f.x - a[0] - ex * t, ny = f.y - a[1] - ey * t; const d = Math.hypot(nx, ny); if (d >= f.r || d < 1e-6) continue;
        nx /= d; ny /= d; f.x += nx * (f.r - d) * .6; f.y += ny * (f.r - d) * .6; const k = vx * nx + vy * ny; if (k < 0) { vx -= 2 * k * nx; vy -= 2 * k * ny; hit = true; }
      }
      if (!inside(P, f.x, f.y)) { f.x = ox; f.y = oy; if (!inside(P, ox, oy)) { f.x = f.room.x; f.y = f.room.y; } vx = f.room.x - f.x + .001; vy = f.room.y - f.y; hit = true; }      // squeezed out of a corner: back in, heading for the open middle
      if (hit) { f.a = Math.atan2(vy, vx) + rnd(-.12, .12); if (f.sq < .2 && running()) A.bounce(); f.sq = Math.max(f.sq, .6); }
    }
  }
  function stepBoard(b, dt) {
    let slow = 1; const real = dt;      // a breath of slow motion when the laser is about to touch
    for (const l of b.lasers) { const a = pt(l, l.t0), c = pt(l, l.t); for (const f of b.foes) if (segDist(f.x, f.y, a[0], a[1], c[0], c[1]) < f.r + .09) slow = .5; }
    b.close = slow < 1; if (b.heat > 0) { b.heat -= dt; slow = Math.min(slow, .35); } dt *= slow; const live = on && K.phase === "play" && b.state === "play"; if (live || K.phase === "setup") for (const f of b.foes) moveFoe(b, f, dt); else for (const f of b.foes) f.laugh = Math.max(0, f.laugh - real);
    if (live || K.phase === "countdown") b.t += dt; b.kick *= Math.exp(-real * 2.6); b.rot = b.swing * Math.sin(b.t * 1.25) * Math.min(1, b.t * .4) + b.kick * Math.sin(clock * 11);
    for (const f of b.falls) { const was = f.t; f.t += real; if (was < FALL && f.t >= FALL) { b.chew = .62; A.nom(); FX.eaten(b); } } b.falls = b.falls.filter(f => f.t < FALL); for (const u of b.burns) u.t += real; b.burns = b.burns.filter(u => u.t < .6); for (const k of ["chew", "joy", "sad"]) b[k] = Math.max(0, b[k] - real);
    b.shown += (fullOf(b) - b.shown) * Math.min(1, real * 5); b.flash = Math.max(0, b.flash - real * 2.4); b.shake = Math.max(0, b.shake - real * 3); if (!live) return;
    b.freeze = Math.max(0, b.freeze - dt); b.rage = Math.max(0, b.rage - dt); b.angry = Math.min(1.45, 1 + Math.max(0, b.t - 20) * .008);
    for (const l of b.lasers.slice()) {
      l.t = Math.min(l.t1, l.t + l.v * dt); const a = pt(l, l.t0), c = pt(l, l.t); let dead = null; for (const f of b.foes) { const d = segDist(f.x, f.y, a[0], a[1], c[0], c[1]) - f.r * .9; l.near = Math.min(l.near, d); if (d < 0) dead = f; }
      FX.spark(b, c); if (dead || l.t >= l.t1) { b.lasers.splice(b.lasers.indexOf(l), 1); if (dead) hurt(b, l, dead); else finishCut(b, l); if (b.state !== "play") return; }
    }
    b.giftAt -= dt; if (b.giftAt <= 0 && !b.gifts.length) { const ks = ["ice", "bolt", "ice", "bolt"]; if (b.hearts < 3) ks.push("heart", "heart"); if (vs) ks.push("fire", "fire", "fire"); const s = free(b, .08); b.gifts.push({ k: pick(ks), x: s.x, y: s.y, t: 0 }); b.giftAt = rnd(9, 14); A.come(); }
    for (const u of b.gifts) u.t += dt; b.gifts = b.gifts.filter(u => u.t < 10 && b.pieces.some(q => inside(q, u.x, u.y)));
    if (b.wish) { b.wish.t += dt; if (b.wish.t > WISH_SECS) { b.wish = null; b.wishAt = rnd(5, 8); } } else if ((b.wishAt -= dt) <= 0) { let k = wishes[b.wishN++ % wishes.length] || "small"; if (k === "big" && b.area < .5) k = "quick"; b.wish = { k, t: 0, n: 0 }; A.wish(); }
  }

  // ------------------------------------------------------------------ the computer players: they look for a good line, point at its beginning, draw it to the end and wait until nobody stands on it
  function search(b, B) {
    let best = null; for (let i = 0, k = 0; i < 40 && k < B.tries; i++) {
      const m = free({ pieces: b.pieces, foes: [] }, .02), a = rnd(0, TAU), d = [Math.cos(a), Math.sin(a)], L = lineOf([m.x - d[0] * 2.6, m.y - d[1] * 2.6], [m.x + d[0] * 2.6, m.y + d[1] * 2.6]); let t0 = 99, t1 = -99; for (const q of b.pieces) for (const [u, o] of spans(mark(q, L), L, 0, L.len)) { t0 = Math.min(t0, u.t); t1 = Math.max(t1, o.t); } if (t1 <= t0) continue;
      const c = { L, t0, t1 }, { part, keep } = split(b, c); if (!keep.length || part < .012) continue; k++; const room = Math.min(...b.foes.map(f => gap(b, c, f))), w = b.wish ? b.wish.k : "", v = Math.min(part, 2 * (B.want || 1) - part) + Math.min(.1, room * .3) + (room < .04 ? -.3 : 0) + (w === "big" && part >= .17 ? .12 : w === "small" && part < .075 ? .12 : 0); if (!best || v > best.v) best = { v, a: pt(c, t0 - .13), z: pt(c, t1 + .13), c };
    } return best;
  }
  function clearOf(b, c, f, secs, care) {      // will this creature stay off the line until the laser is through? The good ones look where it is heading
    const near = gap(b, c, f); if (b.freeze > 0) return near > .02; const v = f.v * b.angry * (b.rage > 0 ? 1.8 : 1) * secs; if (near > .05 + v) return true; if (care < 1) return near > .03 + v * care; if (near < .05 || f.kind === "hop" && f.hop < secs + .2 || f.kind === "chase" && near < .06 + v * .6) return false;
    const a = pt(c, c.t0); for (let k = 1; k <= 8; k++) { const z = pt(c, lerp(c.t0, c.t1, k / 8)), x = f.x + Math.cos(f.a) * v * k / 8, y = f.y + Math.sin(f.a) * v * k / 8; if (!inside(f.piece, x, y)) return near > .05 + v * (1 - k / 9); if (segDist(x, y, a[0], a[1], z[0], z[1]) < f.r * 1.15 + .03) return false; } return true;
  }
  function robot(p, dt) {
    const b = boardOf(p), B = BOT[K.opts.level], q = p.ai ||= { at: clock + rnd(...B.think), go: null, step: 0, slip: false, till: 0 }; if (!b || b.state !== "play" || b.lasers.some(l => l.p === p)) { p.hold = null; q.go = null; return; }
    if (!q.go) { if (clock < q.at) return; q.go = search(b, B); q.step = 0; q.slip = Math.random() < B.slip; if (!q.go) { q.at = clock + .5; return; } }
    const [tx, ty] = onBoard(b, ...(q.step ? q.go.z : q.go.a)), dx = clamp(tx, -RX() * 1.1, RX() * 1.1) - p.x, dy = clamp(ty, -RY * 1.1, RY * 1.1) - p.y, d = Math.hypot(dx, dy), go = Math.min(d, Math.min(B.v, d * 7 + .25) * dt); if (d > .001) { p.x += dx / d * go; p.y += dy / d * go; } if (d > .04) return;
    if (!q.step) { down(p); if (p.hold) { q.step = 1; q.till = clock + B.wait * rnd(.8, 1.2); } return; }
    const c = plan(b, p), drop = () => { p.hold = null; q.go = null; q.at = clock + rnd(...B.think) * .4; }; if (!c) return drop(); const secs = (c.t1 - c.t0) / b.laser, safe = b.foes.every(f => clearOf(b, c, f, secs, B.care));
    if (safe || q.slip && !risky(b, c)) { up(p); q.go = null; q.at = clock + rnd(...B.think); } else if (clock > q.till) drop();
  }

  // ------------------------------------------------------------------ the cutters: the players' own characters with a laser stick, one at each side of the board or beside the own monster
  const E = { m: new THREE.Matrix4(), x: v3(), y: v3(), z: v3(), v: v3() }, held = (b, d) => { E.z.set(...d).normalize(); E.x.set(0, .3, -1).cross(E.z).normalize(); E.y.crossVectors(E.z, E.x); b.handQ.L = (b.handQ.L || new THREE.Quaternion()).setFromRotationMatrix(E.m.makeBasis(E.x, E.y, E.z)); };
  function equip(p) {
    const f = p.fig, { G } = S, o = f.gear = new THREE.Group(), c = hex(p.color), r = [Math.PI / 2, 0, 0]; S.solid([[G.cyl(.056, .066, .34, 14), [0x3a1d10, 0x7a4526], [0, 0, .05], r], [G.cyl(.078, .078, .075, 14), c, [0, 0, .17], r], [G.cyl(.078, .078, .05, 14), c, [0, 0, -.1], r], [G.cyl(.026, .06, .13, 14), 0xdfe6ee, [0, 0, .28], r], [G.ball(.042, 10), 0xffffff, [0, 0, .37]]], { to: o });
    f.hold(o, "L", [0, 0, 0]); if (["countdown", "intro", "play"].includes(K.phase) && K.team.includes(p)) post(p);
  }
  // in the menu: the stick in the hand, like a magic wand
  function rest(p) { return (b, t, dt) => { const ok = p.ready && !p.bot; (ok ? Acts.cheer : Acts.idle)(b, t, dt); if (!ok) b.put("aL", .4, .53 + Math.sin(t * 1.9) * .012, .24); held(b, ok ? [.1, 1, .1] : [.3, .9, .35]); }; }
  const home = p => { if (!vs) return [K.team.indexOf(p) > 0 ? 4.75 : -4.75, 1.1, 1.55]; const b = boardOf(p), x = b ? xOf(b) : 0; return [x + (x > 0 ? 2.25 : -2.25), .95, 1.12]; };
  function post(p, walk) {
    const f = p.fig; if (!f) return; const [x, z, size] = home(p), side = x > 0 ? -1 : 1, act = (b, t, dt) => pose(p, b, t, dt); p.arc = { up: 0, d: [.55, .5, .67], x }; f.size = size; f.root.scale.set(size * side, size, size); if (f.name) f.name.visible = false; f.feel("happy");
    if (walk) { X.walk(f, [x, 0, z], .8, TURN * side, act).then(() => { f.rate = .035; }); f.act = Acts.run; return; } f.root.position.set(x, 0, z); f.root.rotation.set(0, TURN * side, 0); f.rate = .035; f.act = act;
  }
  function pose(p, b, t, dt) {
    const q = p.arc, r = b.root, board = boardOf(p); if (!q || !board) return Acts.idle(b, t, dt); const [hx, hz, size] = home(p), side = hx > 0 ? -1 : 1, l = board.lasers.find(o => o.p === p), ouch = clock - p.ouch, sore = ouch < 1.2 ? 1 - ouch / 1.2 : 0;
    q.up += ((["countdown", "play"].includes(K.phase) ? 1 : .35) - q.up) * ease(dt, 7); q.x += (hx - q.x) * ease(dt, 6); r.position.set(q.x + Math.sin(t * 70) * .05 * sore, 0, hz); r.scale.set(size * side, size, size); r.rotation.y = TURN * side;
    const T = l ? world(board, ...pt(l, l.t)) : p.slab ? world(board, p.dx, p.dy) : [xOf(board) + p.dx * UNIT, -HALF, Z0 - p.dy * UNIT], wx = (T[0] - q.x) * side, wy = T[2] - .62 * size, wz = -T[1] - hz, c = Math.cos(TURN), s = Math.sin(TURN), to = unit([wx * c - wz * s, wy, wx * s + wz * c]); q.d = unit(mixv(q.d, to, ease(dt, 20)));
    const d = unit(mixv([.62, .2, .72], q.d, q.up)), far = lerp(.24, .34, q.up) + (l ? .05 + Math.sin(t * 60) * .008 : p.hold ? .03 : 0), hand = [.2 + d[0] * far, .6 + d[1] * far, .16 + d[2] * far]; held(b, d); b.reset();
    b.q[1] = .42 + Math.sin(t * 2.6) * .007 - sore * .05; b.q[3] = -.05 * q.up + sore * .2; b.q[4] = clamp(Math.atan2(d[0], Math.max(.2, d[2])) * .18, -.2, .3); b.q[5] = (p.hold || l ? .07 : .03) * q.up; b.q[6] = clamp(-d[1] * .62, -.55, .3) * q.up + sore * .35; b.q[7] = clamp(Math.atan2(d[0], Math.max(.05, d[2])), -.3, 1.2) * .3; b.q[8] = Math.sin(t * 40) * .12 * sore;
    b.set("fL", .17, .08, .05).set("fR", -.17, .08, -.05); b.put("aL", ...hand); b.put("aR", -.34, .47 + Math.sin(t * 2.6) * .01 + sore * .2, .12 + (p.hold || l ? .06 : 0));
  }
  function after(p) {      // a round is over: those whose monster is full run to it, the others hang their heads
    const f = p.fig, b = boardOf(p); if (!f || !b) return; f.rate = .07; const won = b.state === "won", x = xOf(b), to = f.root.position.x > x ? 1 : -1, act = (o, t, dt) => { (won ? Acts.cheer : b.state === "lost" || b.sad > 0 ? Acts.sad : Acts.idle)(o, t, dt); held(o, won ? [.1, 1, .1] : [.5, -.5, .6]); }; f.feel(won ? "joy" : "sad", 6);
    if (won || !vs) { X.walk(f, [x + to * (1.1 + .78 * f.size), 0, 2], .8, -to * .25, act); f.act = Acts.run; } else f.act = act;
  }
  function gear() { for (const p of K.players.values()) { const f = p.fig; if (!f) continue; if (!f.gear) equip(p); if (cam === "play" && f.root.visible && f.grip.L) { E.v.set(0, 0, .38).applyMatrix4(f.grip.L).applyMatrix4(f.root.matrixWorld); p.tip = R.project(E.v.x, -E.v.z, E.v.y); } } }

  // ------------------------------------------------------------------ the camera
  const tall = () => Math.max(8.45, (vs ? 14.3 : 13.4) * H / W), unitPx = () => UNIT * H / tall(), xOf = b => b.x !== undefined ? b.x : vs ? (boards.indexOf(b) > 0 ? 1 : -1) * tall() * W / H / 4 : 0;      // how many metres the picture is high where the food hangs; pixels of one unit of a shape; the first player is on the left, like the cards at the top
  const goTo = (name, secs) => { if (shot && shot.name === name) return; from = shot ? shot.now : null; shot = { name, t: 0, now: from }; cutT = 0; cutD = from ? secs : 0; };
  function camera(dt) {
    if (cam !== "play" || !shot) return; if (shot.name !== "end" && K.phase === "play") goTo("play", .4); shot.t += dt; cutT += dt; const t = shot.t, D = tall() / TV / 2, z = Z0 - .5, F = { pos: [0, -D, z + .25], at: [0, 0, z], fov: FOV }, hot = !vs && boards.some(b => b.close && b.state === "play"); push += ((hot ? 1 : 0) - push) * ease(dt, 7); let c;
    if (shot.name === "open") { const u = soft((t - .5) / 2.6); c = { pos: mixv([-2, -8.6, 1.5], F.pos, u), at: mixv([0, -.6, 1.9], F.at, soft((t - .3) / 2)), fov: lerp(vs ? 66 : 56, F.fov, u) }; }
    else if (shot.name === "end" && star) { const x = xOf(star), a = Math.sin(t * .8) * .25 - .08; c = { pos: [x + Math.sin(a) * 7.4, -.9 - Math.cos(a) * 7.4, 2.5], at: [x, -.9, 2.45], fov: 40 }; }
    else c = { pos: [Math.sin(clock * .35) * .5, F.pos[1], F.pos[2] + Math.sin(clock * .27) * .2], at: F.at, fov: F.fov * (1 - push * .05) };
    if (cutT < cutD && from) { const k = soft(cutT / cutD); c = { pos: mixv(from.pos, c.pos, k), at: mixv(from.at, c.at, k), fov: lerp(from.fov, c.fov, k) }; } shot.now = c; R.look(c);
  }

  // ------------------------------------------------------------------ over the picture: lines, lasers, darkness, how full the monster is, what it asks for
  const OFF = { x: -99, y: -99, k: 1 }, pxOn = (b, x, y) => R.project(...world(b, x, y)) || OFF, pxAt = (b, x, y) => R.project(xOf(b) + x * UNIT, -HALF, Z0 - y * UNIT) || OFF, pxOf = (b, p) => (p.slab ? pxOn : pxAt)(b, p.dx, p.dy);
  const line = (a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }, dot = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }, box = (x, y, w, h, r, c) => { g.fillStyle = c; rr0(g, x, y, w, h, r); g.fill(); }, path = (b, poly) => { g.beginPath(); poly.forEach((v, i) => { const p = pxOn(b, v[0], v[1]); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.closePath(); };
  function word(t, x, y, px, c, q = {}) { const F = q.bold ? BOLD : FONT; g.font = F(px); if (q.max) { const w = g.measureText(t).width; if (w > q.max) { px *= q.max / w; g.font = F(px); } } g.textAlign = "center"; g.textBaseline = "middle"; g.direction = /[\u0600-\u06ff]/.test(t) ? "rtl" : "ltr"; if (!q.bold) y += px * .06; if (!q.flat) { g.lineJoin = "round"; g.lineWidth = px * .24; g.strokeStyle = INK; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); }
  function wipe() { if (!clear) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, OV.width, OV.height); clear = true; } }
  function aiming(b, p) {      // the line, what would drop with it, and the ring that the phone moves (the same ring as in the other games)
    const u = U, c = p.plan, q = pxOf(b, p), col = p.color; g.lineCap = "round"; if (p.tip && night < .5) { g.globalAlpha = p.hold ? .4 : .2; line(p.tip, q, col, 5 * u); line(p.tip, q, "#fff", 1.6 * u); g.globalAlpha = 1; }
    if (p.hold) {
      const h = pxOn(b, p.hold.x, p.hold.y); if (c) {
        const { gone, part } = split(b, c), bad = risky(b, c), cc = bad ? "#ff3b4e" : col, a = pxOn(b, ...pt(c, c.t0)), z = pxOn(b, ...pt(c, c.t1)); if (night < .5) for (const o of gone) { path(b, o); g.fillStyle = cc + "66"; g.fill(); g.strokeStyle = cc; g.lineWidth = 3 * u; g.stroke(); }
        line(h, q, "rgba(255,255,255,.7)", 2.5 * u); g.setLineDash([15 * u, 13 * u]); g.lineDashOffset = -clock * 70 * u; line(a, z, "rgba(20,8,2,.85)", 10 * u); line(a, z, bad ? "#ff3b4e" : "#fff", 5.5 * u); g.setLineDash([]); dot(a, 12 * u, INK); dot(a, 8 * u, cc); dot(z, 9 * u, INK); dot(z, 5.5 * u, cc);
        if (part > .004) { const o = gone.reduce((m, n) => areaOf(n) > areaOf(m) ? n : m), m = pxOn(b, ...centroid(o)); word("+" + Math.max(1, Math.min(Math.round(part / (1 - b.goal) * 100), 100 - Math.round(fullOf(b) * 100))) + "%", m.x, m.y, 34 * u, "#fff"); } else word("ما تطيح قطعة", (a.x + z.x) / 2, (a.y + z.y) / 2 - 26 * u, 22 * u, "#ffe0b0"); if (bad) word("انتبهوا!", (a.x + z.x) / 2, Math.min(a.y, z.y) - 30 * u, 34 * u, "#ff6b78");
      } else line(h, q, "rgba(255,255,255,.7)", 2.5 * u); dot(h, 10 * u, INK); dot(h, 7 * u, col);
    }
    const r = (p.hold ? 17 : 24) * u, c2 = p.fast > 0 ? "#ffc23d" : col; g.globalAlpha = K.away(p) ? 0 : p.cool > clock ? .45 : 1; for (const [w, cc] of [[8.5 * u, "rgba(20,8,2,.6)"], [4.6 * u, c2]]) { g.strokeStyle = cc; g.lineWidth = w; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + (p.hold ? clock * 5 : 0); g.moveTo(q.x + Math.cos(a) * (r - 6 * u), q.y + Math.sin(a) * (r - 6 * u)); g.lineTo(q.x + Math.cos(a) * (r + 9 * u), q.y + Math.sin(a) * (r + 9 * u)); } g.stroke(); } dot(q, 4.4 * u, "#fff"); if (b.team.length > 1) word(p.name, q.x, q.y - r - 24 * u, 24 * u, col); g.globalAlpha = 1;
  }
  function laser(b, l) {
    const u = U, a = pxOn(b, ...pt(l, l.t0)), c = pxOn(b, ...pt(l, l.t)), z = pxOn(b, ...pt(l, l.t1)), col = l.p.color; g.lineCap = "round"; g.setLineDash([4 * u, 12 * u]); line(c, z, "rgba(255,255,255,.7)", 3 * u); g.setLineDash([]);
    g.globalCompositeOperation = "lighter"; line(a, c, col + "44", 32 * u); line(a, c, col + "88", 17 * u); if (l.p.tip) { line(l.p.tip, c, col + "55", 22 * u); dot(l.p.tip, 13 * u, col + "88"); } g.globalCompositeOperation = "source-over"; if (l.p.tip) { line(l.p.tip, c, col, 7 * u); line(l.p.tip, c, "#fff", 3 * u); dot(l.p.tip, 6 * u, "#fff"); } line(a, c, col, 10 * u); line(a, c, "#fff", 4.5 * u); dot(c, (11 + Math.sin(clock * 60) * 3) * u, "#fff");
  }
  function darkness() {      // the lights are out: every ring is a torch, and mouths shine
    const w = shade.width = Math.ceil(W / 3), h = shade.height = Math.ceil(H / 3), s = shade.getContext("2d"), r = unitPx(), hole = (p, r, k = 1) => { const q = s.createRadialGradient(p.x / 3, p.y / 3, 0, p.x / 3, p.y / 3, r / 3); q.addColorStop(0, "rgba(0,0,0," + k + ")"); q.addColorStop(.62, "rgba(0,0,0," + k * .92 + ")"); q.addColorStop(1, "rgba(0,0,0,0)"); s.fillStyle = q; s.fillRect(0, 0, w, h); };
    s.fillStyle = "rgba(8,5,28," + night * (K.opts.level === "easy" ? .8 : .9) + ")"; s.fillRect(0, 0, w, h); s.globalCompositeOperation = "destination-out"; for (const b of boards) { for (const p of b.team) { hole(pxOf(b, p), r * .62); if (p.tip) hole({ x: p.tip.x, y: p.tip.y + r * .1 }, r * .42, .7); } for (const l of b.lasers) for (let t = l.t0; t < l.t; t += .2) hole(pxOn(b, ...pt(l, t)), r * .3, .6); if (b.falls.length || b.chew > 0) hole(R.project(xOf(b), -1, 1.2) || OFF, r * .7, .8); for (const f of b.foes) if (f.laugh > 0) hole(pxOn(b, f.x, f.y), r * .3); }
    g.imageSmoothingEnabled = true; g.drawImage(shade, 0, 0, W, H); g.globalAlpha = night; g.strokeStyle = "#ffe66a"; g.lineCap = "round"; for (const b of boards) for (const f of b.foes) { const p = pxOn(b, f.x, f.y), k = f.r * r * .3; g.lineWidth = k * .55; g.beginPath(); g.arc(p.x, p.y - k * .4, k * 1.5, .35, Math.PI - .35); g.stroke(); } g.globalAlpha = 1;
  }
  function gauge(b) {      // the monster's belly: when the glass is full, the shape is done
    const u = U, i = boards.indexOf(b), x = vs ? i ? W - 44 * u : 44 * u : (R.project(1.26 * UNIT + .5, 0, Z0) || { x: W * .77 }).x + 30 * u, w = 34 * u, y0 = 172 * u, y1 = H - 214 * u, h = y1 - y0, v = clamp(b.shown, 0, 1), full = v > .995; box(x - w / 2 - 6 * u, y0 - 6 * u, w + 12 * u, h + 12 * u, w * .7, INK); box(x - w / 2, y0, w, h, w * .5, "#5a3a28"); g.save(); rr0(g, x - w / 2, y0, w, h, w * .5); g.clip();
    const q = g.createLinearGradient(0, y1, 0, y0); q.addColorStop(0, "#ff7a1a"); q.addColorStop(.6, "#ffc23d"); q.addColorStop(1, "#57d16b"); g.fillStyle = q; const top = y1 - v * h; g.beginPath(); g.moveTo(x - w, y1); for (let k = 0; k <= 8; k++) g.lineTo(x - w / 2 + k / 8 * w, top + Math.sin(clock * 5 + k * .9) * 3 * u * (full ? 0 : 1)); g.lineTo(x + w, y1); g.fill(); g.fillStyle = "rgba(255,255,255,.26)"; g.fillRect(x - w * .32, y0, w * .16, h); g.restore();
    for (const k of [.25, .5, .75]) line({ x: x - w / 2 + 3 * u, y: y1 - k * h }, { x: x - w * .12, y: y1 - k * h }, "rgba(255,255,255,.5)", 3 * u); word(full ? "شبعان!" : "الشبع", x, y0 - 27 * u, 25 * u, full ? "#8dff9e" : "#fff4e4", { max: 76 * u }); word(Math.round(v * 100) + "%", x, clamp(top, y0 + 14 * u, y1 - 14 * u), 25 * u * (full ? 1.1 : 1), "#fff");
  }
  function bubble(b) {      // what the monster asks for
    const q = b.wish; if (!q) return; const u = U, m = R.project(xOf(b), -1, 1.62); if (!m) return; const [t, s] = WISHES[q.k], dir = vs && boards.indexOf(b) > 0 ? -1 : 1, w = (vs ? 206 : 218) * u, h = 80 * u, k = soft(q.t * 5), x = m.x + dir * (vs ? 104 : 118) * u - (dir < 0 ? w : 0), y = Math.min(H - h - 16 * u, m.y - 6 * u), e = dir > 0 ? x : x + w; g.save(); g.translate(e, y + h / 2); g.scale(k, k); g.translate(-e, -y - h / 2);
    const tail = (d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(e - dir * (20 + d) * u, y + h * .6); g.lineTo(e + dir * 16 * u, y + h * .3 - d * u); g.lineTo(e + dir * 16 * u, y + h * .68 + d * u); g.fill(); }; tail(7, INK); box(x - 4.5 * u, y - 4.5 * u, w + 9 * u, h + 9 * u, 23 * u, INK); tail(0, "#fff4e4"); box(x, y, w, h, 19 * u, "#fff4e4");
    word(t, x + w / 2, y + 25 * u, 29 * u, "#d8430c", { flat: 1, max: w * .92 }); word(s, x + w / 2, y + 52 * u, 20 * u, INK, { flat: 1, bold: 1, max: w * .92 }); box(x + 16 * u, y + h - 13 * u, w - 32 * u, 6 * u, 3 * u, "#ecd3b4"); box(x + 16 * u, y + h - 13 * u, Math.max(6 * u, (w - 32 * u) * clamp(1 - q.t / WISH_SECS, 0, 1)), 6 * u, 3 * u, "#ff7a1a"); g.restore();
  }
  function drawing(dt) {
    const show = cam === "play" && ["countdown", "play"].includes(K.phase), play = show && (on || K.phase === "countdown"); night += ((twist === "dark" && play ? 1 : 0) - night) * ease(dt, 3); if (!show) { wipe(); return; }
    const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(W * d), h = Math.round(H * d); if (OV.width !== w || OV.height !== h) { OV.width = w; OV.height = h; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); clear = false; if (play && night < .5) { g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2 * U; for (const b of boards) for (const q of b.pieces) { path(b, q); g.stroke(); } } if (night > .02) darkness(); g.lineCap = "round";
    for (const b of boards) { for (const q of b.burns) { g.globalAlpha = 1 - q.t / .6; line(pxOn(b, ...q.a), pxOn(b, ...q.b), "#ffe9b0", (10 - q.t * 12) * U); g.globalAlpha = 1; } for (const l of b.lasers) laser(b, l); if (play) for (const p of b.team) if (!K.away(p)) aiming(b, p); } if (play) for (const b of boards) { gauge(b); bubble(b); }
    if (on) for (const f of floats) { const p = pxOn(f.b, f.x, f.y); g.globalAlpha = clamp(2.6 - f.t * 2, 0, 1); word(f.text, clamp(p.x, 120 * U, W - 120 * U), p.y - f.t * 70 * U, 34 * U * f.size * Math.min(1, .5 + f.t * 4), f.color); } g.globalAlpha = 1;
    boards.forEach((b, i) => { if (b.flash > 0) { g.globalAlpha = b.flash * .34; g.fillStyle = "#ff1f3d"; g.fillRect(vs && i ? W / 2 : 0, 0, vs ? W / 2 : W, H); g.globalAlpha = 1; } });
  }

  // ------------------------------------------------------------------ the clock and the cards
  function dial() { if (vs) { const s = Math.ceil(Math.max(0, VS_TIME - roundT)); K.clock(s, "الجولة " + round, s <= 10 && on); return; } const h = boards[0] ? boards[0].hearts : 0; K.clock(heartsOf(h), "الشكل " + round + " من " + ROUNDS, h === 1); }
  function cards() { X.board(p => { const b = boardOf(p), mood = clock - p.ouch < 1.5 ? "sad" : b && b.joy > 0 ? "joy" : undefined; return vs ? { score: p.wins, text: heartsOf(b ? b.hearts : 0), dim: K.away(p), mood } : { text: p.fast > 0 ? "ليزر سريع ×" + p.fast : p.combo > 1 ? p.combo + " ورا بعض" : p.cuts ? cutsN(p.cuts) : "", on: p.combo > 3, dim: K.away(p), mood }; }, "wide"); }

  // ------------------------------------------------------------------ every frame
  function update(dt) {
    W = S.cw || innerWidth; H = S.ch || innerHeight; U = Math.min(W / 1280, H / 720); clock += dt; joy = Math.max(0, joy - dt * .3); camera(dt); if (on && K.phase === "play") { roundT += dt; if (vs && roundT >= VS_TIME) timeUp(); } for (const b of boards) stepBoard(b, dt);
    for (const p of K.players.values()) {
      if (on && p.bot) robot(p, dt); if (p.hold && K.away(p)) p.hold = null; if (p.hold && p.hold.end && clock - p.hold.end > .2) { if (p.hold.late) p.hold = null; else up(p); } const k = ease(dt, 34), b = boardOf(p); p.dx += (p.x - p.dx) * k; p.dy += (p.y - p.dy) * k; p.plan = p.hold && b ? plan(b, p) : null; const w = p.plan && risky(b, p.plan) ? 1 : 0;
      if (w !== p.warn && clock - p.warnAt > .12) { p.warn = w; p.warnAt = clock; K.tell(p, { t: "b", k: "warn", on: w }); }      // the phone trembles while the creature stands on the line
    }
    for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.4); R.rigs.forEach((r, i) => { const b = boards[i]; if (!b) { r.hide(); return; } const p = b.team[0]; r.set(b, xOf(b), b.col !== undefined ? b.col : vs && p ? hex(p.color) : 0x8a5bff, dt, clock, p && on ? [clamp(p.dx / 1.3, -1, 1), clamp(-p.dy / 1.1, -1, 1)] : null); if (b.bare) r.hang.visible = false; }); gear();
    if (cam === "play" && ["countdown", "play"].includes(K.phase) && (clock > boardAt || boardAt > clock + 1)) { boardAt = clock + .15; dial(); cards(); } R.step(dt, clock, Math.min(1, joy + (boards.some(b => b.joy > 0) ? .5 : .1))); drawing(dt);
  }
  return X.go(update, { update, message, robot, BOT, hurt, gift, winBoard, loseBoard, R, plan, split, risky, down, up, boardOf, onSlab, onBoard, pxOn, pxAt, finish, newRound, search, unitPx, xOf, get boards() { return boards; }, get on() { return on; }, get vs() { return vs; }, get twist() { return twist; }, get round() { return round; }, set round(v) { round = v; }, set twists(v) { twists = v; }, get roundT() { return roundT; }, set roundT(v) { roundT = v; }, get state() { return { phase: K.phase, on, round, twist, roundT, vs, cam, shot: shot && shot.name, floats: floats.length, at: R.at }; } });
}
