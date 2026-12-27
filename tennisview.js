// What is shown of the tennis game and from where: the bodies' poses, the camera work, replays, and the writing over the picture.
// The rules live in tennisplay.js (loaded before this, its names are used directly), the 3D world in tennis3d.js.
import { createWorld, VENUES } from "./tennis3d.js?v=1798345050";
import { pacer } from "./toon3d.js?v=1798345050";
const lerp = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, damp = (dt, rate) => 1 - Math.exp(-dt * rate), TAU = Math.PI * 2;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, blend = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
let world = null, SK = null, gt = 0;                                               // gt: seconds of picture, slow motion included

// ---------------------------------------------------------------- how everybody looks
const TEAM = { p: ["#ff4f93", "#7d1a47"], a: ["#2f9bff", "#114f96"] }, HAIR = { f: "pony", h: "hijab", m: "short", c: "cap" };
function look(who) {
  if (isHuman(who)) { const n = who === "p" ? 1 : 2, g = GEN[n]; return { girl: !male(g), hair: HAIR[g], skin: n === 1 ? 0xf6c9a4 : 0xe0a873, hairCol: n === 1 ? 0x3a2114 : 0x1c1512, shirt: TEAM[n === 1 ? "p" : "a"], band: n === 1 ? 0xffc23d : 0xffffff, cap: g === "c" ? (n === 1 ? 0xffc23d : 0x14305a) : undefined, name: HUM[who].name || "", num: String(n), left: handOf(who) === "L" }; }
  const s = STAGES[stage], g = GEN.ai, second = who === "a2", hex = c => parseInt(c.slice(1), 16), hair = g === "f" ? s.hair : g === "h" ? "hijab" : g === "c" ? "cap" : s.hair === "curly" ? "curly" : "short";
  return { girl: !male(g), hair, skin: parseInt(s.skin.slice(1), 16), hairCol: [0x5a3420, 0x2b1a10, 0xc98a3a, 0x1c1512, 0x14100e, 0x3a1f10][stage], shirt: second ? [s.shirt[1], s.shirt[0]] : s.shirt, band: 0xffffff, cap: g === "c" ? hex(s.shirt[1]) : s.cap && g !== "h" ? 0xffffff : undefined, shades: s.shades, crown: s.crown && g !== "c", name: s[male(g) ? "m" : "f"].replace(/^ال/, ""), num: String(stage + 1), scarf: hex(s.shirt[1]) };
}

// ---------------------------------------------------------------- poses
// Everything is worked out in the player's own space: r to their right, f to the net, u up; then turned into the court. Output: the 21 points tennis3d.js wants.
const newBody = () => ({ px: 0, py: 0, vr: 0, vf: 0, ph: 0, hand: [0.2, 0.4, 1.05], free: [-0.1, 0.45, 1.05], dir: [-0.2, 0.5, 0.8], nor: [0, 0.8, -0.6], twist: 0, bend: 0.2, tilt: 0, drop: 0, sw: 9, last: 0, side: 1, kind: "flat", z: 1, hf: [0, 1, 0], hip: 0.8, J: null, prep: 0 });
const BODY = { p: newBody(), p2: newBody(), a: newBody(), a2: newBody() };
// two bones from A to T: where the joint between them goes, bulging towards pole
function bend(A, T, l1, l2, pole) {
  let d = sub(T, A), L = len(d); const max = (l1 + l2) * 0.998, dir = unit(d); if (L > max) { L = max; T = add(A, dir, L); } L = Math.max(L, Math.abs(l1 - l2) + 0.02); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), side = unit(add(pole, dir, -dot(pole, dir))); return [add(add(A, dir, a), side, h), T];
}
// the racket hand on its way through a stroke. s: which side the ball is on, h: +1 right-handed, t: -1 far behind, 0 the hit, 1 swung through
function stroke(kind, s, h, t, z) {
  const over = kind === "smash" || kind === "serve"; let K;
  if (over) K = [[[0.24 * h, -0.2, 1.56], [0.1 * h, -0.72, -0.5]], [[0.17 * h, 0.24, 2.0], [0.05 * h, 0.24, 0.97]], [[-0.26 * h, 0.5, 0.82], [-0.3 * h, 0.4, -0.86]]];
  else {
    const lift = kind === "top" ? 0.28 : kind === "lob" ? 0.4 : kind === "slice" || kind === "drop" ? -0.42 : 0, fore = s * h > 0, u = clamp(z, 0.62, 1.7);
    K = fore ? [[[0.6 * s, -0.34, 1.05 - lift * 0.8], [0.4 * s, -0.84, 0.36 - lift]], [[0.56 * s, 0.4, u], [0.82 * s, 0.52, 0.08]], [[-0.24 * s, 0.44, 1.38 + lift * 0.8], [-0.56 * s, -0.12, 0.76 + lift]]]
      : [[[0.46 * s, -0.16, 1.0 - lift * 0.7], [0.55 * s, -0.76, 0.34 - lift]], [[0.44 * s, 0.46, u], [0.78 * s, 0.6, 0.08]], [[-0.44 * s, 0.34, 1.36 + lift * 0.8], [-0.74 * s, 0.05, 0.66 + lift]]];
  }
  const [a, b, k] = t < 0 ? [K[0], K[1], soft(t + 1)] : [K[1], K[2], soft(t)], hand = blend(a[0], b[0], k); if (t > 0 && t < 1 && !over) hand[1] += Math.sin(Math.PI * t) * 0.16; return [hand, unit(blend(a[1], b[1], k))];
}
// The body the camera phone saw: thirteen joints as directions, so nobody's arms get longer than the figure's own.
function seen(Hm) {
  const flip = camFlip, q = []; if (Hm.k) for (let i = 0; i < 13; i++) q.push([-Hm.k[i * 3] * flip, -Hm.k[i * 3 + 2], -Hm.k[i * 3 + 1]]);
  else if (Hm.j) {                                                                 // only a flat picture: a bone that looks too short must be pointing towards the phone
    for (let i = 0; i < 13; i++) q.push([-Hm.j[i * 2] * 0.5 * flip, 0, -Hm.j[i * 2 + 1] * 0.5]); for (const [a, b, l, s] of [[1, 3, 0.29, 1], [2, 4, 0.29, 1], [3, 5, 0.27, 1], [4, 6, 0.27, 1], [9, 11, 0.42, -1], [10, 12, 0.42, -1]]) q[b][1] = q[a][1] + s * Math.sqrt(Math.max(0, l * l - (q[b][0] - q[a][0]) ** 2 - (q[b][2] - q[a][2]) ** 2)) * 0.9;
  } else return null; if (flip < 0) for (const [a, b] of [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12]]) [q[a], q[b]] = [q[b], q[a]]; return q;
}
const dirOf = (q, a, b) => unit(sub(q[b], q[a]));

function pose(who, dt) {
  const o = who2o(who), B = BODY[who], near = sideDir(who), Hm = isHuman(who) ? HUM[who] : null, h = Hm && handOf(who) === "L" ? -1 : 1, first = !B.J, dx = o.x - B.px, dy = o.y - B.py, jump = Math.hypot(dx, dy); B.px = o.x; B.py = o.y;
  if (dt > 0 && jump < 1.2) { const k = damp(dt, 13); B.vr += (dx * near / dt - B.vr) * k; B.vf += (dy * near / dt - B.vf) * k; B.ph += jump * 2.75; } else if (jump >= 1.2) B.vr = B.vf = 0;
  const sp = Math.hypot(B.vr, B.vf), run = clamp((sp - 0.35) / 2.6, 0, 1), mr = B.vr / (sp || 1), mf = B.vf / (sp || 1), t = gt + (near > 0 ? 0 : 1.3) + (who.length > 1 ? 0.6 : 0);
  // --- what this player is up to
  if (o.swing > B.last + 0.05) { B.sw = 0; B.side = o.side || 1; B.kind = o.kind || "flat"; B.z = phase === "rally" ? clamp(ball.z, 0.5, 2.1) : 1; } B.last = o.swing; B.sw += dt;
  const mine = phase === "rally" && ball.last === other(sideOf(who)) && (ball.y - NET) * near < 3, v = Math.max(5, Math.abs(ball.vy)), eta = mine ? ahead(who) / v + (ball.bounces ? 0 : Math.max(0, ball.eta * 0.2)) : 9, close = mine && Math.abs(ball.x - o.x) < 3.4, serving = phase === "serve" && server === sideOf(who) && who.length === 1, over = mine && ball.z > 2.15 && ball.vz < 1 && eta < 0.5;
  const wantPrep = close && eta > -0.25 ? soft(1 - (eta - 0.1) / 0.62) : 0; B.prep += (wantPrep - B.prep) * damp(dt, 11); const side = B.sw < 0.6 ? B.side : close ? ((ball.x + ball.vx * Math.max(0, eta) * 0.8 - o.x) * near >= -0.05 ? 1 : -1) : h, live = Hm && racketLive(who), q = Hm && camActive(who) ? seen(Hm) : null, mood = o.mood;
  const hit = B.sw < 0.24, through = B.sw < 0.62;                                  // swinging now; still on the way back from it
  // --- goals for hands, racket and trunk
  let hand = [0.17 * h, 0.4, 1.03], dir = [-0.3 * h, 0.5, 0.82], free = [-0.08 * h, 0.5, 1.12], twist = 0, lean = 0.2 + run * 0.12 * mf, tilt = run * 0.16 * mr, drop = 0.075 + (mine ? 0.03 : 0), rate = 12, nor = null;
  if (run > 0.2 && !close) { const a = Math.sin(B.ph); hand = blend(hand, [0.3 * h, 0.16 + a * 0.22 * h, 1.0], run); free = blend(free, [-0.32 * h, 0.12 - a * 0.26 * h, 1.02], run); }
  if (B.prep > 0.02 && !through) { const [a, d] = stroke(over ? "smash" : "flat", side, h, -1 + 0.25 * B.prep, 1); hand = blend(hand, a, B.prep); dir = unit(blend(dir, d, B.prep)); free = blend(free, over ? [-0.22 * h, 0.34, 1.86] : side * h > 0 ? [-0.02 * h, 0.52, 1.2] : add(a, [-0.02 * side, 0.03, 0.08]), B.prep); twist = (over ? 0.5 * h : 0.85 * side) * B.prep; drop += 0.05 * B.prep; }
  if (serving) { const b = clamp(ball.z + 0.1, 0.72, 1.24); free = [-0.42 * h, 0.4, b]; hand = [0.3 * h, 0.2, 0.96]; dir = [0.1 * h, 0.75, 0.3]; twist = 0.25 * h; }
  if (through) {
    const p = clamp(B.sw / 0.2, 0, 1), back = soft((B.sw - 0.3) / 0.32), [a, d] = stroke(B.kind, B.side, h, p, B.z), big = B.kind === "smash" || B.kind === "serve"; hand = blend(a, hand, back); dir = unit(blend(d, dir, back)); twist = lerp(lerp(0.15, -0.6, soft(p)) * (big ? h : B.side), 0, back); rate = 34; lean += (big ? 0.34 : 0.1) * (1 - back) * p; free = blend(big ? [-0.3 * h, 0.2, 0.9] : B.side * h > 0 ? [-0.42 * h, 0.1, 1.15] : add(a, [0.03 * h, 0.02, 0.09]), free, back);
    if (hit) nor = [0, 1, B.kind === "top" ? -0.3 : B.kind === "slice" ? 0.4 : 0];
  }
  if (live) {                                                                      // the racket is the phone: same direction, same turn of the wrist
    const d = unit(Hm.rk.d), w = through ? 1 - soft(1 - B.sw / 0.3) * 0.75 : 1; dir = unit(blend(dir, d, w)); nor = nor ? unit(blend(nor, unit(Hm.rk.n), w)) : unit(Hm.rk.n); if (!serving) twist = lerp(twist, clamp(d[0] * 0.5, -0.6, 0.6), 0.6); const arm = [(0.27 + 0.05 * Math.abs(d[0])) * h + 0.32 * d[0], 0.3 + 0.27 * d[1], 1.02 + 0.44 * d[2]]; hand = blend(hand, arm, w); rate = Math.max(rate, 24);
  }
  if (mood) { if (mood > 0) { hand = [0.36 * h, 0.12, 1.92 + Math.sin(t * 9) * 0.05]; free = [-0.4 * h, 0.12, 1.88 - Math.sin(t * 9) * 0.05]; dir = [0.25 * h, 0.05, 0.97]; nor = null; lean = 0; twist = Math.sin(t * 4.5) * 0.25; drop = 0.02; } else { hand = [0.3 * h, 0.14, 0.72]; free = [-0.28 * h, 0.13, 0.72]; dir = [0.12 * h, 0.42, -0.9]; nor = null; lean = 0.42; twist = 0; drop = 0.05; } rate = 10; }
  const k = first ? 1 : damp(dt, rate), ks = first ? 1 : damp(dt, 10); B.hand = blend(B.hand, hand, k); B.free = blend(B.free, free, first ? 1 : damp(dt, Math.min(rate, 16))); B.dir = unit(blend(B.dir, dir, k)); B.twist += (twist - B.twist) * k; B.bend += (lean - B.bend) * ks; B.tilt += (tilt - B.tilt) * ks; B.drop += (drop - B.drop) * ks;
  // --- the body from the feet up
  const hop = mood > 0 ? Math.abs(Math.sin(t * 6.2)) * 0.24 : 0, breathe = Math.sin(t * (mine ? 9 : 3)) * (mine ? 0.014 : 0.007), turn = Math.atan2(B.vr, Math.max(B.vf, 0) + 2.4) * 0.75 * run, legs = [];
  let hipU = SK.hip - B.drop - 0.05 * run + Math.abs(Math.sin(B.ph)) * 0.055 * run + breathe + hop, hip = [0, -0.03, hipU], up = unit([B.tilt, B.bend, 1]), ry = turn * 0.45 + B.twist, right = [Math.cos(ry), -Math.sin(ry), 0], hipR = [Math.cos(turn), -Math.sin(turn), 0], legDir = null;
  if (q) {                                                                         // the real body: trunk, shoulders and legs as the camera sees them
    const top = blend(q[1], q[2], 0.5), low = blend(q[7], q[8], 0.5), u = unit(sub(top, low)); up = unit([u[0], clamp(u[1], -0.4, 0.7), Math.max(u[2], 0.35)]); const sr = unit(sub(q[2], q[1])), hr = unit(sub(q[8], q[7])); if (sr[0] > 0.05) right = unit([sr[0], sr[1], sr[2] * 0.6]); if (hr[0] > 0.05) hipR = unit([hr[0], hr[1] * 0.7, 0]); legDir = [[dirOf(q, 7, 9), dirOf(q, 9, 11)], [dirOf(q, 8, 10), dirOf(q, 10, 12)]];
  }
  right = unit(add(right, up, -dot(right, up))); const front = unit(cross(up, right)), chest = add(hip, up, SK.torso), shR = add(add(chest, right, SK.shw), up, -0.05), shL = add(add(chest, right, -SK.shw), up, -0.05), hpR = add(add(hip, hipR, SK.hpw), [0, 0, -0.04]), hpL = add(add(hip, hipR, -SK.hpw), [0, 0, -0.04]), knee = [Math.sin(turn), Math.cos(turn), 0];
  for (const [i, H] of [[0, hpL], [1, hpR]]) {
    const s = i ? 1 : -1, ph = B.ph + (i ? Math.PI : 0), st = 0.4 * run, a = -Math.cos(ph) * st, foot = [s * (0.19 - 0.07 * run) + mr * a, (i ? -0.06 : 0.07) * (1 - run) + mf * a, 0.09 + Math.max(0, Math.sin(ph)) * 0.3 * run + hop * (mood > 0 ? 1 : 0)]; let [kn, an] = bend(H, foot, SK.th, SK.sn, add(knee, [s * 0.22, 0, 0]));
    if (legDir && run < 0.85) { const [d1, d2] = legDir[i], w = 1 - run, k1 = add(H, d1, SK.th), a1 = add(k1, d2, SK.sn); kn = blend(kn, k1, w); an = blend(an, a1, w); } legs.push([H, kn, an]);
  }
  if (legDir) { const lift = 0.09 - Math.min(legs[0][2][2], legs[1][2][2]), all = [hip, chest, shR, shL, ...legs[0], ...legs[1]]; for (const p of all) p[2] += lift; }       // stand on the ground, whatever the knees do
  const flex = (S, T, s) => bend(S, T, SK.ua, SK.fa, [s * 0.55, -0.45, -0.75]); let Rk = h > 0 ? shR : shL, Fr = h > 0 ? shL : shR, [el1, wr1] = flex(Rk, B.hand, h), [el2, wr2] = flex(Fr, B.free, -h);
  if (q && !mood) { const arm = (S, a, b, c) => { const e = add(S, dirOf(q, a, b), SK.ua); return [e, add(e, dirOf(q, b, c), SK.fa)]; }, w = through ? 0.45 + 0.55 * soft(B.sw / 0.4) : 1, r = h > 0 ? arm(shR, 2, 4, 6) : arm(shL, 1, 3, 5), f = h > 0 ? arm(shL, 1, 3, 5) : arm(shR, 2, 4, 6); el1 = blend(el1, r[0], w); wr1 = blend(wr1, r[1], w); if (!serving) { el2 = f[0]; wr2 = f[1]; } if (!live) B.dir = unit(blend(B.dir, unit(add(sub(wr1, el1), [0, 0.05, 0.06])), 0.6 * w)); }
  // --- racket and head
  let n = nor || [0, 1, 0.15]; n = add(n, B.dir, -dot(n, B.dir)); if (len(n) < 0.12) n = add([0, 0, 1], B.dir, -B.dir[2]); B.nor = unit(blend(B.nor, unit(n), first ? 1 : damp(dt, 22))); const grip = add(wr1, B.dir, 0.05), head = add(add(chest, up, 0.12), [0, 0.03 + (mood < 0 ? 0.07 : 0), 0.205 - (mood < 0 ? 0.05 : 0)]);
  let to = mood > 0 ? [0, 1, 0.12] : mood < 0 ? [0, 0.8, -0.7] : unit(sub([(ball.x - o.x) * near, (ball.y - o.y) * near, ball.z], head)); const ya = clamp(Math.atan2(to[0], Math.max(to[1], 0.12)), -1.05, 1.05), pi = clamp(Math.asin(clamp(to[2], -1, 1)), -0.6, 0.65); to = [Math.sin(ya) * Math.cos(pi), Math.cos(ya) * Math.cos(pi), Math.sin(pi)]; B.hf = unit(blend(B.hf, to, first ? 1 : damp(dt, 9)));
  const L = h > 0 ? [shL, el2, wr2] : [shL, el1, wr1], R = h > 0 ? [shR, el1, wr1] : [shR, el2, wr2], pts = [hip, chest, head, ...L, ...R, ...legs[0], ...legs[1], grip], J = new Float32Array(63);
  pts.forEach((p, i) => { J[i * 3] = o.x + near * p[0]; J[i * 3 + 1] = o.y + near * p[1]; J[i * 3 + 2] = p[2]; }); [B.dir, B.nor, front, B.hf].forEach((d, i) => { const a = (16 + i) * 3; J[a] = d[0] * near; J[a + 1] = d[1] * near; J[a + 2] = d[2]; }); J[60] = mood || (hit || B.prep > 0.4 ? 0.5 : 0); J[61] = B.sw < 0.3 ? 1 : 0; B.J = J; return J;
}

// ---------------------------------------------------------------- memory of the last seconds: what replays, trails and ribbons are made from
const film = []; const keep = 9;
function shoot1(dt) {
  const who = cast(), J = who.map(w => pose(w, dt)), show = phase !== "wait"; film.push({ t: gt, b: [ball.x, ball.y, ball.z], on: show, col: phase === "serve" ? "#d6ff3c" : ball.shot.color, fire: ball.fire && phase !== "serve", who, J }); while (film.length > 2 && gt - film[0].t > keep) film.shift();
}
function moment(t) {                                                               // the picture at time t, between the two nearest ones
  let i = film.length - 1; if (t >= film[i].t) return film[i]; while (i > 0 && film[i - 1].t > t) i--; const b = film[i], a = film[Math.max(0, i - 1)]; if (a === b || a.who.length !== b.who.length || a.who[1] !== b.who[1]) return b; const k = clamp((t - a.t) / (b.t - a.t || 1), 0, 1), far = len(sub(a.b, b.b)) > 4;
  return { t, b: far ? b.b : blend(a.b, b.b, k), on: b.on, col: a.col, fire: a.fire, who: b.who, J: b.J.map((q, j) => { const p = a.J[j], r = new Float32Array(63); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.2) return q; for (let m = 0; m < 60; m++) r[m] = lerp(p[m], q[m], k); r[60] = q[60]; r[61] = q[61]; return r; }) };
}

// ---------------------------------------------------------------- camera work
const spring = (c, k, to, w, dt) => { const x = c[k], v = c["v" + k] || 0, f = 1 + 2 * dt * w, a = dt * w * w, d = 1 / (f + dt * a); c[k] = (f * x + dt * v + dt * a * to) * d; c["v" + k] = (v + a * (to - x)) * d; };
const rig = { p: null, a: null }, shot = { punch: 0, cheer: 0, net: [0, 0], who: "p", at: -9, sway: 0 };
function follow(s, dt, aspect) {                                                   // from behind one side, a little above, leaning with the ball
  const near = s === "p", D = near ? 1 : -1, list = cast().filter(w => w[0] === s).map(who2o), px = list.reduce((a, o) => a + o.x, 0) / list.length * D, py = Math.min(...list.map(o => near ? o.y : CL - o.y)), bx = ball.x * D, serve = phase === "serve" && server === s && mode !== "team", split = mode === "duo", lively = clamp(rally / 14, 0, 1);
  const wide = Math.max(split ? 41 : 52, mode === "team" ? 56 : 0) * Math.PI / 180, tall = 2 * Math.atan(Math.tan(wide / 2) / aspect) * 180 / Math.PI, base = Math.max(34, tall), high = phase === "rally" || phase === "point" ? clamp((ball.z - 3.6) * 0.3, 0, 1.8) : 0;
  const to = serve ? { x: px * 0.8 + 0.75, y: py - 7.4, z: 2.95, lx: px * 0.35, ly: 12, lz: 1.0, f: Math.max(40, tall) } : { x: px * (split ? 0.86 : 0.62) + bx * 0.05, y: Math.min(py, 6) * 0.8 - 11.5, z: 4.75 + lively * -0.35, lx: px * (split ? 0.55 : 0.3) + bx * 0.1, ly: Math.min(py, 6) * 0.8 + 11.8, lz: 1.12 + high, f: base - lively * 1.6 - shot.punch * 2.2 };
  const c = rig[s] ||= Object.assign({}, to); for (const k of ["x", "y", "z", "lx", "ly", "lz", "f"]) spring(c, k, to[k], k === "lz" ? 5 : serve ? 3.2 : k === "x" || k === "lx" ? 4.2 : 2.7, dt);
  const j = shake * 0.0036, q = a => Math.sin(gt * a) * j, w = (x, y, z) => [x * D, near ? y : CL - y, z]; return { pos: w(c.x + q(61), c.y, c.z + q(73)), at: w(c.lx + q(57) * 2, c.ly, c.lz + q(67) * 2), fov: c.f, near: s, turn: !near };
}
// Shows: moments when the picture leaves the players' backs. lock: the game waits for it (a swing skips it).
let show = null, plan2 = []; const cut = { t: 9 };
const wipe = () => { cut.t = 0; }, end = () => { if (show && show.kind !== "live") wipe(); show = plan2.shift() || null; if (show) { show.t = 0; if (show.kind !== "live") { wipe(); if (show.begin) show.begin(); } } };
VIEW.busy = skip => { if (!show || !show.lock || show.t > (show.hold || 1e9)) return false; if (skip && show.t > 0.3) end(); return true; };
VIEW.start = first => { plan2 = []; const opening = first && score.gp + score.ga === 0; if (show) wipe(); show = null; rig.p = rig.a = null; if (opening) { film.length = 0; show = { kind: "intro", t: 0, dur: 5, lock: true }; } else if (first) show = { kind: "server", t: 0, dur: 1.9, lock: true }; };
VIEW.hit = (who, type, power, fire) => { shot.at = gt; shot.who = who; shot.punch = Math.max(shot.punch, type === "smash" || fire ? 1.6 : power * 0.7); if (type === "smash" || fire) shot.cheer = Math.max(shot.cheer, 0.7); else if (rally > 6) shot.cheer = Math.max(shot.cheer, 0.3); if (show && show.kind !== "live") { show = null; plan2 = []; } };
VIEW.point = info => {
  const good = info.winner === "p" || mode === "duo"; shot.cheer = good ? 1 : 0.35; const worth = !info.net && (info.smash || info.rally >= 8) || info.over; if (info.net) shot.net = [ball.x, 0.22]; if (good) { const o = info.winner === "p" ? pl : ai; world && world.burst(o.x, o.y, 2.2, 26, "#ffd43b", 3.2, { up: 2.4, size: 0.2, life: 0.9 }); }
  if (!worth || !world) return info.big ? 2.7 : 2.1; const from = Math.max(film.length ? film[0].t : 0, shot.at - 1.05), who = shot.who; plan2 = [{ kind: "replay", dur: 0, lock: true, begin() { this.from = from; this.to = Math.min(gt, from + 3.4); this.dur = (this.to - this.from) / 0.52; this.who = who; this.angle = Math.random() < 0.5 ? 1 : -1; } }]; show = { kind: "live", t: 0, dur: 1.15 }; return 1.75;
};
// where the head of somebody on the court is on the screen, when one picture fills it
VIEW.head = w => { const o = who2o(w), a = world && show && show.kind === "win" ? world.project(0, o.x, o.y, 2.2) : null; return a ? { x: a.x, y: a.y } : null; };
VIEW.over = w => { plan2.push({ kind: "win", dur: 1e9, lock: true, hold: 2.6, who: w, begin() { shot.cheer = 1; world.confetti(9, w === "p" ? pl.x : ai.x, w === "p" ? 3 : CL - 3); } }); if (!show) end(); };
VIEW.score = () => { if (world) world.showBoard(phase === "wait" ? { big: "مضرب نار" } : { a: $("nameP").textContent, b: $("nameA").textContent, sa: $("sp").textContent || String(score.gp), sb: $("sa").textContent || String(score.ga) }); };
function director(dt, aspect) {
  const s = show; if (!s) return null; const t = s.t, u = clamp(t / s.dur, 0, 1); if (s.kind === "live") return null;
  if (s.kind === "intro") {                                                        // first the whole place, then the opponent, then down behind the player
    if (t < 2.5) { const k = soft(t / 2.5); return { pos: [lerp(-15, -4, k), lerp(-9, -12, k), lerp(15, 9, k)], at: [lerp(6, 1, k), lerp(26, 17, k), lerp(2.5, 2, k)], fov: lerp(46, 40, k), near: "" }; }
    const o = ai, k = (t - 2.5) / 2.5; if (mode === "team") { const x = Math.min(ai.x, ai2.x), y = Math.max(ai.y, ai2.y); return { pos: [x + lerp(-1.6, 0.2, k), y - lerp(7.4, 6.4, k), lerp(1.2, 1.7, k)], at: [x + 0.55, y, 1.2], fov: 58, near: "" }; }      // both opponents on the right, the names on the left
    return { pos: [o.x + lerp(-2.4, -1.5, k), o.y - lerp(5.2, 4.2, k), lerp(1.1, 1.5, k)], at: [o.x + 0.35, o.y, 1.22], fov: 36, near: "" };
  }
  if (s.kind === "server") { const o = server === "p" ? pl : ai, D = server === "p" ? 1 : -1; return { pos: [o.x + D * lerp(2.6, 1.9, u), o.y + D * lerp(3.9, 3.2, u), 1.25], at: [o.x + D * 0.15, o.y, 1.2], fov: 38, near: "", turn: D > 0 }; }
  if (s.kind === "replay") {
    const T = lerp(s.from, s.to, u), m = moment(T), i = Math.max(0, m.who.indexOf(s.who)), J = m.J[i], D = sideDir(s.who), hitT = clamp((T - (shot.at + 0.28)) / 0.35, 0, 1); s.m = m; s.T = T;
    const hero = { pos: [J[0] + s.angle * 2.7, J[1] + D * 3.9, 0.75], at: [J[0], J[1], 1.45] }, bx = m.b[0] * D, by = D > 0 ? m.b[1] : CL - m.b[1], W3 = (x, y, z) => [x * D, D > 0 ? y : CL - y, z], side = { pos: W3(s.angle * 7.3, lerp(-2.5, by - 4, 0.74), 2.2), at: W3(bx * 0.72, by + 1.2, Math.max(0.7, m.b[2] * 0.72)) }, c = s.c ||= { px: 0, py: 0, pz: 0, ax: 0, ay: 0, az: 0, on: false }, h = T < shot.at + 0.3 ? hero : side;
    if (!c.on || (h === side && !c.side)) { c.px = h.pos[0]; c.py = h.pos[1]; c.pz = h.pos[2]; c.ax = h.at[0]; c.ay = h.at[1]; c.az = h.at[2]; for (const k in c) if (k[0] === "v") c[k] = 0; c.on = true; if (h === side) c.side = true; } for (const [k, v] of [["px", h.pos[0]], ["py", h.pos[1]], ["pz", h.pos[2]], ["ax", h.at[0]], ["ay", h.at[1]], ["az", h.at[2]]]) spring(c, k, v, 5, dt); return { pos: [c.px, c.py, c.pz], at: [c.ax, c.ay, c.az], fov: h === hero ? 44 : 52, near: "", turn: h === hero ? D > 0 : D < 0, roll: h === hero ? s.angle * -0.05 : 0 };
  }
  if (s.kind === "win") { const o = s.who === "p" ? pl : ai, D = s.who === "p" ? 1 : -1, a = t * 0.42 + 0.5, r = lerp(5.4, 3.9, soft(t / 4)); return { pos: [o.x + Math.sin(a) * r, o.y + D * Math.cos(a * 0.5) * r, 1.25 + Math.sin(t * 0.3) * 0.35], at: [o.x + (mode === "team" ? 0.9 : 0), o.y, 1.32], fov: 42, near: "", turn: D > 0 }; }
  return null;
}

// ---------------------------------------------------------------- the picture
let W = 1, H = 1, ctx = null;
const pace = pacer({ full: Math.min(devicePixelRatio || 1, 1.25), set: q => world.size(W, H, q), easy: n => world.easy(n) });
const over = $("o");
function resize() { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 1.5); over.width = Math.round(W * d); over.height = Math.round(H * d); ctx = over.getContext("2d"); ctx.setTransform(d, 0, 0, d, 0, 0); if (world) world.size(W, H, pace.ratio); } addEventListener("resize", resize);
function floorMarks() {                                                            // rings on the floor: where the ball will come up, closing in on the moment to swing
  for (const w of cast()) {
    if (!isHuman(w) || ball.last !== other(sideOf(w)) || phase !== "rally" || !ball.meet) continue; const s = plan(w), mineToo = mode !== "team" || (ball.meet.x < 0) === (w === "p"); if (!mineToo) continue; const D = sideDir(w), tt = ahead(w) / Math.max(5, Math.abs(ball.vy)), eta = Math.max(tt, ball.bounces ? 0 : ball.eta - 0.1), col = Math.abs(tt) < 0.14 && ball.bounces ? "#6bff8e" : ball.fire ? "#ff7a2e" : "#ffffff", x = s.x + 0.7 * D, y = clamp(s.y + 0.3 * D, YN + 0.5, YF - 0.5), k = clamp(eta / 1.25, 0, 1);
    world.flat("disc", "floor", x, y, 0.028, 0.62, col, 0.16); world.flat("ring", "floor", x, y, 0.032, 0.62, col, 0.95); if (tt > -0.2) world.flat("ring", "floor", x, y, 0.034, 0.62 + k * 2.1, col, 0.35 + (1 - k) * 0.6); if (camActive(w)) world.flat("arrow", "face", s.x, s.y, 2.75 + Math.abs(Math.sin(gt * 6)) * 0.18, 0.2, TEAM[sideOf(w) === "a" || w === "p2" ? "a" : "p"][0], 0.9);
  }
  if (ball.land && !ball.bounces && phase === "rally") world.flat("soft", "floor", ball.land.x, ball.land.y, 0.026, 0.34 + Math.sin(gt * 9) * 0.05, ball.shot.color, 0.8);
  for (const [w, o] of [["p", pl], ["p2", pl2], ["a", ai]]) if (cast().includes(w) && isHuman(w)) { const c = TEAM[w === "p" ? "p" : "a"][0]; world.flat("soft", "floor", o.x, o.y, 0.024, 0.62, c, 0.75); if (HUM[w].heat >= 0.72 || HUM[w].heat > 0.99) world.flat("soft", "floor", o.x, o.y, 0.025, 0.75 + Math.sin(gt * 10) * 0.06, "#ff7a2e", (HUM[w].heat - 0.6) * 2); }
}
function effects() {
  for (const e of fx) {
    const u = e.t / e.life; if (e.k === "ring") world.flat("ring", "face", e.x, e.y, e.z, e.size * (0.3 + u), e.color, (1 - u) * 0.95); else if (e.k === "wave") world.flat("soft", "floor", e.x, e.y, 0.04, e.size * (0.3 + u * 1.2), e.color, (1 - u) * 0.8); else if (e.k === "mark") world.flat("disc", "floor", e.x, e.y, 0.02, 0.13, "#2b3040", (1 - u) * 0.34); else if (e.k === "glass") world.flat("hex", e.wall, e.wall === "l" ? -8.48 : e.wall === "r" ? 8.48 : e.x, e.wall === "f" ? YF - 0.02 : e.wall === "n" ? YN + 0.02 : e.y, e.z, 1.5 + u * 0.8, "#dff4ff", (1 - u) * 0.95);
    else if (e.k === "net" && !e.done) { e.done = true; shot.net = [e.x, 0.24]; } else if (e.k === "spark" && !e.done) { e.done = true; world.burst(e.x, e.y, e.z, 12 + Math.round(e.power * 26), e.color, 3 + e.power * 6, { size: 0.15 + e.power * 0.1, life: 0.55 }); }
  }
}
function picture(real, dt) {
  const s = show, replay = s && s.kind === "replay" && s.m ? s.m : null, cur = replay || film[film.length - 1]; if (!cur) return; const T = replay ? s.T : gt;
  cur.who.forEach((w, i) => { world.actors[i].dress(look(w)); world.actors[i].set(cur.J[i], replay ? dt * 0.5 : dt, cur.J[i][60]); const hist = []; for (let j = 0; j < 14; j++) { const m = j ? moment(T - j * 0.013) : cur; if (m.who.length <= i || !m.J[i][61] || (j && m.t < film[0].t + 0.02)) break; const q = m.J[i], g = [q[45], q[46], q[47]], d = [q[48], q[49], q[50]]; hist.push([...add(g, d, 0.8), ...add(g, d, 0.32)]); } world.actors[i].trail(hist, cur.fire ? "#ffb13d" : "#ffffff"); }); for (let i = cur.who.length; i < 4; i++) world.actors[i].hide();
  const trail = []; if (cur.on && (phase !== "serve" || replay)) { let last = cur.b; for (let j = 0; j < 26; j++) { const m = j ? moment(T - j * 0.0165) : cur; if (len(sub(m.b, last)) > 2.6) break; trail.push(m.b); last = m.b; } if (trail.length > 2 && len(sub(trail[0], trail[1])) < 0.02) trail.length = 0; }
  if (!replay && (!s || s.kind === "live")) { floorMarks(); effects(); } if (cur.fire && cur.on && dt > 0 && Math.random() < 0.8) world.burst(...cur.b, 2, Math.random() < 0.5 ? "#ff7a2e" : "#ffd43b", 0.9, { size: 0.24, life: 0.5, g: -1.5 }); shot.net[1] *= Math.exp(-real * 3.2); shot.punch *= Math.exp(-real * 4); shot.cheer = Math.max(0, shot.cheer - real * (phase === "over" ? 0.02 : 0.34));
  world.frame({ dt: real, clock: gt, cheer: Math.max(shot.cheer, s && (s.kind === "win" || s.kind === "intro") ? 0.85 : 0), ball: { x: cur.b[0], y: cur.b[1], z: cur.b[2], on: cur.on && !(s && (s.kind === "win" || (s.kind === "intro" && s.t < 2.5))), col: cur.col, fire: cur.fire }, trail, net: shot.net });
  const solo = director(real, W / H), box = [0, 0, 1, 1], list = solo ? [Object.assign(solo, { box })] : mode === "duo" ? [Object.assign(follow("p", real, W / 2 / H), { box: [0, 0, 0.5, 1] }), Object.assign(follow("a", real, W / 2 / H), { box: [0.5, 0, 0.5, 1] })] : [Object.assign(follow("p", real, W / H), { box })]; world.draw(list, cur.who.map(sideOf)); writing(list, real, !solo);
}

// ---------------------------------------------------------------- writing over the picture
const DISP = '"Lalezar", "Segoe UI", Tahoma, sans-serif', TEXT = '"Tajawal", "Segoe UI", Tahoma, sans-serif'; let pop = 0, shownRally = 0;
function word(t, x, y, size, col, o = {}) { ctx.font = (o.bold || "") + " " + size + "px " + (o.font || DISP); ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; ctx.lineJoin = "round"; ctx.lineWidth = o.edge ?? size * 0.2; ctx.strokeStyle = o.ink || "#1c0d05"; if (ctx.lineWidth) ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
const slab = (x, y, w, h, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
function writing(list, dt, normal) {
  ctx.clearRect(0, 0, W, H); const U = Math.min(W / 1600, H / 900), two = list.length > 1;
  if (edgeFlash.t > 0 && normal) { const k = edgeFlash.t / 0.35, g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, edgeFlash.color); ctx.globalAlpha = Math.min(1, k) * 0.34; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (normal) list.forEach((v, i) => {
    const x0 = v.box[0] * W, w = v.box[2] * W; ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, w, H); ctx.clip();
    for (const e of fx) if (e.k === "label") { const p = world.project(i, e.x, e.y, e.z + e.t * 0.7); if (!p) continue; const u = e.t / e.life, s = (e.word ? 1 : 1) * clamp(p.k * 620, 30, 76) * U * 1.15 * (u < 0.12 ? 0.6 + u / 0.12 * 0.55 : 1.15 - Math.min(0.15, (u - 0.12) * 0.6)); ctx.globalAlpha = clamp((1 - u) * 3, 0, 1); const x = clamp(p.x, x0 + s * 2.4, x0 + w - s * 2.4), y = clamp(p.y, 150 * U, H - 120 * U); word(e.text, x, y, s, e.color); if (e.sub) word(e.sub, x, y + s * 0.78, s * 0.42, "#fff", { font: TEXT, bold: "800" }); ctx.globalAlpha = 1; }
    if (ball.z > 1 && phase === "rally") { const p = world.project(i, ball.x, ball.y, ball.z); if (p && p.y < 0) { const x = clamp(p.x, x0 + 30, x0 + w - 30); ctx.fillStyle = ball.shot.color; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x - 15 * U, 34 * U); ctx.lineTo(x + 15 * U, 34 * U); ctx.fill(); word(Math.round(ball.z) + " م", x, 52 * U, 24 * U, "#fff", { font: TEXT, bold: "800" }); } }
    if (mode === "team") for (const [q, n, o] of [["p", 1, pl], ["p2", 2, pl2]]) { const p = world.project(i, o.x, o.y, 2.42); if (p) word(pname(n), p.x, p.y, 25 * U, n === 1 ? "#ff9fc4" : "#9fd3ff", { edge: 6 * U }); }
    const who = two ? (i ? "a" : "p") : null; for (const [n, q] of (two ? [[i + 1, who]] : mode === "team" ? [[1, "p"], [2, "p2"]] : [[1, "p"]]).entries()) heat(q[1], x0 + (n ? w - 250 * U - 26 * U : 26 * U), H - 74 * U, U); if (meter.t > 0) { const mine = two ? meter.who === who : true; if (mine) power(x0 + w / 2, H - 64 * U, U); } ctx.restore();
  });
  if (two && normal) { ctx.fillStyle = "#1c0d05"; ctx.fillRect(W / 2 - 3, 0, 6, H); ctx.fillStyle = "#ffc23d"; ctx.fillRect(W / 2 - 1, 0, 2, H); }
  if (rally !== shownRally) { shownRally = rally; pop = 1; } pop = Math.max(0, pop - dt * 4); if (normal && phase === "rally" && rally >= 4) { const s = (30 + Math.min(16, rally)) * U * (1 + pop * 0.35), y = 150 * U; word("تبادل ×" + rally, W / 2, y, s, rally >= 12 ? "#ff8f3d" : rally >= 8 ? "#ffd43b" : "#fff"); }
  if (show && show.kind === "replay") { bars(U, soft(show.t * 4)); const on = Math.sin(performance.now() / 180) > -0.3; slab(W - 214 * U, 26 * U, 188 * U, 58 * U, 16 * U, "#ee4a12"); if (on) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(W - 48 * U, 55 * U, 9 * U, 0, 7); ctx.fill(); } word("إعادة", W - 126 * U, 58 * U, 38 * U, "#fff", { edge: 0 }); word("أرجحوا المضرب للتخطي", W / 2, H - 32 * U, 22 * U, "#ffe9cf", { font: TEXT, bold: "700", edge: 0 }); }
  if (show && show.kind === "intro") { const t = show.t; bars(U, soft(t * 3)); if (t < 2.5) { const k = soft(t * 2.4) * (1 - soft((t - 2.1) * 3)); ctx.globalAlpha = k; word(VENUES[world.at], W / 2, H * 0.4 - (1 - k) * 40 * U, 130 * U, "#ffd43b"); word((mode === "duo" ? "" : "المرحلة " + (stage + 1) + " · ") + toWin(), W / 2, H * 0.4 + 92 * U, 38 * U, "#fff", { font: TEXT, bold: "800" }); ctx.globalAlpha = 1; } else { const k = soft((t - 2.5) * 3.4), a = mode === "duo" ? pname(2) : $("nameA").textContent, x = W * 0.3 - (1 - k) * 300 * U; ctx.globalAlpha = k; word("ضد", x, H * 0.37, 44 * U, "#fff"); word(a, x, H * 0.5, 112 * U, "#ffd43b"); if (mode !== "duo") { word("السرعة " + "★".repeat(1 + Math.round(stage * 0.8)), x, H * 0.62, 34 * U, "#ffe9cf", { font: TEXT, bold: "800" }); } ctx.globalAlpha = 1; } }
  if (cut.t < 0.42) { cut.t += dt; const u = cut.t / 0.42, x = lerp(-W * 0.75, W * 1.35, u); ctx.save(); ctx.transform(1, 0, -0.32, 1, H * 0.16, 0); ctx.fillStyle = "#ff7a1a"; ctx.fillRect(x - W * 0.3, -9, W * 0.42, H + 18); ctx.fillStyle = "#ffc23d"; ctx.fillRect(x + W * 0.12, -9, W * 0.05, H + 18); ctx.fillStyle = "#fff4e4"; ctx.fillRect(x - W * 0.36, -9, W * 0.05, H + 18); ctx.restore(); }
}
const bars = (U, k) => { ctx.fillStyle = "#120904"; const h = 62 * U * k; ctx.fillRect(0, H - h, W, h); };
function heat(q, x, y, U) {                                                        // how close somebody is to a fire shot
  const Hm = HUM[q], h = clamp(Hm.heat || 0, 0, 1), full = h > 0.985, w = 250 * U, c = q === "p" ? TEAM.p[0] : TEAM.a[0]; slab(x, y, w, 48 * U, 24 * U, "rgba(28,13,5,.82)"); const bw = w - 74 * U, bx = x + 14 * U; slab(bx, y + 28 * U, bw, 11 * U, 6 * U, "rgba(255,255,255,.18)"); if (h > 0.02) slab(bx + bw * (1 - h), y + 28 * U, bw * h, 11 * U, 6 * U, full ? (Math.sin(gt * 14) > 0 ? "#ffd43b" : "#ff5a1f") : "#ff8f3d");
  word(full ? "ضربة النار جاهزة!" : "حرارة الضربات", bx + bw, y + 15 * U, 17 * U, full ? "#ffd43b" : "#fff", { font: TEXT, bold: "800", edge: 0, align: "right" }); const fx0 = x + w - 32 * U, fy = y + 25 * U, s = (full ? 1.15 + Math.sin(gt * 12) * 0.1 : 0.8 + h * 0.25) * U; ctx.fillStyle = h > 0.3 ? "#ff7a1a" : "#8a6a5a"; ctx.beginPath(); ctx.moveTo(fx0, fy - 17 * s); ctx.bezierCurveTo(fx0 + 16 * s, fy - 4 * s, fx0 + 15 * s, fy + 15 * s, fx0, fy + 15 * s); ctx.bezierCurveTo(fx0 - 15 * s, fy + 15 * s, fx0 - 15 * s, fy, fx0 - 7 * s, fy - 7 * s); ctx.bezierCurveTo(fx0 - 5 * s, fy - 1 * s, fx0 + 1 * s, fy - 5 * s, fx0, fy - 17 * s); ctx.fill(); ctx.fillStyle = h > 0.3 ? "#ffd43b" : "#b59a8a"; ctx.beginPath(); ctx.ellipse(fx0, fy + 8 * s, 6 * s, 7 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.fillRect(x + 22 * U, y - 5 * U, w - 44 * U, 5 * U);
}
function power(x, y, U) { const a = clamp(meter.t * 2.4, 0, 1), p = meter.power, w = 300 * U; ctx.globalAlpha = a; slab(x - w / 2, y - 12 * U, w, 30 * U, 15 * U, "rgba(28,13,5,.82)"); const g = ctx.createLinearGradient(x + w / 2, 0, x - w / 2, 0); g.addColorStop(0, "#6bff8e"); g.addColorStop(0.55, "#ffd43b"); g.addColorStop(1, "#ff4f3d"); slab(x + w / 2 - 5 * U - (w - 10 * U) * p, y - 7 * U, (w - 10 * U) * p, 20 * U, 10 * U, g); word("القوة " + Math.round(p * 100) + "%", x, y - 28 * U, 24 * U, "#fff"); ctx.globalAlpha = 1; }

// ---------------------------------------------------------------- every frame
let prev = 0;
function loop(now) {
  requestAnimationFrame(loop); const real = Math.min(0.1, (now - prev) / 1000 || 0); prev = now; if (!world || setupOpen()) return;
  let dt = real * TIME_SCALE, still = paused; if (freeze > 0) { freeze -= real; dt *= 0.05; } else if (slowmo > 0) { slowmo -= real; dt *= 0.36; }
  if (!still) {
    gt += dt; const s = show, held = s && (s.kind === "replay"); if (s) { s.t += real; if (s.t >= s.dur) end(); } if (!held) for (let left = dt; left > 1e-6;) { const h = Math.min(left, 1 / 120); step(h); left -= h; }
    stepFx(real); meter.t = Math.max(0, meter.t - real); edgeFlash.t = Math.max(0, edgeFlash.t - real); shake = Math.max(0, shake - real * 26); if (!held) shoot1(dt); pace.step(real);
  } if (film.length) picture(still ? 0 : real, still ? 0 : dt);
}
// A computer that cannot keep up gets a coarser picture first, then no shadows, then a smaller crowd; one that has caught its breath gets some of it back.
window.newMatch = () => { const p = place === "auto" ? (mode === "duo" ? Math.floor(Math.random() * VENUES.length) : STAGES[stage].venue) : place === "any" ? Math.floor(Math.random() * VENUES.length) : +place || 0; if (world) world.venue(p); film.length = 0; for (const k in BODY) BODY[k] = newBody(); };
window.__tennis = { get world() { return world; }, get show() { return show; }, set show(s) { show = s; }, get film() { return film; }, get gt() { return gt; }, get slow() { return pace.slow; }, get quality() { return [pace.ratio, pace.ease]; }, BODY, rig, shot, pose, moment, VENUES, pic: (dt = 0) => picture(dt, dt), run(secs, h = 1 / 60) { for (let t = 0; t < secs; t += h) { gt += h; step(h); stepFx(h); shoot1(h); } } };      // for testing
(async () => {
  let THREE = null; for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { THREE = await import(u); break; } catch (_) {} }
  if (!THREE) { $("setupMsg").textContent = "ما قدرنا نحمّل الرسوم ثلاثية الأبعاد، تأكدوا من الإنترنت وحدّثوا الصفحة"; return; } try { await Promise.race([Promise.all([document.fonts.load("40px Lalezar", "تنس 123"), document.fonts.load("800 30px Tajawal", "تنس 123")]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  try { world = createWorld(THREE, $("gl")); SK = world.SK; } catch (e) { console.error(e); $("setupMsg").textContent = "المتصفح هذا ما يدعم الرسوم ثلاثية الأبعاد، جرّبوا كروم"; return; } resize(); world.venue(STAGES[stage].venue); shoot1(0); picture(0, 0); film.length = 0; for (const k in BODY) BODY[k] = newBody(); $("go").disabled = false; requestAnimationFrame(loop);      // drawn once behind the menu, so the first serve does not stutter
})();
