// Ten ways to hide: the figure of a player in every position, as a small picture for the phones (the phones cannot build figures themselves).
// [key, name, the position (b: figure), { turn of the whole figure, mood, side from which it is seen, cut: everything below this height is left out }]
export const POSES = [
  ["stand", "واقفة", b => { b.put("aL", .33, .5, .16); b.put("aR", -.33, .5, .16); }, { mood: "happy" }],
  ["sleep", "نايمة", b => { b.set("fL", .16, .16, .18); b.set("fR", -.08, .12, .1); b.put("aL", .3, .5, .3); b.put("aR", .02, .42, .34); b.q[8] = -.12; b.q[6] = .1; }, { mood: "sleep", turn: [0, 0, -Math.PI / 2] }],
  ["lean", "متّكية", b => { b.q[5] = -.12; b.q[8] = -.16; b.put("aL", .56, .92, .06); b.put("aR", -.33, .5, .16); b.set("fR", .02, .08, .16); }, { mood: "sly", turn: [0, -.1, -.24] }],
  ["sit", "جالسة", b => { b.q[1] = .3; b.set("fL", .15, .1, .34); b.set("fR", -.15, .1, .34); b.set("aL", .22, .36, .26); b.set("aR", -.22, .36, .26); b.q[8] = .1; }, { mood: "happy", dir: [.42, .3, 1] }],
  ["peek", "تطلّ", b => { b.q[1] = .44; b.put("aL", .44, .62, .36); b.put("aR", -.44, .62, .36); b.q[8] = .16; b.q[5] = .06; }, { mood: "sly", cut: .56, dir: [0, .1, 1] }],
  ["hang", "متعلّقة", b => { b.q[1] = .5; b.q[23] = 1.08; b.put("aL", .5, 1.2, .16); b.put("aR", -.5, 1.2, .16); b.set("fL", .1, .02, .12); b.set("fR", -.1, .06, -.06); b.q[21] = .7; b.q[22] = .7; }, { mood: "grit", dir: [.1, .05, 1] }],
  ["belly", "منبطحة", b => { b.q[1] = .3; b.q[6] = -1.4; b.put("aL", .3, .8, .42); b.put("aR", -.3, .8, .42); b.set("fL", .13, -.06, .1); b.set("fR", -.13, -.02, -.16); }, { mood: "joy", turn: [1.2, 0, 0], dir: [.4, .16, 1] }],
  ["flip", "مقلوبة", b => { b.put("aL", .36, 1.3, .1); b.put("aR", -.36, 1.3, .1); b.set("fL", .17, .02, .14); b.set("fR", -.17, .06, -.08); b.q[6] = -.12; }, { mood: "tongue", turn: [0, 0, Math.PI], dir: [.1, .1, 1] }],
  ["back", "من ورا", b => { b.set("aL", .24, .36, .2); b.set("aR", -.24, .36, .2); b.q[8] = .08; }, { mood: "neutral", turn: [0, Math.PI - .25, 0] }],
  ["ball", "متكوّرة", b => { b.q[1] = .24; b.q[3] = .5; b.q[6] = .3; b.set("fL", .13, .08, .22); b.set("fR", -.13, .08, .22); b.put("aL", .2, .3, .42); b.put("aR", -.2, .3, .42); }, { mood: "sleep", dir: [.35, .25, 1] }],
];
// a position for any figure of the TV: f.act = strike(k)
export const strike = k => { const q = POSES[k][2]; return b => { b.reset(); q(b); }; };
// picture(p, k) → { d: data url, w, h, u: how high the cut is in units of the figure (a standing one has about 1.35) }
export function poser(X, px = 280) {
  const { S, THREE } = X, Z = 3.2; return (p, k) => {
    const [, , q, o] = POSES[k], g = new THREE.Group(), t = new THREE.Group(), f = S.figure({ look: p.look, color: p.color, at: [0, -.72, 0], to: t }); f.rate = 0; f.line.material = S.ink(.26); f.act = b => { b.reset(); q(b); }; f.feel(o.mood, 0); f.update(.02); f.update(.02); t.rotation.set(...(o.turn || [0, 0, 0])); g.add(t); const b = new THREE.Mesh(new THREE.BoxGeometry(Z, Z, Z), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); g.add(b); S.scene.add(g);
    // the box around everything has the size Z√… depending on the side: measured along the view
    const dir = o.dir || [.12, .1, 1], l = Math.hypot(...dir), N = 440, c = X.shot(g, { w: N, h: N, dir, pad: 1, canvas: true }), e = c.getContext("2d"), D = e.getImageData(0, 0, N, N).data, [dx, dy, dz] = dir.map(v => v / l), rz = Math.hypot(dx, dz), half = Math.max(Z / 2 * (rz + Math.abs(dy) * (Math.abs(dx) + Math.abs(dz)) / rz), Z / 2 * (Math.abs(dz) + Math.abs(dx)) / rz), un = N / (2 * half);
    let y1 = N; if (o.cut !== undefined) y1 = Math.round(N / 2 - (o.cut - .72) * un * rz); let x0 = N, x1 = 0, y0 = N, y2 = 0; for (let y = 0; y < y1; y++) for (let x = 0; x < N; x++) if (D[(y * N + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y2) y2 = y; } if (x1 <= x0) { x0 = y0 = 0; x1 = y2 = N - 1; } x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(N, x1 + 3); y2 = o.cut === undefined ? Math.min(N, y2 + 3) : y1;
    const w = x1 - x0, h = y2 - y0, s = Math.min(1, px / Math.max(w, h)), r = document.createElement("canvas"); r.width = Math.round(w * s); r.height = Math.round(h * s); const rg = r.getContext("2d"); rg.imageSmoothingQuality = "high"; rg.drawImage(c, x0, y0, w, h, 0, 0, r.width, r.height); f.remove(); S.drop(g); b.geometry.dispose(); b.material.dispose(); return { d: r.toDataURL("image/webp", .86), w: r.width, h: r.height, u: h / un };
  };
}
