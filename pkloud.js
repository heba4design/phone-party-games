// The phone in the voice plane: it listens how loud its owner is. Without a microphone a finger does it (higher = louder).
import { pad, rr, INK } from "./pickpad.js?v=1798794774";
import { ears, askMic } from "./pickaudio.js?v=1798794774";
import { cancel } from "./allow.js?v=1798794774";
export default P => {
  const U = n => "calc(var(--p)*" + n + ")", A = pad(P, `.wg{flex:1 1 0;min-height:0;width:100%;position:relative}.hh{flex:none;font:400 ${U(15)}/1.05 var(--display);color:#fff4e4;-webkit-text-stroke:${U(2.6)} var(--ink);paint-order:stroke fill}.sd{flex:none}`), E = ears(), H = { up: ["علّوا!", "#ff7a2d"], down: ["اهدوا..", "#2f8cf0"], ok: ["كذا تمام!", "#38b76a"], left: ["اليسار يعلّي!", "#9a62e6"], right: ["اليمين يعلّي!", "#9a62e6"], hush: ["همس..", "#141a3e"], land: ["اهدوا شوي شوي..", "#2f8cf0"], shout: ["آآآآآه!", "#ff7a2d"] };
  let cv = null, lv = 0, finger = 0, tok = false, h = "shout", side = 1, hit = 0, ring = 0, down = false;
  const mic = async () => { if (E.ok || tok) return; const ok = await askMic(A, E, { tx: "نقيس علوّ أصواتكم بس، ما نسجّل شي", other: "ألعب بالإصبع", later: () => swap(false) }); swap(!ok); }, swap = t => { tok = t; finger = 0; const e = A.$(".sd"); if (e) e.innerHTML = wing(); }, wing = () => (side < 0 ? "أنتم بالجناح اليسار" : "أنتم بالجناح اليمين") + (tok ? "<em>المسوا وارفعوا إصبعكم = صوت أعلى</em>" : "");
  const draw = (g, w, hh) => {
    const u = P.W / 100, [, c] = H[h] || H.ok, t = performance.now() / 1000, x = w / 2 + (tok ? (side < 0 ? -1 : 1) * u * 6 : 0), y = hh * .5, r = Math.min(w * (tok ? .33 : .37), hh * .42); g.clearRect(0, 0, w, hh); g.save(); if (hit > 0) g.translate(Math.sin(t * 70) * hit * u * 3, 0);
    for (let i = 3; i > 0; i--) { g.globalAlpha = Math.max(0, lv - i * .16) * .55; g.strokeStyle = "#fff4e4"; g.lineWidth = u * 2; g.beginPath(); g.arc(x, y, r * (1 + i * .13 + Math.sin(t * 9 + i) * .012), 0, 7); g.stroke(); } g.globalAlpha = 1;
    // a mouth that opens as much as they are loud: straight above, round below
    g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = u * 2.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); const mw = r * (.42 + lv * .22), mh = r * (.06 + lv * .62), my = y - mh * .35; const lips = () => { g.beginPath(); g.moveTo(x - mw, my); g.lineTo(x + mw, my); g.bezierCurveTo(x + mw, my + mh * 1.33, x - mw, my + mh * 1.33, x - mw, my); g.closePath(); }; g.fillStyle = "#6b1420"; lips(); g.fill(); g.save(); g.clip(); g.fillStyle = "#fff"; g.fillRect(x - mw, my, mw * 2, Math.min(mh * .25, r * .12)); g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(x, my + mh * 1.05, mw * .6, mh * .42, 0, 0, 7); g.fill(); g.restore(); g.lineJoin = "round"; lips(); g.stroke();
    // the wing
    const d = side < 0 ? 1 : -1, ax = x - d * (r + u * 9.5); g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax + d * u * 7, y - u * 7); g.lineTo(ax + d * u * 7, y + u * 7); g.closePath(); g.fill(); g.stroke();
    if (tok) { const bx = side < 0 ? w - u * 13 : u * 4, bh = hh * .8, by = hh * .1; g.fillStyle = "rgba(43,18,6,.4)"; rr(g, bx, by, u * 9, bh, u * 4); g.fill(); g.fillStyle = "#ffc23d"; const q = Math.max(.04, finger) * bh; rr(g, bx, by + bh - q, u * 9, q, u * 4); g.fill(); } g.restore();
  };
  const show = () => { const [t, c] = H[h] || H.ok, e = A.$(".hh"); if (e && e.textContent !== t) e.textContent = t; if (A.root && A.mode === "fly") A.root.style.setProperty("--me", c); };
  const page = A.page({
    open() { mic(); }, close() { E.close(); cv = null; },
    v: { fly(m) { side = m.sd || 1; A.wrap('<div class="hh"></div><div class="wg"></div><div class="cd sd">' + wing() + "</div>", "pl", "fly"); h = "shout"; const w = A.$(".wg"); cv = P.canvas(w, draw); const f = e => { const b = w.getBoundingClientRect(); finger = P.clamp(1 - (e.clientY - b.top - b.height * .1) / (b.height * .8), 0, 1); }; w.addEventListener("pointerdown", e => { down = true; f(e); }); w.addEventListener("pointermove", e => { if (down) f(e); }); for (const k of ["pointerup", "pointercancel", "pointerleave"]) w.addEventListener(k, () => { down = false; finger = 0; }); show(); if (!m.again) P.vib([50, 40, 50]); if (!E.ok && !tok) mic(); } },
    msg(m) { if (m.t !== "l") return; if (m.k === "h") { if (h !== m.h) { h = m.h; show(); if (h === "hush") P.vib([120, 60, 120]); } } else if (m.k === "ring") { ring = 1; P.vib(35); P.flash("#ffe45c", 160); sfx.coin(1); } else if (m.k === "hit") { hit = 1; P.vib([160, 50, 160]); P.flash("#e5322c", 260); } },
    tick(dt) { const v = tok ? finger : E.level; lv += (v - lv) * Math.min(1, dt * 14); hit = Math.max(0, hit - dt * 2.5); if (A.mode !== "fly") return; P.aim({ v: Math.round(v * 50) / 50 }, 15); if (cv && cv.isConnected) cv.paint(dt); },
  }); page.ears = E; page.finger = v => { tok = true; finger = v; cancel(); }; return page;
};
