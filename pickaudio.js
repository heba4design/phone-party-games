// Sound for the picked games: the microphone of a phone (how loud, recording), sending a recording and playing it on the TV.
// Used on phones and on the TV; the parts without a browser (pack, trim …) run in node too.
import { allow } from "./allow.js?v=1798834051";
export const RATE = 11025, FINE = 22050;      // RATE: for comparing. FINE: for listening, that is how voices travel from the phone to the TV
const clamp01 = v => Math.min(1, Math.max(0, v));

// ---------------------------------------------------------------- samples ↔ text (8 bit µ-law, then base64)
export function pack(x) { const b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) { const v = Math.max(-1, Math.min(1, x[i])), m = Math.round(127 * Math.log(1 + 255 * Math.abs(v)) / Math.log(256)); b[i] = v < 0 ? 127 - m : 128 + m; } let s = ""; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(null, b.subarray(i, i + 4096)); return btoa(s); }
export function unpack(t) { const s = atob(t), x = new Float32Array(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i), n = c < 128, m = n ? 127 - c : c - 128; x[i] = (n ? -1 : 1) * (Math.pow(256, m / 127) - 1) / 255; } return x; }
export function resample(x, from, to) { if (from === to) return x; const k = from / to, n = Math.floor(x.length / k), y = new Float32Array(n), w = Math.max(1, k); for (let i = 0; i < n; i++) { const c = i * k, a = Math.max(0, Math.ceil(c - w / 2)), b = Math.min(x.length - 1, Math.floor(c + w / 2)); let s = 0, m = 0; for (let j = a; j <= b; j++) { const q = 1 - Math.abs(j - c) / (w / 2 + 1); s += x[j] * q; m += q; } y[i] = m ? s / m : 0; } return y; }
// without the silence before and after. Returns null when there was nothing but silence
export function trim(x, rate = RATE, pad = .05) { const h = Math.round(rate * .02), n = Math.floor(x.length / h), e = []; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < h; j++) s += x[i * h + j] ** 2; e.push(Math.sqrt(s / h)); } if (!n) return null; const so = e.slice().sort((a, b) => a - b), floor = so[Math.floor(n * .12)], top = so[n - 1]; if (top < .006) return null; const g = Math.max(top * .06, Math.min(floor * 2.4, top * .3)); let a = 0, b = n - 1; while (a < n && e[a] < g) a++; while (b > a && e[b] < g) b--; if (b - a < 2) return null; return x.slice(Math.max(0, Math.floor(a * h - pad * rate)), Math.min(x.length, Math.ceil((b + 1) * h + pad * rate))); }

// ---------------------------------------------------------------- a long text in pieces from a phone to the TV: ship(P, "rec", text, { … }) … const got = gather(); in message(): const r = got(p, m, "rec"); if (r) r.d is the whole text, r.x the extras
export function ship(P, kind, d, extra = {}) { const id = Math.random().toString(36).slice(2, 9), n = Math.ceil(d.length / 9000) || 1; for (let i = 0; i < n; i++) P.act(kind, { q: id, i, n, d: d.slice(i * 9000, i * 9000 + 9000), x: i ? undefined : extra }); return id; }
export const gather = (most = 40) => (p, m, kind) => { if (m.t !== "act" || m.k !== kind || typeof m.q !== "string" || typeof m.d !== "string" || m.d.length > 9600 || !(m.n > 0 && m.n <= most) || !(m.i >= 0 && m.i < m.n)) return null; const L = p.inbox || (p.inbox = new Map()); let b = L.get(m.q); if (!b) { b = { d: [], got: 0, n: m.n, x: {} }; L.set(m.q, b); if (L.size > 4) L.delete(L.keys().next().value); } if (b.d[m.i] === undefined) { b.d[m.i] = m.d; b.got++; } if (m.x) b.x = m.x; if (b.got < b.n || b.done) return null; b.done = true; L.delete(m.q); return { d: b.d.join(""), x: b.x || {} }; };

// a voice from a phone, ready for the TV: without the rumble of the hand, without the hiss between the words, and as loud as all the others whatever the microphone is like. clean = false: nothing is made quieter (a piece out of a video with its music)
export function voice(x, rate = RATE, want = .25, clean = true) {
  const n = x.length, y = new Float32Array(n); if (n < rate * .05) return y; const a = Math.exp(-2 * Math.PI * 85 / rate); let p = 0, u = 0, q = 0, v = 0; for (let i = 0; i < n; i++) { u = a * (u + x[i] - p); p = x[i]; v = a * (v + u - q); q = u; y[i] = v; }
  const h = Math.max(1, Math.round(rate * .02)), m = Math.ceil(n / h), e = new Float32Array(m + 1); for (let f = 0; f < m; f++) { let s = 0, c = 0; for (let i = f * h; i < Math.min(n, f * h + h); i++) { s += y[i] * y[i]; c++; } e[f] = Math.sqrt(s / Math.max(1, c)); }
  const so = Array.from(e.subarray(0, m)).sort((b, c) => c - b), third = Math.max(1, Math.round(m / 3)), top = so.slice(0, third).reduce((s, b) => s + b, 0) / third, floor = so[Math.floor(m * .9)] || 0; if (top < 1e-4) return y;
  const k = Math.min(80, want / top), open = Math.min(Math.max(floor * 2.2, top * .05), top * .16), up = 1 - Math.exp(-1 / (rate * .006)), dn = 1 - Math.exp(-1 / (rate * .09)); let g = .15;
  for (let i = 0; i < n; i++) { const f = Math.floor(i / h), l = Math.max(e[f], e[f + 1]), w = clean ? .12 + .88 * clamp01((l - open * .45) / (open * .55)) : 1; g += (w - g) * (w > g ? up : dn); const s = y[i] * k * g, b = Math.abs(s); y[i] = b < .7 ? s : Math.sign(s) * (.7 + .27 * Math.tanh((b - .7) / .27)); }
  return y;
}
// what gather() put together, as a voice: { x, rate, secs }, or null when it is none. most: seconds
export function heard(r, most = 7) { if (!r) return null; const rate = r.x && r.x.r === FINE ? FINE : RATE; let x = null; try { x = unpack(r.d); } catch (_) { return null; } return x.length > rate * .12 && x.length < rate * most ? { x, rate, secs: x.length / rate } : null; }

// ---------------------------------------------------------------- the microphone. E = ears(); await E.open(); E.level (0 … 1, voices), E.start(), E.stop() → samples at RATE (or E.stop(FINE))
export function ears() {
  let st = null, src = null, proc = null, z = null, rec = null, sr = 44100, fl = -62, ref = -16, gen = 0; const E = { ok: false, denied: false, err: "", level: 0, db: -90, secs: 0 };
  E.open = async () => {
    if (E.ok) return true; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { E.denied = true; E.err = "none"; return false; }
    const my = gen; let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { E.denied = true; E.err = e.name || "err"; return false; }
    const drop = () => s.getTracks().forEach(t => t.stop()); if (my !== gen || E.ok) { drop(); return E.ok; }      // the game is over already, or a second answer
    try { Snd.on(); const ac = Snd.ac; if (ac.state !== "running") ac.resume().catch(() => {}); sr = ac.sampleRate; src = ac.createMediaStreamSource(s); proc = ac.createScriptProcessor(2048, 1, 1); z = ac.createGain(); z.gain.value = 0; src.connect(proc); proc.connect(z); z.connect(ac.destination);
      proc.onaudioprocess = e => { const x = e.inputBuffer.getChannelData(0); let s = 0, p = 0; for (let i = 0; i < x.length; i++) { const v = x[i] - p * .92; p = x[i]; s += v * v; } const d = 10 * Math.log10(s / x.length + 1e-10) + 6, dt = x.length / sr; E.db = d; fl += Math.max(-1, Math.min(1, d - fl)) * (d < fl ? 6 : .7) * dt * 4; fl = Math.max(-80, Math.min(-34, fl)); ref = Math.max(ref - dt * .35, d - 1, fl + 30, -34); const want = clamp01((d - fl - 7) / (ref - fl - 7)); E.level += (want - E.level) * (want > E.level ? .75 : .35); if (rec) { rec.push(new Float32Array(x)); E.secs += dt; } };
    } catch (e) { console.error(e); drop(); E.err = "err"; return false; }
    st = s; E.ok = true; E.denied = false; E.err = ""; for (const t of s.getAudioTracks()) t.onended = () => { if (st === s) E.close(); }; return true;      // taken away by the phone (a call, another app): asked for again at the next turn
  };
  E.close = () => { gen++; try { if (proc) { proc.onaudioprocess = null; proc.disconnect(); src.disconnect(); z.disconnect(); } } catch (_) {} if (st) st.getTracks().forEach(t => { t.onended = null; t.stop(); }); st = src = proc = null; rec = null; E.ok = false; E.level = 0; };
  // a phone that was locked or had a call lets its sound sleep: it is woken up again in every touch
  E.wake = () => { const ac = Snd.ac; if (ac && ac.state !== "running") ac.resume().catch(() => {}); };
  E.start = () => { E.wake(); rec = []; E.secs = 0; };
  // the finger that presses and lets go is heard too: a moment at both ends is left out
  E.stop = (to = RATE) => { if (!rec) return new Float32Array(0); let n = 0; for (const c of rec) n += c.length; let x = new Float32Array(n), o = 0; for (const c of rec) { x.set(c, o); o += c.length; } rec = null; if (n > sr * .6) x = x.slice(Math.round(sr * .07), n - Math.round(sr * .05)); return resample(x, sr, to); };
  Object.defineProperty(E, "on", { get: () => !!rec }); return E;
}
// a recording that is held with a button, sent to the TV: hold(P, E, "rec") → { begin(), end() → "ok", "none" (nothing but silence), "asleep" (the phone gave no sound at all) or "short" }
export function hold(P, E, kind) {
  let t0 = 0, on = false, zz = 0; return { get on() { return on; }, begin() { if (on || !E.ok) return false; Snd.on(); E.start(); on = true; t0 = performance.now(); return true; },
    end(last) { if (!on) return ""; const held = (performance.now() - t0) / 1000; if (held < .26) return "short"; on = false; const secs = E.secs, x = E.stop(FINE), y = trim(x, FINE); if (secs < Math.min(.12, held * .3)) { E.wake(); if (++zz > 1) { zz = 0; E.close(); E.open(); } return "asleep"; } zz = 0; if (!y && !last) return "none"; ship(P, kind, pack(voice(y || x.slice(0, 4000), FINE)), { r: FINE }); return "ok"; } };
}
// the question for the microphone (allow.js). A: from pickpad, E: ears. q: tx (why), other: text of the button for playing without, later(): allowed after all; resolves to true (microphone) or false (without)
export const askMic = (A, E, q = {}) => allow(A.P, { kind: "mic", open: E.open, err: () => E.err, why: q.tx || "نسمع أصواتكم بس وقت اللعب", other: q.other, later: q.later });
export const MICCSS = "";

// ---------------------------------------------------------------- playing samples on the TV (or the phone). q: rate, gain, speed, wet (room), at. Returns { secs, stop(), now() → 0 … 1, level() → 0 … 1 how loud at this moment }
let out = null; const quiet = () => !!Snd.muted;
// what a voice goes through on its way out (q.fx): i → … → o; s: the source, L: things to stop afterwards
const FX = {
  echo: (ac, i, o, t, k) => { const d = ac.createDelay(1), f = ac.createGain(); d.delayTime.value = t; f.gain.value = k; i.connect(o); i.connect(d); d.connect(f); f.connect(d); f.connect(o); },
  filt: (ac, i, type, fr, q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; i.connect(b); return b; },
  lfo: (ac, param, hz, k, L) => { const w = ac.createOscillator(), g = ac.createGain(); w.frequency.value = hz; g.gain.value = k; w.connect(g); g.connect(param); w.start(); L.push(w); },
  hall: (ac, i, o) => FX.echo(ac, i, o, .16, .42), far: (ac, i, o) => FX.echo(ac, FX.filt(ac, i, "lowpass", 2100), o, .42, .5), muffle: (ac, i, o) => { const g = ac.createGain(); g.gain.value = 1.5; FX.filt(ac, i, "lowpass", 780, 1.1).connect(g); g.connect(o); },
  nose: (ac, i, o) => { const g = ac.createGain(); g.gain.value = 1.9; FX.filt(ac, FX.filt(ac, i, "peaking", 1050, 1.4), "bandpass", 950, .8).connect(g); g.connect(o); }, radio: (ac, i, o) => { const g = ac.createGain(); g.gain.value = 1.7; FX.filt(ac, FX.filt(ac, i, "highpass", 520), "lowpass", 2700, 1.2).connect(g); g.connect(o); },
  robot: (ac, i, o, s, L) => { const r = ac.createGain(), w = ac.createOscillator(), g = ac.createGain(); r.gain.value = .35; w.type = "square"; w.frequency.value = 46; g.gain.value = .65; w.connect(g); g.connect(r.gain); w.start(); L.push(w); i.connect(r); FX.echo(ac, r, o, .012, .55); },
  water: (ac, i, o, s, L) => { const g = ac.createGain(); g.gain.value = 1.8; FX.lfo(ac, s.playbackRate, 5.5, .07, L); FX.filt(ac, i, "lowpass", 560, 3).connect(g); g.connect(o); }, dizzy: (ac, i, o, s, L) => { FX.lfo(ac, s.playbackRate, 1.1, .16, L); FX.echo(ac, i, o, .2, .3); },
};
export function play(x, q = {}) {
  const rate = q.rate || RATE, speed = q.speed || 1, secs = x.length / rate / speed, t0 = performance.now() + (q.at || 0) * 1000, env = [], h = Math.max(1, Math.round(rate / 40)); let top = 1e-4; const more = []; for (let i = 0; i < x.length; i += h) { let s = 0; for (let j = i; j < Math.min(x.length, i + h); j++) s += x[j] * x[j]; const v = Math.sqrt(s / h); env.push(v); top = Math.max(top, v); } let s = null;
  if (typeof Snd !== "undefined" && Snd.on() && Snd.ac && !quiet()) { const ac = Snd.ac; if (!out || out.context !== ac) { out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 4; out.connect(ac.destination); } const b = ac.createBuffer(1, x.length || 1, rate); b.getChannelData(0).set(x); s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = speed; const g = ac.createGain(); g.gain.value = q.gain === undefined ? 1 : q.gain; s.connect(g); if (FX[q.fx]) FX[q.fx](ac, g, out, s, more); else g.connect(out); if (q.wet) { const d = ac.createDelay(1), f = ac.createGain(); d.delayTime.value = .13; f.gain.value = q.wet; g.connect(d); d.connect(f); f.connect(d); f.connect(out); } s.start(ac.currentTime + (q.at || 0)); s.onended = () => { for (const w of more.splice(0)) try { w.stop(); } catch (_) {} }; }
  const now = () => clamp01((performance.now() - t0) / 1000 / secs); return { secs, now, stop() { try { if (s) s.stop(); } catch (_) {} for (const w of more.splice(0)) try { w.stop(); } catch (_) {} }, level: () => { const k = now(); return k <= 0 || k >= 1 ? 0 : clamp01(env[Math.min(env.length - 1, Math.floor(k * env.length))] / top); } };
}
