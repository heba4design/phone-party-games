// The round stick of the sideways phone pages (wheel.html, stick.html), and keeping those pages sideways however the phone is held.
"use strict";
const Land = { r: 0, side: 1 };                          // r: how far the page content is turned, in degrees
Land.fit = () => {
  const tall = innerHeight > innerWidth, el = $("play"); Land.r = tall ? 90 * Land.side : 0;
  el.style.width = (tall ? innerHeight : innerWidth) + "px"; el.style.height = (tall ? innerWidth : innerHeight) + "px";
  el.style.transform = "translate(-50%, -50%) rotate(" + Land.r + "deg)";
};
addEventListener("resize", () => { Land.fit(); setTimeout(Land.fit, 80); });
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", () => setTimeout(Land.fit, 80));
// where the phone tells us which way is up without asking, a phone whose page stays tall is drawn the right way up on either side
addEventListener("deviceorientation", e => {
  if (e.beta == null || innerHeight <= innerWidth) return;
  const up = axes(e)[0][2], side = up > .5 ? 1 : up < -.5 ? -1 : Land.side;
  if (side !== Land.side) { Land.side = side; Land.fit(); }
});
Land.full = () => {                                      // fill the screen and hold it sideways, where the phone allows it (needs a touch)
  try {
    const d = document.documentElement;
    if (document.fullscreenElement || !d.requestFullscreen || !matchMedia("(pointer: coarse)").matches) return;
    d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape")).catch(() => {});
  } catch (_) {}
};
$("play").addEventListener("pointerup", () => { audio(); Land.full(); });

// The stick's circle jumps under the thumb wherever it lands, so there is no need to look at the phone.
function makeStick(onMove) {
  const zone = $("zone"), base = $("base"), knob = $("knob"), S = { x: 0, y: 0, on: false };   // x right, y up, both -1..1
  let pid = null, bx = 0, by = 0;
  const local = e => {                                   // a touch, measured on the turned page
    const b = zone.getBoundingClientRect(), a = -Land.r * Math.PI / 180, dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2;
    return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const size = () => { const d = Math.min(210, zone.offsetWidth * .86, zone.offsetHeight * .92); base.style.width = base.style.height = d + "px"; base.style.margin = -d / 2 + "px 0 0 " + -d / 2 + "px"; const k = d * .46; knob.style.width = knob.style.height = k + "px"; knob.style.margin = -k / 2 + "px 0 0 " + -k / 2 + "px"; return d / 2; };
  const paint = (kx, ky) => { base.style.transform = "translate(" + bx + "px," + by + "px)"; knob.style.transform = "translate(" + kx + "px," + ky + "px)"; };
  function move(e) {
    const [x, y] = local(e), R = size(), reach = R * .62; let dx = x - bx, dy = y - by, d = Math.hypot(dx, dy);
    if (d > R * 1.15) { const k = (d - R * 1.15) / d; bx += dx * k; by += dy * k; dx = x - bx; dy = y - by; d = Math.hypot(dx, dy); }      // the circle follows a thumb that slides away
    const m = Math.min(1, d / reach), f = m < .14 ? 0 : (m - .14) / .86, q = d || 1;
    S.x = dx / q * f; S.y = -dy / q * f; paint(dx / q * m * reach, dy / q * m * reach); onMove(S);
  }
  function end() { if (pid === null) return; pid = null; S.on = false; S.x = S.y = 0; bx = by = 0; zone.classList.remove("on"); paint(0, 0); onMove(S, true); }
  zone.addEventListener("pointerdown", e => {
    e.preventDefault(); if (pid !== null) return; pid = e.pointerId; try { zone.setPointerCapture(pid); } catch (_) {}
    const R = size(), [x, y] = local(e), mx = Math.max(0, zone.offsetWidth / 2 - R), my = Math.max(0, zone.offsetHeight / 2 - R);
    bx = clamp(x, -mx, mx); by = clamp(y, -my, my); S.on = true; zone.classList.add("on"); buzz(8); move(e);
  });
  zone.addEventListener("pointermove", e => { if (e.pointerId === pid) move(e); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(t, e => { if (e.pointerId === pid) end(); });
  addEventListener("blur", end); document.addEventListener("visibilitychange", () => { if (document.hidden) end(); });
  addEventListener("resize", () => setTimeout(size, 100)); S.size = size; S.end = end; return S;
}
// a button that is held: down(on) is told about both ends
function holdButton(el, down) {
  let on = false; const set = v => { if (v === on) return; on = v; el.classList.toggle("down", v); if (v) buzz(12); down(v); };
  el.addEventListener("pointerdown", e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} set(true); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(t, () => set(false)); addEventListener("blur", () => set(false));
}
// which hand holds the stick
function handButton(el) {
  const paint = () => { const l = localStorage.getItem("stickHand") === "right"; document.body.classList.toggle("lefty", l); el.textContent = "المقبض: " + (l ? "يمين" : "يسار"); };
  el.onclick = () => { localStorage.setItem("stickHand", localStorage.getItem("stickHand") === "right" ? "left" : "right"); paint(); }; paint();
}
