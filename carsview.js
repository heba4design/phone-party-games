// What is seen of the car race: the cameras, the display over the picture, the loop. The rules are in carsplay.js, the 3D world in cars3d.js.
import { createRace } from "./cars3d.js?v=1798345050";
import { pacer } from "./toon3d.js?v=1798345050";
const TAU = Math.PI * 2, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", STEPS = 20;
let W = 1, H = 1, HD = 1, g = null, V = null, clock = 0, mini = null, flash = 0, joy = 0, wonAt = 0, warmed = ""; const CAM = new Map(), pace = pacer({ full: Math.min(devicePixelRatio || 1, 1.25), set: q => race.size(W, H, q), easy: n => race.easy(n) });

// ------------------------------------------------------------------ what the rules ask for
window.VIEW = {
  menu() { CAM.clear(); mini = null; if (race) race.podium(null); }, open() { CAM.clear(); mini = null; }, cut(c) { CAM.delete(c); }, lap() { joy = 2.6; }, bolt() { flash = 1; }, out() { joy = 2; },
  won(list) { wonAt = clock; joy = 9; race.podium(list.map((c, i) => ({ look: c.look, color: c.color, sad: i > 0 && !c.p })), STEPS); },
};

// ------------------------------------------------------------------ the cameras
const at3 = (s, off, up) => { const p = race.place(s, off); return new V(p.x, p.y + up, p.z); }, mix3 = (a, b, k) => a.clone().lerp(b, k);
function chase(c, dt, wide) {
  let m = CAM.get(c); if (!m) CAM.set(c, m = { h: c.h, y: c.y, fov: 58, back: 7.4, up: 2.8, look: 0, side: 0 }); const k = r => 1 - Math.exp(-dt * r), z = c.mesh.size || 1, v = Math.max(0, c.v), way = c.v < -2 ? c.h : c.vh + wrap(c.h - c.vh) * .35, far = .5 + z * .5;
  m.h = wrap(m.h + wrap(way - m.h) * k(7)); m.fov += (58 + v * .26 + (c.boost > 0 ? 11 : 0) - m.fov) * k(4); m.back += (((wide ? 6.7 : 7.7) + v * .02 - (c.boost > 0 ? .8 : 0)) * far - m.back) * k(4); m.up += ((2.65 + (c.air > 0 ? .5 : 0)) * far - m.up) * k(4); m.y += (c.y - m.y) * k(c.air > 0 ? 5 : 11);
  const road = race.sample(c.s + 16 + v * .45), turn = clamp(wrap(road.h - m.h), -.7, .7); m.look += (turn * .3 - m.look) * k(3); m.side += (c.st * (c.drift ? 1.5 : .5) - m.side) * k(3.4);      // the view leans into the bend that comes next
  const sx = Math.sin(m.h), sz = Math.cos(m.h), lx = Math.sin(m.h + m.look), lz = Math.cos(m.h + m.look), q = c.shake * .4 + (c.boost > 0 ? .03 : 0) + (c.rough && v > 8 ? .05 : 0), eye = new V(c.x - sx * m.back + sz * m.side + rnd(-q, q), m.y + m.up - c.slope * m.back * .8 + rnd(-q, q), c.z - sz * m.back - sx * m.side + rnd(-q, q)), low = race.locate(eye.x, eye.z, c.s); eye.y = Math.max(eye.y, low.y + 1.1);
  return { eye, look: new V(c.x + lx * 8, m.y + 1.25 * far + c.slope * 7, c.z + lz * 8), fov: m.fov * (wide ? 1 : 1.12), roll: c.st * v * .0024, mine: c.mesh };
}
function around(c, t, near = 7.4) { const m = CAM.get(c) || { h: c.h }, a = m.h + .6 + t * .55; return { eye: new V(c.x - Math.sin(a) * near, c.y + 2.5 + Math.sin(t * .6) * .5, c.z - Math.cos(a) * near), look: new V(c.x, c.y + 1.2, c.z), fov: 48, mine: c.mesh }; }
function opening(t) {                                    // over the crowd and the arch, then along the cars
  if (t < 2.5) { const u = soft(t / 2.5); return { eye: at3(lerp(-52, -17, u), lerp(-19, 10.5, u), lerp(24, 6, u)), look: mix3(at3(48, 0, 4), at3(-4, 0, 2.4), soft(t / 2.2)), fov: lerp(60, 52, u) }; }
  const u = clamp((t - 2.5) / 2.3, 0, 1), end = -8 - (cars.length - 1) * 5.5, s = lerp(1, end - 1, u); return { eye: at3(s + 5.4, lerp(-6.2, 6.2, soft(u)), 1.5 + Math.sin(Math.PI * u) * 1.1), look: at3(s - 1.4, 0, 1.1), fov: 46 };
}
function steps(t) { const p = race.place(STEPS, 0), u = soft(t / 2.4), d = lerp(17, 9.4, u), side = Math.sin(t * .5) * 2.4, fx = Math.sin(p.h), fz = Math.cos(p.h); return { eye: new V(p.x + fx * d + fz * side, p.y + lerp(6, 2.7, u), p.z + fz * d - fx * side), look: new V(p.x, p.y + 2.75, p.z), fov: 42, bare: true }; }
function viewOf(c, dt, wide) {
  if (c.gone) { const t = raceT - c.out; if (t < 1.8) return around(c, t, 9); const l = live(); return l.length ? chase(c.watch = l.reduce((a, b) => a.prog > b.prog ? a : b), dt, wide) : around(c, t, 9); }
  return c.done ? around(c, raceT - c.done) : chase(c, dt, wide);
}

// ------------------------------------------------------------------ the display
function word(t, x, y, s, col, o = {}) { t = String(t); g.font = s + "px " + FONT; if (o.max) { const w = g.measureText(t).width; if (w > o.max) { s *= o.max / w; g.font = s + "px " + FONT; } } g.textAlign = o.align || "center"; g.textBaseline = "middle"; g.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { g.lineJoin = "round"; g.lineWidth = o.edge || s * .2; g.strokeStyle = "rgba(43,18,6,.92)"; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); }
const slab = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, dot = (x, y, r, c, e) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); if (e) { g.strokeStyle = e; g.lineWidth = r * .36; g.stroke(); } }, DARK = "rgba(43,18,6,.8)";
function hud(c, x, w, solo) {
  const k = Math.min(1.25, w / (solo ? 1180 : 640), H / 690), n = cars.length, seen = c.gone && c.watch ? c.watch : c, m = mode(), mid = solo ? 0 : $("topBar").offsetWidth / 2 - 6, R = x + w - 22 * k - (x === 0 ? mid : 0), L = x + 22 * k + (x > 0 ? mid : 0), top = 20 * k; g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip();      // with two views the clock hangs over the line between them
  if ((seen.boost > 0 || seen.v > LEVELS[K.opts.level].top * 1.05) && !c.done) { g.strokeStyle = "rgba(255,255,255,.32)"; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r0 = rnd(.4, .56) * Math.max(w, H * .8), r1 = r0 + rnd(60, 190); g.moveTo(x + w / 2 + Math.cos(a) * r0, H * .5 + Math.sin(a) * r0 * .8); g.lineTo(x + w / 2 + Math.cos(a) * r1, H * .5 + Math.sin(a) * r1 * .8); } g.stroke(); }
  if (c.danger && !c.gone) { const u = .35 + .3 * Math.sin(clock * 9), q = g.createRadialGradient(x + w / 2, H / 2, H * .34, x + w / 2, H / 2, Math.max(w, H) * .66); q.addColorStop(0, "rgba(255,30,40,0)"); q.addColorStop(1, "rgba(255,30,40," + u.toFixed(2) + ")"); g.fillStyle = q; g.fillRect(x, 0, w, H); }
  // the place, the lap and who drives where: right
  let y = top; if (n > 1) { const s = 118 * k, big = 1 + Math.max(0, .35 - (gt - (c.rankAt || -9))) * .8; word(c.place, R - 40 * k, y + 56 * k, s * big, c.place === 1 ? "#ffc93d" : "#fff"); word("من " + n, R - 82 * k, y + 74 * k, 34 * k, "#fff", { align: "right" }); y += 116 * k; }
  if (m !== "last") { slab(R - 142 * k, y, 142 * k, 42 * k, 21 * k, DARK); word("لفّة " + clamp(c.lap, 1, K.opts.laps) + " من " + K.opts.laps, R - 71 * k, y + 23 * k, 27 * k, "#fff4e4", { edge: 0 }); y += 56 * k; }
  if (solo && n > 1) cars.slice().sort((a, b) => a.place - b.place).forEach((q, i) => { const me = q === c, h = 31 * k, Y = q.rowY = q.rowY === undefined ? y + i * (h + 5 * k) : lerp(q.rowY, y + i * (h + 5 * k), .16); g.globalAlpha = q.gone ? .5 : 1; slab(R - 176 * k, Y, 176 * k, h, h / 2, me ? "#fff4e4" : "rgba(43,18,6,.66)"); dot(R - 18 * k, Y + h / 2, 8.5 * k, q.color, me ? "#2b1206" : "#fff"); word(q.name, R - 36 * k, Y + h * .55, 21 * k, me ? "#2b1206" : "#fff", { edge: 0, align: "right", max: 102 * k }); word(q.gone ? "طلع" : q.place, R - 160 * k, Y + h * .55, (q.gone ? 17 : 22) * k, me ? "#d8430c" : "#ffc93d", { edge: 0 }); g.globalAlpha = 1; });
  // the weapon: left
  const sl = 104 * k, sx = L, sy = Math.max(top, 58), X = sx + sl / 2, Y = sy + sl / 2; if (m !== "clock" && !c.gone) {
    const has = c.item && !(c.rolling > 0); slab(sx, sy + 6 * k, sl, sl, 26 * k, "rgba(20,8,2,.5)"); slab(sx, sy, sl, sl, 26 * k, has ? "#fff4e4" : DARK); g.strokeStyle = has ? "#ffc23d" : "rgba(255,255,255,.4)"; g.lineWidth = 6 * k; g.beginPath(); g.roundRect(sx + 3 * k, sy + 3 * k, sl - 6 * k, sl - 6 * k, 23 * k); g.stroke();
    if (c.rolling > 0) CarArt.item(g, Object.keys(ITEMS)[Math.floor(clock * 13) % 6], X, Y, 34 * k); else if (has) { CarArt.item(g, c.item, X, Y - 2 * k, 36 * k * (1 + Math.sin(clock * 6) * .07)); word(ITEMS[c.item], X, sy + sl + 22 * k, 31 * k, "#ffc93d"); } else word("؟", X, Y + 4 * k, 60 * k, "rgba(255,255,255,.35)", { edge: 0 });
    const p = c.giant > 0 ? [c.giant / 6.5, "#5fe07a"] : c.tiny > 0 ? [c.tiny / 5, "#ff5a5f"] : c.shield > 0 ? [Math.min(1, c.shield / 7), "#35c8ff"] : null; if (p) { slab(sx, sy + sl + 44 * k, sl, 12 * k, 6 * k, DARK); slab(sx, sy + sl + 44 * k, Math.max(12 * k, sl * p[0]), 12 * k, 6 * k, p[1]); }
  }
  // speed with the nitro around it: bottom left (on the outer side when there are two views)
  const r = 78 * k, gx = !solo && x > 0 ? x + w - r - 24 * k : x + r + 24 * k, gy = H - r - 20 * k, a0 = Math.PI * .78, a1 = Math.PI * 2.22, full = LEVELS[K.opts.level].top * 1.36, arc = (q, f, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(gx, gy, q, a0, a0 + (a1 - a0) * clamp(f, .001, 1)); g.stroke(); };
  if (!c.gone) { dot(gx, gy, r + 11 * k, DARK); g.lineCap = "round"; arc(r, 1, "rgba(255,255,255,.16)", 13 * k); arc(r, c.nitro, c.burn ? "#fff" : c.nitro > .12 ? "#35c8ff" : "#7d8ea0", 13 * k); arc(r - 18 * k, 1, "rgba(255,255,255,.12)", 8 * k); arc(r - 18 * k, Math.abs(c.v) / full, "#ff7a1a", 8 * k);
  word(Math.round(Math.abs(c.v) * 4.2), gx, gy - 2 * k, 56 * k, "#fff", { edge: 0 }); word(c.v < -.5 ? "رجوع" : "كم/س", gx, gy + 32 * k, 21 * k, "#ffe1bf", { edge: 0 }); word("نيترو", gx, gy + r - 2 * k, 23 * k, c.nitro > .6 ? "#fff" : "#7adfff", { edge: 5 * k }); }
  // names and distance when two play
  const mx = x + w / 2; if (!solo) { const o = cars.find(q => q !== c && q.p); word(c.name, mx, 112 * k, 36 * k, c.color, { max: w * .34 }); if (o && !c.done && !o.done && !c.gone && !o.gone) { const d = Math.round(c.prog - o.prog), eq = Math.abs(d) < 4; word(eq ? "راس براس!" : d > 0 ? "قدّام بـ " + many(d, "متر", "مترين", "أمتار") : "ورا بـ " + many(-d, "متر", "مترين", "أمتار"), mx, 148 * k, 27 * k, eq ? "#ffc93d" : d > 0 ? "#8dffcf" : "#ffb8a8"); } }
  if (m === "clock" && !c.done) { const d = behindGhost(c), Yc = solo ? 122 * k : 184 * k; word("الحين " + clockOf(raceT - c.lapAt), mx, Yc, 34 * k, "#fff"); if (d !== null && raceT - c.lapAt > 1.5) word((d > 0 ? "متأخر " : "متقدم ") + Math.abs(d).toFixed(1) + " ث", mx, Yc + 38 * k, 31 * k, d > 0 ? "#ff9a8a" : "#7dffa8"); if (ghost && ghost.t) word("الأسرع " + clockOf(ghost.t), L, Math.max(top, 58) + 20 * k, 29 * k, "#bfefff", { align: "left" }); }
  // the bend that comes: arrows, red when it is too fast
  if (!c.done && !c.gone && c.v > 12 && K.phase === "play" && c.msgT <= 0) { let b = 0, bk = 0; for (let d = 12; d < 14 + c.v * 1.5; d += 6) { const q = race.sample(c.s + d).k; if (Math.abs(q) > Math.abs(bk)) { bk = q; b = d; } } if (Math.abs(bk) > 1 / 62 && Math.abs(race.sample(c.s + 4).k) < 1 / 90) { const sg = bk > 0 ? -1 : 1, hot = bendSpeed(bk) < c.v * .94, z = 30 * k; g.lineCap = g.lineJoin = "round"; for (let i = 0; i < 3; i++) { const q = mx + sg * (w * .13 + i * z * 1.05), on = (clock * 5 - i) % 3 < 1.4; for (const [lw, col] of [[z * .62, "rgba(43,18,6,.85)"], [z * .34, on ? (hot ? "#ff4d5e" : "#ffc93d") : "rgba(255,255,255,.6)"]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(q - sg * z * .36, H * .24 - z * .7); g.lineTo(q + sg * z * .36, H * .24); g.lineTo(q - sg * z * .36, H * .24 + z * .7); g.stroke(); } } if (hot) word("هدّي!", mx + sg * (w * .13 + z), H * .24 + z * 1.6, 28 * k, "#ff8a8a"); } }
  // messages
  if (c.danger && !c.gone) word("أنت الأخير! باقي " + Math.ceil(c.danger), mx, H * (solo ? .36 : .44), 46 * k * (1 + .05 * Math.sin(clock * 12)), "#ff8a8a", { max: w * .8 });
  if (c.msgT > 0) { const f = Math.min(1, c.msgT * 3), full = c.msgBig ? 2 : 1.4, pop = 1 + Math.max(0, .16 - Math.max(0, full - c.msgT)) * 2.2; g.globalAlpha = f; word(c.msg, mx, H * (solo ? .27 : .34), (c.msgBig ? 78 : 50) * k * pop, c.msgBig ? "#ffc93d" : "#fff", { max: w * .82 }); g.globalAlpha = 1; }
  if (c.gone && c.watch && raceT - c.out > 1.8) word("تشاهدون " + c.watch.name, mx, H * .9, 32 * k, "#fff"); else if (c.draft > .6 && !c.done) word("شفط هوا!", mx, H * .9, 30 * k, "#8dffcf"); else if (c.rough && c.v > 6 && !c.done) word("ارجع للطريق", mx, H * .9, 30 * k, "#ffd43b");
  g.restore();
}
function map() {
  const duo = K.players.size > 1, R = Math.min(W, H * 1.6) * (duo ? .062 : .082), [x0, x1, z0, z1] = race.box, s = Math.min(R * 2.3 / (x1 - x0), R * 1.8 / (z1 - z0)), cx = duo ? W / 2 : W - R * 1.25 - 26, cy = H - R - (duo ? 8 : 26), at = (x, z) => [cx - (x - (x0 + x1) / 2) * s, cy - (z - (z0 + z1) / 2) * s];
  if (!mini) { mini = new Path2D(); T.S.forEach((p, i) => { const [x, y] = at(p.x, p.z); i ? mini.lineTo(x, y) : mini.moveTo(x, y); }); mini.closePath(); }
  g.lineJoin = "round"; g.strokeStyle = "rgba(43,18,6,.86)"; g.lineWidth = 17; g.stroke(mini); g.strokeStyle = "#fff4e4"; g.lineWidth = 8; g.stroke(mini); const st = at(T.S[0].x, T.S[0].z); dot(st[0], st[1], 6, "#ee4a12");
  if (mode() === "clock" && ghost && ghost.tape && humans()[0]) { const q = ghostAt(raceT - humans()[0].lapAt); if (q) { const [x, y] = at(q.x, q.z); dot(x, y, 7, "#bfefff", "#2b1206"); } } for (const c of cars.slice().sort((a, b) => !!a.p - !!b.p)) if (!c.gone) { const [x, y] = at(c.x, c.z); dot(x, y, c.p ? 10 : 6.5, c.color, c.p ? "#fff" : "#2b1206"); }
}
function bar() {
  document.body.classList.toggle("end", K.phase === "won"); if (K.phase !== "play") return; const m = mode(), l = $("bigLine"); $("modeLine").textContent = (K.opts.track === "new" ? "طريق جديد" : PLACES[where]); let t = clockOf(raceT), low = false;
  if (m === "last") { const s = Math.max(0, Math.ceil(knock - raceT)); $("modeLine").textContent = "يطلع الأخير بعد"; t = String(s); low = s < 6; } else if (firstDone && cars.some(c => c.p && !c.done)) { t = "باقي " + Math.max(0, Math.ceil(35 - (raceT - firstDone))); low = true; } l.textContent = t; l.className = low ? "low" : "";
}

// ------------------------------------------------------------------ every picture
function ghostly(c, dt) { const m = ghost && ghost.mesh; if (!m) return; const p = c && !c.done && K.phase === "play" && ghost.tape ? ghostAt(raceT - c.lapAt) : null; m.g.visible = !!p; if (!p) return; const G = ghost.state = ghost.state || { x: p.x, z: p.z, v: 0, st: 0, id2: 1 }; const v = dt > 0 ? Math.hypot(p.x - G.x, p.z - G.z) / dt : 0; Object.assign(G, { x: p.x, y: p.y, z: p.z, h: p.h, slope: p.slope, pitch: p.slope, roadY: p.y, v: Math.min(v, 70), air: 0 }); race.poseCar(m, G, dt, clock); }
function picture(dt) {
  const ph = K.phase; joy = Math.max(0, joy - dt); flash = Math.max(0, flash - dt * 2.6); g.setTransform(HD, 0, 0, HD, 0, 0); g.clearRect(0, 0, W, H);
  if (ph === "setup" || !cars.length) { if (warmed !== built) { warmed = built; race.begin(clock, 0); race.render({ eye: at3(-20, 6, 8), look: at3(30, 0, 2), fov: 60 }, 0, 0, W, H); } return; }
  race.begin(clock, dt, ph === "won" || ph === "over" ? 1 : joy > 0 ? 1 : ph === "countdown" ? .55 : .2); for (const c of cars) { race.poseCar(c.mesh, c, dt, clock); if (ph === "won" || ph === "over") c.mesh.g.visible = c.mesh.shadow.visible = false; } const hum = K.ordered().map(p => p.car).filter(Boolean); ghostly(hum[0], dt);
  if (ph === "won" || ph === "over") { if (ghost && ghost.mesh) ghost.mesh.g.visible = false; race.render(steps(clock - wonAt), 0, 0, W, H); return; }
  if (ph === "countdown" && cd > 3.4) { race.render(opening(introT), 0, 0, W, H); const u = clamp((introT - 2.4) / .12, 0, 1); if (u < 1 && introT > 2.3) { g.fillStyle = "rgba(255,255,255," + (.5 * Math.sin(Math.PI * u)).toFixed(2) + ")"; g.fillRect(0, 0, W, H); } return; }
  const n = hum.length, w = W / n; hum.forEach((c, i) => { const x = n > 1 ? (i ? 0 : w) : 0; race.render(viewOf(c, dt, n === 1), Math.round(x), 0, Math.round(w), H); });      // the first player is on the right, like the writing
  if (flash > 0) { g.fillStyle = "rgba(255,255,235," + (flash * .85).toFixed(2) + ")"; g.fillRect(0, 0, W, H); } if (ph === "countdown") { if (n > 1) { g.fillStyle = "#2b1206"; g.fillRect(W / 2 - 4, 0, 8, H); } return; }
  hum.forEach((c, i) => hud(c, n > 1 ? (i ? 0 : w) : 0, w, n === 1)); if (n > 1) { g.fillStyle = "#2b1206"; g.fillRect(W / 2 - 4, 0, 8, H); } map();
}
let prev = 0, acc = 0; const resize = () => { W = innerWidth; H = innerHeight; HD = Math.min(devicePixelRatio || 1, 1.5); const h = $("hud"); h.width = W * HD; h.height = H * HD; g = h.getContext("2d"); mini = null; if (race) race.size(W, H, pace.ratio); };
function loop(now) {
  requestAnimationFrame(loop); const real = Math.min(.1, (now - prev) / 1000 || 0); prev = now; K.tick(); if (K.paused) { engines(true); picture(0); return; }
  clock += real; play(real); acc += real; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } engines(false); picture(real); bar(); if (K.phase === "play" || K.phase === "countdown") pace.step(real);
}
window.__cars = { K, get race() { return race; }, get cars() { return cars; }, get T() { return T; }, get raceT() { return raceT; }, get things() { return things; }, get ghost() { return ghost; }, step, play, picture, hud, map, useItem, buildTrack, think, furnish, bendSpeed, podium, CAM, pace, skip() { cd = .01; }, sim(s) { for (let i = 0; i < s * 120 && K.phase === "play"; i++) step(1 / 120); }, set clock(v) { clock = v; }, set cd(v) { cd = v; }, get cd() { return cd; }, get state() { return { phase: K.phase, raceT, built, slow: pace.slow, qual: pace.ratio, ease: pace.ease, rest: pace.rest, things: things.length, info: race && race.info() }; } };      // for testing
(async () => {
  resize(); let THREE = null; for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { THREE = await import(u); break; } catch (_) {} }
  if (!THREE) { $("setupMsg").textContent = "ما قدرنا نحمّل الرسوم ثلاثية الأبعاد، تأكدوا من الإنترنت وحدّثوا الصفحة"; return; } try { await Promise.race([document.fonts.load("40px Lalezar", "سباق ؟ 123"), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}      // the names on the cars are painted with it
  try { race = createRace(THREE, $("gl")); V = race.V3; } catch (e) { console.error(e); $("setupMsg").textContent = "المتصفح هذا ما يدعم الرسوم ثلاثية الأبعاد، جرّبوا كروم"; return; }
  resize(); addEventListener("resize", resize); preview(); $("setupMsg").textContent = ""; $("go").disabled = false; requestAnimationFrame(loop);
})();
