// «بنت ولا ولد؟»: every phone is asked once, at the very start. The answer (localStorage mochiWho, "g" or "b") decides which presents can come and how somebody new is dressed (mochi.js).
// What a phone wears and owns already is never touched by it, and it can be changed in the wardrobe (page «الجسم»).
// Two ways: row() = two tiles inside a card that is there anyway (beside the name), ask() = a card of its own over the page, for phones that have been here before.
"use strict";
const Who = (() => {
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }, V = window.VOICE_VER ? "?v=" + window.VOICE_VER : "";
  let held = ""; const get = () => { let v = held; try { v = localStorage.getItem("mochiWho") || held; } catch (_) { void _; } return v === "g" || v === "b" ? v : ""; }, wait = [], set = v => { if (v !== "g" && v !== "b") return; held = v; try { localStorage.setItem("mochiWho", v); } catch (_) { void _; } };
  const CSS = `
.who { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%; box-sizing: border-box; }
.who button { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; margin: 0; border: 4px solid transparent; border-radius: 22px; padding: 7px 4px 4px; color: #2b1206; background: var(--wc); box-shadow: 0 6px 0 var(--ws); font: 400 30px/1.2 var(--display, sans-serif); touch-action: manipulation; -webkit-appearance: none; appearance: none; -webkit-tap-highlight-color: transparent; transition: transform .08s, box-shadow .08s, opacity .15s; }
.who button[data-v=g] { --wc: #ffa9d0; --ws: #d9609a; } .who button[data-v=b] { --wc: #90d2ff; --ws: #3b8fcd; }
.who img { display: block; height: 112px; width: auto; max-width: 100%; pointer-events: none; } .who button:active { transform: translateY(5px); box-shadow: 0 1px 0 var(--ws); }
.who.set button { opacity: .5; } .who.set button.on { opacity: 1; border-color: #2b1206; } html[data-tone=dark] .who.set button.on { border-color: #ffc23d; }
.who button.on::after { content: ""; position: absolute; top: 7px; right: 7px; width: 30px; height: 30px; border-radius: 50%; background: #1f7a35 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30' fill='none' stroke='%23fff' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8.5 15.5l4.5 4.5 8.5-9.5'/%3E%3C/svg%3E") center / contain; }
.who.no { animation: whono .42s; } @keyframes whono { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }
.whl { margin: 0 !important; font-size: 19px !important; font-weight: 800 !important; line-height: 1.35 !important; } .whl.no { color: var(--red, #ee4a12); }
.whq { position: absolute; inset: 0; z-index: 80; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; background: rgba(30, 12, 4, .62); animation: whin .2s; direction: rtl; } @keyframes whin { from { opacity: 0; } }
.whq > div { width: 100%; max-width: 420px; box-sizing: border-box; background: var(--card, #fff4e4); color: var(--on, #2b1206); border-radius: 30px; padding: 22px 18px 24px; box-shadow: 0 10px 0 var(--shade, var(--edge, #c24a06)); text-align: center; animation: whup .32s cubic-bezier(.2, 1.3, .5, 1); } @keyframes whup { from { transform: translateY(40px) scale(.92); } }
.whq h2 { margin: 0; font: 400 42px/1.15 var(--display, sans-serif); } .whq p { margin: 5px 0 16px; font: 700 17px/1.6 var(--text, sans-serif); } .whq .who button { font-size: 34px; } .whq .who img { height: 150px; }
@media (max-height: 700px) { .who img { height: 80px; } .who button { font-size: 26px; } .whc h1 .prop, .whc h1 svg { display: none !important; } .whc .whl { margin: -6px 0 -4px !important; } }
@media (max-height: 460px) { .who img { height: 58px; } .who button { flex-direction: row; justify-content: center; gap: 10px; padding: 3px 6px; } }
.whq.mid .who img { height: 120px; } .whq.low > div { max-width: 560px; padding: 12px 18px 18px; } .whq.low h2 { font-size: 30px; } .whq.low p { margin: 2px 0 10px; font-size: 15px; line-height: 1.45; } .whq.low .who img { height: 88px; }
@media (prefers-reduced-motion: reduce) { .whq, .whq > div, .who.no { animation: none; } }
`;
  let styled = false; const css = () => { if (!styled) { styled = true; document.head.append(el("style", "", CSS)); } };
  const tiles = pick => { css(); const r = el("div", "who", '<button type="button" data-v="g"><img src="whogirl.webp' + V + '" alt="">بنت</button><button type="button" data-v="b"><img src="whoboy.webp' + V + '" alt="">ولد</button>'); r.setAttribute("role", "group"); r.setAttribute("aria-label", "بنت ولا ولد؟"); const show = () => { const v = get(); r.classList.toggle("set", !!v); for (const b of r.children) { b.classList.toggle("on", b.dataset.v === v); b.setAttribute("aria-pressed", b.dataset.v === v); } }; show(); r.onclick = e => { const b = e.target.closest("button"); if (!b) return; set(b.dataset.v); show(); pick(b.dataset.v); }; return r; };

  // before: the button that leads on. ok(): is there an answer? nudge(): there is none, and somebody wants to go on. feel(): a little sound
  function row(before, feel) {
    const line = el("p", "whl", "بنت ولا ولد؟"), r = tiles(v => { line.classList.remove("no"); if (feel) feel(v); }); before.before(line, r); before.parentNode.classList.add("whc");
    return { el: r, ok: () => !!get(), nudge() { line.classList.add("no"); r.classList.remove("no"); void r.offsetWidth; r.classList.add("no"); }, off() { line.remove(); r.remove(); before.parentNode.classList.remove("whc"); } };
  }

  // opt: into (the page's box), turn() → 0, 90 or -90 (a page without a box that is held sideways), feel(answer). Comes back with the answer, at once when there is one already. Asked from two sides it is still one card
  let now = null; function ask(opt = {}) { if (get()) return Promise.resolve(get()); const p = new Promise(done => wait.push(done)); if (!now) card(opt); return p; }
  function card(opt) {
    css(); let old = false; try { old = !!(localStorage.getItem("mochiMet") || localStorage.getItem("mochiOwn")); } catch (_) { void _; }
    const q = el("section", "whq", "<div><h2>بنت ولا ولد؟</h2><p>" + (old ? "عشان الهدايا الجاية تناسبكم.<br>واللي عندكم باقي مثل ما هو." : "عشان نجهّز شخصيتكم وهداياكم.") + "</p></div>"), me = now = {}; q.setAttribute("role", "dialog"); q.setAttribute("aria-label", "بنت ولا ولد؟");
    const fit = () => { let h = opt.into ? opt.into.clientHeight : innerHeight; if (!opt.into) { const r = opt.turn ? opt.turn() : 0, side = r % 180 !== 0; if (side) h = innerWidth; q.style.cssText = "position:fixed;inset:auto;left:50%;top:50%;width:" + (side ? innerHeight : innerWidth) + "px;height:" + h + "px;transform:translate(-50%,-50%) rotate(" + r + "deg)"; } q.classList.toggle("low", h < 470); q.classList.toggle("mid", h >= 470 && h < 690); };
    fit(); addEventListener("resize", fit); me.end = () => { if (now !== me) return; now = null; removeEventListener("resize", fit); q.remove(); };
    let said = false; q.firstChild.append(tiles(v => { if (opt.feel) opt.feel(v); if (said) return; said = true; setTimeout(() => { me.end(); told(); }, 420); })); (opt.into || document.body).append(q);
  }
  const told = () => { if (get()) for (const done of wait.splice(0)) done(get()); };
  // the game begins: it does not wait for the answer, the card comes again the next time. Who waits for the answer goes on waiting
  const close = () => { if (now) now.end(); };
  return { get, set, row, ask, close, told, get open() { return !!now; } };
})();
window.Who = Who;
