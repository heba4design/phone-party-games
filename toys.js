// The things of the toy box (diffthings.js, diffthings2.js) standing in a scene, and small helpers many of the newer games share.
import { toyBox } from "./diffthings.js?v=1798794774";
import { moreToys } from "./diffthings2.js?v=1798794774";
import { fitText } from "./quizkit.js?v=1798794774";
export { faceImg } from "./faceimg.js?v=1798794774";
// toys(S) → put("camel", { c: 0xdca35a }, { at, turn, size, to, ink }); a missing parameter takes the first of its values. put.parts(name, P) gives the list of solids
export function toys(S) {
  const X = toyBox(S); moreToys(X, S); const full = (n, P = {}) => { const d = X.T[n], p = {}; for (const k in d.p || {}) p[k] = P[k] !== undefined ? P[k] : d.p[k][0]; return Object.assign({}, P, p); }, parts = (n, P) => { const L = X.T[n].m(full(n, P)), sp = L.spin && L.spin.at; return L.filter(Boolean).map(([g, c, at, turn, size, f]) => [g, c, f && sp ? [0, 1, 2].map(i => (at ? at[i] : 0) + sp[i]) : at || [0, 0, 0], turn || [0, 0, 0], size || 1, f]); };      // f: a part that turns in the picture game, here it stands still
  const put = (n, P, q = {}) => S.solid(parts(n, P).map(x => x.slice(0, 5)), q); put.box = X; put.parts = parts; put.full = full; return put;
}
// a wooden sign with a line of writing: P.set("..")
export function plate(S, w, h, o = {}) { const PW = 1024, PH = Math.round(1024 * h / w), g = S.group(); if (o.to) o.to.add(g); if (o.at) g.position.set(...o.at); if (o.board !== false) S.solid([[S.G.box(w + .1, h + .1, .1, .05), [S.shade(o.wood || 0x8a4f2a, .8), o.wood || 0x8a4f2a], [0, 0, -.06]]], { to: g }); const tex = S.tex(PW, PH, () => {}), face = new S.THREE.Mesh(new S.THREE.PlaneGeometry(w, h), new S.THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false })); g.add(face); const R = { g, face, set(t, em, bg) { tex.redraw((c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#2b1206"; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, H * .3); c.fill(); c.fillStyle = bg || o.bg || "#fff4e4"; c.beginPath(); c.roundRect(12, 12, W - 24, H - 24, H * .24); c.fill(); if (t) { if (em) { fitText(c, t, W / 2, H * .36, W - 80, { px: H * .46 }); fitText(c, em, W / 2, H * .74, W - 100, { px: H * .27, color: "#8a4b26", bold: 1 }); } else fitText(c, t, W / 2, H / 2, W - 80, { px: H * (t.length < 3 ? 1 : .62) }); } }); return R; } }; R.set(""); return R; }
