// What is seen of the cutting game: the camera, the aiming line, the laser, the signs. The rules are in sliceplay.js, the 3D world in slice3d.js.
import { createKitchen, S, Z0, HALF } from "./slice3d.js?v=1798248427";
import { pacer } from "./toon3d.js?v=1798248427";
const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], hex = c => parseInt(c.slice(1), 16);
let R = null, W = 1, H = 1, U = 1, HD = 1, ctx = null, push = 0, night = 0; const pace = pacer({ full: Math.min(devicePixelRatio || 1, 1.5), set: q => R.size(W, H, q), easy: n => R.easy(n) }), shade = document.createElement("canvas");

// ------------------------------------------------------------------ where things are
const FOV = 34, TV = Math.tan(FOV * Math.PI / 360), tall = () => Math.max(7.5, (vs ? 12.7 : 9.6) * H / W);      // how many metres the picture is high where the food hangs
const xOf = b => vs ? (boards.indexOf(b) ? -1 : 1) * tall() * W / H / 4 : 0;                                          // the first player is on the right, like the writing
const world = (b, x, y) => { const [u, v] = onBoard(b, x, y); return [xOf(b) + u * S, -HALF, Z0 - v * S]; }, onScreen = (b, x, y) => R.project(...world(b, x, y)) || { x: -99, y: -99, k: 1 }, still = (b, x, y) => R.project(xOf(b) + x * S, -HALF, Z0 - y * S) || { x: -99, y: -99, k: 1 };

// ------------------------------------------------------------------ the camera
let shot = null, from = null, cutT = 0, cutD = 1, first = true;
const goTo = (name, secs) => { if (shot && shot.name === name) return; from = shot ? shot.now : null; shot = { name, t: 0, now: from }; cutT = 0; cutD = from ? secs : 0; };
function director(dt) {
  if (K.phase === "setup" || K.phase === "over") goTo("menu", 1); else if (K.phase === "countdown") goTo(first ? "open" : "next", first ? .01 : 1); else if (K.phase === "play") goTo("play", .4); else goTo("end", .9);
  shot.t += dt; cutT += dt; const t = shot.t, V = tall(), D = V / TV / 2, z = Z0 - .06 * V, F = { pos: [0, -D, z + .25], at: [0, 0, z], fov: FOV }; let c;
  const hot = boards.find(b => b.close && b.state === "play"); push += ((hot && !vs ? 1 : 0) - push) * (1 - Math.exp(-dt * 7));
  if (shot.name === "menu") { const a = Math.sin(clock * .15) * .5; c = { pos: [Math.sin(a) * 14, -Math.cos(a) * 14, 4.2 + Math.sin(clock * .2) * .6], at: [0, 0, 3.6], fov: 38 }; }
  else if (shot.name === "open") { const u = soft((t - .5) / 2.6), x = boards.length > 1 ? 0 : 0; c = { pos: mixv([x - 3.2, -5.4, 1.5], F.pos, u), at: mixv([x, -.6, 1.5], F.at, soft((t - .3) / 2)), fov: lerp(vs ? 66 : 46, F.fov, u) }; }
  else if (shot.name === "end") { const x = star ? xOf(star) : 0, a = Math.sin(t * .8) * .3 - .15, r = star ? 5.6 : D; c = star ? { pos: [x + Math.sin(a) * r, -.9 - Math.cos(a) * r, 2.3], at: [x, -.9, 1.72], fov: 40 } : F; }
  else c = { pos: [Math.sin(clock * .35) * .5, F.pos[1], F.pos[2] + Math.sin(clock * .27) * .2], at: F.at, fov: F.fov * (1 - push * .05) };
  let now = c; if (cutT < cutD && from) { const k = soft(cutT / cutD); now = { pos: mixv(from.pos, c.pos, k), at: mixv(from.at, c.at, k), fov: lerp(from.fov, c.fov, k) }; }
  shot.now = now; if (quake > 0) { const q = quake * .07; now = { pos: add(now.pos, [Math.sin(clock * 61) * q, 0, Math.cos(clock * 53) * q]), at: add(now.at, [Math.sin(clock * 47) * q, 0, Math.cos(clock * 59) * q]), fov: now.fov, roll: Math.sin(clock * 43) * quake * .006 }; } R.look(now);
}

// ------------------------------------------------------------------ what the rules ask for
window.VIEW = {
  get R() { return S * H / tall(); }, place(i) { R.place(i); }, round(f) { first = f; if (f) shot = null; },
  cut(b, l, part) { const n = part > .12 ? 26 : 14; for (let i = 0; i < n; i++) { const [x, y, z] = world(b, ...at(l, lerp(l.t0, l.t1, (i + .5) / n))); R.smash(x, y - .15, z, part > .12 ? 3 : 2, b.food.juice, 3.4, .55, -1); if (i % 3 === 0) R.burst(x, y - .2, z, 3, hex(l.p.color), 2.2, { size: .4, life: .4 }); } },
  spark(b, c) { const [x, y, z] = world(b, c[0], c[1]); R.burst(x, y - .1, z, 3, 0xffffff, 3, { size: .3, life: .32 }); R.burst(x, y - .1, z, 2, 0xffc23d, 4, { size: .24, life: .4 }); },
  hurt(b, f) { const [x, y, z] = world(b, f.x, f.y); R.burst(x, y - .3, z, 60, 0xff4d4d, 6, { size: .4 }); R.burst(x, y - .3, z, 26, 0xffd43b, 5, { size: .4 }); }, split(b, f) { const [x, y, z] = world(b, f.x, f.y); R.burst(x, y - .3, z, 60, 0xff8a5c, 6, { size: .45 }); },
  gift(b, u) { const [x, y, z] = world(b, u.x, u.y); R.burst(x, y - .3, z, 44, { ice: 0x9fe4ff, bolt: 0xffc23d, heart: 0xff5a7a, fire: 0xff7a2a }[u.k], 5, { size: .4 }); }, star(b, s) { const [x, y, z] = world(b, s.x, s.y); R.burst(x, y - .3, z, 40, 0xffd43b, 5, { size: .4, up: 1 }); },
  eaten(b) { const m = R.rigs[boards.indexOf(b)].mon; if (!m) return; const v = m.mouth(); R.smash(v.x, -v.z - .3, v.y + .1, 12, b.food.juice, 3.6, .6, -1); },
  won(b) { const x = xOf(b); R.confetti(4, x, 0); for (let i = 0; i < 4; i++) setTimeout(() => R.burst(x + rnd(-3, 3), .6, rnd(3, 5.4), 60, pick([0xffd23b, 0xff4f6d, 0x3aa0ff, 0x8dffcf]), 7, { size: .34, life: 1 }), 200 + i * 380); },
};

// ------------------------------------------------------------------ over the picture
const FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", TEXT = "Tajawal, 'Segoe UI', sans-serif", ARABIC = /[\u0600-\u06FF]/, INK = "#2b1206";
function word(t, x, y, s, col, o = {}) { ctx.font = (o.bold || "") + " " + s + "px " + (o.font || FONT); if (o.max) { const w = ctx.measureText(t).width; if (w > o.max) { s *= o.max / w; ctx.font = (o.bold || "") + " " + s + "px " + (o.font || FONT); } } ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = ARABIC.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { ctx.lineJoin = "round"; ctx.lineWidth = o.edge || s * .22; ctx.strokeStyle = o.ink || "rgba(28,13,5,.9)"; ctx.strokeText(t, x, y); } ctx.fillStyle = col; ctx.fillText(t, x, y); return ctx.measureText(t).width; }
const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }, line = (a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }, dot = (p, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); }, hoop = (p, r, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); };
const path = (b, poly) => { ctx.beginPath(); poly.forEach((v, i) => { const p = onScreen(b, v[0], v[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); };
function heart(x, y, s, c, edge) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + s * .9); ctx.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .9, y - s * 1.15, x, y - s * .45); ctx.bezierCurveTo(x + s * .9, y - s * 1.15, x + s * 1.5, y - s * .1, x, y + s * .9); if (edge) { ctx.strokeStyle = INK; ctx.lineWidth = s * .42; ctx.lineJoin = "round"; ctx.stroke(); } ctx.fill(); }

function aiming(b, p) {                                  // the line, what would drop with it, and the pointer
  const u = U, c = p.plan; ctx.lineCap = "round"; if (p.hold && c) {
    const { gone, part } = split(b, c), bad = risky(b, c), col = bad ? "#ff3b4e" : p.color, a = onScreen(b, ...at(c, c.t0)), z = onScreen(b, ...at(c, c.t1));
    if (night < .5) for (const q of gone) { path(b, q); ctx.fillStyle = col + "66"; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3 * u; ctx.stroke(); }
    ctx.setLineDash([15 * u, 13 * u]); ctx.lineDashOffset = -clock * 70 * u; line(a, z, "rgba(28,13,5,.9)", 10 * u); line(a, z, bad ? "#ff3b4e" : "#fff", 5.5 * u); ctx.setLineDash([]); dot(a, 12 * u, INK); dot(a, 8 * u, col); dot(z, 9 * u, INK); dot(z, 5.5 * u, col);
    if (part > .004) { const g = gone.reduce((m, q) => areaOf(q) > areaOf(m) ? q : m), m = onScreen(b, ...centroid(g)); word("+" + Math.max(1, Math.round(part / (1 - b.goal) * 100)) + "%", m.x, m.y, 34 * u, "#fff"); } else word("ما تطيح قطعة", (a.x + z.x) / 2, (a.y + z.y) / 2 - 24 * u, 21 * u, "#ffe0b0"); if (bad) word("انتبه!", z.x, z.y - 28 * u, 24 * u, "#ff8a94");
  }
  if (p.hold) { const h = onScreen(b, p.hold.x, p.hold.y); line(h, still(b, p.dx, p.dy), "rgba(255,255,255,.7)", 2.5 * u); dot(h, 8 * u, p.color); }
  const q = still(b, p.dx, p.dy), s = (p.hold ? 17 : 23) * u, turn = clock * (p.hold ? 5 : 1); ctx.globalAlpha = p.cool > gt ? .4 : 1; hoop(q, s, INK, 9 * u); hoop(q, s, p.fast > 0 ? "#ffc23d" : p.color, 5.5 * u); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + turn, x = Math.cos(a), y = Math.sin(a); line({ x: q.x + x * (s - 6 * u), y: q.y + y * (s - 6 * u) }, { x: q.x + x * (s + 9 * u), y: q.y + y * (s + 9 * u) }, "#fff", 3.5 * u); } dot(q, 4.5 * u, "#fff"); if (b.team.length > 1) word(p.name, q.x, q.y + s + 24 * u, 21 * u, p.color); ctx.globalAlpha = 1;
}
function laser(b, l) {
  const a = onScreen(b, ...at(l, l.t0)), c = onScreen(b, ...at(l, l.t)), z = onScreen(b, ...at(l, l.t1)), u = U; ctx.lineCap = "round"; ctx.setLineDash([4 * u, 12 * u]); line(c, z, "rgba(255,255,255,.7)", 3 * u); ctx.setLineDash([]);
  ctx.globalCompositeOperation = "lighter"; line(a, c, l.p.color + "44", 34 * u); line(a, c, l.p.color + "88", 18 * u); ctx.globalCompositeOperation = "source-over"; line(a, c, l.p.color, 10 * u); line(a, c, "#fff", 4.5 * u); dot(c, (11 + Math.sin(clock * 60) * 3) * u, "#fff");
}
function darkness() {                                    // the lights are out: every pointer is a torch, and eyes shine
  const w = shade.width = Math.ceil(W / 3), h = shade.height = Math.ceil(H / 3), g = shade.getContext("2d"), hole = (p, r, k = 1) => { const q = g.createRadialGradient(p.x / 3, p.y / 3, 0, p.x / 3, p.y / 3, r / 3); q.addColorStop(0, "rgba(0,0,0," + k + ")"); q.addColorStop(.62, "rgba(0,0,0," + k * .92 + ")"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  g.fillStyle = "rgba(8,5,28," + night * (K.opts.level === "easy" ? .8 : .9) + ")"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-out"; const r = VIEW.R; for (const b of boards) { for (const p of b.team) hole(still(b, p.dx, p.dy), r * .62); for (const l of b.lasers) for (let t = l.t0; t < l.t; t += .2) hole(onScreen(b, ...at(l, t)), r * .3, .6); if (b.falls.length || b.chew > 0) hole(R.project(xOf(b), -1, 1.2) || { x: 0, y: 0 }, r * .7, .8); for (const f of b.foes) if (f.laugh > 0) hole(onScreen(b, f.x, f.y), r * .3); }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(shade, 0, 0, W, H); for (const b of boards) for (const f of b.foes) { const p = onScreen(b, f.x, f.y), k = f.r * r * .3; for (const s of [-1, 1]) { ctx.globalAlpha = night * .5; dot({ x: p.x + s * k * 1.25, y: p.y - k * .6 }, k * 1.2, "rgba(255,220,90,.35)"); ctx.globalAlpha = night; dot({ x: p.x + s * k * 1.25, y: p.y - k * .6 }, k * .5, "#ffe66a"); } } ctx.globalAlpha = 1;
}
function gauge(b, x) {                                   // the monster's belly: when the glass is full, the shape is done
  const u = U, w = 38 * u, y0 = 176 * u, y1 = H - 118 * u, h = y1 - y0, v = clamp(b.shown, 0, 1), done = v > .995; box(x - w / 2 - 7 * u, y0 - 7 * u, w + 14 * u, h + 14 * u, w * .7, INK); box(x - w / 2, y0, w, h, w * .5, "#5a3a28"); ctx.save(); ctx.beginPath(); ctx.roundRect(x - w / 2, y0, w, h, w * .5); ctx.clip();
  const g = ctx.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, "#ff7a1a"); g.addColorStop(.6, "#ffc23d"); g.addColorStop(1, "#59e07a"); ctx.fillStyle = g; const top = y1 - v * h; ctx.beginPath(); ctx.moveTo(x - w, y1); for (let i = 0; i <= 8; i++) ctx.lineTo(x - w / 2 + i / 8 * w, top + Math.sin(clock * 5 + i * .9) * 3 * u * (v < .99 ? 1 : 0)); ctx.lineTo(x + w, y1); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(x - w * .32, y0, w * .16, h); ctx.restore();
  for (const k of [.25, .5, .75]) line({ x: x - w / 2 + 3 * u, y: y1 - k * h }, { x: x - w * .12, y: y1 - k * h }, "rgba(255,255,255,.55)", 3 * u); word(done ? "شبعان!" : "الشبع", x, y0 - 28 * u, 24 * u, done ? "#8dff9e" : "#fff4e4", { max: 84 * u }); const Y = clamp(top, y0 + 14 * u, y1 - 14 * u); word(Math.round(v * 100) + "%", x, Y, 26 * u * (done ? 1.1 : 1), "#fff");
}
function plates(b, i) {
  const u = U, last = b.hearts === 1 ? 1 + Math.sin(clock * 10) * .14 : 1; if (vs) {
    const p = b.team[0], x = W / 2 + xOf(b) / tall() * H, w = Math.min(330 * u, W * .29), y = 12 * u, h = 58 * u, off = !K.online(p); ctx.globalAlpha = off ? .6 : 1; box(x - w / 2, y + 4 * u, w, h, 18 * u, "rgba(20,8,2,.45)"); box(x - w / 2, y, w, h, 18 * u, "#fff4e4"); box(x - w / 2, y, w, 9 * u, [18 * u, 18 * u, 0, 0], p.color); word(off ? p.name + " · غير متصل" : p.name, x + w / 2 - 16 * u, y + 35 * u, 27 * u, INK, { edge: 0, align: "right", max: w * .42 });
    for (let k = 0; k < 3; k++) heart(x - w / 2 + (24 + k * 33) * u, y + 34 * u, 12 * u * (k === 0 ? last : 1), k < b.hearts ? "#ff3d62" : "#e4cdb2"); for (let k = 0; k < 2; k++) { const q = { x: x - w / 2 + (132 + k * 24) * u, y: y + 34 * u }; dot(q, 9 * u, INK); dot(q, 6 * u, k < p.wins ? "#ffc23d" : "#fff4e4"); } ctx.globalAlpha = 1; return;
  }
  const w = 210 * u, x = Math.min(W - w - 18 * u, (R.project(1.26 * S + .5, 0, Z0) || { x: 0 }).x + 14 * u); let y = 150 * u; for (let k = 0; k < 3; k++) heart(x + w - (30 + k * 58) * u, y, 23 * u * (k === 0 ? last : 1), k < b.hearts ? "#ff3d62" : "rgba(43,18,6,.55)", 1); y += 44 * u;
  for (const p of b.team) { const off = !K.online(p); ctx.globalAlpha = off ? .6 : 1; box(x, y + 4 * u, w, 74 * u, 18 * u, "rgba(20,8,2,.45)"); box(x, y, w, 74 * u, 18 * u, "#fff4e4"); box(x, y, w, 9 * u, [18 * u, 18 * u, 0, 0], p.color); word(p.name, x + w - 15 * u, y + 32 * u, 26 * u, INK, { edge: 0, align: "right", max: w * .55 }); word(String(p.score), x + 15 * u, y + 44 * u, 38 * u, "#d8430c", { edge: 0, align: "left" }); word(off ? "غير متصل" : p.fast > 0 ? "ليزر سريع ×" + p.fast : p.combo > 1 ? "سلسلة " + p.combo : p.cuts === 1 ? "قصّة وحدة" : p.cuts ? many(p.cuts, "قصّة", "قصّتين", "قصّات") : "", x + w - 15 * u, y + 57 * u, 16 * u, p.fast > 0 || p.combo > 1 ? "#d8430c" : "#7a5a48", { edge: 0, align: "right", font: TEXT, bold: "800" }); ctx.globalAlpha = 1; y += 92 * u; }
}
function bubble(b) {                                     // what the monster asks for
  const w0 = b.wish; if (!w0 || K.phase !== "play") return; const u = U, m = R.project(xOf(b), -1, 1.7); if (!m) return; const [t, s] = WISHES[w0.k], w = 246 * u, h = 82 * u, k = soft(w0.t * 5), x = Math.min(W - w - 12 * u, m.x + 92 * u), y = Math.min(H - h - 14 * u, m.y - 10 * u); ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(k, k); ctx.translate(-x, -y - h / 2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x - 26 * u, y + h * .62); ctx.lineTo(x + 14 * u, y + h * .2); ctx.lineTo(x + 14 * u, y + h * .72); ctx.fill(); box(x - 5 * u, y - 5 * u, w + 10 * u, h + 10 * u, 24 * u, INK); ctx.fillStyle = "#fff4e4"; ctx.beginPath(); ctx.moveTo(x - 15 * u, y + h * .58); ctx.lineTo(x + 14 * u, y + h * .3); ctx.lineTo(x + 14 * u, y + h * .66); ctx.fill(); box(x, y, w, h, 20 * u, "#fff4e4");
  word(t, x + w / 2, y + 27 * u, 29 * u, "#d8430c", { edge: 0, max: w * .92 }); word(s, x + w / 2, y + 53 * u, 17 * u, INK, { edge: 0, font: TEXT, bold: "800", max: w * .92 }); box(x + 16 * u, y + h - 13 * u, w - 32 * u, 6 * u, 3 * u, "#ecd3b4"); box(x + 16 * u, y + h - 13 * u, (w - 32 * u) * clamp(1 - w0.t / WISH_SECS, 0, 1), 6 * u, 3 * u, "#ff7a1a"); ctx.restore();
}
function hud(dt) {
  ctx.setTransform(HD, 0, 0, HD, 0, 0); ctx.clearRect(0, 0, W, H); const on = K.phase === "play" || (K.phase === "countdown" && shot.t > (first ? 2.9 : .9)); night += ((twist === "dark" && (K.phase === "play" || (on && countdownEnd - clock < 1.6)) ? 1 : 0) - night) * (1 - Math.exp(-dt * 3));
  if (K.phase === "setup" || K.phase === "over") return;
  if (on || K.phase === "roundover") {
    if (night < .5 && on) for (const b of boards) for (const q of b.pieces) { path(b, q); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2 * U; ctx.stroke(); }
    if (night > .02) darkness(); ctx.lineCap = "round"; for (const b of boards) { for (const q of b.burns) { ctx.globalAlpha = 1 - q.t / .6; line(onScreen(b, ...q.a), onScreen(b, ...q.b), "#ffe9b0", (10 - q.t * 12) * U); ctx.globalAlpha = 1; } for (const l of b.lasers) laser(b, l); if (on) for (const p of b.team) if (K.online(p)) aiming(b, p); }
  }
  if (on) boards.forEach((b, i) => { gauge(b, vs ? (i ? 46 * U : W - 46 * U) : (R.project(-1.26 * S - .5, 0, Z0) || { x: 90 }).x - 34 * U); plates(b, i); bubble(b); });
  for (const f of floats) { const p = onScreen(f.b, f.x, f.y); ctx.globalAlpha = clamp(2.6 - f.t * 2, 0, 1); if (K.phase === "play") word(f.text, clamp(p.x, 120 * U, W - 120 * U), p.y - f.t * 70 * U, 34 * U * f.size * Math.min(1, .5 + f.t * 4), f.color); } ctx.globalAlpha = 1;
  boards.forEach((b, i) => { if (b.flash > 0) { ctx.globalAlpha = b.flash * .38; ctx.fillStyle = "#ff1f3d"; ctx.fillRect(vs && !i ? W / 2 : 0, 0, vs ? W / 2 : W, H); ctx.globalAlpha = 1; } });
}
function bar() {
  const s = Math.ceil(Math.max(0, VS_TIME - roundT)); $("modeLine").textContent = vs ? "الجولة " + round : (twist ? TWISTS[twist][0].replace("!", "") : boards[0].food.name); $("bigLine").textContent = vs ? s : "الشكل " + round + " من " + SHAPES_N; $("bigLine").className = vs && K.phase === "play" && s < 11 ? "low" : ""; document.body.classList.toggle("end", K.phase === "roundover");
}

// the mouse is a fine cutter too
function mouse(e) {
  const p = mouseMan(), b = p && boardOf(p); if (!b || !shot || !shot.now) return null; const o = shot.now.pos, d = R.ray(e.clientX, e.clientY), t = (-HALF - o[1]) / d[1]; p.x = clamp((o[0] + d[0] * t - xOf(b)) / S, -RX(), RX()); p.y = clamp((Z0 - o[2] - d[2] * t) / S, -RY, RY); return p;
}
$("gl").addEventListener("pointermove", mouse); $("gl").addEventListener("pointerdown", e => { const p = mouse(e); if (p) down(p); }); addEventListener("pointerup", () => { const p = mouseMan(); if (p && p.hold) up(p); });

// ------------------------------------------------------------------ every frame
let prev = 0;
function resize() { W = innerWidth; H = innerHeight; U = Math.min(W / 1280, H / 720); HD = Math.min(devicePixelRatio || 1, 1.5); const h = $("hud"); h.width = W * HD; h.height = H * HD; ctx = h.getContext("2d"); if (R) R.size(W, H, pace.ratio); }
function picture(dt) {
  director(dt); R.rigs.forEach((r, i) => { const b = boards[i]; if (!b) { r.hide(); return; } const p = b.team[0]; r.set(b, xOf(b), vs ? hex(p.color) : 0x8a5bff, dt, clock, p && K.phase === "play" ? [clamp(p.dx / 1.3, -1, 1), clamp(-p.dy / 1.1, -1, 1)] : null); });
  R.draw(dt, clock, K.phase === "roundover" && star && star.joy > 0 ? 1 : boards.some(b => b.joy > 0) ? .7 : .12); hud(dt);
}
function loop(now) { requestAnimationFrame(loop); const real = Math.min(.1, (now - prev) / 1000 || 0); prev = now; K.tick(); if (K.paused) { picture(0); return; } for (let left = real; left > 0; left -= .034) tick(Math.min(left, .034)); bar(); picture(real); pace.step(real); }
window.__slice = { K, get R() { return R; }, get boards() { return boards; }, get twist() { return twist; }, get round() { return round; }, get vs() { return vs; }, down, up, plan, split, risky, boardOf, onSlab, onBoard, tick, picture, bar, skip() { countdownEnd = clock; }, next() { overAt = -99; }, set twists(l) { twistPlan = l; }, get state() { return { phase: K.phase, round, twist, roundT, slow: pace.slow, qual: pace.ratio, ease: pace.ease, rest: pace.rest }; } };      // for testing
(async () => {
  let THREE = null; for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { THREE = await import(u); break; } catch (_) {} }
  if (!THREE) { $("setupMsg").textContent = "ما قدرنا نحمّل الرسوم ثلاثية الأبعاد، تأكدوا من الإنترنت وحدّثوا الصفحة"; return; } try { await Promise.race([Promise.all([document.fonts.load("40px Lalezar", "قص 123"), document.fonts.load("800 30px Tajawal", "قص 123")]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  try { R = createKitchen(THREE, $("gl")); } catch (e) { console.error(e); $("setupMsg").textContent = "المتصفح هذا ما يدعم الرسوم ثلاثية الأبعاد، جرّبوا كروم"; return; }
  resize(); addEventListener("resize", resize); R.place(0); idle(); $("go").disabled = false; requestAnimationFrame(loop);
})();
