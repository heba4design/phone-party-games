// What cook.html shows: the street and kitchens with everybody in them, the orders, the scores and the recipes. Rules are in cookplay.js.
"use strict";
const cv = $("c"), g = cv.getContext("2d"); let W = 0, H = 0, DPR = 1, T = 40, ox = 0, oy = 0, floor = null;
const headH = () => Math.max(78, H * .1), footH = () => Math.max(54, H * .072);
function layout() {
  DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; if (!sides) return;
  const a = headH(), b = footH(); T = Math.floor(Math.min((W - 8) / COLS, (H - a - b - 8) / ROWS)); ox = Math.round((W - T * COLS) / 2); oy = Math.round(a + (H - a - b - T * ROWS) / 2); floor = Cook.street(WD, T, DPR);
}
addEventListener("resize", layout);
const font = px => Math.round(px) + "px Lalezar, 'Segoe UI', Tahoma, sans-serif", X = x => ox + x * T, Y = y => oy + y * T;
function label(text, x, y, px, color, edge = INK) { g.font = font(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = edge; g.lineWidth = px * .22; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
function at(x, y, s, fn, rot = 0, sy = 1) { g.save(); g.translate(X(x), Y(y)); if (rot) g.rotate(rot); g.scale(T * s, T * s * sy); fn(); g.restore(); }
const stand = (x, y, s, fn, rot = 0) => at(x, y + .3 - s, s, fn, rot);
function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), T * r, 0, TAU); g.fill(); }
function flat(x, y, a, b, c) { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), T * a, T * b, 0, 0, TAU); g.fill(); }
function ring(x, y, r, q, c, w = .12) { g.lineCap = "butt"; g.strokeStyle = INK; g.lineWidth = T * (w + .07); g.beginPath(); g.arc(X(x), Y(y), T * r, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = T * w; g.beginPath(); g.arc(X(x), Y(y), T * r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q, 0, 1)); g.stroke(); g.lineCap = "round"; }
function bubble(e, lift) {
  if (!(e.sayT > 0)) return; const px = Math.max(15, T * .36), x0 = X(e.x), y = Math.max(headH() + px * 1.3, Y(e.y - lift)); g.font = font(px); const w = g.measureText(e.say).width + px, x = clamp(x0, w / 2 + 6, W - w / 2 - 6), h = px * 1.45;
  g.globalAlpha = Math.min(1, e.sayT * 4); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h * .4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 - 7, y - 2); g.lineTo(x0, y + 9); g.lineTo(x0 + 7, y - 2); g.fill();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e.say, x, y - h * .47); g.globalAlpha = 1;
}
const moodColor = q => q > .6 ? "#51cf66" : q > .35 ? "#ffd43b" : "#ff5238";

// ------------------------------------------------------------------ the furniture
function grillArt(q, t) {
  const D = Draw; D.rr(-1, -.75, 2, 1.8, .16, "#59616e", .09); D.rr(-.84, -.62, 1.68, .95, .12, "#2b2f36", .06); const on = q.g && q.g.t < lv.burn; for (let i = 0; i < 5; i++) D.line([[-.66 + i * .33, -.52], [-.66 + i * .33, .24]], on ? "#ff7a2e" : "#7a828e", .09); for (const k of [-.5, 0, .5]) D.circ(k, .68, .13, "#ffc23d", .05);
  if (!q.g) return; const b = q.g.t >= lv.burn, d = q.g.t >= lv.cook; g.save(); g.translate(0, -.22 + (on ? Math.sin(t * 22) * .02 : 0)); g.scale(.62, .62); Cook.food(b ? "burnt" : d ? q.g.k + "+" : q.g.k); g.restore(); g.save(); g.translate(0, -.3); Cook.steam(t, b ? "rgba(40,34,32,.8)" : "rgba(255,255,255,.7)"); if (b) for (let i = 0; i < 4; i++) { const a = (t * 2 + i / 4) % 1; D.circ(-.5 + i * .34, -.1 - a * .7, .2 * (1 - a) + .05, i % 2 ? "#ff5238" : "#ffc23d", 0); } g.restore();
}
function binArt() { const D = Draw; D.poly([[-.6, -.3], [.6, -.3], [.46, .9], [-.46, .9]], "#7b8794", .1); for (const k of [-.25, 0, .25]) D.line([[k, 0], [k * .85, .7]], "#4d5763", .09); D.oval(0, -.32, .72, .2, "#9aa5b1", .09); D.circ(0, -.56, .1, "#9aa5b1", .07); }
function furniture(add, t) {
  FURN.forEach((f, k) => {
    const Q = TEAMS[k], x0 = k ? COLS - 2 : 1; add(1.2, () => { g.fillStyle = INK; g.fillRect(X(x0) - 2, Y(1), T + 4, T * 11); g.fillStyle = "#c98b4e"; g.fillRect(X(x0) + 2, Y(1), T - 4, T * 11 - 2); g.fillStyle = "rgba(43,18,6,.15)"; for (let y = 2; y < 12; y += 2) g.fillRect(X(x0) + 2, Y(y), T - 4, T); });
    for (const q of f.crates) add(q.y + .4, () => { at(q.x, q.y, .5, () => { Draw.rr(-.95, -.3, 1.9, 1.2, .14, "#8a5a2b", .11); Draw.line([[-.8, .3], [.8, .3]], "#5b3421", .1); }); for (const [dx, dy, s] of [[-.2, -.2, .24], [.2, -.2, .24], [0, -.06, .31]]) at(q.x + dx, q.y + dy, s, () => Cook.food(q.k)); });
    for (const q of f.grills) { add(q.y + .45, () => { at(q.x, q.y, .5, () => grillArt(q, t)); if (q.g) { const a = q.g.t, d = a >= lv.cook; if (a < lv.burn) ring(q.x + .62, q.y - .32, .2, d ? 1 - (a - lv.cook) / (lv.burn - lv.cook) : a / lv.cook, d ? (lv.burn - a < 2.2 && Math.sin(t * 20) > 0 ? "#ff5238" : "#69db7c") : "#ffc23d", .13); } }); }
    add(f.bin.y + .3, () => at(f.bin.x, f.bin.y, .5, binArt));
    add(8, () => { const x = k ? COLS - 5 : 4; g.fillStyle = INK; g.beginPath(); g.roundRect(X(x) + 1, Y(4.85), T - 2, T * 3.2, T * .16); g.fill(); g.fillStyle = "#fff4e4"; g.beginPath(); g.roundRect(X(x) + 4, Y(4.85) + 3, T - 8, T * 2.95, T * .13); g.fill(); g.fillStyle = Q.color; g.fillRect(X(x) + 4, Y(6.36), T - 8, T * .1); for (const q of f.slots) { flat(q.x, q.y, .4, .3, "rgba(43,18,6,.1)"); if (q.tray) trayArt(q.x, q.y - .08, q.tray, .42); } });
    SEATS.forEach((y, i) => add(y + .45, () => { const x = k ? COLS - 9 : 7; g.fillStyle = INK; g.beginPath(); g.roundRect(X(x) + 1, Y(y - .48), T * 2 - 2, T * .98, T * .2); g.fill(); g.fillStyle = Q.color; g.beginPath(); g.roundRect(X(x) + 4, Y(y - .48) + 3, T * 2 - 8, T * .78, T * .17); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) if ((a + b) % 2) g.fillRect(X(x + .2) + a * T * .27, Y(y - .34) + b * T * .27, T * .27, T * .27); void i; }));
    const shut = sides[k].shut > 0, cx = k ? COLS - 4.6 : 4.6; add(-5, () => { const w = T * 6.4, h = T * .86; g.fillStyle = INK; g.beginPath(); g.roundRect(X(cx) - w / 2, Y(.02), w, h, h * .3); g.fill(); g.fillStyle = shut ? "#c92a2a" : "#fff4e4"; g.beginPath(); g.roundRect(X(cx) - w / 2 + 4, Y(.02) + 4, w - 8, h - 8, h * .25); g.fill(); g.font = font(T * .56); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = shut ? "#fff" : Q.dark; g.fillText(shut ? "مقفّل بأمر البلدية " + Math.ceil(sides[k].shut) : Q.name, X(cx), Y(.48)); });
  });
}
function trayArt(x, y, l, s) { const d = dishOf(l); if (d) at(x, y, s, () => Cook.food(d)); else l.forEach((k, i) => at(x + (i - (l.length - 1) / 2) * s * .7, y, s * .56, () => Cook.food(k))); }

// ------------------------------------------------------------------ the people
function order(c, t) {                                   // what a customer wants, above the head; a seated one also shows what goes in it
  if (c.st === "eat" || c.st === "cross" || c.st === "leave" || c.panic > 0 || c.st === "goseat") return; const small = c.kind === "kid" ? .75 : 1, hot = chefs.some(m => !m.ai && dishOf(m.tray) === c.dish);
  if (c.st !== "sit") { const y = c.y - 1.75 * small - (c.gold ? .3 : 0), r = .36 + (hot ? Math.sin(t * 8) * .03 + .04 : 0); disc(c.x, y, r + .05, INK); disc(c.x, y, r, hot ? "#ffe066" : "#fff"); at(c.x, y, .25, () => Cook.food(c.dish)); if (c.worth > 1) label("×" + c.worth, X(c.x + .42), Y(y - .26), T * .34, "#ffc23d"); return; }
  const s = c.team ? 1 : -1, need = DISH[c.dish].need, x = c.x - s * .05 - s * -1.35, y = c.y - .02, warn = c.left < .42, j = warn ? Math.sin(t * 22) * .03 : 0; ring(x + j, y, .45, c.left, moodColor(c.left), .13); disc(x + j, y, .39, hot ? "#ffe066" : "#fff"); at(x + j, y, .29, () => Cook.food(c.dish));
  need.forEach((k, i) => { const px = x + (i - (need.length - 1) / 2) * .46, py = y + .66; disc(px, py, .225, INK); disc(px, py, .19, "#fff4e4"); at(px, py, .135, () => Cook.food(k)); });
  if (warn) label("!", X(c.x), Y(c.y - 1.65 * small), T * .7, "#ff5238", "#fff"); if (c.worth > 1) label("×" + c.worth, X(x - .42), Y(y - .42), T * .38, "#ffc23d");
}
function drawGuest(c, t) {
  if (c.y < -1.2 || c.y > ROWS + 1.4) return; const up = c.hop > 0 ? Math.sin(c.hop / .8 * Math.PI) * 1.6 : c.cheer > 0 ? Math.abs(Math.sin(t * 11)) * .2 : 0; flat(c.x, c.y + .3, .32, .11, "rgba(0,0,0,.28)"); if (c.gold) disc(c.x, c.y - .2, .85 + .08 * Math.sin(t * 6), "rgba(255,210,70,.4)");
  let px = 0, py = 0, lean = 0; if (c.pull > 0 && c.yank) { const m = c.yank.m, d = dist(m, c) || 1, j = Math.max(0, .16 - (gt - c.yank.t)) * 1.6, k = c.pull * .5 + j; px = (m.x - c.x) / d * k; py = (m.y - c.y) / d * k; lean = clamp(px * 1.1, -.6, .6) + Math.sin(t * 30) * .04; if (gt - c.yank.t < .7 && d < 2.4) { g.strokeStyle = INK; g.lineWidth = T * .16; g.beginPath(); g.moveTo(X(c.x + px), Y(c.y + py - .05)); g.lineTo(X(m.x), Y(m.y - .05)); g.stroke(); g.strokeStyle = c.skin; g.lineWidth = T * .09; g.stroke(); } }
  if (c.st === "sit") flat(c.x, c.y + .22, .34, .2, "#5b3421"); stand(c.x + px, c.y + py - up - (c.st === "sit" ? .1 : 0), .51, () => Cook.person({ kind: c.kind, skin: c.skin, shirt: c.shirt, hair: c.hair, look: c.look, face: c.face, run: c.run, mood: c.mood === undefined ? 1 : c.mood, sit: c.st === "sit", eat: c.eat, fire: c.fire, panic: c.panic > 0 || c.pull > 0, cheer: c.cheer > 0, gold: c.gold }, t), c.hop > 0 ? c.hop * 8 : lean);
}
function drawChef(m, t) {
  flat(m.x, m.y + .3, .35, .12, "rgba(0,0,0,.3)"); const h = !m.ai, C = m.color; if (h) { g.strokeStyle = C; g.lineWidth = T * .07; g.beginPath(); g.ellipse(X(m.x), Y(m.y + .3), T * .46, T * .2, 0, 0, TAU); g.stroke(); }
  if (m.shield > 0 && m.spin <= 0 && Math.sin(t * 24) > .4) g.globalAlpha = .55;
  stand(m.x, m.y, .55, () => Cook.chef({ team: m.team, n: m.n, color: C, face: m.face, up: m.up, run: m.run, dizzy: m.spin > 0, tray: m.tray, pan: m.pan }, t), m.spin > 0 ? Math.sin(m.spin * 11) * .5 * Math.min(1, m.spin) + (m.spin > .5 ? m.spin * 9 : 0) : 0); g.globalAlpha = 1;
  if (m.spin > 0) for (let i = 0; i < 3; i++) at(m.x + Math.cos(t * 6 + i * 2.1) * .5, m.y - 1.1 + Math.sin(t * 6 + i * 2.1) * .14, .14, () => Draw.star(1, "#ffc23d", .12)); if (m.ring > 0) for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(255,194,61," + m.ring * .6 + ")"; g.lineWidth = 6; g.beginPath(); g.arc(X(m.x), Y(m.y), T * ((1.2 - m.ring) * 7 + i), 0, TAU); g.stroke(); }
  label(m.name, X(m.x), Y(m.y + .55), Math.max(14, T * .33), C);
}
function aim(m, t) {                                     // what the button would do, on the thing itself
  const q = m.can; if (m.ai || !q || m.spin > 0) return; const o = q.o, c = q.k === "rob" || q.k === "bonk" ? "#ff5238" : q.k === "serve" || q.k === "hold" ? "#69db7c" : m.color, b = .06 * Math.sin(t * 9); g.strokeStyle = c; g.lineWidth = T * .08; g.setLineDash([T * .2, T * .14]); g.lineDashOffset = -t * T * .7; g.beginPath(); g.ellipse(X(o.x), Y(o.y + (q.k === "crate" || q.k === "grill" || q.k === "table" || q.k === "bin" ? 0 : .18)), T * (.56 + b), T * (.5 + b), 0, 0, TAU); g.stroke(); g.setLineDash([]);
}
function bikeArt(b, t) { const D = Draw; D.circ(-.75, .55, .4, "#343a40", .1); D.circ(.8, .55, .4, "#343a40", .1); D.circ(-.75, .55, .15, "#ced4da", 0); D.circ(.8, .55, .15, "#ced4da", 0); D.line([[-.75, .3], [.35, .3], [.65, -.5]], b.c, .3); D.line([[.5, -.55], [.95, -.6]], INK, .14); D.rr(-1.35, -.85, .95, .85, .12, "#fff4e4", .1); g.save(); g.translate(-.88, -.42); g.scale(.3, .3); Cook.food("burger"); g.restore(); D.rr(-.4, -.9, .7, 1, .25, "#495057", .1); D.line([[0, -.6], [.7, -.5]], "#495057", .2); D.circ(0, -1.25, .42, b.c, .1); D.rr(.02, -1.4, .42, .24, .08, "#a5d8ff", .06); void t; }

// ------------------------------------------------------------------ the top and the bottom of the screen
function board() {
  const h = headH() - 14, mid = 250, w = Math.min(430, (W - mid) / 2 - 150);
  for (let k = 0; k < 2; k++) {                          // each score on the side of its own restaurant
    const Q = TEAMS[k], s = sides[k], x = k ? W / 2 + mid / 2 + 8 : W / 2 - mid / 2 - 8 - w, f = s.flash; g.save(); g.translate(x + w / 2, 7 + h / 2); g.scale(1 + f * .07, 1 + f * .07); g.translate(-w / 2, -h / 2); g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill(); g.fillStyle = f > .5 ? "#ffe066" : Q.color; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 16); g.fill();
    const sx = k ? h * .55 : w - h * .55, bx = k ? 5 : w - h * 1.1 - 5; g.fillStyle = INK; g.beginPath(); g.roundRect(bx, 5, h * 1.1, h - 10, 16); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = font(h * .78); g.fillStyle = "#fff"; g.fillText(s.score, sx + (k ? 5 : -5), h * .56);
    const cx = k ? (h * 1.1 + w) / 2 : (w - h * 1.1) / 2; g.fillStyle = f > .5 ? INK : "#fff"; g.font = font(h * .34); g.fillText(Q.name, cx, h * .32); g.font = font(h * .25); g.fillStyle = f > .5 ? INK : "#fff4e4"; let n = chefs.filter(m => m.team === k).map(m => m.name).join(" و "); while (n.length > 3 && g.measureText(n).width > w - h * 1.5) n = n.slice(0, -1); g.fillText(n, cx, h * .7); g.restore();
  }
}
function recipes() {                                     // every dish on offer and what goes in it
  const l = menu(), h = footH() - 10, y = H - h - 5, e = h * .62, sizes = l.map(d => h * 1.15 + DISH[d].need.length * e + 14), tot = sizes.reduce((a, b) => a + b + 10, -10); let x = W / 2 + tot / 2;
  l.forEach((d, i) => { const w = sizes[i]; x -= w; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, h, h * .32); g.fill(); g.fillStyle = "#fff4e4"; g.beginPath(); g.roundRect(x + w - h * 1.1, y + 4, h * 1.1 - 4, h - 8, h * .26); g.fill(); const ic = (k, cx, s) => { g.save(); g.translate(cx, y + h / 2 + 1); g.scale(s, s); Cook.food(k); g.restore(); }; ic(d, x + w - h * .56, h * .34); label("=", x + w - h * 1.1 - 8, y + h / 2, h * .34, "#fff"); DISH[d].need.forEach((k, j) => ic(k, x + w - h * 1.1 - 16 - e * (j + .55), h * .235)); x -= 10; });
}
function draw() {
  const t = performance.now() / 1000; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.direction = "rtl"; g.fillStyle = WD.back; g.fillRect(0, 0, W, H); Cook.use(g); g.save(); if (shakeT > 0) g.translate(Math.sin(t * 90) * shakeT * 20, Math.cos(t * 77) * shakeT * 14); g.drawImage(floor, ox, oy, T * COLS, T * ROWS); g.save(); g.beginPath(); g.rect(0, oy, W, T * ROWS); g.clip();
  for (const b of bikes) if (b.warn > 0) { g.fillStyle = "rgba(255,60,40," + (.18 + .16 * Math.sin(t * 22)) + ")"; g.fillRect(X(b.x - .5), oy, T, T * ROWS); label("!", X(b.x), Y(b.dir > 0 ? .8 : ROWS - .8), T * 1.1, "#ff5238", "#fff"); }
  const all = [], add = (y, fn) => all.push([y, fn]); furniture(add, t); for (const m of chefs) aim(m, t);
  for (const o of things) add(o.y, () => { const up = o.drop > 0 ? o.drop * 12 : 0; flat(o.x, o.y + .3, .28, .1, "rgba(0,0,0,.28)"); at(o.x, o.y - up + (o.kind === "box" ? Math.sin(t * 4 + o.x) * .05 - .05 : .12), o.kind === "box" ? .42 : .34, () => Cook.trick(o.kind), o.kind === "box" ? Math.sin(t * 3) * .1 : 0); });
  for (const c of guests) add(c.y, () => drawGuest(c, t)); for (const m of chefs) add(m.y, () => drawChef(m, t)); for (const q of mice) add(q.y, () => { flat(q.x, q.y + .2, .28, .09, "rgba(0,0,0,.28)"); at(q.x, q.y, .32, () => Cook.mouse(t, 1, q.face)); });
  if (cat) add(cat.y, () => { flat(cat.x, cat.y + .3, .5, .13, "rgba(0,0,0,.28)"); stand(cat.x, cat.y, .55, () => Cook.cat(t, cat.face, cat.loot ? dishOf(cat.loot) || cat.loot[0] : null)); }); if (insp) add(insp.y, () => { flat(insp.x, insp.y + .3, .36, .12, "rgba(0,0,0,.3)"); stand(insp.x, insp.y, .58, () => Cook.inspector({ face: insp.face, run: insp.run }, t)); });
  for (const b of bikes) if (b.warn <= 0) add(b.y + .3, () => { flat(b.x, b.y + .5, .6, .16, "rgba(0,0,0,.3)"); at(b.x, b.y, .56, () => { if (b.dir < 0) g.scale(-1, 1); bikeArt(b, t); }, b.dir > 0 ? .12 : -.12); for (let i = 0; i < 2; i++) disc(b.x - .2 + i * .3, b.y - b.dir * (.9 + ((t * 5 + i * .5) % 1) * .8), .16, "rgba(255,255,255,.4)"); });
  all.sort((a, b) => a[0] - b[0]); for (const a of all) a[1](); for (const c of guests) if (c.y > -.5 && c.y < ROWS + .8) order(c, t);
  for (const c of guests) if (c.pull > 0) {              // how close they are to losing the customer
    const w = T * 1.7, h = T * .26, x = X(c.x) - w / 2, y = Y(c.y - 2.15); g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h * .6); g.fill(); g.fillStyle = "#fff4e4"; g.beginPath(); g.roundRect(x, y, w, h, h * .5); g.fill(); g.fillStyle = c.yank.m.team === c.team ? "#ffc23d" : c.yank.m.color; g.beginPath(); g.roundRect(x, y, Math.max(h, w * Math.min(1, c.pull)), h, h * .5); g.fill(); label("شدّ!", X(c.x), y - T * .18, T * (.42 + .06 * Math.sin(t * 24)), "#ffe066");
  }
  for (const p of puffs) { if (p.food) { at(p.x, p.y, .3, () => Cook.food(p.food), p.t * 12); continue; } g.globalAlpha = 1 - p.t / p.life; disc(p.x, p.y, p.r, p.c); } g.globalAlpha = 1;
  g.restore(); for (const c of guests) bubble(c, 2.2); for (const m of chefs) bubble(m, m.tray.length ? 2.35 : 1.95); if (cat) bubble(cat, 1.1); if (insp) bubble(insp, 1.8);
  for (const p of pops) { g.globalAlpha = Math.min(1, (1.25 - p.t) * 3); label(p.text, X(p.x), Math.max(headH() + 24, Y(p.y - p.t * .9)), T * (p.big ? .62 : .42) * (1 + Math.max(0, .2 - p.t) * 2.5), p.color); } g.globalAlpha = 1; g.restore();
  if (K.phase !== "over") { board(); recipes(); }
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
layout(); requestAnimationFrame(frame);
window.__cook = { K, act, openBox, step, draw, fireEvent, target, guest, members, FURN, TRICKS, EVENTS, field, isFree, get chefs() { return chefs; }, get guests() { return guests; }, get sides() { return sides; }, get left() { return left; }, set left(v) { left = v; }, get insp() { return insp; }, get cat() { return cat; }, get mice() { return mice; }, get things() { return things; }, get WD() { return WD; }, set WD(v) { WD = v; layout(); }, set intro(v) { intro = v; }, get ev() { return ev; } };      // for testing
