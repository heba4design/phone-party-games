// The phone is a laser stick. The ring on the TV goes where the phone points; a finger that stays on the button marks the beginning of a cut, letting go makes it.
// A phone without motion sensors shows the shape itself, and the finger draws the line across it.
import { pad, INK } from "./pickpad.js?v=1798834051";
import { Motion, remote } from "./remote.js?v=1798834051";

const U = n => "calc(var(--p)*" + n + ")", CSS = `
.pp .sl{position:relative;flex:1;min-height:0;width:100%;box-sizing:border-box;border:${U(1.1)} solid var(--line);border-radius:${U(7)};box-shadow:0 ${U(1.8)} 0 var(--drop);overflow:hidden;touch-action:none;background:radial-gradient(circle at 50% 38%,#8a4a20,#43200e 72%)}.pp .sl.risk{background:radial-gradient(circle at 50% 38%,#ff5a5a,#8e1022 76%)}
.pp .sl .up{position:absolute;left:0;right:0;top:12%;text-align:center;font:400 ${U(20)}/1 var(--display);color:var(--amber);-webkit-text-stroke:${U(3.6)} ${INK};paint-order:stroke fill;pointer-events:none;animation:slu 1s forwards cubic-bezier(.2,1.2,.4,1)}.pp .sl .up.lg{font-size:${U(12)}}.pp .sl .up.bad{color:#ff8f80}.pp .sl .up.ice{color:#bfeaff}@keyframes slu{0%{transform:translateY(40%) scale(.4)}22%{transform:translateY(-6%) scale(1.14)}34%{transform:translateY(-10%) scale(1)}76%{opacity:1}100%{transform:translateY(-34%);opacity:0}}`;
const TAP = 70, blank = () => ({ h: 3, f: 0, s: 0, n: 0, e: "", z: [1, 1], c: ["#f0384a", "#2f8f3a"], sh: [] });      // TAP: a finger shakes the phone, so the point counts from just before it (ms)

export default P => {
  const { clamp } = P, now = () => performance.now(), A = pad(P, CSS), tune = (l, gap, type = "triangle", v = .16) => Snd.run(l, gap, type, v, .2, 0), finger = { x: 0, y: 0 }, two = v => +v.toFixed(3);
  let area = null, art = null, g = null, W = 0, H = 0, t0 = 0, by = false, a0 = { x: 0, y: 0 }, frame = { x: 0, y: 0, w: 1, h: 1 }, risk = false, aimTo = "", go = -9999, openAt = 0, liveAt = 0, lookAt = 0, buzzAt = 0, line2 = "", sayTill = 0, cuts = 0, st = blank();
  // the sensors tell where the phone points; without them it is the place of the finger in the picture of the shape (f: 1). d: the finger is down
  const R = remote(Object.assign(Object.create(P), { aim: (o, hz) => P.aim(by ? { x: two(finger.x), y: two(finger.y), f: 1, d: t0 ? 1 : 0 } : { x: o.x, y: o.y, d: t0 ? 1 : 0 }, hz) }));
  const live = () => R.ok && P.M.live(), play = () => P.phase === "play" && !st.e, touch = () => P.noMotion || !live() && now() - Math.max(openAt, liveAt) > 3000, where = q => by ? { x: two(finger.x), y: two(finger.y), f: 1 } : { x: R.unit(q.x), y: R.unit(q.y) };

  // ---------------------------------------------------------------- pressing and letting go
  function pos(e) { const q = P.pt(e, area); finger.x = clamp((q.x - frame.x) / (frame.w / 2) * st.z[0], -1.1, 1.1); finger.y = clamp((q.y - frame.y) / (frame.h / 2) * st.z[1], -1.1, 1.1); }
  function down(e) { if (!play() || t0) return; if (by) pos(e); t0 = now(); risk = false; R.hold = true; a0 = { x: finger.x, y: finger.y }; P.act("down", where(R.at(TAP))); P.vib(20); Snd.tone(500, 800, .08, "sine", .12); meter(); }
  function letGo(quiet) { if (!t0) return; const q = R.at(TAP); t0 = 0; risk = false; R.hold = false; if (quiet) P.act("off"); else { P.act("up", where(q)); P.vib(14); } meter(); }

  // ---------------------------------------------------------------- what is written
  function up(text, cls = "") { if (!area) return; const o = area.querySelector(".up"); if (o) o.remove(); const e = document.createElement("div"); e.className = "up " + cls + (String(text).length > 5 ? " lg" : ""); e.textContent = text; e.dir = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr"; area.appendChild(e); }
  function say(text, ms = 1900) { sayTill = now() + ms; write(text); }
  function write(text) { if (text === line2) return; line2 = text; const e = A.$(".hd small"); if (e) e.textContent = text; }
  const basic = () => st.e === "won" ? "شبع الوحش!" : st.e === "lost" ? "خلصت القلوب" : st.e ? "خلصت الجولة" : by ? "ارسموا الخط بإصبعكم هنا" : "قصّوا بعيد عن المخلوق";
  function meter() { const e = A.$(".hd .tk"); if (e) e.textContent = st.f + "%"; if (area) area.classList.toggle("risk", !!(t0 && risk)); if (now() > sayTill) write(basic()); }

  // ---------------------------------------------------------------- the pictures
  const line = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function put(s, size, x, y, max, bold, lw) { if (!s) return; const f = q => bold ? "800 " + q + "px Tajawal, sans-serif" : q + "px Lalezar, sans-serif"; g.font = f(size); const m = g.measureText(s).width; if (m > max) { size *= max / m; g.font = f(size); } g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.lineJoin = "round"; g.strokeStyle = "rgba(28,13,5,.85)"; g.lineWidth = size * lw; g.strokeText(s, x, y); g.fillStyle = "#fff"; g.fillText(s, x, y); }
  function stick(t, on, u, c) {      // the laser stick, seen from behind: its beam goes up to the TV
    const cx = W / 2, rr0 = Math.min(W * .3, H * .215), ry = H * .665, bw = rr0 * 1.24, yb = ry - rr0 * 1.62, yn = yb - rr0 * .55, yt = yn - rr0 * .2, held = !!t0, shot = t - go < 420 ? 1 - (t - go) / 420 : 0, hot = held || shot > 0, bc = risk ? "#ff3b4e" : c; g.lineCap = "round"; g.lineJoin = "round";
    if (hot) { const f = 1 + Math.sin(t * .05) * .12 + shot; g.globalAlpha = .28; line([cx, yt], [cx, -20], rr0 * .62 * f, bc); g.globalAlpha = .55; line([cx, yt], [cx, -20], rr0 * .34 * f, bc); g.globalAlpha = 1; line([cx, yt], [cx, -20], rr0 * .18 * f, bc); line([cx, yt], [cx, -20], rr0 * .08 * f, "#fff"); for (let i = 0; i < 6; i++) { const q = (t * .0016 + i / 6) % 1; dot(cx + Math.sin(i * 2.4 + t * .004) * rr0 * .34, yt * (1 - q), rr0 * .045 * (1 - q * .5), "#fff"); } }
    else if (on) { g.globalAlpha = .4; g.setLineDash([u * .5, u * .8]); g.lineDashOffset = t * .02; line([cx, yt - u * .4], [cx, 0], u * .22, "#fff4e4"); g.setLineDash([]); g.globalAlpha = 1; }
    const q = g.createLinearGradient(cx - bw, 0, cx + bw, 0); q.addColorStop(0, "#3a1d10"); q.addColorStop(.35, "#8a5230"); q.addColorStop(1, "#43200e"); g.strokeStyle = INK; g.lineWidth = u * 1.1;
    g.fillStyle = hot ? "#fff" : "#cdd6e2"; rr(cx - bw * .17, yt, bw * .34, rr0 * .4, u * .4); g.stroke(); g.fill(); const s = g.createLinearGradient(cx - bw, 0, cx + bw, 0); s.addColorStop(.1, "#8e9bb0"); s.addColorStop(.4, "#f4f7fb"); s.addColorStop(.9, "#8492a8"); g.fillStyle = s; g.beginPath(); g.moveTo(cx - bw * .8, yb + 2); g.lineTo(cx - bw * .32, yn); g.lineTo(cx + bw * .32, yn); g.lineTo(cx + bw * .8, yb + 2); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = q; rr(cx - bw, yb, bw * 2, H, rr0 * .34); g.stroke(); g.fill(); g.fillStyle = c; g.fillRect(cx - bw + u * .5, yb + rr0 * .2, bw * 2 - u, rr0 * .2); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(cx - bw * .8, yb + rr0 * .5, bw * .13, H);
    const k = held ? .94 : on ? 1 + Math.sin(t * .006) * .018 : 1, r = rr0 * k; dot(cx, ry + rr0 * .07, r * 1.1, INK); dot(cx, ry, r * 1.02, INK); dot(cx, ry, r * .95, risk ? "#ff3b4e" : c); g.globalAlpha = held ? .5 : .32; dot(cx, ry, r * .84, INK); g.globalAlpha = 1; if (!held) { g.globalAlpha = .25; g.strokeStyle = "#fff"; g.lineWidth = r * .07; g.beginPath(); g.arc(cx, ry, r * .74, Math.PI * 1.15, Math.PI * 1.65); g.stroke(); g.globalAlpha = 1; }
    const T = !on ? st.e ? [st.e === "won" ? "شبعان!" : "استنوا", "شوفوا الشاشة"] : ["استعدوا", aimTo] : held ? risk ? ["استنوا!", "المخلوق على الخط"] : ["وجّهوا", "وفكّوا للقص"] : ["اضغطوا", "مطوّل عند الطرف"]; put(T[0], r * .56, cx, ry - r * .1, r * 1.6, false, .2); put(T[1], r * .25, cx, ry + r * .4, r * 1.56, true, .3);
  }
  function paper(t, on, u, c) {      // the shape itself: the finger draws on it
    const fw = Math.min(W * .94, H - u * 7.4), fh = fw, x0 = (W - fw) / 2, y0 = Math.max(u * .8, (H - u * 5.6 - fh) / 2); frame = { x: W / 2, y: y0 + fh / 2, w: fw, h: fh }; const at = (x, y) => [frame.x + x / st.z[0] * fw / 2, frame.y + y / st.z[1] * fh / 2]; g.lineJoin = g.lineCap = "round";
    rr(x0, y0, fw, fh, u * 1.2); g.fillStyle = "#23434e"; g.fill(); g.lineWidth = u * .5; g.strokeStyle = risk && t0 ? "#ffd9d9" : "#fff4e4"; g.stroke(); for (const q of st.sh) { g.beginPath(); for (let i = 0; i < q.length; i += 2) { const v = at(q[i] / 100, q[i + 1] / 100); i ? g.lineTo(...v) : g.moveTo(...v); } g.closePath(); g.fillStyle = st.c[0]; g.fill(); g.lineWidth = u * .6; g.strokeStyle = st.c[1]; g.stroke(); }
    if (t0) { const a = at(a0.x, a0.y), z = at(finger.x, finger.y), cc = risk ? "#ff3b4e" : c; line(a, z, u * .95, INK); g.setLineDash([u * .9, u * .8]); line(a, z, u * .5, risk ? "#ff8a94" : "#fff"); g.setLineDash([]); dot(a[0], a[1], u * .95, INK); dot(a[0], a[1], u * .65, cc); dot(z[0], z[1], u * 1.1, INK); dot(z[0], z[1], u * .8, cc); }
    else if (on && !cuts) { const q = (t % 2200) / 2200, e = Math.min(1, q * 1.5), a = at(-.66 * st.z[0], -.95), z = at(-.3 * st.z[0], .95), m = [a[0] + (z[0] - a[0]) * e, a[1] + (z[1] - a[1]) * e]; g.globalAlpha = q > .8 ? (1 - q) * 5 : 1; g.setLineDash([u * .9, u * .8]); line(a, m, u * .5, "#fff"); g.setLineDash([]); dot(m[0], m[1], u * 1.25, "rgba(255,255,255,.45)"); dot(m[0], m[1], u * .75, "#fff"); g.globalAlpha = 1; }
    const T = !on ? st.e ? "شوفوا الشاشة" : "استعدوا" : t0 ? risk ? "المخلوق على الخط!" : "فكّوا عشان تقصّون" : "ارسموا خط القص"; put(T, u * 2.5, W / 2, Math.min(H - u * 4, y0 + fh + u * 2.3), W * .92, false, .2);
  }
  function paint(ctx, w, h) {
    g = ctx; W = w; H = h; if (!W || !H) return; const t = now(), on = play(), u = Math.min(W / 17, H / 24); g.clearRect(0, 0, W, H); (by ? paper : stick)(t, on, u, P.color || "#ff922b");
    for (let i = 0; i < 3; i++) { const x = W / 2 + (1 - i) * u * 2.3, y = H - u * 1.5, s = u * .82 * (i === 0 && st.h === 1 ? 1 + Math.sin(t * .01) * .14 : 1); g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .9, y - s * 1.15, x, y - s * .45); g.bezierCurveTo(x + s * .9, y - s * 1.15, x + s * 1.5, y - s * .1, x, y + s * .9); g.lineWidth = s * .5; g.strokeStyle = INK; g.stroke(); g.fillStyle = i < st.h ? "#ff3d62" : "#8a6a58"; g.fill(); }
  }

  // ---------------------------------------------------------------- what the cut did
  function result(m) {
    if (m.r === "go") { go = now(); Snd.noise(.3, 3200, 900, .12, "bandpass"); Snd.tone(1200, 500, .28, "sawtooth", .05); }
    else if (m.r === "cut" || m.r === "big") { cuts++; const b = m.r === "big"; up("+" + m.pts); P.flash("#57d16b", 220, .3); P.vib(b ? [60, 30, 120] : 50); Snd.tone(600, 1200, .15, "triangle", .2); if (b) Snd.tone(1200, 1800, .15, "triangle", .15, .1); say(b ? "لقمة ضخمة!" : "لقمة للوحش!"); }
    else if (m.r === "hit") { if (t0) { t0 = 0; risk = false; R.hold = false; } up("لمسه الليزر!", "bad"); P.flash("#ff5a5a", 280); P.vib([150, 60, 200]); Snd.tone(220, 50, .4, "sawtooth", .22); say(m.h > 0 ? "باقي " + ["", "قلب واحد", "قلبين"][m.h] : "خلصت القلوب", 2500); meter(); }
    else if (m.r === "short") { Snd.noise(.12, 900, 2400, .1, "bandpass"); P.vib([20, 40, 20]); say(by ? "ارسموا خط يقطع الشكل من طرف لطرف" : "حرّكوا الجوال أكثر قبل ما تفكّون", 2600); }
    else if (m.r === "gift") { up("هدية!", "ice"); tune([784, 988, 1319, 1568], .06); P.vib([30, 30, 60]); say(m.tx, 2600); } else if (m.r === "won") { up("شبعان!"); tune([523, 659, 784, 1047], .1); P.vib([80, 40, 80, 40, 200]); } else if (m.r === "lost") { tune([523, 440, 349], .12); P.vib([200]); }
  }
  return A.page({
    motion: true,
    v: { cut(m) { if (t0) letGo(true); if (m.v) Motion.view = m.v; aimTo = m.mi || "وجّهوا لنص الشاشة"; line2 = basic(); const el = A.wrap(A.head(m.ti || "قصّ ولا تلمسه", line2) + '<div class="sl"></div>', "", "cut"); area = el.querySelector(".sl"); art = P.canvas(area, paint); P.press(area, down, () => letGo()); area.addEventListener("pointermove", e => { if (by && t0) pos(e); }); meter(); } },
    open() { openAt = now(); liveAt = 0; t0 = 0; cuts = 0; go = -9999; R.start(); }, close() { letGo(true); R.stop(); area = art = null; by = false; st = blank(); },
    center: () => R.middle(), touch: () => { if (!t0) by = touch(); if (A.mode === "cut") meter(); },
    msg(m) { if (m.t !== "b") return; if (m.k === "st") { st = m; if (m.e && t0) letGo(true); if (A.mode === "cut") meter(); } else if (m.k === "res") result(m); else if (m.k === "warn" && t0 && risk !== !!m.on) { risk = !!m.on; if (risk) { P.vib(28); buzzAt = now(); } meter(); } },      // the creature stands on the line right now
    early(m) { if (m.t === "b" && m.k === "st") st = m; },
    tick() {
      const t = now(); R.tick(); if (live()) liveAt = t; if (!t0 && by !== touch()) { by = touch(); if (A.mode === "cut") meter(); } if (A.mode !== "cut") { if (t0) letGo(true); return; } if (t0 && !play()) letGo(true); if (t0 && risk && t - buzzAt > 260) { buzzAt = t; P.vib(20); }
      if (t > sayTill && t > lookAt) { lookAt = t + 500; write(basic()); } if (art) art.paint();
    },
  });
};
