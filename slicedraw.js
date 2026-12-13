// Drawing for the cutting game (slice.html). Works on the boards that page keeps; b.R is how many pixels one unit is.
"use strict";
const cv = $("c"), g = cv.getContext("2d");
let W = 0, H = 0, DPR = 1, mat = null;
const parts = [], floats = [];
const at = (l, t) => [l.L.A[0] + l.L.d[0] * t, l.L.A[1] + l.L.d[1] * t];
const spark = (b, x, y, color, pow = 1) => { const a = rnd(0, TAU), s = rnd(.3, 1.5) * pow; parts.push({ b, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .6, t: 0, life: rnd(.4, .9), color, r: rnd(2, 6) }); };
const juice = (b, l, n) => { for (let i = 0; i < n; i++) { const c = at(l, rnd(l.t0, l.t1)); spark(b, c[0], c[1], pick(b.food.juice), .8); } };
const floatAt = (b, c, text, color, size = 1) => floats.push({ b, x: c[0], y: c[1], text, color, size, t: 0 });

function paintMat() {                                    // the cutting mat under everything
  DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR;
  mat = document.createElement("canvas"); mat.width = W * DPR; mat.height = H * DPR;
  const m = mat.getContext("2d"); m.scale(DPR, DPR);
  const q = m.createRadialGradient(W / 2, H * .5, 50, W / 2, H * .5, W * .7); q.addColorStop(0, "#16837a"); q.addColorStop(1, "#07403f"); m.fillStyle = q; m.fillRect(0, 0, W, H);
  const s = H / 22, line = (x0, y0, x1, y1, c, w) => { m.strokeStyle = c; m.lineWidth = w; m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke(); };
  const tint = i => i % 5 ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.14)";
  for (let i = 0; i * s < W; i++) line(i * s, 0, i * s, H, tint(i), 1);
  for (let i = 0; i * s < H; i++) line(0, i * s, W, i * s, tint(i), 1);
  for (const a of [.25, .5, .9]) line(0, H, W, H - Math.tan(a) * W, "rgba(255,194,61,.28)", 2);
}
const trace = (p, k, ox = 0, oy = 0) => { g.beginPath(); for (let i = 0; i < p.length; i++) i ? g.lineTo(p[i][0] * k + ox, p[i][1] * k + oy) : g.moveTo(p[0][0] * k + ox, p[0][1] * k + oy); g.closePath(); };
const ring = (x, y, r, fill, stroke, w) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
const line = (a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
const font = px => Math.round(px) + "px Lalezar, 'Segoe UI', Tahoma, sans-serif";
function label(text, x, y, px, color) { g.font = font(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "#2b1206"; g.lineWidth = px * .22; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }

function drawPiece(b, poly, dx, dy, deep) {              // a slab: dark sides, the food on top, a light edge
  const R = b.R; g.fillStyle = b.food.side; for (let i = deep; i > 0; i -= 2) { trace(poly, R, 0, i); g.fill(); }
  g.save(); trace(poly, R); g.clip(); g.drawImage(b.tex, (-TEX + dx) * R, (-TEX + dy) * R, TEX * 2 * R, TEX * 2 * R); g.restore();
  trace(poly, R); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2.5; g.stroke();
}
const SKIN = { spike: ["#7a2cff", "#4310a8"], hop: ["#16c784", "#0a7a50"], chase: ["#ff4b1f", "#a82400"], ice: ["#9fe4ff", "#4aa7d6"] };
function drawFoe(b, f, t) {
  const r = f.r * b.R, ice = b.freeze > 0, mad = b.rage > 0 || f.laugh > 0, q = f.sq * .25, [col, dark] = SKIN[ice ? "ice" : f.kind], ink = "#1a0a05";
  g.save(); g.translate(f.x * b.R, f.y * b.R); g.lineCap = "round";
  g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(0, r * .95, r * .95, r * .35, 0, 0, TAU); g.fill();
  if (f.warn && Math.sin(t * 40) > 0) ring(0, 0, r * 1.5, null, "#fff", 4);
  g.scale(1 + q, 1 - q); const n = f.kind === "hop" ? 7 : 11, spin = ice ? 0 : t * (f.kind === "chase" ? 5 : 2) * (mad ? 2 : 1);
  g.fillStyle = dark; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU + spin, k = i % 2 ? r * .92 : r * (f.kind === "hop" ? 1.2 : 1.38); g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.closePath(); g.fill();
  ring(0, 0, r, col); g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.ellipse(-r * .35, -r * .55, r * .3, r * .16, -.5, 0, TAU); g.fill();
  const lx = Math.cos(f.a) * r * .13, ly = Math.sin(f.a) * r * .13;
  for (const s of [-1, 1]) { ring(s * r * .37, -r * .1, r * .3, "#fff"); ring(s * r * .37 + lx, -r * .1 + ly, r * .14, ink); line([s * r * .68, -r * .5], [s * r * .14, -r * (mad ? .24 : .36)], ink, Math.max(2, r * .11)); }
  g.fillStyle = ink; g.beginPath(); if (f.laugh > 0) g.arc(0, r * .32, r * .36, 0, Math.PI); else g.ellipse(0, r * .47, r * .2, r * (ice ? .05 : .11), 0, 0, TAU); g.fill();
  if (f.boss) { g.fillStyle = "#ffc23d"; g.beginPath(); for (const [x, y] of [[-.6, -.85], [-.75, -1.65], [-.3, -1.25], [0, -1.8], [.3, -1.25], [.75, -1.65], [.6, -.85]]) g.lineTo(x * r, y * r); g.closePath(); g.fill(); g.strokeStyle = "#2b1206"; g.lineWidth = 3; g.stroke(); }
  if (ice) { g.fillStyle = "rgba(210,245,255,.4)"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.roundRect(-r * 1.35, -r * 1.35, r * 2.7, r * 2.7, r * .4); g.fill(); g.stroke(); }
  g.restore();
}
const GIFT = { ice: "#2aa9e8", bolt: "#ffb300", heart: "#ff3d62", fire: "#ff5a1a" };
function icon(k, s) {                                    // the gifts, drawn around 0,0
  g.lineCap = g.lineJoin = "round"; g.fillStyle = g.strokeStyle = GIFT[k]; g.lineWidth = s * .16;
  if (k === "ice") {
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, -s * .62); g.lineTo(0, s * .62); for (const y of [-1, 1]) { g.moveTo(-s * .18, y * s * .56); g.lineTo(0, y * s * .34); g.lineTo(s * .18, y * s * .56); } g.stroke(); g.restore(); }
    return;
  }
  g.beginPath();
  if (k === "bolt") for (const [x, y] of [[.2, -.7], [-.45, .12], [-.05, .12], [-.2, .7], [.45, -.12], [.05, -.12]]) g.lineTo(x * s, y * s);
  else if (k === "heart") { g.moveTo(0, s * .6); g.bezierCurveTo(-s * 1.1, -s * .1, -s * .5, -s * .85, 0, -s * .28); g.bezierCurveTo(s * .5, -s * .85, s * 1.1, -s * .1, 0, s * .6); }
  else { g.moveTo(0, -s * .75); g.bezierCurveTo(s * .2, -s * .3, s * .62, -s * .1, s * .5, s * .3); g.bezierCurveTo(s * .4, s * .8, -s * .4, s * .8, -s * .5, s * .3); g.bezierCurveTo(-s * .56, 0, -s * .25, -s * .1, -s * .2, -s * .3); g.bezierCurveTo(-s * .05, -s * .4, 0, -s * .55, 0, -s * .75); }
  g.closePath(); g.fill();
}
function drawLaser(b, l, t) {
  const R = b.R, px = c => [c[0] * R, c[1] * R], a = px(at(l, l.t0)), c = px(at(l, l.t)), z = px(at(l, l.t1)); g.lineCap = "round";
  g.setLineDash([4, 12]); line(c, z, "rgba(255,255,255,.6)", 3); g.setLineDash([]);
  line(a, c, l.p.color + "55", 18); line(a, c, l.p.color, 9); line(a, c, "#fff", 3.5); ring(c[0], c[1], 9 + Math.sin(t * 60) * 3, "#fff");
}
function drawAim(b, p, t) {
  if (K.phase !== "play" && K.phase !== "countdown") return;
  const R = b.R, x = p.dx * R, y = p.dy * R; g.lineCap = "round";
  if (p.hold) {
    const c = plan(b, p), h = [p.hold.x * R, p.hold.y * R];
    if (c) {
      const a = at(c, c.t0).map(v => v * R), z = at(c, c.t1).map(v => v * R);
      g.setLineDash([14, 12]); g.lineDashOffset = -t * 60; line(a, z, "#2b1206", 9); line(a, z, p.color, 5); g.setLineDash([]);
      ring(a[0], a[1], 11, "#fff", p.color, 4); ring(z[0], z[1], 7, "#fff", p.color, 4);
    }
    line(h, [x, y], "rgba(255,255,255,.75)", 2.5); ring(h[0], h[1], 8, p.color);
  }
  // the pointer: a ring in the player's colour
  g.save(); g.translate(x, y); g.globalAlpha = p.cool > gt ? .4 : 1; const s = p.hold ? 17 : 22;
  ring(0, 0, s, null, "#2b1206", 9); ring(0, 0, s, null, p.fast > 0 ? "#ffc23d" : p.color, 5);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * (p.hold ? 5 : 1), u = Math.cos(a), v = Math.sin(a); line([u * (s - 6), v * (s - 6)], [u * (s + 9), v * (s + 9)], "#fff", 3.5); }
  ring(0, 0, 4, "#fff"); if (b.team.length > 1) label(p.name, 0, s + 24, 20, p.color); g.restore();
}
function drawBoard(b, t) {
  const R = b.R, sh = b.shake * 9, deep = Math.max(8, R * .05); g.save(); g.translate(b.cx + rnd(-sh, sh), b.cy + rnd(-sh, sh));
  trace(b.shape.poly, R); g.fillStyle = "rgba(255,255,255,.14)"; g.fill(); g.setLineDash([8, 10]); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
  g.fillStyle = "rgba(0,20,20,.35)"; for (const q of b.pieces) { trace(q, R, 7, deep + 12); g.fill(); }
  const k = b.state === "won" ? 1 + Math.sin(t * 14) * .015 : 1; g.save(); g.scale(k, k); for (const q of b.pieces) drawPiece(b, q, 0, 0, deep); g.restore();
  if (b.freeze > 0) { g.globalAlpha = Math.min(.35, b.freeze * .2); g.fillStyle = "#bff0ff"; for (const q of b.pieces) { trace(q, R); g.fill(); } g.globalAlpha = 1; }
  for (const u of b.gifts) {
    if (u.t > 7.5 && Math.sin(t * 18) < 0) continue;       // blinks before it goes
    const s = R * .085 * (1 + Math.sin(t * 5) * .08) * Math.min(1, u.t * 5); g.save(); g.translate(u.x * R, u.y * R); ring(0, 0, s, "#fff", "#2b1206", 4); icon(u.k, s * .82); g.restore();
  }
  for (const f of b.foes) drawFoe(b, f, t);
  for (const l of b.lasers) drawLaser(b, l, t);
  for (const f of b.falls) { g.save(); g.translate(f.x * R, f.y * R); g.rotate(f.a); g.globalAlpha = clamp(2.2 - f.t * 1.6, 0, 1); drawPiece(b, f.poly, -f.c[0], -f.c[1], deep); g.restore(); }
  for (const p of b.team) drawAim(b, p, t);
  for (const p of parts) if (p.b === b) { g.globalAlpha = 1 - p.t / p.life; ring(p.x * R, p.y * R, p.r, p.color); }
  for (const f of floats) if (f.b === b) { g.globalAlpha = clamp(2.6 - f.t * 2, 0, 1); label(f.text, f.x * R, f.y * R - f.t * 70, Math.min(38, R * .11) * f.size * Math.min(1, .5 + f.t * 4), f.color); }
  g.globalAlpha = 1; g.restore();
  if (K.phase !== "setup" && K.phase !== "over") drawHud(b, t);
  if (b.flash > 0) { g.globalAlpha = b.flash * .4; g.fillStyle = "#ff1f3d"; g.fillRect(vs && b.cx > W / 2 ? W / 2 : 0, 0, vs ? W / 2 : W, H); g.globalAlpha = 1; }
}
function drawHud(b, t) {
  // how much is left, emptying from left to right, with a mark at the target
  const w = vs ? Math.min(W * .34, 540) : Math.min(W * .42, 720), x = b.cx - w / 2 - 45, y = H - 46, h = 24, v = clamp(b.shown, 0, 1) * w, gx = x + w - b.goal * w;
  g.fillStyle = "#2b1206"; g.beginPath(); g.roundRect(x - 5, y - 5, w + 10, h + 10, 17); g.fill();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); g.fillStyle = b.shown <= b.goal + .12 ? "#8dff9f" : "#ff9d1f"; g.fillRect(x + w - v, y, v, h); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x + w - v, y, v, 8); g.restore();
  line([gx, y - 10], [gx, y + h + 5], "#fff", 4); label("الهدف " + Math.round(b.goal * 100) + "%", gx, y - 24, 22, "#fff"); label(Math.round(b.shown * 100) + "%", x + w - Math.max(40, v / 2), y + h / 2, 24, "#fff");
  for (let i = 0; i < 3; i++) {                          // hearts beside the bar
    g.save(); g.translate(x + w + 36 + i * 36, y + h / 2); const k = b.hearts === 1 && i === 0 ? 1 + Math.sin(t * 10) * .15 : 1; g.scale(k, k);
    if (i < b.hearts) { icon("heart", 27); g.strokeStyle = "#2b1206"; g.lineWidth = 4; g.stroke(); } else ring(0, 0, 9, "rgba(0,0,0,.35)"); g.restore();
  }
  b.team.forEach((p, i) => {
    const px = vs ? b.cx : i ? W * .1 : W * .9, py = vs ? H * .07 : H * .2; let yy = py + 38;
    label(p.name, px, py, 32, p.color); label(p.score + (vs ? "  ·  " + "●".repeat(p.wins) + "○".repeat(Math.max(0, 2 - p.wins)) : ""), px, yy, 32, "#fff");
    if (!vs) { if (p.combo > 2) label("سلسلة " + p.combo, px, yy += 36, 24, "#8dffcf"); if (p.fast > 0) label("ليزر سريع ×" + p.fast, px, yy += 32, 24, "#ffc23d"); }
  });
}
function drawAll(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(mat, 0, 0); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.direction = "rtl";
  for (const b of boards) drawBoard(b, t);
  if (vs) { g.fillStyle = "rgba(43,18,6,.8)"; g.fillRect(W / 2 - 3, H * .13, 6, H * .87); }
}
