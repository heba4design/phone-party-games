// Small notices on the TV for what happens in the middle of a game: a shark comes, a door opens, the wind blows.
// They stand at the upper edge and never over the game. The big words and the wide band (K.big, K.ribbon) are only for moments when nobody plays: before, between and after the rounds.
// News(title, sub, ms, color, place) · place "" = upper right corner, below whatever stands there already; "bar" = middle of the upper edge, over the bar of the older games · News.clear()
window.News = window.News || (() => {
  const css = "#news{--nu:min(1vw,1.7778vh);position:fixed;z-index:6;box-sizing:border-box;top:calc(var(--nu)*1.4);right:calc(var(--nu)*1.8);max-width:calc(var(--nu)*40);direction:rtl;text-align:right;pointer-events:none;" +
    "background:var(--ink,#2b1206);color:#fff;border-radius:calc(var(--nu)*1.5);border-bottom:calc(var(--nu)*.42) solid var(--nc);box-shadow:0 calc(var(--nu)*.4) 0 rgba(0,0,0,.4);padding:calc(var(--nu)*.9) calc(var(--nu)*1.9) calc(var(--nu)*.6);" +
    "visibility:hidden;transform:translateX(calc(100% + var(--nu)*3));transition:transform .3s ease-in,visibility 0s .3s}#news.on{visibility:visible;transform:none;transition:transform .42s cubic-bezier(.2,1.25,.4,1)}" +
    "#news b{display:block;font:400 calc(var(--nu)*2.7)/1.05 var(--display,sans-serif);color:var(--nc);unicode-bidi:plaintext;text-align:right}#news span{display:block;font:800 calc(var(--nu)*1.6)/1.35 var(--text,sans-serif);margin-top:calc(var(--nu)*.1)}#news span:empty{display:none}" +
    "#news.bar{top:calc(var(--nu)*.5);right:auto;left:50%;text-align:center;transform:translate(-50%,calc(-100% - var(--nu)*2))}#news.bar.on{transform:translate(-50%,0)}#news.bar b{text-align:center}" +
    "@media (prefers-reduced-motion:reduce){#news,#news.on{transition:none}}";
  let el = null, to = 0; const HUD = "#clock.on > *, #board:not(.off) > *, .newsunder";
  const make = () => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); el = document.createElement("div"); el.id = "news"; el.setAttribute("role", "status"); el.innerHTML = "<b></b><span></span>"; document.body.append(el); };
  const show = (title, sub = "", ms = 2600, color = "", place = "") => {
    if (!el) make(); clearTimeout(to); const bar = place === "bar", still = el.className === (bar ? "bar on" : "on"); if (!still) el.className = bar ? "bar" : ""; el.style.top = ""; el.style.setProperty("--nc", color || "#ffc23d"); el.firstChild.textContent = title; el.lastChild.textContent = sub || "";
    // the clock and the cards of the players stay readable: the notice goes below what would lie under it
    if (!bar) { const w = el.offsetWidth, h = el.offsetHeight, x = el.offsetLeft, gap = innerWidth * .008; let y = el.offsetTop; for (const q of [...document.querySelectorAll(HUD)].map(e => e.getBoundingClientRect()).filter(q => q.width && q.left < x + w + gap && q.right > x - gap).sort((a, b) => a.top - b.top)) if (q.top < y + h && q.bottom > y) y = q.bottom + gap; el.style.top = y + "px"; }
    void el.offsetWidth; el.classList.add("on"); to = setTimeout(() => { el.classList.remove("on"); }, ms);
  };
  return Object.assign(show, { clear: () => { clearTimeout(to); if (el) el.classList.remove("on"); } });
})();
