// Sound on the TV. A browser lets a page make sound only after somebody has pressed something on that very page, or on a page of this site before it.
// Whoever opens and starts a game from the phone never touches the TV, and then the whole game stayed silent. This file
//  1. wakes every kind of sound as soon as the page is there ("soundwake": sound.js, voice.js, kit.js, tennisplay.js and runner.html listen to it) and again when the TV comes back from sleep,
//  2. asks for one press on the TV, small and at the edge, only when the browser really wants one. It goes away by itself.
// Every AudioContext of a page is put into SNDCTX by the file that makes it.
// It also loads soundmix.js (and sound.js where it is missing).
(() => {
  if (window.SoundGate) return; const L = window.SNDCTX = window.SNDCTX || [], t0 = performance.now(); let el = null, on = false, awake = 0;
  const wake = () => { awake = performance.now(); dispatchEvent(new Event("soundwake")); }, asleep = () => L.some(c => c.state !== "running" && c.state !== "closed");
  const css = "#sndgate{--g:min(1vw,1.7778vh);position:fixed;z-index:40;left:50%;bottom:calc(var(--g)*1.6);transform:translate(-50%,calc(100% + var(--g)*3));display:flex;align-items:center;gap:calc(var(--g)*1);direction:rtl;white-space:nowrap;border:0;margin:0;cursor:pointer;" +
    "background:var(--ink,#2b1206);color:#fff;border-radius:calc(var(--g)*3);border-bottom:calc(var(--g)*.4) solid #ffc23d;box-shadow:0 calc(var(--g)*.4) 0 rgba(0,0,0,.35);padding:calc(var(--g)*.9) calc(var(--g)*2.2) calc(var(--g)*.8) calc(var(--g)*1.6);font:800 calc(var(--g)*1.75)/1.3 var(--text,Tajawal,sans-serif);" +
    "visibility:hidden;transition:transform .35s ease-in,visibility 0s .35s}#sndgate.on{visibility:visible;transform:translate(-50%,0);transition:transform .45s cubic-bezier(.2,1.25,.4,1)}#sndgate svg{width:calc(var(--g)*2.9);height:calc(var(--g)*2.9);flex:none}#sndgate b{font:400 calc(var(--g)*2.3)/1.1 var(--display,Lalezar,sans-serif);color:#ffc23d;margin-inline-end:calc(var(--g)*.3)}" +
    "body.live #sndgate{font-size:calc(var(--g)*1.4);padding:calc(var(--g)*.5) calc(var(--g)*1.4) calc(var(--g)*.4) calc(var(--g)*1);bottom:calc(var(--g)*.8)}body.live #sndgate b{font-size:calc(var(--g)*1.7)}body.live #sndgate svg{width:calc(var(--g)*2);height:calc(var(--g)*2)}" +
    // the home page has its buttons at the bottom: there it stands over the sign with the code
    "@media (min-aspect-ratio:1101/1000) and (min-width:761px){#sndgate.home{left:auto;right:calc(var(--g)*1.7);bottom:auto;top:calc(var(--g)*1.3);transform:translate(0,calc(-100% - var(--g)*3));font-size:calc(var(--g)*1.6);padding:calc(var(--g)*.6) calc(var(--g)*1.6) calc(var(--g)*.5) calc(var(--g)*1.2)}#sndgate.home.on{transform:none}#sndgate.home b{font-size:calc(var(--g)*2)}#sndgate.home svg{width:calc(var(--g)*2.4);height:calc(var(--g)*2.4)}}@media (prefers-reduced-motion:reduce){#sndgate,#sndgate.on{transition:none}}";
  const make = () => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); el = document.createElement("button"); el.id = "sndgate"; if (/home/.test(location.pathname)) el.className = "home"; el.type = "button"; el.tabIndex = -1;
    el.innerHTML = ICON + "<span></span>"; el.words = "";
    const press = e => { if (off()) Snd.mute(false); wake(); e.stopPropagation(); look(); }; el.addEventListener("pointerdown", press); el.addEventListener("click", press); document.body.append(el); };
  const ICON = '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 18v12h8l11 9V9L15 18z" fill="#fff"/><path d="M33 19l10 10M43 19L33 29" stroke="#ffc23d"/></svg>';
  // the home page has no button for silence: whoever pressed it in a game finds the way back here
  const off = () => typeof Snd !== "undefined" && Snd.muted && !document.getElementById("bMute");
  const show = v => { if (v && !el) make(); if (!el) return; const w = off() ? "<b>الصوت مكتوم</b> اضغطوا هنا يرجع" : "<b>شغّلوا الصوت!</b> اضغطوا أي زر"; if (v && el.words !== w) el.querySelector("span").innerHTML = el.words = w; if (v === on) return; on = v; void el.offsetWidth; el.classList.toggle("on", v); };
  // the press itself: the browser counts it only at its end for touches, so all the ways are heard
  for (const t of ["pointerdown", "pointerup", "touchend", "click", "keydown", "keyup"]) addEventListener(t, () => { if (asleep()) wake(); }, { capture: true, passive: true });
  addEventListener("pageshow", wake); addEventListener("focus", () => { if (asleep()) wake(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && asleep()) wake(); });
  const look = () => { const now = performance.now(), z = L.length && asleep(); if (z && now - awake > 6000 && navigator.userActivation && navigator.userActivation.hasBeenActive) wake(); show((!!z || off()) && !document.hidden && now - t0 > 1600); };
  setInterval(look, 500); if (document.readyState === "complete") wake(); else addEventListener("load", wake);
  // the library for the pages that do not have it, and the sounds of each game and place. Only when the page's own scripts are through, otherwise the library could be there twice
  const more = () => { if (/home/.test(location.pathname)) return; for (const f of typeof Snd === "undefined" ? ["sound.js", "soundmix.js"] : ["soundmix.js"]) { const s = document.createElement("script"); s.async = false; s.src = f + (window.VOICE_VER ? "?v=" + window.VOICE_VER : ""); document.head.append(s); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", more); else more();
  window.SoundGate = { wake, asleep, get shown() { return on; } };
})();
