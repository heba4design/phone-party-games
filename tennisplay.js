// The rules of مضرب نار: the ball, the points, the computer's players, and what the racket and camera phones say. No picture and no writing in here: gtennis.js is the show, tennis3d.js the court.
// rules(H) is one table of the game. H is what the rules want to know or to have shown:
//   sound { hit(p) bounce() wall() whiff() cheer(k) aww() perfect() fire() } · tell(who, o): to the phone of that player · robot(who): the computer plays in this person's place
//   busy(skip): the picture is showing something else and the game waits (skip: a swing ends it) · start(first): a serve, first: of a new game · hit(who, type, power, fire) · point(info) → seconds until the next serve · over(winner)
// ---------------------------------------------------------------- constants
export const CW = 8.23, CL = 23.77, NET = CL / 2, NH = 0.95, SVC = 6.4;          // the court, in metres: x sideways, y from the near baseline to the far one, z up
export const TIME_SCALE = 0.85, RX = 8.5, YN = -4.5, YF = CL + 4.5, ZC = 16, WALL = 0.72;      // glass walls all round: the ball comes back off them, so nothing is ever "out"
const LAG = 0.12;                                                                // a swing is told by the phone about this long after the arm really moved; a phone that says how long ago it was (ago) is counted exactly
// every stage has its own opponent and its own place (venue: see tennis3d.js)
export const STAGES = [
  { name: "المبتدئ", venue: 0, speed: 3.1, reach: 1.35, react: 0.48, whiff: 0.17, pace: 1.10, err: 0.14, color: "#4cc26a" },
  { name: "الهاوي", venue: 1, speed: 3.6, reach: 1.45, react: 0.40, whiff: 0.13, pace: 1.06, err: 0.11, color: "#20b5c9" },
  { name: "لاعب النادي", venue: 2, speed: 4.1, reach: 1.55, react: 0.33, whiff: 0.09, pace: 1.03, err: 0.09, color: "#ff9d2e" },
  { name: "المحترف", venue: 3, speed: 4.6, reach: 1.65, react: 0.26, whiff: 0.06, pace: 0.96, err: 0.06, color: "#ffe08a" },
  { name: "النجم", venue: 4, speed: 5.1, reach: 1.75, react: 0.20, whiff: 0.04, pace: 0.90, err: 0.04, color: "#f0386b" },
  { name: "البطل", venue: 5, speed: 5.6, reach: 1.90, react: 0.14, whiff: 0.02, pace: 0.84, err: 0.03, color: "#ffd65c" },
];
export const DIFFS = {
  easy:   { label: "سهل",   speed: 0.85, whiff: 0.06, pace: 1.04, games: 2 },
  normal: { label: "متوسط", speed: 1.00, whiff: 0.00, pace: 1.00, games: 2 },
  hard:   { label: "صعب",   speed: 1.12, whiff: -0.02, pace: 0.92, games: 3 },
};
// the computer in a person's place swings like a person: how fast it runs, how far off its moment can be (seconds), how often it misses, how hard it hits
const ROBOT = { easy: { v: 4.4, late: 0.17, miss: 0.17, p: [0.2, 0.55] }, normal: { v: 5.3, late: 0.12, miss: 0.1, p: [0.3, 0.75] }, hard: { v: 6.2, late: 0.075, miss: 0.05, p: [0.45, 0.95] } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);

// Each shot type flies and bounces differently.
export const SHOTS = {
  flat:  { name: "مستقيمة",          color: "#d6ff3c", rest: 0.75, keep: 0.80, g: 9.8 },
  top:   { name: "توب سبين",         color: "#ffa94d", rest: 0.84, keep: 0.93, g: 13.5 },
  lob:   { name: "لوب عالية",        color: "#74c0fc", rest: 0.55, keep: 0.70, g: 9.8 },
  slice: { name: "سلايس",            color: "#b197fc", rest: 0.50, keep: 0.88, g: 8.6 },
  drop:  { name: "ساقطة قرب الشبكة", color: "#63e6be", rest: 0.42, keep: 0.45, g: 9.8 },
  smash: { name: "ساحقة!",           color: "#ff6b6b", rest: 0.70, keep: 0.86, g: 9.8 },
  serve: { name: "إرسال",            color: "#d6ff3c", rest: 0.75, keep: 0.80, g: 9.8 },
};


export function rules(H) {
  const now = H.now || (() => performance.now());
  let mode = "solo", diff = "normal", stage = 0;                                 // solo: against the computer · duo: two players · team: two players against two of the computer's
  let AI_SPEED = 4.3, AI_REACH = 1.6, AI_REACT = 0.3, AI_WHIFF = 0.08, AI_PACE = 1, AI_ERR = 0.08;
  function applyStage() {
    const s = STAGES[stage], d = DIFFS[diff];
    AI_SPEED = s.speed * d.speed; AI_REACH = s.reach; AI_REACT = s.react; AI_WHIFF = Math.max(0.01, s.whiff + d.whiff); AI_PACE = s.pace * d.pace; AI_ERR = s.err;
  }
  const gamesToWin = () => mode === "duo" ? 3 : DIFFS[diff].games;

  // ---------------------------------------------------------------- game state
  const body = (x, y) => ({ x, y, swing: 0, side: 1, kind: "flat", run: 0, tx: x, ty: y, homeX: x, mood: 0 });
  const pl = body(0, -0.5), ai = body(0, CL + 0.5), pl2 = body(2.3, -0.5), ai2 = body(2.3, CL + 0.5);
  const ball = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, last: null, bounces: 0, land: null, meet: null, eta: 0, trail: [], shot: SHOTS.flat, type: "flat", power: 0.4, fire: false };
  const score = { p: 0, a: 0, gp: 0, ga: 0 };
  let phase = "wait";                                                              // wait | serve | rally | point | over (the match is won)
  let server = "p", phaseT = 0, clock = 0, freeze = 0, shake = 0, slowmo = 0, rally = 0, wonLast = null;
  const fx = [];                                                                   // things that flash and fade: rings, sparks, words
  let meter = { power: 0, t: 0, who: "p" };
  const other = w => (w === "p" ? "a" : "p");
  function ptsText() {
    const n = ["0", "15", "30", "40"], { p, a } = score;
    return p >= 3 && a >= 3 ? (p === a ? ["40", "40", "تعادل"] : p > a ? ["أفضلية", "40", ""] : ["40", "أفضلية", ""]) : [n[p], n[a], ""];
  }
  // somebody is one point away from the match or from this game: [who, "match" or "game"]
  function close() { if (phase === "wait" || phase === "over") return null; const need = gamesToWin(), c = s => score[s] >= 3 && score[s] > score[other(s)]; for (const s of ["p", "a"]) if (c(s)) return [s, score["g" + s] === need - 1 ? "match" : "game"]; return null; }
  function startServe() {
    phase = "serve"; phaseT = 1.7; rally = 0; ball.last = null; ball.bounces = 0; ball.land = ball.meet = null; ball.trail = []; ball.shot = SHOTS.serve; ball.type = "serve"; ball.fire = false; ball.vx = ball.vy = ball.vz = 0;
    for (const o of [pl, pl2, ai, ai2]) o.mood = 0;
    if (mode !== "duo") {
      ai.homeX = mode === "team" ? -2.3 : 0; for (const o of AIS()) { o.x = o.homeX; o.y = CL + 0.5; o.tx = o.x; o.ty = o.y; } if (mode === "solo" && server === "a") ai.x = ai.tx = 1.2;
    }
    if (!camActive("p")) pl.x = mode === "team" ? -2.3 : server === "p" ? 1.2 : 0;
    H.start(score.p + score.a === 0);
  }
  function startMatch(q = {}) {
    mode = q.mode || "solo"; diff = DIFFS[q.diff] ? q.diff : "normal"; stage = clamp(q.stage | 0, 0, STAGES.length - 1); applyStage();
    score.p = score.a = score.gp = score.ga = 0; server = "p"; wonLast = null; fx.length = 0; freeze = shake = slowmo = 0; meter.t = 0; for (const o of [pl, pl2, ai, ai2]) { o.swing = 0; o.run = 0; } pl.x = 0; pl.y = -0.5; pl2.x = 2.3; pl2.y = -0.5; ai.x = 0; ai.y = CL + 0.5; ai2.x = 2.3; ai2.y = CL + 0.5;
    for (const w of ["p", "a"]) { HUM[w].heat = 0; HUM[w].lastShot = null; HUM[w].soon = 0; camReset(HUM[w]); } startServe();
  }
  const stop = () => { phase = "wait"; rally = 0; fx.length = 0; };
  // Launch the ball so it lands on (tx, ty) after about T seconds, clearing the net.
  // netAt: a mishit — the height (below the tape) at which the ball reaches the net instead.
  function shoot(who, type, fx_, fy, fz, tx, ty, T, netAt) {
    const sh = SHOTS[type]; let vz = 0;
    if (netAt != null) { const tn = Math.max(0.08, T * (NET - fy) / (ty - fy)); vz = (netAt - fz + 0.5 * sh.g * tn * tn) / tn; }
    else for (let i = 0; i < 40; i++) { vz = (0.5 * sh.g * T * T - fz) / T; const tn = T * (NET - fy) / (ty - fy); if (fz + vz * tn - 0.5 * sh.g * tn * tn > NH + 0.22) break; T += 0.06; }
    ball.x = fx_; ball.y = fy; ball.z = fz; ball.vx = (tx - fx_) / T; ball.vy = (ty - fy) / T; ball.vz = vz; ball.last = who; ball.bounces = 0; ball.shot = sh; ball.type = type; ball.why = null; rally++;
    // Follow the flight ahead, walls included: where it lands, and the top of its first bounce (the best place to meet it).
    const b = { x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz }, h = 1 / 120; let land = null, i = 0;
    for (; i < 1500; i++) {
      b.vz -= sh.g * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; walls(b);
      if (b.z <= 0.04 && b.vz < 0) { if (land) break; land = { x: b.x, y: b.y }; b.z = 0.04; b.vz *= -sh.rest; b.vx *= sh.keep; b.vy *= sh.keep; } else if (land && b.vz <= 0) break;
    }
    ball.land = land || { x: tx, y: ty }; ball.meet = { x: b.x, y: b.y }; ball.eta = i * h; ball.trail = []; phase = "rally";
    return Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6;                              // km/h
  }

  function endPoint(winner, reason) {
    if (phase !== "rally") return;
    for (const w of cast()) if (isHuman(w) && sideOf(w) !== winner && ball.last === winner) { const Hm = HUM[w]; if (now() - (Hm.soon || -1e9) < 1700) H.tell(w, { k: "miss", why: "early" }); Hm.soon = 0; }
    phase = "point"; score[winner]++; wonLast = winner; let game = ""; const lead = score.p - score.a;
    for (const [o, s] of [[pl, "p"], [pl2, "p"], [ai, "a"], [ai2, "a"]]) o.mood = s === winner ? 1 : -1;
    if ((score.p >= 4 || score.a >= 4) && Math.abs(lead) >= 2) { game = lead > 0 ? "p" : "a"; score["g" + game]++; score.p = score.a = 0; server = other(server); if (score.gp >= gamesToWin() || score.ga >= gamesToWin()) phase = "over"; }
    const net = ball.bounces === 0 && Math.abs(ball.y - NET) < 1.2; if (winner === "p" || mode === "duo") H.sound.cheer(game ? 1.6 : 1); else H.sound.aww();
    phaseT = H.point({ winner, reason, game, rally, net, smash: ball.type === "smash" || ball.fire, over: phase === "over" }); if (phase === "over") H.over(winner);
  }

  // ---------------------------------------------------------------- effects
  function impact(x, y, z, color, power, text, sub, who) {
    fx.push({ k: "ring", x, y, z, color, t: 0, life: 0.35, size: 0.6 + power * 0.9 }); fx.push({ k: "spark", x, y, z, color, power, t: 0, life: 0.05 }); fx.push({ k: "wave", x, y, z, color, t: 0, life: 0.45, size: 1.2 + power * 2.2 });
    if (text) fx.push({ k: "label", x, y, z: z + 0.9, color, text, sub, who, t: 0, life: 1.25 }); freeze = 0.035 + power * 0.045; shake = Math.max(shake, 3 + power * 9);
  }
  function stepFx(dt) { for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t >= e.life) fx.splice(i, 1); } }

  // ---------------------------------------------------------------- hitting
  // Who is on court: "p" player 1, "p2" the partner (team mode), "a" the opponent, "a2" the second computer opponent (team mode). The first letter is the side of the net.
  const sideOf = w => w[0], who2o = w => ({ p: pl, p2: pl2, a: ai, a2: ai2 })[w], sideDir = w => (sideOf(w) === "p" ? 1 : -1);
  const isHuman = w => w === "p" || (w === "p2" && mode === "team") || (w === "a" && mode === "duo"), AIS = () => (mode === "team" ? [ai, ai2] : [ai]), cast = () => mode === "team" ? ["p", "p2", "a", "a2"] : ["p", "a"];
  // how far the ball still is in front of somebody (+) or already behind them (-)
  const ahead = w => (ball.y - who2o(w).y) * sideDir(w);
  // A swing counts from a little before the ball arrives until a little after it passed: the news from the phone is always a bit late.
  const canReach = (w = "p") => {
    if (phase !== "rally" || ball.last !== other(sideOf(w)) || (ball.y - NET) * sideDir(w) >= 0 || ball.z > 3.3) return false;
    const d = ahead(w), v = Math.max(6, Math.abs(ball.vy)); return d < 2.4 + v * 0.04 && d > -1.7 - v * (LAG + 0.05) && Math.abs(ball.x - who2o(w).x) < 2.3;
  };
  // The swing's direction picks the shot; its strength only decides how fast and how deep it goes.
  function classify(power, vert) {
    if (vert < -0.3) return (ball.z > 1.9 && power > 0.45) ? "smash" : power < 0.3 ? "drop" : "slice";
    if (vert > 0.6 && power < 0.5) return "lob"; if (vert > 0.3) return "top"; return "flat";
  }
  // Send the ball: same power always gives the same speed and depth (only a small spread is left). d is how far past the net it lands, on the other player's side.
  function launch(who, type, power, aim, bx, by, bz, redo, net, extra) {
    const sh = SHOTS[type], Hm = HUM[who], last = Hm.lastShot, fire = extra && extra.fire; let d, T, scatter = 0.25 + power * 0.6, lim = 5.5;
    if (type === "serve")      { d = 2 + power * 4; T = 1.55 - power * 0.8; scatter = 0.6; lim = 3.4; }
    else if (type === "flat")  { d = 3 + power * 8.3 + rand(-0.3, 0.3); T = 1.9 - power * 1.2; }
    else if (type === "top")   { d = 4.5 + power * 6 + rand(-0.3, 0.3); T = 1.9 - power * 0.85; scatter *= 0.7; }
    else if (type === "lob")   { d = 7 + power * 4 + rand(-0.5, 0.5); T = 2.3; scatter = 0.7; }
    else if (type === "slice") { d = 3.5 + power * 6.5 + rand(-0.3, 0.3); T = 2.0 - power * 0.9; scatter *= 0.7; }
    else if (type === "drop")  { d = 1.0 + power * 3 + rand(0, 0.5); T = 1.35; scatter = 0.4; }
    else                       { d = 4 + power * 5 + rand(0, 0.8); T = 1.05 - power * 0.45; scatter = 0.8; }
    if (type !== "serve") T *= 1 - Math.min(0.14, rally * 0.009); if (fire) { T = Math.min(T * 0.72, 1.05); scatter = 0.3; d = Math.max(d, 7.5); }
    const ty = NET + sideDir(who) * d, y0 = redo ? last.y0 : by; if (redo) T *= clamp(Math.abs(ty - by) / Math.max(0.5, Math.abs(ty - y0)), 0.35, 1);   // already part of the way there
    const tx = clamp(aim + (redo ? last.off : rand(-scatter, scatter)), -lim, lim); if (redo) net = last.net; const netAt = !net ? null : redo ? last.netAt : NH * rand(0.25, 0.85);
    const kmh = shoot(sideOf(who), type, bx, by, bz, tx, ty, T, netAt); if (net) ball.why = net; if (redo) rally--; ball.power = fire ? 1 : power; ball.fire = !!fire; const o = who2o(who); o.kind = type; o.swing = 0.28;
    const word = fire ? "ضربة النار!" : extra && extra.word ? extra.word : type === "serve" ? "إرسال" : sh.name;
    H.sound.hit(power); impact(bx, by, bz, fire ? "#ff7a2e" : sh.color, fire ? 1 : power, word, (extra && extra.word ? sh.name + " · " : "") + Math.round(kmh) + " كم/س", who); if (fire) H.sound.fire(); else if (extra && extra.word === "بالمللي!") H.sound.perfect();
    meter = { power, t: 1.4, who }; if (type === "smash" || fire) { slowmo = 0.3; freeze = Math.max(freeze, 0.09); }
    H.tell(who, { k: "hit", p: +power.toFixed(2), name: word, heat: +(Hm.heat || 0).toFixed(2), fire: fire ? 1 : 0, ok: extra && extra.word ? 1 : 0 }); if (mode !== "duo") aiPlan(); H.hit(who, type, power, fire);
    Hm.lastShot = { t: now(), type, aim, off: tx - aim, y0, power, net, netAt, extra };
  }
  // m = { power 0..1, lat: sideways swing (- left, + right), vert: vertical swing (- down, + up) }
  function playerSwing(m, who = "p") {
    const power = clamp(+m.power || 0.5, 0.05, 1), lat = +m.lat || 0, vert = +m.vert || 0, o = who2o(who), D = sideDir(who), Hm = HUM[who], last = Hm.lastShot;
    o.swing = 0.28; o.kind = "flat"; if (phase === "wait" || H.busy(true)) return;
    if (phase === "over" || phase === "point") return;
    // The phone first reported the backswing, then the real (stronger) swing: correct the shot just hit.
    if (m.up && last && phase === "rally" && ball.last === sideOf(who) && (ball.y - NET) * D < 0 && now() - last.t < 700) { if (power > last.power) launch(who, last.type, power, last.aim, ball.x, ball.y, Math.max(ball.z, 0.5), true, null, last.extra); return; }
    if (phase === "serve" && server === sideOf(who)) { launch(who, "serve", power, Math.abs(lat) > 0.12 ? D * Math.sign(lat) * 1.8 : 0, o.x, o.y, 2.5, false); return; }        // in a team either partner may serve
    if (!canReach(who)) {
      if (m.up || m.back) return; if (phase === "rally" && ball.last === other(sideOf(who)) && (!ball.bounces || ahead(who) / Math.max(6, Math.abs(ball.vy)) > 0.32)) { Hm.soon = now(); return; }      // far too early: probably the arm drawing back, told only if no real swing follows
      H.sound.whiff(); if (phase === "rally" && ball.last === other(sideOf(who))) { const d = ahead(who); H.tell(who, { k: "miss", why: d > 0 ? "early" : "late" }); if (Math.abs(d) < 9) fx.push({ k: "label", x: o.x, y: o.y, z: 2.4, color: "#ffd43b", text: d > 0 ? "بدري!" : "متأخر!", who, t: 0, life: 0.9 }); } return; }
    const dx = ball.x - o.x, v = Math.max(6, Math.abs(ball.vy)), off = ahead(who) / v + (m.ago >= 0 ? clamp(m.ago / 1000 + 0.035, 0.04, 0.3) : LAG); o.side = dx * D >= 0 ? 1 : -1;       // off: how many seconds too early (+) or too late (-)
    const type = classify(power, vert), exact = Math.abs(off) < 0.075, good = Math.abs(off) < 0.15; Hm.heat = Math.min(1, (Hm.heat || 0) + (exact ? 0.34 : good ? 0.14 : 0.04)); const fire = Hm.heat >= 0.999 && type !== "drop" && type !== "lob"; if (fire) Hm.heat = 0;
    // Direction: mostly where the swing travels, plus timing (early = across, late = down the line).
    const timing = clamp(off / 0.2, -1, 1), swingAim = Math.abs(lat) > 0.12 ? D * Math.sign(lat) * (1.3 + 2 * Math.min(1, Math.abs(lat) / 0.9)) : 0; let tx = swingAim - o.side * D * timing * (swingAim ? 0.9 : 2.6); if (type === "drop") tx *= 0.75;
    launch(who, type, exact ? Math.min(1, power + 0.1) : power, tx, ball.x, clamp(ball.y, o.y - 1.5, o.y + 1.5), Math.max(ball.z, 0.5), false, null, { fire, word: exact ? "بالمللي!" : "" });
  }
  function aiPlan() {
    const tx = clamp(ball.meet.x, -6.5, 6.5), ty = clamp(ball.meet.y + 0.3, NET + 1.2, YF - 0.8);
    // with two opponents, the one nearer the ball takes it and the other covers the other side
    const list = AIS(), taker = list.reduce((a, b) => (Math.hypot(b.x - tx, b.y - ty) < Math.hypot(a.x - tx, a.y - ty) ? b : a));
    for (const o of list) { if (o === taker) { o.tx = tx; o.ty = ty; o.react = AI_REACT; o.whiff = Math.random() < AI_WHIFF + (ball.fire ? 0.38 : 0); } else { o.tx = o.homeX; o.ty = CL + 0.5; o.react = 0; o.whiff = false; } }      // now and then it simply misses
  }
  function aiHit(serve, o = ai) {
    o.swing = 0.28; const bx = serve ? o.x : ball.x, by = serve ? CL : ball.y, bz = serve ? 2.5 : Math.max(ball.z, 0.5); let type = "flat", tx, ty, T;
    if (serve) { type = "serve"; tx = rand(-2.5, 2.5); ty = rand(NET - SVC + 0.5, NET - 2); T = 1.15; }
    else {
      o.side = ball.x <= o.x ? 1 : -1; const r = Math.random(), nearNet = o.y < NET + 6;
      if (r < 0.40)      { type = "flat";  tx = rand(-3.3, 3.3); ty = rand(1.5, 5);   T = rand(1.3, 1.6); }
      else if (r < 0.58) { type = "top";   tx = rand(-3.2, 3.2); ty = rand(2, 5);     T = 1.6; }
      else if (r < 0.70) { type = "flat";  tx = (Math.random() < 0.5 ? -1 : 1) * rand(3, 3.8); ty = rand(6, 8.5); T = 1.5; }
      else if (r < 0.80) { type = "slice"; tx = rand(-3, 3);     ty = rand(3, 6);     T = 1.7; }
      else if (r < 0.92) { type = "drop";  tx = rand(-2.6, 2.6); ty = rand(NET - 3.4, NET - 1.5); T = 1.5; }
      else               { type = "lob";   tx = rand(-2.8, 2.8); ty = rand(1, 3);     T = 2.3; }
      if (bz > 2 && Math.random() < 0.3 + stage * 0.08) { type = "smash"; tx = rand(-3.4, 3.4); ty = rand(3, 7); T = 1.05; } else if (nearNet && Math.random() < 0.5) { type = "flat"; tx = rand(-3.6, 3.6); ty = rand(3, 7); T = 1.1; }
      if (Math.random() < AI_ERR) { type = "flat"; tx = rand(-1.2, 1.2); ty = rand(3.5, 6); T = 1.7; }          // a loose, easy ball: slow and to the middle
    }
    T *= AI_PACE * (serve ? 1 : 1 - Math.min(0.12, rally * 0.008)); o.kind = type; shoot("a", type, bx, by, bz, tx, ty, T); ball.power = type === "smash" ? 0.85 : 0.45; ball.fire = false; H.sound.hit(0.6);
    const special = type !== "flat" && type !== "serve"; impact(bx, by, bz, SHOTS[type].color, 0.45, special ? SHOTS[type].name : null, null, "a");
    freeze = 0; shake = Math.min(shake, 3); for (const q of AIS()) { q.tx = q.homeX; q.ty = CL + 0.5; } H.hit(o === ai2 ? "a2" : "a", type, 0.5, false);
  }
  // Where a player should stand for the incoming ball.
  function plan(who = "p") {
    const near = sideOf(who) === "p", team = mode === "team", home = { x: team ? (who === "p" ? -2.3 : 2.3) : 0, y: near ? -0.5 : CL + 0.5 };
    if (phase !== "rally" || ball.last !== other(sideOf(who)) || !ball.meet) return home; if (team && (ball.meet.x < 0) !== (who === "p")) return home;       // the partner's half of the court
    const y = near ? clamp(ball.meet.y - 0.3, -2.5, NET - 1.5) : clamp(ball.meet.y + 0.3, NET + 1.5, CL + 2.5), L = ball.land, dy = ball.meet.y - L.y;           // follow the ball's line back to that depth
    return { x: (Math.abs(dy) > 0.01 ? L.x + (ball.meet.x - L.x) * ((y - L.y) / dy) : ball.meet.x) - 0.7 * sideDir(who), y };
  }

  // ---------------------------------------------------------------- the computer in the place of a person: runs like everybody, and swings by itself
  const RB = { p: {}, p2: {}, a: {} };
  // who serves for the near side: player 1, or the partner while player 1 is not there
  const server1 = () => mode === "team" && H.robot("p") && !H.robot("p2") ? "p2" : "p";
  function robots(dt) {
    if (H.busy()) return; const q = ROBOT[diff];
    for (const w of cast()) if (isHuman(w) && H.robot(w)) {
      const r = RB[w], o = who2o(w), m = () => { const l = Math.random(), t = Math.random(), u = { power: rand(...q.p), lat: l < 0.35 ? 0 : (l < 0.68 ? -1 : 1) * rand(0.3, 0.9), vert: 0, ago: 0 }; if (ball.z > 1.95 && t < 0.7) { u.vert = -0.6; u.power = Math.max(0.6, u.power); } else if (t < 0.26) { u.vert = 0.45; u.power = Math.max(0.5, u.power); } else if (t < 0.38) { u.vert = -0.5; u.power = Math.max(0.35, u.power); } else if (t < 0.45) { u.vert = 0.75; u.power = Math.min(0.4, u.power); } else if (t < 0.5) { u.vert = -0.5; u.power = 0.24; } return u; };
      if (phase === "serve") { r.n = 0; if (server !== sideOf(w) || sideOf(w) === "p" && server1() !== w) continue; phaseT -= dt; if (phaseT <= 0) playerSwing({ power: rand(0.3, 0.8), lat: pick3() }, w); continue; }
      if (phase !== "rally" || ball.last !== other(sideOf(w)) || !ball.meet || mode === "team" && (ball.meet.x < 0) !== (w === "p")) continue;
      if (r.n !== rally) { r.n = rally; r.done = false; r.miss = Math.random() < q.miss + (ball.fire ? 0.38 : 0); r.off = rand(-q.late, q.late); }      // decided once for every ball
      if (r.done || !ball.bounces || ahead(w) / Math.max(6, Math.abs(ball.vy)) > r.off - 0.04 || Math.abs(ball.x - o.x) > 2.3) continue; r.done = true;
      if (r.miss) { o.swing = 0.28; o.kind = "flat"; H.sound.whiff(); } else playerSwing(m(), w);
    }
  }
  const pick3 = () => [-0.6, 0, 0.6][Math.floor(Math.random() * 3)];

  // ---------------------------------------------------------------- inputs
  const keys = {}; let lastKey = -1e9;
  const KEY_SHOTS = { Space: { power: 0.6 }, KeyQ: { power: 0.7, vert: 0.6 }, KeyW: { power: 0.25, vert: 0.7 }, KeyE: { power: 0.7, vert: -0.6 }, KeyR: { power: 0.25, vert: -0.6 } };
  // the keyboard plays as the first player: true = this key was meant for the game
  function key(code, on) {
    if (KEY_SHOTS[code]) { if (on) { const m = Object.assign({}, KEY_SHOTS[code]); m.lat = keys.ArrowLeft ? -0.6 : keys.ArrowRight ? 0.6 : 0; if (code === "KeyR" && ball.z > 1.9) m.power = 0.8; playerSwing(m); } return true; }
    if (!code.startsWith("Arrow")) return false; keys[code] = on; if (on) lastKey = now(); return true;
  }
  const camFlip = 1, BASE_Y = -0.5, depthGain = 24;                              // court metres per "whole way to the phone"
  // Everything known about one human player: the racket phone, and how the camera sees them. yP is the depth as if standing on the near side; player 2's is mirrored onto the far side.
  const mkHuman = () => ({ heat: 0, lastOrient: -1e9, lastMove: -1e9, lastPose: -1e9, rk: { d: [0, 0.7, 0.71], n: [0, -0.71, 0.7], td: [0, 0.7, 0.71], tn: [0, -0.71, 0.7] },
    camX: 0, yP: BASE_Y, camS0: 0, camS: 0, camN: 0, imgX: null, lastShot: null, jt: null, j: null, kt: null, k: null, hand: null, handPref: "auto" });
  const HUM = { p: mkHuman(), a: mkHuman() };
  HUM.p2 = HUM.a;                                                                // the second phone and second person: opponent in "duo", partner in "team"
  const camReset = Hm => { Hm.camS0 = 0; Hm.camS = 0; Hm.camN = 0; Hm.yP = BASE_Y; };
  const camActive = (w = "p") => now() - HUM[w].lastPose < 1500, racketLive = (w = "p") => now() - HUM[w].lastOrient < 1200;
  // Where each player is expected in the camera picture when two play: player 1 stands on the left.
  let sideSwap = false, sideVotes = 0; const zone = w => 0.5 + ((w === "p") !== sideSwap ? 1 : -1) * 0.25 * camFlip;
  // One person seen by the camera -> that player's position, depth and body pose.
  function feed(who, q, t) {
    const Hm = HUM[who]; if (t - Hm.lastPose > 20000) camReset(Hm); Hm.lastPose = t; Hm.imgX = q.x; if (q.h === "L" || q.h === "R") Hm.hand = q.h;       // measured again only after a long absence, not a short hide
    Hm.camX = mode === "solo" ? clamp((0.5 - q.x) * 12 * camFlip, -5.5, 5.5) : mode === "team" ? clamp((0.5 - q.x) * 14 * camFlip, -6.8, 6.8) : clamp((zone(who) - q.x) * 24 * camFlip, -5.5, 5.5);      // team: one shared floor
    Hm.jt = Array.isArray(q.j) && q.j.length === 26 ? q.j : null; Hm.kt = Array.isArray(q.k) && q.k.length === 39 ? q.k : null;
    if (q.s > 0) {
      if (Hm.camN < 15) { Hm.camS0 = (Hm.camS0 * Hm.camN + q.s) / (Hm.camN + 1); Hm.camN++; }
      else { if (!Hm.camS) Hm.camS = Hm.camS0; Hm.camS += (q.s - Hm.camS) * 0.35; Hm.yP = clamp(BASE_Y + (1 - Hm.camS0 / Hm.camS) * depthGain, -2.8, NET - 1.2); }      // a real step forward is a real move to the net
    }
  }
  function assignPoses(list, t) {
    if (!list.length) return; const second = mode === "team" ? "p2" : "a", known = w => t - HUM[w].lastPose < 8000 && HUM[w].imgX != null, seenAt = w => (known(w) ? HUM[w].imgX : mode === "solo" ? 0.5 : zone(w));
    if (mode !== "solo" && list.some(q => q.id === 1 || q.id === 2)) {
      for (const q of list) if (q.id === 1 || q.id === 2) feed(q.id === 1 ? "p" : second, q, t); const q1 = list.find(q => q.id === 1), q2 = list.find(q => q.id === 2);
      if (q1 && q2) { const asExpected = ((q1.x - q2.x) * camFlip > 0) === !sideSwap; sideVotes = asExpected ? 0 : sideVotes + 1; if (sideVotes > 50) { sideSwap = !sideSwap; sideVotes = 0; } } return;      // standing the other way round for a while
    }
    if (mode === "solo") { const ref = seenAt("p"); feed("p", list.reduce((a, b) => (Math.abs(b.x - ref) < Math.abs(a.x - ref) ? b : a)), t); }
    else if (list.length >= 2) {
      const s = list.slice().sort((a, b) => a.x - b.x), lo = s[0], hi = s[s.length - 1], xp = seenAt("p"), xa = seenAt("a"), pHi = Math.abs(hi.x - xp) + Math.abs(lo.x - xa) <= Math.abs(lo.x - xp) + Math.abs(hi.x - xa);
      feed("p", pHi ? hi : lo, t); feed(second, pHi ? lo : hi, t);               // whichever pairing moves the two the least from where they were
    } else { const q = list[0]; feed(Math.abs(q.x - seenAt("p")) <= Math.abs(q.x - seenAt("a")) ? "p" : second, q, t); }       // only one visible: whoever was last seen nearest
  }
  // where the top of a phone points and where its screen looks: right, forward, up, in hundredths
  function orient(who, d, n) {
    if (!Array.isArray(d) || !Array.isArray(n) || d.length !== 3 || n.length !== 3) return; const Hm = HUM[who], t = now(), a = d.map(v => (+v || 0) / 100), b = n.map(v => (+v || 0) / 100);
    if (a.some((v, i) => Math.abs(v - Hm.rk.td[i]) > 0.02)) Hm.lastMove = t; Hm.lastOrient = t; Hm.rk.td = a; Hm.rk.tn = b;
  }
  // what the camera phone saw: where everybody stands, and (for somebody without a racket phone in the hand) their swings
  function camera(m) {
    const t = now(); if (m.t === "pose" && m.ok) assignPoses(Array.isArray(m.P) ? m.P : [m], t);
    else if (m.t === "swing") { const who = m.p === 2 ? (mode === "team" ? "p2" : "a") : "p"; if ((m.p !== 2 || mode !== "solo") && !H.robot(who, true) && t - HUM[who].lastMove > 4000) playerSwing(m, who); }
  }
  const handOf = w => { const Hm = HUM[w]; return !Hm ? "R" : Hm.handPref !== "auto" ? Hm.handPref : Hm.hand || "R"; };      // set on the racket phone, else what the camera saw

  // ---------------------------------------------------------------- update
  // Default standing pose, in torso lengths from the hip centre (x: their left is +, y: down is +): nose, shoulders L R, elbows, wrists, hips, knees, ankles.
  const POSE0 = [0, -1.55, 0.33, -1, -0.33, -1, 0.42, -0.45, -0.42, -0.45, 0.45, 0.08, -0.45, 0.08, 0.17, 0, -0.17, 0, 0.18, 0.78, -0.18, 0.78, 0.2, 1.55, -0.2, 1.55];
  const ease = (cur, to, k) => cur + (to - cur) * k;
  function movePlayer(dt, who = "p") {
    const o = who2o(who), Hm = HUM[who], near = sideOf(who) === "p", ox = o.x, oy = o.y, kb = who === "p" && now() - lastKey < 2500, target = plan(who), approach = (cur, to, speed) => { const d = to - cur, v = speed * dt; return Math.abs(d) < v ? to : cur + Math.sign(d) * v; };
    if (kb) { const v = 7 * dt; if (keys.ArrowLeft) o.x -= v; if (keys.ArrowRight) o.x += v; if (keys.ArrowUp) o.y += v; if (keys.ArrowDown) o.y -= v; }
    else if (camActive(who)) { const ty = near ? Hm.yP : CL - Hm.yP; o.x += (Hm.camX * sideDir(who) - o.x) * (1 - Math.exp(-12 * dt)); o.y += (ty - o.y) * (1 - Math.exp(-8 * dt)); }      // sideways: the body; depth: the real distance from the phone
    else if (mode !== "solo" && now() - Hm.lastPose < 6000) { /* hidden behind the other player for a moment: stay put instead of wandering off */ }
    else { const v = H.robot(who) ? ROBOT[diff].v : 6.5; o.x = approach(o.x, clamp(target.x, -6, 6), v); o.y = approach(o.y, target.y, v); }
    o.x = clamp(o.x, -7, 7); o.y = near ? clamp(o.y, -2.8, NET - 1.2) : clamp(o.y, NET + 1.2, CL + 2.8); o.run += Math.hypot(o.x - ox, o.y - oy);
    const k = 1 - Math.exp(-24 * dt), rk = Hm.rk; for (let i = 0; i < 3; i++) { rk.d[i] += (rk.td[i] - rk.d[i]) * k; rk.n[i] += (rk.tn[i] - rk.n[i]) * k; }
    // body pose from the camera, eased so the figure moves like the player without jitter
    if (camActive(who) && (Hm.jt || Hm.kt)) {
      const kj = 1 - Math.exp(-17 * dt);
      if (Hm.jt) { if (!Hm.j) Hm.j = POSE0.slice(); for (let i = 0; i < 26; i++) Hm.j[i] = ease(Hm.j[i], Hm.jt[i] == null ? POSE0[i] : clamp(Hm.jt[i] / 100, -3, 3), kj); }
      if (Hm.kt) { if (!Hm.k) Hm.k = Hm.kt.map(v => (v || 0) / 100); for (let i = 0; i < 39; i++) if (Hm.kt[i] != null) Hm.k[i] = ease(Hm.k[i], clamp(Hm.kt[i] / 100, -3, 3), i % 3 === 2 ? kj * 0.6 : kj); } else Hm.k = null;
    } else if (!(mode !== "solo" && now() - Hm.lastPose < 6000)) Hm.j = Hm.k = null;      // the pose stays while briefly hidden
  }
  function moveAi(dt, o) {
    o.react = Math.max(0, (o.react || 0) - dt); const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = AI_SPEED * dt;      // the opponent needs a moment to read the shot
    if (d > 0.01 && o.react <= 0) { const k = Math.min(1, v / d); o.x += dx * k; o.y += dy * k; o.run += d * k; }
    if (phase === "rally" && ball.last === "p" && ball.bounces === 1 && ball.z < 3.3 && Math.hypot(ball.x - o.x, ball.y - o.y) < AI_REACH) { if (o.whiff) { if (o.swing <= 0) { o.swing = 0.28; o.kind = "flat"; H.sound.whiff(); } } else aiHit(false, o); }
  }
  // The glass sends the ball back and it stays in play. Returns the wall that was hit.
  function walls(b) {
    let hit = "";
    if (b.x > RX) { b.x = 2 * RX - b.x; b.vx *= -WALL; hit = "r"; } else if (b.x < -RX) { b.x = -2 * RX - b.x; b.vx *= -WALL; hit = "l"; }
    if (b.y > YF) { b.y = 2 * YF - b.y; b.vy *= -WALL; hit = "f"; } else if (b.y < YN) { b.y = 2 * YN - b.y; b.vy *= -WALL; hit = "n"; }
    if (b.z > ZC) { b.z = 2 * ZC - b.z; b.vz *= -WALL; } return hit;
  }
  function physics(dt) {
    const py = ball.y, sh = ball.shot; ball.vz -= sh.g * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt; ball.eta -= dt; const w = walls(ball);
    if (w) { H.sound.wall(); fx.push({ k: "glass", wall: w, x: ball.x, y: ball.y, z: ball.z, color: "#ffffff", t: 0, life: 0.4, size: 1.1 }); }
    if ((py - NET) * (ball.y - NET) < 0 && ball.z < NH && Math.abs(ball.x) < CW / 2 + 1) {
      ball.y = py; fx.push({ k: "net", x: ball.x, t: 0, life: 0.6 });
      if (ball.bounces === 0) { ball.vy *= -0.12; ball.vx *= 0.3; endPoint(other(ball.last), ball.why || "الكرة بالشبكة"); } else ball.vy *= -0.3;       // coming back off the glass after its bounce: the net just stops it
    }
    if (ball.z <= 0.04 && ball.vz < 0) {
      const hard = Math.abs(ball.vz); ball.z = 0.04; ball.vz *= -sh.rest; ball.vx *= sh.keep; ball.vy *= sh.keep; if (hard > 0.8) { H.sound.bounce(); fx.push({ k: "mark", x: ball.x, y: ball.y, t: 0, life: 1.6, color: sh.color }); }
      if (phase === "rally") {                                                       // only the floor decides: one bounce on the other side is allowed, the second one loses the point
        const landedSide = ball.y > NET ? "a" : "p";
        if (ball.bounces === 0) { if (landedSide === ball.last) endPoint(other(ball.last), "ما عبرت الشبكة"); else ball.bounces = 1; } else endPoint(ball.last, "لمست الأرض مرتين");
      }
    }
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z }); if (ball.trail.length > 30) ball.trail.shift();
  }
  function step(dt) {
    clock += dt; for (const o of [pl, pl2, ai, ai2]) o.swing = Math.max(0, o.swing - dt); if (phase === "wait") return;
    movePlayer(dt, "p"); const duo = mode === "duo", team = mode === "team"; if (team) movePlayer(dt, "p2");
    if (phase === "serve") {
      const bob = 0.35 + Math.abs(Math.sin(clock * 4)) * 0.75; if (duo) movePlayer(dt, "a");
      if (server === "p") { const w = server1(), o = who2o(w); ball.x = o.x - 0.42 * (handOf(w) === "L" ? -1 : 1); ball.y = o.y + 0.42; ball.z = bob; }
      else { ball.x = ai.x + 0.42; ball.y = ai.y - 0.42; ball.z = bob; if (!duo && !H.busy()) { phaseT -= dt; if (phaseT <= 0) aiHit(true); } }      // player 2 serves with their own swing
      robots(dt); return;
    }
    if (duo) movePlayer(dt, "a"); else for (const o of AIS()) moveAi(dt, o); robots(dt); physics(dt);
    if (phase === "point" && !H.busy()) { phaseT -= dt; if (phaseT <= 0) startServe(); }
  }

  return {
    get mode() { return mode; }, get diff() { return diff; }, get stage() { return stage; }, get phase() { return phase; }, get server() { return server; }, get rally() { return rally; }, get clock() { return clock; }, get meter() { return meter; }, get wonLast() { return wonLast; },
    get shake() { return shake; }, set shake(v) { shake = v; }, get freeze() { return freeze; }, set freeze(v) { freeze = v; }, get slowmo() { return slowmo; }, set slowmo(v) { slowmo = v; },
    pl, ai, pl2, ai2, ball, score, HUM, fx, other, sideOf, who2o, sideDir, isHuman, AIS, cast, ahead, plan, ptsText, close, gamesToWin, startMatch, stop, playerSwing, step, stepFx, key, orient, camera, camActive, racketLive, handOf, server1,
  };
}
