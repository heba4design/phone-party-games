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

  const conns = new Set();
  let peer = null, screenConn = null, out = [];

  function start() {
    if (!window.Peer) { setTimeout(start, 300); return; }
    if (role === "screen") startScreen(); else startPhone();
  }

  // ---------------------------------------------------------------- TV
  function startScreen() {
    peer = new Peer(PREFIX + ROOM, { debug: 0 });
    peer.on("connection", c => {
      c.on("open", () => conns.add(c));
      c.on("data", d => deliver(typeof d === "string" ? d : JSON.stringify(d)));
      c.on("close", () => conns.delete(c));
      c.on("error", () => conns.delete(c));
    });
    peer.on("error", e => {
      // the previous page of this TV may still hold the id for a moment: try again
      if (e.type === "unavailable-id" || e.type === "network" || e.type === "server-error" || e.type === "socket-error") {
        try { peer.destroy(); } catch (_) {}
        setTimeout(startScreen, 1500);
      }
    });
    peer.on("disconnected", () => { try { peer.reconnect(); } catch (_) {} });
    addEventListener("pagehide", () => { try { peer.destroy(); } catch (_) {} });
  }

  // ---------------------------------------------------------------- phone
  let retry = 0;
  function startPhone() {
    if (!ROOM) return;
    if (!peer || peer.destroyed) {
      peer = new Peer({ debug: 0 });
      peer.on("open", connect);
      peer.on("error", e => { if (e.type === "peer-unavailable") setTimeout(connect, 1500); else if (e.type !== "unavailable-id") { try { peer.destroy(); } catch (_) {} setTimeout(startPhone, 2000); } });
      peer.on("disconnected", () => { try { peer.reconnect(); } catch (_) {} });
      addEventListener("pagehide", () => { try { peer.destroy(); } catch (_) {} });
    } else connect();
  }
  function connect() {
    if (!peer || peer.destroyed || peer.disconnected) return;
    const c = peer.connect(PREFIX + ROOM, { reliable: true, serialization: "raw" });
    let opened = false;
    c.on("open", () => { opened = true; retry = 0; screenConn = c; const q = out; out = []; q.forEach(t => { try { c.send(t); } catch (_) {} }); });
    c.on("data", d => deliver(typeof d === "string" ? d : JSON.stringify(d)));
    const lost = () => { if (screenConn === c) screenConn = null; setTimeout(connect, Math.min(4000, 800 + retry++ * 400)); };
    c.on("close", lost);
    c.on("error", () => { if (!opened) lost(); });
    setTimeout(() => { if (!opened) { try { c.close(); } catch (_) {} } }, 6000);
  }

  function send(text) {
    if (role === "screen") {
      deliver(text);   // the local server echoed messages back to the sender too
      for (const c of conns) { try { c.send(text); } catch (_) {} }
    } else if (screenConn && screenConn.open) { try { screenConn.send(text); } catch (_) {} }
    else { out.push(text); if (out.length > 20) out.shift(); }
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
  if (role === "phone" && !ROOM) {
    addEventListener("DOMContentLoaded", () => {
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;inset:0;z-index:99;background:#140f2b;color:#fff;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:24px;font-family:Segoe UI,Tahoma,sans-serif;text-align:center;direction:rtl";
      box.innerHTML = '<div style="font-size:24px;font-weight:800">اكتبي رمز الغرفة اللي على التلفزيون</div>' +
        '<input id="__room" maxlength="6" style="font-size:34px;text-align:center;letter-spacing:6px;padding:12px;border-radius:12px;border:0;width:200px;text-transform:uppercase">' +
        '<button id="__go" style="font-size:22px;padding:14px 40px;border:0;border-radius:12px;background:#c084fc;color:#2a0a4a;font-weight:800">دخول</button>';
      document.body.appendChild(box);
      document.getElementById("__go").onclick = () => {
        const v = document.getElementById("__room").value.trim().toUpperCase();
        if (v) { localStorage.setItem("joinRoom", v); location.reload(); }
      };
    });
    return;
  }

  function loadPeer(tries) {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
    s.onload = start;
    s.onerror = () => { s.remove(); if (tries < 20) setTimeout(() => loadPeer(tries + 1), 3000); };
    document.head.appendChild(s);
  }
  loadPeer(0);
})();
