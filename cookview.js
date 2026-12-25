// What cook.html shows: the street and kitchens with everybody in them, the orders, the scores and the recipes. Rules are in cookplay.js.
// Everything that matters is drawn at least a third of a tile high, and a tile is about a twentieth of the TV: it has to be read from the sofa.
"use strict";
const cv = $("c"), onTV = cv.getContext("2d"); let g = onTV, W = 0, H = 0, DPR = 1, T = 40, ox = 0, oy = 0, floor = null;
const CHEF = .64, MAN = .61, headH = () => Math.max(74, H * .098), footH = () => Math.max(56, H * .083);
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4.4e6 / (W * H)))); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); if (!sides) return;
  const a = headH(), b = footH(); T = Math.floor(Math.min((W - 8) / COLS, (H - a - b - 8) / ROWS)); ox = Math.round((W - T * COLS) / 2); oy = Math.round(a + (H - a - b - T * ROWS) / 2); icons.clear(); bake();
}
addEventListener("resize", layout);
const font = px => Math.round(px) + "px Lalezar, 'Segoe UI', Tahoma, sans-serif", X = x => ox + x * T, Y = y => oy + y * T;
function label(text, x, y, px, color, edge = INK) { g.font = font(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = edge; g.lineWidth = px * .22; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
function at(x, y, s, fn, rot = 0, sy = 1) { g.save(); g.translate(X(x), Y(y)); if (rot) g.rotate(rot); g.scale(T * s, T * s * sy); fn(); g.restore(); }
const stand = (x, y, s, fn, rot = 0) => at(x, y + .3 - s, s, fn, rot);
function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), T * r, 0, TAU); g.fill(); }
function flat(x, y, a, b, c) { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), T * a, T * b, 0, 0, TAU); g.fill(); }
function box(x, y, w, h, r, c, edge = .05) { if (edge) { g.fillStyle = INK; g.beginPath(); g.roundRect(X(x) - T * edge, Y(y) - T * edge, T * (w + edge * 2), T * (h + edge * 2), T * (r + edge)); g.fill(); } g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), T * w, T * h, T * r); g.fill(); }
function ring(x, y, r, q, c, w = .12) { g.lineCap = "butt"; g.strokeStyle = INK; g.lineWidth = T * (w + .06); g.beginPath(); g.arc(X(x), Y(y), T * r, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = T * w; g.beginPath(); g.arc(X(x), Y(y), T * r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q, 0, 1)); g.stroke(); g.lineCap = "round"; }
// food is drawn once for every size and then only copied
const icons = new Map();
function sprite(k, px) {
  const id = k + px; let c = icons.get(id); if (c) return c; c = document.createElement("canvas"); c.width = c.height = Math.ceil(px * 3.1 * DPR); const q = c.getContext("2d"), s = px * DPR; q.lineCap = q.lineJoin = "round"; q.translate(c.width / 2, c.height / 2); q.scale(s, s); Cook.use(q); Cook.food(k); Cook.use(g); if (icons.size > 160) icons.clear(); icons.set(id, c); return c;
}
function food(k, px, py, r) { const s = Math.max(4, Math.round(r)), c = sprite(k, s), w = c.width / DPR; g.drawImage(c, px - w / 2, py - w / 2, w, w); }
const icon = (k, x, y, s) => food(k, X(x), Y(y), T * s);
function bubble(e, lift) {
  if (!(e.sayT > 0)) return; const px = Math.max(16, T * .33), x0 = X(e.x), y = Math.max(headH() + px * 1.3, Y(e.y - lift)); g.font = font(px); const w = g.measureText(e.say).width + px, x = clamp(x0, w / 2 + 6, W - w / 2 - 6), h = px * 1.45;
  g.globalAlpha = Math.min(1, e.sayT * 4); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h * .4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 - 7, y - 2); g.lineTo(x0, y + 9); g.lineTo(x0 + 7, y - 2); g.fill();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e.say, x, y - h * .47); g.globalAlpha = 1;
}
function pill(text, x, y, px, back, color = "#fff") { g.font = font(px); const w = g.measureText(text).width + px * 1.1, h = px * 1.42, cx = clamp(x, w / 2 + 5, W - w / 2 - 5); g.fillStyle = INK; g.beginPath(); g.roundRect(cx - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, h * .5); g.fill(); g.fillStyle = back; g.beginPath(); g.roundRect(cx - w / 2, y - h / 2, w, h, h * .45); g.fill(); g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cx, y + px * .05); }
const moodColor = q => q > .6 ? "#51cf66" : q > .35 ? "#ffd43b" : "#ff5238";

// ------------------------------------------------------------------ the furniture: painted once, onto the floor
function binArt() { const D = Draw; D.poly([[-.6, -.3], [.6, -.3], [.46, .9], [-.46, .9]], "#7b8794", .1); for (const k of [-.25, 0, .25]) D.line([[k, 0], [k * .85, .7]], "#4d5763", .09); D.oval(0, -.32, .72, .2, "#9aa5b1", .09); D.circ(0, -.56, .1, "#9aa5b1", .07); }
function sign(k, shut) { const Q = TEAMS[k], cx = k ? COLS - KW / 2 : KW / 2; box(cx - 2.55, .06, 5.1, .72, .24, shut ? "#c92a2a" : "#fff4e4", .06); g.font = font(T * .54); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = shut ? "#fff" : Q.dark; g.fillText(shut ? "مقفّل بأمر البلدية " + Math.ceil(shut) : Q.name, X(cx), Y(.45)); }
function bake() {
  floor = Cook.street(WD, T, DPR); const was = [ox, oy]; ox = oy = 0; g = floor.getContext("2d"); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.direction = "rtl"; g.lineCap = g.lineJoin = "round"; Cook.use(g);
  FURN.forEach((f, k) => {
    const Q = TEAMS[k], L = (x, w) => k ? COLS - x - w : x;                                                   // the left edge of something w wide, next door too
    g.fillStyle = "rgba(43,18,6,.2)"; g.fillRect(X(L(1.25, .14)), Y(1), T * .14, T * 8); g.fillStyle = "#a8703a"; g.fillRect(X(L(0, 1.25)), Y(1), T * 1.25, T * 8); g.fillStyle = "#c98b4e"; g.fillRect(X(L(0, 1.18)), Y(1), T * 1.18, T * 8);
    for (const q of f.crates) { box(q.x - .54, q.y - .6, 1.08, 1.2, .16, "#8a5a2b"); box(q.x - .47, q.y - .53, .94, .78, .12, "#ffeccf", .03); icon(q.k, q.x, q.y - .14, .37); label(ING[q.k], X(q.x), Y(q.y + .43), T * .31, "#fff"); }
    box(L(2.27, 2.26), 1.02, 2.26, 1.2, .1, "#7b8794"); for (const q of f.grills) { box(q.x - .52, q.y - .54, 1.04, 1.1, .16, "#3b424d", .04); for (let i = 0; i < 5; i++) { g.fillStyle = "#767f8c"; g.beginPath(); g.roundRect(X(q.x - .43 + i * .195), Y(q.y - .45), T * .08, T * .9, T * .04); g.fill(); } }
    box(L(2.25, 2.78), 7.8, 2.78, 1.3, .16, "#fff4e4"); g.fillStyle = Q.color; g.fillRect(X(L(2.25, 2.78)), Y(8.86), T * 2.78, T * .14); at(f.bin.x, f.bin.y - .02, .46, binArt); for (const q of f.slots) { flat(q.x, q.y, .43, .36, "rgba(43,18,6,.13)"); flat(q.x, q.y - .03, .4, .33, "#fff"); }
    for (const q of f.seats) {                           // a table with a cloth, and a stool on the street's side
      const x = L(TABLE[0], TABLE[1] - TABLE[0]), w = TABLE[1] - TABLE[0]; flat(x + w / 2, q.y + .52, w * .52, .16, "rgba(0,0,0,.22)"); box(x, q.y - .46, w, .98, .2, Q.dark); g.fillStyle = Q.color; g.beginPath(); g.roundRect(X(x), Y(q.y - .46), T * w, T * .8, T * .2); g.fill();
      g.fillStyle = "rgba(255,255,255,.28)"; for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) if ((a + b) % 2) g.fillRect(X(x + .1 + a * .3), Y(q.y - .34 + b * .3), T * .3, T * .3); flat(q.x, q.y + .3, .36, .15, "rgba(0,0,0,.25)"); at(q.x, q.y + .16, .36, () => { Draw.line([[-.5, .2], [-.6, .7]], INK, .22); Draw.line([[.5, .2], [.6, .7]], INK, .22); Draw.oval(0, 0, 1, .5, "#b5713a", .13); });
    }
    sign(k, 0);
  });
  [ox, oy] = was; g = onTV; Cook.use(g);
}
function kitchen(t) {                                    // what changes in the kitchens: the fire, the plates put down, the wooden sign when the inspector closes the place
  FURN.forEach((f, k) => {
    for (const q of f.grills) { if (!q.g) continue; const a = q.g.t, d = a >= lv.cook, b = a >= lv.burn, soon = d && lv.burn - a < 2.2;
      if (!b) for (let i = 0; i < 5; i++) { const w = .5 + .5 * Math.sin(t * 17 + i * 2.1); flat(q.x - .38 + i * .19, q.y + .3 - w * .06, .1, .16 + w * .1, i % 2 ? "rgba(255,122,46,.9)" : "rgba(255,194,61,.9)"); }
      ring(q.x, q.y - .04, .47, b ? 1 : d ? 1 - (a - lv.cook) / (lv.burn - lv.cook) : a / lv.cook, b ? "#26211f" : d ? soon && Math.sin(t * 20) > 0 ? "#ff5238" : "#69db7c" : "#ffc23d", .1);
      icon(b ? "burnt" : d ? q.g.k + "+" : q.g.k, q.x, q.y - .04 + (d ? 0 : Math.sin(t * 22) * .012), .38); at(q.x, q.y - .2, .4, () => Cook.steam(t, b ? "rgba(40,34,32,.8)" : "rgba(255,255,255,.7)"));
      if (d && !b) { const y = q.y - .62 + Math.sin(t * 7) * .05; disc(q.x + .36, y, .27, INK); disc(q.x + .36, y, .22, soon ? "#ff5238" : "#37b24d"); label(soon ? "!" : "✔", X(q.x + .36), Y(y + .01), T * .28, "#fff", "transparent"); }
    }
    for (const q of f.slots) if (q.tray) trayArt(q.x, q.y - .12, q.tray, .4); if (sides[k].shut > 0) sign(k, sides[k].shut);
  });
}
function trayArt(x, y, l, s) { const d = dishOf(l); if (d) icon(d, x, y, s); else l.forEach((k, i) => icon(k, x + (i - (l.length - 1) / 2) * s * .72, y, s * .6)); }
// what a person who plays has to fetch next: the crates and the grill that light up for them
function wanted(m) {
  const o = seated(m.team).filter(c => !m.tray.length || m.tray.every(k => DISH[c.dish].need.includes(done(k)))).sort((a, b) => a.left - b.left)[0]; if (!o || dishOf(m.tray)) return [];
  const l = []; for (const k of DISH[o.dish].need) { const raw = k.replace("+", ""), cooked = k !== raw; if (m.tray.includes(k)) continue; if (!cooked) { l.push(raw); continue; } if (m.tray.includes(raw)) { l.push("grill"); continue; } if (!FURN[m.team].grills.some(q => q.g && q.g.k === raw)) l.push(raw); } return l;
}
function glow(t) {
  if (K.opts.level === "hard") return; const a = .55 + .45 * Math.sin(t * 6);
  for (let k = 0; k < 2; k++) { const l = new Set(); for (const m of chefs) if (!m.ai && m.team === k) for (const w of wanted(m)) l.add(w); g.strokeStyle = "rgba(255,224,102," + a + ")"; g.lineWidth = T * .1; for (const q of FURN[k].crates) if (l.has(q.k)) { g.beginPath(); g.roundRect(X(q.x - .57), Y(q.y - .63), T * 1.14, T * 1.26, T * .2); g.stroke(); } if (l.has("grill")) for (const q of FURN[k].grills) if (!q.g) { g.beginPath(); g.roundRect(X(q.x - .56), Y(q.y - .58), T * 1.12, T * 1.18, T * .18); g.stroke(); } }
}

// ------------------------------------------------------------------ the people
const heldBy = d => chefs.some(m => !m.ai && dishOf(m.tray) === d);
function wish(c, t) {                                    // what somebody in the street feels like eating, over the head
  if (c.st !== "walk" && c.st !== "follow" || c.panic > 0) return; const small = c.kind === "kid", hot = heldBy(c.dish), y = c.y - (small ? 1.34 : 1.76) - (c.gold ? .28 : 0), r = .43 + (hot ? Math.sin(t * 8) * .03 + .05 : 0);
  g.fillStyle = INK; g.beginPath(); g.moveTo(X(c.x - .13), Y(y + r * .8)); g.lineTo(X(c.x), Y(y + r + .2)); g.lineTo(X(c.x + .13), Y(y + r * .8)); g.fill(); disc(c.x, y, r + .05, INK); disc(c.x, y, r, hot ? "#ffe066" : "#fff"); icon(c.dish, c.x, y, .33); if (c.worth > 1) label("×" + c.worth, X(c.x + .46), Y(y - .3), T * .4, "#ffc23d");
}
function order(c, t) {                                   // the order of somebody seated: a card on the table, the dish at their side and what it is made of at the kitchen's
  const k = c.team, need = DISH[c.dish].need, n = need.length, warn = c.left < .36, j = warn ? Math.sin(t * 22) * .035 : 0, hot = heldBy(c.dish), h = n > 2 ? 1.52 : 1.24, x = k ? COLS - 6.52 : 4.48, y = c.y + .42 - h, dx = flip(k, 5.96) + j, dy = y + h / 2, mine = chefs.filter(m => m.team === k && !m.ai && m.tray.every(q => need.includes(done(q))));
  box(x + j, y, 2.04, h, .22, warn ? "#ffd9d2" : hot ? "#fff3bf" : "#fff", .06); ring(dx, dy, .5, c.left, moodColor(c.left), .12); disc(dx, dy, .43, warn ? "#ffe3dd" : "#fff8ec"); icon(c.dish, dx, dy, .37);
  const s = n > 2 ? .22 : .29, gap = h / n * .95; need.forEach((q, i) => { const px = flip(k, 4.95) + j, py = dy + (i - (n - 1) / 2) * gap; disc(px, py, s + .045, "#f1dfc4"); icon(q, px, py, s); if (mine.some(m => m.tray.includes(q))) { disc(px + .2, py + .13, .15, INK); disc(px + .2, py + .13, .12, "#37b24d"); label("✔", X(px + .2), Y(py + .135), T * .17, "#fff", "transparent"); } });
  if (warn) label("!", X(c.x), Y(c.y - 1.62 * (c.kind === "kid" ? .75 : 1)), T * (.8 + .1 * Math.sin(t * 14)), "#ff5238", "#fff"); if (c.worth > 1) label("×" + c.worth, X(k ? x + .1 : x + 1.94), Y(y + .06), T * .44, "#ffc23d");
}
function drawGuest(c, t) {
  if (c.y < -1.2 || c.y > ROWS + 1.6) return; const up = c.hop > 0 ? Math.sin(c.hop / .8 * Math.PI) * 1.6 : c.cheer > 0 ? Math.abs(Math.sin(t * 11)) * .2 : 0; flat(c.x, c.y + .3, .38, .13, "rgba(0,0,0,.28)"); if (c.gold) disc(c.x, c.y - .3, 1 + .08 * Math.sin(t * 6), "rgba(255,210,70,.42)");
  let px = 0, py = 0, lean = 0; if (c.pull > 0 && c.yank) { const m = c.yank.m, d = dist(m, c) || 1, j = Math.max(0, .16 - (gt - c.yank.t)) * 1.6, k = c.pull * .5 + j; px = (m.x - c.x) / d * k; py = (m.y - c.y) / d * k; lean = clamp(px * 1.1, -.6, .6) + Math.sin(t * 30) * .04; if (gt - c.yank.t < .7 && d < 2.6) { g.strokeStyle = INK; g.lineWidth = T * .19; g.beginPath(); g.moveTo(X(c.x + px), Y(c.y + py - .1)); g.lineTo(X(m.x), Y(m.y - .1)); g.stroke(); g.strokeStyle = c.skin; g.lineWidth = T * .11; g.stroke(); } }
  stand(c.x + px, c.y + py - up - (c.st === "sit" ? .12 : 0), MAN, () => Cook.person({ kind: c.kind, skin: c.skin, shirt: c.shirt, hair: c.hair, look: c.look, face: c.face, run: c.run, mood: c.mood === undefined ? 1 : c.mood, sit: c.st === "sit", eat: c.eat, fire: c.fire, panic: c.panic > 0 || c.pull > 0, cheer: c.cheer > 0, gold: c.gold }, t), c.hop > 0 ? c.hop * 8 : lean);
}
function drawChef(m, t) {
  flat(m.x, m.y + .3, .42, .15, "rgba(0,0,0,.3)"); const h = !m.ai, C = m.color, hot = sides[m.team].hot > 0; if (h) { g.strokeStyle = "#fff"; g.lineWidth = T * .13; g.beginPath(); g.ellipse(X(m.x), Y(m.y + .3), T * .55, T * .24, 0, 0, TAU); g.stroke(); g.strokeStyle = C; g.lineWidth = T * .08; g.stroke(); }
  if (hot) for (let i = 0; i < 6; i++) { const q = (t * 2.6 + i / 6) % 1; disc(m.x + Math.sin(i * 2.4 + t * 5) * .34, m.y + .25 - q * 1.1, .19 * (1 - q) + .03, i % 2 ? "rgba(255,194,61,.85)" : "rgba(255,110,40,.8)"); }
  if (m.shield > 0 && m.spin <= 0 && Math.sin(t * 24) > .4) g.globalAlpha = .55;
  stand(m.x, m.y - (K.phase === "over" && m.hop || 0), CHEF, () => Cook.chef({ team: m.team, n: m.n, color: C, face: m.face, up: m.up, run: m.run, dizzy: m.spin > 0, tray: m.tray, pan: m.pan }, t), m.spin > 0 ? Math.sin(m.spin * 11) * .5 * Math.min(1, m.spin) + (m.spin > .5 ? m.spin * 9 : 0) : 0); g.globalAlpha = 1;
  if (m.spin > 0) for (let i = 0; i < 3; i++) at(m.x + Math.cos(t * 6 + i * 2.1) * .6, m.y - 1.3 + Math.sin(t * 6 + i * 2.1) * .16, .17, () => Draw.star(1, "#ffc23d", .12)); if (m.ring > 0) for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(255,194,61," + m.ring * .6 + ")"; g.lineWidth = 6; g.beginPath(); g.arc(X(m.x), Y(m.y), T * ((1.2 - m.ring) * 6 + i), 0, TAU); g.stroke(); }
}
const tall = m => m.tray.length ? 2.2 : 1.78;
function names(m, t) {                                   // who it is and, for people, what their button would do right now
  label(m.name, X(m.x), Y(Math.min(m.y + .6, ROWS - .22)), Math.max(15, T * .34), m.color); if (m.ai) return;
  if (intro > 0) { const y = m.y - 2.15 - Math.abs(Math.sin(t * 4)) * .25; g.fillStyle = INK; g.beginPath(); g.moveTo(X(m.x - .42), Y(y - .5)); g.lineTo(X(m.x + .42), Y(y - .5)); g.lineTo(X(m.x), Y(y + .14)); g.fill(); g.fillStyle = m.color; g.beginPath(); g.moveTo(X(m.x - .29), Y(y - .43)); g.lineTo(X(m.x + .29), Y(y - .43)); g.lineTo(X(m.x), Y(y + .02)); g.fill(); return; }
  const q = m.can; if (q && m.spin <= 0) pill(q.l, X(m.x), Y(m.y - tall(m)), Math.max(15, T * .3), q.k === "rob" || q.k === "bonk" ? "#e03131" : q.k === "serve" || q.k === "hold" ? "#2f9e44" : "#1c7ed6");
}
function aim(m, t) {                                     // what the button would do, on the thing itself
  const q = m.can; if (m.ai || !q || m.spin > 0) return; const o = q.o, c = q.k === "rob" || q.k === "bonk" ? "#ff5238" : q.k === "serve" || q.k === "hold" ? "#51cf66" : m.color, b = .04 * Math.sin(t * 9); g.lineWidth = T * .1; g.strokeStyle = "#fff"; g.setLineDash([T * .22, T * .15]); g.lineDashOffset = -t * T * .8; g.beginPath();
  if (q.k === "crate") g.roundRect(X(o.x - .6 - b), Y(o.y - .66 - b), T * (1.2 + b * 2), T * (1.32 + b * 2), T * .2); else g.ellipse(X(o.x), Y(o.y + (q.k === "grill" || q.k === "table" || q.k === "bin" ? 0 : .1)), T * (.68 + b), T * (.6 + b), 0, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = T * .065; g.stroke(); g.setLineDash([]);
}
// the first customers of somebody new: an arrow over the next thing to do, and what it is
const TIP = { call: "نادوا زبون", crate: "خذوا من هنا", grill: "الشواية", wait: "انتظروا يستوي", serve: "قدّموا له", table: "الطاولة", bin: "الزبالة", rob: "شدّوه لكم", hold: "رجّعوه!", bonk: "اضربوه!", go: "" };
const isNew = m => !m.ai && intro <= 0 && m.served < 2 && m.spin <= 0 && K.opts.level !== "hard" && K.phase === "play";
function tipFor(m) {                                     // the same thing in words, for the phone
  const q = isNew(m) && m.tip; if (!q) return ""; const o = q.o;
  return q.k === "call" ? "اطلع للشارع ونادِ زبون" : q.k === "crate" ? "خذ " + ING[o.k] + " من الصندوق" : q.k === "grill" ? o.g ? o.g.t >= lv.burn ? "احترق! ارمه من الشواية" : "خذ المشوي من الشواية" : "حط اللي معك على الشواية" : q.k === "wait" ? "انتظر عند الشواية لين يستوي" : q.k === "serve" ? "جاهز! قدّمه للزبون" : q.k === "table" ? "حط الصينية على الطاولة" : q.k === "bin" ? "ارمه بالزبالة وابدأ من جديد" : q.k === "rob" ? "شدّ زبون الجار: اضغط بسرعة" : q.k === "hold" ? "الجار يسحب زبونك! اضغط بسرعة" : tailOf(m).length ? "ارجع لمطعمك والزبون وراك" : "";
}
function coach(m, t) {
  if (!isNew(m)) return; if (!(m.tipAt > gt)) { m.tipAt = gt + .35; const q = plan(m); m.tip = { x: q.o ? q.o.x : q.x, y: q.o ? q.o.y : q.y, k: q.k, o: q.o }; } const p = m.tip, x = p.o ? p.o.x : p.x, y = (p.o ? p.o.y : p.y) - (p.o && p.o.st ? p.o.st === "sit" ? 1.45 : 2.35 : .75) - Math.abs(Math.sin(t * 5)) * .22;
  if (m.can && m.can.o === p.o || Math.hypot(x - m.x, p.y - m.y) < .8) return; g.fillStyle = INK; g.beginPath(); g.moveTo(X(x - .3), Y(y - .34)); g.lineTo(X(x + .3), Y(y - .34)); g.lineTo(X(x), Y(y + .12)); g.fill(); g.fillStyle = m.color; g.beginPath(); g.moveTo(X(x - .2), Y(y - .28)); g.lineTo(X(x + .2), Y(y - .28)); g.lineTo(X(x), Y(y + .03)); g.fill(); if (TIP[p.k]) pill(TIP[p.k], X(x), Y(y - .6), Math.max(15, T * .3), m.color);
}
function bikeArt(b, t) { const D = Draw; D.circ(-.75, .55, .4, "#343a40", .1); D.circ(.8, .55, .4, "#343a40", .1); D.circ(-.75, .55, .15, "#ced4da", 0); D.circ(.8, .55, .15, "#ced4da", 0); D.line([[-.75, .3], [.35, .3], [.65, -.5]], b.c, .3); D.line([[.5, -.55], [.95, -.6]], INK, .14); D.rr(-1.35, -.85, .95, .85, .12, "#fff4e4", .1); g.save(); g.translate(-.88, -.42); g.scale(.3, .3); Cook.food("burger"); g.restore(); D.rr(-.4, -.9, .7, 1, .25, "#495057", .1); D.line([[0, -.6], [.7, -.5]], "#495057", .2); D.circ(0, -1.25, .42, b.c, .1); D.rr(.02, -1.4, .42, .24, .08, "#a5d8ff", .06); void t; }

// ------------------------------------------------------------------ the top and the bottom of the screen
function board(t) {
  const h = headH() - 12, mid = Math.max(230, H * .22), w = Math.min(H * .5, (W - mid) / 2 - 130);
  for (let k = 0; k < 2; k++) {                          // each score on the side of its own restaurant, with how close the team is to catching fire
    const Q = TEAMS[k], s = sides[k], x = k ? W / 2 + mid / 2 + 8 : W / 2 - mid / 2 - 8 - w, f = s.flash, hot = s.hot > 0; g.save(); g.translate(x + w / 2, 6 + h / 2); g.scale(1 + f * .07, 1 + f * .07); g.translate(-w / 2, -h / 2); g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill(); g.fillStyle = f > .5 ? "#ffe066" : Q.color; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 16); g.fill();
    const sw = h * 1.15, sx = k ? 5 + sw / 2 : w - 5 - sw / 2; g.fillStyle = INK; g.beginPath(); g.roundRect(sx - sw / 2, 5, sw, h - 10, 16); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = font(h * .84); g.fillStyle = "#fff"; g.fillText(s.score, sx, h * .56);
    const x0 = k ? sw + 14 : 14, x1 = k ? w - 14 : w - sw - 14, cx = (x0 + x1) / 2; g.fillStyle = f > .5 ? INK : "#fff"; g.font = font(h * .33); g.fillText(Q.name, cx, h * .27); g.font = font(h * .23); g.fillStyle = f > .5 ? INK : "#fff4e4"; let n = chefs.filter(m => m.team === k).map(m => m.name).join(" و "); while (n.length > 3 && g.measureText(n).width > x1 - x0) n = n.slice(0, -1); g.fillText(n, cx, h * .55);
    const by = h * .72, bh = h * .16, bw = x1 - x0, q = clamp(s.heat, 0, 1); g.fillStyle = "rgba(43,18,6,.45)"; g.beginPath(); g.roundRect(x0, by, bw, bh, bh / 2); g.fill(); if (q > .02) { g.fillStyle = hot ? Math.sin(t * 18) > 0 ? "#ffe066" : "#ff922b" : "#ffd43b"; g.beginPath(); g.roundRect(k ? x0 : x1 - bw * q, by, Math.max(bh, bw * q), bh, bh / 2); g.fill(); } food("flame", k ? x1 + 2 : x0 - 2, by + bh * .3, h * (hot ? .2 + .02 * Math.sin(t * 20) : .15)); g.restore();
  }
}
function recipes() {                                     // every dish on offer and what goes in it
  const l = menu(), h = footH() - 8, y = H - h - 5, e = h * .68, sizes = l.map(d => h * 1.2 + DISH[d].need.length * e + 20), tot = sizes.reduce((a, b) => a + b + 10, -10), k = Math.min(1, (W - 20) / tot); g.save(); g.translate(W / 2, y + h / 2); g.scale(k, k); g.translate(-W / 2, -y - h / 2); let x = W / 2 + tot / 2;
  l.forEach((d, i) => { const w = sizes[i]; x -= w; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, h, h * .3); g.fill(); g.fillStyle = "#fff4e4"; g.beginPath(); g.roundRect(x + w - h * 1.15, y + 4, h * 1.15 - 4, h - 8, h * .25); g.fill(); food(d, x + w - h * .58, y + h / 2 + 1, h * .36); label("=", x + w - h * 1.15 - 10, y + h / 2, h * .36, "#fff"); DISH[d].need.forEach((q, j) => food(q, x + w - h * 1.15 - 20 - e * (j + .52), y + h / 2 + 1, h * .28)); x -= 10; }); g.restore();
}
function closing(u) {                                    // the end: close to the restaurant that won, left of the results
  const wide = W / H > 1.25, z = 1 + (champs < 0 ? .02 : .75) * u, cx = champs < 0 ? W / 2 : X(champs ? COLS - KW / 2 : KW / 2), cy = Y(ROWS * .5), to = (a, b) => a + (b - a) * u;
  g.translate(to(W / 2, wide ? W * .29 : W / 2), to(H / 2, H * .52)); g.scale(z, z); g.translate(-to(W / 2, cx), -to(H / 2, cy));
}
function draw() {
  const t = performance.now() / 1000; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.direction = "rtl"; g.fillStyle = WD.back; g.fillRect(0, 0, W, H); Cook.use(g); g.save(); if (shakeT > 0) g.translate(Math.sin(t * 90) * shakeT * 20, Math.cos(t * 77) * shakeT * 14); const fin = K.phase === "over" ? (u => u * u * (3 - 2 * u))(Math.min(1, endT / 1.3)) : 0; if (fin > 0) closing(fin); g.drawImage(floor, ox, oy, T * COLS, T * ROWS); g.save(); g.beginPath(); g.rect(0, oy, W, T * ROWS); g.clip();
  for (const b of bikes) if (b.warn > 0) { g.fillStyle = "rgba(255,60,40," + (.2 + .16 * Math.sin(t * 22)) + ")"; g.fillRect(X(b.x - .55), oy, T * 1.1, T * ROWS); label("!", X(b.x), Y(b.dir > 0 ? .8 : ROWS - .8), T * 1.2, "#ff5238", "#fff"); }
  kitchen(t); glow(t); const all = [], add = (y, fn) => all.push([y, fn]); for (const m of chefs) aim(m, t);
  for (const c of guests) if (c.st === "sit") add(c.y + .1, () => order(c, t));
  for (const o of things) add(o.y, () => { const up = o.drop > 0 ? o.drop * 9 : 0; flat(o.x, o.y + .3, .34, .12, "rgba(0,0,0,.28)"); at(o.x, o.y - up + (o.kind === "box" ? Math.sin(t * 4 + o.x) * .05 - .1 : .1), o.kind === "box" ? .5 : .4, () => Cook.trick(o.kind), o.kind === "box" ? Math.sin(t * 3) * .1 : 0); });
  for (const c of guests) add(c.y, () => drawGuest(c, t)); for (const m of chefs) add(m.y, () => drawChef(m, t)); for (const q of mice) add(q.y, () => { flat(q.x, q.y + .26, .34, .11, "rgba(0,0,0,.28)"); at(q.x, q.y, .4, () => Cook.mouse(t, 1, q.face)); });
  if (cat) add(cat.y, () => { flat(cat.x, cat.y + .3, .58, .15, "rgba(0,0,0,.28)"); stand(cat.x, cat.y, .66, () => Cook.cat(t, cat.face, cat.loot ? dishOf(cat.loot) || cat.loot[0] : null)); }); if (insp) add(insp.y, () => { flat(insp.x, insp.y + .3, .42, .14, "rgba(0,0,0,.3)"); stand(insp.x, insp.y, .68, () => Cook.inspector({ face: insp.face, run: insp.run }, t)); });
  for (const b of bikes) if (b.warn <= 0) add(b.y + .3, () => { flat(b.x, b.y + .55, .66, .18, "rgba(0,0,0,.3)"); at(b.x, b.y, .62, () => { if (b.dir < 0) g.scale(-1, 1); bikeArt(b, t); }, b.dir > 0 ? .12 : -.12); for (let i = 0; i < 2; i++) disc(b.x - .2 + i * .3, b.y - b.dir * (.9 + ((t * 5 + i * .5) % 1) * .8), .18, "rgba(255,255,255,.4)"); });
  all.sort((a, b) => a[0] - b[0]); for (const a of all) a[1](); for (const c of guests) if (c.y > -.5 && c.y < ROWS + .8) wish(c, t); for (const m of chefs) names(m, t);
  for (const c of guests) if (c.pull > 0) {              // how close they are to losing the customer
    const w = T * 1.9, h = T * .3, x = X(c.x) - w / 2, y = Y(c.y - (c.st === "sit" ? 1.6 : 2.5)); g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h * .6); g.fill(); g.fillStyle = "#fff4e4"; g.beginPath(); g.roundRect(x, y, w, h, h * .5); g.fill(); g.fillStyle = c.yank.m.team === c.team ? "#ffc23d" : c.yank.m.color; g.beginPath(); g.roundRect(x, y, Math.max(h, w * Math.min(1, c.pull)), h, h * .5); g.fill(); label("شدّ!", X(c.x), y - T * .22, T * (.48 + .06 * Math.sin(t * 24)), "#ffe066");
  }
  for (const m of chefs) coach(m, t);
  for (const p of puffs) { if (p.food) { at(p.x, p.y, .36, () => Cook.food(p.food), p.t * 12); continue; } g.globalAlpha = 1 - p.t / p.life; disc(p.x, p.y, p.r, p.c); } g.globalAlpha = 1;
  g.restore(); for (const c of guests) bubble(c, c.st === "sit" || c.st === "eat" || c.st === "leave" ? 1.4 : c.kind === "kid" ? 2 : 2.4); for (const m of chefs) bubble(m, tall(m) + (m.can && !m.ai ? .42 : 0)); if (cat) bubble(cat, 1.25); if (insp) bubble(insp, 2);
  for (const p of pops) { g.globalAlpha = Math.min(1, (1.25 - p.t) * 3); label(p.text, clamp(X(p.x), T * 1.6, W - T * 1.6), Math.max(headH() + 24, Y(p.y - p.t * .9)), T * (p.big ? .62 : .44) * (1 + Math.max(0, .2 - p.t) * 2.5), p.color); } g.globalAlpha = 1; g.restore();
  if (K.phase !== "over") { board(t); recipes(); } else if (champs >= 0) { g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); confetti(g, W, H, t); g.restore(); }
}

// ------------------------------------------------------------------ the two restaurants in the menu: who is with whom
function paintTeams() {
  const el = $("teams"), html = [0, 1].map(t => '<div class="side2" style="--t:' + TEAMS[t].color + '"><b>' + TEAMS[t].name + "</b>" + [0, 1].map(i => { const p = members(t).sort((a, b) => a.n - b.n)[i]; return p ? '<button data-move="' + esc(p.id) + '" title="انقله للفريق الثاني">' + esc(p.name) + (p.wish ? " ⇄" : "") + "</button>" : "<i>" + (members(t).length || i ? i && Math.max(members(0).length, members(1).length) < 2 ? "" : "شيف كمبيوتر" : "شيف كمبيوتر") + "</i>"; }).join("") + "</div>").join('<span class="vs">ضد</span>');
  if (el.__h !== html) { el.__h = html; el.innerHTML = html; }
}
$("teams").addEventListener("click", e => { const b = e.target.closest("[data-move]"); if (!b) return; const p = K.players.get(b.dataset.move); if (p) joinTeam(p, rival(p.team)); });

// ------------------------------------------------------------------ loop
let lastT = performance.now(), acc = 0;
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  if (!K.paused && sides) { acc += dt; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } } if (sides && K.phase !== "setup") draw(); else if (!sides || K.phase === "setup") paintTeams();
  if (K.phase === "play") { const s = Math.max(0, Math.ceil(left)); $("bigLine").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $("modeLine").textContent = sides.extra ? "زبون الحسم" : ev ? EVENTS[ev.id][0] : WD.name; $("topBar").classList.toggle("hot", left < 30); }
  K.tick();
}
if (document.fonts && document.fonts.load) document.fonts.load("30px Lalezar", "خبز").then(() => { if (sides) layout(); }).catch(() => {});
layout(); requestAnimationFrame(frame);
window.__cook = { K, act, openBox, step, draw, fireEvent, target, guest, members, FURN, TRICKS, EVENTS, field, isFree, stepTo, plan, get chefs() { return chefs; }, get guests() { return guests; }, get sides() { return sides; }, get left() { return left; }, set left(v) { left = v; }, get insp() { return insp; }, get cat() { return cat; }, get mice() { return mice; }, get things() { return things; }, get WD() { return WD; }, set WD(v) { WD = v; layout(); }, get T() { return T; }, set intro(v) { intro = v; }, get ev() { return ev; } };      // for testing
