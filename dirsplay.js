// The directions game: the rules. Which arrows come, what counts as right, points, the memory chains, tricks played on the others. dirsview.js shows it.
"use strict";
const ANG = { right: 0, ur: 45, up: 90, ul: 135, left: 180, dl: -135, down: -90, dr: -45 }, OPP = { right: "left", left: "right", up: "down", down: "up", ur: "dl", dl: "ur", ul: "dr", dr: "ul" };
const SAY = { right: "يمين", left: "يسار", up: "فوق", down: "تحت", ur: "فوق يمين", ul: "فوق يسار", dr: "تحت يمين", dl: "تحت يسار" };
const MODES = { classic: ["مع السهم", "انفضوا الجوال باتجاه السهم"], reverse: ["عكس السهم", "انفضوا الجوال عكس السهم!"], traffic: ["إشارة المرور", "أخضر: تحرّك · أحمر: اثبت"], memory: ["ذاكرة", "احفظوا السلسلة وأعيدوها"], chaos: ["خلطة", "أخضر معه · برتقالي عكسه · أحمر اثبت"], last: ["آخر واحد", "3 قلوب والأسهم تسرع أكثر وأكثر"] };
const PLACE = ["ساحة الساموراي", "مسرح الأضواء", "شاطئ المرجان", "محطة القمر"];
const HEX = { dizzy: ["دوخة", "السهم يدور عليك!"], cloud: ["غيمة", "غيمة غطّت سهمك!"], tiny: ["تصغير", "سهمك صار نملة!"] };      // what a long run does to somebody else
const HEX_EVERY = 7, HEX_SECS = 4.5, SHOW = .62, FEVER = 10;
let seq = [], gt = 0, clock = 0, left = 0, lastSec = -1, countEnd = 0, countSec = -1, joy = 0, quake = 0, floats = [], comets = [], soloBest = 0;

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const sfx = {
  ok: (s, k) => { const f = SCALE[Math.min(s, SCALE.length - 1)]; tone(f, f * 1.5, .13, "triangle", .13); noise(.11, k ? 900 : 2600, k ? 260 : 700, .22, "bandpass"); if (k) tone(170, 70, .12, "sine", .3); },      // rises with the run
  bad: () => { tone(210, 105, .24, "sawtooth", .08); tone(150, 80, .28, "square", .05, .03); noise(.2, 700, 160, .16); }, late: () => { tone(380, 170, .32, "triangle", .1); }, hold: () => jingle([659, 880, 1175], .06, "sine", .12, .2),
  tick: () => tone(880, 880, .09, "sine", .18), show: n => tone(660 + n * 70, 660 + n * 70, .12, "sine", .13), go: () => { tone(660, 1320, .25, "square", .07); tone(990, 1980, .3, "triangle", .07, .05); }, turn: () => jingle([784, 1047], .08, "triangle", .13, .14),
  fever: () => { noise(.5, 400, 3000, .16, "bandpass"); jingle([523, 784, 1047, 1319], .06, "sawtooth", .045, .16); }, hex: () => { tone(900, 240, .5, "sine", .09); noise(.4, 500, 2600, .08, "bandpass"); }, hit: () => { noise(.2, 3000, 400, .3); tone(300, 90, .25, "square", .08); }, out: () => { tone(420, 60, .8, "sawtooth", .1); noise(.5, 700, 90, .3); }, chain: () => jingle([784, 988, 1175, 1568], .07, "triangle", .13, .2),
  end: () => jingle([392, 523, 659, 784, 659, 784, 1047], .12),
};

const K = makeKit({
  game: "directions", from: "dirs", max: 6, colors: ["#ff4f6d", "#3aa0ff", "#ffc93d", "#45d06a", "#c06bff", "#ff8b2e"], store: "dirOpts2", home: "home.html?v=1798370720",
  phoneUrl: info => (info.url.replace("phone.html", "dirs.html") + "&v=1798370720"),
  defaults: { mode: "classic", place: "auto", dirs: 4, speed: "mid", goal: "time", time: 60, points: 400, hex: 1 },
  opts: [
    { k: "mode", label: "اللعبة", items: Object.entries(MODES).map(([k, v]) => [k, v[0]]) },
    { k: "place", label: "المكان", items: [["auto", "مفاجأة"], ...PLACE.map((n, i) => [String(i), n])] },
    { k: "dirs", label: "الأسهم", items: [[4, "4 اتجاهات"], [8, "8 مع المائل"]] },
    { k: "speed", label: "السرعة", show: K => K.opts.mode !== "last", items: [["slow", "هادية"], ["mid", "متوسطة"], ["fast", "سريعة"], ["ramp", "تسرع شوي شوي"]] },
    { k: "goal", label: "الفوز", show: K => K.opts.mode !== "last", items: [["time", "على الوقت"], ["points", "أول من يوصل"]] },
    { k: "time", label: "المدة", show: K => K.opts.mode !== "last" && K.opts.goal === "time", items: [[30, "نص دقيقة"], [60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"]] },
    { k: "points", label: "يوصل", show: K => K.opts.mode !== "last" && K.opts.goal === "points", items: [[200, "200 نقطة"], [400, "400 نقطة"], [800, "800 نقطة"]] },
    { k: "hex", label: "المقالب", show: K => K.opts.mode !== "memory", items: [[1, "شغالة"], [0, "بدون"]] },
  ],
  make: p => Object.assign(p, { look: p.slot, mood: 0, act: null, fly: [], shown: 0 }, fresh()),
  extra: p => ({ score: p.score, run: p.run, hearts: p.hearts, out: p.out, look: p.look, dirs: K.opts.dirs, mode: K.opts.mode }),
  message(p, m) { if (m.t === "move") answer(p, +m.ang || 0); else if (m.t === "look") { p.look = clamp(m.n | 0, 0, 5); K.refresh(); } },
  start: () => begin(), menu: () => idle(), optChanged: k => { tip(); if (k === "place" && window.VIEW && K.phase === "setup") idle(); },
  overlay: w => { const won = K.phase === "won"; $("topBar").style.display = !won && (w === null || w === "pause") ? "block" : "none"; document.body.classList.toggle("won", won); },
  key(code, on) {
    if (!on) return; for (const p of K.players.values()) {
      const m = { 1: { ArrowRight: 0, ArrowUp: 90, ArrowLeft: 180, ArrowDown: -90 }, 2: { KeyD: 0, KeyW: 90, KeyA: 180, KeyS: -90 } }[p.kb]; if (!m || !(code in m)) continue; const a = m[code];
      if (K.opts.dirs !== 8) { answer(p, a); continue; } if (p.half == null) { p.half = a; setTimeout(() => { if (p.half != null) { const q = p.half; p.half = null; answer(p, q); } }, 75); } else { const d = turn(a - p.half), q = Math.abs(d) === 90 ? p.half + d / 2 : a; p.half = null; answer(p, q); }      // two arrow keys together: the corner between them
    }
  },
});
function fresh() { return { score: 0, right: 0, wrong: 0, late: 0, run: 0, best: 0, i: 0, t0: 0, lock: 0, hearts: 3, out: false, outAt: 0, mem: null, hex: null, fever: false, moodT: 0 }; }
const mode = () => K.opts.mode, people = () => K.ordered(), alive = () => people().filter(p => !p.out), playing = () => K.phase === "play" && !K.paused, turn = d => ((d + 540) % 360) - 180;
const gap = n => n < 3 ? 3.1 : n < 4 ? 2.75 : n < 5 ? 2.5 : 2.25, stand = p => { const l = people(); return (Math.max(0, l.indexOf(p)) - (l.length - 1) / 2) * gap(l.length); };      // where a player stands, in metres
const say = (p, text, color, size = 1, small = "") => { const num = /^[+\d]/.test(text); if (!num) floats = floats.filter(f => f.p !== p || /^[+\d]/.test(f.text)); floats.push({ p, text, color, size, small, t: 0 }); };      // one word at a time for everybody; numbers fly away by themselves
function tip() { const t = $("tip"); if (t) t.textContent = MODES[mode()][1]; }
function mood(p, m, secs) { p.mood = m; p.moodT = secs; }

// ------------------------------------------------------------------ the arrows: the same ones for everybody
function deal() {
  const keys = K.opts.dirs === 8 ? Object.keys(ANG) : ["up", "down", "left", "right"], m = mode(); seq = [];
  for (let i = 0; i < 900; i++) {
    const last = seq[i - 1] || {}; let d; do d = pick(keys); while (d === last.d); const r = Math.random(), calm = last.k !== "stop"; let k = "go";
    if (m === "reverse") k = "rev"; else if (m === "traffic") k = r < .3 && calm ? "stop" : "go"; else if (m === "chaos") k = r < .2 && calm ? "stop" : r < .52 ? "rev" : "go"; else if (m === "last" && i > 12) k = r < .1 && calm ? "stop" : r < .28 ? "rev" : "go";
    seq.push({ d, k });
  }
}
const wanted = it => it.k === "stop" ? null : it.k === "rev" ? OPP[it.d] : it.d;
function nearest(a) { let best = "right", far = 999; for (const k of K.opts.dirs === 8 ? Object.keys(ANG) : ["right", "up", "left", "down"]) { const d = Math.abs(turn(a - ANG[k])); if (d < far) { far = d; best = k; } } return best; }
function limit(p) {                                      // how long an arrow waits
  const m = mode(), eight = K.opts.dirs === 8 ? .2 : 0; if (m === "last") return Math.max(.72, 2.4 * Math.pow(.968, p.i)) + eight; const base = K.opts.speed === "ramp" ? Math.max(.8, 2.4 - p.right * .045) : { slow: 2.7, mid: 1.85, fast: 1.2 }[K.opts.speed];
  return base + eight + (m === "reverse" || m === "chaos" ? .25 : 0);      // thinking of the opposite takes a moment
}
const times = r => r >= 20 ? 3 : r >= FEVER ? 2 : r >= 5 ? 1.5 : 1;

// ------------------------------------------------------------------ a round
function idle() { floats = []; comets = []; gt = 0; VIEW.place(K.opts.place === "auto" ? Math.floor(Math.random() * 4) : +K.opts.place); tip(); }
function begin() {
  deal(); floats = []; comets = []; gt = 0; lastSec = -1; joy = quake = 0; for (const p of K.players.values()) Object.assign(p, fresh(), { mood: 0, act: null, fly: [], shown: 0, half: null }); left = K.opts.goal === "time" ? K.opts.time : 0;
  VIEW.place(K.opts.place === "auto" ? Math.floor(Math.random() * 4) : +K.opts.place, true); K.phase = "countdown"; countEnd = performance.now() + 4300; countSec = -1; VO.stop(); VO.say("start", { must: true }); K.overlay(null); K.big(MODES[mode()][0], MODES[mode()][1]); K.refresh();
}
function finish() {
  if (K.phase !== "play") return; K.phase = "won"; const last = mode() === "last", l = people().sort(last ? (a, b) => (b.out ? b.outAt : 1e9) - (a.out ? a.outAt : 1e9) || b.score - a.score : (a, b) => b.score - a.score || b.best - a.best), solo = l.length === 1, tie = !last && !solo && l[0].score === l[1].score;
  const key = "dirsBest" + mode() + K.opts.dirs + (last ? "" : K.opts.speed + K.opts.goal + K.opts[K.opts.goal]), old = +(localStorage.getItem(key) || 0), top = Math.max(...l.map(p => p.score)); if (top > old) localStorage.setItem(key, top); for (const p of l) { p.act = null; p.fly = []; p.hex = null; p.fever = false; mood(p, p === l[0] || (tie && p.score === l[0].score) ? 1 : 0, 99); }
  sfx.end(); K.overlay(null); VIEW.win(l[0]); const title = solo ? (top > old ? "رقم قياسي جديد!" : "انتهى التحدي") : tie ? "تعادل!" : "الفايز: " + l[0].name; K.big(title, many(l[0].score, "نقطة", "نقطتين", "نقاط"), l[0].color);
  const rows = l.map(p => { const n = p.right + p.wrong + p.late; return { color: p.color, name: p.name, note: "صح " + p.right + " · غلط " + p.wrong + " · تأخير " + p.late + " · دقة " + (n ? Math.round(p.right / n * 100) : 0) + "% · أطول سلسلة " + p.best, score: p.score }; });
  rows.push({ color: "#2b1206", name: top > old ? "رقم قياسي جديد!" : "أعلى نتيجة هنا", note: MODES[mode()][0] + " · " + K.opts.dirs + " اتجاهات", score: Math.max(top, old), md: "" }); K.refresh();
  setTimeout(() => { if (K.phase !== "won") return; K.clearMsg(); K.results(title, l[0].color, rows, solo ? (top > old ? l : []) : tie ? l.filter(p => p.score === l[0].score) : [l[0]], solo ? "rec" : ""); VO.finish({ timeup: !last && K.opts.goal === "time", tie, players: l.length, still: () => K.phase === "over" }); }, 5000);
}
function goal() {
  if (K.phase !== "play") return; if (mode() === "last") { const a = alive().filter(K.online); if (!a.length || (people().length > 1 && a.length < 2)) finish(); } else if (K.opts.goal === "points" && people().some(p => p.score >= K.opts.points)) finish();
}

// ------------------------------------------------------------------ right, wrong, late
function award(p, base, word) {
  const m = times(p.run), n = Math.round(base * m); p.score += n; say(p, "+" + n, m > 1 ? "#ffd43b" : "#8dff9e", m > 1 ? 1.25 : 1, word || ""); joy = Math.min(1, joy + .22); K.tell(p, { t: "result", ok: true, pts: n, word: word || "", run: p.run });
  if (p.run >= FEVER && !p.fever) { p.fever = true; sfx.fever(); quake = .5; joy = 1; VIEW.fever(p); say(p, "مشتعل!", "#ff8a2a", 1.5); VO.say("good", { chance: .7, every: 12 }); }
  if (p.run && p.run % HEX_EVERY === 0) hex(p);
}
function right(p) { p.right++; p.run++; p.best = Math.max(p.best, p.run); }
function wrong(p, pts, word, late) {
  p.score = Math.max(0, p.score + pts); if (p.fever) { p.fever = false; VIEW.cold(p); } p.run = 0; say(p, word, "#ff8f8f", .9, pts ? String(pts) : ""); (late ? sfx.late : sfx.bad)(); mood(p, -1, .75); p.act = { k: late ? "late" : "trip", t: clock };
  VO.say(mode() === "memory" ? "forgot" : Math.random() < .6 ? "turn" : "bad", { chance: .3, every: 40 }); K.tell(p, { t: "result", ok: false, late: !!late, pts, word });
  if (mode() !== "last") return; p.hearts--; quake = .35; if (p.hearts > 0) return; p.out = true; p.outAt = gt; p.act = { k: "out", t: clock }; mood(p, -1, 999); sfx.out(); VIEW.out(p); say(p, "خرج!", "#ff6b6b", 1.5); K.tell(p, { t: "out" }); K.refresh(); goal();
}
// The next arrow comes at once. grace: only when the arrow went by itself (time ran out), a move that was already on its way for the old arrow does not count against the new one.
function next(p, grace = 0) { p.i++; p.lock = gt + grace; p.t0 = gt; p.born = clock; }
function answer(p, a) {
  if (!playing() || p.out || gt < p.lock) return; if (mode() === "memory") return recall(p, a);
  const it = seq[p.i], want = wanted(it), got = nearest(a);
  if (want && got === want) {
    right(p); p.act = { k: "hit", d: got, t: clock, kick: p.right % 2 }; p.fly.push({ it, d: got, ok: true, t: clock }); VIEW.strike(p, got); sfx.ok(p.run, p.right % 2); const quick = clamp(1 - (gt - p.t0) / limit(p), 0, 1); award(p, 10 + Math.round(quick * 10) + (it.k === "rev" ? 3 : 0), quick > .72 ? "بسرعة البرق!" : "");
  } else { p.wrong++; p.fly.push({ it, d: got, ok: false, t: clock }); wrong(p, -5, it.k === "stop" ? "قلنا اثبت!" : "رحت " + SAY[got]); }
  next(p); goal();
}
function waiting(p) {
  if (mode() === "memory") return chain(p); if (gt < p.t0) return; const it = seq[p.i], full = limit(p) * (it.k === "stop" ? .85 : 1); if (gt - p.t0 <= full) return;
  if (it.k === "stop") { right(p); p.act = { k: "hold", t: clock }; p.fly.push({ it, d: "up", ok: true, hold: true, t: clock }); sfx.hold(); award(p, 12, "ثبتّ!"); next(p, .2); goal(); return; }      // stood still: that was right
  p.late++; p.fly.push({ it, d: it.d, ok: false, t: clock }); wrong(p, -3, "تأخرت", true); next(p, .2);
}

// ------------------------------------------------------------------ a trick for somebody else, after a long run
function hex(p) {
  const others = alive().filter(q => q !== p && K.online(q)); if (!K.opts.hex || !others.length || mode() === "memory") return; const top = Math.max(...others.map(q => q.score)), q = pick(others.filter(o => o.score === top)), k = pick(Object.keys(HEX)); comets.push({ from: p, to: q, k, t: 0 }); sfx.hex(); say(p, "مقلب!", "#d79bff", 1.1, "على " + q.name);
}
function hexed(c) { const q = c.to; if (q.out || K.phase !== "play") return; q.hex = { k: c.k, until: gt + HEX_SECS, by: c.from.name }; sfx.hit(); quake = Math.max(quake, .3); say(q, HEX[c.k][0] + "!", "#d79bff", 1.3, "من " + c.from.name); VIEW.hexed(q); K.tell(q, { t: "hex", k: c.k, word: HEX[c.k][1] }); }

// ------------------------------------------------------------------ memory: a chain is shown arrow by arrow, then repeated by heart; each one longer than the last
function newChain(p, n, was) { const from = gt + (was ? 1.7 : 0), show = from + 1.3; p.mem = { no: p.mem ? p.mem.no + 1 : 1, n, at: p.i, pos: 0, was, from, show, turn: show + n * SHOW + .25, last: -1, since: 0, said: "" }; p.i += n; }
const memStep = m => gt < m.from ? "was" : gt < m.show ? "soon" : gt < m.turn ? "watch" : "go", memLimit = p => limit(p) * 1.5 + .8;
const memSay = (p, st, text) => { if (p.mem.said === st) return false; p.mem.said = st; K.tell(p, { t: "mem", st, text }); return true; };
function chain(p) {
  if (!p.mem) newChain(p, 3); const m = p.mem, st = memStep(m); if (st === "was") memSay(p, m.was.ok ? "ok" : "fail", m.was.title); else if (st === "soon") { if (memSay(p, "new", "شوفوا الشاشة زين")) sfx.tick(); } else if (st === "watch") { memSay(p, "watch", "احفظ..."); const i = Math.min(m.n - 1, Math.floor((gt - m.show) / SHOW)); if (i !== m.last) { m.last = i; m.born = clock; sfx.show(i); p.act = { k: "hit", d: seq[m.at + i].d, t: clock, soft: true }; } }
  else { if (memSay(p, "go", "دورك! أعد السلسلة")) { sfx.turn(); m.since = gt; m.born = clock; } if (gt - m.since > memLimit(p)) { p.late++; wrong(p, -3, "تأخرت", true); newChain(p, Math.max(3, m.n - 1), { ok: false, title: "تأخرت!", chain: m }); } }
}
function recall(p, a) {
  const m = p.mem; if (!m || memStep(m) !== "go") return; const want = seq[m.at + m.pos].d, got = nearest(a);
  if (got !== want) { p.wrong++; wrong(p, -5, "كان " + SAY[want]); newChain(p, Math.max(3, m.n - 1), { ok: false, title: "غلط!", chain: m }); return; }
  right(p); m.pos++; m.since = gt; m.born = clock; p.act = { k: "hit", d: got, t: clock, kick: m.pos % 2 }; p.fly.push({ it: { d: got, k: "go" }, d: got, ok: true, t: clock }); VIEW.strike(p, got); sfx.ok(m.pos, m.pos % 2);
  if (m.pos < m.n) { K.tell(p, { t: "result", ok: true, pts: 0, word: m.pos + " من " + m.n, run: p.run }); return; } sfx.chain(); award(p, 8 * m.n, "سلسلة كاملة!"); VO.say(Math.random() < .7 ? "memory" : "good", { chance: m.n >= 4 ? .7 : .3, every: 10 }); newChain(p, Math.min(9, m.n + 1), { ok: true, title: "أحسنت!" }); goal();
}

// ------------------------------------------------------------------ time
function tick(dt) {
  clock += dt; joy = Math.max(0, joy - dt * .5); quake = Math.max(0, quake - dt * 2.4); for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.25);
  for (const p of K.players.values()) { p.shown += (p.score - p.shown) * Math.min(1, dt * 10); if (p.moodT > 0 && (p.moodT -= dt) <= 0) p.mood = 0; p.fly = p.fly.filter(f => clock - f.t < .7); if (p.hex && gt > p.hex.until) p.hex = null; }
  if (K.phase === "countdown") {
    const s = Math.ceil((countEnd - performance.now()) / 1000); if (s !== countSec) { countSec = s; if (s <= 3 && s > 0) { K.big(String(s), MODES[mode()][1]); sfx.tick(); if (s === 1) K.send({ t: "recenter" }); } }
    if (performance.now() >= countEnd) { K.phase = "play"; K.big("يلا!"); K.clearMsg(700); sfx.go(); K.overlay(null); K.refresh(); for (const p of K.players.values()) { p.t0 = gt; p.born = clock; } }
  }
  if (!playing()) return; gt += dt; for (const c of comets) { c.t += dt / .6; if (c.t >= 1) hexed(c); } comets = comets.filter(c => c.t < 1); for (const p of K.players.values()) if (!p.out && K.online(p) && K.phase === "play") waiting(p); if (K.phase !== "play") return;
  if (mode() === "last") { goal(); return; } if (K.opts.goal !== "time") { left += dt; return; } left -= dt; const s = Math.ceil(left); if (s === 10 && K.opts.time > 20) VO.say("ten", { chance: .03, every: 25 }); if (s <= 5 && s > 0 && s !== lastSec) { lastSec = s; sfx.tick(); } if (left <= 0) { left = 0; finish(); }
}
