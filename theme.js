// Shared look (theme.css): marks the page as TV or phone and swaps the emoji in its title for the game's line icon.
(function () {
  "use strict";
  const IC = {"hands": "<path d=\"M15 25V11a3 3 0 016 0v11M21 21V7a3 3 0 016 0v14M27 21V9a3 3 0 016 0v14M33 23v-8a3 3 0 016 0v13c0 9-6 15-14 15s-11-4-15-10l-5-8a3 3 0 015-3l5 6\"/>", "cook": "<path d=\"M14 28C6 28 4 17 12 14c1-9 14-11 18-5 9-3 15 8 8 14\"/><path d=\"M14 27v14h22V24\"/><path d=\"M14 35h22\"/>", "screen": "<path d=\"M15 5c17 7 17 31 0 38\"/><path d=\"M15 5v38\"/><path d=\"M5 24h37\"/><path d=\"M35 17l7 7-7 7\"/><path d=\"M5 24l-2-4M5 24l-2 4M10 24l-2-4M10 24l-2 4\"/>", "directions": "<circle cx=\"24\" cy=\"24\" r=\"19\"/><path d=\"M32 16l-5 11-11 5 5-11z\"/><path d=\"M24 5v4M24 39v4M5 24h4M39 24h4\"/>", "runner": "<circle cx=\"31\" cy=\"8\" r=\"4.5\"/><path d=\"M27 17l-7 12 9 5-3 11\"/><path d=\"M20 29l-4 8H6\"/><path d=\"M27 17l-10 1-5 8\"/><path d=\"M27 17l6 8 9-2\"/><path d=\"M4 14h7M3 21h5\"/>", "tennis": "<ellipse cx=\"19\" cy=\"18\" rx=\"11\" ry=\"14\" transform=\"rotate(-38 19 18)\"/><path d=\"M28 29l13 14\"/><path d=\"M11 17l12 13M17 9l12 14M10 24l13-16M16 29l12-15\"/><circle cx=\"39\" cy=\"12\" r=\"5\"/>", "slice": "<circle cx=\"12\" cy=\"36\" r=\"6\"/><circle cx=\"36\" cy=\"36\" r=\"6\"/><path d=\"M16 31L34 6M32 31L14 6\"/><path d=\"M4 18h6M38 18h6\"/>", "cars": "<path d=\"M5 31v-7l5-3 5-9h17l7 9 5 3v7h-5M14 31h19\"/><circle cx=\"10\" cy=\"32\" r=\"4.5\"/><circle cx=\"37\" cy=\"32\" r=\"4.5\"/><path d=\"M11 21h27M23 12v9\"/>", "munch": "<path d=\"M9 20C4 16 4 9 6 4c2 5 6 7 10 7M39 20c5-4 5-11 3-16-2 5-6 7-10 7\"/><circle cx=\"24\" cy=\"27\" r=\"16\"/><circle cx=\"18\" cy=\"23\" r=\"2\"/><circle cx=\"30\" cy=\"23\" r=\"2\"/><path d=\"M15 31h18l-3 5-3-5-3 5-3-5-3 5z\"/>", "pad": "<rect x=\"13\" y=\"4\" width=\"22\" height=\"40\" rx=\"5\"/><path d=\"M21 9h6\"/><circle cx=\"24\" cy=\"36\" r=\"2.5\"/><path d=\"M6 17v14M42 17v14\"/>"};
  const PEOPLE = "<circle cx=\"17\" cy=\"16\" r=\"7\"/><path d=\"M4 40c0-8 5-13 13-13s13 5 13 13\"/><path d=\"M31 10a7 7 0 010 12M36 28c5 2 8 6 8 12\"/>";
  const PAGE = { bow: "screen", dirs: "directions", run: "runner", blade: "slice", wheel: "cars", stick: "munch", chef: "cook", hcam: "hands", racket: "tennis", tpick: "tennis", tcam: "tennis" };
  const name = (location.pathname.split("/").pop() || "").replace(".html", "");
  const phone = name in PAGE;
  document.documentElement.classList.add(phone ? "ph" : "tv");
  if (name === "screen" || name === "tennis") document.documentElement.classList.add("long");
  document.documentElement.dataset.game = phone ? PAGE[name] : name;
  const ln = d => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + d + "</svg>";
  window.lineIcon = k => ln(IC[k] || IC.pad);
  const h = document.querySelector(phone ? "#join h1" : "#setup h1"), icon = IC[phone ? PAGE[name] : name];
  if (h && icon) {
    const first = h.firstChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^[^\u0600-\u06FF]+/, "");
    h.insertAdjacentHTML("afterbegin", ln(icon));
    const badge = h.querySelector("span"); if (badge) badge.innerHTML = ln(PEOPLE) + " " + badge.textContent.replace(/^[^\u0600-\u06FF]+/, "");
  }
  const join = phone && document.getElementById("join");
  if (join) { const c = document.createElement("div"); c.className = "jc"; c.append(...join.childNodes); join.append(c); }
  // The first card is about the phones: the code, and right under it who is already there.
  const qr = !phone && document.querySelector("#setup #qr"), scan = qr && qr.parentElement;
  if (scan) {
    scan.insertAdjacentHTML("afterbegin", '<h2 class="qh">امسحوا الرمز بالجوال</h2>'); scan.classList.add("scan");
    const who = document.getElementById("players") || document.querySelector("#setup .status"); if (who) scan.append(who);
    const url = document.getElementById("url"), short = () => {                                      // without https://, and if it needs two lines, broken after the slash
      const t = url.textContent, s = t.replace(/^https?:\/\//, "").replace(/\/\w+\.html\?.*$/, ""), i = s.indexOf("/"), two = i > 0 && i < s.length - 1; if (s === t && (!two || url.querySelector("wbr"))) return;
      url.textContent = two ? s.slice(0, i + 1) : s; if (two) { const b = document.createElement("span"); b.style.whiteSpace = "nowrap"; b.textContent = s.slice(i + 1); url.append(document.createElement("wbr"), b); }
    }; new MutationObserver(short).observe(url, { childList: true });
  }
  // The start card always fills the screen as well as it can: smaller on a low laptop, larger on a big TV, never cut off.
  const fits = (out, box, most) => {
    if (!out || !box) return () => {}; let last = ""; const now = () => box.offsetHeight + "/" + innerWidth + "/" + innerHeight, good = z => { box.style.zoom = z; return out.scrollHeight <= out.clientHeight && out.scrollWidth <= out.clientWidth; };
    const fit = () => { if (!out.clientHeight || now() === last) return; out.style.setProperty("overflow", "hidden", "important"); let lo = .55, hi = most(); if (good(hi)) lo = hi; else if (!good(lo)) { hi = lo; out.style.setProperty("overflow", "auto", "important"); } for (let i = 0; i < 7 && hi > lo; i++) { const m = (lo + hi) / 2; if (good(m)) lo = m; else hi = m; } box.style.zoom = lo; last = now(); };
    addEventListener("load", fit); addEventListener("resize", fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { last = ""; fit(); }); setInterval(fit, 500); return fit;
  };
  if (!phone) {
    const $ = k => document.getElementById(k), over = $("over"), pause = $("pause"), size = () => Math.min(innerWidth / 1280, innerHeight / 720);
    fits($("setup"), document.querySelector("#setup .box"), () => 1.75);
    const a = fits(over, over && over.querySelector(".obox"), () => size() * 1.12), b = fits(pause, pause && pause.querySelector(".obox, .pbox"), () => size() * 1.4);
    // the results stand at one side; the winners go on dancing beside them
    if (over) new MutationObserver(() => { document.documentElement.classList.toggle("ended", over.classList.contains("show")); a(); }).observe(over, { attributes: true, attributeFilter: ["class"] });
    if (pause) new MutationObserver(b).observe(pause, { attributes: true, attributeFilter: ["class", "style"] });
  }
// Counting in Arabic: one thing, two things, 3 to 10 things, and 11 thing
window.many = (n, one, two, few) => { n = Math.round(n); const r = n % 100; return n === 0 ? "بدون " + few : n === 1 ? one : n === 2 ? two : n + " " + (r > 2 && r < 11 ? few : one); };
  // paper snippets falling over a flat picture (the 3D games have their own): nothing to remember, only the time counts
  window.confetti = (g, W, H, t, n = 90) => {
    const C = ["#ff4fa3", "#ffc23d", "#35c8ff", "#69db7c", "#ffffff", "#ff7a1a"], s = H / 1080;
    for (let i = 0; i < n; i++) { const a = i * 2.399, v = 130 + i * 37 % 110, x = (i * 811 % 1000) / 1000 * W + Math.sin(t * 1.4 + a) * 26 * s, y = ((t * v * s + i * 173 * s) % (H + 60 * s)) - 30 * s, w = (9 + i % 4 * 3) * s; g.save(); g.translate(x, y); g.rotate(t * (1 + i % 3) + a); g.scale(1, Math.cos(t * 5 + a)); g.fillStyle = C[i % 6]; g.fillRect(-w, -w * .6, w * 2, w * 1.2); g.restore(); }
  };
  const homeBtn = document.getElementById("homeBtn"); if (homeBtn) homeBtn.textContent = "الرئيسية";
  // Back to the games: with the button here, or from any phone while a menu or the results are up. The phones hear it first, so that they come along at once.
  if (!phone && name !== "home") {
    let going = false; const up = k => { const o = document.getElementById(k); return !!o && getComputedStyle(o).display !== "none"; };
    const goHome = () => { if (going) return; going = true; fetch("/send", { method: "POST", body: JSON.stringify({ from: "screen", t: "open", game: "home" }), keepalive: true }).catch(() => {}); setTimeout(() => { location.href = "home.html?v=1798251827"; }, 150); };
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#homeBtn, [data-home]")) { e.preventDefault(); e.stopImmediatePropagation(); goHome(); } }, true);
    new EventSource("/events").onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m.t === "leave" && m.from !== "screen" && (up("setup") || up("over"))) goHome(); };
  }
})();
