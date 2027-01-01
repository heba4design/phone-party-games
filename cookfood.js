// «اخطف الزبون»: what is cooked and what goes in it, and a small picture of everything, for the bubbles on the TV and for the phones. A picture fits in a circle of radius 1.
const INK = "#2b1206", TAU = Math.PI * 2;
export const ING = { bread: "خبز", lettuce: "خس", tomato: "طماط", rice: "رز", chicken: "دجاج", beef: "لحم" };
export const CRATES = ["bread", "lettuce", "tomato", "rice", "chicken", "beef"], RAW = { chicken: 1, beef: 1 };
export const DISH = {                                           // "+" after a name: it has to come off the grill
  salad: { name: "سلطة", need: ["lettuce", "tomato"] }, burger: { name: "برجر", need: ["bread", "beef+"] }, shawarma: { name: "شاورما", need: ["bread", "chicken+"] },
  kabsa: { name: "كبسة", need: ["rice", "chicken+"] }, royal: { name: "برجر ملكي", need: ["bread", "beef+", "tomato"] },
  mandi: { name: "مندي", need: ["rice", "beef+"] },
};
// which dish is on a tray, if any · what something will be once it is grilled · can all of this still become one dish?
export const dishOf = tray => { const a = [...tray].sort().join(); for (const k in DISH) if ([...DISH[k].need].sort().join() === a) return k; return null; };
export const done = k => RAW[k] ? k + "+" : k;
export const fits = list => { const l = list.map(done); if (new Set(l).size !== l.length) return false; return Object.values(DISH).some(d => l.every(k => d.need.includes(k))); };
const Draw = (() => {                                    // the shapes everything is made of: a filled form with a dark edge
  let g = null;
  const fs = (f, s) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = INK; g.lineWidth = s; g.stroke(); } };
  const circ = (x, y, r, f, s = .1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fs(f, s); };
  const oval = (x, y, a, b, f, s = .1) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); fs(f, s); };
  const rr = (x, y, w, h, r, f, s = .1) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(f, s); };
  const poly = (pts, f, s = .1) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); fs(f, s); };
  const line = (pts, c, w) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const star = (r, f, s) => { const l = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * .46 : r; l.push([Math.cos(a) * q, Math.sin(a) * q]); } poly(l, f, s); };
  return { circ, oval, rr, line, poly, star, use: ctx => { g = ctx; g.lineCap = g.lineJoin = "round"; } };
})();
const { circ, oval, rr, line, poly } = Draw; let g = null;
const star = (r, f, s, x, y) => { g.save(); g.translate(x, y); Draw.star(r, f, s); g.restore(); };
const arc = (x, y, r, a, b, w = .08, c = INK) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const leg = (c, c2) => { line([[.35, .35], [.82, .78]], INK, .36); line([[.35, .35], [.8, .76]], "#fff4e4", .2); circ(.82, .66, .13, "#fff4e4", .06); circ(.7, .84, .13, "#fff4e4", .06); g.save(); g.rotate(.75); oval(-.18, 0, .82, .6, c, .1); oval(-.34, -.18, .34, .16, c2, 0); g.restore(); };
const steak = (c, c2) => { g.beginPath(); g.moveTo(-.85, .1); g.bezierCurveTo(-.95, -.7, -.1, -.85, .4, -.62); g.bezierCurveTo(1, -.4, 1, .45, .5, .62); g.bezierCurveTo(0, .78, -.75, .8, -.85, .1); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); arc(0, .05, .5, 2.6, 5.2, .13, c2); circ(.42, -.05, .17, "#fff4e4", .06); };
const grid = () => { for (const k of [-.4, 0, .4]) line([[k - .22, -.36], [k + .22, .36]], "rgba(43,18,6,.55)", .1); };
const bun = (y0, y1) => { rr(-.82, y1, 1.64, .36, .17, "#e8963c", .09); g.beginPath(); g.arc(0, y0, .82, Math.PI, 0); g.closePath(); g.fillStyle = "#f2a84b"; g.fill(); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); for (const [x, y] of [[-.4, -.32], [0, -.52], [.4, -.3], [.12, -.2]]) oval(x, y0 + y, .08, .05, "#fff4e4", 0); };
const plate = () => { oval(0, .45, 1, .42, "#fff", .09); oval(0, .4, .74, .27, "#dfe6ea", 0); };
const FOOD = {
  bread() { rr(-.85, -.1, 1.7, .62, .28, "#e8963c", .1); g.beginPath(); g.arc(0, .02, .8, Math.PI, 0); g.closePath(); g.fillStyle = "#f2b562"; g.fill(); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); line([[-.4, -.35], [-.2, -.12]], "#c97622", .1); line([[0, -.45], [.2, -.2]], "#c97622", .1); line([[.36, -.36], [.52, -.14]], "#c97622", .1); },
  lettuce() { for (let i = 0; i < 9; i++) circ(Math.cos(i * TAU / 9) * .62, Math.sin(i * TAU / 9) * .56, .34, i % 2 ? "#5bbf4a" : "#74d25f", .08); circ(0, 0, .6, "#8ee274", 0); line([[0, .55], [0, -.35]], "#e6ffd9", .11); line([[0, .2], [-.34, -.1]], "#e6ffd9", .08); line([[0, .05], [.34, -.25]], "#e6ffd9", .08); },
  tomato() { circ(0, .08, .78, "#f03e3e", .1); oval(-.3, -.2, .2, .13, "rgba(255,255,255,.6)", 0); star(.42, "#2f9e44", .08, 0, -.62); },
  rice() { g.beginPath(); g.arc(0, .02, .72, Math.PI, 0); g.closePath(); g.fillStyle = "#fffdf2"; g.fill(); g.strokeStyle = INK; g.lineWidth = .09; g.stroke(); for (const [x, y] of [[-.3, -.25], [.05, -.45], [.35, -.2], [-.05, -.15]]) oval(x, y, .1, .05, "#e2d9b8", 0); poly([[-.88, 0], [.88, 0], [.5, .78], [-.5, .78]], "#3f8fd2", .1); },
  chicken() { leg("#ffb9b0", "#ffd6cf"); }, beef() { steak("#e8475a", "#ffb3bd"); },
  "chicken+"() { leg("#c9752b", "#eda659"); grid(); }, "beef+"() { steak("#8f4a22", "#b86b3a"); grid(); },
  burnt() { steak("#26211f", "#4a423e"); circ(-.3, -.1, .09, "#ff6b1a", 0); circ(.1, .3, .07, "#ff6b1a", 0); },
  salad() { for (const [x, y, c] of [[-.5, -.1, "#5bbf4a"], [-.1, -.32, "#8ee274"], [.4, -.15, "#5bbf4a"], [.1, -.05, "#74d25f"]]) circ(x, y, .36, c, .07); circ(-.22, -.12, .2, "#f03e3e", .06); circ(.5, -.3, .18, "#f03e3e", .06); poly([[-.95, 0], [.95, 0], [.55, .8], [-.55, .8]], "#fff4e4", .1); line([[-.75, .28], [.75, .28]], "#ff9d2e", .12); },
  burger() { line([[-.8, .3], [-.5, .44], [-.2, .3], [.1, .44], [.4, .3], [.8, .4]], "#74d25f", .22); rr(-.84, .08, 1.68, .24, .12, "#7a3d1b", .08); bun(.02, .46); },
  royal() { rr(-.8, .3, 1.6, .2, .1, "#7a3d1b", .07); rr(-.8, .1, 1.6, .16, .08, "#f03e3e", .06); rr(-.84, -.1, 1.68, .18, .09, "#7a3d1b", .07); bun(-.14, .5); poly([[-.34, -.86], [-.42, -1.3], [-.16, -1.1], [0, -1.42], [.16, -1.1], [.42, -1.3], [.34, -.86]], "#ffc23d", .08); },
  shawarma() { g.save(); g.rotate(.5); for (const [x, c] of [[-.3, "#74d25f"], [0, "#c9752b"], [.28, "#f03e3e"]]) circ(x, -.62, .25, c, .07); rr(-.48, -.62, .96, 1.5, .36, "#f3cf95", .1); poly([[-.48, .05], [.48, -.2], [.48, .7], [-.48, .7]], "#fff", .07); line([[-.4, .3], [.42, .08]], "#ee4a12", .12); g.restore(); },
  kabsa() { plate(); g.beginPath(); g.ellipse(0, .3, .74, .56, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#ffcf5c"; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); for (const [x, y] of [[-.45, .1], [.42, .05], [-.2, .2], [.2, .2]]) oval(x, y, .09, .05, "#fff4e4", 0); g.save(); g.translate(.02, -.28); g.scale(.58, .58); leg("#c9752b", "#eda659"); g.restore(); },
};
FOOD.flame = () => { for (const [k, c] of [[1, "#ff5238"], [.68, "#ff9d2e"], [.38, "#ffe066"]]) { g.beginPath(); g.moveTo(0, -1.1 * k + (1 - k) * .55); g.bezierCurveTo(.25 * k, -.55 * k + (1 - k) * .5, .85 * k, -.1 * k + (1 - k) * .4, .62 * k, .5 * k + (1 - k) * .6); g.bezierCurveTo(.4 * k, .98, -.4 * k, .98, -.62 * k, .5 * k + (1 - k) * .6); g.bezierCurveTo(-.8 * k, .05 * k + (1 - k) * .4, -.3 * k, -.2 * k + (1 - k) * .4, 0, -1.1 * k + (1 - k) * .55); g.closePath(); g.fillStyle = c; g.fill(); if (k === 1) { g.strokeStyle = INK; g.lineWidth = .12; g.stroke(); } } };
FOOD.mandi = () => { plate(); g.beginPath(); g.ellipse(0, .3, .78, .5, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#ffe08a"; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); for (const [x, y, c] of [[-.55, .14, "#e8590c"], [.5, .1, "#e8590c"], [-.32, .22, "#fff4e4"], [.28, .22, "#fff4e4"]]) oval(x, y, .1, .05, c, 0); g.save(); g.translate(0, -.24); g.scale(.6, .54); steak("#8f4a22", "#b86b3a"); grid(); g.restore(); };
// the other things a button can be about
Object.assign(FOOD, {
  pan() { g.save(); g.rotate(-.7); rr(.42, -.15, .78, .3, .12, "#c98b4e", .1); circ(-.22, 0, .72, "#4a5260", .1); circ(-.22, 0, .5, "#6b7585", 0); arc(-.22, 0, .36, 3.6, 4.9, .1, "#a4afbd"); g.restore(); },
  call() { poly([[-.7, -.24], [.3, -.72], [.3, .6], [-.7, .22]], "#ff9d2e", .1); rr(-.92, -.28, .3, .54, .1, INK, 0); oval(.32, -.06, .18, .66, "#ffe066", .08); line([[-.38, .3], [-.26, .78]], INK, .2); for (const r of [.62, .9]) arc(.3, -.06, r, -.55, .55, .11, "#fff4e4"); },
  pull() { circ(0, -.38, .36, "#ffcf5c", .09); rr(-.36, .02, .72, .74, .28, "#845ef7", .09); for (const s of [-1, 1]) { line([[s * .42, .28], [s * .86, .28]], INK, .3); line([[s * .42, .28], [s * .86, .28]], "#fff4e4", .15); poly([[s * .78, .02], [s * 1.1, .28], [s * .78, .54]], "#fff4e4", .08); } },
  joke() { circ(0, 0, .84, "#ffe066", .1); g.beginPath(); g.arc(0, -.02, .56, .05, Math.PI - .05); g.closePath(); g.fillStyle = "#7a1414"; g.fill(); g.strokeStyle = INK; g.lineWidth = .09; g.stroke(); oval(0, .36, .26, .13, "#ff7a86", 0); arc(-.34, -.3, .17, Math.PI + .2, -.2, .1); arc(.34, -.3, .17, Math.PI + .2, -.2, .1); },
  bin() { poly([[-.6, -.3], [.6, -.3], [.46, .9], [-.46, .9]], "#7b8794", .1); for (const k of [-.25, 0, .25]) line([[k, 0], [k * .85, .7]], "#4d5763", .09); oval(0, -.32, .72, .2, "#9aa5b1", .09); circ(0, -.56, .1, "#9aa5b1", .07); },
  tray() { oval(0, .2, .98, .42, "#8b95a3", .1); oval(0, .12, .8, .3, "#c9d2dc", 0); },
});
// one picture with its middle at x, y
export function drawFood(ctx, k, x, y, r) { const was = g; g = ctx; Draw.use(ctx); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = ctx.lineJoin = "round"; (FOOD[k] || FOOD.burnt)(); ctx.restore(); g = was; if (was) Draw.use(was); }
// … and as the address of an image
const pics = new Map(); export const foodPic = k => { let u = pics.get(k); if (!u) { const c = document.createElement("canvas"); c.width = c.height = 168; drawFood(c.getContext("2d"), k, 84, 90, 62); pics.set(k, u = c.toDataURL()); } return u; };
