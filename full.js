// The whole screen and the way back, for every page of the TV. First script of each of them.
// The site stands in a frame (tv.html; on the web index.html is the same page): the full screen belongs to the page around the frame, so it stays when a game opens or closes.
// A page that somebody opens without the frame (an old bookmark) goes into it by itself. sessionStorage.solo = "1": it stays alone (for tests).
//   Full.wire(button)   the button «ملء الشاشة», the same everywhere
//   Full.go(address)    to another page of the TV
//   Full.back()         one step back: the game stops, then its menu, then all games (window.tvBack of the page says how)
(() => {
  "use strict";
  const SHELL = "tv.html?v=1798809820", KEEP = "tvFull", get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { void _; } };
  const mine = !!window.TVFRAME, inside = !mine && (() => { try { return top !== self && !!top.TVFRAME; } catch (_) { return false; } })();
  if (!mine && !inside && top === self) {
    let stay = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;      // a phone: net.js asks what it wants to be
    try { stay = stay && !sessionStorage.getItem("asScreen") || sessionStorage.getItem("solo") === "1" || Date.now() - (+sessionStorage.getItem("framedAt") || 0) < 4000; if (!stay) sessionStorage.setItem("framedAt", Date.now()); } catch (_) { stay = true; }
    if (!stay) { window.TV_LEAVING = true; document.documentElement.style.visibility = "hidden"; const p = (location.pathname.split("/").pop() || "home").replace(/\.html$/, ""), q = location.search.replace(/^\?/, "").split("&").filter(s => s && !/^v=/.test(s)).join("&"); location.replace(SHELL + "#" + p + (q ? "?" + q : "")); }
  }

  // ---------------------------------------------------------------- the whole screen
  const W = inside ? top : window, D = W.document, R = D.documentElement;
  const el = () => D.fullscreenElement || D.webkitFullscreenElement || D.webkitCurrentFullScreenElement || D.mozFullScreenElement || D.msFullscreenElement || null;
  const can = R.requestFullscreen || R.webkitRequestFullscreen || R.webkitRequestFullScreen || R.mozRequestFullScreen || R.msRequestFullscreen, out = D.exitFullscreen || D.webkitExitFullscreen || D.webkitCancelFullScreen || D.mozCancelFullScreen || D.msExitFullscreen;
  const ask = () => { let r; try { r = can.call(R, { navigationUI: "hide" }); } catch (_) { try { r = can.call(R); } catch (e) { return Promise.reject(e); } } return r && r.then ? r : new Promise(y => setTimeout(y, 300)); };
  const whole = W.matchMedia("(display-mode: fullscreen)"), key = () => !el() && whole.matches;      // the browser itself is without bars: F11, or the site opened as an app
  const filled = () => { const a = W.innerWidth / W.innerHeight, b = screen.width / screen.height; return Math.abs(a / b - 1) < .025; };      // bars above or below make the picture wider than the screen
  const EVS = ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"], watch = f => { for (const t of EVS) D.addEventListener(t, f); if (whole.addEventListener) whole.addEventListener("change", f); addEventListener("pagehide", () => { for (const t of EVS) D.removeEventListener(t, f); if (whole.removeEventListener) whole.removeEventListener("change", f); }); };
  const pic = on => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true"><path d="' + (on ? "M17 7v10H7M31 7v10h10M41 31H31v10M7 31h10v10" : "M7 17V7h10M31 7h10v10M41 31v10H31M17 41H7V31") + '"/></svg>';
  const toggle = () => { if (el()) { put(KEEP, "0"); if (out) out.call(D); return; } put(KEEP, "1"); if (!can) { help(); return; } ask().then(() => setTimeout(() => { if (!el() || !filled()) help(); }, 1600), help); };
  // some browsers of TVs keep their bar, whatever a page says: then the way to their own switch
  function help() {
    if (document.getElementById("fullhelp") || !document.body) return; const ua = navigator.userAgent, line = (a, b) => "<li><b>" + a + "</b> " + b + "</li>", SAM = line("سامسونج:", "القائمة ☰ فوق، ثم الإعدادات، ثم فعّلوا إخفاء الشريط <bdi>(Hide Tabs and Menu Bar)</bdi>"), LG = line("إل جي:", "النقاط الثلاث فوق، ثم الإعدادات، ثم طفّوا إظهار شريط العنوان <bdi>(Always Show Address Bar)</bdi>"), APPLE = line("آيفون وآيباد:", "زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»، وافتحوا الموقع من أيقونته"), ANY = line("غيرها:", "دوّروا بقائمة المتصفح على «ملء الشاشة»"), PC = line("أو من لابتوب:", "وصّلوه بالتلفزيون بسلك واضغطوا الزر من عنده");
    const L = /Tizen|SMART-TV|SmartTV/i.test(ua) ? [SAM, PC] : /Web0S|webOS|NetCast/i.test(ua) ? [LG, PC] : /iPhone|iPad/i.test(ua) ? [APPLE, PC] : [SAM, LG, ANY, PC], d = document.createElement("div"); d.id = "fullhelp"; d.setAttribute("role", "dialog");
    d.innerHTML = "<style>#fullhelp{--g:min(1vw,1.7778vh);position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,8,2,.66);direction:rtl;font:700 calc(var(--g)*1.7)/1.55 var(--text,Tahoma,sans-serif)}#fullhelp>div{width:calc(var(--g)*58);box-sizing:border-box;background:var(--card,#fff4e4);color:var(--on,#2b1206);border:calc(var(--g)*.34) solid var(--line,#2b1206);border-radius:calc(var(--g)*2.2);box-shadow:0 calc(var(--g)*.75) 0 var(--drop,#2b1206);padding:calc(var(--g)*2.4) calc(var(--g)*3)}#fullhelp h2{margin:0;font:400 calc(var(--g)*3.6)/1.15 var(--display,Tahoma)}#fullhelp p{margin:calc(var(--g)*.5) 0 calc(var(--g)*1)}#fullhelp ul{margin:0 0 calc(var(--g)*1.6);padding:0;list-style:none}#fullhelp li{background:var(--chip,#ffe1bf);border-radius:calc(var(--g)*1);padding:calc(var(--g)*.7) calc(var(--g)*1.2);margin-bottom:calc(var(--g)*.7)}#fullhelp bdi{white-space:nowrap}#fullhelp button{display:block;margin:0 auto;border:calc(var(--g)*.3) solid var(--ink,#2b1206);border-radius:calc(var(--g)*1.6);background:var(--orange,#ff7a1a);color:var(--ink,#2b1206);font:400 calc(var(--g)*2.8)/1 var(--display,Tahoma);padding:calc(var(--g)*1) calc(var(--g)*4) calc(var(--g)*.8);cursor:pointer}</style><div><h2>الشريط من متصفح التلفزيون نفسه</h2><p>والموقع ما يقدر يشيله. شيلوه مرة وحدة من المتصفح:</p><ul>" + L.join("") + '</ul><button type="button">تمام</button></div>';
    const shut = () => { d.remove(); removeEventListener("keydown", k, true); }, k = e => { if (e.key === "Enter" || e.key === "Escape" || e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }; addEventListener("keydown", k, true); d.addEventListener("click", shut); document.body.append(d); d.querySelector("button").focus();
  }
  // whoever wants it once wants it every evening: it comes back with the first press (a browser gives it only after one)
  let was = !!el(); if (!inside) watch(() => { const on = !!el(), lost = was && !on; was = on; if (lost) setTimeout(() => { if (!el()) put(KEEP, "0"); }, 400); });
  const again = e => { if (get(KEEP) !== "1" || el() || key() || !can || e.key === "Escape") return; if (e.target && e.target.closest && e.target.closest("[data-full]")) return; ask().catch(() => 0); };
  addEventListener("click", again, true); addEventListener("keydown", again, true);

  // ---------------------------------------------------------------- from page to page
  let last = 0; const Full = window.Full = {
    get on() { return !!el(); }, toggle, help, filled,
    wire(b) { if (!b) return; b.dataset.full = "1"; const draw = () => { const on = !!el(); b.hidden = key(); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.innerHTML = pic(on) + "<span>" + (on ? "صغّروا الشاشة" : "ملء الشاشة") + "</span>"; }; b.addEventListener("click", toggle); watch(draw); draw(); },
    go(u) { if (inside) top.TVFRAME.go(new URL(u, location.href).href); else location.href = u; },
    back() { const t = Date.now(); if (t - last < 350) return true; last = t; return window.tvBack ? window.tvBack() : false; },
  };
  if (!inside) return;
  const F = top.TVFRAME, came = () => F.came(window); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", came); else came();
  for (const t of ["click", "keydown"]) addEventListener(t, () => F.arm(), true);
  addEventListener("keydown", e => { if (window.tvBack && (/^(GoBack|BrowserBack)$/.test(e.key) || e.keyCode === 461 || e.keyCode === 10009)) { e.preventDefault(); Full.back(); } }, true);      // the key «back» of a TV's remote
})();
