// يمين يسار!: a tall lane for everybody, and in it one very big arrow inside a ring of time. The finger on the phone goes where the arrow points, the faster the more points.
// The lanes are a flat picture that is read from the other end of the room, the way they were in the beginning (1 January 2027): no figures in them, only the player's own head beside the name, no tricks on the others.
// The place behind them, a dance floor at night where the characters dance the arrows, is for the menu and the winners.
import { game, TAU } from "./pickkit.js?v=1798809820";
export const ANG = { right: 0, ur: 45, up: 90, ul: 135, left: 180, dl: -135, down: -90, dr: -45 }, OPP = { right: "left", left: "right", up: "down", down: "up", ur: "dl", dl: "ur", ul: "dr", dr: "ul" };
const SAY = { right: "يمين", left: "يسار", up: "فوق", down: "تحت", ur: "فوق يمين", ul: "فوق يسار", dr: "تحت يمين", dl: "تحت يسار" };
const MODES = { classic: ["مع السهم", "اسحبوا باتجاه السهم"], reverse: ["عكس السهم", "اسحبوا عكس السهم!"], traffic: ["إشارة المرور", "أخضر: اسحبوا · أحمر: اثبتوا"], memory: ["ذاكرة", "احفظوا السلسلة وأعيدوها"], chaos: ["خلطة", "أخضر معه · برتقالي عكسه · أحمر اثبتوا"], last: ["آخر واحد", "3 قلوب، والأسهم تسرع أكثر وأكثر"] };
const GOAL = 300, SHOW = .6, FEVER = 10, SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760], FOUR = ["right", "up", "left", "down"];
const FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", TEXT = "Tajawal, 'Segoe UI', sans-serif", DARK = "#0d0922", HEAD = [[.78, 0], [.1, -.66], [.1, -.28], [-.72, -.28], [-.72, .28], [.1, .28], [.1, .66]];

export default async function () {
  let K = null, run = 0, seq = [], gt = 0, clock = 0, left = 0, joy = 0, quake = 0, floats = [], winners = [], done = false, on = false;
  const mode = () => K.opts.mode, race = () => mode() !== "last" && K.opts.len === "p", people = () => K.team, alive = () => people().filter(p => !p.out), playing = () => K.phase === "play" && !K.paused && !done, turn = d => ((d + 540) % 360) - 180, now = () => performance.now();
  const fresh = () => ({ right: 0, wrong: 0, late: 0, run: 0, best: 0, i: 0, t0: 0, born: 0, hearts: 3, out: false, outAt: 0, mem: null, fever: false, auto: false, react: 0, fly: [], shown: 0, multWas: 1, multAt: 0, bot1: null, mood: "", moodTo: 0 });
  const X = await game({
    air: ["hum", .35], game: "directions", title: "يمين يسار!", people: "1–6 لاعبين", min: 1, max: 6, bots: true,
    steps: [["swipe", "اسحبوا باتجاه السهم", "من أي مكان بشاشة الجوال"], ["watch", "الأسرع ياخذ أكثر", "والسلسلة الطويلة تضاعف"], ["tap", "انتبهوا!", "الغلط والتأخير ينقصون"]],
    opts: [
      { k: "mode", label: "اللعبة", items: Object.entries(MODES).map(([k, v]) => [k, v[0]]) },
      { k: "dirs", label: "الأسهم", items: [[4, "4 اتجاهات"], [8, "8 مع المائل"]] },
      { k: "speed", label: "السرعة", show: K => K.opts.mode !== "last", items: [["slow", "هادية"], ["mid", "متوسطة"], ["fast", "سريعة"], ["ramp", "تسرع شوي شوي"]] },
      { k: "len", label: "المدة", show: K => K.opts.mode !== "last", items: [[30, "نص دقيقة"], [60, "دقيقة"], [120, "دقيقتين"], ["p", "أول من يوصل 300"]] },
    ], defaults: { mode: "classic", dirs: 4, speed: "mid", len: 60 },
    make: p => Object.assign(p, fresh()), extra: p => ({ run: p.run, hearts: p.hearts, out: p.out }), message(p, m) { if (m.t === "act" && m.k === "mv" && ANG[m.d] !== undefined) answer(p, m.d, K.when(m)); },
    menu, play, clean, podium: [0, .16, .4], optChanged: () => tip(), spot: (p, i, n) => ({ at: [(i - (n - 1) / 2) * Math.min(1.3, 4.9 / n) - (K && K.phase === "setup" ? .45 : 0), .16, 2.3 - (n > 4 ? i % 2 : 0) * .7], act: p.ready && !p.bot ? undefined : follow }),
  }), { S, G, THREE, Ease, Acts } = X; K = X.K; const tip = () => K.note(MODES[mode()][1]);

  // ------------------------------------------------------------------ the sounds: a right answer rises with the run
  const L = Snd.play, tune = Snd.run, fx = {
    ok: (s, k) => { const f = SCALE[Math.min(s, SCALE.length - 1)]; Snd.tone(f, f * 1.5, .13, "triangle", .13); Snd.noise(.11, k ? 900 : 2600, k ? 260 : 700, .22, "bandpass"); if (k) Snd.tone(170, 70, .12, "sine", .3); },
    bad: () => L.no(.8), late: () => Snd.tone(380, 170, .32, "triangle", .1), hold: () => tune([659, 880, 1175], .06, "sine", .12, .2), show: n => Snd.tone(660 + n * 70, 660 + n * 70, .12, "sine", .13), turn: () => tune([784, 1047], .08, "triangle", .13, .14),
    fever: () => { Snd.noise(.5, 400, 3000, .16, "bandpass"); tune([523, 784, 1047, 1319], .06, "sawtooth", .045, .16); L.fire(.8); }, out: () => L.aww(.8), chain: () => { tune([784, 988, 1175, 1568], .07, "triangle", .13, .2); if (Snd.since("clap") > 4) L.clap(.6); },
  };
  const cheer = (group, o) => { try { VO.say(group, o); } catch (_) { void _; } };
  const shout = (p, text, color, size = 1, small = "") => { floats = floats.filter(f => f.p !== p); floats.push({ p, text, color, size, small, t: 0 }); };      // one word at a time for everybody
  const look = (p, mood, secs) => { p.mood = mood; p.moodTo = clock + secs; };

  // ------------------------------------------------------------------ the arrows: the same ones for everybody
  function deal() {
    const keys = K.opts.dirs === 8 ? Object.keys(ANG) : FOUR, m = mode(); seq = [];
    for (let i = 0; i < 900; i++) {
      const last = seq[i - 1] || {}; let d; do d = pick(keys); while (d === last.d); const r = Math.random(), calm = last.k !== "stop"; let k = "go";
      if (m === "reverse") k = "rev"; else if (m === "traffic") k = r < .3 && calm ? "stop" : "go"; else if (m === "chaos") k = r < .2 && calm ? "stop" : r < .52 ? "rev" : "go"; else if (m === "last" && i > 12) k = r < .1 && calm ? "stop" : r < .28 ? "rev" : "go";
      seq.push({ d, k });
    }
  }
  const wanted = it => it.k === "stop" ? null : it.k === "rev" ? OPP[it.d] : it.d;
  function limit(p) {                                      // how long an arrow waits
    const m = mode(), eight = K.opts.dirs === 8 ? .2 : 0; if (m === "last") return Math.max(.72, 2.4 * Math.pow(.968, p.i)) + eight; const base = K.opts.speed === "ramp" ? Math.max(.8, 2.4 - p.right * .05) : { slow: 2.6, mid: 1.75, fast: 1.15 }[K.opts.speed];
    return base + eight + (m === "reverse" || m === "chaos" ? .25 : 0);      // thinking of the opposite takes a moment
  }
  const times = r => r >= 20 ? 3 : r >= FEVER ? 2 : r >= 5 ? 1.5 : 1;

  // ------------------------------------------------------------------ a round
  async function play(team) {
    const my = ++run; done = false; winners = []; deal(); floats = []; parts = []; waves = []; gt = joy = quake = 0; for (const p of team) Object.assign(p, fresh()); left = +K.opts.len || 0; faces(team);
    S.offset(0, 0, true); S.handheld(.5); S.cut([0, 3.1, 11.2], [0, 2.5, -1], 40); S.glide([0, 2.6, 9], [0, 2.3, -1], 40, 1.6); team.forEach(p => { if (p.fig) p.fig.feel("joy", 2); }); K.ribbon(MODES[mode()][0], MODES[mode()][1], 1800); for (const p of team) K.tell(p, { t: "q", k: "pad", d: K.opts.dirs, m: mode(), ti: MODES[mode()][0], tx: MODES[mode()][1] });
    await S.wait(2.1); if (my !== run) return; flat(true); K.clock("", MODES[mode()][0]); await S.wait(.5); if (my !== run) return;
    K.count(() => { if (my !== run) return; for (const p of K.team) { p.t0 = gt; p.born = clock; const [x, y] = heart0(p); wave(x, y, p.color, 1.3); } }, "يلا!");
  }
  function clean() { run++; done = false; winners = []; flat(false); floats = []; parts = []; waves = []; for (const p of K.players.values()) { p.fly = []; p.fever = false; } }
  async function finish() {
    if (done || K.phase !== "play") return; done = true; const my = run, last = mode() === "last", l = [...people()].sort(last ? (a, b) => (b.out ? b.outAt : 1e9) - (a.out ? a.outAt : 1e9) || b.score - a.score : (a, b) => b.score - a.score || b.best - a.best); if (!l.length) return K.toMenu(); const solo = l.length === 1, held = p => Math.max(1, Math.round(p.out ? p.outAt : gt)), val = last ? held : p => p.score, top = Math.max(...l.map(val)), tie = !last && !solo && l[0].score === l[1].score;
    const key = "dirsBest" + mode() + K.opts.dirs + (last ? "secs" : K.opts.speed + (race() ? "points" + GOAL : "time" + K.opts.len)), old = +(localStorage.getItem(key) || 0), rec = top > old; if (rec) try { localStorage.setItem(key, top); } catch (_) { void _; }
    for (const p of l) { p.fly = []; p.fever = false; K.tell(p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" }); } winners = top > 0 || last ? tie ? l.filter(p => p.score === top) : [l[0]] : []; K.clock(null); L.tada(); S.soon(.42, () => L.cheer(.9));
    for (let i = 0; i < 6; i++) S.soon(.01 + i * .42, () => { if (my !== run) return; for (const p of winners) { const [x, y] = heart0(p); burst(x, y, i % 2 ? "#ffd43b" : p.color, 80, 1.5); wave(x, y, p.color, 2); } }); await S.wait(3); if (my !== run) return; flat(false); K.flash("#fff", .5, 300);
    const acc = p => p.right >= 8 ? p.right / (p.right + p.wrong + p.late) : 0, best = X.most("best", 5), sure = X.most(acc, .85), R = l.filter(p => p.right >= 8).sort((a, b) => a.react / a.right - b.react / b.right)[0];
    X.over({ rows: l.map((p, i) => ({ p, score: last ? held(p) + " ث" : p.score, place: last ? i + 1 : undefined, note: "صح " + p.right + " · غلط " + p.wrong + (p.late ? " · تأخير " + p.late : "") })), tie, title: last && !solo ? wins(l[0].name) : undefined, sub: top > 0 ? last ? (rec ? "رقم قياسي جديد: صمدتوا " + secs(top) : "أطول صمود هنا " + secs(old)) : rec ? "رقم قياسي جديد: " + points(top) : "أعلى نتيجة هنا " + points(old) : "", prize: solo ? rec && top > 0 : undefined,
      awards: [X.award("🔥", "أطول سلسلة", best, best && best.best + " ورا بعض"), X.award("🎯", "الأدق", sure, sure && Math.round(acc(sure) * 100) + "%"), mode() !== "memory" && X.award("⚡", "أسرع إصبع", R, R && (R.react / R.right).toFixed(1) + " ثانية")] });
  }
  const secs = n => arNum(n, "ثانية", "ثانيتين", "ثواني", "ثانية"), points = n => arNum(n, "نقطة", "نقطتين", "نقاط", "نقطة");
  function goal() {
    if (!playing()) return; if (mode() === "last") { const a = alive().filter(p => !K.away(p)); if (!a.length || (people().length > 1 && a.length < 2)) finish(); } else if (race() && people().some(p => p.score >= GOAL)) finish();
  }

  // ------------------------------------------------------------------ right, wrong, late
  function award(p, base, word) {
    const m = times(p.run), n = Math.round(base * m); p.score += n; if (mode() === "last") shout(p, word || "صح!", m > 1 ? "#ffd43b" : "#8dff9e"); else shout(p, "+" + n, m > 1 ? "#ffd43b" : "#8dff9e", m > 1 ? 1.2 : 1, word === "بسرعة البرق!" ? "" : word || ""); joy = Math.min(1, joy + .22); K.tell(p, { t: "f", k: "ok", pts: mode() === "last" ? 0 : n, word: word || "صح!", run: p.run }); look(p, "joy", .7);
    if (p.run && p.run % FEVER === 0 && mode() !== "memory") { p.fever = true; fx.fever(); quake = .5; joy = 1; const [x, y] = heart0(p); wave(x, y, "#ffd43b", 1.6); burst(x, y, "#ffd43b", 70, 1.3); shout(p, p.run + " ورا بعض!", "#ffb02a", 1, mode() === "last" ? "" : "+" + n); cheer("good", { chance: .7, every: 12 }); }
  }
  function right(p) { p.right++; p.run++; p.best = Math.max(p.best, p.run); }
  function wrong(p, pts, word, late) {
    p.score = Math.max(0, p.score + pts); p.fever = false; p.run = 0; const [x, y] = heart0(p); burst(x, y, "#ff4d6d", 18, .6); shout(p, word, "#ff8f8f", .9, pts && mode() !== "last" ? String(pts) : ""); (late ? fx.late : fx.bad)(); look(p, late ? "wow" : "sad", .9);
    cheer(mode() === "memory" ? "forgot" : Math.random() < .6 ? "turn" : "bad", { chance: .3, every: 40 }); K.tell(p, { t: "f", k: "no", late: late ? 1 : 0, pts: mode() === "last" ? 0 : pts, word });
    if (mode() !== "last") return; p.hearts--; quake = .35; K.refresh(); if (p.hearts > 0) return; p.out = true; p.outAt = gt; fx.out(); burst(x, y, "#ff4d6d", 70, 1.2); wave(x, y, "#ff4d6d", 1.6); shout(p, "خلصت القلوب!", "#ff6b6b", 1.1); K.tell(p, { t: "q", k: "note", ti: "خلصت القلوب!", tx: "شجّعوا الباقين" }); goal();
  }
  // The next arrow comes at once. auto: it came by itself (the time was over)
  function next(p, auto) { p.i++; p.auto = !!auto; p.t0 = gt; p.born = clock; }
  // w: when the finger did it, in the TV's time. What was done before the new arrow could be seen was meant for the one before: it does not count
  function answer(p, d, w = now()) {
    if (!playing() || p.out || !K.team.includes(p)) return; if (K.opts.dirs !== 8 && !FOUR.includes(d)) return; if (mode() === "memory") return recall(p, d); const at = gt - clamp((now() - w) / 1000, 0, .8); if (at < p.t0 + (p.auto ? .16 : .06)) return;
    const it = seq[p.i], want = wanted(it);
    if (want && d === want) {
      right(p); p.react += at - p.t0; p.fly.push({ it, d, ok: true, t: clock }); strike(p, d); fx.ok(p.run, p.right % 2); const quick = clamp(1 - (at - p.t0) / limit(p), 0, 1); award(p, 10 + Math.round(quick * 10) + (it.k === "rev" ? 3 : 0), quick > .72 ? "بسرعة البرق!" : "");
    } else { p.wrong++; p.fly.push({ it, d, ok: false, t: clock }); wrong(p, -8, it.k === "stop" ? "قلنا اثبتوا!" : "هذا " + SAY[d]); }
    next(p); goal();
  }
  function waiting(p) {
    if (mode() === "memory") return chain(p); const it = seq[p.i], full = limit(p) * (it.k === "stop" ? .85 : 1); if (gt - p.t0 <= full) return;
    if (it.k === "stop") { right(p); p.react += full; const [x, y] = heart0(p); wave(x, y, COL.go); burst(x, y, COL.go, 20, .7); p.fly.push({ it, d: "up", ok: true, hold: true, t: clock }); fx.hold(); award(p, 12, "ثبتّوا!"); next(p, true); goal(); return; }      // stood still: that was right
    p.late++; p.fly.push({ it, d: it.d, ok: false, t: clock }); wrong(p, -5, "تأخرتوا", true); next(p, true);
  }

  // ------------------------------------------------------------------ memory: a chain is shown arrow by arrow, then repeated by heart; each one longer than the last
  function newChain(p, n, was) { const from = gt + (was ? 1.7 : 0), show = from + 1.3; p.mem = { no: p.mem ? p.mem.no + 1 : 1, n, at: p.i, pos: 0, was, from, show, turn: show + n * SHOW + .25, last: -1, since: 0, said: "" }; p.i += n; }
  const memStep = m => gt < m.from ? "was" : gt < m.show ? "soon" : gt < m.turn ? "watch" : "go", memLimit = p => limit(p) * 1.5 + .8;
  const memSay = (p, st, text) => { if (p.mem.said === st) return false; p.mem.said = st; K.tell(p, { t: "f", k: "mem", st, text }); return true; };
  function chain(p) {
    if (!p.mem) newChain(p, 3); const m = p.mem, st = memStep(m); if (st === "was") memSay(p, m.was.ok ? "ok" : "fail", m.was.title); else if (st === "soon") { if (memSay(p, "new", "شوفوا الشاشة زين")) sfx.tick(); } else if (st === "watch") { memSay(p, "watch", "احفظوا.."); const i = Math.min(m.n - 1, Math.floor((gt - m.show) / SHOW)); if (i !== m.last) { m.last = i; m.born = clock; fx.show(i); } }
    else { if (memSay(p, "go", "دوركم! أعيدوا السلسلة")) { fx.turn(); m.since = gt; m.born = clock; } if (gt - m.since > memLimit(p)) { p.late++; wrong(p, -5, "تأخرتوا", true); newChain(p, Math.max(3, m.n - 1), { ok: false, title: "تأخرتوا!", chain: m }); } }
  }
  function recall(p, d) {
    const m = p.mem; if (!m || memStep(m) !== "go") return; const want = seq[m.at + m.pos].d;
    if (d !== want) { p.wrong++; wrong(p, -8, "كان " + SAY[want]); newChain(p, Math.max(3, m.n - 1), { ok: false, title: "غلط!", chain: m }); return; }
    right(p); m.pos++; m.since = gt; m.born = clock; p.fly.push({ it: { d, k: "go" }, d, ok: true, t: clock }); strike(p, d); fx.ok(m.pos, m.pos % 2); look(p, "joy", .6);
    if (m.pos < m.n) { K.tell(p, { t: "f", k: "ok", pts: 0, word: m.pos + " من " + m.n, run: p.run }); return; } fx.chain(); award(p, 8 * m.n, "سلسلة كاملة!"); cheer(Math.random() < .7 ? "memory" : "good", { chance: m.n >= 4 ? .7 : .3, every: 10 }); newChain(p, Math.min(9, m.n + 1), { ok: true, title: "أحسنتوا!" }); goal();
  }
  // computer players: a little slower than a good player, and sometimes wrong
  function think(p) {
    if (mode() === "memory") { const m = p.mem; if (!m || memStep(m) !== "go" || !m.since) return; const k = m.no + "/" + m.pos; if (!p.bot1 || p.bot1.k !== k) p.bot1 = { k, at: gt + rnd(.5, .95) }; if (gt >= p.bot1.at) { const d = seq[m.at + m.pos].d; recall(p, Math.random() < .93 - m.pos * .015 ? d : OPP[d]); } return; }
    const it = seq[p.i]; if (!p.bot1 || p.bot1.k !== p.i) { const ok = Math.random() < (it.k === "go" ? .93 : .87), w = wanted(it), full = limit(p); p.bot1 = { k: p.i, at: p.t0 + Math.max(.45, full * rnd(.34, .74)) + (Math.random() < .03 ? full : 0), d: ok ? w : w ? pick(FOUR.filter(d => d !== w)) : pick(FOUR) }; } if (p.bot1.d && gt >= p.bot1.at) { const d = p.bot1.d; p.bot1.d = null; answer(p, d); }
  }

  // ------------------------------------------------------------------ time
  function update(dt) {
    if (!on) return stage(dt); clock += dt; joy = Math.max(0, joy - dt * .5); quake = Math.max(0, quake - dt * 2.4); for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.25); for (const p of K.team) { p.shown += (p.score - p.shown) * Math.min(1, dt * 10); p.fly = p.fly.filter(f => clock - f.t < .7); }
    if (playing()) { gt += dt; for (const p of [...K.team]) if (!p.out && !K.away(p) && playing()) { waiting(p); if (p.bot && playing() && !p.out) think(p); } } if (playing()) { const last = mode() === "last"; if (last) goal(); else if (!race()) { const s0 = Math.ceil(left); left = Math.max(0, left - dt); if (Math.ceil(left) === 10 && s0 === 11 && K.opts.len > 20) cheer("ten", { chance: .03, every: 25 }); if (left <= 0) finish(); } } sign0(); picture(dt); pace(dt);
  }
  function sign0() {                                     // the clock at the top, the same one as in all the games
    if (done || K.phase !== "play") return; const t = MODES[mode()][0]; if (mode() === "last") { const n = alive().length; K.clock("", t + " · " + (people().length > 1 ? "باقي " + n : "المستوى " + (1 + Math.floor(Math.max(0, ...people().map(p => p.i)) / 10)))); } else if (!race()) { const s = Math.ceil(left); K.clock(s, t, s <= 5); } else K.clock("", t + " · أول من يوصل " + GOAL);
  }

  // ------------------------------------------------------------------ the flat picture: a sky (small, drawn large) and the lanes
  document.head.insertAdjacentHTML("beforeend", '<style>#flat{position:fixed;inset:0;background:#0d0922;visibility:hidden;opacity:0;transition:opacity .25s,visibility 0s .25s}#flat.on{visibility:visible;opacity:1;transition:opacity .25s}#flat canvas{position:absolute;inset:0;width:100%;height:100%;display:block}body.flat .vig{display:none}#clock{flex-direction:row;gap:calc(var(--u)*.9)}</style>'); $("c").insertAdjacentHTML("afterend", '<div id="flat"><canvas></canvas><canvas></canvas></div>');
  const [skyC, laneC] = $("flat").children, sky = skyC.getContext("2d"), ctx = laneC.getContext("2d"), draw3 = S.draw; skyC.width = 192; skyC.height = 108; let W = 1, H = 1, U = 1, HD = 1, Q = 1, hue = 262;
  function flat(v) { if (v === on) return; on = v; $("flat").classList.toggle("on", v); document.body.classList.toggle("flat", v); if (v) { clock = 10; resize(); picture(0); setTimeout(() => { if (on) S.draw = () => {}; }, 300); } else S.draw = draw3; }      // while the lanes are there nobody sees the scene: it is not drawn
  function resize() { W = innerWidth; H = innerHeight; U = Math.min(W / 1280, H / 720); HD = Math.min(devicePixelRatio || 1, 1.5) * Q; laneC.width = Math.round(W * HD); laneC.height = Math.round(H * HD); shapes.clear(); }
  addEventListener("resize", () => { if (on) { resize(); picture(0); } });
  // a slow TV gets a slightly coarser picture instead of a jerky one
  let mean = 1 / 60, slow = 0; function pace(dt) { if (document.hidden || !playing()) return; mean += (dt - mean) * .06; if (mean > 1 / 38 && Q > .55) { slow += dt; if (slow > 2) { slow = 0; mean = 1 / 60; Q -= .2; resize(); } } else slow = 0; }
  const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, VEC = d => [Math.cos(ANG[d] * Math.PI / 180), -Math.sin(ANG[d] * Math.PI / 180)];      // on the screen: y down
  const stars = Array.from({ length: 170 }, () => ({ a: Math.random() * 7, z: Math.random() })), clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: .3 + Math.random() * .3, s: Math.random() * 6, h: [0, 40, -35, 70, 20][i] }));
  function space(dt, t) {                                // clouds of colour and stars that fly faster the better it goes
    hue = 268 + Math.sin(t * .06) * 46; const g = sky, w = 192, h = 108; g.globalCompositeOperation = "source-over"; g.fillStyle = `hsl(${hue},58%,${7 + joy * 5}%)`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
    for (const o of clouds) { const x = (o.x + Math.sin(t * .07 + o.s) * .2) * w, y = (o.y + Math.cos(t * .05 + o.s) * .2) * h, r = o.r * w, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `hsla(${hue + o.h},80%,55%,${.15 + joy * .13})`); q.addColorStop(1, "hsla(0,0%,0%,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    const speed = .09 + joy * .8 + (K.phase === "play" ? .12 : 0), far = Math.max(W, H) * .7; ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    for (const s of stars) { s.z += dt * speed * (.3 + s.z); if (s.z > 1.2) { s.z = .02; s.a = Math.random() * 7; } const d = s.z * s.z * far, c = Math.cos(s.a), q = Math.sin(s.a), l = (2 + speed * 40 * s.z) * U; ctx.strokeStyle = `hsla(${hue + 50},90%,86%,${Math.min(1, s.z * 1.3)})`; ctx.lineWidth = (1 + s.z * 2) * U; ctx.beginPath(); ctx.moveTo(W / 2 + c * d, H / 2 + q * d); ctx.lineTo(W / 2 + c * (d - l), H / 2 + q * (d - l)); ctx.stroke(); } ctx.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------------ sparks, waves, flames
  let parts = [], waves = [];
  function burst(x, y, c, n = 34, power = 1, dir) { for (let i = 0; i < n && parts.length < 700; i++) { let a = Math.random() * TAU, s = (180 + Math.random() * 420) * power * U; if (dir) { a = Math.atan2(dir[1], dir[0]) + (Math.random() - .5) * 1.1; s *= 1.3; } parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .6, max: 1.1, c: Math.random() < .3 ? "#ffffff" : c, r: (2 + Math.random() * 4.5) * U, g: 300 * U }); } }
  function wave(x, y, c, size = 1, from = 40 * U) { waves.push({ x, y, c, t: 0, size, from }); } const flame = (x, y, w) => parts.push({ x: x + (Math.random() - .5) * w, y, vx: (Math.random() - .5) * 40 * U, vy: -(120 + Math.random() * 170) * U, life: .7, max: .7, c: Math.random() < .5 ? "#ffd43b" : "#ff6b00", r: (4 + Math.random() * 7) * U, g: -60 * U });
  function strike(p, d) { const [x, y] = heart0(p); burst(x, y, p.color, 34, 1, VEC(d)); wave(x, y, p.color); }
  function sparks(dt) {
    ctx.globalCompositeOperation = "lighter"; for (const p of parts) { p.life -= dt; if (p.life <= 0) continue; p.vy += p.g * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.4 + p.life / p.max), 0, TAU); ctx.fill(); } parts = parts.filter(p => p.life > 0);
    for (const w of waves) { w.t += dt; const u = w.t / .6; if (u >= 1) continue; ctx.globalAlpha = 1 - u; ctx.strokeStyle = w.c; ctx.lineWidth = 9 * U * (1 - u); ctx.beginPath(); ctx.arc(w.x, w.y, w.from + w.t * 420 * w.size * U, 0, TAU); ctx.stroke(); } waves = waves.filter(w => w.t < .6); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------------ small things to draw
  function word(t, x, y, s, col, o = {}) { const f = () => { ctx.font = (o.bold || "") + " " + s + "px " + (o.font || FONT); }; f(); if (o.max) { const w = ctx.measureText(t).width; if (w > o.max) { s *= o.max / w; f(); } } ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { ctx.lineJoin = "round"; ctx.lineWidth = o.edge || s * .2; ctx.strokeStyle = o.ink || "rgba(13,9,34,.9)"; ctx.strokeText(t, x, y); } ctx.fillStyle = col; ctx.fillText(t, x, y); }
  const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }, ring = (x, y, r, w, c, a0 = 0, a1 = TAU) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); }, ball = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  function fire(x, y, s) { s *= 1 + Math.sin(clock * 15 + x) * .07; ctx.fillStyle = "#ff6a1a"; ctx.beginPath(); ctx.moveTo(x, y - 17 * s); ctx.bezierCurveTo(x + 16 * s, y - 4 * s, x + 15 * s, y + 15 * s, x, y + 15 * s); ctx.bezierCurveTo(x - 15 * s, y + 15 * s, x - 15 * s, y, x - 7 * s, y - 7 * s); ctx.bezierCurveTo(x - 5 * s, y - s, x + s, y - 5 * s, x, y - 17 * s); ctx.fill(); ctx.fillStyle = "#ffd43b"; ctx.beginPath(); ctx.ellipse(x, y + 8 * s, 6 * s, 7 * s, 0, 0, TAU); ctx.fill(); }
  function heart(x, y, s, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + s * .9); ctx.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .9, y - s * 1.15, x, y - s * .45); ctx.bezierCurveTo(x + s * .9, y - s * 1.15, x + s * 1.5, y - s * .1, x, y + s * .9); ctx.fill(); }
  function crown(x, y, s, turn = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.lineJoin = "round"; ctx.lineWidth = s * .22; ctx.strokeStyle = DARK; ctx.fillStyle = "#ffd43b"; ctx.beginPath(); [[-1, .7], [-1.15, -.45], [-.5, .05], [0, -.85], [.5, .05], [1.15, -.45], [1, .7]].forEach(([a, b], i) => ctx[i ? "lineTo" : "moveTo"](a * s, b * s)); ctx.closePath(); ctx.stroke(); ctx.fill(); for (const [a, b, c] of [[-1.15, -.5, "#ff6b81"], [0, -.9, "#4dabf7"], [1.15, -.5, "#51cf66"]]) ball(a * s, b * s, s * .2, c); ctx.restore(); }
  // the player's own head: small beside the name, large in the ring before it starts and at the end
  const heads = new Map(), headOf = (p, mood, px) => { const k = p.look + "/" + mood + "/" + px; let i = heads.get(k); if (!i) { if (heads.size > 80) heads.clear(); i = new Image(); i.src = Mochi.face(p.look, mood, px); heads.set(k, i); } return i; };
  function faces(team) { for (const p of team) { for (const m of ["happy", "joy", "sad"]) headOf(p, m, 120); headOf(p, "happy", 320); } }
  function face(p, x, y, r, mood, big) { const i = headOf(p, mood, big ? 320 : 120); if (!big) { ball(x, y, r, Faces.mix(p.color, "#fff4e4", .55)); ring(x, y, r, r * .11, p.color); } if (i.complete && i.naturalWidth) ctx.drawImage(i, x - r, y - r, r * 2, r * 2); }
  // fat and round-cornered: read from the other end of the room. Drawn once with its light around it, and then only turned and moved
  const shapes = new Map(); function shape(r, col) {
    const n = Math.max(8, Math.round(r * HD)), key = n + col; let c = shapes.get(key); if (c) return c; if (shapes.size > 60) shapes.clear(); c = document.createElement("canvas"); c.width = c.height = Math.ceil(n * 2.5); const g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.lineJoin = "round"; g.beginPath(); HEAD.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a * n, b * n)); g.closePath();
    g.fillStyle = g.strokeStyle = col; g.lineWidth = n * .13; g.shadowColor = col; g.shadowBlur = n * .3; g.stroke(); g.shadowBlur = 0; g.fill(); g.stroke(); shapes.set(key, c); return c;
  }
  function arrow(x, y, r, deg, col, o = {}) { const size = o.of || r, c = shape(size, col), k = r / size / HD; ctx.save(); ctx.translate(x, y); ctx.rotate(-deg * Math.PI / 180 + (o.turn || 0)); ctx.scale(k, k); if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha; ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); }
  const tag = (x, y, r, text, col) => { const h = r * .36; ctx.font = h * .8 + "px " + FONT; const w = Math.min(r * 1.9, ctx.measureText(text).width + h); box(x - w / 2, y - h / 2, w, h, h / 2, col); word(text, x, y + h * .05, h * .78, "#fff", { edge: 0, max: w - h * .4 }); };

  // ------------------------------------------------------------------ where everything of a player stands. The first one is on the right, like the writing
  function place(p) {
    const l = people(), n = Math.max(1, l.length), g = (n > 4 ? 10 : 16) * U, y = 88 * U, h = H - y - 16 * U, w = Math.min((n < 2 ? 560 : n < 3 ? 500 : 430) * U, (W - 28 * U - g * (n - 1)) / n), all = w * n + g * (n - 1), i = Math.max(0, l.indexOf(p)), r = Math.min(w / 2 - 15 * U, (h - 186 * U) / 2), x = W / 2 + all / 2 - w - i * (w + g), free = h - 184 * U - r * 2;
    return { x, y, w, h, r, cx: x + w / 2, cy: y + 128 * U + free * .58 + r };
  }
  const heart0 = p => { const q = place(p); return [q.cx, q.cy]; };
  function lane(p, lead) {
    const q = place(p), c = p.color, off = K.away(p), win = done && winners.includes(p), R = 26 * U, hot = p.run >= 5 && !p.out && !done, bad = p.fly.find(f => !f.ok && clock - f.t < .26), dx = bad ? Math.sin((clock - bad.t) * 48) * 12 * U * (1 - (clock - bad.t) / .26) : 0;
    ctx.save(); ctx.translate(dx, 0); ctx.globalAlpha = !win && (off || p.out || done) ? .42 : 1;
    if (hot || win) { const s = p.fever || win, pulse = s ? .5 + .5 * Math.sin(clock * 12) : 0; ctx.save(); ctx.strokeStyle = s ? (pulse > .5 ? "#ffd43b" : "#ff922b") : c; for (const [lw, a] of [[30, .1], [18, .14], [8, .3]]) { ctx.globalAlpha = a * (s ? 1 + pulse * .5 : 1); ctx.lineWidth = lw * U; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.stroke(); } ctx.restore(); }
    const g = ctx.createLinearGradient(0, q.y, 0, q.y + q.h); g.addColorStop(0, "rgba(255,255,255,.13)"); g.addColorStop(1, "rgba(255,255,255,.04)"); box(q.x, q.y, q.w, q.h, R, "rgba(13,9,34,.42)"); box(q.x, q.y, q.w, q.h, R, g); ctx.strokeStyle = hot || win ? c : "rgba(255,255,255,.14)"; ctx.lineWidth = 2.5 * U; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, R); ctx.clip(); ctx.fillStyle = c; ctx.fillRect(q.x, q.y, q.w, 10 * U); ctx.restore();
    // the head and the name; the best one wears the crown
    const hr = 25 * U, room = q.w - 34 * U - hr * 2; let s = 30 * U; ctx.font = s + "px " + FONT; let w = ctx.measureText(p.name).width; if (w > room) { s *= room / w; w = room; } const hx = q.cx + (hr * 2 + 8 * U + w) / 2 - hr, ny = q.y + 42 * U, mood = p.out ? "sad" : win ? "joy" : clock < p.moodTo ? p.mood : p.run >= 5 ? "joy" : "happy"; face(p, hx, ny + Math.sin(clock * 2.4 + p.slot) * 1.2 * U, hr, mood); word(p.name, hx - hr - 8 * U - w / 2, ny + 2 * U, s, "#fff", { edge: 0 }); if (lead) crown(hx + 2 * U, ny - 25 * U + Math.sin(clock * 5) * 2 * U, 12 * U, .1 + Math.sin(clock * 5) * .1);
    // the points, and beside them what a long run multiplies
    const pts = String(done ? p.score : Math.round(p.shown)), m = times(p.run), hearts = mode() === "last"; if (hearts) for (let i = 0; i < 3; i++) heart(q.cx + (1 - i) * 50 * U, q.y + 99 * U, 19 * U * (i < p.hearts && p.hearts === 1 ? 1 + Math.sin(clock * 9) * .09 : 1), i < p.hearts ? "#ff4f6d" : "rgba(255,255,255,.16)"); else { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 20 * U * HD; word(pts, q.cx, q.y + 99 * U, 58 * U, "#fff", { edge: 0, max: q.w * .7 }); ctx.restore(); }
    if (m > 1 && !done && !hearts) { ctx.font = 58 * U + "px " + FONT; const k = 1 + clamp(1 - (clock - p.multAt) / .3, 0, 1) * .5, X1 = Math.max(q.x + 30 * U, q.cx - ctx.measureText(pts).width / 2 - 36 * U), Y = q.y + 97 * U, a = 46 * U * k, b = 28 * U * k; box(X1 - a / 2, Y - b / 2, a, b, b / 2, p.fever ? "#ff7a1a" : "#ffd43b"); word("×" + m, X1, Y + U, 21 * U * k, p.fever ? "#fff" : "#3a2c00", { edge: 0 }); } if (p.multWas !== m) { p.multWas = m; p.multAt = clock; }
    if (done) { disc(q, 1, win ? "#ffd43b" : c); face(p, q.cx, q.cy + q.r * .06 + (win ? Math.abs(Math.sin(clock * 6)) * -q.r * .08 : 0), q.r * .66, win ? "joy" : "sad", true); if (win) crown(q.cx, q.cy - q.r * .74 + Math.sin(clock * 5) * q.r * .03, q.r * .24, Math.sin(clock * 3.4) * .1); } else if (K.phase !== "play") { disc(q, 1, c); face(p, q.cx, q.cy, q.r * .7 * (1 + Math.sin(clock * 5 + p.slot) * .02), "happy", true); }
    else if (p.out) { disc(q, 0, c); face(p, q.cx, q.cy, q.r * .66, "sad", true); } else sign(p, q);
    ctx.restore(); if (p.fever && playing() && Math.random() < .55) flame(q.cx, q.y + q.h - 6 * U, q.w * .84);
  }
  function foot(p, q) {                                  // the last line of a lane
    const y = q.y + q.h - 27 * U, t = mode(), o = { font: TEXT, bold: "800", edge: 0, max: q.w - 30 * U }; if (K.phase !== "play") return;
    if (t === "memory" && !done) return;
    if (p.run >= 3 && !done) { const s = p.run + " ورا بعض"; ctx.font = "800 " + 20 * U + "px " + TEXT; const w = Math.min(ctx.measureText(s).width, q.w - 70 * U); word(s, q.cx - 13 * U, y, 20 * U, "#ffd43b", Object.assign({}, o, { max: q.w - 70 * U, edge: 6 * U })); fire(q.cx + w / 2 + 6 * U, y - U, U * .78); } else if (K.away(p)) word("غير متصل", q.cx, y, 18 * U, "rgba(255,255,255,.8)", o); else word("صح " + p.right + " · غلط " + p.wrong + " · تأخير " + p.late, q.cx, y, 17 * U, "rgba(255,255,255,.72)", o);
  }

  // ------------------------------------------------------------------ the ring of time with the arrow in it
  function disc(q, part, col, late) { const k = late ? 1 + .025 * Math.sin(clock * 30) : 1, w = q.r * .115, R = (q.r - w / 2) * k; ring(q.cx, q.cy, R, w, "rgba(255,255,255,.1)"); ctx.lineCap = "round"; if (part > .004) ring(q.cx, q.cy, R, w, col, -Math.PI / 2, -Math.PI / 2 + Math.min(part, .9999) * TAU); ctx.lineCap = "butt"; const g = ctx.createRadialGradient(q.cx, q.cy - q.r * .3, q.r * .05, q.cx, q.cy, q.r * .9); g.addColorStop(0, "#352b74"); g.addColorStop(1, "#130e2e"); ball(q.cx, q.cy, q.r * .845, g); }
  const COL = { go: "#69db7c", rev: "#ffa94d", stop: "#ff5d73", mem: "#c99bff" };
  function sign(p, q) {
    const x = q.cx, y = q.cy, r = q.r * .845, age = clock - (p.born || 0), u = clamp(age / .13, 0, 1), pop = u < .6 ? lerp(.7, 1.12, u / .6) : lerp(1.12, 1, (u - .6) / .4);
    if (mode() === "memory") {
      const m = p.mem, st = m ? memStep(m) : "soon", part = st === "go" ? clamp(1 - (gt - m.since) / memLimit(p), 0, 1) : 1, late = part < .3; disc(q, part, st === "was" ? (m.was.ok ? COL.go : COL.stop) : late ? "#ff4d6d" : st === "go" ? p.color : COL.mem, late);
      if (!m || st === "soon") { word("سلسلة", x, y - r * .2, r * .42, "#fff", { edge: 0 }); word(m ? arNum(m.n, "سهم", "سهمين", "أسهم") : "", x, y + r * .28, r * .42, COL.mem, { edge: 0 }); }
      else if (st === "was") { if (m.was.ok) { ctx.strokeStyle = COL.go; ctx.lineWidth = r * .2; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x - r * .4, y - r * .04); ctx.lineTo(x - r * .1, y + r * .26); ctx.lineTo(x + r * .44, y - r * .36); ctx.stroke(); } else { const c = m.was.chain, z = Math.min(r * .5, r * 1.72 / c.n); word("الصح كان", x, y - r * .5, r * .2, "#fff", { edge: 0 }); for (let i = 0; i < c.n; i++) arrow(x + ((c.n - 1) / 2 - i) * z, y - r * .06, z * .44, ANG[seq[c.at + i].d], i === c.pos ? "#ffd43b" : "#fff"); } tag(x, y + r * .6, r, m.was.title, m.was.ok ? "#1c7f35" : "#c22a3a"); }
      else if (st === "watch") { const it = seq[m.at + m.last], k = clamp((clock - (m.born || 0)) / .13, 0, 1); if (it) arrow(x, y - r * .06, r * .86 * (.7 + .3 * soft(k)), ANG[it.d], "#fff", { of: r * .86 }); tag(x, y + r * .76, r, "احفظوا", "#6b3fc4"); }
      else { word("؟", x, y - r * .08, r * 1.1 * (1 + .04 * Math.sin(clock * 6)), COL.mem, { edge: 0 }); tag(x, y + r * .7, r, "دوركم!", "#d8430c"); }
      if (m && st !== "was") { const n = m.n, g = Math.min(30 * U, (q.w - 30 * U) / n), did = st === "go" ? m.pos : st === "watch" ? m.last + 1 : 0, Y = q.y + q.h - 27 * U; for (let i = 0; i < n; i++) { const X1 = x + ((n - 1) / 2 - i) * g; ball(X1, Y, g * .36, "rgba(255,255,255,.16)"); if (i < did) ball(X1, Y, g * .36, st === "go" ? COL.go : p.color); if (i === did && st === "go") ring(X1, Y, g * .36, g * .09, "#fff"); } }
    } else {
      const it = seq[p.i]; if (!it) return; const coloured = mode() === "traffic" || mode() === "chaos" || (mode() === "last" && p.i > 12), full = limit(p) * (it.k === "stop" ? .85 : 1), part = clamp(1 - (gt - p.t0) / full, 0, 1), late = part < .3 && it.k !== "stop", col = it.k === "stop" ? COL.stop : it.k === "rev" ? COL.rev : coloured ? COL.go : "#fff", v = VEC(it.d), back = (1 - u) * 40 * U; disc(q, part, late ? "#ff4d6d" : it.k === "go" ? p.color : col, late);
      const low = it.k === "go" ? 0 : r * .1; { const a = r * (it.k === "go" ? .98 : .86); arrow(x - v[0] * back, y - low - v[1] * back, a * pop, ANG[it.d], col, { of: a, alpha: .6 + .4 * u }); } if (it.k === "stop") tag(x, y + r * .76, r, "اثبتوا!", "#c22a3a"); else if (it.k === "rev") tag(x, y + r * .76, r, "عكسه!", "#d86405");
    }
    for (const f of p.fly) {                             // the answered arrow flies off where the finger went, or drops
      const t = (clock - f.t) / (f.ok ? .38 : .3); if (t >= 1) continue; if (f.hold) { ctx.globalAlpha = 1 - t; ring(x, y, q.r * (1 + t * .5), q.r * .12 * (1 - t), COL.go); ctx.globalAlpha = 1; continue; }
      if (f.ok) { const v = VEC(f.d), e = 1 - Math.pow(1 - t, 3); arrow(x + v[0] * 420 * U * e, y + v[1] * 420 * U * e, r * .98 * (1 + .6 * e), ANG[f.d], "#fff", { of: r * .98, alpha: (1 - t) * .8 }); } else arrow(x, y + 170 * U * t * t, r * .98 * (1 - .5 * t), ANG[f.it.d], "#ff4d6d", { of: r * .98, turn: .6 * t, alpha: (1 - t) * .8 });
    }
  }
  function words() {                                     // what was won or lost, between the points and the ring
    for (const f of floats) { const q = place(f.p), u = f.t / 1.25, s = Math.min(48 * U, q.w * .2) * f.size * (f.t < .16 ? .5 + f.t / .16 * .65 : 1.15 - Math.min(.15, (f.t - .16) * 1.2)), y1 = q.y + 130 * U + s * .3, y0 = q.cy - q.r + (f.small ? 0 : 6 * U), y = lerp(y0, Math.min(y0, Math.max(y1, y0 - 56 * U)), soft(u * 1.6)); ctx.globalAlpha = clamp((1 - u) * 3, 0, 1); word(f.text, q.cx, y, s, f.color, { max: q.w * .94 }); if (f.small) word(f.small, q.cx, y + s * .66, 23 * U, "#fff", { max: q.w * .9 }); } ctx.globalAlpha = 1;
  }
  function picture(dt) {
    ctx.setTransform(HD, 0, 0, HD, 0, 0); ctx.clearRect(0, 0, W, H); space(dt, clock); const l = people(), top = Math.max(1, ...l.map(p => p.score)), q = quake * 9 * U; ctx.save(); if (quake > 0) ctx.translate(Math.sin(clock * 61) * q, Math.cos(clock * 53) * q * .6);
    for (const p of l) lane(p, !done && l.length > 1 && !p.out && (mode() === "last" ? alive().length === 1 : p.score === top)); sparks(dt); for (const p of l) { ctx.globalAlpha = !(done && winners.includes(p)) && (K.away(p) || p.out || done) ? .42 : 1; foot(p, place(p)); } ctx.globalAlpha = 1; if (playing() || K.paused) words(); ctx.restore();
  }

  // ------------------------------------------------------------------ the place behind: a dance floor at night, and over it a big ring in which the arrow keeps turning
  S.weather({ top: 0x0b0726, mid: 0x1f1150, low: 0x5a2380, sunC: 0x5a2380, size: .001, dir: [0, -1, 0], lightDir: [-.3, .9, .75], light: 0xfff0fb, power: 2.05, amb: 0xc8b8ff, ground: 0x8a4ab0, ambP: 1.55, fog: [0x1f1150, 24, 70], stars: 1.2 }); S.lit(0, 0, 0, 9);
  const arrowPts = (k = 1) => HEAD.map(([a, b]) => [a * k, -b * k]), NEON = [0xff7fb0, 0xffc93d, 0x4fb4f0, 0x6fe08a], glow = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  { const g = new THREE.Mesh(new THREE.CircleGeometry(60, 40), S.toon(0x2b1763, { rim: 0 })); g.rotation.x = -Math.PI / 2; g.position.y = -.35; g.receiveShadow = true; S.scene.add(g); }
  S.solid([[G.cyl(6.3, 6.6, .3, 56), [0x3a1f86, 0x6a3ad0], [0, -.2, 0]], [G.cyl(5.5, 5.7, .22, 56), [0x5a2fb8, 0x8a5af0], [0, 0, 0]]], { cast: false });
  { const t = S.tex(1024, 1024, (g, w) => { const r = w / 2; g.translate(r, r); const q = g.createRadialGradient(0, 0, 40, 0, 0, r); q.addColorStop(0, "#4a2aa8"); q.addColorStop(1, "#2a1668"); g.fillStyle = q; g.fillRect(-r, -r, w, w); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); const c = ["#ff7fb0", "#ffc93d", "#4fb4f0", "#6fe08a"][i]; g.translate(r * .56, 0); g.scale(150, 150); g.beginPath(); HEAD.forEach(([a, b], j) => g[j ? "lineTo" : "moveTo"](a, b)); g.closePath(); g.lineJoin = "round"; g.lineWidth = .22; g.strokeStyle = "#1c0e4c"; g.stroke(); g.lineWidth = .1; g.fillStyle = g.strokeStyle = c; g.fill(); g.stroke(); g.restore(); } g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 8; for (const k of [.16, .95]) { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); } }); const m = new THREE.Mesh(new THREE.CircleGeometry(5.45, 56), S.toon(0xffffff, { map: t, rim: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = .125; m.receiveShadow = true; S.scene.add(m); }
  const NB = 48, bulbs = S.many([[G.ball(.11, 10), 0xffffff]], Array.from({ length: NB }, (_, i) => { const a = i / NB * TAU; return [Math.cos(a) * 5.98, .02, Math.sin(a) * 5.98, 0, 1]; }), { ink: 0, cast: false, colors: Array.from({ length: NB }, (_, i) => NEON[i % 4]), mat: glow(0xffffff) });
  const hang = X.grp({ at: [0, 3.75, -3.4] }), dial = X.grp({ to: hang, at: [0, 0, .16] }), NR = 30; S.solid([[G.cyl(.13, .15, 4, 14), [0x2a1668, 0x6a3ad0], [-1.9, -2.3, -.12]], [G.cyl(.13, .15, 4, 14), [0x2a1668, 0x6a3ad0], [1.9, -2.3, -.12]], [G.cyl(2.42, 2.42, .2, 56), [0x1c0e4c, 0x3a1f86], [0, 0, -.06], [Math.PI / 2, 0, 0]]], { to: hang });
  const lamps = S.many([[G.ball(.15, 12), 0xffffff]], Array.from({ length: NR }, (_, i) => { const a = Math.PI / 2 - i / NR * TAU; return [Math.cos(a) * 2.16, Math.sin(a) * 2.16, .1, 0, 1]; }), { to: hang, ink: 0, cast: false, colors: Array(NR).fill(0xffffff), mat: glow(0xffffff) }), bigA = S.solid([[G.push(arrowPts(1.72), .3, .06), [0xffd9a0, 0xfff4e4], [0, 0, 0]]], { to: dial, ink: 1.5 });
  const sides = [[1, "right", 0xff7fb0], [-1, "left", 0x4fb4f0]].map(([s, d, c]) => { const g = X.grp({ at: [s * 5.1, 2.35, -2.9], turn: [0, -s * .3, s < 0 ? Math.PI : 0] }); S.solid([[G.push(arrowPts(1.15), .28, .06), [S.shade(c, .72), c], [0, 0, 0]]], { to: g, ink: 1.3 }); g.s = s; g.d = d; return g; });
  let dir = "right", dirT = 0, lit = -1, spin = 0; const T0 = 1.5;
  function stage(dt) {
    dirT += dt; if (dirT > T0 && K.phase === "setup") { dirT = 0; const o = pick(FOUR.filter(d => d !== dir)); let a = turn(ANG[o] - ANG[dir]); const from = spin; dir = o; spin += a; S.tween(.3, e => { dial.rotation.z = (from + a * e) * Math.PI / 180; }, Ease.back); } const k = clamp(1 - dirT / T0, 0, 1), n = Math.ceil(k * NR); if (n !== lit) { lit = n; for (let i = 0; i < NR; i++) lamps.setColorAt(i, S.C(i < n ? NEON[FOUR.indexOf(dir)] : 0x3a2a7a)); lamps.instanceColor.needsUpdate = true; }
    const p = clamp(dirT / .25, 0, 1); bigA.scale.setScalar(1 + Math.sin(p * Math.PI) * .14); for (const g of sides) { const hit = g.d === dir ? Math.sin(p * Math.PI) : 0; g.position.x = g.s * (5.1 + Math.sin(S.t * 2.4) * .08 + hit * .35); g.scale.setScalar(1 + hit * .16); } bulbs.rotation.y = S.t * .12;
  }
  // the characters dance what the ring shows
  function follow(b, t) {
    b.reset(); const k = Math.sin(clamp(dirT / .3, 0, 1) * Math.PI), s = dir === "right" ? 1 : dir === "left" ? -1 : 0; b.q[1] = .42 + k * .12 + Math.sin(t * 2.2) * .008; if (s) { b.q[4] = s * .3; b.q[5] = -s * .14; b.q[7] = s * .35; b.q[0] = s * .06; b.set(s > 0 ? "aL" : "aR", s * .62, .78, .1).set(s > 0 ? "aR" : "aL", s * .16, .7, .32); } else if (dir === "up") { b.q[6] = -.3; b.set("aL", .2, 1.16, .1).set("aR", -.2, 1.16, .1); } else { b.q[1] = .34 + k * .05; b.q[6] = .25; b.q[3] = .1; b.set("aL", .3, .2, .24).set("aR", -.3, .2, .24); }
  }
  function menu() { tip(); S.cut([-1.9, 3.5, 14.8], [-.3, 2.35, -1.2], 40); S.offset(.17, .02, true); S.handheld(1); S.lit(0, 1, 0, 9); dirT = 0; }
  void Acts;
  X.go(update, { ANG, OPP, FOUR, answer, wanted, limit, memStep, finish, place, flat, picture, get seq() { return seq; }, get gt() { return gt; }, get left() { return left; }, set left(v) { left = v; }, get on() { return on; }, get done() { return done; }, get state() { return { phase: K.phase, gt, left, parts: parts.length, floats: floats.length, Q }; } });
}
