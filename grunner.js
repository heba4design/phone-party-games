// «نيون 360»: up to four people run through the neon world with their own characters, everybody in a picture of their own, side by side. To the finish line, as long as the hearts last, or against the clock.
// neon3d.js draws the road, the worlds and the things on it; the rules, the runners, the pictures and the small words over them are here.
import { game, TAU, FONT, INK, rr0 } from "./pickkit.js?v=1798834051";
import { createNeon, ZONE_LEN, SEG_NAME, LW } from "./neon3d.js?v=1798834051";
import { faceImg } from "./faceimg.js?v=1798834051";

const GOALS = { race: "سباق للنهاية", survive: "النجاة", time: "على الوقت" };
// metres per second: a calm start that grows and then stays; gap: seconds between one obstacle and the next, at the start and later on
const PACE = { slow: { v0: 9.5, v1: 16, gap: [1.9, 1.35] }, mid: { v0: 12, v1: 22, gap: [1.4, .92] }, fast: { v0: 15.5, v1: 30, gap: [1.02, .68] } }, grow = t => 1 - Math.exp(-t / 70);
const START = 14, SIZE = 1.6, GRAV = 31, JUMP_V = 10.3, TRICKS = ["front", "back", "spin", "side"], OBST = { wall: 1, bar: 1, beam: 1 }, BIG = ["loop", "cork", "drop"];
// The phone's message, the network and the TV together are about a tenth of a second late. So nothing is lost at the moment of touching:
// the runner slows down against the obstacle for GRACE seconds, and whoever pressed in that time gets away with it (and gets a bonus). CHARGE: so many coins are a turbo
const GRACE = .13, CHARGE = 15;
const RIVALS = [["برق", "#ffa94d"], ["رعد", "#b197fc"], ["نيزك", "#e9ecef"], ["صاروخ", "#c0eb75"]], SKILL = { slow: .8, mid: .88, fast: .93 }, LAG = { slow: .95, mid: .965, fast: .98 };      // the computer's runners of a race: how often they see what comes, how fast they are
const LINE = [[], [0], [-1, 1], [0, -1, 1], [-.36, .36, -1.08, 1.08]];      // where one to four of them stand beside each other at the start (lanes); more than four: the rivals stand in front, so that everybody sees the own character
const HINT = { move: ["غيّروا الممر", "#ff5d73", "#fff"], jump: ["اقفزوا", "#ffd43b", INK], slide: ["انزلقوا", "#35d6f0", "#06262e"] }, MEDAL = ["#ffd43b", "#dfe6f0", "#f0a368", "#b9a8a0"];
// two ways to hold the body that the figures do not have yet (numbers: see I in stage3d.js): in the air, arms and legs apart; on the back with the feet in front, low enough for the blue bar
const FLY = { 1: .5, 3: .08, 6: -.1, 9: .42, 10: .92, 11: .06, 12: -.42, 13: .92, 14: .06, 15: .12, 16: .36, 17: .2, 18: -.12, 19: .28, 20: -.12 }, TUCK = { 1: .46, 3: .45, 9: .24, 10: .42, 11: .26, 12: -.24, 13: .42, 14: .26, 15: .12, 16: .4, 17: .12, 18: -.12, 19: .4, 20: .12 };
const LIE = { 1: .17, 3: -1.15, 6: .75, 9: .58, 10: .3, 11: -.1, 12: -.58, 13: .3, 14: -.1, 15: .13, 16: .16, 17: .55, 18: -.13, 19: .1, 20: .48, 21: -.5, 22: -.5 };
const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (dt, r) => 1 - Math.exp(-dt * r), mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const coinsN = n => arNum(n, "عملة", "عملتين", "عملات", "عملة"), pointsN = n => arNum(n, "نقطة", "نقطتين", "نقاط", "نقطة"), mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), exact = s => { s = Math.round(s * 10) / 10; return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); };

// ------------------------------------------------------------------ sounds
const tune = (l, gap, type, v, d) => Snd.run(l, gap, type, v, d, .25);
const A = {
  coin: n => { const f = 988 * Math.pow(1.0595, Math.min(12, n)); Snd.tone(f, f, .06, "square", .035); Snd.tone(f * 1.5, f * 1.5, .1, "square", .035, .05); }, step: () => Snd.tone(520, 640, .05, "triangle", .05),
  jump: () => { Snd.tone(300, 700, .18, "triangle", .1); sfx.whoosh(.3); }, flip: () => { Snd.tone(420, 1250, .24, "triangle", .1); sfx.whip(.5); }, slide: () => sfx.slide(.6), turbo: () => { Snd.tone(120, 900, .5, "sawtooth", .08); sfx.whoosh(1.1); },
  power: () => { tune([659, 880, 1319], .07, "triangle", .11, .14); sfx.magic(.4); }, smash: () => { sfx.wood(.9); sfx.crack(.6); }, bonus: () => tune([784, 1047, 1568], .05, "square", .045, .1), close: () => { sfx.whish(.7); Snd.tone(1200, 2400, .16, "sine", .08); },
  crash: () => sfx.crash(.9), out: () => { tune([523, 440, 349, 262], .12, "triangle", .14, .2); sfx.aww(.6); }, home: () => { tune([523, 659, 784, 1047], .09, "triangle", .14, .2); sfx.clap(.6); },
};

document.head.insertAdjacentHTML("beforeend", `<style id="nruncss">
#nov { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
body.nrun #board:not(.off) { display: block; left: 0; right: 0; transform: none; height: calc(var(--u) * 5.8); } body.nrun #board .pc { position: absolute; bottom: 0; left: var(--x, 50%); box-sizing: border-box; width: calc(var(--u) * 18.5); min-width: 0; margin-left: calc(var(--u) * -9.25); transition: left .5s cubic-bezier(.3, 1, .4, 1), opacity .3s; }
body.nrun #board .pc .sc { font-size: calc(var(--u) * 2.4); } body.nrace #board .pc .sc { flex: none; width: calc(var(--u) * 3.7); height: calc(var(--u) * 3.7); box-sizing: border-box; border-radius: 50%; background: var(--md, #b9a8a0); color: #2b1206; text-align: center; font-size: calc(var(--u) * 2.7); line-height: calc(var(--u) * 3.9); padding: 0; }
</style>`);

export default async function () {
  let K = null, S = null, Acts = null, world = null, runs = [], rows = [], gen = null, gt = 0, on = false, over = false, split = false, dark = false, zone = -1, turn = 0, lead = START, stopAt = 0, lastSec = -1, ten = false, star = null, boardAt = 0, tellAt = 0, u = 10, ink = INK;
  const kits = new Map(), sparks = [], bangs = [], pics = new Map(), calm = { id: "", dist: START, nextRow: 0, lanePos: 0, y: 0 }, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.id = "nov"; document.body.appendChild(cv);
  const X = await game({
    game: "runner", title: "نيون 360", people: "1–4 لاعبين", min: 1, max: 4, bots: true, podium: [0, .02, -START],
    steps: [["tap", "تنقّلوا", "يمين ويسار، وابتعدوا عن الجدران الحمراء"], ["swipe", "اقفزوا وانزلقوا", "من فوق الأصفر، ومن تحت الأزرق"], ["cup", "اجمعوا العملات", "كل 15 عملة توربو يكسّر كل شي"]],
    defaults: { goal: "race", dist: 1200, bots: 2, lives: 3, time: 60, speed: "slow" },
    opts: [
      { k: "goal", label: "التحدي", items: Object.entries(GOALS) },
      { k: "dist", label: "المسافة", show: K => K.opts.goal === "race", items: [[700, "قصير"], [1200, "متوسط"], [2000, "طويل"]] },
      { k: "bots", label: "منافسين", show: K => K.opts.goal === "race", items: [[0, "بدون"], [1, "واحد"], [2, "اثنين"], [4, "أربعة"]] },
      { k: "lives", label: "الأرواح", show: K => K.opts.goal === "survive", items: [[1, "1"], [3, "3"], [5, "5"]] },
      { k: "time", label: "المدة", show: K => K.opts.goal === "time", items: [[60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"]] },
      { k: "speed", label: "السرعة", items: [["slow", "هادي"], ["mid", "عادي"], ["fast", "سريع"]] },
    ],
    spot: (p, i, n) => ({ at: [-.38 + (i - (n - 1) / 2) * Math.min(1.5, 3.1 / n), 0, -START - (n > 2 ? i % 2 : 0)] }),
    keep: o => o.t === "b" && o.k === "st" ? "st" : undefined, message(p, m) { if (m.t === "act" && m.k === "go") press(runOf(p), m.d); },
    left(p) { const r = runOf(p); unkit(p.id); if (!r) return; runs.splice(runs.indexOf(r), 1); if (!K.team.length && !["setup", "over"].includes(K.phase)) K.toMenu(); }, menu, clean, play,
  });
  K = X.K; S = X.S; Acts = X.Acts; const V3 = S.THREE.Vector3, UP = new V3(0, 1, 0), half = new S.THREE.Quaternion(); world = createNeon(S.THREE, S);

  // ------------------------------------------------------------------ the runners. p: a player, a computer player, or a rival (only in a race, with a character that nobody here wears)
  const fresh = p => ({ p, id: p.id, bot: !!p.bot, f: null, from: null, skill: 0, pend: [], wantJump: 0, slow: 0, charge: 0, done: false, doneAt: 0, place: 0, seenRow: null, todo: null, dist: START, back: 0, bump: 0, v: 0, coins: 0, crashes: 0, bonus: 0, penalty: 0, lives: K.opts.lives, out: false, outAt: 0, view: 1,
    lane: 0, lanePos: 0, free: false, y: 0, vy: 0, jumps: 0, slideUntil: 0, slide: 0, runA: 0, trick: "", trickA: 1, tumble: 0, cleared: "", turbo: 0, turboK: 0, shield: false, magnet: 0, invUntil: 0, stunUntil: 0, nextRow: 0, shake: 0, flash: 0, streak: 0, streakT: 0, hist: [], histD: 0, pops: [], seg: null, zone: 0, loops: 0, near: 0, flips: 0, broke: 0, gone: false, rank: 0, firstAt: 0, told: "", eyes: new Map() });
  const runOf = p => runs.find(r => r.p === p), people = () => runs.filter(r => !r.bot), who = () => { const L = people(); return L.length ? L : runs; }, race = () => K.opts.goal === "race", pace = () => PACE[K.opts.speed], speedAt = t => lerp(pace().v0, pace().v1, grow(t));
  const metres = r => Math.max(0, Math.floor(r.dist - START)), scoreOf = r => Math.max(0, metres(r) + r.coins * 10 + r.bonus - r.penalty), standing = () => runs.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.dist - a.dist);
  const pop = (r, text, color = "#fff", big = false) => { r.pops = r.pops.filter(q => q.text !== text); r.pops.push({ text, color, big, t: 0 }); if (r.pops.length > 3) r.pops.shift(); }, ev = (r, e, more) => { if (!r.bot) K.tell(r.p, Object.assign({ t: "b", k: "ev", e }, more)); }, boom = (r, color, n = 30, power = 1) => { if (!r.bot) bangs.push({ r, color, n, power }); };

  // ------------------------------------------------------------------ what is on the road (shared by everyone, so it is fair)
  // rows: { at (metres), items: [{ lane: -1|0|1, type: "wall"|"bar"|"beam"|"coin"|"pad"|"shield"|"magnet" }] }
  // a row may carry a hint: "move", "jump" or "slide", shown on the screen before it comes
  const all3 = type => [-1, 0, 1].map(lane => ({ lane, type }));
  // the first rows teach one thing at a time
  const TEACH = [() => [[{ lane: 0, type: "wall" }], "move"], () => [all3("bar"), "jump"], () => [all3("beam"), "slide"], () => [shuffle([-1, 1, 0]).slice(1).map(lane => ({ lane, type: "wall" })), "move"], () => [all3("bar"), "jump"], () => [all3("beam"), "slide"]];
  const MIX = {
    move1: L => [{ lane: L[0], type: "wall" }], move2: L => [{ lane: L[0], type: "wall" }, { lane: L[1], type: "wall" }], jump: () => all3("bar"), slide: () => all3("beam"),
    jump1: L => [{ lane: L[0], type: "bar" }, { lane: L[1], type: "wall" }], slide1: L => [{ lane: L[0], type: "beam" }, { lane: L[1], type: "wall" }], mix: L => [{ lane: L[0], type: "beam" }, { lane: L[1], type: "bar" }, { lane: L[2], type: "wall" }], low: L => [{ lane: L[0], type: "bar" }, { lane: L[1], type: "bar" }, { lane: L[2], type: "beam" }],
  };
  const BAG = ["move1", "move1", "move2", "move2", "jump", "jump", "slide", "slide", "jump1", "slide1", "mix", "low"];
  function newTrack() {
    rows = []; gen = { at: START + speedAt(0) * 2, t: 2, n: 0, pad: 150 + Math.random() * 60, power: 100 + Math.random() * 60, bag: [], last: "", free: [0], extra: 0 };
    world.reset(Math.floor(Math.random() * 1e9), zone); world.setFinish(K.opts.goal === "race" ? START + K.opts.dist : 0); genRows(400); world.buildTo(0, 260);
  }
  function genRows(upTo) {
    const end = K.opts.goal === "race" ? START + K.opts.dist : Infinity, add = (at, items, hint) => rows.push({ at: rows.length ? Math.max(at, rows[rows.length - 1].at) : at, items, hint }), go = m => { gen.at += m; gen.t += Math.max(0, m) / speedAt(gen.t); };
    world.ensure(upTo + 260);
    while (gen.at < upTo) {
      const v = speedAt(gen.t), g0 = pace().gap, seg = world.segAt(gen.at + 4);
      if (seg && BIG.includes(seg.kind)) {                 // the 360 parts are for enjoying: only coins, weaving between the lanes, and time to look again after them
        const ph = Math.random() * 6; go(6);
        for (let k = 0; gen.at < seg.to - 12; k++, go(3.2)) add(gen.at, [{ lane: Math.round(Math.sin(ph + k * 0.28) * 1.2), type: "coin" }]);
        go(seg.to + v * 0.7 - gen.at); add(gen.at, []); continue;
      }
      go(v * (lerp(g0[0], g0[1], grow(gen.t)) + Math.random() * 0.3 + gen.extra)); gen.extra = 0;
      if (world.segAt(gen.at) !== seg && BIG.includes(world.kindAt(gen.at))) { gen.at = world.segAt(gen.at).from; add(gen.at, []); continue; }
      if (gen.at > end - 14) { if (gen.at < end + 60) { for (const lane of [-1, 0, 1]) for (let k = 0; k < 4; k++) add(end + 3 + k * 2.5, [{ lane, type: "coin" }]); } gen.at = Math.max(gen.at, end + 60); add(gen.at, []); continue; }
      const L = shuffle([-1, 0, 1]), n = gen.n++; let items, hint = "";
      if (n < (K.opts.speed === "fast" ? 3 : TEACH.length)) [items, hint] = TEACH[n]();
      else if (gen.at > gen.pad) { gen.pad = gen.at + 190 + Math.random() * 120; items = [{ lane: L[0], type: "pad" }, { lane: L[1], type: "wall" }]; }
      else if (gen.at > gen.power) { gen.power = gen.at + 170 + Math.random() * 120; items = [{ lane: L[0], type: Math.random() < 0.5 ? "shield" : "magnet" }, { lane: L[1], type: "bar" }]; }
      else {
        let k; do { if (!gen.bag.length) gen.bag = shuffle(BAG.slice()); k = gen.bag.pop(); } while (k === gen.last); gen.last = k; items = MIX[k](L);
        if (K.opts.speed === "slow" && (k === "jump" || k === "slide")) hint = k;
      }
      add(gen.at, items, hint);
      // a line of coins in a free lane, leading into the next obstacle; a lane that is far from the last free one gets more time
      const shut = new Set(items.filter(i => i.type === "wall").map(i => i.lane)), free = [-1, 0, 1].filter(l => !shut.has(l)), far = Math.min(...free.map(l => Math.min(...gen.free.map(f => Math.abs(f - l))))); if (far > 1) gen.extra = 0.3; gen.free = free;
      if (free.length && Math.random() < 0.75) { const lane = free[Math.floor(Math.random() * free.length)]; for (let k = 1; k <= 5; k++) add(gen.at + 2 + k * 2.2, [{ lane, type: "coin" }]); }
    }
  }
  // behind the menu (with one of each thing) and behind the winners: a quiet piece of the road in one of the worlds
  function scenery(things) {
    world.reset(Math.floor(Math.random() * 1e9), zone); rows = []; if (!things) return;
    for (let k = 0; k < 6; k++) rows.push({ at: 23 + k * 2.2, items: [{ lane: 1, type: "coin" }] }); rows.push({ at: 30, items: [{ lane: -1, type: "wall" }] }, { at: 42, items: all3("bar") }, { at: 56, items: all3("beam") }); rows.sort((a, b) => a.at - b.at);
  }

  // ------------------------------------------------------------------ moving
  function press(r, d) {
    if (!r || r.out || r.done || K.paused || !["countdown", "play"].includes(K.phase)) return;
    if (d === "l" || d === "r") { const l = clamp(r.lane + (d === "r" ? 1 : -1), -1, 1); if (l !== r.lane) { r.lane = l; r.free = true; if (!r.bot) A.step(); } } else if (on) { if (d === "j") jump(r); else if (d === "s") slide(r); }
  }
  function jump(r) {
    if (r.y <= .02) { r.vy = JUMP_V; r.y = .03; r.jumps = 1; r.slideUntil = 0; r.cleared = ""; if (!r.bot) A.jump(); }
    else if (r.jumps === 1) { r.vy = JUMP_V * .94; r.jumps = 2; r.flips++; r.trick = pick(TRICKS); r.trickA = 0; if (!r.bot) A.flip(); }
    else r.wantJump = gt + .3;      // a little too early: it happens on landing
  }
  function slide(r) { if (gt < r.slideUntil - .25) return; if (r.y > .05) { r.vy = -24; r.slideUntil = gt + 1; } else r.slideUntil = gt + .85; if (!r.bot) A.slide(); }

  // ------------------------------------------------------------------ the rules
  const inLane = (r, it) => Math.abs(r.lanePos - it.lane) < (r.lane === it.lane ? .6 : .2), hits = (r, it) => inLane(r, it) && (it.type === "wall" ? r.y < 2 : it.type === "bar" ? r.y < .45 : !(r.slide > .4 && r.y < .5) && r.y < 2.6);
  function crash(r) {
    const o = K.opts; if (r.shield) { r.shield = false; r.invUntil = gt + 1.2; r.shake = .6; pop(r, "الدرع حماكم!", "#4dd2ff"); boom(r, "#4dd2ff", 40); ev(r, "save"); if (!r.bot) A.smash(); return; }
    r.crashes++; r.flash = r.shake = r.tumble = r.bump = r.slow = 1; r.streak = 0; r.stunUntil = gt + .7; r.invUntil = gt + 2; boom(r, "#ff2d6f", 46, 1.2); if (!r.bot) { say(Math.random() < .7 ? "wall" : "bad", { chance: .6, every: 25 }); A.crash(); }
    if (o.goal === "time") { r.penalty += 30; pop(r, "-30", "#ff6b81"); }
    if (o.goal === "survive") { r.stunUntil = gt + .35; if (--r.lives <= 0) { r.out = true; r.outAt = gt; if (!r.bot) A.out(); ev(r, "out"); return; } }
    ev(r, "crash", { l: r.lives });
  }
  const goTurbo = (r, secs) => { r.turbo = Math.max(r.turbo, secs); if (r.bot) return; say("turbo", { chance: .5, every: 60 }); A.turbo(); pop(r, "توربو!", "#8dff9f", true); ev(r, "turbo"); };
  function touch(r, it) {
    const gone = () => { (it.gone = it.gone || {})[r.id] = true; };
    if (it.type === "coin") {
      gone(); r.coins++; r.streak = r.streakT > 0 ? r.streak + 1 : 1; r.streakT = .8; if (r.bot) return; A.coin(r.streak); boom(r, "#ffd43b", 8, .45);
      r.charge += 1 / CHARGE; if (r.charge >= 1 && !r.done) { r.charge = 0; goTurbo(r, 2.2); } return;
    }
    if (it.type === "pad") return goTurbo(r, 2.4);
    if (it.type === "shield") { gone(); r.shield = true; if (!r.bot) { A.power(); pop(r, "درع!", "#4dd2ff", true); ev(r, "shield"); } return; }
    if (it.type === "magnet") { gone(); r.magnet = 8; if (!r.bot) { say("coins", { chance: .7 }); A.power(); pop(r, "مغناطيس العملات!", "#ff8a8a", true); ev(r, "magnet"); } return; }
    if (!hits(r, it)) { if (r.y > .05 && Math.abs(r.lanePos - it.lane) < .6) r.cleared = it.type === "wall" || r.cleared === "wall" ? "wall" : "bar"; return; }
    if (r.turbo > 0) { gone(); r.broke++; r.bonus += 5; r.shake = .5; boom(r, "#8dff9f", 34); pop(r, "كسّرتوه!", "#8dff9f"); if (!r.bot) A.smash(); return; }
    if (gt >= r.invUntil && !r.done) r.pend.push({ it, until: gt + GRACE });
  }
  function settle(r) {
    for (let i = r.pend.length - 1; i >= 0; i--) {
      const q = r.pend[i]; if (!hits(r, q.it) || r.turbo > 0) { r.pend.splice(i, 1); r.near++; r.bonus += 3; if (!r.bot) { A.close(); pop(r, "بالمللي!", "#fff27a", true); boom(r, "#fff27a", 20, .8); ev(r, "close"); } }
      else if (gt >= q.until) { r.pend.length = 0; (q.it.gone = q.it.gone || {})[r.id] = true; crash(r); return; }
    }
  }
  // the computer's runners look at one row at a time and sometimes miss it
  function think(r) {
    const v = speedAt(gt); if (r.todo && r.dist >= r.todo.at) { const f = r.todo.f; r.todo = null; f(r); }
    let row = null; for (let i = r.nextRow; i < rows.length && rows[i].at - r.dist < v * .95; i++) if (rows[i].items.some(it => it.type !== "coin")) { row = rows[i]; break; }
    if (!row || row === r.seenRow) return; r.seenRow = row; if (Math.random() > r.skill) return;
    const cost = l => { const it = row.items.find(q => q.lane === l), far = Math.abs(l - r.lane) * .4 + Math.random() * .5; return far + (!it ? 0 : it.type === "wall" ? 50 : it.type === "pad" ? -2 : OBST[it.type] ? .6 : -.5); };
    r.lane = [-1, 0, 1].map(l => [cost(l), l]).sort((a, b) => a[0] - b[0])[0][1]; const it = row.items.find(q => q.lane === r.lane);
    if (it && it.type === "bar") r.todo = { at: row.at - v * .22, f: jump }; else if (it && it.type === "beam") r.todo = { at: row.at - v * .2, f: slide };
  }
  function arrive(r) {      // over the finish line
    r.done = true; r.doneAt = gt; r.place = runs.filter(q => q.done).length; r.pend.length = 0; if (r.bot && people().length) return;
    for (let i = 0; i < 4; i++) boom(r, MEDAL[i], 26, 1.4); A.home(); pop(r, r.place === 1 ? "الأول!" : "المركز " + r.place, "#ffd43b", true); ev(r, "done", { pl: r.place, tm: exact(gt) });
    if (!stopAt && who().some(q => !q.done && !q.out)) { stopAt = gt + 12; K.news("وصل " + r.p.name + "!", "باقي 12 ثانية", 2600, "#ffd43b"); }
  }
  function step(r, dt) {
    const o = K.opts, down = (k, v) => { r[k] = Math.max(0, r[k] - dt * v); }; down("flash", 2.5); down("shake", 3); down("tumble", 2); down("bump", 1.5); down("turbo", 1); down("magnet", 1); down("streakT", 1); r.back = Math.sin(r.bump * Math.PI) * 1.3; r.turboK = lerp(r.turboK, r.turbo > 0 ? 1 : 0, ease(dt, 6));
    if (r.out) return; if (r.bot && !r.done) think(r); const seg = world.segAt(r.dist), kind = seg ? seg.kind : ""; if (gt >= r.stunUntil) down("slow", 1 / .9);
    const behind = race() ? clamp((lead - r.dist - 6) / 90, 0, 1) * (r.bot ? .05 : .13) : 0;      // whoever is behind runs a little faster
    let v = speedAt(gt) * (r.turbo > 0 ? 1.45 : 1) * (kind === "drop" ? 1.15 : 1) * (1 - r.slow * .6) * (1 + behind) * (r.bot ? LAG[o.speed] : 1) * (r.pend.length ? .3 : 1);
    if (r.done) { v *= Math.max(0, 1 - (r.dist - START - o.dist) / 26); if (r.y <= 0 && v < 5 && v > .2) { r.vy = 7; r.y = .03; r.jumps = 1; if (Math.random() < .5) { r.trick = pick(TRICKS); r.trickA = 0; } } }
    r.v = gt >= r.stunUntil ? v : 0; r.dist += r.v * dt; r.runA += dt * (r.v < 1 ? 0 : 9 + v * .22); if (race() && !r.done && r.dist >= START + o.dist) arrive(r);
    r.lanePos = lerp(r.lanePos, r.lane, ease(dt, 15));
    if (r.y > 0 || r.vy > 0) {
      r.vy -= GRAV * dt; r.y += r.vy * dt;
      if (r.y <= 0) {
        r.y = r.vy = 0; if (r.jumps === 2 && r.cleared) { const n = r.cleared === "wall" ? 15 : 5; r.bonus += n; if (!r.bot) { say(Math.random() < .6 ? "trick" : "good", { chance: .45, every: 12 }); A.bonus(); pop(r, r.cleared === "wall" ? "فوق الجدار! 15+" : "شقلبة! 5+", r.p.color, n === 15); ev(r, "trick"); } }
        r.jumps = 0; r.cleared = ""; boom(r, "#ffffff", 6, .3); if (r.wantJump > gt) { r.wantJump = 0; jump(r); }
      }
    }
    if (r.trickA < 1) r.trickA = Math.min(1, r.trickA + dt / .55); r.slide = lerp(r.slide, gt < r.slideUntil && r.y < .4 ? 1 : 0, ease(dt, 22));
    if (r.dist - r.histD > (r.turbo > 0 ? .62 : .36)) { r.histD = r.dist; r.hist.unshift([r.lanePos * LW, r.y]); r.hist.length = Math.min(r.hist.length, 18); }
    // a new piece of the road or a new world
    if (seg && seg !== r.seg) { r.seg = seg; if (kind === "loop" || kind === "cork") r.loops++; if (!r.bot) { if (SEG_NAME[kind]) pop(r, SEG_NAME[kind], "#ffd43b", true); if (kind === "loop" || kind === "cork") say("loop", { chance: .6, every: 35 }); } }
    const z = Math.floor(r.dist / ZONE_LEN); if (z !== r.zone) { r.zone = z; if (!r.bot) { pop(r, world.zoneOf(r.dist).name, "#fff", true); A.power(); } }
    while (r.nextRow < rows.length && rows[r.nextRow].at - r.dist < .25) { const lane = Math.round(r.lanePos); for (const it of rows[r.nextRow++].items) if (!r.out && (OBST[it.type] || it.lane === lane || it.type === "coin" && r.magnet > 0)) touch(r, it); }      // everything that has just reached the runner
    settle(r);
  }
  function rules(dt) {
    gt += dt; const o = K.opts, L = who(), live = L.filter(r => !K.away(r.p)); lead = Math.max(START, ...runs.map(r => r.dist)); if (rows[rows.length - 1].at < lead + 250) genRows(lead + 500);
    for (const r of runs) { if (K.away(r.p)) { r.gone = true; r.v = 0; continue; } if (r.gone) { r.gone = false; r.invUntil = Math.max(r.invUntil, gt + 2); } step(r, dt); }      // whoever comes back gets two safe seconds
    const last = n => { if (n <= 5 && n > 0 && n !== lastSec) sfx.tick(); lastSec = n; };
    if (o.goal === "race") { if (stopAt) last(Math.ceil(stopAt - gt)); if (live.length && live.every(r => r.done) && gt > Math.max(...live.map(r => r.doneAt)) + 2.2 || stopAt && gt >= stopAt) finish(); }
    else if (o.goal === "time") { const n = Math.ceil(o.time - gt); if (!ten && n <= 10) { ten = true; say("ten", { chance: .03, every: 25 }); } last(n); if (gt >= o.time) finish(); }
    else if (L.some(r => r.out) && live.every(r => r.out) && gt > Math.max(...L.map(r => r.outAt)) + 1.3) finish();
  }

  // ------------------------------------------------------------------ the figures: the common way to run, with the steps of the own speed
  const hold = (b, o) => { b.reset(); for (const k in o) b.q[k] = o[k]; }, moves = r => (b, t, dt) => {
    if (r.out) return Acts.sad(b, t); if (!on && !over) return turn < .5 ? Acts.cheer(b, t) : Acts.ready(b, t); if (over || r.done && r.v < 3 && r.y < .05) return Acts.cheer(b, t); if (r.gone) return Acts.idle(b, t); if (gt < r.stunUntil) return Acts.fall(b, t);
    if (r.slide > .35 && r.y < .5) return hold(b, LIE); if (r.y > .05) return hold(b, r.trickA < 1 ? TUCK : FLY); const was = b.pace; b.pace = r.runA / (b.t || 1); Acts.run(b, t, dt); b.pace = was;
  };
  const unkit = id => { const k = kits.get(id); if (k) { k.off(); kits.delete(id); } }, kitOf = p => { let k = kits.get(p.id); if (!k || k.color !== p.color) { unkit(p.id); k = world.kit(p.color); kits.set(p.id, k); } return k; };
  function put(r) {
    const f = r.p.fig, k = f && kitOf(r.p); if (!f) return; if (r.f !== f) { r.f = f; f.act = moves(r); f.rate = .045; f.size = SIZE; if (f.name) f.name.visible = false; } world.body(r, f); const at = f.root.position;
    if (turn < 1) { f.root.quaternion.multiply(half.setFromAxisAngle(UP, Math.PI * (1 - turn))); if (r.from) at.lerpVectors(r.from, at, turn); f.root.scale.setScalar(lerp(r.from ? 1 : SIZE, SIZE, turn)); k.stand(at.x, at.y, at.z, lerp(r.from ? 1 : 1.39, 1.39, turn)); } else { f.root.scale.setScalar(SIZE); k.run(r, S.t); if (!split) k.show(true, false); }
  }

  // ------------------------------------------------------------------ the pictures: everybody who holds a phone has one. Nobody does: one picture, of the robot that leads
  function seen() { const L = people(); if (L.length) return L; const best = runs.slice().sort((a, b) => a.out - b.out || b.dist - a.dist)[0]; if (!runs.includes(star) || star.out && !best.out || best.dist > star.dist + 5) star = best; star.view = 1; return [star]; }
  // how big q is in the picture of r: nobody runs between r and the camera or in the middle of r. They come and go quickly, half a runner never stays
  const share = (r, q, dt) => {
    if (q === r) return gt < r.invUntil && gt > r.stunUntil && !r.out && !r.done && Math.floor(S.t * 11) % 2 ? 0 : 1; const d = q.dist - r.dist, far = Math.abs(d), side = Math.abs(q.lanePos - r.lanePos), e = r.eyes.get(q.id) || { to: 1, k: 1 }; r.eyes.set(q.id, e);
    if (q.out || d > 130 || d < -2.7 || (d < 0 ? side < .7 : far < 1.1 && side < .35)) e.to = 0; else if (d > -2.2 && (d < 0 ? side > .9 : far > 1.5 || side > .5)) e.to = 1; e.k += clamp(e.to - e.k, -dt * 8, dt * 8); return soft(0, 1, e.k);
  };
  function views() {
    const R = S.renderer, t = S.t, dt = K.paused ? 0 : S.dt, L = seen(), some = K.opts.goal === "survive" && L.some(r => !r.out), sum = L.reduce((a, r) => { const to = some && r.out && gt - r.outAt > 1.8 ? 0 : 1; r.view += (to - r.view) * ease(dt, 5); if (r.view < .02 && !to) r.view = 0; return a + r.view; }, 0) || 1;      // whoever is out leaves the picture to those who still run
    if (dark) { dark = false; S.sun.target.position.set(0, -900, 0); S.sun.position.set(0, -850, 0); R.shadowMap.needsUpdate = true; R.render(S.scene, S.cam); }      // from here on the one shadow picture lies far away from everybody
    const near = L.filter(r => r.view); world.buildTo(Math.max(0, Math.min(...near.map(r => r.dist)) - 30), Math.max(...near.map(r => r.dist)) + 250); wipe(); R.setScissorTest(true); let x = 0;
    for (const r of L) {
      const x0 = x, w = S.W * r.view / sum, sh = r.shake; x += w; if (w < 3) continue;
      for (const q of runs) { const k = share(r, q, dt), f = q.p.fig; if (f) { const s = SIZE * k || .001; f.root.visible = k > .02; f.root.scale.set(s * (1 + .06 * q.slide), s * (1 - .2 * q.slide), s); } kitOf(q.p).show(k > .3 || q === r, !q.out); }
      if (K.paused) r.shake = 0; world.view(r, x0, w, S.H, rows, t); r.shake = sh; words(r, x0, w, t, dt);
    }
    R.setScissorTest(false); R.setViewport(0, 0, S.W, S.H); if (race()) track(); fly(dt);
  }
  { const draw = S.draw; S.draw = raw => { const R = S.renderer, render = R.render; R.render = (s, c) => { R.render = render; if (split && runs.length) return views(); world.show(calm, rows, S.t); R.render(s, c); }; try { draw(raw); } finally { R.render = render; } }; }

  // ------------------------------------------------------------------ over the picture: names, words, sparks. Everything stays small, the road has to be seen
  function wipe() { const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(S.W * k), h = Math.round(S.H * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, S.W, S.H); u = Math.min(S.W / 100, S.H * 1.7778 / 100); }
  const box = (x, y, w, h, r, c) => { rr0(g, x, y, w, h, r); g.fillStyle = c; g.fill(); }, label = (t, x, y, px, c) => { g.font = FONT(px); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = /[\u0600-\u06ff]/.test(t) ? "rtl" : "ltr"; g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = px * .24; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  const face = p => { const k = p.look + p.color; if (!pics.has(k)) { pics.set(k, null); faceImg(p).then(im => pics.set(k, im)); } return pics.get(k); };
  function words(r, x0, w, t, dt) {
    const H = S.H, cx = x0 + w / 2, v = speedAt(gt); if (w < 90) return; g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); if (r.flash > 0) { g.fillStyle = "rgba(255,40,80," + r.flash * .36 + ")"; g.fillRect(x0, 0, w, H); }
    const k = on && !r.out ? Math.max(r.turboK, (v - 26) / 16) : 0; if (k > .05) { g.strokeStyle = "rgba(255,255,255," + .4 * k + ")"; g.lineWidth = 2.5; for (let i = 0; i < 22; i++) { const a = i * 2.4 + Math.floor(t * 14) * 1.7, r0 = Math.min(w, H) * (.42 + (t * 2.2 + i * .37) % .5), r1 = r0 + 40 + 90 * k; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, H * .45 + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, H * .45 + Math.sin(a) * r1); g.stroke(); } }
    if (on && !r.out && !r.done) hint(r, x0, w, t, v);
    if (on) for (const q of runs) { const d = q.dist - r.dist; if (q === r || q.out || d < 2 || d > 60) continue; const at = world.project(q.dist - q.back, q.lanePos, q.y + (q.p.fig ? q.p.fig.tall * SIZE : 2.2) + .35, x0, w), px = clamp(1.9 - d * .02, .95, 1.9) * u; if (at.x > x0 + 30 && at.x < x0 + w - 30 && at.y > 10 * u) label(q.p.name, at.x, at.y, px, q.p.color); }
    for (let i = bangs.length - 1; i >= 0; i--) if (bangs[i].r === r) { const b = bangs.splice(i, 1)[0], at = world.project(r.dist, r.lanePos, r.y + .9, x0, w); for (let n = 0; n < b.n; n++) { const a = Math.random() * TAU, s = (120 + Math.random() * 400) * b.power * u / 12; sparks.push({ x: at.x, y: at.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: .4 + Math.random() * .6, c: Math.random() < .3 ? "#fff" : b.color, r: (.16 + Math.random() * .32) * u, x0, x1: x0 + w }); } }
    r.pops.forEach((q, i) => { q.t += dt; const a = Math.min(1, q.t * 7), px = Math.min(w / 9, (q.big ? 3.1 : 2.3) * u) * (1.6 - .6 * a); g.globalAlpha = clamp((1.3 - q.t) * 3, 0, 1) * a; label(q.text, cx, H * .41 - q.t * 2.4 * u + i * 3.7 * u, px, q.color); }); g.globalAlpha = 1; r.pops = r.pops.filter(q => q.t < 1.3);
    // what is at work now, with the time left, over the own card
    const P = r.out || r.done ? [] : [[r.turbo > 0, "توربو", "#52ff8f", r.turbo / 2.4], [r.shield, "درع", "#4dd2ff", 1], [r.magnet > 0, "مغناطيس", "#ff8a8a", r.magnet / 8]].filter(q => q[0]), pw = Math.min(7.4 * u, w / 3.4);
    P.forEach(([, name, c, left], i) => { const x = cx + (i - P.length / 2) * (pw + .6 * u) + .3 * u, y = H - 10.6 * u; box(x, y, pw, 2.5 * u, 1.25 * u, ink); box(x + .9 * u, y + 1.85 * u, Math.max(.3 * u, (pw - 1.8 * u) * clamp(left, 0, 1)), .28 * u, .14 * u, c); g.font = FONT(1.55 * u); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = "rtl"; g.fillStyle = c; g.fillText(name, x + pw / 2, y + 1.55 * u); });
    if (r.out) { g.fillStyle = "rgba(20,8,4,.55)"; g.fillRect(x0, 0, w, H); label("خلصت الأرواح", cx, H * .45, Math.min(3.6 * u, w / 8), "#fff"); } else if (r.gone) label("الجوال غير متصل", cx, H * .3, Math.min(2.4 * u, w / 11), "#fff");
    g.restore(); if (x0 + w < S.W - 4) { g.fillStyle = ink; g.fillRect(x0 + w - 3, 0, 6, H); }
  }
  // what to do about the next obstacle, for the first ones and in the quiet speed
  function hint(r, x0, w, t, v) {
    let row = null; for (let i = r.nextRow; i < rows.length && rows[i].at - r.dist < v * 1.7; i++) if (rows[i].hint) { row = rows[i]; break; } if (!row) return;
    const kind = row.hint; if (kind === "move" && !row.items.some(i => i.type === "wall" && i.lane === r.lane) || kind === "jump" && r.y > .1 || kind === "slide" && r.slide > .3) return;
    const [word, bg, fg] = HINT[kind], near = clamp(1 - (row.at - r.dist) / (v * 1.7), 0, 1), px = Math.min(w / 10, 2.9 * u) * (1 + .1 * Math.sin(t * 14) * near), cx = x0 + w / 2, cy = S.H * .25; g.font = FONT(px); g.direction = "rtl"; const bw = g.measureText(word).width + px * 2.3; g.globalAlpha = Math.min(1, near * 5);
    box(cx - bw / 2 - .4 * u, cy - px * .86 - .4 * u, bw + .8 * u, px * 1.6 + .8 * u, px, ink); box(cx - bw / 2, cy - px * .86, bw, px * 1.6, px * .8, bg); g.fillStyle = fg; g.textAlign = "right"; g.textBaseline = "alphabetic"; g.fillText(word, cx + bw / 2 - px * .5, cy + px * .3);
    const a = px * .42; g.save(); g.translate(cx - bw / 2 + px * .95, cy - px * .06 + Math.sin(t * 12) * px * .08); if (kind === "slide") g.rotate(Math.PI); g.beginPath(); if (kind === "move") for (const s of [-1, 1]) { g.moveTo(s * a * 1.15, 0); g.lineTo(s * a * .3, -a * .8); g.lineTo(s * a * .3, a * .8); } else { g.moveTo(0, -a); g.lineTo(a, 0); g.lineTo(a * .42, 0); g.lineTo(a * .42, a); g.lineTo(-a * .42, a); g.lineTo(-a * .42, 0); g.lineTo(-a, 0); } g.fill(); g.restore(); g.globalAlpha = 1;
  }
  // the whole race as one line under the clock, with everybody on it
  function track() {
    const w = Math.min(S.W * .44, 54 * u), x0 = S.W / 2 - w / 2, y = 8.5 * u; box(x0 - 1.6 * u, y - .8 * u, w + 5 * u, 1.6 * u, .8 * u, ink); box(x0, y - .2 * u, w, .4 * u, .2 * u, "rgba(255,255,255,.24)");
    for (let i = 0; i < 8; i++) { g.fillStyle = (i % 4 + Math.floor(i / 4)) % 2 ? "#fff" : "#6b6480"; g.fillRect(x0 + w + (.9 + i % 4 * .5) * u, y + (Math.floor(i / 4) - 1) * .5 * u, .5 * u, .5 * u); }
    for (const r of runs.slice().sort((a, b) => !a.bot - !b.bot || a.dist - b.dist)) { const x = x0 + w * clamp((r.dist - START) / K.opts.dist, 0, 1), im = r.p.rival ? null : face(r.p), q = (r.p.rival ? .62 : 1.25) * u; g.beginPath(); g.arc(x, y, q + .2 * u, 0, TAU); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(x, y, q, 0, TAU); g.fillStyle = r.p.color; g.fill(); if (im) g.drawImage(im, x - q, y - q, q * 2, q * 2); }
  }
  function fly(dt) { for (let i = sparks.length - 1; i >= 0; i--) { const q = sparks[i]; if ((q.life -= dt) <= 0) { sparks.splice(i, 1); continue; } q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < q.x0 || q.x > q.x1) continue; g.globalAlpha = clamp(q.life * 2, 0, 1); g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); } g.globalAlpha = 1; }

  // ------------------------------------------------------------------ the common boxes: clock, a card for everybody under the own picture. The cards of robots and of those who are out stand between them
  function seats() {
    const C = K.team.map(runOf), L = people().filter(r => !(r.out && !r.view)), n = L.length, rest = C.filter(r => !L.includes(r)), at = new Map(); if (n < 2) [...L, ...rest].forEach((r, i, a) => at.set(r, [50, (i - (a.length - 1) / 2) * 19.4]));
    else { const two = n === 2 && rest.length > 1, side = n === 3 && rest.length; L.forEach((r, i) => at.set(r, [two ? i ? 81 : 19 : side && !i ? 12.3 : (i + .5) / n * 100, 0])); rest.forEach((r, i) => at.set(r, n === 2 ? [50, (i - (rest.length - 1) / 2) * 19] : [31.3, 0])); } return C.map(r => { const [x, k] = at.get(r) || [50, 0]; return "calc(" + x.toFixed(2) + "% + var(--u) * " + k.toFixed(2) + ")"; });
  }
  function board() {
    if (S.t < boardAt) return; boardAt = S.t + .1; const o = K.opts, L = race() ? standing() : []; if (!K.team.length || !K.team.every(runOf)) return;
    K.board(K.team.map(p => { const r = runOf(p), left = Math.max(0, Math.ceil(START + o.dist - r.dist)); return { p, score: race() ? on || over ? String(L.indexOf(r) + 1) : "–" : String(scoreOf(r)), text: race() ? r.done ? "وصل " + exact(r.doneAt) : "باقي " + left + " م" : o.goal === "survive" ? r.out ? "وصل " + metres(r) + " م" : "♥".repeat(r.lives) + "♡".repeat(Math.max(0, o.lives - r.lives)) : metres(r) + " م", bar: r.bot ? undefined : r.turbo > 0 ? r.turbo / 2.4 : r.charge, barC: "#52ff8f", dim: r.out || K.away(p), mood: r.out ? "sad" : "happy" }; }));
    const E = $("board").children, x = seats(); K.team.forEach((p, i) => { const e = E[i], r = runOf(p), n = race() && (on || over) ? L.indexOf(r) + 1 : 0; if (!e) return; e.style.setProperty("--x", x[i]); if (!n) return e.style.removeProperty("--md"); e.style.setProperty("--md", MEDAL[Math.min(n, 4) - 1]); if (r.rank && n < r.rank && on) { e.querySelector(".sc").animate([{ transform: "scale(1.6)" }, { transform: "none" }], 380); if (n === 1 && gt > 3 && gt > r.firstAt) { r.firstAt = gt + 8; ev(r, "first"); } } r.rank = n; });
  }
  function dial() {
    const o = K.opts; if (o.goal === "race") { const n = stopAt ? Math.max(0, Math.ceil(stopAt - gt)) : 0; return K.clock(stopAt ? n : mmss(gt), "", !!stopAt && n <= 5 && on); }
    if (o.goal === "time") { const n = Math.max(0, Math.ceil(o.time - gt)); return K.clock(n > 59 ? mmss(n) : n, GOALS.time, n <= 5 && on); } K.clock(mmss(gt), GOALS.survive);
  }
  function phones() { if (S.t < tellAt) return; tellAt = S.t + .6; const o = K.opts; for (const r of people()) { const m = { t: "b", k: "st", pl: race() ? r.rank || 1 : 0, of: runs.length, left: race() ? Math.max(0, Math.ceil((START + o.dist - r.dist) / 10) * 10) : 0, m: Math.floor(metres(r) / 10) * 10, s: scoreOf(r), l: r.lives, ll: o.lives, c: +r.charge.toFixed(2), tb: r.turbo > 0 ? 1 : 0, out: r.out ? 1 : 0, dn: r.done ? exact(r.doneAt) : 0 }, key = JSON.stringify(m); if (key !== r.told) { r.told = key; K.tell(r.p, m); } } }

  // ------------------------------------------------------------------ the course of a round
  function menu() { zone = (zone + 1) % 7; scenery(true); S.cut([-1.2, 3.6, -1.1], [-.6, 2.1, -14.7], 34); S.offset(.17, .02, true); S.handheld(1); S.lit(0, 0, -13.7, 11); }
  function clean() {
    on = over = split = dark = false; star = null; if (!world) return; S.eye = null; S.noFit = false; S.renderer.shadowMap.autoUpdate = true; for (const r of runs) if (r.p.rival) { if (r.p.fig) r.p.fig.remove(); unkit(r.id); } runs = []; for (const k of kits.values()) k.show(false); sparks.length = bangs.length = 0; wipe(); document.body.classList.remove("nrun", "nrace");
  }
  async function play(team) {
    const o = K.opts, L = team.slice().sort((a, b) => !!a.bot - !!b.bot); ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || INK; gt = 0; stopAt = 0; lastSec = -1; ten = false; lead = START; turn = 0; boardAt = tellAt = 0; newTrack(); document.body.classList.add("nrun"); document.body.classList.toggle("nrace", race());
    const worn = L.map(p => Mochi.parse(Mochi.look(p.look))); if (race()) for (const [name, color] of RIVALS.slice(0, o.bots)) { let look = ""; for (let k = 0; k < 20; k++) { look = Mochi.guest(); const a = Mochi.parse(look); if (!worn.some(b => a.h === b.h || a.skin === b.skin)) break; } worn.push(Mochi.parse(look)); L.push({ id: "rival" + L.length, name, color, look, bot: true, rival: true, fig: S.figure({ look, color }) }); }
    runs = L.map((p, i) => { const r = fresh(p), row = Math.floor(i / 4), x = row && i === L.length - 1 && i % 4 === 0 ? 1 : LINE[Math.min(4, L.length - row * 4)][i % 4]; r.lanePos = x; r.lane = Math.round(x) || 0; r.dist += row * 2.6; r.skill = race() ? SKILL[o.speed] - i * .02 : .94 - i * .015; if (!p.rival && p.fig) r.from = p.fig.root.position.clone(); return r; });
    for (const r of people()) K.tell(r.p, { t: "q", k: "run", g: o.goal, ti: race() ? "سباق " + o.dist + " م" : GOALS[o.goal] }); X.air("wind", .8); S.noFit = true; S.handheld(0); S.offset(0, 0);
    K.ribbon(GOALS[o.goal], race() ? o.dist + " متر" + (o.bots ? " · " + arNum(o.bots, "منافس واحد", "منافسين اثنين", "منافسين", "منافس") : "") : o.goal === "survive" ? arNum(o.lives, "روح وحدة", "روحين", "أرواح", "روح") + ": كمّلوا أطول مسافة" : "اجمعوا أكثر نقاط في " + { 60: "دقيقة", 90: "دقيقة ونص", 120: "دقيقتين" }[o.time], 1800);
    const A0 = [-1.2, 3.6, -1.1], A1 = [-.6, 2.1, -14.7], x = people().length === 1 ? runs[0].lanePos * LW : 0; S.tween(1.9, e => { turn = e; S.eye = [mix3(A0, [x * .55, 4.15, -6.8], e), mix3(A1, [x * .4, .75, -20.5], e), lerp(34, 62, e)]; }, S.Ease.io, .15); await S.wait(2.15); if (K.phase !== "intro") return;
    turn = 1; split = dark = true; S.renderer.shadowMap.autoUpdate = false; K.count(() => { on = true; }, "انطلقوا!", "أصفر = قفز · أزرق = انزلاق · أحمر = غيّروا الممر");
  }
  async function finish() {
    if (!on) return; on = false; over = true; const o = K.opts, run = race(), L = run ? standing() : runs.slice().sort((a, b) => scoreOf(b) - scoreOf(a)), P = people(), solo = L.length === 1, top = L[0], key = "runBest:" + [o.goal, o.speed, run ? o.dist : o.goal === "time" ? o.time : o.lives].join(":"), old = +(localStorage.getItem(key) || 0);
    const mine = run ? Math.min(...P.filter(r => r.done).map(r => r.doneAt)) : Math.max(0, ...P.map(scoreOf)), rec = Number.isFinite(mine) && mine > 0 && (!old || (run ? mine < old : mine > old)), tell = v => run ? exact(v) : pointsN(v); if (rec) try { localStorage.setItem(key, mine); } catch (_) { void _; }
    for (const r of P) K.tell(r.p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" }); if (o.goal === "time") sfx.whistle(.7); await S.wait(run ? .5 : 1); if (K.phase !== "play") return;
    const row = (r, i) => ({ p: r.p, place: run ? i + 1 : undefined, score: run ? r.done ? exact(r.doneAt) : metres(r) + " م" : scoreOf(r), note: r.p.rival ? "روبوت" : [run ? "" : metres(r) + " م", coinsN(r.coins), r.loops ? arNum(r.loops, "لفّة 360", "لفّتين 360", "لفّات 360") : "", r.crashes ? "صدمات " + r.crashes : "بدون ولا صدمة"].filter(Boolean).slice(0, L.length > 4 ? 1 : 9).join(" · ") });
    const R = new Map(runs.map(r => [r.p, r])), most = (k, n) => X.most(p => R.has(p) ? R.get(p)[k] : 0, n), T = K.team.length > 1, [a, b, c, d] = T ? [most("coins", 5), most("near", 2), most("broke", 2), most("flips", 3)] : [], clear = T ? K.team.filter(p => R.has(p) && !R.get(p).crashes) : [], n = (p, k) => p ? R.get(p)[k] : 0;
    const awards = [X.award("🪙", "جامع العملات", a, coinsN(n(a, "coins"))), X.award("🛡️", "ولا صدمة", clear.length === 1 ? clear[0] : null), X.award("⚡", "بالمللي", b, arNum(n(b, "near"), "مرة", "مرتين", "مرات", "مرة")), X.award("💥", "كسّار الجدران", c, arNum(n(c, "broke"), "مرة", "مرتين", "مرات", "مرة")), X.award("🤸", "ملك الشقلبات", d, arNum(n(d, "flips"), "مرة", "مرتين", "مرات", "مرة"))].filter(Boolean);
    zone = world.zoneNo(top.dist); const all = L.map(row), tie = !run && !solo && all[0].score === all[1].score; scenery(); X.over({ rows: all, tie, title: run && !solo ? wins(top.p.name) : undefined, sub: !P.length || !(mine > 0) || !Number.isFinite(mine) ? "" : rec ? "رقم قياسي جديد: " + tell(mine) : (run ? "أفضل وقت هنا " : "أعلى نتيجة هنا ") + tell(old), prize: solo ? rec : run ? true : undefined, awards });
  }
  function update(dt) {
    if (K.phase === "setup") { const L = K.ordered(); for (const id of kits.keys()) if (!L.some(p => p.id === id)) unkit(id); for (const p of L) if (p.fig) { const q = p.fig.root.position; kitOf(p).stand(q.x, 0, q.z, p.fig.size); } return; }
    if (!runs.length) return; if (on) rules(dt); else if (!over) for (const r of runs) if (r.free) r.lanePos = lerp(r.lanePos, r.lane, ease(dt, 15)); if (!runs.length) return; for (const r of runs) put(r); if (!over) { dial(); if (split) { board(); phones(); } }
  }
  return X.go(update, { world, press, finish, get runs() { return runs; }, get rows() { return rows; }, get on() { return on; }, get split() { return split; }, get gt() { return gt; }, set gt(v) { gt = v; }, get zone() { return zone; }, set zone(v) { zone = v - 1; } });
}
