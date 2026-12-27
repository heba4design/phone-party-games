// Archery: the rules. What appears on the range, how an arrow flies and what it hits. archeryview.js shows it.
"use strict";
const MODES = { fair: "مهرجان الأهداف", big: "الهدف المتحرك", pop: "يظهر ويختفي", balloon: "البالونات", castle: "دفاع القلعة" };
const PLACE = ["مرج القلعة", "واحة الغروب", "الغابة المسحورة", "قمة الثلج"];
const LV = { easy: { v: .72, size: 1.18, help: .34 }, mid: { v: 1, size: 1, help: .2 }, hard: { v: 1.34, size: .86, help: .09 } };      // speed, size, and how generously an edge counts
const ROW = [{ y: 15, z: .12, r: 1.15, more: 0 }, { y: 24, z: 2.9, r: 1.25, more: 3 }, { y: 34, z: 5.9, r: 1.45, more: 6 }];               // the three rows: further away gives more
const SPOT = [[-8.8, 12], [-3.1, 13], [3.4, 12.2], [9, 13.4], [-6, 19], [.4, 18.4], [6.6, 19.4], [-9.6, 28.6], [-3.4, 29.4], [3.2, 28.8], [9.4, 29.6]];
const FULL = .75, SHAKY = 2.4, HOT = 4;                  // seconds to a full draw, seconds until the arm trembles, hits in a row that light the arrow
const CAM = { pos: [0, -8, 3.5], at: [0, 25, 2.4], fov: 42 };
let T = [], flights = [], floats = [], gt = 0, clock = 0, wave = null, waveNo = 0, order = [], nextAt = 0, goldAt = 0, giftAt = 0, hearts = 5, HEARTS = 5, foes = 0, left = 0, lastSec = -1, countEnd = 0, countSec = -1, wind = 0, windTo = 0, windAt = 0, breakT = 0, quake = 0, joy = 0, seaUp = 0;

const sfx = {
  pull: () => noise(.22, 500, 1400, .05, "bandpass"), loose: k => { tone(300 + k * 120, 90, .2, "triangle", .16); noise(.16, 3600, 700, .16, "bandpass"); },
  thud: d => { noise(.09, 900, 200, .5 - d * .004); tone(150, 60, .12, "sine", .4); }, bull: () => jingle([784, 1047, 1319, 1568], .07, "square", .05, .2), gold: () => jingle([1047, 1319, 1568, 2093, 2637], .05, "sine", .11, .22), miss: () => noise(.28, 1100, 300, .07),
  pop: () => { noise(.07, 6000, 900, .5, "highpass"); tone(900, 200, .08, "square", .06); }, smash: () => { noise(.16, 7000, 1800, .35, "highpass"); jingle([1800, 2400, 1500], .03, "triangle", .06, .07); }, quack: () => { tone(620, 380, .1, "sawtooth", .07); tone(520, 330, .12, "sawtooth", .07, .12); },
  boom: () => { noise(.6, 1400, 60, .75); tone(110, 30, .55, "sine", .5); }, wood: () => { noise(.1, 1600, 400, .4); tone(240, 120, .1, "square", .08); }, hurt: () => { tone(520, 180, .22, "square", .06); noise(.12, 2400, 500, .2); }, gate: () => { noise(.35, 500, 80, .7); tone(90, 40, .4, "sine", .5); },
  gift: () => jingle([784, 988, 1319, 1568], .06, "triangle", .13, .14), hot: () => { noise(.5, 400, 3000, .16, "bandpass"); jingle([523, 784, 1047], .06, "sawtooth", .045, .16); }, rise: () => tone(320, 760, .14, "triangle", .06), wave: () => { jingle([392, 523, 659, 784], .09, "triangle", .13, .2); }, tick: () => tone(880, 880, .09, "sine", .18), go: () => { tone(660, 1320, .25, "square", .07); tone(990, 1980, .3, "triangle", .07, .05); }, bomb: () => { sfx.boom(); tone(330, 110, .5, "sawtooth", .08, .1); }, end: () => jingle([392, 523, 659, 784, 659, 784, 1047], .12),
};

const K = makeKit({
  game: "archery", from: "bow", max: 6, colors: ["#ff4f6d", "#3aa0ff", "#ffc93d", "#45d06a", "#c06bff", "#ff8b2e"], store: "archeryOpts2", home: "home.html?v=1798380721",
  phoneUrl: info => (info.url.replace("phone.html", "bow.html") + "&v=1798380721"),
  defaults: { mode: "fair", place: "auto", level: "easy", goal: "time", time: 90, points: 200, arrows: 15, more: 0, wind: 0, reload: .5 },
  opts: [
    { k: "mode", label: "اللعبة", items: Object.entries(MODES) },
    { k: "place", label: "المكان", items: [["auto", "مفاجأة"], ...PLACE.map((n, i) => [String(i), n])] },
    { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
    { k: "goal", label: "الفوز", show: K => K.opts.mode !== "castle", items: [["time", "على الوقت"], ["points", "أول من يوصل"], ["arrows", "عدد أسهم"]] },
    { k: "time", label: "المدة", show: K => K.opts.mode !== "castle" && K.opts.goal === "time", items: [[60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"], [180, "3 دقايق"]] },
    { k: "points", label: "يوصل", show: K => K.opts.mode !== "castle" && K.opts.goal === "points", items: [[100, "100 نقطة"], [200, "200 نقطة"], [400, "400 نقطة"]] },
    { k: "arrows", label: "الأسهم", show: K => K.opts.mode !== "castle" && K.opts.goal === "arrows", items: [[5, "5"], [10, "10"], [15, "15"], [20, "20"]] },
    { k: "more", label: "زيادة", items: [[0, "بدون"], [1, "رياح وسرعة الأسهم"]] },
    { k: "wind", label: "الرياح", show: K => K.opts.more === 1, items: [[0, "بدون"], [1, "خفيفة"], [2, "قوية"]] },
    { k: "reload", label: "بين الأسهم", show: K => K.opts.more === 1, items: [[.5, "نص ثانية"], [1.5, "ثانية ونص"], [3, "3 ثواني"], [5, "5 ثواني"]] },
  ],
  make: p => Object.assign(p, { ax: 0, ay: -.1, cx: 0, cy: -.1, look: p.slot, draw: 0, cool: 0, nocked: 0, score: 0, shown: 0, hits: 0, shots: 0, bulls: 0, run: 0, best: 0, kills: 0, arrows: -1, hot: false, triple: 0, twice: 0, quick: 0, act: 0, loose: -9, mood: 0, moodT: 0 }),
  extra: p => ({ score: p.score, arrows: p.arrows, run: p.run, hot: p.hot, wait: wait(p), triple: p.triple, look: p.look, mode: K.opts.mode }),
  message(p, m) {
    if (typeof m.x === "number") { p.ax = clamp(m.x, -1.1, 1.1); p.ay = clamp(m.y, -1.1, 1.1); }
    if (m.t === "draw") draw(p);
    else if (m.t === "shoot") { p.cx = p.ax; p.cy = p.ay; if (!p.draw) draw(p); shoot(p, clamp(+m.power || .05, .05, 1), clamp(+m.shaky || 0, 0, 1)); }
    else if (m.t === "undraw") p.draw = 0;
    else if (m.t === "look") { p.look = clamp(m.n | 0, 0, 5); K.refresh(); }
  },
  view: () => [innerWidth * .48, innerHeight * .4],
  start: () => begin(), menu: () => idle(), optChanged: k => { if (window.VIEW && K.phase === "setup" && (k === "place" || k === "mode")) idle(); },
  overlay: w => { const won = K.phase === "won"; $("topBar").style.display = !won && (w === null || w === "pause") ? "block" : "none"; document.body.classList.toggle("won", won); },
  key(code, on) { const p = [...K.players.values()].find(q => q.kb === (code === "Space" ? 1 : code === "KeyF" ? 2 : 9)); if (p) on ? draw(p) : p.draw && shoot(p); },
});
const mode = () => K.opts.mode, lv = () => LV[K.opts.level], wait = p => p.quick > 0 ? .12 : K.opts.reload, people = () => K.ordered(), playing = () => K.phase === "play" && !K.paused;
const mouse = () => [...K.players.values()].find(p => p.kb === 1);
addEventListener("pointermove", e => { const p = mouse(); if (!p) return; const [a, b] = pxAim(e.clientX, e.clientY); p.ax = clamp(a, -1.1, 1.1); p.ay = clamp(b, -1.1, 1.1); });
addEventListener("pointerdown", e => { const p = mouse(); if (p && playing() && e.target.tagName === "CANVAS") draw(p); });
addEventListener("pointerup", () => { const p = mouse(); if (p && p.draw) shoot(p); });

// ------------------------------------------------------------------ from the TV into the range
const aimPx = (x, y) => [innerWidth / 2 + x * innerWidth * .48, innerHeight * .43 + y * innerHeight * .4], pxAim = (px, py) => [(px - innerWidth / 2) / (innerWidth * .48), (py - innerHeight * .43) / (innerHeight * .4)];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit3 = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
function rayAt(px, py) {                                 // the direction in which a point of the picture lies, seen from the archers' camera
  const f = unit3(sub3(CAM.at, CAM.pos)), r = unit3([f[1], -f[0], 0]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], t = Math.tan(CAM.fov * Math.PI / 360), a = (px / innerWidth * 2 - 1) * t * innerWidth / innerHeight, b = (1 - py / innerHeight * 2) * t;
  return unit3([0, 1, 2].map(i => f[i] + r[i] * a + u[i] * b));
}
const stand = p => { const l = people(), n = l.length, gap = Math.min(3, 10.7 / Math.max(n, 1)); return (Math.max(0, l.indexOf(p)) - (n - 1) / 2) * gap; };      // where an archer stands
function sway(p) {                                       // the hand is never quite still; held too long, the arm trembles
  if (!p.draw) return [0, 0]; const held = clock - p.draw, t = clock, s = clamp((held - SHAKY) / 2, 0, 1), a = .0035 + s * .05; return [Math.sin(t * 3.1 + p.slot * 2) * a + Math.sin(t * 23) * s * .012, Math.cos(t * 2.4 + p.slot) * a * 1.3 + Math.cos(t * 27) * s * .018];
}
// An arrow starts at the bow and is on the line of sight long before the first row: it lands exactly where the sight was.
function path(f, y) {
  const s = (y - CAM.pos[1]) / f.d[1], k = Math.max(0, 1 - (y - .7) / 10.5), q = k * k; const o = (.7 - CAM.pos[1]) / f.d[1];
  return [CAM.pos[0] + f.d[0] * s + (f.x0 - CAM.pos[0] - f.d[0] * o) * q + f.wind * y * y * .00125, y, CAM.pos[2] + f.d[2] * s + (1.42 - CAM.pos[2] - f.d[2] * o) * q - Math.pow(1 - f.power, 1.5) * .013 * y * y];
}

// ------------------------------------------------------------------ shooting
function draw(p) { if (!playing() || p.draw || p.cool > clock || p.arrows === 0) return; p.draw = clock; sfx.pull(); }
const pulled = p => p.draw ? clamp((clock - p.draw) / (p.quick > 0 ? FULL * .55 : FULL), 0, 1) : 0;
function shoot(p, power = pulled(p), shaky = clamp((clock - p.draw - SHAKY) / 2, 0, 1)) {
  if (!p.draw) return; const [sx, sy] = sway(p); p.draw = 0; if (!playing() || p.cool > clock || p.arrows === 0) return;
  p.cool = clock + wait(p); p.loose = clock; if (p.arrows > 0) p.arrows--; p.shots++; power = Math.max(power, .12);
  const n = p.triple > 0 ? 3 : 1; if (p.triple > 0) p.triple--; const group = { hit: false, left: n };
  for (let i = 0; i < n; i++) { const [px, py] = aimPx(p.cx + sx + (n > 1 ? (i - 1) * .075 : 0) + (Math.random() - .5) * shaky * .06, p.cy + sy + (Math.random() - .5) * shaky * .08); flights.push({ p, group, d: rayAt(px, py), x0: stand(p) - .1, y: .7, power, wind: wind * K.opts.wind * K.opts.more, hot: p.hot, v: lerp(46, 84, power), past: [] }); }
  sfx.loose(power); K.refresh();
}
// what stands in the way: the wall, its towers, the bridge, the hay
function blocked(x, y0, y1, z) {
  if (z <= .02) return y1; if (mode() !== "castle") { if (y0 < 23.1 && y1 >= 23.1 && Math.abs(x) < 12.3 && z > 2.45 && z < 2.95) return 23.1; for (const [a, b] of SPOT) if (y0 < b - .6 && y1 >= b - .6 && Math.abs(x - a) < 1.2 && z < 1.1) return b - .6; }
  if (y0 < 33.8 && y1 >= 33.8 && Math.abs(x) < 13.4 && z < 5.75 && !(Math.abs(x) < 1.7 && z < 4.4)) return 33.8; if (y0 < 32.6 && y1 >= 32.6 && Math.abs(Math.abs(x) - 15.2) < 2.5 && z < 9.8) return 32.6; return 0;
}
function fly(f, dt) {
  const y0 = f.y, y1 = Math.min(75, y0 + f.v * dt); let best = null;
  for (const t of T) { if (t.dead || t.s < .5 || t.y <= y0 || t.y > y1) continue; const q = path(f, t.y), d = Math.hypot(q[0] - t.x, (q[2] - t.z) * (t.kind === "duck" ? 1.15 : 1)), R = (t.R || t.r); if (d < R + (t.disc2 ? lv().help * .5 : lv().help) && (!best || t.y < best.t.y)) best = { t, d: d / R, q }; }
  const e = path(f, y1), stop = blocked(e[0], y0, y1, e[2]);
  if (best && !(stop && stop < best.t.y && e[2] > .02)) { f.y = best.t.y; f.done = true; hit(f, best.t, best.d, best.q); return; }
  if (stop) { f.done = true; let y = stop; if (e[2] <= .02) { const a = path(f, y0); y = y0 + (y1 - y0) * clamp(a[2] / Math.max(.001, a[2] - e[2]), 0, 1); } f.y = y; const q = path(f, y); VIEW.stuck(f, null, q); missed(f, q, e[2] > .02 ? "wall" : "ground"); return; }
  f.y = y1; f.past.unshift(path(f, y1)); if (f.past.length > 17) f.past.pop(); if (y1 >= 75) { f.done = true; missed(f, path(f, 60), "sky"); }
}
function missed(f, q, where) {
  const p = f.p; if (where !== "sky") sfx.wood(); else sfx.miss(); f.group.left--; if (f.group.hit || f.group.left > 0) return;
  if (p.hot) { p.hot = false; say(q[0], q[1], Math.max(q[2], .6) + .6, "انطفت!", "#d8c8b8", .8); } p.run = 0; if (mode() !== "castle") VO.say(Math.random() < .7 ? "miss" : "bad", { chance: .3, every: 14 });
  K.tell(p, { t: "hit", pts: 0, label: f.power < .7 ? "شد أكثر!" : "طاش!" }); K.refresh();
}
const say = (x, y, z, text, color, size = 1, small) => floats.push({ x, y, z, text, color, size, small, t: 0 });
function score(p, pts, t, q, label, o = {}) {
  const k = (p.hot ? 2 : 1) * (p.twice > 0 ? 2 : 1), sum = pts > 0 ? pts * k : pts; p.score = Math.max(0, p.score + sum); p.hits++;
  if (pts > 0) { p.run++; p.best = Math.max(p.best, p.run); if (p.run === HOT) { p.hot = true; sfx.hot(); say(stand(p), .5, 2.5, "سهم النار! ×2", "#ff7a1a", Math.min(1.25, 3.9 / people().length)); } } else { p.run = 0; p.hot = false; }
  say(q[0], q[1] - .3, q[2] + (o.up || .5), (sum > 0 ? "+" : "") + sum, o.color || p.color, o.big ? 1.5 : 1.05, label); K.tell(p, { t: "hit", pts: sum, ring: o.ring || 0, gold: !!o.gold, bull: !!o.bull, kind: t.kind, bad: pts < 0, label: label || "" }); K.refresh(); goal();
}
function hit(f, t, d, q) {
  const p = f.p; f.group.hit = true; f.group.left--; joy = Math.max(joy, .35);
  if (t.kind === "gift") { gift(p, t, q); return; }
  if (t.kind === "barrel") { VIEW.boom(t.x, t.y, 1); sfx.boom(); t.dead = true; quake = 1; p.hits++; say(t.x, t.y, 2.4, "بوم!", "#ffb52e", 1.6); for (const o of T.slice()) if (!o.dead && o.hp && Math.hypot(o.x - t.x, o.y - t.y) < 6.4 && !(o.fly > 2.4)) harm(p, o, 3, [o.x, o.y, o.z], true); K.tell(p, { t: "hit", pts: 5, kind: "barrel", label: "انفجار!" }); return; }
  if (t.hp) { VIEW.ouch(t, q, p.color); harm(p, t, f.hot ? 2 : 1, q); return; }
  if (t.kind === "balloon") {
    t.dead = true; VIEW.pop(t); sfx.pop(); if (t.bomb) { sfx.bomb(); quake = .7; VIEW.boom(t.x, t.y, .6, t.z); VO.say("bad", { chance: .5, every: 14 }); score(p, -10, t, q, "قنبلة!", { color: "#ff5a5a", big: true }); return; }
    if (t.gold) sfx.gold(); score(p, t.pts, t, q, t.gold ? "ذهبي!" : "", { gold: t.gold, big: t.gold }); return;
  }
  if (t.kind === "plate") { t.dead = true; VIEW.shatter(t); sfx.smash(); if (t.gold) sfx.gold(); score(p, t.pts, t, q, d < .4 ? "بالنص!" : "", { gold: t.gold, big: d < .4 }); return; }
  if (t.kind === "duck") { t.down = .001; sfx.quack(); VIEW.feathers(t); if (t.gold) sfx.gold(); score(p, t.pts, t, q, t.gold ? "بطة ذهبية!" : "", { gold: t.gold, big: t.gold }); return; }
  // a round target: ten rings
  const ring = d >= 1 ? 1 : 10 - Math.floor(d * 10), bull = d < .12; VIEW.stuck(f, t, q); t.shake = 1; sfx.thud(t.y); let label = "";
  if (t.gold) { t.dead = true; VIEW.golden(t); sfx.gold(); joy = 1; VO.say("bull", { chance: .6, every: 12 }); score(p, ring + 20, t, q, "الذهبية!", { ring, gold: true, big: true, color: "#ffd23b" }); return; }
  if (bull) { label = "عين الثور!"; p.bulls++; sfx.bull(); joy = 1; VIEW.bull(q, p.color); VO.say("bull", { chance: .6, every: 10 }); } else if (ring >= 9) { label = "ممتاز!"; joy = .8; VO.say("good", { chance: .25, every: 25 }); }
  const more = t.more || 0; score(p, ring + more + (bull ? 5 : 0), t, q, label || (more ? "بعيد +" + more : ""), { ring, bull, big: bull }); if (t.stand === "pop") { t.leave = Math.min(t.leave, gt + .45); }
}
function gift(p, t, q) {
  t.dead = true; VIEW.pop(t); sfx.gift(); const [txt] = { triple: ["ثلاث أسهم مرة وحدة!"], double: ["نقاطك دبل!"], quick: ["يدك سريعة!"] }[t.power]; if (t.power === "triple") p.triple = 4; else if (t.power === "double") p.twice = 9; else p.quick = 9;
  p.hits++; say(q[0], q[1], q[2] + .8, txt, "#fff4e4", 1.15); K.tell(p, { t: "hit", pts: 0, kind: "gift", label: txt }); K.refresh();
}
function harm(p, t, n, q, blast) {
  if (t.dead) return; if (t.armor > 0 && !blast) { t.armor--; t.sq = 1; sfx.wood(); VIEW.shield(t); say(q[0], q[1], q[2] + .7, "انكسر الدرع!", "#ffd9a0", .95); p.run++; if (p.run === HOT) { p.hot = true; sfx.hot(); } K.tell(p, { t: "hit", pts: 1, kind: "shield", label: "انكسر الدرع!" }); return; }
  t.hp -= n; t.sq = 1; t.push = .35; sfx.hurt(); if (t.hp > 0) { say(q[0], q[1], q[2] + .6, "باقي " + t.hp, "#fff", .85); p.run++; K.tell(p, { t: "hit", pts: 1, kind: "foe", label: "باقي له " + t.hp }); return; }
  t.dead = true; t.fall = true; VIEW.poof(t); p.kills++; if (t.kind === "boss") { quake = 1; joy = 1; sfx.gold(); VO.say("good", { must: true }); } score(p, { run: 5, tank: 10, fly: 12, boss: 60 }[t.kind], t, q, t.kind === "boss" ? "طاح الزعيم!" : "", { big: t.kind === "boss" });
}

// ------------------------------------------------------------------ what appears
const put = o => { const t = Object.assign({ s: 1, a: 0, dir: 1, born: gt, z: 1, x: 0, y: 15, r: 1 }, o); if (t.kind === "disc") t.disc2 = true; T.push(t); VIEW.add(t); return t; };
const size = () => lv().size, dropAll = () => { for (const t of T) t.dead = true; }, tri = u => { u = ((u % 2) + 2) % 2; return u < 1 ? u : 2 - u; }, LOOK = [0xff4f6d, 0x3b9dff, 0x35c46a, 0xc06bff, 0xff8b2e];
function railDisc(row, x, dir, v, o = {}) { const R = ROW[row], r = R.r * size() * (o.gold ? .82 : 1); return put(Object.assign({ kind: "disc", stand: "cart", row, y: R.y, base: R.z, r, z: R.z + r * 1.1 + .55, x, dir, v, more: R.more, s: 0, go(t, dt) { t.x += t.dir * t.v * dt; const e = 11.3 - Math.abs(t.x); if (t.x * t.dir > 11.3) { if (t.once) { t.dead = true; return; } t.x = -11.3 * t.dir; VIEW.clean(t); } t.s = clamp(Math.min(e / 1.1, (gt - t.born) * 3), 0, 1); } }, o)); }
const popUp = () => { const free = SPOT.map((s, i) => i).filter(i => !T.some(t => t.spot === i)); if (!free.length) return; const i = pick(free), [x, y] = SPOT[i], back = y > 25, r = (y < 15 ? 1.05 : back ? 1.35 : 1.18) * size(), gold = Math.random() < .12, top = (back ? 4.1 : 1.5) + r; put({ kind: "disc", stand: "pop", spot: i, x, y: y + .8, r: gold ? r * .85 : r, gold, base: 0, z: -r, top, more: y < 15 ? 2 : back ? 7 : 4, leave: gt + 2.7 / lv().v, go(t, dt) { const u = Math.min((gt - t.born) / .28, 1), d = clamp((gt - t.leave) / .25, 0, 1); t.z = lerp(-t.r - .2, t.top, clamp(u * (2 - u) + Math.sin(u * Math.PI) * .12, 0, 1.1) * (1 - d * d)); if (d >= 1) t.dead = true; } }); sfx.rise(); };
const balloon = () => { const q = Math.random(), gold = q < .09, bomb = !gold && q < .24, y = rnd(12, 30), r = (gold ? .7 : .92) * (1 + (y - 12) * .012) * size(), x = rnd(-9.4, 9.4), v = rnd(2, 3.1) * lv().v * (gold ? 1.5 : 1); put({ kind: "balloon", x, x0: x, y, z: -1.6, r, gold, bomb, col: gold ? 0xffc23d : bomb ? 0x23232c : pick(LOOK), pts: gold ? 25 : y > 22 ? 9 : 6, v, ph: rnd(0, 6), go(t, dt) { t.z += t.v * dt; t.x = t.x0 + Math.sin(clock * 1.1 + t.ph) * .7; t.a = Math.sin(clock * 1.7 + t.ph) * .1; if (t.z > 13.5) t.dead = true; } }); };
const plate = (side = pick([-1, 1]), y = rnd(16, 28)) => { const gold = Math.random() < .13, v = lv().v, up = rnd(8.4, 10.2) * Math.sqrt(v); put({ kind: "plate", x: side * 13, y, z: 1.6, r: .98 * size() * (gold ? .85 : 1) * (1 + (y - 16) * .012), gold, col: pick([0xff7a3d, 0xff5a8a, 0x3bb0ff, 0x4fd07a]), pts: gold ? 25 : 12, vx: -side * rnd(8, 10) * v, vz: up, spin: rnd(4, 8), grav: 6.2 * v, go(t, dt) { t.vz -= t.grav * dt; t.x += t.vx * dt; t.z += t.vz * dt; t.turn = (t.turn || 0) + dt * t.spin; t.tip = 1 + Math.sin(t.turn) * .3; if (t.z < .4) { t.dead = true; VIEW.shatter(t, true); } } }); tone(500, 900, .12, "triangle", .05); };
const swing = i => { const y = [13, 20, 28][i % 3], L = [12.4, 11, 9.2][i % 3], cx = [-5.4, 4.6, -1.5, 6.6, -7][i], r = [1.1, 1.22, 1.4][i % 3] * size(); put({ kind: "disc", stand: "rope", x: cx, y, r, L, cx, more: [2, 4, 7][i % 3], z: 20, ph: i * 1.7, go(t) { const th = .5 * Math.sin(clock * (.95 + i * .08) * lv().v * 1.25 + t.ph), up = t.leaving ? clamp((gt - t.leaving) / .8, 0, 1) : 1 - clamp((gt - t.born) / .8, 0, 1); t.x = t.cx + Math.sin(th) * t.L; t.z = 16.4 - Math.cos(th) * t.L + up * up * 12; t.a = th; if (t.leaving && up >= 1) t.dead = true; } }); };
const duck = (row, i) => { const v = 2.7 * lv().v, dir = row ? -1 : 1, gold = Math.random() < .14; put({ kind: "duck", row, x: -dir * (12 + i * 3.5), y: row ? 13 : 11, z: 1.7, r: .92 * size(), dir, gold, pts: gold ? 25 : 8, bob: rnd(0, 6), go(t, dt) { t.x += t.dir * v * dt; if (t.x * t.dir > 12.2) { if (wave && wave.k === "ducks" && gt < wave.end - 2) { t.x -= t.dir * 28; t.down = 0; } else t.dead = true; } if (t.down) t.down = Math.min(1, t.down + dt * 5); t.tip = -(t.down || 0) * 1.5; t.s = Math.abs(t.x) > 11.9 || t.down >= 1 ? 0 : Math.min(clamp((12.2 - Math.abs(t.x)) * 1.4, 0, 1), clamp(seaUp * 2 - .4, 0, 1)); if (seaUp < .05 && !(wave && wave.k === "ducks")) t.dead = true; t.z = (row ? 1.95 : 1.75) + Math.sin(clock * 3 + t.bob) * .14 - (1 - seaUp) * 2; } }); };

const WAVES = {
  rails: { name: "سكة الأهداف", secs: 15, open() { [[0, 2, 2.4], [1, 2, 2.1], [2, 2, 1.8]].forEach(([row, n, v]) => { const d = pick([-1, 1]); for (let i = 0; i < n; i++) railDisc(row, (-11 + i * 22 / n + rnd(0, 3)) * d, d, v * lv().v); }); } },
  pops: { name: "يظهر ويختفي", secs: 14, step(w) { if (gt > w.next) { w.next = gt + .62 / lv().v; popUp(); } } },
  balloons: { name: "بالونات! انتبهوا من القنابل", secs: 14, step(w) { if (gt > w.next) { w.next = gt + .48 / lv().v; balloon(); } } },
  plates: { name: "صحون طايرة", secs: 14, step(w) { if (gt > w.next) { w.next = gt + 1.05 / lv().v; const y = rnd(16, 26); plate(1, y); if (Math.random() < .55) plate(-1, y + 2); } } },
  swings: { name: "المراجيح", secs: 15, open() { for (let i = 0; i < 5; i++) swing(i); } },
  ducks: { name: "البط السابح", secs: 15, sea: 1, open() { for (let i = 0; i < 8; i++) duck(0, i); for (let i = 0; i < 8; i++) duck(1, i + .5); } },
};
function nextWave() {
  if (!order.length) { order = Object.keys(WAVES).sort(() => Math.random() - .5); if (wave && order[0] === wave.k) order.push(order.shift()); if (!waveNo) { order = order.filter(k => k !== "rails"); order.unshift("rails"); } }
  const k = order.shift(), w = WAVES[k]; for (const t of T) if (t.kind !== "gift") { if (t.stand === "rope") t.leaving = gt; else if (t.kind === "disc") { t.once = true; if (t.stand === "cart") t.dead = true; else t.leave = gt; } }
  waveNo++; wave = { k, def: w, end: gt + w.secs, next: gt + .5, from: gt }; if (w.open) w.open(wave); if (waveNo > 1) { sfx.wave(); } banner(w.name);
}
let banT = -9, ban = ""; const banner = t => { ban = t; banT = clock; };

// ------------------------------------------------------------------ the castle: everybody together
const SIEGE = [["run", "run", "run", "run", "run", "run"], ["run", "tank", "run", "fly", "run", "tank", "run"], ["fly", "tank", "run", "run", "fly", "tank", "fly", "run", "run"], ["tank", "fly", "tank", "run", "run", "fly", "tank", "run", "fly", "tank", "run"], ["run", "fly", "tank", "run", "boss", "run", "fly", "run", "tank", "fly", "run", "run"]];
function siege(n) {
  waveNo = n; const l = SIEGE[n - 1], extra = Math.round((people().length - 1) * l.length * .34), list = l.slice(); for (let i = 0; i < extra; i++) list.splice(Math.floor(Math.random() * list.length), 0, pick(n === 1 ? ["run"] : ["run", "run", "tank", "fly"]));
  wave = { k: "siege", list, next: gt + 1.6, gap: (2.2 - n * .16) / lv().v / Math.pow(Math.max(1, people().length), .4) }; foes = list.length; banner(n === SIEGE.length ? "الموجة الأخيرة: الزعيم!" : "الموجة " + n); sfx.wave(); for (const t of T) if (t.kind === "barrel") t.dead = true; for (let i = 0; i < 2; i++) put({ kind: "barrel", x: (i ? 1 : -1) * rnd(2, 8.5), y: rnd(11, 24), z: .65, r: 1, R: .85 });
}
function foe(kind) {
  const v = lv().v, o = { run: { r: .95, hp: 1, v: 2.5 }, tank: { r: 1.12, hp: 1, v: 1.75, armor: 1 }, fly: { r: .92, hp: 1, v: 2.9, fly: rnd(2.6, 5.2) }, boss: { r: 2.5, hp: 8 + people().length * 3, v: 1.05 } }[kind], x = rnd(-9.5, 9.5);
  put(Object.assign(o, { kind, x: x * .25, x1: x, y: 33, v: o.v * (.75 + v * .35), hop: rnd(0, 6), z: 1, s: 0, max: o.hp, go(t, dt) {
    if (t.push > 0) { t.push -= dt; t.y += dt * 2.4; } else { t.y -= t.v * dt; t.hop += dt * t.v * (t.kind === "boss" ? 2.2 : 2.9); } t.s = clamp((gt - t.born) * 2.5, 0, 1); t.sq = Math.max(0, (t.sq || 0) - dt * 4); const k = clamp((33 - t.y) / 9, 0, 1); t.x = lerp(t.x1 * .2, t.x1, k) + (t.fly ? Math.sin(clock * 1.6 + t.x1) * 1.6 * k : Math.sin(t.hop * .3) * .4); t.z = (t.fly || Math.abs(Math.sin(t.hop)) * .55 * t.r) + .95 * t.r; t.R = t.r * 1.02; t.turn = Math.atan2(t.x, t.y) * .4;
    if (t.y < 3.6) { t.dead = true; hearts -= t.kind === "boss" ? 3 : 1; quake = 1; sfx.gate(); VIEW.crash(t); say(t.x, 3.4, 2, "ضرب السور!", "#ff6b6b", 1.3); VO.say("bad", { chance: .35, every: 20 }); K.send({ t: "gate", hearts }); K.refresh(); if (hearts <= 0) { hearts = 0; finish(false); } }
  } }));
}

// ------------------------------------------------------------------ a round
function idle() { T.forEach(t => VIEW.drop(t)); T = []; flights = []; floats = []; wave = null; wind = 0; seaUp = 0; VIEW.place(K.opts.place === "auto" ? Math.floor(Math.random() * 4) : +K.opts.place, mode() === "castle"); gt = 0; if (mode() === "castle") { for (let i = 0; i < 5; i++) { foe(["run", "tank", "fly", "run", "boss"][i]); Object.assign(T[T.length - 1], { y: 13 + i * 2.4, x1: -7 + i * 3.5, v: 0, s: 1 }); } } else for (const [r, a] of [[0, -7], [0, 4], [1, -3], [1, 8], [2, -8], [2, 2]]) railDisc(r, a, 1, 1.2); }
function begin() {
  const o = K.opts; T.forEach(t => VIEW.drop(t)); T = []; flights = []; floats = []; gt = 0; wave = null; waveNo = 0; order = []; goldAt = rnd(5, 9); giftAt = rnd(11, 16); lastSec = -1; seaUp = 0; ban = ""; breakT = 0; joy = 0; HEARTS = hearts = { easy: 7, mid: 5, hard: 4 }[o.level];
  for (const p of K.players.values()) Object.assign(p, { score: 0, shown: 0, hits: 0, shots: 0, bulls: 0, run: 0, best: 0, kills: 0, hot: false, triple: 0, twice: 0, quick: 0, draw: 0, cool: 0, loose: -9, mood: 0, arrows: mode() !== "castle" && o.goal === "arrows" ? o.arrows : -1 });
  wind = o.more && o.wind ? rnd(-1, 1) : 0; windTo = wind; windAt = 6; left = mode() === "castle" ? 0 : o.goal === "time" ? o.time : 0; VIEW.place(o.place === "auto" ? Math.floor(Math.random() * 4) : +o.place, mode() === "castle", true);
  K.phase = "countdown"; countEnd = performance.now() + 4300; countSec = -1; VO.stop(); VO.say("start", { must: true }); K.overlay(null); K.big(MODES[mode()], mode() === "castle" ? "كلكم مع بعض: لا يوصلون السور!" : PLACE[VIEW.at]); K.send({ t: "recenter", ms: 3900 }); K.refresh();
}
function goal() {
  const o = K.opts; if (K.phase !== "play" || mode() === "castle") return; if (o.goal === "points" && people().some(p => p.score >= o.points)) finish(true); else if (o.goal === "arrows" && !flights.length && people().every(p => p.arrows === 0 || !K.online(p))) finish(true);
}
function finish(won) {
  if (K.phase !== "play") return; K.phase = "won"; const l = people().sort((a, b) => b.score - a.score || b.bulls - a.bulls), castle = mode() === "castle", tie = !castle && l.length > 1 && l[0].score === l[1].score; for (const p of l) { p.draw = 0; p.mood = castle ? (won ? 1 : -1) : p.score === l[0].score ? 1 : 0; }
  if (won) sfx.end(); else jingle([523, 466, 392, 294], .17, "triangle", .16, .3); K.overlay(null); VIEW.win(castle ? null : l[0], won); const note = p => "أصاب " + p.hits + " من " + p.shots + " · أطول سلسلة " + p.best + (p.bulls ? " · عين الثور ×" + p.bulls : "");
  const title = castle ? (won ? "القلعة بخير!" : "وصلوا القلعة!") : tie ? "تعادل!" : l.length === 1 ? (l[0].score > +(localStorage.getItem("archeryBest" + mode() + o2()) || 0) ? "رقم قياسي جديد!" : "انتهى التحدي") : "الفايز: " + l[0].name; K.big(title, castle ? (won ? "صدّيتوا كل الموجات" : "وصلتوا الموجة " + waveNo + " من " + SIEGE.length) : many(l[0].score, "نقطة", "نقطتين", "نقاط"), castle ? (won ? "#ffd23b" : "#ff6b6b") : l[0].color);
  const rows = l.map(p => ({ color: p.color, name: p.name, note: castle ? (p.kills ? "طيّح " + many(p.kills, "وحش", "وحشين", "وحوش") : "ما طيّح وحوش") + " · " + note(p) : note(p), score: p.score })), sum = l.reduce((s, p) => s + p.score, 0), key = "archeryBest" + mode() + o2(), best = +(localStorage.getItem(key) || 0), top = castle ? sum : l[0].score; if (top > best) localStorage.setItem(key, top);
  rows.push({ color: "#2b1206", name: top > best ? "رقم قياسي جديد!" : "أعلى نتيجة هنا", note: MODES[mode()] + " · " + { easy: "سهلة", mid: "متوسطة", hard: "صعبة" }[K.opts.level], score: Math.max(top, best), md: "" }); K.refresh();
  setTimeout(() => { if (K.phase !== "won") return; K.clearMsg(); K.results(title, castle ? "" : l[0].color, rows, castle ? (won ? l : []) : l.length > 1 ? l.filter(p => p.score === l[0].score) : top > best ? l : [], l.length < 2 ? castle ? "solo" : "rec" : castle ? "co" : ""); VO.finish({ timeup: !castle && K.opts.goal === "time", tie, players: l.length, still: () => K.phase === "over" }); }, 5200);
}
const o2 = () => K.opts.level + (mode() === "castle" ? "" : K.opts.goal + K.opts[K.opts.goal]);

// ------------------------------------------------------------------ time
function tick(dt) {
  clock += dt; const run = playing(); joy = Math.max(0, joy - dt * .55); quake = Math.max(0, quake - dt * 2.2); for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.5);
  for (const p of K.players.values()) {
    if (p.kb === 2 || (p.kb === 1 && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].some(k => K.keys[k]))) { const [l, r, u, d] = p.kb === 1 ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["KeyA", "KeyD", "KeyW", "KeyS"], on = K.keys; p.ax = clamp(p.ax + ((on[r] ? 1 : 0) - (on[l] ? 1 : 0)) * dt * .8, -1, 1); p.ay = clamp(p.ay + ((on[d] ? 1 : 0) - (on[u] ? 1 : 0)) * dt * 1.1, -1, 1); }
    const k = 1 - Math.exp(-dt / .04); p.cx += (p.ax - p.cx) * k; p.cy += (p.ay - p.cy) * k; p.shown += (p.score - p.shown) * Math.min(1, dt * 9); if (run) { p.twice = Math.max(0, p.twice - dt); p.quick = Math.max(0, p.quick - dt); }
    if (p.draw && !K.online(p)) p.draw = 0;
  }
  if (K.phase === "countdown") {
    const s = Math.ceil((countEnd - performance.now()) / 1000); if (s !== countSec) { countSec = s; if (s <= 3 && s > 0) { K.big(String(s), "وجّهوا جوالاتكم لنص الشاشة"); sfx.tick(); } }
    if (performance.now() >= countEnd) { K.phase = "play"; K.big("أطلقوا!"); K.clearMsg(800); sfx.go(); K.overlay(null); K.refresh(); if (mode() === "castle") siege(1); else if (mode() === "fair") nextWave(); }
  }
  if (!run && K.phase !== "setup" && K.phase !== "won") return;
  gt += dt; if (run) play(dt); const sea = run && wave && wave.def && wave.def.sea ? 1 : 0; seaUp += clamp(sea - seaUp, -dt * 1.6, dt * 1.6);
  for (const t of T) if (!t.dead) { t.shake = Math.max(0, (t.shake || 0) - dt * 3); if (t.go) t.go(t, dt); }
  for (const t of T) if (t.dead) VIEW.drop(t); T = T.filter(t => !t.dead); for (const f of flights) fly(f, dt); flights = flights.filter(f => !f.done); if (run) goal();
}
function play(dt) {
  const o = K.opts, m = mode();
  if (o.more && o.wind) { if (gt > windAt) { windTo = clamp(windTo + rnd(-1, 1), -1, 1); windAt = gt + rnd(5, 9); } wind += (windTo - wind) * dt * .8; }
  if (m === "castle") {
    if (breakT > 0) { breakT -= dt; if (breakT <= 0) siege(waveNo + 1); return; }
    if (wave.list.length && gt > wave.next) { wave.next = gt + wave.gap * rnd(.7, 1.3); foe(wave.list.shift()); } if (gt > giftAt) { giftAt = gt + rnd(13, 18); sendGift(); } if (!wave.list.length && !T.some(t => t.hp)) { if (waveNo >= SIEGE.length) finish(true); else { breakT = 3.4; banner("صدّيتوهم! استعدوا للي بعدها"); sfx.gift(); if (hearts < HEARTS) hearts++; joy = 1; } } return;
  }
  if (o.goal === "time") { left -= dt; const s = Math.ceil(left); if (s === 10 && o.time > 20) VO.say("ten", { chance: .03, every: 25 }); if (s <= 5 && s > 0 && s !== lastSec) { lastSec = s; sfx.tick(); } if (left <= 0) { left = 0; finish(true); return; } } else left += dt;
  if (m === "fair") { if (gt > wave.end) nextWave(); if (wave.def.step) wave.def.step(wave); if (gt > goldAt) { goldAt = gt + rnd(9, 14); if (["rails", "swings", "pops"].includes(wave.k)) { const d = pick([-1, 1]); railDisc(pick([1, 2]), -11.2 * d, d, 5.2 * lv().v, { gold: true, once: true }); tone(1568, 2093, .25, "sine", .1); tone(2093, 2637, .3, "sine", .08, .12); } } }
  else if (m === "pop") { if (gt > nextAt || nextAt > gt + 3) { nextAt = gt + .85 / lv().v / Math.sqrt(1 + (people().length - 1) * .4); popUp(); } }
  else if (m === "balloon") { if (gt > nextAt || nextAt > gt + 3) { nextAt = gt + .5 / lv().v; balloon(); } }
  else if (m === "big" && !T.some(t => t.stand === "big")) put({ kind: "disc", stand: "big", y: 21.5, r: 2.15 * size(), z: 3.7, base: 0, s: 0, go(t) { const k = K.opts.level, s = gt * lv().v; t.s = clamp((gt - t.born) * 3, 0, 1); t.x = Math.sin(s * .62) * 7.4 + (k === "easy" ? 0 : Math.sin(s * 1.9) * 1.5) + (k === "hard" ? Math.sin(s * 3.1) * .9 : 0); t.z = 3.7 + (k === "easy" ? .35 : 1.1) * Math.sin(s * .9); t.a = Math.cos(s * .62) * -.05; } });
  if (m !== "big" && gt > giftAt) { giftAt = gt + rnd(14, 20); sendGift(); }
}
function sendGift() { put({ kind: "gift", power: pick(["triple", "double", "quick"]), x: rnd(-8, 8), x0: 0, y: rnd(16, 22), z: 13, r: .95 * size(), R: 1.25 * size(), go(t, dt) { t.z -= 1.7 * dt; t.a = Math.sin(clock * 1.6) * .16; t.x += Math.cos(clock * 1.6) * dt * .8; if (t.z < .9) t.dead = true; } }); tone(1200, 1700, .12, "sine", .07); }
