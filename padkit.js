// Shared parts of the newer phone pages (blade.html, wheel.html): name, connection, sound, ready button.
"use strict";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null, muted = localStorage.getItem("archerMute") === "1";
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; } } if (AC.state === "suspended") AC.resume(); }
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} };
function tone(f0, f1, dur, type, vol, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
const RAD = Math.PI / 180;
// the phone's own axes in the world (x east, y north, z up): right side, top, out of the screen
function axes(e) {
  const a = (e.alpha || 0) * RAD, b = e.beta * RAD, c = (e.gamma || 0) * RAD;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [[ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc], [-sa * cb, ca * cb, sb], [ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc]];
}
// cfg: from, game, pages (game -> phone page), orient(e) only for pages that use the motion sensors, entered(), roster(mine, phase), message(m), hint(phase) -> text
function makePad(cfg) {
  let id = localStorage.getItem("archerId");
  if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem("archerId", id); }
  const P = { id, name: localStorage.getItem("archerName") || "", phase: "setup", ready: false, mine: null, gotOrient: false };
  $("name").value = P.name;
  let lastScreen = 0, ownGameAt = performance.now(), sayUntil = 0, readyAt = 0;
  const needAsk = !!cfg.orient && [window.DeviceOrientationEvent, window.DeviceMotionEvent].some(E => typeof E !== "undefined" && typeof E.requestPermission === "function");
  P.post = obj => { obj.from = cfg.from; obj.id = id; return fetch("/send", { method: "POST", body: JSON.stringify(obj), keepalive: true }).catch(() => {}); };
  P.status = (text, ms = 1800) => {
    if (text) { $("status").textContent = text; sayUntil = performance.now() + ms; return; }
    if (performance.now() < sayUntil) return;
    $("status").textContent = !lastScreen || performance.now() - lastScreen > 4000 ? "لا يوجد اتصال بالشاشة…" : cfg.hint(P.phase);
  };
  P.flash = cls => { document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), 220); };
  P.paint = () => {
    const show = P.phase === "setup" || P.phase === "over";
    document.body.classList.toggle("lobby", show);
    $("ready").classList.toggle("on", P.ready); $("ready").textContent = P.ready ? "جاهز ✔ ننتظر الباقين" : "جاهز؟ اضغط هنا";
  };
  function listen() {
    new EventSource("/events").onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m.from !== "screen") return;
      lastScreen = performance.now();
      if (m.t === "game") {
        if (m.game === cfg.game) ownGameAt = performance.now();
        else if (cfg.pages[m.game] && performance.now() - ownGameAt > 3500) location.href = cfg.pages[m.game];
        return;
      }
      if (m.to && m.to !== id) return;
      if (m.t === "roster" && m.game === cfg.game) {
        P.phase = m.phase; P.mine = (m.players || []).find(p => p.id === id) || null;
        if (P.mine) {
          document.documentElement.style.setProperty("--c", P.mine.color); $("me").textContent = P.mine.name;
          if (performance.now() - readyAt > 1200) P.ready = P.mine.ready;
        } else $("me").textContent = P.name + " (بانتظار الشاشة)";
        cfg.roster(P.mine, P.phase); P.paint(); P.status();
      } else if (m.t === "kicked") { P.mine = null; P.status("تم إخراجك — اضغط «جاهز» للرجوع", 5000); }
      else cfg.message(m);
    };
  }
  $("ready").onclick = () => { audio(); P.ready = !P.ready; readyAt = performance.now(); P.post({ t: "ready", on: P.ready, rejoin: true, name: P.name }); buzz(30); P.paint(); };
  let entered = false;
  async function enter() {
    if (entered) return; entered = true;
    audio(); tone(523, 784, 0.15, "triangle", 0.2);
    P.name = ($("name").value || "").trim().slice(0, 14) || "لاعب"; localStorage.setItem("archerName", P.name);
    if (cfg.tap) cfg.tap();
    if (cfg.orient) for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) { try { if (E && typeof E.requestPermission === "function") await E.requestPermission(); } catch (_) {} }
    if (cfg.orient) addEventListener("deviceorientation", e => { if (e.beta == null) return; P.gotOrient = true; cfg.orient(e); });
    $("join").style.display = "none"; $("play").style.display = "flex";
    P.post({ t: "hello", name: P.name, rejoin: true });
    setInterval(() => P.post({ t: "hello", name: P.name }), 1500); setInterval(() => P.status(), 1000);
    listen(); P.paint(); cfg.entered();
    const wake = async () => { try { if (navigator.wakeLock && !document.hidden) await navigator.wakeLock.request("screen"); } catch (_) {} };
    wake(); document.addEventListener("visibilitychange", wake);
  }
  $("enter").onclick = enter; $("name").addEventListener("keydown", e => { if (e.key === "Enter") enter(); });
  const paintMute = () => { $("mute").textContent = muted ? "🔇" : "🔊"; };
  $("mute").onclick = () => { muted = !muted; localStorage.setItem("archerMute", muted ? "1" : "0"); paintMute(); audio(); tone(660, 880, 0.1, "triangle", 0.2); };
  paintMute();
  P.auto = () => { if (!new URLSearchParams(location.search).get("auto") || !P.name) return; if (!needAsk) enter(); else Calib.free().then(ok => { if (ok && !entered) enter(); }); };
  return P;
}
