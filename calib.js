// Getting to know a phone: once for every phone, tested live on the TV (calibtv.js draws it there).
// It measures where the TV is, how steady the phone is and how fast its owner moves, and every motion game then uses that.
// Calib.run(who) does the test, Calib.need() says whether it is still to do, Calib.aimer() turns readings into a point on the TV.
"use strict";
const Calib = (() => {
  let middle = null;                                     // where the test found the middle of the TV, handed to the game that is open
  const KEY = "phoneCal", BASE = { v: 1, sx: 18, sy: 12, jit: .08, flick: 240, swing: 500 };
  const RAD = Math.PI / 180, lim = (v, a, b) => Math.max(a, Math.min(b, v)), turn = d => ((d + 540) % 360) - 180, avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), wait = ms => new Promise(r => setTimeout(r, ms));
  const load = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && c.v === 1 ? c : null; } catch (_) { return null; } };
  const get = () => Object.assign({}, BASE, load() || {});
  // the phone's own axes in the world (x east, y north, z up): right side, top, out of the screen
  function axes(e) { const a = (e.alpha || 0) * RAD, b = e.beta * RAD, c = (e.gamma || 0) * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return [[ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc], [-sa * cb, ca * cb, sb], [ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc]]; }

  // Like a remote: a line fixed to the phone is followed through the room. x and y run from -1 to 1 over the whole screen.
  function aimer() {
    let R = null, ray = [0, 1, 0], yaw0 = 0, el0 = 0, outAt = 0, at = 0, vx = 0, vy = 0, px = 0, py = 0, cal = get();
    const A = { x: 0, y: 0, ok: false, yaw: 0, el: 0, reload() { cal = get(); if (middle && R) { ray = middle.ray; yaw0 = middle.yaw; el0 = middle.el; outAt = 0; } }, middle: () => ({ ray, yaw: yaw0, el: el0 }) };
    const dir = () => { const w = [0, 1, 2].map(i => ray[0] * R[0][i] + ray[1] * R[1][i] + ray[2] * R[2][i]); return { yaw: Math.atan2(-w[0], w[1]) / RAD, el: Math.asin(lim(w[2], -1, 1)) / RAD, flat: Math.hypot(w[0], w[1]) }; };
    A.center = () => {                                   // this direction is the middle of the TV
      if (!R) return; const top = R[1], out = R[2];
      if (Math.hypot(top[0], top[1]) > .5) ray = [0, 1, 0]; else { const n = Math.hypot(out[0], out[1]) || 1, f = [-out[0] / n, -out[1] / n, 0]; ray = R.map(a => a[0] * f[0] + a[1] * f[1] + a[2] * f[2]); }      // held upright: forward is where its back faces
      const p = dir(); yaw0 = p.yaw; el0 = p.el; outAt = 0; A.yaw = A.el = 0; A.x = A.y = px = py = vx = vy = 0;
    };
    A.shift = (yaw, el) => { yaw0 = turn(yaw0 + yaw); el0 += el; };
    A.feed = e => { if (e.beta == null) return; R = axes(e); if (!A.ok) { A.ok = true; A.center(); } A.step(); };
    A.step = () => {
      if (!R) return; const now = performance.now(), dt = Math.min(.1, (now - at) / 1000); if (dt < .004) return; at = now; const p = dir(); A.yaw = turn(p.yaw - yaw0); A.el = p.el - el0;
      let x = -A.yaw / cal.sx, y = -A.el / cal.sy;
      if (Math.abs(x) > 1.8 || Math.abs(y) > 2.4 || p.flat < .3) {      // pointing far away for a second: carry on from the edge, so it never gets lost
        if (!outAt) outAt = now; else if (now - outAt > 1000) { A.shift(A.yaw + lim(x, -1, 1) * cal.sx, A.el + lim(y, -1, 1) * cal.sy); outAt = 0; } x = lim(x, -1.8, 1.8); y = lim(y, -2.4, 2.4);
      } else outAt = 0;
      // steady when the hand is still, immediate when it moves; measured in seconds, so a phone that reports more often is not faster
      const calm = lim(.011 / Math.max(.003, cal.jit / cal.sx), .7, 3.2), kv = 1 - Math.exp(-dt * 12), go = (v, r) => 1 - Math.exp(-6.28 * (calm + 4.5 * Math.abs(v)) * dt);
      vx += ((x - px) / dt - vx) * kv; vy += ((y - py) / dt - vy) * kv; px = x; py = y; A.x += (lim(x, -1.12, 1.12) - A.x) * go(vx); A.y += (lim(y, -1.12, 1.12) - A.y) * go(vy);
    };
    return A;
  }

  // ---------------------------------------------------------------- the test itself
  let box = null, busy = false;
  function build() {
    const css = document.createElement("style");
    css.textContent = `#calib{position:fixed;inset:0;z-index:60;background:#2b1206;color:#fff;display:flex;flex-direction:column;gap:12px;padding:16px 16px 20px;box-sizing:border-box;direction:rtl;text-align:center;font-family:var(--text,"Segoe UI",Tahoma,sans-serif);touch-action:none;-webkit-user-select:none;user-select:none}
#calib .dots{display:flex;gap:8px;justify-content:center}#calib .dots i{width:42px;height:9px;border-radius:9px;background:#5b3421}#calib .dots i.on{background:#ffc23d}
#calib h2{margin:4px 0 0;font:400 34px/1.15 var(--display,sans-serif);color:#ffc23d}#calib p{margin:0;font-size:17px;font-weight:700;line-height:1.55;min-height:53px}
#calib .hit{flex:1;min-height:0;border:0;border-radius:36px;background:#ff7a1a;color:#2b1206;font:400 46px/1.15 var(--display,sans-serif);box-shadow:0 10px 0 #a8400a;touch-action:none;padding:10px}#calib .hit:active{transform:translateY(6px);box-shadow:0 4px 0 #a8400a}#calib .hit.off{background:#43200e;color:#ffe1bf;box-shadow:0 10px 0 #180902}
#calib .skip{align-self:center;border:0;background:none;color:#ffe1bf;opacity:.75;font:700 15px var(--text,sans-serif);text-decoration:underline;padding:10px}
@media(max-height:460px){#calib{padding:8px 14px 12px;gap:6px}#calib h2{font-size:24px}#calib p{min-height:26px;font-size:15px}#calib .hit{font-size:32px}}`;
    document.head.appendChild(css); box = document.createElement("div"); box.id = "calib";
    box.innerHTML = '<div class="dots"><i></i><i></i><i></i><i></i></div><h2></h2><p></p><button class="hit"></button><button class="skip">تخطّي الضبط</button>'; document.body.appendChild(box);
  }
  function run(who) {
    if (busy) return busy;
    busy = new Promise(done => test(who, done)).then(c => { busy = false; return c; }); return busy;
  }
  async function test(who, done) {
    build(); const [dots, h, p, hit, skip] = box.children, A = aimer(), hist = []; let state = { s: "start" }, over = false, pressed = null, gyro = 0, fl = null, AC = null, seenMotion = false;
    const beep = (f, d = .12) => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (_) {} };
    const buzz = v => { try { if (navigator.vibrate) navigator.vibrate(v); } catch (_) {} };
    const ui = (step, title, text, btn, off) => { [...dots.children].forEach((d, i) => d.classList.toggle("on", i < step)); h.textContent = title; p.textContent = text; hit.textContent = btn; hit.classList.toggle("off", !!off); };
    const post = () => fetch("/send", { method: "POST", body: JSON.stringify(Object.assign({ from: "cal", t: "aim", id: who.id, name: who.name }, state)), keepalive: true }).catch(() => {});
    const onO = e => { if (e.beta == null) return; A.feed(e); const now = performance.now(); hist.push({ t: now, yaw: A.yaw, el: A.el }); while (now - hist[0].t > 2600) hist.shift(); };
    const onM = e => { const r = e.rotationRate; if (!r || r.alpha == null) return; seenMotion = true; gyro = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0); flickStep(); };
    const onP = e => { e.preventDefault(); if (pressed) { const f = pressed; pressed = null; buzz(20); f(true); } }, tap = ms => new Promise(r => { pressed = r; if (ms) setTimeout(() => { if (pressed === r) { pressed = null; r(false); } }, ms); });
    const last = (from, to = 0) => { const t = performance.now(), l = hist.filter(q => t - q.t <= from && t - q.t >= to); return l.length ? l : hist.slice(-1); };
    // one quick move: how fast its peak was, and which way it went
    function flickStep() {
      if (!fl) return; const now = performance.now(); if (!fl.on) { if (gyro > 70) { fl.on = now; fl.peak = gyro; fl.from = last(160, 60)[0]; } return; }
      fl.peak = Math.max(fl.peak, gyro); if ((now - fl.on > 70 && gyro < fl.peak * .4) || now - fl.on > 450) { const q = hist[hist.length - 1], x = -turn(q.yaw - fl.from.yaw), y = q.el - fl.from.el, off = Math.abs(turn((Math.atan2(y, x) - fl.ang) / RAD)); if (Math.hypot(x, y) < 5 || (off > 60 && ++fl.bad < 3)) { fl.on = 0; return; }      // a wind-up or the way back: not the move itself
        const f = fl; fl = null; f.done({ peak: f.peak, x, y }); }
    }
    const flick = (ms, ang) => new Promise(r => { fl = { done: r, on: 0, peak: 0, bad: 0, ang }; const f = fl; setTimeout(() => { if (fl === f) { fl = null; r(null); } }, ms); });
    const sensors = () => { addEventListener("deviceorientation", onO); addEventListener("devicemotion", onM); };
    const beat = setInterval(() => { A.step(); if (state.s === "play") { state.x = +A.x.toFixed(3); state.y = +A.y.toFixed(3); } post(); }, 45);
    const end = cal => {
      if (over) return; over = true; clearInterval(beat); fl = null; pressed = null; removeEventListener("deviceorientation", onO); removeEventListener("devicemotion", onM); state = { s: "bye" }; post(); setTimeout(post, 150);
      middle = A.ok ? A.middle() : null; if (cal) localStorage.setItem(KEY, JSON.stringify(Object.assign({}, BASE, cal))); box.remove(); box = null; done(get());
    };
    skip.onclick = () => end({ skipped: 1 });

    ui(0, "نضبط جوالك", "مرة وحدة بس. وجّهوا أعلى الجوال لنص الشاشة مثل الريموت، واتبعوا اللي يطلع عليها.", "جاهز؟ اضغط");
    await new Promise(r => { hit.onclick = () => { hit.onclick = null; beep(660); buzz(20); ask().then(r); }; }); if (over) return; sensors(); hit.addEventListener("pointerdown", onP); await wait(200); if (!A.ok) { ui(0, "لحظة", "نشوف حساسات جوالك…", "…", true); for (let i = 0; i < 12 && !A.ok; i++) await wait(150); }
    if (over) return;
    if (!A.ok) { state = { s: "done", txt: "بيلعب باللمس" }; ui(4, "جوالك بدون حساس حركة", "عادي! بتلعبون بالإصبع بدل توجيه الجوال.", "تمام"); await tap(6000); return end({ touch: 1 }); }
    const cal = {};

    // 1. how steady it is
    for (let go = 0; go < 3; go++) {
      ui(1, "ثبّت الجوال", "على الدائرة اللي بنص الشاشة، لين تكمل.", "لا تتحرك", true); A.center(); hist.length = 0; const t0 = performance.now(); state = { s: "still", k: 0 };
      while (performance.now() - t0 < 1900) { state.k = (performance.now() - t0) / 1900; await wait(40); if (over) return; }
      const l = last(1400), yaws = l.map(q => q.yaw), els = l.map(q => q.el), spread = Math.max(Math.max(...yaws) - Math.min(...yaws), Math.max(...els) - Math.min(...els));
      const rough = a => { let s = 0; for (let i = 2; i < a.length; i++) { const d = a[i] - 2 * a[i - 1] + a[i - 2]; s += d * d; } return Math.sqrt(s / Math.max(1, a.length - 2) / 6); };      // the trembling only, not the slow drift
      cal.jit = +lim(Math.max(rough(yaws), rough(els)), .01, 1.2).toFixed(3); cal.hz = Math.round(l.length / 1.4); if (spread < 4.5 || go === 2) { A.shift(avg(yaws.slice(-8)), avg(els.slice(-8))); break; } ui(1, "تحرّك شوي!", "نعيدها، ثبّتوا يدكم.", "…", true); buzz([60, 40, 60]); await wait(900); if (over) return;
    }
    beep(880); buzz(40);

    // 2. where the TV is: a star in every corner
    const EDGE = .84, got = [];
    for (const [i, [cx, cy]] of [[1, -1], [-1, 1], [-1, -1], [1, 1]].entries()) for (let go = 0; go < 3; go++) {
      state = { s: "star", i, cx, cy }; ui(2, "أشّر على النجمة", (i + 1) + " من 4: وجّهوا أعلى الجوال على النجمة، وبعدين اضغطوا.", "اضغط وأنت عليها"); await tap(); if (over) return;
      const l = last(230, 50), yaw = avg(l.map(q => q.yaw)), el = avg(l.map(q => q.el)), fine = -yaw * cx > 2.5 && -el * cy > 1; if (fine || go === 2) { if (fine) got.push([-yaw * cx, -el * cy, yaw, el, cx, cy]); beep(700 + i * 120); state = { s: "star", i, cx, cy, hit: 1 }; await wait(220); break; }
      p.textContent = "لازم الجوال نفسه يأشّر على النجمة. جرّبوا مرة ثانية."; buzz([60, 40, 60]); beep(220); state.no = 1; await wait(900); if (over) return;
    }
    if (got.length >= 2) {
      const pair = (k, s) => { const a = got.filter(q => q[s] > 0), b = got.filter(q => q[s] < 0); return a.length && b.length ? (avg(a.map(q => q[k])) + avg(b.map(q => q[k]))) / 2 : 0; };
      const half = (k, s) => { const a = got.filter(q => q[s] > 0), b = got.filter(q => q[s] < 0); return a.length && b.length ? Math.abs(avg(a.map(q => q[k])) - avg(b.map(q => q[k]))) / 2 : avg(got.map(q => Math.abs(q[k]))); };
      A.shift(lim(pair(2, 4), -8, 8), lim(pair(3, 5), -6, 6)); cal.sx = +lim(half(2, 4) / EDGE, 11, 32).toFixed(1); cal.sy = +lim(half(3, 5) / EDGE, cal.sx * .5, cal.sx).toFixed(1);
    }

    // 3. how fast its owner moves
    if (seenMotion) {
      const peaks = [];
      for (const [i, [d, x, y]] of [["right", 1, 0], ["left", -1, 0], ["up", 0, 1], ["down", 0, -1]].entries()) {
        state = { s: "flick", i, d }; ui(3, "حركة سريعة!", "حرّكوا الجوال بسرعة باتجاه السهم، وارجعوا للنص.", { right: "➡", left: "⬅", up: "⬆", down: "⬇" }[d], true); const f = await flick(6000, Math.atan2(y, x)); if (over) return;
        if (f) { peaks.push(f.peak); beep(760 + i * 110); buzz(30); state = { s: "flick", i, d, hit: 1 }; } await wait(850); if (over) return;
      }
      if (peaks.length > 1) { peaks.sort((a, b) => a - b); const m = peaks[peaks.length >> 1]; cal.flick = Math.round(lim(Math.min(m * .5, peaks[0] * .8), 120, 420)); cal.swing = Math.round(lim(m * 1.15, 340, 640)); cal.speed = Math.round(m); }
    }

    // 4. try it: what is on the TV now is exactly how it will feel in the games
    middle = null; localStorage.setItem(KEY, JSON.stringify(Object.assign({}, BASE, cal))); A.reload(); let popped = 0; const spots = [[.55, -.35], [-.6, .3], [.1, -.55], [-.35, -.2]].sort(() => Math.random() - .5).slice(0, 3), t1 = performance.now();
    while (popped < 3 && performance.now() - t1 < 25000) {
      const [bx, by] = spots[popped]; state = { s: "play", i: popped, bx, by, x: A.x, y: A.y }; ui(4, "جرّب بنفسك!", "فجّروا البالونات: وجّهوا المؤشر عليها واضغطوا.", "فجّر!"); if (!await tap(25000 - (performance.now() - t1))) break; if (over) return;
      if (Math.abs(A.x - bx) < .17 && Math.abs(A.y - by) < .27) { popped++; beep(500 + popped * 250); buzz(50); state.hit = 1; await wait(260); } else { beep(240, .07); state.miss = performance.now(); }
    }
    if (over) return; const c = Object.assign({}, BASE, cal), word = c.jit < .12 ? "ثبات ممتاز" : c.jit < .35 ? "ثبات زين" : "يرجف شوي، وضبطنا له";
    state = { s: "done", txt: word }; ui(4, "جوالك مضبوط", word + ". محفوظ على جوالك وما نطلبه مرة ثانية.", "تمام"); [660, 880, 1175].forEach((f, i) => setTimeout(() => beep(f, .16), i * 110)); buzz([40, 40, 90]); await tap(2600); end(cal);
  }
  // iPhones hand out their motion sensors only after a touch
  async function ask() { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) { try { if (E && typeof E.requestPermission === "function") await E.requestPermission(); } catch (_) {} } }
  // may this page read the sensors without asking for a touch first? (no permission needed, or it was given in an earlier game)
  async function free() { try { for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) if (E && typeof E.requestPermission === "function" && await E.requestPermission() !== "granted") return false; return true; } catch (_) { return false; } }
  // holding the centre button for a moment starts the test again
  function again(btn, who, then) { let t = 0; btn.addEventListener("pointerdown", () => { t = setTimeout(() => run(who()).then(then), 1200); }); for (const e of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(e, () => clearTimeout(t)); }
  return { get, run, ask, free, aimer, again, need: () => !load(), busy: () => !!busy };
})();
