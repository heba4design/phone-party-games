// The phone is a bow. The mark on the TV goes where the phone points; a finger that stays on the bow pulls the string, letting go shoots.
import { pad, INK } from "./pickpad.js?v=1798834051";
import { Motion, remote } from "./remote.js?v=1798834051";

const U = n => "calc(var(--p)*" + n + ")", CSS = `
.pp .bw{position:relative;flex:1;min-height:0;width:100%;box-sizing:border-box;border:${U(1.1)} solid var(--line);border-radius:${U(7)};box-shadow:0 ${U(1.8)} 0 var(--drop);overflow:hidden;touch-action:none;background:radial-gradient(circle at 50% 38%,#8a4a20,#43200e 72%)}.pp .bw.hot{background:radial-gradient(circle at 50% 38%,#d8521a,#5a1c08 72%)}
.pp .bw .up{position:absolute;left:0;right:0;top:17%;text-align:center;font:400 ${U(21)}/1 var(--display);color:var(--amber);-webkit-text-stroke:${U(3.6)} ${INK};paint-order:stroke fill;pointer-events:none;animation:bwu .9s forwards cubic-bezier(.2,1.2,.4,1)}.pp .bw .up.lg{font-size:${U(13)}}.pp .bw .up.bad{color:#ff8f80}.pp .bw .up.ice{color:#bfeaff}@keyframes bwu{0%{transform:translateY(40%) scale(.4)}22%{transform:translateY(-6%) scale(1.14)}34%{transform:translateY(-10%) scale(1)}76%{opacity:1}100%{transform:translateY(-34%);opacity:0}}`;
const TAP = 70, SHAKY = 2400;      // letting go shakes the phone, so the point counts from just before it; when the arm begins to tremble (ms)
// every colour of the target has its own sound and its own feeling
const RING = [["الأبيض", [294], "sine", 40], ["الأسود", [330, 330], "square", [50, 40, 50]], ["الأزرق", [523, 659], "sine", 90], ["الأحمر", [659, 784, 988], "triangle", [80, 50, 80]], ["الأصفر", [784, 988, 1175, 1568], "triangle", [100, 50, 100, 50, 160]]];

export default P => {
  const { clamp } = P, now = () => performance.now(), A = pad(P, CSS), R = remote(P), tune = (l, gap, type = "triangle", v = .16) => Snd.run(l, gap, type, v, .2, 0);
  let area = null, art = null, g = null, W = 0, H = 0, t0 = 0, pull = 0, loose = -9999, freeAt = 0, waitMs = 500, full = 750, quarter = 0, trembleAt = 0, told = true, openAt = 0, lookAt = 0, line2 = "", sayTill = 0, hint = "", creak = null, st = { a: -1, r: 0, h: 0, w: .5, n: 1, s: 0 };
  const play = () => P.phase === "play", none = () => st.a === 0, touch = () => P.noMotion || !R.live && now() - openAt > 2500;

  // ---------------------------------------------------------------- sounds of the bow: the string creaks while it is pulled, higher with the tension
  function creakOn() { const ac = Snd.ac; if (!ac || Snd.muted || ac.state !== "running") return; const o = ac.createOscillator(), f = ac.createBiquadFilter(), k = ac.createGain(), l = ac.createOscillator(), lk = ac.createGain(); o.type = "sawtooth"; o.frequency.value = 70; f.type = "bandpass"; f.frequency.value = 500; f.Q.value = 5; k.gain.value = 0; l.frequency.value = 23; lk.gain.value = .05; l.connect(lk).connect(k.gain); o.connect(f).connect(k).connect(ac.destination); o.start(); l.start(); k.gain.setTargetAtTime(.1, ac.currentTime, .05); creak = { o, f, k, l, ac }; }
  function creakTo(p) { if (!creak) return; creak.o.frequency.setTargetAtTime(70 + p * 95, creak.ac.currentTime, .05); creak.f.frequency.setTargetAtTime(500 + p * 1000, creak.ac.currentTime, .05); }
  function creakOff() { if (!creak) return; const c = creak; creak = null; c.k.gain.setTargetAtTime(0, c.ac.currentTime, .02); setTimeout(() => { try { c.o.stop(); c.l.stop(); } catch (_) { void _; } }, 200); }

  // ---------------------------------------------------------------- pulling and letting go
  function down() {
    if (!play() || t0) return; if (none()) { up("خلصت أسهمكم", "bad"); P.vib([30, 40, 30]); return; } if (now() < freeAt) { P.vib(12); return; }
    t0 = now(); quarter = 0; trembleAt = 0; P.act("draw"); P.vib(16); creakOn();
  }
  function letGo(quiet) {
    if (!t0) return; const held = now() - t0, power = clamp(held / full, .05, 1), shaky = clamp((held - SHAKY) / 2000, 0, 1), q = R.live ? R.at(TAP) : R; t0 = 0; creakOff(); if (quiet) { P.act("undraw"); return; }
    P.act("shoot", { power: +power.toFixed(2), shaky: +shaky.toFixed(2), x: R.unit(q.x), y: R.unit(q.y) }); loose = now(); freeAt = loose + waitMs; told = false;
    Snd.tone(280 + power * 140, 85, .32, "triangle", .3); Snd.noise(.16, 3200, 900, .22); Snd.tone(90, 50, .12, "sine", .3); P.vib(Math.round(45 + power * 65));
  }

  // ---------------------------------------------------------------- what is written
  function up(text, cls = "") { if (!area) return; const o = area.querySelector(".up"); if (o) o.remove(); const e = document.createElement("div"); e.className = "up " + cls + (String(text).length > 5 ? " lg" : ""); e.textContent = text; e.dir = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr"; area.appendChild(e); }
  function say(text, ms = 1600) { sayTill = now() + ms; write(text); }
  function write(text) { if (text === line2) return; line2 = text; const e = A.$(".hd small"); if (e) e.textContent = text; }
  const basic = () => none() ? "ننتظر الباقين" : touch() ? "اسحبوا إصبعكم وهو ضاغط عشان توجّهون" : hint;
  function meter() { const e = A.$(".hd .tk"); if (e) e.textContent = st.s; if (area) area.classList.toggle("hot", !!st.h); waitMs = Math.max(60, st.w * 1000); full = st.w < .2 ? 412 : 750; if (now() > sayTill) write(basic()); }

  // ---------------------------------------------------------------- the picture of the bow: seen from behind, the arrow points at the TV
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
  function arrow(x, y, len, u, c) { line([[x, y], [x, y - len]], u * .5, "#5a3014"); line([[x, y], [x, y - len]], u * .3, "#e0ae70"); g.fillStyle = "#eef2f8"; g.strokeStyle = "#3a2010"; g.lineWidth = u * .12; g.lineJoin = "round"; g.beginPath(); g.moveTo(x, y - len - u * 1.5); g.lineTo(x + u * .7, y - len + u * .25); g.lineTo(x, y - len - u * .1); g.lineTo(x - u * .7, y - len + u * .25); g.closePath(); g.fill(); g.stroke(); for (const s of [-1, 1]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - u * 2.4); g.lineTo(x + s * u * .85, y - u * 1.6); g.lineTo(x + s * u * .85, y + u * .1); g.lineTo(x, y - u * .5); g.closePath(); g.fill(); g.stroke(); } }
  function feel(t) {      // while the string is pulled, and when the next arrow is there
    if (t0) { const held = t - t0, k = clamp(held / full, 0, 1), q = Math.floor(k * 4); creakTo(k); if (q > quarter) { quarter = q; P.vib(q === 4 ? 45 : 8 + q * 8); if (q === 4) Snd.tone(1250, 1250, .05, "square", .05); } if (held > SHAKY && t - trembleAt > 130) { trembleAt = t; P.vib(12 + Math.random() * 18); } }
    else if (!told && t >= freeAt) { told = true; if (play() && !none()) { P.vib(18); Snd.noise(.05, 2500, 2500, .12, "highpass"); Snd.tone(700, 950, .07, "triangle", .08, .03); } }
  }
  function paint(ctx, w, h) {
    g = ctx; W = w; H = h; if (!W || !H) return; const t = now(), held = t0 ? t - t0 : 0, c = P.color || "#ff922b", on = play();
    const since = t - loose, k = t0 ? clamp(held / full, 0, 1) : 0; pull = t0 ? k : since < 160 ? Math.sin(since / 160 * Math.PI * 3) * .12 * (1 - since / 160) : 0; const shake = held > SHAKY ? Math.min(1, (held - SHAKY) / 1500) : 0;
    g.clearRect(0, 0, W, H); const u = Math.min(W / 17, H / 24), cx = W / 2 + (shake ? Math.sin(t * .09) * u * .22 * shake : 0), gy = H * .33, half = Math.min(W * .43, u * 7.6), tip = [half - pull * u * 1.1, gy + u * (2.1 + pull * 1.5)], rest = tip[1], nock = [cx, rest + Math.max(0, pull) * Math.min(H * .33, u * 7.6) + Math.min(0, pull) * u * 2];
    const ready = on && !t0 && t >= freeAt && !none(), load = on && t < freeAt ? clamp(since / waitMs, 0, 1) : 1, ry = H * .7, rr = Math.min(W * .27, H * .2), col = shake ? "#ff5a5a" : k >= 1 ? "#7dffa0" : "#ffc23d"; if (!t0) nock[1] = Math.min(nock[1], ry);
    // the ring that fills while pulling
    g.lineCap = "round"; g.lineWidth = u * .95; g.strokeStyle = "rgba(255,244,228,.16)"; g.beginPath(); g.arc(cx, ry, rr, 0, 7); g.stroke(); const part = t0 ? k : load < 1 ? load : 0; if (part > 0) { g.strokeStyle = t0 ? col : "rgba(255,244,228,.7)"; g.beginPath(); g.arc(cx, ry, rr, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2); g.stroke(); }
    g.fillStyle = t0 ? "rgba(255,255,255,.14)" : ready ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.14)"; g.beginPath(); g.arc(cx, ry, (rr - u * .9) * (ready ? 1 + Math.sin(t * .006) * .03 : 1), 0, 7); g.fill();
    // string, arrow, bow
    line([[cx - tip[0], tip[1]], nock, [cx + tip[0], tip[1]]], u * .2, "#fff6e4");
    if (on && !none() && (t0 || load > .55 || since > 9000)) { const come = t0 ? 0 : (1 - clamp((load - .55) / .45, 0, 1)) * u * 5; for (const q of st.n > 1 ? [-1, 1, 0] : [0]) { g.save(); g.translate(nock[0], nock[1] + come); g.rotate(q * .17); arrow(0, 0, H * .3 + u * 1.2, u, st.h ? "#ff7a1a" : c); g.restore(); } } else if (since < 220) { g.globalAlpha = 1 - since / 220; arrow(cx, nock[1] - since * H * .006, H * .3, u, c); g.globalAlpha = 1; }
    for (const s of [-1, 1]) for (const [w2, c2] of [[u * 1.25, INK], [u * .85, c], [u * .25, "rgba(255,255,255,.45)"]]) { g.strokeStyle = c2; g.lineWidth = w2; g.lineCap = "round"; g.beginPath(); g.moveTo(cx + s * u * 1.1, gy); g.bezierCurveTo(cx + s * half * .5, gy - u * (2 - pull * .8), cx + s * half * .82, gy - u * (.4 - pull * 1.2), cx + s * tip[0], tip[1]); g.stroke(); }
    line([[cx - u * 1.25, gy], [cx + u * 1.25, gy]], u * 1.7, INK); line([[cx - u * 1.25, gy], [cx + u * 1.25, gy]], u * 1.25, "#8a5230"); for (const s of [-1, 1]) line([[cx + s * u * 1.5, gy - u * .45], [cx + s * u * 1.5, gy + u * .45]], u * .35, "#ffc23d");
    const txt = !on ? ["استعدوا", touch() ? "التوجيه بإصبعكم" : "وجّهوا لنص الشاشة"] : none() ? ["خلصت أسهمكم", "ننتظر الباقين"] : t0 ? shake ? ["فكّوا!", "يدكم ترجف.."] : k >= 1 ? ["فكّوا!", "قوة كاملة"] : ["شدّوا..", Math.round(k * 100) + "%"] : load < 1 ? [waitMs > 900 ? ((freeAt - t) / 1000).toFixed(1) : "", "سهم جديد"] : ["اضغطوا", "مطوّل وفكّوا"];
    g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = "#fff"; g.lineJoin = "round"; g.strokeStyle = "rgba(28,13,5,.8)"; const mw = rr * 1.75, put = (s, size, y, font, lw) => { if (!s) return; g.font = font(size); const m = g.measureText(s).width; if (m > mw) { size *= mw / m; g.font = font(size); } g.lineWidth = size * lw; g.strokeText(s, cx, y); g.fillText(s, cx, y); }; put(txt[0], rr * .56, ry - rr * .08, s => s + "px Lalezar, sans-serif", .2); put(txt[1], rr * .25, ry + rr * .42, s => "800 " + s + "px Tajawal, sans-serif", .3);
    if (st.r > 0 && on) for (let i = 0; i < 4; i++) { const x = cx + (i - 1.5) * u * 1.7, y = H - u * 1.3; g.fillStyle = i < Math.min(st.r, 4) ? st.h ? "#ff7a1a" : "#ffc23d" : "rgba(255,244,228,.2)"; g.beginPath(); g.moveTo(x, y - u * .85); g.bezierCurveTo(x + u * .8, y - u * .1, x + u * .7, y + u * .7, x, y + u * .7); g.bezierCurveTo(x - u * .7, y + u * .7, x - u * .8, y - u * .1, x, y - u * .85); g.fill(); }
  }

  // ---------------------------------------------------------------- what the arrow did
  function hit(m) {
    if (m.bad) { up(m.pts, "bad"); Snd.tone(330, 90, .5, "sawtooth", .14); P.vib([150, 60, 200]); P.flash("#ff5a5a", 260); say(m.label); return; }
    if (m.kind === "gift") { up("هدية!", "ice"); tune([784, 988, 1319, 1568], .06); P.vib([30, 30, 60]); say(m.label, 2600); return; }
    if (m.pts <= 0) { Snd.noise(.4, 900, 900, .15, "bandpass"); Snd.tone(500, 200, .35, "sine", .05); P.vib([20, 60, 20]); say(m.label || "طاش!"); return; }
    if (m.kind === "shield" || m.kind === "foe") { Snd.noise(.09, 700, 700, .32); Snd.tone(240, 120, .1, "square", .07); P.vib(45); say(m.label); return; }
    up("+" + m.pts); P.flash("#57d16b", 220, .3); Snd.noise(.08, 500, 500, .32); if (m.gold) { tune([1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637], .05, "sine", .14); P.vib([60, 40, 60, 40, 60, 40, 300]); say(m.label || "ذهبي!", 2400); return; }
    const r = RING[m.ring ? Math.min(4, Math.ceil(m.ring / 2) - 1) : 3]; tune(r[1], .08, r[2], .17); P.vib(m.bull ? [60, 40, 60, 40, 250] : r[3]); if (m.bull) tune([2093, 2637, 3136], .07, "sine", .1); say(m.label || (m.ring ? r[0] + "!" : "إصابة!"));
  }
  return A.page({
    motion: true,
    v: { bow(m) { if (m.v) Motion.view = m.v; hint = m.wall ? "كلكم سوا: احموا السور!" : "العلامة تمشي وين ما وجّهتوا"; line2 = basic(); const el = A.wrap(A.head(m.ti || "بالنص!", line2) + '<div class="bw"></div>', "", "bow"); area = el.querySelector(".bw"); art = P.canvas(area, paint); P.press(area, down, () => letGo()); R.finger(area); meter(); } },
    open() { openAt = now(); t0 = 0; loose = -9999; freeAt = 0; told = true; R.start(); },
    close() { letGo(true); creakOff(); R.stop(); area = art = null; st = { a: -1, r: 0, h: 0, w: .5, n: 1, s: 0 }; },
    center: () => R.middle(), touch: () => { if (A.mode === "bow") meter(); },
    msg(m) { if (m.t !== "b") return; if (m.k === "st") { st = m; if (A.mode === "bow") meter(); } else if (m.k === "hit") hit(m); else if (m.k === "gate") { P.flash("#ff5a5a", 320); P.vib([90, 40, 90]); up("السور!", "bad"); say("ضربوا السور! باقي " + m.hearts, 2200); } },
    early(m) { if (m.t === "b" && m.k === "st") st = m; },
    tick() { R.tick(); if (A.mode !== "bow") { if (t0) letGo(true); return; } if (t0 && !play()) letGo(true); feel(now()); if (now() > sayTill && now() > lookAt) { lookAt = now() + 500; write(basic()); } if (art) art.paint(); },
  });
};
