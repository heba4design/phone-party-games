// Everything that is drawn in munch.html: the eight worlds, the little thieves and their hats, the monsters, the loot and the weapons.
// Characters and things are drawn around 0,0 with a radius of 1 and their feet at y = 1 (the caller moves and scales).
"use strict";
const INK = "#2b1206", TAU = Math.PI * 2;
// gen: the layouts it may use (munchcore.js); twist: what is special there; loot: what is stolen there
const WORLDS = [
  { id: "garden", name: "الحديقة المسحورة", twist: "العشب الطويل يخبّيكم من الوحوش", gen: ["hedge", "blocks"], floor: ["#8ed06a", "#83c75f"], top: "#2f8f3a", side: "#1c5d27", back: "#173d1c", loot: "strawberry" },
  { id: "market", name: "السوبرماركت", twist: "السيور تسحبكم معها", gen: ["aisles"], floor: ["#f6ecd9", "#eadcc0"], top: "#c9722c", side: "#8a4716", back: "#5b2c0c", loot: "can" },
  { id: "ice", name: "جبل الثلج", twist: "الأرض تزحلق!", gen: ["cave", "blocks"], floor: ["#d6f1ff", "#c7e8fa"], top: "#ffffff", side: "#74b9e0", back: "#2c6a94", loot: "cone" },
  { id: "volcano", name: "بطن البركان", twist: "ابعدوا عن الفتحات إذا احمرّت", gen: ["cave", "rings"], floor: ["#5b3a3a", "#523333"], top: "#33201f", side: "#170c0c", back: "#1d0d0b", loot: "gem" },
  { id: "haunted", name: "البيت المسكون", twist: "انطفت الأنوار، وما معكم إلا الفانوس", gen: ["rooms"], floor: ["#7b5a8c", "#715182"], top: "#43305e", side: "#251838", back: "#160d24", loot: "candle" },
  { id: "space", name: "محطة الفضاء", twist: "البوابات تنقلكم للجهة الثانية", gen: ["rooms", "rings"], floor: ["#39456b", "#344063"], top: "#9fb0dc", side: "#55648f", back: "#0d1122", loot: "star" },
  { id: "candy", name: "مصنع الحلويات", twist: "الجيلي ينطّطكم فوق الجدران", gen: ["blocks", "aisles"], floor: ["#ffdcea", "#ffcfe1"], top: "#8a4b2b", side: "#552a14", back: "#b8437a", loot: "donut" },
  { id: "temple", name: "المعبد المفقود", twist: "انتبهوا من الصخرة المتدحرجة", gen: ["hedge", "rings"], floor: ["#f0d193", "#e8c682"], top: "#c98f35", side: "#86581a", back: "#54350c", loot: "coin" },
];
const Draw = (() => {
  let g = null;
  const fs = (f, s) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = INK; g.lineWidth = s; g.stroke(); } };
  const circ = (x, y, r, f, s = .1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fs(f, s); };
  const oval = (x, y, a, b, f, s = .1) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); fs(f, s); };
  const rr = (x, y, w, h, r, f, s = .1) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(f, s); };
  const poly = (pts, f, s = .1) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); fs(f, s); };
  const line = (pts, c, w) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const eye = (x, y, r, lx, ly) => { circ(x, y, r, "#fff", .07); circ(x + lx * r * .42, y + ly * r * .42, r * .48, INK, 0); };
  const HATS = [
    () => { oval(0, -.86, .74, .17, "#fff4e4", .08); circ(0, -1.18, .34, "#fff4e4", .08); circ(-.32, -1.1, .26, "#fff4e4", .08); circ(.32, -1.1, .26, "#fff4e4", .08); g.fillStyle = "#fff4e4"; g.fillRect(-.42, -1.12, .84, .22); },          // chef
    () => { poly([[-.4, -.82], [0, -1.75], [.4, -.82]], "#ffc23d", .09); circ(0, -1.75, .15, "#ee4a12", .07); line([[-.2, -1.2], [.27, -1.08]], "#ee4a12", .12); },          // party
    () => { poly([[-.36, -.82], [-.28, -1.4], [.28, -1.4], [.36, -.82]], "#c92a2a", .09); line([[0, -1.4], [.42, -1.32], [.46, -1.02]], INK, .07); },                  // tarboosh
    () => { g.beginPath(); g.arc(0, -.72, .52, Math.PI, 0); g.closePath(); fs("#4263eb", .09); const a = performance.now() / 60; line([[-Math.cos(a) * .5, -1.34], [Math.cos(a) * .5, -1.34]], "#ffd43b", .16); line([[0, -1.22], [0, -1.36]], INK, .08); },    // propeller cap
    () => { for (let i = 0; i < 6; i++) circ(Math.cos(i * TAU / 6) * .24, -1.16 + Math.sin(i * TAU / 6) * .24, .16, "#ff8fb8", .06); circ(0, -1.16, .15, "#ffd43b", .06); },    // flower
    () => { poly([[-.52, -.78], [-.6, -1.02], [.6, -1.02], [.52, -.78]], "#212529", .08); poly([[-.34, -1.02], [-.34, -1.6], [.34, -1.6], [.34, -1.02]], "#343a40", .08); line([[-.3, -1.12], [.3, -1.12]], "#ee4a12", .13); },     // top hat
  ];
  function crown() { poly([[-.46, -.82], [-.56, -1.4], [-.24, -1.12], [0, -1.52], [.24, -1.12], [.56, -1.4], [.46, -.82]], "#ffc23d", .09); circ(0, -1.02, .09, "#ee4a12", 0); }
  // a little thief on two legs. p: color, slot, face (-1 left, 1 right), up (seen from behind), run (phase of the legs, 0 = standing), dizzy, scared, glove, crown
  function hero(p, t) {
    const s = p.run ? Math.sin(p.run) : 0, c = p.run ? Math.cos(p.run) : 0, hop = p.run ? Math.abs(s) * .1 : Math.sin(t * 3 + p.slot) * .02;
    g.save(); if (p.face < 0) g.scale(-1, 1);
    for (const k of [-1, 1]) { const a = s * k; line([[k * .26, .4], [k * .24 + a * .3, .9 - Math.max(0, c * k) * .16]], INK, .24); oval(k * .24 + a * .3 + .1, .93 - Math.max(0, c * k) * .16, .22, .12, INK, 0); }
    g.translate(0, -hop); if (p.run) g.rotate(.07);
    if (!p.up) rr(-.78, -.42, .42, .78, .18, "#8a5a2b", .08);                                  // the sack sticks out behind
    rr(-.62, -.9, 1.24, 1.5, .58, p.color, .1); oval(.08, .2, .36, .28, "rgba(255,255,255,.32)", 0);
    if (p.up) { rr(-.4, -.4, .8, .86, .24, "#8a5a2b", .09); line([[-.4, -.02], [.4, -.02]], INK, .07); circ(0, .04, .09, "#ffc23d", .05); }
    const aw = p.scared ? -1 : 1, sw = s * .3;                                                 // arms go up when a monster is close
    line([[-.56, -.06], [-.86, .28 * aw - (p.scared ? .25 : 0) + sw]], INK, .2); line([[.56, -.06], [.86, .28 * aw - (p.scared ? .25 : 0) - sw]], INK, .2);
    if (p.glove) for (const k of [-1, 1]) { circ(k * .98, (p.scared ? -.5 : .2) - sw * k, .34, "#f03e3e", .08); }
    if (!p.up) {
      if (p.dizzy) for (const x of [-.14, .34]) { circ(x, -.42, .24, "#fff", .07); g.beginPath(); for (let i = 0; i < 16; i++) g.lineTo(x + Math.cos(i * .8 + t * 9) * i * .014, -.42 + Math.sin(i * .8 + t * 9) * i * .014); g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); }
      else { const b = Math.sin(t * 1.3 + p.slot * 2) > .985, r = p.scared ? .28 : .23; if (b) { line([[-.3, -.42], [0, -.42]], INK, .08); line([[.2, -.42], [.5, -.42]], INK, .08); } else { eye(-.14, -.42, r, .6, .1); eye(.34, -.42, r, .6, .1); } }
      if (p.scared) oval(.12, -.02, .15, .17, INK, 0); else { g.beginPath(); g.arc(.12, -.12, .2, .2, Math.PI - .2); g.strokeStyle = INK; g.lineWidth = .08; g.stroke(); }
    }
    g.save(); g.translate(.02, -.02); p.crown ? crown() : HATS[p.slot % HATS.length](); g.restore(); g.restore();
  }
  function cage(t, shake) {                              // drawn over a caught one
    g.save(); g.rotate(Math.sin(t * 20) * .06 * shake); rr(-.98, .82, 1.96, .26, .1, "#868e96", .08); for (let i = -2; i <= 2; i++) line([[i * .42, -1.1], [i * .42, .84]], INK, .2), line([[i * .42, -1.1], [i * .42, .84]], "#adb5bd", .1);
    g.beginPath(); g.ellipse(0, -1.1, .98, .34, 0, Math.PI, 0); g.closePath(); fs("#868e96", .08); circ(0, -1.5, .14, null, .09); rr(-.2, -.2, .4, .36, .08, "#ffc23d", .07); circ(0, -.02, .07, INK, 0); g.restore();
  }
  const legs = (xs, t, v, w = .26, c = INK) => { for (let i = 0; i < xs.length; i++) { const s = Math.sin(t * 13 + i * 2.2) * v; line([[xs[i], .5], [xs[i] + s * .2, .98 - Math.max(0, s) * .16]], c, w); } };
  // m: kind, look [x, y], v (0 still, 1 moving), mad (red hot), tired, squat, t0 only for the smoke
  const MON = {
    nose(m, t) {                                         // a shaggy purple sniffer with a huge nose
      legs([-.6, -.2, .24, .6], t, m.v, .28, "#4a2a8a"); g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * TAU / 26, r = i % 2 ? .93 : 1.1; g.lineTo(Math.cos(a) * r, -.12 + Math.sin(a) * r * .86); } g.closePath(); fs("#7c4ddb", .1);
      oval(-.72, -.6, .24, .5, "#5a35ac", .09); eye(.02, -.5, .25, .6, m.look[1]); eye(.54, -.5, .25, .6, m.look[1]); line([[-.2, -.86], [.2, -.72]], INK, .13); line([[.82, -.82], [.42, -.72]], INK, .13);
      const q = 1 + Math.sin(t * 16) * .07; oval(.68, -.02, .46 * q, .36 * q, "#ff7aa8", .1); circ(.82, .04, .08, INK, 0); circ(.56, .04, .08, INK, 0); poly([[.1, .36], [.28, .62], [.42, .38]], "#fff", .06); poly([[.5, .4], [.64, .62], [.78, .36]], "#fff", .06);
    },
    bull(m, t) {                                         // charges in a straight line
      legs([-.62, -.3, .34, .66], t, m.v, .3, "#7a1414"); line([[-.95, -.1], [-1.25, -.4 + Math.sin(t * 6) * .15]], INK, .1); rr(-1, -.62, 1.7, 1.25, .5, m.mad ? "#ff3b1f" : "#c92a2a", .1); circ(.6, -.36, .6, m.mad ? "#ff3b1f" : "#d63636", .1);
      g.beginPath(); g.arc(.2, -1.0, .42, .5, 2.4); g.strokeStyle = INK; g.lineWidth = .3; g.stroke(); g.strokeStyle = "#fff4e4"; g.lineWidth = .17; g.stroke(); g.beginPath(); g.arc(1.02, -1.02, .42, .7, 2.6); g.strokeStyle = INK; g.lineWidth = .3; g.stroke(); g.strokeStyle = "#fff4e4"; g.lineWidth = .17; g.stroke();
      circ(.42, -.44, .17, "#fff", .06); circ(.82, -.44, .17, "#fff", .06); circ(.47, -.42, .08, INK, 0); circ(.87, -.42, .08, INK, 0); line([[.2, -.72], [.56, -.58]], INK, .13); line([[1.06, -.72], [.72, -.58]], INK, .13);
      oval(.68, .02, .42, .26, "#ffb38a", .08); circ(.56, 0, .06, INK, 0); circ(.82, 0, .06, INK, 0); circ(.69, .24, .13, null, .07);
      if (m.mad) for (const k of [0, 1]) { const q = (t * 2.4 + k * .5) % 1; circ(1.15 + q * .6, -.02 - q * .3, .12 + q * .2, "rgba(255,255,255," + (.8 - q * .8) + ")", 0); }
    },
    spider(m, t) {                                       // comes from the other side
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const a = Math.sin(t * 15 + i * 1.7 + k) * .13 * m.v; line([[k * .4, -.05 + i * .1], [k * (.95 + i * .05), -.6 + i * .28 + a], [k * (1.2 - i * .04), .42 + i * .16 - a]], INK, .13); }
      oval(0, .02, .74, .68, "#1f9d6b", .1); for (const [x, y] of [[-.3, .34], [.06, .5], [.36, .3]]) circ(x, y, .1, "#0f6b47", 0); eye(-.26, -.26, .25, ...m.look); eye(.26, -.26, .25, ...m.look); eye(-.56, -.44, .13, ...m.look); eye(.56, -.44, .13, ...m.look); eye(0, -.6, .14, ...m.look);
      poly([[-.2, .1], [-.11, .38], [-.02, .1]], "#fff", .05); poly([[.2, .1], [.11, .38], [.02, .1]], "#fff", .05);
    },
    frog(m, t) {                                         // leaps over the walls
      line([[-.5, .4], [-.95, .62], [-.5, .95], [-.9, .97]], INK, .2); line([[.5, .4], [.95, .62], [.5, .95], [.9, .97]], INK, .2); oval(0, .2, .95, .72, "#f76707", .1); oval(0, .42, .6, .38, "#ffc078", 0);
      circ(-.46, -.5, .36, "#f76707", .1); circ(.46, -.5, .36, "#f76707", .1); eye(-.46, -.52, .24, ...m.look); eye(.46, -.52, .24, ...m.look); g.beginPath(); g.arc(0, .06, .56, .15, Math.PI - .15); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); poly([[-.12, .58], [0, .84], [.12, .58]], "#ff6b8a", .05);
    },
    smoke(m, t) {                                        // vanishes and shows up next to you
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * .9, r = .5 + .1 * Math.sin(t * 3 + i); circ(Math.cos(a) * r * .95, -.02 + Math.sin(a) * r * .8, .46, "#2a3148", 0); } oval(0, 0, .72, .7, "#39425f", 0);
      for (let i = 0; i < 3; i++) { const q = (t * .9 + i / 3) % 1; circ(-.5 + i * .5, -.7 - q * .7, .2 * (1 - q), "#39425f", 0); }
      for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .3, -.16, .2, .26, k * -.35, 0, TAU); g.fillStyle = "#b5ff5c"; g.fill(); circ(k * .3 + m.look[0] * .07, -.14 + m.look[1] * .08, .09, INK, 0); }
      g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(-.42 + i * .105, .28 + (i % 2 ? .14 : 0) + Math.abs(i - 4) * -.03); g.strokeStyle = "#b5ff5c"; g.lineWidth = .09; g.stroke();
    },
    ogre(m, t) {                                         // slow, but the walls do not stop it
      legs([-.4, .4], t * .6, m.v, .42, "#0b5563"); line([[.8, -.1], [1.18, -.5 + Math.sin(t * 5) * .2]], INK, .28); g.save(); g.translate(1.2, -.55 + Math.sin(t * 5) * .2); g.rotate(.5); rr(-.2, -1, .4, 1.1, .18, "#8a5a2b", .09); for (const [x, y] of [[-.2, -.8], [.2, -.6], [-.2, -.4]]) circ(x, y, .07, "#ced4da", .04); g.restore();
      rr(-.95, -1.05, 1.9, 1.75, .6, "#0c8599", .11); line([[-.8, -.1], [-1.1, .35]], INK, .28); circ(0, -.5, .42, "#fff", .09); circ(m.look[0] * .17, -.5 + m.look[1] * .17, .2, "#e03131", 0); circ(m.look[0] * .2, -.5 + m.look[1] * .2, .1, INK, 0); line([[-.5, -.94], [.5, -.94]], INK, .17);
      rr(-.5, .12, 1, .34, .12, INK, 0); poly([[-.42, .46], [-.3, -.02], [-.18, .46]], "#fff", .05); poly([[.42, .46], [.3, -.02], [.18, .46]], "#fff", .05); poly([[-.7, -1.02], [-.86, -1.45], [-.42, -1.06]], "#fff4e4", .08); poly([[.7, -1.02], [.86, -1.45], [.42, -1.06]], "#fff4e4", .08);
    },
    boulder(m, t) {
      g.save(); g.rotate(m.roll || 0); circ(0, 0, 1, "#8d7b68", .12); circ(-.3, -.35, .2, "#7a6957", 0); circ(.4, .1, .26, "#7a6957", 0); circ(-.2, .5, .16, "#7a6957", 0); line([[-.6, .1], [-.3, .25], [-.1, .1]], "#5c4d3f", .08); line([[.1, -.7], [.3, -.45], [.55, -.5]], "#5c4d3f", .08); g.restore();
    },
  };
  function monster(m, t) { g.save(); if (m.look[0] < -.1) { g.scale(-1, 1); m = Object.assign({}, m, { look: [-m.look[0], m.look[1]] }); } MON[m.kind](m, t); if (m.tired) for (const k of [0, 1, 2]) { const q = (t * 1.4 + k / 3) % 1; oval(-.8 + k * .3 - q * .3, -1.1 - q * .4, .09, .14, "#74c0fc", .04); } g.restore(); }
  function chicken(gold, t, lx) {
    g.save(); if (lx < 0) g.scale(-1, 1); g.rotate(Math.sin(t * 14) * .12); const c = gold ? "#ffc23d" : "#ffffff", d = gold ? "#e8890c" : "#dee2e6";
    line([[-.2, .7], [-.25, 1.02]], "#e8590c", .12); line([[.2, .7], [.25, 1.02]], "#e8590c", .12); poly([[-.7, 0], [-1.2, -.5], [-.95, .2]], d, .09); oval(-.06, .2, .84, .64, c, .1); circ(.48, -.42, .44, c, .1);
    for (const [x, y] of [[.28, -.9], [.48, -.98], [.68, -.88]]) circ(x, y, .13, "#e03131", .05); circ(.48, -.42, .38, c, 0);
    poly([[.88, -.5], [1.22, -.36], [.86, -.24]], "#ff922b", .07); eye(.56, -.48, .17, .6, 0); g.beginPath(); g.ellipse(-.2, .16 + Math.sin(t * 22) * .07, .42, .28, .3, 0, TAU); fs(d, .07); g.restore();
  }
  const star = (r, f, s) => { const l = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * .46 : r; l.push([Math.cos(a) * q, Math.sin(a) * q]); } poly(l, f, s); };
  const ICON = {
    strawberry() { g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-1.1, .3, -.9, -.6, 0, -.5); g.bezierCurveTo(.9, -.6, 1.1, .3, 0, 1); fs("#f0384a", .12); for (const [x, y] of [[-.35, -.1], [.1, -.15], [.42, .05], [-.12, .3], [.2, .42]]) circ(x, y, .07, "#ffe066", 0); poly([[-.5, -.5], [-.2, -.75], [0, -1], [.2, -.75], [.5, -.5], [0, -.36]], "#37b24d", .08); },
    can() { rr(-.6, -.85, 1.2, 1.7, .24, "#e03131", .12); g.fillStyle = "#fff4e4"; g.fillRect(-.55, -.3, 1.1, .6); circ(0, 0, .2, "#37b24d", 0); oval(0, -.82, .56, .16, "#ced4da", .09); },
    cone() { poly([[-.45, .05], [.45, .05], [0, 1.05]], "#e8943a", .11); circ(-.3, -.15, .38, "#ff8fb8", .1); circ(.3, -.15, .38, "#b2f2bb", .1); circ(0, -.55, .42, "#fff", .1); circ(0, -.98, .13, "#f03e3e", .06); },
    gem() { poly([[-.85, -.25], [-.45, -.75], [.45, -.75], [.85, -.25], [0, .9]], "#22d3ee", .12); poly([[-.3, -.25], [0, -.7], [.3, -.25], [0, .7]], "#a5f3fc", 0); line([[-.85, -.25], [.85, -.25]], INK, .07); },
    candle() { rr(-.34, -.2, .68, 1.1, .12, "#fff4e4", .1); line([[0, -.2], [0, -.42]], INK, .09); const q = .06 * Math.sin(performance.now() / 70); g.beginPath(); g.moveTo(q, -1.1); g.bezierCurveTo(.4, -.6, .3, -.35, 0, -.35); g.bezierCurveTo(-.3, -.35, -.4, -.6, q, -1.1); fs("#ffc23d", .07); oval(0, .92, .62, .16, "#ffc23d", .09); },
    star() { star(1, "#ffe066", .12); },
    donut() { circ(0, 0, .9, "#d9924a"); circ(0, 0, .76, "#ff8fb8", 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .52; line([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * r + .13, Math.sin(a) * r + .09]], ["#fff", "#ffd43b", "#35c8ff"][i % 3], .1); } circ(0, 0, .28, INK, 0); },
    coin() { circ(0, 0, .8, "#ffc23d"); circ(0, 0, .5, "#ffe066", .06); line([[0, -.24], [0, .24]], "#b98208", .14); },
    pizza() { poly([[-.8, -.7], [.8, -.7], [0, 1]], "#ffd43b"); line([[-.86, -.72], [.86, -.72]], "#c9722c", .3); circ(-.26, -.28, .19, "#e03131", .05); circ(.3, -.22, .18, "#e03131", .05); circ(.02, .32, .17, "#e03131", .05); },
    melon() { g.beginPath(); g.arc(0, -.35, 1, 0, Math.PI); g.closePath(); fs("#2f8f3a", .1); g.beginPath(); g.arc(0, -.35, .8, 0, Math.PI); g.closePath(); fs("#f0384a", 0); for (const [x, y] of [[-.4, -.1], [0, -.05], [.4, -.1], [-.18, .2], [.2, .2]]) circ(x, y, .07, INK, 0); },
    burger() { g.beginPath(); g.arc(0, -.12, .88, Math.PI, 0); g.closePath(); fs("#e8943a", .1); line([[-.82, .02], [.82, .02]], "#51cf66", .22); line([[-.8, .24], [.8, .24]], "#6b2f10", .28); rr(-.84, .4, 1.68, .4, .18, "#e8943a", .1); for (const [x, y] of [[-.35, -.5], [.05, -.66], [.4, -.46]]) circ(x, y, .07, "#fff4e4", 0); },
    box() { rr(-.85, -.85, 1.7, 1.7, .3, "#7048e8", .12); g.fillStyle = "#ffc23d"; g.font = "1.6px Lalezar, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("؟", 0, .1); },
    banana() { g.beginPath(); g.arc(0, -.5, 1.1, .25, Math.PI - .25); g.arc(0, -1, 1.15, Math.PI - .55, .55, true); g.closePath(); fs("#ffe066", .1); line([[1.02, -.24], [1.08, -.5]], "#8a5a00", .16); },
    snow() { circ(0, .1, .85, "#e7f5ff"); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line([[Math.cos(a) * .55, .1 + Math.sin(a) * .55], [-Math.cos(a) * .55, .1 - Math.sin(a) * .55]], "#339af0", .13); } line([[.3, -.7], [.55, -1.05]], INK, .1); },
    magnet() { g.beginPath(); g.arc(0, .1, .6, 0, Math.PI); g.lineTo(-.6, -.75); g.moveTo(.6, .1); g.lineTo(.6, -.75); g.strokeStyle = INK; g.lineWidth = .56; g.stroke(); g.strokeStyle = "#e03131"; g.lineWidth = .38; g.stroke(); line([[-.6, -.8], [-.6, -.5]], "#fff", .38); line([[.6, -.8], [.6, -.5]], "#fff", .38); },
    shoes() { poly([[-.8, -.6], [-.1, -.6], [.1, -.05], [.85, .2], [.9, .55], [-.8, .55]], "#1f9cf0"); line([[-.85, .64], [.92, .64]], "#fff", .2); line([[-.05, -.35], [.15, -.45]], "#fff", .09); poly([[-.9, -.1], [-1.5, .1], [-.95, .2], [-1.4, .5], [-.86, .5]], "#ff922b", .07); },
    glove() { rr(-.5, .35, 1, .5, .14, "#fff4e4", .1); circ(.05, -.2, .72, "#f03e3e", .11); circ(-.6, -.05, .3, "#f03e3e", .1); line([[-.2, -.5], [.4, -.5]], "#ff8787", .12); },
    heart() { g.beginPath(); g.moveTo(0, .8); g.bezierCurveTo(-1.4, -.2, -.7, -1.1, 0, -.4); g.bezierCurveTo(.7, -1.1, 1.4, -.2, 0, .8); fs("#ff4d6d", .12); },
  };
  return { hero, cage, monster, chicken, icon: k => ICON[k](), circ, oval, rr, line, poly, star, use: ctx => { g = ctx; g.lineCap = g.lineJoin = "round"; } };
})();

// ------------------------------------------------------------------ the worlds themselves: a picture of the floor, and one strip for every row of walls
// returns { floor, strips, h }: strips holds the rows below each other, each T + h high, the tops standing h above the ground
function paintWorld(W, M, T, dpr, grass, belts) {
  const { cols, rows } = M, h = Math.round(T * .5), cnv = (w, hh) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * dpr); c.height = Math.ceil(hh * dpr); const g = c.getContext("2d"); g.scale(dpr, dpr); g.lineCap = g.lineJoin = "round"; return [c, g]; };
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, id = W.id;
  const [floor, f] = cnv(cols * T, rows * T);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const a = x * T, b = y * T, q = rand(); f.fillStyle = W.floor[(x + y) % 2]; f.fillRect(a, b, T + 1, T + 1);
    if (id === "garden" && q < .3) { f.strokeStyle = "#5fa544"; f.lineWidth = T * .04; f.beginPath(); for (const k of [-.08, 0, .08]) { f.moveTo(a + T * (.5 + k), b + T * .6); f.lineTo(a + T * (.5 + k * 2), b + T * .45); } f.stroke(); }
    else if (id === "garden" && q < .37) { f.fillStyle = ["#fff", "#ffd43b", "#ff8fb8"][Math.floor(q * 100) % 3]; for (let i = 0; i < 5; i++) { f.beginPath(); f.arc(a + T * (.5 + Math.cos(i * 1.26) * .08), b + T * (.5 + Math.sin(i * 1.26) * .08), T * .05, 0, TAU); f.fill(); } }
    else if (id === "ice" && q < .25) { f.strokeStyle = "rgba(255,255,255,.8)"; f.lineWidth = T * .05; f.beginPath(); f.moveTo(a + T * .2, b + T * (.3 + q)); f.lineTo(a + T * .55, b + T * q); f.stroke(); }
    else if (id === "volcano" && q < .22) { f.strokeStyle = "#ff6b1a"; f.globalAlpha = .55; f.lineWidth = T * .05; f.beginPath(); f.moveTo(a + T * .1, b + T * .4); f.lineTo(a + T * .4, b + T * .55); f.lineTo(a + T * .55, b + T * .35); f.lineTo(a + T * .9, b + T * .6); f.stroke(); f.globalAlpha = 1; }
    else if (id === "haunted") { f.strokeStyle = "rgba(0,0,0,.2)"; f.lineWidth = 2; f.beginPath(); for (const k of [.33, .66, 1]) { f.moveTo(a, b + T * k); f.lineTo(a + T, b + T * k); } f.moveTo(a + T * (q > .5 ? .3 : .7), b); f.lineTo(a + T * (q > .5 ? .3 : .7), b + T * .33); f.stroke(); }
    else if (id === "space") { f.strokeStyle = "rgba(0,0,0,.25)"; f.lineWidth = 2; f.strokeRect(a + 3, b + 3, T - 6, T - 6); f.fillStyle = "rgba(255,255,255,.12)"; for (const [i, j] of [[.16, .16], [.84, .16], [.16, .84], [.84, .84]]) { f.beginPath(); f.arc(a + T * i, b + T * j, T * .035, 0, TAU); f.fill(); } }
    else if (id === "candy" && q < .35) { f.fillStyle = ["#ff8fb8", "#8ce0ff", "#ffe066"][Math.floor(q * 100) % 3]; f.beginPath(); f.arc(a + T * (.2 + q), b + T * (.8 - q), T * .06, 0, TAU); f.fill(); }
    else if (id === "temple") { f.strokeStyle = "rgba(120,80,20,.28)"; f.lineWidth = 2; f.strokeRect(a, b, T, T); if (q < .1) { f.beginPath(); f.arc(a + T / 2, b + T / 2, T * .22, 0, TAU); f.moveTo(a + T * .5, b + T * .34); f.lineTo(a + T * .5, b + T * .66); f.stroke(); } }
  }
  for (const [x, y] of grass) { const a = x * T, b = y * T; f.fillStyle = "rgba(30,90,30,.35)"; f.fillRect(a, b, T, T); }
  f.fillStyle = "rgba(0,0,0,.17)"; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (M.free(x, y)) { if (!M.free(x, y - 1)) f.fillRect(x * T, y * T, T, T * .2); if (!M.free(x - 1, y)) f.fillRect(x * T, y * T, T * .12, T); }

  const SH = T + h, [strips, s] = cnv(cols * T, rows * SH);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (M.free(x, y)) continue; const a = x * T, b = y * SH, wall = (i, j) => x + i < 0 || x + i >= cols || y + j < 0 || y + j >= rows || !M.free(x + i, y + j);
    const L = wall(-1, 0), Rr = wall(1, 0), U = wall(0, -1), D = wall(0, 1), r = T * (id === "space" || id === "haunted" || id === "market" ? .1 : .3), x0 = a + (L ? 0 : T * .04), x1 = a + T - (Rr ? 0 : T * .04), w = x1 - x0, q = rand();
    s.fillStyle = W.side;                                // the side that faces us
    s.beginPath(); s.roundRect(x0, b + T * .4, w, T * .6 + h, [0, 0, !Rr && !D ? r : 0, !L && !D ? r : 0]); s.fill();
    if (!D) {
      const y0 = b + T, hh = h;
      if (id === "market") { for (let i = 0; i < 3; i++) { s.fillStyle = ["#f03e3e", "#ffd43b", "#37b24d", "#339af0", "#f783ac", "#fff"][Math.floor(rand() * 6)]; s.beginPath(); s.roundRect(x0 + w * (.1 + i * .29), y0 + hh * .22, w * .22, hh * .58, 3); s.fill(); } s.fillStyle = "#5b2c0c"; s.fillRect(x0, y0 + hh * .82, w, hh * .18); }
      else if (id === "garden") { s.fillStyle = "#267a33"; for (let i = 0; i < 4; i++) { s.beginPath(); s.arc(x0 + w * (.12 + i * .26), y0 + hh * (.25 + rand() * .4), T * .11, 0, TAU); s.fill(); } }
      else if (id === "ice") { s.fillStyle = "#a9dcf5"; for (let i = 0; i < 3; i++) { s.beginPath(); s.moveTo(x0 + w * (i * .33), y0); s.lineTo(x0 + w * (i * .33 + .33), y0); s.lineTo(x0 + w * (i * .33 + .16), y0 + hh * (.4 + rand() * .4)); s.fill(); } }
      else if (id === "volcano") { s.strokeStyle = "#ff7a1a"; s.lineWidth = T * .07; s.beginPath(); s.moveTo(x0 + w * .2, y0); s.lineTo(x0 + w * (.3 + q * .3), y0 + hh * .5); s.lineTo(x0 + w * .5, y0 + hh * .9); s.stroke(); }
      else if (id === "haunted") { s.fillStyle = "#3a2755"; s.fillRect(x0 + w * .12, y0 + hh * .18, w * .76, hh * .66); if (q < .3) { s.fillStyle = "#ffc23d"; s.beginPath(); s.arc(x0 + w * .4, y0 + hh * .5, T * .05, 0, TAU); s.arc(x0 + w * .6, y0 + hh * .5, T * .05, 0, TAU); s.fill(); } }
      else if (id === "space") { s.fillStyle = "#3b486f"; s.fillRect(x0 + w * .08, y0 + hh * .25, w * .84, hh * .5); s.fillStyle = q < .5 ? "#51ffbf" : "#ff5c8a"; s.fillRect(x0 + w * .2, y0 + hh * .42, w * .16, hh * .16); s.fillStyle = "#ffe066"; s.fillRect(x0 + w * .46, y0 + hh * .42, w * .3, hh * .16); }
      else if (id === "candy") { s.fillStyle = "#ffe1ef"; for (let i = 0; i < 3; i++) { s.beginPath(); s.roundRect(x0 + w * (i * .33), y0 - 2, w * .24, hh * (.25 + rand() * .4), w * .12); s.fill(); } }
      else { s.strokeStyle = "rgba(0,0,0,.3)"; s.lineWidth = 2; s.beginPath(); s.moveTo(x0, y0 + hh * .5); s.lineTo(x1, y0 + hh * .5); s.moveTo(x0 + w * .5, y0); s.lineTo(x0 + w * .5, y0 + hh * .5); s.moveTo(x0 + w * .25, y0 + hh * .5); s.lineTo(x0 + w * .25, y0 + hh); s.stroke(); }
      s.fillStyle = "rgba(0,0,0,.22)"; s.fillRect(x0, y0 + hh * .86, w, hh * .14);
    }
    s.fillStyle = W.top; s.beginPath(); s.roundRect(x0, b + (U ? 0 : T * .04), w, T - (U ? 0 : T * .04) + (D ? 1 : 0), [!L && !U ? r : 0, !Rr && !U ? r : 0, !Rr && !D ? r : 0, !L && !D ? r : 0]); s.fill();
    const m = (i, j) => [a + T * i, b + T * j];          // the top
    if (id === "garden") { for (let i = 0; i < 5; i++) { s.fillStyle = i % 2 ? "#3aa548" : "#27813a"; const [i0, j0] = m(.15 + rand() * .7, .15 + rand() * .7); s.beginPath(); s.arc(i0, j0, T * .13, 0, TAU); s.fill(); } if (q < .16) { s.fillStyle = "#ff8fb8"; const [i0, j0] = m(.5, .5); for (let i = 0; i < 5; i++) { s.beginPath(); s.arc(i0 + Math.cos(i * 1.26) * T * .1, j0 + Math.sin(i * 1.26) * T * .1, T * .08, 0, TAU); s.fill(); } s.fillStyle = "#ffd43b"; s.beginPath(); s.arc(i0, j0, T * .07, 0, TAU); s.fill(); } }
    else if (id === "market") { s.fillStyle = "#e08a3c"; s.fillRect(a + (L ? 0 : T * .14), b + T * .14, T * (1 - (L ? 0 : .14) - (Rr ? 0 : .14)), T * .72); if (q < .5) { s.fillStyle = ["#f03e3e", "#37b24d", "#ffd43b", "#339af0"][Math.floor(q * 8)]; s.beginPath(); s.roundRect(a + T * .28, b + T * .28, T * .44, T * .44, 5); s.fill(); s.fillStyle = "rgba(255,255,255,.5)"; s.fillRect(a + T * .46, b + T * .28, T * .08, T * .44); } }
    else if (id === "ice") { s.fillStyle = "#e3f4fd"; const [i0, j0] = m(.3 + q * .4, .55); s.beginPath(); s.ellipse(i0, j0, T * .22, T * .12, 0, 0, TAU); s.fill(); }
    else if (id === "volcano") { s.fillStyle = "#472c2a"; const [i0, j0] = m(.3 + q * .4, .4); s.beginPath(); s.arc(i0, j0, T * .16, 0, TAU); s.fill(); if (q < .13) { s.fillStyle = "#ff7a1a"; s.beginPath(); s.arc(...m(.5, .5), T * .24, 0, TAU); s.fill(); s.fillStyle = "#ffd43b"; s.beginPath(); s.arc(...m(.46, .46), T * .11, 0, TAU); s.fill(); } }
    else if (id === "haunted") { s.strokeStyle = "#5a4180"; s.lineWidth = 3; s.strokeRect(a + (L ? -4 : T * .14), b + (U ? -4 : T * .14), T + (L ? 4 : -T * .14) + (Rr ? 4 : -T * .14), T + (U ? 4 : -T * .14) + (D ? 4 : -T * .14)); }
    else if (id === "space") { s.fillStyle = "#b9c7ec"; s.fillRect(a + T * .2, b + T * .2, T * .6, T * .6); if (q < .25) { s.fillStyle = "#55648f"; s.beginPath(); s.arc(...m(.5, .5), T * .2, 0, TAU); s.fill(); s.fillStyle = "#51ffbf"; s.beginPath(); s.arc(...m(.5, .5), T * .09, 0, TAU); s.fill(); } }
    else if (id === "candy") { for (let i = 0; i < 4; i++) { s.strokeStyle = ["#ff8fb8", "#8ce0ff", "#ffe066", "#b2f2bb"][Math.floor(rand() * 4)]; s.lineWidth = T * .07; const [i0, j0] = m(.18 + rand() * .6, .18 + rand() * .6), z = rand() * 3; s.beginPath(); s.moveTo(i0, j0); s.lineTo(i0 + Math.cos(z) * T * .13, j0 + Math.sin(z) * T * .13); s.stroke(); } }
    else { s.strokeStyle = "#a5711f"; s.lineWidth = 3; s.strokeRect(a + T * .12, b + T * .12, T * .76, T * .76); if (q < .4) { s.beginPath(); s.arc(...m(.5, .5), T * .17, 0, TAU); s.stroke(); } }
    s.fillStyle = "rgba(255,255,255,.2)"; if (!U) s.fillRect(x0 + (L ? 0 : r), b + T * .04, w - (L ? 0 : r) - (Rr ? 0 : r), T * .06);
  }
  return { floor, strips, h, SH };
}
