// The cutting game: the rules. A piece of food hangs on a board, something alive runs about on it, and a hungry monster below gets whatever is cut off.
// Shapes and cutting are in slicecore.js, the 3D world in slice3d.js, the camera and what is drawn over the picture in sliceview.js (it asks for VIEW to be told what happens).
"use strict";
// n: how many creatures in each of the five shapes, v: their speed, goal: how small the shape must get, laser: cutting speed, swing: how far a swinging board goes (radians)
const LEVELS = {
  easy: { n: [1, 1, 1, 2, 1], v: .36, goal: .24, laser: 3.5, swing: .07, kinds: ["spike", "spike", "hop", "spike", "hop"] },
  mid: { n: [1, 2, 2, 2, 2], v: .5, goal: .19, laser: 3, swing: .1, kinds: ["spike", "hop", "chase", "chase", "spike"] },
  hard: { n: [2, 2, 3, 3, 3], v: .66, goal: .17, laser: 2.6, swing: .14, kinds: ["hop", "chase", "spike", "chase", "hop"] },
};
const SHAPES_N = 5, VS_TIME = 90, FALL = .85, PIVOT = 1.9;       // FALL: seconds from the board into the monster's mouth, PIVOT: the hook the board hangs from, above its middle
const TWISTS = {
  stars: ["نجوم ذهبية", "كل نجمة تطيح مع قطعتها فيها 60 نقطة"],
  swing: ["الشكل يتمرجح!", "وقّتوا القصّة مع المرجيحة"],
  dark: ["طفت الأنوار!", "مؤشركم صار هو الكشّاف"],
  boss: ["جاكم الزعيم!", "إذا صغر الشكل ينقسم نصين"],
};
const WISHES = { big: ["أبغى لقمة كبيرة!", "قصّة وحدة 16% أو أكثر"], small: ["لقمة صغيرة بس!", "قصّة أقل من 8%"], quick: ["بسرعة بسرعة!", "قصّتين ورا بعض"], close: ["قريب منه!", "قصّة جنب المخلوق"] }, WISH_SECS = 9;
const sfx = {
  aim: () => tone(700, 900, .06, "sine", .08),
  laser: () => { noise(.5, 3000, 900, .1, "bandpass"); tone(1200, 420, .45, "sawtooth", .035); },
  cut: big => { noise(.16, 5200, 700, .32, "highpass"); tone(big ? 300 : 420, big ? 900 : 760, .16, "triangle", .16); },
  fall: () => tone(520, 130, .6, "sine", .09, .05),
  nom: () => { for (let i = 0; i < 3; i++) { noise(.09, 1500, 500, .22, "bandpass", i * .17); tone(190, 130, .08, "square", .05, i * .17); } },
  burp: () => { tone(150, 70, .5, "sawtooth", .13, .25); noise(.4, 500, 160, .12, "lowpass", .25); },
  hit: () => { noise(.3, 2400, 200, .4); tone(220, 60, .4, "sawtooth", .16); tone(330, 90, .35, "square", .07, .05); },
  bounce: () => tone(rnd(170, 210), 130, .05, "sine", .045),
  gift: () => jingle([784, 988, 1319, 1568], .06, "triangle", .12, .12),
  star: k => jingle([1047, 1319, 1568].map(f => f * (1 + k * .06)), .05, "triangle", .13, .14),
  wish: () => jingle([659, 988], .09, "sine", .1, .12),
  freeze: () => jingle([1760, 2349, 2637, 3136], .04, "sine", .07, .16),
  near: () => jingle([1175, 1760], .07, "square", .04, .09),
  split: () => { tone(300, 900, .2, "square", .06); tone(300, 1300, .3, "triangle", .1, .08); },
  empty: () => noise(.12, 900, 2400, .06, "bandpass"),
  tick: () => tone(880, 880, .09, "sine", .18),
  hurry: () => tone(1320, 1320, .06, "square", .05),
  go: () => { tone(660, 1320, .25, "square", .07); tone(990, 1980, .3, "triangle", .07, .05); },
  win: () => jingle([523, 659, 784, 1047, 784, 1047, 1319], .1),
  lose: () => jingle([523, 466, 392, 294], .17, "triangle", .16, .3),
};

let boards = [], floats = [], round = 0, vs = false, twist = "", roundT = 0, gt = 0, clock = 0, countdownEnd = 0, lastSec = -1, overAt = 0, quake = 0, used = [], wishPlan = [], twistPlan = [];
const RY = 1.22, RX = () => vs ? 1.25 : 1.6;             // how far the pointer reaches, in shape units
const boardOf = p => boards.find(b => b.team.includes(p)), mouseMan = () => [...K.players.values()].find(q => q.kb === 1), tell = (name, ...a) => { if (window.VIEW && VIEW[name]) VIEW[name](...a); };
const fullOf = b => clamp((1 - b.area) / (1 - b.goal), 0, 1);      // how full the monster is: 1 = the shape is small enough
const at = (l, t) => [l.L.A[0] + l.L.d[0] * t, l.L.A[1] + l.L.d[1] * t];

const K = makeKit({
  game: "slice", from: "blade", max: 2, colors: ["#ff4fa3", "#35c8ff"], store: "sliceOpts2", home: "home.html?v=1798346876",
  phoneUrl: info => (info.url.replace("phone.html", "blade.html") + "&v=1798346876"),
  defaults: { level: "easy", duo: "vs", place: "s" },
  opts: [
    { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
    { k: "duo", label: "لاعبين", items: [["vs", "تحدي: كل واحد ووحشه"], ["coop", "تعاون: نفس الشكل"]] },
    { k: "place", label: "المكان", items: [["s", "مفاجأة"], ["0", "مطبخ الوحش"], ["1", "سوق الليل"], ["2", "جزيرة الحلويات"]] },
  ],
  make: p => Object.assign(p, { x: 0, y: 0, dx: 0, dy: 0, hold: null, cool: 0, score: 0, cuts: 0, big: 0, hits: 0, wins: 0, combo: 0, fast: 0, warn: 0 }),
  extra: p => { const b = boardOf(p); return { hearts: b ? b.hearts : 3, pct: b ? Math.round(fullOf(b) * 100) : 0, score: p.score }; },
  message(p, m) {
    if (m.x !== undefined) { p.x = (clamp(+m.x || 0, 0, 1) - .5) * 2 * RX(); p.y = (clamp(+m.y || 0, 0, 1) - .5) * 2 * RY; }
    if (m.t === "down") down(p);
    else if (m.t === "up") up(p);
    else if (m.t === "aim" && !m.d && p.hold && performance.now() - p.hold.at > 500) up(p);       // the "up" got lost on the way
  },
  view: () => { const r = window.VIEW ? VIEW.R : innerHeight * .32; return [r * RX(), r * RY]; },
  start: () => startMatch(), menu: () => idle(),
  overlay: w => { $("topBar").style.display = w === null || w === "pause" ? "block" : "none"; },
  key(code, on) { const p = [...K.players.values()].find(q => q.kb === (code === "Space" ? 1 : code === "KeyF" ? 2 : 9)); if (p) on ? down(p) : up(p); },
});

// ------------------------------------------------------------------ the boards
// A board may swing: where the phones point (board) and where that is on the food (slab) differ by a turn about the hook
const swung = (b, x, y, s) => { const c = Math.cos(b.rot * s), n = Math.sin(b.rot * s), v = y + PIVOT; return [x * c - v * n, x * n + v * c - PIVOT]; };
const onSlab = (b, x, y) => swung(b, x, y, -1), onBoard = (b, x, y) => swung(b, x, y, 1);
function makeBoard(team, shape, food, n, level, hearts) {
  const b = { team, shape, food, pieces: [shape.poly], total: areaOf(shape.poly), area: 1, shown: 0, hearts, state: "play", falls: [], lasers: [], burns: [], foes: [], gifts: [], stars: [], giftAt: rnd(6, 9), wish: null, wishAt: 7, wishN: 0, freeze: 0, rage: 0,
    angry: 1, flash: 0, shake: 0, heat: 0, goal: level.goal, laser: level.laser, swing: twist === "swing" ? level.swing : 0, rot: 0, kick: 0, t: 0, chew: 0, joy: 0, sad: 0, grow: 0 };
  for (let i = 0; i < n; i++) {
    const boss = twist === "boss" && i === 0, sp = spot(b, .17), r = boss ? .15 : .112;
    b.foes.push({ kind: boss ? "chase" : level.kinds[(i + round - 1) % 5], boss, x: sp.x, y: sp.y, a: rnd(0, TAU), v: level.v * (1 + .06 * (round - 1)) * (boss ? .8 : 1), r0: r, r, hop: rnd(1, 3), dash: 0, warn: 0, sq: 0, laugh: 0, piece: null, room: null });
  }
  if (twist === "stars") for (let i = 0; i < 3; i++) { let s = spot(b, .12); for (let k = 0; k < 30 && b.stars.some(o => Math.hypot(o.x - s.x, o.y - s.y) < .45); k++) s = spot(b, .12); b.stars.push({ x: s.x, y: s.y, t: rnd(0, 3) }); }
  b.foes.forEach(f => fit(b, f)); return b;
}
function spot(b, far) {                                  // a random place inside, away from the edges
  for (let k = 0; k < 200; k++) {
    const p = pick(b.pieces), x = rnd(-1.1, 1.1), y = rnd(-1.1, 1.1);
    if (inside(p, x, y) && edgeDist(p, x, y) > far * (1 - k / 250) && b.foes.every(f => Math.hypot(f.x - x, f.y - y) > .3 * (1 - k / 200))) return { x, y };
  }
  return roomiest(b.pieces[0]);
}
function fit(b, f) {                                     // which piece a creature is in, and whether it has room there
  let i = b.pieces.findIndex(q => inside(q, f.x, f.y));
  if (i < 0) { let d = 9; b.pieces.forEach((q, k) => { const e = edgeDist(q, f.x, f.y); if (e < d) { d = e; i = k; } }); }
  f.piece = b.pieces[i]; f.room = roomiest(f.piece); f.r = Math.min(f.r0, f.room.r * .62);
}
const say = (b, c, text, color, size = 1) => floats.push({ b, x: c[0], y: c[1], text, color, size, t: 0 });

// ------------------------------------------------------------------ aiming and cutting
function down(p) {
  const b = boardOf(p);
  if (K.phase !== "play" || K.paused || !b || b.state !== "play" || p.cool > gt || b.lasers.some(l => l.p === p)) return;
  const [x, y] = onSlab(b, p.x, p.y); p.hold = { x, y, at: performance.now() }; sfx.aim();
}
function plan(b, p) {                                    // where the cut would run if the button were released now
  const h = p.hold, A = [h.x, h.y], B = onSlab(b, p.x, p.y);
  if (Math.hypot(B[0] - A[0], B[1] - A[1]) < .12) return null;
  const L = lineOf(A, B); let t0 = 99, t1 = -99;
  for (const q of b.pieces) for (const [a, c] of spans(mark(q, L), L, 0, L.len)) { t0 = Math.min(t0, a.t); t1 = Math.max(t1, c.t); }
  return t1 > t0 ? { L, t0, t1 } : null;
}
function split(b, c) {                                   // what stays and what drops when this line is cut
  const keep = [], gone = []; for (const q of b.pieces) { const r = cutPiece(q, c.L, c.t0 - .001, c.t1 + .001); if (r.length === 1) keep.push(q); else for (const s of r) (b.foes.some(f => inside(s, f.x, f.y)) ? keep : gone).push(s); }
  return { keep, gone, part: gone.reduce((s, q) => s + areaOf(q), 0) / b.total };
}
const risky = (b, c) => { const a = at(c, c.t0), z = at(c, c.t1); return b.foes.some(f => segDist(f.x, f.y, a[0], a[1], z[0], z[1]) < f.r * 1.2); };      // somebody stands on the line right now
function up(p) {
  const b = boardOf(p), h = p.hold; if (!h) return;
  if (K.phase !== "play" || K.paused || !b || b.state !== "play") { p.hold = null; return; }
  const c = plan(b, p); p.hold = null; if (p.warn) { p.warn = 0; }
  if (!c) { sfx.empty(); K.tell(p, { t: "res", k: "short" }); return; }
  b.lasers.push({ p, L: c.L, t0: c.t0, t1: c.t1, t: c.t0, near: 9, v: b.laser * (p.fast > 0 ? 2.4 : 1) }); if (p.fast > 0) p.fast--;
  sfx.laser(); K.tell(p, { t: "res", k: "go" });
}
function finishCut(b, l) {
  const p = l.p, { keep, gone, part } = split(b, l), mid = at(l, (l.t0 + l.t1) / 2); if (!keep.length) return;      // cannot happen while something moves inside
  b.pieces = keep; b.area = keep.reduce((s, q) => s + areaOf(q), 0) / b.total; for (const f of b.foes) fit(b, f);
  p.cuts++; b.burns.push({ a: at(l, l.t0), b: at(l, l.t1), t: 0 }); b.kick = Math.min(.05, .012 + part * .12) * (Math.random() < .5 ? -1 : 1); tell("cut", b, l, part);
  gone.sort((q, r) => areaOf(r) - areaOf(q)).forEach((q, i) => {
    b.falls.push({ poly: q, c: centroid(q), t: -.1 * i, rot: b.rot, spin: rnd(-1, 1) });
    for (const u of b.gifts) if (!u.got && inside(q, u.x, u.y)) { u.got = true; gift(b, p, u); }
    for (const s of b.stars) if (!s.got && inside(q, s.x, s.y)) { s.got = true; const n = 3 - b.stars.filter(o => !o.got).length; p.score += 60; sfx.star(n); tell("star", b, s); say(b, [s.x, s.y], n === 3 ? "كل النجوم! +160" : "نجمة +60", "#ffd43b", n === 3 ? 1.5 : 1.1); if (n === 3) p.score += 100; K.tell(p, { t: "res", k: "gift", text: n === 3 ? "جمعت كل النجوم!" : "نجمة ذهبية!" }); }
  });
  b.gifts = b.gifts.filter(u => !u.got); b.stars = b.stars.filter(s => !s.got);
  if (part < .002) { say(b, mid, "انفصلوا!", "#fff"); sfx.cut(false); return; }
  p.combo++; const big = part >= .22; let pts = Math.round(part * 1000) + Math.min(p.combo - 1, 8) * 5;
  sfx.cut(big); sfx.fall(); b.shake = big ? 1 : .35; if (big) quake = .35;
  if (big) { p.big++; pts += 50; say(b, [mid[0], mid[1] - .22], "قصّة ضخمة!", "#ffc23d", 1.5); VO.say("good", { chance: .5, every: 40 }); } else if (gone.length > 1) { pts += 30; say(b, [mid[0], mid[1] - .2], gone.length === 2 ? "قطعتين بقصّة!" : gone.length + " قطع بقصّة!", "#8dffcf", 1.2); }
  if (l.near < .1) { pts += 30; sfx.near(); say(b, [mid[0], mid[1] + .2], "على الشعرة! +30", "#8dffcf", 1.1); }
  p.score += pts; say(b, mid, "+" + pts, p.color, big ? 1.6 : 1.15); K.tell(p, { t: "res", k: big ? "big" : "cut", pts, part: Math.round(part * 100) }); wished(b, p, part, l.near);
  const boss = b.foes.find(f => f.boss); if (boss && b.area < .52 && b.area > b.goal) {      // the chief breaks in two
    boss.boss = false; boss.r0 = .105; boss.kind = "hop"; boss.sq = 1; const q = Object.assign({}, boss, { kind: "spike", a: boss.a + Math.PI, hop: 2 }); b.foes.push(q); b.foes.forEach(f => fit(b, f)); sfx.split(); tell("split", b, boss); say(b, [boss.x, boss.y - .2], "انقسم!", "#ff8a5c", 1.4);
  }
  if (b.area <= b.goal + .0005) winBoard(b, p);
}
function wished(b, p, part, near) {                      // did this cut give the monster what it asked for?
  const w = b.wish; if (!w || part < .008) return; w.n++; if (w.k === "big" ? part < .16 : w.k === "small" ? part > .08 : w.k === "quick" ? w.n < 2 : near > .16) return;
  b.wish = null; b.wishAt = rnd(8, 12); b.joy = 1.6; b.freeze = Math.max(b.freeze, 3); p.score += 80; sfx.gift(); say(b, [0, .62], "تم الطلب! +80", "#ffd43b", 1.4); K.tell(p, { t: "res", k: "gift", text: "الوحش مبسوط وجمّد لك المخلوق!" });
}
function hurt(b, l, f) {
  const p = l.p, c = at(l, l.t); b.hearts--; b.flash = 1; b.shake = 1.3; b.heat = .5; quake = .7; p.hits++; p.combo = 0; p.cool = gt + .7; f.laugh = 1.4; f.sq = 1; b.sad = 1.3;
  sfx.hit(); VO.say("bad", { chance: .4, every: 32 }); tell("hurt", b, f); say(b, [c[0], c[1] - .12], "لمسته!", "#ff6b6b", 1.5); K.tell(p, { t: "res", k: "hit", hearts: b.hearts });
  if (b.hearts <= 0) loseBoard(b);
}
function gift(b, p, u) {
  const txt = { ice: "تجمّد المخلوق!", bolt: "ليزر سريع × 3", heart: "قلب زيادة!", fire: "جنّنت مخلوق خصمك!" }[u.k];
  if (u.k === "ice") { b.freeze = 5; sfx.freeze(); } else sfx.gift();
  if (u.k === "bolt") p.fast = 3; if (u.k === "heart") b.hearts = Math.min(3, b.hearts + 1);
  if (u.k === "fire") for (const o of boards) if (o !== b) { o.rage = 6; say(o, [0, -.3], "مخلوقك انجن!", "#ff9a4a", 1.4); }
  p.score += 20; tell("gift", b, u); say(b, [u.x, u.y - .15], txt, "#fff4e4", 1.2); K.tell(p, { t: "res", k: "gift", text: txt });
}

// ------------------------------------------------------------------ a match
function newRound() {
  round++; roundT = 0; floats = []; const old = boards[0], lv = LEVELS[K.opts.level], team = K.ordered(), shape = newShape(used), food = pick(FOODS.filter(f => !old || f !== old.food));
  used.push(shape.name); if (used.length > 9) used.shift(); twist = twistPlan[round - 1] || ""; const n = vs ? lv.n[2] : lv.n[round - 1], hearts = !vs && round > 1 ? Math.min(3, old.hearts + 1) : 3;
  boards = vs ? team.map(p => makeBoard([p], shape, food, n, lv, 3)) : [makeBoard(team, shape, food, n, lv, hearts)];
  if (vs) { const a = boards[0], b = boards[1]; b.foes = a.foes.map(f => Object.assign({}, f)); b.stars = a.stars.map(s => Object.assign({}, s)); b.giftAt = a.giftAt; }      // a fair start: the same creatures in the same places
  wishPlan = Array.from({ length: 14 }, () => pick(Object.keys(WISHES)));
  for (const p of team) Object.assign(p, { hold: null, cool: 0, combo: 0, fast: 0, x: 0, y: 0, dx: 0, dy: 0 });
  tell("round", round === 1); const wait = round === 1 ? 4.4 : twist ? 4.7 : 4.2; K.phase = "countdown"; countdownEnd = clock + wait; lastSec = -1; K.overlay(null); K.send({ t: "recenter", ms: Math.round(wait * 1000 - 300) }); K.refresh();
  if (twist) K.big(TWISTS[twist][0], TWISTS[twist][1], "#ffc23d"); else K.big(food.name + "!", "على شكل " + shape.name, "#ffc23d");
}
function startMatch() {
  const team = K.ordered(); vs = team.length === 2 && K.opts.duo === "vs"; round = 0; used = used.slice(-6); boards = []; const mix = ["stars", "swing", "dark"].sort(() => Math.random() - .5); twistPlan = vs ? ["", ...mix, ...mix] : ["", ...mix, "boss"];
  for (const p of team) Object.assign(p, { score: 0, cuts: 0, big: 0, hits: 0, wins: 0 }); tell("place", K.opts.place === "s" ? Math.floor(Math.random() * 3) : +K.opts.place); VO.stop(); VO.say("start", { must: true }); newRound();
}
function winBoard(b, p) {
  b.state = "won"; b.heat = .9; b.lasers = []; b.wish = null; b.joy = 9; sfx.win(); sfx.burp(); quake = .4; tell("won", b);
  const bonus = b.hearts * 50 + Math.max(0, Math.round(60 - roundT)) * 2; for (const q of b.team) { q.score += Math.round(bonus / b.team.length); K.tell(q, { t: "res", k: "won" }); }
  if (vs) { b.team[0].wins++; const o = boards.find(x => x !== b); o.lasers = []; o.sad = 9; endRound("وحش " + p.name + " شبع أول!", p.color, tally(), b); }
  else endRound(pick(["شبع الوحش!", "قصّ نظيف!", "خلّصتوا الشكل!"]), "#ffc23d", "+" + many(bonus, "نقطة", "نقطتين", "نقاط") + " · باقي " + ["", "قلب واحد", "قلبين", "3 قلوب"][b.hearts], b);
}
function loseBoard(b) {
  b.state = "lost"; b.lasers = []; b.heat = .9; b.wish = null; b.sad = 9; sfx.lose(); for (const q of b.team) K.tell(q, { t: "res", k: "lost" }); for (const f of b.foes) f.laugh = 9;
  if (vs) { const o = boards.find(x => x !== b); o.state = "won"; o.lasers = []; o.joy = 9; o.team[0].wins++; tell("won", o); endRound(o.team[0].name + " يفوز بالشكل!", o.team[0].color, "خلصت قلوب " + b.team[0].name + " · " + tally(), o); }
  else endRound("خلصت القلوب!", "#ff6b6b", "الوحش باقي جوعان", b);
}
const tally = () => K.ordered().map(p => p.name + " " + p.wins).join(" - ");
let star = null;                                         // the board the camera goes to when a round is over
function endRound(title, color, sub, b) { star = b || null; K.phase = "roundover"; overAt = clock; for (const p of K.players.values()) p.hold = null; K.big(title, sub, color); K.overlay(null); K.refresh(); }
function nextOrEnd() {
  K.clearMsg(); const team = K.ordered(), b = boards[0], won = b.state === "won";
  if (!team.length) { K.toMenu(); return; }
  if (vs ? team.length === 2 && Math.max(...team.map(p => p.wins)) < 2 && round < 5 : won && round < SHAPES_N) { newRound(); return; }
  const note = p => many(p.cuts, "قصّة", "قصّتين", "قصّات") + (p.big ? " · " + many(p.big, "ضخمة", "ضخمتين", "ضخمات") : "") + " · " + many(p.hits, "لمسة", "لمستين", "لمسات"), still = () => K.phase === "over";
  if (vs) {
    const l = team.slice().sort((a, b) => b.wins - a.wins || b.score - a.score), tie = l.length > 1 && l[0].wins === l[1].wins && l[0].score === l[1].score;
    K.results(tie ? "تعادل!" : "الفايز: " + l[0].name, l[0].color, l.map((p, i) => ({ color: p.color, name: p.name, note: note(p) + " · " + many(p.score, "نقطة", "نقطتين", "نقاط"), score: p.wins, md: i && !tie ? "🥈" : "🥇" })), tie ? l : [l[0]]);
    jingle([392, 523, 659, 784, 1047], .12); VO.finish({ tie, players: 2, still }); return;
  }
  const sum = team.reduce((s, p) => s + p.score, 0), key = "sliceBest" + K.opts.level, best = +(localStorage.getItem(key) || 0); if (sum > best) localStorage.setItem(key, sum);
  const rows = team.map(p => ({ color: p.color, name: p.name, note: note(p), score: p.score, md: "" }));
  if (team.length > 1) rows.unshift({ color: "#ffc23d", name: "مجموعكم", score: sum, md: "" });
  rows.push({ color: "#2b1206", name: sum > best ? "رقم قياسي جديد!" : "أعلى نتيجة", note: "خلّصتوا " + (round - (won ? 0 : 1)) + " من " + SHAPES_N + " أشكال", score: Math.max(sum, best), md: "" });
  K.results(won ? ["", "كسبتوا على الحافة!", "قصّ محترف!", "ملوك القص!"][b.hearts] : "وصلتوا للشكل " + round, "", rows, won || best && sum > best ? team : [], team.length < 2 ? won ? "solo" : "rec" : "co");
  if (won) { jingle([392, 523, 659, 784, 1047], .12); VO.say("good", { must: true }); } else VO.finish({ players: 1, still });
}
function idle() { vs = false; twist = ""; round = 1; floats = []; star = null; boards = [makeBoard([], newShape([]), pick(FOODS), 2, LEVELS.easy, 3)]; tell("round", true); }

// ------------------------------------------------------------------ the creatures
function moveFoe(b, f, dt) {
  f.sq = Math.max(0, f.sq - dt * 5); f.laugh = Math.max(0, f.laugh - dt); if (b.freeze > 0) return;
  let v = f.v * b.angry * (b.rage > 0 ? 1.8 : 1);
  if (f.kind === "hop") {                                // dashes off in a new direction every now and then, after a short warning
    f.hop -= dt; f.warn = f.hop < .45 ? 1 : 0; if (f.hop <= 0) { f.a = rnd(0, TAU); f.hop = rnd(1.8, 3.4); f.dash = .5; f.warn = 0; }
    if (f.warn) v *= .25; if (f.dash > 0) { f.dash -= dt; v *= 1.9; }
  }
  if (f.kind === "chase" && b.lasers.length) {           // drawn to the laser
    const c = at(b.lasers[0], b.lasers[0].t), w = Math.atan2(c[1] - f.y, c[0] - f.x) - f.a; f.a += clamp(Math.atan2(Math.sin(w), Math.cos(w)), -2.4 * dt, 2.4 * dt);
  }
  const steps = Math.max(1, Math.ceil(v * dt / (f.r * .3 + .002))), P = f.piece;
  for (let s = 0; s < steps; s++) {
    let vx = Math.cos(f.a), vy = Math.sin(f.a), hit = false; const ox = f.x, oy = f.y; f.x += vx * v * dt / steps; f.y += vy * v * dt / steps;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], c = P[(i + 1) % P.length], ex = c[0] - a[0], ey = c[1] - a[1], t = clamp(((f.x - a[0]) * ex + (f.y - a[1]) * ey) / (ex * ex + ey * ey || 1e-9), 0, 1);
      let nx = f.x - a[0] - ex * t, ny = f.y - a[1] - ey * t; const d = Math.hypot(nx, ny); if (d >= f.r || d < 1e-6) continue;
      nx /= d; ny /= d; f.x += nx * (f.r - d) * .6; f.y += ny * (f.r - d) * .6; const k = vx * nx + vy * ny; if (k < 0) { vx -= 2 * k * nx; vy -= 2 * k * ny; hit = true; }
    }
    if (!inside(P, f.x, f.y)) { f.x = ox; f.y = oy; if (!inside(P, ox, oy)) { f.x = f.room.x; f.y = f.room.y; } vx = f.room.x - f.x + .001; vy = f.room.y - f.y; hit = true; }      // squeezed out of a corner: back in, heading for the open middle
    if (hit) { f.a = Math.atan2(vy, vx) + rnd(-.12, .12); if (f.sq < .2 && K.phase === "play") sfx.bounce(); f.sq = Math.max(f.sq, .6); }
  }
}
function stepBoard(b, dt) {
  let slow = 1; const real = dt;                         // a breath of slow motion when the laser is about to touch
  for (const l of b.lasers) { const a = at(l, l.t0), c = at(l, l.t); for (const f of b.foes) if (segDist(f.x, f.y, a[0], a[1], c[0], c[1]) < f.r + .09) slow = .5; }
  b.close = slow < 1; if (b.heat > 0) { b.heat -= dt; slow = Math.min(slow, .35); } dt *= slow; const live = K.phase === "play" && b.state === "play";
  if (live || K.phase === "setup" || K.phase === "over") for (const f of b.foes) moveFoe(b, f, dt); else for (const f of b.foes) f.laugh = Math.max(0, f.laugh - real);
  if (live || K.phase === "countdown") b.t += dt; b.kick *= Math.exp(-real * 2.6); b.rot = b.swing * Math.sin(b.t * 1.25) * Math.min(1, b.t * .4) + b.kick * Math.sin(clock * 11);
  for (const f of b.falls) { const was = f.t; f.t += real; if (was < FALL && f.t >= FALL) { b.chew = .62; sfx.nom(); tell("eaten", b, f); } } b.falls = b.falls.filter(f => f.t < FALL);
  for (const u of b.burns) u.t += real; b.burns = b.burns.filter(u => u.t < .6); for (const k of ["chew", "joy", "sad"]) b[k] = Math.max(0, b[k] - real);
  b.shown += (fullOf(b) - b.shown) * Math.min(1, real * 5); b.flash = Math.max(0, b.flash - real * 2.4); b.shake = Math.max(0, b.shake - real * 3);
  if (!live) return;
  b.freeze = Math.max(0, b.freeze - dt); b.rage = Math.max(0, b.rage - dt); b.angry = Math.min(1.45, 1 + Math.max(0, b.t - 20) * .008);
  for (const l of b.lasers.slice()) {
    l.t = Math.min(l.t1, l.t + l.v * dt); const a = at(l, l.t0), c = at(l, l.t); let dead = null;
    for (const f of b.foes) { const d = segDist(f.x, f.y, a[0], a[1], c[0], c[1]) - f.r * .9; l.near = Math.min(l.near, d); if (d < 0) dead = f; }
    tell("spark", b, c); if (dead || l.t >= l.t1) { b.lasers.splice(b.lasers.indexOf(l), 1); if (dead) hurt(b, l, dead); else finishCut(b, l); if (b.state !== "play") return; }
  }
  b.giftAt -= dt; if (b.giftAt <= 0 && !b.gifts.length) {
    const ks = ["ice", "bolt", "ice", "bolt"]; if (b.hearts < 3) ks.push("heart", "heart"); if (vs) ks.push("fire", "fire", "fire");
    const s = spot(b, .08); b.gifts.push({ k: pick(ks), x: s.x, y: s.y, t: 0 }); b.giftAt = rnd(9, 14); tone(1200, 1600, .1, "sine", .06);
  }
  for (const u of b.gifts) u.t += dt; b.gifts = b.gifts.filter(u => u.t < 10 && b.pieces.some(q => inside(q, u.x, u.y)));
  if (b.wish) { b.wish.t += dt; if (b.wish.t > WISH_SECS) { b.wish = null; b.wishAt = rnd(5, 8); } }
  else if ((b.wishAt -= dt) <= 0) { let k = wishPlan[b.wishN++ % wishPlan.length] || "small"; if (k === "big" && b.area < .5) k = "quick"; b.wish = { k, t: 0, n: 0 }; sfx.wish(); }
}

// ------------------------------------------------------------------ every frame (sliceview.js calls this)
function tick(dt) {
  clock += dt; quake = Math.max(0, quake - dt * 1.6);
  if (K.phase === "countdown") {
    const n = Math.ceil(countdownEnd - clock); if (n !== lastSec) { lastSec = n; if (n > 0 && n < 4) { K.big(String(n), round === 1 ? "وجّهوا الجوال لنص الشاشة" : twist ? TWISTS[twist][1] : "على شكل " + boards[0].shape.name); sfx.tick(); } }
    if (clock >= countdownEnd) { K.phase = "play"; lastSec = -1; K.big("قصّوا!"); K.clearMsg(700); sfx.go(); K.overlay(null); K.refresh(); }
  }
  if (K.phase === "roundover" && clock - overAt > 3.4) nextOrEnd();
  gt += dt; if (K.phase === "play") {
    roundT += dt; const on = K.keys;
    for (const p of K.players.values()) if (p.kb) {
      const [l, r, u, d] = p.kb === 1 ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["KeyA", "KeyD", "KeyW", "KeyS"];
      p.x = clamp(p.x + ((on[r] ? 1 : 0) - (on[l] ? 1 : 0)) * dt * 1.5, -RX(), RX()); p.y = clamp(p.y + ((on[d] ? 1 : 0) - (on[u] ? 1 : 0)) * dt * 1.5, -RY, RY);
    }
    if (vs && Math.ceil(VS_TIME - roundT) <= 5 && Math.ceil(VS_TIME - roundT) !== lastSec) { lastSec = Math.ceil(VS_TIME - roundT); sfx.hurry(); }
    if (vs && roundT >= VS_TIME) {
      const [a, b] = boards.slice().sort((p, q) => p.area - q.area), clear = b.area - a.area > .005; if (clear) a.team[0].wins++; for (const x of boards) { x.state = "won"; x.lasers = []; x.wish = null; } if (clear) { a.joy = 9; b.sad = 9; tell("won", a); }
      VO.say("timeup", { chance: .7 }); sfx.win(); endRound(clear ? "وحش " + a.team[0].name + " أكل أكثر!" : "تعادل!", clear ? a.team[0].color : "", "خلص الوقت · " + tally(), clear ? a : null);
    }
  }
  for (const b of boards) stepBoard(b, dt);
  for (const p of K.players.values()) {
    const k = p.kb ? 1 : 1 - Math.exp(-dt * 34); p.dx += (p.x - p.dx) * k; p.dy += (p.y - p.dy) * k; const b = boardOf(p), c = p.hold && b ? plan(b, p) : null; p.plan = c; const w = c && risky(b, c) ? 1 : 0;
    if (w !== p.warn && (!p.warnAt || gt - p.warnAt > .12)) { p.warn = w; p.warnAt = gt; if (!p.kb) K.tell(p, { t: "warn", on: w }); }      // the phone trembles while the creature stands on the line
  }
  for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.4);
}
