// The phone held still, then lifted. When the movement began counts, not when the news arrives: thresholds are in real units, so every phone is the same.
export default P => {
  const { M, clamp } = P; let st = "", id = 0, statue = false, on = 0, turned = 0, fired = false, top = 0, sent = 0, txt = "", sub = "", col = "", cvs = null, t = 0, fin = null, off = 0;
  const T = () => performance.now(), strength = () => Math.max(M.spd / 1.05, M.acc / 2.7);
  function face(a, b = "", c = "", bg = "") { txt = a; sub = b; col = c; const el = P.html('<div class="col" style="' + (bg ? "background:" + bg : "") + '"><div class="sticker" style="font-size:' + (a.length > 9 ? 15 : 21) * P.u + "px;" + (c ? "color:" + c : "") + '">' + P.esc(a) + '</div><div id="ring"></div><div class="med">' + P.esc(b) + "</div></div>"); const r = el.querySelector("#ring"); if (st === "hold" || st === "arm") { r.style.cssText = "position:relative;width:" + 62 * P.u + "px;height:" + 62 * P.u + "px"; cvs = P.canvas(r, ring); } else { cvs = null; r.remove(); } const e = el.firstChild; e.style.touchAction = "none"; e.addEventListener("pointerdown", q => { if (!P.noMotion || st !== "arm") return; if (statue) fin = { x: q.clientX, y: q.clientY, n: q.pointerId }; else if (!fired) fire(T()); });
    e.addEventListener("pointermove", q => { if (fin && q.pointerId === fin.n) slide(Math.hypot(q.clientX - fin.x, q.clientY - fin.y) / P.u); }); for (const k of ["pointerup", "pointercancel"]) e.addEventListener(k, () => { fin = null; }); }
  // the statue without sensors: a finger rests on the glass and must not wander
  const slide = d => { if (st === "arm" && statue) { top = Math.max(top, clamp((d - 1.6) / 13, 0, 2)); } };
  const words = () => face(statue ? "تمثال!" : "لا تتحركون!", statue ? (P.noMotion ? "حطّوا إصبعكم هنا ولا يتحرك!" : "ولا حركة!") : P.noMotion ? "المسوا الشاشة عند الإشارة" : "ارفعوا عند الإشارة");
  // a spirit level: the dot leaves the middle when the hand moves
  function ring(g, w, h) { const u = P.u, c = w / 2, m = Math.min(1.4, P.noMotion ? (statue ? top : 0) : strength() / 2.2), a = Math.atan2(M.a[1], M.a[0]) + t * 2, ok = m < .32; g.clearRect(0, 0, w, h); g.fillStyle = ok ? "#57d16b" : "#ff7b6b"; g.strokeStyle = "#2b1206"; g.lineWidth = u * 1.6; g.beginPath(); g.arc(c, c, c - u * 2, 0, 7); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.arc(c, c, c * .45, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#fff4e4"; g.beginPath(); g.arc(c + Math.cos(a) * m * c * .6, c + Math.sin(a) * m * c * .6, u * 8, 0, 7); g.fill(); g.stroke(); }
  function fire(at) { fired = true; st = "up"; P.act("lift", { i: id, at: P.at(at) }); P.vib(45); sfx.whoosh(1.6); face("رفعتوا!", "", "#ffc23d"); }
  return {
    open() { st = "hold"; face("ثبّتوا الجوال", "وانتبهوا للشاشة الكبيرة"); M.on((dt, tt) => {
      if (st !== "arm" || P.noMotion) return; const v = strength(); if (statue) { top = Math.max(top * (1 - dt * .02), clamp((v - .28) / 2.1, 0, 2)); if (top > sent + .06) { sent = top; P.act("move", { i: id, m: +top.toFixed(2) }); if (top > .5) P.vib(20); } return; }
      if (!on) { if (v > 1) { on = tt; turned = 0; } } else { turned += M.spd * dt; if (v > 2.6 || turned > .38) { fire(on); on = 0; } else if (v < .7 || tt - on > 700) on = 0; }
    }); },
    msg(m) {
      if (m.t !== "q") return; switch (m.k) {
        case "hold": st = "hold"; fired = false; face(m.ti, m.tx); P.vib(20); break; case "arm": st = "arm"; id = m.i; statue = !!m.st; fired = false; on = 0; off = 0; fin = null; top = sent = 0; words(); P.vib(30); break; case "off": if (st === "arm") { st = "wait"; face("خلاص!", ""); } break; case "buzz": P.vib([300, 100, 300]); break;
        case "ms": face((m.ms / 1000).toFixed(2), "ثانية", "#fff4e4"); break; case "fs": st = "out"; P.vib([200, 80, 200]); sfx.splash(); P.flash("#35c8ff", 400); face(statue ? "تحرّكتوا!" : "استعجلتوا!", "للبحر!", "#8fe3ff", "#0f6fb8"); break;
        case "res": st = "res"; if (m.win) { P.vib([60, 40, 60, 40, 180]); sfx.win(); face("الأول!", "+" + m.pts, "#ffc23d", "#23b14d"); } else if (!m.fs) { P.vib(50); face(m.five && m.ms ? (m.ms / 1000).toFixed(2) : m.place ? "المركز " + m.place : "ما رفعتوا!", m.pts ? "+" + m.pts : ""); } break;
      }
    },
    touch() { if (st === "arm") words(); },
    tick(dt) { t += dt; if (st === "arm" && statue && P.noMotion) { off = fin ? 0 : off + dt; if (off > 1.6) top = Math.min(2, top + dt * .8); if (top > sent + .06) { sent = top; P.act("move", { i: id, m: +top.toFixed(2) }); if (top > .5) P.vib(20); } } P.aim({ s: +(P.noMotion || !M.live() ? 0 : Math.min(3, M.still)).toFixed(2) }, 9); if (cvs) cvs.paint(dt); },
  };
};
