// What is seen of munch.html: the cameras, the display over the picture, the loop. The rules are in munchplay.js, the 3D world in munch3d.js.
import { createWorld, S } from "./munch3d.js?v=1798380721";
import { pacer } from "./toon3d.js?v=1798380721";
const TAU = Math.PI * 2, FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
let world = null, W = 1, H = 1, HD = 1, g = null, clock = 0, flash = 0, cut = "", joy = 0, wonAt = 0, cam = null, arrow = [], flying = [], waves = [], night = null, faceOf = new Map();
const pace = pacer({ full: Math.min(devicePixelRatio || 1, 1.25), set: q => world.size(W, H, q), easy: n => world.easy(n) });

// ------------------------------------------------------------------ what the rules ask for
window.VIEW = {
  menu() { if (world) world.hide(); cam = null; flying = []; waves = []; }, stage() { if (!world) return; world.hide(); flying = []; waves = []; world.build(WD, M, sp); cam = null; cut = ""; night = null; },
  burst(x, y, n, cols, v) { world.burst(x, y, 0.9, Math.round(n * 1.2), cols, v * 1.1, { size: 0.3, life: 0.7, up: 2.2 }); }, puff(x, y) { world.puff(x, y); }, flame(x, y) { world.burst(x, y, 0.8, 2, "#ff8a2a", 1.4, { size: 0.36, life: 0.5, up: 3, g: -2 }); },
  ice(x, y, r) { waves.push({ x, y, r, t: 0, c: "#bfeaff" }); world.burst(x, y, 0.8, 50, ["#ffffff", "#9fe0ff"], 9, { size: 0.36, life: 0.8, g: 2 }); }, slam(x, y, r) { waves.push({ x, y, r: r * 1.25, t: 0, c: "#ffd08a" }); world.puff(x, y, 26, 1.7); world.smash(x, y, 0.3, 16, [0x8d7b68, 0xb8a48a, 0x6b5b4a], 7, 1.2); },
  fly(f) { flying.push({ x: f.x, y: f.y, kind: f.kind, look: f.look, v: 1, t: 0, side: Math.random() < 0.5 ? -1 : 1 }); }, shot(o) { world.puff(o.x, o.y - 1, 10, 0.9); }, hurt() { flash = 0.35; joy = 1.4; }, door() { joy = 2.4; }, won(f) { wonAt = clock; joy = 9; world.hide(); world.ending(f.won); if (f.won) world.confetti(6); cut = ""; },
};

// ------------------------------------------------------------------ the cameras
const FOV = 24, TILT = 0.88, TAN = Math.tan(FOV * Math.PI / 360), DIR = [0, Math.cos(TILT), -Math.sin(TILT)], UPV = [0, Math.sin(TILT), Math.cos(TILT)], headH = () => Math.max(74, H * 0.118);
function frame(x0, y0, x1, y1) {                         // where to stand so that these tiles fill the picture under the scores
  const mt = 2 * (headH() + 6) / H, mb = 0.045, mx = 0.025, pts = [[x0, y0, 0.9], [x1, y0, 0.9], [x0, y1, 0], [x1, y1, 0]].map(([x, y, z]) => [world.X(x), world.Y(y), z]), asp = W / H; let ax = world.X((x0 + x1) / 2), ay = world.Y((y0 + y1) / 2), d = 34;
  for (let i = 0; i < 16; i++) {
    let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const p of pts) { const q = [p[0] - ax, p[1] - ay, p[2]], z = q[1] * DIR[1] + q[2] * DIR[2] + d, u = q[0] / (z * TAN * asp), v = (q[1] * UPV[1] + q[2] * UPV[2]) / (z * TAN); a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    ax += (a0 + a1) / 2 * d * TAN * asp; ay += ((b0 + b1) / 2 - (mb - mt) / 2) * d * TAN / UPV[1]; d *= Math.max((a1 - a0) / (2 - 2 * mx), (b1 - b0) / (2 - mt - mb));
  }
  return { ax, ay, d };
}
function want() {                                        // close to the players as long as they stay together, the whole map when they spread
  const l = active(), C = M.cols, R = M.rows; if (!l.length) return frame(0, 0, C, R); const k0 = lv.door ? [lv.door] : lv.boss ? [lv.boss] : [], xs = l.concat(k0).map(m => m.x), ys = l.concat(k0).map(m => m.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), asp = C / R;
  let w = Math.max(12.4, x1 - x0 + 9.4), h = Math.max(w / asp, y1 - y0 + 6.2); w = Math.max(w, h * asp); if (w > C * 0.94) return frame(0, 0, C, R); h = w / asp; const cx = clamp((x0 + x1) / 2, w / 2, C - w / 2), cy = clamp((y0 + y1) / 2, h / 2, R - h / 2); return frame(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
}
function playCam(dt, still) {
  const q = still ? frame(0, 0, M.cols, M.rows) : want(); if (!cam) cam = q; const k = 1 - Math.exp(-dt * 1.9); for (const n in cam) cam[n] += (q[n] - cam[n]) * k; const s = shakeT > 0 ? shakeT : 0, sx = Math.sin(clock * 90) * s * 0.7, sy = Math.cos(clock * 77) * s * 0.55;
  return { pos: [cam.ax + sx, cam.ay - DIR[1] * cam.d + sy, -DIR[2] * cam.d], at: [cam.ax + sx, cam.ay + sy, 0], fov: FOV };
}
const LONG = 1.9, CLOSE = 3.7;                           // the opening of a stage: over the place, then the newcomer, then the count
function star() {                                        // who or what is shown closely before a stage
  if (lv.boss) return { x: lv.boss.x, y: lv.boss.y, z: 2.2, r: 7.4, who: "king" }; if (lv.fresh) { const f = foes.find(f => f.kind === lv.fresh); if (f) return { x: f.x, y: f.y, z: 0.95, r: 4.6, who: f.kind }; } if (lv.gem) return { x: lv.gem.x, y: lv.gem.y, z: 1, r: 5, who: "" }; if (lv.gate) return { x: lv.gate.x, y: lv.gate.y, z: 1.4, r: 6, who: "" }; return null;
}
function opening(t) {
  const w = M.cols * S / 2, h = M.rows * S / 2; if (t < LONG || !star()) { const u = soft(t / (LONG + 0.5)); return { pos: [lerp(-w * 0.95, w * 0.25, u), lerp(-h - 9, -h - 13, u), lerp(4.6, 10.5, u)], at: [lerp(-1, 0, u), lerp(h + 2, h * 0.25, u), lerp(3, 0.6, u)], fov: 50 }; }
  const q = star(), a = -0.5 + (t - LONG) * 0.42, x = world.X(q.x), y = world.Y(q.y); return { pos: [x + Math.sin(a) * q.r, y - Math.cos(a) * q.r, q.z + q.r * 0.72], at: [x, y, q.z], fov: 38 };
}
function lastCam(t) { const u = soft(t / 2.6), a = Math.sin(t * 0.45) * 0.24, d = lerp(17, final.won ? 11.8 : 11.2, u); return { pos: [Math.sin(a) * d, -Math.cos(a) * d, lerp(7.5, final.won ? 4.4 : 4.8, u)], at: [0, 0, final.won ? 2.25 : 1.75], fov: 42 }; }

// ------------------------------------------------------------------ the rules' figures into the 3D world
const moodOf = m => m.cage > 0 || m.spin > 0 ? -1 : m.cheer > 0 || m.air || m.giant > 0 ? 1 : m.scared ? -1 : m.glove > 0 ? 0.5 : 0;
function people(dt) {
  team().forEach((m, i) => {
    const r = world.thieves[i]; if (!alive(m)) return; const sp0 = Math.hypot(m.vx, m.vy), held = m.cage > 0, v = held || m.air || m.spin > 0 ? 0 : clamp(sp0 / 4, 0, 1.1), gem = lv.gem && lv.gem.by === m; r.still = sp0 > 0.5 && !held ? 0 : r.still + dt; if (r.still < 0.02) r.h = turn(r.h, Math.atan2(m.vx, m.vy), Math.min(1, dt * 14)); else if (r.still > 0.45 || held) r.h = turn(r.h, 0, Math.min(1, dt * 7)); if (m.spin > 0) r.h += dt * 15;
    const mode = held ? "cage" : m.air ? "air" : m.spin > 0 ? "spin" : gem ? "carry" : m.glove > 0 ? "box" : m.cheer > 0 && v < 0.3 ? "cheer" : "run", z = m.air ? Math.sin(Math.min(1, m.air.t) * Math.PI) * 2.7 : 0, k = 1.06 * m.size;
    world.pose(r, { x: world.X(m.x), y: world.Y(m.y), z, h: r.h, run: m.run, v, mode, t: clock, k, flip: m.air ? -m.air.t * TAU : 0, look: m.look, color: m.color, crown: m === crownOf, mask: m.mask > 0, fists: m.glove > 0, score: m.score, mood: moodOf(m), id: i }, dt);
    world.ring(m.x, m.y, 0.44 * m.size, m.color); if (m.near === 2 && !held) world.ring(m.x, m.y, 0.52 + 0.12 * Math.sin(clock * 16), "#ff2f4a", 0.055); if (m.shield > 0 && !held) world.shell(i, m.x, m.y, z + 0.95 * m.size, 1.22 * m.size, "#ffffff", Math.min(1, m.shield * 2) * (0.6 + 0.3 * Math.sin(clock * 12)));
    if (m.glove > 0) world.glow(m.x, m.y, 1.1 + 0.1 * Math.sin(clock * 14), "#ff3a2a"); if (m.giant > 0) world.glow(m.x, m.y, 1.5, "#ffc23d"); if (m.magnet > 0) for (let q = 0; q < 3; q++) world.ring(m.x, m.y, 3 * (1 - (clock * 0.9 + q / 3) % 1), "#ff4d5e"); if (m.fast > 0 && v > 0.3 && Math.random() < dt * 22) world.puff(m.x - m.vx * 0.09, m.y - m.vy * 0.09);
    if (m.key) world.item("key", m.x, m.y, 2.55 * k + Math.sin(clock * 4) * 0.08, 0.95, clock * 2.6, 0, 0); r.cageT = held ? (r.cageT || 0) + dt : 0; if (held) { const drop = Math.max(0, 4 - r.cageT * 15); world.cage(i, m.x, m.y, drop, drop > 0 ? 0 : Math.hypot(...stick(m)) > 0.3 ? 1 : 0.15, clock); }
  });
}
function monsters(dt) {
  const dance = ev && ev.id === "disco", hen = scared(), pose = lv.intro > 0 && lv.long - lv.intro > LONG;
  for (const f of foes) {
    if (f.out > 0) continue; if (f.kind === "boulder") { world.beast(f, "boulder", dt, clock, { shade: 0.75 }); continue; }
    const o = { k: f.kind === "ogre" ? 1.34 : 1.14, h: pose ? 0.15 * Math.sin(clock * 3) : Math.atan2(f.look[0], f.look[1]), ice: f.ice > 0, hen, shade: f.kind === "ogre" ? 1.05 : 0.8 }; if (f.air) o.z = Math.sin(f.air.t * Math.PI) * 2.9; if (f.wait > 0 && !(lv.intro > 0)) o.hide = Math.sin(clock * 24) > 0.35; if (f.kind === "smoke" && f.wind > 0) o.k *= clamp(f.wind, 0.12, 1); if (f.ko > 0 && !(f.ice > 0)) o.lie = 1.45; if (dance) { o.sway = Math.sin(clock * 9 + f.talk) * 0.35; o.z = Math.abs(Math.sin(clock * 9 + f.talk)) * 0.45; o.h = Math.sin(clock * 4 + f.talk) * 1.2; } if (f.tired > 0) o.sway = Math.sin(clock * 5) * 0.1;
    world.beast(f, f.kind, dt, clock, o); if (f.ko > 0) for (let i = 0; i < 3; i++) world.item("ko", f.x + Math.cos(clock * 5 + i * 2.1) * 0.42, f.y + Math.sin(clock * 5 + i * 2.1) * 0.3 - 0.1, 1.25, 0.62, clock * 3, -0.5, 0);
    if (f.kind === "bull" && f.wind > 0) { world.strip(f.x, f.y, f.look[0], f.look[1], 5.6, 0.72, "#ff3b1f"); if (Math.random() < dt * 20) world.puff(f.x - f.look[0] * 0.6, f.y - f.look[1] * 0.6); } if (f.mark) { const c = f.kind === "frog" ? "#ff7a1a" : "#7f8ec0"; world.disc(f.mark.x, f.mark.y, 0.62, c); world.ring(f.mark.x, f.mark.y, 0.62 + 0.1 * Math.sin(clock * 20), c); if (f.kind === "smoke" && Math.random() < dt * 14) world.puff(f.mark.x, f.mark.y, 1, 1.3); }
  }
  for (const q of flying) { q.t += dt; q.x += q.side * dt * 5; q.y -= dt * 2; world.beast(q, q.kind, dt, clock, { z: 15 * q.t - 5 * q.t * q.t, lie: q.t * 11, k: 1.02, h: q.t * 6, turn: 60, shade: 0 }); } flying = flying.filter(q => q.t < 1.25);
  const b = lv.boss; if (b) {
    const dead = b.dead > 0 ? b.dead : 0; if (dead < 4) world.beast(b, "king", dt, clock, { k: 1.42 * (dead > 2.6 ? Math.max(0.01, 1 - (dead - 2.6) / 1.2) : 1) * (b.hurt > 0 ? 1 + Math.sin(b.hurt * 40) * 0.08 : 1), h: dead || pose ? 0 : Math.atan2(b.look[0], b.look[1]), turn: 6, z: b.air ? Math.sin(b.air.t * Math.PI) * 5 : 0, lie: dead ? Math.min(1.5, dead * 3) : 0, sway: b.ko > 0 ? Math.sin(clock * 9) * 0.16 : ev && ev.id === "disco" ? Math.sin(clock * 9) * 0.25 : 0, shade: 1.5 });
    if (b.mark) { const u = clamp(1 - (b.wind + (b.leap ? (b.air ? (1 - b.air.t) * 0.75 : 0.75) : 0)) / b.mark.t0, 0, 1); world.disc(b.mark.x, b.mark.y, b.mark.r, "#ff2a1a"); world.disc(b.mark.x, b.mark.y, b.mark.r * u, "#ff6a3a", 0.05); world.ring(b.mark.x, b.mark.y, b.mark.r, Math.sin(clock * 24) > 0 ? "#ffffff" : "#ff2a1a", 0.06); }
    if (b.ko > 0) for (let i = 0; i < 4; i++) world.item("ko", b.x + Math.cos(clock * 4 + i * 1.57) * 0.75, b.y + Math.sin(clock * 4 + i * 1.57) * 0.5, 4, 0.95, clock * 3, -0.5, 0);
    lv.guns.forEach((o, i) => { const f = o.fired !== o.shown && o.fired > 0; if (f) o.shown = o.fired; world.gun(i, o, b, dt, clock, f); }); lv.shots.forEach((q, i) => { const u = clamp(q.t, 0, 1), a = [q.x, q.y - 1], x = lerp(a[0], b.x, u), y = lerp(a[1], b.y, u), z = lerp(1.6, 2, u) + Math.sin(u * Math.PI) * 3.4; world.shot(i, x, y, z); world.burst(x, y, z, 2, "#ffb04a", 1, { size: 0.4, life: 0.35, g: 0 }); });
  }
}
function lying(dt) {
  for (const o of loot) world.item(WD.loot, o.x, o.y, 0.66 + Math.sin(clock * 3.4 + o.x * 2) * 0.07, 0.98 * Math.min(1, 0.3 + o.t * 3), Math.sin(clock * 1.7 + o.x + o.y) * 0.65, -0.42, 0.75);
  if (WD.loot === "candle") for (const o of loot) world.glow(o.x, o.y - 0.35, 0.75 + 0.08 * Math.sin(clock * 13 + o.x), "#ff9a2e", 0.9);
  for (const o of things) {
    if (o.life && o.life - o.t < 2 && Math.sin(clock * 18) > 0.2) continue; let x = o.x, y = o.y, z = 0.66 + Math.sin(clock * 3.4 + o.x * 2) * 0.07; if (o.drop > 0) z += o.drop * 13; if (o.from && !o.from.p && o.t < 0.5) { const u = o.t * 2; x = lerp(o.from[0], x, u); y = lerp(o.from[1], y, u); z += Math.sin(u * Math.PI) * 1.8; }
    const k = o.kind; if (k === "banana") world.item("banana", x, y, 0.1, 0.92, o.x * 9, -1.2, 0.8); else if (k === "coin") world.item("coin", x, y, z, 0.72, clock * 3 + o.x, 0, 0.6); else if (k === "key") { world.item("key", x, y, 0.95 + Math.sin(clock * 3) * 0.1, 1.25, clock * 2.4, 0, 0.9); world.glow(x, y, 0.95 + 0.1 * Math.sin(clock * 5), "#ffb21f"); } else if (k === "box") world.item("box", x, y, 0.66 + Math.abs(Math.sin(clock * 2.6 + o.x)) * 0.14, 1, clock * 1.3 + o.x, 0, 1); else world.item(k === "food" ? o.food : k, x, y, z, k === "heart" ? 1.05 : 1.08, Math.sin(clock * 2 + o.x) * 0.6, -0.42, 0.8);
  }
  if (ev && ev.bird) { const b = ev.bird; world.beast(b, "gold", dt, clock, { k: 1.15, h: Math.atan2(b.look[0], b.look[1]) }); world.glow(b.x, b.y, 1.4 + 0.15 * Math.sin(clock * 8), "#ffc23d"); } if (ev && ev.id === "disco") for (let i = 0; i < 9; i++) world.glow(M.cols * (0.5 + 0.44 * Math.sin(clock * 1.3 + i * 1.7)), M.rows * (0.5 + 0.44 * Math.cos(clock * 1.7 + i * 2.3)), 2.7, "hsl(" + Math.round(i * 40 + clock * 160) % 360 + ",95%,55%)");
  for (const w of waves) { w.t += dt; const u = Math.min(1, w.t / 0.45); world.disc(w.x, w.y, w.r * u, w.c); world.ring(w.x, w.y, w.r * u, "#ffffff"); } waves = waves.filter(w => w.t < 0.55); for (const m of team()) if (m.air && m.air.t < 0.08) { const p = world.live.pads.get(M.at(Math.floor(m.air.a.x), Math.floor(m.air.a.y))); if (p) p.hit = 1; }
  if (lv.door) world.door.set(lv.door, lv.door.t > 0.15 || freeze > 0, 0, 0, dt, clock); else if (lv.gate) world.door.set(lv.gate, false, lv.goal - lv.got, lv.goal, dt, clock); else world.door.hide();
  const q = lv.gem; if (q && !q.out) { const u = q.from && !q.by && q.t < 0.5 ? q.t * 2 : 1, x = q.from && u < 1 ? lerp(q.from[0], q.x, u) : q.x, y = q.from && u < 1 ? lerp(q.from[1], q.y, u) : q.y; world.jewel.set(x, y, q.by ? 2.75 * q.by.size + Math.sin(clock * 5) * 0.06 : 1.05 + Math.sin(clock * 3) * 0.12 + Math.sin(u * Math.PI) * 1.6, q.by ? 0.78 : 1.05, clock, !q.by); world.glow(x, y, q.by ? 1.2 : 1.6, "#2fbfff"); } else world.jewel.hide();
}
function party(dt) {                                     // the end: on the steps with the treasure, or behind bars
  const l = final.list, n = l.length, t = clock - wonAt; world.quiet(); world.begin();
  l.forEach((m, i) => { const won = final.won, [x, y, z] = won ? [[0, -0.3, 1.62], [-3, -0.3, 1.07], [3, -0.3, 0.67], [-1.5, -2.7, 0], [1.5, -2.7, 0], [4.4, -2.7, 0]][i] : [(i - (n - 1) / 2) * 1.35, -1, 0.2]; world.pose(world.thieves[i], { x, y, z, h: Math.sin(t * 1.4 + i) * 0.25, run: 0, v: 0, mode: won ? (i === 0 || Math.sin(t * 1.2 + i * 2) > 0.2 ? "cheer" : "run") : "cage", t: clock + i * 0.21, k: i || !won ? 1 : 1.12, look: m.look, color: m.color, crown: won && !i && n > 1 && !final.tie, score: m.score, mood: won ? 1 : -1, sack: won, id: i }, dt); });
  if (!final.won) for (const [i, k] of ["nose", "frog", "ogre", "spider", "bull"].entries()) { const q = (party.pals = party.pals || {})[k] = party.pals[k] || { look: [0, 1], v: 0.6, rush: null, wind: 0 }; q.x = 8.5 + [-3.9, -2.5, 3.9, 2.4, 0][i]; q.y = 5.5 + [1.4, 2.5, 1.2, 2.5, 2.9][i]; world.beast(q, k, dt, clock, { h: Math.sin(clock * 3 + i) * 0.4, sway: Math.sin(clock * 7 + i) * 0.22, z: Math.abs(Math.sin(clock * 7 + i)) * 0.4, k: k === "ogre" ? 1.25 : 1, shade: 0.8 }); }
  world.end(); world.sweep();
}

// ------------------------------------------------------------------ the display
function word(t, x, y, s, col, o = {}) { t = String(t); g.font = s + "px " + FONT; if (o.max) { const w = g.measureText(t).width; if (w > o.max) { s *= o.max / w; g.font = s + "px " + FONT; } } g.textAlign = o.align || "center"; g.textBaseline = "middle"; g.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { g.lineJoin = "round"; g.lineWidth = o.edge || s * 0.22; g.strokeStyle = "rgba(43,18,6,.92)"; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); }
const slab = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, spot = (x, y, z) => world.project(world.X(x), world.Y(y), z), DARK = "rgba(43,18,6,.86)", ART = (k, x, y, s, r) => MunchArt.icon(g, k, x, y, s, r);
function face(look, color) { const k = look + color; if (!faceOf.has(k)) { const c = document.createElement("canvas"); paintFace(c, look, color); faceOf.set(k, c); } return faceOf.get(k); }
function chips(u) {                                      // the scores along the top, the first player on the right like the writing
  const l = team(), n = l.length, mid = $("topBar").offsetWidth / 2 + 12, lm = $("pauseBtn").getBoundingClientRect().right + 10, rt = Math.ceil(n / 2), h = headH() - 14, sides = [Math.min(h * 3.2, (W / 2 - mid - 12) / Math.max(1, rt) - 8), Math.min(h * 3.2, (W / 2 - mid - lm) / Math.max(1, n - rt) - 8)];
  l.forEach((m, i) => {
    const right = i < rt, w = sides[right ? 0 : 1], x = right ? W - 12 - (i + 1) * w - i * 8 : W / 2 - mid - (i - rt + 1) * (w + 8), y = 7, red = m.near === 2 && Math.sin(clock * 16) > 0, off = m.out, r = h / 2; g.globalAlpha = off ? 0.5 : 1; slab(x, y + 4, w, h, r, "rgba(20,8,2,.45)"); slab(x, y, w, h, r, red ? "#8a1424" : DARK); g.strokeStyle = m.color; g.lineWidth = 4 * u; g.beginPath(); g.roundRect(x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, r - 2 * u); g.stroke();
    const cx = x + w - r; g.save(); g.beginPath(); g.arc(cx, y + r, r - 5 * u, 0, TAU); g.fillStyle = "#fff4e4"; g.fill(); g.clip(); g.drawImage(face(m.look, m.color), cx - r * 0.86, y + r * 0.2, r * 1.72, r * 1.72); if (off || m.cage > 0) { g.strokeStyle = "#5a6274"; g.lineWidth = 4 * u; g.beginPath(); for (const q of [-0.5, 0, 0.5]) { g.moveTo(cx + q * r, y); g.lineTo(cx + q * r, y + h); } g.stroke(); } g.restore(); if (m === crownOf && n > 1) { g.save(); g.translate(cx, y + 5 * u); g.rotate(0.1); g.beginPath(); for (const [a, b] of [[-14, 4], [-17, -13], [-7, -5], [0, -17], [7, -5], [17, -13], [14, 4]]) g.lineTo(a * u, b * u); g.closePath(); g.fillStyle = "#ffc23d"; g.strokeStyle = "#2b1206"; g.lineWidth = 3 * u; g.stroke(); g.fill(); g.restore(); }
    const tx = x + w - h - 3 * u, room = w - h - 16 * u, small = w < h * 2.1; word(m.score, tx, y + h * (small ? 0.36 : 0.61), h * 0.45, "#fff", { align: "right", edge: 0, max: room + 6 * u }); if (!small) word(m.name, tx, y + h * 0.24, h * 0.27, "#ffe1bf", { align: "right", edge: 0, max: room * (m.item ? 0.98 : 1) });
    const gap = Math.min(h * 0.215, (room + 4 * u) / 3); for (let k = 0; k < 3; k++) { g.globalAlpha = (off ? 0.5 : 1) * (k < m.hearts ? 1 : 0.22); ART("heart", tx - gap * (k + 0.48), y + h * (small ? 0.74 : 0.855), Math.min(h * 0.09, gap * 0.4)); } g.globalAlpha = off ? 0.5 : 1;
    const it = m.item || (m.key ? "key" : ""); if (it && small) { g.beginPath(); g.arc(cx + r * 0.62, y + h * 0.8, h * 0.23, 0, TAU); g.fillStyle = "#ffc23d"; g.strokeStyle = "#2b1206"; g.lineWidth = 3 * u; g.fill(); g.stroke(); ART(it, cx + r * 0.62, y + h * 0.8, h * 0.13); } else if (it) ART(it, x + h * 0.48, y + h * 0.52, h * 0.2 * (1 + 0.08 * Math.sin(clock * 6))); g.globalAlpha = 1;
  });
}
function bubble(e, z, u) {
  if (!(e.sayT > 0)) return; const p = spot(e.x, e.y, z); if (!p) return; const s = 25 * u; g.font = s + "px " + FONT; const w = g.measureText(e.say).width + s * 1.1, h = s * 1.5, x = clamp(p.x, w / 2 + 6, W - w / 2 - 6), y = clamp(p.y, headH() + h + 10, H - 20), pop = Math.min(1, e.sayT * 5); g.globalAlpha = pop; g.fillStyle = "#fff"; g.strokeStyle = "#2b1206"; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(clamp(p.x, x - w / 2 + h, x + w / 2 - h) - 8 * u, y - 2); g.lineTo(clamp(p.x, x - w / 2 + 14, x + w / 2 - 14), y + 13 * u); g.lineTo(clamp(p.x, x - w / 2 + h, x + w / 2 - h) + 8 * u, y - 2); g.stroke(); g.fill(); g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h * 0.42); g.stroke(); g.fill(); g.fillRect(clamp(p.x, x - w / 2 + h, x + w / 2 - h) - 7 * u, y - 6 * u, 14 * u, 6 * u); word(e.say, x, y - h * 0.47, s, "#2b1206", { edge: 0 }); g.globalAlpha = 1;
}
function pointers(u) {                                   // where to go when it is outside the picture, and a small arrow at everybody's feet towards the way out
  const l = [], held = active().some(m => m.key); if (lv.door) l.push([lv.door.x, lv.door.y, "door", "#69db7c"]); else if (lv.gate && held) l.push([lv.gate.x, lv.gate.y, "door", "#ffc23d"]); if (lv.kind === "keys" && !lv.door) for (const o of things) if (o.kind === "key") l.push([o.x, o.y, "key", "#ffc23d"]); if (lv.gem && !lv.gem.out) l.push([lv.gem.x, lv.gem.y, "jewel", "#59e0ff"]); for (const o of lv.guns) if (o.on) l.push([o.x, o.y, "gun", "#ff9a1f"]);
  const top = headH() + 46 * u, m = 50 * u; for (const [x, y, art, c] of l) { const p = spot(x, y, 0.8); if (!p || (p.x > 10 && p.x < W - 10 && p.y > top - 34 * u && p.y < H - 10)) continue; const a = Math.atan2(p.y - H / 2, p.x - W / 2), X = clamp(p.x, m, W - m), Y = clamp(p.y, top, H - m), q = 1 + 0.08 * Math.sin(clock * 8); g.save(); g.translate(X, Y); g.save(); g.rotate(a); g.fillStyle = c; g.strokeStyle = "#2b1206"; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(24 * u, -17 * u); g.lineTo(40 * u * q, 0); g.lineTo(24 * u, 17 * u); g.closePath(); g.stroke(); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, 26 * u, 0, TAU); g.fillStyle = "#fff4e4"; g.fill(); g.lineWidth = 5 * u; g.strokeStyle = c; g.stroke(); g.restore(); ART(art, X, Y, 14 * u); }
  const to = lv.door ? () => lv.door : lv.gate ? m => m.key ? lv.gate : null : () => null; for (const m of active()) { const d = to(m); if (!d || m.cage > 0 || dist(d, m) < 2) continue; const p = spot(m.x, m.y, 0.1), q = spot(m.x + (d.x - m.x) / dist(d, m), m.y + (d.y - m.y) / dist(d, m), 0.1); if (!p || !q) continue; const a = Math.atan2(q.y - p.y, q.x - p.x), r = p.k * 1.25; g.save(); g.translate(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.86); g.rotate(a); g.scale(u * (1.15 + 0.12 * Math.sin(clock * 9)), u * 1.15); g.beginPath(); g.moveTo(-11, -13); g.lineTo(15, 0); g.lineTo(-11, 13); g.lineTo(-4, 0); g.closePath(); g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = "#2b1206"; g.stroke(); g.fillStyle = "#69db7c"; g.fill(); g.restore(); }
}
function lightsOut() {                                   // the haunted house: everybody carries a lantern, and the monsters' mouths glow
  if (!night) night = document.createElement("canvas"); const w = night.width = Math.ceil(W / 2), h = night.height = Math.ceil(H / 2), d = night.getContext("2d"); d.setTransform(0.5, 0, 0, 0.5, 0, 0); d.fillStyle = "rgba(7,3,18,.88)"; d.fillRect(0, 0, W, H); d.globalCompositeOperation = "destination-out";
  const hole = (x, y, r, a = 1) => { const p = spot(x, y, 0.5); if (!p) return; const R = p.k * r * S; d.save(); d.translate(p.x, p.y); d.scale(1, 0.84); const q = d.createRadialGradient(0, 0, R * 0.1, 0, 0, R); q.addColorStop(0, "rgba(0,0,0," + a + ")"); q.addColorStop(0.6, "rgba(0,0,0," + a * 0.86 + ")"); q.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = q; d.beginPath(); d.arc(0, 0, R, 0, TAU); d.fill(); d.restore(); };
  for (const m of team()) if (alive(m)) hole(m.x, m.y, 3.7 + 0.12 * Math.sin(clock * 7 + m.slot)); if (lv.door) hole(lv.door.x, lv.door.y, 3); else if (lv.gate) hole(lv.gate.x, lv.gate.y, 1.8); if (lv.gem && !lv.gem.out) hole(lv.gem.x, lv.gem.y, 2.4); for (const o of loot) hole(o.x, o.y, 0.8, 0.85); for (const o of things) hole(o.x, o.y, o.kind === "key" ? 1.4 : 0.8, 0.8); if (ev && ev.bird) hole(ev.bird.x, ev.bird.y, 1.8); if (lv.boss) hole(lv.boss.x, lv.boss.y, 3); for (const o of lv.guns) if (o.on) hole(o.x, o.y, 2);
  g.drawImage(night, 0, 0, W, H); for (const f of foes) if (f.out <= 0 && f.kind !== "boulder" && !(f.wait > 0)) for (const s of [0]) { const p = spot(f.x + s, f.y + 0.2, 1.05); if (!p) continue; const hot = f.prey && dist(f, f.prey) < 5; g.strokeStyle = hot ? "#ff5c5c" : "#ffe066"; g.lineWidth = p.k * 0.09; g.lineCap = "round"; g.beginPath(); g.arc(p.x, p.y - p.k * 0.12, p.k * 0.24, 0.35, Math.PI - 0.35); g.stroke(); }
}
function introText(t, u) {
  const sh = t < LONG ? soft(t * 4) * soft((LONG - t) * 5) : t < CLOSE && star() ? soft((t - LONG) * 5) * soft((CLOSE - t) * 5) : 0, y = H * 0.78, q = star(); if (sh > 0) {
    g.globalAlpha = sh; const G1 = g.createLinearGradient(0, H * 0.56, 0, H); G1.addColorStop(0, "rgba(20,8,2,0)"); G1.addColorStop(1, "rgba(20,8,2,.82)"); g.fillStyle = G1; g.fillRect(0, H * 0.56, W, H * 0.44);
    if (t < LONG || !q) { word("المرحلة " + stageNo, W / 2, y - 56 * u, 40 * u, "#ffc23d"); word(WD.name, W / 2, y + 8 * u, 84 * u, "#fff", { max: W * 0.9 }); word(WD.twist, W / 2, y + 78 * u, 36 * u, "#ffe1bf", { max: W * 0.9 }); }
    else if (q.who) { word(q.who === "king" ? "المعركة الأخيرة" : "وحش جديد", W / 2, y - 50 * u, 38 * u, "#ff8787"); word(FOES[q.who][0], W / 2, y + 10 * u, 80 * u, "#fff"); word(FOES[q.who][1], W / 2, y + 78 * u, 36 * u, "#ffe1bf", { max: W * 0.92 }); } else { const [a, b] = TODO[lv.kind](); word(a, W / 2, y, 64 * u, "#fff", { max: W * 0.92 }); word(b, W / 2, y + 66 * u, 36 * u, "#ffe1bf", { max: W * 0.92 }); } g.globalAlpha = 1; return;
  }
  const from = star() ? CLOSE : LONG, a = soft((t - from) * 4) * soft((lv.long - t) * 6); if (a <= 0) return; const [one, two] = TODO[lv.kind](), w = Math.min(W * 0.8, 860 * u), h = 190 * u, x = W / 2 - w / 2, Y = H * 0.3; g.globalAlpha = a; slab(x, Y + 8 * u, w, h, 40 * u, "rgba(20,8,2,.5)"); slab(x, Y, w, h, 40 * u, "#fff4e4"); g.strokeStyle = "#ff7a1a"; g.lineWidth = 9 * u; g.beginPath(); g.roundRect(x + 5 * u, Y + 5 * u, w - 10 * u, h - 10 * u, 36 * u); g.stroke();
  slab(x + w - 176 * u, Y + 26 * u, 140 * u, 138 * u, 30 * u, "#ffe1bf"); const art = { loot: WD.loot, keys: "key", gem: "jewel", king: "gun" }[lv.kind]; ART(art, x + w - 106 * u, Y + 95 * u, 46 * u * (1 + 0.06 * Math.sin(clock * 6))); word(one, x + w - 200 * u, Y + 72 * u, 50 * u, "#2b1206", { align: "right", edge: 0, max: w - 240 * u }); word(two, x + w - 200 * u, Y + 130 * u, 32 * u, "#a5481a", { align: "right", edge: 0, max: w - 240 * u });
  const n = Math.ceil(lv.intro); if (n < 4 && n > 0) word(n, W / 2, H * 0.68, 150 * u * (1 + 0.5 * Math.max(0, lv.intro - n + 0.3)), "#ffc23d"); g.globalAlpha = 1;
}
function hud() {
  const u = Math.min(W / 1280, H / 720) * 1.0, l = team(); if (WORLD_DARK()) lightsOut();
  if (l.length > 1) for (const m of l) if (alive(m)) { const p = spot(m.x, m.y, 2.35 * m.size + (m.air ? 2 : 0) + (m.key || (lv.gem && lv.gem.by === m) ? 0.95 : 0)); if (p && !(m.sayT > 0)) word(m.name, p.x, p.y, 23 * u, m.color, { edge: 6 * u }); }
  pointers(u); for (const f of foes) if (f.out <= 0) bubble(f, 1.9 * (f.kind === "ogre" ? 1.4 : 1), u); if (lv.boss) bubble(lv.boss, 4.1, u * 1.2); for (const m of l) if (!m.gone || m.sayT > 0) bubble(m, 2.4 * m.size + (m.key || (lv.gem && lv.gem.by === m) ? 1 : 0), u);
  for (const p of pops) { const q = spot(p.x, p.y, 1.6 + p.t * 1.7); if (!q) continue; g.globalAlpha = Math.min(1, (1.1 - p.t) * 3); word(p.text, q.x, q.y, (p.big ? 48 : 34) * u * (1 + Math.max(0, 0.2 - p.t) * 2), p.color); } g.globalAlpha = 1;
  if (flash > 0) { g.fillStyle = "rgba(255,240,210," + Math.min(0.8, flash).toFixed(2) + ")"; g.fillRect(0, 0, W, H); } chips(u); if (lv.boss) { if (!(lv.boss.dead > 1.5)) king(u); return; }
  // how angry the monsters are by now, or how long the surprise lasts
  const w = Math.min(330 * u, W * 0.26), x = W / 2 - w / 2, y = H - 26 * u, b = ev && freeze <= 0 && ev.dur > 2 ? [1 - ev.t / ev.dur, "#ffc23d", EVENTS[ev.id][0]] : [lv.heat, "hsl(" + (45 - lv.heat * 45) + ",95%,55%)", "غضب الوحوش"]; slab(x - 5 * u, y - 5 * u, w + 10 * u, 24 * u, 12 * u, DARK); slab(x, y, Math.max(14 * u, w * clamp(b[0], 0, 1)), 14 * u, 7 * u, b[1]); word(b[2], W / 2, y - 20 * u, 22 * u, "#fff", { edge: 6 * u });
}
const WORLD_DARK = () => WD.id === "haunted";
function king(u) { const b = lv.boss, n = b.max, w = 46 * u, x = W / 2 - n * (w + 8 * u) / 2, y = H - 50 * u; slab(x - 14 * u, y - 24 * u, n * (w + 8 * u) + 20 * u, 58 * u, 29 * u, DARK); word("ملك الغيلان", W / 2, y - 40 * u, 25 * u, "#fff", { edge: 6 * u }); for (let i = 0; i < n; i++) { g.globalAlpha = i < b.hp ? 1 : 0.22; ART("heart", x + i * (w + 8 * u) + w / 2, y + 6 * u, 19 * u * (i === b.hp - 1 && b.hurt > 0 ? 1.4 : 1)); } g.globalAlpha = 1; }
function bar() {
  document.body.classList.toggle("end", K.phase === "won"); document.body.classList.toggle("intro", K.phase === "play" && lv && lv.intro > 0); if (K.phase !== "play" || !lv) return; const e = $("topBar"), k = lv.kind, q = lv.door ? 1 : clamp(lv.got / lv.goal, 0, 1);
  $("bigLine").textContent = lv.door ? (lv.close > 0 ? "يقفل بعد " + Math.ceil(lv.close) : "اهربوا!") : k === "loot" ? Math.min(lv.got, lv.goal) + " من " + lv.goal : k === "keys" ? "مفاتيح " + lv.got + " من " + lv.goal : k === "gem" ? "باقي " + Math.ceil(lv.goal - lv.got) : lv.boss.dead ? "هزمتوه!" : "ضربات " + lv.got + " من " + lv.goal;
  $("modeLine").textContent = "المرحلة " + stageNo + " · " + WD.name; e.style.setProperty("--q", Math.round(q * 100) + "%");
}

// ------------------------------------------------------------------ every picture
function picture(dt) {
  const ph = K.phase; joy = Math.max(0, joy - dt); flash = Math.max(0, flash - dt * 2); g.setTransform(HD, 0, 0, HD, 0, 0); g.clearRect(0, 0, W, H); if (ph === "setup") return;
  if (ph === "won" || ph === "over") { if (!final) return; party(dt); world.look(lastCam(clock - wonAt)); world.draw(dt, clock, final.won ? 1 : 0.2); return; } if (!M || !lv) return;
  world.quiet(); world.begin(); people(dt); monsters(dt); lying(dt); world.end(); world.sweep(); const t = lv.long - lv.intro, from = star() ? CLOSE : LONG, first = lv.intro > 0 && t < from; world.look(first ? opening(t) : playCam(dt, lv.intro > 0)); world.draw(dt, clock, joy > 0 ? 1 : 0.2);
  if (lv.intro > 0) { const now = first ? (t < LONG || !star() ? "a" : "b") : "c"; if (cut && cut !== now) flash = 0.5; cut = now; introText(t, Math.min(W / 1280, H / 720)); if (flash > 0) { g.fillStyle = "rgba(255,244,228," + (flash * 1.6).toFixed(2) + ")"; g.fillRect(0, 0, W, H); } } else hud();
}
let prev = 0, acc = 0; const resize = () => { W = innerWidth; H = innerHeight; HD = Math.min(devicePixelRatio || 1, 1.5); const h = $("hud"); h.width = W * HD; h.height = H * HD; g = h.getContext("2d"); if (world) world.size(W, H, pace.ratio); };
function loop(now) {
  requestAnimationFrame(loop); const real = Math.min(0.1, (now - prev) / 1000 || 0); prev = now; K.tick(); if (K.paused) { picture(0); return; } clock += real; if (M || final) { acc += real; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } } picture(real); bar(); if (K.phase === "play") pace.step(real);
}
window.__munch = { K, get world() { return world; }, get M() { return M; }, get foes() { return foes; }, get things() { return things; }, get loot() { return loot; }, get ev() { return ev; }, get lv() { return lv; }, get sp() { return sp; }, get stageNo() { return stageNo; }, set stageNo(v) { stageNo = v; }, get WD() { return WD; }, set freeze(v) { freeze = v; }, team, fireEvent, act, dash, step, picture, put, EVENTS, nextStage, openDoor, walkTo, dist, caught, finish, pace, get cam() { return cam; }, set still(v) { world.look = v; },
  sim(s) { for (let i = 0; i < s * 60 && K.phase === "play"; i++) step(1 / 60); }, get state() { return { phase: K.phase, stage: stageNo, world: WD.id, kind: lv && lv.kind, slow: pace.slow, q: pace.ratio, ease: pace.ease, info: world && world.renderer.info.render }; } };      // for testing
(async () => {
  resize(); let THREE = null; for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { THREE = await import(u); break; } catch (_) {} }
  if (!THREE) { $("setupMsg").textContent = "ما قدرنا نحمّل الرسوم ثلاثية الأبعاد، تأكدوا من الإنترنت وحدّثوا الصفحة"; return; } try { await Promise.race([document.fonts.load("40px Lalezar", "كل ؟ 123"), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  try { world = createWorld(THREE, $("gl")); } catch (e) { console.error(e); $("setupMsg").textContent = "المتصفح هذا ما يدعم الرسوم ثلاثية الأبعاد، جرّبوا كروم"; return; }
  resize(); addEventListener("resize", resize); $("setupMsg").textContent = ""; $("go").disabled = false; requestAnimationFrame(loop);
})();
