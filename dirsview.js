// What is seen of the directions game, the way it was in the beginning: a tall lane for everybody, and in it one very big arrow inside a ring of time. The rules are in dirsplay.js.
"use strict";
(() => {
  const TAU = Math.PI * 2, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, VEC = d => [Math.cos(ANG[d] * Math.PI / 180), -Math.sin(ANG[d] * Math.PI / 180)];      // on the screen: y down
  const FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", TEXT = "Tajawal, 'Segoe UI', sans-serif", DARK = "#0d0922";
  let W = 1, H = 1, U = 1, HD = 1, Q = 1, ctx = null, sky = null, hue = 262;
  const tint = (c, k) => "#" + [1, 3, 5].map(i => Math.round(clamp(k < 0 ? parseInt(c.slice(i, i + 2), 16) * (1 + k) : lerp(parseInt(c.slice(i, i + 2), 16), 255, k), 0, 255)).toString(16).padStart(2, "0")).join("");

  // ------------------------------------------------------------------ behind everything: clouds of colour (a small picture, drawn large) and stars that fly faster the better it goes
  const stars = Array.from({ length: 170 }, () => ({ a: Math.random() * 7, z: Math.random() })), clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: .3 + Math.random() * .3, s: Math.random() * 6, h: [0, 40, -35, 70, 20][i] }));
  function space(dt, t) {
    hue = 268 + Math.sin(t * .06) * 46; const g = sky, w = g.canvas.width, h = g.canvas.height; g.globalCompositeOperation = "source-over"; g.fillStyle = `hsl(${hue},58%,${7 + joy * 5}%)`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
    for (const o of clouds) { const x = (o.x + Math.sin(t * .07 + o.s) * .2) * w, y = (o.y + Math.cos(t * .05 + o.s) * .2) * h, r = o.r * w, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `hsla(${hue + o.h},80%,55%,${.15 + joy * .13})`); q.addColorStop(1, "hsla(0,0%,0%,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    const speed = .09 + joy * .8 + (K.phase === "play" ? .12 : 0), far = Math.max(W, H) * .7; ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    for (const s of stars) { s.z += dt * speed * (.3 + s.z); if (s.z > 1.2) { s.z = .02; s.a = Math.random() * 7; } const d = s.z * s.z * far, c = Math.cos(s.a), q = Math.sin(s.a), l = (2 + speed * 40 * s.z) * U; ctx.strokeStyle = `hsla(${hue + 50},90%,86%,${Math.min(1, s.z * 1.3)})`; ctx.lineWidth = (1 + s.z * 2) * U; ctx.beginPath(); ctx.moveTo(W / 2 + c * d, H / 2 + q * d); ctx.lineTo(W / 2 + c * (d - l), H / 2 + q * (d - l)); ctx.stroke(); } ctx.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------------ sparks, waves, flames
  let parts = [], waves = [];
  const burst = (x, y, c, n = 34, power = 1, dir) => { for (let i = 0; i < n && parts.length < 700; i++) { let a = Math.random() * TAU, s = (180 + Math.random() * 420) * power * U; if (dir) { a = Math.atan2(dir[1], dir[0]) + (Math.random() - .5) * 1.1; s *= 1.3; } parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .6, max: 1.1, c: Math.random() < .3 ? "#ffffff" : c, r: (2 + Math.random() * 4.5) * U, g: 300 * U }); } };
  const wave = (x, y, c, size = 1, from = 40 * U) => waves.push({ x, y, c, t: 0, size, from }), flame = (x, y, w) => parts.push({ x: x + (Math.random() - .5) * w, y, vx: (Math.random() - .5) * 40 * U, vy: -(120 + Math.random() * 170) * U, life: .7, max: .7, c: Math.random() < .5 ? "#ffd43b" : "#ff6b00", r: (4 + Math.random() * 7) * U, g: -60 * U });
  function sparks(dt) {
    ctx.globalCompositeOperation = "lighter"; for (const p of parts) { p.life -= dt; if (p.life <= 0) continue; p.vy += p.g * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.4 + p.life / p.max), 0, TAU); ctx.fill(); } parts = parts.filter(p => p.life > 0);
    for (const w of waves) { w.t += dt; const u = w.t / .6; if (u >= 1) continue; ctx.globalAlpha = 1 - u; ctx.strokeStyle = w.c; ctx.lineWidth = 9 * U * (1 - u); ctx.beginPath(); ctx.arc(w.x, w.y, w.from + w.t * 420 * w.size * U, 0, TAU); ctx.stroke(); } waves = waves.filter(w => w.t < .6); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------------ small things to draw
  function word(t, x, y, s, col, o = {}) { const f = () => { ctx.font = (o.bold || "") + " " + s + "px " + (o.font || FONT); }; f(); if (o.max) { const w = ctx.measureText(t).width; if (w > o.max) { s *= o.max / w; f(); } } ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { ctx.lineJoin = "round"; ctx.lineWidth = o.edge || s * .2; ctx.strokeStyle = o.ink || "rgba(13,9,34,.9)"; ctx.strokeText(t, x, y); } ctx.fillStyle = col; ctx.fillText(t, x, y); }
  const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }, ring = (x, y, r, w, c, a0 = 0, a1 = TAU) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); }, ball = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  function fire(x, y, s) { s *= 1 + Math.sin(clock * 15 + x) * .07; ctx.fillStyle = "#ff6a1a"; ctx.beginPath(); ctx.moveTo(x, y - 17 * s); ctx.bezierCurveTo(x + 16 * s, y - 4 * s, x + 15 * s, y + 15 * s, x, y + 15 * s); ctx.bezierCurveTo(x - 15 * s, y + 15 * s, x - 15 * s, y, x - 7 * s, y - 7 * s); ctx.bezierCurveTo(x - 5 * s, y - s, x + s, y - 5 * s, x, y - 17 * s); ctx.fill(); ctx.fillStyle = "#ffd43b"; ctx.beginPath(); ctx.ellipse(x, y + 8 * s, 6 * s, 7 * s, 0, 0, TAU); ctx.fill(); }
  function heart(x, y, s, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + s * .9); ctx.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .9, y - s * 1.15, x, y - s * .45); ctx.bezierCurveTo(x + s * .9, y - s * 1.15, x + s * 1.5, y - s * .1, x, y + s * .9); ctx.fill(); }
  function crown(x, y, s, turn = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.lineJoin = "round"; ctx.lineWidth = s * .22; ctx.strokeStyle = DARK; ctx.fillStyle = "#ffd43b"; ctx.beginPath(); [[-1, .7], [-1.15, -.45], [-.5, .05], [0, -.85], [.5, .05], [1.15, -.45], [1, .7]].forEach(([a, b], i) => ctx[i ? "lineTo" : "moveTo"](a * s, b * s)); ctx.closePath(); ctx.stroke(); ctx.fill(); for (const [a, b, c] of [[-1.15, -.5, "#ff6b81"], [0, -.9, "#4dabf7"], [1.15, -.5, "#51cf66"]]) ball(a * s, b * s, s * .2, c); ctx.restore(); }
  const HEAD = [[.78, 0], [.1, -.66], [.1, -.28], [-.72, -.28], [-.72, .28], [.1, .28], [.1, .66]];
  // fat and round-cornered: read from the other end of the room. Drawn once with its light around it, and then only turned and moved
  const shapes = new Map(); function shape(r, col) {
    const n = Math.max(8, Math.round(r * HD)), key = n + col; let c = shapes.get(key); if (c) return c; if (shapes.size > 60) shapes.clear(); c = document.createElement("canvas"); c.width = c.height = Math.ceil(n * 2.5); const g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.lineJoin = "round"; g.beginPath(); HEAD.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a * n, b * n)); g.closePath();
    g.fillStyle = g.strokeStyle = col; g.lineWidth = n * .13; g.shadowColor = col; g.shadowBlur = n * .3; g.stroke(); g.shadowBlur = 0; g.fill(); g.stroke(); shapes.set(key, c); return c;
  }
  function arrow(x, y, r, deg, col, o = {}) { const size = o.of || r, c = shape(size, col), k = r / size / HD; ctx.save(); ctx.translate(x, y); ctx.rotate(-deg * Math.PI / 180 + (o.turn || 0)); ctx.scale(k, k); if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha; ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); }
  const tag = (x, y, r, text, col) => { const h = r * .36; ctx.font = h * .8 + "px " + FONT; const w = Math.min(r * 1.9, ctx.measureText(text).width + h); box(x - w / 2, y - h / 2, w, h, h / 2, col); word(text, x, y + h * .05, h * .78, "#fff", { edge: 0, max: w - h * .4 }); };

  // ------------------------------------------------------------------ where everything of a player stands. The first one is on the right, like the writing
  function place(p) {
    const l = people(), n = Math.max(1, l.length), g = (n > 4 ? 10 : 16) * U, y = 88 * U, h = H - y - 16 * U, w = Math.min((n < 2 ? 560 : n < 3 ? 500 : 430) * U, (W - 28 * U - g * (n - 1)) / n), all = w * n + g * (n - 1), i = Math.max(0, l.indexOf(p)), r = Math.min(w / 2 - 15 * U, (h - 186 * U) / 2), x = W / 2 + all / 2 - w - i * (w + g), free = h - 184 * U - r * 2;
    return { x, y, w, h, r, cx: x + w / 2, cy: y + 128 * U + free * .58 + r };
  }

  // ------------------------------------------------------------------ one lane
  function lane(p, lead) {
    const q = place(p), c = p.color, off = !K.online(p), won = K.phase === "won", win = won && winners.includes(p), R = 26 * U, hot = p.run >= 5 && !p.out, bad = p.fly.find(f => !f.ok && clock - f.t < .26), dx = bad ? Math.sin((clock - bad.t) * 48) * 12 * U * (1 - (clock - bad.t) / .26) : 0;
    ctx.save(); ctx.translate(dx, 0); ctx.globalAlpha = !win && (off || p.out || won) ? .36 : 1;
    if (hot || win) { const s = p.fever || win, pulse = s ? .5 + .5 * Math.sin(clock * 12) : 0; ctx.save(); ctx.strokeStyle = s ? (pulse > .5 ? "#ffd43b" : "#ff922b") : c; for (const [lw, a] of [[30, .1], [18, .14], [8, .3]]) { ctx.globalAlpha = a * (s ? 1 + pulse * .5 : 1); ctx.lineWidth = lw * U; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.stroke(); } ctx.restore(); }
    const g = ctx.createLinearGradient(0, q.y, 0, q.y + q.h); g.addColorStop(0, "rgba(255,255,255,.13)"); g.addColorStop(1, "rgba(255,255,255,.04)"); box(q.x, q.y, q.w, q.h, R, "rgba(13,9,34,.42)"); box(q.x, q.y, q.w, q.h, R, g); ctx.strokeStyle = hot || win ? c : "rgba(255,255,255,.14)"; ctx.lineWidth = 2.5 * U; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.clip(); ctx.fillStyle = c; ctx.fillRect(q.x, q.y, q.w, 10 * U); ctx.restore();
    // the name, between the crown of the best one and what a long run multiplies
    const m = times(p.run), side = (lead ? 42 : 0) * U, chip = m > 1 && !won ? 62 * U : 0, room = q.w - 26 * U - side - chip; let s = 30 * U; ctx.font = s + "px " + FONT; let w = ctx.measureText(p.name).width; if (w > room) { s *= room / w; w = room; } const mid = q.cx + (chip - side) / 2; word(p.name, mid, q.y + 36 * U, s, "#fff", { edge: 0 }); if (lead) crown(mid + w / 2 + 25 * U, q.y + 32 * U + Math.sin(clock * 5) * 3 * U, 13 * U, Math.sin(clock * 5) * .12);
    if (chip) { const k = 1 + clamp(1 - (clock - (p.multAt || 0)) / .3, 0, 1) * .5, X = mid - w / 2 - 35 * U, Y = q.y + 34 * U, a = 46 * U * k, b = 28 * U * k; box(X - a / 2, Y - b / 2, a, b, b / 2, p.fever ? "#ff7a1a" : "#ffd43b"); word("×" + m, X, Y + U, 21 * U * k, p.fever ? "#fff" : "#3a2c00", { edge: 0 }); } if (p.multWas !== m) { p.multWas = m; p.multAt = clock; }
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 20 * U * HD; word(String(won ? p.score : Math.round(p.shown)), q.cx, q.y + 88 * U, 62 * U, "#fff", { edge: 0, max: q.w * .8 }); ctx.restore();
    if (K.phase === "countdown") { disc(q, 1, c); const s = countSec, k = 1 - ((countEnd - performance.now()) / 1000) % 1; if (s >= 1 && s <= 3) word(String(s), q.cx, q.cy + q.r * .04, q.r * (1.5 - .4 * soft(k * 3)), "#fff", { edge: 0 }); } else if (win) { disc(q, 1, "#ffd43b"); crown(q.cx, q.cy + Math.sin(clock * 5) * q.r * .05, q.r * .4, Math.sin(clock * 3.4) * .1); } else if (won) disc(q, 1, c); else if (p.out) { disc(q, 0, c); word("خرج", q.cx, q.cy, q.r * .46, "#ff8f8f", { edge: 0 }); } else sign(p, q);
    ctx.restore(); if (p.fever && K.phase === "play" && !K.paused && Math.random() < .55) flame(q.cx, q.y + q.h - 6 * U, q.w * .84);
  }
  function foot(p, q) {                                  // the last line of a lane
    const y = q.y + q.h - 27 * U, t = mode(), o = { font: TEXT, bold: "800", edge: 0, max: q.w - 30 * U }; if (K.phase === "countdown") return;
    if (t === "last") { if (!p.out) for (let i = 0; i < 3; i++) heart(q.cx + (1 - i) * 34 * U, y, 13 * U, i < p.hearts ? "#ff4f6d" : "rgba(255,255,255,.16)"); return; } if (t === "memory" && K.phase === "play") return;
    if (p.run >= 3) { const s = p.run + " ورا بعض"; ctx.font = "800 " + 20 * U + "px " + TEXT; const w = Math.min(ctx.measureText(s).width, q.w - 70 * U); word(s, q.cx - 13 * U, y, 20 * U, "#ffd43b", Object.assign({}, o, { max: q.w - 70 * U, edge: 6 * U })); fire(q.cx + w / 2 + 6 * U, y - U, U * .78); } else if (!K.online(p)) word("غير متصل", q.cx, y, 18 * U, "rgba(255,255,255,.8)", o); else word("صح " + p.right + " · غلط " + p.wrong + " · تأخير " + p.late, q.cx, y, 17 * U, "rgba(255,255,255,.72)", o);
  }

  // ------------------------------------------------------------------ the ring of time with the arrow in it
  function disc(q, part, col, late) { const k = late ? 1 + .025 * Math.sin(clock * 30) : 1, w = q.r * .115, R = (q.r - w / 2) * k; ring(q.cx, q.cy, R, w, "rgba(255,255,255,.1)"); ctx.lineCap = "round"; if (part > .004) ring(q.cx, q.cy, R, w, col, -Math.PI / 2, -Math.PI / 2 + Math.min(part, .9999) * TAU); ctx.lineCap = "butt"; const g = ctx.createRadialGradient(q.cx, q.cy - q.r * .3, q.r * .05, q.cx, q.cy, q.r * .9); g.addColorStop(0, "#352b74"); g.addColorStop(1, "#130e2e"); ball(q.cx, q.cy, q.r * .845, g); }
  const COL = { go: "#69db7c", rev: "#ffa94d", stop: "#ff5d73", mem: "#c99bff" };
  function sign(p, q) {
    const x = q.cx, y = q.cy, r = q.r * .845, age = clock - (p.born || 0), u = clamp(age / .13, 0, 1), pop = u < .6 ? lerp(.7, 1.12, u / .6) : lerp(1.12, 1, (u - .6) / .4);
    if (mode() === "memory") {
      const m = p.mem, st = m ? memStep(m) : "soon", part = st === "go" ? clamp(1 - (gt - m.since) / memLimit(p), 0, 1) : 1, late = part < .3; disc(q, part, st === "was" ? (m.was.ok ? COL.go : COL.stop) : late ? "#ff4d6d" : st === "go" ? p.color : COL.mem, late);
      if (!m || st === "soon") { word("سلسلة", x, y - r * .2, r * .42, "#fff", { edge: 0 }); word(m ? many(m.n, "سهم", "سهمين", "أسهم") : "", x, y + r * .28, r * .42, COL.mem, { edge: 0 }); }
      else if (st === "was") { if (m.was.ok) { ctx.strokeStyle = COL.go; ctx.lineWidth = r * .2; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x - r * .4, y - r * .04); ctx.lineTo(x - r * .1, y + r * .26); ctx.lineTo(x + r * .44, y - r * .36); ctx.stroke(); } else { const c = m.was.chain, z = Math.min(r * .5, r * 1.72 / c.n); word("الصح كان", x, y - r * .5, r * .2, "#fff", { edge: 0 }); for (let i = 0; i < c.n; i++) arrow(x + ((c.n - 1) / 2 - i) * z, y - r * .06, z * .44, ANG[seq[c.at + i].d], i === c.pos ? "#ffd43b" : "#fff"); } tag(x, y + r * .6, r, m.was.title, m.was.ok ? "#1c7f35" : "#c22a3a"); }
      else if (st === "watch") { const it = seq[m.at + m.last], k = clamp((clock - (m.born || 0)) / .13, 0, 1); if (it) arrow(x, y - r * .06, r * .86 * (.7 + .3 * soft(k)), ANG[it.d], "#fff", { of: r * .86 }); tag(x, y + r * .76, r, "احفظوا", "#6b3fc4"); }
      else { word("؟", x, y - r * .08, r * 1.1 * (1 + .04 * Math.sin(clock * 6)), COL.mem, { edge: 0 }); tag(x, y + r * .7, r, "دوركم!", "#d8430c"); }
      if (m && st !== "was") { const n = m.n, g = Math.min(30 * U, (q.w - 30 * U) / n), done = st === "go" ? m.pos : st === "watch" ? m.last + 1 : 0, Y = q.y + q.h - 27 * U; for (let i = 0; i < n; i++) { const X = x + ((n - 1) / 2 - i) * g; ball(X, Y, g * .36, "rgba(255,255,255,.16)"); if (i < done) ball(X, Y, g * .36, st === "go" ? COL.go : p.color); if (i === done && st === "go") ring(X, Y, g * .36, g * .09, "#fff"); } }
    } else {
      const it = seq[p.i]; if (!it) return; const coloured = mode() === "traffic" || mode() === "chaos" || (mode() === "last" && p.i > 12), full = limit(p) * (it.k === "stop" ? .85 : 1), part = clamp(1 - (gt - p.t0) / full, 0, 1), late = part < .3 && it.k !== "stop", col = it.k === "stop" ? COL.stop : it.k === "rev" ? COL.rev : coloured ? COL.go : "#fff", v = VEC(it.d), back = (1 - u) * 40 * U; disc(q, part, late ? "#ff4d6d" : it.k === "go" ? p.color : col, late);
      const low = it.k === "go" ? 0 : r * .1; { const a = r * (it.k === "go" ? .98 : .86); arrow(x - v[0] * back, y - low - v[1] * back, a * pop, ANG[it.d], col, { of: a, alpha: .6 + .4 * u }); } if (it.k === "stop") tag(x, y + r * .76, r, "اثبتوا!", "#c22a3a"); else if (it.k === "rev") tag(x, y + r * .76, r, "عكسه!", "#d86405");
    }
    for (const f of p.fly) {                             // the answered arrow flies off where the phone went, or drops
      const t = (clock - f.t) / (f.ok ? .38 : .3); if (t >= 1) continue; if (f.hold) { ctx.globalAlpha = 1 - t; ring(x, y, q.r * (1 + t * .5), q.r * .12 * (1 - t), COL.go); ctx.globalAlpha = 1; continue; }
      if (f.ok) { const v = VEC(f.d), e = 1 - Math.pow(1 - t, 3); arrow(x + v[0] * 420 * U * e, y + v[1] * 420 * U * e, r * .98 * (1 + .6 * e), ANG[f.d], "#fff", { of: r * .98, alpha: (1 - t) * .8 }); } else arrow(x, y + 170 * U * t * t, r * .98 * (1 - .5 * t), ANG[f.it.d], "#ff4d6d", { of: r * .98, turn: .6 * t, alpha: (1 - t) * .8 });
    }
  }
  function words() {                                     // what was won or lost, between the points and the ring
    for (const f of floats) { const q = place(f.p), u = f.t / 1.25, s = Math.min(48 * U, q.w * .2) * f.size * (f.t < .16 ? .5 + f.t / .16 * .65 : 1.15 - Math.min(.15, (f.t - .16) * 1.2)), y1 = q.y + 130 * U + s * .3, y0 = q.cy - q.r + (f.small ? 0 : 6 * U), y = lerp(y0, Math.min(y0, Math.max(y1, y0 - 56 * U)), soft(u * 1.6)); ctx.globalAlpha = clamp((1 - u) * 3, 0, 1); word(f.text, q.cx, y, s, f.color, { max: q.w * .94 }); if (f.small) word(f.small, q.cx, y + s * .66, 23 * U, "#fff", { max: q.w * .9 }); } ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ what the rules ask for
  let winners = []; const spot = p => { const q = place(p); return [q.cx, q.cy]; };
  window.VIEW = {
    clear() { parts = []; waves = []; winners = []; }, go() { for (const p of people()) { const [x, y] = spot(p); wave(x, y, p.color, 1.3); } }, strike(p, d) { const [x, y] = spot(p); burst(x, y, p.color, 34, 1, VEC(d)); wave(x, y, p.color); }, held(p) { const [x, y] = spot(p); wave(x, y, COL.go); burst(x, y, COL.go, 20, .7); }, miss(p) { const [x, y] = spot(p); burst(x, y, "#ff4d6d", 18, .6); },
    fever(p) { const [x, y] = spot(p); wave(x, y, "#ffd43b", 1.6); burst(x, y, "#ffd43b", 70, 1.3); }, out(p) { const [x, y] = spot(p); burst(x, y, "#ff4d6d", 70, 1.2); wave(x, y, "#ff4d6d", 1.6); },
    win(l) { winners = l; for (let i = 0; i < 6; i++) setTimeout(() => { if (K.phase === "won") for (const p of l) { const [x, y] = spot(p); burst(x, y, i % 2 ? "#ffd43b" : p.color, 80, 1.5); wave(x, y, p.color, 2); } }, i * 420); },
  };

  // ------------------------------------------------------------------ every frame
  function picture(dt) {
    if (K.phase === "setup" || K.phase === "over") return; ctx.setTransform(HD, 0, 0, HD, 0, 0); ctx.clearRect(0, 0, W, H); space(dt, clock); const l = people(), top = Math.max(1, ...l.map(p => p.score)), q = quake * 9 * U; ctx.save(); if (quake > 0) ctx.translate(Math.sin(clock * 61) * q, Math.cos(clock * 53) * q * .6);
    for (const p of l) lane(p, l.length > 1 && !p.out && (mode() === "last" ? alive().length === 1 : p.score === top)); sparks(dt); for (const p of l) { ctx.globalAlpha = !(K.phase === "won" && winners.includes(p)) && (!K.online(p) || p.out || K.phase === "won") ? .36 : 1; foot(p, place(p)); } ctx.globalAlpha = 1; if (K.phase === "play") words(); ctx.restore();
  }
  function bar() {
    const o = K.opts, big = $("bigLine"), last = mode() === "last"; $("modeLine").textContent = MODES[mode()][0]; const s = Math.max(0, Math.ceil(K.phase === "countdown" ? o.time : left)); big.textContent = last ? (people().length > 1 ? "باقي " + alive().length : "المستوى " + (1 + Math.floor(Math.max(0, ...people().map(p => p.i)) / 10))) : o.goal === "time" ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : Math.max(0, ...people().map(p => p.score)) + " / " + o.points; big.className = !last && o.goal === "time" && K.phase === "play" && left < 10.5 ? "low" : "";
  }
  function resize() { W = innerWidth; H = innerHeight; U = Math.min(W / 1280, H / 720); HD = Math.min(devicePixelRatio || 1, 1.5) * Q; const h = $("hud"); h.width = Math.round(W * HD); h.height = Math.round(H * HD); ctx = h.getContext("2d"); const b = $("bg"); b.width = 192; b.height = 108; sky = b.getContext("2d"); }
  // a slow TV gets a slightly coarser picture instead of a jerky one
  let prev = 0, mean = 1 / 60, slow = 0; function pace(dt) { if (document.hidden || K.phase !== "play") return; mean += (dt - mean) * .06; if (mean > 1 / 38 && Q > .55) { slow += dt; if (slow > 2) { slow = 0; mean = 1 / 60; Q -= .2; resize(); } } else slow = 0; }
  function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; K.tick(); if (!K.paused) { tick(dt); bar(); } picture(K.paused ? 0 : dt); pace(dt); }

  // ------------------------------------------------------------------ the games to choose from, as cards
  const ICON = { classic: '<path d="M7 24h32M28 12l12 12-12 12"/>', reverse: '<path d="M6 16h30M28 7l9 9-9 9M42 33H12M20 24l-9 9 9 9"/>', traffic: '<rect x="15" y="4" width="18" height="40" rx="8"/><circle cx="24" cy="13" r="3.6"/><circle cx="24" cy="24" r="3.6"/><circle cx="24" cy="35" r="3.6"/>', memory: '<path d="M4 24h11M11 19l5 5-5 5M24 32V16M19 21l5-5 5 5M44 24H33M37 19l-5 5 5 5"/>', chaos: '<path d="M6 14h7c9 0 13 20 22 20h7M6 34h7c4 0 7-4 9-8M26 20c2-4 5-6 9-6h7M37 8l6 6-6 6M37 28l6 6-6 6"/>', last: '<path d="M24 41S6 30 6 18.500C6 12 11 8 15.500 8c4 0 7 2.500 8.500 6 1.500-3.500 4.500-6 8.500-6C37 8 42 12 42 18.500 42 30 24 41 24 41z"/>' };
  const build = K.buildOpts; K.buildOpts = () => { build(); const row = $("opts").firstChild; if (!row) return; row.className = "modes"; const l = [...row.querySelectorAll("button")]; row.textContent = ""; Object.keys(MODES).forEach((k, i) => { const b = l[i]; b.classList.add("mode"); b.innerHTML = '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + ICON[k] + "</svg><b>" + MODES[k][0] + "</b><span>" + MODES[k][1] + "</span>"; row.append(b); }); };

  window.__dirs = { K, tick, picture, bar, answer, wanted, limit, memStep, finish, place, ANG, get seq() { return seq; }, draw: { arrow, disc, ring, ball, space, sparks, burst, wave, box, word, crown }, set(w, h) { W = w; H = h; U = Math.min(W / 1280, H / 720); }, get ctx() { return ctx; }, get sky() { return sky; }, get state() { return { phase: K.phase, gt, left, parts: parts.length, floats: floats.length, Q }; }, set clock(v) { clock = v; } };      // for testing
  resize(); addEventListener("resize", resize); idle(); K.buildOpts(); $("go").disabled = false; requestAnimationFrame(loop);
})();
