// The phone in «وش هالصوت؟»: the usual answers, and a card where two of six have to be chosen.
import { quizPad } from "./pkquiz.js?v=1798346876";
export default P => {
  const N = quizPad(P), { V, U, esc, q, qa, press, wrap, head, INK, CO } = N;
  if (!document.getElementById("pncss")) document.head.insertAdjacentHTML("beforeend", `<style id="pncss">.nq .tw{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(${U(22)},${U(32)});align-content:center;gap:${U(3.2)};width:100%;min-height:0}.nq .tw button{position:relative;border:${U(1.2)} solid ${INK};border-radius:${U(6)};box-shadow:0 ${U(2.2)} 0 ${INK};background:#fff4e4;color:${INK};font:800 ${U(6.1)}/1.22 var(--text);padding:${U(1)} ${U(2)};text-align:center;touch-action:none}.nq .tw button.on{background:var(--c);transform:translateY(${U(1.6)});box-shadow:0 ${U(.6)} 0 ${INK}}.nq .tw button.on::after{content:"✔";position:absolute;top:${U(-3)};left:${U(-1.5)};width:${U(9)};height:${U(9)};border-radius:50%;background:#57d16b;border:${U(1)} solid ${INK};box-sizing:border-box;font:800 ${U(5)}/${U(7)} var(--text)}</style>`);
  V.two = m => {
    let a = [], sent = false; wrap(head(m.q, m.sub) + '<div class="tw">' + m.L.map((s, i) => '<button data-i="' + i + '" style="--c:' + CO[i % CO.length] + '">' + esc(s) + "</button>").join("") + '</div><button class="go">أرسلوها!</button>'); const go = q(".go"), draw = () => { qa(".tw button").forEach(b => b.classList.toggle("on", a.includes(+b.dataset.i))); go.disabled = a.length < 2; go.textContent = a.length < 2 ? a.length ? "باقي واحد" : "اختاروا اثنين" : "أرسلوها!"; };
    // a third choice pushes out the first one
    qa(".tw button").forEach(b => press(b, () => { const i = +b.dataset.i; if (a.includes(i)) a = a.filter(x => x !== i); else { a.push(i); if (a.length > 2) a.shift(); } P.vib(25); sfx.pop(.9 + a.length * .15); draw(); })); N.flush = () => { if (sent || !a.length) return; sent = true; P.act("ans", { v: a }); }; press(go, () => { if (a.length < 2) return; N.flush(); P.vib(40); sfx.pop(1.3); }); draw(); N.clock(m.s); P.vib([50, 40, 50]);
  };
  return N.module;
};
