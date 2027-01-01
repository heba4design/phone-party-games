// How a phone feels the hand that moves it, for the games in which it is a remote control, a sword, a racket or a runner.
// One feel for every phone, with nothing to test or set up. Phones differ in how often they report, how late, and how much they tremble; but a degree is a degree on all of them,
// and a second is a second. So everything here is counted in real degrees and real seconds, with the same numbers for everybody: the same turn of the hand moves the pointer the same
// distance on the TV, sideways exactly as much as up and down. What is particular to one phone (its trembling, its delay) is noticed quietly while playing and only ever changes the
// smoothing, never the distance. The phone's page (pocket.js) asks for the sensors; here they are only read.
export const Motion = (() => {
  const RAD = Math.PI / 180;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), turn = d => ((d + 540) % 360) - 180, ease = (dt, tau) => 1 - Math.exp(-dt / tau);
  // view: how many degrees from the middle to the side and to the top of the part of the TV one points at. The TV tells it, always
  // counting 18 degrees for half its width, so one degree is the same distance on the glass in every game and in every direction.
  const M = { view: [18, 10.1], now: () => performance.now() };
  // how many CSS pixels are a millimetre here: a thumb travels the same real distance on a small phone and on a big one
  const small = Math.min(screen.width, screen.height); M.mm = small >= 600 ? 5.3 : lim(small / 67, 5.3, 6.6);

  // the phone's own axes in the world (x east, y north, z up): right side, top, out of the screen
  M.axes = e => {
    const a = (e.alpha || 0) * RAD, b = e.beta * RAD, c = (e.gamma || 0) * RAD;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [[ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc], [-sa * cb, ca * cb, sb], [ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc]];
  };
  const world = (R, r) => [0, 1, 2].map(i => r[0] * R[0][i] + r[1] * R[1][i] + r[2] * R[2][i]);
  // the edge of the phone that is away from the player: the upper edge of the page as it stands
  const ahead = () => {
    const a = (((screen.orientation && screen.orientation.angle) || window.orientation || 0) + 360) % 360;
    return a === 90 ? [1, 0, 0] : a === 270 ? [-1, 0, 0] : a === 180 ? [0, -1, 0] : [0, 1, 0];
  };

  // ---------------------------------------------------------------- a remote: where on the TV the phone points
  // x and y run from -1 to 1 over the whole picture (y down). feed(event) with every reading, step() on every frame,
  // center() for "this is the middle", settle(ms) for "the middle is wherever the phone comes to rest in this time".
  M.aimer = () => {
    let R = null, ray = [0, 1, 0], yaw0 = 0, el0 = 0, raw = null;          // the pose, what points, the middle, the last reading
    let tEv = 0, tStep = 0, gap = 1 / 60, vy = 0, ve = 0, wy = 0, we = 0, d1 = null, noise = .06;      // readings: when, how often, how fast, how nervous
    let sx = 0, sy = 0, push = 0, lost = 0, odd = 0, until = 0, still = 0, found = false, told = null;
    const past = [], A = { x: 0, y: 0, ok: false, yaw: 0, el: 0, speed: 0, hold: false, rest: false, get noise() { return noise; }, get hz() { return Math.round(1 / gap); } };
    const look = r => { const w = world(R, r); return { yaw: Math.atan2(-w[0], w[1]) / RAD, el: Math.asin(lim(w[2], -1, 1)) / RAD, flat: Math.hypot(w[0], w[1]) }; };
    // held up like a mirror instead of flat like a remote: forward is where its back faces
    const upright = () => { const out = R[2], n = Math.hypot(out[0], out[1]) || 1; return R.map(a => -(a[0] * out[0] + a[1] * out[1]) / n); };

    A.center = () => {
      if (!R) return; ray = ahead(); if (look(ray).flat < .5) ray = upright();
      const p = look(ray); yaw0 = p.yaw; el0 = p.el; raw = { yaw: 0, el: 0, flat: p.flat };
      push = lost = odd = vy = ve = wy = we = sx = sy = A.x = A.y = A.yaw = A.el = 0; d1 = null; past.length = 0;
    };
    A.settle = (ms, then) => { until = M.now() + ms; still = 0; found = false; told = then || null; };

    A.feed = e => {
      if (e.beta == null) return;
      const now = M.now(); R = M.axes(e); if (!raw) { A.ok = true; tEv = tStep = now; A.center(); return; }
      const dt = (now - tEv) / 1000; if (dt < .002) return; tEv = now;
      const p = look(ray), yaw = turn(p.yaw - yaw0), el = p.el - el0;
      if (dt > .25) { vy = ve = wy = we = 0; d1 = null; }                  // the phone was asleep for a moment
      else {
        gap += (dt - gap) * .08;
        const iy = turn(yaw - raw.yaw) / dt, ie = (el - raw.el) / dt, k = ease(dt, .035), k2 = ease(dt, .09);
        vy += (iy - vy) * k; ve += (ie - ve) * k; wy += (vy - wy) * k2; we += (ve - we) * k2;
        A.speed = Math.max(Math.hypot(wy, we), Math.hypot(vy, ve) - noise * 60);
        if (A.speed < 6 && d1) { const j = Math.hypot(iy * dt - d1[0], ie * dt - d1[1]) / 2.45; noise += (Math.min(j, 2) - noise) * .03; }      // the trembling only, not the slow wandering of a hand
        d1 = [iy * dt, ie * dt];
      }
      raw = { yaw, el, flat: p.flat }; A.step();
    };

    A.step = () => {
      if (!raw) return;
      const now = M.now(), dt = (now - tStep) / 1000; if (dt < .004) return; tStep = now;
      const d = Math.min(dt, .1), age = (now - tEv) / 1000, [wide, tall] = M.view;
      if (age > gap * 2 + .02) { const k = 1 - ease(d, .03); vy *= k; ve *= k; wy *= k; we *= k; A.speed *= k; }      // no news: it stands still
      // A reading is always a little old, and older on a phone that reports rarely. Going on from it at the speed it had, all phones answer equally fast.
      const lead = lim((A.speed - 5) / 25, 0, 1) * (Math.min(age, gap) + .016 + Math.max(0, gap - .017) * .4);
      A.yaw = raw.yaw + vy * lead; A.el = raw.el + ve * lead;
      const x = -A.yaw / wide, y = -A.el / tall;
      // Lowered or turned away while waiting: nothing changes, so lifting it again finds everything where it was.
      A.rest = raw.flat < .3 || (!A.hold && (y > 1.2 || Math.abs(A.yaw) > wide + 29)); if (A.rest) { push = 0; strayed(d, wide, tall); } else heal(d, wide, tall);
      // Steady when the hand is steady, immediate when it moves. A phone that trembles more is smoothed more, so its pointer stands as still as the others.
      const fc = lim(.1 / Math.max(noise, .02), .55, 2.1) + .25 * A.speed, k = 1 - Math.exp(-6.28 * fc * d);
      sx += (lim(x, -1.12, 1.12) - sx) * k; sy += (lim(y, -1.12, 1.12) - sy) * k; A.x = sx; A.y = sy;
      past.push([now, sx, sy]); while (past.length > 2 && now - past[1][0] > 400) past.shift();
      if (until) {
        still = A.speed < 16 ? still + d : 0;
        if (still > .16 && (!found || Math.hypot(raw.yaw, raw.el) > .25)) { A.center(); found = true; still = .16; }
        if (now > until) { if (!found) A.center(); until = 0; const f = told; told = null; if (f) f(); }
      }
    };
    // Whoever keeps pushing against an edge of the TV takes the picture along, like lifting a mouse and putting it down again; so a sensor that drifts heals itself.
    function heal(d, wide, tall) {
      const ox = Math.abs(A.yaw) - wide * 1.08, oy = Math.abs(A.el) - tall * 1.2; lost = odd = 0; push = ox > 0 || oy > 0 ? push + d : 0;
      if (A.hold && push > .5 && Math.max(ox, oy) > 14 && A.speed < 30) { A.center(); return; }      // aiming in earnest, far outside the TV: the middle was simply wrong
      const by = o => Math.min(o, (o * 2 + 6.3) * d);
      if (push > .45) { if (ox > 0) shift(Math.sign(A.yaw) * by(ox), 0); if (oy > 0) shift(0, Math.sign(A.el) * by(oy)); }
      else if (!push && A.speed > 3) shift(raw.yaw * d / 150, 0);          // and very slowly the middle of all pointing becomes the middle again
    }
    const shift = (dy, de) => { yaw0 = turn(yaw0 + dy); raw.yaw -= dy; el0 += de; raw.el -= de; };
    // held quite differently from when the middle was set, and in use again: start over from here
    function strayed(d, wide, tall) {
      const up = R[1][2] > -.3 && raw.flat < .3 && A.speed < 25; odd = up ? odd + d : 0;
      lost = !up && raw.flat >= .3 && Math.abs(A.yaw) > wide + 29 && Math.abs(A.el) < tall * 1.2 ? lost + d : 0;
      if (odd > .6 || (lost > 1.5 && A.speed < 20)) A.center();
    }
    // where it pointed a moment ago, before a finger on the button shook the phone
    A.at = ms => { const t = M.now() - ms; let q = null; for (let i = past.length - 1; i >= 0; i--) { q = past[i]; if (q[0] <= t) break; } return q ? { x: q[1], y: q[2] } : { x: A.x, y: A.y }; };
    A.nudge = (dx, dy) => { sx = A.x = lim(A.x + dx, -1.08, 1.08); sy = A.y = lim(A.y + dy, -1.08, 1.08); past.push([M.now(), sx, sy]); if (past.length > 60) past.shift(); };
    return A;
  };

  // ---------------------------------------------------------------- quick moves: up, down, left, right, corners
  // Counted by how far the phone turned, in degrees, so it takes the same move on every phone, and told as soon as it is clear, not when it is over.
  // said(angle, back): angle 0 = right, 90 = up; back = this was only the way home from the last move.
  // Only what is really flicked counts: a hand that wanders, or lifts the phone to look at it, turns it slower than that. Somebody who flicks softly (a child) needs less after a few flicks, somebody who flicks hard needs more.
  M.flicker = said => {
    const NEED = 12, F = { ok: false, speed: 0, eight: false, fast: 125 }, peaks = [];
    let tall = false, prev = null, at = 0, vx = 0, vz = 0, rest = 0, base = null, home = null, reach = 0, mode = "idle", top = 0, unsure = false;      // base: where the phone last was calm; home: where the last flick came from, and how far it went
    // from one direction to another, as degrees to the right and up
    const diff = (b, w) => {
      const n = Math.hypot(b[0], b[1]) || 1e-6, r = [b[1] / n, -b[0] / n, 0], u = [r[1] * b[2], -r[0] * b[2], r[0] * b[1] - r[1] * b[0]];
      const dot = p => p[0] * w[0] + p[1] * w[1] + p[2] * w[2], x = dot(r), y = dot(u), m = Math.hypot(x, y) || 1, a = Math.acos(lim(dot(b), -1, 1)) / RAD; return [x / m * a, y / m * a];
    };
    F.reset = () => { base = home = null; mode = "idle"; rest = 0; unsure = false; };
    F.feed = e => {
      if (e.beta == null) return; const now = M.now(), R = M.axes(e), up = tall ? [0, 0, -1] : ahead(), dt = (now - at) / 1000, w = world(R, up); F.ok = true;
      if (!prev || dt > .4) { prev = w; at = now; vx = vz = 0; F.reset(); base = w; return; } if (dt < .002) return;
      const [mx, mz] = diff(prev, w), k = ease(dt, .03); vx += (mx / dt - vx) * k; vz += (mz / dt - vz) * k; prev = w; at = now; F.speed = Math.hypot(vx, vz); rest = F.speed < 42 ? rest + dt : 0;
      if (rest > (home ? .9 : .15)) {                     // held up like a mirror, or flat like a remote?
        const lie = Math.hypot(...world(R, ahead()).slice(0, 2)); if (tall ? lie > .5 : lie < .35) { tall = !tall; prev = null; return; }
      }
      const fast = F.speed >= F.fast, [hx, hz] = home ? diff(home, w) : [0, 0], fromHome = Math.hypot(hx, hz); if (mode === "out") top = Math.max(top, F.speed);
      if (rest > .05) { base = w; unsure = false; if (mode === "out") learn(); if (home && fromHome < reach * .5) home = null; mode = "idle"; return; }
      if (mode === "out") { reach = Math.max(reach, fromHome); if (fromHome < reach * .5) { mode = "back"; learn(); } return; }
      if (mode === "back") { if (fast && fromHome > 18 && hx * vx + hz * vz > 0) go(hx, hz, fromHome); return; }      // straight through the middle to the other side: that is a new move
      if (!base) { base = w; return; }
      const [dx, dz] = diff(base, w), far = Math.hypot(dx, dz), away = dx * vx + dz * vz > 0;
      if (far >= NEED && fast && away) {
        if (home) { const [bx, bz] = diff(base, home); if (Math.hypot(bx, bz) > reach * .5 && Math.abs(turn((Math.atan2(dz, dx) - Math.atan2(bz, bx)) / RAD)) < 62) { mode = "back"; said(Math.atan2(dz, dx) / RAD, true); return; } }      // still out there from the last flick, and now on the way home
        const part = F.eight ? 45 : 90, a = Math.atan2(dz, dx) / RAD, edge = Math.abs((((a % part) + part) % part) - part / 2); if (edge < 9 && far < NEED * 1.9) { unsure = true; return; }      // between two directions: a little more will tell
        home = base; go(dx, dz, far);
      } else if (unsure && far > NEED * .8) { home = base; go(dx, dz, far); }
    };
    function go(x, z, far) { mode = "out"; reach = far; top = F.speed; unsure = false; said(Math.atan2(z, x) / RAD, false); }
    function learn() { if (top < 120) return; peaks.push(top); if (peaks.length > 9) peaks.shift(); if (peaks.length > 2) F.fast = lim([...peaks].sort((a, b) => a - b)[peaks.length >> 1] * .4, 95, 200); top = 0; }
    return F;
  };

  // ---------------------------------------------------------------- how fast the phone turns, in degrees per second, whatever its sensors look like
  M.spinner = () => {
    let last = null, slow = 0, fromPose = 0, atPose = 0, unit = 1, seen = -1e9, ratio = 1, at = 0; const S = { speed: 0, ok: false, way: [0, 0, 0] };      // way: around which axis, to tell a swing from the way back
    const mix = (raw, w) => { const now = M.now(), k = ease(lim((now - at) / 1000, .001, .1), .022); at = now; S.speed += (raw - S.speed) * k; S.way = S.way.map((v, i) => v + (w[i] - v) * k); S.ok = true; };
    S.orient = e => {                                    // from the pose alone: always in true degrees
      if (e.beta == null) return; const now = M.now(), R = M.axes(e), dt = (now - atPose) / 1000; if (last && dt < .003) return;
      if (last && dt < .2) {
        const D = (a, b) => R[0][a] * last[0][b] + R[1][a] * last[1][b] + R[2][a] * last[2][b], w = [D(2, 1) - D(1, 2), D(0, 2) - D(2, 0), D(1, 0) - D(0, 1)], n = Math.hypot(...w) || 1;
        fromPose = Math.acos(lim((D(0, 0) + D(1, 1) + D(2, 2) - 1) / 2, -1, 1)) / RAD / dt; if (now - seen > 250) mix(fromPose, w.map(v => v / n * fromPose));
      }
      last = R; atPose = now;
    };
    S.motion = e => {                                    // the gyroscope is quicker, once we know it counts in degrees too (some count in radians)
      const r = e.rotationRate; if (!r || r.alpha == null) return; const w = [r.alpha || 0, r.beta || 0, r.gamma || 0], g = Math.hypot(...w); if (g > .001) seen = M.now(); else if (M.now() - seen > 250) return;
      slow += (g - slow) * .3; if (fromPose > 40 && fromPose < 400 && slow > .2) { ratio += (lim(fromPose / slow, .2, 100) - ratio) * .05; unit = ratio > 20 ? 57.3 : 1; } mix(g * unit, w.map(v => v * unit));
    };
    return S;
  };

  // Swings are judged against this player's own swings: a normal swing is a normal hit for a child and for a grown-up, on any phone.
  // said({power 0..1, again, peak, start, at}): again = the same swing went on harder after it was told; at = when it was fastest, which is when the racket meets the ball;
  // back = weaker and the other way than the swing just before: most likely the arm coming back (the game knows whether there is a ball to hit).
  M.swinger = said => {
    const KEY = "swingRef", S = M.spinner(), peaks = [], fit = v => lim(v, 240, 1600); let ref = fit(+localStorage.getItem(KEY) || 700), on = false, peak = 0, way = null, t0 = 0, tp = 0, tick = 0, gap = 16, lastAt = -1e9, lastPeak = 0, lastWay = null, again = false, weak = 0;
    const learn = (to, by) => { ref += (fit(to) - ref) * by; try { localStorage.setItem(KEY, Math.round(ref)); } catch (_) {} };
    function check() {
      const now = M.now(), m = S.speed, need = ref * .46; if (now - tick > 4) { if (now - tick < 200) gap += (now - tick - gap) * .05; tick = now; }      // a phone that reports rarely notices the fastest moment later, by half of that gap
      if (!on) {
        again = now - lastAt < 450; if (m > need && (!again || m > lastPeak * 1.25)) { on = true; peak = m; way = S.way; t0 = tp = now; weak = 0; return; }
        if (now - lastAt > 1100) { if (m > 110) weak = Math.max(weak, m); else if (weak && m < weak * .5) { if (weak > 160) learn(weak / .75, .35); weak = 0; } }      // swings too soft to count: from now on they do
        return;
      }
      if (m > peak) { peak = m; way = S.way; tp = now; } const past = now - t0; if (!((past >= 60 && m < peak * .68) || past >= 300)) return; on = false;
      if (lastWay && now - lastAt < 1200 && peak < lastPeak * .85 && way[0] * lastWay[0] + way[1] * lastWay[1] + way[2] * lastWay[2] < 0) { lastWay = null; said({ power: lim((peak / ref - .42) / .95, .05, 1), again: false, peak, start: t0, at: tp - gap / 2, back: true }); return; }
      lastAt = now; lastPeak = peak; lastWay = way; const power = lim((peak / ref - .42) / .95, .05, 1);
      if (!again) { peaks.push(peak); if (peaks.length > 12) peaks.shift(); learn([...peaks].sort((a, b) => a - b)[Math.floor(peaks.length * .6)], peaks.length < 4 ? .4 : .22); }
      said({ power, again, peak, start: t0, at: tp - gap / 2 });
    }
    return { get ref() { return ref; }, get speed() { return S.speed; }, get ok() { return S.ok; }, orient: e => { S.orient(e); check(); }, motion: e => { S.motion(e); check(); } };
  };

  // ---------------------------------------------------------------- phones without motion sensors: the finger pushes the pointer, 26 mm for half the width of the TV on every phone
  M.pad = (el, A, moved) => {
    let q = null; const k = 18 / (26 * M.mm);
    el.addEventListener("pointerdown", e => { q = [e.clientX, e.clientY]; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener("pointermove", e => { if (!q || A.ok) return; A.nudge((e.clientX - q[0]) * k / M.view[0], (e.clientY - q[1]) * k / M.view[1]); q = [e.clientX, e.clientY]; if (moved) moved(); });
    for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, () => { q = null; });
  };

  return M;
})();

// Listens to the phone while a game is open and lets go of it afterwards. each(event): one more reader of the same readings, moved(event) the same for the gyroscope.
// A phone sometimes forgets those who listened before its owner allowed it, so they ask again when the page does feel something and they do not.
export function sensing(P, each, moved) {
  let seen = 0, hooked = 0, on = false; const turn = e => { if (e.beta == null) return; seen = P.T(); each(e); }, mot = e => moved(e), off = () => { removeEventListener("deviceorientation", turn); if (moved) removeEventListener("devicemotion", mot); }, hook = () => { off(); addEventListener("deviceorientation", turn); if (moved) addEventListener("devicemotion", mot); hooked = P.T(); };
  return { start() { on = true; hook(); }, stop() { on = false; off(); }, check() { const t = P.T(); if (on && P.M.live() && t - seen > 1500 && t - hooked > 1500) hook(); }, get ok() { return seen > 0 && P.T() - seen < 1500; } };
}
// The phone as a remote control. view: [degrees to the side, degrees up] from the middle to the edge of what one points at; the TV tells it.
//   const A = remote(P); A.start(); A.tick() in every frame (sends { t: "aim", x, y }); A.middle() for the countdown and for the button «توسيط»; A.finger(el): without sensors the finger pushes the pointer
export function remote(P, { reach = 1.1, hz = 33, more = null } = {}) {
  const A = Motion.aimer(), S = sensing(P, e => { A.feed(e); if (more) more(e); }), unit = v => +Math.max(-reach, Math.min(reach, v)).toFixed(4); let until = 0;
  Object.defineProperty(A, "live", { get: () => S.ok });      // not inside Object.assign: that would read it only once
  return Object.assign(A, {
    start() { S.start(); A.settle(1200); }, stop() { S.stop(); }, unit,
    tick() { S.check(); A.step(); P.aim({ x: unit(A.x), y: unit(A.y) }, hz); },
    middle() { if (!A.ok) { A.nudge(-A.x, -A.y); return; } if (P.phase === "play") A.center(); else if (P.T() > until) { until = P.T() + 2200; A.settle(2200); } },      // in the countdown: wherever the phone comes to rest before the game starts
    finger(el) { let q = null; el.addEventListener("pointerdown", e => { q = [e.clientX, e.clientY]; }); el.addEventListener("pointermove", e => { if (!q || A.ok && S.ok) return; const w = el.clientWidth || 300; A.nudge((e.clientX - q[0]) / w * 2.2, (e.clientY - q[1]) / w * 2.6); q = [e.clientX, e.clientY]; }); for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, () => { q = null; }); },
  });
}
