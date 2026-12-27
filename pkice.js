// طيّحهم on the phone: tilt it to slide, press anywhere to push. In the water the same press (or a flick) throws snow.
const own = f => "./" + f + (window.VOICE_VER ? "?v=" + window.VOICE_VER : ""), { faceImg } = await import(own("faceimg.js"));
export default P => {
  const { M, clamp, lerp } = P, TAU = Math.PI * 2, INK = "#12304f", now = () => performance.now(), GIFT = { big: "ثقيل", glove: "قفّاز", spring: "نطّة: اضغطوا!", spin: "دوّامة" };
  let cv = null, st = "rest", t = 0, sx = 0, sy = 0, tx = 0, ty = 0, stick = null, cool = 0, coolOf = 1, big = "", sub = "", col = "#fff4e4", bigTo = 0, hurt = 0, warn = 0, it = "", itT = 0, itOf = 1, dn = 0, mood = "happy", moodTo = 0, px = 0, py = 0, vx = 0, vy = 0, place = 0, off = null; const faces = {}, bits = [];
  const show = (a, b = "", c = "#fff4e4", ms = 1500) => { big = a; sub = b; col = c; bigTo = now() + ms; }, feel = (m, ms = 900) => { mood = m; moodTo = now() + ms; };
  const face = m => { const k = m + P.color + P.look; if (!(k in faces)) { faces[k] = null; faceImg({ look: P.look, color: P.color || "#ffc23d" }, m).then(im => { faces[k] = im; }); } return faces[k]; };
  const shape = [...Array(14)].map((_, i) => .93 + ((i * 37) % 11) / 11 * .1), crackL = [...Array(7)].map((_, i) => { const L = [[0, 0]]; let a = i * TAU / 7 + .3, r = 0; for (let j = 0; j < 4; j++) { a += ((i * 5 + j * 7) % 5 - 2) * .11; r += .235; L.push([Math.cos(a) * r, Math.sin(a) * r]); } return L; });
  function press() {
    if (st !== "go" && st !== "swim") return; if (cool > 0) { dn = .5; P.vib(5); return; } dn = 1; coolOf = cool = st === "swim" ? 1.7 : 1.38; P.act("d", { x: +sx.toFixed(2), y: +sy.toFixed(2) }); P.vib(st === "swim" ? 20 : [16, 20, 34]); sfx.whoosh(st === "swim" ? .6 : .9); if (st === "go") { const l = Math.hypot(sx, sy); if (l > .1) { vx += sx / l * 9; vy -= sy / l * 9; } } else bits.push({ x: 0, y: -.2, vx: sx * .6, vy: -2.6, t: 0 });
  }
  function draw(g, w, h, dt) {
    t += dt; const u = P.u, sea = st === "swim", cx = w / 2, cy = h * .4, R = Math.min(w * .42, h * .23), by = h * .815, br = Math.min(u * 27, h * .15), live = st === "go" || sea; hurt = Math.max(0, hurt - dt * 2.6); warn = Math.max(0, warn - dt); dn = Math.max(0, dn - dt * 5); cool = Math.max(0, cool - dt); if (it) { itT -= dt; if (itT <= 0) it = ""; } if (mood !== "happy" && now() > moodTo) mood = sea ? "neutral" : "happy";
    const line = g.createLinearGradient(0, 0, 0, h); line.addColorStop(0, sea ? "#1b76c8" : "#49b8ee"); line.addColorStop(1, sea ? "#0c3f8c" : "#1467b4"); g.fillStyle = line; g.fillRect(0, 0, w, h); g.save(); if (hurt > 0) g.translate(Math.sin(t * 72) * hurt * u * 3, Math.cos(t * 61) * hurt * u * 2);
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = "rgba(255,255,255,.26)"; g.lineWidth = u * 1.2; for (let i = 0; i < 11; i++) for (let k = 0; k < 3; k++) { const y = h * (i + .5) / 11 + Math.sin(t * 1.1 + i * 1.7) * u * 1.6, x = ((k * .42 + i * .23 + t * .025 * (i % 2 ? 1 : -1) + 9) % 1.26 - .13) * w; g.beginPath(); g.moveTo(x - u * 7, y); g.quadraticCurveTo(x - u * 3.5, y - u * 3.4, x, y); g.quadraticCurveTo(x + u * 3.5, y - u * 3.4, x + u * 7, y); g.stroke(); }
    const text = (q, x, y, size, c = "#fff4e4", k = .24) => { g.font = "400 " + size + "px Lalezar, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; const m = g.measureText(q).width; if (m > w * .93) { size *= w * .93 / m; g.font = "400 " + size + "px Lalezar, sans-serif"; } g.lineWidth = size * k; g.strokeStyle = INK; g.strokeText(q, x, y); g.fillStyle = c; g.fillText(q, x, y); };
    // the ice under one's feet
    if (!sea) {
      const ox = cx + sx * u * 2, oy = cy - sy * u * 2, blob = (dx, dy, k, f) => { const L = shape.map((s, i) => { const a = i * TAU / 14, r = R * s * k * 1.02; return [ox + dx + Math.cos(a) * r, oy + dy + Math.sin(a) * r]; }), mid = i => { const a = L[i % 14], b = L[(i + 1) % 14]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; g.beginPath(); g.moveTo(...mid(13)); L.forEach((p, i) => g.quadraticCurveTo(p[0], p[1], ...mid(i))); g.closePath(); g.fillStyle = f; g.fill(); }, z = warn > 0 ? Math.sin(t * 60) * u * .7 : 0; g.lineWidth = u * 1.6; g.strokeStyle = "rgba(244,254,255,.55)"; g.beginPath(); g.arc(ox, oy + u * 5, R * 1.1 + Math.sin(t * 2) * u * .8, 0, TAU); g.stroke();
      blob(-sx * u * 3 + z, u * 7 + sy * u * 3, 1, "#3a9fd2"); g.lineWidth = u * 1.5; g.strokeStyle = INK; g.stroke(); blob(z, 0, 1, "#e4f6ff"); g.stroke(); blob(z, -u * .6, .93, "#ffffff"); g.strokeStyle = "rgba(140,205,236,.75)"; g.lineWidth = u * .8; for (let i = 0; i < 6; i++) { const a = i * 1.9 + .4; g.beginPath(); g.arc(ox + Math.cos(a) * R * .5, oy + Math.sin(a) * R * .5, R * (.18 + i % 3 * .07), a, a + 1); g.stroke(); }
      if (warn > 0) { g.strokeStyle = "#1d6ba6"; for (const L of crackL) { g.beginPath(); L.forEach((p, i) => { g.lineWidth = u * 1.5; g[i ? "lineTo" : "moveTo"](ox + p[0] * R + z, oy + p[1] * R); }); g.stroke(); } g.strokeStyle = "rgba(255,74,46," + (.55 + .45 * Math.sin(t * 18)) + ")"; g.lineWidth = u * 3; g.beginPath(); g.arc(ox, oy + u * 2, R * 1.13, 0, TAU); g.stroke(); }
    }
    // oneself: a face in a swimming ring, sliding the way the phone leans
    const gx = st === "rest" || st === "res" ? 0 : sx * .5, gy = st === "rest" || st === "res" ? 0 : -sy * .5; vx += (gx - px) * 90 * dt; vy += (gy - py) * 90 * dt; const f = Math.exp(-dt * 11); vx *= f; vy *= f; px = clamp(px + vx * dt, -.62, .62); py = clamp(py + vy * dt, -.62, .62); const k = it === "big" ? 1.3 : 1, r = R * .4 * k, mx = cx + (sea ? sx * R * .4 : px * R), my = cy + (sea ? Math.sin(t * 2.2) * u * 1.6 + u * 2 : py * R) - u * 1.5, me = P.color || "#ffc23d";
    if (sea) for (let i = 0; i < 3; i++) { const q = (t * .42 + i / 3) % 1; g.strokeStyle = "rgba(244,254,255," + (1 - q) * .75 + ")"; g.lineWidth = u * 1.5; g.beginPath(); g.ellipse(mx, my + u * 4, r * (1.05 + q * .95), r * (.95 + q * .85), 0, 0, TAU); g.stroke(); } else { g.fillStyle = "rgba(18,48,79,.2)"; g.beginPath(); g.ellipse(mx, my + r * .5, r * 1.02, r * .82, 0, 0, TAU); g.fill(); }
    const l = Math.hypot(sx, sy); if (live && l > .16) { const a = Math.atan2(-sy, sx), d = r * 1.2 + u * 3 + l * u * 4; g.save(); g.translate(mx, my); g.rotate(a); g.beginPath(); g.moveTo(d + u * 9, 0); g.lineTo(d, -u * 7); g.lineTo(d + u * 2.4, 0); g.lineTo(d, u * 7); g.closePath(); g.fillStyle = "#ffc23d"; g.strokeStyle = INK; g.lineWidth = u * 1.4; g.fill(); g.stroke(); g.restore(); }
    const spin = it === "spin" ? t * 14 : px * 2.2; g.lineWidth = r * .42 + u * 2.6; g.strokeStyle = INK; g.beginPath(); g.arc(mx, my, r * .82, 0, TAU); g.stroke(); g.lineCap = "butt"; g.lineWidth = r * .42; for (let i = 0; i < 8; i++) { g.strokeStyle = i % 2 ? "#fffaf0" : me; g.beginPath(); g.arc(mx, my, r * .82, spin + i * TAU / 8 - .012, spin + (i + 1) * TAU / 8 + .012); g.stroke(); } g.lineCap = "round"; g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = u * 1.5; g.beginPath(); g.arc(mx, my, r * .92, -2.5, -1.5); g.stroke();
    const im = face(mood); if (im) { const s = r * 1.5; g.save(); g.translate(mx, my - r * .12); g.rotate(Math.sin(t * 3) * .04 + px * .2); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); }
    for (const b of [...bits]) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > .55) { bits.splice(bits.indexOf(b), 1); continue; } g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = u * 1.2; g.beginPath(); g.arc(mx + b.x * R, my + b.y * R, u * 6 * (1 - b.t), 0, TAU); g.fill(); g.stroke(); }
    // the button: all of the lower part (with the sensors all of the glass)
    if (live) {
      const on = cool <= 0, p = dn * u * 2.4, c = on ? sea ? "#ffffff" : "#ffc23d" : "#7f9cba", beat = on && st === "go" ? 1 + Math.max(0, Math.sin(t * 5)) * .02 : 1, b = br * beat; g.fillStyle = "rgba(10,30,60,.35)"; g.beginPath(); g.arc(cx, by + u * 5.4, b * 1.03, 0, TAU); g.fill(); g.fillStyle = on ? sea ? "#8fc8e8" : "#d97a12" : "#4f6b8a"; g.strokeStyle = INK; g.lineWidth = u * 1.8; g.beginPath(); g.arc(cx, by + u * 3.4, b, 0, TAU); g.fill(); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(cx, by + p, b, 0, TAU); g.fill(); g.stroke(); if (!on) { g.fillStyle = sea ? "#dff2fc" : "#ffc23d"; g.beginPath(); g.moveTo(cx, by + p); g.arc(cx, by + p, b * .94, -TAU / 4, -TAU / 4 + TAU * (1 - cool / coolOf)); g.closePath(); g.fill(); } g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = u * 1.8; g.beginPath(); g.arc(cx, by + p, b * .84, -2.5, -1.75); g.stroke(); g.globalAlpha = on ? 1 : .75; text(sea ? "ارموا ثلج!" : it === "spring" ? "نطّوا!" : "ادفعوا!", cx, by + p + u * .8, b * (sea ? .44 : .56)); g.globalAlpha = 1;
      if (it && now() > bigTo) { const a = u * 62, hh = u * 11.5, x = cx - a / 2, y = h * .118; g.fillStyle = INK; g.beginPath(); g.roundRect(x - u, y - u, a + u * 2, hh + u * 2, hh); g.fill(); const v = clamp(itT / itOf, 0, 1); g.fillStyle = "#ff8a3d"; g.beginPath(); g.roundRect(x + a * (1 - v), y, Math.max(hh, a * v), hh, hh / 2); g.fill(); text(GIFT[it] || "", cx, y + hh / 2 + u * .6, u * 7.6); }
    }
    if (st === "res" && place) { text(place === 1 ? "الأول!" : "المركز " + place, cx, by - u * 6, u * 17, place === 1 ? "#ffd23d" : "#fff4e4"); }
    if (now() < bigTo) { text(big, cx, h * .148, u * (big.length > 13 ? 11 : 15), col); if (sub) text(sub, cx, h * .148 + u * 12, u * 7.6); } else if (warn > 0) text("الثلج يتكسّر!", cx, h * .148, u * 13, "#ff9a7a");
    if (P.noMotion && live) { g.globalAlpha = .9; if (!stick) text(sea ? "اسحبوا هنا عشان تسبحون" : "اسحبوا هنا عشان تتحركون", cx, h * .655, u * 6); g.globalAlpha = 1; if (stick) { g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = u * 1.4; g.beginPath(); g.arc(stick.x, stick.y, u * 18, 0, TAU); g.stroke(); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(stick.x + tx * u * 18, stick.y - ty * u * 18, u * 6, 0, TAU); g.fill(); } }
    if (hurt > 0) { g.fillStyle = "rgba(255,255,255," + hurt * .45 + ")"; g.fillRect(-20, -20, w + 40, h + 40); } g.restore();
  }
  function swimming() { st = "swim"; it = ""; warn = 0; cool = coolOf = 1; }
  return {
    motion: true,
    open(el) {
      P.bare(true); st = "rest"; it = ""; cool = 0; tx = ty = 0; stick = null; big = ""; bigTo = 0; cv = P.canvas(el, draw); for (const m of ["happy", "o", "cry", "joy", "neutral"]) face(m);
      cv.addEventListener("pointerdown", e => { const q = P.pt(e, cv); if (P.noMotion && q.y < q.h * .64) { stick = { id: e.pointerId, x: q.x, y: q.y }; return; } press(); });
      cv.addEventListener("pointermove", e => { if (!stick || e.pointerId !== stick.id) return; const q = P.pt(e, cv), d = P.u * 18; let x = (q.x - stick.x) / d, y = (stick.y - q.y) / d; const l = Math.hypot(x, y); if (l > 1) { stick.x += (x - x / l) * d; stick.y -= (y - y / l) * d; x /= l; y /= l; } tx = x; ty = y; });
      const end = e => { if (stick && e.pointerId === stick.id) { stick = null; tx = ty = 0; } }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
      off = M.peak(() => M.acc, { min: 11, end: .6, hold: 130, gap: 600, ref: [14, 22, 50] }, () => { if (st === "swim" && !P.noMotion) press(); });
    },
    close() { if (off) off(); off = null; }, center() { sx = sy = 0; }, touch() { tx = ty = 0; stick = null; },
    msg(m) {
      if (m.t !== "i") return; switch (m.k) {
        case "rest": if (st !== "res" || m.h !== "خلصت الجولة!") { st = "rest"; it = ""; warn = 0; } show(m.h, m.s, "#fff4e4", 6e4); feel("happy", 1); break;
        case "go": st = "go"; it = ""; cool = 0; bigTo = 0; show(m.b ? "رجعتوا!" : "يلا!", m.b ? "انتبهوا، هذي آخر مرة" : "", "#ffd23d", m.b ? 1500 : 700); P.vib([40, 40, 90]); feel("joy", 900); break;
        case "whale": show("الحوت جاكم!", "تمسّكوا..", "#ffd23d", 2400); feel("o", 1600); P.vib([20, 30, 40, 30, 80]); sfx.bubble(1); break;
        case "it": it = m.i || ""; if (it) { itT = itOf = m.s; cool = 0; P.vib([30, 30, 60]); sfx.magic(.8); feel("joy"); } break;
        case "hit": hurt = m.p; P.vib(m.p > .7 ? [70, 30, 60] : 35); sfx.punch(m.p * .8); feel("o"); break;
        case "warn": warn = Math.max(.6, m.s || 1); P.vib([25, 30, 25, 30, 25]); break;
        case "swim": swimming(); show("طحتوا!", m.w ? "الحوت بيرجّعكم!" : "ارموا ثلج على اللي فوق", "#ff9a7a", 2600); P.vib([140, 60, 200]); sfx.splash(1); feel("cry", 1800); break;
        case "say": if (st === "go") { show(m.h, m.s, "#ffd23d", 1700); P.vib([30, 40, 30]); } break;
        case "res": st = "res"; it = ""; warn = 0; place = m.pl; show(m.p ? "+" + m.p : "الجولة الجاية لكم!", m.ko ? "طيّحتوا " + m.ko : m.p ? "" : "", m.p ? "#ffd23d" : "#fff4e4", 6e4); feel(m.pl === 1 ? "joy" : "happy", 5000); if (m.pl === 1) { P.vib([60, 40, 60, 40, 200]); sfx.win(); } else P.vib(40); break;
      }
    },
    tick(dt) {
      let x = tx, y = ty; if (!P.noMotion && M.live()) { const q = M.tilt(); x = Math.sin(clamp(q.x, -1.2, 1.2)) / .36; y = Math.sin(clamp(q.y, -1.2, 1.2)) / .36; } let l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; } if (l < .07) x = y = 0; const k = 1 - Math.exp(-dt / .035); sx = lerp(sx, x, k); sy = lerp(sy, y, k); P.aim({ x: +sx.toFixed(2), y: +sy.toFixed(2) }, 25); if (cv) cv.paint(dt);
    },
  };
};
