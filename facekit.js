// The players' heads as small round pictures. Used on the TV and on the phones. They are photographs of the same characters that stand in the games (mochi.js, loaded before this file).
"use strict";
// iPhones before iOS 16 and the browsers of TVs up to 2023 cannot draw a box with round corners by themselves
for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D, window.Path2D]) if (C && !C.prototype.roundRect) C.prototype.roundRect = function (x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } r = Math.min(Math.abs(+r || 0), w / 2, h / 2);
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
const Faces = (() => {
  const INK = "#2b1206";
  const COLORS = ["#ff4fa3", "#35c8ff", "#ffc23d", "#57d16b", "#ff7a3d", "#b07bff", "#ff5a5a", "#2fd6c0", "#f5f0e6", "#8a94ff"];
  const NAMES = { "#ff4fa3": "الوردي", "#35c8ff": "الأزرق", "#ffc23d": "الأصفر", "#57d16b": "الأخضر", "#ff7a3d": "البرتقالي", "#b07bff": "البنفسجي", "#ff5a5a": "الأحمر", "#2fd6c0": "الفيروزي", "#f5f0e6": "الأبيض", "#8a94ff": "النيلي" };
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  // small signs beside the head
  function signs(mood) {
    const st = (x, y, r) => '<path d="M' + x + " " + (y - r) + "l" + r * .3 + " " + r * .66 + "l" + r * .72 + " " + r * .1 + "l" + -r * .52 + " " + r * .5 + "l" + r * .13 + " " + r * .72 + "l" + -r * .63 + " " + -r * .36 + "l" + -r * .63 + " " + r * .36 + "l" + r * .13 + " " + -r * .72 + "l" + -r * .52 + " " + -r * .5 + "l" + r * .72 + " " + -r * .1 + 'z" fill="#ffc23d" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    const heart = (x, y, k) => '<path transform="translate(' + x + " " + y + ") scale(" + k + ')" d="M0 7C-11-1-7-9 0-4C7-9 11-1 0 7Z" fill="#ff4f6d" stroke="' + INK + '" stroke-width="' + 2.4 / k + '" stroke-linejoin="round"/>';
    return { dizzy: st(24, 20, 9) + st(50, 10, 8) + st(77, 21, 9), love: heart(80, 22, 1.15) + heart(20, 28, .85), sad: '<path d="M83 22q-7 10 0 14q7-4 0-14z" fill="#6fd0ff" stroke="' + INK + '" stroke-width="2.400" stroke-linejoin="round"/>',
      sleep: '<path d="M72 26h9l-9 10h9M84 12h7l-7 8h7" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', angry: '<path d="M76 16q1 7-6 7M81 15q-1 7 7 7M76 33q1-7-6-6M81 34q-1-7 7-7" fill="none" stroke="#ee3a22" stroke-width="3.600" stroke-linecap="round"/>' }[mood] || "";
  }
  // look: the word that describes a character (Mochi.code) or a number (somebody from Mochi.of). o.mood, o.bg (false = no round background), o.cls, o.px (how sharp), o.data (the picture itself inside the text, for an svg that is loaded as an image)
  const urls = new Map();
  function url(look, mood, px) {
    const k = look + "/" + mood + "/" + px; let u = urls.get(k); if (u) return u; const d = Mochi.face(look, mood, px);
    try { const b = atob(d.slice(d.indexOf(",") + 1)), n = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) n[i] = b.charCodeAt(i); u = URL.createObjectURL(new Blob([n], { type: "image/png" })); } catch (_) { u = d; }
    urls.set(k, u); if (urls.size > 400) { const [a, b] = urls.entries().next().value; urls.delete(a); if (b.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(b), 6e4); } return u;
  }
  function svg(look, color, o = {}) {
    look = Mochi.look(look); const bg = o.bg !== false, mood = o.mood || "happy", u = o.data ? Mochi.face(look, mood, o.px || F.px) : url(look, mood, o.px || F.px);
    return '<svg class="face ' + (o.cls || "") + '" viewBox="0 0 100 100" aria-hidden="true">' + (bg ? '<circle cx="50" cy="50" r="47" fill="' + mix(color, "#fff4e4", .55) + '" stroke="' + color + '" stroke-width="5"/>' : "") + '<image href="' + u + '" x="0" y="0" width="100" height="100"/>' + signs(o.mood) + "</svg>";
  }
  const REACT = { clap: "👏", fire: "🔥", boo: "👎", love: "❤️" };
  function react(k) {
    if (REACT[k]) return REACT[k]; const sw = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"';
    const head = '<circle cx="50" cy="50" r="42" fill="#ffc23d" ' + sw + '/><path d="M20 38Q28 18 48 16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>';
    return '<svg class="rx" viewBox="0 0 100 100" style="width:1.15em;height:1.15em;vertical-align:-.2em" aria-hidden="true">' + head + (k === "wow" ? '<path d="M32 38H68C70 92 30 92 32 38Z" fill="#7a1f1a" ' + sw + '/><path d="M35 41H65V48H35Z" fill="#fff"/><ellipse cx="50" cy="70" rx="10" ry="6" fill="#ff8a7a"/>' : '<path d="M22 44H78C78 86 22 86 22 44Z" fill="#7a1f1a" ' + sw + '/><path d="M26 47H74V56H27Z" fill="#fff"/><ellipse cx="50" cy="71" rx="15" ry="7" fill="#ff8a7a"/>') + "</svg>";
  }
  const F = { COLORS, NAMES, svg, mix, INK, react, px: 168 }; return F;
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
    rub: () => phone('<path d="M-7 -14L7 -6L-7 2L7 10" fill="none" stroke="#ee4a12" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>') + '<g class="mv"><path d="M4 6l-2 24c0 8 20 12 24 2V16c0-5-7-5-7 0v-3c0-5-7-5-7 0V6c0-5-8-5-8 0z" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/></g>',
    swipe: () => phone() + '<g class="ball"><circle cy="12" r="6" fill="#fff4e4" stroke="' + ink + '" stroke-width="3"/><path d="M4 16l-2 20c0 8 18 11 22 2V25c0-5-6.500-5-6.500 0v-3c0-5-6.500-5-6.500 0v-6c0-5-7-5-7 0z" fill="#f3c9a2" ' + s + ' stroke-width="3.400"/></g>' + arrow("M-32 22V-24M-42 -14l10-11 10 11"),
    watch: () => '<path d="M-14 18h28l6 16h-40z" fill="' + ink + '"/><rect x="-48" y="-42" width="96" height="64" rx="10" fill="' + ink + '"/><rect x="-41" y="-35" width="82" height="50" rx="5" fill="#ffc23d"/><path d="M-30 -10Q0 -38 30 -10Q0 18 -30 -10Z" fill="#fff4e4" ' + s + '/><g class="ball"><circle cy="-10" r="9.500" fill="#ee4a12" stroke="' + ink + '" stroke-width="3"/><circle cy="-10" r="3.600" fill="' + ink + '"/></g>',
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
    cup: () => '<g class="mv"><path d="M-22 -34h-14c0 16 5 24 17 25M22 -34h14c0 16-5 24-17 25" fill="none" ' + s + ' stroke-width="6"/><path d="M-23 -42h46c0 27-7 38-23 40C-16 -4 -23 -15 -23 -42z" fill="#ffc23d" ' + s + '/><path d="M0 -2v18" ' + s + ' stroke-width="8"/><path d="M-17 32c0-11 7-15 17-15s17 4 17 15z" fill="#ee4a12" ' + s + '/><path transform="translate(0 -23)" d="M0 -11L3.2 -3.8L11 -3L5.2 2.2L6.9 10L0 6L-6.9 10L-5.2 2.2L-11 -3L-3.2 -3.8Z" fill="#fff4e4" ' + s + ' stroke-width="2.600"/></g>',
    bills: () => '<path d="M-54 -36Q0 -26 54 -36" fill="none" ' + s + '/>' + [[-34, "#35c8ff", "M-8 6l8-14 8 14z"], [0, "#ffc23d", "M-7 0a7 7 0 1014 0a7 7 0 10-14 0"], [34, "#ff6fa8", "M-7 -7h14v14h-14z"]].map(([x, c, d], i) => '<g transform="translate(' + x + ' ' + (i === 1 ? 4 : 0) + ')"><g class="mv"><path d="M0 -36v10" ' + s + '/><rect x="-14" y="-26" width="28" height="42" rx="4" fill="' + c + '" ' + s + '/><path transform="translate(0 -9)" d="' + d + '" fill="#fff4e4" ' + s + ' stroke-width="3"/><path d="M-7 8h14" ' + s + '/></g></g>').join(""),
    steps: () => [[-26, 34, "#35c8ff", "7"], [0, 58, "#ffc23d", "10"], [26, 24, "#ff6fa8", "5"]].map(([x, h, c, n]) => '<g class="mv"><rect x="' + (x - 12) + '" y="' + (40 - h) + '" width="24" height="' + h + '" rx="4" fill="' + c + '" ' + s + '/><text x="' + x + '" y="' + (40 - h + 19) + '" text-anchor="middle" font-family="Lalezar" font-size="17" fill="' + ink + '">' + n + "</text></g>").join("") + '<path d="M-46 42h92" ' + s + '/>',
  };
  return k => wrap(k, (G[k] || G.tap)());
})();
if (typeof module !== "undefined") module.exports = { Faces, Gest };
