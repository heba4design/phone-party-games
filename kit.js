// Shared parts of the newer TV pages (slice.html, cars.html): sound, players, menus, phones.
"use strict";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ------------------------------------------------------------------ sound: all made here, no files
let AC = null, master = null, noiseBuf = null;
function audio() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
    (window.SNDCTX = window.SNDCTX || []).push(AC); { const lim = AC.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12; master = AC.createGain(); master.gain.value = 3.6; master.connect(lim).connect(AC.destination); }
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state === "suspended") AC.resume();
}
function tone(f0, f1, dur, type, vol, delay = 0) {
  if (!AC || AC.state !== "running") return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, f0, f1, vol, type = "lowpass", delay = 0) {
  if (!AC || AC.state !== "running") return;
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 30), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.03);
}
const jingle = (notes, gap = 0.1, type = "triangle", vol = 0.15, len = 0.2) => notes.forEach((f, i) => tone(f, f, len, type, vol, i * gap));
addEventListener("pointerdown", audio); addEventListener("keydown", audio); addEventListener("soundwake", audio);      // soundgate.js

// ------------------------------------------------------------------ players, menus, phones
// cfg: game, from (the phone page's name in messages), max, colors, opts, defaults, store, home, phoneUrl(info),
//      view() -> [half width, half height] in pixels of what the phones point at (the whole screen without it),
//      make(p) adds the game's own fields, extra(p) what the phone is told about its player, message(p, m), start(), menu(), pause(on)
function makeKit(cfg) {
  const K = { phase: "setup", paused: false, players: new Map(), opts: Object.assign({}, cfg.defaults), dirty: true, over0: 0 };
  const kicked = new Set(), players = K.players, queue = K.queue = new Map();      // queue: phones that found no free place, id -> {name, seen}
  const waiting = () => { for (const [id, q] of queue) if (performance.now() - q.seen > 5000 || players.has(id)) queue.delete(id); return [...queue]; };
  // who gives the place away: whoever has played the most rounds in a row, and of those the one who came last
  const leaver = () => K.ordered().filter(p => !p.kb).sort((a, b) => (b.turns || 0) - (a.turns || 0) || (b.rank || 0) - (a.rank || 0))[0];
  try { Object.assign(K.opts, JSON.parse(localStorage.getItem(cfg.store) || "{}")); } catch (_) {}
  for (const o of cfg.opts) if (!o.items.some(i => i[0] === K.opts[o.k])) K.opts[o.k] = cfg.defaults[o.k];
  K.refresh = () => { K.dirty = true; };
  K.ordered = () => [...players.values()].sort((a, b) => a.slot - b.slot);
  K.online = p => p.kb || performance.now() - p.seen < 5000;
  K.send = obj => { obj.from = "screen"; fetch("/send", { method: "POST", body: JSON.stringify(obj) }).catch(() => {}); };
  K.tell = (p, obj) => { if (!p.kb && !p.bot) { obj.to = p.id; K.send(obj); } };
  K.buildOpts = () => {
    $("opts").innerHTML = "";
    for (const o of cfg.opts) {
      if (o.show && !o.show(K)) continue;
      const row = document.createElement("div"); row.className = "pick";
      row.innerHTML = "<span>" + o.label + "</span><span></span>";
      for (const [v, t] of o.items) {
        const b = document.createElement("button"); b.textContent = t;
        if (K.opts[o.k] === v) b.className = "on";
        b.onclick = () => { K.opts[o.k] = v; localStorage.setItem(cfg.store, JSON.stringify(K.opts)); K.buildOpts(); K.refresh(); if (cfg.optChanged) cfg.optChanged(o.k); };
        row.lastChild.appendChild(b);
      }
      $("opts").appendChild(row);
    }
  };
  K.add = (id, name, kb) => {
    if (players.has(id)) return players.get(id);
    if (players.size >= cfg.max) return null;
    const used = new Set([...players.values()].map(p => p.slot));
    let slot = 0; while (used.has(slot)) slot++;
    const p = { id, name: name || "لاعب", slot, color: cfg.colors[slot], seen: performance.now(), ready: !!kb, kb: kb || 0 };
    cfg.make(p); players.set(id, p); K.buildOpts(); K.refresh();
    return p;
  };
  K.remove = id => { players.delete(id); K.buildOpts(); K.refresh(); };
  const setHTML = (el, html) => { if (el.__html !== html) { el.__html = html; el.innerHTML = html; } };
  function renderDom() {
    setHTML($("players"), K.ordered().map(p =>
      '<div class="pchip" style="border-color:' + p.color + '"><b>' + esc(p.name) + "</b>" +
      '<span class="st' + (p.ready ? " ok" : "") + '">' + (p.kb ? "الكيبورد" : !K.online(p) ? "غير متصل" : p.ready ? "✔ جاهز" : "متصل") + "</span>" +
      '<button class="x" data-rm="' + esc(p.id) + '" title="إزالة">✕</button></div>').join("") ||
      '<div class="empty">بانتظار اللاعبين... امسحوا الرمز بالجوالات</div>');
    const w = waiting().map(q => q[1].name).join(" و "); let el = $("queue"); if (!el && w) { const o = $("over").querySelector(".obox"); if (o) { el = document.createElement("div"); el.id = "queue"; o.append(el); } } if (el) setHTML(el, w ? "<b>ينتظرون دورهم: " + esc(w) + "</b> زر «دوري» بجوالهم يدخّلهم" : "");
  }
  document.addEventListener("pointerdown", e => {
    const rm = e.target.closest && e.target.closest("[data-rm]");
    if (!rm) return;
    e.preventDefault(); K.remove(rm.dataset.rm); kicked.add(rm.dataset.rm); K.send({ t: "kicked", to: rm.dataset.rm });
  });
  // how far the phones have to turn to reach the edges of what they point at: 18 degrees for half the width of the TV, in every game
  const view = () => { const [w, h] = cfg.view ? cfg.view() : [innerWidth / 2, innerHeight / 2], k = 36 / innerWidth; return [+(w * k).toFixed(1), +(h * k).toFixed(1)]; };
  function roster() {
    const out = players.size >= cfg.max && waiting().length && K.phase === "over" ? leaver() : null;
    K.send({ t: "roster", game: cfg.game, phase: K.paused ? "paused" : K.phase, view: view(), full: players.size >= cfg.max ? cfg.max : 0, out: out ? out.name : "",
      players: K.ordered().filter(p => !p.kb).map(p => Object.assign({ id: p.id, name: p.name, color: p.color, ready: p.ready }, cfg.extra(p))) });
  }
  setInterval(roster, 800);
  setInterval(() => K.send({ t: "game", game: cfg.game }), 1000);
  setInterval(K.refresh, 1000);
  K.onMessage = m => {
    if (m.from !== cfg.from || !m.id) return;
    if (kicked.has(m.id)) { if (!m.rejoin) return; kicked.delete(m.id); }
    let p = players.get(m.id);
    if (!p) {
      if (m.t !== "hello" && !m.rejoin) return;
      p = K.add(m.id, m.name); if (!p) queue.set(m.id, { name: String(m.name || "لاعب").slice(0, 14), seen: performance.now() });
      if (!p && m.t === "turn" && K.phase === "over") { const o = leaver(); if (o) { players.delete(o.id); p = K.add(m.id, m.name); K.send({ t: "swap", to: o.id, name: p.name }); } }      // a round is over: the next one in the queue takes a place
      if (!p) { if (K.phase === "setup") $("setupMsg").textContent = "اللعبة لـ" + (cfg.max === 2 ? "لاعبين اثنين" : cfg.max + " لاعبين") + " — احذفوا لاعب عشان يدخل غيره"; return; }
    }
    p.seen = performance.now();
    if (m.name && m.name !== p.name) { p.name = String(m.name).slice(0, 14); K.refresh(); }
    if (m.t === "ready") {
      if (K.phase !== "setup" && K.phase !== "over") return;
      p.ready = !!m.on; K.refresh();
      const live = [...players.values()].filter(K.online);
      if (live.length && live.every(q => q.ready)) K.start();
    } else if (m.t === "won") { if (K.phase === "over" && kit) kit.then(() => Gift.won(p.id, m.it)); } else if (m.t !== "hello") cfg.message(p, m);
  };
  new EventSource("/events").onmessage = e => { try { K.onMessage(JSON.parse(e.data)); } catch (_) {} };

  K.overlay = which => {
    for (const id of ["setup", "over", "pause"]) $(id).classList.toggle("show", id === which);
    $("pauseBtn").style.display = which === null && K.phase === "play" ? "block" : "none";
    if (which && window.News) News.clear();
    if (cfg.overlay) cfg.overlay(which);
  };
  K.big = (big, small, color) => {
    const m = $("msg"); m.style.color = color || ""; m.innerHTML = esc(big) + (small ? "<small>" + esc(small) + "</small>" : "");
    m.classList.remove("zoom"); void m.offsetWidth; m.classList.add("zoom"); K.msgAt = performance.now();
  };
  K.clearMsg = (after = 0) => { const at = K.msgAt; setTimeout(() => { if (K.msgAt === at) $("msg").innerHTML = ""; }, after); };
  K.start = () => {
    if (!players.size) { $("setupMsg").textContent = "أضيفوا لاعب أول: امسحوا الرمز بالجوال، أو «لاعب بالكيبورد»"; return; }
    for (const p of [...players.values()]) if (!K.online(p)) players.delete(p.id);
    if (!players.size) { K.refresh(); return; }
    $("setupMsg").textContent = ""; K.paused = false; cfg.start();
    for (const p of players.values()) p.ready = !!p.kb;
    for (const p of players.values()) p.turns = (p.turns || 0) + 1;
    K.refresh(); roster();
  };
  K.setPaused = on => { if (K.phase !== "play") return; K.paused = on; if (on) VO.stop(); if (cfg.pause) cfg.pause(on); K.overlay(on ? "pause" : null); K.refresh(); };
  K.toMenu = () => { VO.stop(); K.phase = "setup"; K.paused = false; $("msg").innerHTML = ""; cfg.menu(); K.overlay("setup"); K.refresh(); };
  // whoever has won gets a present, a piece of clothes for their character (gift.js): it comes down on the TV and on the phone at the same time, and the phone opens it
  let kit = null; function presents(L, why, rows) {
    const mine = K.over0 = {}, ms = 1500; kit = null; L = L.filter(p => p && !p.kb && !p.bot && players.get(p.id) === p); if (!L.length) return; const no = Date.now().toString(36); let not = ""; try { not = sessionStorage.getItem("giftsGiven") || ""; } catch (_) { void _; } L.forEach((p, i) => K.tell(p, { t: "gift", no, ms, why: why || "", of: [i, L.length], not }));
    kit = import("./gift.js?v=1798794774").then(() => Gift.award(L, { ms, tone, still: () => K.phase === "over" && K.over0 === mine, free: Gift.beside($("over")), side: cfg.side || "left", row: p => { let i = rows.length - 1; while (i >= 0 && rows[i].color !== p.color) i--; return $("ranks").children[i]; } })).catch(e => console.error(e));
  }
  // rows: [{color, name, note, score}]; win: the players who get a present, why: "" for the first place, "co" all of them together, "rec" for a new record, "solo" for a game won alone
  K.results = (title, color, rows, win = [], why = "") => {
    const medals = ["🥇", "🥈", "🥉"], place = []; rows.forEach((r, i) => { place[i] = i && typeof r.score === "number" && r.score === rows[i - 1].score ? place[i - 1] : i; });      // the same points, the same medal
    $("winner").textContent = title; $("winner").style.color = color || ""; for (const p of players.values()) p.rank = rows.findIndex(r => r.color === p.color);
    $("ranks").innerHTML = rows.map((r, i) => '<div class="rank" style="border-inline-start:6px solid ' + r.color + '"><span class="md">' + (r.md !== undefined ? r.md : medals[place[i]] || place[i] + 1) +
      '</span><span class="nm">' + esc(r.name) + '<div class="st">' + esc(r.note || "") + '</div></span><span class="sc">' + esc(r.score) + "</span></div>").join("");
    K.phase = "over"; setTimeout(() => { if (K.phase === "over") K.overlay("over"); }, 600); K.refresh(); presents(win, why, rows);
  };
  K.tick = () => {
    if (K.dirty) { K.dirty = false; renderDom(); roster(); }
    if (K.phase === "setup" || K.phase === "over") for (const p of players.values()) if (!p.kb && performance.now() - p.seen > 12000) K.remove(p.id);
  };
  K.keys = {};
  addEventListener("keydown", e => {
    K.keys[e.code] = true;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (!e.repeat && cfg.key) cfg.key(e.code, true);
    if (!e.repeat && (e.code === "KeyP" || e.code === "Escape") && K.phase === "play") K.setPaused(!K.paused);
  });
  addEventListener("keyup", e => { K.keys[e.code] = false; if (cfg.key) cfg.key(e.code, false); });
  addEventListener("blur", () => { K.keys = {}; });
  $("go").onclick = $("again").onclick = K.start; $("toMenu").onclick = $("pMenu").onclick = K.toMenu;
  $("pResume").onclick = () => K.setPaused(false); $("pRestart").onclick = K.start; $("pauseBtn").onclick = () => K.setPaused(true);
  $("homeBtn").onclick = () => { location.href = cfg.home; };
  $("addKey").onclick = () => { const n = [...players.values()].filter(p => p.kb).map(p => p.kb), k = !n.includes(1) ? 1 : !n.includes(2) ? 2 : 0; if (k) K.add("kb" + k, "كيبورد " + (k === 1 ? "الأسهم" : "WASD"), k); };
  fetch("/info").then(r => r.json()).then(info => {
    if (!info.ips.length) { $("qr").textContent = "لم يُعثر على شبكة واي فاي."; return; }
    const url = cfg.phoneUrl(info); $("url").textContent = url;
    if (window.qrcode) { const q = qrcode(0, "M"); q.addData(url); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
    else $("qr").textContent = "اكتبوا العنوان التالي في متصفح الجوال";
  }).catch(() => { $("qr").textContent = "تعذر الاتصال بالخادم"; });
  K.buildOpts(); renderDom();
  return K;
}
