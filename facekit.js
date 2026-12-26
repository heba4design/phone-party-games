// The players' faces: twelve characters to choose from, drawn as stickers (SVG). Used on the TV and on the phones.
// The 3D figures (stage3d.js) are built from the same list, so a player looks the same everywhere.
"use strict";
// iPhones before iOS 16 and the browsers of TVs up to 2023 cannot draw a box with round corners by themselves
for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D, window.Path2D]) if (C && !C.prototype.roundRect) C.prototype.roundRect = function (x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } r = Math.min(Math.abs(+r || 0), w / 2, h / 2);
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
const Faces = (() => {
  const INK = "#2b1206";
  // skin, hair colour, kind of head: the same words are understood by stage3d.js
  const LOOKS = [
    { k: "shemagh", skin: "#e2ab7c", hair: "#2b1a12" },
    { k: "hijab", skin: "#f3c9a2", hair: "#3a2418", cloth: 1 },
    { k: "curly", skin: "#c98d5e", hair: "#2a1812" },
    { k: "pony", skin: "#f6d3b1", hair: "#6b3a1c" },
    { k: "cap", skin: "#e8b68a", hair: "#3b2314" },
    { k: "elder", skin: "#dba67b", hair: "#f4f1ea" },
    { k: "bob", skin: "#f1c49a", hair: "#1f1512" },
    { k: "hijab2", skin: "#d9a273", hair: "#3a2418", cloth: 2 },
    { k: "spiky", skin: "#f0bf94", hair: "#e8912a" },
    { k: "cat", skin: "#f3c9a2", hair: "#f2a03d" },
    { k: "falcon", skin: "#d59c6b", hair: "#8a5a34" },
    { k: "camel", skin: "#eec097", hair: "#d8a765" },
  ];
  const COLORS = ["#ff4fa3", "#35c8ff", "#ffc23d", "#57d16b", "#ff7a3d", "#b07bff", "#ff5a5a", "#2fd6c0", "#f5f0e6", "#8a94ff"];
  const NAMES = { "#ff4fa3": "الوردي", "#35c8ff": "الأزرق", "#ffc23d": "الأصفر", "#57d16b": "الأخضر", "#ff7a3d": "البرتقالي", "#b07bff": "البنفسجي", "#ff5a5a": "الأحمر", "#2fd6c0": "الفيروزي", "#f5f0e6": "الأبيض", "#8a94ff": "النيلي" };
  let uid = 0;
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const S = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const path = (d, f, x = "") => '<path d="' + d + '" fill="' + f + '" ' + S + " " + x + "/>";
  const dot = (x, y, r, f, x2 = "") => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" ' + x2 + "/>";

  // what lies behind the head, and what lies over it
  function layers(L, color, id) {
    const h = L.hair, dark = mix(h, "#000000", .25);
    const check = '<pattern id="ck' + id + '" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fffaf2"/><path d="M0 0h4v4H0zM4 4h4v4H4z" fill="#e0342b"/></pattern>';
    switch (L.k) {
      case "shemagh": return [check, path("M24 44C18 60 14 78 10 96H90C86 78 82 60 76 44Z", "url(#ck" + id + ")"), path("M22 47C20 14 80 14 78 47C70 36 60 33 50 33S30 36 22 47Z", "url(#ck" + id + ")") + '<path d="M23 38Q50 22 77 38M24 43Q50 28 76 43" fill="none" stroke="#17110f" stroke-width="4.6" stroke-linecap="round"/>'];
      case "elder": return ["", path("M24 44C18 60 14 78 10 96H90C86 78 82 60 76 44Z", "#fffaf2"), path("M22 47C20 14 80 14 78 47C70 36 60 33 50 33S30 36 22 47Z", "#fffaf2") + '<path d="M23 38Q50 22 77 38M24 43Q50 28 76 43" fill="none" stroke="#17110f" stroke-width="4.6" stroke-linecap="round"/>'];
      case "hijab": case "hijab2": { const c = L.cloth === 2 ? "#4a3d7a" : mix(color, "#ffffff", .42); return ["", path("M50 13C22 13 17 38 18 58C18 74 12 86 8 97H92C88 86 82 74 82 58C83 38 78 13 50 13Z", c), "", c]; }
      case "curly": return ["", "", [[27, 34, 9], [35, 25, 10], [47, 21, 11], [60, 22, 10], [71, 30, 10], [76, 40, 7], [24, 43, 7]].map(q => dot(q[0], q[1], q[2], h, S)).join("") + '<path d="M28 38Q50 20 72 36Q60 30 50 32T28 38Z" fill="' + h + '"/>'];
      case "pony": return ["", path("M72 34C92 24 98 44 88 58C92 70 82 76 80 66C84 56 78 48 72 46Z", h), path("M23 48C20 16 80 14 77 48C72 40 66 36 58 34C50 42 34 42 23 48Z", h) + path("M70 25l12-7v14zM70 25l-11-8v14z", color)];
      case "cap": return ["", "", path("M23 46C24 42 28 40 32 42L36 36L44 41L50 35L57 41L64 36L68 42C72 40 76 42 77 46L76 34H24Z", h) + path("M23 38C22 12 78 12 77 38C60 32 40 32 23 38Z", color) + path("M36 34C40 30 60 30 64 34L62 38C56 35 44 35 38 38Z", mix(color, "#000000", .3)) + dot(50, 17, 3, mix(color, "#000000", .3))];
      case "bob": return ["", path("M20 50C14 12 86 12 80 50C82 62 82 70 78 74H22C18 70 18 62 20 50Z", h), path("M23 48C22 18 78 18 77 48C74 42 72 38 70 35C56 40 38 40 28 35C26 40 24 44 23 48Z", h)];
      case "spiky": return ["", "", path("M23 46L18 30L30 32L28 16L42 24L50 10L58 24L72 15L70 32L83 30L77 46C66 38 34 38 23 46Z", h) + path("M23 44C38 37 62 37 77 44L77 38C62 31 38 31 23 38Z", color)];
      case "cat": return ["", path("M18 56C14 14 86 14 82 56C84 80 74 94 50 94C26 94 16 80 18 56Z", h) + path("M22 32L20 10L40 20ZM78 32L80 10L60 20Z", h) + '<path d="M25 25l0-8 8 5zM75 25l0-8-8 5z" fill="#ffd0c2"/>', '<path d="M44 17v7M50 15v9M56 17v7" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>', h];
      case "falcon": return ["", path("M18 56C14 14 86 14 82 56C84 80 74 94 50 94C26 94 16 80 18 56Z", h), path("M41 25Q50 18 59 25L50 38Z", "#ffc23d") + '<path d="M30 22l5 5M36 18l4 5M70 22l-5 5M64 18l-4 5" fill="none" stroke="' + dark + '" stroke-width="3.2" stroke-linecap="round"/>', h];
      case "camel": return ["", path("M18 56C14 14 86 14 82 56C84 80 74 94 50 94C26 94 16 80 18 56Z", h) + path("M24 28C14 24 12 14 18 12C26 14 30 20 30 26ZM76 28C86 24 88 14 82 12C74 14 70 20 70 26Z", h), path("M40 24C36 12 44 8 50 13C56 8 64 12 60 24C54 20 46 20 40 24Z", dark), h];
    }
    return ["", "", ""];
  }
  // Nobody has eyes, brows or a nose: only a mouth (the owner's wish for everything that is alive). The mouth and a small sign beside the head show the feeling.
  function features(L, mood) {
    const w = 'fill="none" stroke="' + INK + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"', line = d => '<path d="' + d + '" ' + w + "/>";
    const open = (d, id) => { const k = "m" + ++uid; return '<clipPath id="' + k + '"><path d="' + d + '"/></clipPath><path d="' + d + '" fill="#7a1f1a"/><g clip-path="url(#' + k + ')">' + id + "</g>" + '<path d="' + d + '" fill="none" ' + S + "/>"; };
    const teeth = '<path d="M30 45h40v11H30z" fill="#fff"/>', tongue = '<ellipse cx="50" cy="70" rx="9" ry="6" fill="#ff8a7a"/>';
    const M = {
      happy: () => line("M38 55Q50 69 62 55"), grin: () => open("M36 52H64C64 71 36 71 36 52Z", teeth + tongue), joy: () => open("M34 50H66C67 76 33 76 34 50Z", teeth + tongue),
      wow: () => open("M40 47H60C62 78 38 78 40 47Z", teeth.replace("v11H", "v6H") + tongue), sad: () => line("M39 63Q50 50 61 63"), neutral: () => line("M41 59H59"),
      angry: () => open("M39 53H61Q65 53 65 58T61 64H39Q35 64 35 58.500T39 53Z", '<path d="M30 48h40v20H30z" fill="#fff"/>' + '<path d="M36 58.500H64M43 52v13M50 52v13M57 52v13" fill="none" stroke="' + INK + '" stroke-width="2.200"/>'),
      wink: () => line("M38 55Q50 67 62 55") + '<path d="M50 61c0 9 10 9 10 0z" fill="#ff8a7a" ' + S + "/>", sleep: () => open("M43 55H57C57 67 43 67 43 55Z", tongue.replace("70", "66")), dizzy: () => line("M36 60q4.700-8 9.300 0t9.300 0t9.300 0"),
      sly: () => line("M38 58Q54 67 64 52"), love: () => open("M36 52H64C64 71 36 71 36 52Z", teeth + tongue),
    };
    return (M[mood] || M.happy)();
  }
  // small signs beside the head
  function signs(mood) {
    const st = (x, y, r) => '<path d="M' + x + " " + (y - r) + "l" + r * .3 + " " + r * .66 + "l" + r * .72 + " " + r * .1 + "l" + -r * .52 + " " + r * .5 + "l" + r * .13 + " " + r * .72 + "l" + -r * .63 + " " + -r * .36 + "l" + -r * .63 + " " + r * .36 + "l" + r * .13 + " " + -r * .72 + "l" + -r * .52 + " " + -r * .5 + "l" + r * .72 + " " + -r * .1 + 'z" fill="#ffc23d" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    const heart = (x, y, k) => '<path transform="translate(' + x + " " + y + ") scale(" + k + ')" d="M0 7C-11-1-7-9 0-4C7-9 11-1 0 7Z" fill="#ff4f6d" stroke="' + INK + '" stroke-width="' + 2.4 / k + '" stroke-linejoin="round"/>';
    return { dizzy: st(24, 20, 9) + st(50, 10, 8) + st(77, 21, 9), love: heart(80, 22, 1.15) + heart(20, 28, .85), sad: '<path d="M83 22q-7 10 0 14q7-4 0-14z" fill="#6fd0ff" stroke="' + INK + '" stroke-width="2.400" stroke-linejoin="round"/>',
      sleep: '<path d="M72 26h9l-9 10h9M84 12h7l-7 8h7" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', angry: '<path d="M76 16q1 7-6 7M81 15q-1 7 7 7M76 33q1-7-6-6M81 34q-1-7 7-7" fill="none" stroke="#ee3a22" stroke-width="3.600" stroke-linecap="round"/>' }[mood] || "";
  }
  // o.mood, o.bg (false = no round background), o.cls
  function svg(look, color, o = {}) {
    const L = LOOKS[((look | 0) % LOOKS.length + LOOKS.length) % LOOKS.length], id = ++uid, [defs, back, front, hood] = layers(L, color, id), bg = o.bg !== false;
    const body = L.k === "hijab" || L.k === "hijab2" ? "" : path("M14 100C14 84 30 78 50 78S86 84 86 100Z", color);
    const face = hood ? '<ellipse cx="50" cy="53" rx="23" ry="22" fill="' + L.skin + '" ' + S + "/>" :
      '<circle cx="25.500" cy="53" r="5.500" fill="' + L.skin + '" ' + S + '/><circle cx="74.500" cy="53" r="5.500" fill="' + L.skin + '" ' + S + '/><ellipse cx="50" cy="51" rx="25" ry="24.500" fill="' + L.skin + '" ' + S + "/>";
    return '<svg class="face ' + (o.cls || "") + '" viewBox="0 0 100 100" aria-hidden="true"><defs>' + defs + '<clipPath id="cc' + id + '"><circle cx="50" cy="50" r="47"/></clipPath></defs>' +
      (bg ? '<circle cx="50" cy="50" r="47" fill="' + mix(color, "#fff4e4", .55) + '"/>' : "") + "<g" + (bg ? ' clip-path="url(#cc' + id + ')"' : "") + ">" +
      (hood ? body + back : back + body) + face + features(L, o.mood || "happy") + front + signs(o.mood) + "</g>" +
      (bg ? '<circle cx="50" cy="50" r="47" fill="none" stroke="' + color + '" stroke-width="5"/>' : "") + "</svg>";
  }
  const REACT = { clap: "👏", fire: "🔥", boo: "👎", love: "❤️" };
  function react(k) {
    if (REACT[k]) return REACT[k]; const sw = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"';
    const head = '<circle cx="50" cy="50" r="42" fill="#ffc23d" ' + sw + '/><path d="M20 38Q28 18 48 16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>';
    return '<svg class="rx" viewBox="0 0 100 100" style="width:1.15em;height:1.15em;vertical-align:-.2em" aria-hidden="true">' + head + (k === "wow" ? '<path d="M32 38H68C70 92 30 92 32 38Z" fill="#7a1f1a" ' + sw + '/><path d="M35 41H65V48H35Z" fill="#fff"/><ellipse cx="50" cy="70" rx="10" ry="6" fill="#ff8a7a"/>' : '<path d="M22 44H78C78 86 22 86 22 44Z" fill="#7a1f1a" ' + sw + '/><path d="M26 47H74V56H27Z" fill="#fff"/><ellipse cx="50" cy="71" rx="15" ry="7" fill="#ff8a7a"/>') + "</svg>";
  }
  return { LOOKS, COLORS, NAMES, N: LOOKS.length, svg, mix, INK, react };
})();

// Small moving pictures of what to do with the phone. Used in the TV's menu and on the phones before a game.
const Gest = (() => {
  const ink = "#2b1206", s = 'stroke="' + ink + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const phone = (inner = "", x = 0) => '<g><rect x="-17" y="-32" width="34" height="64" rx="8" fill="' + ink + '"/><rect x="-12.500" y="-26" width="25" height="49" rx="3" fill="#ffc23d"/>' + inner + "</g>";
  const hand = '<path d="M-20 14c-9 2-10 20 4 26h26c12-3 13-18 8-24l-3-10c-3-4-8-1-7 3" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/>';
  const arrow = (d, c = "#ee4a12") => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  const wrap = (k, body) => '<svg class="gest g-' + k + '" viewBox="-60 -50 120 100" aria-hidden="true">' + body + "</svg>";
  const G = {
    flick: () => '<g class="mv">' + phone() + hand + "</g>" + arrow("M22 -34q18 6 20 26M34 -14l9 7 6-10"),
    raise: () => '<g class="mv">' + phone() + hand + "</g>" + arrow("M38 26V-22M28 -12l10-11 10 11"),
    tilt: () => '<g class="mv">' + phone('<circle cy="-2" r="5" fill="' + ink + '" class="ball"/>') + "</g>" + arrow("M-44 -8q-6 14 2 28M44 -8q6 14-2 28"),
    flat: () => '<g class="mv"><path d="M-34 4L-14 -14H34L18 4Z" fill="' + ink + '"/><path d="M-27 1L-12 -11H27L14 1Z" fill="#ffc23d"/><path d="M-6 -6v-12h12v12z" fill="#fff4e4" ' + s + ' stroke-width="3"/><path d="M-1 -24q3-4 0-8M5 -24q3-4 0-8" fill="none" ' + s + ' stroke-width="2.600"/></g>' + '<path d="M-30 14q30 22 62 0l4 14q-34 22-70 0z" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/>',
    circle: () => phone('<g class="mv"><circle cy="-1" r="9" fill="none" stroke="' + ink + '" stroke-width="4"/><circle cx="9" cy="-1" r="4.500" fill="#ee4a12"/></g>') + arrow("M34 -18a22 22 0 11-6 32M28 24l1-11 11 1"),
    hold: () => '<g class="mv">' + phone('<circle cy="0" r="9" fill="#ee4a12"/>') + hand + "</g>" + arrow("M36 -26v20M27 -14l9 9 9-9"),
    tap: () => phone('<circle cy="0" r="9" fill="#ee4a12" class="press"/>') + '<g class="mv"><path d="M4 6l-2 24c0 8 20 12 24 2V16c0-5-7-5-7 0v-3c0-5-7-5-7 0V6c0-5-8-5-8 0z" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/></g>',
    swipe: () => phone('<circle cy="12" r="6" fill="#fff4e4" stroke="' + ink + '" stroke-width="3" class="ball"/>') + arrow("M30 26C42 6 40 -14 26 -30M24 -18l1-13 12 4"),
    punch: () => '<g class="mv">' + phone() + hand + "</g>" + arrow("M-50 -12h14M-54 4h18M-50 20h14"),
    shake: () => '<g class="mv">' + phone() + hand + "</g>" + arrow("M-38 -22q-8 22 0 44M38 -22q8 22 0 44"),
    row: () => '<g class="mv"><g transform="rotate(90)">' + phone() + "</g></g>" + arrow("M-2 -44v14M-10 -36l8 8 8-8M-2 44V30M-10 36l8-8 8 8"),
    blow: () => '<g transform="translate(20 0)">' + phone('<rect x="-5" y="-14" width="10" height="17" rx="5" fill="' + ink + '"/><path d="M-9 -3a9 9 0 0018 0M0 6v6" fill="none" stroke="' + ink + '" stroke-width="3"/>') + '</g><g class="mv">' + arrow("M-52 -12q12-7 22 0t18 0", "#35c8ff") + arrow("M-54 4q12-7 22 0t18 0", "#35c8ff") + arrow("M-50 20q12-7 20 0t16 0", "#35c8ff") + "</g>",
    draw: () => phone('<path d="M-8 6q4-16 8-6t8-8" fill="none" stroke="#ee4a12" stroke-width="4" stroke-linecap="round" class="ink"/>') + '<g class="mv"><path d="M6 -2L26 -24l8 7L14 5l-10 3z" fill="#ff8fb8" ' + s + ' stroke-width="3.400"/></g>',
    camera: () => phone('<circle cy="-3" r="9" fill="#fff4e4" stroke="' + ink + '" stroke-width="4"/><circle cy="-3" r="3.500" fill="' + ink + '"/>') + '<path class="flash" d="M34 -34v12M22 -28l7 7M46 -28l-7 7" fill="none" stroke="#ee4a12" stroke-width="5" stroke-linecap="round"/>',
    secret: () => phone('<path d="M-5 -5v-5a5 5 0 0110 0v5" fill="none" stroke="' + ink + '" stroke-width="3.400"/><rect x="-8" y="-5" width="16" height="13" rx="3" fill="#ee4a12" stroke="' + ink + '" stroke-width="3"/>') + '<g class="mv"><path d="M10 -6l24-6q8 0 6 8l-6 22q-6 10-18 6l-8-6" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/></g>',
    talk: () => '<g class="mv"><path d="M-44 -26h52q8 0 8 8v18q0 8-8 8h-30l-14 13 2-13h-10q-8 0-8-8v-18q0-8 8-8z" fill="#fff4e4" ' + s + '/><path d="M-36 -14h36M-36 -4h24" ' + s + "/></g><path d=\"M14 12h20q8 0 8 8v8q0 8-8 8h-2l2 9-11-9h-9q-8 0-8-8v-8q0-8 8-8z\" fill=\"#ffc23d\" " + s + "/>",
    aim: () => '<rect x="-34" y="-47" width="68" height="40" rx="6" fill="' + ink + '"/><rect x="-28" y="-41" width="56" height="28" rx="2" fill="#8fd3ff"/><path d="M-10 -7h20" ' + s + '/><g class="mv"><path d="M0 14L-5 -24h10z" fill="#ffc23d" opacity=".75"/><circle cy="-27" r="8" fill="none" stroke="#ee4a12" stroke-width="5"/><g transform="translate(0 30) scale(.6)">' + phone() + hand + "</g></g>",
    vote: () => phone('<path d="M-8 -3l6 6 10-12" fill="none" stroke="#1f7a35" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="ink"/>') + arrow("M34 -18v26M25 -1l9 10 9-10"),
  };
  return k => wrap(k, (G[k] || G.tap)());
})();
if (typeof module !== "undefined") module.exports = { Faces, Gest };
