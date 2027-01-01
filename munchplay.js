// The rules and the stages of munch.html. The maps are in munchcore.js, the 3D world in munch3d.js, cameras and display in munchview.js, players and menus in kit.js.
// Everything is counted in tiles: x to the right, y towards the viewer.
"use strict";
// ------------------------------------------------------------------ settings
const LEVELS = { easy: { pace: .43, up: .026, foes: 1.4, rage: .14 }, mid: { pace: .55, up: .03, foes: 1.9, rage: .17 }, hard: { pace: .67, up: .034, foes: 2.5, rage: .2 } };      // pace: a monster's speed next to a player's, up: added every stage, rage: added little by little during a stage
// gen: the layouts it may use (munchcore.js); twist: what is special there; loot: what is stolen there and what it is called
const WORLDS = [
  { id: "garden", name: "الحديقة المسحورة", twist: "العشب الطويل يخبّيكم من الوحوش", gen: ["hedge", "blocks"], loot: "strawberry", what: "فراولة" },
  { id: "market", name: "السوبرماركت", twist: "السيور تسحبكم معها", gen: ["aisles"], loot: "can", what: "علبة" },
  { id: "ice", name: "جبل الثلج", twist: "الأرض تزحلق!", gen: ["cave", "blocks"], loot: "cone", what: "آيس كريم" },
  { id: "volcano", name: "بطن البركان", twist: "ابعدوا عن الفتحات إذا احمرّت", gen: ["cave", "rings"], loot: "gem", what: "جوهرة" },
  { id: "haunted", name: "البيت المسكون", twist: "انطفت الأنوار، وما معكم إلا الفانوس", gen: ["rooms"], loot: "candle", what: "شمعة" },
  { id: "space", name: "محطة الفضاء", twist: "البوابات تنقلكم للجهة الثانية", gen: ["rooms", "rings"], loot: "star", what: "نجمة" },
  { id: "candy", name: "مصنع الحلويات", twist: "الجيلي ينطّطكم فوق الجدران", gen: ["blocks", "aisles"], loot: "donut", what: "دونات" },
  { id: "temple", name: "المعبد المفقود", twist: "انتبهوا من الصخرة المتدحرجة", gen: ["hedge", "rings"], loot: "coin", what: "قطعة ذهب" },
];
const FOES = { nose: ["الشمّام", "يشم ريحتكم ويلحقكم وين ما رحتم"], spider: ["أم أرجل", "تسبقكم وتقطع عليكم الطريق"], bull: ["الثور", "إذا شافكم ينطلق بخط مستقيم!"], frog: ["النطّاط", "ينط من فوق الجدران"], smoke: ["الدخّان", "يختفي ويطلع جنبكم"], ogre: ["الغول", "بطيء، بس يمشي فوق الجدران!"], king: ["ملك الغيلان", "ادعسوا على المدفع المضوي عشان يضربه!"] };
const ORDER = ["nose", "spider", "bull", "frog", "smoke", "ogre"];                              // who joins at which stage
const ITEMS = { banana: "قشرة موز", snow: "قنبلة ثلج", magnet: "مغناطيس", shoes: "جزمة صاروخية", glove: "قفاز الملاكمة", mask: "قناع وحش" }, SNACKS = ["pizza", "melon", "burger"];
const PLAN = { 3: ["loot", "keys", "king"], 5: ["loot", "keys", "gem", "loot", "king"] };         // what has to be done at each stage
const SPEED = 4.25, BODY = .34, RAGE = 75;                // tiles a second, the width of a player, seconds until the monsters are fully awake
const TALK = {
  foe: ["تعال نلعب!", "ريحتك أكل!", "وين رايح؟", "جوعااان", "وقّف شوي!", "ما راح تفلت!", "رجّع أغراضي!"], spot: ["شفتك!", "هناك!", "مسكوه!", "ها ها!"], tired: ["تعبت...", "رجولي!", "لحظة شوي"],
  scared: ["ماما!", "طعمي مر!", "كاك كاك!", "أنا نباتي!"], eat: ["لذيييذ!", "يمّي!", "زيدوني!"], cage: ["طلّعوني!", "أنا بريء!", "وين المحامي؟"], free: ["حررررية!", "رجعت لكم!", "ما قفلتوه زين!"],
  slip: ["وووووه!", "مين رمى الموز؟", "ظهري!"], burn: ["حااار!", "ناااار!", "مويه مويه!"], bump: ["وخّر!", "لو سمحت!", "طريق طريق!"], out: ["كمّلوا بدوني...", "خلصت قلوبي"], win: ["سلام!", "ما تلحقوني!", "يلا باي!"],
  king: ["مين دخل قصري؟", "بأكلكم كلكم!", "ها ها ها!", "ذهبي أنا!"], hurt: ["آآآخ!", "راسي!", "مين ضربني؟"], gem: ["صارت لي!", "هاتها!", "ما تلحقني!"],
};
let M = null, WD = WORLDS[0], worlds = [], layouts = {}, foes = [], things = [], pops = [], loot = [], sp = null, lv = null, stageNo = 0, ev = null, evBag = [], nextEv = 0, foodIn = 0, boxIn = 0, seen = new Set();
let freeze = 0, gt = 0, over = true, countdownEnd = 0, lastSec = -1, crownOf = null, crownAt = 0, shakeT = 0, beatIn = 0, beatN = 0, final = null;
const see = (w, ...a) => window.VIEW && VIEW[w] && VIEW[w](...a);
const K = makeKit({
  game: "munch", from: "stick", max: 6, side: "right", colors: ["#ff4fa3", "#35c8ff", "#ffd43b", "#51cf66", "#ff922b", "#c48bff"], store: "munchOpts3", home: window.NET_ROLE ? "home.html" : "home.html?v=1798794774",
  phoneUrl: info => (info.url.replace("phone.html", "stick.html") + "&v=1798794774"),
  defaults: { level: "easy", stages: 5, fun: "many" },
  opts: [
    { k: "level", label: "الوحوش", items: [["easy", "كسلانين"], ["mid", "جوعانين"], ["hard", "مفجوعين"]] },
    { k: "stages", label: "المراحل", items: [[3, "3 والملك"], [5, "5 والملك"], [99, "لين نخسر"]] },
    { k: "fun", label: "المفاجآت", items: [["many", "كثيرة"], ["few", "قليلة"], ["none", "بدون"]] },
  ],
  make: p => Object.assign(p, { in: { x: 0, y: 0 }, m: null, look: [0, 3, 2, 1, 4, 5][p.slot % 6] }),
  extra: p => p.m && K.phase !== "setup" ? { look: p.look, score: p.m.score, place: p.m.place, item: p.m.item || "", hearts: p.m.hearts, out: p.m.out || p.m.gone, has: p.m.key ? "key" : lv && lv.gem && lv.gem.by === p.m ? "gem" : "" } : { look: p.look },
  message(p, m) {
    if (m.t === "move") p.in = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1) };
    else if (m.t === "act") { if (!skipIntro()) act(p); } else if (m.t === "dash") { if (!skipIntro()) dash(p); } else if (m.t === "look") { p.look = clamp(m.n | 0, 0, 5); if (p.m) p.m.look = p.look; K.refresh(); }
  },
  start: () => startGame(),
  menu: () => { over = true; M = null; foes = []; final = null; see("menu"); for (const p of K.players.values()) p.m = null; },
  overlay: w => { $("topBar").style.display = w === null || w === "pause" ? "block" : "none"; },
  key(code, on) { if (!on) return; const of = n => [...K.players.values()].find(q => q.kb === n), a = code === "Enter" ? of(1) : code === "KeyG" ? of(2) : null, d = code === "ShiftRight" || code === "Space" ? of(1) : code === "KeyF" ? of(2) : null; if ((a || d) && skipIntro()) return; if (a) act(a); if (d) dash(d); },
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
  door: () => { jingle([392, 523, 659, 784, 1047], .08, "square", .09, .16); tone(110, 220, .6, "sawtooth", .08); }, port: () => tone(300, 1400, .25, "sine", .14), key: () => jingle([988, 1319, 1760], .06, "triangle", .13, .14), lock: () => { noise(.12, 2500, 500, .3); jingle([659, 988, 1319], .07, "square", .07, .14); }, shot: () => { noise(.35, 900, 80, .6); tone(120, 40, .35, "sine", .35); }, boom: () => { noise(.6, 1200, 60, .7); tone(90, 30, .6, "sine", .4); }, boing: () => { tone(180, 620, .22, "sine", .2); tone(620, 300, .2, "sine", .1, .22); },
};

// ------------------------------------------------------------------ helpers
const tell = (m, o) => { o.t = "ev"; K.tell(m.p, o); };
const pos = e => [e.x, e.y], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cellOf = e => [Math.floor(e.x), Math.floor(e.y)], keyOf = e => M.at(Math.floor(e.x), Math.floor(e.y)), mid = c => ({ x: c[0] + .5, y: c[1] + .5 });
const say = (e, list, secs = 1.5) => { e.say = Array.isArray(list) ? pick(list) : list; e.sayT = secs; };
const pop = (x, y, text, color, big) => pops.push({ x, y, text, color, t: 0, big });
const burst = (x, y, n, cols, v = 4) => see("burst", x, y, n, cols, v);
const worth = n => lv && lv.door ? n * 2 : n;             // double once the door is open
function give(m, n, x, y, big) { n = worth(n); m.score += n; if (n > 3 || big) pop(x, y, "+" + n, m.color, big); return n; }
const walkTo = (m, x, y) => { const [a, b] = cellOf(m); return M.field(a, b)[M.at(x, y)]; };       // steps from a tile to this one
function freeCell(far = 3, from = active()) {
  let best = null, bd = -1;
  for (let i = 0; i < 40; i++) { const c = pick(M.cells), q = mid(c); if (loot.some(o => dist(o, q) < .9) || things.some(o => dist(o, q) < 1) || (lv && lv.door && dist(lv.door, q) < 1.5) || (lv && lv.gate && dist(lv.gate, q) < 1.6) || (lv && lv.guns.some(o => dist(o, q) < 1.2))) continue; const d = from.length ? Math.min(...from.map(m => dist(m, q))) : 99; if (d > far) return q; if (d > bd) { bd = d; best = q; } }
  return best || mid(pick(M.cells));
}
const put = (kind, x, y, o) => { const q = Object.assign({ kind, x, y, t: 0 }, o); things.push(q); return q; };
const hidden = m => sp.grass.has(keyOf(m));              // the long grass

// ------------------------------------------------------------------ the thieves
function newMuncher(p) {
  return { p, name: p.name, color: p.color, slot: p.slot, look: p.look, keys: 0, held: 0, shots: 0, score: 0, place: 1, hearts: 3, x: 1.5, y: 1.5, vx: 0, vy: 0, face: 1, up: false, run: 0, item: null, taken: 0, foods: 0, cages: 0, hunted: 0, bites: 0, gold: 0, saved: 0, first: 0, stage: 1 };
}
function resetMuncher(m, c) { Object.assign(m, { x: c.x, y: c.y, vx: 0, vy: 0, cage: 0, shield: 3, glove: 0, giant: 0, fast: 0, magnet: 0, dizzy: 0, spin: 0, dash: 0, dashCd: 0, air: null, port: 0, sayT: 0, size: 1, chain: 0, chainT: 0, near: 0, mask: 0, key: false, cheer: 0, out: false, gone: false, bumpAt: -9, wig: 0 }); }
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
function letGo(m, away) {                                 // what somebody carried falls next to them; after a cage the jewel jumps away, so that nobody runs into the same monsters
  const far = () => mix(M.cells).slice(0, 40).map(mid).reduce((a, b) => { const v = q => Math.min(6, dist(q, m)) + Math.min(5, ...foes.map(f => dist(f, q))) - Math.max(0, dist(q, m) - 8); return v(b) > v(a) ? b : a; }), l = () => { const q = M.cells.map(mid).filter(q => { const d = dist(q, m); return d > .8 && d < 2.4; }); return q.length ? pick(q) : { x: m.x, y: m.y }; };
  if (m.key) { m.key = false; const q = l(); put("key", q.x, q.y, { from: [m.x, m.y] }); } if (lv && lv.gem && lv.gem.by === m) { const q = away ? far() : l(); Object.assign(lv.gem, { by: null, x: q.x, y: q.y, t: 0, safe: .5, from: [m.x, m.y] }); }
}
function caught(m, why, by) {                            // caught: into the cage, one heart gone, and some of the loot with it
  if (m.cage > 0 || m.shield > 0 || m.giant > 0 || m.air || !alive(m)) return false;
  const lost = Math.min(m.score, clamp(Math.round(m.score * .12), 4, 25)); m.score -= lost; m.cages++; letGo(m, true); m.cage = 4; m.mask = 0; m.glove = m.fast = m.magnet = m.dizzy = m.spin = m.dash = 0; m.vx = m.vy = 0;
  if (!by) m.hearts--; shakeT = .35; say(m, TALK.cage); sfx.cage(); burst(m.x, m.y, 24, [m.color, "#fff4e4", "#ffc23d"], 6); if (lost) pop(m.x, m.y - .6, "-" + lost, "#ff8787", true);
  if (by) { const n = give(by, Math.max(5, lost), by.x, by.y, true); by.bites++; tell(by, { k: "good", text: "ضربت " + m.name + "! +" + n }); } else if (lost) spill(m, lost);
  if (m.hearts <= 0) { m.out = true; m.cage = 0; say(m, TALK.out, 2.5); tell(m, { k: "out", text: why + " خلصت قلوبك. ترجع المرحلة الجاية" }); burst(m.x, m.y, 30, ["#fff", m.color], 7); } else tell(m, { k: "egg", text: why });
  VO.say("bad", { chance: .4, every: 25 }); return true;
}
function letOut(m, friend) { m.cage = 0; m.shield = 3; say(m, TALK.free); sfx.free(); burst(m.x, m.y, 16, ["#adb5bd", "#fff"], 5); tell(m, { k: "hatch", text: friend ? friend.name + " فكّك! اهرب" : "طلعت! اهرب" }); }
function spinOut(m, why, list) { if (m.shield > 0 || m.giant > 0 || m.cage > 0 || m.air) return false; m.spin = 1.1; m.dizzy = 0; if (lv && lv.gem && lv.gem.by === m) letGo(m); say(m, list); sfx.slip(); tell(m, { k: "spin", text: why }); return true; }
const can = p => p.m && alive(p.m) && K.phase === "play" && !K.paused && freeze <= 0 && !(p.m.cage > 0) && !p.m.air && !(p.m.spin > 0);
function dash(p) {                                       // the blue button: a short burst of speed
  const m = p.m; if (!can(p) || m.dashCd > 0) return; let [x, y] = stick(m), d = Math.hypot(x, y); if (d < .1) { x = m.face; y = 0; d = 1; }
  m.dash = .24; m.dashCd = 3; m.dx = x / d; m.dy = y / d; sfx.dash(); burst(m.x, m.y, 8, ["#fff", m.color], 3); tell(m, { k: "dash", ms: 3000 });
}
function act(p) {                                        // the yellow button: whatever was in the box
  const m = p.m; if (!can(p) || !m.item) return; const it = m.item; m.item = null; tell(m, { k: "used" });
  if (it === "banana") { put("banana", m.x, m.y, { from: m, life: 30 }); tone(500, 300, .12, "triangle", .12); }
  else if (it === "snow") { see("ice", m.x, m.y, 4.2); sfx.freeze(); say(m, "برررد!"); if (lv.boss && dist(lv.boss, m) < 4.6) lv.boss.ko = Math.max(lv.boss.ko, 1.6); for (const f of foes) if (f.kind !== "boulder" && !f.air && dist(f, m) < 4.2) { f.ice = 3.5; f.rush = null; f.wind = 0; } for (const q of active()) if (q !== m && dist(q, m) < 2.6) spinOut(q, m.name + " جمّدك!", ["برررد!"]); }
  else if (it === "magnet") { m.magnet = 6; sfx.magnet(); }
  else if (it === "mask") { m.mask = 7; sfx.magnet(); say(m, "أنا وحش مثلكم!"); }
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
  for (const k of ["shield", "glove", "giant", "fast", "magnet", "dizzy", "spin", "sayT", "dashCd", "port", "chainT", "mask"]) m[k] = Math.max(0, m[k] - dt); if (!m.chainT) m.chain = 0;
  if (!alive(m)) return; m.size += ((m.giant > 0 ? 1.6 : 1) - m.size) * Math.min(1, dt * 6); const [sx, sy] = stick(m), push = Math.hypot(sx, sy);
  if (m.cage > 0) {                                      // shaking the stick breaks the lock sooner, a friend breaks it at once
    const a = push > .3 ? Math.round(Math.atan2(sy, sx) / (Math.PI / 2)) : 9; if (a !== 9 && a !== m.wig) { m.wig = a; m.cage -= .24; tone(1500, 900, .04, "square", .05); }
    m.cage -= dt; if (m.cage <= 0) letOut(m); return;
  }
  if (m.air) { m.air.t += dt / .62; const q = Math.min(1, m.air.t); m.x = lerp(m.air.a.x, m.air.b.x, q); m.y = lerp(m.air.a.y, m.air.b.y, q); if (q >= 1) { m.air = null; m.shield = Math.max(m.shield, .5); burst(m.x, m.y, 10, ["#fff", "#ff8fb8"], 3); } return; }
  const top = SPEED * (m.fast > 0 ? 1.55 : 1) * (m.glove > 0 ? 1.1 : 1) * (ev && ev.id === "turbo" ? 1.45 : 1) * (m.key || (lv.gem && lv.gem.by === m) ? .95 : 1); let tx = sx * top, ty = sy * top;
  if (m.spin > 0) tx = ty = 0; if (m.dash > 0) { m.dash -= dt; tx = m.dx * SPEED * 2.7; ty = m.dy * SPEED * 2.7; m.vx = tx; m.vy = ty; if (Math.random() < .5) see("puff", m.x, m.y); }
  const grip = WD.id === "ice" ? (push > .1 ? 2.6 : 1.3) : m.spin > 0 ? 3 : 16, k = Math.min(1, grip * dt); m.vx += (tx - m.vx) * k; m.vy += (ty - m.vy) * k;
  const b = sp.belts.get(keyOf(m)), r = BODY * Math.min(1.25, m.size); slide(m, m.vx + (b ? b[0] * 2.3 : 0), m.vy + (b ? b[1] * 2.3 : 0), dt, r);
  const v = Math.hypot(m.vx, m.vy); if (push > .1) { if (Math.abs(sx) > .25) m.face = Math.sign(sx); m.up = sy < -.75; } m.run = v > .5 && push > .1 ? m.run + dt * v * 4 : 0;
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
const pace = f => { const L = LEVELS[K.opts.level]; return Math.min(1.04, L.pace - (stageNo === 1 ? .05 : 0) + L.up * (stageNo - 1) + L.rage * lv.heat + (lv.door ? .06 : 0) - (lv.kind === "gem" ? .08 : 0) - (team().length < 2 ? .03 : 0)) * SPEED * ({ ogre: .62, smoke: .9, frog: .92, bull: .95 }[f.kind] || 1); };
function prey(f) {                                       // who this monster is after: the nearest, but not all of them after the same one
  let best = null, bd = 1e9; const [x, y] = cellOf(f);
  for (const m of active()) {
    if (m.cage > 0 || m.air || m.mask > 0 || (m.shield > 0 && !strong(m)) || (hidden(m) && dist(m, f) > 1.7)) continue;
    const d = (f.kind === "ogre" ? dist(m, f) : walkTo(m, x, y)) + foes.filter(q => q !== f && q.prey === m).length * 4 - (m === crownOf ? 2 : 0) - (m.key || (lv.gem && lv.gem.by === m) ? 5 : 0); if (d < bd) { bd = d; best = m; }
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
    if (f.rush) { const x = f.x, y = f.y; f.look = f.rush; f.v = 1; f.x += f.rush[0] * v * 2.1 * dt; f.y += f.rush[1] * v * 2.1 * dt; const hit = M.push(f, .34); if (Math.random() < .5) see("puff", f.x, f.y); if ((hit && Math.hypot(f.x - x, f.y - y) < v * 2.1 * dt * .5) || (f.rushT += dt) > 1.7) { f.rush = null; f.ko = hit ? 1.5 : .3; f.skill = rnd(2.5, 4); if (hit) { sfx.slam(); shakeT = .3; say(f, ["راسي!", "مين حط الجدار؟"]); } } return; }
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
  const n = give(m, 15, f.x, f.y, true); m.hunted++; say(m, ["بااام!", "طاااخ!", "إلى القمر!"]); f.out = 4.5; f.air = null; f.rush = null; sfx.hunt(); shakeT = .25; burst(f.x, f.y, 26, ["#fff", "#ffc23d", m.color], 7); see("fly", f);
  tell(m, { k: "good", text: "طيّرت " + FOES[f.kind][0] + "! +" + n }); VO.say("good", { chance: .4, every: 30 });
}

// ------------------------------------------------------------------ surprises: [title, line under it, seconds]
const EVENTS = {
  disco: ["ديسكو!", "الوحوش يرقصون وما يمسكونكم", 6], flip: ["التحكم مقلوب!", "اليمين يسار واليسار يمين", 6], chicken: ["الوحوش صاروا دجاج!", "امسكوهم بسرعة", 7], rain: ["مطر أكل!", "اجمعوا اللي تقدرون عليه", 7],
  swap: ["تبديل أماكن!", "مين أنا؟ وين أنا؟", 1.5], giant: ["عملاق!", "", 8], gold: ["الدجاجة الذهبية!", "اللي يمسكها ياخذ 30 نقطة", 13], turbo: ["سرعة مجنونة!", "امسكوا المقبض زين", 7],
};
// what happens in the middle of a level is said by a small notice over the upper bar (news.js): the map stays free. The big words only come when nobody can move
function shout(text, sub, ms, color = "#ffc23d") { News(text, sub, ms + 1400, color, "bar"); K.send({ t: "ev", k: "event", text }); sfx.event(); }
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
  if (!ev) { if (K.opts.fun !== "none" && !lv.door && lv.kind !== "king" && (nextEv -= dt) < 0) fireEvent(); return; }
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
  if ((boxIn -= dt) < 0) { boxIn = rnd(7, 10) / Math.max(1, team().length * .5); if (things.filter(o => o.kind === "box").length < 2 + team().length) { const c = freeCell(); put(Math.random() < (team().length < 2 ? .3 : .16) && active().some(m => m.hearts < 3) ? "heart" : "box", c.x, c.y, { life: 25 }); } }
  const l = active().filter(m => !m.cage && !m.air);
  for (const o of loot) {
    o.t += dt; for (const m of l) if (dist(m, o) < .62 * Math.max(1, m.size * .9)) {
      o.gone = true; m.taken++; if (lv.kind === "loot") lv.got++; m.chain++; m.chainT = 1.6; give(m, 2 + (m.chain >= 8 ? 1 : 0), o.x, o.y); if (m.chain === 8) { pop(m.x, m.y - .8, "سلسلة!", "#ffc23d", true); say(m, "ما أحد يوقفني!"); } sfx.loot(m); burst(o.x, o.y, 6, ["#fff", "#ffc23d"], 3); tell(m, { k: "loot" }); break;
    }
  }
  if (loot.some(o => o.gone)) { loot = loot.filter(o => !o.gone); while (loot.length < lv.spread) { const c = freeCell(3.5); loot.push({ x: c.x, y: c.y, t: 0 }); } if (lv.kind === "loot" && !lv.door && lv.got >= lv.goal) openDoor(); }
  for (const o of things) {
    o.t += dt; if (o.drop > 0) { o.drop -= dt; continue; } if (o.life && o.t > o.life) { o.gone = true; continue; }
    for (const m of l) {
      if (dist(m, o) > .68) continue;
      if (o.kind === "banana") { if ((o.from === m && o.t < 1.2) || !spinOut(m, "زلقت بقشرة موز!", TALK.slip)) continue; o.gone = true; m.dizzy = 2.4; if (o.from !== m) { say(o.from, "هههههه!"); give(o.from, 5, o.from.x, o.from.y, true); } break; }
      if ((o.kind === "coin" || o.kind === "key") && o.t < .5) continue;
      if (o.kind === "key") { if (m.key || lv.door) continue; m.key = true; o.gone = true; sfx.key(); say(m, "المفتاح معي!"); tell(m, { k: "good", text: "معك مفتاح! وصّله للباب" }); burst(o.x, o.y, 12, ["#ffc23d", "#fff"], 4); break; }
      if (o.kind === "box") { if (m.item) continue; m.item = pick(Object.keys(ITEMS)); sfx.box(); pop(o.x, o.y, ITEMS[m.item], "#ffc23d"); tell(m, { k: "item", item: m.item }); }
      else if (o.kind === "heart") { m.hearts < 3 ? m.hearts++ : give(m, 10, o.x, o.y); sfx.free(); pop(o.x, o.y, "قلب!", "#ff4d6d"); tell(m, { k: "good", text: "قلب زيادة!" }); }
      else if (o.kind === "food") { give(m, 8, o.x, o.y); m.foods++; say(m, TALK.eat, 1); sfx.food(); burst(o.x, o.y, 12, ["#ffc23d", "#ff8fb8", "#fff"], 4); tell(m, { k: "food" }); }
      else if (o.kind === "coin") { m.score += o.n; pop(o.x, o.y, "+" + o.n, "#ffc23d"); tone(1100, 1700, .1, "triangle", .1); }
      o.gone = true; break;
    }
    if (o.kind === "banana" && !o.gone) for (const f of foes) if (f.kind !== "boulder" && f.kind !== "ogre" && f.out <= 0 && !f.air && f.ko <= 0 && dist(f, o) < .6) { o.gone = true; f.ko = 3; f.rush = null; say(f, TALK.slip); sfx.slip(); give(o.from, 5, o.x, o.y, true); break; }
  }
  things = things.filter(o => !o.gone);
  for (const q of sp.vents) {                            // the fire: glows first, then burns
    const was = q.t; q.t = (q.t + dt) % 5.4; if (was < 4.4 && q.t >= 4.4 && l.some(m => dist(m, q) < 5)) sfx.fire(); if (q.t < 4.4) continue; if (Math.random() < .4) see("flame", q.x, q.y);
    for (const m of l) if (dist(m, q) < .62 && m.spin <= 0 && spinOut(m, "احترقت!", TALK.burn)) { const n = Math.min(m.score, 6); m.score -= n; if (n) { spill(m, n); pop(m.x, m.y, "-" + n, "#ff8787"); } } for (const f of foes) if (f.kind !== "ogre" && f.out <= 0 && f.ko <= 0 && !f.air && dist(f, q) < .6) { f.ko = 2; f.rush = null; say(f, TALK.burn); }
  }
}
function openDoor() {                                    // enough was stolen: the way out opens and everything wakes up
  const l = active(), c = mix(M.cells.filter(c => !M.free(c[0], c[1] - 1))).slice(0, 80).map(mid), far = q => Math.min(...l.map(m => walkTo(m, ...cellOf(q)))), q = lv.gate || (l.length ? c.reduce((a, b) => far(b) > far(a) ? b : a) : c[0]);
  lv.door = { x: q.x, y: q.y, t: 0 }; ev = null; freeze = 1.1; for (const f of foes) { f.tired = 0; f.run = 0; } sfx.door(); see("door"); if (lv.kind !== "king") shout("انفتح الباب!", "النقاط دبل... والوحوش عصّبت!", 1500, "#69db7c"); $("topBar").classList.add("hot"); VO.say("ten", { chance: .6, every: 30 });
}
function stepDoor(dt) {
  const d = lv.door; if (!d) return; d.t += dt; const l = active();
  for (const m of l) if (!m.cage && !m.air && dist(m, d) < .75) {
    const n = [25, 18, 12, 8, 6, 5][lv.exits++] || 5; if (lv.exits === 1) m.first++; let more = 0; if (lv.gem && lv.gem.by === m) { more = 25; lv.gem.out = true; lv.gem.by = null; } m.gone = true; m.score += n + more; if (more) pop(d.x, d.y - 1.4, "والجوهرة معه! +25", "#8ff3ff", true); pop(d.x, d.y - .6, "+" + n, m.color, true); say(m, TALK.win); sfx.free(); burst(d.x, d.y, 26, [m.color, "#fff", "#69db7c"], 7); tell(m, { k: "good", text: lv.exits === 1 ? "أول من هرب! +" + n : "هربت! +" + n });
    if (lv.exits === 1 && l.length > 1) { lv.close = 12; shout(m.name + " هرب!", "الباب يقفل بعد 12 ثانية", 1300, m.color); }
  }
  if (lv.close > 0) { const was = lv.close; lv.close -= dt; if (Math.ceil(was) !== Math.ceil(lv.close) && lv.close < 5) sfx.tick(); }
}
function meet() {                                        // who ran into whom
  const l = active();
  for (const m of l) for (const f of foes) {
    if (m.cage > 0 || m.air || m.mask > 0 || f.kind === "boulder" || f.out > 0 || f.wait > 0 || f.ice > 0 || (f.kind === "smoke" && f.wind > 0) || (f.air && f.air.t < .85) || (ev && ev.id === "disco") || dist(m, f) > .3 + .34 * (m.size + f.size) / 2 + (f.kind === "ogre" ? .2 : 0)) continue;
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
    let d = 99; if (!m.cage && !strong(m) && !scared()) for (const f of foes) if (f.kind !== "boulder" && f.out <= 0 && f.wait <= 0 && f.ice <= 0 && f.ko <= 0 && f.prey === m) d = Math.min(d, dist(m, f)); if (lv.boss && !lv.boss.dead && !m.cage && lv.boss.ko <= 0) d = Math.min(d, dist(m, lv.boss) - .8);
    const n = d < 2.2 ? 2 : d < 4.2 ? 1 : 0; m.scared = n === 2; worst = Math.max(worst, n); if (n !== m.near) { m.near = n; tell(m, { k: "near", n }); }
  }
  if ((beatIn -= dt) < 0) {                              // the drum follows the chase
    beatIn = (.62 - .16 * lv.heat - .1 * worst - (lv.door ? .1 : 0)) / 2; beatN++; const bass = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49][(beatN >> 1) % 8]; if (beatN % 2 === 0) { tone(bass * 2, bass, .13, "sine", .2); noise(.04, 200, 80, .12); } else if (worst || lv.door) tone(bass * 4, bass * 4, .07, "square", .025);
  }
}

// ------------------------------------------------------------------ the missions: keys for a locked gate, one big jewel, and the king of the ogres
function stepKeys() {
  const g = lv.gate; if (!g || lv.door) return; for (const m of active()) if (m.key && !m.cage && !m.air && dist(m, g) < .95) { m.key = false; m.keys++; lv.got++; const n = give(m, 15, g.x, g.y, true); m.cheer = 1.2; sfx.lock(); burst(g.x, g.y, 22, ["#ffc23d", "#fff"], 5); tell(m, { k: "good", text: "فتحت قفل! +" + n }); say(m, ["قفل وانفتح!", "تفضّلوا!"]); if (lv.got >= lv.goal) openDoor(); else pop(g.x, g.y - 1.3, "باقي " + (lv.goal - lv.got), "#ffc23d"); break; }
}
function stepGem(dt) {
  const o = lv.gem; if (!o || o.out) return; o.t += dt; o.safe = Math.max(0, o.safe - dt); const l = active().filter(m => !m.cage && !m.air && !(m.spin > 0));
  if (o.by) {
    const h = o.by; o.x = h.x; o.y = h.y; if (!lv.door) { h.held += dt; lv.got = Math.min(lv.goal, lv.got + dt); if ((o.pay -= dt) < 0) { o.pay = .7; h.score++; tone(1300 + (o.n++ % 5) * 120, 1700, .05, "triangle", .05); } if (lv.got >= lv.goal) openDoor(); }
    for (const m of l) if (m !== h && o.safe <= 0 && dist(m, h) < .95 && !(h.shield > 1)) { Object.assign(o, { by: m, safe: 1.4, t: 0 }); say(m, TALK.gem); say(h, ["رجّعها!", "لااا!", "حرامي!"]); sfx.key(); tell(m, { k: "good", text: "خطفت الجوهرة! اهرب" }); tell(h, { k: "spin", text: m.name + " خطفها منك!" }); burst(m.x, m.y, 18, ["#8ff3ff", "#fff"], 5); break; }
  } else if (o.t > .55) { const m = l.filter(m => dist(m, o) < .85).sort((a, b) => dist(a, o) - dist(b, o))[0]; if (m) { Object.assign(o, { by: m, safe: 1, pay: .7 }); m.shield = Math.max(m.shield, 1); say(m, TALK.gem); sfx.key(); tell(m, { k: "good", text: "الجوهرة معك! الكل وراك" }); burst(o.x, o.y, 18, ["#8ff3ff", "#fff"], 5); } }
}
const newBoss = n => Object.assign({ kind: "king", hp: n, max: n, look: [0, 1], wait: 1.4, ko: 0, hurt: 0, wind: 0, air: null, mark: null, skill: rnd(3.5, 5), tired: 0, run: 0, bump: 0, sayT: 0, talk: 2, v: 0, size: 2.4, dead: 0, prey: null }, mid(M.near(M.cols >> 1, 2)));
function light() {                                       // the next cannon that may be fired: far from the king, and never the same one twice
  const b = lv.boss, l = lv.guns.filter(o => !o.on && o !== lv.lastGun).sort((p, q) => dist(q, b) - dist(p, b)); if (l.length) pick(l.slice(0, 2)).on = true; sfx.box();
}
function stepBoss(dt) {
  const b = lv.boss; if (!b) return; b.sayT = Math.max(0, b.sayT - dt); b.hurt = Math.max(0, b.hurt - dt); b.v = 0;
  for (const o of lv.shots) { o.t += dt / .6; if (o.t >= 1 && !o.gone) { o.gone = true; if (!b.dead) hitBoss(o.by); } } lv.shots = lv.shots.filter(o => !o.gone);
  if (b.dead) { b.dead += dt; if (!lv.door && b.dead > 2.2) openDoor(); return; }
  for (const m of active()) if (!m.cage && !m.air) for (const o of lv.guns) if (o.on && dist(m, o) < .7) { o.on = false; o.fired = gt; lv.lastGun = o; lv.shots.push({ x: o.x, y: o.y, t: 0, by: m }); sfx.shot(); shakeT = Math.max(shakeT, .15); see("shot", o); tell(m, { k: "good", text: "نار!" }); break; }
  if (lv.relight > 0 && (lv.relight -= dt) <= 0) light();
  if (b.wait > 0) { b.wait -= dt; return; } if (b.ko > 0) { b.ko -= dt; b.wind = 0; b.mark = null; return; } if (ev && ev.id === "disco") return;
  if ((b.talk -= dt) < 0) { b.talk = rnd(6, 10); say(b, TALK.king); }
  const near = m => dist(m, b), l = active().filter(m => !m.cage && !m.air && !(m.mask > 0) && !(m.shield > 0) && !(hidden(m) && near(m) > 2)), m = b.prey = l.sort((p, q) => near(p) - near(q))[0] || null;
  const rest = { easy: 2, mid: .8, hard: 0 }[K.opts.level], slam = r => { sfx.boom(); shakeT = .5; see("slam", b.x, b.y, r); for (const q of active()) if (!q.air && dist(q, b) < r) caught(q, "ملك الغيلان دعسك!"); for (const f of foes) if (f.kind !== "boulder" && f.out <= 0 && !f.air && dist(f, b) < r) { f.ko = 2; f.rush = null; } };
  if (b.air) { b.air.t += dt / .75; const q = Math.min(1, b.air.t); b.x = lerp(b.air.a.x, b.air.b.x, q); b.y = lerp(b.air.a.y, b.air.b.y, q); if (q >= 1) { b.air = null; b.mark = null; slam(1.55); b.tired = 1.5; b.skill = rnd(4, 6) + rest; } return; }
  if (b.wind > 0) { b.wind -= dt; if (b.wind <= 0) { if (b.leap) { b.air = { a: { x: b.x, y: b.y }, b: b.leap, t: 0 }; sfx.jump(); } else { b.mark = null; slam(2.05); b.tired = 1.7; b.skill = rnd(4, 6) + rest; } } return; }
  if (b.tired > 0) { b.tired -= dt; return; } if (!m) { if (!b.go || dist(b, b.go) < .5) b.go = mid(pick(M.cells)); return walk(b, b.go, dt, .5); }
  b.skill -= dt; const d = near(m); if (b.skill < 0) {                             // a warning circle first: there is always time to get out of it
    const slow = { easy: 1.25, mid: 1.05, hard: .85 }[K.opts.level]; if (d < 2.2) { b.leap = null; b.mark = { x: b.x, y: b.y, r: 2.05, t0: slow }; b.wind = slow; say(b, "بدعسكم!", 1); sfx.roar(); return; }
    if (d < 9) { b.leap = { x: m.x, y: m.y }; b.mark = { x: m.x, y: m.y, r: 1.55, t0: slow + .75 }; b.wind = slow; say(b, "جاااي!", 1); sfx.roar(); return; }
  }
  walk(b, m, dt, 1);
  if (dist(m, b) < 1.02 && caught(m, "ملك الغيلان مسكك!")) { say(b, ["عشاي!", "ها ها ها!"]); b.tired = 2.4; }
}
function walk(b, to, dt, k) { const d = dist(to, b) || 1, v = SPEED * ({ easy: .3, mid: .4, hard: .5 }[K.opts.level] + .14 * (1 - b.hp / b.max) + .1 * lv.heat) * k; b.look = [(to.x - b.x) / d, (to.y - b.y) / d]; b.v = 1; b.x += b.look[0] * v * dt; b.y += b.look[1] * v * dt; if ((b.bump += dt * 1.7) > 1) { b.bump = 0; shakeT = Math.max(shakeT, .1); tone(64, 40, .18, "sine", .26); } }
function hitBoss(m) {
  const b = lv.boss; b.hp--; lv.got++; b.hurt = .5; b.air = null; b.mark = null; b.wind = 0; b.ko = 2; b.skill = rnd(3, 4.5); m.shots++; m.cheer = 1.2; const n = give(m, 20, b.x, b.y - 1, true); sfx.boom(); shakeT = .55; say(b, TALK.hurt); burst(b.x, b.y, 40, ["#ff7a1a", "#ffc23d", "#fff"], 9); tell(m, { k: "good", text: "ضربت الملك! +" + n }); see("hurt");
  const l = M.cells.map(mid).filter(q => { const d = dist(q, b); return d > 1.2 && d < 4; }); for (const c of mix(l).slice(0, 5)) put("coin", c.x, c.y, { n: 3, life: 12, from: [b.x, b.y] });
  if (b.hp > 0) { lv.relight = 2.6; if (b.hp === Math.ceil(b.max / 2)) { foes.push(Object.assign(newFoe(pick(ORDER.slice(0, 4)), 1))); shout("الملك عصّب!", "نادى وحش زيادة", 1200, "#ff8787"); } return; }
  b.dead = .01; b.ko = 0; ev = null; for (const o of lv.guns) o.on = false; for (const f of foes) if (f.kind !== "boulder") f.ko = 5; freeze = .9; sfx.win(); shout("هزمتوا الملك!", "لمّوا ذهبه، والباب بينفتح", 1700, "#ffc23d"); VO.say("good", { must: true });
  for (const c of mix(M.cells).slice(0, 16 + 5 * team().length)) put("coin", c[0] + .5, c[1] + .5, { n: 3, life: 30, drop: rnd(.2, 2), from: [b.x, b.y] });
}

// ------------------------------------------------------------------ a game is a row of stages, each in another world
let wonT = 0;
const kindOf = n => (PLAN[K.opts.stages] || ["loot", "keys", "gem", "loot", "king"])[(n - 1) % (PLAN[K.opts.stages] || [1, 2, 3, 4, 5]).length];
const TODO = {                                           // the mission in one line: on the TV before the stage, and short above the count
  loot: () => ["اسرقوا " + lv.goal + " " + WD.what, "وبعدها اهربوا من الباب"], keys: () => ["وصّلوا " + lv.goal + " مفاتيح للباب المقفول", "كل واحد يشيل مفتاح واحد"], gem: () => ["امسكوا الجوهرة الكبيرة", "كل لحظة معكم نقاط، والكل يخطفها"], king: () => ["ادعسوا على المدفع المضوي", "كل طلقة تضرب ملك الغيلان"],
};
function skipIntro() { if (K.phase !== "play" || !lv || !(lv.intro > 0)) return false; if (lv.intro > 1 && lv.long - lv.intro > .9) lv.intro = 1; return true; }
function startGame() {
  over = false; stageNo = 0; worlds = []; layouts = {}; evBag = []; seen = new Set(); crownOf = null; gt = 0; final = null; $("msg").classList.remove("event"); for (const p of K.ordered()) { p.in = { x: 0, y: 0 }; p.m = newMuncher(p); }
  VO.stop(); VO.say("start", { must: true }); nextStage(); K.phase = "play"; K.overlay(null); K.refresh();
}
function nextStage(want, lay, kind) {
  stageNo++; if (!worlds.length) { worlds = mix(WORLDS); if (stageNo === 1) { const i = worlds.findIndex(w => w !== WD && "garden market space candy".includes(w.id)); worlds.push(...worlds.splice(i, 1)); } else if (worlds[worlds.length - 1] === WD) worlds.reverse(); } WD = want ? WORLDS.find(w => w.id === want) : worlds.pop(); kind = kind || kindOf(stageNo);
  const l = team(), n = l.length, big = n > 4 ? 2 : n > 2 ? 1 : 0, [c, r] = [[17, 11], [19, 11], [23, 13]][big], gen = kind === "king" ? "blocks" : lay || WD.gen.filter(q => q !== layouts[WD.id])[0] || WD.gen[0]; layouts[WD.id] = WD.gen.length > 1 && Math.random() < .5 && !lay ? pick(WD.gen) : gen;
  M = makeMap(kind === "king" ? "blocks" : layouts[WD.id], c, r); things = []; loot = []; pops = []; foes = []; ev = null; nextEv = K.opts.fun === "many" ? rnd(13, 17) : rnd(20, 26); foodIn = 4; boxIn = 1.5; shakeT = 0; freeze = 0;
  lv = { kind, goal: 16 + 12 * n + 4 * Math.min(stageNo, 6), got: 0, spread: 7 + n * 4, heat: 0, t: 0, door: null, gate: null, gem: null, boss: null, guns: [], shots: [], relight: 0, exits: 0, close: 0, end: 0, intro: 5.4, long: 5.4, fresh: null };
  const home = mid(M.near(c >> 1, (r >> 1) + (kind === "king" ? 2 : 0))), start = M.cells.map(mid).sort((a, b) => dist(a, home) - dist(b, home)); l.forEach((m, i) => { m.hearts = l.length < 2 || stageNo === 1 ? 3 : clamp(m.hearts + 1, K.opts.level === "easy" ? 2 : 1, 3); m.stage = stageNo; resetMuncher(m, start[i * 2]); }); lv.home = home;
  sp = { grass: new Set(), belts: new Map(), vents: [], ports: [], pads: new Set() }; const far = M.cells.filter(q => dist(mid(q), home) > 2.6), some = (a, b, d) => [a, b, d][big];
  if (kind === "keys") {                                 // a gate against the far wall, and the keys as far from it as they can be
    const walls = mix(M.cells.filter(q => !M.free(q[0], q[1] - 1))), G = walls.reduce((a, b) => dist(mid(b), home) > dist(mid(a), home) ? b : a); lv.gate = mid(G); lv.goal = some(3, 4, 5); lv.spread = Math.round(lv.spread * .6);
    const f = M.field(G[0], G[1]), set = []; for (let k = 0; k < lv.goal; k++) { const q = mix(M.cells).slice(0, 50).reduce((a, b) => { const v = e => Math.min(f[M.at(e[0], e[1])], 11) + 2 * Math.min(6, ...set.map(o => dist(mid(e), mid(o)))); return v(b) > v(a) ? b : a; }); set.push(q); put("key", q[0] + .5, q[1] + .5, {}); }
  }
  if (kind === "gem") { const q = mid(mix(far).slice(0, 30).reduce((a, b) => dist(mid(b), home) > dist(mid(a), home) ? b : a)); lv.gem = { x: q.x, y: q.y, by: null, t: 0, safe: 0, pay: .7, n: 0 }; lv.goal = n > 1 ? 40 : 28; lv.spread = Math.round(lv.spread * .6); }
  if (kind === "king") {
    lv.goal = 4 + (n > 1 ? 1 : 0) + (n > 3 ? 1 : 0) + (K.opts.level === "hard" ? 1 : 0); lv.boss = newBoss(lv.goal); lv.spread = Math.round(lv.spread * .5); const w = mix(M.cells.filter(q => !M.free(q[0], q[1] - 1) && dist(mid(q), lv.boss) > 2.5));
    for (let k = 0; k < some(4, 5, 6); k++) { const q = w.filter(e => !lv.guns.some(o => dist(o, mid(e)) < 1)).reduce((a, b) => { const v = e => Math.min(99, ...lv.guns.map(o => dist(o, mid(e)))) + dist(mid(e), home) * .1; return v(b) > v(a) ? b : a; }); lv.guns.push(Object.assign(mid(q), { on: false, fired: -9 })); } light(); if (n > 2) light();
  }
  const busy = q => (lv.gate && dist(lv.gate, mid(q)) < 1.6) || lv.guns.some(o => dist(o, mid(q)) < 1.2), spots = mix(far.filter(q => !busy(q)));
  if (WD.id === "garden") for (const s of spots.slice(0, some(4, 6, 8))) for (const q of M.cells) if (Math.hypot(q[0] - s[0], q[1] - s[1]) < 1.5) sp.grass.add(M.at(q[0], q[1]));
  if (WD.id === "market") for (let k = 0, m = 0; k < 60 && m < some(3, 4, 6); k++) { const s = pick(M.cells), d = pick(DIRS), run = [s]; while (M.free(run[run.length - 1][0] + d[0], run[run.length - 1][1] + d[1]) && run.length < 7) { const e = run[run.length - 1]; run.push([e[0] + d[0], e[1] + d[1]]); } if (run.length < 4 || run.some(q => sp.belts.has(M.at(q[0], q[1])) || busy(q))) continue; m++; for (const q of run) sp.belts.set(M.at(q[0], q[1]), d); }
  if (WD.id === "volcano") for (const q of spots.slice(0, some(6, 10, 15))) sp.vents.push(Object.assign(mid(q), { t: rnd(0, 4) }));
  if (WD.id === "space") for (const c0 of ["#51ffbf", "#ff8fb8"].concat(big > 1 ? ["#ffe066"] : [])) { const a = pick(spots.filter(q => q[0] < c * .35)) || pick(far), b = pick(spots.filter(q => q[0] > c * .65)) || pick(far), A = Object.assign(mid(a), { c: c0 }), B = Object.assign(mid(b), { c: c0 }); A.to = B; B.to = A; sp.ports.push(A, B); }
  if (WD.id === "candy") for (const q of spots.slice(0, some(5, 8, 11))) sp.pads.add(M.at(q[0], q[1]));
  const L = LEVELS[K.opts.level], cap = Math.max(2, Math.round(M.cells.length / 24)), count = kind === "king" ? (K.opts.level === "easy" ? 1 : 2) : Math.min(cap, 7, Math.floor(L.foes + (stageNo - 1) * .5 + n * .22 - (kind === "gem" ? 1.1 : 0))), pool = ORDER.slice(0, Math.min(6, 1 + stageNo)), kinds = [pool[pool.length - 1]]; while (kinds.length < count) { const rest = pool.filter(q => !kinds.includes(q)); kinds.push(pick(rest.length ? rest : pool.filter(q => q !== "ogre"))); }
  if (kind === "king") kinds.splice(0, kinds.length, ...mix(ORDER.slice(0, 5)).slice(0, count)); foes = kinds.map(newFoe); lv.fresh = kind === "king" ? "king" : kinds.find(q => !seen.has(q)) || null; kinds.forEach(q => seen.add(q)); if (WD.id === "temple") for (let i = 0; i < (big ? 2 : 1); i++) foes.push(Object.assign(newFoe("boulder"), { wait: 0 }));
  while (loot.length < lv.spread) { const q = freeCell(1.5); loot.push({ x: q.x, y: q.y, t: rnd(0, 3) }); } for (let i = 0; i < 1 + n * .5; i++) { const q = freeCell(3); put("box", q.x, q.y, { life: 40 }); }
  $("topBar").classList.remove("hot"); $("msg").innerHTML = ""; lastSec = -1; see("stage"); K.send({ t: "ev", k: "event", text: "المرحلة " + stageNo + ": " + TODO[kind]()[0] }); sfx.event();
}
function step(dt) {
  gt += dt; shakeT = Math.max(0, shakeT - dt); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.1);
  if (K.phase === "won") { if ((wonT -= dt) <= 0) results(); return; } if (K.phase !== "play" || over) return;
  if (lv.intro > 0) { lv.intro -= dt; const s = Math.ceil(lv.intro); if (s !== lastSec && s < 4 && s > 0) { lastSec = s; sfx.tick(); } if (lv.intro <= 0) { sfx.go(); $("msg").classList.add("event"); K.big("يلا!"); K.clearMsg(600); } return; }
  if (freeze > 0) { freeze -= dt; return; }
  if (lv.end > 0) { lv.end -= dt; if (lv.end <= 0) (stageNo >= K.opts.stages ? finish(true) : nextStage()); return; }
  lv.t += dt; lv.heat = Math.min(1, lv.t / RAGE); if (Math.floor(lv.heat * 4) > (lv.mark || 0)) { lv.mark = Math.floor(lv.heat * 4); News(lv.mark === 4 ? "الوحوش فقدت عقلها!" : "الوحوش صارت أسرع!", "", 2200, "#ff9a9a", "bar"); sfx.roar(); }
  stepEvent(dt); for (const m of team()) stepMuncher(m, dt); for (const f of foes) stepFoe(f, dt); stepBoss(dt); meet(); stepThings(dt); stepKeys(); stepGem(dt); stepDoor(dt); fear(dt);
  const l = team().sort((a, b) => b.score - a.score); for (const m of l) { m.place = 1 + l.filter(q => q.score > m.score).length; m.cheer = Math.max(0, m.cheer - dt); }
  if (l.length > 1 && l[0].score > l[1].score && l[0] !== crownOf && gt - crownAt > 1) { if (crownOf && gt > 10) { say(l[0], "التاج لي!"); tone(1100, 1700, .1, "triangle", .1); } crownOf = l[0]; crownAt = gt; }
  if (!active().length || (lv.exits && lv.close <= 0 && l.length > 1)) {
    if (!lv.exits) return finish(false);                 // nobody is left
    for (const m of active()) { tell(m, { k: "spin", text: "قفل الباب عليك!" }); m.gone = true; } for (const m of l) if (m.near) { m.near = 0; tell(m, { k: "near", n: 0 }); }
    lv.end = 2.2; ev = null; const last = stageNo >= K.opts.stages; const done = last ? "نجوتوا كلكم!" : "خلصت المرحلة " + stageNo; News.clear(); $("msg").classList.add("event"); K.big(done, last ? "هربتوا من كل الوحوش" : kindOf(stageNo + 1) === "king" ? "الجاية فيها ملك الغيلان..." : "الجاية أصعب...", "#69db7c"); K.clearMsg(2000); K.send({ t: "ev", k: "event", text: done }); sfx.event(); sfx.win(); VO.say("good", { chance: .6, every: 20 });
  }
}
function awards(l) {                                     // one funny title for everybody
  const out = new Map();
  for (const [k, t] of [["shots", "صايد الملك"], ["held", "حارس الجوهرة"], ["hunted", "ملاكم الوحوش"], ["keys", "أبو المفاتيح"], ["first", "أسرع رجول"], ["saved", "المنقذ"], ["bites", "ما له أمان"], ["gold", "راعي الدجاج"], ["cages", "ساكن القفص"], ["foods", "بطن ما يشبع"], ["taken", "الحرامي المحترف"]]) { const top = l.filter(m => !out.has(m)).sort((a, b) => b[k] - a[k])[0]; if (top && top[k] > 0 && l.every(m => m[k] <= top[k])) out.set(top, t); }
  return m => out.get(m) || "ضيف الشرف";
}
function finish(won) {                                   // first the scene with everybody, then the list
  if (over) return; over = true; ev = null; News.clear(); const l = team().sort((a, b) => b.score - a.score), w = l[0], tie = l.length > 1 && l[1].score === w.score; let rec = false; won ? sfx.win() : jingle([523, 440, 349, 262], .16, "triangle", .14, .25);
  if (l.length === 1) { const k = "munchBest3" + K.opts.level + K.opts.stages, old = +(localStorage.getItem(k) || 0); if (w.score > old) { localStorage.setItem(k, w.score); rec = old > 0; } }
  for (const m of l) { tell(m, { k: "near", n: 0 }); tell(m, { k: "done", text: l.length > 1 ? (m.score === w.score ? (tie ? "تعادل!" : "أنت الفايز!") : "المركز " + m.place) : "نقاطك " + m.score }); }
  final = { won, rec, tie, list: l, title: awards(l) }; wonT = 6; K.phase = "won"; $("topBar").classList.remove("hot"); K.overlay(null); see("won", final); $("msg").classList.remove("event"); K.big(l.length === 1 ? (won ? "هربت منهم كلهم!" : "مسكوك!") : !won ? "مسكوكم كلكم!" : tie ? "تعادل!" : "الفايز: " + w.name, l.length === 1 ? (rec ? "رقم قياسي جديد: " + w.score : "نقاطك " + w.score) : won ? many(w.score, "نقطة", "نقطتين", "نقاط") : "أكثر واحد جمع: " + w.name, tie || !won ? "" : w.color); K.refresh();
  VO.finish({ timeup: true, tie, players: l.length, still: () => K.phase === "won" || K.phase === "over" });
}
function results() {
  const { won, rec, tie, list: l, title: t } = final, w = l[0]; $("msg").innerHTML = "";
  K.results(l.length === 1 ? (rec ? "رقم قياسي جديد!" : won ? "هربت منهم كلهم!" : "مسكوك بالمرحلة " + stageNo) : tie ? "تعادل!" : "الفايز: " + w.name, tie ? "" : w.color,
    l.map(m => ({ color: m.color, name: m.name, note: t(m) + " · وصل المرحلة " + stageNo + " · طيّر " + m.hunted + " · انمسك " + m.cages, score: m.score })), (l.length > 1 ? l.filter(m => m.score === w.score) : won || rec ? l : []).map(m => m.p), l.length > 1 ? "" : won ? "solo" : "rec");
}
