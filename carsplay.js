// The car race: rules, driving, weapons, computer drivers. The 3D world is in cars3d.js, what is seen of it (cameras, the display) in carsview.js.
"use strict";
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), HALF = 7.5, WALL = HALF + 6.5;
// top: full speed in m/s. skill: how close the rivals get to it. The next three help the thumb: hold = how much of a bend the car takes by itself, back = how fast it lines up with the road when the thumb rests, soft = how early it turns away from the fence
const LEVELS = { easy: { top: 38, skill: .86, hold: .66, back: 1.7, soft: 1 }, mid: { top: 46, skill: .94, hold: .5, back: 1.1, soft: .8 }, hard: { top: 54, skill: .97, hold: .34, back: .6, soft: .5 } };
const MODES = { race: "سباق", last: "آخر واحد يطلع", clock: "ضد الساعة" }, PLACES = { desert: "صحراء الغروب", city: "مدينة الليل", snow: "جبل الثلج", island: "جزيرة النخيل", candy: "طريق الحلويات" };
const RIVALS = [["أبو سريع", "#ffd43b", 0], ["الصاروخ", "#51cf66", 3], ["نمّور", "#ff8a1f", 1], ["عاصفة", "#a86bff", 2], ["القرش", "#eef1f8", 0]];
const ITEMS = { rocket: "صاروخ", oil: "زيت", shield: "درع", turbo: "توربو", bolt: "صاعقة", giant: "عملاق" }, OUT_EVERY = 20;
let race = null, T = null, cars = [], things = [], shots = [], gt = 0, raceT = 0, cd = 0, introT = 9, lastSec = -1, firstDone = 0, built = "", where = "island", planned = "", knock = 0, knockSec = 0, ghost = null, wonT = 0, record = false;
const see = (k, ...a) => { if (window.VIEW && VIEW[k]) VIEW[k](...a); }, mode = () => K.opts.mode, humans = () => cars.filter(c => c.p), live = () => cars.filter(c => !c.gone), names = () => Object.keys(PLACES);

const K = makeKit({
  game: "cars", from: "wheel", max: 2, colors: ["#ff4fa3", "#35c8ff"], store: "carOpts", home: "home.html?v=1798809820",
  phoneUrl: info => (info.url.replace("phone.html", "wheel.html") + "&v=1798809820"),
  defaults: { mode: "race", level: "easy", track: "any", laps: 3, rivals: 5, duo: 0 },
  opts: [
    { k: "mode", label: "اللعبة", items: Object.entries(MODES) },
    { k: "track", label: "الحلبة", items: [["any", "مفاجأة"], ["desert", "الصحراء"], ["city", "المدينة"], ["snow", "الثلج"], ["island", "الجزيرة"], ["candy", "الحلويات"], ["new", "طريق جديد كل مرة"]] },
    { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
    { k: "laps", label: "اللفّات", show: k => k.opts.mode !== "last", items: [[2, "لفّتين"], [3, "3 لفّات"], [5, "5 لفّات"]] },
    { k: "rivals", label: "منافسين", show: k => k.opts.mode === "race" && k.players.size < 2, items: [[0, "بدون"], [3, "3 سيارات"], [5, "5 سيارات"]] },
    { k: "duo", label: "السباق", show: k => k.opts.mode === "race" && k.players.size > 1, items: [[0, "بينكم بس"], [4, "معكم 4 سيارات"]] },
  ],
  make: p => Object.assign(p, { in: { s: 0, g: 0, b: 0, n: 0, d: 0 }, car: null, look: p.slot ? 3 : 0, ride: p.slot ? 2 : 0 }),
  extra: p => { const c = p.car, o = { look: p.look, ride: p.ride, mode: mode() }; return c && K.phase !== "setup" ? Object.assign(o, { place: c.place, of: cars.length, lap: clamp(c.lap, 1, K.opts.laps), laps: K.opts.laps, nitro: +c.nitro.toFixed(2), item: c.item || "", out: !!c.gone }) : o; },
  message(p, m) {
    if (m.t === "aim" || m.t === "pedal") { p.in = { s: clamp(+m.s || 0, -1, 1), g: m.g ? 1 : 0, b: m.b ? 1 : 0, n: m.n ? 1 : 0, d: m.d ? 1 : 0 }; if (m.n) skipIntro(); }
    else if (m.t === "item") { if (!skipIntro() && p.car) useItem(p.car); }
    else if (m.t === "horn") { sfx.horn(p.slot); if (p.car) p.car.honk = 1; }
    else if (m.t === "look") { p.look = clamp(m.n | 0, 0, 5); K.refresh(); } else if (m.t === "ride") { p.ride = clamp(m.n | 0, 0, 3); K.refresh(); }
  },
  start: () => startRace(), menu: () => { clearCars(); see("menu"); preview(); }, pause: () => engines(true),
  optChanged: k => { if (k === "mode") K.buildOpts(); if (k === "track" && K.phase === "setup") preview(); },
  overlay: w => { $("topBar").style.display = (w === null || w === "pause") && K.phase !== "won" && K.phase !== "countdown" ? "block" : "none"; },
  key(code, on) { if (!on) return; const n = code === "Enter" ? 1 : code === "KeyG" ? 2 : 0, p = n && [...K.players.values()].find(q => q.kb === n); if (p && p.car && !skipIntro()) useItem(p.car); },
});

// ------------------------------------------------------------------ sound
const sfx = {
  tick: () => tone(440, 440, .22, "square", .08), go: () => tone(880, 880, .6, "square", .09),
  bump: s => { noise(.18, 900, 120, .18 + .35 * s); tone(120, 50, .16, "square", .1 * s + .03); }, land: () => { noise(.2, 500, 90, .3); tone(95, 45, .2, "sine", .3); },
  nitro: () => { noise(.7, 400, 4200, .22, "bandpass"); tone(160, 620, .5, "sawtooth", .06); }, box: () => jingle([784, 988, 1319, 1568], .06, "triangle", .11, .12), can: () => tone(900, 1700, .14, "triangle", .1),
  rocket: () => { noise(.6, 3000, 500, .22, "bandpass"); tone(900, 200, .5, "sawtooth", .06); }, boom: () => { noise(.6, 1600, 60, .5); tone(90, 30, .5, "sine", .4); },
  oil: () => tone(300, 90, .3, "sine", .15), shield: () => jingle([523, 784, 1047], .07, "sine", .12), slip: () => tone(900, 250, .6, "sawtooth", .07), giant: () => { tone(90, 260, .7, "sawtooth", .12); tone(45, 130, .7, "sine", .3); }, tiny: () => tone(1500, 300, .6, "triangle", .14),
  bolt: () => { noise(.9, 5000, 80, .55); noise(.25, 9000, 3000, .3, "highpass"); tone(70, 28, .9, "sine", .4); }, lap: () => jingle([659, 784, 1047], .1), last: () => jingle([784, 784, 1047, 1319], .11, "square", .07), win: () => jingle([523, 659, 784, 1047, 784, 1047, 1319], .12), jump: () => tone(260, 620, .35, "triangle", .12), flip: () => jingle([880, 1175, 1568], .06, "triangle", .13),
  horn: i => { const f = i ? 370 : 440; tone(f, f, .28, "square", .07); tone(f * 1.26, f * 1.26, .28, "square", .06); }, pass: () => tone(600, 1100, .15, "triangle", .1), warn: () => tone(740, 740, .09, "square", .06), out: () => { noise(.8, 1200, 60, .5); jingle([523, 392, 262], .12, "square", .08); },
  cheer: v => { noise(1.5, 700, 1500, .16 * v, "bandpass"); noise(1.9, 1500, 900, .1 * v, "bandpass", .12); },
};
const motors = [];                                       // one quiet engine and one tyre squeal per player
function engines(off) {
  if (!AC) return;
  K.ordered().forEach((p, i) => {
    let m = motors[i];
    if (!m) {
      const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), v = AC.createGain(), n = AC.createBufferSource(), nf = AC.createBiquadFilter(), nv = AC.createGain();
      o.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; v.gain.value = nv.gain.value = 0; n.buffer = noiseBuf; n.loop = true; nf.type = "bandpass"; nf.frequency.value = 1500; nf.Q.value = 5;
      o.connect(f); o2.connect(f); const low = AC.createGain(); low.gain.value = .2; low.connect(master); f.connect(v).connect(low); n.connect(nf).connect(nv).connect(low); o.start(); o2.start(); n.start(); m = motors[i] = { o, o2, f, v, nv };
    }
    const c = p.car, on = !off && c && !c.gone && (K.phase === "play" || K.phase === "countdown") && !K.paused, t = AC.currentTime, s = c ? Math.abs(c.v) : 0, gear = Math.min(4, Math.floor(s / 11)), r = (s - gear * 11) / 11, hz = (52 + r * 46 + gear * 13 + (c && c.boost > 0 ? 25 : 0)) * (c && c.tiny > 0 ? 1.7 : c && c.giant > 0 ? .65 : 1), revs = K.phase === "countdown" && p.in.g ? 45 : 0;
    m.o.frequency.setTargetAtTime(hz + revs, t, .05); m.o2.frequency.setTargetAtTime((hz + revs) / 2, t, .05); m.f.frequency.setTargetAtTime(260 + s * 14 + revs * 3, t, .05); m.v.gain.setTargetAtTime(on ? .045 + (c.gas ? .02 : 0) : 0, t, .06); m.nv.gain.setTargetAtTime(on && c.drift && c.air <= 0 ? .09 : 0, t, .05);
  });
  for (let i = K.players.size; i < motors.length; i++) { motors[i].v.gain.value = 0; motors[i].nv.gain.value = 0; }
}

// ------------------------------------------------------------------ the track and what lies on it
function buildTrack(id, theme) {
  const key = id + theme; if (key !== built || (id === "new" && T && T.used)) { T = race.buildWorld(id, theme); built = key; } where = theme;
  race.clearThings(); race.clearDust(); things = []; shots = []; return T;
}
// while the menu is open the track of the coming race is already built behind it
function plan() { const o = K.opts.track, other = names().filter(n => n !== where); planned = o === "any" ? "any:" + pick(other) : o === "new" ? "new:" + pick(other) : o + ":" + o; return planned; }
function preview() { if (!race) return; if (!planned || planned.split(":")[0] !== K.opts.track) plan(); const [id, th] = planned.split(":"); buildTrack(id === "any" ? th : id, th); }
const wrapS = d => { const L = T.L; d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; }, onLap = s => ((s % T.L) + T.L) % T.L;
function furnish() {
  const L = T.L, clockMode = mode() === "clock", flat = (s, n, m) => { let w = 0; for (let d = -n; d <= m; d += 4) w = Math.max(w, Math.abs(race.sample(s + d).k)); return w; };
  const add = (kind, s, off, lift) => { const p = race.place(s, off); things.push({ kind, s: onLap(s), off, x: p.x, y: p.y, z: p.z, mesh: race.addThing(kind, p, lift), back: 0, lift }); };
  const taken = [], free = (s, r) => taken.every(q => Math.abs(wrapS(s - q)) > r), take = s => { taken.push(s); return s; };
  // the straightest places get the ramps, then boxes, boost pads and cans are spread around the lap
  const cand = Array.from({ length: Math.floor(L / 12) }, (_, i) => i * 12).filter(s => s > 70 && s < L - 70 && !T.inTunnel(s) && !T.inTunnel(s + 30) && !T.inTunnel(s + 55)).map(s => [flat(s, 20, 70), s]).sort((a, b) => a[0] - b[0]);
  let ramps = 0; for (const [k, s] of cand) if (k < (ramps ? 1 / 110 : 1 / 62) && free(s, 200) && ramps < 2) { add("ramp", s, pick([-3.6, 0, 3.6]), 0); take(s); ramps++; }
  if (!clockMode) for (let i = 0, n = Math.round(L / 240); i < n; i++) { let s = 80 + i * (L - 130) / n + rnd(0, 30); for (let k = 0; k < 8 && !free(s, 40); k++) s += 14; take(s); for (const o of [-5.2, -1.75, 1.75, 5.2]) add("box", s, o, 1.5); }
  for (let i = 0, n = Math.round(L / 240); i < n; i++) { let s = 170 + i * (L - 200) / n + rnd(0, 40); for (let k = 0; k < 12 && (!free(s, 34) || flat(s, 0, 45) > 1 / 60); k++) s += 12; take(s); add("pad", s, pick([-4.4, 0, 4.4]), .13); }
  for (let i = 0, n = Math.round(L / 140); i < n; i++) { let s = 50 + i * L / n + rnd(0, 40); for (let k = 0; k < 8 && !free(s, 24); k++) s += 10; const o = rnd(-5, 5); for (let j = 0; j < 4; j++) add("can", s + j * 5, o, .85); }
}

// ------------------------------------------------------------------ cars
function makeCar(p, i, color, name, slot, ride, look) {
  const side = slot % 2 ? 3 : -3, s = -8 - slot * 5.5, q = race.place(s, side), c = { id: p ? p.id : "bot" + i, id2: i * 2.1, p, color, name, look, ride, x: q.x, y: q.y, z: q.z, h: q.h, vh: q.h, v: 0, vy: 0, air: 0, s: onLap(s), off: side, prog: s, lap: 1, st: 0,
    roadY: q.y, slope: q.slope, pitch: q.slope, nitro: .35, boost: 0, shield: 0, giant: 0, tiny: 0, spin: 0, flip: 0, item: null, rolling: 0, drift: false, driftT: 0, place: slot + 1, done: 0, gone: false, out: 0, lapAt: 0, best: 0, wrong: 0, stuck: 0, shake: 0, msg: "", msgT: 0, lane: rnd(-3, 3), laneT: 0, think: rnd(1, 4), skill: 1, lift: 0, hits: 0, walls: 0, gas: 0, lastPlace: slot + 1, draft: 0, tape: [], tapeT: 0, gasAt: -9 };
  c.mesh = race.makeCar(color, name, i + 1, ride, look); return c;
}
function clearCars() { for (const c of cars) race.dropCar(c.mesh); cars = []; if (ghost && ghost.mesh) { race.dropCar(ghost.mesh); ghost.mesh = null; } for (const p of K.players.values()) p.car = null; }
const say = (c, text, big) => { c.msg = text; c.msgT = big ? 2 : 1.4; c.msgBig = !!big; };
const ev = (c, o) => { if (c.p) { o.t = "ev"; K.tell(c.p, o); } };
// how fast a bend of this curvature can be taken without sliding wide
const turnRate = v => 2.15 * clamp(v / 9, 0, 1) / (1 + (v / 40) ** 2);
const bendSpeed = k => { k = Math.abs(k); if (k < .004) return 99; let v = 8; while (v < 70 && v * k < turnRate(v) * .86) v += 1.5; return v; };

function think(c, dt) {                                  // what a rival does with the wheel and the pedals
  const ahead = 9 + c.v * .42, p = race.sample(c.s + ahead), best = Math.max(...cars.filter(q => q.p && !q.gone).map(q => q.prog), -1e9);
  c.laneT -= dt; if (c.laneT <= 0) { c.laneT = rnd(1.5, 4); c.lane = clamp(rnd(-4.5, 4.5) - race.sample(c.s + 45).k * -120, -5, 5); }
  let lane = c.lane;
  for (const q of cars) if (q !== c && !q.gone) { const d = wrapS(q.s - c.s); if (d > 0 && d < 16 && Math.abs(q.off - lane) < 2.6) lane = q.off > 0 ? q.off - 3.6 : q.off + 3.6; }
  for (const o of things) if (o.kind === "oil") { const d = wrapS(o.s - c.s); if (d > 0 && d < 30 && Math.abs(o.off - lane) < 2.6) lane = o.off > 0 ? o.off - 4 : o.off + 4; }
  const tx = p.x - p.tz * lane, tz = p.z + p.tx * lane, d = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
  let safe = 99; for (let k = 6; k < 12 + c.v * 1.25; k += 7) safe = Math.min(safe, bendSpeed(race.sample(c.s + k).k) + k * .16);
  const gap = best > -1e8 ? best - c.prog : 0; c.pace = c.skill * (1 + clamp(gap / 300, -.15, .21)) * (c.done ? .8 : 1);
  if (c.item && !c.done && (c.think -= dt) < 0) { c.think = rnd(2, 6); if (c.item === "bolt" ? c.place > 1 : c.item !== "rocket" || cars.some(q => q !== c && !q.gone && wrapS(q.s - c.s) > 8 && wrapS(q.s - c.s) < 90)) useItem(c); }
  return { s: clamp(-d * 2.6, -1, 1), g: c.v < safe * .97 ? 1 : 0, b: c.v > safe * 1.1 ? 1 : 0, n: c.nitro > .75 && safe > 60 ? 1 : 0, d: 0 };
}
function keysOf(p) {
  const k = K.keys, [l, r, u, d, n, f] = p.kb === 1 ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "ShiftRight", "Space"] : ["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyH"];
  return { s: (k[r] ? 1 : 0) - (k[l] ? 1 : 0), g: k[u] ? 1 : 0, b: k[d] ? 1 : 0, n: k[n] || (p.kb === 1 && k.ShiftLeft) ? 1 : 0, d: k[f] ? 1 : 0 };
}
const L_ = {}, A_ = {}, IDLE = { s: 0, g: 0, b: 0, n: 0, d: 0 }, inputOf = p => p.kb ? keysOf(p) : K.online(p) ? p.in : IDLE;
function drive(c, dt) {
  const lv = LEVELS[K.opts.level], auto = !c.p || c.done > 0, u = Object.assign({}, auto ? think(c, dt) : inputOf(c.p)), was = c.air;
  let top = lv.top * (auto ? c.pace || .9 : 1); c.gas = u.g;
  for (const k of ["spin", "shield", "giant", "tiny", "boost"]) c[k] = Math.max(0, c[k] - dt); c.shake = Math.max(0, c.shake - dt * 2.5); c.msgT -= dt;
  const want = Math.sign(u.s) * Math.abs(u.s) ** 1.15; c.st += (want - c.st) * Math.min(1, dt * (c.p && c.p.kb ? 6 : 13));
  const ground = c.air <= 0; c.rough = Math.abs(c.off) > HALF + .8 && ground && !(c.giant > 0);
  // nitro: hold to burn
  if (u.n && c.nitro > .02 && !c.spin) { if (!c.burn) { if (c.nitro < .12) u.n = 0; else { c.burn = true; if (c.p) { sfx.nitro(); ev(c, { k: "boost" }); VO.say("turbo", { chance: .3, every: 70 }); } } } if (c.burn) { c.nitro = Math.max(0, c.nitro - dt * .42); c.boost = Math.max(c.boost, .12); } } else c.burn = false;
  if (c.boost > 0) top *= 1.32; if (c.rough && c.boost <= 0) top *= .6; if (c.tiny > 0) top *= .74; if (c.giant > 0) top *= 1.06; top *= 1 + c.draft * .07;
  // sliding on purpose: the slide button in a bend
  const canDrift = ground && u.g && (u.d || u.b) && c.v > 15 && Math.abs(c.st) > .2 && !c.spin;
  if (canDrift && !c.drift) { c.drift = true; c.driftT = 0; }
  if (c.drift) { c.driftT += dt; c.nitro = Math.min(1, c.nitro + dt * .24); if (!canDrift) { c.drift = false; if (c.driftT > .9) { c.boost = Math.max(c.boost, c.driftT > 2 ? 1.1 : .6); if (c.p) { sfx.nitro(); say(c, c.driftT > 2 ? "تفحيط أسطوري!" : "تفحيطة حلوة!"); ev(c, { k: "boost" }); if (c.driftT > 2) VO.say("good", { chance: .5, every: 45 }); } } } }
  // speed
  if (c.spin > 0) c.v *= 1 - dt * 1.8;
  else if (ground) {
    if (u.g && c.v >= -1 && (!u.b || c.drift)) { const a = c.boost > 0 ? 46 : 25; c.v += c.v < top ? a * Math.max(.05, 1 - c.v / top) * dt * 1.15 : -(c.v - top) * 1.6 * dt; }
    else if (u.b) { if (c.v > .5) c.v = Math.max(0, c.v - 40 * dt); else c.v = Math.max(-11, c.v - 14 * dt); }
    else if (u.g) c.v += 30 * dt; else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (3 + Math.abs(c.v) * .3) * dt);
    if (c.boost > 0 && u.g === 0) c.v = Math.min(top, c.v + 18 * dt);
    c.v -= c.slope * 7 * dt * (u.g ? .5 : 1); c.v *= 1 - Math.abs(c.st) * (c.drift ? .12 : .16) * dt;
  }
  // turning: the thumb, and what the car does by itself
  let yaw = c.st * turnRate(Math.abs(c.v)) * (c.drift ? 1.5 : 1) * (c.rough ? .85 : 1) * (ground ? 1 : .35) * (c.v < 0 ? -1 : 1); if (c.spin > 0) yaw = 0;
  if (!auto && c.v > 5 && ground && !c.spin) {
    race.sample(c.s + c.v * .16, A_); const d = wrap(A_.h - c.h), rest = 1 - Math.min(1, Math.abs(c.st) * 1.15), against = c.st * -A_.k < -.0005; yaw *= 1 - lv.hold * .22;
    if (Math.abs(d) < 1.2) { c.h += A_.k * c.v * lv.hold * (against ? .35 : c.drift ? .5 : 1) * dt; c.h += d * lv.back * rest * dt; }
    const edge = Math.abs(c.off) - HALF - .5; if (edge > 0 && Math.abs(d) < 1.3) { const sd = Math.sign(c.off), out = Math.sin(wrap(c.h - A_.h)) * -sd; if (out > -.12) c.h += sd * lv.soft * Math.min(1, edge / 4) * (1.4 + out * 5) * dt; }
  }
  c.h = wrap(c.h - yaw * dt);
  if (c.v >= 0) c.vh += wrap(c.h - c.vh) * Math.min(1, dt * (c.drift ? 3.2 : 9)); else c.vh = c.h;
  c.x += Math.sin(c.vh) * c.v * dt; c.z += Math.cos(c.vh) * c.v * dt;
  // where that is on the road
  race.locate(c.x, c.z, c.s, L_); const ds = wrapS(L_.s - c.s); c.prog += ds; c.s = onLap(L_.s); c.off = L_.off; c.roadY = L_.y - (Math.abs(c.off) > HALF ? Math.min(.18, (Math.abs(c.off) - HALF) * .03) : 0); c.slope = L_.slope * Math.cos(wrap(c.h - L_.h));
  const wide = WALL - (c.giant > 0 ? 2 : 1);
  if (Math.abs(c.off) > wide) {                          // the fence: slide along it, and lose speed when hitting it hard
    const sd = Math.sign(c.off), over = Math.abs(c.off) - wide; c.x -= -L_.tz * sd * over; c.z -= L_.tx * sd * over; c.off = sd * wide;
    const rel = wrap(c.vh - L_.h), out = -Math.sin(rel) * sd * Math.abs(c.v) * (c.v < 0 ? -1 : 1);
    if (out > 0) {
      const way = Math.abs(rel) < Math.PI / 2 ? L_.h : L_.h + Math.PI, hard = clamp(out / 22, 0, 1); c.vh = way + wrap(c.vh - way) * .15; c.h += wrap(way - c.h) * (.25 + hard * .35); c.v *= 1 - .12 * dt - hard * .5;
      if (out > 5) { c.walls++; for (let i = 0; i < 12; i++) race.spark(c.x - L_.tz * sd * .9, c.y + rnd(.3, .9), c.z + L_.tx * sd * .9, rnd(-6, 6), rnd(1, 7), rnd(-6, 6), pick(["#ffd43b", "#ff922b", "#ffffff"]), .3, rnd(.3, .6), 0, 14); if (c.p && !c.done) { c.shake = Math.max(c.shake, hard); sfx.bump(hard); ev(c, { k: "bump", s: +hard.toFixed(2) }); if (hard > .45) VO.say("wall", { chance: .5, every: 40 }); } }
      else if (Math.abs(c.v) > 12 && Math.random() < .3) race.spark(c.x - L_.tz * sd * .9, c.y + .6, c.z + L_.tx * sd * .9, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), "#ffd43b", .22, .4, 0, 12);
    }
  }
  // up and down, and turning over in the air
  if (c.air > 0) {
    c.air += dt; c.vy -= 19 * dt; c.y += c.vy * dt; c.pitch = c.vy * .022; const high = c.y - c.roadY, rest = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 38 * Math.max(0, high)))) / 19;
    if ((c.p && !c.done ? u.d && !c.wasD : c.p ? 0 : c.id2 % 3 < 1.5) && !c.flip && !c.tricked && rest > .5) { c.flip = .001; c.tricked = true; if (c.p) sfx.flip(); } if (c.flip > 0) c.flip = Math.min(1, c.flip + dt / .52);
    if (c.y <= c.roadY) {
      c.y = c.roadY; if (c.p && !c.done && c.vy < -6) { c.shake = .4; sfx.land(); ev(c, { k: "bump", s: .4 }); } if (c.tricked) { c.nitro = Math.min(1, c.nitro + .22); c.boost = Math.max(c.boost, .7); if (c.p && !c.done) { say(c, "شقلبة! نيترو زيادة"); ev(c, { k: "boost" }); } } c.air = 0; c.vy = 0; c.flip = 0; c.tricked = false;
      for (let i = 0; i < 14; i++) race.puff(c.x, c.y + .2, c.z, rnd(-7, 7), rnd(0, 2), rnd(-7, 7), race.dust, .8, .7, 1.5);
    }
  } else { c.y = c.roadY + c.lift; c.pitch += (c.slope - c.pitch) * Math.min(1, dt * 12); }
  c.wasD = u.d;
  // dust, smoke, marks
  const z = c.mesh.size || 1, bx = -Math.sin(c.h) * 1.36 * z, bz = -Math.cos(c.h) * 1.36 * z, rx = -Math.cos(c.h) * .92 * z, rz = Math.sin(c.h) * .92 * z, A = [c.x + bx + rx, c.z + bz + rz], B = [c.x + bx - rx, c.z + bz - rz];
  if (ground && (c.drift || c.spin > 0 || (u.b && c.v > 14))) {
    if (c.ta) { race.skidMark(c.ta, A, c.roadY + .075); race.skidMark(c.tb, B, c.roadY + .075); } c.ta = A; c.tb = B;
    if (c.drift) { const col = c.driftT > 2 ? "#ff5fd0" : c.driftT > .9 ? "#5ff0ff" : "#ffd43b"; for (const q of [A, B]) { race.spark(q[0], c.y + .25, q[1], rnd(-3, 3), rnd(1, 5), rnd(-3, 3), col, .34, .35, 0, 10); if (Math.random() < .5) race.puff(q[0], c.y + .3, q[1], rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1), "#f2f0f4", 1, .8, 2.6); } }
  } else c.ta = null;
  if (c.rough && Math.abs(c.v) > 8 && Math.random() < .45) { const q = pick([A, B]); race.puff(q[0], c.y + .2, q[1], rnd(-1, 1), rnd(1, 3), rnd(-1, 1), race.dust, rnd(.7, 1.4), .8, 2); }
  if (c.boost > 0 && !c.tiny) { race.spark(c.x + bx * 1.9, c.y + .5 * z, c.z + bz * 1.9, rnd(-1, 1), rnd(0, 1), rnd(-1, 1), pick(["#5ff0ff", "#ffffff", "#ffb14a"]), .7 * z, .3, 1); }
  // laps
  if (mode() === "clock" && c.p && !c.done) tapeOf(c, dt);
  const lap = Math.floor(c.prog / T.L) + 1;
  if (lap > c.lap && !c.done) {
    const time = raceT - c.lapAt; c.lapAt = raceT; const better = !c.best || time < c.best; c.best = better ? time : c.best; c.lap = lap; see("lap", c);
    if (mode() === "clock" && c.p) newLap(c, time); if (mode() !== "last" && lap > K.opts.laps) finish(c); else if (c.p && mode() !== "last") { const last = lap === K.opts.laps; if (mode() === "race" || !c.msgBig || c.msgT <= 0) say(c, last ? "آخر لفّة!" : "اللفّة " + lap, true); last ? sfx.last() : sfx.lap(); sfx.cheer(.8); ev(c, { k: "lap", text: last ? "آخر لفّة! ادعس!" : "لفّتك " + clockOf(time) }); }
  }
  // going the wrong way, or stuck: help the player back
  if (c.p && !c.done) { const back = Math.cos(wrap(c.h - L_.h)) < -.3 && c.v > 4; c.wrong = back ? c.wrong + dt : 0; if (c.wrong > .8) say(c, "عكس الاتجاه! لفّوا", true); if (c.wrong > 3) reset(c); }
  c.stuck = u.g && Math.abs(c.v) < 2.5 && raceT > 3 ? c.stuck + dt : 0; if (c.stuck > 2) reset(c);
}
function reset(c) { const q = race.place(c.s, 0); Object.assign(c, { x: q.x, z: q.z, y: q.y, h: q.h, vh: q.h, v: 8, stuck: 0, wrong: 0, spin: 0, air: 0, vy: 0, flip: 0, shield: 2 }); see("cut", c); }
function spinOut(c, text) {
  if (c.giant > 0 || c.gone) return false; if (c.shield > 0) { c.shield = Math.min(c.shield, .4); if (c.p) { say(c, "الدرع حماك!"); sfx.shield(); } return false; }
  if (c.spin > 0) return false; c.spin = 1.15; c.v *= .35; c.drift = false; c.boost = 0; c.shake = 1; c.hits++; if (c.p) { say(c, text); sfx.slip(); ev(c, { k: "spin", text }); VO.say("bad", { chance: .4, every: 40 }); } return true;
}

// ------------------------------------------------------------------ the weapons
function useItem(c) {
  if (!c.item || c.rolling > 0 || c.spin > 0 || K.phase !== "play" || K.paused || c.done || c.gone) return;
  const it = c.item; c.item = null; ev(c, { k: "used" });
  if (it === "turbo") { c.boost = 1.9; if (c.p) { sfx.nitro(); say(c, "توربو!"); ev(c, { k: "boost" }); VO.say("turbo", { chance: .4, every: 60 }); } }
  else if (it === "shield") { c.shield = 7; if (c.p) { sfx.shield(); say(c, "درع!"); } }
  else if (it === "giant") { c.giant = 6.5; c.tiny = 0; if (c.p) { sfx.giant(); say(c, "صرت عملاق! ادعسهم"); ev(c, { k: "boost" }); } else near(c, c.name + " صار عملاق!"); }
  else if (it === "oil") { const s = c.s - 5, p = race.place(s, c.off); things.push({ kind: "oil", s: onLap(s), off: c.off, x: p.x, y: p.y, z: p.z, mesh: race.addThing("oil", p, .14), from: c, age: 0 }); if (c.p) sfx.oil(); }
  else if (it === "rocket") { const p = race.place(c.s + 3, c.off); shots.push({ s: c.s + 3, off: c.off, from: c, t: 0, mesh: race.addThing("rocket", p, .9) }); if (c.p) sfx.rocket(); for (const q of cars) if (q.p && q !== c && !q.gone && wrapS(q.s - c.s) > 0 && wrapS(q.s - c.s) < 120) { say(q, "انتبه! صاروخ وراك"); sfx.warn(); } }
  else if (it === "bolt") {
    sfx.bolt(); see("bolt"); for (const q of cars) if (q !== c && !q.gone && !q.done) { if (q.shield > 0 || q.giant > 0) { q.shield = Math.min(q.shield, .4); if (q.giant > 0) q.giant = .01; if (q.p) say(q, "نجوت من الصاعقة!"); continue; } q.tiny = q.p ? 4 : 5; q.v *= .55; q.boost = 0; q.shake = .6; if (q.p) { sfx.tiny(); say(q, "صاعقة! صغرت سيارتك"); ev(q, { k: "spin", text: "صاعقة! صغرت سيارتك" }); } } if (c.p) say(c, "صاعقة على الكل!", true);
  }
}
const near = (c, text) => { for (const q of cars) if (q.p && !q.done && !q.gone && Math.abs(wrapS(q.s - c.s)) < 70) say(q, text); };
function stepShots(dt) {
  for (const r of shots) {
    r.t += dt; const old = r.s; r.s += (LEVELS[K.opts.level].top * 1.34 + 30) * dt; let aim = null, d0 = 130;
    for (const c of cars) if (c !== r.from && !c.gone) { const d = wrapS(c.s - old); if (d > -1 && d < d0) { d0 = d; aim = c; } }
    if (aim) r.off += clamp(aim.off - r.off, -13 * dt, 13 * dt);
    const p = race.place(r.s, r.off); r.mesh.position.set(p.x, p.y + .9, p.z); r.mesh.rotation.y = p.h; r.mesh.rotation.z += dt * 9;
    race.spark(p.x, p.y + .9, p.z, rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1), pick(["#ffb14a", "#ffffff", "#ee4a12"]), 1.1, .3, .6); if (Math.random() < .6) race.puff(p.x, p.y + .9, p.z, rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1), "#d8d2d6", .7, .6, 1.8);
    for (const c of cars) if (c !== r.from && !c.gone && !r.dead && wrapS(c.s - old) > -2.5 && wrapS(c.s - r.s) < 2.5 && Math.abs(c.off - r.off) < 2 * (c.mesh.size || 1) && c.air < .25) {
      r.dead = true; boom(c.x, c.y + .8, c.z); if (spinOut(c, "صادك صاروخ!") && r.from.p) { say(r.from, "صدته!", true); ev(r.from, { k: "boost" }); VO.say("good", { chance: .4, every: 40 }); }
    }
    if (r.t > 3.2) r.dead = true; if (r.dead) race.dropThing(r.mesh);
  }
  shots = shots.filter(r => !r.dead);
}
function boom(x, y, z, k = 1) { sfx.boom(); for (let i = 0; i < 26 * k; i++) race.spark(x, y, z, rnd(-11, 11), rnd(1, 13), rnd(-11, 11), pick(["#ffd43b", "#ff922b", "#ee4a12", "#ffffff"]), rnd(.4, 1.1), rnd(.4, .9), .6, 16); for (let i = 0; i < 16 * k; i++) race.puff(x, y, z, rnd(-6, 6), rnd(1, 7), rnd(-6, 6), pick(["#55505a", "#7a747e", "#ffb14a"]), rnd(1, 2.2), rnd(.6, 1.2), 1.6, 3); }
function stepThings(dt) {
  for (const o of things) {
    if (o.kind === "box") { o.mesh.rotation.y += dt * 1.6; o.mesh.rotation.x = .4; o.mesh.position.y = o.y + 1.5 + Math.sin(gt * 2.5 + o.off) * .18; } else if (o.kind === "can") o.mesh.rotation.y += dt * 3;
    if (o.back > 0) { o.back -= dt; o.mesh.visible = o.back <= 0; continue; } if (o.kind === "oil") o.age += dt;
    for (const c of cars) {
      if (c.gone) continue; const d = wrapS(c.s - o.s), w = Math.abs(c.off - o.off), z = c.giant > 0 ? 1.2 : 0; if (d < -9 || d > 9) continue;
      if (o.kind === "box" && Math.abs(d) < 2.2 && w < 1.95 + z && c.air < .4) { o.back = 5; o.mesh.visible = false; for (let i = 0; i < 16; i++) race.spark(o.x, o.y + 1.4, o.z, rnd(-6, 6), rnd(0, 8), rnd(-6, 6), pick(["#ff4fa3", "#ffc23d", "#ffffff"]), .5, .6, 0, 12); if (!c.item && !(c.rolling > 0)) { c.rolling = .9; if (c.p) sfx.box(); } break; }
      if (o.kind === "can" && Math.abs(d) < 1.8 && w < 1.9 + z && c.air < .4) { o.back = 8; o.mesh.visible = false; c.nitro = Math.min(1, c.nitro + .09); if (c.p && !c.done) sfx.can(); break; }
      if (o.kind === "pad" && Math.abs(d) < 3.6 && w < 2.9 && c.air <= 0 && c.boost < .5) { c.boost = 1.1; c.v = Math.max(c.v, LEVELS[K.opts.level].top * .95); if (c.p && !c.done) { sfx.nitro(); ev(c, { k: "boost" }); } }
      if (o.kind === "oil" && Math.abs(d) < 2.2 && w < 2.2 && c.air <= 0 && (c !== o.from || o.age > 1)) { o.gone = true; if (spinOut(c, "زيت! انزلقت") && o.from.p && o.from !== c) say(o.from, c.name + " زلق بزيتك!"); break; }
    }
    if (o.kind === "oil" && o.age > 40) o.gone = true; if (o.gone) race.dropThing(o.mesh);
  }
  things = things.filter(o => !o.gone);
  for (const c of cars) {
    if (c.gone) continue; let lift = 0; for (const o of things) if (o.kind === "ramp") { const d = wrapS(c.s - o.s); if (d > 0 && d < 7 && Math.abs(c.off - o.off) < 3.1) lift = d / 7 * 1.7; }
    if (c.lift > .6 && lift === 0 && c.air <= 0 && c.v > 14) { c.y = c.roadY + c.lift; c.vy = 3.8 + c.v * .165; c.air = .01; if (c.p && !c.done) { sfx.jump(); say(c, c.p.kb ? "طيران! اضغط التفحيط للشقلبة" : "طيران! اضغط الأحمر للشقلبة"); ev(c, { k: "air" }); c.nitro = Math.min(1, c.nitro + .1); } }
    c.lift = lift; if (lift > 0) c.pitch = .24;
    if (c.rolling > 0) {
      c.rolling -= dt; if (c.rolling <= 0) {
        const n = live().length, f = n < 2 ? 0 : (c.place - 1) / (n - 1), bag = n < 2 ? ["turbo", "turbo", "shield"] : f < .2 ? ["oil", "oil", "shield", "shield", "turbo"] : f < .7 ? ["rocket", "rocket", "oil", "turbo", "shield", "giant"] : ["rocket", "rocket", "turbo", "giant", "giant", "bolt"];
        c.item = pick(bag); c.think = rnd(1, 5); ev(c, { k: "item", item: c.item });
      }
    }
  }
}
function crashes() {                                     // cars are round when they touch
  if (mode() === "clock") return;
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j]; if (a.gone || b.gone) continue; const R = 1.25 * ((a.mesh.size || 1) + (b.mesh.size || 1)), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > R || d < .01 || Math.abs(a.y - b.y) > 1.6) continue;
    if ((a.giant > 0) !== (b.giant > 0)) { const [big, small] = a.giant > 0 ? [a, b] : [b, a]; if (spinOut(small, "دعسك العملاق!") && big.p) { say(big, "دعسته!", true); sfx.bump(1); } }
    const nx = dx / d, nz = dz / d, o = (R - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
    const rel = (Math.sin(a.vh) * a.v - Math.sin(b.vh) * b.v) * nx + (Math.cos(a.vh) * a.v - Math.cos(b.vh) * b.v) * nz;
    if (rel <= 0) continue; const fa = Math.sin(a.vh) * nx + Math.cos(a.vh) * nz, fb = Math.sin(b.vh) * nx + Math.cos(b.vh) * nz; a.v -= rel * fa * .55; b.v += rel * fb * .55; a.vh += (Math.cos(a.vh) * nx - Math.sin(a.vh) * nz) * -.05; b.vh += (Math.cos(b.vh) * nx - Math.sin(b.vh) * nz) * .05;
    if (a.shield > 0 && b.shield <= 0) spinOut(b, "صدمك الدرع!"); else if (b.shield > 0 && a.shield <= 0) spinOut(a, "صدمك الدرع!");
    if (rel > 4) { for (let q = 0; q < 6; q++) race.spark((a.x + b.x) / 2, a.y + .7, (a.z + b.z) / 2, rnd(-5, 5), rnd(1, 5), rnd(-5, 5), "#ffe08a", .3, .4, 0, 12); for (const c of [a, b]) if (c.p && !c.done && gt - (c.bumpAt || 0) > .3) { c.bumpAt = gt; const s = clamp(rel / 20, .15, 1); c.shake = Math.max(c.shake, s * .7); sfx.bump(s); ev(c, { k: "bump", s: +s.toFixed(2) }); } }
  }
}
function ranks(dt) {
  const far = 1e9, val = mode() === "clock" ? c => c.best || far - c.prog : mode() === "last" ? c => c.gone ? far - c.out : -c.prog : c => c.done || far - c.prog; cars.slice().sort((a, b) => val(a) - val(b)).forEach((c, i) => { c.place = i + 1; });
  for (const c of cars) {
    if (c.gone) continue; if (c.place !== c.lastPlace) { if (c.p && !c.done && raceT > 5 && mode() !== "clock" && gt - (c.rankAt || 0) > 1.2) { c.rankAt = gt; if (c.place < c.lastPlace) { sfx.pass(); say(c, c.place === 1 ? "أنت الأول!" : "تجاوزت!", c.place === 1); if (c.place === 1) VO.say("good", { chance: .35, every: 50 }); } } c.lastPlace = c.place; }
    let dr = 0; if (mode() !== "clock") for (const q of cars) if (q !== c && !q.gone) { const d = wrapS(q.s - c.s); if (d > 3 && d < 17 && Math.abs(q.off - c.off) < 1.7 && c.v > 24) dr = 1; } c.draft += (dr - c.draft) * Math.min(1, dt * 2); if (c.draft > .6 && !c.done) c.nitro = Math.min(1, c.nitro + dt * .06);
  }
}

// ------------------------------------------------------------------ the last one goes out
function stepKnock() {
  if (mode() !== "last") return; const l = live(); if (l.length < 2) return; const left = knock - raceT, back = l.reduce((a, b) => a.prog < b.prog ? a : b); for (const c of cars) c.danger = c === back && left < 11 ? left : 0;
  const s = Math.ceil(left); if (s !== knockSec) { knockSec = s; if (s > 0 && s <= 5) { sfx.warn(); if (back.p) ev(back, { k: "last", n: s }); } } if (left > 0) return;
  knock = raceT + OUT_EVERY; back.out = raceT; back.danger = 0; back.gone = true; back.place = l.length; boom(back.x, back.y + 1, back.z, 1.6); sfx.out(); see("out", back);
  for (const c of humans()) if (c === back) { say(c, "طلعت! المركز " + c.place, true); c.msgT = 4; ev(c, { k: "done", text: "طلعت من السباق — المركز " + c.place }); VO.say("bad", { chance: .7, every: 30 }); } else if (!c.gone) say(c, back.name + " طلع! باقي " + (l.length - 1), true);
}

// ------------------------------------------------------------------ against the clock: the best lap so far drives along as a see-through car
const TAPE = 12, ghostKey = () => "carGhost" + built + K.opts.level;
function tapeOf(c, dt) { c.tapeT += dt; if (c.tapeT < c.tape.length / TAPE) return; race.sample(c.s, A_); c.tape.push([Math.round((c.prog - (c.lap - 1) * T.L) * 10), Math.round(c.off * 20), Math.round((c.y - A_.y) * 20), Math.round(wrap(c.h - A_.h) * 100)]); }
function newLap(c, time) {
  const old = ghost && ghost.t, good = !old || time < old; if (good) { ghost = Object.assign(ghost || {}, { t: time, tape: c.tape, name: c.name }); record = true; if (K.opts.track !== "new") try { localStorage.setItem(ghostKey(), JSON.stringify({ t: +time.toFixed(3), tape: c.tape, name: c.name })); } catch (_) {} }
  c.tape = []; c.tapeT = 0; say(c, old ? (good ? "رقم جديد! أسرع بـ " : "أبطأ بـ ") + Math.abs(time - old).toFixed(1) : "لفّتك " + clockOf(time), true); if (good && old) sfx.win();
}
function ghostAt(t) {                                    // where the see-through car is, t seconds into the lap
  if (!ghost || !ghost.tape || !T) return null; const f = clamp(t * TAPE, 0, ghost.tape.length - 1), i = Math.min(ghost.tape.length - 2, Math.floor(f)), k = f - i, a = ghost.tape[i], b = ghost.tape[i + 1]; if (!a || !b) return null; const p = race.place(lerp(a[0], b[0], k) / 10, lerp(a[1], b[1], k) / 20); p.y += lerp(a[2], b[2], k) / 20; p.h += lerp(a[3], b[3], k) / 100; return p;
}
function behindGhost(c) { if (!ghost || !ghost.tape) return null; const at = (c.prog - (c.lap - 1) * T.L) * 10, tp = ghost.tape; let i = c.gi || 0; if (i >= tp.length || tp[i][0] > at) i = 0; while (i < tp.length - 1 && tp[i][0] < at) i++; c.gi = i; return raceT - c.lapAt - i / TAPE; }

// ------------------------------------------------------------------ a race
function startRace() {
  if (!race) { $("setupMsg").textContent = "لحظة، السباق يتحمّل..."; return; }
  clearCars(); see("menu"); if (T && T.used) planned = ""; preview(); T.used = true; planned = ""; furnish(); race.lamps(0);
  const o = K.opts, team = K.ordered(), n = o.mode === "clock" ? 0 : o.mode === "last" ? 6 - team.length : team.length > 1 ? o.duo : o.rivals, bots = RIVALS.slice(0, n), sk = LEVELS[o.level].skill, looks = [0, 1, 2, 3, 4, 5].filter(k => !team.some(p => p.look === k));
  bots.forEach(([nm, col, ride], i) => { const c = makeCar(null, i + 2, col, nm, i, ride, looks[i % looks.length]); c.skill = sk * (1.03 - i * .022); cars.push(c); });
  team.forEach((p, i) => { p.in = { s: 0, g: 0, b: 0, n: 0, d: 0 }; p.car = makeCar(p, i, p.color, p.name, bots.length + i, p.ride, p.look); cars.push(p.car); });
  ghost = null; record = false; if (o.mode === "clock") { if (o.track !== "new") try { ghost = JSON.parse(localStorage.getItem(ghostKey())); } catch (_) {} ghost = ghost || {}; ghost.old = ghost.t; ghost.mesh = race.makeCar("#bfefff", "", "", team[0].ride, 0, true); }
  raceT = 0; firstDone = 0; shots = []; knock = 30; knockSec = 0; wonT = 0; introT = 0; cd = 8.2; lastSec = -1; K.phase = "countdown"; VO.stop(); K.overlay(null); K.big(PLACES[where], (o.track === "new" ? "طريق جديد · " : "") + MODES[o.mode]); K.clearMsg(3600); see("open"); K.refresh();
}
function skipIntro() { if (K.phase !== "countdown") return false; if (cd > 3.7 && introT > .6) { cd = 3.7; $("msg").innerHTML = ""; } return true; }
const clockOf = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
function finish(c) {
  c.done = raceT; if (!c.p) return; ranks(0); if (!firstDone) firstDone = raceT; const t = mode() === "clock" ? "خلصت! أسرع لفّة " + clockOf(c.best) : c.place === 1 ? "الأول!" : "المركز " + c.place; say(c, t, true); c.msgT = 4; c.yay = mode() === "clock" || c.place <= 3; sfx.win(); sfx.cheer(1.4); ev(c, { k: "done", text: "خلص سباقك — " + t });
  for (let i = 0; i < 90; i++) race.puff(c.x + rnd(-6, 6), c.y + rnd(3, 9), c.z + rnd(-6, 6), rnd(-4, 4), rnd(0, 6), rnd(-4, 4), pick(["#ff4fa3", "#ffc23d", "#35c8ff", "#8dff9f", "#ffffff"]), .4, rnd(1, 2.2), 0, 6);
}
function podium() {                                      // the first three on the steps, before the list
  ranks(0); const l = cars.slice().sort((a, b) => a.place - b.place); wonT = 6.2; K.phase = "won"; engines(true); $("msg").innerHTML = ""; K.overlay(null); race.clearDust(); see("won", mode() === "clock" ? l.slice(0, 1) : l.slice(0, 3)); sfx.win(); sfx.cheer(2); K.refresh(); const hum = humans().sort((a, b) => a.place - b.place), w = l[0];
  K.big(mode() === "clock" ? (record ? "رقم قياسي!" : "خلص الوقت") : w.p ? (mode() === "last" ? "آخر من بقى: " : "المركز الأول: ") + w.name : "المركز " + hum[0].place, mode() === "clock" ? "أسرع لفّة " + (w.best ? clockOf(w.best) : "—") : w.p ? "" : w.name + " سبقك هالمرة", w.p ? w.color : "");
  if (hum.length > 1) VO.finish({ players: 2, still: () => K.phase === "won" || K.phase === "over" }); else if (w.p) VO.say("good", { must: true }); else VO.finish({ players: 1, still: () => K.phase === "won" || K.phase === "over" });
}
function results() {
  const l = cars.slice().sort((a, b) => a.place - b.place), hum = humans().sort((a, b) => a.place - b.place), w = hum[0], m = mode(); let rec = null; $("msg").innerHTML = "";
  if (m !== "last" && K.opts.track !== "new") { const key = "carBest" + built + K.opts.level; for (const c of hum) { const old = +(localStorage.getItem(key) || 0); if (c.best && (!old || c.best < old)) { localStorage.setItem(key, c.best.toFixed(2)); if (old) rec = c; } } }
  const time = c => m === "last" ? (c.gone ? "طلع عند " + clockOf(c.out) : "صمد للنهاية") : m === "clock" ? (c.best ? clockOf(c.best) : "—") : c.done ? clockOf(c.done) : c.p ? "ما كمّل" : clockOf(raceT + (T.L * K.opts.laps - c.prog) / Math.max(12, c.prog / raceT));
  K.results(hum.length > 1 ? "الفايز: " + w.name : m === "clock" ? "أسرع لفّة " + (w.best ? clockOf(w.best) : "—") : w.place === 1 ? "أنت الأول!" : "المركز " + w.place, w.color, l.map(c => ({ color: c.color, name: c.name + (c.p ? "" : " (كمبيوتر)"), note: (c.best && m !== "clock" ? "أسرع لفّة " + clockOf(c.best) : m === "clock" && ghost && ghost.old ? "الرقم السابق " + clockOf(ghost.old) : "") + (rec === c || (m === "clock" && record && ghost.old && c === l[0]) ? " · رقم قياسي جديد!" : ""), score: time(c) })), hum.length > 1 || (m === "clock" ? record : w.place === 1 || rec) ? [w.p] : [], hum.length > 1 ? "" : m === "clock" || w.place > 1 ? "rec" : "solo");
}
function step(dt) {                                      // one tick of the race
  gt += dt; if (K.phase !== "play") return; raceT += dt;
  for (const c of cars) if (!c.gone) drive(c, dt); else c.msgT -= dt; crashes(); stepThings(dt); stepShots(dt); ranks(dt); stepKnock();
  const hum = humans(); if (!hum.length) return;
  if (mode() === "last") { const alive = live(); if (alive.length < 2 ? (firstDone = firstDone || raceT, raceT - firstDone > 1.6) : hum.every(c => c.gone) && raceT - Math.max(...hum.map(c => c.out)) > 3.4) podium(); }
  else if (hum.every(c => c.done) ? raceT - Math.max(...hum.map(c => c.done)) > 3.6 : firstDone && raceT - firstDone > 35) podium();
}
function play(real) {                                    // called for every picture
  if (K.phase === "countdown") {
    introT += real; cd -= real; const n = Math.ceil(cd); for (const p of K.ordered()) { const g = inputOf(p).g; if (g && !p.wasG) p.gasAt = cd; p.wasG = g; }
    if (n !== lastSec && cd < 3) { lastSec = n; if (n > 0) { K.big(String(n), n === 3 ? "امسكوا الجوال بالعرض" : n === 2 ? "ادفعوا المقبض عند 1" : "الحين ادفعوا!"); sfx.tick(); race.lamps([0, 5, 3, 2][n]); if (n === 3) VO.say("start", { must: true }); } }
    if (cd <= 0) {
      K.phase = "play"; lastSec = -1; K.big("انطلقوا!"); K.clearMsg(800); sfx.go(); sfx.cheer(1); race.lamps(9); K.overlay(null); K.refresh();
      for (const c of humans()) if (inputOf(c.p).g) { const sharp = c.p.gasAt < 1.15; c.boost = sharp ? 1.2 : .5; say(c, sharp ? "انطلاقة صاروخية!" : "انطلاقة حلوة"); if (sharp) { sfx.nitro(); ev(c, { k: "boost" }); } }
    }
  }
  if (K.phase === "won" && (wonT -= real) <= 0) results();
}
