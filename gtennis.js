// «مضرب نار»: tennis for one or two people. The phone is the racket in the hand: its swing picks the shot, its strength the pace, its moment the direction.
// The rules (ball, points, the computer's players) are in tennisplay.js; the six places, the ball and the rackets in tennis3d.js. Here: the players (their own characters), the camera, replays and the course of a match.
// The court: x sideways, y from the near baseline to the far one, z up. In the scene that is (x, z, -y).
import { game, TAU } from "./pickkit.js?v=1798834051";
import { createCourt, VENUES } from "./tennis3d.js?v=1798834051";
import { rules, STAGES, DIFFS, TIME_SCALE, CL, NET, YN, YF } from "./tennisplay.js?v=1798834051";

const NEAR = ["الحارة", "الشاطئ", "النادي", "الصحراء", "الاستاد", "النهائي"], SIZE = 1.4, FIRE = "#ff7a2e";      // SIZE: how tall the players are on the court
const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, damp = (dt, rate) => 1 - Math.exp(-dt * rate);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, blend = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const spring = (c, k, to, w, dt) => { const x = c[k], v = c["v" + k] || 0, f = 1 + 2 * dt * w, a = dt * w * w, d = 1 / (f + dt * a); c[k] = (f * x + dt * v + dt * a * to) * d; c["v" + k] = (v + a * (to - x)) * d; };
const unlocked = d => clamp(Math.floor(+(localStorage.getItem("stage_" + d) || 0)) || 0, 0, STAGES.length - 1), to = name => name.startsWith("ال") ? "لل" + name.slice(2) : "ل" + name, games = n => arNum(n, "شوط", "شوطين", "أشواط", "شوط"), pair = (a, b) => "\u2066" + a + " – " + b + "\u2069";

// ------------------------------------------------------------------ sounds
const A = {
  hit: p => { Snd.tone(240 + p * 120, 70, .12, "triangle", .5); Snd.noise(.07, 1800, 0, .35 + p * .3, "highpass"); sfx.tock(clamp(.5 + p * .5, .5, 1)); }, bounce: () => Snd.tone(150, 60, .08, "sine", .3), wall: () => { Snd.tone(1250, 900, .12, "sine", .12); Snd.noise(.05, 2600, 0, .16, "highpass"); },
  whiff: () => sfx.whish(.7), cheer: k => { sfx.clap(Math.min(1, .75 * k)); if (k > 1.2) sfx.cheer(.9); }, aww: () => sfx.aww(.9), fire: () => sfx.fire(.9), perfect: () => { Snd.tone(1175, 1175, .09, "triangle", .16); Snd.tone(1568, 1568, .16, "triangle", .16, .07); },
};

document.head.insertAdjacentHTML("beforeend", `<style id="tenniscss">
#tsplit { position: fixed; top: 0; bottom: 0; left: 50%; width: calc(var(--u) * .5); margin-left: calc(var(--u) * -.25); background: linear-gradient(90deg, #2b1206 32%, #ffc23d 32% 68%, #2b1206 68%); display: none; pointer-events: none; } body.tsp #tsplit { display: block; }
.thn { left: 50%; bottom: calc(var(--u) * 2); transform: translateX(-50%); display: flex; align-items: center; gap: calc(var(--u) * .9); background: var(--ink); color: #fff; border-radius: calc(var(--u) * 1.5); border-bottom: calc(var(--u) * .4) solid #ffc23d; padding: calc(var(--u) * .7) calc(var(--u) * 1.9) calc(var(--u) * .5); font: 800 calc(var(--u) * 1.7)/1.3 var(--text); white-space: nowrap; direction: rtl; } .thn b { font: 400 calc(var(--u) * 2.5)/1.1 var(--display); color: #ffc23d; } .thn.l { left: 25%; } .thn.r { left: 75%; }
body:has(#sndgate.on) .thn:not(.l):not(.r) { left: calc(var(--u) * 20); }
#tcam { position: fixed; left: calc(var(--u) * 3); bottom: calc(var(--u) * 9.4); width: calc(var(--u) * 17.5); box-sizing: border-box; z-index: 4; display: flex; flex-direction: column; gap: calc(var(--u) * .4); background: var(--card); color: var(--on); border: calc(var(--u) * .34) solid var(--line); border-radius: calc(var(--u) * 1.6); box-shadow: 0 calc(var(--u) * .6) 0 var(--drop); padding: calc(var(--u) * .7); text-align: center; direction: rtl; } #tcam img { width: 100%; height: calc(var(--u) * 9.6); object-fit: contain; background: var(--ink); border-radius: calc(var(--u) * .9); } #tcam b { font: 800 calc(var(--u) * 1.4)/1.3 var(--text); }
.thn i { width: calc(var(--u) * 1.3); height: calc(var(--u) * 1.3); border-radius: 50%; background: #ff4f3d; animation: trec 1s steps(2, jump-none) infinite; } @keyframes trec { to { opacity: .25; } }
</style>`);

export default async function () {
  let K = null, R = null, G = null, seats = {}, foes = {}, md = "solo", split = false, on = false, gt = 0, clock = 0, cam = "menu", boardAt = 0, sign = null, signKey = "", people2 = -1, lastPlace = -1, joy = 0, serveT = 0, seenAt = -1e9, toldAt = 0, camTip = "", camSees = 0;
  const line = document.createElement("div"); line.id = "tsplit"; document.getElementById("c").after(line);
  const two = () => !!K && K.ordered().length > 1, versus = () => two() && K.opts.mode === "duo", level = () => K ? K.opts.level : "normal";
  const X = await game({
    game: "tennis", title: "مضرب نار", people: "1–2 لاعبين", min: 1, max: 2, bots: true, podium: [0, 0, -7.4],
    steps: [["flick", "أرجحوا الجوال", "لما تنطبق الدائرة على الدائرة بالأرض"], ["swipe", "نوّعوا الضربات", "من تحت لفوق: توب سبين ولوب. من فوق لتحت: سلايس وساحقة"], ["tap", "ولّعوا المضرب", "كل ضربة بالوقت الصح تسخّنه، وإذا امتلى تجيكم ضربة النار!"]],
    defaults: { mode: "duo", level: "normal", stage: 0, place: "auto" },
    opts: [
      { k: "mode", label: "اللعب", show: two, items: [["duo", "ضد بعض"], ["team", "فريق ضد الكمبيوتر"]] },
      { k: "level", label: "الصعوبة", show: () => !versus() || K.ordered().some(p => p.bot), items: [["easy", "سهلة"], ["normal", "متوسطة"], ["hard", "صعبة"]] },
      { k: "stage", label: "الخصم", show: () => !versus() && unlocked(level()) > 0, get items() { return STAGES.slice(0, K ? unlocked(level()) + 1 : 9).map((s, i) => [i, s.name]); } },
      { k: "place", label: "الملعب", get items() { return [["auto", versus() ? "مفاجأة" : "ملعب الخصم"], ...NEAR.map((n, i) => [String(i), n])]; } },
    ],
    make: p => { p.tn = { w: "", hand: "", key: "" }; zero(p); }, keep: o => o.k === "st" ? "st" : undefined,
    spot: (p, i, n) => ({ at: [(i - (n - 1) / 2) * 1.5, 0, -5.3], act: rest(p) }), message, menu, play, clean, key: (code, down) => { if (on && K.phase === "play" && !K.paused) G.key(code, down); },
    optChanged: k => { if (K.phase !== "setup") return; if (k === "level") { K.opts.stage = unlocked(level()); K.optsDom(); } if (k !== "level" && R) scene(); },
  }), { S, THREE, Acts } = X; K = X.K; K.opts.stage = unlocked(level()); R = createCourt(THREE, S);
  const zero = p => Object.assign(p.tn, { hits: 0, exact: 0, fires: 0, best: 0, pts: 0 });

  // ------------------------------------------------------------------ what the rules want to know and to have shown
  const sideName = w => { const p = seats[w]; return p ? p.name : foes[w] ? foes[w].name : ""; }, human = w => !!seats[w] && !seats[w].bot && !K.away(seats[w]);
  const H = {
    sound: A, robot: w => !human(w), busy: skip => K.phase !== "play" || !!show && show.lock && show.t <= (show.hold || 1e9) && (skip && show.t > .3 ? (end(), true) : true),
    tell(w, o) { const p = seats[w]; if (!p || p.bot) return; if (o.k === "hit") { p.tn.hits++; if (o.ok) p.tn.exact++; if (o.fire) p.tn.fires++; } K.tell(p, Object.assign({ t: "b" }, o)); },
    start(first) { plan2 = []; show = first && G.score.gp + G.score.ga > 0 ? { kind: "server", t: 0, dur: 1.9, lock: true } : null; rig.p = rig.a = null; serveT = 0; },
    hit(w, type, power, fire) {
      const b = G.ball, v = Math.hypot(b.vx, b.vy, b.vz) * 3.6, p = seats[w]; BODY[w].at = [b.x, b.y, b.z]; if (p) p.tn.best = Math.max(p.tn.best, Math.round(v)); shot.at = gt; shot.who = w; shot.punch = Math.max(shot.punch, type === "smash" || fire ? 1.6 : power * .7); const f = figOf(w); if (f) f.feel(type === "smash" || fire ? "joy" : "grin", .7);
      if (type === "smash" || fire) shot.cheer = Math.max(shot.cheer, .7); else if (G.rally > 6) shot.cheer = Math.max(shot.cheer, .3); if (show && show.kind !== "live") { show = null; plan2 = []; }
    },
    point(i) {
      const good = i.winner === "p" || md === "duo", o = i.winner === "p" ? G.pl : G.ai, W = seats[i.winner], by = G.sideOf(shot.who) === i.winner && seats[shot.who] || W, foe = STAGES[G.stage].name; shot.cheer = good ? 1 : .35; if (by) by.tn.pts++; if (i.net) shot.net = [G.ball.x, .22];
      if (good) R.burst(o.x, o.y, 2.2, 26, "#ffd43b", 3.2, { up: 2.4, size: .2, life: .9 }); for (const w of G.cast()) { const f = figOf(w); if (f) f.feel(G.sideOf(w) === i.winner ? "joy" : "sad", 2.2); }
      if (i.game && !i.over) K.ribbon(md === "duo" ? "الشوط لـ " + sideName(i.game) : i.game === "p" ? "الشوط لكم!" : "الشوط " + to(foe), "الأشواط " + pair(G.score.gp, G.score.ga), 1700); else K.news(md === "duo" ? "نقطة لـ " + sideName(i.winner) : i.winner === "p" ? "نقطة لكم!" : "نقطة " + to(foe), i.reason, 1900, good ? W ? W.color : "#8dff9a" : "#ff9a7a");
      if (!(!i.net && (i.smash || i.rally >= 8) || i.over)) return i.game ? 2.7 : 2.1; const from = Math.max(film.length ? film[0].t : 0, shot.at - 1.05), who = shot.who;
      plan2 = [{ kind: "replay", dur: 0, lock: true, begin() { this.from = from; this.to = Math.min(gt, from + 3.4); this.dur = (this.to - this.from) / .52; this.who = who; this.angle = Math.random() < .5 ? 1 : -1; } }]; show = { kind: "live", t: 0, dur: 1.15 }; return 1.75;
    },
    over(w) { plan2.push({ kind: "win", dur: 2.9, lock: true, who: w, begin() { shot.cheer = 1; if (md === "duo" || w === "p") R.confetti(9, w === "p" ? G.pl.x : G.ai.x, w === "p" ? 3 : CL - 3); } }); if (!show) end(); },
  };
  G = rules(H);

  // ------------------------------------------------------------------ the players: their own characters, a racket in the hand
  const figOf = w => seats[w] ? seats[w].fig : foes[w] ? foes[w].fig : null, hand = p => p.tn.hand || (p.tn.w && G.handOf(p.tn.w)) || "R";
  const E = { m: new THREE.Matrix4(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), q: new THREE.Quaternion() };
  const turn = (q, y, z) => { E.y.set(...y).normalize(); E.z.set(...z); E.z.addScaledVector(E.y, -E.z.dot(E.y)).normalize(); E.x.crossVectors(E.y, E.z); return q.setFromRotationMatrix(E.m.makeBasis(E.x, E.y, E.z)); };      // the racket: y along it, z out of its strings
  function equip(f, color, side) { if (f.gear && f.gear.side === side) return; if (f.gear) { f.letGo(f.gear.h); S.drop(f.gear.b); f.handQ.L = f.handQ.R = null; } const b = R.blade(); f.gear = { side, b, h: f.hold(R.racket(color), side, [0, 0, 0]) }; f.root.add(b); }
  // in the menu and at the end: the racket up, beside the head
  function rest(p) { return (b, t, dt) => { const s = hand(p) === "L" ? 1 : -1, up = p.ready && !p.bot && K.phase === "setup"; (up ? Acts.cheer : Acts.idle)(b, t, dt); hang(b, t, s, up); }; }
  function hang(b, t, s, up) { const side = s > 0 ? "L" : "R"; if (!b.gear || b.gear.side !== side) return; if (!up) b.put(s > 0 ? "aL" : "aR", s * .43, .47 + Math.sin(t * 1.9) * .008, .2); b.handQ[side] = turn(b.handQ[side] || new THREE.Quaternion(), [s * (up ? .25 : .32), 1, .05], [s * -.25, 0, 1]); }

  const newBody = () => ({ px: 0, py: 0, vr: 0, vf: 0, ph: 0, hand: [.2, .4, 1.05], free: [-.1, .45, 1.05], dir: [-.2, .5, .8], nor: [0, .8, -.6], twist: 0, bend: .2, tilt: 0, drop: 0, sw: 9, last: 0, side: 1, kind: "flat", z: 1, hf: [0, 1, 0], J: null, prep: 0, at: null, c: null, lx: 0, jump: 0 }), BODY = {}, fresh = () => { for (const w of ["p", "p2", "a", "a2"]) BODY[w] = newBody(); }; fresh();
  // the racket hand on its way through a stroke, in the player's own space: r to their right, f to the net, u up. s: which side the ball is on, h: +1 right-handed, t: -1 far behind, 0 the hit, 1 swung through
  function stroke(kind, s, h, t, z) {
    const over = kind === "smash" || kind === "serve"; let Q;
    if (over) Q = [[[.24 * h, -.2, 1.56], [.1 * h, -.72, -.5]], [[.17 * h, .24, 2.0], [.05 * h, .24, .97]], [[-.26 * h, .5, .82], [-.3 * h, .4, -.86]]];
    else {
      const lift = kind === "top" ? .28 : kind === "lob" ? .4 : kind === "slice" || kind === "drop" ? -.42 : 0, fore = s * h > 0, u = clamp(z, .62, 1.7);
      Q = fore ? [[[.6 * s, -.34, 1.05 - lift * .8], [.4 * s, -.84, .36 - lift]], [[.56 * s, .4, u], [.82 * s, .52, .08]], [[-.24 * s, .44, 1.38 + lift * .8], [-.56 * s, -.12, .76 + lift]]]
        : [[[.46 * s, -.16, 1.0 - lift * .7], [.55 * s, -.76, .34 - lift]], [[.44 * s, .46, u], [.78 * s, .6, .08]], [[-.44 * s, .34, 1.36 + lift * .8], [-.74 * s, .05, .66 + lift]]];
    }
    const [a, b, k] = t < 0 ? [Q[0], Q[1], soft(t + 1)] : [Q[1], Q[2], soft(t)], hd = blend(a[0], b[0], k); if (t > 0 && t < 1 && !over) hd[1] += Math.sin(Math.PI * t) * .16; return [hd, unit(blend(a[1], b[1], k))];
  }
  // The body the camera phone saw: thirteen joints as directions, so nobody's arms get longer than the figure's own.
  function seen(Hm) {
    const q = []; if (Hm.k) for (let i = 0; i < 13; i++) q.push([-Hm.k[i * 3], -Hm.k[i * 3 + 2], -Hm.k[i * 3 + 1]]);
    else if (Hm.j) {                                                             // only a flat picture: a bone that looks too short must be pointing towards the phone
      for (let i = 0; i < 13; i++) q.push([-Hm.j[i * 2] * .5, 0, -Hm.j[i * 2 + 1] * .5]); for (const [a, b, l, s] of [[1, 3, .29, 1], [2, 4, .29, 1], [3, 5, .27, 1], [4, 6, .27, 1]]) q[b][1] = q[a][1] + s * Math.sqrt(Math.max(0, l * l - (q[b][0] - q[a][0]) ** 2 - (q[b][2] - q[a][2]) ** 2)) * .9;
    } else return null; return q;
  }
  const dirOf = (q, a, b) => unit(sub(q[b], q[a]));
  // from that space (metres of a grown person) into the figure's own: x to its left, y up, z to the front, short legs and short arms
  const P = a => [-.85 * a[0], Math.max(.14, .83 * a[2] - .435), .9 * a[1]], D = a => unit([-a[0], a[2], a[1]]), J_N = 42;
  const qa = new THREE.Quaternion();
  function pose(who, dt) {
    const ball = G.ball, phase = G.phase, o = G.who2o(who), B = BODY[who], near = G.sideDir(who), Hm = G.isHuman(who) ? G.HUM[who] : null, lefty = Hm ? G.handOf(who) === "L" : false, h = lefty ? -1 : 1, first = !B.J, dx = o.x - B.px, dy = o.y - B.py, jump = Math.hypot(dx, dy); B.px = o.x; B.py = o.y;
    if (dt > 0 && jump < 1.2) { const k = damp(dt, 13); B.vr += (dx * near / dt - B.vr) * k; B.vf += (dy * near / dt - B.vf) * k; B.ph += jump * 3.4; } else if (jump >= 1.2) B.vr = B.vf = 0;
    const sp = Math.hypot(B.vr, B.vf), run = clamp((sp - .35) / 2.6, 0, 1), mr = B.vr / (sp || 1), mf = B.vf / (sp || 1), t = gt + (near > 0 ? 0 : 1.3) + (who.length > 1 ? .6 : 0);
    // --- what this player is up to
    if (o.swing > B.last + .05) { B.sw = 0; B.side = o.side || 1; B.kind = o.kind || "flat"; B.z = phase === "rally" ? clamp(ball.z, .5, 2.1) : 1; B.c = B.at; B.at = null; } B.last = o.swing; B.sw += dt;
    const mine = phase === "rally" && ball.last === G.other(G.sideOf(who)) && (ball.y - NET) * near < 3, v = Math.max(5, Math.abs(ball.vy)), eta = mine ? G.ahead(who) / v + (ball.bounces ? 0 : Math.max(0, ball.eta * .2)) : 9, close = mine && Math.abs(ball.x - o.x) < 3.4, serving = phase === "serve" && G.server === G.sideOf(who) && (G.sideOf(who) === "p" ? G.server1() === who : who === "a"), over = mine && ball.z > 2.15 && ball.vz < 1 && eta < .5;
    const wantPrep = close && eta > -.25 ? soft(1 - (eta - .1) / .62) : 0; B.prep += (wantPrep - B.prep) * damp(dt, 11); const side = B.sw < .6 ? B.side : close ? ((ball.x + ball.vx * Math.max(0, eta) * .8 - o.x) * near >= -.05 ? 1 : -1) : h, live = Hm && human(who) && G.racketLive(who), q = Hm && human(who) && G.camActive(who) ? seen(Hm) : null, mood = o.mood;
    const hit = B.sw < .24, through = B.sw < .62;                                // swinging now; still on the way back from it
    // --- goals for hands, racket and trunk
    let hd = [.6 * h, .24, 1.08], dir = [.26 * h, .2, .94], free = [-.4 * h, .27, .95], twist = 0, lean = .2 + run * .12 * mf, tilt = run * .16 * mr, drop = .075 + (mine ? .03 : 0), rate = 12, nor = null;
    if (run > .2 && !close) { const a = Math.sin(B.ph); hd = blend(hd, [.62 * h, .1 + a * .2 * h, 1.08], run); free = blend(free, [-.42 * h, .12 - a * .28 * h, .98], run); }
    if (B.prep > .02 && !through) { const [a, d] = stroke(over ? "smash" : "flat", side, h, -1 + .25 * B.prep, 1); hd = blend(hd, a, B.prep); dir = unit(blend(dir, d, B.prep)); free = blend(free, over ? [-.22 * h, .34, 1.86] : side * h > 0 ? [-.02 * h, .52, 1.2] : add(a, [-.02 * side, .03, .08]), B.prep); twist = (over ? .5 * h : .85 * side) * B.prep; drop += .05 * B.prep; }
    if (serving) { const b = clamp(ball.z + .1, .72, 1.24); free = [-.5 * h, .42, b]; hd = [.64 * h, .1, .98]; dir = [.34 * h, .3, .89]; twist = .18 * h; }
    if (through) {
      const p = clamp(B.sw / .2, 0, 1), back = soft((B.sw - .3) / .32), [a, d] = stroke(B.kind, B.side, h, p, B.z), big = B.kind === "smash" || B.kind === "serve"; hd = blend(a, hd, back); dir = unit(blend(d, dir, back)); twist = lerp(lerp(.15, -.6, soft(p)) * (big ? h : B.side), 0, back); rate = 34; lean += (big ? .34 : .1) * (1 - back) * p; free = blend(big ? [-.3 * h, .2, .9] : B.side * h > 0 ? [-.42 * h, .1, 1.15] : add(a, [.03 * h, .02, .09]), free, back);
      if (hit) nor = [0, 1, B.kind === "top" ? -.3 : B.kind === "slice" ? .4 : 0];
    }
    if (live) {                                                                  // the racket is the phone: same direction, same turn of the wrist
      const d = unit(Hm.rk.d), w = through ? 1 - soft(1 - B.sw / .3) * .75 : 1; dir = unit(blend(dir, d, w)); nor = nor ? unit(blend(nor, unit(Hm.rk.n), w)) : unit(Hm.rk.n); if (!serving) twist = lerp(twist, clamp(d[0] * .5, -.6, .6), .6); const arm = [(.6 + .04 * Math.abs(d[0])) * h + .26 * d[0], .2 + .28 * d[1], 1.0 + .42 * d[2]]; hd = blend(hd, arm, w); rate = Math.max(rate, 24);
    }
    if (q && !mood) {                                                            // the arms and the trunk as the camera sees them
      const arm = (s, a, b, c) => add(add([s * .2, 0, 1.42], dirOf(q, a, b), .29), dirOf(q, b, c), .27), w = through ? .45 + .55 * soft(B.sw / .4) : 1, r = h > 0 ? arm(1, 2, 4, 6) : arm(-1, 1, 3, 5), u = unit(sub(blend(q[1], q[2], .5), blend(q[7], q[8], .5))), sr = unit(sub(q[2], q[1]));
      if (!live) { hd = blend(hd, r, w); dir = unit(blend(dir, unit(add(sub(r, [h * .2, 0, 1.42]), [0, .05, .06])), .6 * w)); } if (!serving) free = h > 0 ? arm(-1, 1, 3, 5) : arm(1, 2, 4, 6); lean = clamp(u[1], -.4, .7); tilt = clamp(u[0], -.5, .5); if (sr[0] > .05) twist = clamp(Math.atan2(-sr[1], sr[0]), -.9, .9); rate = Math.max(rate, 18);
    }
    if (mood) { if (mood > 0) { hd = [.36 * h, .12, 1.92 + Math.sin(t * 9) * .05]; free = [-.4 * h, .12, 1.88 - Math.sin(t * 9) * .05]; dir = [.25 * h, .05, .97]; nor = null; lean = 0; twist = Math.sin(t * 4.5) * .25; drop = .02; } else { hd = [.3 * h, .14, .72]; free = [-.28 * h, .13, .72]; dir = [.12 * h, .42, -.9]; nor = null; lean = .42; twist = 0; drop = .05; } rate = 10; }
    const k = first ? 1 : damp(dt, rate), ks = first ? 1 : damp(dt, 10); B.hand = blend(B.hand, hd, k); B.free = blend(B.free, free, first ? 1 : damp(dt, Math.min(rate, 16))); B.dir = unit(blend(B.dir, dir, k)); B.twist += (twist - B.twist) * k; B.bend += (lean - B.bend) * ks; B.tilt += (tilt - B.tilt) * ks; B.drop += (drop - B.drop) * ks;
    let n = nor || [0, 1, .15]; n = add(n, B.dir, -dot(n, B.dir)); if (len(n) < .12) n = add([0, 0, 1], B.dir, -B.dir[2]); B.nor = unit(blend(B.nor, unit(n), first ? 1 : damp(dt, 22)));
    // --- a ball far to the side or high up: a step towards it, a jump
    const soon = close && eta < .24 && eta > -.1 ? soft(1 - eta / .24) : 0, bz = ball.z + ball.vz * Math.max(0, eta), bx = (ball.x + ball.vx * Math.max(0, eta) - o.x) * near, c = B.c && B.sw < .2 ? [(B.c[0] - o.x) * near, B.c[2]] : soon ? [bx, bz] : null, far = c ? clamp(Math.abs(c[0]) - 1.05, 0, 1.1) * Math.sign(c[0]) * (B.c && B.sw < .2 ? 1 : soon) : 0, high = c ? clamp(c[1] - 2.0, 0, 1.2) * (B.c && B.sw < .2 ? 1 : soon) : 0;
    B.lx += (far - B.lx) * damp(dt, far ? 26 : 7); B.jump += (high - B.jump) * damp(dt, high ? 26 : 9); const hop = (mood > 0 ? Math.abs(Math.sin(t * 6.2)) * .24 : 0) + B.jump;
    // --- the figure
    const J = new Float32Array(J_N), a = -Math.cos(B.ph) * .3 * run, face = Math.atan2(B.vr, Math.max(B.vf, 0) + 2.4) * .75 * run, breathe = Math.sin(t * (mine ? 9 : 3)) * (mine ? .01 : .006); let hp = P(B.hand), fp = P(B.free), dp = D(B.dir), np = D(B.nor);
    J[1] = .42 - B.drop * .45 - .03 * run + Math.abs(Math.sin(B.ph)) * .05 * run + breathe; J[3] = B.bend * .8; J[4] = -(face * .45 + B.twist); J[5] = B.tilt;
    let see = mood > 0 ? [0, 1, .12] : mood < 0 ? [0, .8, -.7] : unit(sub([(ball.x - o.x) * near, (ball.y - o.y) * near, ball.z], [0, .1, 1.3])); const ya = clamp(Math.atan2(see[0], Math.max(see[1], .12)), -1.05, 1.05), pi = clamp(Math.asin(clamp(see[2], -1, 1)), -.5, .55); see = [Math.sin(ya) * Math.cos(pi), Math.cos(ya) * Math.cos(pi), Math.sin(pi)]; B.hf = unit(blend(B.hf, see, first ? 1 : damp(dt, 9)));
    J[6] = clamp(-Math.asin(clamp(B.hf[2], -1, 1)) - J[3] * .7, -.7, .5); J[7] = clamp(-Math.atan2(B.hf[0], B.hf[1]) - J[4] * .9, -1.25, 1.25); J[8] = -B.tilt * .5;
    const head = [-Math.sin(J[5]) * .6, .93, Math.sin(J[3]) * .6], outside = v => { const q = sub(v, head), f = Math.hypot(q[0] / .55, q[1] / .53, q[2] / .5); return f >= 1 ? v : add(head, f < .15 ? [q[0] < 0 ? -.55 : .55, 0, .1] : q, f < .15 ? 1 : 1 / f); }; hp = outside(hp); fp = outside(fp);
    if (B.c && B.sw < .2) { const u = [-((B.c[0] - o.x) * near - B.lx) / SIZE, (B.c[2] - hop) / SIZE, (B.c[1] - o.y) * near / SIZE]; hp = blend(hp, add(u, dp, -R.REACH), soft(1.25 - B.sw / .16)); }      // the strings are where the ball was
    J[9] = h > 0 ? fp[0] : hp[0]; J[10] = h > 0 ? fp[1] : hp[1]; J[11] = h > 0 ? fp[2] : hp[2]; J[12] = h > 0 ? hp[0] : fp[0]; J[13] = h > 0 ? hp[1] : fp[1]; J[14] = h > 0 ? hp[2] : fp[2];
    for (const [i, s] of [[15, 1], [18, -1]]) { const ph = B.ph + (s < 0 ? Math.PI : 0), g = s > 0 ? a : -a, lift = Math.max(0, Math.sin(ph)) * .2 * run; J[i] = s * (.15 - .03 * run) - mr * g; J[i + 1] = .08 + lift + (B.jump > .1 ? .05 : 0); J[i + 2] = (s > 0 ? .05 : -.04) * (1 - run) + mf * g; J[s > 0 ? 21 : 22] = -lift * 2.6; }
    J[23] = 1 - Math.abs(hop - (B.hop || 0)) * 0; J[25] = J[26] = 1; B.hop = hop; turn(qa, dp, np); J[27] = qa.x; J[28] = qa.y; J[29] = qa.z; J[30] = qa.w; J[31] = o.x + B.lx * near; J[32] = o.y; J[33] = hop; J[34] = mood; J[35] = B.sw < .3 ? 1 : 0;
    for (let i = 0; i < 3; i++) { J[36 + i] = hp[i] + dp[i] * (R.REACH + .2); J[39 + i] = hp[i] + dp[i] * (R.REACH - .16); } J.lefty = lefty; B.J = J; return J;
  }

  // ------------------------------------------------------------------ memory of the last seconds: what replays, the tail of the ball and the streaks of the rackets are made from
  const film = [], keep = 9;
  function shoot(dt) { const who = G.cast(), b = G.ball, serve = G.phase === "serve"; film.push({ t: gt, b: [b.x, b.y, b.z], on: G.phase !== "wait", col: serve ? "#d6ff3c" : b.shot.color, fire: b.fire && !serve, who, J: who.map(w => pose(w, dt)) }); while (film.length > 2 && gt - film[0].t > keep) film.shift(); }
  function moment(t) {                                                           // the picture at time t, between the two nearest ones
    let i = film.length - 1; if (t >= film[i].t) return film[i]; while (i > 0 && film[i - 1].t > t) i--; const b = film[i], a = film[Math.max(0, i - 1)]; if (a === b || a.who.length !== b.who.length) return b; const k = clamp((t - a.t) / (b.t - a.t || 1), 0, 1), far = len(sub(a.b, b.b)) > 4;
    return { t, b: far ? b.b : blend(a.b, b.b, k), on: b.on, col: a.col, fire: a.fire, who: b.who, J: b.J.map((q, j) => { const p = a.J[j], r = new Float32Array(J_N); if (Math.hypot(p[31] - q[31], p[32] - q[32]) > 1.2) return q; const s = p[27] * q[27] + p[28] * q[28] + p[29] * q[29] + p[30] * q[30] < 0 ? -1 : 1; for (let m = 0; m < J_N; m++) r[m] = lerp(p[m] * (m > 26 && m < 31 ? s : 1), q[m], k); r[34] = q[34]; r[35] = q[35]; r.lefty = q.lefty; return r; }) };
  }

  // ------------------------------------------------------------------ the camera
  const rig = { p: null, a: null }, shot = { punch: 0, cheer: 0, net: [0, 0], who: "p", at: -9 }; let show = null, plan2 = [];
  function follow(s, dt, aspect) {                                               // from behind one side, a little above, leaning with the ball
    const near = s === "p", D1 = near ? 1 : -1, list = G.cast().filter(w => w[0] === s).map(G.who2o), px = list.reduce((a, o) => a + o.x, 0) / list.length * D1, py = Math.min(...list.map(o => near ? o.y : CL - o.y)), ball = G.ball, bx = ball.x * D1, serve = G.phase === "serve" && G.server === s && md !== "team", lively = clamp(G.rally / 14, 0, 1);
    const wide = Math.max(split ? 41 : 52, md === "team" ? 56 : 0) * Math.PI / 180, tall = 2 * Math.atan(Math.tan(wide / 2) / aspect) * 180 / Math.PI, base = Math.max(34, tall), high = G.phase === "rally" || G.phase === "point" ? clamp((ball.z - 3.6) * .3, 0, 1.8) : 0;
    const to = serve ? { x: px * .8 + .75, y: py - 7.4, z: 2.95, lx: px * .35, ly: 12, lz: 1.0, f: Math.max(40, tall) } : { x: px * (split ? .86 : .62) + bx * .05, y: Math.min(py, 6) * .8 - 11.5, z: 4.75 + lively * -.35, lx: px * (split ? .55 : .3) + bx * .1, ly: Math.min(py, 6) * .8 + 11.8, lz: 1.12 + high, f: base - lively * 1.6 - shot.punch * 2.2 };
    const c = rig[s] ||= Object.assign({}, to); for (const k of ["x", "y", "z", "lx", "ly", "lz", "f"]) spring(c, k, to[k], k === "lz" ? 5 : serve ? 3.2 : k === "x" || k === "lx" ? 4.2 : 2.7, dt);
    const j = G.shake * .0036, q = a => Math.sin(gt * a) * j, w = (x, y, z) => [x * D1, near ? y : CL - y, z]; return { pos: w(c.x + q(61), c.y, c.z + q(73)), at: w(c.lx + q(57) * 2, c.ly, c.lz + q(67) * 2), fov: c.f, near: s, turn: !near };
  }
  // Shows: moments when the picture leaves the players' backs. lock: the game waits for it (a swing skips it)
  function end() { const was = show; show = plan2.shift() || null; if (show) { show.t = 0; if (show.begin) show.begin(); } else if (was && was.kind === "win") finish(); }
  function director(dt) {
    const s = show; if (!s || s.kind === "live") return null; const t = s.t, u = clamp(t / (s.dur || 1), 0, 1), { pl, ai, ai2 } = G;
    if (s.kind === "open") { const k = soft(t / 2.6); return { pos: [lerp(-15, -4, k), lerp(-9, -12, k), lerp(15, 9, k)], at: [lerp(6, 1, k), lerp(26, 17, k), lerp(2.5, 2, k)], fov: lerp(46, 40, k) }; }      // first the whole place
    if (s.kind === "foe") {                                                      // … then the other side
      const o = ai, k = t / 2.2; if (md === "team") { const x = (ai.x + ai2.x) / 2, y = Math.max(ai.y, ai2.y); return { pos: [x + lerp(-.9, .5, k), y - lerp(7.4, 6.6, k), lerp(1.3, 1.8, k)], at: [x, y, 1.55], fov: 50 }; } return { pos: [o.x + lerp(-1.5, -.6, k), o.y - lerp(5.2, 4.4, k), lerp(1.1, 1.5, k)], at: [o.x, o.y, 1.5], fov: 40 };
    }
    if (s.kind === "server") { const o = G.server === "p" ? G.who2o(G.server1()) : ai, D1 = G.server === "p" ? 1 : -1; return { pos: [o.x + D1 * lerp(2.6, 1.9, u), o.y + D1 * lerp(4.3, 3.6, u), 1.35], at: [o.x + D1 * .15, o.y, 1.2], fov: 40, turn: D1 > 0 }; }
    if (s.kind === "replay") {
      const T = lerp(s.from, s.to, u), m = moment(T), i = Math.max(0, m.who.indexOf(s.who)), J = m.J[i], D1 = G.sideDir(s.who); s.m = m; s.T = T;
      const hero = { pos: [J[31] + s.angle * 2.9, J[32] + D1 * 4.1, .8], at: [J[31], J[32], 1.35] }, bx = m.b[0] * D1, by = D1 > 0 ? m.b[1] : CL - m.b[1], W3 = (x, y, z) => [x * D1, D1 > 0 ? y : CL - y, z], side = { pos: W3(s.angle * 7.3, lerp(-2.5, by - 4, .74), 2.2), at: W3(bx * .72, by + 1.2, Math.max(.7, m.b[2] * .72)) }, c = s.c ||= { px: 0, py: 0, pz: 0, ax: 0, ay: 0, az: 0, on: false }, h = T < shot.at + .3 ? hero : side;
      if (!c.on || (h === side && !c.side)) { c.px = h.pos[0]; c.py = h.pos[1]; c.pz = h.pos[2]; c.ax = h.at[0]; c.ay = h.at[1]; c.az = h.at[2]; for (const k in c) if (k[0] === "v") c[k] = 0; c.on = true; if (h === side) c.side = true; } for (const [k, v] of [["px", h.pos[0]], ["py", h.pos[1]], ["pz", h.pos[2]], ["ax", h.at[0]], ["ay", h.at[1]], ["az", h.at[2]]]) spring(c, k, v, 5, dt); return { pos: [c.px, c.py, c.pz], at: [c.ax, c.ay, c.az], fov: h === hero ? 44 : 52, turn: h === hero ? D1 > 0 : D1 < 0, roll: h === hero ? s.angle * -.05 : 0 };
    }
    if (s.kind === "win") { const o = s.who === "p" ? pl : ai, D1 = s.who === "p" ? 1 : -1, a = t * .42 + .5, r = lerp(5.8, 4.3, soft(t / 4)), x = o.x + (md === "team" ? D1 * 2.3 * (s.who === "p" ? 1 : -1) : 0); return { pos: [x + Math.sin(a) * r, o.y + D1 * Math.cos(a * .5) * r, 1.45 + Math.sin(t * .3) * .35], at: [x, o.y, 1.35], fov: md === "team" ? 54 : 42, turn: D1 > 0 }; }
    return null;
  }

  // ------------------------------------------------------------------ what lies on the floor and flies up
  function floorMarks() {                                                        // rings on the floor: where the ball will come up, closing in on the moment to swing
    const ball = G.ball, rally = G.phase === "rally";
    for (const w of G.cast()) {
      if (!human(w) || ball.last !== G.other(G.sideOf(w)) || !rally || !ball.meet) continue; if (md === "team" && (ball.meet.x < 0) !== (w === "p")) continue; const s = G.plan(w), D1 = G.sideDir(w), tt = G.ahead(w) / Math.max(5, Math.abs(ball.vy)), eta = Math.max(tt, ball.bounces ? 0 : ball.eta - .1), col = Math.abs(tt) < .14 && ball.bounces ? "#6bff8e" : ball.fire ? FIRE : "#ffffff", x = s.x + .7 * D1, y = clamp(s.y + .3 * D1, YN + .5, YF - .5), k = clamp(eta / 1.25, 0, 1);
      R.flat("disc", "floor", x, y, .028, .62, col, .16); R.flat("ring", "floor", x, y, .032, .62, col, .95); if (tt > -.2) R.flat("ring", "floor", x, y, .034, .62 + k * 2.1, col, .35 + (1 - k) * .6); if (G.camActive(w)) R.flat("arrow", "face", s.x, s.y, 2.9 + Math.abs(Math.sin(gt * 6)) * .18, .2, seats[w].color, .9);
    }
    if (ball.land && !ball.bounces && rally) R.flat("soft", "floor", ball.land.x, ball.land.y, .026, .34 + Math.sin(gt * 9) * .05, ball.shot.color, .8);
    for (const w of ["p", "p2", "a"]) { const p = seats[w]; if (!p) continue; const o = G.who2o(w), h = G.HUM[w].heat; R.flat("soft", "floor", o.x, o.y, .024, .62, p.color, .75); if (h >= .72) R.flat("soft", "floor", o.x, o.y, .025, .75 + Math.sin(gt * 10) * .06, FIRE, (h - .6) * 2); }
  }
  function effects() {
    for (const e of G.fx) {
      const u = e.t / e.life; if (e.k === "ring") R.flat("ring", "face", e.x, e.y, e.z, e.size * (.3 + u), e.color, (1 - u) * .95); else if (e.k === "wave") R.flat("soft", "floor", e.x, e.y, .04, e.size * (.3 + u * 1.2), e.color, (1 - u) * .8); else if (e.k === "mark") R.flat("disc", "floor", e.x, e.y, .02, .13, "#2b3040", (1 - u) * .34);
      else if (e.k === "glass") R.flat("hex", e.wall, e.wall === "l" ? -8.48 : e.wall === "r" ? 8.48 : e.x, e.wall === "f" ? YF - .02 : e.wall === "n" ? YN + .02 : e.y, e.z, 1.5 + u * .8, "#dff4ff", (1 - u) * .95);
      else if (e.k === "net" && !e.done) { e.done = true; shot.net = [e.x, .24]; } else if (e.k === "spark" && !e.done) { e.done = true; R.burst(e.x, e.y, e.z, 12 + Math.round(e.power * 26), e.color, 3 + e.power * 6, { size: .15 + e.power * .1, life: .55 }); }
      else if (e.k === "label") R.write({ id: e, text: e.text, sub: e.sub || "", color: e.color, x: e.x, y: e.y, z: e.z + e.t * .7, h: split ? .1 : .115, pop: u < .12 ? .6 + u / .12 * .55 : 1.15 - Math.min(.15, (u - .12) * .6), alpha: clamp((1 - u) * 3, 0, 1) });
    }
  }
  // puts a moment of the film on the court
  function stageIt(dt) {
    const s = show, replay = s && s.kind === "replay" && s.m ? s.m : null, cur = replay || film[film.length - 1]; if (!cur) return; const T = replay ? s.T : gt; R.people.length = 0;
    cur.who.forEach((w, i) => {
      const f = figOf(w), J = cur.J[i]; if (!f || !f.root) return; const near = G.sideDir(w), c = seats[w] ? seats[w].color : foes[w].color; if (f.root.parent !== R.moving) R.moving.add(f.root); equip(f, c, J.lefty ? "L" : "R"); f.J = J; if (f.act !== act) { f.act = act; f.rate = 0; f.handQ.L = f.handQ.R = null; } f.root.visible = true; f.size = SIZE; f.root.position.set(J[31], J[33], -J[32]); f.root.rotation.set(0, near > 0 ? Math.PI : 0, 0); R.people.push({ root: f.root, size: SIZE, side: G.sideOf(w) }); if (f.name) f.name.visible = md === "team" && !!seats[w] && !s;
      const hist = []; for (let j = 0; j < 14; j++) { const m = j ? moment(T - j * .013) : cur; if (m.who.length <= i || !m.J[i][35] || (j && m.t < film[0].t + .02)) break; const q = m.J[i]; hist.push([[q[36], q[37], q[38]], [q[39], q[40], q[41]]]); } f.gear.b.userData.lay(hist, cur.fire ? "#ffb13d" : "#ffffff");
    });
    const trail = []; if (cur.on && (G.phase !== "serve" || replay)) { let last = cur.b; for (let j = 0; j < 26; j++) { const m = j ? moment(T - j * .0165) : cur; if (len(sub(m.b, last)) > 2.6) break; trail.push(m.b); last = m.b; } if (trail.length > 2 && len(sub(trail[0], trail[1])) < .02) trail.length = 0; }
    const views = s && s.kind !== "live"; if (!views) { floorMarks(); effects(); } if (cur.fire && cur.on && dt > 0 && Math.random() < .8) R.burst(...cur.b, 2, Math.random() < .5 ? FIRE : "#ffd43b", .9, { size: .24, life: .5, g: -1.5 }); shot.net[1] *= Math.exp(-dt * 3.2); shot.punch *= Math.exp(-dt * 4); shot.cheer = Math.max(0, shot.cheer - dt * (G.phase === "over" ? .02 : .34));
    R.frame({ dt, clock: gt, cheer: Math.max(shot.cheer, s && ["win", "open"].includes(s.kind) ? .85 : 0), ball: { x: cur.b[0], y: cur.b[1], z: cur.b[2], on: cur.on && !(s && ["win", "open"].includes(s.kind)), col: cur.col, fire: cur.fire }, trail, net: shot.net });
    const A1 = S.cw / S.ch, one = director(dt); R.views = one ? [one] : split ? [Object.assign(follow("p", dt, A1 / 2), { box: [0, .5], top: .2 }), Object.assign(follow("a", dt, A1 / 2), { box: [.5, .5], top: .2 })] : [follow("p", dt, A1)]; document.body.classList.toggle("tsp", !one && split);
  }
  const act = b => { const J = b.J; if (!J) return; b.q.set(J.subarray(0, 27)); const k = J.lefty ? "L" : "R"; (b.handQ[k] ||= new THREE.Quaternion()).set(J[27], J[28], J[29], J[30]).normalize(); };

  // ------------------------------------------------------------------ writing: cards, the clock, small signs
  const serving = w => G.phase === "serve" && G.server === G.sideOf(w) && (w[0] === "a" || G.server1() === w);
  function board() {
    const [a, b] = G.ptsText(), W = ["p", "p2", "a", "a2"].filter(w => seats[w] || w === "a" && foes.a), deep = G.phase === "over";
    K.board(W.map(w => { const p = seats[w] || foes.a, near = w[0] === "p", h = G.HUM[w] ? G.HUM[w].heat : 0, hot = h >= .985, mine = !!seats[w]; return { p, score: deep ? G.score[near ? "gp" : "ga"] : near ? a : b, text: mine && K.away(p) ? "الآلي يلعب عنه" : serving(w) ? "عنده الإرسال" : hot ? "ضربة النار!" : mine ? "الحرارة" : md === "team" ? "الخصوم" : "الخصم", bar: mine ? h : undefined, barC: hot ? "#ffd43b" : "#ff7a1a", on: serving(w) || hot, dim: mine && K.away(p), mood: hot ? "joy" : undefined }; }), "wide");
    const c = G.close(), deuce = !!G.ptsText()[2]; K.clock(pair(G.score.gp, G.score.ga), c ? c[1] === "match" ? "نقطة المباراة!" : "نقطة الشوط" : G.phase === "rally" && G.rally >= 4 ? "تبادل ×" + G.rally : deuce ? "تعادل" : "الفوز بـ" + games(G.gamesToWin()), !!c && c[1] === "match");
  }
  function signs() {                                                             // one small sign at the lower edge: a replay, or who has to serve
    let key = "", html = "", cls = "thn"; if (show && show.kind === "replay") { key = "replay"; html = "<i></i><b>إعادة</b><span>أرجحوا للتخطي</span>"; }
    else if (G.phase === "serve" && !H.busy() && serveT > .7) { const w = G.server === "p" ? G.server1() : "a"; if (human(w)) { key = "serve" + w; html = "<b>" + (md === "duo" ? "إرسال " + esc(seats[w].name) : "إرسالكم") + "</b><span>أرجحوا المضرب</span>"; if (split) cls += w === "p" ? " l" : " r"; } }
    if (key === signKey) return; signKey = key; if (sign) sign.off(); sign = key ? X.box(html, cls) : null;
  }
  function told(w) { const p = seats[w]; if (!p || p.bot) return; const near = w[0] === "p", [a, b] = G.ptsText(), s = G.score, o = { t: "b", k: "st", h: Math.round(G.HUM[w].heat * 50) / 50, sv: serving(w) && !H.busy() ? 1 : 0, a: near ? a : b, b: near ? b : a, g: near ? s.gp : s.ga, f: near ? s.ga : s.gp, n: G.gamesToWin() }, key = JSON.stringify(o); if (key !== p.tn.key) { p.tn.key = key; K.tell(p, o); } }

  // ------------------------------------------------------------------ phones: the rackets, and a third one that may stand aside as a camera
  function message(p, m) {
    const w = p.tn.w; if (m.t === "aim") { if (on && w) G.orient(w, m.d, m.n); return; } if (m.t !== "act") return;
    if (m.k === "hand") { p.tn.hand = m.v === "L" ? "L" : "R"; if (w) G.HUM[w].handPref = p.tn.hand; }
    else if (m.k === "swing" && on && w && K.phase === "play" && !K.paused) { H.sound === A && sfx.whish(.2); G.playerSwing({ power: m.power, lat: m.lat, vert: m.vert, ago: m.ago, up: m.up, back: m.back }, w); if (performance.now() - seenAt < 4000 && !m.back) K.send({ t: "swung", p: w === "p" ? 1 : 2 }); }
    else if (m.k === "cam" && ["setup", "over"].includes(K.phase)) K.remove(p.id);      // this phone is only the camera now
  }
  const names = () => { const L = K.phase === "setup" || K.phase === "over" ? K.ordered().filter(p => !p.bot) : [seats.p, seats.a || seats.p2].filter(Boolean); return L; };
  // while the camera phone is being put in its place the menu shows what it sees: its own screen looks away from the players
  let eye = null, askAt = 0; function camBox() {
    const t = performance.now(), want = K.phase === "setup" && t - seenAt < 4000; if (!want) { if (eye) { eye.remove(); eye = null; } return; } if (t > askAt) { askAt = t + 1000; K.send({ t: "preview" }); }
    if (!eye) { eye = document.createElement("div"); eye.id = "tcam"; eye.innerHTML = '<img alt=""><b></b>'; document.body.appendChild(eye); } const s = camTip && CAM_TIP[camTip] ? CAM_TIP[camTip]() : camSees ? "الكاميرا تشوفكم ✔" : "الكاميرا وصلت"; if (eye.lastChild.textContent !== s) eye.lastChild.textContent = s;
  }
  function camera(m) { if (m.t === "frame") { if (eye && typeof m.img === "string" && m.img.startsWith("data:image/")) eye.firstChild.src = m.img; return; } const first = performance.now() - seenAt > 4000; seenAt = performance.now(); if (m.tip !== undefined) camTip = m.tip; if (m.t === "pose") camSees = m.ok ? (Array.isArray(m.P) ? m.P.length : 1) : 0; if (first) toldAt = 0; if (on) G.camera(m); }
  function toCamera() {                                                          // the camera phone has to know how many play (upright for one, lying for two) and who already holds a racket phone
    const t = performance.now(); if (t - seenAt > 9000 || t - toldAt < 1000) return; toldAt = t; const L = names(), n = on ? md === "solo" ? 1 : 2 : Math.max(1, Math.min(2, K.ordered().filter(p => !p.bot).length)); K.send({ t: "mode", mode: n > 1 ? "duo" : "solo", names: { 1: L[0] ? L[0].name : "", 2: L[1] ? L[1].name : "" }, held: { 1: L[0] && !K.away(L[0]) ? L[0].name : "", 2: L[1] && !K.away(L[1]) ? L[1].name : "", cam: true }, cols: { 1: L[0] ? L[0].color : "", 2: L[1] ? L[1].color : "" } }); K.send({ t: "state", setup: !on });
  }
  { const was = K.onMessage; K.onMessage = m => { if (m.from === "camera") camera(m); else was(m); }; }
  const CAM_TIP = { turn: () => split || md === "team" && on ? "اقلبوا جوال الكاميرا بالعرض" : "لفّوا جوال الكاميرا", dark: () => "الإضاءة ضعيفة على الكاميرا", nobody: () => "الكاميرا ما تشوف أحد", one: () => "الكاميرا تشوف لاعب واحد بس", near: () => "ارجعوا خطوة عن الكاميرا", far: () => "قرّبوا من الكاميرا شوي", edge: () => "تعالوا لنص صورة الكاميرا" };

  // ------------------------------------------------------------------ the course of a match
  const placeOf = () => { const o = K.opts.place; return o !== "auto" ? +o || 0 : versus() ? -1 : STAGES[Math.min(K.opts.stage, STAGES.length - 1)].venue; };
  const any = () => pick([0, 1, 2, 3, 4, 5].filter(i => i !== lastPlace));
  function scene(i = placeOf()) { if (i < 0) i = lastPlace >= 0 && cam === "menu" && K.phase === "setup" ? lastPlace : any(); lastPlace = i; R.place(i); R.showBoard({ big: "مضرب نار" }); S.lit(0, 0, -5, 11); }
  function menu() { cam = "menu"; S.eye = null; S.noFit = false; K.opts.stage = Math.min(K.opts.stage, unlocked(level())); scene(); S.cut([-1.2, 3.6, 7.6], [-.6, 2.1, -6], 34); S.offset(.17, .02, true); S.handheld(1); }
  function clean() {
    on = false; cam = "menu"; show = null; plan2 = []; S.eye = null; S.noFit = false; joy = 0; sign = null; signKey = ""; document.body.classList.remove("tsp"); if (!R) return; G.stop(); R.views = null; R.hide(); R.people.length = 0; film.length = 0; fresh(); for (const k in foes) foes[k].fig.remove(); foes = {}; seats = {};
    for (const p of K.players.values()) { p.tn.w = ""; const f = p.fig; if (!f) continue; f.J = null; f.rate = .07; f.size = 1; f.root.scale.setScalar(1); if (f.root.parent !== S.scene) S.scene.add(f.root); if (f.gear) f.gear.b.visible = false; }
  }
  async function play(team) {
    const o = K.opts, L = [...team].sort((a, b) => a.bot - b.bot), stage = Math.min(o.stage, unlocked(o.level)), c = STAGES[stage]; md = L.length < 2 ? "solo" : o.mode; split = md === "duo" && !L[1].bot; cam = "play"; lastPlace = o.place !== "auto" ? +o.place || 0 : md === "duo" ? any() : c.venue; seats = { p: L[0] }; if (L[1]) seats[md === "duo" ? "a" : "p2"] = L[1];
    R.place(lastPlace); R.lit(); S.noFit = true; S.offset(0, 0, true); S.handheld(0); X.air("crowd", .5); fresh(); film.length = 0; gt = 0; shot.at = -9; shot.cheer = 0; rig.p = rig.a = null;
    if (md !== "duo") for (const [k, i] of md === "team" ? [["a", 0], ["a2", 1]] : [["a", 0]]) { const used = [...team.map(p => p.look), ...Object.values(foes).map(f => f.look)]; let n = stage * 2 + i + 1; while (used.includes(Mochi.of(n))) n++; foes[k] = { id: "foe" + i, name: c.name, look: Mochi.of(n), color: c.color, fig: S.figure({ look: Mochi.of(n), color: c.color, dye: c.color, to: R.moving, size: SIZE }) }; }
    for (const w in seats) { const p = seats[w]; zero(p); p.tn.w = w; p.tn.key = ""; G.HUM[w].handPref = p.tn.hand || "auto"; if (p.fig.name) p.fig.name.visible = false; } G.startMatch({ mode: md, diff: o.level, stage }); on = true; show = { kind: "open", t: 0, dur: 3, lock: true };
    for (const w in seats) { const p = seats[w]; K.tell(p, { t: "q", k: "racket", n: w === "p" ? 1 : 2, team: md === "team" ? 1 : 0 }); told(w); } R.showBoard({ big: "مضرب نار" });
    K.ribbon(VENUES[lastPlace], (md === "duo" ? "" : "الخصم " + (stage + 1) + " من " + STAGES.length + " · ") + "الفوز بـ" + games(G.gamesToWin()), 1700); await S.wait(2.2); if (K.phase !== "intro") return;
    if (md !== "duo") { show = { kind: "foe", t: 0, dur: 2.2, lock: true }; const t = X.title("ضد " + c.name, md === "team" ? "اثنين ضد اثنين" : "السرعة " + "★".repeat(1 + Math.round(stage * .8))); await S.wait(2); t.off(); if (K.phase !== "intro") return; }
    show = null; K.count(() => { serveT = 0; }, "العبوا!", "وجّهوا جوالاتكم للشاشة");
  }
  function finish() {
    if (!on || K.phase !== "play") return; on = false; const o = K.opts, won = G.score.gp > G.score.ga, L = [seats.p, seats.p2, seats.a].filter(Boolean), s = pair(G.score.gp, G.score.ga), stage = G.stage, c = STAGES[stage];
    for (const p of L) K.tell(p, { t: "q", k: "note", ti: "خلصنا!", tx: "شوفوا الشاشة الكبيرة" });
    const note = p => (p.tn.best ? "أسرع ضربة " + p.tn.best + " كم/س" : "") + (p.tn.exact ? " · بالمللي " + p.tn.exact : ""), B = X.most(p => p.tn.best, 30), C = X.most(p => p.tn.exact, 2), F = X.most(p => p.tn.fires, 1), awards = L.length < 2 ? [] : [X.award("⚡", "أسرع ضربة", B, B && B.tn.best + " كم/س"), X.award("🎯", "بالمللي", C, C && arNum(C.tn.exact, "ضربة", "ضربتين", "ضربات", "ضربة")), X.award("🔥", "ضربة النار", F, F && arNum(F.tn.fires, "مرة", "مرتين", "مرات", "مرة"))];
    if (md === "duo") { const rows = [["p", G.score.gp], ["a", G.score.ga]].map(([w, n]) => ({ p: seats[w], score: n, note: note(seats[w]) })).sort((a, b) => b.score - a.score); X.over({ rows, tie: false, sub: "الأشواط " + s, awards }); return; }
    const last = stage >= STAGES.length - 1, more = won && !last && stage >= unlocked(o.level); if (won && !last) { if (more) try { localStorage.setItem("stage_" + o.level, stage + 1); } catch (_) { void _; } o.stage = Math.min(stage + 1, unlocked(o.level)); } const next = STAGES[o.stage];
    for (const p of L) p.score = p.tn.pts; X.overTeam({ won, title: won ? last ? "أبطال كل الملاعب!" : "فزتوا على " + c.name + "!" : "الفوز " + to(c.name) + " هالمرة", sub: "الأشواط " + s + (won ? last ? "" : " · الخصم الجاي: " + next.name : " · حاولوا من جديد!"), rows: L.map(p => ({ p, score: p.tn.pts, note: note(p) })), awards });
  }

  // ------------------------------------------------------------------ every frame, before the figures move
  S.on((_, raw) => {
    const real = Math.min(.1, raw); clock += real; if (!on) return; let dt = real * TIME_SCALE; if (G.freeze > 0) { G.freeze -= real; dt *= .05; } else if (G.slowmo > 0) { G.slowmo -= real; dt *= .36; }
    gt += dt; const s = show, held = s && s.kind === "replay"; if (s) { s.t += real; if (s.t >= s.dur && !["open", "foe"].includes(s.kind)) end(); if (!on) return; } if (!held) for (let left = dt; left > 1e-6;) { const h = Math.min(left, 1 / 120); G.step(h); left -= h; }
    G.stepFx(real); G.shake = Math.max(0, G.shake - real * 26); if (!held) shoot(dt); serveT = G.phase === "serve" && !H.busy() ? serveT + real : 0; stageIt(real);
  });
  function update(dt, raw) {
    for (const p of K.players.values()) if (p.fig && !on) equip(p.fig, p.color, hand(p)); toCamera(); camBox(); if (K.phase === "setup" && people2 !== K.players.size) { people2 = K.players.size; K.optsDom(); K.refresh(); if (K.opts.place === "auto" && R.at >= 0) scene(); }
    if (on) { if (clock > boardAt || boardAt > clock + 1) { boardAt = clock + .12; if (K.phase === "play" || K.phase === "countdown") { board(); signs(); } for (const w in seats) told(w); } } else R.step(Math.max(0, dt), clock, joy);
    void raw;
  }
  return X.go(update, { R, G, H, film, rig, shot, BODY, moment, finish, get show() { return show; }, set show(v) { show = v; }, get seats() { return seats; }, get foes() { return foes; }, get on() { return on; }, get cam() { return cam; }, get gt() { return gt; }, get state() { return { phase: K.phase, on, md, split, rules: G.phase, show: show && show.kind, server: G.server, rally: G.rally, score: Object.values(G.score).join(), at: R.at, film: film.length, sees: camSees, tip: camTip && CAM_TIP[camTip] ? CAM_TIP[camTip]() : "" }; } });
}
