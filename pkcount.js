// The phone in the counting game: one big button that adds one, a small one that takes one away, and a stamp.
import { pad } from "./pickpad.js?v=1798818600";
export default P => {
  const U = n => "calc(var(--p)*" + n + ")", A = pad(P, `.ct{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;flex:1;min-height:0;width:100%}.ct .nm{font:400 ${U(38)}/.95 var(--display);color:#fff4e4;-webkit-text-stroke:${U(4.4)} var(--ink);paint-order:stroke fill;direction:ltr;font-variant-numeric:tabular-nums;min-height:${U(36)}}.ct .nm.b{animation:ctb .16s}@keyframes ctb{40%{transform:scale(1.18)}}
  .ct .plus{width:${U(60)};height:${U(60)};font-size:${U(40)};line-height:.8;--b:#ff8a2a;padding-top:${U(6)}}.ct .rw .go{padding-block:${U(4.4)} ${U(3)}}.ct .rw .mn{flex:0 0 ${U(22)};font-size:${U(12)};line-height:.75}.dt{display:inline-block;width:${U(7)};height:${U(7)};border-radius:${U(1.6)};border:${U(.8)} solid var(--ink);vertical-align:-.18em;margin-inline-start:${U(2)}}`); let v = 0, sent = 0;
  const put = () => { const e = A.$(".nm"); if (!e) return; e.textContent = v; e.classList.remove("b"); void e.offsetWidth; e.classList.add("b"); }, tell = () => { const t = performance.now(); if (t - sent > 120) { sent = t; P.act("now", { v }); } else setTimeout(() => P.act("now", { v }), 130); };
  const step = d => { const n = P.clamp(v + d, 0, 99); if (n === v) return; v = n; put(); P.vib(d > 0 ? 22 : 12); sfx.pop(d > 0 ? .9 + Math.min(v, 20) * .04 : .7); tell(); };
  const face = (m, can) => { A.wrap(A.head(m.ti, can ? "" : "تقدرون تعدّون من الحين") + '<div class="ct"><div class="nm">' + v + '</div><button class="kn plus">+</button><div class="rw"><button class="go gy mn">−</button><button class="go gr ok2"' + (can ? "" : " disabled") + ">ثبّتوها!</button></div></div>", "", can ? "set" : "see"); if (m.dot) { const s = document.createElement("i"); s.className = "dt"; s.style.background = m.dot; A.$(".hd b").append(s); } A.press(".plus", () => step(1)); A.press(".mn", () => step(-1)); A.press(".ok2", () => { if (A.mode !== "set") return; P.act("set", { v }); P.vib(60); sfx.stamp(1); A.$(".ok2").disabled = true; }); };
  return A.page({ v: {
    see(m) { if (!m.again) v = 0; face(m, false); if (!m.again) P.vib([40, 40, 40]); },
    set(m) { face(m, true); A.clock(m.s - (m.ago || 0)); if (!m.again) P.vib(60); },
  } });
};
