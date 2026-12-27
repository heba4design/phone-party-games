// What every new TV game shares: the menu, the players and their phones, computer players, clock, scores, messages, pause and results.
// A game page has a canvas #c; makeShow(cfg) builds everything else.
"use strict";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const signs = s => String(s).replace(/(^|[^\u2066\d])([+\u2212-]\d+(?:\.\d+)?)/g, "$1\u2066$2\u2069"), esc = s => signs(String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
// "+5" stays "+5" between Arabic words, and the "!" stands at the end of them, on canvases too
for (const k of ["fillText", "strokeText"]) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (s, ...a) { const d = this.direction, l = this.textAlign; if (d !== "rtl" && /[\u0600-\u06ff]/.test(s)) { this.direction = "rtl"; if (l === "start") this.textAlign = "left"; else if (l === "end") this.textAlign = "right"; } f.call(this, this.direction === "rtl" ? signs(s) : s, ...a); this.direction = d; this.textAlign = l; }; }
const WEB = !!window.NET_ROLE, VER = window.VOICE_VER || "", pageUrl = (n, q = "") => WEB ? n + ".html?v=" + VER + (q ? "&" + q : "") : "/" + n + (q ? "?" + q : "");
const mod = f => "./" + f + (VER ? "?v=" + VER : "");    // address of one of our scripts, always the newest
const say = (group, o) => { try { if (window.VO) VO.say(group, o); } catch (_) {} };
const forN = n => { n = String(n); return n.startsWith("الل") ? "ل" + n.slice(2) : n.startsWith("ال") ? "لل" + n.slice(2) : "لـ" + n; }, wins = n => "الفوز " + forN(n) + "!";      // "للصقور", not "لـالصقور"
const arNum = (n, one, two, few, many) => n === 0 ? "ولا " + one : n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + " " + few : n + " " + (many || one);

// cfg: game, title, people, min, max, bots (true = computer players may join), teams (names), steps [[gesture, title, text]], opts, defaults,
//      make(p), extra(p), message(p, m), start(team), menu(), joined(p), left(p), changed(p), pause(on), optChanged(k), lobbyNote()
function makeShow(cfg) {
  const K = { phase: "setup", paused: false, players: new Map(), team: [], opts: Object.assign({}, cfg.defaults), cfg }, players = K.players, kicked = new Set(), store = cfg.game + "Opts", now = () => performance.now();
  try { Object.assign(K.opts, JSON.parse(localStorage.getItem(store) || "{}")); } catch (_) {} for (const o of cfg.opts || []) if (!o.items.some(i => i[0] === K.opts[o.k])) K.opts[o.k] = cfg.defaults[o.k];
  document.documentElement.dataset.game = cfg.game; document.documentElement.dataset.side = "tv"; document.title = cfg.title + " — الشاشة";
  const ico = { home: '<path d="M6 24L24 8l18 16M11 20v21h26V20"/>', snd: '<path d="M7 18v12h8l11 9V9L15 18zM33 17q5 7 0 14M38 11q10 13 0 26"/>', off: '<path d="M7 18v12h8l11 9V9L15 18zM33 18l10 12M43 18L33 30"/>', full: '<path d="M7 17V7h10M31 7h10v10M41 31v10H31M17 41H7V31"/>', pause: '<path d="M16 9v30M32 9v30"/>' }, svg = k => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + ico[k] + "</svg>";
  document.body.insertAdjacentHTML("beforeend", '<div class="vig"></div><div id="flash"></div><div id="dark"></div>' +
    '<div id="hud"><div id="clock"><div class="n"></div><div class="l"></div></div><div id="board"></div><div id="ribbon"><div class="r1"><b></b><span></span></div></div><div id="toast"></div><div id="big" class="sticker"></div></div>' +
    '<div class="corner"><button class="pau" id="bPause">' + svg("pause") + '</button><button id="bMute" aria-label="الصوت"></button><button class="lob" id="bFull">' + svg("full") + 'ملء الشاشة</button><button class="lob" id="bHome">' + svg("home") + "الرئيسية</button></div>" +
    '<div id="lobby" class="layer show"><div class="side"><div class="ttl"><h1 class="sticker">' + cfg.title + '</h1><div class="ppl">' + cfg.people + '</div></div><div class="main card"><div class="steps">' + cfg.steps.map(s => '<div class="step">' + Gest(s[0]) + "<b>" + s[1] + "</b><span>" + s[2] + "</span></div>").join("") +
    '</div><div id="opts"></div><div class="acts"><button class="go" id="bGo">ابدأوا</button>' + (cfg.bots ? '<button class="alt" id="bBot">+ لاعب آلي</button>' : "") + '<div id="note"></div></div></div></div><div class="join card"><h2>امسحوا الرمز بجوالاتكم</h2><div id="qr">جارٍ التحميل..</div><div id="url"></div></div><div class="crew" id="crew"></div></div>' +
    '<div id="pause" class="layer"><div class="card"><h2>وقفة!</h2><p id="pWhy"></p><div class="acts"><button class="go" id="bResume">كمّلوا</button><button class="alt" id="bRestart">من البداية</button><button class="alt" id="bMenu">القائمة</button></div></div></div>' +
    '<div id="over" class="layer"><div class="side"><h1 class="sticker" id="oTitle"></h1><div class="sub" id="oSub"></div><div class="card" id="oRows"></div><div class="aw" id="oAw"></div><div class="acts"><button class="go" id="bAgain">مرة ثانية!</button><button class="alt" id="bMenu2">القائمة</button></div><div class="hint">أو اضغطوا كلكم «جاهز» في جوالاتكم</div></div></div>');

  // ---------------------------------------------------------------- talking to the phones
  K.send = o => { o.from = "screen"; fetch("/send", { method: "POST", body: JSON.stringify(o) }).catch(() => {}); };
  // cfg.keep(o) → a name: the last message of that name is sent again when a phone comes back in the middle of a game (null = forget all)
  K.tell = (p, o) => { if (p && !p.bot) { if (cfg.keep) { const k = cfg.keep(o); if (k === null) p.kept = {}; else if (k) { (p.kept = p.kept || {})[k] = Object.assign({}, o, { on: now() }); } } o.to = p.id; K.send(o); } };
  K.all = o => K.send(o);
  K.ordered = () => [...players.values()].sort((a, b) => a.slot - b.slot); K.online = p => p.bot || now() - p.seen < 5500 || p.busy > now(); K.humans = () => K.ordered().filter(p => !p.bot);
  // a phone that is cut off in the middle of a game (locked, a call, no battery): the games ask K.away(p) and go on without it
  K.away = p => !p || !p.bot && (!players.has(p.id) || !K.online(p));
  const lead = () => { const l = K.humans().filter(K.online); return l.length ? l[0].id : null; };
  let rosterAt = 0, dirty = true; K.refresh = () => { dirty = true; };
  function roster() {
    rosterAt = now(); const L = lead(), o = { t: "roster", game: cfg.game, phase: K.paused ? "paused" : K.phase, lead: L, players: K.ordered().filter(p => !p.bot).map(p => Object.assign({ id: p.id, name: p.name, color: p.color, look: p.look, ready: p.ready, slot: p.slot, team: p.team, tn: TM() ? cfg.teams[p.team] : undefined, tc: TM() ? cfg.teamColors[p.team] : undefined, wait: K.phase !== "setup" && K.phase !== "over" && !K.team.includes(p) }, cfg.extra ? cfg.extra(p) : {})) };
    if (K.phase === "setup") { o.o = (cfg.opts || []).filter(q => !q.show || q.show(K)).map(q => ({ k: q.k, l: q.label, i: q.items, v: K.opts[q.k] })); o.bots = cfg.bots ? K.ordered().filter(p => p.bot).length : -1; o.n = players.size; o.max = cfg.max; } K.send(o);
  }
  K.roster = roster;

  // ---------------------------------------------------------------- players
  const BOTS = ["روبو", "الذيب", "فلافل", "أبو سريع", "كبسة", "البطل", "شطّة", "نشمي", "دونات", "بطارية", "سمبوسة", "الصاروخ"];
  // what a phone says it looks like: a word (Mochi.code); a number comes from a page that is still open from before the new characters
  const lookOf = l => typeof l === "number" ? Mochi.of(l) : Mochi.clean(l);
  // the colour of somebody's name, boat, gloves …: of those that are still free the one closest to the character's body
  const hue = (look, me) => { const a = Mochi.hex3(Mochi.parse(look).skin), taken = new Set([...players.values()].filter(p => p !== me).map(p => p.color)), free = Faces.COLORS.filter(c => !taken.has(c)), far = c => { const b = Mochi.hex3(c.slice(1)), m = (a[0] + b[0]) / 2; return (2 + m / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (3 - m / 256) * (a[2] - b[2]) ** 2; }; return (free.length ? free : Faces.COLORS).reduce((x, y) => far(y) < far(x) ? y : x); };
  function add(id, name, bot, look) {
    if (players.has(id)) return players.get(id); if (players.size >= cfg.max) { if (bot) return null; const b = K.ordered().reverse().find(p => p.bot); if (!b || !["setup", "over"].includes(K.phase)) return null; K.remove(b.id); }
    const used = new Set([...players.values()].map(p => p.slot)); let slot = 0; while (used.has(slot)) slot++; look = bot ? Mochi.guest() : lookOf(look) || Mochi.starter();
    const p = { id, name: name || "لاعب", slot, color: hue(look), look, seen: now(), ready: !!bot, bot: !!bot, score: 0, off: 0 }; if (cfg.teams) { const n = cfg.teams.map((_, i) => [...players.values()].filter(q => q.team === i).length); p.team = n.indexOf(Math.min(...n)); }
    if (cfg.make) cfg.make(p); players.set(id, p); if (cfg.joined) cfg.joined(p); sfx.pop(1 + slot * .12); K.refresh(); return p;
  }
  K.remove = id => { const p = players.get(id); if (!p) return; players.delete(id); K.team = K.team.filter(q => q !== p); if (cfg.left) cfg.left(p); K.refresh(); };
  K.addBot = () => { const used = new Set([...players.values()].map(p => p.name)), n = pick(BOTS.filter(b => !used.has(b))) || "روبو"; return add("bot" + Math.random().toString(36).slice(2, 8), n, true); };
  K.dropBot = () => { const b = K.ordered().reverse().find(p => p.bot); if (b) K.remove(b.id); };
  K.add = add;
  const html = (el, h) => { if (el.__h !== h) { el.__h = h; el.innerHTML = h; } };
  const chips = new Map(); function crewDom() {
    const box = $("crew"), list = K.ordered(); box.classList.toggle("many", list.length > 4); for (const [id, el] of chips) if (!players.has(id)) { el.remove(); chips.delete(id); }
    for (const p of list) { let el = chips.get(p.id); if (!el) { el = document.createElement("div"); chips.set(p.id, el); el.className = "chip"; box.appendChild(el); } el.classList.toggle("ok", p.ready && !p.bot); const st = p.bot ? "لاعب آلي" : !K.online(p) ? "انقطع الاتصال" : p.ready ? "جاهز ✔" : "بانتظار «جاهز»"; html(el, '<div class="f">' + Faces.svg(p.look, p.color, { mood: p.ready && !p.bot ? "joy" : "happy" }) + "</div><div><b>" + esc(p.name) + "</b><i>" + st + "</i></div>" + (TM() ? '<button class="tm" style="--tc:' + cfg.teamColors[p.team] + '" data-tm="' + p.id + '">' + cfg.teams[p.team] + "</button>" : "") + '<button class="x" data-rm="' + p.id + '" aria-label="إزالة">✕</button>'); }
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-rm],[data-tm]"); if (!b) return; if (b.dataset.rm) { const p = players.get(b.dataset.rm); if (p && !p.bot) { kicked.add(p.id); K.send({ t: "kicked", to: p.id }); } K.remove(b.dataset.rm); } else K.swap(players.get(b.dataset.tm)); });
  K.swap = p => { if (!p || !TM() || K.phase !== "setup") return; p.team = (p.team + 1) % cfg.teams.length; sfx.pop(1.3); if (cfg.changed) cfg.changed(p); K.refresh(); };
  let wasTM = null; const TM = () => !!cfg.teams && (!cfg.teamsOn || !!cfg.teamsOn(K));      // teams count only in some of a game's modes
  K.setOpt = (k, v) => { const o = (cfg.opts || []).find(q => q.k === k); if (!o || !o.items.some(i => i[0] === v)) return; K.opts[k] = v; localStorage.setItem(store, JSON.stringify(K.opts)); sfx.click(); optsDom(); if (cfg.optChanged) cfg.optChanged(k); if (cfg.teamsOn && cfg.changed && TM() !== wasTM) { wasTM = TM(); for (const p of players.values()) cfg.changed(p); } K.refresh(); };
  function optsDom() { $("opts").innerHTML = ""; for (const o of cfg.opts || []) { if (o.show && !o.show(K)) continue; const r = document.createElement("div"); r.className = "opt"; r.innerHTML = "<b>" + o.label + "</b>"; for (const [v, t] of o.items) { const b = document.createElement("button"); b.textContent = t; if (K.opts[o.k] === v) b.className = "on"; b.onclick = () => K.setOpt(o.k, v); r.appendChild(b); } $("opts").appendChild(r); } }
  K.optsDom = optsDom; const note = t => { $("note").textContent = t || ""; }; K.note = note;

  const allReady = () => { const l = K.humans().filter(K.online); return l.length > 0 && l.every(p => p.ready); };
  function command(p, m) {
    const boss = p.id === lead(), live = !["setup", "over"].includes(K.phase);
    switch (m.k) {
      case "start": if (!live) K.start(); break; case "opt": if (K.phase === "setup") K.setOpt(m.o, m.v); break; case "bot": if (cfg.bots && !live) K.addBot(); break; case "nobot": if (!live) K.dropBot(); break; case "team": K.swap(p); break;
      case "pause": if (live) K.setPaused(true); break; case "resume": K.setPaused(false); break; case "restart": if (boss) K.start(); break; case "menu": if (boss) K.toMenu(); break; case "home": if (!live) K.home(); break;
    }
  }
  K.onMessage = m => {
    if (m.t === "leave" && m.from !== "screen" && ["setup", "over"].includes(K.phase)) return K.home(); if (m.from !== "pk" || !m.id) return; if (kicked.has(m.id)) { if (!m.rejoin) return; kicked.delete(m.id); } let p = players.get(m.id);
    if (m.t === "ping") { if (p) p.seen = now(); K.send({ t: "pong", to: m.id, c: m.c, s: now() }); return; }
    if (!p) { if (m.t !== "hello" && !m.rejoin) return; p = add(m.id, m.name, false, m.look); if (!p) { note("اللعبة فل! احذفوا لاعب عشان يدخل غيره"); return; } }
    if (m.t === "hello" && m.open && p.kept && ["play", "countdown", "intro"].includes(K.phase)) { const L = Object.values(p.kept); setTimeout(() => { for (const o of L) K.send(Object.assign({}, o, { to: p.id, again: 1, ago: Math.round((now() - o.on) / 100) / 10 })); }, 700); }
    p.seen = now(); if (m.name && m.name !== p.name) { p.name = String(m.name).slice(0, 14); if (cfg.changed) cfg.changed(p); K.refresh(); } const lk = m.look === undefined ? null : lookOf(m.look); if (lk && lk !== p.look) { p.look = lk; if (K.phase === "setup") p.color = hue(lk, p); if (cfg.changed) cfg.changed(p); if (K.phase === "over") { const r = rowOf(p); if (r && r.dataset.p === p.id) r.querySelector(".f").innerHTML = Faces.svg(lk, p.color, { mood: "joy" }); } K.refresh(); }
    if (m.t === "ready") { if (!["setup", "over"].includes(K.phase)) return; if (p.ready !== !!m.on) { p.ready = !!m.on; if (p.ready) { sfx.good(); if (p.fig && p.fig.feel) p.fig.feel("joy", 1.5); } } K.refresh(); if (allReady()) K.start(); } else if (m.t === "cmd") command(p, m); else if (m.t === "emo") K.emo(p, m.e); else if (m.t === "won") { if (K.phase === "over" && Mochi.nameOf(m.it)) prize(p, m.it); } else if (m.t !== "hello" && cfg.message) cfg.message(p, m);
  };
  new EventSource("/events").onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } K.onMessage(m); };
  // m.at of a phone is already in the TV's time (see pocket.js), so everybody is judged by when they did it, not by when the news arrived
  K.when = m => { const t = now(); return m.at && Math.abs(t - m.at) < 1500 ? Math.min(m.at, t) : t; };

  // ---------------------------------------------------------------- what is on the screen
  let clockT = null; K.clock = (n, line, hurry) => { const c = $("clock"), key = n + "|" + line + "|" + hurry; if (clockT === key) return; clockT = key; c.classList.toggle("on", n !== null && n !== undefined || !!line); c.children[0].textContent = n === null || n === undefined ? "" : n; c.children[1].textContent = line || ""; c.classList.toggle("hurry", !!hurry); };
  let bigTo = 0; K.big = (text, small, color, ms = 1500) => { const b = $("big"); clearTimeout(bigTo); b.className = "sticker"; b.style.color = color || ""; b.style.fontSize = String(text).length > 14 ? "calc(var(--u) * 7)" : ""; b.innerHTML = esc(text) + (small ? "<small>" + esc(small) + "</small>" : ""); void b.offsetWidth; b.classList.add("zoom"); if (ms) bigTo = setTimeout(() => { b.classList.add("bye"); bigTo = setTimeout(() => { b.innerHTML = ""; b.className = "sticker"; }, 220); }, ms); };
  K.clear = () => { clearTimeout(bigTo); $("big").innerHTML = ""; clearTimeout(ribTo); $("ribbon").className = ""; };
  let ribTo = 0; K.ribbon = (title, sub, ms = 1700) => { const r = $("ribbon"); clearTimeout(ribTo); r.className = ""; r.querySelector("b").textContent = title; r.querySelector("span").textContent = sub || ""; void r.offsetWidth; r.className = "on"; sfx.whoosh(); ribTo = setTimeout(() => { r.className = "on out"; sfx.swish(); ribTo = setTimeout(() => { r.className = ""; }, 350); }, ms); };
  // what somebody won for the character: said once for everybody, and it stays beside the name in the list
  const rowOf = p => Array.from($("oRows").children).find(r => r.dataset.p.split(" ").includes(p.id)); function prize(p, it) {
    const c = document.createElement("canvas"); c.width = c.height = 160; try { Mochi.thumb(c.getContext("2d"), 160, it, p.look); } catch (e) { console.error(e); } const b = $("toast"), im = '<img alt="" src="' + c.toDataURL() + '">'; K.toast("", 5200); b.classList.add("gift"); b.innerHTML = im + "<span>" + esc("هدية " + p.name + ": " + Mochi.kindOf(it).one) + "<b>" + esc(Mochi.nameOf(it)) + "</b></span>"; sfx.great();
    const row = rowOf(p); if (row && row.querySelectorAll(".g").length < 4) { const g = document.createElement("div"); g.className = "g"; g.innerHTML = im; row.insertBefore(g, row.lastChild); }
  }
  let toastTo = 0; K.toast = (t, ms = 1800) => { const b = $("toast"); b.textContent = t; b.className = "on"; clearTimeout(toastTo); toastTo = setTimeout(() => { b.classList.remove("on"); }, ms); };
  K.flash = (c = "#fff", k = .5, ms = 260) => { $("flash").animate([{ opacity: k, background: c }, { opacity: 0, background: c }], ms); }; K.dark = k => { $("dark").style.opacity = k; };
  // the score cards. rows: [{p, score, text, bar, on, dim}], place "", "top" (left), "topr", "wide" (beside the clock)
  const cards = new Map(); let boardKey = ""; K.board = (rows, place = "") => {
    const box = $("board"); if (!rows) { box.className = "off"; return; } box.className = place; const key = rows.map(r => (r.p || r).id).join();
    if (key !== boardKey) { boardKey = key; box.innerHTML = ""; cards.clear(); for (const r of rows) { const el = document.createElement("div"); el.className = "pc"; el.innerHTML = '<div class="f"></div><div class="w"><div class="nm"></div><div class="tx"></div><div class="bar"><i></i></div></div><div class="sc"></div>'; box.appendChild(el); cards.set(r.p.id, { el, v: {} }); } }
    // "wide": on both sides of the clock, half of the cards left and half right
    if (place === "wide") { const L = [...box.children], h = Math.ceil(L.length / 2), r = L.length - h; L.forEach((e, i) => { e.style.marginLeft = i === h ? "calc(var(--u) * 14)" : ""; }); box.style.paddingRight = "calc(var(--u) * " + ((h - r) * 16.3 + (r ? 0 : 14)) + ")"; } else if (box.style.paddingRight) { box.style.paddingRight = ""; for (const e of box.children) e.style.marginLeft = ""; }
    for (const r of rows) { const c = cards.get(r.p.id), v = c.v, e = c.el, set = (k, x, f) => { if (v[k] !== x) { const old = v[k]; v[k] = x; f(old); } };
      set("face", r.p.look + r.p.color + (r.mood || "happy"), () => { e.children[0].innerHTML = r.p.face || Faces.svg(r.p.look, r.p.color, { mood: r.mood || "happy" }); }); set("color", r.p.color, () => e.style.setProperty("--pc", r.p.color)); set("name", r.p.name, () => { e.querySelector(".nm").textContent = r.p.name; }); set("text", r.text || "", () => { e.querySelector(".tx").textContent = r.text || ""; });
      set("score", r.score === undefined ? "" : r.score, old => { e.querySelector(".sc").textContent = r.score === undefined ? "" : r.score; if (old !== undefined && typeof r.score === "number" && r.score > old) { e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); } }); set("on", !!r.on, () => e.classList.toggle("act", !!r.on)); set("dim", !!r.dim, () => e.classList.toggle("dim", !!r.dim)); set("bar", r.bar === undefined ? -1 : Math.round(r.bar * 200) / 200, () => { const b = e.querySelector(".bar"); b.classList.toggle("on", r.bar !== undefined); if (r.bar !== undefined) { b.firstChild.style.transform = "scaleX(" + clamp(r.bar, 0, 1) + ")"; b.firstChild.style.background = r.barC || ""; } }); }
  };
  // a little face or a clap somebody sends from the phone while the others play
  const EMO = { ha: 1, clap: 1, wow: 1, fire: 1, boo: 1, love: 1 }, emoAt = new Map(); K.emo = (p, e) => { if (!EMO[e] || now() - (emoAt.get(p.id) || 0) < 450) return; emoAt.set(p.id, now()); const c = cards.get(p.id), r = c && c.el.isConnected ? c.el.getBoundingClientRect() : null, el = document.createElement("div"); el.className = "emo"; el.innerHTML = Faces.react(e); el.style.left = (r ? r.left + r.width / 2 : innerWidth * rnd(.15, .85)) + "px"; el.style.top = (r ? (r.top > innerHeight / 2 ? r.top : r.bottom + 60) : innerHeight * .8) + "px"; $("hud").appendChild(el); setTimeout(() => el.remove(), 1700); sfx.pop(rnd(1, 1.6)); if (cfg.emo) cfg.emo(p, e); };
  K.layer = w => { for (const id of ["lobby", "pause", "over"]) $(id).classList.toggle("show", id === w); document.body.classList.toggle("live", w !== "lobby" && w !== "over"); };

  // ---------------------------------------------------------------- the course of a game
  K.start = () => {
    for (const p of [...players.values()]) if (!K.online(p)) K.remove(p.id); const n = players.size; if (!n) { note("امسحوا الرمز بجوال واحد على الأقل"); sfx.no(); return false; }
    if (n < cfg.min) { if (cfg.bots) while (players.size < cfg.min) K.addBot(); else { note("نحتاج " + arNum(cfg.min, "لاعب", "لاعبين", "لاعبين") + " على الأقل"); sfx.no(); for (const p of players.values()) if (!p.bot) p.ready = false; K.refresh(); return false; } } const why = cfg.check && cfg.check(K); if (why) { note(why); sfx.no(); for (const p of players.values()) if (!p.bot) p.ready = false; K.refresh(); return false; }
    note(""); K.paused = false; K.clear(); K.team = K.ordered(); for (const p of K.team) { p.score = 0; p.ready = p.bot; p.cut = false; p.busy = 0; } K.phase = "intro"; K.layer(null); try { if (window.VO) VO.stop(); } catch (_) {} say("start", { must: true }); cfg.start(K.team); K.refresh(); roster(); return true;
  };
  // 3, 2, 1: the phones find their middle meanwhile
  let counting = 0; K.count = (after, text = "يلا!", sub = "") => { const my = ++counting; K.phase = "countdown"; K.refresh(); K.send({ t: "center" }); let n = 3; const step = () => { if (my !== counting || K.phase !== "countdown") return; if (K.paused) { setTimeout(step, 200); return; } if (n > 0) { K.big(String(n), n === 3 ? sub : "", "", 720); sfx.tick(); if (n === 1) K.send({ t: "center" }); n--; setTimeout(step, 780); } else { K.big(text, "", "#ffc23d", 700); sfx.go(); K.phase = "play"; K.refresh(); roster(); after(); } }; step(); };
  K.setPaused = (on, why) => { if (["setup", "over"].includes(K.phase) || K.paused === on) return; K.paused = on; $("pWhy").textContent = on && why || ""; K.layer(on ? "pause" : null); if (on) { Snd.hush(); try { VO.stop(); } catch (_) {} } if (cfg.pause) cfg.pause(on); sfx.click(); K.refresh(); };
  K.toMenu = () => { counting++; K.phase = "setup"; K.paused = false; K.team = []; K.clear(); K.clock(null); K.board(null); K.dark(0); try { VO.stop(); } catch (_) {} cfg.menu(); K.layer("lobby"); K.refresh(); };
  // back to the list of all games; the phones hear it first, so that they come along at once
  let leaving = false; K.home = () => { if (leaving) return; leaving = true; K.send({ t: "open", game: "home" }); setTimeout(() => { location.href = pageUrl("home"); }, 150); }; addEventListener("pageshow", e => { if (e.persisted) leaving = false; });
  // r: title, sub, rows [{p or {name, color, look}, score, note, who: [players of a team]}], awards [{icon, title, who}], tie
  // the first place wins a new piece for its character (everybody, when all of them together made it: coop + won): the phone picks one that it does not have yet.
  // Nobody wins alone, except where the game says so (prize: true)
  K.finish = r => { const gid = Date.now().toString(36);
    r.rows.forEach((q, i) => { const o = r.rows[i - 1]; if (!q.place) q.place = o && typeof q.score === "number" && q.score === o.score ? o.place : i + 1; });      // the same score is the same place
    counting++; K.phase = "over"; for (const p of players.values()) p.kept = null; K.paused = false; K.clock(null); K.board(null); K.clear(); Snd.hush(); for (const p of players.values()) p.ready = p.bot; $("oTitle").textContent = r.title; $("oTitle").style.color = r.color || ""; $("oSub").textContent = r.sub || "";
    $("oRows").classList.toggle("many", r.rows.length > 4); $("oRows").innerHTML = r.rows.map((q, i) => '<div class="rk" data-p="' + esc((q.who || [q.p]).map(p => p.id || "").join(" ")) + '" style="--pc:' + (q.p.color || "#ffc23d") + ";animation-delay:" + (.25 + (r.rows.length - i) * .12) + 's"><div class="p">' + (q.place || i + 1) + '</div><div class="f">' + (q.p.face || Faces.svg(q.p.look || 0, q.p.color, { mood: q.place === 1 || r.coop && r.won ? "joy" : i === r.rows.length - 1 && r.rows.length > 2 ? "sad" : "happy" })) + '</div><div class="n">' + esc(q.p.name) + (q.note ? "<small>" + esc(q.note) + "</small>" : "") + '</div><div class="s">' + esc(q.score === undefined ? "" : q.score) + "</div></div>").join("");
    $("oAw").innerHTML = (r.awards || []).slice(0, 3).map((a, i) => '<div style="animation-delay:' + (1 + i * .25) + 's"><em>' + a.icon + "</em><b>" + esc(a.title) + "</b><span>" + esc(a.who) + "</span></div>").join(""); setTimeout(() => { if (K.phase === "over") K.layer("over"); }, r.delay === undefined ? 900 : r.delay);
    r.rows.forEach((q, i) => { for (const p of q.who || [q.p]) if (p.id && players.has(p.id)) K.tell(p, { t: "result", place: q.place || i + 1, n: r.rows.length, score: q.score, note: q.who ? "فريق " + q.p.name : q.note, title: r.title, co: r.coop ? 1 : 0, gift: (r.coop ? r.won : (q.place || i + 1) === 1 && (r.prize === undefined ? r.rows.length > 1 : r.prize)) ? gid : 0 }); });      // who: the members of a team
    try { if (window.VO) VO.finish({ players: K.team.filter(p => !p.bot).length > 1 ? 2 : 1, tie: r.tie, still: () => K.phase === "over" }); } catch (_) {} K.refresh(); roster();
  };
  let cutAt = 0; function cuts() {
    if (K.paused || !["intro", "countdown", "play"].includes(K.phase) || now() < cutAt) return; cutAt = now() + 400; const H = K.team.filter(p => !p.bot && players.has(p.id)); let fresh = false;
    for (const p of H) { const a = !K.online(p); if (a === !!p.cut) continue; p.cut = a; fresh = fresh || a; K.toast(a ? "انقطع جوال " + p.name : "رجع " + p.name, 2200); } if (fresh && H.every(p => p.cut)) K.setPaused(true, H.length > 1 ? "انقطعت كل الجوالات، افتحوها ونكمّل" : "انقطع الجوال، افتحوه ونكمّل");
  }
  K.tick = () => { cuts(); if (dirty) { dirty = false; crewDom(); roster(); } else if (now() - rosterAt > 750) roster(); if (K.phase === "setup" || K.phase === "over") for (const p of [...players.values()]) if (!p.bot && now() - p.seen > 12000) K.remove(p.id); };
  setInterval(() => { if (!leaving) K.send({ t: "game", game: cfg.game }); }, 1000); setInterval(() => { if (K.phase === "setup") K.refresh(); }, 1200); K.send({ t: "game", game: cfg.game });
  // the picture: update(dt, raw) moves the game (dt is the slowed time, 0 while paused), S draws it
  K.run = (S, update) => { let last = now(); const f = () => { requestAnimationFrame(f); const t = now(), raw = Math.min(.1, (t - last) / 1000); last = t; if (!K.paused) { const dt = S.frame(raw); S.safe(update, dt, raw); } S.draw(raw); K.tick(); }; requestAnimationFrame(f); };
  // the players' figures wait in the menu's scene. spot(p, i, n) → {at, turn, act, size}
  K.cast = (S, spot) => {
    const X = { spot }; const make = (p, fresh) => { const t0 = p.fig ? p.fig.t : 0; if (p.fig) p.fig.remove(); const i = K.ordered().indexOf(p), q = X.spot(p, Math.max(0, i), players.size); p.fig = S.figure({ look: p.look, color: TM() && cfg.teamTint ? cfg.teamColors[p.team] : p.color, dye: TM() && cfg.teamTint ? cfg.teamColors[p.team] : "", name: p.name, at: q.at, turn: q.turn || 0, size: q.size || 1 }); p.fig.act = q.act || S.Acts.idle; if (t0) p.fig.t = t0; if (q.tag && p.fig.name) p.fig.name.position.y = Math.max(q.tag, p.fig.tall + .27); if (cfg.dressed) cfg.dressed(p); if (fresh) { p.fig.p[1] = 3; p.fig.feel("wow", .7); S.wait(.18).then(() => { if (p.fig) S.puff(p.fig.root.position); }); } };
    X.place = () => K.ordered().forEach((p, i, l) => { if (p.old) { p.old = false; p.color = hue(p.look, p); make(p); } if (!p.fig) make(p); const q = X.spot(p, i, l.length); p.fig.root.position.set(...q.at); p.fig.root.rotation.set(0, q.turn || 0, 0); p.fig.root.scale.setScalar(q.size || 1); p.fig.size = q.size || 1; p.fig.act = q.act || S.Acts.idle; p.fig.base(q.mood || "happy"); p.fig.root.visible = true; p.fig.rate = .07; p.fig.handQ.L = p.fig.handQ.R = null; if (p.fig.name) { p.fig.name.visible = true; p.fig.name.position.set(0, Math.max(p.fig.tall + .27, q.tag || (K.phase === "setup" && l.length > 4 && X.spot(p, i ? i - 1 : 1, l.length).at[2] > q.at[2] + .3 ? 2.3 : 1.72)), 0); } });
    X.joined = p => { make(p, true); if (K.phase === "setup") X.place(); }; X.left = p => { if (p.fig) { S.puff(p.fig.root.position); p.fig.remove(); p.fig = null; } if (K.phase === "setup") X.place(); }; X.changed = p => { if (K.phase === "over") { S.redress(p); p.old = true; return; } make(p); p.fig.p[23] = 1.22; if (K.phase === "setup") { p.fig.feel("grin", 1); X.place(); } }; return X;
  };

  // ---------------------------------------------------------------- buttons, keys, the code to scan
  $("bGo").onclick = K.start; $("bAgain").onclick = K.start; $("bMenu").onclick = $("bMenu2").onclick = K.toMenu; $("bResume").onclick = () => K.setPaused(false); $("bRestart").onclick = K.start; $("bPause").onclick = () => K.setPaused(true); $("bHome").onclick = K.home; if ($("bBot")) $("bBot").onclick = () => { if (!K.addBot()) note("ما بقى مكان"); };
  const muteDom = () => { $("bMute").innerHTML = svg(Snd.muted ? "off" : "snd"); }; $("bMute").onclick = () => { Snd.mute(); muteDom(); try { if (Snd.muted) VO.stop(); } catch (_) {} }; muteDom(); $("bFull").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  addEventListener("keydown", e => { if (e.repeat) return; if (e.code === "KeyP" || e.code === "Escape") K.setPaused(!K.paused); if (e.code === "Enter" && K.phase === "setup" && document.activeElement === document.body) K.start(); if (cfg.key) cfg.key(e.code, true); }); addEventListener("keyup", e => { if (cfg.key) cfg.key(e.code, false); });
  fetch("/info").then(r => r.json()).then(info => { if (!info.ips.length) { $("qr").textContent = "لم يُعثر على شبكة واي فاي."; return; } const url = info.url ? info.url.replace("phone.html", "pocket.html") : (info.url.replace("phone.html", "pocket.html") + "&v=1798336290"), typed = info.url ? url.replace(/^https?:\/\//, "").replace(/\/?\w+\.html.*$/, "") : url.replace(/\/pocket$/, ""), i = typed.lastIndexOf("/") + 1; $("url").innerHTML = info.url && i ? esc(typed.slice(0, i)) + "<wbr><nobr>" + esc(typed.slice(i)) + "</nobr>" : esc(typed); if (info.room) $("url").insertAdjacentHTML("afterend", '<div id="room">رمز الغرفة <b>' + esc(info.room) + "</b></div>"); if (window.qrcode) { const q = qrcode(0, "M"); q.addData(url); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); } else $("qr").textContent = url; }).catch(() => { $("qr").textContent = "تعذر الاتصال"; });
  optsDom(); return K;
}
// shown when the browser cannot draw in 3D
const noStage = e => { console.error(e); document.body.insertAdjacentHTML("beforeend", '<div style="position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#2b1206;color:#fff;font:800 24px/1.7 Tajawal,sans-serif;text-align:center;padding:30px">ما قدرنا نشغّل الرسوم ثلاثية الأبعاد.<br>جرّبوا متصفح كروم على الكمبيوتر، وتأكدوا من الإنترنت.</div>'); };
