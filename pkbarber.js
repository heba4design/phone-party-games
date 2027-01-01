// The phone in the barber game: the monster's head fills the screen, the finger is the clipper or the spray. No sensors. What is cut is decided here (no delay), the TV gets the state of every tuft.
import { pad, INK } from "./pickpad.js?v=1798809820";
import { TUFTS, CUTS, shave, pack } from "./barbercore.js?v=1798809820";
const CLIP = .135, MIST = .24, N = TUFTS.length;      // how wide the two tools are, the head has radius 1. The spray is wide and never empty: a mistake is gone with one stroke
const ART = {
  1: '<path d="M13 21h22v17a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6z" fill="#fff"/><path d="M11 13h26v8H11zM14 13V6M20 13V6M26 13V6M33 13V6M24 28v7"/>',
  2: '<path d="M17 20h16v20a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="#fff"/><path d="M20 20v-7h10v7M20 13l-4-3M17 29h16"/><path d="M8 5l-3-2M8 10H4M8 15l-3 2" />',
};
export default P => {
  const U = n => "calc(var(--p)*" + n + ")", A = pad(P, `.pp.ba{gap:${U(2.4)};padding-bottom:calc(var(--p)*3.6 + env(safe-area-inset-bottom))}.pp.ba .hd{padding:${U(1.4)} ${U(2.8)} ${U(1.4)} ${U(1.4)};min-height:0;gap:${U(2.6)}}.wi{flex:none;width:var(--wi);height:var(--wi);border-radius:${U(4.4)};background:linear-gradient(#fff8e4,#ffd99a);border:${U(.8)} solid var(--ink);box-sizing:border-box}
  .bg{flex:1 1 0;min-height:0;width:100%;position:relative;touch-action:none}.bt{flex:none;display:flex;gap:${U(3)};width:100%}.bt button{position:relative;flex:1 1 0;min-width:0;height:${U(21)};display:flex;align-items:center;justify-content:center;gap:${U(1.6)};border:${U(1.2)} solid var(--ink);border-radius:${U(6)};background:rgba(255,244,228,.8);color:var(--ink);font:400 ${U(8.6)}/1 var(--display);padding:${U(1.4)} ${U(1)} 0;box-shadow:0 ${U(2.2)} 0 var(--ink);touch-action:none}.bt svg{flex:none;width:${U(12.5)};height:${U(12.5)};margin-top:${U(-1.4)};fill:none;stroke:var(--ink);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
  .bt button.on{transform:translateY(${U(1.7)});box-shadow:0 ${U(.5)} 0 var(--ink),inset 0 0 0 ${U(1)} #fff}.bt .cu.on{background:var(--amber)}.bt .sp.on{background:#57d16b}.pp.ba .go{font-size:${U(7.4)};padding:${U(3.2)} 0 ${U(2)}}`);
  const cut = new Uint8Array(N), now = () => performance.now() / 1000, touch = new Map(); let live = false, x = 0, y = .3, w = 0, end = 0, on = 0, tool = 1, t0 = 0, buzz = 0, cv = null, id = 0, col = ["#9a78ff", "#9a78ff", "#ffd9b8"], fx = [], mood = 0;
  // a head of radius R around (0, 0). has(i): this tuft still stands
  const head = (g, R, u, has, sad) => {
    g.fillStyle = INK; g.beginPath(); g.arc(0, 0, R + u * 1.1, 0, 7); g.fill(); g.fillStyle = col[2]; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.ellipse(0, R * .5, R * .48, R * .32, 0, 0, 7); g.fill();
    if (sad) { g.strokeStyle = "#7a1f2a"; g.lineWidth = R * .05; g.lineCap = "round"; g.beginPath(); g.arc(0, R * .72, R * .2, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } else { g.fillStyle = "#7a1f2a"; g.beginPath(); g.arc(0, R * .43, R * .2, 0, Math.PI); g.closePath(); g.fill(); }
    for (let i = 0; i < N; i++) { const [a, b] = TUFTS[i], px = a * R, py = -b * R; if (has(i)) { g.fillStyle = INK; g.beginPath(); g.arc(px, py, R * .078, 0, 7); g.fill(); g.fillStyle = b + Math.sin(i * 5.1) * .1 > .25 ? col[0] : col[1]; g.beginPath(); g.arc(px, py - R * .008, R * .062, 0, 7); g.fill(); } else { g.fillStyle = "rgba(120,80,60,.3)"; g.beginPath(); g.arc(px, py, Math.max(.6, R * .014), 0, 7); g.fill(); } }
  };
  const size = (W, H) => ({ R: Math.min(W * .478, H * .478), cx: W / 2, cy: H / 2 });
  const draw = (g, W, H) => {
    const u = P.u, { R, cx, cy } = size(W, H); g.clearRect(0, 0, W, H); g.save(); g.translate(cx + w * R, cy); g.rotate(-w * .5); head(g, R, u, i => !cut[i], mood); g.restore();
    for (const f of fx) { g.globalAlpha = Math.max(0, Math.min(1, f.l * (f.m ? 1.6 : 3))); g.fillStyle = f.c; g.beginPath(); if (f.m) g.arc(f.x, f.y, f.r * (1.6 - f.l), 0, 7); else g.ellipse(f.x, f.y, f.r, f.r * .5, f.a, 0, 7); g.fill(); } g.globalAlpha = 1;
    // the tool under the finger
    for (const q of touch.values()) { const r = (tool === 2 ? MIST : CLIP) * R, px = cx + q.x * R, py = cy - q.y * R; g.lineWidth = u * 1.5; g.strokeStyle = INK; g.fillStyle = tool === 2 ? "rgba(87,209,107,.34)" : "rgba(255,194,61,.34)"; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke(); g.lineWidth = u * .6; g.strokeStyle = "#fff"; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke(); }
  };
  // one point of a stroke
  const act = (X, Y) => { const n = shave(cut, X, Y, tool, tool === 2 ? MIST : CLIP), e = A.$(".bg"); if (!e) return n; const { R, cx, cy } = size(e.clientWidth, e.clientHeight), px = cx + (X + w) * R, py = cy - Y * R; if (tool === 2) { if (fx.length < 70) for (let i = 0; i < 2; i++) { const a = Math.random() * 7, d = Math.random() * MIST * R; fx.push({ m: 1, x: px + Math.cos(a) * d, y: py + Math.sin(a) * d, vx: 0, vy: -10, r: R * .07, l: .6, c: Math.random() < .5 ? "rgba(255,255,255,.6)" : "rgba(170,255,190,.6)" }); } } else for (let i = 0; i < Math.min(3, n) && fx.length < 70; i++) fx.push({ x: px, y: py, vx: (Math.random() - .5) * R * 1.6, vy: -R * (.3 + Math.random() * .8), r: R * .05, a: Math.random() * 3, l: .8, c: Math.random() < .5 ? col[0] : col[1] }); return n; };
  const work = dt => {
    const t = now(), left = end - t, rest = left < 9 ? (9 - Math.max(0, left)) / 9 : 0; mood = rest > .35 ? 1 : 0; w = rest ? Math.sin(t * 5.2) * .1 * rest + Math.sin(t * 8.7) * .04 * rest : 0; on = touch.size ? tool : 0; let n = 0; for (const q of touch.values()) { x = P.clamp(q.x - w, -1.25, 1.25); y = q.y; n += act(x, y); }
    if (on) { buzz -= dt; if (buzz <= 0) { buzz = .09; if (on === 1) { Snd.tone(125, 118, .1, "sawtooth", .035, 0, { lp: 620 }); P.vib(n ? 22 : 8); if (n) Snd.noise(.05, 3200, 2000, .07, "bandpass"); } else { Snd.noise(.1, 5200, 4200, .07, "highpass"); if (n) P.vib(8); } } }
    P.aim({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, o: on, w: Math.round(w * 100) / 100, b: pack(cut) }, 20); if (left < -.6) live = false;
  };
  const setTool = k => { tool = k; A.$(".cu").classList.toggle("on", k === 1); A.$(".sp").classList.toggle("on", k === 2); };
  const wish = name => { const c = A.$(".wi"), f = (CUTS.find(q => q.n === name) || CUTS[0]).f, k = Math.min(2.5, devicePixelRatio || 1), s = c.clientWidth; c.width = c.height = Math.round(s * k); const g = c.getContext("2d"); g.scale(k, k); g.translate(s / 2, s / 2); head(g, s * .44, P.u * .5, i => f(TUFTS[i][0], TUFTS[i][1])); };
  const page = A.page({
    motion: false, open() { live = false; }, close() { live = false; cv = null; touch.clear(); },
    v: { cut(m) {
      if (m.r !== id || !m.again) cut.fill(0); id = m.r; if (m.c) col = m.c; touch.clear(); fx = []; x = 0; y = .3; w = 0; mood = 0;
      // the picture of the wished cut is here too, as large as the height of the phone allows: whoever cuts looks at the phone and not at the TV
      const root = A.wrap('<div class="hd"><canvas class="wi"></canvas><b>' + A.esc(m.w) + '<small>احلقوه لين يصير مثل الصورة</small></b><div class="tk"></div></div><div class="bg"></div><div class="bt"><button type="button" class="cu"><svg viewBox="0 0 48 48">' + ART[1] + '</svg>المكينة</button><button type="button" class="sp"><svg viewBox="0 0 48 48">' + ART[2] + '</svg>الرشّة</button></div><button type="button" class="go gy dn2">نعيماً! خلصت</button>', "ba", "cut"); root.style.setProperty("--wi", U(P.clamp(P.H / P.u * .32 - 30, 20, 36)));
      wish(m.w); end = now() + m.s - (m.ago || 0); t0 = now(); A.clock(m.s - (m.ago || 0)); live = true; if (m.again) P.act("head"); else P.vib([60, 40, 60]);
      const e = A.$(".bg"); cv = P.canvas(e, draw); const pt = ev => { const q = P.pt(ev, e), { R } = size(q.w, q.h); return { x: (q.x - q.w / 2) / R, y: -(q.y - q.h / 2) / R }; }, up = ev => touch.delete(ev.pointerId);
      e.addEventListener("pointerdown", ev => { ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch (_) {} if (!live) return; const q = pt(ev); touch.set(ev.pointerId, q); act(q.x - w, q.y); });
      e.addEventListener("pointermove", ev => { const o = touch.get(ev.pointerId); if (!o || !live) return; const q = pt(ev), n = Math.ceil(Math.hypot(q.x - o.x, q.y - o.y) / .07); for (let i = 1; i < n; i++) act(o.x + (q.x - o.x) * i / n - w, o.y + (q.y - o.y) * i / n); touch.set(ev.pointerId, q); }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) e.addEventListener(k, up);
      for (const [s, k] of [[".cu", 1], [".sp", 2]]) A.press(s, () => { setTool(k); P.vib(18); sfx.click(k === 1 ? 1 : 1.3); }); setTool(1); A.press(".dn2", () => { if (now() - t0 < 4) { P.toast("بهالسرعة؟ كمّلوا شوي"); return; } if (!live) return; P.aim({ x, y, o: 0, w: 0, b: pack(cut) }, 999); P.act("done"); live = false; touch.clear(); });
    } },
    msg(m) { if (m.t !== "f") return; if (m.k === "stop") { if (live) { P.aim({ x, y, o: 0, w: 0, b: pack(cut) }, 999); } live = false; touch.clear(); } else if (m.k === "head" && typeof m.b === "string") for (let i = 0; i < N; i++) cut[i] = m.b[i] === "1" ? 1 : 0; },
    tick(dt) { if (A.mode !== "cut") return; if (live) work(dt); for (const f of fx) { f.l -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.m) f.vy += 900 * dt; } fx = fx.filter(f => f.l > 0); if (cv && cv.isConnected) cv.paint(dt); },
  }); page.tool = { get cut() { return cut; }, get live() { return live; }, to(a, b, o) { if (o && o !== tool) setTool(o); touch.set("test", { x: a, y: b }); }, up() { touch.delete("test"); }, get x() { return x; }, get y() { return y; }, done() { P.act("done"); live = false; } }; return page;
};
