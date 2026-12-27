// Recordings from Wikimedia Commons played through the TV. Only the stretch that is needed is fetched, cut out, faded and made as loud as the others; nothing is stored.
// E = earBox(S): E.load(x) → Promise(bool) · E.play(x, o) → { stop() } · E.level (0…1) · E.wave() · E.wake(…) makes sure that the browser lets sounds out
const UP = "https://upload.wikimedia.org/wikipedia/commons/", nap = ms => new Promise(r => setTimeout(r, ms));

// x.snd = { f: "a/ab/Name.ogg", from, len, s (seconds of the whole file) }
async function bytes(u, part) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 22000);
  try {
    const r = await fetch(u, { signal: ctl.signal }); if (!r.ok) throw new Error("http " + r.status); const all = +r.headers.get("content-length") || 0, need = part < .85 && all ? Math.ceil(all * part) + 50000 : 0; if (!need || need > all || !r.body || !r.body.getReader) return await r.arrayBuffer();
    const rd = r.body.getReader(), L = []; let n = 0; while (n < need) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; } rd.cancel().catch(() => {}); const b = new Uint8Array(n); let k = 0; for (const v of L) { b.set(v, k); k += v.length; } return b.buffer;
  } finally { clearTimeout(to); }
}
let off = null; const dec = b => new Promise((ok, no) => { if (!off) off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); const p = off.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
// the stretch as one channel, without hum, soft at both ends, with its loudness
function cut(b, s) {
  const sr = b.sampleRate, a = Math.max(0, Math.min(b.length - 1, Math.round(s.from * sr))), n = Math.min(b.length - a, Math.round(s.len * sr)), d = new Float32Array(n), C = b.numberOfChannels, L = b.getChannelData(0), R = C > 1 ? b.getChannelData(1) : null; let es = 0, el = 0, m = 0;
  for (let i = 0; i < n; i++) { const l = L[a + i], v = R ? (l + R[a + i]) / 2 : l; d[i] = v; es += v * v; el += l * l; } if (R && es < el * .3) for (let i = 0; i < n; i++) d[i] = L[a + i]; for (let i = 0; i < n; i++) m += d[i]; m /= n || 1; for (let i = 0; i < n; i++) d[i] -= m;
  const fi = Math.min(n, sr * .025), fo = Math.min(n, sr * .07); for (let i = 0; i < fi; i++) d[i] *= i / fi; for (let i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
  const w = Math.round(sr * .05), W = []; let pk = 1e-5; for (let i = 0; i + w / 2 < n; i += w) { let e = 0; const z = Math.min(n, i + w); for (let j = i; j < z; j++) { const v = d[j]; e += v * v; if (v > pk) pk = v; else if (-v > pk) pk = -v; } W.push(Math.sqrt(e / (z - i))); }
  const Q = W.slice().sort((x, y) => y - x), top = Q.slice(0, Math.max(1, Math.ceil(Q.length * .12))), loud = top.reduce((x, y) => x + y, 0) / top.length || 1e-4; return { d, sr, len: n / sr, W, k: Math.min(.2 / loud, 1.7 / pk) };
}

export function earBox(S) {
  const store = new Map(), live = new Set(); let inp = null, an = null, out = null, wv = null, lvl = 0, hold = false; const flat = new Uint8Array(512).fill(128);
  const chain = () => { Snd.on(); const ac = Snd.ac; if (!ac || inp) return ac; inp = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -15; c.ratio.value = 5; c.attack.value = .003; c.release.value = .16; an = ac.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .2; wv = new Uint8Array(512); out = ac.createGain(); out.gain.value = Snd.muted ? 0 : 1; inp.connect(c).connect(an).connect(out).connect(ac.destination); return ac; };
  const buf = (ac, o, rev) => { const key = rev ? "br" : "b"; if (o[key]) return o[key]; const b = ac.createBuffer(1, o.d.length, o.sr), q = b.getChannelData(0); if (rev) for (let i = 0, n = o.d.length; i < n; i++) q[i] = o.d[n - 1 - i]; else q.set(o.d); return o[key] = b; };
  const E = {
    load(x) {
      let o = store.get(x); if (o) return o.pr; o = { st: 0 }; store.set(x, o); const s = x.snd, nm = s.f.split("/")[2], mp3 = UP + "transcoded/" + s.f + "/" + nm + ".mp3";
      o.pr = (async () => { for (let t = 0; t < 4; t++) { try { const a = await dec(await bytes(t < 3 ? mp3 : UP + s.f, t ? 1 : (s.from + s.len + 1.2) / s.s)); if (a.duration < s.from + s.len * .6) throw new Error("short"); Object.assign(o, cut(a, s), { st: 1 }); return true; } catch (_) { if (store.get(x) !== o) return false; await nap(500 * (t + 1)); } } if (store.get(x) === o) store.delete(x); return false; })(); return o.pr;
    },
    of: x => store.get(x), has: x => { const o = store.get(x); return !!(o && o.st === 1); }, free(x) { store.delete(x); },
    // o: rate, rev (backwards), from + len (only a part of it), loop (default yes), gap (pause before it starts again), v (louder or softer), done()
    play(x, o = {}) {
      const c = store.get(x), H = { x, on: true, n: 0, src: null, at: 0, stop(f = .07) { if (!H.on) return; H.on = false; live.delete(H); clearTimeout(H.tm); kill(f); } }, rate = o.rate || 1;
      const kill = f => { const s = H.src, g = H.g; H.src = null; if (!s) return; try { const t = Snd.ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); s.stop(t + f + .02); } catch (_) { void _; } };
      const go = () => {
        if (!H.on || hold) return; const ac = chain(); if (!c || c.st !== 1 || !ac) return; const from = Math.min(o.from || 0, Math.max(0, c.len - .1)), len = Math.min(c.len - from, o.len || 99), secs = len / rate, s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, k = c.k * (o.v || 1); s.buffer = buf(ac, c, o.rev); s.playbackRate.value = rate; s.connect(g).connect(inp);
        g.gain.setValueAtTime(o.from ? 0 : k, t); if (o.from) g.gain.linearRampToValueAtTime(k, t + .012); if (len < c.len - from - .05) { g.gain.setValueAtTime(k, t + Math.max(.013, secs - .05)); g.gain.linearRampToValueAtTime(0, t + secs); } s.start(t, o.rev ? 0 : from, len); H.src = s; H.g = g; H.at = S.t; H.secs = secs; if (o.each) o.each(H.n);
        s.onended = () => { if (H.src !== s || !H.on) return; H.src = null; H.n++; if (o.loop === false) { H.on = false; live.delete(H); if (o.done) o.done(); return; } H.tm = setTimeout(go, 1000 * (o.gap === undefined ? len < 2.5 ? .75 : 1.1 : o.gap)); };
      };
      H.go = go; H.kill = kill; live.add(H); go(); return H;
    },
    // plays it once; the promise is kept when it is over (or after its time, if there is no sound at all)
    once(x, o = {}) { const c = store.get(x), secs = c && c.st === 1 ? Math.min(c.len - (o.from || 0), o.len || 99) / (o.rate || 1) : .2; const H = E.play(x, Object.assign({}, o, { loop: false })); return S.wait(secs + .05).then(() => H); },
    len: x => { const c = store.get(x); return c && c.st === 1 ? c.len : 0; },
    // the place where the most happens within a short piece of w seconds
    best(x, w) { const c = store.get(x); if (!c || c.st !== 1 || c.len <= w) return 0; const n = Math.max(1, Math.round(w / .05)), W = c.W; let b = 0, bi = 0, s = 0; for (let i = 0; i < W.length; i++) { s += W[i]; if (i >= n) s -= W[i - n]; if (i >= n - 1 && s > b) { b = s; bi = i - n + 1; } } return Math.max(0, Math.min(c.len - w, bi * .05 - .04)); },
    stop(f) { for (const h of [...live]) h.stop(f); }, pause(on) { hold = on; for (const h of [...live]) if (on) { clearTimeout(h.tm); h.kill(.05); } else h.go(); },
    get level() { return lvl; }, wave: () => an && live.size ? wv : flat, get on() { return live.size > 0; },
    // is there sound at all? The browser wants one press on this page first
    get ready() { return !!(Snd.ac && Snd.ac.state === "running" && !Snd.muted); },
    async wake(alive, secs = 25) {
      Snd.on(); await nap(250); if (E.ready || !alive()) return true; if (!document.getElementById("ewake")) document.body.insertAdjacentHTML("beforeend", '<style>#ewake{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(43,18,6,.72);cursor:pointer}#ewake.on{display:flex}#ewake div{background:#fff4e4;color:#2b1206;border:calc(var(--u)*.5) solid #2b1206;border-radius:calc(var(--u)*3);box-shadow:0 calc(var(--u)*1) 0 #2b1206;padding:calc(var(--u)*3) calc(var(--u)*5) calc(var(--u)*2.4);text-align:center;animation:ewk 1.1s infinite alternate ease-in-out}@keyframes ewk{100%{transform:scale(1.04)}}#ewake i{font-style:normal;font-size:calc(var(--u)*9);line-height:1;display:block}#ewake b{display:block;font:400 calc(var(--u)*5)/1.15 var(--display);margin-top:calc(var(--u)*1)}#ewake span{display:block;font:800 calc(var(--u)*2.3)/1.4 var(--text)}</style><div id="ewake"><div><i>🔊</i><b>شغّلوا صوت الشاشة</b><span>اضغطوا أي زر هنا، أو المسوا الشاشة</span></div></div>');
      const e = document.getElementById("ewake"), hit = () => { if (Snd.muted) { const b = document.getElementById("bMute"); if (b) b.click(); else Snd.mute(false); } Snd.on(); }; e.classList.add("on"); for (const t of ["pointerdown", "keydown"]) addEventListener(t, hit); const end = performance.now() + secs * 1000; while (!E.ready && alive() && performance.now() < end) await nap(120); for (const t of ["pointerdown", "keydown"]) removeEventListener(t, hit); e.classList.remove("on"); return E.ready;
    },
    update(dt) {
      if (out && Snd.ac) out.gain.setTargetAtTime(Snd.muted ? 0 : 1, Snd.ac.currentTime, .03); let v = 0; if (an && live.size) { an.getByteTimeDomainData(wv); let s = 0; for (let i = 0; i < wv.length; i++) { const q = (wv[i] - 128) / 128; s += q * q; } v = Math.min(1, Math.sqrt(s / wv.length) * 3.4); } lvl += (v - lvl) * (1 - Math.exp(-dt / (v > lvl ? .02 : .13)));
    },
  };
  return E;
}
