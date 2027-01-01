// The rules of «اخطف الزبون»: two restaurants facing each other, the customers between them, and every way of taking them from next door. Also the computer's cooks: the rival of somebody who plays alone, the
// missing half of a pair, and whoever lost the connection. What it looks like is in cook3d.js, players, screens and results in gcook.js. x goes from left to right, y towards the people in front of the TV, one is a metre.
import { CRATES, DISH, ING, RAW, dishOf, done, fits } from "./cookfood.js?v=1798818600";
export const COLS = 20, ROWS = 9, KW = 6.4;      // KW: how wide a restaurant is; the street is what is left between the two
export const TEAMS = [
  { name: "أبو شطة", color: "#ff5238", dark: "#a81f0d", soft: "#ffe6d8", soft2: "#ffd3bd", wall: "#d9492e" }, { name: "أبو ثلجة", color: "#2b9bff", dark: "#0e5ba6", soft: "#e0f3ff", soft2: "#c6e6fb", wall: "#2f86d6" },
];
export const LEVELS = { easy: { wait: 48, every: 3.4, cook: 3.2, burn: 10 }, mid: { wait: 36, every: 2.9, cook: 3.6, burn: 8 }, hard: { wait: 27, every: 2.5, cook: 4, burn: 6.5 } };   // wait: how long a customer stays seated
export const HOT = 10, SEATS = [2.1, 4.6, 7.1]; const SPEED = 4.1, BODY = .36, MAXTRAY = 3;
// where things are, counted from the left edge of the left restaurant (flip() gives the same place next door)
export const MID = COLS / 2, SEATX = 6.98, TABLE = [4.55, 6.5], DOOR = 7.55; const GAPS = [3.35, 5.85, 8.35], LANE = [MID - 1.1, MID + 1.1];
const TRICKS = {                                         // what comes out of a box; it goes off by itself the moment it is picked up
  banana: ["موز!", "فرشتوا موز عند باب الجار"], chili: ["شطة!", "زبون الجار ولّع نار"], mega: ["كل شي ببلاش!", "الشارع كله جاي لكم"], mouse: ["فار!", "راح مطبخ الجار يهرّب زباينه"],
};
const PULL = { calm: 10, bored: 5, walk: 3 };             // presses to drag a customer away: from a chair, from a chair after a long wait, from behind a chef
const TALK = {
  call: ["تعال عندنا!", "تفضل يا الحبيب!", "عندنا ألذ!", "والله ما تدفع!", "حيّاك حيّاك!"], come: ["يلا جاي!", "ريحته حلوة!", "طيب طيب", "إن شاء الله يسوى", "جوعااان!"],
  robbed: ["هييي! زبوني!", "رجّعه!", "حرامي زباين!", "يا ناااس!", "هذا لي!"], rob: ["هههههه!", "تعلّم مني!", "باي باي!", "السوق شطارة!"], robguest: ["الريحة من هناك!", "آسف، هذا ألذ!", "خلاص غيّرت رأيي"],
  slow: ["وين أكلي؟", "بطني يعزف!", "شابت لحيتي!", "الجار أسرع!", "أنا بنام هنا؟"], angry: ["رايح للجار!", "ما عاد أرجع!", "نجمة وحدة!"], bye: ["يم يم!", "تسلم يدك!", "خمس نجوم!", "بطني تمام!", "بكرة راجع!"],
  fire: ["ناااار!", "مويه مويه!", "لساني!"], mouse: ["فاااار!", "أمي!", "وش هذا؟!"], bonk: ["آخ!", "مخي!", "شفت نجوم!", "وجهي!"], slip: ["وووووه!", "مين رمى الموز؟", "ظهري!"], whiff: ["هاااه!", "بعيد!", "الهوا راح!"],
  joke: ["مرة جزرة...", "تعرف نكتة البصل؟", "أبوي كان طباخ...", "الأكل يتدلّع شوي!"], laugh: ["هههههه!", "خخخخخ", "قديمة بس حلوة!"], nofit: ["ما يركب!", "وش هالخلطة؟", "خربت الطبخة!"], full: ["وين أقعد؟", "زحمة عندكم!"], cat: ["مياااو!", "هذا لي!", "شكرًا!"],
  tug: ["إيدي إيدي!", "بتنخلع يدي!", "شوي شوي!", "قميصي!"], hold: ["اتركه!", "هذا زبوني!", "شدّوا معي!"],
  granny: ["تأدّب!", "عيب!", "خذ هذي!"],
};
export const EVENTS = {                                         // name, what to do, how long
  rush: ["طلعوا من المباراة!", "الشارع انترس جوعانين", 9], gold: ["شيخ الزباين وصل!", "عن ثلاثة زباين، لا يفوتكم", 22], cat: ["القط الحرامي!", "يخطف الأكل. اضربوه بالمقلاة", 16],
  inspector: ["مفتش البلدية!", "أي فار أو أكل محروق = مطعم مقفّل", 20], swap: ["انقلبت الطاولة!", "كل زباين المطعمين تبادلوا", 4], bikes: ["سباق الدبابات!", "انتبهوا وأنتم تقطعون الشارع", 11],
};
const KINDS = ["man", "man", "man", "man", "granny", "kid", "critic", "star"];

// ------------------------------------------------------------------ the kitchens: the right one is the left one in a mirror
export const flip = (t, x) => t ? COLS - x : x; const rival = t => 1 - t;
export const side = (t, x) => t ? COLS - x : x;                // a place in the street as this restaurant counts it
export const FURN = [0, 1].map(t => ({
  crates: CRATES.map((k, i) => ({ k, x: flip(t, .62), y: 1.75 + i * 1.32 })), grills: [2.84, 3.96].map(x => ({ x: flip(t, x), y: 1.62 })), bin: { x: flip(t, 2.72), y: 8.35 },
  slots: [3.62, 4.52].map(x => ({ x: flip(t, x), y: 8.42 })), seats: SEATS.map(y => ({ x: flip(t, SEATX), y })),
}));
// what is solid, in quarters of a tile; and "open": where the middle of somebody can be without touching anything
const G4 = 4, GW = COLS * G4, GH = ROWS * G4, solid = new Uint8Array(GW * GH), open = new Uint8Array(GW * GH);
for (let t = 0; t < 2; t++) {
  const block = (x0, y0, x1, y1) => { for (let y = Math.round(y0 * G4); y < Math.round(y1 * G4); y++) for (let x = Math.round(x0 * G4); x < Math.round(x1 * G4); x++) solid[y * GW + (t ? GW - 1 - x : x)] = 1; };
  block(0, 0, KW, 1); block(0, 0, 1.25, ROWS); block(1.25, 1, 2.25, 1.5); block(2.25, 1, 4.5, 2.25); block(2.25, 7.75, 5, ROWS); for (const y of SEATS) block(TABLE[0], y - .5, TABLE[1], y + .5);
}
const wall = (cx, cy) => cx < 0 || cy < 0 || cx >= GW || cy >= GH || solid[cy * GW + cx] === 1;
for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let ok = true; for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2 && ok; a++) if (wall(x + a, y + b) && x + a >= 0 && x + a < GW && y + b >= 0 && y + b < GH) { const dx = Math.max(0, Math.abs(a) - .5), dy = Math.max(0, Math.abs(b) - .5); if (Math.hypot(dx, dy) < BODY * G4 - .05) ok = false; } open[y * GW + x] = ok ? 1 : 0; }
const isFree = (x, y) => { const cx = Math.floor(x * G4), cy = Math.floor(y * G4); return !wall(cx, cy); };
function push(e, r = BODY) {                             // out of the furniture and inside the street
  e.x = clamp(e.x, r, COLS - r); e.y = clamp(e.y, .55, ROWS - .4); const s = 1 / G4, n = Math.ceil(r * G4) + 1;
  for (let k = 0; k < 2; k++) { const cx = Math.floor(e.x * G4), cy = Math.floor(e.y * G4); let hit = false;
    for (let y = cy - n; y <= cy + n; y++) for (let x = cx - n; x <= cx + n; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH || !solid[y * GW + x]) continue; const x0 = x * s, y0 = y * s, qx = clamp(e.x, x0, x0 + s), qy = clamp(e.y, y0, y0 + s), dx = e.x - qx, dy = e.y - qy, d = Math.hypot(dx, dy); if (d >= r) continue; hit = true;
      if (d > 1e-6) { e.x = qx + dx / d * r; e.y = qy + dy / d * r; } else { const l = e.x - x0, u = e.y - y0, m = Math.min(l, s - l, u, s - u); if (m === l) e.x = x0 - r; else if (m === s - l) e.x = x0 + s + r; else if (m === u) e.y = y0 - r; else e.y = y0 + s + r; }
    } if (!hit) break; }
}
// the way to a place: steps from every open spot to the open spot nearest to it
const fields = new Map();
function nearestOpen(x, y) { let b = -1, bs = 1e9; const cx = Math.floor(x * G4), cy = Math.floor(y * G4); for (let q = 0; q < 14 && b < 0; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== q) continue; const a = cx + i, c = cy + j; if (a < 0 || c < 0 || a >= GW || c >= GH || !open[c * GW + a]) continue; const d = Math.hypot((a + .5) / G4 - x, (c + .5) / G4 - y); if (d < bs) { bs = d; b = c * GW + a; } } return b; }
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
function field(x, y) {
  const k = nearestOpen(x, y); if (fields.has(k)) return fields.get(k); const f = new Float32Array(GW * GH).fill(1e9), q = [k]; f[k] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h], a = c % GW, b = (c - a) / GW; for (const [dx, dy, w] of DIRS) { const X = a + dx, Y = b + dy, n = Y * GW + X; if (X < 0 || Y < 0 || X >= GW || Y >= GH || !open[n] || dx && dy && (!open[b * GW + X] || !open[Y * GW + a])) continue; if (f[c] + w < f[n] - .01) { f[n] = f[c] + w; q.push(n); } } }
  if (fields.size > 260) fields.clear(); fields.set(k, f); return f;
}
function stepTo(e, x, y) {                               // the next few steps from here towards there, as a place to walk to
  const f = field(x, y); let c = nearestOpen(e.x, e.y); if (c < 0 || f[c] > 1e8) return [x, y];
  for (let i = 0; i < 3; i++) { const a = c % GW, b = (c - a) / GW; let m = c; for (const [dx, dy] of DIRS) { const X = a + dx, Y = b + dy, n = Y * GW + X; if (X < 0 || Y < 0 || X >= GW || Y >= GH || !open[n] || dx && dy && (!open[b * GW + X] || !open[Y * GW + a])) continue; if (f[n] < f[m]) m = n; } if (m === c) break; c = m; }
  return [(c % GW + .5) / G4, (Math.floor(c / GW) + .5) / G4];
}

// K: the show, A: sounds, fx: what is seen of it (pop: a word that rises, burst, fling: food that is lost, toss: a chili for a guest, wave, shake, over)
export function createRules({ K, A, fx }) {
  let chefs = [], guests = [], things = [], bikes = [], mice = [], cat = null, insp = null, sides = null, ev = null, evBag = [], lv = LEVELS.easy;
  let gt = 0, left = 0, total = 1, over = true, spawnIn = 0, boxIn = 0, bikeIn = 0, nextEv = 0, lastSec = -1, last = false, gid = 0, specialIn = 0, quit = -1;
  const tell = (m, o) => { if (!m.p.bot) K.tell(m.p, Object.assign({ t: "c" }, o)); }, seatOf = c => FURN[c.team].seats[c.seat];
  const talk = (e, list, secs = 1.6) => { e.say = Array.isArray(list) ? pick(list) : list; e.sayT = secs; }, pop = (e, h, text, color, big) => fx.pop(e, h, text, color, big), burst = (e, h, n, cols, v = 4) => fx.burst(e, h, n, cols, v);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const toGuest = (m, c) => c.st === "sit" ? Math.min(dist(m, c), dist(m, { x: flip(c.team, 5.35), y: c.y })) : dist(m, c);      // somebody at a table is reached over the table too
  const seated = t => guests.filter(c => c.team === t && c.st === "sit");
  const freeSeats = t => sides[t].shut > 0 ? [] : SEATS.map((_, i) => i).filter(i => !guests.some(c => c.team === t && c.seat === i && (c.st === "sit" || c.st === "goseat" || (c.st === "eat" && c.seat >= 0))));
  const tailOf = m => guests.filter(c => c.st === "follow" && c.by === m);
  const menu = () => { const q = 1 - left / total; return Object.keys(DISH).slice(0, q < .2 ? 3 : q < .42 ? 4 : q < .66 ? 5 : 6); };

  // ---------------------------------------------------------------- the customers
  function guest(kind = pick(KINDS), o) {
    const down = Math.random() < .5, c = Object.assign({ id: ++gid, kind, face: 1, run: 0, mood: 1, dish: pick(menu()), st: "walk", x: rnd(...LANE), y: down ? -1 : ROWS + 1, dir: down ? 1 : -1, v: rnd(1, 1.5), team: -1, seat: -1, by: null, guard: 0, jokeAt: -9, worth: kind === "critic" || kind === "star" ? 2 : 1, sway: rnd(0, 6), t: 0, sayT: 0, own: Math.random() < .2 ? rnd(2, 6) : 0 }, o);
    if (kind === "kid") { c.v *= 1.4; c.dish = pick(["burger", "shawarma"]); } if (kind === "granny") c.v *= .75; c.lane = c.x; guests.push(c); return c;
  }
  function leave(c, why) { c.st = "leave"; c.why = why; c.seat = -1; c.by = null; c.team = -1; c.dir = c.y > ROWS / 2 ? 1 : -1; c.fire = false; }
  function sitDown(c, t, i) { c.st = "goseat"; c.team = t; c.seat = i; c.by = null; }
  function follow(c, m) { c.st = "follow"; c.by = m; c.team = -1; c.seat = -1; c.guard = 1.4; c.wait = 0; c.pull = 0; c.panic = false; }
  const waitOf = c => lv.wait * (c.kind === "kid" ? .7 : c.kind === "granny" ? 1.25 : c.kind === "critic" ? .8 : 1) * (last ? .8 : 1);
  function moveTo(c, x, y, v, dt) { const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > .05) c.face = Math.sign(dx); if (d < v * dt + .02) { c.x = x; c.y = y; c.run = 0; return true; } c.x += dx / d * v * dt; c.y += dy / d * v * dt; c.run += dt * v * 3.4; return false; }
  function toStreet(c, x, y, v, dt) { const mx = c.x < SEATX - .15 ? DOOR - .2 : c.x > COLS - SEATX + .15 ? COLS - DOOR + .2 : 0; return mx ? (moveTo(c, mx, c.y, v, dt), false) : moveTo(c, x, y, v, dt); }       // out of the restaurant first, then on
  function stepGuest(c, dt) {
    c.t += dt; if (c.laugh > 0 && (c.laugh -= dt) <= 0) talk(c, TALK.laugh); c.sayT = Math.max(0, c.sayT - dt); c.guard = Math.max(0, c.guard - dt); if (c.pull > 0 && gt - c.pullAt > .7) c.pull = Math.max(0, c.pull - dt * .5); if (c.st !== "sit" && c.st !== "follow") c.pull = 0; c.cheer = Math.max(0, (c.cheer || 0) - dt); c.hop = Math.max(0, (c.hop || 0) - dt);
    if (c.st === "walk") {
      if (c.panic > 0) { c.panic -= dt; moveTo(c, MID + Math.sin(c.t * 5 + c.sway) * 1.2, clamp(c.y + c.dir, 1.6, ROWS - 1.4), 2.8, dt); if (c.panic <= 0) { c.panic = 0; c.fire = false; c.lane = c.x; } return; }
      moveTo(c, c.lane + Math.sin(c.t * .8 + c.sway) * .35, c.y + c.dir, c.v * .82 * (last ? 1.15 : 1), dt); c.face = Math.sin(c.t * .7 + c.sway) > 0 ? 1 : -1;
      if (c.own && c.t > c.own && c.y > 1 && c.y < ROWS - 1) { c.own = 0; const t = seated(0).length === seated(1).length ? (Math.random() < .5 ? 0 : 1) : seated(0).length < seated(1).length ? 0 : 1, s = freeSeats(t); if (s.length) { sitDown(c, t, pick(s)); talk(c, TALK.come); } }
      if (c.y < -1.5 || c.y > ROWS + 1.5) c.gone = true;
    } else if (c.st === "follow") {
      const m = c.by, near = side(m.team, c.x) < SEATX + 1.9; if (m.spin > 0) { leaveTail(c); return; }
      const d = dist(c, m), k = tailOf(m).indexOf(c); if (d > 1 + k * .8) moveTo(c, m.x, m.y, SPEED * (d > 2.5 ? 1.15 : .97), dt); else c.run = 0; c.x = clamp(c.x, DOOR - .2, COLS - DOOR + .2);
      if (near) { const s = freeSeats(m.team); if (s.length) { const i = s.sort((a, b) => Math.abs(SEATS[a] - c.y) - Math.abs(SEATS[b] - c.y))[0]; sitDown(c, m.team, i); m.brought++; A.yes(); } else { c.wait += dt; if (c.wait > .3 && c.wait - dt <= .3) talk(c, TALK.full); if (c.wait > 5) { leaveTail(c); } } }
    } else if (c.st === "goseat") {
      const s = seatOf(c); if (toStreet(c, s.x, s.y, 3.7, dt)) { c.st = "sit"; c.left = c.left || 1; c.mood = c.left; c.face = c.team ? 1 : -1; c.nag = rnd(6, 12); }
    } else if (c.st === "sit") {
      c.left -= dt / waitOf(c); c.mood = c.left; c.run = 0; c.nag -= dt; if (c.nag <= 0) { c.nag = rnd(8, 14); if (c.left < .6) talk(c, TALK.slow); }
      if (c.left <= 0) {                                   // tired of waiting: next door, if there is room
        const t = rival(c.team), s = freeSeats(t), own = c.team; sides[own].lost++; burst(c, .5, 8, ["#ff8787", "#fff"], 3); A.angry();
        if (s.length && Math.random() < .7) { talk(c, TALK.angry[0], 2); pop(c, 1, "طفش!", "#ff8787"); sitDown(c, t, pick(s)); c.left = .55; } else { talk(c, TALK.angry.slice(1), 2); leave(c, "angry"); }
        for (const m of chefs) if (m.team === own) tell(m, { k: "bad", text: "زبون طفش وراح!" });
      }
    } else if (c.st === "cross") { if (toStreet(c, flip(c.team, DOOR + .35), clamp(c.y0, 1.5, ROWS - 1), 5, dt)) { c.st = "eat"; c.eatT = 1.9; } }
    else if (c.st === "eat") { c.run = 0; c.eat = true; c.eatT -= dt; if (c.eatT <= 0) { c.eat = false; c.cheer = 1.2; talk(c, TALK.bye); leave(c, "happy"); } }
    else if (c.st === "leave") { c.eat = false; if (toStreet(c, clamp(c.x, DOOR, COLS - DOOR), c.dir > 0 ? ROWS + 2 : -2, c.why === "angry" ? 2.5 : 1.8, dt)) c.gone = true; c.mood = c.why === "angry" ? .1 : 1; }
  }
  function leaveTail(c) { c.st = "walk"; c.by = null; c.lane = clamp(c.x, LANE[0] - .3, LANE[1] + .3); c.dir = Math.random() < .5 ? 1 : -1; c.guard = .4; }
  function scare(c, secs) { c.st = "walk"; c.seat = -1; c.team = -1; c.by = null; c.panic = secs; c.dir = Math.random() < .5 ? 1 : -1; c.lane = MID; c.left = Math.max(.5, c.left || 1); }
  function specials(dt) {                                  // once in a while somebody worth two comes by, the star with fans
    specialIn -= dt; if (specialIn > 0) return; specialIn = rnd(26, 36); const kind = Math.random() < .5 ? "critic" : "star", a = guest(kind, { v: .9, own: 0 });
    if (kind === "star") { for (let i = 0; i < 3; i++) guest(pick(["man", "kid"]), { x: a.x + rnd(-1.2, 1.2), y: a.y - a.dir * (1 + i * .8), dir: a.dir, v: 1.05, own: 0 }); talk(a, "بدون تصوير لو سمحتوا!", 2.5); } else talk(a, "أنا ناقد. أبهروني!", 2.5);
  }

  // ---------------------------------------------------------------- the cooks
  function newChef(p, team, n) { return { p, team, n, color: TEAMS[team].color, name: p.name, x: 0, y: 0, vx: 0, vy: 0, face: team ? -1 : 1, up: false, run: 0, tray: [], spin: 0, shield: 0, pan: 0, panCd: 0, sayT: 0, can: null, served: 0, brought: 0, robbed: 0, bonks: 0, hits: 0, burnt: 0, jokes: 0, slips: 0, saves: 0, think: 0, goal: null, aiCd: 0 }; }
  const active = m => m && K.phase === "play" && !K.paused && m.spin <= 0;
  const isAi = m => m.p.bot || !K.online(m.p);
  function stick(m) { if (isAi(m)) return m.steer || [0, 0]; const { x, y } = m.p.in, d = Math.hypot(x, y); if (d < .12) return [0, 0]; const s = Math.min(1, d * 1.15); return [x / d * s, y / d * s]; }
  function setTray(m) { tell(m, { k: "tray", tray: m.tray.join() }); }
  function knock(m, why, list) {                       // sent flying: what was carried is gone and the customers behind run off
    if (m.spin > 0 || m.shield > 0) return false; m.spin = 1.15; m.shield = 3.2; talk(m, list); m.hits++; fx.shake(.2); burst(m, .3, 14, ["#fff", m.color, "#ffc23d"], 5);
    if (m.tray.length) { const k = m.tray.pop(); fx.fling(m, k); setTray(m); } tell(m, { k: "hit", text: why }); return true;
  }
  function score(t, n, e) { sides[t].score += n; pop(e, 1.5, n > 1 ? "+" + n + " زباين!" : "+1 زبون", TEAMS[t].color, true); A.cash(); }
  function warm(t, q) {                                     // every happy customer heats the team up; at the top both chefs are on fire for a while
    const s = sides[t]; if (s.hot > 0) return; s.heat += q; if (s.heat < .999) return; s.heat = 1; s.hot = HOT; A.mega();
    for (const m of chefs) if (m.team === t) { talk(m, "ولّعناها!", 1.6); pop(m, 1.8, "ولّعت!", "#ffc23d", true); tell(m, { k: "box", text: "ولّعت! أسرع والشواية ما تحرق " + HOT + " ثواني" }); }
  }
  function serve(m, c) {
    warm(m.team, (c.left === undefined ? 1 : c.left) > .5 ? .34 : .22); const from = c.team, theft = from >= 0 && from !== m.team; m.tray = []; setTray(m); c.left = Math.max(c.left || 1, .5); c.fire = false; c.panic = 0;
    if (theft) {                                           // stolen from the neighbour's own chair, by the smell alone
      c.st = "cross"; c.y0 = m.y; c.seat = -1; c.team = m.team; m.robbed++; talk(c, TALK.robguest, 2); talk(m, TALK.rob); A.rob(); pop(c, 1.9, "انخطف!", "#ffe066", true); robbed(from, m);
    } else { c.st = "eat"; c.eatT = 2.2; if (from < 0) c.seat = -1; A.serve(); }
    m.served++; m.rest = 1; score(m.team, c.worth, c); burst(c, .5, 14, ["#ffe066", TEAMS[m.team].color, "#fff"], 5); tell(m, { k: "serve", text: (theft ? "خطفتوه بالأكل! +" : "بالعافية! +") + c.worth }); if (c.worth > 1 || theft) say("good", { chance: .45, every: 25 });
  }
  function robbed(t, by) { const q = chefs.filter(o => o.team === t).sort((a, b) => dist(a, by) - dist(b, by))[0]; if (q) talk(q, TALK.robbed, 1.8); for (const o of chefs) if (o.team === t) tell(o, { k: "bad", text: by.name + " خطف زبونكم!" }); }
  // stealing is a tug of war: press fast to drag the customer out of the chair, while whoever owns the chair may press to keep them
  function tug(m, c) {
    const from = c.st === "sit" ? c.team : c.by.team, need = c.st === "follow" ? PULL.walk : c.left < .42 ? PULL.bored : PULL.calm; if (!(c.pull > 0)) for (const o of chefs) if (o.team === from) tell(o, { k: "bad", text: m.name + " يشدّ زبونكم! الحقوه" });
    c.pull = (c.pull || 0) + 1 / need; c.pullAt = gt; c.yank = { m, t: gt }; A.tug(c.pull); if (Math.random() < .3) talk(c, TALK.tug, 1); if (c.pull < .999) return;
    const seat = c.st === "sit"; follow(c, m); if (seat) c.left = Math.max(c.left || 1, .75); c.guard = 5; m.robbed++; talk(m, TALK.rob); talk(c, TALK.robguest, 1.6); A.rob(); burst(c, .5, 14, ["#ffe066", TEAMS[m.team].color, "#fff"], 5); pop(c, 1.9, "انخطف!", "#ffe066", true); robbed(from, m);
  }
  // the one thing the button would do right now
  function target(m) {
    const t = m.team, l = [], add = (k, o, reach, less, label, act) => { const d = o.st ? toGuest(m, o) : dist(m, o); if (d < reach) l.push({ k, o, s: d - less, l: label, act }); }, dish = dishOf(m.tray), has = m.tray.length;
    for (const c of guests) {
      if (c.st === "eat" || c.st === "cross" || c.st === "leave" || c.st === "goseat" || c.y < .2 || c.y > ROWS - .2) continue; const mine = c.team === t, other = c.team === rival(t), takes = c.st === "follow" ? c.by.team !== t : true;
      if (dish && c.dish === dish && takes) add("serve", c, 2.05, 1.6, mine ? "قدّموا الأكل" : other ? "اخطفوه بالأكل!" : "قدّموا الأكل", () => serve(m, c));
      if (c.guard > 0 || c.panic > 1) continue;
      if (c.st === "walk") { if (tailOf(m).length < 2) add("call", c, 1.75, .45, "تعال عندنا!", () => { follow(c, m); talk(m, TALK.call); talk(c, TALK.come, 1.2); A.call(); }); }
      else if (mine && c.pull > 0) add("hold", c, 1.95, 1.5, "رجّعوه!", () => { c.pull -= .16; c.pullAt = gt; c.yank = { m, t: gt }; A.tug(0); if (Math.random() < .25) talk(m, TALK.hold, 1); if (c.pull <= 0) { c.pull = 0; c.guard = 3; m.saves++; pop(c, 1.6, "ما تنازلت!", "#69db7c", true); tell(m, { k: "serve", text: "رجّعتوا زبونكم!" }); } });
      else if ((c.st === "sit" && other || c.st === "follow" && c.by.team !== t) && tailOf(m).length < 2) add("rob", c, 1.9, .9 + (c.pull > 0 ? .6 : 0), "شدّوه لكم!", () => tug(m, c));
      else if (c.st === "sit" && mine && c.left < .75 && gt - c.jokeAt > 9) add("joke", c, 1.8, -.1, "قولوا له نكتة", () => { c.jokeAt = gt; c.left = Math.min(1, c.left + .3); m.jokes++; c.cheer = 1.2; talk(m, TALK.joke); c.laugh = .5; A.laugh(); pop(c, 1, "راق", "#69db7c"); });
    }
    for (const f of FURN) {
      for (const q of f.grills) { const raw = m.tray.findIndex(k => RAW[k]), g = q.g;
        if (!g && raw >= 0) add("grill", q, 1.6, .5, "حطّوه على النار", () => { q.g = { k: m.tray.splice(raw, 1)[0], t: 0, by: m }; setTray(m); A.sizzle(); });
        else if (g && g.t >= lv.burn) add("grill", q, 1.5, .4, "ارموا المحروق", () => { q.g = null; A.whiff(); burst(q, .4, 10, ["#26211f", "#868e96"], 3); });
        else if (g && g.t >= lv.cook && has < MAXTRAY && fits([...m.tray, g.k])) add("grill", q, 1.5, .5, "خذوا المشوي", () => { m.tray.push(g.k + "+"); q.g = null; setTray(m); A.take(); if (f !== FURN[t]) { talk(m, TALK.rob); m.robbed++; } });
      }
      for (const q of f.crates) add("crate", q, 1.4, .15, "خذوا " + ING[q.k], () => {
        if (has >= MAXTRAY || !fits([...m.tray, q.k])) { talk(m, TALK.nofit, 1.1); A.nope(); tell(m, { k: "nope", text: has ? "ما تركب مع اللي بالصينية! ارموها أو حطّوها على الطاولة" : "الصينية مليانة" }); return; } m.tray.push(q.k); m.cut = { k: q.k, t: gt }; setTray(m); A.take(q.k); });
      if (has) add("bin", f.bin, 1.4, 0, "ارموا اللي معكم", () => { m.tray = []; setTray(m); A.whiff(); burst(f.bin, .4, 8, ["#74d25f", "#c9752b", "#fff"], 3); });
      for (const q of f.slots) { if (has && !q.tray) add("table", q, 1.5, 0, "حطّوا الصينية", () => { q.tray = m.tray; m.tray = []; setTray(m); A.take(); }); else if (!has && q.tray) add("table", q, 1.5, .2, "خذوا الصينية", () => { m.tray = q.tray; q.tray = null; setTray(m); A.take(); if (f !== FURN[t]) { talk(m, TALK.rob); m.robbed++; } }); else if (has && q.tray && has + q.tray.length <= MAXTRAY && fits([...m.tray, ...q.tray])) add("table", q, 1.5, .2, "اجمعوهم", () => { m.tray.push(...q.tray); q.tray = null; setTray(m); A.take(); }); }
    }
    if (m.panCd <= 0) {
      for (const o of chefs) if (o.team !== t && o.spin <= 0 && o.shield <= 0) add("bonk", o, 1.4, .55, "طراخ بالمقلاة!", () => { m.panCd = 2.6; m.bonks++; A.bonk(); knock(o, m.name + " ضربكم بالمقلاة!", TALK.bonk); pop(o, 1.4, "طراااخ!", "#ffe066", true); say("bad", { chance: .3, every: 30 }); });
      if (cat && !cat.flee) add("bonk", cat, 1.7, .8, "اطردوا القط!", () => { m.panCd = 1; A.bonk(); hitCat(m); });
      for (const q of mice) add("bonk", q, 1.6, .8, "اضربوا الفار!", () => { m.panCd = .6; A.bonk(); q.gone = true; burst(q, .4, 10, ["#9aa0ad", "#fff"], 4); pop(q, .6, "طار!", "#fff"); });
    }
    return l.sort((a, b) => a.s - b.s)[0] || null;
  }
  function act(m) {
    if (!active(m)) return; const q = target(m);
    if (q) { m.pan = q.k === "bonk" ? 1 : 0; m.to = { x: q.o.x, y: q.o.y, t: gt, k: q.k }; q.act(); if (q.k !== "bonk") m.reach = .18; tell(m, { k: "did", c: q.k }); } else if (m.panCd <= 0) { m.pan = 1; m.panCd = .8; A.whiff(); if (Math.random() < .35) talk(m, TALK.whiff, 1); }
    refreshCan(m);
  }
  const itemOf = (m, q) => !q ? "" : q.k === "crate" ? q.o.k : q.k === "serve" ? q.o.dish : q.k === "grill" ? !q.o.g ? m.tray.find(k => RAW[k]) : q.o.g.t >= lv.burn ? "burnt" : q.o.g.k + "+" : "";      // the food the button is about, for its picture on the phone
  function refreshCan(m) { const q = active(m) ? target(m) : null, was = m.can; m.can = q; if ((was ? was.l : "") !== (q ? q.l : "")) tell(m, { k: "can", l: q ? q.l : "", c: q ? q.k : "", i: itemOf(m, q) }); }
  function openBox(m, want) {                              // whatever is inside happens at once, always against the neighbour
    const t = rival(m.team), theirs = seated(t), l = ["banana", "mouse"]; if (theirs.length) l.push("chili", "chili"); if (freeSeats(m.team).length && sides[m.team].score <= sides[t].score + 3) l.push("mega", "mega"); const k = want || pick(l);
    if (k === "chili" && theirs.length) { const c = pick(theirs); fx.toss(m, c); c.fire = true; scare(c, 2.6); talk(c, TALK.fire, 2.4); A.fire(); burst(c, .6, 22, ["#ff5238", "#ffe066", "#ff9d2e"], 6); pop(c, 1.6, "ولّعت!", "#ff8a5c", true); robbed(t, m); }
    else if (k === "banana") { for (const y of [2.3, 4.6, 7]) things.push({ kind: "banana", x: flip(t, DOOR + .5), y: y + rnd(-.4, .4), from: m, t: 0, drop: .8 }); A.whiff(); }
    else if (k === "mega") { const n = freeSeats(m.team); A.mega(); fx.wave(m); let i = 0; for (const c of guests.filter(q => q.st === "walk" && q.y > 0 && q.y < ROWS).sort((a, b) => dist(a, m) - dist(b, m))) { if (i >= n.length) break; c.panic = 0; c.fire = false; sitDown(c, m.team, n[i++]); talk(c, pick(["بلاش؟!", "جايييين!"]), 1.5); } }
    else { mice.push({ x: m.x, y: m.y, team: t, t: 0, life: 9, face: 1 }); A.squeak(); for (const o of chefs) if (o.team === t) tell(o, { k: "bad", text: "فيه فار بمطبخكم! اضربوه" }); }
    talk(m, TRICKS[k][0], 1.8); pop(m, 1.6, TRICKS[k][0], "#ffc23d", true); tell(m, { k: "box", text: TRICKS[k][0] + " " + TRICKS[k][1] }); say("turbo", { chance: .2, every: 70 });
  }
  function stepChef(m, dt) {
    for (const k of ["spin", "shield", "pan", "panCd", "sayT", "reach"]) m[k] = Math.max(0, (m[k] || 0) - dt * (k === "pan" ? 3.2 : 1));
    const ai = isAi(m); if (ai) botThink(m, dt); const [sx, sy] = m.spin > 0 ? [0, 0] : stick(m), v0 = SPEED * (ai ? BOT[K.opts.level].v : 1) * (sides[m.team].hot > 0 ? 1.24 : 1), k = Math.min(1, dt * (m.spin > 0 ? 3 : 16));
    m.vx += (sx * v0 - m.vx) * k; m.vy += (sy * v0 - m.vy) * k; m.x += m.vx * dt; m.y += m.vy * dt; for (const o of chefs) if (o !== m) { const d = dist(m, o) || .01; if (d < .92) { const q = (.92 - d) / 2 * Math.min(1, dt * 12); m.x += (m.x - o.x) / d * q; m.y += (m.y - o.y) / d * q; } } push(m);
    const p = Math.hypot(sx, sy), v = Math.hypot(m.vx, m.vy); if (p > .1) { if (Math.abs(sx) > .25) m.face = Math.sign(sx); m.up = sy < -.8; } else if (m.up && v < .3) m.up = false; m.run = v > .5 && p > .1 ? m.run + dt * v * 3 : 0;
    for (const o of things) if (!o.gone && dist(o, m) < .66) {
      if (o.kind === "box" && o.t > .6) { o.gone = true; A.box(); burst(o, .4, 14, ["#9775fa", "#ffc23d", "#fff"], 4); openBox(m); }
      else if (o.kind === "banana" && o.from.team !== m.team && knock(m, "دستوا على موزة!", TALK.slip)) { o.gone = true; m.slips++; A.slip(); }
    }
    if (!ai || m.think > .1) { const was = m.canAt || 0; if (gt - was > .05) { m.canAt = gt; refreshCan(m); } }
  }

  // ---------------------------------------------------------------- the uninvited: mouse, cat, inspector, scooters
  function stepMice(dt) {
    for (const q of mice) {
      q.t += dt; const kx = side(q.team, q.x), inK = kx < TABLE[0] - .1; let tx, ty;
      if (!inK) { const gap = GAPS.slice(0, 2).sort((a, b) => Math.abs(a - q.y) - Math.abs(b - q.y))[0]; ty = gap; tx = Math.abs(q.y - gap) > .3 && kx < DOOR + .4 ? q.x : flip(q.team, 4.1); if (kx >= DOOR + .4 && Math.abs(q.y - gap) > .3) tx = flip(q.team, DOOR + .3); }
      else { if (!q.to || q.t > q.re) { q.to = [flip(q.team, rnd(1.7, 4.2)), rnd(2.7, 7.3)]; q.re = q.t + rnd(.5, 1.1); } [tx, ty] = q.to; q.life -= dt; }
      const x0 = q.x, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy) || 1; q.x += dx / d * Math.min(d, 4.4 * dt); q.y += dy / d * Math.min(d, 4.4 * dt); if (inK) push(q, .28); if (Math.abs(q.x - x0) > .005) q.face = Math.sign(q.x - x0); if (q.life <= 0) q.gone = true;
      if (inK && (q.next = (q.next === undefined ? .6 : q.next) - dt) <= 0) { q.next = 2.1; const c = pick(seated(q.team)); if (c) { scare(c, 1.6); talk(c, TALK.mouse, 1.8); A.squeak(); pop(c, 1, "هرب!", "#ff8787"); } }
    }
    mice = mice.filter(q => !q.gone);
  }
  function hitCat(m) { const c = cat; c.flee = true; talk(c, "ميااااو!", 1.5); A.meow(); burst(c, .4, 14, ["#f08c1e", "#fff"], 5); if (c.loot) { const l = c.loot; c.loot = null; if (!m.tray.length) { m.tray = l; setTray(m); pop(m, 1.2, "رجّعته!", "#69db7c"); } } tell(m, { k: "serve", text: "طردتوا القط!" }); }
  function stepCat(dt) {
    const c = cat; if (!c) return; c.sayT = Math.max(0, (c.sayT || 0) - dt); c.t += dt; let tx = MID, ty = c.out, v = 2.7;
    if (c.flee || c.loot) { v = c.flee ? 5.8 : 3.3; if (side(c.x > MID ? 1 : 0, c.x) < DOOR - .3) { ty = GAPS.slice(0, 2).sort((a, b) => Math.abs(a - c.y) - Math.abs(b - c.y))[0]; tx = Math.abs(ty - c.y) > .3 ? c.x : MID; } }
    else {
      if (!c.prey || c.prey.gone() || c.t > c.re) { c.re = c.t + 2; const l = []; FURN.forEach((f, t) => { for (const q of f.slots) if (q.tray) l.push({ o: q, gone: () => !q.tray, take: () => { const x = q.tray; q.tray = null; return x; } }); for (const q of f.grills) if (q.g && q.g.t >= lv.cook && q.g.t < lv.burn) l.push({ o: q, gone: () => !q.g, take: () => { const x = [q.g.k + "+"]; q.g = null; return x; } }); }); for (const m of chefs) if (m.tray.length && m.shield <= 0) l.push({ o: m, gone: () => !m.tray.length, take: () => { const x = m.tray; m.tray = []; setTray(m); talk(m, "هييي! القط!"); tell(m, { k: "bad", text: "القط خطف أكلكم! الحقوه" }); return x; } }); c.prey = l.sort((a, b) => dist(a.o, c) - dist(b.o, c))[0] || null; }
      if (c.prey) { [tx, ty] = dist(c, c.prey.o) > 1.2 ? stepTo(c, c.prey.o.x, c.prey.o.y) : [c.prey.o.x, c.prey.o.y]; if (dist(c, c.prey.o) < 1.3) { c.loot = c.prey.take(); c.prey = null; talk(c, TALK.cat, 1.6); A.meow(); } } else { tx = MID; ty = ROWS / 2 + Math.sin(c.t) * 2.4; }
    }
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d > .05) { c.x += dx / d * Math.min(d, v * dt); c.y += dy / d * Math.min(d, v * dt); if (Math.abs(dx) > .2) c.face = Math.sign(dx); } if (!c.flee) { const y = c.y; push(c, .3); if (c.y0 === undefined) c.y0 = y; }
    if ((c.flee || c.loot) && Math.abs(c.y - c.out) < .6 && Math.abs(c.x - MID) < 3) cat = null; else if (c.t > 24) cat = null;
  }
  function stepInspector(dt) {
    const q = insp; if (!q) return; q.sayT = Math.max(0, q.sayT - dt); q.t += dt;
    if (q.hold > 0) {
      q.hold -= dt; q.run = 0; const t = q.todo[0], bad = mice.some(o => o.team === t && side(t, o.x) < KW) ? "فار بالمطبخ!" : FURN[t].grills.some(o => o.g && o.g.t >= lv.burn) ? "وش هالمحروق؟!" : "";
      if (bad) { q.hold = 0; q.todo.shift(); sides[t].shut = 8; talk(q, bad + " مقفّل!", 2.6); A.angry(); fx.shake(.3); pop({ x: flip(t, 3), y: 4.4 }, 1, "مقفّل!", "#ff8787", true); for (const c of seated(t)) { scare(c, .9); talk(c, pick(["يع!", "وين البلدية عنكم؟"])); } for (const m of chefs) if (m.team === t) tell(m, { k: "bad", text: "المفتش قفّل مطعمكم 8 ثواني!" }); }
      else if (q.hold <= 0) { q.todo.shift(); talk(q, "نظيف! كفو", 2); A.ding(); for (const c of seated(t)) { c.left = 1; c.cheer = 1; } pop({ x: flip(t, 6), y: 4.4 }, 1, "زباينكم راقوا", "#69db7c"); } return;
    }
    if (!q.todo.length) { if (moveTo(q, MID, q.y < ROWS / 2 ? -2 : ROWS + 2, 2.5, dt)) insp = null; return; } if (moveTo(q, flip(q.todo[0], DOOR + .35), GAPS[0], 2.2, dt)) { q.hold = 3.2; q.face = q.todo[0] ? 1 : -1; talk(q, "خلني أشوف المطبخ...", 2); }
  }
  function stepBikes(dt) {
    bikeIn -= dt; if (bikeIn <= 0 && K.opts.fun !== "none") { bikeIn = ev && ev.id === "bikes" ? rnd(.6, 1) : rnd(8, 13); const down = Math.random() < .5; bikes.push({ x: Math.random() < .5 ? MID - 1.35 : MID + 1.35, y: down ? -2.5 : ROWS + 2.5, dir: down ? 1 : -1, warn: 1, c: pick(["#ff5238", "#20c997", "#fab005", "#845ef7"]), t: 0 }); A.honk(); }
    for (const b of bikes) { b.t += dt; if (b.warn > 0) { b.warn -= dt; continue; } b.y += b.dir * 6.6 * dt; for (const m of chefs) if (Math.abs(m.x - b.x) < .66 && Math.abs(m.y - b.y) < .78 && knock(m, "صدمكم دباب التوصيل!", TALK.slip)) { A.hit(); m.vx = (m.x < MID ? -1 : 1) * 7.5; m.slips++; } }
    bikes = bikes.filter(b => b.y > -4 && b.y < ROWS + 4);
  }

  // ---------------------------------------------------------------- surprises
  function fireEvent(id) {
    const q = EVENTS[id]; ev = { id, t: 0, dur: q[2] }; A.event(); K.news(q[0], q[1], 4200, "#ffc23d"); for (const m of chefs) tell(m, { k: "event", text: q[0] + " " + q[1] });
    if (id === "rush") for (let i = 0; i < 7; i++) guest(pick(["man", "man", "kid"]), { x: rnd(...LANE), y: -1 - i * .7, dir: 1, v: rnd(1.1, 1.6), own: 0 });
    else if (id === "gold") { const c = guest("man", { gold: true, worth: 3, v: .55, own: 0, y: ROWS + 1, dir: -1, dish: pick(menu().slice(-2)) }); talk(c, "وين أطيب طباخ؟", 3); }
    else if (id === "cat") { const y = Math.random() < .5 ? -1 : ROWS + 1; cat = { x: MID, y, out: y, t: 0, re: 0, face: 1, loot: null, prey: null, flee: false, sayT: 0 }; talk(cat, TALK.cat[0], 2); A.meow(); }
    else if (id === "inspector") insp = { x: MID, y: -1.5, t: 0, hold: 0, todo: Math.random() < .5 ? [0, 1] : [1, 0], face: 1, run: 0, sayT: 0 };
    else if (id === "swap") { for (const c of guests) if (c.st === "sit" || c.st === "goseat") { c.team = rival(c.team); c.st = "goseat"; c.left = Math.max(c.left || 1, .5); c.hop = .8; if (Math.random() < .5) talk(c, pick(["وين رايحين؟", "مين حرّك الكرسي؟", "وووه!"])); } A.slip(); fx.shake(.4); }
    else if (id === "bikes") bikeIn = .2;
  }
  function stepEvents(dt) {
    if (ev) { ev.t += dt; if (ev.t >= ev.dur) ev = null; } nextEv -= dt; if (nextEv > 0 || K.opts.fun === "none" || left < 14 || insp || cat) return;
    nextEv = K.opts.fun === "many" ? rnd(19, 25) : rnd(36, 48); if (!evBag.length) evBag = Object.keys(EVENTS).sort(() => Math.random() - .5); const i = evBag.findIndex(k => k !== "swap" || seated(0).length !== seated(1).length); fireEvent(evBag.splice(Math.max(0, i), 1)[0]);
  }

  // ---------------------------------------------------------------- the computer's cooks
  const BOT = {                                            // v: speed, react: seconds before every press, rob: how often it goes after the neighbour's customers, hit: how often it swings the pan, rest: how long it enjoys itself after serving somebody, tug: seconds between pulls
    easy: { v: .66, react: 1.15, rob: .15, hit: .15, rest: 5.5, tug: .6 }, mid: { v: .82, react: .55, rob: .35, hit: .3, rest: 2, tug: .38 }, hard: { v: .97, react: .26, rob: .4, hit: .45, rest: 0, tug: .24 },
  };
  function walkField(m, x, y) {                            // the direction of the next step towards a place
    const d = Math.hypot(x - m.x, y - m.y); if (d < .7) return d < .1 ? [0, 0] : [(x - m.x) / d, (y - m.y) / d].map(v => v * Math.min(1, d * 3)); const [bx, by] = stepTo(m, x, y), ex = bx - m.x, ey = by - m.y, e = Math.hypot(ex, ey) || 1; return e < .04 ? [0, 0] : [ex / e, ey / e];
  }
  function plan(m) {                                       // what to do next: { x, y, k: the action wanted, o: with whom or what }
    const t = m.team, B = BOT[K.opts.level], F = FURN[t], mate = chefs.find(o => o !== m && o.team === t), mine = seated(t).filter(c => !mate || mate.order !== c || !isAi(mate)).sort((a, b) => a.left - b.left), theirs = seated(rival(t)), tail = tailOf(m), seats = freeSeats(t);
    const over = (o, k) => ({ x: o.x, y: 7.35, k, o }), by = o => ({ x: flip(t, 1.72), y: clamp(o.y, 2.05, 8.3), k: "crate", o });              // standing at the counter, standing at the crates
    const at = (o, dx, k, extra) => Object.assign({ x: o.x + dx, y: o.y, k, o }, extra), toward = t ? -1 : 1, near = (list, f = o => o) => [...list].sort((a, b) => dist(f(a), m) - dist(f(b), m))[0]; m.order = null;
    if (tail.length) return { x: flip(t, DOOR + .1), y: seats.length ? SEATS[seats[0]] : SEATS[1] + 1.2, k: "go" };
    const rat = mice.find(q => q.team === t && dist(q, m) < 5); if (rat && m.panCd <= 0) return at(rat, 0, "bonk"); if (cat && !cat.flee && dist(cat, m) < 3.5 && m.panCd <= 0) return at(cat, 0, "bonk");
    const thief = m.cross && chefs.find(o => o.team !== t && o.spin <= 0 && o.shield <= 0 && dist(o, m) < 4.5 && (side(t, o.x) < DOOR + .6 || tailOf(o).length)); if (thief && m.panCd <= 0) return at(thief, 0, "bonk");
    const box = things.find(o => o.kind === "box" && o.t > .6 && dist(o, m) < 4); if (box) return { x: box.x, y: box.y, k: "go" };
    const held = m.cross && seated(t).find(c => c.pull > .1 && dist(c, m) < 7); if (held) return { x: flip(t, side(t, m.x) > KW ? DOOR + .3 : 4.1), y: held.y, k: "hold", o: held };
    const d = dishOf(m.tray);
    if (d) {
      const c = mine.find(q => q.dish === d) || seated(t).find(q => q.dish === d); if (c) { m.order = c; return { x: flip(t, 4.05), y: c.y, k: "serve", o: c }; }
      const w = (m.sneaky ? theirs : []).concat(guests.filter(q => q.st === "walk" && q.y > .8 && q.y < ROWS - .6)).find(q => q.dish === d); if (w) return at(w, t ? .9 : -.9, "serve");
      const s = F.slots.find(q => !q.tray); if (s) return over(s, "table"); return over(F.bin, "bin");
    }
    if (!m.tray.length) {
      const s = F.slots.find(q => q.tray && mine.some(c => c.dish === dishOf(q.tray))); if (s) return over(s, "table");
      if (m.sneaky && seats.length) { const c = theirs.filter(q => q.guard <= 0).sort((a, b) => a.left - b.left)[0] || guests.find(q => q.st === "follow" && q.by.team !== t && q.guard <= 0); if (c) return at(c, t ? -1.1 : 1.1, "rob"); }
      const cooking = F.grills.some(q => q.g && q.g.by === m); if (seats.length && (mine.length < 2 || m.eager) && !cooking) { const w = near(guests.filter(c => c.st === "walk" && c.panic <= 0 && c.y > .8 && c.y < ROWS - .6 || c.st === "walk" && !c.panic && c.y > .8 && c.y < ROWS - .6)); if (w) return at(w, t ? 1 : -1, "call"); }
    }
    const bad = F.grills.find(q => q.g && q.g.t >= lv.burn); if (bad) return { x: bad.x, y: 2.65, k: "grill", o: bad };
    const c = mine.find(q => !m.tray.length || m.tray.every(k => DISH[q.dish].need.includes(done(k)))) || (m.tray.length ? null : mine[0]);
    if (!c) { if (m.tray.length && mine.length) { const s = F.slots.find(q => !q.tray); return s ? over(s, "table") : over(F.bin, "bin"); } const b = things.find(o => o.kind === "box" ); return b ? { x: b.x, y: b.y, k: "go" } : { x: flip(t, 3), y: 4 + m.n * 1.5, k: "go" }; }
    m.order = c; const need = DISH[c.dish].need, raw = m.tray.find(k => RAW[k]), miss = need.filter(k => !m.tray.includes(k) && !m.tray.some(q => done(q) === k)), hot = miss.find(k => k.endsWith("+"));
    if (raw) { const q = near(F.grills.filter(g => !g.g)); return q ? { x: q.x, y: 2.65, k: "grill", o: q } : { x: flip(t, 2.9), y: 3, k: "go" }; }
    if (hot) { const q = F.grills.find(g => g.g && g.g.k + "+" === hot); if (!q) { const r = F.crates.find(g => done(g.k) === hot); return by(r); } if (q.g.t >= lv.cook - .6) return { x: q.x, y: 2.65, k: "grill", o: q }; }
    const cold = miss.find(k => !k.endsWith("+")); if (cold) return by(F.crates.find(g => g.k === cold)); const q = F.grills.find(g => g.g && g.g.k + "+" === hot); return q ? { x: q.x, y: 2.65, k: "wait", o: q } : { x: flip(t, 3), y: 4 + m.n * 1.5, k: "go" };
  }
  function botThink(m, dt) {
    const B = BOT[K.opts.level]; m.think -= dt; m.mind = (m.mind || 0) - dt; if (m.mind <= 0) { m.mind = rnd(4, 8); m.sneaky = Math.random() < B.rob; m.eager = Math.random() < .5; m.cross = Math.random() < B.hit; }
    if (m.rest === 1) { m.rest = 0; if (Math.random() < .7) m.idle = B.rest * rnd(.5, 1.2); } if (m.idle > 0) { m.idle -= dt; m.steer = [0, 0]; m.goal = null; return; }
    if (m.think <= 0 || !m.goal) { m.goal = plan(m); m.think = .15; } const q = m.goal; m.steer = walkField(m, q.x, q.y);
    if (bikes.some(b => Math.abs(b.y - m.y) < 4.5 && (b.warn > 0 || (m.y - b.y) * b.dir > -.8) && Math.abs(b.x - m.x) < 1.5 && Math.abs(b.x - m.x) > .85 && (b.x - m.x) * m.steer[0] > 0) && K.opts.level !== "easy") m.steer = [0, 0];
    if (m.x === m.lx && m.y === m.ly && Math.hypot(...m.steer) > .5) { m.stuck = (m.stuck || 0) + dt; if (m.stuck > .6) { m.steer = [rnd(-1, 1), rnd(-1, 1)]; if (m.stuck > 1) m.stuck = 0; } } else m.stuck = 0; m.lx = m.x; m.ly = m.y;
    if (!active(m)) { m.aiCd = B.react; return; } m.aiCd -= dt; if (m.aiCd > 0) return; const c = target(m); if (!c) return;
    if ((c.k === "rob" || c.k === "hold") && c.k === q.k) { act(m); m.aiCd = B.tug * rnd(.8, 1.3); return; }
    if (c.k === "bonk" && !(c.o.p === undefined)) { if (q.k !== "bonk") { m.aiCd = .5; if (Math.random() < B.hit * .6) act(m); return; } }
    if (c.k === q.k && (c.o === q.o || c.k === "crate" && c.o.k === q.o.k) || c.k === "serve" || (c.k === "bonk" && q.k === "bonk")) { act(m); m.aiCd = B.react * rnd(.7, 1.3); m.think = 0; } else if (c.k === "joke" && q.k === "wait" && Math.random() < .3) { act(m); m.aiCd = 1; } else if (q.k === "call" && c.k === "call") { act(m); m.aiCd = B.react; m.think = 0; }
  }

  // ---------------------------------------------------------------- the match
  const shuffled = l => l.sort(() => Math.random() - .5);
  function empty() { for (const f of FURN) { for (const q of f.grills) q.g = null; for (const q of f.slots) q.tray = null; } sides = [0, 1].map(() => ({ score: 0, lost: 0, shut: 0, heat: 0, hot: 0 })); chefs = []; guests = []; things = []; bikes = []; mice = []; cat = insp = ev = null; last = false; quit = -1; }
  // while nobody plays yet, people only walk by
  function idle() { empty(); over = true; left = total = 1; spawnIn = 1; for (let i = 0; i < 4; i++) guest("man", { y: 1 + i * 2, own: 0, t: 1 }); }
  function stroll(dt) { spawnIn -= dt; if (spawnIn <= 0 && guests.length < 5) { spawnIn = rnd(1.5, 3); guest(pick(["man", "man", "kid", "granny"]), { own: 0 }); } for (const c of guests) stepGuest(c, dt); guests = guests.filter(c => !c.gone); }
  function start(team) {
    empty(); over = false; lv = LEVELS[K.opts.level]; for (let t = 0; t < 2; t++) team.filter(p => p.team === t).forEach((p, i) => { p.in = { x: 0, y: 0 }; p.m = newChef(p, t, i); p.m.x = flip(t, 2.9); p.m.y = 3.6 + i * 2.6; chefs.push(p.m); });
    evBag = ["rush", ...shuffled(Object.keys(EVENTS).filter(k => k !== "rush"))]; total = left = K.opts.time * 60; gt = 0; spawnIn = 2; boxIn = 9; bikeIn = 12; nextEv = 24; specialIn = 34; lastSec = -1;
    for (let i = 0; i < 4; i++) guest("man", { y: 1.4 + i * 2.1, own: 0, t: 1 }); for (let t = 0; t < 2; t++) { const c = guest("man", { own: 0 }), s = FURN[t].seats[1]; c.x = s.x; c.y = s.y; sitDown(c, t, 1); c.dish = t ? guests[guests.length - 2].dish : c.dish; }
  }
  function step(dt) {
    if (K.phase !== "play") { gt += dt; for (const c of guests) if (c.st !== "sit") stepGuest(c, dt); guests = guests.filter(c => !c.gone); return; }      // the countdown: the street is already alive
    if (over) return; gt += dt; if (!sides.extra || left > 0) left -= dt; const s = Math.ceil(left); if (s !== lastSec) { lastSec = s; if (s <= 10 && s > 0 && !sides.extra) { A.tick(); if (s === 10) say("ten", { must: true }); } }
    if (!last && left < 30 && total > 60) { last = true; K.news("آخر نص دقيقة!", "الشارع مولّع، الحقوا", 3200, "#ff9a6c"); A.event(); for (let i = 0; i < 4; i++) guest(); }
    spawnIn -= dt; if (spawnIn <= 0 && guests.filter(c => c.st === "walk").length < 6) { spawnIn = lv.every * (last ? .55 : 1.15 - .35 * (1 - left / total)) * (chefs.length > 2 ? .72 : 1) * rnd(.8, 1.2); guest(); } specials(dt);
    boxIn -= dt; if (boxIn <= 0) { boxIn = rnd(9, 13); if (things.filter(o => o.kind === "box").length < 2) things.push({ kind: "box", x: rnd(...LANE), y: rnd(1.8, ROWS - 1.4), t: 0, drop: 1 }); }
    for (const o of things) { o.t += dt; if (o.drop > 0) o.drop = Math.max(0, o.drop - dt * 1.8); if (o.kind === "banana" && o.t > 30) o.gone = true; } things = things.filter(o => !o.gone);
    FURN.forEach((f, t) => {
      const S = sides[t]; if (S.hot > 0) { S.hot = Math.max(0, S.hot - dt); S.heat = S.hot / HOT; } S.shut = Math.max(0, S.shut - dt);
      for (const q of f.grills) if (q.g) { const a = q.g.t, b = q.g.t += dt * (S.hot > 0 ? a < lv.cook ? 2 : 0 : 1); if (a < lv.cook && b >= lv.cook) { A.ding(); pop(q, 1.3, "استوى!", "#69db7c"); } else if (a < lv.burn && b >= lv.burn) { A.burnt(); pop(q, 1.3, "احترق!", "#ff8787"); if (q.g.by) { q.g.by.burnt++; tell(q.g.by, { k: "bad", text: "الأكل احترق!" }); } } }
    });
    for (const m of chefs) stepChef(m, dt); for (const c of guests) stepGuest(c, dt); guests = guests.filter(c => !c.gone);
    for (const c of guests) if (c.kind === "granny" && c.st === "sit") for (const m of chefs) if (m.team !== c.team && dist(m, c) < .85 && Math.random() < dt * 1.2 && knock(m, "الجدة ضربتكم بالشنطة!", TALK.bonk)) { talk(c, TALK.granny); c.hit = gt; A.bonk(); }
    stepMice(dt); stepCat(dt); stepInspector(dt); stepBikes(dt); stepEvents(dt); for (const m of chefs) coach(m);
    if (left <= 0) {                                     // level at the end: one golden customer decides
      if (sides[0].score !== sides[1].score) finish(); else if (!sides.extra) { sides.extra = true; left = 40; lastSec = -1; ev = null; K.news("تعادل! زبون الحسم", "أول مطعم يخدم أي زبون يفوز", 5000, "#ffe066"); A.event(); for (let i = 0; i < 4; i++) guest("man", { y: 1.4 + i * 2, own: 0 }); } else finish();
    } else if (sides.extra && sides[0].score !== sides[1].score) finish();
  }
  function titles() {                                      // everybody gets a name they deserve, nobody the same one
    const out = new Map(), T = [["حرامي الزباين", m => m.robbed * 2.2], ["ملك المقلاة", m => m.bonks * 1.5], ["سفير الشارع", m => m.brought * .8], ["أبو الكرم", m => m.served], ["وزارة النكت", m => m.jokes * 1.4], ["محترف الحرايق", m => m.burnt * 2], ["صديق الموز", m => m.slips * 1.6], ["حارس الكراسي", m => m.saves * 2], ["كيس الملاكمة", m => m.hits * 1.1]];
    const l = []; for (const m of chefs) for (const [n, f] of T) l.push([f(m), m, n]); l.sort((a, b) => b[0] - a[0]); const used = new Set(); for (const [v, m, n] of l) if (v > 0 && !out.has(m) && !used.has(n)) { out.set(m, n); used.add(n); } for (const m of chefs) if (!out.has(m)) out.set(m, "ضيف شرف"); return out;
  }
  function finish() { if (over) return; over = true; ev = null; const [a, b] = sides.map(s => s.score); fx.over({ tie: quit < 0 && a === b, w: quit >= 0 ? 1 - quit : a > b ? 0 : 1, names: titles() }); }

  // ---------------------------------------------------------------- the first customers of somebody new: what to do next, for the arrow on the TV and in words for the phone
  const isNew = m => !isAi(m) && m.served < 2 && m.spin <= 0 && K.opts.level !== "hard";
  function coach(m) { if (!isNew(m)) { m.tip = null; return; } if (m.tipAt > gt) return; m.tipAt = gt + .35; const q = plan(m); m.tip = { x: q.o ? q.o.x : q.x, y: q.o ? q.o.y : q.y, k: q.k, o: q.o }; }
  function tipFor(m) {
    const q = m.tip; if (!q) return ""; const o = q.o;
    return q.k === "call" ? "اطلعوا للشارع ونادوا زبون" : q.k === "crate" ? "خذوا " + ING[o.k] + " من الصندوق" : q.k === "grill" ? o.g ? o.g.t >= lv.burn ? "احترق! ارموه من الشواية" : "خذوا المشوي من الشواية" : "حطّوا اللي معكم على الشواية" : q.k === "wait" ? "انتظروا عند الشواية لين يستوي" : q.k === "serve" ? "جاهز! قدّموه للزبون"
      : q.k === "table" ? "حطّوا الصينية على الطاولة" : q.k === "bin" ? "ارموه بالزبالة وابدأوا من جديد" : q.k === "rob" ? "شدّوا زبون الجار: اضغطوا بسرعة" : q.k === "hold" ? "الجار يسحب زبونكم! اضغطوا بسرعة" : tailOf(m).length ? "ارجعوا لمطعمكم والزبون وراكم" : "";
  }
  // the crates and the grill that somebody needs for the most urgent order
  function wanted(m) {
    const o = seated(m.team).filter(c => !m.tray.length || m.tray.every(k => DISH[c.dish].need.includes(done(k)))).sort((a, b) => a.left - b.left)[0]; if (!o || dishOf(m.tray)) return [];
    const l = []; for (const k of DISH[o.dish].need) { const raw = k.replace("+", ""), cooked = k !== raw; if (m.tray.includes(k)) continue; if (!cooked) { l.push(raw); continue; } if (m.tray.includes(raw)) { l.push("grill"); continue; } if (!FURN[m.team].grills.some(q => q.g && q.g.k === raw)) l.push(raw); } return l;
  }
  const leave2 = p => { const m = p.m; p.m = null; if (!m || over) return; chefs = chefs.filter(o => o !== m); for (const c of guests) if (c.by === m) leaveTail(c); if (!chefs.some(o => o.team === m.team)) { quit = m.team; finish(); } };      // somebody is taken out of the running game
  return {
    start, step, idle, stroll, act, wanted, tipFor, itemOf, isAi, target, path: walkField, openBox, fireEvent, guest, plan, finish, tailOf, seated, left: leave2,
    get chefs() { return chefs; }, get guests() { return guests; }, get things() { return things; }, get bikes() { return bikes; }, get mice() { return mice; }, get cat() { return cat; }, get insp() { return insp; }, get sides() { return sides; }, get ev() { return ev; }, get lv() { return lv; }, get gt() { return gt; }, get left2() { return left; }, set left2(v) { left = v; }, get over() { return over; },
  };
}
