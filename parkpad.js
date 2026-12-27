/* The phones in the look of the park: every controller wears the colours, the awning and the prop of its game (skin.js, park.js, parkpad.css). */
(function () {
  "use strict";
  const PAGE = { bow: "archery", dirs: "directions", run: "runner", blade: "slice", wheel: "cars", stick: "munch", chef: "cook", racket: "tennis", tpick: "tennis", tcam: "tennis" }, root = document.documentElement, here = PAGE[location.pathname.split("/").pop().replace(/\.html$/, "")];
  function wear(g) {
    if (!skin.name(g)) return; skin.wear(g); const s = getComputedStyle(root), v = k => s.getPropertyValue(k).trim(), tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = v("--ink");
    root.style.setProperty("--awn", `url("data:image/svg+xml,${encodeURIComponent(park.awning(v("--orange"), v("--ink"), true))}")`);
  }
  window.parkpad = { wear, prop: g => '<span class="prop">' + park.prop(g) + "</span>" };
  if (!here) return; wear(here); if (/tpick/.test(location.pathname)) root.dataset.pick = 1;
  addEventListener("DOMContentLoaded", () => {
    const h = document.querySelector("#join h1, main > h1"); if (!h) return; h.innerHTML = parkpad.prop(here) + "<span></span>"; h.lastChild.textContent = skin.name(here); document.title = skin.name(here);
  });
})();
