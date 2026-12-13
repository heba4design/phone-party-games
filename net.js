// Web (GitHub Pages) version of the message bus.
// The local server version talks through POST /send and GET /events. Here there is no server, so the TV and the
// phones connect directly (WebRTC data channels via PeerJS; its public server only introduces them to each other).
// This file replaces fetch("/send"), fetch("/info") and new EventSource("/events") so the game pages stay unchanged.
//
// Each TV gets its own room code (kept in localStorage). The TV page registers as peer "<PREFIX><code>";
// phones learn the code from the QR (?room=CODE) and connect to it. When the TV moves to another game page it
// registers the same id again and the phones reconnect on their own.
(function () {
  "use strict";
  const PREFIX = "phonegames-v1-";
  const role = window.NET_ROLE === "screen" ? "screen" : "phone";
  const listeners = [];
  const deliver = text => { for (const fn of listeners) { try { fn({ data: text }); } catch (_) {} } };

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
  window.__net = { state: () => ({ role, room: ROOM, link: !!(link && link.open), trying: !!trying, players: conns.size, registered: !!(peer && peer.open), stopped }), cut: () => dropPeer() };   // for testing

  // One timer (tick) looks after the link on both sides: whatever breaks, the next tick sees it and repairs it.
  // Nothing depends on an error event arriving, because PeerJS stays silent in several of the failures.
  const now = () => performance.now();
  const PING = '{"net":"ping"}', PONG = '{"net":"pong"}';
  let peer = null, peerAt = 0, backAt = 0, stopped = false;

  function newPeer(id, opts) {
    dropPeer();
    const p = id ? new Peer(id, opts) : new Peer(opts);
    peer = p; peerAt = backAt = now();
    p.on("error", e => { if (p === peer && role === "phone" && e.type === "peer-unavailable") { noScreen = true; endTry(1000); } });
    return p;
  }
  function dropPeer() { const p = peer; peer = null; if (p) { try { p.destroy(); } catch (_) {} } }
  // keeps us registered with the introduction server; true when we are
  function registered(make, keep) {
    const t = now();
    if (!peer || peer.destroyed) { if (t - peerAt > 1500 || !peerAt) make(); return false; }
    if (peer.open && !peer.disconnected) { peerAt = t; return true; }
    if (peer.disconnected && t - backAt > 2500) { backAt = t; try { peer.reconnect(); } catch (_) {} }   // open links to the players stay up
    if (t - peerAt > 12000 && !keep) make();
    return false;
  }

  // ---------------------------------------------------------------- TV
  const conns = new Set();
  // The same secret on every page of this TV, so the next page can take the room over at once instead of waiting
  // for the server to forget the previous one.
  let token = null;
  if (role === "screen") {
    token = localStorage.getItem("tvToken");
    if (!token) { token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); localStorage.setItem("tvToken", token); }
  }
  function makeScreen() {
    const p = newPeer(PREFIX + ROOM, { debug: 0, token });
    p.on("connection", c => {
      c.seen = now();
      c.on("open", () => { c.seen = now(); conns.add(c); });
      c.on("data", d => {
        c.seen = now(); conns.add(c);
        if (d === PING) { c.pings = true; try { c.send(PONG); } catch (_) {} return; }
        deliver(typeof d === "string" ? d : JSON.stringify(d));
      });
      c.on("close", () => conns.delete(c));
      c.on("error", () => { if (!c.open) conns.delete(c); });
    });
  }
  function tickScreen() {
    for (const c of conns) if (!c.open || (c.pings && now() - c.seen > 15000)) { conns.delete(c); try { c.close(); } catch (_) {} }
    registered(makeScreen, conns.size > 0);
  }

  // ---------------------------------------------------------------- phone
  let link = null, trying = null, tryAt = 0, nextTry = 0, fails = 0, lastRx = 0, lastPing = 0, noScreen = false, downSince = now();
  const waiting = new Map();          // what to say once connected: only who I am and whether I'm ready, never old moves
  const makePhone = () => newPeer(null, { debug: 0 });
  function endTry(wait) {
    const c = trying; trying = null; nextTry = now() + wait;
    if (c) { fails++; try { c.close(); } catch (_) {} }
  }
  function endLink() {
    const c = link; link = null; nextTry = 0;
    if (c) { downSince = now(); try { c.close(); } catch (_) {} }
  }
  function tryConnect() {
    let c; try { c = peer.connect(PREFIX + ROOM, { reliable: true, serialization: "raw" }); } catch (_) { c = null; }
    if (!c) { fails++; nextTry = now() + 1000; return; }
    trying = c; tryAt = now();
    c.on("open", () => {
      if (c !== trying) { try { c.close(); } catch (_) {} return; }
      trying = null; link = c; fails = 0; noScreen = false; lastRx = now();
      for (const t of waiting.values()) { try { c.send(t); } catch (_) {} }
      waiting.clear(); badge();
    });
    c.on("data", d => { if (c !== link) return; lastRx = now(); if (d !== PONG) deliver(typeof d === "string" ? d : JSON.stringify(d)); });
    c.on("close", () => { if (c === link) endLink(); else if (c === trying) endTry(500); });
    c.on("error", () => { if (c === trying) endTry(500); });
  }
  function tickPhone() {
    const t = now();
    if (link) {
      if (!link.open || t - lastRx > 5000) endLink();      // the TV talks every second: silence means the link is dead
      else if (t - lastPing > 1500) { lastPing = t; try { link.send(PING); } catch (_) {} }
    }
    if (!link) {
      if (trying) { if (t - tryAt > 7000) endTry(0); }
      else if (fails >= 3) { fails = 0; makePhone(); }     // start over completely
      else if (registered(makePhone, false) && t >= nextTry) tryConnect();
    }
    badge();
  }
  // tell the player what is going on instead of leaving them guessing
  let pill = null;
  function badge() {
    const down = link ? 0 : now() - downSince;
    if (down < 2500) { if (pill) pill.style.display = "none"; return; }
    if (!document.body) return;
    if (!pill) {
      pill = document.createElement("div");
      pill.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:98;background:#2b1f52;color:#fff;border:2px solid #c084fc;border-radius:16px;padding:12px 14px;" +
        "font:700 16px/1.6 Segoe UI,Tahoma,sans-serif;text-align:center;direction:rtl;box-shadow:0 6px 24px rgba(0,0,0,.5)";
      pill.innerHTML = '<div></div><button style="display:none;margin-top:8px;font:inherit;border:0;border-radius:10px;padding:8px 18px;background:#c084fc;color:#2a0a4a">تغيير رمز الغرفة</button>';
      pill.lastChild.onclick = () => { pill.style.display = "none"; pill = null; stopped = true; askRoom(); };
      document.body.appendChild(pill);
    }
    const long = down > 12000;
    const text = !long ? "🔄 نوصلك بالشاشة…" : noScreen ? "ما لقينا الشاشة (رمز الغرفة " + ROOM + "). افتحي اللعبة على الكمبيوتر وامسحي الرمز اللي عليها." :
      "🔄 الاتصال ضعيف، نحاول مرة ثانية… تأكدي من الإنترنت.";
    if (pill.firstChild.textContent !== text) pill.firstChild.textContent = text;
    pill.lastChild.style.display = long ? "inline-block" : "none"; pill.style.display = "block";
  }

  // ---------------------------------------------------------------- upkeep
  let lastTick = now();
  function tick() {
    const t = now(), gap = t - lastTick; lastTick = t;
    if (stopped || !window.Peer) return;
    if (gap > 2500) {                                      // the page was asleep (screen locked, other app): its clocks are stale
      lastRx = Math.max(lastRx, t - 3000); for (const c of conns) c.seen = Math.max(c.seen, t - 5000);
      if (link) { try { link.send(PING); } catch (_) {} }
    }
    if (role === "screen") tickScreen(); else tickPhone();
  }
  function start() { setInterval(tick, 400); tick(); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (role === "screen" && stopped && other) takeOver(); tick(); } });
  addEventListener("online", tick);
  addEventListener("pagehide", () => { stopped = true; link = trying = null; conns.clear(); dropPeer(); });
  addEventListener("pageshow", e => { if (e.persisted) { if (role === "screen") takeOver(); else { stopped = false; peerAt = 0; downSince = now(); tick(); } } });

  // Two TV pages open in one browser share the room; phones would land on either. The newest (or the one in front) has it.
  let other = null, takeOver = () => { stopped = false; peerAt = 0; };
  if (role === "screen" && window.BroadcastChannel) {
    const bc = new BroadcastChannel("phonegames-tv");
    takeOver = () => { bc.postMessage("mine"); stopped = false; peerAt = 0; if (other) { other.remove(); other = null; } tick(); };
    bc.onmessage = () => {
      stopped = true; conns.clear(); dropPeer();
      if (other || !document.body) return;
      other = document.createElement("div");
      other.style.cssText = "position:fixed;inset:0;z-index:99;background:rgba(20,15,43,.94);color:#fff;display:flex;flex-direction:column;gap:20px;align-items:center;justify-content:center;font:800 28px Segoe UI,Tahoma,sans-serif;text-align:center;direction:rtl";
      other.innerHTML = '<div>اللعبة مفتوحة في نافذة ثانية، والجوالات متصلة هناك</div><button style="font:inherit;font-size:22px;padding:14px 36px;border:0;border-radius:14px;background:#c084fc;color:#2a0a4a;cursor:pointer">شغّلها هنا</button>';
      other.lastChild.onclick = () => takeOver();
      document.body.appendChild(other);
    };
    bc.postMessage("mine");
  }

  function send(text) {
    if (role === "screen") {
      deliver(text);   // the local server echoed messages back to the sender too
      for (const c of conns) if (c.open) { try { c.send(text); } catch (_) {} }
      return;
    }
    if (link && link.open) {
      // on a weak connection skip aim updates instead of piling them up: only the newest matters
      if (text.includes('"t":"aim"') && link.dataChannel && link.dataChannel.bufferedAmount > 4000) return;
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
    listeners.push(e => { if (es.onmessage) es.onmessage(e); });
    return es;
  };

  // a phone that was not sent here by the TV's QR asks for the room code shown on the TV
  function askRoom() {
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:99;background:#140f2b;color:#fff;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:24px;font-family:Segoe UI,Tahoma,sans-serif;text-align:center;direction:rtl";
    box.innerHTML = '<div style="font-size:24px;font-weight:800">اكتبي رمز الغرفة اللي على الشاشة</div>' +
      '<div style="font-size:16px;opacity:.8">أو امسحي رمز QR اللي على الكمبيوتر أو التلفزيون</div>' +
      '<input id="__room" maxlength="6" autocomplete="off" style="font-size:34px;text-align:center;letter-spacing:6px;padding:12px;border-radius:12px;border:0;width:200px;text-transform:uppercase;user-select:text;-webkit-user-select:text">' +
      '<button id="__go" style="font-size:22px;padding:14px 40px;border:0;border-radius:12px;background:#c084fc;color:#2a0a4a;font-weight:800">دخول</button>';
    document.body.appendChild(box);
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
      el.style.cssText = "text-align:center;font-weight:800;font-size:17px;margin-top:6px;direction:rtl";
      el.innerHTML = 'رمز الغرفة: <bdi dir="ltr" style="letter-spacing:3px;font-size:22px">' + ROOM + "</bdi>";
      url.after(el);
    }
    // the site's own link opened on a phone: it would silently become a second screen that no phone is connected to
    if (matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600 && !sessionStorage.getItem("asScreen")) {
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;inset:0;z-index:100;background:#140f2b;color:#fff;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;padding:24px;font:800 24px Segoe UI,Tahoma,sans-serif;text-align:center;direction:rtl";
      const b = "font:inherit;width:min(320px,90%);padding:22px;border:0;border-radius:16px;";
      box.innerHTML = '<div>كيف تستخدمين هذا الجوال؟</div><button style="' + b + 'background:#3ddc84;color:#06281a">📱 ألعب فيه (يد تحكم)</button>' +
        '<button style="' + b + 'background:rgba(255,255,255,.14);color:#fff;font-size:18px">📺 هو الشاشة</button>';
      box.children[1].onclick = () => { location.href = "phone.html?v=1797121921"; };
      box.children[2].onclick = () => { sessionStorage.setItem("asScreen", "1"); box.remove(); };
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
