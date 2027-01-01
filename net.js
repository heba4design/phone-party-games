// Web (GitHub Pages) version of the message bus.
// The local server version talks through POST /send and GET /events. Here there is no server, so the TV and the
// phones connect directly (WebRTC data channels via PeerJS; its public server only introduces them to each other).
// This file replaces fetch("/send"), fetch("/info") and new EventSource("/events") so the game pages stay unchanged.
//
// Each TV gets its own room code (kept in localStorage). The TV page registers as peer "<PREFIX><code>";
// phones learn the code from the QR (?room=CODE) and connect to it. When the TV moves to another game page it
// registers the same id again and the phones reconnect on their own.
//
// How a change of page stays quick: the introduction server keeps what a phone says to a room that is not there for
// five seconds and hands it over as soon as the room is back. So the TV leaves the room the moment it says that it
// opens another page ("open"), not when that page comes: a phone that is quicker than the TV then waits at the server
// for the new page, and is not introduced to the old one that is just going away (that cost it seven seconds or more).
(function () {
  "use strict";
  const PREFIX = "phonegames-v1-";
  const role = window.NET_ROLE === "screen" ? "screen" : "phone";
  const now = () => performance.now();
  const listeners = [], hellos = new Map();      // who has just said hello to this TV: a part of the page that starts to listen later hears it too
  const deliver = text => { if (role === "screen") greet(text); for (const fn of listeners) { try { fn({ data: text }); } catch (_) {} } };
  function greet(text) {
    if (text.length > 600 || !text.includes('"id":') || text.includes('"from":"screen"') || (text.includes('"t":') && !text.includes('"t":"hello"'))) return;
    try { const m = JSON.parse(text); if (m.id && (!m.t || m.t === "hello")) hellos.set(m.from + m.id, [now(), text]); } catch (_) {}
  }

  function code() {
    const p = new URLSearchParams(location.search).get("room");
    if (p) localStorage.setItem(role === "screen" ? "tvRoom" : "joinRoom", p.toUpperCase());
    let c = localStorage.getItem(role === "screen" ? "tvRoom" : "joinRoom");
    if (!c && role === "screen") {
      const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join("");
      localStorage.setItem("tvRoom", c);
    }
    return c;
  }
  const ROOM = code();
  window.NET_ROOM = ROOM;
  window.__net = { state: () => ({ role, room: ROOM, link: !!(link && link.open), trying: tries.size, players: conns.size, registered: !!(peer && peer.open), stopped }), cut: () => dropPeer() };   // for testing

  // One timer (tick) looks after the link on both sides: whatever breaks, the next tick sees it and repairs it.
  // Nothing depends on an error event arriving, because PeerJS stays silent in several of the failures.
  const PING = '{"net":"ping"}', PONG = '{"net":"pong"}';
  const ICE = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }] };      // not the relays PeerJS comes with: their addresses no longer exist
  let peer = null, peerAt = 0, backAt = 0, stopped = !!window.TV_LEAVING;      // full.js is already on its way to the frame: this page takes no room any more

  function newPeer(id, opts) {
    dropPeer();
    const p = new Peer(id, Object.assign({ debug: 0, config: ICE }, opts));
    peer = p; peerAt = backAt = now();
    p.on("open", () => { if (p === peer) tick(); });      // at once, not with the next tick
    p.on("error", e => { if (p === peer && role === "phone" && e.type === "peer-unavailable") { noScreen = true; loseAll(150); } });      // nobody came into the room for five seconds: everything that waited there is gone
    return p;
  }
  function dropPeer() { const p = peer; peer = null; if (p) { try { p.destroy(); } catch (_) {} } }
  // keeps us registered with the introduction server; true when we are
  function registered(make, keep) {
    const t = now();
    if (!peer || peer.destroyed) { if (t - peerAt > 1500 || !peerAt) make(); return false; }
    if (peer.open && !peer.disconnected) { peerAt = t; return true; }
    if (peer.disconnected && t - backAt > 2500) { backAt = t; if (role === "phone") make(); else { try { peer.reconnect(); } catch (_) {} } }   // open links to the players stay up; a phone simply comes back under a new name
    if (t - peerAt > 12000 && !keep) make();
    return false;
  }

  // ---------------------------------------------------------------- TV
  const conns = new Set(); let leaving = 0, lastGame = "";      // leaving: when this page said that it opens another one
  // The same secret on every page of this TV, so the next page can take the room over at once instead of waiting
  // for the server to forget the previous one.
  let token = null;
  if (role === "screen") {
    token = localStorage.getItem("tvToken");
    if (!token) { token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); localStorage.setItem("tvToken", token); }
  }
  function makeScreen() {
    const p = newPeer(PREFIX + ROOM, { token });
    p.on("connection", c => {
      c.seen = now();
      c.on("open", () => { c.seen = now(); conns.add(c); if (lastGame) { try { c.send(lastGame); } catch (_) {} } });      // the phone knows at once where the TV is
      c.on("data", d => {
        c.seen = now(); conns.add(c);
        if (d === PING) { c.pings = true; try { c.send(PONG); } catch (_) {} return; }
        deliver(typeof d === "string" ? d : JSON.stringify(d));
      });
      c.on("close", () => conns.delete(c));
      c.on("error", () => { if (!c.open) conns.delete(c); });
    });
  }
  // The next page takes the room over. The links that are open stay until this page is really gone
  function leave() { leaving = now(); if (peer && !peer.disconnected) { try { peer.disconnect(); } catch (_) {} } }
  function tickScreen() {
    for (const c of conns) if (!c.open || (c.pings && now() - c.seen > 15000)) { conns.delete(c); try { c.close(); } catch (_) {} }
    if (leaving && now() - leaving < 7000) return;
    leaving = 0; registered(makeScreen, conns.size > 0);      // still here after all: back into the room
  }

  // ---------------------------------------------------------------- phone
  let link = null, nextTry = 0, fails = 0, lastRx = 0, lastPing = 0, noScreen = false, downSince = now(), moving = 0, slept = false;
  const waiting = new Map();          // what to say once connected: only who I am and whether I'm ready, never old moves
  const tries = new Map();            // attempts on their way -> when they began. When one takes long the next one sets out beside it, and the first that gets through wins
  const AGAIN = 2200, GIVE_UP = 8000, MOST = 3;
  const makePhone = () => newPeer(PREFIX + ROOM + "-" + (Math.random().toString(36).slice(2, 10) || "0"));      // a name of its own: no need to ask the server for one first
  const shut = c => { try { c.close(); } catch (_) {} };
  function lose(c) { if (!tries.delete(c)) return; shut(c); }
  function loseAll(wait) { for (const c of [...tries.keys()]) lose(c); nextTry = now() + wait; }
  function endLink() {
    const c = link; link = null; nextTry = 0;
    if (c) { downSince = now(); shut(c); }
  }
  function tryConnect() {
    let c; nextTry = now() + AGAIN; try { c = peer.connect(PREFIX + ROOM, { reliable: true, serialization: "raw" }); } catch (_) { c = null; }
    if (!c) { fails++; nextTry = now() + 1000; return; }
    tries.set(c, now());
    c.on("open", () => {
      if (!tries.delete(c) || link) { shut(c); return; }
      link = c; fails = moving = 0; noScreen = slept = false; lastRx = now(); for (const o of [...tries.keys()]) lose(o);
      for (const t of waiting.values()) { try { c.send(t); } catch (_) {} }
      waiting.clear(); badge();
    });
    c.on("data", d => { if (c !== link) return; lastRx = now(); if (d === PONG) return; d = typeof d === "string" ? d : JSON.stringify(d); if (d.includes('"t":"open"')) moving = now() + 9000; deliver(d); });
    const broke = () => { if (c === link) { endLink(); tick(); } else if (tries.has(c)) { lose(c); fails++; if (!tries.size) nextTry = Math.min(nextTry, now() + 400); } };
    c.on("close", broke); c.on("error", () => { if (c !== link) broke(); });
  }
  // The TV talks every second. Silence means that the link is dead: soon when the TV has said that it opens another page, later when the
  // connection itself is still alive (a TV that builds a big scene says nothing for a few seconds)
  const patience = t => t < moving ? 2200 : link.peerConnection && link.peerConnection.connectionState === "connected" ? 9000 : 5000;
  const answered = c => !!(c.peerConnection && c.peerConnection.remoteDescription);
  function tickPhone() {
    const t = now();
    if (link) {
      if (!link.open || t - lastRx > patience(t)) endLink();
      else if (t - lastPing > 1500) { lastPing = t; try { link.send(PING); } catch (_) {} }
    }
    if (!link) {
      let deaf = false; for (const [c, at] of [...tries]) if (t - at > GIVE_UP) { deaf = deaf || !answered(c); lose(c); fails++; }      // neither an answer nor "nobody there": the server does not hear us any more
      if (deaf || slept || fails >= 4) { fails = 0; slept = false; nextTry = 0; makePhone(); }      // start over completely
      else if (registered(makePhone, false) && t >= nextTry && tries.size < MOST) tryConnect();
    }
    badge();
  }
  // tell the player what is going on instead of leaving them guessing
  let pill = null;
  function badge() {
    const down = link ? 0 : now() - downSince;
    if (down < (window.NET_QUIET ? 12000 : 4000)) { if (pill) pill.style.display = "none"; return; }
    if (!document.body) return;
    if (!pill) {
      pill = document.createElement("div");
      pill.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:98;background:var(--ink);color:#fff;border:3px solid var(--orange);border-radius:18px;padding:12px 14px;" +
        "font:700 16px/1.6 var(--text),Tahoma,sans-serif;text-align:center;direction:rtl";
      pill.innerHTML = '<div></div><button style="display:none;margin-top:8px;font:inherit;border:0;border-radius:12px;padding:8px 18px;background:var(--orange);color:var(--ink)">تغيير رمز الغرفة</button>';
      pill.lastChild.onclick = () => { pill.style.display = "none"; pill = null; stopped = true; askRoom(); };
      document.body.appendChild(pill);
    }
    const long = down > 12000;
    const text = !long ? "نوصّل الجوال بالشاشة..." : noScreen ? "ما لقينا الشاشة (رمز الغرفة " + ROOM + "). افتحوا الموقع على التلفزيون أو الكمبيوتر وامسحوا الرمز اللي عليه." :
      "الاتصال ضعيف، ونحاول مرة ثانية. تأكدوا من الإنترنت.";
    if (pill.firstChild.textContent !== text) pill.firstChild.textContent = text;
    pill.lastChild.style.display = long ? "inline-block" : "none"; pill.style.display = "block";
  }

  // ---------------------------------------------------------------- upkeep
  let lastTick = now();
  function tick() {
    const t = now(), gap = t - lastTick; lastTick = t;
    if (stopped || !window.Peer) return;
    if (gap > 2500) {                                      // the page was asleep (screen locked, other app): its clocks are stale
      slept = gap > 8000;                                  // and so, most likely, is its line to the server
      lastRx = Math.max(lastRx, t - 3000); for (const c of conns) c.seen = Math.max(c.seen, t - 5000);
      if (link) { try { link.send(PING); } catch (_) {} }
    }
    if (role === "screen") tickScreen(); else tickPhone();
  }
  function start() { lastTick = now(); setInterval(tick, 400); tick(); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (role === "screen" && stopped && other) takeOver(); tick(); } });
  addEventListener("online", tick);
  addEventListener("pagehide", () => { stopped = true; link = null; tries.clear(); conns.clear(); dropPeer(); });
  addEventListener("pageshow", e => { if (e.persisted) { if (role === "screen") takeOver(); else { stopped = false; peerAt = 0; downSince = now(); tick(); } } });

  // Two TV pages open in one browser share the room; phones would land on either. The newest (or the one in front) has it.
  let other = null, takeOver = () => { stopped = false; peerAt = leaving = 0; };
  if (role === "screen" && window.BroadcastChannel) {
    const bc = new BroadcastChannel("phonegames-tv");
    takeOver = () => { bc.postMessage("mine"); stopped = false; peerAt = leaving = 0; if (other) { other.remove(); other = null; } tick(); };
    bc.onmessage = () => {
      stopped = true; conns.clear(); dropPeer();
      if (other || !document.body) return;
      other = document.createElement("div");
      other.style.cssText = WALL;
      other.innerHTML = CARD + '<div style="' + TITLE + '">اللعبة مفتوحة بنافذة ثانية</div><div style="font-size:18px;line-height:1.6">الجوالات متصلة هناك الحين.</div><button style="' + BTN + '">نكمّل هنا</button></div>';
      other.firstChild.lastChild.onclick = () => takeOver();
      document.body.appendChild(other);
    };
    bc.postMessage("mine");
  }

  function send(text) {
    if (role === "screen") {
      deliver(text);   // the local server echoed messages back to the sender too
      for (const c of conns) if (c.open) { try { c.send(text); } catch (_) {} }
      if (text.includes('"t":"game"')) lastGame = text; else if (text.includes('"t":"open"')) { lastGame = ""; leave(); }
      return;
    }
    if (link && link.open) {
      // on a weak connection skip aim updates instead of piling them up: only the newest matters
      if ((text.includes('"t":"aim"') || text.includes('"st":1')) && link.dataChannel && link.dataChannel.bufferedAmount > 500) return;
      try { link.send(text); } catch (_) {}
      return;
    }
    let m; try { m = JSON.parse(text); } catch (_) { return; }
    if (m.t !== "hello" && m.t !== "ready") return;
    const key = m.from + m.t + (m.p || ""), old = waiting.get(key);
    if (old && JSON.parse(old).rejoin) m.rejoin = true;
    waiting.set(key, JSON.stringify(m));
  }

  // ---------------------------------------------------------------- stand-ins for the server's endpoints
  const realFetch = window.fetch.bind(window);
  window.fetch = function (url, init) {
    const u = String(url);
    if (u === "/send") { send(init && init.body ? String(init.body) : "{}"); return Promise.resolve(new Response(null, { status: 204 })); }
    if (u === "/info") {
      const base = location.href.replace(/[^/]*([?#].*)?$/, "");
      const body = JSON.stringify({ ips: ["web"], httpsPort: 0, url: base + "phone.html?room=" + ROOM, room: ROOM });
      return Promise.resolve(new Response(body, { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return realFetch(url, init);
  };
  window.EventSource = function () {
    const es = { onmessage: null, close() {} };
    const hear = e => { if (es.onmessage) es.onmessage(e); }; listeners.push(hear);
    if (hellos.size) setTimeout(() => { for (const [at, text] of [...hellos.values()]) if (now() - at < 4000) { try { hear({ data: text }); } catch (_) {} } }, 0);      // a phone was quicker than the game's own script
    return es;
  };

  // full-screen questions, in the look of the site
  const WALL = "position:fixed;inset:0;z-index:99;background:var(--orange) var(--pat-orange);color:var(--ink);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;overflow:auto;font-family:var(--text),Tahoma,sans-serif;font-weight:700;direction:rtl";
  const CARD = '<div style="background:var(--cream);border-radius:28px;box-shadow:0 10px 0 var(--edge);padding:26px 22px 30px;box-sizing:border-box;width:min(420px,100%);display:flex;flex-direction:column;gap:14px;text-align:center">';
  const BTN = "font:400 30px/1 var(--display);border:0;border-radius:18px;padding:20px 14px 16px;cursor:pointer;color:var(--ink);background:var(--orange);box-shadow:0 7px 0 var(--edge)", BTN2 = "font:800 19px/1.3 var(--text);border:0;border-radius:16px;padding:15px 14px;cursor:pointer;color:var(--ink);background:#fff;box-shadow:0 5px 0 #eebf8c";
  const TITLE = "font:400 32px/1.15 var(--display);color:var(--ink)";
  // a phone that was not sent here by the TV's QR asks for the room code shown on the TV
  function askRoom() {
    const box = document.createElement("div");
    box.style.cssText = WALL;
    box.innerHTML = CARD + '<div style="' + TITLE + '">اكتبوا رمز الغرفة</div>' +
      '<div style="font-size:17px;line-height:1.6">تلقونه على الشاشة تحت المربع الكبير. أو امسحوا المربع بكاميرا الجوال وتدخلون على طول.</div>' +
      '<input id="__room" maxlength="6" autocomplete="off" autocapitalize="characters" aria-label="رمز الغرفة" style="font:800 36px var(--text);text-align:center;letter-spacing:6px;padding:12px;border-radius:16px;border:3px solid var(--sand);background:#fff;color:var(--ink);width:100%;box-sizing:border-box;outline:none;direction:ltr;text-transform:uppercase;user-select:text;-webkit-user-select:text">' +
      '<button id="__go" style="' + BTN + '">دخول</button></div>';
    document.body.appendChild(box);
    document.getElementById("__room").addEventListener("keydown", e => { if (e.key === "Enter") document.getElementById("__go").click(); });
    document.getElementById("__go").onclick = () => {
      const v = document.getElementById("__room").value.trim().toUpperCase();
      if (!v) return;
      localStorage.setItem("joinRoom", v);
      const q = new URLSearchParams(location.search); q.set("room", v); location.search = q.toString();
    };
  }
  const ready = fn => { if (document.readyState === "loading") addEventListener("DOMContentLoaded", fn); else fn(); };
  if (role === "phone" && !ROOM) { ready(askRoom); return; }

  if (role === "screen") ready(() => {
    // the room code in big letters under the QR, for typing it by hand
    const url = document.getElementById("url");
    if (url) {
      const el = document.createElement("div");
      el.style.cssText = "text-align:center;font-weight:800;font-size:17px;margin-top:4px;direction:rtl";
      el.innerHTML = 'رمز الغرفة: <bdi dir="ltr" style="letter-spacing:3px;font-size:22px">' + ROOM + "</bdi>";
      url.after(el);
    }
    // the site's own link opened on a phone: it would silently become a second screen that no phone is connected to
    if (matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600 && !sessionStorage.getItem("asScreen")) {
      const box = document.createElement("div");
      box.style.cssText = WALL + ";z-index:100";
      box.innerHTML = CARD + '<div style="' + TITLE + '">وش يكون هذا الجوال؟</div><button style="' + BTN + '">يد تحكم ألعب فيها</button><button style="' + BTN2 + '">هو الشاشة اللي نطالعها</button></div>';
      const pick = box.firstChild.children;
      pick[1].onclick = () => { location.href = "phone.html?v=1798834051"; };
      pick[2].onclick = () => { sessionStorage.setItem("asScreen", "1"); box.remove(); };
      document.body.appendChild(box);
    }
  });

  function loadPeer(tries) {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
    s.onload = start;
    s.onerror = () => { s.remove(); if (tries < 20) setTimeout(() => loadPeer(tries + 1), 3000); };
    document.head.appendChild(s);
  }
  loadPeer(0);
})();
