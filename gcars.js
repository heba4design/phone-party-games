// «نيترو»: a car race for one or two phones, with computer drivers. The phone is the steering wheel (pkcars.js), the players' own characters sit in the cars.
// The world, the cars and what lies on the road are in cars3d.js (metres, y up; forward is (sin h, cos h) in x/z); the rules, the drivers, the cameras and the display are here.
import { game, TAU } from "./pickkit.js?v=1798834051";
import { createRace, HALF, WALL } from "./cars3d.js?v=1798834051";
import { CarArt } from "./carart.js?v=1798834051";

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// top: full speed in m/s. skill: how close the rivals get to it. The next three help the hands: hold = how much of a bend the car takes by itself, back = how fast it lines up with the road when nobody steers, soft = how early it turns away from the fence
const LEVELS = { easy: { top: 38, skill: .86, hold: .66, back: 1.7, soft: 1 }, mid: { top: 46, skill: .94, hold: .5, back: 1.1, soft: .8 }, hard: { top: 54, skill: .97, hold: .34, back: .6, soft: .5 } };
const MODES = { race: "سباق", last: "آخر واحد يطلع", clock: "ضد الساعة" }, PLACES = { desert: "صحراء الغروب", city: "مدينة الليل", snow: "جبل الثلج", island: "جزيرة النخيل", candy: "طريق الحلويات" };
const RIVALS = [["أبو سريع", "#ffd43b", 0], ["الصاروخ", "#51cf66", 3], ["نمّور", "#ff8a1f", 1], ["عاصفة", "#a86bff", 2], ["القرش", "#eef1f8", 0], ["البرق", "#20c9b0", 2], ["الطيارة", "#ff6b6b", 3]];
const ITEMS = { rocket: "صاروخ", oil: "زيت", shield: "درع", turbo: "توربو", bolt: "صاعقة", giant: "عملاق" }, KINDS = Object.keys(ITEMS), OUT_EVERY = 20, IDLE = { s: 0, g: 0, b: 0, n: 0, d: 0 };
const PODIUM = [0, 0, 24], LOT = [[[-2, 23, .5]], [[-2.65, 19.6, .5], [.35, 13.6, -.4]]], BACK = [[-5.2, 13, .75], [4.9, 12, -.55]];      // where the winners stand · the cars of the menu for one and for two people [x, z, turn] · the winners' cars
const clockOf = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); }, metres = n => arNum(n, "متر", "مترين", "أمتار", "متر");

// ------------------------------------------------------------------ sounds
const jingle = (l, gap, type = "triangle", v = .13, d = .2) => Snd.run(l, gap, type, v, d, .25), tone = (f, f1, d, type, v) => Snd.tone(f, f1, d, type, v);
const N = {
  bump: s => s > .7 ? sfx.crash(.7) : sfx.bump(clamp(.45 + s * .5, .4, 1)), land: () => sfx.thud(.8), nitro: () => { sfx.whoosh(1.1); sfx.fire(.5); }, box: () => jingle([784, 988, 1319, 1568], .06, "triangle", .11, .12), can: () => tone(900, 1700, .14, "triangle", .1),
  rocket: () => { Snd.noise(.6, 3000, 500, .22, "bandpass"); tone(900, 200, .5, "sawtooth", .06); sfx.whoosh(.9); }, boom: () => sfx.boom(.9), oil: () => sfx.splat(.7), shield: () => { jingle([523, 784, 1047], .07, "sine", .12); sfx.magic(.5); }, slip: () => tone(900, 250, .6, "sawtooth", .07),
  giant: () => { tone(90, 260, .7, "sawtooth", .12); tone(45, 130, .7, "sine", .3); }, tiny: () => tone(1500, 300, .6, "triangle", .14), bolt: () => { sfx.zap(); sfx.boom(.7); }, lap: () => { jingle([659, 784, 1047], .1); sfx.bell(.6); }, last: () => jingle([784, 784, 1047, 1319], .11, "square", .07), win: () => { sfx.tada(); sfx.clap(.8); },
  jump: () => sfx.boing(.6), flip: () => jingle([880, 1175, 1568], .06, "triangle", .13), pass: () => tone(600, 1100, .15, "triangle", .1), warn: () => tone(740, 740, .09, "square", .06), out: () => { sfx.down(.8); sfx.aww(.6); }, cheer: v => sfx.cheer(clamp(.45 + (v || 1) * .3, .4, 1)), horn: i => { const f = i ? 370 : 440; tone(f, f, .28, "square", .07); tone(f * 1.26, f * 1.26, .28, "square", .06); },
};

const u = n => "calc(var(--u) * " + n + ")"; document.head.insertAdjacentHTML("beforeend", `<style id="carcss">
#nit{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden;color:#fff;font:400 ${u(2)}/1.12 var(--display);direction:rtl}#nit .v{position:absolute;inset:0;overflow:hidden}#nit .v.r{left:50%}#nit .v.l{right:50%}#nit .v.r::after{content:"";position:absolute;top:0;bottom:0;left:0;width:${u(.35)};background:var(--ink)}
#nit .bx{background:var(--ink);border-radius:${u(1.4)};box-shadow:0 ${u(.4)} 0 rgba(0,0,0,.4)}#nit .wind,#nit .red{position:absolute;inset:0;width:100%;height:100%}#nit .red{opacity:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(255,30,40,.8))}
#nit .dash{position:absolute;left:${u(1.6)};bottom:${u(1.8)};display:flex;align-items:stretch;gap:${u(.9)};direction:ltr}#nit .v.r .dash{left:auto;right:${u(1.6)};flex-direction:row-reverse}#nit .spd{width:${u(12.5)};padding:${u(1)} ${u(1.2)} ${u(1.2)};text-align:center;display:flex;flex-direction:column;justify-content:center}#nit .spd b{font-weight:400;font-size:${u(4.8)};line-height:1}#nit .spd span{font-size:${u(1.5)};color:#ffe1bf}
#nit .bar{height:${u(1)};border-radius:99px;background:rgba(255,255,255,.17);overflow:hidden;margin-top:${u(.6)};direction:ltr}#nit .bar i{display:block;height:100%;transform-origin:0 50%;background:#35c8ff}#nit .wpn{width:${u(9.5)};padding:${u(.8)};text-align:center;opacity:.75}#nit .wpn.has{opacity:1;background:#fff4e4;color:#2b1206}#nit .wpn canvas{display:block;width:${u(5.6)};height:${u(5.6)};margin:0 auto}#nit .wpn b{display:block;font-weight:400;font-size:${u(1.8)};height:${u(2.1)}}#nit .wpn .bar{visibility:hidden;margin-top:${u(.2)};height:${u(.8)}}#nit.m-clock .wpn{display:none}
#nit .say{position:absolute;left:50%;top:${u(10.4)};transform:translateX(-50%);white-space:nowrap;background:var(--ink);border-radius:99px;padding:${u(.9)} ${u(2.2)} ${u(.6)};font-size:${u(2.3)};opacity:0;transition:opacity .16s}#nit .say.on{opacity:1}#nit .say.big{color:#ffc93d;font-size:${u(2.8)}}#nit .say.bad{background:#d42a2a}#nit .say.ok{color:#8dffcf}#nit.two .say{top:${u(1.8)};left:61%;font-size:${u(1.9)}}#nit.two .v.r .say{left:39%}
#nit .turn{position:absolute;top:${u(15.8)};left:50%;transform:translateX(-50%);display:flex;gap:${u(.3)};direction:ltr;opacity:0;filter:drop-shadow(0 0 ${u(.22)} #2b1206) drop-shadow(0 0 ${u(.22)} #2b1206)}#nit.two .turn{top:${u(9.6)}}#nit .turn.on{opacity:1}#nit .turn.lf{transform:translateX(-50%) scaleX(-1)}#nit .turn i{width:${u(2.1)};height:${u(2.8)};background:#ffc93d;clip-path:polygon(0 0,45% 0,100% 50%,45% 100%,0 100%,55% 50%);animation:ntu .6s infinite}#nit .turn i:nth-child(2){animation-delay:.12s}#nit .turn i:nth-child(3){animation-delay:.24s}#nit .turn.hot i{background:#ff4d5e}@keyframes ntu{0%,100%{opacity:.35}45%{opacity:1}}
#nit .me{position:absolute;top:${u(1.5)};right:${u(1.6)};display:flex;align-items:center;gap:${u(1)};padding:${u(.7)} ${u(1.4)} ${u(.6)}}#nit .v.l .me{right:auto;left:${u(1.6)};top:${u(6.6)}}#nit .me .f{width:${u(5)};height:${u(5)}}#nit .me b,#nit .me span,#nit .me i{display:block;font-style:normal;font-weight:400}#nit .me b{font-size:${u(1.6)};color:var(--pc)}#nit .me i{font-size:${u(3.4)};line-height:1.05;color:#ffc93d}#nit .me i small{font-size:${u(1.6)};color:#fff}#nit .me span{font-size:${u(1.5)}}#nit .hi{color:#8dffcf}#nit .lo{color:#ffb8a8}
#nit .map{position:absolute;right:${u(1.6)};bottom:${u(1.6)};width:${u(17)};height:${u(15)}}#nit.two .map{right:auto;left:50%;margin-left:${u(-8.5)}}
body.nitro #board{gap:${u(.45)}}body.nitro #board .pc{box-sizing:border-box;width:${u(15.5)};min-width:0;padding:${u(.3)} ${u(.8)}}body.nitro #board .pc .f{width:${u(3.1)};height:${u(3.1)}}body.nitro #board .pc .nm{font-size:${u(1.35)}}body.nitro #board .pc .tx{display:none}body.nitro #board .pc .sc{font-size:${u(2)}}
#lobby .opt button{padding-inline:${u(.45)}}
</style>`);

export default async function () {
  let K = null, race = null, T = null, cars = [], things = [], shots = [], gt = 0, clock = 0, raceT = 0, introT = 0, countT = 0, acc = 0, firstDone = 0, built = "", where = "island", planned = "", knock = 0, knockSec = 0, ghost = null, record = false, on = false, ended = false, pilot = false, cam = "menu", joy = 0, seen = [], huds = [], hudAt = 0, mini = null, slowT = 0, eased = 0;
  const lot = [], CAM = new Map(), NIT = document.createElement("div"); NIT.id = "nit"; document.body.appendChild(NIT);
  const X = await game({
    game: "cars", title: "نيترو", people: "1–2 لاعبين", min: 1, max: 2, bots: true, air: ["crowd", .3], podium: PODIUM,
    steps: [["tilt", "لفّوا الجوال", "مثل الدركسون: يمين ويسار"], ["hold", "ادعسوا البنزين", "والأحمر فرامل وتفحيط"], ["tap", "نيترو وأسلحة", "لمّوا الصناديق من الطريق"]],
    defaults: { mode: "race", level: "easy", track: "any", laps: 3, rivals: 5, duo: 0 },
    opts: [
      { k: "mode", label: "اللعبة", items: Object.entries(MODES) },
      { k: "track", label: "الحلبة", items: [["any", "مفاجأة"], ["desert", "صحراء"], ["city", "مدينة"], ["snow", "ثلج"], ["island", "جزيرة"], ["candy", "حلويات"], ["new", "جديدة"]] },
      { k: "level", label: "الصعوبة", items: [["easy", "سهلة"], ["mid", "متوسطة"], ["hard", "صعبة"]] },
      { k: "laps", label: "اللفّات", show: K => K.opts.mode !== "last", items: [[2, "لفّتين"], [3, "3 لفّات"], [5, "5 لفّات"]] },
      { k: "rivals", label: "منافسين", show: K => K.opts.mode === "race" && K.players.size < 2, items: [[0, "بدون"], [3, "3 سيارات"], [5, "5 سيارات"]] },
      { k: "duo", label: "السباق", show: K => K.opts.mode === "race" && K.players.size > 1, items: [[0, "بينكم بس"], [4, "معكم 4 سيارات"]] },
    ],
    make: p => { p.in = IDLE; p.car = null; p.ride = p.bot ? pick([0, 1, 2, 3]) : p.slot ? 2 : 0; p.chose = 0; p.gasAt = -9; }, keep: o => o.k === "st" ? "st" : undefined,
    spot: (p, i) => { if (!race || K.phase !== "setup") return null; park(); const q = lot[i]; if (!q) return null; const z = q.m.sit; return { at: [q.s.x + Math.sin(q.s.h) * z.z, z.y, q.s.z + Math.cos(q.s.h) * z.z], turn: q.s.h, size: z.size, act: (b, t) => { q.s.yay = p.ready && !p.bot; ride(q.s, b, t); } }; },
    message, menu, play, clean, pause: x => { if (x) engines(true); }, joined: () => { if (race && K.phase === "setup") K.optsDom(); }, left: () => { if (race && K.phase === "setup") { park(); K.optsDom(); } }, optChanged: k => { if (race && K.phase === "setup" && k === "track") { preview(); race.lamps(9); } },
  }), { S, THREE, Acts } = X, V3 = THREE.Vector3; K = X.K; race = createRace(THREE, S);
  const mode = () => K.opts.mode, humans = () => cars.filter(c => c.p), live = () => cars.filter(c => !c.gone), names = () => Object.keys(PLACES), rivals = RIVALS.map(r => [...r, Mochi.guest(), null]);      // a rival keeps the look and the figure for as long as the page is open
  const VIEW = { cut(c) { CAM.delete(c); }, lap() { joy = 2.6; }, bolt() { K.flash("#ffffeb", .75, 380); }, out() { joy = 2; } }, see = (k, ...a) => { if (VIEW[k]) VIEW[k](...a); };
  function message(p, m) {
    if (m.t === "aim") { const g = m.g ? 1 : 0; if (g && !p.in.g) p.gasAt = clock; p.in = { s: clamp(+m.s || 0, -1, 1), g, b: m.b ? 1 : 0, n: m.n ? 1 : 0, d: m.d ? 1 : 0 }; return; } if (m.t !== "act") return;
    if (m.k === "item") { if (p.car) useItem(p.car); } else if (m.k === "horn") N.horn(p.slot);
    else if (m.k === "ride") { p.ride = clamp(m.n | 0, 0, 3); if (m.ok) p.chose = 1; if (!race) return; const c = p.car; if (K.phase === "setup") X.cast.place(); else if (K.phase === "intro" && c && c.ride !== p.ride) { leave(c); race.dropCar(c.mesh); c.ride = p.ride; c.mesh = race.makeCar(c.color, c.name, c.no, c.ride); seat(c); } }
  }
  // what the phone shows of its car
  function state(c, now) { const o = { pl: c.place, of: cars.length, lap: clamp(c.lap, 1, K.opts.laps), laps: mode() === "last" ? 0 : K.opts.laps, ni: Math.round(c.nitro * 20), it: c.item || "", ro: c.rolling > 0 ? 1 : 0, air: c.air > .1 ? 1 : 0, out: c.gone ? 1 : 0, done: c.done ? 1 : 0 }, key = JSON.stringify(o); if (!now && (key === c.stKey || clock - c.stAt < .16)) return; c.stKey = key; c.stAt = clock; K.tell(c.p, Object.assign({ t: "b", k: "st" }, o)); }

  // ------------------------------------------------------------------ the engines: one quiet motor and one tyre squeal per view
  const motors = []; let hiss = null;
  function engines(off) {
    const ac = Snd.ac; if (!ac || ac.state !== "running") return; const t = ac.currentTime;
    seen.forEach((c, i) => {
      let m = motors[i]; if (!m) {
        if (off) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1; }
        const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), v = ac.createGain(), n = ac.createBufferSource(), nf = ac.createBiquadFilter(), nv = ac.createGain(), low = ac.createGain(); o.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; v.gain.value = nv.gain.value = 0; n.buffer = hiss; n.loop = true; nf.type = "bandpass"; nf.frequency.value = 1500; nf.Q.value = 5; low.gain.value = .2; o.connect(f); o2.connect(f); f.connect(v).connect(low); n.connect(nf).connect(nv).connect(low); low.connect(ac.destination); o.start(); o2.start(); n.start(); m = motors[i] = { o, o2, f, v, nv };
      }
      const run = !off && !Snd.muted && !c.gone && !K.paused && ["countdown", "play"].includes(K.phase), s = Math.abs(c.v), gear = Math.min(4, Math.floor(s / 11)), r = (s - gear * 11) / 11, hz = (52 + r * 46 + gear * 13 + (c.boost > 0 ? 25 : 0)) * (c.tiny > 0 ? 1.7 : c.giant > 0 ? .65 : 1), revs = K.phase === "countdown" && c.p && c.p.in.g ? 45 : 0;
      m.o.frequency.setTargetAtTime(hz + revs, t, .05); m.o2.frequency.setTargetAtTime((hz + revs) / 2, t, .05); m.f.frequency.setTargetAtTime(260 + s * 14 + revs * 3, t, .05); m.v.gain.setTargetAtTime(run ? .045 + (c.gas ? .02 : 0) : 0, t, .06); m.nv.gain.setTargetAtTime(run && c.drift && c.air <= 0 ? .09 : 0, t, .05);
    });
    for (let i = seen.length; i < motors.length; i++) for (const g of [motors[i].v.gain, motors[i].nv.gain]) g.setTargetAtTime(0, t, .05);
  }

  // ------------------------------------------------------------------ the drivers: everybody's own character, guests in the cars of the computer
  function grip(b, m, st) { const { y, z, size } = m.sit, [hy, hz] = m.hub; for (const s of [1, -1]) { const a = (s > 0 ? .35 : Math.PI - .35) + st * .95, v = Math.sin(a) * .25; b.put(s > 0 ? "aL" : "aR", Math.cos(a) * .25 / size, (hy + v * .9 - y) / size, (hz + v * .43 - .04 - z) / size); } }      // the hands turn with the steering wheel
  // c: the car's state: st (-1 left … 1 right), spin, yay, air, turn (where the head looks)
  function ride(c, b, t) {
    const q = b.q, m = c.mesh; b.reset(); q[1] = .3; b.set("fL", .1, .1, .3).set("fR", -.1, .1, .3);
    if (c.spin > 0) { const a = t * 12; q[5] = Math.sin(a) * .14; q[6] = Math.cos(a) * .24; q[8] = Math.sin(a) * .34; grip(b, m, Math.sin(a) * .8); return; }
    if (c.yay) { const j = Math.abs(Math.sin(t * 7)); q[1] = .3 + j * .05; b.set("aL", .34 + Math.sin(t * 14) * .05, 1.02 + j * .12, .05).set("aR", -.34 + Math.sin(t * 14 + 1) * .05, 1.02 + j * .12, .05); q[6] = -.12; q[7] = c.turn || 0; q[8] = Math.sin(t * 7) * .1; return; }
    const a = clamp((m.acc || 0) * .006, -.16, .16); if (c.air > .12) q[1] = .36; q[3] = -a; q[5] = c.st * .22; q[6] = -a * .6; q[7] = clamp((c.turn || 0) - c.st * .45, -1.1, 1.1); q[8] = c.st * .14 + Math.sin(t * 1.3) * .03; grip(b, m, c.st);
  }
  function seat(c) {
    const f = c.who.fig || c.fig, m = c.mesh; if (!f || f.root.parent === m.body) return f; m.body.add(f.root); f.root.position.set(0, m.sit.y, m.sit.z); f.root.rotation.set(0, 0, 0); f.root.scale.setScalar(m.sit.size); f.root.visible = true; f.size = m.sit.size; f.rate = .05; f.handQ.L = f.handQ.R = null; f.act = (b, t) => ride(c, b, t); c.face = ""; if (f.name) f.name.visible = false; return f;
  }
  function leave(c) { const f = c.who.fig || c.fig; if (f && f.root.parent === c.mesh.body) { S.scene.add(f.root); f.root.position.set(0, 0, 0); f.root.rotation.set(0, 0, 0); f.root.scale.setScalar(1); f.size = 1; f.rate = .07; f.act = Acts.idle; f.base("happy"); } if (c.fig) { c.fig.root.visible = false; c.fig = null; } }
  function mood(c, f) { const k = c.spin > 0 ? "dizzy" : c.yay || c.boost > 0 || c.giant > 0 ? "joy" : c.air > .2 || c.tiny > 0 || c.danger ? "wow" : "happy"; if (c.face !== k) { c.face = k; f.base(k); } }
  // the cars of the menu: one for everybody who is here, an empty one when nobody is
  const still = (m, [x, z, h], i) => ({ mesh: m, x, z, h, y: 0, v: 0, st: 0, roadY: 0, slope: 0, pitch: 0, air: 0, id2: i * 2, turn: -h * .9 });
  function park() {
    const L = K.ordered(), n = clamp(L.length, 1, 2); for (let i = 0; i < 2; i++) { const p = L[i], key = i < n ? (p ? p.color + p.ride : "#ffc23d0") + n : ""; if (lot[i] && lot[i].key !== key) { race.dropCar(lot[i].m); lot[i] = null; } if (!key || lot[i]) continue; const m = race.makeCar(p ? p.color : "#ffc23d", "", i + 1, p ? p.ride : 0); lot[i] = { key, m, s: still(m, LOT[n - 1][i], i) }; }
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
  function makeCar(p, who, i, slot, ride) {
    const side = slot % 2 ? 3 : -3, s = -8 - slot * 5.5, q = race.place(s, side), c = { id: who.id, no: i + 1, id2: i * 2.1, p, who, color: who.color, name: who.name, ride, slid: 0, got: 0, x: q.x, y: q.y, z: q.z, h: q.h, vh: q.h, v: 0, vy: 0, air: 0, s: onLap(s), off: side, prog: s, lap: 1, st: 0,
      roadY: q.y, slope: q.slope, pitch: q.slope, nitro: .35, boost: 0, shield: 0, giant: 0, tiny: 0, spin: 0, flip: 0, item: null, rolling: 0, drift: false, driftT: 0, place: slot + 1, done: 0, gone: false, out: 0, lapAt: 0, best: 0, wrong: 0, stuck: 0, shake: 0, msg: "", msgT: 0, lane: rnd(-3, 3), laneT: 0, think: rnd(1, 4), skill: 1, lift: 0, hits: 0, walls: 0, gas: 0, lastPlace: slot + 1, draft: 0, tape: [], tapeT: 0, gasAt: -9 };
    c.mesh = race.makeCar(c.color, c.name, c.no, ride); return c;
  }
  function clearCars() { for (const c of cars) { leave(c); race.dropCar(c.mesh); } cars = []; if (ghost && ghost.mesh) { race.dropCar(ghost.mesh); ghost.mesh = null; } for (const p of K.players.values()) p.car = null; }
  const msg = (c, text, big) => { c.msg = text; c.msgT = big ? 2 : 1.4; c.msgBig = !!big; };
  const ev = (c, { k, ...o }) => { if (c.p) K.tell(c.p, Object.assign({ t: "b", k: "ev", e: k }, o)); };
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
  const L_ = {}, A_ = {}, inputOf = p => K.online(p) ? p.in : IDLE;
  function drive(c, dt) {
    const lv = LEVELS[K.opts.level], auto = !c.p || c.done > 0 || pilot || K.away(c.p), u = Object.assign({}, auto ? think(c, dt) : inputOf(c.p)), was = c.air;
    let top = lv.top * (auto ? c.pace || .9 : 1); c.gas = u.g;
    for (const k of ["spin", "shield", "giant", "tiny", "boost"]) c[k] = Math.max(0, c[k] - dt); c.shake = Math.max(0, c.shake - dt * 2.5); c.msgT -= dt;
    const want = Math.sign(u.s) * Math.abs(u.s) ** 1.15; c.st += (want - c.st) * Math.min(1, dt * 13);
    const ground = c.air <= 0; c.rough = Math.abs(c.off) > HALF + .8 && ground && !(c.giant > 0);
    // nitro: hold to burn
    if (u.n && c.nitro > .02 && !c.spin) { if (!c.burn) { if (c.nitro < .12) u.n = 0; else { c.burn = true; if (c.p) { N.nitro(); ev(c, { k: "boost" }); say("turbo", { chance: .3, every: 70 }); } } } if (c.burn) { c.nitro = Math.max(0, c.nitro - dt * .42); c.boost = Math.max(c.boost, .12); } } else c.burn = false;
    if (c.boost > 0) top *= 1.32; if (c.rough && c.boost <= 0) top *= .6; if (c.tiny > 0) top *= .74; if (c.giant > 0) top *= 1.06; top *= 1 + c.draft * .07;
    // sliding on purpose: the slide button in a bend
    const canDrift = ground && u.g && (u.d || u.b) && c.v > 15 && Math.abs(c.st) > .2 && !c.spin;
    if (canDrift && !c.drift) { c.drift = true; c.driftT = 0; }
    if (c.drift) { c.driftT += dt; c.slid += dt; c.nitro = Math.min(1, c.nitro + dt * .24); if (!canDrift) { c.drift = false; if (c.driftT > .9) { c.boost = Math.max(c.boost, c.driftT > 2 ? 1.1 : .6); if (c.p) { N.nitro(); msg(c, c.driftT > 2 ? "تفحيط أسطوري!" : "تفحيطة حلوة!"); ev(c, { k: "boost" }); if (c.driftT > 2) say("good", { chance: .5, every: 45 }); } } } }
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
        if (out > 5) { c.walls++; for (let i = 0; i < 12; i++) race.spark(c.x - L_.tz * sd * .9, c.y + rnd(.3, .9), c.z + L_.tx * sd * .9, rnd(-6, 6), rnd(1, 7), rnd(-6, 6), pick(["#ffd43b", "#ff922b", "#ffffff"]), .3, rnd(.3, .6), 0, 14); if (c.p && !c.done) { c.shake = Math.max(c.shake, hard); N.bump(hard); ev(c, { k: "bump", s: +hard.toFixed(2) }); if (hard > .45) say("wall", { chance: .5, every: 40 }); } }
        else if (Math.abs(c.v) > 12 && Math.random() < .3) race.spark(c.x - L_.tz * sd * .9, c.y + .6, c.z + L_.tx * sd * .9, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), "#ffd43b", .22, .4, 0, 12);
      }
    }
    // up and down, and turning over in the air
    if (c.air > 0) {
      c.air += dt; c.vy -= 19 * dt; c.y += c.vy * dt; c.pitch = c.vy * .022; const high = c.y - c.roadY, rest = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 38 * Math.max(0, high)))) / 19;
      if ((c.p && !c.done ? u.d && !c.wasD : c.p ? 0 : c.id2 % 3 < 1.5) && !c.flip && !c.tricked && rest > .5) { c.flip = .001; c.tricked = true; if (c.p) N.flip(); } if (c.flip > 0) c.flip = Math.min(1, c.flip + dt / .52);
      if (c.y <= c.roadY) {
        c.y = c.roadY; if (c.p && !c.done && c.vy < -6) { c.shake = .4; N.land(); ev(c, { k: "bump", s: .4 }); } if (c.tricked) { c.nitro = Math.min(1, c.nitro + .22); c.boost = Math.max(c.boost, .7); if (c.p && !c.done) { msg(c, "شقلبة! نيترو زيادة"); ev(c, { k: "boost" }); } } c.air = 0; c.vy = 0; c.flip = 0; c.tricked = false;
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
      if (mode() === "clock" && c.p) newLap(c, time); if (mode() !== "last" && lap > K.opts.laps) finish(c); else if (c.p && mode() !== "last") { const last = lap === K.opts.laps; if (mode() === "race" || !c.msgBig || c.msgT <= 0) msg(c, last ? "آخر لفّة!" : "اللفّة " + lap, true); last ? N.last() : N.lap(); N.cheer(.8); ev(c, { k: "lap", text: last ? "آخر لفّة! ادعسوا!" : "لفّتكم " + clockOf(time) }); }
    }
    // going the wrong way, or stuck: help the player back
    if (c.p && !c.done) { const back = Math.cos(wrap(c.h - L_.h)) < -.3 && c.v > 4; c.wrong = back ? c.wrong + dt : 0; if (c.wrong > .8) msg(c, "عكس الاتجاه! لفّوا", true); if (c.wrong > 3) reset(c); }
    c.stuck = u.g && Math.abs(c.v) < 2.5 && raceT > 3 ? c.stuck + dt : 0; if (c.stuck > 2) reset(c);
  }
  function reset(c) { const q = race.place(c.s, 0); Object.assign(c, { x: q.x, z: q.z, y: q.y, h: q.h, vh: q.h, v: 8, stuck: 0, wrong: 0, spin: 0, air: 0, vy: 0, flip: 0, shield: 2 }); see("cut", c); }
  function spinOut(c, text) {
    if (c.giant > 0 || c.gone) return false; if (c.shield > 0) { c.shield = Math.min(c.shield, .4); if (c.p) { msg(c, "الدرع حماكم!"); N.shield(); } return false; }
    if (c.spin > 0) return false; c.spin = 1.15; c.v *= .35; c.drift = false; c.boost = 0; c.shake = 1; c.hits++; if (c.p) { msg(c, text); N.slip(); ev(c, { k: "spin", text }); say("bad", { chance: .4, every: 40 }); } return true;
  }

  // ------------------------------------------------------------------ the weapons
  function useItem(c) {
    if (!c.item || c.rolling > 0 || c.spin > 0 || K.phase !== "play" || K.paused || c.done || c.gone) return;
    const it = c.item; c.item = null; ev(c, { k: "used" });
    if (it === "turbo") { c.boost = 1.9; if (c.p) { N.nitro(); msg(c, "توربو!"); ev(c, { k: "boost" }); say("turbo", { chance: .4, every: 60 }); } }
    else if (it === "shield") { c.shield = 7; if (c.p) { N.shield(); msg(c, "درع!"); } }
    else if (it === "giant") { c.giant = 6.5; c.tiny = 0; if (c.p) { N.giant(); msg(c, "صرتوا عملاق! ادعسوهم"); ev(c, { k: "boost" }); } else near(c, c.name + " صار عملاق!"); }
    else if (it === "oil") { const s = c.s - 5, p = race.place(s, c.off); things.push({ kind: "oil", s: onLap(s), off: c.off, x: p.x, y: p.y, z: p.z, mesh: race.addThing("oil", p, .14), from: c, age: 0 }); if (c.p) N.oil(); }
    else if (it === "rocket") { const p = race.place(c.s + 3, c.off); shots.push({ s: c.s + 3, off: c.off, from: c, t: 0, mesh: race.addThing("rocket", p, .9) }); if (c.p) N.rocket(); for (const q of cars) if (q.p && q !== c && !q.gone && wrapS(q.s - c.s) > 0 && wrapS(q.s - c.s) < 120) { msg(q, "انتبهوا! صاروخ وراكم"); N.warn(); } }
    else if (it === "bolt") {
      N.bolt(); see("bolt"); for (const q of cars) if (q !== c && !q.gone && !q.done) { if (q.shield > 0 || q.giant > 0) { q.shield = Math.min(q.shield, .4); if (q.giant > 0) q.giant = .01; if (q.p) msg(q, "نجوتوا من الصاعقة!"); continue; } q.tiny = q.p ? 4 : 5; q.v *= .55; q.boost = 0; q.shake = .6; if (q.p) { N.tiny(); msg(q, "صاعقة! صغرت سيارتكم"); ev(q, { k: "spin", text: "صاعقة! صغرت سيارتكم" }); } } if (c.p) msg(c, "صاعقة على الكل!", true);
    }
  }
  const near = (c, text) => { for (const q of cars) if (q.p && !q.done && !q.gone && Math.abs(wrapS(q.s - c.s)) < 70) msg(q, text); };
  function stepShots(dt) {
    for (const r of shots) {
      r.t += dt; const old = r.s; r.s += (LEVELS[K.opts.level].top * 1.34 + 30) * dt; let aim = null, d0 = 130;
      for (const c of cars) if (c !== r.from && !c.gone) { const d = wrapS(c.s - old); if (d > -1 && d < d0) { d0 = d; aim = c; } }
      if (aim) r.off += clamp(aim.off - r.off, -13 * dt, 13 * dt);
      const p = race.place(r.s, r.off); r.mesh.position.set(p.x, p.y + .9, p.z); r.mesh.rotation.y = p.h; r.mesh.rotation.z += dt * 9;
      race.spark(p.x, p.y + .9, p.z, rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1), pick(["#ffb14a", "#ffffff", "#ee4a12"]), 1.1, .3, .6); if (Math.random() < .6) race.puff(p.x, p.y + .9, p.z, rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1), "#d8d2d6", .7, .6, 1.8);
      for (const c of cars) if (c !== r.from && !c.gone && !r.dead && wrapS(c.s - old) > -2.5 && wrapS(c.s - r.s) < 2.5 && Math.abs(c.off - r.off) < 2 * (c.mesh.size || 1) && c.air < .25) {
        r.dead = true; boom(c.x, c.y + .8, c.z); if (spinOut(c, "صادكم صاروخ!")) { r.from.got++; if (r.from.p) { msg(r.from, "صدتوه!", true); ev(r.from, { k: "boost" }); say("good", { chance: .4, every: 40 }); } }
      }
      if (r.t > 3.2) r.dead = true; if (r.dead) race.dropThing(r.mesh);
    }
    shots = shots.filter(r => !r.dead);
  }
  function boom(x, y, z, k = 1) { N.boom(); for (let i = 0; i < 26 * k; i++) race.spark(x, y, z, rnd(-11, 11), rnd(1, 13), rnd(-11, 11), pick(["#ffd43b", "#ff922b", "#ee4a12", "#ffffff"]), rnd(.4, 1.1), rnd(.4, .9), .6, 16); for (let i = 0; i < 16 * k; i++) race.puff(x, y, z, rnd(-6, 6), rnd(1, 7), rnd(-6, 6), pick(["#55505a", "#7a747e", "#ffb14a"]), rnd(1, 2.2), rnd(.6, 1.2), 1.6, 3); }
  function stepThings(dt) {
    for (const o of things) {
      if (o.kind === "box") { o.mesh.rotation.y += dt * 1.6; o.mesh.rotation.x = .4; o.mesh.position.y = o.y + 1.5 + Math.sin(gt * 2.5 + o.off) * .18; } else if (o.kind === "can") o.mesh.rotation.y += dt * 3;
      if (o.back > 0) { o.back -= dt; o.mesh.visible = o.back <= 0; continue; } if (o.kind === "oil") o.age += dt;
      for (const c of cars) {
        if (c.gone) continue; const d = wrapS(c.s - o.s), w = Math.abs(c.off - o.off), z = c.giant > 0 ? 1.2 : 0; if (d < -9 || d > 9) continue;
        if (o.kind === "box" && Math.abs(d) < 2.2 && w < 1.95 + z && c.air < .4) { o.back = 5; o.mesh.visible = false; for (let i = 0; i < 16; i++) race.spark(o.x, o.y + 1.4, o.z, rnd(-6, 6), rnd(0, 8), rnd(-6, 6), pick(["#ff4fa3", "#ffc23d", "#ffffff"]), .5, .6, 0, 12); if (!c.item && !(c.rolling > 0)) { c.rolling = .9; if (c.p) N.box(); } break; }
        if (o.kind === "can" && Math.abs(d) < 1.8 && w < 1.9 + z && c.air < .4) { o.back = 8; o.mesh.visible = false; c.nitro = Math.min(1, c.nitro + .09); if (c.p && !c.done) N.can(); break; }
        if (o.kind === "pad" && Math.abs(d) < 3.6 && w < 2.9 && c.air <= 0 && c.boost < .5) { c.boost = 1.1; c.v = Math.max(c.v, LEVELS[K.opts.level].top * .95); if (c.p && !c.done) { N.nitro(); ev(c, { k: "boost" }); } }
        if (o.kind === "oil" && Math.abs(d) < 2.2 && w < 2.2 && c.air <= 0 && (c !== o.from || o.age > 1)) { o.gone = true; if (spinOut(c, "زيت! انزلقتوا") && o.from !== c) { o.from.got++; if (o.from.p) msg(o.from, c.name + " زلق بزيتكم!"); } break; }
      }
      if (o.kind === "oil" && o.age > 40) o.gone = true; if (o.gone) race.dropThing(o.mesh);
    }
    things = things.filter(o => !o.gone);
    for (const c of cars) {
      if (c.gone) continue; let lift = 0; for (const o of things) if (o.kind === "ramp") { const d = wrapS(c.s - o.s); if (d > 0 && d < 7 && Math.abs(c.off - o.off) < 3.1) lift = d / 7 * 1.7; }
      if (c.lift > .6 && lift === 0 && c.air <= 0 && c.v > 14) { c.y = c.roadY + c.lift; c.vy = 3.8 + c.v * .165; c.air = .01; if (c.p && !c.done) { N.jump(); msg(c, "طيران! اضغطوا الأحمر للشقلبة"); ev(c, { k: "air" }); c.nitro = Math.min(1, c.nitro + .1); } }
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
      if ((a.giant > 0) !== (b.giant > 0)) { const [big, small] = a.giant > 0 ? [a, b] : [b, a]; if (spinOut(small, "دعسكم العملاق!")) { big.got++; if (big.p) { msg(big, "دعستوه!", true); N.bump(1); } } }
      const nx = dx / d, nz = dz / d, o = (R - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      const rel = (Math.sin(a.vh) * a.v - Math.sin(b.vh) * b.v) * nx + (Math.cos(a.vh) * a.v - Math.cos(b.vh) * b.v) * nz;
      if (rel <= 0) continue; const fa = Math.sin(a.vh) * nx + Math.cos(a.vh) * nz, fb = Math.sin(b.vh) * nx + Math.cos(b.vh) * nz; a.v -= rel * fa * .55; b.v += rel * fb * .55; a.vh += (Math.cos(a.vh) * nx - Math.sin(a.vh) * nz) * -.05; b.vh += (Math.cos(b.vh) * nx - Math.sin(b.vh) * nz) * .05;
      if (a.shield > 0 && b.shield <= 0) spinOut(b, "صدمكم الدرع!"); else if (b.shield > 0 && a.shield <= 0) spinOut(a, "صدمكم الدرع!");
      if (rel > 4) { for (let q = 0; q < 6; q++) race.spark((a.x + b.x) / 2, a.y + .7, (a.z + b.z) / 2, rnd(-5, 5), rnd(1, 5), rnd(-5, 5), "#ffe08a", .3, .4, 0, 12); for (const c of [a, b]) if (c.p && !c.done && gt - (c.bumpAt || 0) > .3) { c.bumpAt = gt; const s = clamp(rel / 20, .15, 1); c.shake = Math.max(c.shake, s * .7); N.bump(s); ev(c, { k: "bump", s: +s.toFixed(2) }); } }
    }
  }
  function ranks(dt) {
    const far = 1e9, val = mode() === "clock" ? c => c.best || far - c.prog : mode() === "last" ? c => c.gone ? far - c.out : -c.prog : c => c.done || far - c.prog; cars.slice().sort((a, b) => val(a) - val(b)).forEach((c, i) => { c.place = i + 1; });
    for (const c of cars) {
      if (c.gone) continue; if (c.place !== c.lastPlace) { if (c.p && !c.done && raceT > 5 && mode() !== "clock" && gt - (c.rankAt || 0) > 1.2) { c.rankAt = gt; if (c.place < c.lastPlace) { N.pass(); msg(c, c.place === 1 ? "أنتم الأول!" : "تجاوزتوا!", c.place === 1); if (c.place === 1) say("good", { chance: .35, every: 50 }); } } c.lastPlace = c.place; }
      let dr = 0; if (mode() !== "clock") for (const q of cars) if (q !== c && !q.gone) { const d = wrapS(q.s - c.s); if (d > 3 && d < 17 && Math.abs(q.off - c.off) < 1.7 && c.v > 24) dr = 1; } c.draft += (dr - c.draft) * Math.min(1, dt * 2); if (c.draft > .6 && !c.done) c.nitro = Math.min(1, c.nitro + dt * .06);
    }
  }

  // ------------------------------------------------------------------ the last one goes out
  function stepKnock() {
    if (mode() !== "last") return; const l = live(); if (l.length < 2) return; const left = knock - raceT, back = l.reduce((a, b) => a.prog < b.prog ? a : b); for (const c of cars) c.danger = c === back && left < 11 ? left : 0;
    const s = Math.ceil(left); if (s !== knockSec) { knockSec = s; if (s > 0 && s <= 5) { N.warn(); if (back.p) ev(back, { k: "last", n: s }); } } if (left > 0) return;
    knock = raceT + OUT_EVERY; back.out = raceT; back.danger = 0; back.gone = true; back.place = l.length; boom(back.x, back.y + 1, back.z, 1.6); N.out(); see("out", back);
    for (const c of humans()) if (c === back) { msg(c, "طلعتوا! المركز " + c.place, true); c.msgT = 4; ev(c, { k: "done", text: "طلعتوا! المركز " + c.place }); say("bad", { chance: .7, every: 30 }); } else if (!c.gone) msg(c, back.name + " طلع! باقي " + (l.length - 1), true);
  }

  // ------------------------------------------------------------------ against the clock: the best lap so far drives along as a see-through car
  const TAPE = 12, ghostKey = () => "carGhost" + built + K.opts.level;
  function tapeOf(c, dt) { c.tapeT += dt; if (c.tapeT < c.tape.length / TAPE) return; race.sample(c.s, A_); c.tape.push([Math.round((c.prog - (c.lap - 1) * T.L) * 10), Math.round(c.off * 20), Math.round((c.y - A_.y) * 20), Math.round(wrap(c.h - A_.h) * 100)]); }
  function newLap(c, time) {
    const old = ghost && ghost.t, good = !old || time < old; if (good) { ghost = Object.assign(ghost || {}, { t: time, tape: c.tape, name: c.name }); record = true; if (K.opts.track !== "new") try { localStorage.setItem(ghostKey(), JSON.stringify({ t: +time.toFixed(3), tape: c.tape, name: c.name })); } catch (_) {} }
    c.tape = []; c.tapeT = 0; msg(c, old ? (good ? "رقم جديد! أسرع بـ " : "أبطأ بـ ") + Math.abs(time - old).toFixed(1) : "لفّتكم " + clockOf(time), true); if (good && old) N.win();
  }
  function ghostAt(t) {                                    // where the see-through car is, t seconds into the lap
    if (!ghost || !ghost.tape || !T) return null; const f = clamp(t * TAPE, 0, ghost.tape.length - 1), i = Math.min(ghost.tape.length - 2, Math.floor(f)), k = f - i, a = ghost.tape[i], b = ghost.tape[i + 1]; if (!a || !b) return null; const p = race.place(lerp(a[0], b[0], k) / 10, lerp(a[1], b[1], k) / 20); p.y += lerp(a[2], b[2], k) / 20; p.h += lerp(a[3], b[3], k) / 100; return p;
  }
  function behindGhost(c) { if (!ghost || !ghost.tape) return null; const at = (c.prog - (c.lap - 1) * T.L) * 10, tp = ghost.tape; let i = c.gi || 0; if (i >= tp.length || tp[i][0] > at) i = 0; while (i < tp.length - 1 && tp[i][0] < at) i++; c.gi = i; return raceT - c.lapAt - i / TAPE; }
  function ghostly(c, dt) { const m = ghost && ghost.mesh; if (!m) return; const p = c && !c.done && K.phase === "play" && ghost.tape ? ghostAt(raceT - c.lapAt) : null; m.g.visible = !!p; if (!p) return; const G = ghost.state = ghost.state || { x: p.x, z: p.z, v: 0, st: 0, id2: 1 }, v = dt > 0 ? Math.hypot(p.x - G.x, p.z - G.z) / dt : 0; Object.assign(G, { x: p.x, y: p.y, z: p.z, h: p.h, slope: p.slope, pitch: p.slope, roadY: p.y, v: Math.min(v, 70), air: 0 }); race.poseCar(m, G, dt, clock); }

  // ------------------------------------------------------------------ the cameras
  const at3 = (s, off, up) => { const p = race.place(s, off); return new V3(p.x, p.y + up, p.z); }, mix3 = (a, b, k) => a.clone().lerp(b, k);
  function chase(c, dt, wide) {
    let m = CAM.get(c); if (!m) CAM.set(c, m = { h: c.h, y: c.y, fov: 58, back: 7.4, up: 2.8, look: 0, side: 0 }); const k = r => 1 - Math.exp(-dt * r), z = c.mesh.size || 1, v = Math.max(0, c.v), way = c.v < -2 ? c.h : c.vh + wrap(c.h - c.vh) * .35, far = .5 + z * .5;
    m.h = wrap(m.h + wrap(way - m.h) * k(7)); m.fov += (58 + v * .26 + (c.boost > 0 ? 11 : 0) - m.fov) * k(4); m.back += (((wide ? 6.9 : 7.9) + v * .02 - (c.boost > 0 ? .8 : 0)) * far - m.back) * k(4); m.up += ((3.2 + (c.air > 0 ? .5 : 0)) * far - m.up) * k(4); m.y += (c.y - m.y) * k(c.air > 0 ? 5 : 11);
    const road = race.sample(c.s + 16 + v * .45), turn = clamp(wrap(road.h - m.h), -.7, .7); m.look += (turn * .3 - m.look) * k(3); m.side += (c.st * (c.drift ? 1.5 : .5) - m.side) * k(3.4);      // the view leans into the bend that comes next
    const sx = Math.sin(m.h), sz = Math.cos(m.h), lx = Math.sin(m.h + m.look), lz = Math.cos(m.h + m.look), q = c.shake * .4 + (c.boost > 0 ? .03 : 0) + (c.rough && v > 8 ? .05 : 0), eye = new V3(c.x - sx * m.back + sz * m.side + rnd(-q, q), m.y + m.up - c.slope * m.back * .8 + rnd(-q, q), c.z - sz * m.back - sx * m.side + rnd(-q, q)), low = race.locate(eye.x, eye.z, c.s); eye.y = Math.max(eye.y, low.y + 1.1);
    return { eye, look: new V3(c.x + lx * 8, m.y + 1.45 * far + c.slope * 7, c.z + lz * 8), fov: m.fov * (wide ? 1 : 1.12), roll: c.st * v * .0024, mine: c.mesh };
  }
  function around(c, t, near = 7.4) { const m = CAM.get(c) || { h: c.h }, a = m.h + .6 + t * .55; return { eye: new V3(c.x - Math.sin(a) * near, c.y + 2.5 + Math.sin(t * .6) * .5, c.z - Math.cos(a) * near), look: new V3(c.x, c.y + 1.2, c.z), fov: 48, mine: c.mesh }; }
  function opening(t) {                                    // over the crowd and the arch, then along the cars
    if (t < 2.5) { const u = soft(t / 2.5); return { eye: at3(lerp(-52, -17, u), lerp(-19, 10.5, u), lerp(24, 6, u)), look: mix3(at3(48, 0, 4), at3(-4, 0, 2.4), soft(t / 2.2)), fov: lerp(60, 52, u) }; }
    const u = clamp((t - 2.5) / 2.3, 0, 1), end = -8 - (cars.length - 1) * 5.5, s = lerp(1, end - 1, u); return { eye: at3(s + 5.4, lerp(-6.2, 6.2, soft(u)), 1.5 + Math.sin(Math.PI * u) * 1.1), look: at3(s - 1.4, 0, 1.1), fov: 46 };
  }
  function viewOf(c, dt, wide) {
    if (c.gone) { const t = raceT - c.out; if (t < 1.8) return around(c, t, 9); const l = live(); return l.length ? chase(c.watch = l.reduce((a, b) => a.prog > b.prog ? a : b), dt, wide) : around(c, t, 9); }
    return c.done ? around(c, raceT - c.done) : chase(c, dt, wide);
  }
  function camera(dt) { if (cam === "menu" || !seen.length) return; if (cam === "open") race.look(introT < 4.8 ? opening(introT) : around(seen[0], introT - 4.8, 8)); else race.look(...seen.map(c => viewOf(c, dt, seen.length < 2))); }

  // ------------------------------------------------------------------ the display: common boxes at the edges, nothing large over the road
  const VH = (two, i) => '<div class="v' + (two ? i ? " l" : " r" : "") + '"><canvas class="wind"></canvas><div class="red"></div><div class="turn"><i></i><i></i><i></i></div>' + (two || mode() === "clock" ? '<div class="me bx" style="--pc:' + seen[i].color + '"><div class="f">' + Faces.svg(seen[i].who.look, seen[i].color) + '</div><div class="t"></div></div>' : "") + '<div class="dash"><div class="spd bx"><b>0</b><span>كم/س</span><div class="bar"><i></i></div></div><div class="wpn bx"><canvas width="180" height="180"></canvas><b></b><div class="bar"><i></i></div></div></div><div class="say"></div></div>';
  function hudOpen() {
    const two = seen.length > 1; NIT.className = (two ? "two " : "") + "m-" + mode(); NIT.innerHTML = seen.map((c, i) => VH(two, i)).join("") + '<canvas class="map"></canvas>'; mini = null; hudAt = 0;
    huds = seen.map((c, i) => { const el = NIT.children[i], q = s => el.querySelector(s), wind = q(".wind"); wind.width = Math.round(el.clientWidth / 2); wind.height = Math.round(el.clientHeight / 2); return { c, v: {}, at: 0, wind, wg: wind.getContext("2d"), red: q(".red"), turn: q(".turn"), me: q(".me .t"), num: q(".spd b"), nit: q(".spd .bar i"), wpn: q(".wpn"), art: q(".wpn canvas"), it: q(".wpn b"), eff: q(".wpn .bar"), say: q(".say") }; });
  }
  addEventListener("resize", () => { if (huds.length) hudOpen(); });
  const put = (h, k, x, f) => { if (h.v[k] !== x) { h.v[k] = x; f(x); } };
  function wind(h, c) {      // lines that fly past while the nitro burns
    const fast = (c.boost > 0 || c.v > LEVELS[K.opts.level].top * 1.05) && !c.done && !c.gone, { wg: g, wind: cv } = h; if (!fast && !h.blew) return; const w = cv.width, H = cv.height; g.clearRect(0, 0, w, H); h.blew = fast; if (!fast) return;
    g.strokeStyle = "rgba(255,255,255,.42)"; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 24; i++) { const a = rnd(0, TAU), r = rnd(.42, .58) * Math.max(w, H * .8), q = r + rnd(30, 95); g.moveTo(w / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .8); g.lineTo(w / 2 + Math.cos(a) * q, H / 2 + Math.sin(a) * q * .8); } g.stroke();
  }
  function display() {
    const o = K.opts, m = mode(), play1 = K.phase === "play", two = huds.length > 1;
    for (const h of huds) {
      const c = h.c, q = c.gone && c.watch ? c.watch : c; wind(h, q);
      put(h, "v", Math.round(Math.abs(q.v) * 4.2), x => { h.num.textContent = x; }); put(h, "n", Math.round(q.nitro * 50), x => { h.nit.style.transform = "scaleX(" + x / 50 + ")"; }); put(h, "burn", q.burn ? 2 : q.nitro > .12 ? 1 : 0, x => { h.nit.style.background = ["#7d8ea0", "#35c8ff", "#fff"][x]; });
      if (m !== "clock") {
        const roll = c.rolling > 0, it = c.gone ? "" : roll ? KINDS[Math.floor(clock * 13) % 6] : c.item || ""; put(h, "it", it + roll, () => { const g = h.art.getContext("2d"); g.clearRect(0, 0, 180, 180); if (it) CarArt.item(g, it, 90, 90, 74); else { g.strokeStyle = "#ffe1bf"; g.lineWidth = 7; g.setLineDash([22, 15]); g.strokeRect(32, 32, 116, 116); } h.wpn.classList.toggle("has", !!it); h.it.textContent = it ? roll ? "" : ITEMS[it] : "السلاح"; });
        const e = c.giant > 0 ? [c.giant / 6.5, "#5fe07a"] : c.tiny > 0 ? [c.tiny / 5, "#ff5a5f"] : c.shield > 0 ? [Math.min(1, c.shield / 7), "#35c8ff"] : null; put(h, "ef", e ? Math.round(e[0] * 40) + e[1] : "", () => { h.eff.style.visibility = e ? "visible" : "hidden"; if (e) { h.eff.firstChild.style.transform = "scaleX(" + e[0] + ")"; h.eff.firstChild.style.background = e[1]; } });
      }
      // the bend that comes: red when it is too fast
      let b = 0; if (play1 && !c.done && !c.gone && c.v > 12) { let bk = 0; for (let d = 12; d < 14 + c.v * 1.5; d += 6) { const k = race.sample(c.s + d).k; if (Math.abs(k) > Math.abs(bk)) bk = k; } if (Math.abs(bk) > 1 / 62 && Math.abs(race.sample(c.s + 4).k) < 1 / 90) b = (bk > 0 ? -1 : 1) * (bendSpeed(bk) < c.v * .94 ? 2 : 1); } put(h, "b", b, x => { h.turn.className = "turn" + (x ? " on" : "") + (x < 0 ? " lf" : "") + (Math.abs(x) > 1 ? " hot" : ""); });
      const [t, k] = c.danger && !c.gone ? ["أنتم الأخير! باقي " + Math.ceil(c.danger), "bad"] : c.msgT > 0 ? [c.msg, c.msgBig ? "big" : ""] : c.gone && c.watch && raceT - c.out > 1.8 ? ["تشاهدون " + c.watch.name, ""] : !play1 || c.done || c.gone ? ["", ""] : Math.abs(b) > 1 ? ["هدّوا!", "bad"] : c.rough && c.v > 6 ? ["ارجعوا للطريق", "big"] : c.draft > .6 ? ["شفط هوا!", "ok"] : ["", ""]; put(h, "say", t + k, () => { if (t) h.say.textContent = t; h.say.className = "say " + k + (t ? " on" : ""); });
      put(h, "red", c.danger && !c.gone ? (.55 + .35 * Math.sin(clock * 9)).toFixed(1) : "0", x => { h.red.style.opacity = x; });
      if (h.me && clock > h.at) {
        h.at = clock + .1; const o2 = two ? huds.find(x => x !== h).c : null, lap = "اللفّة " + clamp(c.lap, 1, o.laps) + " من " + o.laps; let s = two ? "<b>" + esc(c.name) + "</b>" : "";
        if (m === "clock") { const d = behindGhost(c); s += "<i>" + clockOf(c.done ? c.best || 0 : Math.max(0, raceT - c.lapAt)) + "</i><span" + (!c.done && d !== null && raceT - c.lapAt > 1.5 ? ' class="' + (d > 0 ? "lo" : "hi") + '">' + (d > 0 ? "متأخرين " : "متقدمين ") + Math.abs(d).toFixed(1) + " ث" : ">" + (c.done ? "أسرع لفّة" : lap)) + "</span>" + (ghost && ghost.t ? "<span>الأسرع " + clockOf(ghost.t) + "</span>" : ""); }
        else { const d = Math.round(c.prog - o2.prog), eq = Math.abs(d) < 4; s += "<i>" + c.place + "<small> من " + cars.length + "</small></i><span>" + (c.gone ? "طلعتوا" : m === "last" ? "" : lap) + "</span>" + (c.done || c.gone || o2.done || o2.gone ? "" : '<span class="' + (eq ? "" : d > 0 ? "hi" : "lo") + '">' + (eq ? "راس براس!" : (d > 0 ? "قدّام بـ " : "ورا بـ ") + metres(Math.abs(d))) + "</span>"); }
        put(h, "me", s, () => { h.me.innerHTML = s; });
      }
    }
    if (clock > hudAt) { hudAt = clock + .15; dial(); board(); } map(); for (const c of humans()) state(c);
  }
  function dial() {
    if (K.phase !== "play") return; const m = mode(), c = seen[0]; if (m === "last") { const n = live().length; K.clock(n > 1 ? Math.max(0, Math.ceil(knock - raceT)) : "", n > 1 ? "يطلع الأخير بعد" : "خلص السباق", n > 1 && knock - raceT < 6); return; }
    if (firstDone && humans().some(q => !q.done)) { const s = Math.max(0, Math.ceil(35 - (raceT - firstDone))); K.clock(s, "باقي على النهاية", s < 11); return; } const s = Math.floor(raceT); K.clock(Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"), seen.length > 1 ? MODES[m] : "اللفّة " + clamp(c.lap, 1, K.opts.laps) + " من " + K.opts.laps, false);
  }
  function board() {      // the order of the cards is only their style: nothing is built again when somebody overtakes
    if (seen.length > 1 || cars.length < 2 || mode() === "clock") { K.board(null); return; } K.board(cars.map(c => ({ p: c.who, score: c.gone ? "طلع" : String(c.place), on: c === seen[0], dim: !!c.gone, mood: c.gone ? "sad" : c.place === 1 ? "joy" : "happy" })), "topr"); const L = $("board").children; cars.forEach((c, i) => { if (L[i]) L[i].style.order = c.place; });
  }
  function map() {
    const cv = NIT.querySelector(".map"); if (!cv) return; if (!mini) { const k = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * k); cv.height = Math.round(cv.clientHeight * k); }
    const w = cv.width, h = cv.height, g = cv.getContext("2d"), e = h / 100, [x0, x1, z0, z1] = race.box, s = Math.min((w - e * 18) / (x1 - x0), (h - e * 18) / (z1 - z0)), at = (x, z) => [w / 2 - (x - (x0 + x1) / 2) * s, h / 2 - (z - (z0 + z1) / 2) * s], dot = (x, z, r, c, c2) => { g.beginPath(); g.arc(...at(x, z), r * e, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = c2; g.lineWidth = e * 2.4; g.stroke(); };
    if (!mini) { mini = new Path2D(); T.S.forEach((p, i) => { const q = at(p.x, p.z); if (i) mini.lineTo(...q); else mini.moveTo(...q); }); mini.closePath(); } g.clearRect(0, 0, w, h); g.lineJoin = "round"; g.strokeStyle = "rgba(43,18,6,.88)"; g.lineWidth = e * 12; g.stroke(mini); g.strokeStyle = "#fff4e4"; g.lineWidth = e * 5.5; g.stroke(mini); dot(T.S[0].x, T.S[0].z, 4, "#ee4a12", "#2b1206");
    if (mode() === "clock" && ghost && ghost.tape && K.phase === "play") { const q = ghostAt(raceT - seen[0].lapAt); if (q) dot(q.x, q.z, 4.6, "#bfefff", "#2b1206"); } for (const c of cars.slice().sort((a, b) => !!a.mate - !!b.mate)) if (!c.gone) dot(c.x, c.z, c.mate ? 6.5 : 4.2, c.color, c.mate ? "#fff" : "#2b1206");
  }

  // ------------------------------------------------------------------ a race
  function menu() { cam = "menu"; race.look(null); S.noFit = false; preview(); park(); race.lamps(9); S.cut([-3, 3.9, 39], [-2.4, 2.8, 20], 34); S.offset(.2, .02, true); S.handheld(1); S.lit(-1.5, 0, 20, 13); }
  function clean() {
    on = ended = false; cam = "menu"; seen = []; engines(true); clearCars(); for (const q of lot) if (q) race.dropCar(q.m); lot.length = 0; CAM.clear(); race.look(null); race.clearThings(); race.clearDust(); race.lamps(0); things = []; shots = []; NIT.innerHTML = ""; huds = []; mini = null; document.body.classList.remove("nitro"); S.noFit = false; for (const p of K.players.values()) { p.in = IDLE; p.chose = 0; p.gasAt = -9; }
  }
  async function play(team) {
    const o = K.opts, n = o.mode === "clock" ? 0 : o.mode === "last" ? 6 - team.length : team.length > 1 ? o.duo : o.rivals, sk = LEVELS[o.level].skill, rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])), who = rivals.filter(r => !team.some(p => p.name === r[0])), hues = RIVALS.map(r => r[1]).concat("#35c8ff", "#ff4fa3").filter(c => team.every(p => far(c, p.color) > 95));
    if (T && T.used) planned = ""; preview(); T.used = true; planned = ""; furnish(); race.lamps(0); document.body.classList.add("nitro"); S.noFit = true; S.offset(0, 0, true); S.handheld(0);
    for (let i = 0; i < n; i++) { const c = makeCar(null, { id: "rival" + i, name: who[i][0], color: hues[i] || who[i][1], look: who[i][3] }, i + 2, i, who[i][2]); c.skill = sk * (1.03 - i * .022); c.fig = who[i][4] = who[i][4] || S.figure({ look: c.who.look, color: c.color }); cars.push(c); }
    team.forEach((p, i) => { p.in = IDLE; p.chose = 0; const c = makeCar(p.bot ? null : p, p, i, n + i, p.ride); c.skill = sk; c.mate = true; p.car = c; cars.push(c); }); for (const c of cars) seat(c);
    ghost = null; record = false; if (o.mode === "clock") { if (o.track !== "new") try { ghost = JSON.parse(localStorage.getItem(ghostKey())); } catch (_) { void _; } ghost = ghost || {}; ghost.old = ghost.t; ghost.mesh = race.makeCar("#bfefff", "", "", team[0].ride, true); ghost.mesh.g.visible = false; }
    gt = raceT = introT = countT = acc = firstDone = knockSec = joy = 0; knock = 30; ended = false; CAM.clear(); seen = humans(); if (!seen.length) seen = [cars.find(c => c.mate)]; cam = "open"; camera(0);
    for (const c of humans()) K.tell(c.p, { t: "q", k: "garage", s: 6 }); K.ribbon(MODES[o.mode], (o.track === "new" ? "طريق جديد · " : "") + PLACES[where], 1900);
    await S.until(() => introT > 6.5 || introT > 2.6 && humans().every(c => c.p.chose || K.away(c.p))); if (K.phase !== "intro") return;
    for (const c of humans()) { K.tell(c.p, { t: "q", k: "drive", w: o.mode === "clock" ? 0 : 1 }); state(c, true); } cam = "drive"; hudOpen(); K.count(go, "انطلقوا!", "امسكوا الجوال بالطول أو بالعرض");
  }
  // whoever presses the gas just before the start flies off
  function go() { on = true; race.lamps(9); N.cheer(1); for (const c of humans()) if (inputOf(c.p).g) { const sharp = clock - c.p.gasAt < 1.15; c.boost = sharp ? 1.2 : .5; msg(c, sharp ? "انطلاقة صاروخية!" : "انطلاقة حلوة"); if (sharp) { N.nitro(); ev(c, { k: "boost" }); } } }
  function finish(c) {
    c.done = raceT; if (!c.p && (!c.mate || humans().length)) return; ranks(0); if (!firstDone) firstDone = raceT; c.yay = mode() === "clock" || c.place <= 3; if (!c.p) return; const t = mode() === "clock" ? "خلصتوا! أسرع لفّة " + clockOf(c.best) : c.place === 1 ? "أنتم الأول!" : "المركز " + c.place; msg(c, t, true); c.msgT = 4; N.win(); N.cheer(1.4); ev(c, { k: "done", text: t });
    for (let i = 0; i < 90; i++) race.puff(c.x + rnd(-6, 6), c.y + rnd(3, 9), c.z + rnd(-6, 6), rnd(-4, 4), rnd(0, 6), rnd(-4, 4), pick(["#ff4fa3", "#ffc23d", "#35c8ff", "#8dff9f", "#ffffff"]), .4, rnd(1, 2.2), 0, 6);
  }
  function step(dt) {                                    // one tick of the race
    gt += dt; if (!on || ended || K.phase !== "play") return; raceT += dt; for (const c of cars) if (!c.gone) drive(c, dt); else c.msgT -= dt; crashes(); stepThings(dt); stepShots(dt); ranks(dt); stepKnock();
    const h = humans(), L = h.length ? h : cars.filter(c => c.mate);      // only computer players: then they count
    if (mode() === "last") { const a = live(); if (a.length < 2) { if (!firstDone) { firstDone = raceT; joy = 2; if (a[0]) { a[0].yay = true; if (a[0].p) { msg(a[0], "آخر من بقى!", true); N.win(); } } } if (raceT - firstDone > 1.6) ended = true; } else if (L.every(c => c.gone) && raceT - Math.max(...L.map(c => c.out)) > 3.4) ended = true; }
    else if (L.every(c => c.done) ? raceT - Math.max(...L.map(c => c.done)) > 3.6 : firstDone && raceT - firstDone > 35) ended = true;
  }
  function results() {
    on = false; ranks(0); const m = mode(), l = cars.slice().sort((a, b) => a.place - b.place), hum = l.filter(c => c.p), mates = l.filter(c => c.mate), w = hum[0] || mates[0], two = mates.length > 1, key = "carBest" + built + K.opts.level; let rec = null;
    if (m !== "last" && K.opts.track !== "new") for (const c of hum) { const old = +(localStorage.getItem(key) || 0); if (c.best && (!old || c.best < old)) { try { localStorage.setItem(key, c.best.toFixed(2)); } catch (_) { void _; } if (old) rec = c; } } if (m === "clock" && record && l[0].p) rec = l[0];
    const time = c => m === "last" ? c.gone ? clockOf(c.out) : "صامد" : m === "clock" ? c.best ? clockOf(c.best) : "—" : c.done ? clockOf(c.done) : c.p ? "ما كمّل" : clockOf(raceT + (T.L * K.opts.laps - c.prog) / Math.max(12, c.prog / raceT)), note = c => [m === "last" ? c.gone ? "طلع بهالوقت" : "بقى للنهاية" : c.best && m !== "clock" ? "أسرع لفّة " + clockOf(c.best) : m === "clock" && ghost && ghost.old ? "الرقم السابق " + clockOf(ghost.old) : "", rec === c ? "رقم قياسي جديد!" : ""].filter(Boolean).join(" · ");
    const top = (f, min) => { const s = mates.slice().sort((a, b) => f(b) - f(a)); return f(s[0]) >= min && (s.length < 2 || f(s[0]) > f(s[1])) ? s[0] : null; }, A = top(c => c.slid, 3), B = top(c => c.got, 1), C = two && m !== "last" ? top(c => c.best ? 1e4 - c.best : 0, 1) : null, D = two ? top(c => 50 - c.walls, 1) : null;
    const awards = [A && X.award("🌀", "ملك التفحيط", A.who, Math.round(A.slid) + " ثانية"), B && X.award("🚀", "القنّاص", B.who, arNum(B.got, "إصابة", "إصابتين", "إصابات", "إصابة")), C && X.award("⏱", "أسرع لفّة", C.who, clockOf(C.best)), D && X.award("🛞", "ما يلمس الجدار", D.who)];
    const title = two ? l[0].mate ? wins(l[0].name) : "المركز " + w.place + " " + forN(w.name) : m === "clock" ? rec ? "رقم قياسي!" : "أسرع لفّة " + time(w) : w.place > 1 ? "المركز " + w.place : m === "last" ? "آخر من بقى!" : cars.length > 1 ? "أنتم الأول!" : "وصلتوا!", sub = m === "clock" && rec && !two ? "أسرع لفّة " + time(w) : l[0].mate ? PLACES[where] : l[0].name + " سبقكم هالمرة", show = l.slice(0, 2).map(c => [c.color, c.no, c.ride]);
    for (const c of hum) K.tell(c.p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" }); X.over({ rows: l.map(c => ({ p: c.who, score: time(c), note: note(c), place: c.place })), title, sub, tie: false, prize: !!l[0].p && (cars.length > 1 || !!rec), awards, at: PODIUM }); race.lamps(9); show.forEach(([color, no, r], i) => { const q = race.makeCar(color, "", no, r); lot[i] = { key: "", m: q, s: still(q, BACK[i], i) }; });
  }

  // ------------------------------------------------------------------ every picture
  function update(dt) {
    clock += dt; joy = Math.max(0, joy - dt); const ph = K.phase, was = introT;
    if (cars.length && ["intro", "countdown", "play"].includes(ph)) {
      if (ph === "intro") { introT += dt; if (was < 2.45 && introT >= 2.45) K.flash("#fff", .35, 240); } else if (ph === "countdown") { countT += dt; race.lamps([0, 5, 3, 2][clamp(3 - Math.floor(countT / .78), 1, 3)]); }
      acc += dt; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } for (const c of cars) { const f = seat(c); race.poseCar(c.mesh, c, dt, clock); if (f) mood(c, f); } ghostly(seen[0], dt); camera(dt); engines(false); if (cam === "drive") display(); if (ended) results();
      if (ph === "play") { slowT = S.ms() > 26 && S.dpr() < .9 ? slowT + dt : Math.max(0, slowT - dt); if (slowT > 4 && eased < 2) { slowT = 0; race.easy(++eased); } }
    }
    for (const q of lot) if (q) { q.s.st = Math.sin(clock * .7 + q.s.id2) * .55; race.poseCar(q.m, q.s, dt, clock); } race.step(dt, clock, ph === "over" || joy > 0 ? 1 : ph === "countdown" ? .55 : .2);
  }
  // pilot, sim: for testing (the computer drives everybody, and quickly)
  return X.go(update, { race, results, useItem, think, seat, get cars() { return cars; }, get T() { return T; }, get things() { return things; }, get seen() { return seen; }, get ghost() { return ghost; }, get raceT() { return raceT; }, get lot() { return lot; }, set pilot(v) { pilot = v; }, sim(s) { for (let i = 0; i < s * 120 && on && !ended; i++) step(1 / 120); return raceT; }, get state() { return { phase: K.phase, on, ended, raceT, built, where, cam, cars: cars.length, seen: seen.length, eased }; } });
}
