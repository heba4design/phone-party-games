// Shared parts of the phone pages: name, connection, sound, ready button, and one way of using the motion sensors (motion.js) for all games.
"use strict";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RAD = Math.PI / 180, axes = Motion.axes;
// where a phone goes when the TV opens another game
const GAME_PAGE = { archery: "bow.html?v=1798794774&auto=1", directions: "dirs.html?v=1798794774&auto=1", runner: "run.html?v=1798794774&auto=1", tennis: "tpick.html?v=1798794774", slice: "blade.html?v=1798794774&auto=1", cars: "wheel.html?v=1798794774&auto=1", munch: "stick.html?v=1798794774&auto=1", cook: "chef.html?v=1798794774&auto=1",
  fish: "pocket.html?v=1798794774&g=fish", bowl: "pocket.html?v=1798794774&g=bowl", tray: "pocket.html?v=1798794774&g=tray", quick: "pocket.html?v=1798794774&g=quick", pearl: "pocket.html?v=1798794774&g=pearl", row: "pocket.html?v=1798794774&g=row", bridge: "pocket.html?v=1798794774&g=bridge", fourway: "pocket.html?v=1798794774&g=fourway", tower: "pocket.html?v=1798794774&g=tower", balloon: "pocket.html?v=1798794774&g=balloon", spy: "pocket.html?v=1798794774&g=spy", sketch: "pocket.html?v=1798794774&g=sketch", hush: "pocket.html?v=1798794774&g=hush", buzz: "pocket.html?v=1798794774&g=buzz", bid: "pocket.html?v=1798794774&g=bid", snap: "pocket.html?v=1798794774&g=snap", odd: "pocket.html?v=1798794774&g=odd", diff: "pocket.html?v=1798794774&g=diff", robo: "pocket.html?v=1798794774&g=robo", witness: "pocket.html?v=1798794774&g=witness", trick: "pocket.html?v=1798794774&g=trick", track: "pocket.html?v=1798794774&g=track", count: "pocket.html?v=1798794774&g=count", dress: "pocket.html?v=1798794774&g=dress", door: "pocket.html?v=1798794774&g=door", loud: "pocket.html?v=1798794774&g=loud", mosquito: "pocket.html?v=1798794774&g=mosquito", glass: "pocket.html?v=1798794774&g=glass", feel: "pocket.html?v=1798794774&g=feel", flip: "pocket.html?v=1798794774&g=flip", barber: "pocket.html?v=1798794774&g=barber", rescue: "pocket.html?v=1798794774&g=rescue", shapes: "pocket.html?v=1798794774&g=shapes", invent: "pocket.html?v=1798794774&g=invent", clue: "pocket.html?v=1798794774&g=clue", tidy: "pocket.html?v=1798794774&g=tidy", feast: "pocket.html?v=1798794774&g=feast", chairs: "pocket.html?v=1798794774&g=chairs", first: "pocket.html?v=1798794774&g=first", place: "pocket.html?v=1798794774&g=place", size: "pocket.html?v=1798794774&g=size", fake: "pocket.html?v=1798794774&g=fake", recall: "pocket.html?v=1798794774&g=recall", giant: "pocket.html?v=1798794774&g=giant", ice: "pocket.html?v=1798794774&g=ice", letter: "pocket.html?v=1798794774&g=letter", bomb: "pocket.html?v=1798794774&g=bomb", night: "pocket.html?v=1798794774&g=night",
  home: "phone.html?v=1798794774" };
// between two games: this phone can call the TV back to the list of games (pressed twice, so that nobody does it by accident)
function leaveButton(post, status, before = $("mute")) {
  const b = document.createElement("button"); b.id = "others"; let sure = 0; const paint = () => { b.textContent = sure ? "أكيد؟" : "لعبة ثانية"; b.classList.toggle("on", !!sure); }; paint(); before.before(b);
  b.onclick = () => { audio(); buzz(20); if (sure) { clearTimeout(sure); sure = 0; paint(); post({ t: "leave" }); status("نرجع لقائمة الألعاب...", 3000); return; } sure = setTimeout(() => { sure = 0; paint(); }, 3000); paint(); };
}
const PACE = 33;                                         // every phone tells the TV about its hand this often (ms), however quick its sensors or its screen are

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
const tune = (notes, gap = .09, type = "triangle", vol = .2, len = .18) => notes.forEach((f, i) => tone(f, f, len, type, vol, i * gap));

// «بنت ولا ولد؟» (who.js) beside the name, on a phone that was never asked; the presents and the character go by the answer. Comes back with a function: may they go on?
function askWho(before) {
  let r = null; try { if (localStorage.getItem("mochiWho")) return () => true; } catch (_) { return () => true; }
  import("./who.js?v=1798794774").then(() => { r = Who.row(before, () => { audio(); buzz(18); tone(440, 990, .1, "sine", .2); }); }).catch(() => {});
  return () => { if (!r || r.ok()) return true; audio(); buzz([30, 40, 30]); tone(300, 220, .14, "triangle", .2); $("name").blur(); r.nudge(); return false; };
}

// cfg: from (this page's name in messages), game, entered(), roster(mine, phase, m), message(m), hint(phase) -> text, tap() on the first touch, and what it needs from the motion sensors:
//   aim(x, y) -> the message that tells the TV where the phone points (x, y from -1 to 1): the page is a remote
//   flick(angle, back)                a quick move in a direction
//   orient(e), motion(e)              the raw readings
function makePad(cfg) {
  let id = localStorage.getItem("archerId");
  if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem("archerId", id); }
  const P = { id, name: localStorage.getItem("archerName") || "", phase: "setup", ready: false, mine: null, sensors: false, entered: false, get gotOrient() { return P.sensors; }, get touch() { return document.body.classList.contains("touch"); } };      // touch: by now it is certain that this phone has no motion sensors, the finger does it
  $("name").value = P.name;
  let lastScreen = 0, enteredAt = performance.now(), ownGameAt = performance.now(), sayUntil = 0, readyAt = 0;
  const senses = !!(cfg.aim || cfg.flick || cfg.orient || cfg.motion);
  const needAsk = senses && [window.DeviceOrientationEvent, window.DeviceMotionEvent].some(E => typeof E !== "undefined" && typeof E.requestPermission === "function");
  P.post = obj => { obj.from = cfg.from; obj.id = id; return fetch("/send", { method: "POST", body: JSON.stringify(obj), keepalive: true }).catch(() => {}); };
  P.status = (text, ms = 1800) => {
    if (text) { $("status").textContent = text; sayUntil = performance.now() + ms; return; }
    if (performance.now() < sayUntil) return;
    const quiet = performance.now() - (lastScreen || enteredAt); $("status").textContent = !lastScreen && quiet < 8000 ? "نوصّلكم بالشاشة..." : !lastScreen || quiet > 5000 ? "لا يوجد اتصال بالشاشة..." : P.phase === "paused" ? "إيقاف مؤقت، ونكمّل من الشاشة" : cfg.hint(P.phase);
  };
  P.flash = cls => { document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), 220); };
  P.paint = () => {
    const show = P.phase === "setup" || P.phase === "over";
    document.body.classList.toggle("lobby", show);
    $("ready").classList.toggle("on", P.ready); $("ready").textContent = P.ready ? "جاهز ✔ ننتظر الباقين" : "جاهز؟ اضغط هنا";
  };

  // ------------------------------------------------------------ the phone as a remote
  let sentAt = 0, sx = 9, sy = 9;
  if (cfg.aim) {
    const A = P.aim = Motion.aimer();
    P.sendAim = () => { sentAt = performance.now(); sx = A.x; sy = A.y; P.post(cfg.aim(A.x, A.y)); };
    P.center = (ms = 350, quiet) => { if (A.ok) A.settle(ms, () => { if (!quiet) { buzz(25); P.status("تم التوسيط ✔"); } }); else { A.nudge(-A.x, -A.y); P.sendAim(); } };
    P.startAim = () => {
      const frame = () => { requestAnimationFrame(frame); A.step(); }; requestAnimationFrame(frame);
      setInterval(() => { if (Math.hypot(A.x - sx, A.y - sy) > .0015 || performance.now() - sentAt > 400) P.sendAim(); }, PACE);
    };
  } else if (cfg.flick) { P.flick = Motion.flicker(cfg.flick); P.center = () => P.flick.reset(); }
  if (cfg.aim && $("center")) $("center").onclick = () => P.center();
  function sense() {
    let first = true;
    addEventListener("deviceorientation", e => {
      if (e.beta == null) return; if (first) { first = false; P.sensors = true; document.body.classList.remove("touch"); if (cfg.aim) P.center(1200, true); P.status(); }
      if (P.aim) P.aim.feed(e); if (P.flick) P.flick.feed(e); if (cfg.orient) cfg.orient(e);
    });
    if (cfg.motion) addEventListener("devicemotion", cfg.motion);
    setTimeout(() => { if (!P.sensors) { document.body.classList.add("touch"); P.status(); } }, 1800);      // no motion sensors, or not allowed: the finger does it
  }

  // no free place in this game: say so, and offer to take turns when a round is over
  const card = document.createElement("div"); card.id = "wait"; card.innerHTML = '<b>المقاعد مليانة</b><p></p><button>دوري!</button>'; $("play").append(card);
  card.lastChild.onclick = () => { audio(); buzz(30); P.post({ t: "turn", rejoin: true, name: P.name }); };
  function queue(m) {
    const out = !!m.full && !(m.players || []).some(p => p.id === id); if (out && !document.body.classList.contains("wait")) buzz(30); document.body.classList.toggle("wait", out); if (!out) return;
    card.children[1].textContent = "هاللعبة " + (m.full === 2 ? "للاعبين اثنين بس" : "لـ " + m.full + " لاعبين") + (m.out ? ". خلصت الجولة، والدور عليكم بدل " + m.out : m.phase === "setup" || m.phase === "over" ? ". أول ما يفضى مكان تدخلون على طول" : ". تابعوا الشاشة، وأول ما تخلص الجولة يجيكم الدور");
    card.lastChild.style.display = m.out ? "" : "none";
  }

  function listen() {
    new EventSource("/events").onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m.from !== "screen") return;
      lastScreen = performance.now();
      if (m.t === "open") { if (m.game !== cfg.game && GAME_PAGE[m.game]) location.href = GAME_PAGE[m.game]; return; }       // the TV is leaving for there right now
      if (m.t === "game") {                              // follow the TV to another game only when it really moved: not while this game's screen is still talking
        if (m.game === cfg.game) ownGameAt = performance.now();
        else if (GAME_PAGE[m.game] && performance.now() - ownGameAt > 3500) location.href = GAME_PAGE[m.game];
        return;
      }
      if (m.to && m.to !== id) return;
      if (m.t === "roster" && m.game === cfg.game) {
        queue(m);
        if (m.view) Motion.view = m.view;
        P.phase = m.phase; if (m.phase !== "over" && m.phase !== "setup") { if (window.Gift && Gift.open) Gift.close(); if (window.Who && Who.open) Who.close(); } P.mine = (m.players || []).find(p => p.id === id) || null;
        if (P.mine) {
          document.documentElement.style.setProperty("--c", P.mine.color); $("me").textContent = P.mine.name;
          if (performance.now() - readyAt > 1200) P.ready = P.mine.ready;
        } else $("me").textContent = P.name + " (بانتظار الشاشة)";
        cfg.roster(P.mine, P.phase, m); P.paint(); P.status();
      } else if (m.t === "swap") { P.mine = null; P.ready = false; P.paint(); buzz([40, 60, 40]); }
      else if (m.t === "gift") { const from = performance.now(); import("./gift.js?v=1798794774").then(() => Gift.present(m, { still: () => P.phase === "over" || performance.now() - from < 2500, color: P.mine && P.mine.color, tone, vib: buzz, turn: () => typeof Land === "undefined" ? 0 : Land.r, opened: it => P.post({ t: "won", it }) })).catch(() => {}); }      // it has won: a piece of clothes for its character
      else if (m.t === "kicked") { P.mine = null; P.ready = false; P.paint(); P.status("تم إخراجك — اضغط «جاهز» للرجوع", 5000); }
      else if (m.t === "recenter") { if (P.center) P.center(m.ms || 700, !m.ms); if (m.ms && P.sensors) P.status("وجّه الجوال لنص الشاشة", m.ms); if (cfg.recenter) cfg.recenter(m); }
      else cfg.message(m);
    };
  }
  $("ready").onclick = () => { audio(); P.ready = !P.ready; readyAt = performance.now(); P.post({ t: "ready", on: P.ready, rejoin: true, name: P.name }); buzz(30); P.paint(); };
  async function enter() {
    if (P.entered) return; P.entered = true; enteredAt = performance.now();
    audio(); tone(523, 784, 0.15, "triangle", 0.2);
    P.name = ($("name").value || "").trim().slice(0, 14) || "لاعب"; localStorage.setItem("archerName", P.name);
    if (cfg.tap) cfg.tap();
    if (senses) { await Motion.ask(); sense(); }
    $("join").style.display = "none"; $("play").style.display = "flex";
    P.post({ t: "hello", name: P.name, rejoin: true });
    setInterval(() => P.post({ t: "hello", name: P.name }), 1500); setInterval(() => P.status(), 1000);
    listen(); P.paint(); if (cfg.aim) P.startAim(); cfg.entered();
    const wake = async () => { try { if (navigator.wakeLock && !document.hidden) await navigator.wakeLock.request("screen"); } catch (_) {} };
    wake(); document.addEventListener("visibilitychange", wake);
  }
  const may = askWho($("enter")); $("enter").onclick = () => { if (may()) enter(); }; $("name").addEventListener("keydown", e => { if (e.key === "Enter" && may()) enter(); });      // whoever comes in by itself (auto) is asked on the list of games, or at the first present
  const paintMute = () => { $("mute").textContent = muted ? "🔇" : "🔊"; };
  $("mute").onclick = () => { muted = !muted; localStorage.setItem("archerMute", muted ? "1" : "0"); paintMute(); audio(); tone(660, 880, 0.1, "triangle", 0.2); };
  paintMute(); leaveButton(P.post, P.status);
  P.auto = () => { if (!new URLSearchParams(location.search).get("auto") || !P.name) return; if (!needAsk) enter(); else Motion.free().then(ok => { if (ok) enter(); }); };
  return P;
}
