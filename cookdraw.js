// Everything cook.html draws: the street, the two restaurants, the food, the chefs, the customers and the pests.
// Shapes come from Draw (munchdraw.js). A figure is about two units tall and stands on y = 1; an icon fits in a circle of radius 1.
"use strict";
const COLS = 28, ROWS = 13;
const TEAMS = [
  { name: "مطعم أبو شطة", color: "#ff5238", dark: "#a81f0d", soft: "#ffe6d8", soft2: "#ffd3bd", wall: "#c93a20", cols: ["#ff5238", "#ff9d2e"] },
  { name: "مطعم أبو ثلجة", color: "#2b9bff", dark: "#0e5ba6", soft: "#e0f3ff", soft2: "#c6e6fb", wall: "#1e74c4", cols: ["#2b9bff", "#1fc7b6"] },
];
const ING = { bread: "خبز", lettuce: "خس", tomato: "طماط", rice: "رز", chicken: "دجاج", beef: "لحم" };
const CRATES = ["bread", "lettuce", "tomato", "rice", "chicken", "beef"], RAW = { chicken: 1, beef: 1 };
const DISH = {                                           // "+" after a name: it has to come off the grill
  salad: { name: "سلطة", need: ["lettuce", "tomato"] }, burger: { name: "برجر", need: ["bread", "beef+"] }, shawarma: { name: "شاورما", need: ["bread", "chicken+"] },
  kabsa: { name: "كبسة", need: ["rice", "chicken+"] }, royal: { name: "برجر ملكي", need: ["bread", "beef+", "tomato"] },
};
const THEMES = [
  { id: "day", name: "حارتنا", road: "#6f7f8f", road2: "#64748a", line: "#ffe066", walk: "#ecd9b2", walk2: "#e0c995", back: "#5da84f" },
  { id: "night", name: "سوق الليل", road: "#3b3560", road2: "#353058", line: "#ffc23d", walk: "#6f5f97", walk2: "#63548a", back: "#1c1836", night: true },
  { id: "beach", name: "الكورنيش", road: "#f3d795", road2: "#eccc82", line: "#ffffff", walk: "#bfe6df", walk2: "#a9d9d1", back: "#1fa3b5", beach: true },
];
const Cook = (() => {
  const { circ, oval, rr, line, poly } = Draw; let g = null;
  const star = (r, f, s, x, y) => { g.save(); g.translate(x, y); Draw.star(r, f, s); g.restore(); };
  const arc = (x, y, r, a, b, w = .08, c = INK) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const steam = (t, c = "rgba(255,255,255,.75)") => { for (let i = 0; i < 3; i++) { const q = (t * .8 + i / 3) % 1; circ(-.4 + i * .4 + Math.sin(t * 4 + i) * .1, -.8 - q * .9, .2 * (1 - q) + .05, c, 0); } };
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
  const food = k => (FOOD[k] || FOOD.burnt)();
  const TRICK = {
    banana: () => Draw.icon("banana"),
    chili() { g.save(); g.rotate(.5); rr(-.42, -.45, .84, 1.35, .22, "#e03131", .1); rr(-.22, -.95, .44, .55, .1, "#2f9e44", .09); rr(-.42, -.05, .84, .5, 0, "#fff4e4", .07); poly([[-.2, .3], [0, 0], [.22, .2], [.05, .38]], "#e03131", 0); g.restore(); },
    stache() { for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, -.1); g.bezierCurveTo(k * .4, -.55, k * .8, -.1, k * 1, -.35); g.bezierCurveTo(k * .98, .35, k * .4, .5, 0, .18); g.closePath(); g.fillStyle = "#3a2213"; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); } },
    mega() { poly([[-.75, -.28], [.35, -.8], [.35, .62], [-.75, .22]], "#ff9d2e", .1); rr(-.95, -.3, .3, .54, .1, INK, 0); oval(.36, -.09, .2, .72, "#ffe066", .08); line([[-.4, .3], [-.28, .82]], INK, .2); for (const r of [.75, 1]) arc(.35, -.09, r - .1, -.5, .5, .1, "#fff"); },
    mouse() { mouse(0, .6, 1); },
    box() { rr(-.8, -.8, 1.6, 1.6, .3, "#7048e8", .11); rr(-.8, -.14, 1.6, .28, 0, "#9775fa", 0); g.fillStyle = "#ffc23d"; g.strokeStyle = INK; g.lineWidth = .16; g.font = "1.5px Lalezar, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("؟", 0, .1); g.fillText("؟", 0, .1); },
  };
  const trick = k => TRICK[k]();
  function mouse(t, s = 1, face = 1) { g.save(); g.scale(s * face, s); line([[-.7, .5], [-1.1, .3 + Math.sin(t * 14) * .12], [-1.35, .5]], "#ffb3c1", .12); for (const x of [-.4, .3]) line([[x, .7], [x + Math.sin(t * 24 + x * 9) * .2, .98]], INK, .13); oval(-.05, .35, .82, .5, "#9aa0ad", .1); circ(.35, -.12, .3, "#9aa0ad", .09); circ(.35, -.12, .16, "#ffb3c1", 0); circ(.52, .2, .1, INK, 0); circ(.8, .36, .1, "#ff7aa8", .05); g.restore(); }
  function cat(t, face, loot) { g.save(); g.scale(face, 1); line([[-.8, .2], [-1.15, -.3], [-.95 + Math.sin(t * 8) * .15, -.8]], INK, .3); line([[-.8, .2], [-1.15, -.3], [-.95 + Math.sin(t * 8) * .15, -.8]], "#f08c1e", .17); for (const x of [-.55, -.2, .3, .6]) line([[x, .55], [x + Math.sin(t * 20 + x * 7) * .22, .98]], INK, .2); oval(-.05, .25, .9, .48, "#f08c1e", .1); line([[-.4, -.15], [-.35, .2]], "#c76a0a", .1); line([[-.1, -.2], [-.08, .16]], "#c76a0a", .1); poly([[.4, -.5], [.42, -1.08], [.76, -.72]], "#f08c1e", .08); poly([[.8, -.72], [1.14, -1.08], [1.16, -.5]], "#f08c1e", .08); circ(.78, -.3, .48, "#f08c1e", .1); for (const x of [.62, .98]) { rr(x - .13, -.5, .28, .2, .05, INK, 0); } line([[.4, -.42], [1.2, -.42]], INK, .09); oval(.8, -.14, .1, .07, "#ff7aa8", .04); if (loot) { g.save(); g.translate(1.08, .12); g.scale(.46, .46); food(loot); g.restore(); } g.restore(); }

  // a chef. p: team, n (first or second of the team), color, face, up, run, dizzy, stache (shown as the other team), tray, pan (0..1 swing), busy
  const SKIN = ["#f3c08f", "#d99a66", "#a86b3f", "#ffd9b8", "#c5844f"];
  function chef(p, t) {
    const s = p.run ? Math.sin(p.run) : 0, c = p.run ? Math.cos(p.run) : 0, hop = p.run ? Math.abs(s) * .09 : Math.sin(t * 3 + p.n * 2) * .02, skin = SKIN[(p.n * 2 + p.team) % 5];
    g.save(); if (p.face < 0) g.scale(-1, 1);
    for (const k of [-1, 1]) { const a = s * k; line([[k * .24, .45], [k * .22 + a * .3, .88 - Math.max(0, c * k) * .16]], "#3a4252", .27); oval(k * .22 + a * .3 + .1, .92 - Math.max(0, c * k) * .16, .23, .13, INK, 0); }
    g.translate(0, -hop); if (p.run) g.rotate(.06);
    rr(-.6, -.5, 1.2, 1.12, .4, "#fff", .1); if (!p.up) { rr(-.38, -.12, .84, .74, .16, p.color, .08); line([[-.32, -.12], [-.2, -.5]], p.color, .12); line([[.4, -.12], [.3, -.5]], p.color, .12); circ(.04, .2, .1, "#fff4e4", 0); } else line([[-.55, .08], [.55, .08]], p.color, .16);
    const has = p.tray && p.tray.length, sw = s * .3;
    if (has) { line([[-.52, -.16], [-.7, -.62], [-.5, -1.1]], INK, .22); line([[.52, -.16], [.7, -.62], [.5, -1.1]], INK, .22); }
    else if (p.pan > 0) { g.save(); g.translate(.5, -.2); g.rotate(-1.9 + (1 - p.pan) * 3); line([[0, 0], [.42, 0]], INK, .22); line([[.4, 0], [1, 0]], "#8a5a2b", .17); oval(1.42, 0, .46, .46, "#49505c", .1); oval(1.42, 0, .28, .28, "#69727f", 0); g.restore(); line([[-.54, -.1], [-.85, .25]], INK, .2); }
    else { line([[-.54, -.1], [-.84, .28 + sw]], INK, .2); line([[.54, -.1], [.84, .28 - sw]], INK, .2); }
    circ(.04, -.8, .52, skin, .1);
    if (!p.up) {
      if (p.dizzy) for (const x of [-.12, .3]) { circ(x, -.86, .17, "#fff", .05); g.beginPath(); for (let i = 0; i < 14; i++) g.lineTo(x + Math.cos(i * .8 + t * 9) * i * .011, -.86 + Math.sin(i * .8 + t * 9) * i * .011); g.strokeStyle = INK; g.lineWidth = .05; g.stroke(); }
      else if (Math.sin(t * 1.4 + p.n * 3 + p.team) > .985) { line([[-.2, -.86], [-.04, -.86]], INK, .07); line([[.22, -.86], [.38, -.86]], INK, .07); } else { circ(-.1, -.86, .085, INK, 0); circ(.32, -.86, .085, INK, 0); }
      oval(.2, -.68, .12, .09, skin, .06);
      if (p.stache) { g.save(); g.translate(.16, -.52); g.scale(.44, .44); TRICK.stache(); g.restore(); } else if (p.dizzy) oval(.14, -.46, .1, .08, INK, 0); else { line([[-.08, -.56], [.14, -.6], [.36, -.56]], "#4a2c17", .12); arc(.14, -.54, .15, .3, Math.PI - .3, .06); }
    }
    const tilt = Math.sin(t * 2 + p.n) * .04 + s * .05; g.save(); g.translate(.02, -1.16); g.rotate(tilt);                    // the hat: the first of a team wears a tall one, the second a puffy one
    if (p.n) { for (const [x, y, r] of [[-.36, -.34, .3], [.36, -.34, .3], [0, -.52, .38]]) circ(x, y, r, "#fff", .08); rr(-.44, -.3, .88, .36, .08, "#fff", 0); } else { poly([[-.42, .02], [-.5, -.82], [-.2, -.95], [.2, -.95], [.5, -.82], [.42, .02]], "#fff", .09); line([[-.16, -.3], [-.18, -.78]], "#d5dbe3", .06); line([[.16, -.3], [.18, -.78]], "#d5dbe3", .06); }
    rr(-.48, -.22, .96, .28, .08, p.color, .08); g.restore(); g.restore();
    if (has) { g.save(); g.translate(0, -1.2 - hop); oval(0, 0, .86, .2, "#adb5bd", .08); const d = dishOf(p.tray); if (d) { g.translate(0, -.62); g.scale(.72, .72); food(d); } else p.tray.forEach((k, i) => { g.save(); g.translate((i - (p.tray.length - 1) / 2) * .6, -.42 - (i % 2) * .08); g.scale(.46, .46); food(k); g.restore(); }); g.restore(); }
  }

  // a customer. c: kind, skin, shirt, look (hair), face, run, mood 0..1, eat, fire, sit, gold
  const HAIR = [
    c => { g.beginPath(); g.arc(0, -.86, .53, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); },
    c => { for (let i = 0; i < 7; i++) circ(-.5 + i * .17, -1.08 - Math.sin(i / 6 * Math.PI) * .3, .22, c, .06); },
    c => { poly([[-.52, -.88], [-.6, -1.2], [-.3, -1.12], [-.18, -1.52], [.06, -1.16], [.3, -1.5], [.36, -1.1], [.62, -1.22], [.5, -.88]], c, .08); },
    c => { g.beginPath(); g.arc(0, -.9, .54, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); line([[.4, -.92], [.86, -.9]], INK, .2); line([[.4, -.92], [.84, -.9]], c, .1); },
    c => { rr(-.6, -1.32, 1.2, 1.1, .5, c, .08); },
  ];
  function person(c, t) {
    const small = c.kind === "kid", s = c.run ? Math.sin(c.run) : 0, k2 = c.run ? Math.cos(c.run) : 0; g.save(); if (c.face < 0) g.scale(-1, 1); if (small) { g.translate(0, .28); g.scale(.72, .72); }
    if (!c.sit) for (const k of [-1, 1]) { const a = s * k; line([[k * .22, .45], [k * .2 + a * .3, .88 - Math.max(0, k2 * k) * .16]], "#4a3b52", .24); oval(k * .2 + a * .3 + .1, .93 - Math.max(0, k2 * k) * .16, .2, .12, INK, 0); }
    else { line([[.1, .45], [.5, .5], [.5, .86]], "#4a3b52", .24); }
    g.translate(0, -Math.abs(s) * .08); if (c.fire) g.rotate(Math.sin(t * 30) * .08);
    if (c.look === 4 && !c.gold) HAIR[4](c.hair);
    rr(-.52, -.45, 1.04, 1.06, .36, c.gold ? "#ffc23d" : c.shirt, .1); if (c.kind === "critic") { poly([[-.1, -.4], [.16, -.4], [.04, .2]], "#e03131", .05); } if (c.kind === "star") star(.26, "#ffe066", .05, .05, .02);
    const up = c.fire || c.panic || c.cheer; line([[-.46, -.16], up ? [-.8, -.7 + Math.sin(t * 18) * .12] : [-.72, .22 + s * .25]], INK, .18); line([[.46, -.16], up ? [.8, -.7 - Math.sin(t * 18) * .12] : c.eat ? [.5, -.4 + Math.sin(t * 14) * .12] : [.72, .22 - s * .25]], INK, .18);
    if (c.kind === "granny") { g.save(); g.translate(.78, .3); g.rotate(Math.sin(t * 5) * .15); rr(-.26, -.05, .52, .42, .1, "#a61e4d", .07); arc(0, -.05, .17, Math.PI, 0, .07); g.restore(); }
    const red = c.sit && c.mood < .28 || c.fire; circ(0, -.8, .5, c.gold ? "#ffe9a8" : red ? "#f2705a" : c.skin, .1);
    if (c.kind === "granny") { circ(0, -1.42, .24, "#e9ecef", .07); HAIR[0]("#e9ecef"); circ(-.1, -.8, .17, "rgba(255,255,255,.5)", .06); circ(.28, -.8, .17, "rgba(255,255,255,.5)", .06); } else if (c.look !== 4 && !c.gold) HAIR[c.look](c.hair); else if (!c.gold) { g.beginPath(); g.arc(0, -.86, .53, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = c.hair; g.fill(); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); }
    if (c.gold) poly([[-.4, -1.16], [-.5, -1.66], [-.2, -1.4], [0, -1.76], [.2, -1.4], [.5, -1.66], [.4, -1.16]], "#ffc23d", .08);
    if (c.kind === "star" || c.kind === "critic") { if (c.kind === "star") { rr(-.28, -.95, .34, .24, .07, INK, 0); rr(.1, -.95, .34, .24, .07, INK, 0); line([[-.3, -.88], [.42, -.88]], INK, .07); } else { circ(.28, -.84, .18, "rgba(255,255,255,.6)", .06); line([[.28, -.66], [.22, -.36]], "#ffc23d", .05); circ(-.1, -.84, .08, INK, 0); circ(.28, -.84, .08, INK, 0); rr(-.36, -1.62, .74, .4, .06, INK, 0); line([[-.56, -1.22], [.58, -1.22]], INK, .13); } }
    else if (c.eat) { line([[-.2, -.86], [-.02, -.82]], INK, .07); line([[.2, -.82], [.38, -.86]], INK, .07); } else { const e = c.panic || c.fire ? .12 : .08; circ(-.1, -.84, e, INK, 0); circ(.28, -.84, e, INK, 0); if (c.sit && c.mood < .45) { line([[-.26, -1.04], [0, -.94]], INK, .08); line([[.44, -1.04], [.18, -.94]], INK, .08); } }
    if (c.fire) { oval(.1, -.52, .16, .13, INK, 0); for (let i = 0; i < 4; i++) { const q = (t * 3 + i / 4) % 1; circ(.3 + q * 1.1, -.52 - q * .2, .14 + q * .2, ["#ffe066", "#ff9d2e", "#ff5238", "#e03131"][i], 0); } }
    else if (c.panic) oval(.1, -.52, .15, .17, INK, 0); else if (c.eat) { circ(-.16, -.58, .12, red ? "#f2705a" : c.skin, .05); circ(.34, -.58, .12, c.skin, .05); line([[0, -.54], [.18, -.54]], INK, .07); }
    else if (c.sit && c.mood < .28) arc(.1, -.42, .16, Math.PI + .3, -.3, .08); else if (c.sit && c.mood < .6) line([[-.02, -.54], [.22, -.54]], INK, .08); else { g.beginPath(); g.arc(.1, -.62, .18, .1, Math.PI - .1); g.closePath(); g.fillStyle = "#7a1414"; g.fill(); g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); }
    g.restore();
  }
  function inspector(p, t) { person(Object.assign({ kind: "man", skin: "#e0a873", shirt: "#2b8a3e", look: 3, hair: "#1c5d27", mood: 1 }, p), t); g.save(); g.scale(p.face, 1); rr(.5, -.28, .52, .66, .06, "#fff4e4", .07); for (const y of [-.1, .06, .22]) line([[.6, y], [.92, y]], "#868e96", .05); g.restore(); }

  // ---------------------------------------------------------------- the place itself, painted once for every match
  function street(TH, T, dpr) {
    const cv = document.createElement("canvas"); cv.width = Math.round(COLS * T * dpr); cv.height = Math.round(ROWS * T * dpr); const was = g, c = cv.getContext("2d"); use(c); c.scale(T * dpr, T * dpr); c.lineCap = c.lineJoin = "round";
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const team = x < 9 ? 0 : x > 18 ? 1 : -1; c.fillStyle = team >= 0 ? ((x + y) % 2 ? TEAMS[team].soft : TEAMS[team].soft2) : x < 11 || x > 16 ? ((x + y) % 2 ? TH.walk : TH.walk2) : (y % 2 ? TH.road : TH.road2); c.fillRect(x, y, 1.02, 1.02); }
    for (const x of [11, 17]) { c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(x - .08, 0, .16, ROWS); }
    if (TH.beach) { for (let i = 0; i < 60; i++) circ(11.3 + Math.random() * 5.4, Math.random() * ROWS, .05, "rgba(160,110,40,.4)", 0); for (const [x, y] of [[12, 3], [16, 8.6], [12.4, 10.6]]) star(.24, "#ff8a5c", .05, x, y); } else for (let y = .4; y < ROWS; y += 1.7) { c.fillStyle = TH.line; c.beginPath(); c.roundRect(13.88, y, .24, .95, .1); c.fill(); }
    if (TH.night) for (let y = 1; y < ROWS; y += 3) for (const x of [10.6, 17.4]) { const q = c.createRadialGradient(x, y, .1, x, y, 2.2); q.addColorStop(0, "rgba(255,194,61,.5)"); q.addColorStop(1, "transparent"); c.fillStyle = q; c.fillRect(x - 2.2, y - 2.2, 4.4, 4.4); }
    for (const k of [0, 1]) { c.save(); if (k) { c.translate(COLS, 0); c.scale(-1, 1); } const Q = TEAMS[k];                       // a rug in front of the seats, the walls, the crates
      c.fillStyle = Q.color; c.globalAlpha = .28; c.beginPath(); c.roundRect(9.15, 2.1, 1.7, 8.9, .5); c.fill(); c.globalAlpha = 1;
      c.fillStyle = Q.dark; c.fillRect(0, 0, 9, 1); c.fillRect(0, 12, 9, 1); c.fillRect(0, 0, 1, ROWS); c.fillStyle = Q.wall; c.fillRect(0, 0, 9, .5); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(1, 1, 8, .2); c.fillRect(1, 1, .18, 11);
      c.restore(); }
    if (was) use(was); return cv;
  }
  function use(c) { g = c; Draw.use(c); }
  return { food, trick, mouse, cat, chef, person, inspector, street, steam, use, SKIN };
})();
// which dish is on a tray, if any
const dishOf = tray => { const a = [...tray].sort().join(); for (const k in DISH) if ([...DISH[k].need].sort().join() === a) return k; return null; };
