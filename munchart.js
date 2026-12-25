// Small pictures of the eating game (munch.html), used on the TV and on the phones: what is stolen, the food, the weapons, a key, the jewel.
// Each is drawn around 0,0 with a radius of about 1.
"use strict";
const MunchArt = (() => {
  const INK = "#2b1206", TAU = Math.PI * 2; let g = null;
  const fs = (f, s) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = INK; g.lineWidth = s; g.stroke(); } };
  const circ = (x, y, r, f, s = .1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fs(f, s); };
  const oval = (x, y, a, b, f, s = .1) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); fs(f, s); };
  const rr = (x, y, w, h, r, f, s = .1) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(f, s); };
  const poly = (pts, f, s = .1) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); fs(f, s); };
  const line = (pts, c, w) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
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
    mask() { poly([[-.7, -.5], [-.95, -1.05], [-.35, -.78]], "#fff4e4", .1); poly([[.7, -.5], [.95, -1.05], [.35, -.78]], "#fff4e4", .1); rr(-.85, -.75, 1.7, 1.5, .55, "#7c4ddb", .12); for (const k of [-1, 1]) { circ(k * .36, -.18, .27, "#fff", .08); circ(k * .32, -.14, .12, INK, 0); } rr(-.45, .26, .9, .28, .1, INK, 0); poly([[-.34, .26], [-.22, .5], [-.1, .26]], "#fff", 0); poly([[.34, .26], [.22, .5], [.1, .26]], "#fff", 0); },
    key() { circ(-.45, 0, .46, "#ffc23d", .13); circ(-.45, 0, .17, INK, 0); poly([[-.02, -.14], [.95, -.14], [.95, .42], [.68, .42], [.68, .14], [.48, .14], [.48, .36], [.24, .36], [.24, .14], [-.02, .14]], "#ffc23d", .13); },
    jewel() { poly([[-1, -.2], [-.55, -.78], [.55, -.78], [1, -.2], [0, 1]], "#35d6ff", .13); poly([[-.4, -.2], [0, -.74], [.4, -.2], [0, .92]], "#c8f8ff", 0); line([[-.95, -.2], [.95, -.2]], INK, .08); },
    door() { rr(-.72, -.95, 1.44, 1.9, [.72, .72, .08, .08], "#8a5a2b", .12); rr(-.46, -.7, .92, 1.62, [.46, .46, 0, 0], "#c9ffd6", .06); line([[-.18, .3], [0, 0], [.18, .3]], "#2b8a3e", .14); },
    gun() { circ(-.35, .5, .36, "#5a3a24", .12); g.save(); g.rotate(-.5); rr(-.7, -.34, 1.5, .68, .3, "#4a5266", .12); rr(.6, -.42, .3, .84, .1, "#7d88a3", .1); g.restore(); },
  };
  return { icon(ctx, k, x, y, s, rot = 0) { g = ctx; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); g.lineCap = g.lineJoin = "round"; (ICON[k] || ICON.star)(); g.restore(); } };
})();
