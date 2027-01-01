// The phone is the steering wheel: turning it steers, the thumbs have gas, brake, nitro and the weapon. A phone that tells nothing about its movement steers with the thumb that has the gas.
import { pad, INK } from "./pickpad.js?v=1798834051";
import { CarArt } from "./carart.js?v=1798834051";
const U = n => "calc(var(--p)*" + n + ")", RIDES = ["رياضية", "جيب", "كلاسيك", "فورمولا"], ITEMS = { rocket: "صاروخ", oil: "زيت", shield: "درع", turbo: "توربو", bolt: "صاعقة", giant: "عملاق" }, KINDS = Object.keys(ITEMS), DEAD = .035, LOCK = .62;      // radians: what counts as straight on, and the full turn
const WHEEL = '<svg viewBox="0 0 100 100"><g fill="none" stroke="' + INK + '"><circle cx="50" cy="50" r="40" stroke-width="18"/><path d="M50 50L13 44M50 50L87 44M50 50V88" stroke-width="15" stroke-linecap="round"/></g><path d="M50 50L13 44M50 50L87 44M50 50V88" stroke="#8f8a9c" stroke-width="9" stroke-linecap="round"/><g fill="none" stroke-width="12"><circle cx="50" cy="50" r="40" stroke="#4a4450"/><path d="M12.400 36.300A40 40 0 0 0 12.400 63.700M87.600 36.300A40 40 0 0 1 87.600 63.700" stroke="var(--me)"/><path d="M43 10.600A40 40 0 0 1 57 10.600" stroke="#ffc23d"/></g><circle cx="50" cy="50" r="21" fill="#ffc23d" stroke="' + INK + '" stroke-width="4"/></svg>';
const CSS = `
.pp .gr4{flex:1;min-height:0;width:100%;display:grid;grid-template:1fr 1fr/1fr 1fr;gap:${U(3)}}.pp .gr4 button{position:relative;min-width:0;min-height:0;background:var(--card);color:var(--on);border:${U(1.2)} solid var(--line);border-radius:${U(7)};box-shadow:0 ${U(2)} 0 var(--drop);padding:0;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${U(3)}}.pp .gr4 button.on{background:var(--amber);color:var(--ink);transform:translateY(${U(1.4)});box-shadow:0 ${U(.6)} 0 var(--ink)}
.pp .gr4 .car{position:relative;width:88%;aspect-ratio:100/60}.pp .gr4 canvas{position:absolute;inset:0;width:100%;height:100%}.pp .gr4 .fa{position:absolute;width:30%}.pp .gr4 .fa svg{display:block;width:100%;height:auto}.pp .gr4 b{font:400 ${U(7.4)}/1 var(--display)}
.pp .dr{position:relative;flex:1;min-height:0;width:100%}.pp .in{position:absolute;inset:0;display:grid;direction:ltr;gap:${U(3)};grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) ${U(25)} ${U(25)} ${U(25)};grid-template-areas:"w w" "i g" "n g" "b g"}.pp .in.nw{grid-template-areas:"w w" "n g" "n g" "b g"}.pp .in.nw .itm{display:none}
.lie .pp .in,.lie .pp .in.nw{grid-template-columns:minmax(0,3fr) minmax(0,4fr) minmax(0,3fr);grid-template-rows:minmax(0,4fr) minmax(0,5fr);grid-template-areas:"i w n" "b w g"}.lie .pp .in.nw{grid-template-areas:"b w n" "b w g"}.lie .pp.tp .tk{font-size:${U(6.4)};min-width:${U(12)};padding:${U(1.4)} ${U(1.4)} ${U(.4)}}.lie .pp .gr4{grid-template:minmax(0,1fr)/repeat(4,minmax(0,1fr))}
.pp .k{position:relative;min-width:0;min-height:0;overflow:hidden;border:${U(1.3)} solid ${INK};border-radius:${U(7)};box-shadow:0 ${U(2.4)} 0 ${INK};font:400 ${U(10)}/1 var(--display);color:${INK};padding:0;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;direction:rtl}.pp .k.dn{transform:translateY(${U(1.8)});box-shadow:0 ${U(.6)} 0 ${INK}}.pp .k b{position:relative;font-weight:400}.pp .k small{position:relative;font:800 ${U(3.9)}/1.3 var(--text);padding:${U(1)} ${U(2)} 0}
.pp .gas{grid-area:g;background:#57d16b;font-size:${U(13)}}.pp .brk{grid-area:b;background:#ff6b5b;color:#fff4e4}.pp .brk.flip{background:#ffc23d;color:${INK}}.pp .nit{grid-area:n;background:#a9dcf2}.pp .nit i{position:absolute;inset:0;background:#35c8ff;transform-origin:50% 100%;transition:transform .15s}.pp .itm{grid-area:i;background:#d9cfc4;font-size:${U(6.4)}}.pp .itm.has{background:#fff4e4}.pp .itm canvas{width:${U(14)};height:${U(14)}}
.pp .wh{grid-area:w;position:relative;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center}.pp .rg{position:relative}.pp .rg>div{width:100%;height:100%}.pp .rg svg{display:block;width:100%;height:100%}.pp .pl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${INK};font:400 1em/.95 var(--display);pointer-events:none}.pp .pl b{font-weight:400}.pp .pl small{font:800 .28em/1 var(--text)}
.pp .up{position:absolute;left:0;right:0;top:8%;text-align:center;direction:rtl;font:400 ${U(11)}/1.05 var(--display);color:var(--amber);-webkit-text-stroke:${U(3)} ${INK};paint-order:stroke fill;pointer-events:none;animation:cup 1.3s forwards}.pp .up.bad{color:#ff8f80}@keyframes cup{0%{transform:scale(.4)}14%{transform:scale(1.1)}24%{transform:none}78%{opacity:1}100%{opacity:0}}`;

export default P => {
  const { clamp, lerp, M } = P, now = () => performance.now(), A = pad(P, CSS), NEW = { pl: 0, of: 0, lap: 1, laps: 0, ni: 0, it: "", ro: 0, air: 0, out: 0, done: 0 };
  let st = NEW, ride = 0, side = 0, zero = 0, s = 0, openAt = 0, rollAt = 0, drawn = null, slide = null, finger = 0, flat = 0, wheel = null, driveAt = 0; const held = { g: 0, b: 0, n: 0 };
  try { ride = clamp(parseInt(localStorage.getItem("carRide"), 10) || 0, 0, 3); } catch (_) { void _; }
  { let n = 0; const t = setInterval(() => { if (P.me) { P.act("ride", { n: ride }); n += 20; } if (++n > 42) clearInterval(t); }, 700); }      // the TV shows everybody's car in its menu already
  const touch = () => P.noMotion || !M.live() && now() - openAt > 2500;
  // how far the phone is turned like a steering wheel (+ to the right), upright or held sideways (side: 1 = its right edge is up; what counts is how it is really held, not how the page lies)
  function turned() { const [x, y] = M.u, a = side > 0 ? y : side < 0 ? -y : -x, c = side > 0 ? x : side < 0 ? -x : y, k = clamp((Math.hypot(x, y) - .35) / .25, 0, 1); return lerp(Math.asin(clamp(a, -1, 1)), Math.atan2(a, c), k * k * (3 - 2 * k)); }
  const real = () => { const [x, y] = M.u; return Math.abs(x) > .5 && Math.abs(x) > Math.abs(y) * 1.3 ? Math.sign(x) : 0; };
  function middle() { if (!M.ok && !M.seenM) return; side = real(); zero = clamp(turned(), -.16, .16); }
  let was = null; function lay() {      // the page was turned: the wheel gets its size anew, and straight on is what the hands hold now
    if (A.mode !== "drive") return; const how = P.lie + "|" + P.rot + "|" + real(); if (was !== how) { was = how; middle(); }
    const wh = A.$(".wh"), rg = A.$(".rg"), r = Math.min(wh.clientWidth, wh.clientHeight); rg.style.width = rg.style.height = r + "px"; rg.style.fontSize = r * .27 + "px";
  }
  function pop(text, cls = "") { const e = A.$(".wh"); if (!e || !text) return; const o = e.querySelector(".up"); if (o) o.remove(); const d = document.createElement("div"); d.className = "up " + cls; d.textContent = text; e.appendChild(d); }
  function item(k) { if (k === drawn) return; drawn = k; const g = A.$(".itm canvas").getContext("2d"); g.clearRect(0, 0, 160, 160); if (k) CarArt.item(g, k, 80, 80, 66); }
  function show() {
    if (A.mode !== "drive") return; const t = (q, x) => { const e = A.$(q); if (e && e.textContent !== x) e.textContent = x; }, has = st.it && !st.ro; t(".hd .tk", st.laps ? st.lap + "/" + st.laps : ""); t(".pl b", st.pl ? String(st.pl) : ""); t(".pl small", st.of > 1 ? "من " + st.of : "");
    A.$(".nit i").style.transform = "scaleY(" + st.ni / 20 + ")"; A.$(".itm").classList.toggle("has", !!has); t(".itm b", has ? ITEMS[st.it] : st.ro ? "" : "السلاح"); if (!st.ro) item(has ? st.it : ""); A.$(".brk").classList.toggle("flip", !!st.air); t(".brk b", st.air ? "شقلبة!" : "فرامل"); t(".gas small", touch() ? "وحرّكوا إبهامكم يمين ويسار" : ""); t(".hd small", st.out ? "طلعتوا من السباق" : st.done ? "خلصتوا!" : touch() ? "إبهامكم على البنزين يلفّ السيارة" : "لفّوا الجوال مثل الدركسون");
  }
  const EV = {
    bump: m => { P.vib(30 + 90 * (m.s || .3)); Snd.tone(140, 60, .12, "square", .15); }, spin: m => { P.flash("#ff5a5a", 260); P.vib([120, 40, 120, 40, 120]); Snd.tone(700, 120, .6, "sawtooth", .15); pop(m.text, "bad"); }, item: () => { P.flash("#57d16b", 200, .5); P.vib([30, 30, 60]); Snd.tone(880, 1320, .2, "triangle", .2); }, used: () => P.vib(25),
    boost: () => { P.flash("#8fe2ff", 180, .5); P.vib([40, 20, 100]); Snd.tone(200, 900, .5, "sawtooth", .12); }, air: () => P.vib([20, 30, 20]), last: m => { P.flash("#ff5a5a", 180); P.vib(70); Snd.tone(620, 620, .1, "square", .12); pop("باقي " + m.n, "bad"); }, lap: m => { Snd.tone(784, 1175, .25, "triangle", .16); P.vib(80); pop(m.text); }, done: m => { Snd.run([523, 659, 784, 1047], .1, "triangle", .15, .2, 0); P.vib([80, 40, 80, 40, 200]); pop(m.text); },
  };
  return A.page({
    motion: true, wide: "wheel",
    v: {
      garage(m) {
        const el = A.wrap(A.head("اختاروا سيارتكم", "كلها نفس السرعة") + '<div class="gr4">' + RIDES.map(n => '<button><div class="car"><div class="fa"></div><canvas width="300" height="180"></canvas></div><b>' + n + "</b></button>").join("") + "</div>", "", "garage"), B = [...el.querySelectorAll(".gr4 button")], mark = () => B.forEach((b, i) => b.classList.toggle("on", i === ride));
        B.forEach((b, i) => { const [x, y] = CarArt.seat[i], f = b.querySelector(".fa"), c = P.color || "#ffc23d"; CarArt.ride(b.querySelector("canvas").getContext("2d"), i, 0, 0, 3, c); f.style.left = x - 15 + "%"; f.style.top = (y - 21) / .6 + "%"; f.innerHTML = Faces.svg(P.look, c, { mood: "happy" }); P.press(b, () => { ride = i; try { localStorage.setItem("carRide", i); } catch (_) { void _; } mark(); P.act("ride", { n: i, ok: 1 }); P.vib(25); sfx.pop(1.2); }, () => {}); });
        mark(); if (m.s) A.clock(Math.max(.1, m.s - (m.ago || 0))); P.act("ride", { n: ride }); if (!m.again) P.vib([40, 40, 40]);
      },
      drive(m) {
        A.wrap(A.head("نيترو", "لفّوا الجوال مثل الدركسون") + '<div class="dr"><div class="in' + (m.w === 0 ? " nw" : "") + '"><div class="wh"><div class="rg"><div class="sp">' + WHEEL + '</div><div class="pl"><b></b><small></small></div></div></div><button class="k itm"><canvas width="160" height="160"></canvas><b></b></button><button class="k nit"><i></i><b>نيترو</b></button><button class="k brk"><b>فرامل</b></button><button class="k gas"><b>بنزين</b><small></small></button></div></div>', "tp", "drive"); wheel = A.$(".sp"); drawn = null; slide = null; held.g = held.b = held.n = 0;
        const gas = A.$(".gas"); P.press(gas, e => { held.g = 1; P.vib(10); slide = { x: P.pt(e, gas).x }; finger = 0; }, () => { held.g = 0; slide = null; finger = 0; }); gas.addEventListener("pointermove", e => { if (!slide) return; const x = P.pt(e, gas).x, r = P.u * 15, d = clamp(x - slide.x, -r, r); slide.x = x - d; finger = d / r; });
        P.press(A.$(".brk"), () => { held.b = 1; P.vib(12); }, () => { held.b = 0; }); P.press(A.$(".nit"), () => { held.n = 1; if (st.ni > 2) P.vib(25); else { P.vib([15, 30, 15]); Snd.tone(220, 160, .12, "square", .06); } }, () => { held.n = 0; }); P.press(A.$(".itm"), () => { if (st.it && !st.ro) P.act("item"); else P.vib(12); }, () => {}); P.press(A.$(".wh"), () => { P.act("horn"); P.vib(20); }, () => {});
        driveAt = now(); was = null; lay(); show();
      },
    },
    open() { openAt = now(); P.fits.add(lay); }, close() { P.fits.delete(lay); st = NEW; side = zero = s = finger = 0; slide = null; held.g = held.b = held.n = 0; }, center() { if (A.mode === "drive" && now() - driveAt > 1200) P.settle(); middle(); }, touch: show,
    msg(m) { if (m.t !== "b") return; if (m.k === "st") { st = m; show(); } else if (m.k === "ev" && EV[m.e]) EV[m.e](m); }, early(m) { if (m.t === "b" && m.k === "st") st = m; },
    tick(dt) {
      if (A.mode !== "drive") return; let want = finger; if (!touch()) { let a = turned() - zero; a = Math.atan2(Math.sin(a), Math.cos(a)); const n = Math.abs(a); want = n < DEAD ? 0 : Math.sign(a) * Math.min(1, (n - DEAD) / (LOCK - DEAD)); } s += (want - s) * (1 - Math.exp(-dt / .03));
      flat = Math.abs(s) > .2 ? 0 : flat + dt; P.aim({ s: +s.toFixed(2), g: held.g, b: held.b && (!held.g || flat > .3) ? 1 : 0, n: held.n, d: held.b });      // with the gas held the red button makes the car slide in a bend, and only brakes on a straight
      if (wheel) wheel.style.transform = "rotate(" + (s * 80).toFixed(1) + "deg)"; if (st.ro && now() - rollAt > 80) { rollAt = now(); item(KINDS[Math.floor(Math.random() * 6)]); }
    },
  });
};
