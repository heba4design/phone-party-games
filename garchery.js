// «بالنص!»: the archery range for one to six people. Everybody points the phone at the screen like a remote control, holds the big bow to pull the string and lets go to shoot.
// The four places, what is shot at, the arrows and the bows are in archery3d.js (x sideways, y away from the archers, z up); the rules, the archers (the players' own characters) and the camera are here.
import { game, TAU } from "./pickkit.js?v=1798818600";
import { createRange } from "./archery3d.js?v=1798818600";

const MODES = { fair: "مهرجان الأهداف", big: "الهدف المتحرك", pop: "يظهر ويختفي", balloon: "البالونات", castle: "دفاع القلعة" }, PLACE = ["مرج القلعة", "واحة الغروب", "الغابة المسحورة", "قمة الثلج"], NEAR = ["المرج", "الواحة", "الغابة", "الثلج"];
const LV = { easy: { v: .72, size: 1.18, help: .34 }, mid: { v: 1, size: 1, help: .2 }, hard: { v: 1.34, size: .86, help: .09 } };      // speed, size, and how generously an edge counts
const ROW = [{ y: 15, z: .12, r: 1.15, more: 0 }, { y: 24, z: 2.9, r: 1.25, more: 3 }, { y: 34, z: 5.9, r: 1.45, more: 6 }];      // the three rows: further away gives more
const SPOT = [[-8.8, 12], [-3.1, 13], [3.4, 12.2], [9, 13.4], [-6, 19], [.4, 18.4], [6.6, 19.4], [-9.6, 28.6], [-3.4, 29.4], [3.2, 28.8], [9.4, 29.6]];
const FULL = .75, SHAKY = 2.4, HOT = 4;      // seconds to a full draw, seconds until the arm trembles, hits in a row that light the arrow
const CAM = { pos: [0, -8.4, 3.7], at: [0, 25, -.6], fov: 42 }, AIM = { x: .48, mid: .35, y: .33 };      // the picture while people aim, and the part of it that the phones reach
const WIDE = [[18, 0], [18, 12], [17, 9], [16.5, 5.6], [16.4, 1.8], [15.5, .7]];      // how wide the score cards are and what is between them, for one to six people: everybody stands over the own card
const TURN = 1.3, BOW = .66, TALL = 1.35;      // the archers stand sideways, the chest to the right and a little to us. Those in the right half are left-handed: this way every bow stays in sight
const BOT = { easy: { miss: .075, slow: 1 }, mid: { miss: .045, slow: .7 }, hard: { miss: .026, slow: .45 } };      // the computer players
const AIR = [["wind", .7], ["wind", .6], ["night", 1], ["wind", 1]];

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAN = Math.tan(CAM.fov * Math.PI / 360), EF = unit(sub(CAM.at, CAM.pos)), ER = unit([EF[1], -EF[0], 0]), EU = [ER[1] * EF[2] - ER[2] * EF[1], ER[2] * EF[0] - ER[0] * EF[2], ER[0] * EF[1] - ER[1] * EF[0]];
// from the phones to the picture (pixels), from there into the range (a direction), and back
const aimPx = (x, y) => [innerWidth * (.5 + x * AIM.x), innerHeight * (AIM.mid + y * AIM.y)], pxAim = (px, py) => [(px / innerWidth - .5) / AIM.x, (py / innerHeight - AIM.mid) / AIM.y];
const rayAt = (px, py) => { const a = (px / innerWidth * 2 - 1) * TAN * innerWidth / innerHeight, b = (1 - py / innerHeight * 2) * TAN; return unit([0, 1, 2].map(i => EF[i] + ER[i] * a + EU[i] * b)); };
const see = (x, y, z) => { const q = sub([x, y, z], CAM.pos), d = Math.max(.1, dot(q, EF)); return [(dot(q, ER) / d / TAN * innerHeight / innerWidth + 1) / 2 * innerWidth, (1 - dot(q, EU) / d / TAN) / 2 * innerHeight]; };
const perMetre = () => innerHeight / 2 / TAN / dot(sub([0, 0, .9], CAM.pos), EF), unitPx = () => Math.min(innerWidth / 100, innerHeight * 1.7778 / 100);
const hex = c => parseInt(c.slice(1), 16), ease = (dt, r) => 1 - Math.exp(-dt * r);

// ------------------------------------------------------------------ sounds
const jingle = (l, gap, type, v, d) => Snd.run(l, gap, type, v, d, .25);
const A = {
  pull: () => sfx.stretch(.45), loose: k => { Snd.tone(300 + k * 120, 90, .2, "triangle", .16); Snd.noise(.16, 3600, 700, .16, "bandpass"); sfx.whip(.5); }, thud: d => { sfx.thud(clamp(.95 - d * .006, .35, 1)); sfx.knock(.4); },
  bull: () => { jingle([784, 1047, 1319, 1568], .07, "square", .05, .2); if (Snd.since("clap") > 5) sfx.clap(.7); }, gold: () => { jingle([1047, 1319, 1568, 2093, 2637], .05, "sine", .11, .22); sfx.magic(.5); }, miss: () => sfx.whish(.6), pop: () => { Snd.noise(.07, 6000, 900, .5, "highpass"); sfx.pop(1.3); },
  smash: () => sfx.glass(.8), quack: () => { Snd.tone(620, 380, .1, "sawtooth", .07); Snd.tone(520, 330, .12, "sawtooth", .07, .12); }, boom: () => sfx.boom(), wood: () => sfx.wood(.9), hurt: () => { sfx.thud(1); sfx.aww(.5); }, gate: () => sfx.gate(), gift: () => { jingle([784, 988, 1319, 1568], .06, "triangle", .13, .14); sfx.coin(.7); },
  hot: () => sfx.fire(.9), rise: () => Snd.tone(320, 760, .14, "triangle", .06), wave: () => { jingle([392, 523, 659, 784], .09, "triangle", .13, .2); sfx.drum(.8); }, throw: () => Snd.tone(500, 900, .12, "triangle", .05), shine: () => { Snd.tone(1568, 2093, .25, "sine", .1); Snd.tone(2093, 2637, .3, "sine", .08, .12); },
};
const arrowsN = n => arNum(n, "سهم", "سهمين", "أسهم", "سهم"), pointsN = n => arNum(n, "نقطة", "نقطتين", "نقاط", "نقطة"), beastsN = n => arNum(n, "وحش", "وحشين", "وحوش", "وحش");

document.head.insertAdjacentHTML("beforeend", `<style id="archcss">
#sights { position: fixed; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; } .sgt { position: absolute; left: 0; top: 0; width: calc(var(--u) * 11); height: calc(var(--u) * 11); margin: calc(var(--u) * -5.5); will-change: transform; } .sgt canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.sgt b { position: absolute; left: 50%; bottom: calc(50% + var(--u) * 3.7); transform: translateX(-50%); white-space: nowrap; font: 400 calc(var(--u) * 1.9)/1 var(--display); color: var(--pc); -webkit-text-stroke: calc(var(--u) * .5) #2b1206; paint-order: stroke fill; } .sgt.hi b { bottom: auto; top: calc(50% + var(--u) * 3.9); }
body.arch #board { gap: calc(var(--u) * var(--ag)); } body.arch #board .pc { box-sizing: border-box; width: calc(var(--u) * var(--aw)); min-width: 0; } body.arch #board .pc:first-child:nth-last-child(n+5) .tx, body.arch #board .pc:first-child:nth-last-child(n+5) ~ .pc .tx { font-size: calc(var(--u) * 1); }
.awnd { top: calc(var(--u) * 1.5); left: calc(50% + var(--u) * 9); display: flex; align-items: center; gap: calc(var(--u) * .8); background: var(--ink); color: #fff; border-radius: calc(var(--u) * 1.4); padding: calc(var(--u) * .55) calc(var(--u) * 1.2) calc(var(--u) * .4); font: 400 calc(var(--u) * 2.1)/1.2 var(--display); direction: rtl; } .awnd svg { width: calc(var(--u) * 4.4); height: calc(var(--u) * 2.2); display: block; }
</style>`);

export default async function () {
  let K = null, R = null, T = [], flights = [], floats = [], gt = 0, clock = 0, wave = null, waveNo = 0, order = [], nextAt = 0, goldAt = 0, giftAt = 0, hearts = 5, HEARTS = 5, left = 0, wind = 0, windTo = 0, windAt = 0, breakT = 0, joy = 0, seaUp = 0, cam = "menu", camT = 0, on = false, boardAt = 0, gust = null, lastPlace = -1, ten = false;
  const ghosts = new Map(), sights = new Map(), SG = document.createElement("div"); SG.id = "sights"; document.body.appendChild(SG);
  const X = await game({
    game: "archery", title: "بالنص!", people: "1–6 لاعبين", min: 1, max: 6, bots: true, podium: [0, 0, -9],
    steps: [["aim", "وجّهوا الجوال", "مثل الريموت، وعلامتكم تمشي وين ما وجّهتوا"], ["hold", "شدّوا الوتر", "اضغطوا القوس مطوّل لين يمتلي، وفكّوا"], ["tap", "ولّعوا السهم", "4 إصابات ورا بعض ونقاطكم دبل. وانتبهوا من بالونات القنابل!"]],
    defaults: { mode: "fair", place: "auto", level: "easy", goal: "time", time: 90, points: 200, arrows: 15, more: 0, wind: 0, reload: .5 },
    opts: [
      { k: "mode", label: "اللعبة", items: Object.entries(MODES) },
      { k: "place", label: "المكان", items: [["auto", "مفاجأة"], ...NEAR.map((n, i) => [String(i), n])] },
      { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
      { k: "goal", label: "الفوز", show: K => K.opts.mode !== "castle", items: [["time", "على الوقت"], ["points", "أول من يوصل"], ["arrows", "عدد أسهم"]] },
      { k: "time", label: "المدة", show: K => K.opts.mode !== "castle" && K.opts.goal === "time", items: [[60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"], [180, "3 دقايق"]] },
      { k: "points", label: "يوصل", show: K => K.opts.mode !== "castle" && K.opts.goal === "points", items: [[100, "100 نقطة"], [200, "200 نقطة"], [400, "400 نقطة"]] },
      { k: "arrows", label: "الأسهم", show: K => K.opts.mode !== "castle" && K.opts.goal === "arrows", items: [[5, "5"], [10, "10"], [15, "15"], [20, "20"]] },
      { k: "more", label: "زيادة", items: [[0, "بدون"], [1, "رياح وسرعة الأسهم"]] },
      { k: "wind", label: "الرياح", show: K => K.opts.more === 1, items: [[0, "بدون"], [1, "خفيفة"], [2, "قوية"]] },
      { k: "reload", label: "بين الأسهم", show: K => K.opts.more === 1, items: [[.5, "نص ثانية"], [1.5, "ثانية ونص"], [3, "3 ثواني"], [5, "5 ثواني"]] },
    ],
    make: p => { zero(p); p.ax = p.cx = 0; p.ay = p.cy = -.1; }, keep: o => o.k === "st" ? "st" : undefined,
    spot: (p, i, n) => ({ at: [(i - (n - 1) / 2) * Math.min(1.5, 4.2 / n), 0, -5.3 - (n > 2 ? i % 2 : 0) * 1], act: rest(p) }),
    message, menu, play, clean, optChanged: k => { if (R && K.phase === "setup" && (k === "place" || k === "mode")) idle(k === "mode" ? lastPlace : undefined); },
  }), { S, THREE, v3, Acts } = X; K = X.K; R = createRange(THREE, S);

  const mode = () => K.opts.mode, castle = () => mode() === "castle", lv = () => LV[K.opts.level], wait = p => p.quick > 0 ? .12 : K.opts.more ? K.opts.reload : .5, people = () => K.team, running = () => on && K.phase === "play";
  function zero(p) { Object.assign(p, { draw: 0, cool: 0, hits: 0, shots: 0, bulls: 0, run: 0, best: 0, kills: 0, arrows: -1, hot: false, triple: 0, twice: 0, quick: 0, loose: -9, hop: 0, st: "", ai: null, arc: null }); }
  function message(p, m) {
    if (typeof m.x === "number" && typeof m.y === "number") { p.ax = clamp(m.x, -1.1, 1.1); p.ay = clamp(m.y, -1.1, 1.1); } if (m.t !== "act") return;
    if (m.k === "draw") draw(p); else if (m.k === "shoot") { p.cx = p.ax; p.cy = p.ay; if (!p.draw) draw(p); shoot(p, clamp(+m.power || .05, .05, 1), clamp(+m.shaky || 0, 0, 1)); } else if (m.k === "undraw") p.draw = 0;
  }
  // what the phone shows of its own archer
  const state = p => K.tell(p, { t: "b", k: "st", a: p.arrows, r: p.run, h: p.hot ? 1 : 0, w: wait(p), n: p.triple > 0 ? 3 : 1, s: p.score }), told = (p, o) => K.tell(p, Object.assign({ t: "b", k: "hit" }, o));

  // ------------------------------------------------------------------ the archers
  function sway(p) { if (!p.draw) return [0, 0]; const t = clock, s = clamp((t - p.draw - SHAKY) / 2, 0, 1), a = .0035 + s * .05; return [Math.sin(t * 3.1 + p.slot * 2) * a + Math.sin(t * 23) * s * .012, Math.cos(t * 2.4 + p.slot) * a * 1.3 + Math.cos(t * 27) * s * .018]; }      // the hand is never quite still; held too long, the arm trembles
  const pulled = p => p.draw ? clamp((clock - p.draw) / (p.quick > 0 ? FULL * .55 : FULL), 0, 1) : 0;
  const E = { m: new THREE.Matrix4(), x: v3(), y: v3(), z: v3(), v: v3() };
  const held = (b, d, lean) => { E.z.set(...d).normalize(); E.x.set(0, 1, lean).cross(E.z).normalize(); E.y.crossVectors(E.z, E.x); b.handQ.L = (b.handQ.L || new THREE.Quaternion()).setFromRotationMatrix(E.m.makeBasis(E.x, E.y, E.z)); };
  function equip(p) { const f = p.fig, B = f.gear = R.bow(p.color), q = R.quiver(p.color), g = new THREE.Group(); B.g.scale.setScalar(BOW); f.hold(B.g, "L", [0, 0, 0]); q.position.set(-.2, .1, -.21); q.rotation.set(-.25, 0, .35); q.scale.setScalar(.85); g.add(q); g.matrixAutoUpdate = false; f.root.add(g); f.held.push({ g, b: S.B.body, side: "B" }); if (["countdown", "intro", "play"].includes(K.phase) && K.team.includes(p)) post(p); }
  // in the menu: the bow in the hand, its round side away from the body
  function rest(p) { return (b, t, dt) => { const up = p.ready && !p.bot; (up ? Acts.cheer : Acts.idle)(b, t, dt); if (!up) b.put("aL", .4, .5 + Math.sin(t * 1.9) * .008, .2); held(b, [1, 0, .35], -.12); }; }
  function post(p) { const f = p.fig; if (!f) return; p.arc ||= { up: 0, d: [1, .05, 0], x: home(p), pull: 0 }; const side = sideOf(p); f.root.scale.set(TALL * side, TALL, TALL); f.size = TALL; f.root.position.set(p.arc.x, 0, 0); f.root.rotation.set(0, TURN * side, 0); f.rate = .035; f.act = (b, t, dt) => pose(p, b, t, dt); if (f.name) f.name.visible = false; }
  const sideOf = p => home(p) > .3 ? -1 : 1;
  const home = p => { const l = people(), n = Math.max(1, l.length), [w, g] = WIDE[Math.min(6, n) - 1]; return (Math.max(0, l.indexOf(p)) - (n - 1) / 2) * (w + g) * unitPx() / perMetre(); };
  function pose(p, b, t, dt) {
    const q = p.arc, r = b.root, aiming = (K.phase === "play" && on) || K.phase === "countdown"; if (!q) return Acts.idle(b, t, dt);
    q.up += ((aiming ? 1 : 0) - q.up) * ease(dt, 7); q.x += (home(p) - q.x) * ease(dt, 6); const since = clock - p.loose, w = Math.max(.25, wait(p)), load = clamp(since / w, 0, 1), kick = since < .3 ? 1 - since / .3 : 0; q.pull = p.draw ? Math.max(pulled(p), q.pull * .9) : since < .06 ? q.pull * .3 : 0;
    // a jump for a bull's eye, when there is time for it
    p.hop = Math.max(0, p.hop - dt); const hop = p.hop > 0 && !p.draw ? 1 - p.hop / .6 : 0, spin = hop ? soft(hop) * TAU : 0; r.position.set(q.x, hop ? Math.sin(hop * Math.PI) * .55 : 0, 0); const side = sideOf(p); r.scale.x = TALL * side; r.rotation.y = (TURN + spin) * side;
    const [sx, sy] = sway(p), ray = rayAt(...aimPx(p.cx + sx, p.cy + sy)), far = add(CAM.pos, ray, (24 - CAM.pos[1]) / ray[1]), wx = (far[0] - q.x) * side, wy = far[2] - .8, wz = -far[1], c = Math.cos(TURN), s = Math.sin(TURN), to = unit([wx * c - wz * s, wy, wx * s + wz * c]); q.d = unit(mixv(q.d, to, ease(dt, 24)));
    const d = unit(mixv([.72, -.5, .5], q.d, q.up)), pull = q.pull, grip = add([.05, .6 - .1 * (1 - q.up), .44], d, lerp(.24, .34, q.up) + pull * .05 + kick * .06), face = unit(add(d, [0, 0, 1], .62 - pull * .12)); held(b, face, .2 - kick * .5);
    const calm = add(grip, face, -.36 * BOW), full = add(grip, d, -(.36 + .52 * pull) * BOW); let hand = mixv(calm, full, clamp(pull * 2, 0, 1));
    if (aiming && since < w && !p.draw) { const away = add(calm, [-.12, .1, -.05]), box = [-.27, .66, -.2]; hand = load < .22 ? mixv(add(grip, d, -.55), away, load / .22) : load < .5 ? mixv(away, box, soft((load - .22) / .28)) : mixv(box, calm, soft((load - .5) / .4)); }
    b.reset(); b.q[1] = .42 + Math.sin(t * 2.6) * .007 - kick * .02; b.q[5] = .1 * pull - .12 * kick; b.q[3] = -.04 * pull; b.q[6] = clamp(-d[1] * .7, -.5, .4); b.q[7] = lerp(.5, 1.05, q.up); b.set("fL", .2, .08, .03).set("fR", -.2, .08, -.03); b.put("aL", ...grip); b.put("aR", ...hand);
  }
  // after the figures have moved: the string goes through the real hand, and the arrow starts at the real bow
  function strings() {
    for (const p of K.players.values()) {
      const f = p.fig; if (!f) continue; if (!f.gear) equip(p); if (!f.root.visible) continue; const q = p.arc, play = q && f.act !== Acts.idle && K.team.includes(p) && K.phase !== "setup", since = clock - p.loose, load = clamp(since / Math.max(.25, wait(p)), 0, 1), touch = play && (p.draw || load > .88);
      f.gear.set(touch ? E.v.copy(f.hands.R).applyMatrix4(E.m.copy(f.grip.L).invert()).divideScalar(BOW) : null, play && p.arrows !== 0 && (p.draw || load > .62) ? p.triple > 0 ? 3 : 1 : 0, p.hot);
      if (play) { E.v.copy(f.hands.L).applyMatrix4(f.root.matrixWorld); p.from = [E.v.x, -E.v.z, E.v.y]; }
    }
  }

  // ------------------------------------------------------------------ how an arrow flies
  // It starts at the bow and is on the line of sight long before the first row: it lands exactly where the sight was.
  function path(f, y) {
    const s = (y - CAM.pos[1]) / f.d[1], k = Math.max(0, 1 - (y - f.y0) / 10.5), q = k * k, o = (f.y0 - CAM.pos[1]) / f.d[1];
    return [CAM.pos[0] + f.d[0] * s + (f.x0 - CAM.pos[0] - f.d[0] * o) * q + f.wind * y * y * .00125, y, CAM.pos[2] + f.d[2] * s + (f.z0 - CAM.pos[2] - f.d[2] * o) * q - Math.pow(1 - f.power, 1.5) * .013 * y * y];
  }
  function draw(p) { if (!running() || p.draw || p.cool > clock || p.arrows === 0 || !K.team.includes(p)) return; p.draw = clock; A.pull(); }
  function shoot(p, power = pulled(p), shaky = clamp((clock - p.draw - SHAKY) / 2, 0, 1)) {
    if (!p.draw) return; const [sx, sy] = sway(p); p.draw = 0; if (!running() || p.cool > clock || p.arrows === 0) return; p.cool = clock + wait(p); p.loose = clock; if (p.arrows > 0) p.arrows--; p.shots++; power = Math.max(power, .12);
    const n = p.triple > 0 ? 3 : 1, [x0, y0, z0] = p.from || [0, .6, 1]; if (p.triple > 0) p.triple--; const group = { hit: false, left: n };
    for (let i = 0; i < n; i++) { const [px, py] = aimPx(p.cx + sx + (n > 1 ? (i - 1) * .075 : 0) + (Math.random() - .5) * shaky * .06, p.cy + sy + (Math.random() - .5) * shaky * .08); flights.push({ p, group, d: rayAt(px, py), x0, y0, z0, y: y0, power, wind: wind * K.opts.wind * K.opts.more, hot: p.hot, v: lerp(46, 84, power), past: [] }); }
    A.loose(power); state(p);
  }
  // what stands in the way: the wall, its towers, the bridge, the hay
  function blocked(x, y0, y1, z) {
    if (z <= .02) return y1; if (!castle()) { if (y0 < 23.1 && y1 >= 23.1 && Math.abs(x) < 12.3 && z > 2.45 && z < 2.95) return 23.1; for (const [a, b] of SPOT) if (y0 < b - .6 && y1 >= b - .6 && Math.abs(x - a) < 1.2 && z < 1.1) return b - .6; }
    if (y0 < 33.8 && y1 >= 33.8 && Math.abs(x) < 13.4 && z < 5.75 && !(Math.abs(x) < 1.7 && z < 4.4)) return 33.8; if (y0 < 32.6 && y1 >= 32.6 && Math.abs(Math.abs(x) - 15.2) < 2.5 && z < 9.8) return 32.6; return 0;
  }
  function fly(f, dt) {
    const y0 = f.y, y1 = Math.min(75, y0 + f.v * dt); let best = null;
    for (const t of T) { if (t.dead || t.s < .5 || t.y <= y0 || t.y > y1) continue; const q = path(f, t.y), d = Math.hypot(q[0] - t.x, (q[2] - t.z) * (t.kind === "duck" ? 1.15 : 1)), r = t.R || t.r; if (d < r + (t.disc2 ? lv().help * .5 : lv().help) && (!best || t.y < best.t.y)) best = { t, d: d / r, q }; }
    const e = path(f, y1), stop = blocked(e[0], y0, y1, e[2]);
    if (best && !(stop && stop < best.t.y && e[2] > .02)) { f.y = best.t.y; f.done = true; hit(f, best.t, best.d, best.q); return; }
    if (stop) { f.done = true; let y = stop; if (e[2] <= .02) { const a = path(f, y0); y = y0 + (y1 - y0) * clamp(a[2] / Math.max(.001, a[2] - e[2]), 0, 1); } f.y = y; const q = path(f, y); FX.stuck(f, null, q); missed(f, q, e[2] > .02 ? "wall" : "ground"); return; }
    f.y = y1; f.past.unshift(path(f, y1)); if (f.past.length > 17) f.past.pop(); if (y1 >= 75) { f.done = true; missed(f, path(f, 60), "sky"); }
  }
  function missed(f, q, where) {
    const p = f.p; if (where !== "sky") A.wood(); else A.miss(); f.group.left--; if (f.group.hit || f.group.left > 0) return;
    if (p.hot) { p.hot = false; rise(q[0], q[1], Math.max(q[2], .6) + .6, "انطفت!", "#d8c8b8", .8); if (p.fig) p.fig.feel("sad", 1); } p.run = 0; if (!castle()) say(Math.random() < .7 ? "miss" : "bad", { chance: .3, every: 14 });
    told(p, { pts: 0, label: f.power < .7 ? "شدّوا أكثر!" : "طاش!" }); state(p);
  }
  function score(p, pts, t, q, label, o = {}) {
    const k = (p.hot ? 2 : 1) * (p.twice > 0 ? 2 : 1), sum = pts > 0 ? pts * k : pts; p.score = Math.max(0, p.score + sum); p.hits++; if (p.fig) p.fig.feel(pts > 0 ? o.big ? "joy" : "grin" : "wow", 1);
    if (pts > 0) { p.run++; p.best = Math.max(p.best, p.run); if (p.run === HOT) { p.hot = true; A.hot(); rise(p.arc ? p.arc.x : 0, .5, 2.7, "سهم النار! ×2", "#ff7a1a", Math.min(1.25, 3.9 / people().length)); } } else { p.run = 0; p.hot = false; }
    rise(q[0], q[1] - .3, q[2] + (o.up || .5), (sum > 0 ? "+" : "") + sum, o.color || p.color, o.big ? 1.5 : 1.05, label); told(p, { pts: sum, ring: o.ring || 0, gold: o.gold ? 1 : 0, bull: o.bull ? 1 : 0, kind: t.kind, bad: pts < 0 ? 1 : 0, label: label || "" }); state(p); goal();
  }
  function hit(f, t, d, q) {
    const p = f.p; f.group.hit = true; f.group.left--; joy = Math.max(joy, .35);
    if (t.kind === "gift") { gift(p, t, q); return; }
    if (t.kind === "barrel") { FX.boom(t.x, t.y, 1); A.boom(); t.dead = true; S.shake(.9); p.hits++; rise(t.x, t.y, 2.4, "بوم!", "#ffb52e", 1.6); for (const o of T.slice()) if (!o.dead && o.hp && Math.hypot(o.x - t.x, o.y - t.y) < 6.4 && !(o.fly > 2.4)) harm(p, o, 3, [o.x, o.y, o.z], true); told(p, { pts: 5, kind: "barrel", label: "انفجار!" }); return; }
    if (t.hp) { FX.ouch(t, q, p.color); harm(p, t, f.hot ? 2 : 1, q); return; }
    if (t.kind === "balloon") {
      t.dead = true; FX.pop(t); A.pop(); if (t.bomb) { A.boom(); S.shake(.7); FX.boom(t.x, t.y, .6, t.z); say("bad", { chance: .5, every: 14 }); score(p, -10, t, q, "قنبلة!", { color: "#ff5a5a", big: true }); return; }
      if (t.gold) A.gold(); score(p, t.pts, t, q, t.gold ? "ذهبي!" : "", { gold: t.gold, big: t.gold }); return;
    }
    if (t.kind === "plate") { t.dead = true; FX.shatter(t); A.smash(); if (t.gold) A.gold(); score(p, t.pts, t, q, d < .4 ? "بالنص!" : "", { gold: t.gold, big: d < .4 }); return; }
    if (t.kind === "duck") { t.down = .001; A.quack(); FX.feathers(t); if (t.gold) A.gold(); score(p, t.pts, t, q, t.gold ? "بطة ذهبية!" : "", { gold: t.gold, big: t.gold }); return; }
    // a round target: ten rings
    const ring = d >= 1 ? 1 : 10 - Math.floor(d * 10), bull = d < .12; FX.stuck(f, t, q); t.shake = 1; A.thud(t.y); let label = "";
    if (t.gold) { t.dead = true; FX.golden(t); A.gold(); joy = 1; p.hop = .6; say("bull", { chance: .6, every: 12 }); score(p, ring + 20, t, q, "الذهبية!", { ring, gold: true, big: true, color: "#ffd23b" }); return; }
    if (bull) { label = "عين الثور!"; p.bulls++; p.hop = .6; A.bull(); joy = 1; FX.bull(q, p.color); say("bull", { chance: .6, every: 10 }); } else if (ring >= 9) { label = "ممتاز!"; joy = .8; say("good", { chance: .25, every: 25 }); }
    const more = t.more || 0; score(p, ring + more + (bull ? 5 : 0), t, q, label || (more ? "بعيد +" + more : ""), { ring, bull, big: bull }); if (t.stand === "pop") t.leave = Math.min(t.leave, gt + .45);
  }
  function gift(p, t, q) {
    t.dead = true; FX.pop(t); A.gift(); const txt = { triple: "ثلاث أسهم مرة وحدة!", double: "نقاط دبل!", quick: "يد سريعة!" }[t.power]; if (t.power === "triple") p.triple = 4; else if (t.power === "double") p.twice = 9; else p.quick = 9;
    p.hits++; if (p.fig) p.fig.feel("joy", 1.2); rise(q[0], q[1], q[2] + .8, txt, "#fff4e4", 1.15); told(p, { pts: 0, kind: "gift", label: txt }); state(p);
  }
  function harm(p, t, n, q, blast) {
    if (t.dead) return; if (t.armor > 0 && !blast) { t.armor--; t.sq = 1; A.wood(); FX.shield(t); rise(q[0], q[1], q[2] + .7, "انكسر الدرع!", "#ffd9a0", .95); p.run++; if (p.run === HOT) { p.hot = true; A.hot(); } told(p, { pts: 1, kind: "shield", label: "انكسر الدرع!" }); state(p); return; }
    t.hp -= n; t.sq = 1; t.push = .35; A.hurt(); if (t.hp > 0) { rise(q[0], q[1], q[2] + .6, "باقي " + t.hp, "#fff4e4", .85); p.run++; told(p, { pts: 1, kind: "foe", label: "باقي له " + t.hp }); state(p); return; }
    t.dead = true; FX.poof(t); p.kills++; if (t.kind === "boss") { S.shake(1); joy = 1; A.gold(); say("good", { must: true }); } score(p, { run: 5, tank: 10, fly: 12, boss: 60 }[t.kind], t, q, t.kind === "boss" ? "طاح الزعيم!" : "", { big: t.kind === "boss" });
  }

  // ------------------------------------------------------------------ what appears
  const put = o => { const t = Object.assign({ s: 1, a: 0, dir: 1, born: gt, z: 1, x: 0, y: 15, r: 1 }, o); if (t.kind === "disc") t.disc2 = true; T.push(t); R.add(t); return t; }, gone = t => { R.drop(t); if (t.bar) { S.drop(t.bar); t.bar = null; } };
  const size = () => lv().size, LOOK = [0xff4f6d, 0x3b9dff, 0x35c46a, 0xc06bff, 0xff8b2e];
  function railDisc(row, x, dir, v, o = {}) { const Q = ROW[row], r = Q.r * size() * (o.gold ? .82 : 1); return put(Object.assign({ kind: "disc", stand: "cart", row, y: Q.y, base: Q.z, r, z: Q.z + r * 1.1 + .55, x, dir, v, more: Q.more, s: 0, go(t, dt) { t.x += t.dir * t.v * dt; const e = 11.3 - Math.abs(t.x); if (t.x * t.dir > 11.3) { if (t.once) { t.dead = true; return; } t.x = -11.3 * t.dir; FX.bare(t); } t.s = clamp(Math.min(e / 1.1, (gt - t.born) * 3), 0, 1); } }, o)); }
  const popUp = () => { const free = SPOT.map((s, i) => i).filter(i => !T.some(t => t.spot === i)); if (!free.length) return; const i = pick(free), [x, y] = SPOT[i], back = y > 25, r = (y < 15 ? 1.05 : back ? 1.35 : 1.18) * size(), gold = Math.random() < .12, top = (back ? 4.1 : 1.5) + r; put({ kind: "disc", stand: "pop", spot: i, x, y: y + .8, r: gold ? r * .85 : r, gold, base: 0, z: -r, top, more: y < 15 ? 2 : back ? 7 : 4, leave: gt + 2.7 / lv().v, go(t) { const u = Math.min((gt - t.born) / .28, 1), d = clamp((gt - t.leave) / .25, 0, 1); t.z = lerp(-t.r - .2, t.top, clamp(u * (2 - u) + Math.sin(u * Math.PI) * .12, 0, 1.1) * (1 - d * d)); if (d >= 1) t.dead = true; } }); A.rise(); };
  const balloon = () => { const q = Math.random(), gold = q < .09, bomb = !gold && q < .24, y = rnd(12, 30), r = (gold ? .7 : .92) * (1 + (y - 12) * .012) * size(), x = rnd(-9.4, 9.4), v = rnd(2, 3.1) * lv().v * (gold ? 1.5 : 1); put({ kind: "balloon", x, x0: x, y, z: -1.6, r, gold, bomb, col: gold ? 0xffc23d : bomb ? 0x23232c : pick(LOOK), pts: gold ? 25 : y > 22 ? 9 : 6, v, ph: rnd(0, 6), go(t, dt) { t.z += t.v * dt; t.x = t.x0 + Math.sin(clock * 1.1 + t.ph) * .7; t.a = Math.sin(clock * 1.7 + t.ph) * .1; if (t.z > 13.5) t.dead = true; } }); };
  const plate = (side = pick([-1, 1]), y = rnd(16, 28)) => { const gold = Math.random() < .13, v = lv().v, up = rnd(8.4, 10.2) * Math.sqrt(v); put({ kind: "plate", x: side * 13, y, z: 1.6, r: .98 * size() * (gold ? .85 : 1) * (1 + (y - 16) * .012), gold, col: pick([0xff7a3d, 0xff5a8a, 0x3bb0ff, 0x4fd07a]), pts: gold ? 25 : 12, vx: -side * rnd(8, 10) * v, vz: up, spin: rnd(4, 8), grav: 6.2 * v, go(t, dt) { t.vz -= t.grav * dt; t.x += t.vx * dt; t.z += t.vz * dt; t.turn = (t.turn || 0) + dt * t.spin; t.tip = 1 + Math.sin(t.turn) * .3; if (t.z < .4) { t.dead = true; FX.shatter(t, true); } } }); A.throw(); };
  const swing = i => { const y = [13, 20, 28][i % 3], L = [12.4, 11, 9.2][i % 3], cx = [-5.4, 4.6, -1.5, 6.6, -7][i], r = [1.1, 1.22, 1.4][i % 3] * size(); put({ kind: "disc", stand: "rope", x: cx, y, r, L, cx, more: [2, 4, 7][i % 3], z: 20, ph: i * 1.7, go(t) { const th = .5 * Math.sin(clock * (.95 + i * .08) * lv().v * 1.25 + t.ph), up = t.leaving ? clamp((gt - t.leaving) / .8, 0, 1) : 1 - clamp((gt - t.born) / .8, 0, 1); t.x = t.cx + Math.sin(th) * t.L; t.z = 16.4 - Math.cos(th) * t.L + up * up * 12; t.a = th; if (t.leaving && up >= 1) t.dead = true; } }); };
  const duck = (row, i) => { const v = 2.7 * lv().v, dir = row ? -1 : 1, gold = Math.random() < .14; put({ kind: "duck", row, x: -dir * (12 + i * 3.5), y: row ? 13 : 11, z: 1.7, r: .92 * size(), dir, gold, pts: gold ? 25 : 8, bob: rnd(0, 6), go(t, dt) { t.x += t.dir * v * dt; if (t.x * t.dir > 12.2) { if (wave && wave.k === "ducks" && gt < wave.end - 2) { t.x -= t.dir * 28; t.down = 0; } else t.dead = true; } if (t.down) t.down = Math.min(1, t.down + dt * 5); t.tip = -(t.down || 0) * 1.5; t.s = Math.abs(t.x) > 11.9 || t.down >= 1 ? 0 : Math.min(clamp((12.2 - Math.abs(t.x)) * 1.4, 0, 1), clamp(seaUp * 2 - .4, 0, 1)); if (seaUp < .05 && !(wave && wave.k === "ducks")) t.dead = true; t.z = (row ? 1.95 : 1.75) + Math.sin(clock * 3 + t.bob) * .14 - (1 - seaUp) * 2; } }); };
  const WAVES = {
    rails: { name: "سكة الأهداف", secs: 15, open() { [[0, 2, 2.4], [1, 2, 2.1], [2, 2, 1.8]].forEach(([row, n, v]) => { const d = pick([-1, 1]); for (let i = 0; i < n; i++) railDisc(row, (-11 + i * 22 / n + rnd(0, 3)) * d, d, v * lv().v); }); } },
    pops: { name: "يظهر ويختفي", secs: 14, step(w) { if (gt > w.next) { w.next = gt + .62 / lv().v; popUp(); } } },
    balloons: { name: "بالونات!", sub: "انتبهوا من القنابل السوداء", secs: 14, step(w) { if (gt > w.next) { w.next = gt + .48 / lv().v; balloon(); } } },
    plates: { name: "صحون طايرة", secs: 14, step(w) { if (gt > w.next) { w.next = gt + 1.05 / lv().v; const y = rnd(16, 26); plate(1, y); if (Math.random() < .55) plate(-1, y + 2); } } },
    swings: { name: "المراجيح", secs: 15, open() { for (let i = 0; i < 5; i++) swing(i); } },
    ducks: { name: "البط السابح", secs: 15, sea: 1, open() { for (let i = 0; i < 8; i++) duck(0, i); for (let i = 0; i < 8; i++) duck(1, i + .5); } },
  };
  function nextWave() {
    if (!order.length) { order = shuffle(Object.keys(WAVES)); if (wave && order[0] === wave.k) order.push(order.shift()); if (!waveNo) { order = order.filter(k => k !== "rails"); order.unshift("rails"); } }
    const k = order.shift(), w = WAVES[k]; for (const t of T) if (t.kind !== "gift") { if (t.stand === "rope") t.leaving = gt; else if (t.kind === "disc") { t.once = true; if (t.stand === "cart") t.dead = true; else t.leave = gt; } }
    waveNo++; wave = { k, def: w, end: gt + w.secs, next: gt + .5, from: gt }; if (w.open) w.open(wave); if (waveNo > 1) { A.wave(); K.news(w.name, w.sub || "", 2200); }
  }

  // ------------------------------------------------------------------ the castle: everybody together
  const SIEGE = [["run", "run", "run", "run", "run", "run"], ["run", "tank", "run", "fly", "run", "tank", "run"], ["fly", "tank", "run", "run", "fly", "tank", "fly", "run", "run"], ["tank", "fly", "tank", "run", "run", "fly", "tank", "run", "fly", "tank", "run"], ["run", "fly", "tank", "run", "boss", "run", "fly", "run", "tank", "fly", "run", "run"]];
  function siege(n) {
    waveNo = n; const l = SIEGE[n - 1], more = Math.round((people().length - 1) * l.length * .34), list = l.slice(); for (let i = 0; i < more; i++) list.splice(Math.floor(Math.random() * list.length), 0, pick(n === 1 ? ["run"] : ["run", "run", "tank", "fly"]));
    wave = { k: "siege", list, next: gt + 1.6, gap: (2.2 - n * .16) / lv().v / Math.pow(Math.max(1, people().length), .4) }; if (n > 1) K.news(n === SIEGE.length ? "الموجة الأخيرة" : "الموجة " + n, n === SIEGE.length ? "معها الزعيم!" : "", 2200); A.wave(); for (const t of T) if (t.kind === "barrel") t.dead = true; for (let i = 0; i < 2; i++) put({ kind: "barrel", x: (i ? 1 : -1) * rnd(2, 8.5), y: rnd(11, 24), z: .65, r: 1, R: .85 });
  }
  function foe(kind) {
    const v = lv().v, o = { run: { r: .95, hp: 1, v: 2.5 }, tank: { r: 1.12, hp: 1, v: 1.75, armor: 1 }, fly: { r: .92, hp: 1, v: 2.9, fly: rnd(2.6, 5.2) }, boss: { r: 2.5, hp: 8 + Math.max(1, people().length) * 3, v: 1.05 } }[kind], x = rnd(-9.5, 9.5);
    return put(Object.assign(o, { kind, x: x * .25, x1: x, y: 33, v: o.v * (.75 + v * .35), hop: rnd(0, 6), z: 1, s: 0, max: o.hp, go(t, dt) {
      if (t.push > 0) { t.push -= dt; t.y += dt * 2.4; } else { t.y -= t.v * dt; t.hop += dt * t.v * (t.kind === "boss" ? 2.2 : 2.9); } t.s = clamp((gt - t.born) * 2.5, 0, 1); t.sq = Math.max(0, (t.sq || 0) - dt * 4); const k = clamp((33 - t.y) / 9, 0, 1); t.x = lerp(t.x1 * .2, t.x1, k) + (t.fly ? Math.sin(clock * 1.6 + t.x1) * 1.6 * k : Math.sin(t.hop * .3) * .4); t.z = (t.fly || Math.abs(Math.sin(t.hop)) * .55 * t.r) + .95 * t.r; t.R = t.r * 1.02; t.turn = Math.atan2(t.x, t.y) * .4;
      if (t.y < 3.6 && running()) { t.dead = true; hearts -= t.kind === "boss" ? 3 : 1; S.shake(1); A.gate(); FX.crash(t); rise(t.x, 3.4, 2, "ضرب السور!", "#ff6b6b", 1.3); say("bad", { chance: .35, every: 20 }); for (const p of people()) { K.tell(p, { t: "b", k: "gate", hearts: Math.max(0, hearts) }); if (p.fig) p.fig.feel("wow", 1); } if (hearts <= 0) { hearts = 0; finish(false); } }
    } }));
  }
  function sendGift() { put({ kind: "gift", power: pick(["triple", "double", "quick"]), x: rnd(-8, 8), x0: 0, y: rnd(16, 22), z: 13, r: .95 * size(), R: 1.25 * size(), go(t, dt) { t.z -= 1.7 * dt; t.a = Math.sin(clock * 1.6) * .16; t.x += Math.cos(clock * 1.6) * dt * .8; if (t.z < .9) t.dead = true; } }); Snd.tone(1200, 1700, .12, "sine", .07); }

  // ------------------------------------------------------------------ bits that fly about
  const FX = {
    bare(t) { if (t.disc) for (const a of t.disc.children.slice()) if (a.userData.vane) { a.visible = false; t.disc.remove(a); } },
    stuck(f, t, q) { if (!f.m) f.m = R.arrow(f.hot ? "#ff7a1a" : f.p.color); const a = path(f, q[1] - .6); R.aim(f.m, ...q, ...sub(q, a), .34); f.stuck = true; R.stick(f.m, t); R.smash(q[0], q[1] - .2, q[2], t ? 5 : 4, t ? [0xe2b765, 0xc99a45] : [0xb99a6a, 0x8a7a5a], 2.4, .5); if (f.hot) R.burst(q[0], q[1] - .3, q[2], 26, 0xff8a2a, 5, { size: .3 }); },
    bull(q, c) { R.burst(q[0], q[1] - .4, q[2], 46, hex(c), 7, { size: .24, life: .9 }); R.burst(q[0], q[1] - .4, q[2], 30, 0xffe08a, 5, { size: .3, life: .7 }); },
    golden(t) { R.smash(t.x, t.y - .2, t.z, 22, [0xffd23b, 0xffb52e, 0xfff0b0], 8, 1.1); R.burst(t.x, t.y - .3, t.z, 80, 0xffd23b, 9, { size: .3, life: 1.1 }); },
    pop(t) { const c = t.kind === "gift" ? 0xffffff : t.bomb ? 0xff5a2a : t.col; R.burst(t.x, t.y - .2, t.z, 34, c, 7, { size: .24, g: 4 }); R.smash(t.x, t.y, t.z, 10, [c, c, 0xffffff], 5, .7); },
    shatter(t, low) { const c = t.gold ? 0xffc23d : t.col; R.smash(t.x, t.y, Math.max(.3, t.z), low ? 6 : 16, [c, c, 0xffffff], low ? 2.5 : 7, 1.1); if (!low) R.burst(t.x, t.y - .2, t.z, 26, c, 6, { size: .22 }); },
    feathers(t) { R.smash(t.x, t.y, t.z + .4, 12, [0xffdf3a, 0xffffff, 0xf5b81f], 4, .7); },
    boom(x, y, k, z = 1) { R.burst(x, y, z, 90 * k, 0xff8a2a, 13, { size: .7, life: .8, g: 3 }); R.burst(x, y, z, 50 * k, 0xffe08a, 8, { size: .9, life: .5, g: 0 }); R.smash(x, y, z, 18, [0xe0362c, 0x4a4f5e, 0xffc23d], 9, 1.2); },
    ouch(t, q, c) { R.burst(q[0], q[1] - .3, q[2], 18, hex(c), 5, { size: .22 }); }, shield(t) { R.smash(t.x, t.y - 1, t.z, 14, [0xa4693a, 0x7a4a2a, 0x6f7586], 6, 1.1); },
    poof(t) { const n = t.kind === "boss" ? 3 : 1; R.burst(t.x, t.y, t.z, 40 * n, 0xffffff, 5 * Math.sqrt(n), { size: .5, life: .7, g: -1 }); R.smash(t.x, t.y, t.z, 12 * n, [{ run: 0xff7a59, tank: 0x7d6bff, fly: 0x35c8b4, boss: 0xe0365f }[t.kind], 0xffffff], 6, .9); if (n > 1) R.confetti(4, 0, 14); },
    crash(t) { R.smash(t.x, 3.2, 1, 22, [0xd8cdb8, 0xb5a88f, 0xf0e6d2], 7, 1.3); R.burst(t.x, 3.2, 1.2, 40, 0xffb08a, 7, { size: .5 }); },
  };
  // numbers that go up where something was hit. Every writing is painted once and used again
  const words = new Map(), spare = [];
  function paint(str, color) {
    const key = str + color; let w = words.get(key); if (w) { words.delete(key); words.set(key, w); return w; } const c = document.createElement("canvas"), g = c.getContext("2d"), px = 72, f = px + "px Lalezar, 'Segoe UI', Tahoma, sans-serif"; g.font = f; c.width = Math.ceil(g.measureText(str).width + px * .6); c.height = Math.ceil(px * 1.5); g.font = f; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = /[\u0600-\u06ff]/.test(str) ? "rtl" : "ltr"; g.lineJoin = "round"; g.strokeStyle = "#2b1206"; g.lineWidth = px * .24; g.strokeText(str, c.width / 2, px * .78); g.fillStyle = color; g.fillText(str, c.width / 2, px * .78);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; words.set(key, w = { t, k: c.width / c.height }); if (words.size > 70) { const [old, o] = words.entries().next().value; if (!floats.some(f2 => f2.w === o)) { o.t.dispose(); words.delete(old); } } return w;
  }
  function rise(x, y, z, str, color, k = 1, small = "") {
    const one = (text, c, h, up) => { const w = paint(text, c), s = spare.pop() || new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })); s.material.map = w.t; s.material.needsUpdate = true; s.renderOrder = 9; S.scene.add(s); floats.push({ s, w, x, y, z, h, up, t: 0 }); }, h = .062 * (y + 8.4) * k; one(str, color, h, 0); if (small) one(small, "#fff4e4", h * .6 / Math.max(1, k * .8), h * .62);
  }
  function floating(dt) { for (const f of floats) { f.t += dt; const u = f.t / 1.5, k = f.t < .12 ? .5 + f.t / .12 * .7 : 1.2 - Math.min(.2, (f.t - .12) * 1.4), h = f.h * k; f.s.position.set(f.x, f.z + f.up + u * .06 * (f.y + 8.4), -f.y); f.s.scale.set(h * f.w.k, h, 1); f.s.material.opacity = clamp((1 - u) * 3, 0, 1); if (u >= 1) { f.gone = true; f.s.removeFromParent(); if (spare.length < 24) spare.push(f.s); } } floats = floats.filter(f => !f.gone); }

  // ------------------------------------------------------------------ over the picture: where everybody points, scores, clock, wind
  function sight(p) {                      // a ring that closes while the bow is drawn
    let s = sights.get(p.id); if (!s) { const el = document.createElement("div"); el.className = "sgt"; el.innerHTML = "<canvas></canvas><b></b>"; SG.appendChild(el); sights.set(p.id, s = { el, c: el.firstChild, g: el.firstChild.getContext("2d"), key: "" }); }
    const u = unitPx(), [sx, sy] = sway(p), [x, y] = aimPx(p.cx + sx, p.cy + sy), k = pulled(p), ready = p.cool <= clock && p.arrows !== 0, c = p.hot ? "#ff7a1a" : p.color, back = !p.draw && !ready && p.arrows !== 0 ? clamp(1 - (p.cool - clock) / wait(p), 0, 1) : -1, tired = p.draw && clock - p.draw > SHAKY, far = K.away(p);
    s.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"; s.el.classList.toggle("hi", y < u * 6.5); const key = [Math.round(k * 50), ready, c, p.triple > 0, Math.round(back * 30), tired, Math.round(u * 10), p.name, p.draw > 0, far].join(); if (key === s.key) return; s.key = key; s.el.style.opacity = far ? 0 : ready ? 1 : .55; s.el.style.setProperty("--pc", p.color); s.el.lastChild.textContent = people().length > 1 ? p.name : "";
    const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(u * 11 * d), g = s.g, U = u * d / 12.8 * 1.0; if (s.c.width !== w) s.c.width = s.c.height = w; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); const r = lerp(31, 17, k) * U; g.lineCap = "round";
    for (const [lw, col] of [[8.5 * U, "rgba(20,8,2,.6)"], [4.6 * U, c]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, n = p.triple > 0 && !(i % 2) ? 16 : 9; g.moveTo(Math.cos(a) * (r - 6 * U), Math.sin(a) * (r - 6 * U)); g.lineTo(Math.cos(a) * (r + n * U), Math.sin(a) * (r + n * U)); } g.stroke(); }
    g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 4.4 * U, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 2.8 * U, 0, 7); g.fill();
    if (p.draw) { g.lineWidth = 5 * U; g.strokeStyle = "rgba(20,8,2,.55)"; g.beginPath(); g.arc(0, 0, r + 13 * U, 0, 7); g.stroke(); g.strokeStyle = k >= 1 ? tired ? "#ff5a5a" : "#fff" : "#ffd43b"; g.beginPath(); g.arc(0, 0, r + 13 * U, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke(); } else if (back >= 0) { g.lineWidth = 4 * U; g.strokeStyle = "#fff"; g.beginPath(); g.arc(0, 0, r + 9 * U, -Math.PI / 2, -Math.PI / 2 + back * TAU); g.stroke(); }
  }
  const under = (p, first) => p.arrows >= 0 ? p.arrows ? "باقي " + arrowsN(p.arrows) : "خلصت الأسهم" : p.twice > 0 ? "نقاط دبل " + Math.ceil(p.twice) : p.quick > 0 ? "يد سريعة " + Math.ceil(p.quick) : p.triple > 0 ? "ثلاث أسهم" : p.hot ? "نار! ×2" : p.run > 1 ? p.run + " ورا بعض" : first ? "المتصدر" : "";
  function board() { const l = people(), top = Math.max(1, ...l.map(p => p.score)); X.board(p => ({ text: under(p, l.length > 1 && p.score === top), on: p.hot, dim: K.away(p), mood: p.hot ? "joy" : undefined })); }
  const mmss = s => s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : String(s);
  function dial() {
    const o = K.opts, m = mode(); if (castle()) return K.clock("♥".repeat(Math.max(0, hearts)) + "♡".repeat(Math.max(0, HEARTS - hearts)), "الموجة " + Math.max(1, waveNo) + " من " + SIEGE.length, hearts === 1);
    const line = m === "fair" && wave && wave.def ? wave.def.name.replace("!", "") : MODES[m], s = Math.max(0, Math.ceil(left)); K.clock(o.goal === "time" ? mmss(s) : o.goal === "points" ? Math.max(0, ...people().map(p => p.score)) + " / " + o.points : arrowsN(people().reduce((a, p) => a + Math.max(0, p.arrows), 0)), line, o.goal === "time" && s <= 10 && K.phase === "play");
  }
  function breeze() { if (!K.opts.more || !K.opts.wind) return; const n = Math.round(Math.abs(wind) * 18 * K.opts.wind), key = n + (wind < 0 ? "l" : "r"); if (!gust) gust = X.box("", "awnd"); if (gust.key === key) return; gust.key = key; const w = clamp(n * 1.4, 10, 40); gust.el.innerHTML = '<svg viewBox="0 0 50 24"><path d="M' + (25 - w / 2) + " 12H" + (25 + w / 2) + "M" + (wind < 0 ? 25 - w / 2 + 8 + " 5L" + (25 - w / 2) + " 12l8 7" : 25 + w / 2 - 8 + " 5L" + (25 + w / 2) + " 12l-8 7") + '" fill="none" stroke="#8fd8ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><b style="font-weight:400">ريح ' + n + "</b>"; }

  // ------------------------------------------------------------------ the camera
  function camera(dt) {
    camT += dt; if (cam === "menu") return; const t = camT; let c = CAM;
    if (cam === "open") { const u = soft(t / 3.6), a = lerp(2.75, 0, u), r = lerp(17, 22.4, u); c = { pos: [Math.sin(a) * r, 14 - Math.cos(a) * r, lerp(3, CAM.pos[2], u) + 8.5 * Math.sin(Math.PI * u)], at: mixv([0, 0, 1.6], CAM.at, soft((t - .9) / 2.5)), fov: lerp(50, CAM.fov, u) }; if (t >= 3.6) cam = "play"; }
    R.look(c);
  }

  // ------------------------------------------------------------------ the computer players: they look for something near their sight, follow it and let go
  function robot(p, dt) {
    const B = BOT[K.opts.level], q = p.ai ||= { t: null, at: clock + rnd(.2, 1.2), till: 0, ex: 0, ey: 0 }; if (p.arrows === 0) return;
    if (!q.t || q.t.dead || q.t.s < .4 || clock > q.till) {
      const near = t => { const [a, b] = pxAim(...see(t.x, t.y, t.z)); return Math.abs(a) < 1.04 && Math.abs(b) < 1.04; }, L = T.filter(t => !t.dead && t.s > .4 && !t.bomb && t.z > .3 && near(t) && !(t.kind === "barrel" && T.filter(o => o.hp && !o.dead && Math.hypot(o.x - t.x, o.y - t.y) < 5.5).length < 2)), val = t => { const [a, b] = pxAim(...see(t.x, t.y, t.z)); return Math.hypot(a - p.ax, b - p.ay) + (t.hp ? t.y * .05 : -(t.gold ? .5 : 0) - (t.more || 0) * .03) + rnd(0, .4); };
      q.t = L.length ? L.reduce((a, t) => { const v = val(t); return !a || v < a[1] ? [t, v] : a; }, null)[0] : null; q.till = clock + 3; q.ex = rnd(-1, 1) * B.miss; q.ey = rnd(-1, 1) * B.miss * 1.4; if (!q.t) return;
    }
    const t = q.t, s = (t.y - .7) / 80 + .03, w = wind * K.opts.wind * K.opts.more * t.y * t.y * .00125, [ax, ay] = pxAim(...see(t.x + (t.mx || 0) * s - w * .8, t.y, t.z + (t.mz || 0) * s)), k = ease(dt, 5); p.ax = clamp(p.ax + (ax + q.ex - p.ax) * k, -1.1, 1.1); p.ay = clamp(p.ay + (ay + q.ey - p.ay) * k, -1.1, 1.1);
    const off = Math.hypot(ax + q.ex - p.ax, ay + q.ey - p.ay); if (!p.draw) { if (clock > q.at && p.cool <= clock) draw(p); } else if (pulled(p) >= 1 && (off < .05 || clock - p.draw > 2)) { shoot(p, 1, 0); q.at = clock + wait(p) + rnd(.15, 1) * B.slow; q.t = null; }
  }

  // ------------------------------------------------------------------ a round
  function wipe() { for (const t of T) gone(t); T = []; flights = []; ghosts.clear(); for (const f of floats) f.s.removeFromParent(); floats = []; if (R) R.reset(); }
  function world(i, wall) { lastPlace = i; R.place(i); R.defend(wall); }
  const any = () => { const L = [0, 1, 2, 3].filter(i => i !== lastPlace); return pick(L); };
  // behind the menu and behind the winners something moves, too
  function scenery() { if (castle()) for (let i = 0; i < 5; i++) Object.assign(foe(["run", "tank", "fly", "run", "boss"][i]), { y: 15 + i * 2.6, x1: -7 + i * 3.5, v: 0, s: 1 }); else for (const [r, a] of [[0, -7], [0, 4], [1, -3], [1, 8], [2, -8], [2, 2]]) railDisc(r, a, 1, 1.2); }
  function idle(i) { wipe(); gt = 0; world(i !== undefined && i >= 0 ? i : K.opts.place === "auto" ? any() : +K.opts.place, false); scenery(); S.lit(0, 0, -5, 11); }
  function menu() { cam = "menu"; S.eye = null; S.noFit = false; idle(); S.cut([-1.2, 3.6, 7.6], [-.6, 2.1, -6], 34); S.offset(.17, .02, true); S.handheld(1); }
  function clean() { on = false; cam = "menu"; S.eye = null; S.noFit = false; seaUp = 0; wave = null; wind = 0; gust = null; wipe(); SG.innerHTML = ""; sights.clear(); document.body.classList.remove("arch"); for (const p of K.players.values()) { p.draw = 0; p.arc = null; p.hop = 0; if (p.fig) p.fig.rate = .07; } }
  async function play(team) {
    const o = K.opts, wall = castle(); gt = 0; waveNo = 0; order = []; goldAt = rnd(5, 9); giftAt = rnd(11, 16); nextAt = 0; breakT = 0; joy = 0; ten = false; HEARTS = hearts = { easy: 7, mid: 5, hard: 4 }[o.level]; left = wall || o.goal !== "time" ? 0 : o.time; wind = o.more && o.wind ? rnd(-1, 1) : 0; windTo = wind; windAt = 6;
    const [w, g] = WIDE[Math.min(6, team.length) - 1]; document.body.style.setProperty("--aw", w); document.body.style.setProperty("--ag", g); document.body.classList.add("arch"); world(o.place === "auto" ? any() : +o.place, wall); S.noFit = true; S.offset(0, 0, true); S.handheld(0); R.lit(); X.air(...AIR[R.at]); cam = "open"; camT = 0; camera(0);
    for (const p of team) { zero(p); if (!wall && o.goal === "arrows") p.arrows = o.arrows; p.cx = p.ax; p.cy = p.ay; post(p); K.tell(p, { t: "q", k: "bow", ti: MODES[mode()], wall: wall ? 1 : 0, v: [36 * AIM.x, 36 * AIM.y * innerHeight / innerWidth] }); state(p); }
    K.ribbon(MODES[mode()], wall ? "كلكم مع بعض: لا يوصلون السور!" : PLACE[R.at], 1800); await S.wait(2.15); if (K.phase !== "intro") return;
    K.count(() => { on = true; for (const p of people()) { p.loose = -9; p.cool = 0; } if (castle()) siege(1); else if (mode() === "fair") nextWave(); }, "أطلقوا!", "وجّهوا جوالاتكم لنص الشاشة");
  }
  function goal() { const o = K.opts; if (!running() || castle()) return; if (o.goal === "points" && people().some(p => p.score >= o.points)) finish(true); else if (o.goal === "arrows" && !flights.length && people().every(p => p.arrows === 0 || K.away(p))) finish(true); }
  async function finish(won) {
    if (!running()) return; on = false; const wall = castle(), o = K.opts, l = [...people()].sort((a, b) => b.score - a.score || b.bulls - a.bulls), solo = l.length === 1, sum = l.reduce((s, p) => s + p.score, 0), top = wall ? sum : l[0].score, tie = !wall && !solo && l[0].score === l[1].score, key = "archeryBest" + mode() + o.level + (wall ? "" : o.goal + o[o.goal]), old = +(localStorage.getItem(key) || 0), rec = top > old; if (rec) try { localStorage.setItem(key, top); } catch (_) { void _; }
    for (const p of l) { p.draw = 0; K.tell(p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" }); const f = p.fig; if (!f) continue; f.rate = .07; f.act = (b, t, dt) => { (won ? Acts.cheer : Acts.sad)(b, t, dt); held(b, [1, 0, .35], -.12); }; f.feel(won ? "joy" : "sad", 9); const from = f.root.rotation.y; f.root.scale.x = TALL; S.tween(.45, e => { f.root.rotation.y = lerp(from, .25, e); }); }
    SG.innerHTML = ""; sights.clear(); dial(); joy = won ? 1.6 : 0; if (won) { A.wave(); R.confetti(6, 0, 3); sfx.cheer(.8); } else sfx.aww(); await S.wait(1.9); if (K.phase !== "play") return;
    const note = p => "أصاب " + p.hits + " من " + p.shots + (p.best > 1 ? " · أطول سلسلة " + p.best : ""), sure = p => p.shots > 7 ? p.hits / p.shots : 0, B = X.most("bulls", 1), C = X.most("best", 4), D = X.most(sure, .5), sub = top > 0 ? rec ? "رقم قياسي جديد: " + pointsN(top) : "أعلى نتيجة هنا " + pointsN(old) : "", awards = [X.award("🎯", "عين الثور", B, B && arNum(B.bulls, "مرة", "مرتين", "مرات", "مرة")), X.award("🔥", "أطول سلسلة", C, C && C.best + " ورا بعض"), X.award("🏹", "ما يضيّع سهم", D, D && Math.round(sure(D) * 100) + "%")];
    if (wall) X.overTeam({ won, title: won ? "القلعة بخير!" : "وصلوا القلعة!", sub: won ? "صدّيتوا كل الموجات · " + sub : "وصلتوا الموجة " + waveNo + " من " + SIEGE.length + (rec && top > 0 ? " · " + sub : ""), rows: l.map(p => ({ p, score: p.score, note: p.kills ? "طيّح " + beastsN(p.kills) : note(p) })), awards: l.length > 1 ? awards : [] });
    else X.over({ rows: l.map(p => ({ p, score: p.score, note: note(p) })), tie, sub, prize: solo ? rec && top > 0 : undefined, awards: solo ? [] : awards }); R.defend(false); scenery();
  }
  function rules(dt) {
    const o = K.opts, m = mode(); if (o.more && o.wind) { if (gt > windAt) { windTo = clamp(windTo + rnd(-1, 1), -1, 1); windAt = gt + rnd(5, 9); } wind += (windTo - wind) * dt * .8; }
    if (m === "castle") {
      if (breakT > 0) { breakT -= dt; if (breakT <= 0) siege(waveNo + 1); return; } if (!wave) return;
      if (wave.list.length && gt > wave.next) { wave.next = gt + wave.gap * rnd(.7, 1.3); foe(wave.list.shift()); } if (gt > giftAt) { giftAt = gt + rnd(13, 18); sendGift(); } if (!wave.list.length && !T.some(t => t.hp)) { if (waveNo >= SIEGE.length) finish(true); else { breakT = 3.4; K.news("صدّيتوهم!", "استعدوا للي بعدها", 2000); A.gift(); if (hearts < HEARTS) hearts++; joy = 1; } } return;
    }
    if (o.goal === "time") { left -= dt; if (!ten && left <= 10 && o.time > 20) { ten = true; say("ten", { chance: .03, every: 25 }); } if (left <= 0) { left = 0; finish(true); return; } } else left += dt;
    if (m === "fair") { if (gt > wave.end) nextWave(); if (wave.def.step) wave.def.step(wave); if (gt > goldAt) { goldAt = gt + rnd(9, 14); if (["rails", "swings", "pops"].includes(wave.k)) { const d = pick([-1, 1]); railDisc(pick([1, 2]), -11.2 * d, d, 5.2 * lv().v, { gold: true, once: true }); A.shine(); } } }
    else if (m === "pop") { if (gt > nextAt) { nextAt = gt + .85 / lv().v / Math.sqrt(1 + (people().length - 1) * .4); popUp(); } }
    else if (m === "balloon") { if (gt > nextAt) { nextAt = gt + .5 / lv().v; balloon(); } }
    else if (m === "big" && !T.some(t => t.stand === "big")) put({ kind: "disc", stand: "big", y: 21.5, r: 2.15 * size(), z: 3.7, base: 0, s: 0, go(t) { const k = K.opts.level, s = gt * lv().v; t.s = clamp((gt - t.born) * 3, 0, 1); t.x = Math.sin(s * .62) * 7.4 + (k === "easy" ? 0 : Math.sin(s * 1.9) * 1.5) + (k === "hard" ? Math.sin(s * 3.1) * .9 : 0); t.z = 3.7 + (k === "easy" ? .35 : 1.1) * Math.sin(s * .9); t.a = Math.cos(s * .62) * -.05; } });
    if (m !== "big" && gt > giftAt) { giftAt = gt + rnd(14, 20); sendGift(); }
  }

  // ------------------------------------------------------------------ every frame
  function update(dt) {
    clock += dt; gt += dt; joy = Math.max(0, joy - dt * .55); const live = running(), show = ["countdown", "play"].includes(K.phase) && cam !== "menu"; camera(dt); strings();
    for (const p of K.players.values()) { if (live) { p.twice = Math.max(0, p.twice - dt); if (p.quick > 0) { p.quick = Math.max(0, p.quick - dt); if (!p.quick) state(p); } if (p.bot) robot(p, dt); } const k = ease(dt, 25); p.cx += (p.ax - p.cx) * k; p.cy += (p.ay - p.cy) * k; if (p.draw && K.away(p)) p.draw = 0; }
    if (live) rules(dt); const sea = live && wave && wave.def && wave.def.sea ? 1 : 0; seaUp += clamp(sea - seaUp, -dt * 1.6, dt * 1.6);
    for (const t of T) if (!t.dead) { t.shake = Math.max(0, (t.shake || 0) - dt * 3); const x = t.x, z = t.z; if (t.go) t.go(t, dt); if (dt > .001 && Math.abs(t.x - x) < 3) { t.mx = (t.x - x) / dt; t.mz = (t.z - z) / dt; } }
    for (const t of T) { if (t.dead) gone(t); else if (t.hp && t.max > 1 && cam !== "menu") { if (!t.bar) { t.bar = S.gauge(t.r * 1.5, .3, "#ff4f6d"); } t.bar.position.set(t.x, t.z + t.r * 1.45, -t.y); t.bar.set(t.hp / t.max); } } T = T.filter(t => !t.dead); for (const f of flights) fly(f, dt); flights = flights.filter(f => !f.done); if (live) goal();
    for (const f of flights) { if (f.stuck) continue; if (!f.m) f.m = R.arrow(f.hot ? "#ff7a1a" : f.p.color); const q = path(f, f.y), a = path(f, Math.max(f.y0, f.y - .8)), c = f.hot ? "#ff7a1a" : f.p.color; R.aim(f.m, ...q, ...(f.y - f.y0 > .05 ? sub(q, a) : f.d)); ghosts.set(f, { pts: [[...a], ...f.past.slice(1)], c, a: .9, hot: f.hot }); if (f.hot && Math.random() < .8) R.burst(...q, 3, 0xff8a2a, 1.6, { size: .42, life: .35, g: -1 }); }
    for (const [f, g] of ghosts) { R.streak(g.pts, g.c, g.a, g.hot ? .2 : .1); if (f.done) { g.a -= dt * 3.4; if (g.a <= 0) { ghosts.delete(f); if (f.m && !f.stuck) f.m.visible = false; } } } floating(dt);
    if (show) { for (const p of people()) sight(p); if (clock > boardAt || boardAt > clock + 1) { boardAt = clock + .15; board(); dial(); breeze(); } }
    R.waves(seaUp, clock); R.step(dt, clock, joy + (live && left < 10 && K.opts.goal === "time" && !castle() ? .25 : 0));
  }
  return X.go(update, { R, path, aimPx, pxAim, rayAt, see, nextWave, WAVES, siege, foe, finish, draw, shoot, put, popUp, balloon, plate, swing, duck, railDisc, sendGift, home, get T() { return T; }, get flights() { return flights; }, get wave() { return wave; }, set wave(v) { wave = v; }, set order(v) { order = v; }, get on() { return on; }, get gt() { return gt; }, set gt(v) { gt = v; }, get left() { return left; }, set left(v) { left = v; }, get hearts() { return hearts; }, set hearts(v) { hearts = v; }, get seaUp() { return seaUp; }, get state() { return { phase: K.phase, on, gt, left, hearts, waveNo, cam, T: T.length, flights: flights.length, floats: floats.length, at: R.at }; } });
}
