// The rules, the stages and the picture of munch.html.
// The maps are in munchcore.js, worlds and characters in munchdraw.js, players and menus in kit.js.
"use strict";
// ------------------------------------------------------------------ settings
const LEVELS = { easy: { pace: .5, up: .035, foes: 2 }, mid: { pace: .61, up: .04, foes: 2 }, hard: { pace: .72, up: .045, foes: 3 } };      // pace: a monster's speed next to a player's, up: added every stage
const FOES = { nose: ["الشمّام", "يشم ريحتكم ويلحقكم وين ما رحتم"], spider: ["أم أرجل", "تسبقكم وتقطع عليكم الطريق"], bull: ["الثور", "إذا شافكم ينطلق بخط مستقيم!"], frog: ["النطّاط", "ينط من فوق الجدران"], smoke: ["الدخّان", "يختفي ويطلع جنبكم"], ogre: ["الغول", "بطيء، بس يمشي فوق الجدران!"] };
const ORDER = ["nose", "spider", "bull", "frog", "smoke", "ogre"];                              // who joins at which stage
const ITEMS = { banana: "قشرة موز", snow: "قنبلة ثلج", magnet: "مغناطيس", shoes: "جزمة صاروخية", glove: "قفاز الملاكمة" }, SNACKS = ["pizza", "melon", "burger"];
const SPEED = 4.9, BODY = .34, RAGE = 70;                // tiles a second, the width of a player, seconds until the monsters are fully awake
const TALK = {
  foe: ["تعال نلعب!", "ريحتك أكل!", "وين رايح؟", "جوعااان", "وقّف شوي!", "ما راح تفلت!", "رجّع أغراضي!"], spot: ["شفتك!", "هناك!", "مسكوه!", "ها ها!"], tired: ["تعبت…", "رجولي!", "لحظة شوي"],
  scared: ["ماما!", "طعمي مر!", "كاك كاك!", "أنا نباتي!"], eat: ["لذيييذ!", "يمّي!", "زيدوني!"], cage: ["طلّعوني!", "أنا بريء!", "وين المحامي؟"], free: ["حررررية!", "رجعت لكم!", "ما قفلتوه زين!"],
  slip: ["وووووه!", "مين رمى الموز؟", "ظهري!"], burn: ["حااار!", "ناااار!", "مويه مويه!"], bump: ["وخّر!", "لو سمحت!", "طريق طريق!"], out: ["كمّلوا بدوني…", "خلصت قلوبي"], win: ["سلام!", "ما تلحقوني!", "يلا باي!"],
};
let M = null, WD = WORLDS[0], worlds = [], layouts = {}, foes = [], things = [], puffs = [], pops = [], waves = [], loot = [], sp = null, lv = null, stageNo = 0, ev = null, evBag = [], nextEv = 0, foodIn = 0, boxIn = 0, seen = new Set();
let freeze = 0, gt = 0, over = true, countdownEnd = 0, lastSec = -1, crownOf = null, crownAt = 0, shakeT = 0, beatIn = 0, beatN = 0, art = null;
const K = makeKit({
  game: "munch", from: "stick", max: 6, colors: ["#ff4fa3", "#35c8ff", "#ffd43b", "#51cf66", "#ff922b", "#c48bff"], store: "munchOpts2", home: window.NET_ROLE ? "home.html" : "/home",
  phoneUrl: info => window.NET_ROLE ? info.url.replace("phone.html", "stick.html") + "&v=" + (window.VOICE_VER || "") : "https://" + info.ips[0] + ":" + info.httpsPort + "/stick",
  defaults: { level: "easy", stages: 5, fun: "many" },
  opts: [
    { k: "level", label: "الوحوش", items: [["easy", "كسلانين"], ["mid", "جوعانين"], ["hard", "مفجوعين"]] },
    { k: "stages", label: "المراحل", items: [[3, "3 مراحل"], [5, "5 مراحل"], [99, "لين نخسر"]] },
    { k: "fun", label: "المفاجآت", items: [["many", "كثيرة"], ["few", "قليلة"], ["none", "بدون"]] },
  ],
  make: p => Object.assign(p, { in: { x: 0, y: 0 }, m: null }),
  extra: p => p.m && K.phase !== "setup" ? { score: p.m.score, place: p.m.place, item: p.m.item || "", hearts: p.m.hearts, out: p.m.out || p.m.gone } : {},
  message(p, m) {
    if (m.t === "move") p.in = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1) };
    else if (m.t === "act") act(p); else if (m.t === "dash") dash(p);
  },
  start: () => startGame(),
  menu: () => { over = true; M = null; foes = []; for (const p of K.players.values()) p.m = null; },
  overlay: w => { $("topBar").style.display = w === null || w === "pause" ? "block" : "none"; },
  key(code, on) { if (!on) return; const of = n => [...K.players.values()].find(q => q.kb === n), a = code === "Enter" ? of(1) : code === "KeyG" ? of(2) : null, d = code === "ShiftRight" || code === "Space" ? of(1) : code === "KeyF" ? of(2) : null; if (a) act(a); if (d) dash(d); },
});
const team = () => K.ordered().filter(p => p.m).map(p => p.m), alive = m => !m.out && !m.gone, active = () => team().filter(alive);

// ------------------------------------------------------------------ sound
const sfx = {
  tick: () => tone(440, 440, .22, "square", .08), go: () => tone(880, 880, .6, "square", .09),
  loot: m => { const f = 520 + m.slot * 30 + Math.min(m.chain, 10) * 45; tone(f, f * 1.5, .09, "triangle", .12); }, food: () => jingle([523, 784, 1047], .05, "triangle", .13, .12),
  cage: () => { tone(700, 120, .5, "sawtooth", .1); noise(.2, 3000, 400, .28); tone(180, 90, .3, "square", .08, .12); }, free: () => { noise(.1, 3000, 800, .2); jingle([784, 1047, 1319], .07, "triangle", .13, .12); },
  hunt: () => { noise(.14, 900, 200, .4); tone(200, 900, .2, "square", .08); }, box: () => jingle([784, 988, 1319, 1568], .06, "triangle", .1, .12), slip: () => tone(1200, 200, .5, "sine", .16), dash: () => noise(.25, 700, 4500, .2, "bandpass"),
  zoom: () => noise(.5, 400, 4000, .2, "bandpass"), magnet: () => tone(220, 880, .4, "sine", .13), cluck: () => { for (let i = 0; i < 3; i++) tone(700, 420, .07, "square", .06, i * .11); tone(600, 1100, .2, "square", .06, .36); },
  event: () => jingle([523, 523, 784, 1047], .09, "square", .07, .12), jump: () => tone(240, 720, .3, "triangle", .11), win: () => jingle([523, 659, 784, 1047, 784, 1047, 1319], .12), roar: () => { tone(160, 60, .5, "sawtooth", .14); noise(.4, 500, 120, .2); },
  spot: () => tone(880, 1320, .08, "square", .05), slam: () => { noise(.3, 400, 60, .5); tone(90, 40, .3, "sine", .3); }, freeze: () => { noise(.5, 5000, 1500, .2, "highpass"); jingle([2093, 1568, 1175], .07, "sine", .1, .2); }, fire: () => noise(.6, 900, 200, .22),
  door: () => { jingle([392, 523, 659, 784, 1047], .08, "square", .09, .16); tone(110, 220, .6, "sawtooth", .08); }, port: () => tone(300, 1400, .25, "sine", .14), boing: () => { tone(180, 620, .22, "sine", .2); tone(620, 300, .2, "sine", .1, .22); },
};

// ------------------------------------------------------------------ helpers
const tell = (m, o) => { o.t = "ev"; K.tell(m.p, o); };
const pos = e => [e.x, e.y], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cellOf = e => [Math.floor(e.x), Math.floor(e.y)], keyOf = e => M.at(Math.floor(e.x), Math.floor(e.y)), mid = c => ({ x: c[0] + .5, y: c[1] + .5 });
const say = (e, list, secs = 1.5) => { e.say = Array.isArray(list) ? pick(list) : list; e.sayT = secs; };
const pop = (x, y, text, color, big) => pops.push({ x, y, text, color, t: 0, big });
function burst(x, y, n, cols, v = 4) { for (let i = 0; i < n && puffs.length < 500; i++) { const a = rnd(0, TAU), s = rnd(.3, 1) * v; puffs.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(.06, .17), c: pick(cols), t: 0, life: rnd(.4, .9) }); } }
const worth = n => lv && lv.door ? n * 2 : n;             // double once the door is open
function give(m, n, x, y, big) { n = worth(n); m.score += n; if (n > 3 || big) pop(x, y, "+" + n, m.color, big); return n; }
const walkTo = (m, x, y) => { const [a, b] = cellOf(m); return M.field(a, b)[M.at(x, y)]; };       // steps from a tile to this one
function freeCell(far = 3, from = active()) {
  let best = null, bd = -1;
  for (let i = 0; i < 40; i++) { const c = pick(M.cells), q = mid(c); if (loot.some(o => dist(o, q) < .9) || things.some(o => dist(o, q) < 1) || (lv && lv.door && dist(lv.door, q) < 1.5)) continue; const d = from.length ? Math.min(...from.map(m => dist(m, q))) : 99; if (d > far) return q; if (d > bd) { bd = d; best = q; } }
  return best || mid(pick(M.cells));
}
const put = (kind, x, y, o) => { const q = Object.assign({ kind, x, y, t: 0 }, o); things.push(q); return q; };
const hidden = m => sp.grass.has(keyOf(m));              // the long grass

// ------------------------------------------------------------------ the thieves
function newMuncher(p) {
  return { p, name: p.name, color: p.color, slot: p.slot, score: 0, place: 1, hearts: 3, x: 1.5, y: 1.5, vx: 0, vy: 0, face: 1, up: false, run: 0, item: null, taken: 0, foods: 0, cages: 0, hunted: 0, bites: 0, gold: 0, saved: 0, first: 0, stage: 1 };
}
function resetMuncher(m, c) { Object.assign(m, { x: c.x, y: c.y, vx: 0, vy: 0, cage: 0, shield: 3, glove: 0, giant: 0, fast: 0, magnet: 0, dizzy: 0, spin: 0, dash: 0, dashCd: 0, air: null, port: 0, sayT: 0, size: 1, chain: 0, chainT: 0, near: 0, out: false, gone: false, bumpAt: -9, wig: 0 }); }
const strong = m => m.glove > 0 || m.giant > 0;
function stick(m) {                                      // where this player is pushing, as a direction and a strength
  const p = m.p; let { x, y } = p.in;
  if (p.kb) { const k = K.keys, q = p.kb === 1 ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["KeyA", "KeyD", "KeyW", "KeyS"]; x = (k[q[1]] ? 1 : 0) - (k[q[0]] ? 1 : 0); y = (k[q[2]] ? 1 : 0) - (k[q[3]] ? 1 : 0); }
  else if (!K.online(p)) return [0, 0];
  let d = Math.hypot(x, y); if (d < .15) return [0, 0]; if (m.dizzy > 0 || (ev && ev.id === "flip")) { x = -x; y = -y; } const s = Math.min(1, d * 1.2); return [x / d * s, -y / d * s];
}
function spill(m, lost, from) {                          // points fall on the floor and anybody may pick them up
  const l = M.cells.map(mid).filter(q => { const d = Math.hypot(q.x - m.x, q.y - m.y); return d > 1 && d < 3.4; }).sort(() => Math.random() - .5).slice(0, 5);
  for (const c of l) put("coin", c.x, c.y, { n: Math.max(1, Math.round(lost / l.length)), life: 12, from: [m.x, m.y] });
}
function caught(m, why, by) {                            // caught: into the cage, one heart gone, and some of the loot with it
  if (m.cage > 0 || m.shield > 0 || m.giant > 0 || m.air || !alive(m)) return false;
  const lost = Math.min(m.score, clamp(Math.round(m.score * .12), 4, 25)); m.score -= lost; m.cages++; m.cage = 4; m.glove = m.fast = m.magnet = m.dizzy = m.spin = m.dash = 0; m.vx = m.vy = 0;
  if (!by) m.hearts--; shakeT = .35; say(m, TALK.cage); sfx.cage(); burst(m.x, m.y, 24, [m.color, "#fff4e4", "#ffc23d"], 6); if (lost) pop(m.x, m.y - .6, "-" + lost, "#ff8787", true);
  if (by) { const n = give(by, Math.max(5, lost), by.x, by.y, true); by.bites++; tell(by, { k: "good", text: "ضربت " + m.name + "! +" + n }); } else if (lost) spill(m, lost);
  if (m.hearts <= 0) { m.out = true; m.cage = 0; say(m, TALK.out, 2.5); tell(m, { k: "out", text: why + " خلصت قلوبك. ترجع المرحلة الجاية" }); burst(m.x, m.y, 30, ["#fff", m.color], 7); } else tell(m, { k: "egg", text: why });
  VO.say("bad", { chance: .4, every: 25 }); return true;
}
function letOut(m, friend) { m.cage = 0; m.shield = 3; say(m, TALK.free); sfx.free(); burst(m.x, m.y, 16, ["#adb5bd", "#fff"], 5); tell(m, { k: "hatch", text: friend ? friend.name + " فكّك! اهرب" : "طلعت! اهرب" }); }
function spinOut(m, why, list) { if (m.shield > 0 || m.giant > 0 || m.cage > 0 || m.air) return false; m.spin = 1.1; m.dizzy = 0; say(m, list); sfx.slip(); tell(m, { k: "spin", text: why }); return true; }
const can = p => p.m && alive(p.m) && K.phase === "play" && !K.paused && freeze <= 0 && !(p.m.cage > 0) && !p.m.air && !(p.m.spin > 0);
function dash(p) {                                       // the blue button: a short burst of speed
  const m = p.m; if (!can(p) || m.dashCd > 0) return; let [x, y] = stick(m), d = Math.hypot(x, y); if (d < .1) { x = m.face; y = 0; d = 1; }
  m.dash = .24; m.dashCd = 3; m.dx = x / d; m.dy = y / d; sfx.dash(); burst(m.x, m.y, 8, ["#fff", m.color], 3); tell(m, { k: "dash", ms: 3000 });
}
function act(p) {                                        // the yellow button: whatever was in the box
  const m = p.m; if (!can(p) || !m.item) return; const it = m.item; m.item = null; tell(m, { k: "used" });
  if (it === "banana") { put("banana", m.x, m.y, { from: m, life: 30 }); tone(500, 300, .12, "triangle", .12); }
  else if (it === "snow") { waves.push({ x: m.x, y: m.y, t: 0 }); sfx.freeze(); say(m, "برررد!"); for (const f of foes) if (f.kind !== "boulder" && !f.air && dist(f, m) < 4.2) { f.ice = 3.5; f.rush = null; f.wind = 0; } for (const q of active()) if (q !== m && dist(q, m) < 2.6) spinOut(q, m.name + " جمّدك!", ["برررد!"]); }
  else if (it === "magnet") { m.magnet = 6; sfx.magnet(); }
  else if (it === "glove") { m.glove = 6.5; sfx.roar(); say(m, "تعالوا لي!"); tell(m, { k: "hot" }); }
  else { m.fast = 4.5; sfx.zoom(); VO.say("turbo", { chance: .35, every: 60 }); }
}
function slide(e, vx, vy, dt, r) {                       // move, stop at walls, and slip into the gap next to a corner
  const ox = e.x, oy = e.y; e.x += vx * dt; e.y += vy * dt; if (!M.push(e, r)) return false;
  const v = Math.hypot(vx, vy) * dt, went = Math.hypot(e.x - ox, e.y - oy); if (v < 1e-5 || went > v * .55) return true;
  const ax = Math.abs(vx) > Math.abs(vy), [cx, cy] = cellOf(e), sx = ax ? Math.sign(vx) : 0, sy = ax ? 0 : Math.sign(vy);
  for (const k of [0, ax ? (e.y % 1 < .5 ? -1 : 1) : (e.x % 1 < .5 ? -1 : 1)]) {
    const a = cx + (ax ? 0 : k), b = cy + (ax ? k : 0); if (!M.free(a, b) || !M.free(a + sx, b + sy)) continue;
    const want = ax ? b + .5 - e.y : a + .5 - e.x; if (Math.abs(want) > .75) continue; const s = Math.sign(want) * Math.min(Math.abs(want), v * .9); if (ax) e.y += s; else e.x += s; M.push(e, r); break;
  }
  return true;
}
function stepMuncher(m, dt) {
  for (const k of ["shield", "glove", "giant", "fast", "magnet", "dizzy", "spin", "sayT", "dashCd", "port", "chainT"]) m[k] = Math.max(0, m[k] - dt); if (!m.chainT) m.chain = 0;
  if (!alive(m)) return; m.size += ((m.giant > 0 ? 1.6 : 1) - m.size) * Math.min(1, dt * 6); const [sx, sy] = stick(m), push = Math.hypot(sx, sy);
  if (m.cage > 0) {                                      // shaking the stick breaks the lock sooner, a friend breaks it at once
    const a = push > .3 ? Math.round(Math.atan2(sy, sx) / (Math.PI / 2)) : 9; if (a !== 9 && a !== m.wig) { m.wig = a; m.cage -= .24; tone(1500, 900, .04, "square", .05); }
    m.cage -= dt; if (m.cage <= 0) letOut(m); return;
  }
  if (m.air) { m.air.t += dt / .62; const q = Math.min(1, m.air.t); m.x = lerp(m.air.a.x, m.air.b.x, q); m.y = lerp(m.air.a.y, m.air.b.y, q); if (q >= 1) { m.air = null; m.shield = Math.max(m.shield, .5); burst(m.x, m.y, 10, ["#fff", "#ff8fb8"], 3); } return; }
  const top = SPEED * (m.fast > 0 ? 1.55 : 1) * (m.glove > 0 ? 1.1 : 1) * (ev && ev.id === "turbo" ? 1.45 : 1); let tx = sx * top, ty = sy * top;
  if (m.spin > 0) tx = ty = 0; if (m.dash > 0) { m.dash -= dt; tx = m.dx * SPEED * 2.7; ty = m.dy * SPEED * 2.7; m.vx = tx; m.vy = ty; if (Math.random() < .5) puffs.push({ x: m.x, y: m.y + .2, vx: 0, vy: 0, r: .16, c: "rgba(255,255,255,.7)", t: 0, life: .3 }); }
  const grip = WD.id === "ice" ? (push > .1 ? 2.6 : 1.3) : m.spin > 0 ? 3 : 16, k = Math.min(1, grip * dt); m.vx += (tx - m.vx) * k; m.vy += (ty - m.vy) * k;
  const b = sp.belts.get(keyOf(m)), r = BODY * Math.min(1.25, m.size); slide(m, m.vx + (b ? b[0] * 2.3 : 0), m.vy + (b ? b[1] * 2.3 : 0), dt, r);
  const v = Math.hypot(m.vx, m.vy); if (push > .1) { if (Math.abs(sx) > .25) m.face = Math.sign(sx); m.up = sy < -.75; } m.run = v > .5 && push > .1 ? m.run + dt * v * 3.1 : 0;
  if (sp.pads.has(keyOf(m)) && v > 1.5 && m.port <= 0) {                  // jelly: over the walls in the direction you run
    const [cx, cy] = cellOf(m), ax = Math.abs(m.vx) > Math.abs(m.vy), d = ax ? [Math.sign(m.vx), 0] : [0, Math.sign(m.vy)]; let to = null; for (let i = 5; i > 1; i--) if (M.free(cx + d[0] * i, cy + d[1] * i)) { to = mid([cx + d[0] * i, cy + d[1] * i]); break; }
    if (to) { m.air = { a: { x: m.x, y: m.y }, b: to, t: 0 }; m.port = 1.2; sfx.boing(); say(m, "هيييه!", 1); tell(m, { k: "food" }); return; }
  }
  for (const q of sp.ports) if (m.port <= 0 && Math.hypot(m.x - q.x, m.y - q.y) < .5) { burst(m.x, m.y, 14, [q.c, "#fff"], 5); m.x = q.to.x; m.y = q.to.y; m.port = 1.3; m.shield = Math.max(m.shield, .6); burst(m.x, m.y, 14, [q.c, "#fff"], 5); sfx.port(); tell(m, { k: "food" }); break; }
  if (m.magnet > 0) for (const o of loot) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < 3.2) { o.x += (m.x - o.x) / d * dt * 9; o.y += (m.y - o.y) / d * dt * 9; } }
}

// ------------------------------------------------------------------ the monsters
const spawnCell = () => { const l = active(), f = c => Math.min(...l.map(m => walkTo(m, c[0], c[1]))); return mid(l.length ? mix(M.cells).slice(0, 60).reduce((a, b) => f(b) > f(a) ? b : a) : pick(M.cells)); };
const newFoe = (kind, i = 0) => Object.assign({ kind, look: [1, 0], wait: 1 + i * .8, out: 0, ko: 0, ice: 0, tired: 0, run: 0, skill: rnd(3, 5), rush: null, wind: 0, air: null, lost: 0, sayT: 0, talk: rnd(3, 8), size: kind === "ogre" ? 1.5 : 1, v: 0, mark: null, go: null, bump: 0 }, spawnCell());
const scared = () => !!ev && ev.id === "chicken";
const pace = f => { const L = LEVELS[K.opts.level]; return Math.min(1.04, L.pace - (stageNo === 1 ? .05 : 0) + L.up * (stageNo - 1) + .18 * lv.heat + (lv.door ? .07 : 0)) * SPEED * ({ ogre: .62, smoke: .9, frog: .92, bull: .95 }[f.kind] || 1); };
function prey(f) {                                       // who this monster is after: the nearest, but not all of them after the same one
  let best = null, bd = 1e9; const [x, y] = cellOf(f);
  for (const m of active()) {
    if (m.cage > 0 || m.air || (m.shield > 0 && !strong(m)) || (hidden(m) && dist(m, f) > 1.7)) continue;
    const d = (f.kind === "ogre" ? dist(m, f) : walkTo(m, x, y)) + foes.filter(q => q !== f && q.prey === m).length * 4 - (m === crownOf ? 2 : 0); if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function head(f, to, v, dt) {                            // one step towards a point, around the walls
  let q = to; if (!M.sees(pos(f), [to.x, to.y], .34)) { const [tx, ty] = cellOf(to), fl = M.field(tx, ty), [x, y] = cellOf(f); let b = fl[M.at(x, y)], c = [x, y]; for (const d of DIRS) if (M.free(x + d[0], y + d[1]) && fl[M.at(x + d[0], y + d[1])] < b) { b = fl[M.at(x + d[0], y + d[1])]; c = [x + d[0], y + d[1]]; } q = mid(c); }
  const dx = q.x - f.x, dy = q.y - f.y, d = Math.hypot(dx, dy) || 1, b = sp.belts.get(keyOf(f)), s = Math.min(v, d / dt); f.look = [dx / d, dy / d]; f.v = 1; slide(f, dx / d * s + (b ? b[0] * 1.5 : 0), dy / d * s + (b ? b[1] * 1.5 : 0), dt, .34);
}
function flee(f, m, v, dt) { const [x, y] = cellOf(f), l = [[0, 0], ...DIRS].filter(d => M.free(x + d[0], y + d[1])); const d = l.reduce((a, b) => walkTo(m, x + b[0], y + b[1]) > walkTo(m, x + a[0], y + a[1]) ? b : a); head(f, mid([x + d[0], y + d[1]]), v, dt); }
function roam(f, v, dt) { if (!f.go || dist(f, f.go) < .4) f.go = mid(pick(M.cells)); head(f, f.go, v * .7, dt); }
function stepBoulder(f, dt) {
  const v = 4.1; if (!f.d || !f.go) { f.d = pick(DIRS.filter(d => M.free(Math.floor(f.x) + d[0], Math.floor(f.y) + d[1]))); f.go = mid([Math.floor(f.x) + f.d[0], Math.floor(f.y) + f.d[1]]); }
  const dx = f.go.x - f.x, dy = f.go.y - f.y, d = Math.hypot(dx, dy); f.roll = (f.roll || 0) + dt * v * 1.6 * (f.d[0] || f.d[1]);
  if (d <= v * dt) { f.x = f.go.x; f.y = f.go.y; const [x, y] = cellOf(f); let w = DIRS.filter(q => M.free(x + q[0], y + q[1]) && (q[0] !== -f.d[0] || q[1] !== -f.d[1])); if (!M.free(x + f.d[0], y + f.d[1])) { f.d = pick(w.length ? w : DIRS.filter(q => M.free(x + q[0], y + q[1]))); if (active().some(m => dist(m, f) < 6)) tone(90, 60, .12, "sine", .2); } else if (Math.random() < .12 && w.length) f.d = pick(w); f.go = mid([x + f.d[0], y + f.d[1]]); }
  else { f.x += dx / d * v * dt; f.y += dy / d * v * dt; }
  for (const m of active()) if (dist(m, f) < .8 && m.spin <= 0 && spinOut(m, "دعستك الصخرة!", ["انعصرت!", "آآآخ!"])) { const n = Math.min(m.score, 5); m.score -= n; if (n) spill(m, n); shakeT = .25; sfx.slam(); m.shield = .01; }
  for (const q of foes) if (q !== f && q.kind !== "ogre" && !q.air && q.ko <= 0 && q.out <= 0 && dist(q, f) < .75) { q.ko = 2.2; q.rush = null; q.wind = 0; say(q, ["آخ!", "مين حطها هنا؟"]); }
}
function stepFoe(f, dt) {
  f.sayT = Math.max(0, f.sayT - dt); f.v = 0; if (f.kind === "boulder") return stepBoulder(f, dt); f.talk -= dt;
  if (f.out > 0) { f.out -= dt; if (f.out <= 0) { Object.assign(f, newFoe(f.kind), { wait: 1 }); burst(f.x, f.y, 12, ["#fff", "#b98cff"], 4); } return; }
  if (f.wait > 0) { f.wait -= dt; return; } if (f.ice > 0) { f.ice -= dt; return; } if (f.ko > 0) { f.ko -= dt; return; } if (ev && ev.id === "disco") return;
  if (f.talk < 0) { f.talk = rnd(6, 12); say(f, scared() ? TALK.scared : TALK.foe); }
  if (f.air) {                                           // the frog in the air
    f.air.t += dt / .7; const q = Math.min(1, f.air.t); f.x = lerp(f.air.a.x, f.air.b.x, q); f.y = lerp(f.air.a.y, f.air.b.y, q); if (q >= 1) { f.air = null; f.skill = rnd(2.4, 4); sfx.slam(); shakeT = Math.max(shakeT, .15); burst(f.x, f.y, 10, ["#ffc078", "#fff"], 3); } return;
  }
  const v = pace(f), was = f.prey; f.prey = prey(f); const m = f.prey;
  if (!m) { if (was && alive(was) && hidden(was)) say(f, ["وين راح؟", "كان هنا!"]); f.run = Math.max(0, f.run - dt); f.rush = null; f.wind = 0; return roam(f, v, dt); }
  const d = dist(m, f); if (was !== m && d < 8 && gt - (f.saw || -9) > 6) { f.saw = gt; say(f, TALK.spot, 1); sfx.spot(); }
  if ((scared() || strong(m)) && d < 6) { f.rush = null; f.wind = 0; return flee(f, m, v * .85, dt); }
  if (f.tired > 0) { f.tired -= dt; f.look = [(m.x - f.x) / (d || 1), (m.y - f.y) / (d || 1)]; return; }
  f.run += d < 6 ? dt : -dt * .5; f.run = Math.max(0, f.run); if (f.run > 8 + stageNo && f.kind !== "ogre" && !f.rush && d > 1.6) { f.run = 0; f.tired = 1.7; say(f, TALK.tired); return; }        // a hard chase leaves it out of breath
  f.skill -= dt;
  if (f.kind === "bull") {
    if (f.rush) { const x = f.x, y = f.y; f.look = f.rush; f.v = 1; f.x += f.rush[0] * v * 2.1 * dt; f.y += f.rush[1] * v * 2.1 * dt; const hit = M.push(f, .34); if (Math.random() < .5) puffs.push({ x: f.x, y: f.y + .3, vx: 0, vy: -.3, r: .18, c: "rgba(255,255,255,.6)", t: 0, life: .4 }); if ((hit && Math.hypot(f.x - x, f.y - y) < v * 2.1 * dt * .5) || (f.rushT += dt) > 1.7) { f.rush = null; f.ko = hit ? 1.5 : .3; f.skill = rnd(2.5, 4); if (hit) { sfx.slam(); shakeT = .3; say(f, ["راسي!", "مين حط الجدار؟"]); } } return; }
    if (f.wind > 0) { f.wind -= dt; f.look = [(m.x - f.x) / d, (m.y - f.y) / d]; if (f.wind <= 0) { f.rush = f.look.slice(); f.rushT = 0; sfx.zoom(); } return; }
    if (f.skill < 0 && d > 1.8 && d < 8 && M.sees(pos(f), pos(m), .3)) { f.wind = .65; say(f, "هوووو!", .8); sfx.roar(); return; }
  } else if (f.kind === "frog") {
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.air = { a: { x: f.x, y: f.y }, b: f.mark, t: 0 }; f.mark = null; sfx.jump(); } return; }
    if (f.skill < 0 && d > 1.6 && d < 6.5) { const c = M.cells.map(mid).filter(q => dist(q, f) < 5.6).reduce((a, b) => dist(b, m) < dist(a, m) ? b : a); f.mark = c; f.wind = .6; return; }
  } else if (f.kind === "smoke") {
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { burst(f.x, f.y, 12, ["#39425f", "#b5ff5c"], 3); f.x = f.mark.x; f.y = f.mark.y; f.mark = null; burst(f.x, f.y, 18, ["#39425f", "#b5ff5c"], 5); say(f, "بوو!"); sfx.port(); f.skill = rnd(6, 8.5); } return; }
    if (f.skill < 0 && d > 4) { const l = M.cells.filter(c => { const q = walkTo(m, c[0], c[1]); return q > 2 && q < 5; }); if (l.length) { f.mark = mid(pick(l)); f.wind = 1.1; } return; }
  } else if (f.kind === "ogre") {                        // straight over everything
    const s = Math.min(v, d / dt); f.look = [(m.x - f.x) / d, (m.y - f.y) / d]; f.v = 1; f.x += f.look[0] * s * dt; f.y += f.look[1] * s * dt; if ((f.bump += dt * 2) > 1) { f.bump = 0; if (d < 7) { shakeT = Math.max(shakeT, .12); tone(70, 45, .15, "sine", .22); } } return;
  }
  let to = m;
  if (f.kind === "spider" && d > 2.2) { let x = m.x, y = m.y; const q = Math.hypot(m.vx, m.vy); if (q > 1) for (let i = 1; i < 5; i++) { const a = m.x + m.vx / q * i, b = m.y + m.vy / q * i; if (!M.free(Math.floor(a), Math.floor(b))) break; x = a; y = b; } to = { x, y }; }       // cuts the way off
  head(f, to, v, dt);
}
function knock(m, f) {                                   // a player with the glove sends a monster flying
  const n = give(m, 15, f.x, f.y, true); m.hunted++; say(m, ["بااام!", "طاااخ!", "إلى القمر!"]); f.out = 4.5; f.air = null; f.rush = null; sfx.hunt(); shakeT = .25; burst(f.x, f.y, 26, ["#fff", "#ffc23d", m.color], 7); puffs.push({ x: f.x, y: f.y, vx: rnd(-9, 9), vy: -14, r: 0, foe: f, t: 0, life: 1.1 });
  tell(m, { k: "good", text: "طيّرت " + FOES[f.kind][0] + "! +" + n }); VO.say("good", { chance: .4, every: 30 });
}

// ------------------------------------------------------------------ surprises: [title, line under it, seconds]
const EVENTS = {
  disco: ["ديسكو!", "الوحوش يرقصون وما يمسكونكم", 6], flip: ["التحكم مقلوب!", "اليمين يسار واليسار يمين", 6], chicken: ["الوحوش صاروا دجاج!", "امسكوهم بسرعة", 7], rain: ["مطر أكل!", "اجمعوا اللي تقدرون عليه", 7],
  swap: ["تبديل أماكن!", "مين أنا؟ وين أنا؟", 1.5], giant: ["عملاق!", "", 8], gold: ["الدجاجة الذهبية!", "اللي يمسكها ياخذ 30 نقطة", 13], turbo: ["سرعة مجنونة!", "امسكوا المقبض زين", 7],
};
function shout(text, sub, ms, color = "#ffc23d") { $("msg").classList.add("event"); K.big(text, sub, color); K.clearMsg(ms); K.send({ t: "ev", k: "event", text }); sfx.event(); }
function fireEvent(id) {
  if (!id) { if (!evBag.length) evBag = mix(Object.keys(EVENTS)); id = evBag.pop(); }
  const e = EVENTS[id], l = active(); if (!l.length) return; let sub = e[1]; ev = { id, t: 0, dur: e[2] }; freeze = 1.1;
  if (id === "rain") { for (let i = 0; i < 8 + l.length * 2; i++) { const c = freeCell(1); put("food", c.x, c.y, { food: pick(SNACKS), life: rnd(8, 12), drop: rnd(.1, 1.4) }); } VO.say("coins", { chance: .5, every: 60 }); }
  else if (id === "swap") {
    const all = l.length > 1 ? l.filter(m => !m.cage && !m.air) : l.concat(foes.filter(f => f.out <= 0 && !f.air && f.kind !== "boulder" && f.kind !== "ogre").slice(0, 1)), at = all.map(m => [m.x, m.y]);
    all.forEach((m, i) => { const [x, y] = at[(i + 1) % at.length]; burst(m.x, m.y, 14, ["#fff", "#b98cff"], 5); m.x = x; m.y = y; if (m.p) { m.shield = Math.max(m.shield, 2.5); m.vx = m.vy = 0; } else m.ko = 1.5; }); if (l.length < 2) sub = "أنت والوحش"; VO.say("loop", { chance: .5, every: 60 });
  } else if (id === "giant") { const m = l.reduce((a, b) => b.score < a.score ? b : a); m.giant = e[2]; if (m.cage > 0) letOut(m); sub = l.length > 1 ? m.name + " كبر فجأة! اهربوا منه" : "كبرت فجأة! طيّر الوحوش"; tell(m, { k: "good", text: "أنت عملاق! طيّرهم" }); }
  else if (id === "gold") { const c = freeCell(6); ev.bird = { x: c.x, y: c.y, look: [1, 0], v: 0 }; sfx.cluck(); } else if (id === "chicken") sfx.cluck(); else if (id === "turbo") VO.say("turbo", { chance: .6, every: 40 });
  shout(e[0], sub, 1400);
}
function stepEvent(dt) {
  if (!ev) { if (K.opts.fun !== "none" && !lv.door && (nextEv -= dt) < 0) fireEvent(); return; }
  ev.t += dt; const b = ev.bird, l = active().filter(m => !m.cage);
  if (b) {
    const m = l.length && l.reduce((a, c) => dist(c, b) < dist(a, b) ? c : a); if (m && dist(m, b) < 5) { b.go = null; flee(b, m, SPEED * .84, dt); } else roam(b, SPEED * .8, dt);
    for (const q of l) if (dist(q, b) < .85) { const n = give(q, 30, b.x, b.y, true); q.gold++; say(q, "مسكتها!"); sfx.cluck(); sfx.win(); burst(b.x, b.y, 40, ["#ffc23d", "#fff", "#ffe066"], 8); tell(q, { k: "good", text: "الدجاجة الذهبية! +" + n }); VO.say("good", { chance: .7, every: 20 }); ev.t = 99; break; }
  }
  if (ev.t >= ev.dur) { ev = null; nextEv = K.opts.fun === "many" ? rnd(11, 16) : rnd(24, 32); }
}

// ------------------------------------------------------------------ the loot, the boxes and what the world itself does
function stepThings(dt) {
  if ((foodIn -= dt) < 0) { foodIn = rnd(6, 9); const c = freeCell(); put("food", c.x, c.y, { food: pick(SNACKS), life: 10 }); }
  if ((boxIn -= dt) < 0) { boxIn = rnd(7, 10) / Math.max(1, team().length * .5); if (things.filter(o => o.kind === "box").length < 2 + team().length) { const c = freeCell(); put(Math.random() < .12 && active().some(m => m.hearts < 3) ? "heart" : "box", c.x, c.y, { life: 25 }); } }
  const l = active().filter(m => !m.cage && !m.air);
  for (const o of loot) {
    o.t += dt; for (const m of l) if (dist(m, o) < .62 * Math.max(1, m.size * .9)) {
      o.gone = true; m.taken++; lv.got++; m.chain++; m.chainT = 1.6; give(m, 2 + (m.chain >= 8 ? 1 : 0), o.x, o.y); if (m.chain === 8) { pop(m.x, m.y - .8, "سلسلة!", "#ffc23d", true); say(m, "ما أحد يوقفني!"); } sfx.loot(m); burst(o.x, o.y, 6, ["#fff", "#ffc23d"], 3); tell(m, { k: "loot" }); break;
    }
  }
  if (loot.some(o => o.gone)) { loot = loot.filter(o => !o.gone); while (loot.length < lv.spread) { const c = freeCell(3.5); loot.push({ x: c.x, y: c.y, t: 0 }); } if (!lv.door && lv.got >= lv.goal) openDoor(); }
  for (const o of things) {
    o.t += dt; if (o.drop > 0) { o.drop -= dt; continue; } if (o.life && o.t > o.life) { o.gone = true; continue; }
    for (const m of l) {
      if (dist(m, o) > .68) continue;
      if (o.kind === "banana") { if ((o.from === m && o.t < 1.2) || !spinOut(m, "زلقت بقشرة موز!", TALK.slip)) continue; o.gone = true; m.dizzy = 2.4; if (o.from !== m) { say(o.from, "هههههه!"); give(o.from, 5, o.from.x, o.from.y, true); } break; }
      if (o.kind === "coin" && o.t < .5) continue;
      if (o.kind === "box") { if (m.item) continue; m.item = pick(Object.keys(ITEMS)); sfx.box(); pop(o.x, o.y, ITEMS[m.item], "#ffc23d"); tell(m, { k: "item", item: m.item }); }
      else if (o.kind === "heart") { m.hearts < 3 ? m.hearts++ : give(m, 10, o.x, o.y); sfx.free(); pop(o.x, o.y, "قلب!", "#ff4d6d"); tell(m, { k: "good", text: "قلب زيادة!" }); }
      else if (o.kind === "food") { give(m, 8, o.x, o.y); m.foods++; say(m, TALK.eat, 1); sfx.food(); burst(o.x, o.y, 12, ["#ffc23d", "#ff8fb8", "#fff"], 4); tell(m, { k: "food" }); }
      else if (o.kind === "coin") { m.score += o.n; pop(o.x, o.y, "+" + o.n, "#ffc23d"); tone(1100, 1700, .1, "triangle", .1); }
      o.gone = true; break;
    }
    if (o.kind === "banana" && !o.gone) for (const f of foes) if (f.kind !== "boulder" && f.kind !== "ogre" && f.out <= 0 && !f.air && f.ko <= 0 && dist(f, o) < .6) { o.gone = true; f.ko = 3; f.rush = null; say(f, TALK.slip); sfx.slip(); give(o.from, 5, o.x, o.y, true); break; }
  }
  things = things.filter(o => !o.gone); for (const w of waves) w.t += dt; waves = waves.filter(w => w.t < .6);
  for (const q of sp.vents) {                            // the fire: glows first, then burns
    const was = q.t; q.t = (q.t + dt) % 5.4; if (was < 4.4 && q.t >= 4.4 && l.some(m => dist(m, q) < 5)) sfx.fire(); if (q.t < 4.4) continue; if (Math.random() < .6) puffs.push({ x: q.x + rnd(-.3, .3), y: q.y, vx: 0, vy: -3, r: rnd(.12, .26), c: pick(["#ff6b1a", "#ffc23d", "#f03e3e"]), t: 0, life: .5 });
    for (const m of l) if (dist(m, q) < .62 && m.spin <= 0 && spinOut(m, "احترقت!", TALK.burn)) { const n = Math.min(m.score, 6); m.score -= n; if (n) { spill(m, n); pop(m.x, m.y, "-" + n, "#ff8787"); } } for (const f of foes) if (f.kind !== "ogre" && f.out <= 0 && f.ko <= 0 && !f.air && dist(f, q) < .6) { f.ko = 2; f.rush = null; say(f, TALK.burn); }
  }
}
function openDoor() {                                    // enough was stolen: the way out opens and everything wakes up
  const l = active(), c = mix(M.cells).slice(0, 80).map(mid), far = q => Math.min(...l.map(m => walkTo(m, ...cellOf(q)))), q = l.length ? c.reduce((a, b) => far(b) > far(a) ? b : a) : c[0];
  lv.door = { x: q.x, y: q.y, t: 0 }; ev = null; freeze = 1.1; for (const f of foes) { f.tired = 0; f.run = 0; } sfx.door(); shout("انفتح الباب!", "النقاط دبل… والوحوش عصّبت!", 1500, "#69db7c"); $("topBar").classList.add("hot"); VO.say("ten", { chance: .6, every: 30 });
}
function stepDoor(dt) {
  const d = lv.door; if (!d) return; d.t += dt; const l = active();
  for (const m of l) if (!m.cage && !m.air && dist(m, d) < .75) {
    const n = [25, 18, 12, 8, 6, 5][lv.exits++] || 5; if (lv.exits === 1) m.first++; m.gone = true; m.score += n; pop(d.x, d.y - .6, "+" + n, m.color, true); say(m, TALK.win); sfx.free(); burst(d.x, d.y, 26, [m.color, "#fff", "#69db7c"], 7); tell(m, { k: "good", text: lv.exits === 1 ? "أول من هرب! +" + n : "هربت! +" + n });
    if (lv.exits === 1 && l.length > 1) { lv.close = 12; shout(m.name + " هرب!", "الباب يقفل بعد 12 ثانية", 1300, m.color); }
  }
  if (lv.close > 0) { const was = lv.close; lv.close -= dt; if (Math.ceil(was) !== Math.ceil(lv.close) && lv.close < 5) sfx.tick(); }
}
function meet() {                                        // who ran into whom
  const l = active();
  for (const m of l) for (const f of foes) {
    if (m.cage > 0 || m.air || f.kind === "boulder" || f.out > 0 || f.wait > 0 || f.ice > 0 || (f.kind === "smoke" && f.wind > 0) || (f.air && f.air.t < .85) || (ev && ev.id === "disco") || dist(m, f) > .3 + .34 * (m.size + f.size) / 2 + (f.kind === "ogre" ? .2 : 0)) continue;
    if (strong(m) || scared()) knock(m, f); else if (f.ko <= 0 && caught(m, FOES[f.kind][0] + " مسكك!")) { say(f, ["مسكتك!", "للقفص!", "عليّ بالعافية"]); f.run = 0; f.tired = 2.4; f.rush = null; }
  }
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]; if (dist(a, b) > .95) continue;
    if (a.cage > 0 || b.cage > 0) { const [free, held] = a.cage > 0 ? [b, a] : [a, b]; if (!(free.cage > 0) && !free.air) { letOut(held, free); free.saved++; give(free, 6, free.x, free.y, true); say(free, "تعال معي!"); tell(free, { k: "good", text: "فكّيت " + held.name + "! +6" }); } continue; }
    if (strong(a) && !strong(b)) caught(b, a.name + " ضربك!", a); else if (strong(b) && !strong(a)) caught(a, b.name + " ضربك!", b);
    else { const d = dist(a, b) || .01, k = (.7 - d) / 2; if (k > 0) { const x = (a.x - b.x) / d * k, y = (a.y - b.y) / d * k; a.x += x; a.y += y; b.x -= x; b.y -= y; M.push(a, BODY); M.push(b, BODY); } if (gt - a.bumpAt > 6) { a.bumpAt = gt; say(a, TALK.bump, 1); } }
  }
}
function fear(dt) {                                      // the closer a monster is, the faster the heart on that player's phone
  let worst = 0;
  for (const m of active()) {
    let d = 99; if (!m.cage && !strong(m) && !scared()) for (const f of foes) if (f.kind !== "boulder" && f.out <= 0 && f.wait <= 0 && f.ice <= 0 && f.ko <= 0 && f.prey === m) d = Math.min(d, dist(m, f));
    const n = d < 2.2 ? 2 : d < 4.2 ? 1 : 0; m.scared = n === 2; worst = Math.max(worst, n); if (n !== m.near) { m.near = n; tell(m, { k: "near", n }); }
  }
  if ((beatIn -= dt) < 0) {                              // the drum follows the chase
    beatIn = (.62 - .16 * lv.heat - .1 * worst - (lv.door ? .1 : 0)) / 2; beatN++; const bass = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49][(beatN >> 1) % 8]; if (beatN % 2 === 0) { tone(bass * 2, bass, .13, "sine", .2); noise(.04, 200, 80, .12); } else if (worst || lv.door) tone(bass * 4, bass * 4, .07, "square", .025);
  }
}

// ------------------------------------------------------------------ a game is a row of stages, each in another world
function startGame() {
  over = false; stageNo = 0; worlds = []; layouts = {}; evBag = []; seen = new Set(); crownOf = null; gt = 0; $("msg").classList.remove("event"); for (const p of K.ordered()) { p.in = { x: 0, y: 0 }; p.m = newMuncher(p); }
  VO.stop(); VO.say("start", { must: true }); nextStage(); K.phase = "play"; K.overlay(null); K.refresh();
}
function nextStage(want, lay) {
  stageNo++; if (!worlds.length) { worlds = mix(WORLDS); if (stageNo === 1) { const i = worlds.findIndex(w => w !== WD && "garden market space candy".includes(w.id)); worlds.push(...worlds.splice(i, 1)); } else if (worlds[worlds.length - 1] === WD) worlds.reverse(); } WD = want ? WORLDS.find(w => w.id === want) : worlds.pop();
  const l = team(), big = l.length > 2, c = big ? 31 : 25, r = big ? 17 : 13, gen = lay || WD.gen.filter(q => q !== layouts[WD.id])[0] || WD.gen[0]; layouts[WD.id] = WD.gen.length > 1 && Math.random() < .5 && !lay ? pick(WD.gen) : gen;
  M = makeMap(layouts[WD.id], c, r); things = []; loot = []; puffs = []; pops = []; waves = []; foes = []; ev = null; nextEv = K.opts.fun === "many" ? rnd(13, 17) : rnd(20, 26); foodIn = 4; boxIn = 1.5; shakeT = 0;
  lv = { goal: 12 + 9 * l.length + 3 * Math.min(stageNo, 6), got: 0, spread: 9 + l.length * 5, heat: 0, t: 0, door: null, exits: 0, close: 0, end: 0, intro: 4.2, fresh: null };
  const home = mid(M.near(c >> 1, r >> 1)), start = M.cells.map(mid).sort((a, b) => dist(a, home) - dist(b, home)); l.forEach((m, i) => { m.hearts = Math.min(3, m.hearts + (stageNo > 1 ? 1 : 0)); m.stage = stageNo; resetMuncher(m, start[i * 2]); });
  sp = { grass: new Set(), belts: new Map(), vents: [], ports: [], pads: new Set() }; const far = M.cells.filter(q => dist(mid(q), home) > 3);
  if (WD.id === "garden") for (const s of mix(far).slice(0, big ? 9 : 6)) for (const q of M.cells) if (Math.hypot(q[0] - s[0], q[1] - s[1]) < 1.6) sp.grass.add(M.at(q[0], q[1]));
  if (WD.id === "market") for (let k = 0, n = 0; k < 60 && n < (big ? 7 : 4); k++) { const s = pick(M.cells), d = pick(DIRS), run = [s]; while (M.free(run[run.length - 1][0] + d[0], run[run.length - 1][1] + d[1]) && run.length < 8) { const e = run[run.length - 1]; run.push([e[0] + d[0], e[1] + d[1]]); } if (run.length < 5 || run.some(q => sp.belts.has(M.at(q[0], q[1])))) continue; n++; for (const q of run) sp.belts.set(M.at(q[0], q[1]), d); }
  if (WD.id === "volcano") for (const q of mix(far).slice(0, big ? 18 : 11)) sp.vents.push(Object.assign(mid(q), { t: rnd(0, 4) }));
  if (WD.id === "space") for (const c0 of ["#51ffbf", "#ff8fb8"].concat(big ? ["#ffe066"] : [])) { const a = pick(far.filter(q => q[0] < c * .35)) || pick(far), b = pick(far.filter(q => q[0] > c * .65)) || pick(far), A = Object.assign(mid(a), { c: c0 }), B = Object.assign(mid(b), { c: c0 }); A.to = B; B.to = A; sp.ports.push(A, B); }
  if (WD.id === "candy") for (const q of mix(far).slice(0, big ? 14 : 9)) sp.pads.add(M.at(q[0], q[1]));
  const L = LEVELS[K.opts.level], n = Math.min(7, L.foes + Math.floor((stageNo - 1) * .75) + (l.length > 2 ? 1 : 0) + (l.length > 4 ? 1 : 0)), pool = ORDER.slice(0, Math.min(6, 1 + stageNo)), kinds = [pool[pool.length - 1]]; while (kinds.length < n) { const rest = pool.filter(q => !kinds.includes(q)); kinds.push(pick(rest.length ? rest : pool.filter(q => q !== "ogre"))); }
  foes = kinds.map(newFoe); lv.fresh = kinds.find(q => !seen.has(q)) || null; kinds.forEach(q => seen.add(q)); if (WD.id === "temple") for (let i = 0; i < (big ? 2 : 1); i++) foes.push(Object.assign(newFoe("boulder"), { wait: 0 }));
  while (loot.length < lv.spread) { const q = freeCell(1.5); loot.push({ x: q.x, y: q.y, t: rnd(0, 3) }); } for (let i = 0; i < 1 + l.length * .5; i++) { const q = freeCell(3); put("box", q.x, q.y, { life: 40 }); }
  layout(); $("topBar").classList.remove("hot"); $("msg").innerHTML = ""; lastSec = -1; K.send({ t: "ev", k: "event", text: "المرحلة " + stageNo + ": " + WD.name }); sfx.event();
}
function step(dt) {
  gt += dt; shakeT = Math.max(0, shakeT - dt);
  for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * (p.foe ? 0 : 3); p.vy *= 1 - dt * (p.foe ? 0 : 3); } puffs = puffs.filter(p => p.t < p.life); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.1);
  if (K.phase !== "play" || over) return;
  if (lv.intro > 0) { const s = Math.ceil(lv.intro); lv.intro -= dt; if (s !== lastSec && s < 4) { lastSec = s; sfx.tick(); } if (lv.intro <= 0) { sfx.go(); $("msg").classList.add("event"); K.big("يلا!"); K.clearMsg(600); } return; }
  if (freeze > 0) { freeze -= dt; return; }
  if (lv.end > 0) { lv.end -= dt; if (lv.end <= 0) (stageNo >= K.opts.stages ? finish(true) : nextStage()); return; }
  lv.t += dt; lv.heat = Math.min(1, lv.t / RAGE); if (Math.floor(lv.heat * 4) > (lv.mark || 0)) { lv.mark = Math.floor(lv.heat * 4); pop(M.cols / 2, M.rows / 2, lv.mark === 4 ? "الوحوش فقدت عقلها!" : "الوحوش صارت أسرع!", "#ff8787", true); sfx.roar(); }
  stepEvent(dt); for (const m of team()) stepMuncher(m, dt); for (const f of foes) stepFoe(f, dt); meet(); stepThings(dt); stepDoor(dt); fear(dt);
  const l = team().sort((a, b) => b.score - a.score); for (const m of l) m.place = 1 + l.filter(q => q.score > m.score).length;
  if (l.length > 1 && l[0].score > l[1].score && l[0] !== crownOf && gt - crownAt > 1) { if (crownOf && gt > 10) { say(l[0], "التاج لي!"); tone(1100, 1700, .1, "triangle", .1); } crownOf = l[0]; crownAt = gt; }
  if (!active().length || (lv.exits && lv.close <= 0 && l.length > 1)) {
    if (!lv.exits) return finish(false);                 // nobody is left
    for (const m of active()) { tell(m, { k: "spin", text: "قفل الباب عليك!" }); m.gone = true; } for (const m of l) if (m.near) { m.near = 0; tell(m, { k: "near", n: 0 }); }
    lv.end = 2.2; ev = null; const last = stageNo >= K.opts.stages; shout(last ? "نجوتوا كلكم!" : "خلصت المرحلة " + stageNo, last ? "هربتوا من كل الوحوش" : "الجاية أصعب…", 2000, "#69db7c"); sfx.win(); VO.say("good", { chance: .6, every: 20 });
  }
}
function awards(l) {                                     // one funny title for everybody
  const out = new Map();
  for (const [k, t] of [["hunted", "ملاكم الوحوش"], ["first", "أسرع رجول"], ["saved", "المنقذ"], ["bites", "ما له أمان"], ["gold", "راعي الدجاج"], ["cages", "ساكن القفص"], ["foods", "بطن ما يشبع"], ["taken", "الحرامي المحترف"]]) { const top = l.filter(m => !out.has(m)).sort((a, b) => b[k] - a[k])[0]; if (top && top[k] > 0 && l.every(m => m[k] <= top[k])) out.set(top, t); }
  return m => out.get(m) || "ضيف الشرف";
}
function finish(won) {
  if (over) return; over = true; ev = null; const l = team().sort((a, b) => b.score - a.score), w = l[0], tie = l.length > 1 && l[1].score === w.score, t = awards(l); let rec = false; won ? sfx.win() : jingle([523, 440, 349, 262], .16, "triangle", .14, .25);
  if (l.length === 1) { const k = "munchBest2" + K.opts.level + K.opts.stages, old = +(localStorage.getItem(k) || 0); if (w.score > old) { localStorage.setItem(k, w.score); rec = old > 0; } }
  for (const m of l) { tell(m, { k: "near", n: 0 }); tell(m, { k: "done", text: l.length > 1 ? (m.score === w.score ? (tie ? "تعادل!" : "أنت الفايز!") : "المركز " + m.place) : "نقاطك " + m.score }); }
  K.results(l.length === 1 ? (rec ? "رقم قياسي جديد!" : won ? "هربت منهم كلهم!" : "مسكوك بالمرحلة " + stageNo) : tie ? "تعادل!" : "الفايز: " + w.name, tie ? "" : w.color,
    l.map(m => ({ color: m.color, name: m.name, note: t(m) + " · وصل المرحلة " + stageNo + " · طيّر " + m.hunted + " · انمسك " + m.cages, score: m.score })));
  VO.finish({ timeup: true, tie, players: l.length, still: () => K.phase === "over" });
}

// ------------------------------------------------------------------ drawing
const cv = $("c"), g = cv.getContext("2d"), dark = document.createElement("canvas"); let W = 0, H = 0, DPR = 1, T = 40, ox = 0, oy = 0;
const headH = () => Math.max(92, H * .12);
function layout() {
  DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; if (!M) return;
  const top = headH(); T = Math.floor(Math.min((W - 16) / M.cols, (H - top - 8) / (M.rows + .5))); ox = Math.round((W - T * M.cols) / 2); oy = Math.round(top + T * .5 + (H - top - 6 - T * (M.rows + .5)) / 2); art = paintWorld(WD, M, T, DPR, M.cells.filter(c => sp.grass.has(M.at(c[0], c[1]))), sp.belts);
}
addEventListener("resize", layout);
const font = px => Math.round(px) + "px Lalezar, 'Segoe UI', Tahoma, sans-serif";
function label(text, x, y, px, color) { g.font = font(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = px * .22; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
const X = x => ox + x * T, Y = y => oy + y * T;
function at(x, y, s, fn, rot = 0, sy = 1) { g.save(); g.translate(X(x), Y(y)); if (rot) g.rotate(rot); g.scale(T * s, T * s * sy); fn(); g.restore(); }
const stand = (x, y, s, fn, rot = 0, sy = 1) => at(x, y + .3 - s * sy, s, fn, rot, sy);          // feet on the ground
function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), T * r, 0, TAU); g.fill(); }
function flat(x, y, a, b, c) { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), T * a, T * b, 0, 0, TAU); g.fill(); }
function bubble(e, lift) {
  if (!(e.sayT > 0)) return; const px = Math.max(16, T * .4), x0 = X(e.x), y = Math.max(headH() + px * 1.45, Y(e.y - lift)); g.font = font(px); const w = g.measureText(e.say).width + px, x = clamp(x0, w / 2 + 6, W - w / 2 - 6), h = px * 1.45;
  g.globalAlpha = Math.min(1, e.sayT * 4); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h * .4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 - 7, y - 2); g.lineTo(x0, y + 10); g.lineTo(x0 + 7, y - 2); g.fill();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e.say, x, y - h * .47); g.globalAlpha = 1;
}
const look = (m, o) => Object.assign({}, m, { crown: m === crownOf, dizzy: m.dizzy > 0 || m.spin > 0 || !!(ev && ev.id === "flip"), glove: m.glove > 0, scared: m.scared || m.cage > 0 }, o);
function chips() {                                       // the scores along the top, first player on the right like the writing
  const l = team(), n = l.length, midW = 250, lm = 170, rt = Math.ceil(n / 2), sides = [Math.min(290, (W / 2 - midW / 2 - 14) / Math.max(1, rt) - 8), Math.min(290, (W / 2 - midW / 2 - lm) / Math.max(1, n - rt) - 8)];
  l.forEach((m, i) => {
    const right = i < rt, w = sides[right ? 0 : 1], h = headH() - 18, x = right ? W - 14 - (i + 1) * w - i * 8 : W / 2 - midW / 2 - (i - rt + 1) * (w + 8), y = 8, red = m.near === 2 && Math.sin(performance.now() / 60) > 0;
    g.save(); g.fillStyle = red ? "#7a1020" : INK; g.strokeStyle = m.color; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill(); g.stroke(); g.clip(); if (m.out) g.globalAlpha = .45;
    g.save(); g.translate(x + w - h * .46, y + h * .68); g.scale(h * .29, h * .29); Draw.hero(look(m, { face: -1, up: false, run: 0 }), gt); g.restore();
    const tx = x + w - h * .98, room = w - h * .98 - 12; g.textBaseline = "middle"; g.textAlign = "right"; g.fillStyle = "#ffe1bf"; g.font = font(h * .29); let name = m.name; while (name.length > 2 && g.measureText(name).width > room) name = name.slice(0, -1);
    g.fillText(name, tx, y + h * .23); g.fillStyle = "#fff"; g.font = font(h * .46); g.fillText(m.score, tx, y + h * .58);
    for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha *= k < m.hearts ? 1 : .18; g.translate(tx - h * (.08 + k * .22), y + h * .87); g.scale(h * .085, h * .085); Draw.icon("heart"); g.restore(); }
    if (m.item) { g.save(); g.translate(x + h * .32, y + h * .6); g.scale(h * .2, h * .2); Draw.icon(m.item); g.restore(); } g.restore();
  });
}
function ground(t) {                                     // what lies flat on the floor
  for (const [k, d] of sp.belts) { const x = k % M.cols, y = Math.floor(k / M.cols); g.fillStyle = "#4a4f5c"; g.fillRect(X(x), Y(y), T + 1, T + 1); g.save(); g.beginPath(); g.rect(X(x), Y(y), T, T); g.clip(); g.translate(X(x + .5), Y(y + .5)); g.rotate(Math.atan2(d[1], d[0])); g.strokeStyle = "#ffc23d"; g.lineWidth = T * .09; for (let i = -1; i < 2; i++) { const q = (i + (t * 1.5) % 1) * T * .6; g.beginPath(); g.moveTo(q - T * .12, -T * .25); g.lineTo(q + T * .1, 0); g.lineTo(q - T * .12, T * .25); g.stroke(); } g.restore(); }
  for (const q of sp.vents) { const hot = q.t > 3.1 && q.t < 4.4 ? (q.t - 3.1) / 1.3 : q.t >= 4.4 ? 1 : 0; flat(q.x, q.y, .42, .34, "#1a0c0a"); flat(q.x, q.y, .33, .26, hot ? "rgba(255," + Math.round(140 - hot * 60) + ",30," + (.35 + .65 * hot * (q.t < 4.4 ? .6 + .4 * Math.sin(t * 22) : 1)) + ")" : "#4a1a10"); if (q.t >= 4.4) disc(q.x, q.y, .75, "rgba(255,120,30,.35)"); }
  for (const k of sp.pads) { const x = k % M.cols + .5, y = Math.floor(k / M.cols) + .5, b = 1 + Math.sin(t * 5 + k) * .05; flat(x, y + .1, .42, .32, "#a5376f"); flat(x, y, .42 * b, .3 * b, "#ff5fa2"); flat(x - .1, y - .08, .16, .08, "rgba(255,255,255,.6)"); }
  for (const q of sp.ports) { flat(q.x, q.y, .5, .4, "rgba(255,255,255,.16)"); g.strokeStyle = q.c; g.lineWidth = T * .07; for (let i = 0; i < 3; i++) { const s = (t * .8 + i / 3) % 1; g.globalAlpha = 1 - s; g.beginPath(); g.ellipse(X(q.x), Y(q.y), T * .52 * (1 - s * .8), T * .42 * (1 - s * .8), 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
  const d = lv.door; if (d) { const b = .9 + Math.sin(t * 6) * .12; disc(d.x, d.y, 1.5 * b, "rgba(105,219,124,.22)"); disc(d.x, d.y, 1.05 * b, "rgba(105,219,124,.35)"); }
  for (const f of foes) if (f.mark) { const c = f.kind === "frog" ? "247,103,7" : "57,66,95"; flat(f.mark.x, f.mark.y, .5 + .1 * Math.sin(t * 20), .36, "rgba(" + c + ",.55)"); if (f.kind === "smoke") for (let i = 0; i < 4; i++) disc(f.mark.x + Math.cos(t * 5 + i * 1.6) * .25, f.mark.y - .1 + Math.sin(t * 5 + i * 1.6) * .18, .2, "rgba(57,66,95,.7)"); }
  for (const f of foes) if (f.kind === "bull" && f.wind > 0) { g.strokeStyle = "rgba(255,59,31,.55)"; g.lineWidth = T * .3; g.setLineDash([T * .35, T * .25]); g.beginPath(); g.moveTo(X(f.x), Y(f.y)); g.lineTo(X(f.x + f.look[0] * 5), Y(f.y + f.look[1] * 5)); g.stroke(); g.setLineDash([]); }
  for (const w of waves) { disc(w.x, w.y, 4.2 * Math.min(1, w.t * 3), "rgba(190,235,255," + .55 * (1 - w.t / .6) + ")"); }
}
function doorArt(t) { const D = Draw; D.rr(-.8, -1.5, 1.6, 2.5, [.8, .8, .1, .1], "#8a5a2b", .12); D.rr(-.58, -1.28, 1.16, 2.28, [.58, .58, 0, 0], "#eaffef", 0); for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i / 3) % 1; D.line([[-.25, .4 - q * 1.2], [0, .15 - q * 1.2], [.25, .4 - q * 1.2]], "rgba(43,138,62," + Math.sin(q * Math.PI) + ")", .16); } }
function drawFoe(f, t) {
  if (f.out > 0) return; const dance = ev && ev.id === "disco"; let lift = 0, sq = 1, rot = 0, s = .6 * f.size;
  if (f.kind === "boulder") { flat(f.x, f.y + .35, .45, .16, "rgba(0,0,0,.35)"); at(f.x, f.y - .1, .46, () => Draw.monster(f, t)); return; }
  if (f.air) lift = Math.sin(f.air.t * Math.PI) * 1.8; else if (f.kind === "frog" && f.wind > 0) sq = .6; if (f.kind === "smoke" && f.wind > 0) g.globalAlpha = clamp(f.wind, .15, 1);
  if (dance) { rot = Math.sin(t * 9 + f.x) * .4; lift = Math.abs(Math.sin(t * 9 + f.x)) * .35; } if (f.ko > 0) rot = Math.PI * .5; if (f.wait > 0) g.globalAlpha = .4 + .3 * Math.sin(t * 12); if (f.wind > 0 && f.kind === "bull") rot = Math.sin(t * 60) * .05;
  flat(f.x, f.y + .3, .42 * f.size, .15 * f.size, "rgba(0,0,0,.32)"); const hop = f.v && f.kind !== "smoke" ? Math.abs(Math.sin(t * 12 + f.talk)) * .06 : 0;
  stand(f.x, f.y - lift - hop, s, () => scared() ? Draw.chicken(false, t, f.look[0] || 1) : Draw.monster(Object.assign({}, f, { mad: f.wind > 0 || !!f.rush, tired: f.tired > 0 }), t), rot, sq); g.globalAlpha = 1;
  if (f.ice > 0) { g.globalAlpha = .62; at(f.x, f.y - .25, .62 * f.size, () => Draw.rr(-1, -1.1, 2, 2.1, .25, "#a5d8ff", .08)); g.globalAlpha = 1; }
  if (f.ko > 0) for (let i = 0; i < 3; i++) at(f.x + Math.cos(t * 5 + i * 2.1) * .5, f.y - .75 + Math.sin(t * 5 + i * 2.1) * .15, .15, () => Draw.star(1, "#ffc23d", .12));
}
function drawMuncher(m, t, names) {
  const s = .54 * m.size, x = m.x, y = m.y, lift = m.air ? Math.sin(Math.min(1, m.air.t) * Math.PI) * 1.7 : 0; flat(x, y + .3, .34 * m.size, .12 * m.size, "rgba(0,0,0,.32)"); if (m.out) return;
  if (sp.grass.has(keyOf(m)) && !m.air) g.globalAlpha = .62; if (m.glove > 0) disc(x, y - .15, .72 + .06 * Math.sin(t * 14), "rgba(255,80,60,.35)");
  if ((m.fast > 0 || m.dash > 0) && Math.hypot(m.vx, m.vy) > 1) { const v = Math.hypot(m.vx, m.vy), a = m.vx / v, b = m.vy / v; g.strokeStyle = "rgba(255,255,255,.65)"; g.lineWidth = 4; for (const k of [-.28, 0, .28]) { g.beginPath(); g.moveTo(X(x - a * .6 + b * k), Y(y - .15 - b * .6 + a * k)); g.lineTo(X(x - a * 1.3 + b * k), Y(y - .15 - b * 1.3 + a * k)); g.stroke(); } }
  stand(x, y - lift, s, () => Draw.hero(look(m), t), m.spin > 0 ? t * 13 : m.air ? m.air.t * TAU : 0); g.globalAlpha = 1; if (m.cage > 0) stand(x, y, .6, () => Draw.cage(t, Math.hypot(...stick(m)) > .3 ? 1 : .2));
  if (m.shield > 0 && !(m.cage > 0)) { g.strokeStyle = "rgba(255,255,255," + (.5 + .4 * Math.sin(t * 14)) + ")"; g.lineWidth = 4; g.beginPath(); g.arc(X(x), Y(y - .2 - lift), T * .78 * m.size, 0, TAU); g.stroke(); }
  if (m.magnet > 0) { g.strokeStyle = "rgba(224,49,49,.55)"; g.lineWidth = 3; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(X(x), Y(y), T * 3.2 * (1 - ((t * 1.2 + i * .5) % 1)), 0, TAU); g.stroke(); } }
  if (names) label(m.name, X(x), Y(y + .56), Math.max(14, T * .32), m.color);
}
function lightsOut(l, t) {                               // everybody carries a lantern, and the monsters' eyes glow
  const d = dark.getContext("2d"); dark.width = cv.width >> 1; dark.height = cv.height >> 1; d.scale(DPR / 2, DPR / 2); d.fillStyle = "rgba(8,4,16,.93)"; d.fillRect(0, oy - T, W, H); d.globalCompositeOperation = "destination-out";
  const hole = (x, y, r) => { const R = T * r, q = d.createRadialGradient(X(x), Y(y), T * .6, X(x), Y(y), R); q.addColorStop(0, "#000"); q.addColorStop(.65, "rgba(0,0,0,.85)"); q.addColorStop(1, "transparent"); d.fillStyle = q; d.beginPath(); d.arc(X(x), Y(y), R, 0, TAU); d.fill(); };
  for (const m of l) if (!m.gone) hole(m.x, m.y, m.out ? 1.2 : 3.5 + .14 * Math.sin(t * 7)); if (lv.door) hole(lv.door.x, lv.door.y, 3); for (const o of loot) hole(o.x, o.y, .75); if (ev && ev.bird) hole(ev.bird.x, ev.bird.y, 1.6); g.drawImage(dark, 0, 0, W, H);
  for (const f of foes) if (f.out <= 0 && f.kind !== "boulder") for (const s of [-.16, .16]) { g.fillStyle = f.prey && dist(f, f.prey) < 5 ? "#ff5c5c" : "#ffe066"; g.beginPath(); g.ellipse(X(f.x + s), Y(f.y - .35), T * .09, T * (Math.sin(t * 2 + f.talk) > .96 ? .02 : .12), 0, 0, TAU); g.fill(); }
}
function introCard(t) {                                  // the stage, what is special there, and the newcomer among the monsters
  const q = clamp((4.2 - lv.intro) * 3, 0, 1) * clamp(lv.intro * 4, 0, 1), w = Math.min(W * .62, 980), h = Math.min(H * .5, 440), x = W / 2 - w / 2, y = H / 2 - h / 2 + 30 + (1 - q) * 60; g.save(); g.globalAlpha = q; g.fillStyle = "rgba(10,5,2,.45)"; g.fillRect(0, 0, W, H);
  g.fillStyle = INK; g.strokeStyle = WD.top === "#ffffff" ? WD.side : WD.top; g.lineWidth = 10; g.beginPath(); g.roundRect(x, y, w, h, 40); g.fill(); g.stroke(); const u = h / 100; label("المرحلة " + stageNo, W / 2, y + u * 15, u * 13, "#ffc23d"); label(WD.name, W / 2, y + u * 35, u * 21, "#fff"); g.font = font(u * 9); g.fillStyle = "#ffe1bf"; g.textAlign = "center"; g.fillText(WD.twist, W / 2, y + u * 53);
  if (lv.fresh) { const s = u * 13; g.save(); g.translate(x + w - s * 1.9, y + h - s * 1.35); g.scale(s, s); Draw.monster({ kind: lv.fresh, look: [-1, 0], v: 1 }, t); g.restore(); g.textAlign = "right"; g.fillStyle = "#ff8787"; g.font = font(u * 10); g.fillText("وحش جديد: " + FOES[lv.fresh][0], x + w - s * 3.6, y + u * 74); g.fillStyle = "#fff"; g.font = font(u * 7.5); g.fillText(FOES[lv.fresh][1], x + w - s * 3.6, y + u * 87); }
  else { g.fillStyle = "#fff"; g.font = font(u * 10); g.fillText("اسرقوا " + lv.goal + " قطعة واهربوا من الباب", W / 2, y + u * 78); } g.restore();
}
function draw() {
  const t = performance.now() / 1000, l = team(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.direction = "rtl"; g.fillStyle = WD.back; g.fillRect(0, 0, W, H); Draw.use(g);
  g.save(); if (shakeT > 0) g.translate(Math.sin(t * 90) * shakeT * 22, Math.cos(t * 77) * shakeT * 16); g.drawImage(art.floor, ox, oy, T * M.cols, T * M.rows);
  if (ev && ev.id === "disco") for (let i = 0; i < 9; i++) disc(M.cols * (.5 + .46 * Math.sin(t * 1.3 + i * 1.7)), M.rows * (.5 + .46 * Math.cos(t * 1.7 + i * 2.3)), 2.4, "hsla(" + (i * 40 + t * 160) % 360 + ",95%,60%,.28)");
  ground(t); const all = [], add = (y, fn) => all.push([y, fn]);
  for (const o of loot) { const s = Math.min(1, .4 + o.t * 3), b = Math.sin(t * 4 + o.x * 2) * .05; add(o.y, () => { flat(o.x, o.y + .28, .2, .08, "rgba(0,0,0,.28)"); at(o.x, o.y - .08 + b, .33 * s, () => Draw.icon(WD.loot)); }); }
  for (const o of things) {
    if (o.life && o.life - o.t < 2 && Math.sin(t * 18) > .2) continue; let x = o.x, y = o.y, up = 0; if (o.drop > 0) up = o.drop * 14; if (o.kind === "coin" && o.t < .5) { x = lerp(o.from[0], x, o.t * 2); y = lerp(o.from[1], y, o.t * 2); up = Math.sin(o.t * 2 * Math.PI) * 1.2; }
    add(y, () => { flat(x, o.y + .3, .26, .09, "rgba(0,0,0,.28)"); at(x, y - up + (o.kind === "banana" ? .12 : Math.sin(t * 4 + o.x) * .05), o.kind === "coin" ? .24 : o.kind === "banana" ? .34 : .4, () => Draw.icon(o.kind === "food" ? o.food : o.kind)); });
  }
  if (lv.door) add(lv.door.y, () => stand(lv.door.x, lv.door.y + .1, .62 * Math.min(1, lv.door.t * 3 + .2), () => doorArt(t)));
  if (ev && ev.bird) { const b = ev.bird; add(b.y, () => { disc(b.x, b.y, .85 + .1 * Math.sin(t * 8), "rgba(255,220,90,.35)"); stand(b.x, b.y, .52, () => Draw.chicken(true, t, b.look[0])); }); }
  for (const f of foes) if (f.kind !== "ogre" && !f.air) add(f.y, () => drawFoe(f, t)); for (const m of l) if (!m.gone && !m.air) add(m.y, () => drawMuncher(m, t, l.length > 1));
  all.sort((a, b) => a[0] - b[0]); let i = 0; const S = art.SH * DPR;
  for (let y = 0; y < M.rows; y++) { g.drawImage(art.strips, 0, y * S, art.strips.width, S, ox, Y(y) - art.h, T * M.cols, art.SH); while (i < all.length && all[i][0] < y + 1) all[i++][1](); }
  for (const f of foes) if (f.kind === "ogre" || f.air) drawFoe(f, t); for (const m of l) if (m.air && !m.gone) drawMuncher(m, t, l.length > 1);       // above the walls
  for (const p of puffs) { if (p.foe) { at(p.x, p.y, .6 * (1 + p.t), () => Draw.monster(p.foe, t), p.t * 14); continue; } g.globalAlpha = 1 - p.t / p.life; disc(p.x, p.y, p.r, p.c); } g.globalAlpha = 1; if (WD.id === "haunted") lightsOut(l, t);
  if (lv.door) for (const m of active()) { const dx = lv.door.x - m.x, dy = lv.door.y - m.y, d = Math.hypot(dx, dy); if (d > 2.5) { g.save(); g.translate(X(m.x + dx / d * 1.15), Y(m.y - .2 + dy / d * 1.15)); g.rotate(Math.atan2(dy, dx)); g.scale(T * .3, T * .3); Draw.poly([[-.6, -.7], [.9, 0], [-.6, .7]], "#69db7c", .2); g.restore(); } }
  for (const f of foes) if (f.out <= 0) bubble(f, 1.05 * f.size); for (const m of l) if (!m.gone || m.sayT > 0) bubble(m, 1.2 * m.size);
  for (const p of pops) { g.globalAlpha = Math.min(1, (1.1 - p.t) * 3); label(p.text, X(p.x), Y(p.y - .5 - p.t * 1.1), T * (p.big ? .75 : .48) * (1 + Math.max(0, .2 - p.t) * 2), p.color); } g.globalAlpha = 1; g.restore();
  if (K.phase !== "over") chips(); if (lv.intro > 0 && K.phase === "play") introCard(t);
  if (K.phase === "play" && lv.intro <= 0) {             // how angry the monsters are by now, or how long the surprise lasts
    const w = Math.min(340, W * .24), x = W / 2 - w / 2, y = H - 18, b = ev && freeze <= 0 && ev.dur > 2 ? [1 - ev.t / ev.dur, "#ffc23d"] : [lv.heat, "hsl(" + (45 - lv.heat * 45) + ",95%,55%)"]; g.fillStyle = INK; g.beginPath(); g.roundRect(x - 4, y - 4, w + 8, 18, 9); g.fill(); g.fillStyle = b[1]; g.beginPath(); g.roundRect(x, y, Math.max(8, w * clamp(b[0], 0, 1)), 10, 5); g.fill(); label(ev ? EVENTS[ev.id][0] : "غضب الوحوش", x + w + 70, y + 2, 19, "#fff");
  }
}

// ------------------------------------------------------------------ loop
let lastT = performance.now(), acc = 0;
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  if (!K.paused && M) { acc += dt; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } }
  if (M) draw();
  if (M && K.phase === "play") { const bar = $("topBar"), q = lv.door ? 1 : lv.got / lv.goal; $("bigLine").textContent = lv.door ? (lv.close > 0 ? "يقفل بعد " + Math.ceil(lv.close) : "اهربوا!") : Math.min(lv.got, lv.goal) + " / " + lv.goal; $("modeLine").textContent = "المرحلة " + stageNo + " · " + WD.name; bar.style.setProperty("--q", Math.round(q * 100) + "%"); }
  K.tick();
}
layout(); requestAnimationFrame(frame);
window.__munch = { K, get M() { return M; }, get foes() { return foes; }, get things() { return things; }, get loot() { return loot; }, get ev() { return ev; }, get lv() { return lv; }, get sp() { return sp; }, get stageNo() { return stageNo; }, set stageNo(v) { stageNo = v; }, get WD() { return WD; }, set freeze(v) { freeze = v; }, team, fireEvent, act, dash, step, draw, put, EVENTS, nextStage, openDoor, walkTo, dist,
  sim(s) { for (let i = 0; i < s * 60 && K.phase === "play"; i++) step(1 / 60); } };      // for testing
