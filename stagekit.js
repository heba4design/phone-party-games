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
// a sound of the stage itself: only when the game has not just played one (of these)
const quiet = (f, secs = .35, ms = 90, ...names) => setTimeout(() => { if (names.length ? names.every(n => Snd.since(n) > secs) : Snd.since() > secs) f(); }, ms);
const forN = n => { n = String(n); return n.startsWith("الل") ? "ل" + n.slice(2) : n.startsWith("ال") ? "لل" + n.slice(2) : "لـ" + n; }, wins = n => "الفوز " + forN(n) + "!";      // "للصقور", not "لـالصقور"
const arNum = (n, one, two, few, many) => n === 0 ? "ولا " + one : n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + " " + few : n + " " + (many || one);

// cfg: game, title, people, min, max, bots (true = computer players may join), teams (names), steps [[gesture, title, text]], opts, defaults,
//      make(p), extra(p), message(p, m), start(team), menu(), joined(p), left(p), changed(p), pause(on), optChanged(k), lobbyNote()
function makeShow(cfg) {
  const K = { phase: "setup", paused: false, players: new Map(), team: [], opts: Object.assign({}, cfg.defaults), cfg }, players = K.players, kicked = new Set(), store = cfg.game + "Opts", now = () => performance.now();
  try { Object.assign(K.opts, JSON.parse(localStorage.getItem(store) || "{}")); } catch (_) {} for (const o of cfg.opts || []) if (!o.items.some(i => i[0] === K.opts[o.k])) K.opts[o.k] = cfg.defaults[o.k];
  document.documentElement.dataset.game = cfg.game; document.documentElement.dataset.side = "tv"; document.title = cfg.title + " — الشاشة";
  const ico = { home: '<path d="M6 24L24 8l18 16M11 20v21h26V20"/>', snd: '<path d="M7 18v12h8l11 9V9L15 18zM33 17q5 7 0 14M38 11q10 13 0 26"/>', off: '<path d="M7 18v12h8l11 9V9L15 18zM33 18l10 12M43 18L33 30"/>', pause: '<path d="M16 9v30M32 9v30"/>' }, svg = k => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + ico[k] + "</svg>";
  document.body.insertAdjacentHTML("beforeend", '<div class="vig"></div><div id="flash"></div><div id="dark"></div>' +
    '<div id="hud"><div id="clock"><div class="n"></div><div class="l"></div></div><div id="board"></div><div id="ribbon"><div class="r1"><b></b><span></span></div></div><div id="toast"></div><div id="big" class="sticker"></div></div>' +
    '<div class="corner"><button class="pau" id="bPause">' + svg("pause") + '</button><button id="bMute" aria-label="الصوت"></button><button class="ton" id="bTone"></button><button class="ton" id="bFull"></button><button class="lob" id="bHome">' + svg("home") + "الرئيسية</button></div>" +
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
  // (K.hues: in the middle of a tournament everybody keeps the colour they had, id -> colour)
  const hue = (look, me, id = me && me.id) => { const H = K.hues && K.hues() || {}, a = Mochi.hex3(Mochi.parse(look).skin), taken = new Set([...players.values()].filter(p => p !== me).map(p => p.color)); if (H[id] && !taken.has(H[id])) return H[id]; for (const k in H) if (k !== id) taken.add(H[k]); const free = Faces.COLORS.filter(c => !taken.has(c)), far = c => { const b = Mochi.hex3(c.slice(1)), m = (a[0] + b[0]) / 2; return (2 + m / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (3 - m / 256) * (a[2] - b[2]) ** 2; }; return (free.length ? free : Faces.COLORS).reduce((x, y) => far(y) < far(x) ? y : x); };
  function add(id, name, bot, look) {
    if (players.has(id)) return players.get(id); if (players.size >= cfg.max) { if (bot) return null; const b = K.ordered().reverse().find(p => p.bot); if (!b || !["setup", "over"].includes(K.phase)) return null; K.remove(b.id); }
    const used = new Set([...players.values()].map(p => p.slot)); let slot = 0; while (used.has(slot)) slot++; look = bot ? Mochi.guest() : lookOf(look) || Mochi.starter();
    const p = { id, name: name || "لاعب", slot, color: hue(look, null, id), look, seen: now(), ready: !!bot, bot: !!bot, score: 0, off: 0 }; if (cfg.teams) { const n = cfg.teams.map((_, i) => [...players.values()].filter(q => q.team === i).length); p.team = n.indexOf(Math.min(...n)); }
    if (cfg.make) cfg.make(p); players.set(id, p); if (cfg.joined) cfg.joined(p); if (bot) sfx.pop(1 + slot * .12); else sfx.join(); K.refresh(); return p;
  }
  K.remove = id => { const p = players.get(id); if (!p) return; if (!p.bot && ["setup", "over"].includes(K.phase)) sfx.leave(); players.delete(id); K.team = K.team.filter(q => q !== p); if (cfg.left) cfg.left(p); K.refresh(); };
  K.addBot = () => { const used = new Set([...players.values()].map(p => p.name)), n = pick(BOTS.filter(b => !used.has(b))) || "روبو"; return add("bot" + Math.random().toString(36).slice(2, 8), n, true); };
  K.dropBot = () => { const b = K.ordered().reverse().find(p => p.bot); if (b) K.remove(b.id); };
  K.add = add;
  const html = (el, h) => { if (el.__h !== h) { el.__h = h; el.innerHTML = h; } };
  const chips = new Map(); function crewDom() {
    const box = $("crew"), list = K.ordered(); box.classList.toggle("many", list.length > (TM() ? 2 : 4)); for (const [id, el] of chips) if (!players.has(id)) { el.remove(); chips.delete(id); }
    for (const p of list) { let el = chips.get(p.id); if (!el) { el = document.createElement("div"); chips.set(p.id, el); el.className = "chip"; box.appendChild(el); } el.classList.toggle("ok", p.ready && !p.bot); const st = p.bot ? "لاعب آلي" : !K.online(p) ? "انقطع الاتصال" : p.ready ? "جاهز ✔" : "بانتظار «جاهز»"; html(el, '<div class="f">' + Faces.svg(p.look, p.color, { mood: p.ready && !p.bot ? "joy" : "happy" }) + "</div><div><b>" + esc(p.name) + "</b><i>" + st + "</i></div>" + (K.chip ? K.chip(p) : "") + (TM() ? '<button class="tm" style="--tc:' + cfg.teamColors[p.team] + '" data-tm="' + p.id + '">' + cfg.teams[p.team] + "</button>" : "") + '<button class="x" data-rm="' + p.id + '" aria-label="إزالة">✕</button>'); }
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-rm],[data-tm]"); if (!b) return; if (b.dataset.rm) { const p = players.get(b.dataset.rm); if (p && !p.bot) { kicked.add(p.id); K.send({ t: "kicked", to: p.id }); } K.remove(b.dataset.rm); } else K.swap(players.get(b.dataset.tm)); });
  K.swap = p => { if (!p || !TM() || K.phase !== "setup") return; p.team = (p.team + 1) % cfg.teams.length; sfx.pop(1.3); if (cfg.changed) cfg.changed(p); K.refresh(); };
  let wasTM = null; const TM = () => !!cfg.teams && (!cfg.teamsOn || !!cfg.teamsOn(K));      // teams count only in some of a game's modes
  K.setOpt = (k, v) => { const o = (cfg.opts || []).find(q => q.k === k); if (!o || !o.items.some(i => i[0] === v)) return; K.opts[k] = v; localStorage.setItem(store, JSON.stringify(K.opts)); sfx.click(); optsDom(); if (cfg.optChanged) cfg.optChanged(k); if (cfg.teamsOn && cfg.changed && TM() !== wasTM) { wasTM = TM(); for (const p of players.values()) cfg.changed(p); } K.refresh(); };
  function optsDom() { $("opts").innerHTML = ""; for (const o of cfg.opts || []) { if (o.show && !o.show(K)) continue; const r = document.createElement("div"); r.className = "opt"; r.innerHTML = "<b>" + o.label + '</b><div class="is"></div>'; for (const [v, t] of o.items) { const b = document.createElement("button"); b.textContent = t; if (K.opts[o.k] === v) b.className = "on"; b.onclick = () => K.setOpt(o.k, v); r.lastChild.appendChild(b); } $("opts").appendChild(r); } snug(); }
  // a game with many rows of options: the pictures above them get smaller until the button to start has its place
  const snug = () => { const s = document.querySelector("#lobby .side"), m = s.querySelector(".main"); s.classList.remove("t1", "t2", "t3"); for (const c of ["t1", "t2", "t3"]) { if (m.scrollHeight <= m.clientHeight + 2) break; s.classList.add(c); } }; addEventListener("resize", () => snug());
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
    if (m.t === "leave" && m.from !== "screen" && ["setup", "over"].includes(K.phase)) return K.home(); if (m.from !== "pk" || !m.id) return; if (m.t === "seen") return seenMsg(m); if (kicked.has(m.id)) { if (!m.rejoin) return; kicked.delete(m.id); } let p = players.get(m.id);
    if (m.t === "ping") { if (p) p.seen = now(); K.send({ t: "pong", to: m.id, c: m.c, s: now() }); return; }
    if (!p) { if (m.t !== "hello" && !m.rejoin) return; p = add(m.id, m.name, false, m.look); if (!p) { note("اللعبة فل! احذفوا لاعب عشان يدخل غيره"); return; } }
    if (m.t === "hello" && m.open && p.kept && ["play", "countdown", "intro"].includes(K.phase)) { const L = Object.values(p.kept); setTimeout(() => { for (const o of L) K.send(Object.assign({}, o, { to: p.id, again: 1, ago: Math.round((now() - o.on) / 100) / 10 })); }, 700); }
    p.seen = now(); if (m.t === "hello" && m.open) for (const d of decks.values()) { d.stale.add(p.id); d.asked.delete(p.id); } if (m.name && m.name !== p.name) { p.name = String(m.name).slice(0, 14); if (cfg.changed) cfg.changed(p); K.refresh(); } const lk = m.look === undefined ? null : lookOf(m.look); if (lk && lk !== p.look) { p.look = lk; if (K.phase === "setup") p.color = hue(lk, p); if (cfg.changed) cfg.changed(p); if (K.phase === "over") { const r = rowOf(p); if (r && r.dataset.p === p.id) r.querySelector(".f").innerHTML = Faces.svg(lk, p.color, { mood: "joy" }); } K.refresh(); }
    if (m.t === "ready") { if (!["setup", "over"].includes(K.phase)) return; if (p.ready !== !!m.on) { p.ready = !!m.on; if (p.ready) { sfx.good(); if (p.fig && p.fig.feel) p.fig.feel("joy", 1.5); } } K.refresh(); if (allReady()) K.start(); } else if (m.t === "cmd") command(p, m); else if (m.t === "emo") K.emo(p, m.e); else if (m.t === "won") { if (K.phase !== "over" || m.it && !Mochi.nameOf(m.it)) return; if (gifts) gifts.open(p.id, m.it); else opened.push([p.id, m.it]); } else if (m.t !== "hello" && cfg.message) cfg.message(p, m);
  };
  new EventSource("/events").onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } K.onMessage(m); };
  // m.at of a phone is already in the TV's time (see pocket.js), so everybody is judged by when they did it, not by when the news arrived
  K.when = m => { const t = now(); return m.at && Math.abs(t - m.at) < 1500 ? Math.min(m.at, t) : t; };

  // ---------------------------------------------------------------- pictures and questions: nothing comes back to a phone before it has seen the whole collection
  // Every phone keeps a list of its own (pocket.js) and tells it to the TV, so it counts on every screen the phone plays on. The TV keeps one too, for phones that tell nothing.
  // K.deck(name, list, key) → take(n, ok, who): the best next ones (for everybody here, or only for who) · saw(x, who, ok): they were shown now · next(ok): both at once · left(ok): how many are new for everybody here
  const decks = new Map(), five = s => String(s || "").match(/[a-z\d]{5}/g) || [], code5 = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 60466176).toString(36).padStart(5, "0"); };
  K.deck = (name, list, key = x => typeof x === "string" ? x : x.id || x.k, was = []) => {
    if (decks.has(name)) return decks.get(name); const code = new Map(list.map(x => [x, code5(key(x))])), at = "tvseen." + name, heard = new Map(), D = { name, list, heard, stale: new Set(), asked: new Map(), last: [] };
    // o: seen in earlier rounds, the oldest first; r: seen in this round
    const mem = (o, r) => ({ o: five(o), r: new Set(five(r)) }), put = (m, c) => { const i = m.o.indexOf(c); if (i >= 0) m.o.splice(i, 1); m.r.delete(c); m.r.add(c); }, pack = m => ({ o: m.o.join(""), r: [...m.r].join("") });
    let old = null; try { old = localStorage.getItem(at); } catch (_) { void _; } const tv = mem(...(old || "|").split("|")); if (!old) for (const x of was) if (code.has(x)) put(tv, code.get(x));
    const save = () => { try { const p = pack(tv); localStorage.setItem(at, p.o + "|" + p.r); } catch (_) { void _; } }, here = () => K.humans().filter(p => heard.has(p.id)).map(p => heard.get(p.id)), some = ok => ok ? list.filter(ok) : list;
    const look = m => { const I = new Map(m.o.map((c, i) => [c, 1 + Math.floor(i / m.o.length * 4)])); let k = 0; for (const c of m.r) I.set(c, 5 + Math.floor(k++ / m.r.size * 4)); return c => I.get(c) || 0; };      // 0 never, 1 long ago … 4, in this round 5 … 8
    D.got = m => { heard.set(m.id, mem(m.o, m.r)); D.stale.delete(m.id); };
    D.take = (n = 1, ok, who) => { const M = (who ? who.map(p => heard.get(p.id)).filter(Boolean) : here()).map(look), V = look(tv); return some(ok).map(x => { const c = code.get(x); let s = 0, a = 0; for (const f of M) { const q = f(c); if (q > 4) s++; a = Math.max(a, q); } return { x, v: s * 100 + a * 10 + V(c), r: Math.random() }; }).sort((a, b) => a.v - b.v || a.r - b.r).slice(0, n).map(q => q.x); };
    D.saw = (x, who, ok) => {
      const C = (Array.isArray(x) && !code.has(x) ? x : [x]).map(y => code.get(y)).filter(Boolean), P = who || K.humans(); if (!C.length) return; for (const c of C) { put(tv, c); for (const p of P) { const m = heard.get(p.id); if (m) put(m, c); } }
      if (who) { for (const p of who) if (!p.bot) K.send({ t: "seen", to: p.id, d: name, c: C.join("") }); } else { D.last = D.last.concat(C).slice(-Math.max(3, C.length)); K.send({ t: "seen", d: name, c: D.last.join("") }); }
      const all = new Set(some(ok).map(y => code.get(y))), done = m => { for (const c of all) if (!m.r.has(c)) return false; for (const c of [...m.r]) if (all.has(c)) { m.r.delete(c); m.o.push(c); } return true; };      // everything was seen: from the beginning, the oldest first
      done(tv); save(); for (const p of K.humans()) { const m = heard.get(p.id); if (m && done(m)) { K.send({ t: "seen", to: p.id, d: name, ...pack(m) }); if (cfg.through) cfg.through(p, D); } }
    };
    D.next = ok => { const x = D.take(1, ok)[0]; if (x !== undefined) D.saw(x, null, ok); return x; };
    D.left = ok => { const M = here(); return some(ok).filter(x => { const c = code.get(x); return M.length ? !M.some(m => m.r.has(c)) : !tv.r.has(c); }).length; };
    decks.set(name, D); return D;
  };
  const askSeen = () => { if (decks.size) for (const p of K.humans()) { if (!K.online(p)) continue; const L = [...decks.values()].filter(d => (!d.heard.has(p.id) || d.stale.has(p.id)) && (d.asked.get(p.id) || 0) < 6); if (!L.length) continue; for (const d of L) d.asked.set(p.id, (d.asked.get(p.id) || 0) + 1); K.send({ t: "seen", to: p.id, ask: L.map(d => d.name) }); } }; setInterval(askSeen, 700);
  const seenMsg = m => { const d = decks.get(m.d); if (d && m.id) { d.got(m); if (cfg.decked) cfg.decked(d); } };

  // ---------------------------------------------------------------- what is on the screen
  let clockT = null; K.clock = (n, line, hurry) => { const c = $("clock"), key = n + "|" + line + "|" + hurry; if (clockT === key) return; clockT = key; c.classList.toggle("on", n !== null && n !== undefined || !!line); c.children[0].textContent = n === null || n === undefined ? "" : n; c.children[1].textContent = line || ""; c.classList.toggle("hurry", !!hurry);
    const s = n === null || n === "" ? NaN : +n, t = now(); if (s !== clockN) { if (K.phase === "play" && s > 0 && s <= 5 && s === clockN - 1 && t - clockAt > 600 && t - clockAt < 1600) quiet(() => sfx.tick(1 + (5 - s) * .07), .4, 70, "tick", "tock"); clockN = s; clockAt = t; } }; let clockN = null, clockAt = 0;      // the last five seconds are heard
  let bigTo = 0; K.big = (text, small, color, ms = 1500) => { const b = $("big"); clearTimeout(bigTo); b.className = "sticker"; b.style.color = color || ""; b.style.fontSize = String(text).length > 14 ? "calc(var(--u) * 7)" : ""; b.innerHTML = esc(text) + (small ? "<small>" + esc(small) + "</small>" : ""); void b.offsetWidth; b.classList.add("zoom"); if (ms) bigTo = setTimeout(() => { b.classList.add("bye"); bigTo = setTimeout(() => { b.innerHTML = ""; b.className = "sticker"; }, 220); }, ms); };
  // K.big and K.ribbon cover the middle of the picture: only for moments when nobody plays. What happens in the middle of a game is said by K.news, small and at the edge (news.js)
  import(mod("news.js")).catch(e => console.error(e)); K.news = (title, sub, ms, color) => { if (window.News) News(title, sub, ms, color); sfx.whoosh(1.3); };
  K.clear = () => { clearTimeout(bigTo); $("big").innerHTML = ""; clearTimeout(ribTo); $("ribbon").className = ""; if (window.News) News.clear(); };
  let ribTo = 0; K.ribbon = (title, sub, ms = 1700) => { const r = $("ribbon"); clearTimeout(ribTo); r.className = ""; r.querySelector("b").textContent = title; r.querySelector("span").textContent = sub || ""; void r.offsetWidth; r.className = "on"; sfx.whoosh(); ribTo = setTimeout(() => { r.className = "on out"; sfx.swish(); ribTo = setTimeout(() => { r.className = ""; }, 350); }, ms); };
  // the presents of those who won (gift.js): each floats down over its player's head while the phone shows the same one. The phone opens it, everybody sees the piece, and a small picture of it stays beside the name in the list
  const rowOf = p => Array.from($("oRows").children).find(r => r.dataset.p.split(" ").includes(p.id)), tunes = { come: () => { sfx.whoosh(.55); [1568, 1319, 1175, 988].forEach((f, i) => setTimeout(() => sfx.pop(f / 880), 260 + i * 330)); }, shake: () => sfx.click(), open: () => sfx.great(), fly: () => sfx.swish() };
  const hid = new Map(), bare = p => { for (const [n, q] of [...hid]) if (!p || q === p) { n.visible = true; hid.delete(n); } }; let gifts = null, opened = []; function presents(L, ms) {
    const over = K.over0 = {}, here = () => K.phase === "over" && K.over0 === over; gifts = null; opened = []; if (!L.length) return; const kit = import(mod("gift.js")); setTimeout(() => kit.then(() => { if (!here()) return; gifts = Gift.screen(L, { still: here, free: Gift.beside(document.querySelector("#over .side")), row: rowOf, snd: k => tunes[k] && tunes[k](),
      head: p => { const f = K.S && (K.S.stand(p) || p.fig); if (!f || !f.root.visible || !f.root.parent) return null; if (f.name && f.name.visible) { f.name.visible = false; hid.set(f.name, p); } return K.S.screen(f.root.localToWorld(f.root.position.clone().set(0, f.tall + (f.lift || 0) + .1, 0))); },      // its own name plate hangs under the present meanwhile
      gone: () => bare(), landed: (p, url) => { const row = rowOf(p); bare(p); if (!row || row.querySelectorAll(".g").length > 3) return; const g = document.createElement("div"); g.className = "g"; g.innerHTML = '<img alt="" src="' + url + '">'; row.insertBefore(g, row.lastChild); sfx.pop(1.3); } }); for (const [id, it] of opened) gifts.open(id, it); }).catch(e => console.error(e)), ms);
  }
  let toastTo = 0; K.toast = (t, ms = 1800) => { const b = $("toast"); b.textContent = t; b.className = "on"; clearTimeout(toastTo); toastTo = setTimeout(() => { b.classList.remove("on"); }, ms); };
  K.flash = (c = "#fff", k = .5, ms = 260) => { $("flash").animate([{ opacity: k, background: c }, { opacity: 0, background: c }], ms); }; K.dark = k => { $("dark").style.opacity = k; };
  // the score cards. rows: [{p, score, text, bar, on, dim}], place "", "top" (left), "topr", "wide" (beside the clock)
  let gainAt = 0; const gained = () => { if (K.phase !== "play" || now() - gainAt < 1200) return; gainAt = now(); quiet(() => sfx.coin(.6), .5, 120); };
  const cards = new Map(); let boardKey = ""; K.board = (rows, place = "") => {
    const box = $("board"); if (!rows) { box.className = "off"; return; } box.className = place; const key = rows.map(r => (r.p || r).id).join();
    if (key !== boardKey) { boardKey = key; box.innerHTML = ""; cards.clear(); for (const r of rows) { const el = document.createElement("div"); el.className = "pc"; el.innerHTML = '<div class="f"></div><div class="w"><div class="nm"></div><div class="tx"></div><div class="bar"><i></i></div></div><div class="sc"></div>'; box.appendChild(el); cards.set(r.p.id, { el, v: {} }); } }
    // "wide": on both sides of the clock, half of the cards left and half right
    if (place === "wide") { const L = [...box.children], h = Math.ceil(L.length / 2), r = L.length - h; L.forEach((e, i) => { e.style.marginLeft = i === h ? "calc(var(--u) * 14)" : ""; }); box.style.paddingRight = "calc(var(--u) * " + ((h - r) * 16.3 + (r ? 0 : 14)) + ")"; } else if (box.style.paddingRight) { box.style.paddingRight = ""; for (const e of box.children) e.style.marginLeft = ""; }
    for (const r of rows) { const c = cards.get(r.p.id), v = c.v, e = c.el, set = (k, x, f) => { if (v[k] !== x) { const old = v[k]; v[k] = x; f(old); } };
      set("face", r.p.look + r.p.color + (r.mood || "happy"), () => { e.children[0].innerHTML = r.p.face || Faces.svg(r.p.look, r.p.color, { mood: r.mood || "happy" }); }); set("color", r.p.color, () => e.style.setProperty("--pc", r.p.color)); set("name", r.p.name, () => { e.querySelector(".nm").textContent = r.p.name; }); set("text", r.text || "", () => { e.querySelector(".tx").textContent = r.text || ""; });
      set("score", r.score === undefined ? "" : r.score, old => { e.querySelector(".sc").textContent = r.score === undefined ? "" : r.score; if (old !== undefined && typeof r.score === "number" && r.score > old) { e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); gained(); } }); set("on", !!r.on, () => e.classList.toggle("act", !!r.on)); set("dim", !!r.dim, () => e.classList.toggle("dim", !!r.dim)); set("bar", r.bar === undefined ? -1 : Math.round(r.bar * 200) / 200, () => { const b = e.querySelector(".bar"); b.classList.toggle("on", r.bar !== undefined); if (r.bar !== undefined) { b.firstChild.style.transform = "scaleX(" + clamp(r.bar, 0, 1) + ")"; b.firstChild.style.background = r.barC || ""; } }); }
  };
  // a little face or a clap somebody sends from the phone while the others play
  let emoS = 0; const EMOS = { ha: () => sfx.laugh(.6), clap: () => sfx.clap(.5), wow: () => sfx.gasp(.7), fire: () => sfx.fire(.6), boo: () => sfx.aww(.5), love: () => sfx.magic(.6) };
  const EMO = { ha: 1, clap: 1, wow: 1, fire: 1, boo: 1, love: 1 }, emoAt = new Map(); K.emo = (p, e) => { if (!EMO[e] || now() - (emoAt.get(p.id) || 0) < 450) return; emoAt.set(p.id, now()); const c = cards.get(p.id), r = c && c.el.isConnected ? c.el.getBoundingClientRect() : null, el = document.createElement("div"); el.className = "emo"; el.innerHTML = Faces.react(e); el.style.left = (r ? r.left + r.width / 2 : innerWidth * rnd(.15, .85)) + "px"; el.style.top = (r ? (r.top > innerHeight / 2 ? r.top : r.bottom + 60) : innerHeight * .8) + "px"; $("hud").appendChild(el); setTimeout(() => el.remove(), 1700); if (now() - emoS > 700) { emoS = now(); EMOS[e](); } else sfx.pop(rnd(1, 1.6)); if (cfg.emo) cfg.emo(p, e); };
  K.layer = w => { for (const id of ["lobby", "pause", "over"]) $(id).classList.toggle("show", id === w); document.body.classList.toggle("live", w !== "lobby" && w !== "over"); document.body.classList.toggle("stop", w === "pause"); };

  // ---------------------------------------------------------------- the course of a game
  K.start = () => {
    for (const p of [...players.values()]) if (!K.online(p)) K.remove(p.id); const n = players.size; if (!n) { note("امسحوا الرمز بجوال واحد على الأقل"); sfx.no(); return false; }
    if (n < cfg.min) { if (cfg.bots) while (players.size < cfg.min) K.addBot(); else { note("نحتاج " + arNum(cfg.min, "لاعب", "لاعبين", "لاعبين") + " على الأقل"); sfx.no(); for (const p of players.values()) if (!p.bot) p.ready = false; K.refresh(); return false; } } const why = cfg.check && cfg.check(K); if (why) { note(why); sfx.no(); for (const p of players.values()) if (!p.bot) p.ready = false; K.refresh(); return false; }
    note(""); K.paused = false; K.clear(); K.team = K.ordered(); for (const p of K.team) { p.score = 0; p.ready = p.bot; p.cut = false; p.busy = 0; } K.phase = "intro"; K.layer(null); try { if (window.VO) VO.stop(); } catch (_) {} say("start", { must: true }); quiet(() => sfx.open(), .3, 260); cfg.start(K.team); K.refresh(); roster(); return true;
  };
  // 3, 2, 1: the phones find their middle meanwhile
  let counting = 0; K.count = (after, text = "يلا!", sub = "") => { const my = ++counting; K.phase = "countdown"; K.refresh(); K.send({ t: "center" }); let n = 3; const step = () => { if (my !== counting || K.phase !== "countdown") return; if (K.paused) { setTimeout(step, 200); return; } if (n > 0) { K.big(String(n), n === 3 ? sub : "", "", 720); sfx.count(); if (n === 1) K.send({ t: "center" }); n--; setTimeout(step, 780); } else { K.big(text, "", "#ffc23d", 700); sfx.go(); K.phase = "play"; K.refresh(); roster(); after(); } }; step(); };
  K.setPaused = (on, why) => { if (["setup", "over"].includes(K.phase) || K.paused === on) return; K.paused = on; $("pWhy").textContent = on && why || ""; K.layer(on ? "pause" : null); if (on) { Snd.hush(); try { VO.stop(); } catch (_) {} } if (cfg.pause) cfg.pause(on); sfx.click(); K.refresh(); };
  K.toMenu = () => { counting++; K.phase = "setup"; K.paused = false; K.team = []; K.clear(); K.clock(null); K.board(null); K.dark(0); try { VO.stop(); } catch (_) {} cfg.menu(); K.layer("lobby"); K.refresh(); };
  // back to the list of all games; the phones hear it first, so that they come along at once
  let leaving = false; K.home = () => { if (leaving) return; leaving = true; K.send({ t: "open", game: "home" }); setTimeout(() => Full.go(pageUrl("home")), 150); }; addEventListener("pageshow", e => { if (e.persisted) leaving = false; });
  // «back» on the TV's remote or in its browser (full.js): a game stops, then comes its menu, then all games. true: still here
  window.tvBack = () => { if (K.phase === "setup") { K.home(); return false; } if (K.phase === "over" || K.paused) K.toMenu(); else K.setPaused(true); return true; };
  // r: title, sub, rows [{p or {name, color, look}, score, note, who: [players of a team]}], awards [{icon, title, who}], tie
  // the first place wins a new piece for its character (everybody, when all of them together made it: coop + won): the phone picks one that it does not have yet.
  // Nobody wins alone, except where the game says so (prize: true)
  K.finish = r => { const gid = Date.now().toString(36), late = r.delay === undefined ? 900 : r.delay, lucky = []; let not = ""; try { not = sessionStorage.getItem("giftsGiven") || ""; } catch (_) { void _; }
    r.rows.forEach((q, i) => { const o = r.rows[i - 1]; if (!q.place) q.place = o && typeof q.score === "number" && q.score === o.score ? o.place : i + 1; });      // the same score is the same place
    counting++; K.phase = "over"; for (const p of players.values()) p.kept = null; K.paused = false; K.clock(null); K.board(null); K.clear(); Snd.hush(); for (const p of players.values()) p.ready = p.bot; $("oTitle").textContent = r.title; $("oTitle").style.color = r.color || ""; $("oSub").textContent = r.sub || "";
    $("oRows").classList.toggle("many", r.rows.length > 4); $("oRows").innerHTML = r.rows.map((q, i) => '<div class="rk" data-p="' + esc((q.who || [q.p]).map(p => p.id || "").join(" ")) + '" style="--pc:' + (q.p.color || "#ffc23d") + ";animation-delay:" + (.25 + (r.rows.length - i) * .12) + 's"><div class="p">' + (q.place || i + 1) + '</div><div class="f">' + (q.p.face || Faces.svg(q.p.look || 0, q.p.color, { mood: q.place === 1 || r.coop && r.won ? "joy" : i === r.rows.length - 1 && r.rows.length > 2 ? "sad" : "happy" })) + '</div><div class="n">' + esc(q.p.name) + (q.note ? "<small>" + esc(q.note) + "</small>" : "") + '</div><div class="s">' + esc(q.score === undefined ? "" : q.score) + "</div></div>").join("");
    $("oAw").innerHTML = (r.awards || []).slice(0, 3).map((a, i) => '<div style="animation-delay:' + (1 + i * .25) + 's"><em>' + a.icon + "</em><b>" + esc(a.title) + "</b><span>" + esc(a.who) + "</span></div>").join(""); setTimeout(() => { if (K.phase === "over") K.layer("over"); }, late);
    { const n = r.rows.length, over = f => () => { if (K.phase === "over") f(); }; r.rows.forEach((_, i) => setTimeout(over(() => sfx.row(1 + (n - i) * .07)), late + 250 + (n - i) * 120)); (r.awards || []).slice(0, 3).forEach((_, i) => setTimeout(over(() => sfx.pop(1 + i * .15)), late + 1000 + i * 250)); quiet(over(() => (r.coop && !r.won ? sfx.lose : sfx.tada)()), 2.5, 500, "tada", "win", "cheer", "lose", "fail", "clap", "aww", "great"); }
    const wins = (q, i) => r.coop ? r.won : (q.place || i + 1) === 1 && (r.prize === undefined ? r.rows.length > 1 : r.prize), real = q => (q.who || [q.p]).filter(p => p.id && players.has(p.id)); r.rows.forEach((q, i) => { if (wins(q, i)) lucky.push(...real(q).filter(p => !p.bot)); });
    r.rows.forEach((q, i) => { const won = wins(q, i); for (const p of real(q)) { K.tell(p, { t: "result", place: q.place || i + 1, n: r.rows.length, score: q.score, note: q.who ? "فريق " + q.p.name : q.note, title: r.title, co: r.coop ? 1 : 0, gift: won ? gid : 0, of: won ? [lucky.indexOf(p), lucky.length] : undefined, not: won ? not : undefined, late }); } });      // who: the members of a team; of, not: so that no two get the same present (Mochi.prize)
    presents(lucky, late + 700);
    try { if (window.VO) VO.finish({ players: K.team.filter(p => !p.bot).length > 1 ? 2 : 1, tie: r.tie, still: () => K.phase === "over" }); } catch (_) {} K.refresh(); roster();
  };
  let cutAt = 0; function cuts() {
    if (K.paused || !["intro", "countdown", "play"].includes(K.phase) || now() < cutAt) return; cutAt = now() + 400; const H = K.team.filter(p => !p.bot && players.has(p.id)); let fresh = false;
    for (const p of H) { const a = !K.online(p); if (a === !!p.cut) continue; p.cut = a; fresh = fresh || a; K.toast(a ? "انقطع جوال " + p.name : "رجع " + p.name, 2200); } if (fresh && H.every(p => p.cut)) K.setPaused(true, H.length > 1 ? "انقطعت كل الجوالات، افتحوها ونكمّل" : "انقطع الجوال، افتحوه ونكمّل");
  }
  // a long name gets smaller letters before it is cut
  const NAMES = ".chip b,.pc .nm,.pc .tx,.qc b,.ds b,.os b,.cr b,.sn b,.ql b,#wt .gr i"; let namesAt = 0; const rng = document.createRange(), over = e => { rng.selectNodeContents(e); return rng.getBoundingClientRect().width / (e.getBoundingClientRect().width || 1); };      // the written width against the box, with its fractions: half a pixel too much already costs two letters («سمبو…»)
  const names = () => { const t = now(); if (t - namesAt < 160) return; namesAt = t;
    const L = [...document.querySelectorAll(NAMES)].filter(e => e.clientWidth), key = e => e.textContent + e.clientWidth + "/" + innerWidth; if (L.every(e => e.fits === key(e))) return; for (const e of L) { e.style.fontSize = ""; e.fs0 = parseFloat(getComputedStyle(e).fontSize); }
    for (let n = 0; n < 4; n++) { const W = L.map(e => [e, over(e)]).filter(w => w[1] > .996); if (!W.length) break; for (const [e, k] of W) e.style.fontSize = Math.max(e.fs0 * .62, parseFloat(getComputedStyle(e).fontSize) * Math.min(.97, .985 / k)).toFixed(2) + "px"; } for (const e of L) e.fits = key(e); };
  K.tick = () => { names(); cuts(); if (dirty) { dirty = false; crewDom(); roster(); } else if (now() - rosterAt > 750) roster(); if (K.phase === "setup" || K.phase === "over") for (const p of [...players.values()]) if (!p.bot && now() - p.seen > 12000) K.remove(p.id); };
  setInterval(() => { if (!leaving) K.send({ t: "game", game: cfg.game }); }, 1000); setInterval(() => { if (K.phase === "setup") K.refresh(); }, 1200); K.send({ t: "game", game: cfg.game });
  // the picture: update(dt, raw) moves the game (dt is the slowed time, 0 while paused), S draws it
  // in the menu every figure stands where it can be seen: between the code and the card, over the names and under the buttons of the corner (S.keep moves the camera for it)
  let room = null, roomAt = 0; const free = () => { const W = innerWidth, H = innerHeight, u = Math.min(W / 100, H * 1.7778 / 100), r = q => { const e = document.querySelector(q); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }, a = r("#lobby .join"), b = r("#lobby .side .main"), c = r("#crew .chip") && r("#crew"), d = r(".corner"); const q = { x0: (a ? a.right + u : 3 * u) / W, x1: (b ? b.left - u : W - 3 * u) / W, y0: (d ? d.bottom + u : 3 * u) / H, y1: (c ? c.top - u * .7 : H - 3 * u) / H }; return q.x1 - q.x0 > .1 && q.y1 - q.y0 > .2 ? q : null; };
  const inMenu = S => { const C = K.castNow; if (K.phase !== "setup") { S.keep = null; if (C) C.tidy(); return; } if (C) C.check(); if (cfg.ownView) { S.keep = null; return; } const t = now(); if (t - roomAt > 300) { roomAt = t; room = free(); } if (!room) { S.keep = null; return; }
    const pts = []; for (const p of players.values()) { const f = p.fig; if (!f || !f.root.visible || !f.root.parent || f.root.position.y < -20) continue; f.root.updateWorldMatrix(true, false); const M = f.root.matrixWorld, n = f.name && f.name.visible ? f.name : null, w = n ? Math.max(.5, n.scale.x / 2) : .5, h = n ? n.position.y + n.scale.y / 2 : f.tall + .1; for (const [x, y, z] of [[-.5, 0], [.5, 0], [-.5, f.tall], [.5, f.tall], [-w, h], [w, h], [0, n ? n.position.y - n.scale.y / 2 : 0], [0, 0, .45], [0, f.tall, .45], [0, 0, -.4], [0, f.tall, -.4]]) pts.push(f.root.position.clone().set(x, y, z || 0).applyMatrix4(M)); }
    // a game may name other things that have to be seen as well: S.also = [[thing, half its width, its height]]
    for (const [o, w, h] of S.also || []) if (o.visible && o.parent) { o.updateWorldMatrix(true, false); for (const [x, y] of [[-w, 0], [w, 0], [-w, h], [w, h]]) pts.push(o.position.clone().set(x, y, 0).applyMatrix4(o.matrixWorld)); } S.keep = Object.assign({ pts }, room); };
  K.run = (S, update) => { K.S = S; let last = now(); const f = () => { requestAnimationFrame(f); const t = now(), raw = Math.min(.1, (t - last) / 1000); last = t; if (!K.paused) { const dt = S.frame(raw); S.safe(update, dt, raw); } inMenu(S); S.draw(raw); K.tick(); }; requestAnimationFrame(f); };
  // the players' figures wait in the menu's scene. spot(p, i, n) → {at, turn, act, size}
  K.cast = (S, spot) => {
    const X = { spot }; let step = null, mine = []; K.castNow = X;
    // The places. Who stands in a line in the menu stands closer when there are three or four, and from five on in two rows, the second one on a step in the colour of the game, as for a photo: the names of the first row are at their feet.
    // Games whose figures stand in another way (around a table, in a boat) keep their places
    const places = L => {
      const n = L.length, Q = L.map((p, i) => Object.assign({}, X.spot(p, i, n))), span = f => Math.max(...Q.map(f)) - Math.min(...Q.map(f)); if (step) { S.drop(step); step = null; } mine = [];
      if (K.phase !== "setup" || n < 3 || cfg.ownLine || Q.some(q => !q.at) || span(q => q.at[2]) > 1.3 || span(q => q.at[1]) > .05 || span(q => q.size || 1) > .01) return Q;
      const d = (Q[n - 1].at[0] - Q[0].at[0]) / (n - 1), s = Q[0].size || 1; if (d < .1 || Q.some((q, i) => i && Math.abs(q.at[0] - Q[i - 1].at[0] - d) > d * .6)) return Q;
      const cx = Q.reduce((a, q) => a + q.at[0], 0) / n, y = Q[0].at[1], z = Math.max(...Q.map(q => q.at[2])), w = Math.min(d, 1.1 * s); if (n < 5) { Q.forEach((q, i) => { q.at = [cx + (i - (n - 1) / 2) * w, y, q.at[2]]; }); return Q; }
      const back = Math.ceil(n / 2), front = n - back, e = 1 * s, H = .8 * s, zb = z - 1.02 * s, off = back === front ? e / 4 : 0; Q.forEach((q, i) => { const b = i >= front, m = b ? back : front, j = b ? i - front : i, x = (j - (m - 1) / 2) * e + (b ? -off : off); q.at = [cx + x, y + (b ? H : 0), b ? zb : z]; q.turn = -x * .05; q.low = !b; if (b) q.tag = 0; });
      const c = parseInt((getComputedStyle(document.documentElement).getPropertyValue("--orange").trim() || "#ff8f3d").slice(1), 16) || 0xff8f3d, W = back * e + .25 * s, D = .98 * s; step = S.solid([[S.G.box(W, H - .12, D, .07), [S.shade(c, .62), c], [0, (H - .12) / 2, 0]], [S.G.box(W + .08, .13, D + .08, .05), 0xfff4e4, [0, H - .065, 0]]], { at: [cx - off, y, zb] }); mine = L.map((p, i) => [p, Q[i].at]); return Q;
    };
    const tagUp = f => { if (f && f.low) { f.low = false; if (f.name && f.name.position.y < 0) f.name.position.set(0, Math.max(f.tall + .27, 1.72), 0); } };
    // in the menu the names of neighbours must not lie over each other: in a row in which they would, the long ones get smaller letters
    const slim = (f, k) => { const n = f && f.name; if (!n || (n.slim || 1) === k) return; n.scale.multiplyScalar(k / (n.slim || 1)); n.slim = k; };
    const room = (L, Q) => {
      const W = L.map((p, i) => p.fig && p.fig.name ? p.fig.name.scale.x / (p.fig.name.slim || 1) * (Q[i].size || 1) : 0), C = L.map(() => 9), row = (i, j) => Math.abs(Q[i].at[1] - Q[j].at[1]) < .3 && Math.abs(Q[i].at[2] - Q[j].at[2]) < .3;
      L.forEach((p, i) => { for (let j = 0; j < L.length; j++) { const g = (Q[j].at[0] - Q[i].at[0]) * .97; if (j === i || g < .3 || !row(i, j) || (W[i] + W[j]) / 2 <= g) continue; const c = Math.min(W[i], W[j]) <= g ? 2 * g - Math.min(W[i], W[j]) : g; L.forEach((o, k) => { if (row(i, k)) C[k] = Math.min(C[k], c); }); } });
      L.forEach((p, i) => slim(p.fig, W[i] ? Math.max(.58, Math.min(1, C[i] / W[i])) : 1));
    };
    // the game begins, or puts its figures somewhere else by itself: the step goes
    X.tidy = () => { if (step) { S.drop(step); step = null; } mine = []; for (const p of players.values()) { tagUp(p.fig); slim(p.fig, 1); } };
    X.check = () => { if (mine.some(([p, at]) => p.fig && Math.abs(p.fig.root.position.x - at[0]) + Math.abs(p.fig.root.position.z - at[2]) > .5)) { cfg.ownLine = true; X.tidy(); } };
    const make = (p, fresh) => { const t0 = p.fig ? p.fig.t : 0; if (p.fig) p.fig.remove(); const i = K.ordered().indexOf(p), q = X.spot(p, Math.max(0, i), players.size); p.fig = S.figure({ look: p.look, color: TM() && cfg.teamTint ? cfg.teamColors[p.team] : p.color, dye: TM() && cfg.teamTint ? cfg.teamColors[p.team] : "", name: p.name, at: q.at, turn: q.turn || 0, size: q.size || 1 }); p.fig.act = q.act || S.Acts.idle; if (t0) p.fig.t = t0; if (q.tag && p.fig.name) p.fig.name.position.y = Math.max(q.tag, p.fig.tall + .27); if (cfg.dressed) cfg.dressed(p); if (fresh) { p.fig.p[1] = 3; p.fig.feel("wow", .7); S.wait(.18).then(() => { if (p.fig) S.puff(p.fig.root.position); }); } };
    X.place = () => { const Q = places(K.ordered()); K.ordered().forEach((p, i, l) => { if (p.old) { p.old = false; p.color = hue(p.look, p); make(p); } if (!p.fig) make(p); const q = Q[i]; p.fig.root.position.set(...q.at); p.fig.root.rotation.set(0, q.turn || 0, 0); p.fig.root.scale.setScalar(q.size || 1); p.fig.size = q.size || 1; p.fig.act = q.act || S.Acts.idle; p.fig.base(q.mood || "happy"); p.fig.root.visible = true; p.fig.rate = .07; p.fig.handQ.L = p.fig.handQ.R = null; p.fig.low = !!q.low; if (p.fig.name) { p.fig.name.visible = true; if (q.low) p.fig.name.position.set(0, -.2, .45); else p.fig.name.position.set(0, Math.max(p.fig.tall + .27, q.tag || (K.phase === "setup" && !step && l.length > 4 && Q[i ? i - 1 : 1].at[2] > q.at[2] + .3 ? 2.3 : 1.72)), 0); } }); if (K.phase === "setup" && Q.every(q => q.at)) room(K.ordered(), Q); };
    X.joined = p => { make(p, true); if (K.phase === "setup") X.place(); }; X.left = p => { if (p.fig) { S.puff(p.fig.root.position); p.fig.remove(); p.fig = null; } if (K.phase === "setup") X.place(); }; X.changed = p => { if (K.phase === "over") { S.redress(p); p.old = true; return; } make(p); p.fig.p[23] = 1.22; if (K.phase === "setup") { p.fig.feel("grin", 1); X.place(); } }; return X;
  };

  // ---------------------------------------------------------------- buttons, keys, the code to scan
  $("bGo").onclick = K.start; $("bAgain").onclick = K.start; $("bMenu").onclick = $("bMenu2").onclick = K.toMenu; $("bResume").onclick = () => K.setPaused(false); $("bRestart").onclick = K.start; $("bPause").onclick = () => K.setPaused(true); $("bHome").onclick = K.home; if ($("bBot")) $("bBot").onclick = () => { if (!K.addBot()) note("ما بقى مكان"); };
  const muteDom = () => { $("bMute").innerHTML = svg(Snd.muted ? "off" : "snd"); $("bMute").parentNode.classList.toggle("quiet", Snd.muted); }; $("bMute").onclick = () => { Snd.mute(); muteDom(); try { if (Snd.muted) VO.stop(); } catch (_) {} }; muteDom(); skin.tone.button($("bTone")); Full.wire($("bFull"));
  addEventListener("keydown", e => { if (e.repeat) return; if (e.code === "KeyP" || e.code === "Escape") K.setPaused(!K.paused); if (e.code === "Enter" && K.phase === "setup" && document.activeElement === document.body) K.start(); if (cfg.key) cfg.key(e.code, true); }); addEventListener("keyup", e => { if (cfg.key) cfg.key(e.code, false); });
  fetch("/info").then(r => r.json()).then(info => { if (!info.ips.length) { $("qr").textContent = "لم يُعثر على شبكة واي فاي."; return; } const url = info.url ? info.url.replace("phone.html", "pocket.html") : (info.url.replace("phone.html", "pocket.html") + "&v=1798834051"), typed = info.url ? url.replace(/^https?:\/\//, "").replace(/\/?\w+\.html.*$/, "") : url.replace(/\/pocket$/, ""), i = typed.lastIndexOf("/") + 1; $("url").innerHTML = info.url && i ? esc(typed.slice(0, i)) + "<wbr><nobr>" + esc(typed.slice(i)) + "</nobr>" : esc(typed); if (info.room) $("url").insertAdjacentHTML("afterend", '<div id="room">رمز الغرفة <b>' + esc(info.room) + "</b></div>"); if (window.qrcode) { const q = qrcode(0, "M"); q.addData(url); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); } else $("qr").textContent = url; }).catch(() => { $("qr").textContent = "تعذر الاتصال"; });
  // in the middle of a tournament (gnight.js) the game is played the short way, and afterwards everybody goes back to the tournament
  if (cfg.game !== "night" && new URLSearchParams(location.search).has("night")) import(mod("nightkit.js")).then(m => m.hook(K, cfg)).catch(e => console.error(e));
  window.SHOW = K; optsDom(); return K;      // SHOW: soundmix.js
}
// shown when the browser cannot draw in 3D
const noStage = e => { console.error(e); if (/dynamically imported module|importing a module|module script/i.test(String(e && e.message)) && window.loadAgain && loadAgain()) return;      // a file did not arrive: once more (build_web.py)
  document.body.insertAdjacentHTML("beforeend", '<div style="position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#2b1206;color:#fff;font:800 24px/1.7 Tajawal,sans-serif;text-align:center;padding:30px">ما قدرنا نشغّل الرسوم ثلاثية الأبعاد.<br>جرّبوا متصفح كروم على الكمبيوتر، وتأكدوا من الإنترنت.</div>'); };
