// The rules of cook.html: two restaurants facing each other, the customers between them, and every way of taking them from next door.
// Pictures are in cookdraw.js, what is put on the screen in cookview.js, the computer's chefs in cookbot.js, players and menus in kit.js.
"use strict";
// ------------------------------------------------------------------ settings
const LEVELS = { easy: { wait: 48, every: 3.4, cook: 3.2, burn: 10 }, mid: { wait: 36, every: 2.9, cook: 3.6, burn: 8 }, hard: { wait: 27, every: 2.5, cook: 4, burn: 6.5 } };   // wait: how long a customer stays seated
const HOT = 10, SPEED = 4.1, BODY = .36, SEATS = [2.1, 4.6, 7.1], MAXTRAY = 3;
// where things are, counted from the left edge of the left restaurant (flip() gives the same place next door)
const MID = COLS / 2, SEATX = 6.98, TABLE = [4.55, 6.5], DOOR = 7.55, GAPS = [3.35, 5.85, 8.35], LANE = [MID - 1.1, MID + 1.1];
const TRICKS = {                                         // what comes out of a box; it goes off by itself the moment it is picked up
  banana: ["موز!", "فرشت موز عند باب الجار"], chili: ["شطة!", "زبون الجار ولّع نار"], mega: ["كل شي ببلاش!", "الشارع كله جاي لكم"], mouse: ["فار!", "راح مطبخ الجار يهرّب زباينه"],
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
const EVENTS = {                                         // name, what to do, how long
  rush: ["طلعوا من المباراة!", "الشارع انترس جوعانين", 9], gold: ["شيخ الزباين وصل!", "عن ثلاثة زباين، لا يفوتكم", 22], cat: ["القط الحرامي!", "يخطف الأكل. اضربوه بالمقلاة", 16],
  inspector: ["مفتش البلدية!", "أي فار أو أكل محروق = مطعم مقفّل", 20], swap: ["انقلبت الطاولة!", "كل زباين المطعمين تبادلوا", 4], bikes: ["سباق الدبابات!", "انتبهوا وأنتم تقطعون الشارع", 11],
};
const KINDS = ["man", "man", "man", "man", "granny", "kid", "critic", "star"];
let WD = THEMES[0], themeNo = Math.floor(Math.random() * THEMES.length), chefs = [], guests = [], things = [], bikes = [], puffs = [], pops = [], mice = [], cat = null, insp = null, sides = null, ev = null, evBag = [], lv = LEVELS.easy;
let champs = -1, endT = 0;                              // the team that won, and for how long the closing scene has been going on
let gt = 0, left = 0, total = 1, over = true, intro = 0, spawnIn = 0, boxIn = 0, bikeIn = 0, nextEv = 0, lastSec = -1, shakeT = 0, last = false, gid = 0, served = 0, specialIn = 0;

// ------------------------------------------------------------------ the kitchens: the right one is the left one in a mirror
const flip = (t, x) => t ? COLS - x : x, rival = t => 1 - t;
const side = (t, x) => t ? COLS - x : x;                // a place in the street as this restaurant counts it
const FURN = [0, 1].map(t => ({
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

// ------------------------------------------------------------------ players and teams
const K = makeKit({
  game: "cook", from: "chef", max: 4, colors: ["#ff5238", "#2b9bff", "#ff9d2e", "#1fc7b6"], store: "cookOpts", home: window.NET_ROLE ? "home.html" : "home.html?v=1798345050",
  phoneUrl: info => (info.url.replace("phone.html", "chef.html") + "&v=1798345050"),
  defaults: { time: 3, level: "easy", fun: "many" },
  opts: [
    { k: "level", label: "الصعوبة", items: [["easy", "على مهلكم"], ["mid", "حامية"], ["hard", "نار"]] },
    { k: "time", label: "الوقت", items: [[2, "دقيقتين"], [3, "3 دقايق"], [5, "5 دقايق"]] },
    { k: "fun", label: "المفاجآت", items: [["many", "كثيرة"], ["few", "قليلة"], ["none", "بدون"]] },
  ],
  make(p) { p.in = { x: 0, y: 0 }; p.m = null; p.team = members(0).length <= members(1).length ? 0 : 1; recolor(p); },
  extra: p => p.m && K.phase !== "setup" ? { team: p.team, score: sides[p.team].score, them: sides[rival(p.team)].score, tray: p.m.tray.join(), can: p.m.can ? p.m.can.l : "", ck: p.m.can ? p.m.can.k : "", ci: itemOf(p.m, p.m.can), tip: tipFor(p.m), ord: seated(p.team).sort((a, b) => a.seat - b.seat).map(c => [c.dish, Math.round(c.left * 100)]), hot: sides[p.team].hot > 0 } : { team: p.team, n: [members(0).length, members(1).length] },
  message(p, m) {
    if (m.t === "move") p.in = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1) };
    else if (m.t === "act") act(p.m); else if (m.t === "team") joinTeam(p, m.n ? 1 : 0);
  },
  start: () => startGame(), menu: () => { over = true; chefs = []; guests = []; for (const p of K.players.values()) p.m = null; },
  overlay: w => { $("topBar").style.display = w === null || w === "pause" ? "block" : "none"; },
  key(code, on) { if (!on) return; const of = n => [...K.players.values()].find(q => q.kb === n), a = code === "Enter" || code === "Space" ? of(1) : code === "KeyF" ? of(2) : null; if (a) act(a.m); },
});
function members(t, but) { return K.ordered().filter(p => p !== but && p.team === t); }
function recolor(p) { const used = members(p.team, p).map(q => q.n); p.n = used.includes(0) ? 1 : 0; p.color = TEAMS[p.team].cols[p.n]; p.wish = false; }
function joinTeam(p, t) {                                // everybody picks a restaurant; when both are full, two who want to change swap places
  if (K.phase !== "setup" && K.phase !== "over") return; if (p.team === t) { p.wish = false; return; } const there = members(t);
  if (there.length < 2) { p.team = t; recolor(p); } else { const q = there.find(o => o.wish); if (q) { const a = p.team; p.team = t; q.team = a; p.n = q.n = 9; recolor(p); recolor(q); } else { p.wish = true; K.tell(p, { t: "ev", k: "wish", text: "الفريق كامل. لو واحد منهم غيّر فريقه تتبادلون" }); } }
  K.refresh(); if (window.paintTeams) paintTeams();
}

// ------------------------------------------------------------------ sound
const sfx = {
  tick: () => tone(440, 440, .22, "square", .08), go: () => jingle([523, 784, 1047], .08, "square", .08, .16), take: () => tone(520, 780, .07, "triangle", .13), sizzle: () => noise(.6, 6000, 2500, .14, "highpass"), ding: () => jingle([1568, 2093], .08, "sine", .13, .25), nope: () => tone(200, 140, .16, "square", .07),
  call: () => { tone(500, 900, .14, "triangle", .13); tone(900, 700, .16, "triangle", .1, .14); }, yes: () => tone(700, 1100, .1, "sine", .1), serve: () => jingle([659, 880, 1319], .06, "triangle", .14, .14), cash: () => { noise(.06, 7000, 5000, .2, "highpass"); jingle([1319, 1760], .07, "square", .06, .14); },
  tug: q => { tone(260 + q * 320, 330 + q * 420, .07, "sawtooth", .07); noise(.05, 900, 500, .14); },
  rob: () => jingle([330, 415, 523, 659, 880], .05, "sawtooth", .07, .1), bonk: () => { noise(.07, 2500, 900, .45); tone(900, 500, .3, "triangle", .2); tone(1370, 1300, .35, "sine", .1); }, slip: () => tone(1200, 200, .5, "sine", .16), whiff: () => noise(.16, 600, 2600, .2, "bandpass"), angry: () => tone(260, 120, .4, "sawtooth", .08),
  box: () => jingle([784, 988, 1319, 1568], .06, "triangle", .1, .12), fire: () => noise(.8, 1200, 300, .3), mega: () => { for (let i = 0; i < 4; i++) tone(420 + (i % 2) * 160, 400 + (i % 2) * 160, .12, "sawtooth", .08, i * .13); }, squeak: () => { for (let i = 0; i < 4; i++) tone(2200, 2900, .05, "sine", .08, i * .1); }, meow: () => { tone(600, 950, .18, "sawtooth", .07); tone(950, 500, .35, "sawtooth", .07, .18); },
  event: () => jingle([523, 523, 784, 1047], .09, "square", .07, .12), honk: () => { tone(390, 390, .12, "square", .06); tone(390, 390, .18, "square", .06, .17); }, burnt: () => { noise(.4, 900, 200, .25); for (let i = 0; i < 3; i++) tone(1800, 1800, .08, "square", .05, i * .16); }, laugh: () => { for (let i = 0; i < 5; i++) tone(520 - i * 30, 400 - i * 30, .08, "triangle", .09, i * .1); },
  win: () => jingle([523, 659, 784, 1047, 784, 1047, 1319], .12), hit: () => { noise(.12, 1800, 300, .4); tone(160, 60, .25, "sine", .3); },
};

// ------------------------------------------------------------------ helpers
const tell = (m, o) => { if (m.p && !m.ai) { o.t = "ev"; K.tell(m.p, o); } };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toGuest = (m, c) => c.st === "sit" ? Math.min(dist(m, c), dist(m, { x: flip(c.team, 5.35), y: c.y })) : dist(m, c);      // somebody at a table is reached over the table too
const say = (e, list, secs = 1.6) => { e.say = Array.isArray(list) ? pick(list) : list; e.sayT = secs; };
const pop = (x, y, text, color, big) => pops.push({ x, y, text, color, t: 0, big });
function burst(x, y, n, cols, v = 4) { for (let i = 0; i < n && puffs.length < 400; i++) { const a = rnd(0, TAU), s = rnd(.3, 1) * v; puffs.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(.06, .17), c: pick(cols), t: 0, life: rnd(.4, .9) }); } }
const done = k => RAW[k] ? k + "+" : k;                  // what it will be once grilled
const fits = list => { const l = list.map(done); if (new Set(l).size !== l.length) return false; return Object.values(DISH).some(d => l.every(k => d.need.includes(k))); };
const seated = t => guests.filter(c => c.team === t && c.st === "sit"), seatOf = c => FURN[c.team].seats[c.seat];
const freeSeats = t => sides[t].shut > 0 ? [] : SEATS.map((_, i) => i).filter(i => !guests.some(c => c.team === t && c.seat === i && (c.st === "sit" || c.st === "goseat" || (c.st === "eat" && c.seat >= 0))));
const tailOf = m => guests.filter(c => c.st === "follow" && c.by === m);
const menu = () => { const q = 1 - left / total; return Object.keys(DISH).slice(0, q < .2 ? 3 : q < .42 ? 4 : q < .66 ? 5 : 6); };

// ------------------------------------------------------------------ the customers
const HAIRS = ["#2b1a12", "#5b3421", "#141a2e", "#8a5a2b", "#3a2213"], SHIRTS = ["#845ef7", "#20c997", "#f06595", "#fab005", "#fd7e14", "#4c6ef5", "#82c91e", "#e64980", "#15aabf"];
function guest(kind = pick(KINDS), o) {
  const down = Math.random() < .5, c = Object.assign({ id: ++gid, kind, skin: pick(Cook.SKIN), shirt: pick(SHIRTS), hair: pick(HAIRS), look: Math.floor(Math.random() * 5), face: 1, run: 0, mood: 1, dish: pick(menu()), st: "walk", x: rnd(...LANE), y: down ? -1 : ROWS + 1, dir: down ? 1 : -1, v: rnd(1, 1.5), team: -1, seat: -1, by: null, guard: 0, jokeAt: -9, worth: kind === "critic" || kind === "star" ? 2 : 1, sway: rnd(0, 6), t: 0, sayT: 0, own: Math.random() < .2 ? rnd(2, 6) : 0 }, o);
  if (kind === "kid") { c.v *= 1.4; c.dish = pick(["burger", "shawarma"]); } if (kind === "granny") c.v *= .75; c.lane = c.x; guests.push(c); return c;
}
function leave(c, why) { c.st = "leave"; c.why = why; c.seat = -1; c.by = null; c.team = -1; c.dir = c.y > ROWS / 2 ? 1 : -1; c.fire = false; }
function sitDown(c, t, i) { c.st = "goseat"; c.team = t; c.seat = i; c.by = null; }
function follow(c, m) { c.st = "follow"; c.by = m; c.team = -1; c.seat = -1; c.guard = 1.4; c.wait = 0; c.pull = 0; c.panic = false; }
const waitOf = c => lv.wait * (c.kind === "kid" ? .7 : c.kind === "granny" ? 1.25 : c.kind === "critic" ? .8 : 1) * (last ? .8 : 1);
function moveTo(c, x, y, v, dt) { const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > .05) c.face = Math.sign(dx); if (d < v * dt + .02) { c.x = x; c.y = y; c.run = 0; return true; } c.x += dx / d * v * dt; c.y += dy / d * v * dt; c.run += dt * v * 3.4; return false; }
function toStreet(c, x, y, v, dt) { const mx = c.x < SEATX - .15 ? DOOR - .2 : c.x > COLS - SEATX + .15 ? COLS - DOOR + .2 : 0; return mx ? (moveTo(c, mx, c.y, v, dt), false) : moveTo(c, x, y, v, dt); }       // out of the restaurant first, then on
function stepGuest(c, dt) {
  c.t += dt; c.sayT = Math.max(0, c.sayT - dt); c.guard = Math.max(0, c.guard - dt); if (c.pull > 0 && gt - c.pullAt > .7) c.pull = Math.max(0, c.pull - dt * .5); if (c.st !== "sit" && c.st !== "follow") c.pull = 0; c.cheer = Math.max(0, (c.cheer || 0) - dt); c.hop = Math.max(0, (c.hop || 0) - dt);
  if (c.st === "walk") {
    if (c.panic > 0) { c.panic -= dt; moveTo(c, MID + Math.sin(c.t * 5 + c.sway) * 1.2, clamp(c.y + c.dir, 1.6, ROWS - 1.4), 2.8, dt); if (c.panic <= 0) { c.panic = 0; c.fire = false; c.lane = c.x; } return; }
    moveTo(c, c.lane + Math.sin(c.t * .8 + c.sway) * .35, c.y + c.dir, c.v * .82 * (last ? 1.15 : 1), dt); c.face = Math.sin(c.t * .7 + c.sway) > 0 ? 1 : -1;
    if (c.own && c.t > c.own && c.y > 1 && c.y < ROWS - 1) { c.own = 0; const t = seated(0).length === seated(1).length ? (Math.random() < .5 ? 0 : 1) : seated(0).length < seated(1).length ? 0 : 1, s = freeSeats(t); if (s.length) { sitDown(c, t, pick(s)); say(c, TALK.come); } }
    if (c.y < -1.5 || c.y > ROWS + 1.5) c.gone = true;
  } else if (c.st === "follow") {
    const m = c.by, home = TEAMS[m.team], near = side(m.team, c.x) < SEATX + 1.9; if (m.spin > 0) { leaveTail(c); return; }
    const d = dist(c, m), k = tailOf(m).indexOf(c); if (d > 1 + k * .8) moveTo(c, m.x, m.y, SPEED * (d > 2.5 ? 1.15 : .97), dt); else c.run = 0; c.x = clamp(c.x, DOOR - .2, COLS - DOOR + .2);
    if (near) { const s = freeSeats(m.team); if (s.length) { const i = s.sort((a, b) => Math.abs(SEATS[a] - c.y) - Math.abs(SEATS[b] - c.y))[0]; sitDown(c, m.team, i); m.brought++; sfx.yes(); } else { c.wait += dt; if (c.wait > .3 && c.wait - dt <= .3) say(c, TALK.full); if (c.wait > 5) { leaveTail(c); } } }
    void home;
  } else if (c.st === "goseat") {
    const s = seatOf(c); if (toStreet(c, s.x, s.y, 3.7, dt)) { c.st = "sit"; c.left = c.left || 1; c.mood = c.left; c.face = c.team ? 1 : -1; c.nag = rnd(6, 12); }
  } else if (c.st === "sit") {
    c.left -= dt / waitOf(c); c.mood = c.left; c.run = 0; c.nag -= dt; if (c.nag <= 0) { c.nag = rnd(8, 14); if (c.left < .6) say(c, TALK.slow); }
    if (c.left <= 0) {                                   // tired of waiting: next door, if there is room
      const t = rival(c.team), s = freeSeats(t), own = c.team; sides[own].lost++; burst(c.x, c.y - .5, 8, ["#ff8787", "#fff"], 3); sfx.angry();
      if (s.length && Math.random() < .7) { say(c, TALK.angry[0], 2); pop(c.x, c.y - 1, "طفش!", "#ff8787"); sitDown(c, t, pick(s)); c.left = .55; } else { say(c, TALK.angry.slice(1), 2); leave(c, "angry"); }
      for (const m of chefs) if (m.team === own) tell(m, { k: "bad", text: "زبون طفش وراح!" });
    }
  } else if (c.st === "cross") { if (toStreet(c, flip(c.team, DOOR + .35), clamp(c.y0, 1.5, ROWS - 1), 5, dt)) { c.st = "eat"; c.eatT = 1.9; } }
  else if (c.st === "eat") { c.run = 0; c.eat = true; c.eatT -= dt; if (Math.random() < dt * 9) puffs.push({ x: c.x + rnd(-.3, .3), y: c.y - .3, vx: rnd(-1, 1), vy: -rnd(.5, 2), r: .06, c: pick(["#ffcf5c", "#c9752b", "#74d25f"]), t: 0, life: .5 }); if (c.eatT <= 0) { c.eat = false; c.cheer = 1.2; say(c, TALK.bye); leave(c, "happy"); } }
  else if (c.st === "leave") { c.eat = false; if (toStreet(c, clamp(c.x, DOOR, COLS - DOOR), c.dir > 0 ? ROWS + 2 : -2, c.why === "angry" ? 2.5 : 1.8, dt)) c.gone = true; c.mood = c.why === "angry" ? .1 : 1; }
}
function leaveTail(c) { c.st = "walk"; c.by = null; c.lane = clamp(c.x, LANE[0] - .3, LANE[1] + .3); c.dir = Math.random() < .5 ? 1 : -1; c.guard = .4; }
function scare(c, secs) { c.st = "walk"; c.seat = -1; c.team = -1; c.by = null; c.panic = secs; c.dir = Math.random() < .5 ? 1 : -1; c.lane = MID; c.left = Math.max(.5, c.left || 1); }
function specials(dt) {                                  // once in a while somebody worth two comes by, the star with fans
  specialIn -= dt; if (specialIn > 0) return; specialIn = rnd(26, 36); const kind = Math.random() < .5 ? "critic" : "star", a = guest(kind, { v: .9, own: 0 });
  if (kind === "star") { for (let i = 0; i < 3; i++) guest(pick(["man", "kid"]), { x: a.x + rnd(-1.2, 1.2), y: a.y - a.dir * (1 + i * .8), dir: a.dir, v: 1.05, own: 0 }); say(a, "بدون تصوير لو سمحتوا!", 2.5); } else say(a, "أنا ناقد. أبهروني!", 2.5);
}

// ------------------------------------------------------------------ the chefs
function newChef(p, team, n, color, name) { return { p, ai: !p, team, n, color, name, x: 0, y: 0, vx: 0, vy: 0, face: team ? -1 : 1, up: false, run: 0, tray: [], spin: 0, shield: 0, pan: 0, panCd: 0, sayT: 0, can: null, served: 0, brought: 0, robbed: 0, bonks: 0, hits: 0, burnt: 0, jokes: 0, slips: 0, saves: 0, think: 0, goal: null, aiCd: 0 }; }
const active = m => m && K.phase === "play" && !K.paused && intro <= 0 && m.spin <= 0;
const isAi = m => m.ai || !K.online(m.p);
function stick(m) {
  if (isAi(m)) return m.steer || [0, 0]; const p = m.p; let { x, y } = p.in;
  if (p.kb) { const k = K.keys, q = p.kb === 1 ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["KeyA", "KeyD", "KeyW", "KeyS"]; x = (k[q[1]] ? 1 : 0) - (k[q[0]] ? 1 : 0); y = (k[q[2]] ? 1 : 0) - (k[q[3]] ? 1 : 0); }
  const d = Math.hypot(x, y); if (d < .12) return [0, 0]; const s = Math.min(1, d * 1.15); return [x / d * s, -y / d * s];
}
function setTray(m) { tell(m, { k: "tray", tray: m.tray.join() }); }
function knock(m, why, list, by) {                       // sent flying: what was carried is gone and the customers behind run off
  if (m.spin > 0 || m.shield > 0) return false; m.spin = 1.15; m.shield = 3.2; say(m, list); m.hits++; shakeT = .2; burst(m.x, m.y - .3, 14, ["#fff", m.color, "#ffc23d"], 5);
  if (m.tray.length) { const k = m.tray.pop(); puffs.push({ x: m.x, y: m.y - 1, vx: rnd(-4, 4), vy: -6, r: 0, food: k, t: 0, life: 1.1 }); setTray(m); } tell(m, { k: "hit", text: why }); void by; return true;
}
function score(t, n, x, y) { sides[t].score += n; sides[t].flash = 1; pop(x, y - 1.2, n > 1 ? "+" + n + " زباين!" : "+1 زبون", TEAMS[t].color, true); sfx.cash(); }
function warm(t, q) {                                     // every happy customer heats the team up; at the top both chefs are on fire for a while
  const s = sides[t]; if (s.hot > 0) return; s.heat += q; if (s.heat < .999) return; s.heat = 1; s.hot = HOT; sfx.mega();
  for (const m of chefs) if (m.team === t) { say(m, "ولّعناها!", 1.6); pop(m.x, m.y - 1.8, "ولّعت!", "#ffc23d", true); tell(m, { k: "box", text: "ولّعت! أسرع والشواية ما تحرق " + HOT + " ثواني" }); }
}
function serve(m, c) {
  warm(m.team, (c.left === undefined ? 1 : c.left) > .5 ? .34 : .22); const from = c.team, theft = from >= 0 && from !== m.team; m.tray = []; setTray(m); c.left = Math.max(c.left || 1, .5); c.fire = false; c.panic = 0; served++;
  if (theft) {                                           // stolen from the neighbour's own chair, by the smell alone
    c.st = "cross"; c.y0 = m.y; c.seat = -1; c.team = m.team; m.robbed++; say(c, TALK.robguest, 2); say(m, TALK.rob); sfx.rob(); pop(c.x, c.y - 1.9, "انخطف!", "#ffe066", true); robbed(from, m);
  } else { c.st = "eat"; c.eatT = 2.2; if (from < 0) c.seat = -1; sfx.serve(); }
  m.served++; m.rest = 1; score(m.team, c.worth, c.x, c.y); burst(c.x, c.y - .5, 14, ["#ffe066", TEAMS[m.team].color, "#fff"], 5); tell(m, { k: "serve", text: (theft ? "خطفته بالأكل! +" : "بالعافية! +") + c.worth }); if (c.worth > 1 || theft) VO.say("good", { chance: .45, every: 25 });
}
function robbed(t, by) { const q = chefs.filter(o => o.team === t).sort((a, b) => dist(a, by) - dist(b, by))[0]; if (q) say(q, TALK.robbed, 1.8); for (const o of chefs) if (o.team === t) tell(o, { k: "bad", text: by.name + " خطف زبونك!" }); }
// stealing is a tug of war: press fast to drag the customer out of the chair, while whoever owns the chair may press to keep them
function tug(m, c) {
  const from = c.st === "sit" ? c.team : c.by.team, need = c.st === "follow" ? PULL.walk : c.left < .42 ? PULL.bored : PULL.calm; if (!(c.pull > 0)) for (const o of chefs) if (o.team === from) tell(o, { k: "bad", text: m.name + " يشدّ زبونك! الحقه" });
  c.pull = (c.pull || 0) + 1 / need; c.pullAt = gt; c.yank = { m, t: gt }; sfx.tug(c.pull); if (Math.random() < .3) say(c, TALK.tug, 1); if (c.pull < .999) return;
  const seat = c.st === "sit"; follow(c, m); if (seat) c.left = Math.max(c.left || 1, .75); c.guard = 5; m.robbed++; say(m, TALK.rob); say(c, TALK.robguest, 1.6); sfx.rob(); burst(c.x, c.y - .5, 14, ["#ffe066", TEAMS[m.team].color, "#fff"], 5); pop(c.x, c.y - 1.9, "انخطف!", "#ffe066", true); robbed(from, m);
}
// the one thing the button would do right now
function target(m) {
  const t = m.team, l = [], add = (k, o, reach, less, label, act) => { const d = o.st ? toGuest(m, o) : dist(m, o); if (d < reach) l.push({ k, o, s: d - less, l: label, act }); }, dish = dishOf(m.tray), has = m.tray.length;
  for (const c of guests) {
    if (c.st === "eat" || c.st === "cross" || c.st === "leave" || c.st === "goseat" || c.y < .2 || c.y > ROWS - .2) continue; const mine = c.team === t, other = c.team === rival(t), takes = c.st === "follow" ? c.by.team !== t : true;
    if (dish && c.dish === dish && takes) add("serve", c, 2.05, 1.6, mine ? "قدّم الأكل" : other ? "اخطفه بالأكل!" : "قدّم الأكل", () => serve(m, c));
    if (c.guard > 0 || c.panic > 1) continue;
    if (c.st === "walk") { if (tailOf(m).length < 2) add("call", c, 1.75, .45, "تعال عندنا!", () => { follow(c, m); say(m, TALK.call); say(c, TALK.come, 1.2); sfx.call(); }); }
    else if (mine && c.pull > 0) add("hold", c, 1.95, 1.5, "رجّعه لك!", () => { c.pull -= .16; c.pullAt = gt; c.yank = { m, t: gt }; sfx.tug(0); if (Math.random() < .25) say(m, TALK.hold, 1); if (c.pull <= 0) { c.pull = 0; c.guard = 3; m.saves++; pop(c.x, c.y - 1.6, "ما تنازلت!", "#69db7c", true); tell(m, { k: "serve", text: "رجّعت زبونك!" }); } });
    else if ((c.st === "sit" && other || c.st === "follow" && c.by.team !== t) && tailOf(m).length < 2) add("rob", c, 1.9, .9 + (c.pull > 0 ? .6 : 0), "شدّه لك!", () => tug(m, c));
    else if (c.st === "sit" && mine && c.left < .75 && gt - c.jokeAt > 9) add("joke", c, 1.8, -.1, "قل له نكتة", () => { c.jokeAt = gt; c.left = Math.min(1, c.left + .3); m.jokes++; c.cheer = 1.2; say(m, TALK.joke); setTimeout(() => say(c, TALK.laugh), 500); sfx.laugh(); pop(c.x, c.y - 1, "راق", "#69db7c"); });
  }
  for (const f of FURN) {
    for (const q of f.grills) { const raw = m.tray.findIndex(k => RAW[k]), g = q.g;
      if (!g && raw >= 0) add("grill", q, 1.6, .5, "حطه على النار", () => { q.g = { k: m.tray.splice(raw, 1)[0], t: 0, by: m }; setTray(m); sfx.sizzle(); });
      else if (g && g.t >= lv.burn) add("grill", q, 1.5, .4, "ارمِ المحروق", () => { q.g = null; sfx.whiff(); burst(q.x, q.y, 10, ["#26211f", "#868e96"], 3); });
      else if (g && g.t >= lv.cook && has < MAXTRAY && fits([...m.tray, g.k])) add("grill", q, 1.5, .5, "خذ المشوي", () => { m.tray.push(g.k + "+"); q.g = null; setTray(m); sfx.take(); if (f !== FURN[t]) { say(m, TALK.rob); m.robbed++; } });
    }
    for (const q of f.crates) add("crate", q, 1.4, .15, "خذ " + ING[q.k], () => {
      if (has >= MAXTRAY || !fits([...m.tray, q.k])) { say(m, TALK.nofit, 1.1); sfx.nope(); tell(m, { k: "nope", text: has ? "ما تركب مع اللي بالصينية. ارمها بالزبالة أو حطها على الطاولة" : "الصينية مليانة" }); return; } m.tray.push(q.k); setTray(m); sfx.take(); });
    if (has) add("bin", f.bin, 1.4, 0, "ارمِ اللي معك", () => { m.tray = []; setTray(m); sfx.whiff(); burst(f.bin.x, f.bin.y - .4, 8, ["#74d25f", "#c9752b", "#fff"], 3); });
    for (const q of f.slots) { if (has && !q.tray) add("table", q, 1.5, 0, "حط الصينية", () => { q.tray = m.tray; m.tray = []; setTray(m); sfx.take(); }); else if (!has && q.tray) add("table", q, 1.5, .2, "خذ الصينية", () => { m.tray = q.tray; q.tray = null; setTray(m); sfx.take(); if (f !== FURN[t]) { say(m, TALK.rob); m.robbed++; } }); else if (has && q.tray && has + q.tray.length <= MAXTRAY && fits([...m.tray, ...q.tray])) add("table", q, 1.5, .2, "اجمعهم", () => { m.tray.push(...q.tray); q.tray = null; setTray(m); sfx.take(); }); }
  }
  if (m.panCd <= 0) {
    for (const o of chefs) if (o.team !== t && o.spin <= 0 && o.shield <= 0) add("bonk", o, 1.4, .55, "طراخ بالمقلاة!", () => { m.panCd = 2.6; m.bonks++; sfx.bonk(); knock(o, m.name + " ضربك بالمقلاة!", TALK.bonk, m); pop(o.x, o.y - 1.4, "طراااخ!", "#ffe066", true); VO.say("bad", { chance: .3, every: 30 }); });
    if (cat && !cat.flee) add("bonk", cat, 1.7, .8, "اطرد القط!", () => { m.panCd = 1; sfx.bonk(); hitCat(m); });
    for (const q of mice) add("bonk", q, 1.6, .8, "اضرب الفار!", () => { m.panCd = .6; sfx.bonk(); q.gone = true; burst(q.x, q.y, 10, ["#9aa0ad", "#fff"], 4); pop(q.x, q.y - .6, "طار!", "#fff"); });
  }
  return l.sort((a, b) => a.s - b.s)[0] || null;
}
function act(m) {
  if (!active(m)) return; const q = target(m);
  if (q) { m.pan = q.k === "bonk" ? 1 : 0; q.act(); if (q.k !== "bonk") m.reach = .18; tell(m, { k: "did", c: q.k }); } else if (m.panCd <= 0) { m.pan = 1; m.panCd = .8; sfx.whiff(); if (Math.random() < .35) say(m, TALK.whiff, 1); }
  refreshCan(m);
}
const itemOf = (m, q) => !q ? "" : q.k === "crate" ? q.o.k : q.k === "serve" ? q.o.dish : q.k === "grill" ? !q.o.g ? m.tray.find(k => RAW[k]) : q.o.g.t >= lv.burn ? "burnt" : q.o.g.k + "+" : "";      // the food the button is about, for its picture on the phone
function refreshCan(m) { const q = active(m) ? target(m) : null, was = m.can; m.can = q; if ((was ? was.l : "") !== (q ? q.l : "")) tell(m, { k: "can", l: q ? q.l : "", c: q ? q.k : "", i: itemOf(m, q) }); }
function openBox(m, want) {                              // whatever is inside happens at once, always against the neighbour
  const t = rival(m.team), theirs = seated(t), l = ["banana", "mouse"]; if (theirs.length) l.push("chili", "chili"); if (freeSeats(m.team).length && sides[m.team].score <= sides[t].score + 3) l.push("mega", "mega"); const k = want || pick(l);
  if (k === "chili" && theirs.length) { const c = pick(theirs); puffs.push({ x: m.x, y: m.y - 1, vx: (c.x - m.x) / .4, vy: (c.y - m.y) / .4 - 2.8, r: 0, food: "tomato", t: 0, life: .4 }); c.fire = true; scare(c, 2.6); say(c, TALK.fire, 2.4); sfx.fire(); burst(c.x, c.y - .6, 22, ["#ff5238", "#ffe066", "#ff9d2e"], 6); pop(c.x, c.y - 1.6, "ولّعت!", "#ff8a5c", true); robbed(t, m); }
  else if (k === "banana") { for (const y of [2.3, 4.6, 7]) things.push({ kind: "banana", x: flip(t, DOOR + .5), y: y + rnd(-.4, .4), from: m, t: 0, drop: .8 }); sfx.whiff(); }
  else if (k === "mega") { const n = freeSeats(m.team); sfx.mega(); m.ring = 1.2; let i = 0; for (const c of guests.filter(q => q.st === "walk" && q.y > 0 && q.y < ROWS).sort((a, b) => dist(a, m) - dist(b, m))) { if (i >= n.length) break; c.panic = 0; c.fire = false; sitDown(c, m.team, n[i++]); say(c, pick(["بلاش؟!", "جايييين!"]), 1.5); } }
  else { mice.push({ x: m.x, y: m.y, team: t, t: 0, life: 9, face: 1 }); sfx.squeak(); for (const o of chefs) if (o.team === t) tell(o, { k: "bad", text: "فيه فار بمطبخكم! اضربوه" }); }
  say(m, TRICKS[k][0], 1.8); pop(m.x, m.y - 1.6, TRICKS[k][0], "#ffc23d", true); tell(m, { k: "box", text: TRICKS[k][0] + " " + TRICKS[k][1] }); VO.say("turbo", { chance: .2, every: 70 });
}
function stepChef(m, dt) {
  for (const k of ["spin", "shield", "pan", "panCd", "sayT", "ring", "reach"]) m[k] = Math.max(0, (m[k] || 0) - dt * (k === "pan" ? 3.2 : 1));
  const ai = isAi(m); if (ai) botThink(m, dt); const [sx, sy] = m.spin > 0 || intro > 0 ? [0, 0] : stick(m), v0 = SPEED * (ai ? BOT[K.opts.level].v : 1) * (sides[m.team].hot > 0 ? 1.24 : 1), k = Math.min(1, dt * (m.spin > 0 ? 3 : 16));
  m.vx += (sx * v0 - m.vx) * k; m.vy += (sy * v0 - m.vy) * k; m.x += m.vx * dt; m.y += m.vy * dt; for (const o of chefs) if (o !== m) { const d = dist(m, o) || .01; if (d < .68) { const q = (.68 - d) / 2; m.x += (m.x - o.x) / d * q; m.y += (m.y - o.y) / d * q; } } push(m);
  const p = Math.hypot(sx, sy), v = Math.hypot(m.vx, m.vy); if (p > .1) { if (Math.abs(sx) > .25) m.face = Math.sign(sx); m.up = sy < -.8; } else if (m.up && v < .3) m.up = false; m.run = v > .5 && p > .1 ? m.run + dt * v * 3 : 0;
  for (const o of things) if (!o.gone && dist(o, m) < .66) {
    if (o.kind === "box" && o.t > .6) { o.gone = true; sfx.box(); burst(o.x, o.y, 14, ["#9775fa", "#ffc23d", "#fff"], 4); openBox(m); }
    else if (o.kind === "banana" && o.from.team !== m.team && knock(m, "دست على موزة!", TALK.slip, o.from)) { o.gone = true; m.slips++; sfx.slip(); }
  }
  if (!ai || m.think > .1) { const was = m.canAt || 0; if (gt - was > .05) { m.canAt = gt; refreshCan(m); } }
}

// ------------------------------------------------------------------ the uninvited: mouse, cat, inspector, scooters
function stepMice(dt) {
  for (const q of mice) {
    q.t += dt; const kx = side(q.team, q.x), inK = kx < TABLE[0] - .1; let tx, ty;
    if (!inK) { const gap = GAPS.slice(0, 2).sort((a, b) => Math.abs(a - q.y) - Math.abs(b - q.y))[0]; ty = gap; tx = Math.abs(q.y - gap) > .3 && kx < DOOR + .4 ? q.x : flip(q.team, 4.1); if (kx >= DOOR + .4 && Math.abs(q.y - gap) > .3) tx = flip(q.team, DOOR + .3); }
    else { if (!q.to || q.t > q.re) { q.to = [flip(q.team, rnd(1.7, 4.2)), rnd(2.7, 7.3)]; q.re = q.t + rnd(.5, 1.1); } [tx, ty] = q.to; q.life -= dt; }
    const x0 = q.x, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy) || 1; q.x += dx / d * Math.min(d, 4.4 * dt); q.y += dy / d * Math.min(d, 4.4 * dt); if (inK) push(q, .28); if (Math.abs(q.x - x0) > .005) q.face = Math.sign(q.x - x0); if (q.life <= 0) q.gone = true;
    if (inK && (q.next = (q.next === undefined ? .6 : q.next) - dt) <= 0) { q.next = 2.1; const c = pick(seated(q.team)); if (c) { scare(c, 1.6); say(c, TALK.mouse, 1.8); sfx.squeak(); pop(c.x, c.y - 1, "هرب!", "#ff8787"); } }
  }
  mice = mice.filter(q => !q.gone);
}
function hitCat(m) { const c = cat; c.flee = true; say(c, "ميااااو!", 1.5); sfx.meow(); burst(c.x, c.y, 14, ["#f08c1e", "#fff"], 5); if (c.loot) { const l = c.loot; c.loot = null; if (!m.tray.length) { m.tray = l; setTray(m); pop(m.x, m.y - 1.2, "رجّعته!", "#69db7c"); } } tell(m, { k: "serve", text: "طردت القط!" }); }
function stepCat(dt) {
  const c = cat; if (!c) return; c.sayT = Math.max(0, (c.sayT || 0) - dt); c.t += dt; let tx = MID, ty = c.out, v = 2.7;
  if (c.flee || c.loot) { v = c.flee ? 5.8 : 3.3; if (side(c.x > MID ? 1 : 0, c.x) < DOOR - .3) { ty = GAPS.slice(0, 2).sort((a, b) => Math.abs(a - c.y) - Math.abs(b - c.y))[0]; tx = Math.abs(ty - c.y) > .3 ? c.x : MID; } }
  else {
    if (!c.prey || c.prey.gone() || c.t > c.re) { c.re = c.t + 2; const l = []; FURN.forEach((f, t) => { for (const q of f.slots) if (q.tray) l.push({ o: q, gone: () => !q.tray, take: () => { const x = q.tray; q.tray = null; return x; } }); for (const q of f.grills) if (q.g && q.g.t >= lv.cook && q.g.t < lv.burn) l.push({ o: q, gone: () => !q.g, take: () => { const x = [q.g.k + "+"]; q.g = null; return x; } }); }); for (const m of chefs) if (m.tray.length && m.shield <= 0) l.push({ o: m, gone: () => !m.tray.length, take: () => { const x = m.tray; m.tray = []; setTray(m); say(m, "هييي! القط!"); tell(m, { k: "bad", text: "القط خطف أكلك! الحقه" }); return x; } }); c.prey = l.sort((a, b) => dist(a.o, c) - dist(b.o, c))[0] || null; }
    if (c.prey) { [tx, ty] = dist(c, c.prey.o) > 1.2 ? stepTo(c, c.prey.o.x, c.prey.o.y) : [c.prey.o.x, c.prey.o.y]; if (dist(c, c.prey.o) < 1.3) { c.loot = c.prey.take(); c.prey = null; say(c, TALK.cat, 1.6); sfx.meow(); } } else { tx = MID; ty = ROWS / 2 + Math.sin(c.t) * 2.4; }
  }
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d > .05) { c.x += dx / d * Math.min(d, v * dt); c.y += dy / d * Math.min(d, v * dt); if (Math.abs(dx) > .2) c.face = Math.sign(dx); } if (!c.flee) { const y = c.y; push(c, .3); if (c.y0 === undefined) c.y0 = y; }
  if ((c.flee || c.loot) && Math.abs(c.y - c.out) < .6 && Math.abs(c.x - MID) < 3) cat = null; else if (c.t > 24) cat = null;
}
function stepInspector(dt) {
  const q = insp; if (!q) return; q.sayT = Math.max(0, q.sayT - dt); q.t += dt;
  if (q.hold > 0) {
    q.hold -= dt; q.run = 0; const t = q.todo[0], bad = mice.some(o => o.team === t && side(t, o.x) < KW) ? "فار بالمطبخ!" : FURN[t].grills.some(o => o.g && o.g.t >= lv.burn) ? "وش هالمحروق؟!" : "";
    if (bad) { q.hold = 0; q.todo.shift(); sides[t].shut = 8; say(q, bad + " مقفّل!", 2.6); sfx.angry(); shakeT = .3; pop(flip(t, 3), 3.6, "مقفّل!", "#ff8787", true); for (const c of seated(t)) { scare(c, .9); say(c, pick(["يع!", "وين البلدية عنكم؟"])); } for (const m of chefs) if (m.team === t) tell(m, { k: "bad", text: "المفتش قفّل مطعمكم 8 ثواني!" }); }
    else if (q.hold <= 0) { q.todo.shift(); say(q, "نظيف! كفو", 2); sfx.ding(); for (const c of seated(t)) { c.left = 1; c.cheer = 1; } pop(flip(t, 6), 3.6, "زباينكم راقوا", "#69db7c"); } return;
  }
  if (!q.todo.length) { if (moveTo(q, MID, q.y < ROWS / 2 ? -2 : ROWS + 2, 2.5, dt)) insp = null; return; } if (moveTo(q, flip(q.todo[0], DOOR + .35), GAPS[0], 2.2, dt)) { q.hold = 3.2; q.face = q.todo[0] ? 1 : -1; say(q, "خلني أشوف المطبخ...", 2); }
}
function stepBikes(dt) {
  bikeIn -= dt; if (bikeIn <= 0 && K.opts.fun !== "none") { bikeIn = ev && ev.id === "bikes" ? rnd(.6, 1) : rnd(8, 13); const down = Math.random() < .5; bikes.push({ x: Math.random() < .5 ? MID - 1.35 : MID + 1.35, y: down ? -2.5 : ROWS + 2.5, dir: down ? 1 : -1, warn: 1, c: pick(["#ff5238", "#20c997", "#fab005", "#845ef7"]), t: 0 }); sfx.honk(); }
  for (const b of bikes) { b.t += dt; if (b.warn > 0) { b.warn -= dt; continue; } b.y += b.dir * 6.6 * dt; for (const m of chefs) if (Math.abs(m.x - b.x) < .66 && Math.abs(m.y - b.y) < .78 && knock(m, "صدمك دباب التوصيل!", TALK.slip)) { sfx.hit(); m.vx = (m.x < MID ? -1 : 1) * 7.5; m.slips++; } }
  bikes = bikes.filter(b => b.y > -4 && b.y < ROWS + 4);
}

// ------------------------------------------------------------------ surprises
function fireEvent(id) {
  const q = EVENTS[id]; ev = { id, t: 0, dur: q[2] }; sfx.event(); $("msg").classList.add("event"); K.big(q[0], q[1], "#ffc23d"); K.clearMsg(2300); for (const m of chefs) tell(m, { k: "event", text: q[0] + " " + q[1] });
  if (id === "rush") for (let i = 0; i < 7; i++) guest(pick(["man", "man", "kid"]), { x: rnd(...LANE), y: -1 - i * .7, dir: 1, v: rnd(1.1, 1.6), own: 0 });
  else if (id === "gold") { const c = guest("man", { gold: true, worth: 3, v: .55, own: 0, look: 0, y: ROWS + 1, dir: -1, dish: pick(menu().slice(-2)) }); say(c, "وين أطيب طباخ؟", 3); }
  else if (id === "cat") { const y = Math.random() < .5 ? -1 : ROWS + 1; cat = { x: MID, y, out: y, t: 0, re: 0, face: 1, loot: null, prey: null, flee: false, sayT: 0 }; say(cat, TALK.cat[0], 2); sfx.meow(); }
  else if (id === "inspector") insp = { x: MID, y: -1.5, t: 0, hold: 0, todo: Math.random() < .5 ? [0, 1] : [1, 0], face: 1, run: 0, sayT: 0 };
  else if (id === "swap") { for (const c of guests) if (c.st === "sit" || c.st === "goseat") { c.team = rival(c.team); c.st = "goseat"; c.left = Math.max(c.left || 1, .5); c.hop = .8; if (Math.random() < .5) say(c, pick(["وين رايحين؟", "مين حرّك الكرسي؟", "وووه!"])); } sfx.slip(); shakeT = .4; }
  else if (id === "bikes") bikeIn = .2;
}
function stepEvents(dt) {
  if (ev) { ev.t += dt; if (ev.t >= ev.dur) ev = null; } nextEv -= dt; if (nextEv > 0 || K.opts.fun === "none" || left < 14 || insp || cat) return;
  nextEv = K.opts.fun === "many" ? rnd(19, 25) : rnd(36, 48); if (!evBag.length) evBag = Object.keys(EVENTS).sort(() => Math.random() - .5); const i = evBag.findIndex(k => k !== "swap" || seated(0).length !== seated(1).length); fireEvent(evBag.splice(Math.max(0, i), 1)[0]);
}

// ------------------------------------------------------------------ the match
function startGame() {
  const l = K.ordered(), n = Math.max(1, members(0).length, members(1).length); over = false; lv = LEVELS[K.opts.level]; WD = THEMES[themeNo++ % THEMES.length]; $("msg").classList.remove("event"); for (const f of FURN) { for (const q of f.grills) q.g = null; for (const q of f.slots) q.tray = null; }
  chefs = []; for (let t = 0; t < 2; t++) { const l2 = members(t).sort((a, b) => a.n - b.n), names = ["الشيف روبوت", "الشيف برغي"]; l2.forEach((p, i) => { p.n = i; p.color = TEAMS[t].cols[i]; p.in = { x: 0, y: 0 }; p.m = newChef(p, t, i, p.color, p.name); chefs.push(p.m); }); for (let i = l2.length; i < n; i++) chefs.push(newChef(null, t, i, TEAMS[t].cols[i], names[chefs.some(c => c.name === names[0]) ? 1 : 0])); }
  for (const m of chefs) { m.x = flip(m.team, 2.9); m.y = 3.6 + m.n * 2.6; }
  sides = [0, 1].map(() => ({ score: 0, lost: 0, shut: 0, flash: 0, heat: 0, hot: 0 })); guests = []; things = []; bikes = []; puffs = []; pops = []; mice = []; cat = insp = ev = null; evBag = ["rush", ...Object.keys(EVENTS).filter(k => k !== "rush").sort(() => Math.random() - .5)].reverse(); evBag.reverse();
  total = left = K.opts.time * 60; gt = 0; served = 0; intro = 3.6; spawnIn = 2; boxIn = 9; bikeIn = 12; nextEv = 24; specialIn = 34; lastSec = -1; last = false; shakeT = 0; void l;
  for (let i = 0; i < 4; i++) guest("man", { y: 1.4 + i * 2.1, own: 0, t: 1 }); for (let t = 0; t < 2; t++) { const c = guest("man", { own: 0 }), s = FURN[t].seats[1]; c.x = s.x; c.y = s.y; sitDown(c, t, 1); c.dish = t ? guests[guests.length - 2].dish : c.dish; }
  VO.stop(); VO.say("start", { must: true }); K.phase = "play"; K.overlay(null); layout(); K.refresh();
}
function step(dt) {
  if (K.phase === "over") {
    endT += dt; for (const m of chefs) { m.sayT = Math.max(0, m.sayT - dt); m.run = 0; const team = champs < 0 || m.team === champs, x = (m.team ? COLS - KW / 2 : KW / 2) + (chefs.filter(q => q.team === m.team).length > 1 ? m.n ? 1.05 : -1.05 : 0), y = ROWS * .56, k = Math.min(1, dt * 3); m.spin = 0; m.tray = []; m.pan = null; m.up = false; m.x += (x - m.x) * k; m.y += (y - m.y) * k; m.hop = team ? Math.abs(Math.sin(endT * 5.5 + m.n * 1.4)) * .55 : 0; } for (const c of guests) c.sayT = Math.max(0, c.sayT - dt); fx(dt); return; } if (K.phase !== "play") return; gt += dt;
  if (intro > 0) { const s = Math.ceil(intro - .6); if (s !== lastSec && s > 0 && s <= 3) { lastSec = s; sfx.tick(); K.big(s, ""); } intro -= dt; if (intro <= 0) { K.big("اطبخوا!", "ونادوا الزباين من الشارع", "#ffc23d"); K.clearMsg(1500); sfx.go(); lastSec = -1; } fx(dt); return; }
  if (!sides.extra || left > 0) left -= dt; const s = Math.ceil(left); if (s !== lastSec) { lastSec = s; if (s <= 10 && s > 0 && !sides.extra) { sfx.tick(); if (s === 10) VO.say("ten", { must: true }); } }
  if (!last && left < 30 && total > 60) { last = true; K.big("آخر نص دقيقة!", "الشارع مولّع، الحقوا", "#ff8a5c"); K.clearMsg(1800); sfx.event(); for (let i = 0; i < 4; i++) guest(); }
  spawnIn -= dt; if (spawnIn <= 0 && guests.filter(c => c.st === "walk").length < 6) { spawnIn = lv.every * (last ? .55 : 1.15 - .35 * (1 - left / total)) * (chefs.length > 2 ? .72 : 1) * rnd(.8, 1.2); guest(); } specials(dt);
  boxIn -= dt; if (boxIn <= 0) { boxIn = rnd(9, 13); if (things.filter(o => o.kind === "box").length < 2) things.push({ kind: "box", x: rnd(...LANE), y: rnd(1.8, ROWS - 1.4), t: 0, drop: 1 }); }
  for (const o of things) { o.t += dt; if (o.drop > 0) o.drop = Math.max(0, o.drop - dt * 1.8); if (o.kind === "banana" && o.t > 30) o.gone = true; } things = things.filter(o => !o.gone);
  FURN.forEach((f, t) => { const S = sides[t]; if (S.hot > 0) { S.hot = Math.max(0, S.hot - dt); S.heat = S.hot / HOT; } sides[t].shut = Math.max(0, sides[t].shut - dt); sides[t].flash = Math.max(0, sides[t].flash - dt * 1.6); for (const q of f.grills) if (q.g) { const a = q.g.t, fire = sides[t].hot > 0, b = q.g.t += dt * (fire ? a < lv.cook ? 2 : 0 : 1); if (a < lv.cook && b >= lv.cook) { sfx.ding(); pop(q.x, q.y - .4, "استوى!", "#69db7c"); } else if (a < lv.burn && b >= lv.burn) { sfx.burnt(); pop(q.x, q.y - .4, "احترق!", "#ff8787"); if (q.g.by) { q.g.by.burnt++; tell(q.g.by, { k: "bad", text: "الأكل احترق!" }); } } } });
  for (const m of chefs) stepChef(m, dt); for (const c of guests) stepGuest(c, dt); guests = guests.filter(c => !c.gone);
  for (const c of guests) if (c.kind === "granny" && c.st === "sit") for (const m of chefs) if (m.team !== c.team && dist(m, c) < .85 && Math.random() < dt * 1.2 && knock(m, "الجدة ضربتك بالشنطة!", TALK.bonk)) { say(c, TALK.granny); sfx.bonk(); }
  stepMice(dt); stepCat(dt); stepInspector(dt); stepBikes(dt); stepEvents(dt); fx(dt);
  if (left <= 0) {                                       // level at the end: one golden customer decides
    if (sides[0].score !== sides[1].score) finish(); else if (!sides.extra) { sides.extra = true; left = 40; lastSec = -1; ev = null; K.big("تعادل! زبون الحسم", "أول مطعم يخدم أي زبون يفوز", "#ffe066"); K.clearMsg(2600); sfx.event(); for (let i = 0; i < 4; i++) guest("man", { y: 1.4 + i * 2, own: 0 }); } else finish();
  } else if (sides.extra && sides[0].score !== sides[1].score) finish();
}
function fx(dt) {
  shakeT = Math.max(0, shakeT - dt); for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.food) p.vy += 14 * dt; else { p.vx *= .94; p.vy *= .94; } } puffs = puffs.filter(p => p.t < p.life); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.25);
}
function titles() {                                      // everybody gets a name they deserve, nobody the same one
  const out = new Map(), T = [["حرامي الزباين", m => m.robbed * 2.2], ["ملك المقلاة", m => m.bonks * 1.5], ["سفير الشارع", m => m.brought * .8], ["أبو الكرم", m => m.served], ["وزارة النكت", m => m.jokes * 1.4], ["محترف الحرايق", m => m.burnt * 2], ["صديق الموز", m => m.slips * 1.6], ["حارس الكراسي", m => m.saves * 2], ["كيس الملاكمة", m => m.hits * 1.1]];
  const l = []; for (const m of chefs) for (const [n, f] of T) l.push([f(m), m, n]); l.sort((a, b) => b[0] - a[0]); const used = new Set(); for (const [v, m, n] of l) if (v > 0 && !out.has(m) && !used.has(n)) { out.set(m, n); used.add(n); } for (const m of chefs) if (!out.has(m)) out.set(m, "ضيف شرف"); return out;
}
function finish() {
  if (over) return; over = true; ev = null; $("msg").innerHTML = ""; const [a, b] = sides.map(s => s.score), tie = a === b, w = a > b ? 0 : 1, t = titles(); champs = tie ? -1 : w; endT = 0; tie ? jingle([523, 440, 523, 440], .14) : sfx.win();
  for (const m of chefs) { say(m, tie ? "تعادل؟!" : m.team === w ? "الأووول!" : "السوق كان نايم...", 4); tell(m, { k: "done", win: !tie && m.team === w, text: tie ? "تعادل!" : m.team === w ? "مطعمكم الفايز!" : "الجار سبقكم هالمرة" }); }
  const rows = (tie ? [0, 1] : [w, 1 - w]).map((q, i) => ({ color: TEAMS[q].color, name: TEAMS[q].name, note: chefs.filter(m => m.team === q).map(m => m.name).join(" و ") + " · طفش منهم " + sides[q].lost, score: sides[q].score, md: tie ? "🤝" : i ? "🥈" : "🏆" }));
  for (const m of [...chefs].sort((x, y) => y.served + y.robbed - x.served - x.robbed)) if (!m.ai) rows.push({ color: m.color, name: m.name + " — " + t.get(m), note: "قدّم " + m.served + " · جاب " + m.brought + " · خطف " + m.robbed + " · ضرب " + m.bonks, score: "", md: "🧑‍🍳" });
  K.results(tie ? "تعادل!" : "الفايز: " + TEAMS[w].name, tie ? "" : TEAMS[w].dark, rows, chefs.filter(m => m.p && !m.ai && (tie || m.team === w)).map(m => m.p), chefs.filter(m => m.p && !m.ai).length > 1 ? "" : "solo"); VO.finish({ timeup: true, tie, players: 2, still: () => K.phase === "over" });
}
