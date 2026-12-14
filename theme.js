// Shared look (theme.css): marks the page as TV or phone and swaps the emoji in its title for the game's line icon.
(function () {
  "use strict";
  const IC = {"cook": "<path d=\"M14 28C6 28 4 17 12 14c1-9 14-11 18-5 9-3 15 8 8 14\"/><path d=\"M14 27v14h22V24\"/><path d=\"M14 35h22\"/>", "screen": "<path d=\"M15 5c17 7 17 31 0 38\"/><path d=\"M15 5v38\"/><path d=\"M5 24h37\"/><path d=\"M35 17l7 7-7 7\"/><path d=\"M5 24l-2-4M5 24l-2 4M10 24l-2-4M10 24l-2 4\"/>", "directions": "<circle cx=\"24\" cy=\"24\" r=\"19\"/><path d=\"M32 16l-5 11-11 5 5-11z\"/><path d=\"M24 5v4M24 39v4M5 24h4M39 24h4\"/>", "runner": "<circle cx=\"31\" cy=\"8\" r=\"4.5\"/><path d=\"M27 17l-7 12 9 5-3 11\"/><path d=\"M20 29l-4 8H6\"/><path d=\"M27 17l-10 1-5 8\"/><path d=\"M27 17l6 8 9-2\"/><path d=\"M4 14h7M3 21h5\"/>", "tennis": "<ellipse cx=\"19\" cy=\"18\" rx=\"11\" ry=\"14\" transform=\"rotate(-38 19 18)\"/><path d=\"M28 29l13 14\"/><path d=\"M11 17l12 13M17 9l12 14M10 24l13-16M16 29l12-15\"/><circle cx=\"39\" cy=\"12\" r=\"5\"/>", "slice": "<circle cx=\"12\" cy=\"36\" r=\"6\"/><circle cx=\"36\" cy=\"36\" r=\"6\"/><path d=\"M16 31L34 6M32 31L14 6\"/><path d=\"M4 18h6M38 18h6\"/>", "cars": "<path d=\"M5 31v-7l5-3 5-9h17l7 9 5 3v7h-5M14 31h19\"/><circle cx=\"10\" cy=\"32\" r=\"4.5\"/><circle cx=\"37\" cy=\"32\" r=\"4.5\"/><path d=\"M11 21h27M23 12v9\"/>", "munch": "<path d=\"M9 20C4 16 4 9 6 4c2 5 6 7 10 7M39 20c5-4 5-11 3-16-2 5-6 7-10 7\"/><circle cx=\"24\" cy=\"27\" r=\"16\"/><circle cx=\"18\" cy=\"23\" r=\"2\"/><circle cx=\"30\" cy=\"23\" r=\"2\"/><path d=\"M15 31h18l-3 5-3-5-3 5-3-5-3 5z\"/>", "pad": "<rect x=\"13\" y=\"4\" width=\"22\" height=\"40\" rx=\"5\"/><path d=\"M21 9h6\"/><circle cx=\"24\" cy=\"36\" r=\"2.5\"/><path d=\"M6 17v14M42 17v14\"/>"};
  const PEOPLE = "<circle cx=\"17\" cy=\"16\" r=\"7\"/><path d=\"M4 40c0-8 5-13 13-13s13 5 13 13\"/><path d=\"M31 10a7 7 0 010 12M36 28c5 2 8 6 8 12\"/>";
  const PAGE = { bow: "screen", dirs: "directions", run: "runner", blade: "slice", wheel: "cars", stick: "munch", chef: "cook", racket: "tennis", tpick: "tennis", tcam: "tennis" };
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
  const homeBtn = document.getElementById("homeBtn"); if (homeBtn) homeBtn.textContent = "الرئيسية";
})();
