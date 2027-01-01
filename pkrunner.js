// The phone of «نيون 360», upright or sideways: left and right for the left thumb, jump and slide for the right one. They act when they are touched, not when they are let go.
// The same surface takes swipes as well: left, right, up, down, one after the other without lifting the finger.
import { pad } from "./pickpad.js?v=1798834051";

const U = n => "calc(var(--p)*" + n + ")", CSS = `
.pp .tb{flex:none;display:flex;align-items:center;gap:${U(2.4)};width:100%;font:400 ${U(6)}/1 var(--display)}.pp .tb b{font-weight:400;padding-top:${U(1)};-webkit-text-stroke:${U(1.3)} var(--ink);paint-order:stroke fill}.pp .tb .br{flex:1;width:auto}.pp .tb .br i{background:#52ff8f;transform:scaleX(0);transition:transform .2s}.pp .tb.on .br i{animation:rnb .25s infinite alternate}@keyframes rnb{to{background:#fff}}
.pp .sp{flex:1 1 0;min-height:0;width:100%;container-type:size;display:grid;place-items:center}.pp .sp p{margin:0;font-size:${U(5.2)};line-height:1.45;text-align:center;opacity:.9}@container (max-height:15vw){.pp .sp p{display:none}}
.pp .rn{position:relative;flex:0 1 ${U(122)};min-height:0;width:100%;display:grid;grid-template:1fr 1fr/25fr 25fr 42fr;gap:${U(2.8)};direction:ltr;touch-action:none}
.pp .rn .k{--e:var(--ink);--d:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${U(1)};min-width:0;min-height:0;box-sizing:border-box;border:${U(1.2)} solid var(--e);border-radius:${U(7)};box-shadow:0 ${U(2.6)} 0 var(--d),inset 0 ${U(1.6)} 0 rgba(255,255,255,.4);background:var(--c);color:var(--ink);font:400 ${U(12)}/1 var(--display);pointer-events:none;transition:transform .07s,box-shadow .07s}
.pp .rn .k.dn{transform:translateY(${U(2.1)}) scale(.985);box-shadow:0 ${U(.5)} 0 var(--d),inset 0 0 0 ${U(1.4)} #fff}.pp .rn .k svg{width:${U(19)};height:${U(19)};display:block}.pp .rn .l,.pp .rn .r{grid-row:1/3;--c:var(--card);--e:var(--line);--d:var(--drop);color:var(--on)}.pp.nt .rn .l,.pp.nt .rn .r{box-shadow:0 ${U(2.6)} 0 var(--d)}.pp .rn .r{grid-column:2}.pp .rn .j,.pp .rn .s{grid-column:3}.pp .rn .j{--c:#ffd43b}.pp .rn .s{--c:#35d6f0}
.pp .rn .up{position:absolute;left:0;right:0;top:30%;text-align:center;direction:rtl;font:400 ${U(15)}/1.1 var(--display);color:var(--amber);-webkit-text-stroke:${U(3.4)} var(--ink);paint-order:stroke fill;pointer-events:none;animation:rnu 1s forwards cubic-bezier(.2,1.2,.4,1)}.pp .rn .up.bad{color:#ff8f80}.pp .rn .up.ice{color:#bfeaff}.pp .rn .up.go2{color:#8dff9f}
.lie .rx .sp{display:none}.lie .rx .rn{flex:1 1 0;grid-template-columns:23fr 23fr 50fr}.lie .rx .rn .k{flex-direction:row;gap:${U(3)};font-size:${U(13)}}.lie .rx .rn .l svg,.lie .rx .rn .r svg{width:${U(24)};height:${U(24)}}@keyframes rnu{0%{transform:translateY(40%) scale(.4)}22%{transform:translateY(-6%) scale(1.14)}34%{transform:translateY(-10%) scale(1)}76%{opacity:1}100%{transform:translateY(-40%);opacity:0}}`;
const ARROW = (d, t = "") => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4L36 21H26.500V36H13.500V21H4Z" transform="rotate(' + d + ' 20 20)" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>' + t;
const FEEL = { l: [[420, 340, .06, "triangle", .1], 14], r: [[420, 520, .06, "triangle", .1], 14], j: [[300, 700, .14, "triangle", .16], 30], s: [[520, 160, .2, "sawtooth", .08], [14, 24, 14]] };
const SAY = { turbo: ["توربو! كسّروا الجدران", "go2"], shield: ["معكم درع!", "ice"], magnet: ["مغناطيس العملات!", ""], save: ["الدرع حماكم!", "ice"], trick: ["شقلبة حلوة!", ""], close: ["بالمللي!", ""], first: ["صرتوا الأول!", ""] };

export default P => {
  const A = pad(P, CSS), now = () => performance.now(), held = new Map(), lit = {}, tune = (l, gap, v = .18) => Snd.run(l, gap, "triangle", v, .2, 0), NONE = { pl: 0, of: 0, left: 0, m: 0, s: 0, l: 0, ll: 0, c: 0, tb: 0, out: 0, dn: 0 };
  let area = null, st = NONE, goal = "race", title = "";
  // Some tap the buttons, others swipe. With buttons a touch acts at once; for somebody who swipes it has to wait for the direction. The phone notices it by itself: two of one kind in a row
  let swiper = false, swipes = 0, taps = 0; try { swiper = localStorage.getItem("runSwipe") === "1"; } catch (_) { void _; } const kind = on => { swipes = taps = 0; if (swiper === on) return; swiper = on; try { localStorage.setItem("runSwipe", on ? "1" : "0"); } catch (_) { void _; } };

  // ---------------------------------------------------------------- doing: l, r, j (jump), s (slide)
  function go(k) { P.act("go", { d: k }); Snd.tone(...FEEL[k][0]); P.vib(FEEL[k][1]); const e = A.$(".rn ." + k); if (!e) return; e.classList.add("dn"); clearTimeout(lit[k]); lit[k] = setTimeout(() => e.classList.remove("dn"), 130); }
  const zone = q => q.x < q.w * (P.lie ? .24 : .27) ? "l" : q.x < q.w * (P.lie ? .482 : .55) ? "r" : q.y < q.h / 2 ? "j" : "s";
  function down(e) { e.preventDefault(); try { area.setPointerCapture(e.pointerId); } catch (_) { void _; } const q = P.pt(e, area), t = now(), h = { x: q.x, y: q.y, lx: q.x, ly: q.y, t, rest: t, last: "", own: "", zone: zone(q), moved: false }; held.set(e.pointerId, h); if (!swiper) { h.own = h.zone; go(h.zone); } }
  function move(e) {
    const h = held.get(e.pointerId); if (!h) return; const q = P.pt(e, area), t = now(); if (Math.hypot(q.x - h.lx, q.y - h.ly) > 4) { if (t - h.rest > 130) h.last = ""; h.lx = q.x; h.ly = q.y; h.rest = t; }      // after a short rest the same direction counts again
    const dx = q.x - h.x, dy = q.y - h.y, d = Math.hypot(dx, dy), k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? "r" : "l" : dy < 0 ? "j" : "s"; if (h.last && k === h.last) { if (d > 3) { h.x = q.x; h.y = q.y; } return; } if (d < Math.max(22, P.u * 6.4)) return;
    h.last = k; h.x = q.x; h.y = q.y; if (!(h.own === k && t - h.t < 300)) go(k); if (!h.moved) { h.moved = true; if (t - h.t < 300) { taps = 0; if (++swipes > 1) kind(true); } }      // a swipe to the right that began on the right button has done its work already
  }
  function end(e) { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); if (e.type !== "pointerup" || h.moved || now() - h.t > 300) return; swipes = 0; if (swiper) { go(h.zone); if (++taps > 1) kind(false); } }

  // ---------------------------------------------------------------- what is written
  function up([text, cls]) { if (!area) return; const o = area.querySelector(".up"); if (o) o.remove(); const e = document.createElement("div"); e.className = "up " + cls; e.textContent = text; area.appendChild(e); }
  const big = () => goal === "race" ? st.pl ? "المركز " + st.pl + " من " + st.of : title : goal === "survive" ? st.ll ? "♥".repeat(Math.max(0, st.l)) + "♡".repeat(Math.max(0, st.ll - st.l)) : title : st.s ? st.s + " نقطة" : title, small = () => goal === "race" ? st.pl ? "باقي " + st.left + " م" : "أول من يوصل" : goal === "survive" ? st.m + " م · " + st.s + " نقطة" : st.m + " م";
  function meter() { if (A.mode !== "run") return; if (st.out) return rest("خلصت الأرواح", cheer()); if (st.dn) return rest("وصلتوا!", "وقتكم " + st.dn); const b = A.$(".hd b"); b.firstChild.textContent = big(); b.lastChild.textContent = small(); A.$(".tb").classList.toggle("on", !!st.tb); A.$(".br i").style.transform = "scaleX(" + (st.tb ? 1 : st.c) + ")"; }
  const cheer = () => st.of > 1 ? "شجّعوا الباقين!" : "شوفوا الشاشة الكبيرة", rest = (ti, tx) => { held.clear(); area = null; A.V.note({ ti, tx }); };
  function told(m) {
    if (m.e === "crash") { P.flash("#ff2d6f", 260); Snd.tone(160, 40, .35, "sawtooth", .26); P.vib([120, 50, 120]); up([m.l > 0 && goal === "survive" ? "باقي " + "♥".repeat(m.l) : "ارتطمتوا!", "bad"]); }
    else if (m.e === "out") { P.flash("#ff2d6f", 320); tune([523, 440, 349, 262], .12); P.vib([300, 100, 300]); rest("خلصت الأرواح", cheer()); } else if (m.e === "done") { P.flash("#57d16b", 300); tune([523, 659, 784, 1047], .1); P.vib([80, 40, 80, 40, 200]); rest(m.pl === 1 ? "وصلتوا الأول!" : "المركز " + m.pl, "وقتكم " + m.tm); }
    else if (SAY[m.e]) { if (m.e === "turbo") P.flash("#52ff8f", 220, .5); Snd.tone(660, 1320, .2, "triangle", .16); P.vib([40, 30, 40]); up(SAY[m.e]); }
  }
  return A.page({
    wide: true,
    v: { run(m) { goal = m.g; title = m.ti; if (!m.again) st = NONE; held.clear(); area = A.wrap('<div class="hd"><b>' + A.esc(title) + "<small></small></b></div>" + '<div class="tb"><b>توربو</b><div class="br"><i></i></div></div><div class="sp"><p>المسوا الأزرار أو اسحبوا لأي جهة</p></div><div class="rn"><div class="k l">' + ARROW(-90) + '</div><div class="k r">' + ARROW(90) + '</div><div class="k j">' + ARROW(0, "قفز") + '</div><div class="k s">' + ARROW(180, "انزلاق") + "</div></div>", "rx tp", "run").querySelector(".rn"); area.addEventListener("pointerdown", down); area.addEventListener("pointermove", move); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) area.addEventListener(t, end); meter(); } },
    close() { held.clear(); area = null; st = NONE; },
    msg(m) { if (m.t !== "b") return; if (m.k === "st") { st = m; meter(); } else if (m.k === "ev") told(m); },
    early(m) { if (m.t === "b" && m.k === "st") st = m; },
  });
};
