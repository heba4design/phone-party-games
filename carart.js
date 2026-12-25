// Small pictures of the car race, used on the TV and on the phones: the weapons and the four cars.
"use strict";
const CarArt = {
  item(g, k, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#2b1206"; g.lineWidth = .15; const fill = c => { g.closePath(); g.stroke(); g.fillStyle = c; g.fill(); }, path = (pts, c) => { g.beginPath(); for (const [a, b] of pts) g.lineTo(a, b); fill(c); };
    if (k === "rocket") { g.rotate(.7); path([[-.14, .55], [0, 1.02], [.14, .55]], "#ffc23d"); path([[-.24, .05], [-.6, .62], [-.24, .5]], "#ee2a1a"); path([[.24, .05], [.6, .62], [.24, .5]], "#ee2a1a"); g.beginPath(); g.moveTo(-.26, .52); g.lineTo(-.26, -.3); g.quadraticCurveTo(-.2, -.75, 0, -1); g.quadraticCurveTo(.2, -.75, .26, -.3); g.lineTo(.26, .52); fill("#fff4e4"); g.beginPath(); g.arc(0, -.28, .13, 0, 7); fill("#35c8ff"); }
    else if (k === "oil") { g.beginPath(); g.moveTo(0, -.95); g.bezierCurveTo(.2, -.4, .7, -.05, .7, .35); g.arc(0, .33, .7, 0, Math.PI); g.bezierCurveTo(-.7, -.05, -.2, -.4, 0, -.95); fill("#4a2a7a"); g.strokeStyle = "#b99bff"; g.lineWidth = .12; g.beginPath(); g.arc(0, .33, .42, 2.1, 3.3); g.stroke(); }
    else if (k === "shield") { g.beginPath(); g.moveTo(0, -.95); g.lineTo(.75, -.62); g.quadraticCurveTo(.78, .5, 0, 1); g.quadraticCurveTo(-.78, .5, -.75, -.62); fill("#35c8ff"); g.beginPath(); g.moveTo(0, -.72); g.lineTo(0, .72); g.quadraticCurveTo(-.55, .35, -.55, -.46); g.closePath(); g.fillStyle = "#8fe2ff"; g.fill(); }
    else if (k === "turbo") { for (const d of [-.42, .3]) path([[d - .28, -.75], [d + .3, 0], [d - .28, .75], [d + .1, .75], [d + .68, 0], [d + .1, -.75]], d < 0 ? "#ff7a1a" : "#ffc23d"); }
    else if (k === "bolt") path([[.22, -1], [-.62, .14], [-.08, .14], [-.26, 1], [.62, -.2], [.06, -.2]], "#ffe14a");
    else if (k === "giant") { path([[0, -1], [.62, -.36], [.27, -.36], [.27, .1], [-.27, .1], [-.27, -.36], [-.62, -.36]], "#5fe07a"); g.beginPath(); g.roundRect(-.8, .3, 1.6, .46, .16); fill("#2fae4b"); for (const x of [-.45, .45]) { g.beginPath(); g.arc(x, .8, .2, 0, 7); fill("#2b1206"); } }
    g.restore();
  },
  // a car from the side, driving to the left, in a box of 100 x 60
  ride(g, k, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#2b1206"; g.lineWidth = 3.4; const P = (d, c) => { const p = new Path2D(d); g.stroke(p); g.fillStyle = c; g.fill(p); }, wheel = (a, b, r) => { for (const [q, c] of [[r, "#2b1206"], [r * .56, "#f1ecf4"], [r * .2, "#ffc23d"]]) { g.fillStyle = c; g.beginPath(); g.arc(a, b, q, 0, 7); g.fill(); } }, head = (a, b) => { g.beginPath(); g.arc(a, b, 7.6, 0, 7); g.stroke(); g.fillStyle = "#f1c19a"; g.fill(); g.beginPath(); g.arc(a, b - 1.4, 7.8, Math.PI, 0); g.closePath(); g.fillStyle = "#5a3420"; g.fill(); };
    if (k === 0) { P("M82 14h13v5H82zM85 18h4l-1 12h-4z", "#4a4450"); head(56, 21); P("M4 41c1-8 10-12 24-13l12-4 4 5h28l12-3c8 0 12 4 12 13l-2 6H8c-3 0-4-1-4-4z", col); P("M39 23l-7 6h11z", "#b8ecff"); wheel(23, 44, 9.4); wheel(76, 44, 9.8); }
    else if (k === 1) { P("M46 6h5l2 22h-5zM52 5h28v5H52zM78 8h5l5 20h-5z", "#fff4e4"); head(63, 19); P("M6 26h34v0h50c3 0 5 1 5 4v14H4V30c0-3 0-4 2-4z", col); P("M38 11l-5 15h6l4-14z", "#b8ecff"); P("M92 20h7v16h-7z", "#4a4450"); wheel(23, 44, 12.4); wheel(76, 44, 12.4); }
    else if (k === 2) { head(57, 21); P("M3 41c0-6 6-11 16-12 6-1 12-1 20-1l5 1h28c12 0 22 4 23 13 0 3-2 5-5 5H8c-3 0-5-2-5-6z", col); P("M9 43c0-12 26-13 28 1zM62 43c2-13 28-13 30 1z", "rgba(43,18,6,.35)"); P("M41 21l-5 8h9z", "#b8ecff"); wheel(23, 45, 9.4); wheel(77, 45, 9.4); }
    else { P("M80 12h15v5H80zM86 16h4v14h-4z", col); head(57, 22); P("M2 40l3-4c14-2 26-7 38-8l4-2 3 3h16l3-7c8 1 14 5 19 9l4 9c0 3-1 5-4 5H10c-4 0-8-2-8-5z", col); P("M1 42h14v4H1z", "#4a4450"); wheel(24, 43, 10.4); wheel(80, 43, 11); }
    g.restore();
  },
};
