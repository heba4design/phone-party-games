// The phone is the racket. A swing hits the ball: its way picks the shot (upwards, downwards, flat), its strength the pace. The racket on the TV turns exactly like the phone.
// On the phone's start page this game has two buttons of its own: which hand holds the racket, and the phone that stands aside as a camera (tcam.html).
import { pad, INK } from "./pickpad.js?v=1798818600";
import { Motion, sensing } from "./remote.js?v=1798818600";

const U = n => "calc(var(--p)*" + n + ")", CSS = `
.pp .rk{position:relative;flex:1;min-height:0;width:100%;box-sizing:border-box;border:${U(1.1)} solid var(--line);border-radius:${U(7)};box-shadow:0 ${U(1.8)} 0 var(--drop);overflow:hidden;touch-action:none;background:radial-gradient(circle at 50% 30%,#22919a,#0e4450 74%)}.pp .rk.hot{background:radial-gradient(circle at 50% 30%,#e8641c,#611a07 74%)}
.pp .rk .up{position:absolute;left:0;right:0;top:20%;z-index:2;text-align:center;font:400 ${U(20)}/1 var(--display);color:var(--amber);-webkit-text-stroke:${U(3.6)} ${INK};paint-order:stroke fill;pointer-events:none;animation:rku .9s forwards cubic-bezier(.2,1.2,.4,1)}.pp .rk .up.lg{font-size:${U(14)}}.pp .rk .up.bad{color:#ff8f80}.pp .rk .up.top{color:#8dff9a}@keyframes rku{0%{transform:translateY(40%) scale(.4)}22%{transform:translateY(-6%) scale(1.14)}34%{transform:translateY(-10%) scale(1)}76%{opacity:1}100%{transform:translateY(-34%);opacity:0}}
.pp .rk .srv{position:absolute;left:50%;bottom:${U(4)};z-index:2;transform:translateX(-50%);white-space:nowrap;background:var(--amber);color:var(--ink);border:${U(1)} solid var(--ink);border-radius:${U(5)};padding:${U(2.2)} ${U(5)} ${U(1)};font:400 ${U(8)}/1.1 var(--display);opacity:0;pointer-events:none;transition:opacity .15s}.pp .rk .srv.on{opacity:1;animation:rks .8s ease-in-out infinite alternate}@keyframes rks{to{transform:translateX(-50%) scale(1.06)}}
#tnl{display:flex;justify-content:center;gap:${U(2.4)};flex:none;margin-top:${U(1)}}#tnl[hidden]{display:none}#tnl .pill{font-size:${U(3.9)};padding:${U(2)} ${U(3.6)}}#lob.s4 #tnl .pill{padding-block:${U(1.3)}}`;
const HINT = { rally: "أرجحوا لما تنطبق الدائرتين", serve: "أرجحوا الجوال للإرسال", touch: "اسحبوا بإصبعكم: لفوق، لتحت، جنب", fire: "ضربة النار جاهزة، أرجحوا بقوة!" };

export default P => {
  const { clamp } = P, now = () => performance.now(), A = pad(P, CSS), play = () => P.phase === "play", tune = (l, gap, type = "triangle", v = .16) => Snd.run(l, gap, type, v, .2, 0);
  let area = null, art = null, st = { h: 0, sv: 0, a: "0", b: "0", g: 0, f: 0 }, heat = 0, glow = 0, shown = 0, swingAt = -9999, swingWay = 1, openAt = 0, line2 = "", sayTill = 0, lookAt = 0, serveOn = false;
  let hand = ""; try { hand = localStorage.getItem("racketHand") === "L" ? "L" : ""; } catch (_) { void _; }

  // ---------------------------------------------------------------- the hand: where the racket points and how it is swung, in degrees and seconds, so every phone plays alike
  let fwd = null, cur = null, atO = 0, sent = null; const path = [];
  const turned = e => { const A = Motion.axes(e); return [0, 1, 2].map(i => [A[0][i], A[1][i], A[2][i]]); };      // [east, north, up] of the phone's right side, top and screen
  const heading = R => { const v = [R[0][1], R[1][1]], b = [-R[0][2], -R[1][2]], a = Math.hypot(...v) > .45 ? v : b, n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n]; };      // lying in the hand its top points at the TV; held upright its back does
  function onOrient(e) {
    if (e.beta == null || e.alpha == null) return; const t = now(), R = turned(e); cur = { R }; if (!fwd) fwd = heading(R);
    const dt = Math.min(.1, (t - atO) / 1000); atO = t; if (sw.speed < 140 && Math.hypot(R[0][1], R[1][1]) > .55) { const h = heading(R), k = dt * .035, x = fwd[0] + (h[0] - fwd[0]) * k, y = fwd[1] + (h[1] - fwd[1]) * k, n = Math.hypot(x, y) || 1; fwd = [x / n, y / n]; }      // very slowly "forward" follows the way the hand rests
    const see = c => [R[0][c] * fwd[1] - R[1][c] * fwd[0], R[0][c] * fwd[0] + R[1][c] * fwd[1], R[2][c]]; cur.d = see(1); cur.n = see(2); path.push({ t, r: cur.d[0], u: cur.d[2] }); while (path.length > 2 && t - path[0].t > 800) path.shift(); sw.orient(e);
  }
  const sw = Motion.swinger(s => {                       // the whole way of the racket: from just before the swing began until now
    let old = path[0]; for (const h of path) { if (h.t <= s.start - 60) old = h; else break; } const lat = cur && old ? cur.d[0] - old.r : 0, vert = cur && old ? cur.d[2] - old.u : 0; swing(s.power, lat, vert, now() - s.at, s.again, s.back);
  });
  const S = sensing(P, onOrient, e => sw.motion(e)), touch = () => P.noMotion || !S.ok && now() - openAt > 2500;
  function swing(power, lat, vert, ago, again, back) {
    if (!play() || A.mode !== "racket") return; if (!back) { shown = power; glow = 1; swingAt = now(); swingWay = Math.abs(lat) > .12 ? Math.sign(lat) : 1; } Snd.tone(900 * (.5 + power * .6), 180, .13, "sine", .05 + power * .06);
    const m = { power: +power.toFixed(2), lat: +lat.toFixed(2), vert: +vert.toFixed(2), ago: Math.round(ago) }; if (again) m.up = 1; if (back) m.back = 1; P.act("swing", m);
  }
  function aim() { if (!cur || !cur.d || !S.ok) return; const q = [...cur.d, ...cur.n].map(v => Math.round(v * 100)); if (!sent || q.some((v, i) => Math.abs(v - sent[i]) > 1)) sent = q; P.aim({ d: sent.slice(0, 3), n: sent.slice(3) }, 25); }      // at the same pace from every phone, and less when the hand rests
  // no motion sensors: the finger swings, in millimetres
  let fing = null; const down = e => { const q = P.pt(e, area); fing = [q.x, q.y, now()]; }, up2 = e => { if (!fing || S.ok) { fing = null; return; } const q = P.pt(e, area), mm = Motion.mm, dx = (q.x - fing[0]) / mm, dy = (fing[1] - q.y) / mm, s = Math.max(.05, (now() - fing[2]) / 1000), far = Math.hypot(dx, dy); fing = null; swing(far < 5 ? .5 : clamp(far / s / 420, .15, 1), Math.abs(dx) > 8 ? clamp(dx / 30, -1, 1) : 0, Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) * .6 ? clamp(dy / 25, -1, 1) : 0, 0); };

  // ---------------------------------------------------------------- what is written
  function up(text, cls = "") { if (!area) return; const o = area.querySelector(".up"); if (o) o.remove(); const e = document.createElement("div"); e.className = "up " + cls + (String(text).length > 7 ? " lg" : ""); e.textContent = text; area.appendChild(e); }
  function write(text) { if (text === line2) return; line2 = text; const e = A.$(".hd small"); if (e) e.textContent = text; } function say(text, ms = 1500) { sayTill = now() + ms; write(text); }
  const basic = () => touch() ? HINT.touch : st.sv ? HINT.serve : heat > .985 ? HINT.fire : HINT.rally;
  function meter() {
    const e = A.$(".hd .tk"); if (e) e.textContent = st.a === "أفضلية" ? "40+" : st.a; if (area) { area.classList.toggle("hot", heat > .985); const on = !!st.sv && play(); if (on !== serveOn) { serveOn = on; area.querySelector(".srv").classList.toggle("on", on); if (on) P.vib([35, 40, 35]); } } if (now() > sayTill) write(basic());
  }

  // ---------------------------------------------------------------- the picture: a racket that fills with fire, a little with every exact hit
  function paint(g, w, h, dt) {
    if (!w || !h) return; const t = now() / 1000, full = heat > .985, col = P.color || "#ff922b", ry = Math.min(h * .31, w * .5), rx = ry * .78, cx = w / 2, cy = ry + h * .07; glow = Math.max(0, glow - (dt || .016) * 1.8); g.clearRect(0, 0, w, h);
    const q = (now() - swingAt) / 1000, a = q < .5 ? swingWay * (q < .14 ? -.5 + q / .14 * 1.25 : .75 * (1 - (q - .14) / .36)) : Math.sin(t * 1.4) * .025; g.save(); g.translate(cx, h * 1.02); g.rotate(a); g.translate(0, cy - h * 1.02); const s = 1 + glow * .05 + (full ? Math.sin(t * 9) * .012 : 0); g.scale(s, s);
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = ry * .2; g.beginPath(); g.moveTo(-rx * .44, ry * .84); g.lineTo(0, ry * 1.42); g.lineTo(rx * .44, ry * .84); g.stroke(); g.strokeStyle = col; g.lineWidth = ry * .1; g.stroke();
    const end = h - cy + ry * .3; g.strokeStyle = INK; g.lineWidth = ry * .27; g.beginPath(); g.moveTo(0, ry * 1.42); g.lineTo(0, end); g.stroke(); g.strokeStyle = "#4a2a18"; g.lineWidth = ry * .19; g.stroke(); g.strokeStyle = "#7a4a2c"; g.lineWidth = ry * .025; for (let y = ry * 1.55; y < end; y += ry * .12) { g.beginPath(); g.moveTo(-ry * .08, y); g.lineTo(ry * .08, y + ry * .055); g.stroke(); }
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fillStyle = "#33160a"; g.fill(); g.clip(); const top = ry - 2 * ry * heat, G = g.createLinearGradient(0, ry, 0, -ry); G.addColorStop(0, "#ffd43b"); G.addColorStop(.6, "#ff7a1a"); G.addColorStop(1, "#ee3a12"); g.globalAlpha = .94; g.fillStyle = G; g.beginPath(); g.moveTo(-rx, ry); for (let x = -rx; x <= rx; x += 6) g.lineTo(x, top + (heat > .02 ? Math.sin(x * .07 + t * 5) * 6 + Math.sin(x * .13 - t * 7) * 4 : 4)); g.lineTo(rx, ry); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = "rgba(255,244,228," + (.42 + glow * .5) + ")"; g.lineWidth = Math.max(1.5, ry * .014); const gap = ry / 6; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(i * gap, -ry); g.lineTo(i * gap, ry); g.moveTo(-rx, i * gap); g.lineTo(rx, i * gap); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.strokeStyle = INK; g.lineWidth = ry * .19; g.stroke(); g.strokeStyle = full ? (Math.sin(t * 14) > 0 ? "#ffd43b" : "#ff5a1f") : col; g.lineWidth = ry * .115; g.stroke(); if (glow > 0) { g.globalAlpha = glow; g.strokeStyle = "#fff"; g.lineWidth = ry * .05; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * shown); g.stroke(); g.globalAlpha = 1; } g.restore();
  }

  // ---------------------------------------------------------------- what the swing did
  function hit(m) {
    const p = m.p || .5, exact = m.ok; heat = clamp(+m.heat || 0, 0, 1); glow = 1; shown = p; up(m.name || "ضربة!", m.fire ? "" : exact ? "top" : ""); P.flash(m.fire ? "#ff7a1a" : exact ? "#57d16b" : "#ffffff", 200, m.fire ? .6 : .28); P.vib(m.fire ? [90, 40, 160] : exact ? [35, 30, 70] : Math.round(30 + p * 110));
    Snd.tone(420 + p * 200, 130, .07, "triangle", .3); if (exact) tune([880, 1175], .07); if (m.fire) Snd.tone(110, 55, .5, "sawtooth", .16); say("القوة " + Math.round(p * 100) + "%"); meter();
  }
  function miss(m) { const late = m.why === "late"; up(late ? "متأخرين!" : "بدري!", "bad"); P.vib([25, 40, 25]); Snd.tone(300, 170, .16, "sine", .12); say(late ? "أرجحوا قبلها بشوي" : "انتظروا الكرة شوي", 1900); }

  // ---------------------------------------------------------------- two buttons on the start page
  const old = document.getElementById("tnl"); if (old) old.remove(); const row = document.createElement("div"); row.id = "tnl"; row.innerHTML = '<button class="pill lt"></button><button class="pill lt">كاميرا الملعب</button>'; const [hb, cb] = row.children; let told = null; const label = () => { hb.textContent = hand === "L" ? "اليد اليسرى ⇄" : "اليد اليمنى ⇄"; }; label();
  hb.onclick = () => { hand = hand === "L" ? "" : "L"; try { localStorage.setItem("racketHand", hand || "R"); } catch (_) { void _; } label(); told = null; care(); sfx.pop(1.2); P.vib(20); }; cb.onclick = () => { sfx.click(); P.vib(20); location.href = "tcam.html?v=1798818600"; };
  const how = document.getElementById("how"); if (how) how.after(row); const care = () => { const K = window.__pocket; if (K && K.game() && K.game() !== "tennis" || !row.isConnected && !document.getElementById("how")) { clearInterval(timer); row.remove(); return; } row.hidden = P.phase === "over"; if (P.me && told !== hand) { told = hand; if (hand || told !== null) P.act("hand", { v: hand || "R" }); } if (!P.me) told = null; }, timer = setInterval(care, 700);

  return A.page({
    motion: true,
    v: { racket(m) { heat = clamp(+st.h || 0, 0, 1); line2 = basic(); serveOn = false; const el = A.wrap(A.head(m.team ? "فريقكم واحد!" : "مضرب نار", line2) + '<div class="rk"><div class="srv">إرسالكم! أرجحوا</div></div>', "", "racket"); area = el.querySelector(".rk"); art = P.canvas(area, paint); P.press(area, down, up2); meter(); } },
    open() { openAt = now(); told = null; care(); S.start(); },
    close() { S.stop(); area = art = null; st = { h: 0, sv: 0, a: "0", b: "0", g: 0, f: 0 }; heat = 0; fing = null; },
    center() { if (cur) { fwd = heading(cur.R); path.length = 0; } }, touch() { if (A.mode === "racket") meter(); },
    msg(m) { if (m.t !== "b") return; if (m.k === "st") { st = m; heat = clamp(+m.h || 0, 0, 1); if (A.mode === "racket") meter(); } else if (A.mode !== "racket") return; else if (m.k === "hit") hit(m); else if (m.k === "miss") miss(m); },
    early(m) { if (m.t === "b" && m.k === "st") st = m; },
    tick(dt) { S.check(); if (A.mode !== "racket") return; aim(); if (now() > sayTill && now() > lookAt) { lookAt = now() + 400; meter(); } if (art) art.paint(dt); },
  });
};
