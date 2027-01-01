// The picture factory of «وش الفرق؟»: small painted worlds drawn live, twice (A and B), with real differences between the two.
// Every picture is laid out from a number (seed), so colours, things and places change from one game to the next. Each difference is checked
// on the finished picture itself: what really changed there, how much of it can be seen, and where.
const VER = window.VOICE_VER || "", ours = f => "./" + f + (VER ? "?v=" + VER : ""), { toyBox } = await import(ours("diffthings.js")), { moreToys } = await import(ours("diffthings2.js")), { makeScenes } = await import(ours("diffscenes.js")), { tell } = await import(ours("diffnames.js"));
export const ASPECT = 1.1;                                   // width : height of a picture

export function dice(seed) {                                 // a repeatable random number: the same seed gives the same picture
  let a = seed >>> 0; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  R.of = l => l[Math.floor(R() * l.length)]; R.int = (x, y) => x + Math.floor(R() * (y - x + 1)); R.num = (x, y) => x + R() * (y - x); R.yes = p => R() < p; R.mix = l => { const m = l.slice(); for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } return m; }; return R;
}

export function makeAlbum(S, q = {}) {
  const { THREE, G, v3, C } = S, X = toyBox(S); moreToys(X, S); const T = X.T, world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, ASPECT, .5, 400);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3), hemi = new THREE.HemisphereLight(0xffffff, 0xb08a70, 1.55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; world.add(sun, sun.target, hemi);
  const own = m => { const c = m.clone(); if (m.onBeforeCompile) c.onBeforeCompile = m.onBeforeCompile; if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey; return c; };
  const M = { paint: own(S.paint), sky: own(S.paint), glass: own(S.toon(0xffffff, { vc: true, opacity: .36 })), lit: new THREE.MeshBasicMaterial({ vertexColors: true }), litSky: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), ink: S.ink(.9).clone(), inkSky: S.ink(.9).clone() };
  M.skin = own(S.paint); M.skinInk = S.ink(.75).clone(); M.sky.fog = false; M.inkSky.fog = false; M.glass.depthWrite = false;
  const sky = new THREE.Mesh(S.skyMesh.geometry, S.skyMesh.material.clone()); sky.frustumCulled = false; sky.renderOrder = -10; sky.scale.setScalar(.4); world.add(sky); const U = sky.material.uniforms;
  let stage = new THREE.Group(), slots = [], junk = [], clockT = 0, shown = 0; world.add(stage);

  // ---------------------------------------------------------------- one thing: a group of painted meshes
  const geo = parts => { const g = S.geo(parts); junk.push(g); return g; };
  function mesh(parts, mat, ink, to, cast = true) { const g = geo(parts), m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = mat === M.paint; to.add(m); if (ink) { const k = new THREE.Mesh(g, ink); m.add(k); } return m; }
  const Sketch = {                                            // chalk drawings: [several versions of the same picture]
    0: [["5 + 3 = 8", "sun"], ["5 + 3 = 8", "flower"], ["5 + 3 = 8", "house"]], 1: [["المنيو", "cup"], ["المنيو", "cake"], ["المنيو", "ice"]], 2: [["ا ب ت", "star"], ["ا ب ث", "star"], ["ا ب ت", "heart"]],
  };
  function chalk(g, w, h, d, k) {
    const [head, pic] = Sketch[d][k]; g.fillStyle = g.strokeStyle = "#fdf6e3"; g.lineWidth = h * .022; g.lineCap = g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = /[ء-ي]/.test(head) ? "rtl" : "ltr"; g.font = `${h * .26}px Lalezar`; g.fillText(head, w * .5, h * .2);
    const c = (x, y, r, f) => { g.beginPath(); g.arc(x * w, y * h, r * h, 0, 7); f ? g.fill() : g.stroke(); }, l = (...p) => { g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0] * w, a[1] * h) : g.moveTo(a[0] * w, a[1] * h)); g.stroke(); }, col = z => { g.fillStyle = g.strokeStyle = z; };
    const x = .26, y = .66; if (d === 1) { ["قهوة 5", "شاي 3", "كيك 7"].forEach((t, i) => { g.font = `${h * .15}px Lalezar`; g.textAlign = "right"; g.fillText(t, w * .92, h * (.46 + i * .18)); }); } else { col("#ffd25e"); l([.56, .5], [.9, .5]); col("#8fe0ff"); l([.56, .66], [.84, .66]); col("#ff9ec8"); l([.56, .82], [.9, .82]); }
    col("#ffd25e"); if (pic === "sun") { c(x, y, .11, 1); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; l([x + Math.cos(a) * .16 * h / w, y + Math.sin(a) * .16], [x + Math.cos(a) * .24 * h / w, y + Math.sin(a) * .24]); } }
    if (pic === "flower") { col("#ff9ec8"); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c(x + Math.cos(a) * .1 * h / w, y - .06 + Math.sin(a) * .1, .055, 1); } col("#ffd25e"); c(x, y - .06, .055, 1); col("#8fe08a"); l([x, y + .08], [x, y + .28]); }
    if (pic === "house") { col("#8fe0ff"); l([x - .13, y], [x - .13, y + .26], [x + .13, y + .26], [x + .13, y], [x - .13, y]); col("#ff9a7a"); l([x - .17, y], [x, y - .24], [x + .17, y]); }
    if (pic === "cup") { col("#ffffff"); l([x - .1, y - .04], [x - .08, y + .22], [x + .08, y + .22], [x + .1, y - .04], [x - .1, y - .04]); l([x + .1, y + .02], [x + .16, y + .06], [x + .09, y + .14]); l([x - .03, y - .1], [x - .01, y - .2]); l([x + .04, y - .1], [x + .06, y - .2]); }
    if (pic === "cake") { col("#ff9ec8"); l([x - .14, y + .24], [x - .14, y + .04], [x + .14, y + .04], [x + .14, y + .24], [x - .14, y + .24]); l([x - .09, y + .04], [x - .09, y - .1], [x + .09, y - .1], [x + .09, y + .04]); col("#ffd25e"); l([x, y - .12], [x, y - .24]); }
    if (pic === "ice") { col("#ffd9a0"); l([x - .08, y + .02], [x, y + .28], [x + .08, y + .02], [x - .08, y + .02]); col("#ff9ec8"); c(x, y - .08, .1, 1); }
    if (pic === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = (i % 2 ? .08 : .2) * h; g[i ? "lineTo" : "moveTo"](x * w + Math.cos(a) * r, y * h + Math.sin(a) * r); } g.closePath(); g.fill(); }
    if (pic === "heart") { col("#ff9ec8"); g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2, r = h * .011; g[i ? "lineTo" : "moveTo"](x * w + r * 16 * Math.sin(a) ** 3, y * h - r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); } g.fill(); }
  }
  function label(o, to) {                                     // words painted on a sign
    const cw = Math.min(512, Math.round(256 * Math.max(1, o.w / o.h))), ch = Math.round(cw * o.h / o.w), t = S.tex(cw, ch, g => { if (o.d !== undefined) return chalk(g, cw, ch, o.d, o.k); let f = ch * .92; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = o.c; do { g.font = `${f}px Lalezar`; f *= .93; } while (g.measureText(o.s).width > cw * .94); g.fillText(o.s, cw / 2, ch * .55); });
    const g = new THREE.PlaneGeometry(o.w, o.h), mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), m = new THREE.Mesh(g, mt); m.position.set(...o.at); if (o.ry) m.rotation.y = o.ry; m.renderOrder = 2; to.add(m); junk.push(g, mt, t);
  }
  function node(sl, P = sl.p, o = sl) {                       // sl: the place in the picture, P: how it is made, o: at / ry / rz / s
    if (sl.k === "who") return person(sl, P, o); const t = T[sl.k], L = t.m(P), g = new THREE.Group(), by = { m: [], l: [], g: [], r: [] }; for (const p of L) by[p[5] || "m"].push(p[4] === 0 ? [p[0], p[1], p[2], p[3]] : p); const far = t.sky, ink = sl.ink === 0 ? null : far ? M.inkSky : M.ink;
    if (by.m.length) mesh(by.m, far ? M.sky : M.paint, ink, g, !far && !t.flat && !t.air); if (by.l.length) mesh(by.l, far ? M.litSky : M.lit, ink, g, false); if (by.g.length) mesh(by.g, M.glass, null, g, false).renderOrder = 3;
    if (by.r.length) { const w = new THREE.Group(), sp = L.spin; w.position.set(...sp.at); mesh(by.r, L.lit ? M.lit : M.paint, ink, w, !L.lit); g.add(w); g.rotor = [w, sp]; } for (const x of L.tx || []) label(x, g);
    g.position.set(...o.at); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); g.scale.set(o.s * (L.flip === -1 ? -1 : 1), o.s, o.s); g.x0 = o.at[0]; g.y0 = o.at[1]; g.r0 = o.ry || 0; g.s0 = o.s; g.an = L.an; stage.add(g); return g;
  }
  // ---------------------------------------------------------------- the players themselves live in the pictures too: what they do, wear, hold and how they feel can differ
  const Acts = S.Acts, WAYS = {
    idle: Acts.idle, wave: Acts.wave, point: Acts.point, think: Acts.think, sit: Acts.sit,
    up: (b, t) => { b.reset(); const w = Math.sin(t * 3) * .03; b.q[1] = .43; b.q[6] = -.1; b.q[8] = w * 2; b.set("aL", .36 + w, 1.14, .04).set("aR", -.36 + w, 1.14, .04); },
    side: (b, t) => { b.reset(); const w = Math.sin(t * 2.6) * .04; b.q[1] = .42; b.q[5] = w; b.set("aL", .5, .78 + w, .02).set("aR", -.5, .78 - w, .02); },
    bow: (b, t) => { b.reset(); b.q[1] = .38; b.q[3] = .34; b.q[6] = .3; b.set("aL", .2, .3, .22).set("aR", -.2, .3, .22); b.q[8] = Math.sin(t * 1.4) * .04; },
    sitUp: (b, t) => { Acts.sit(b, t); b.set("aL", .36, 1.02, .05).set("aR", -.36, 1.02, .05); }, sitWave: (b, t) => { Acts.sit(b, t); b.set("aR", -.36 + Math.sin(t * 8) * .08, .96, .1); },
  }, SITS = ["sit", "sitUp", "sitWave"], STANDS = ["idle", "wave", "point", "think", "up", "side"], MOODS = ["happy", "joy", "wow", "sad", "angry"], ACTOF = a => SITS.includes(a) ? SITS : STANDS;
  const HOLD = { balloon: c => [[G.tube([[0, 0, 0], [.04, .4, 0], [0, .86, 0]], .014, 10, 5), 0x5a3a22], [G.ball(.27, 16), c, [0, 1.14, 0], 0, [1, 1.16, 1]], [G.cone(.05, .07, 8), c, [0, .84, 0]]], flag: c => [[G.cyl(.022, .022, 1, 8), 0xcf9150, [0, .3, 0]], [G.box(.5, .32, .03, .01), c, [.26, .64, 0]], [G.ball(.04, 8), 0xf4b52e, [0, .82, 0]]], net: c => [[G.cyl(.022, .022, 1, 8), 0x8a4b26, [0, .25, 0]], [G.torus(.2, .028, 20), c, [0, .92, 0]], [G.cone(.19, .3, 14), 0xfff4e4, [0, .92, -.14], [-Math.PI / 2, 0, 0]]], brolly: c => [[G.cyl(.02, .02, .9, 8), 0x8a4b26, [0, .3, 0]], [G.lathe([[0, .3], [.3, .24], [.5, .08], [.58, -.02], [.5, .03], [.28, .14], [0, .2]], 16), c, [0, .72, 0]]] }, TOY = { cone: .9, lolly: .8, mug: .8, gift: .5, teddy: .42, football: .6 };
  function person(sl, P, o) {
    const g = new THREE.Group(), f = S.figure({ look: P.w.look, color: P.w.color, dye: P.dye || "", tall: P.tall || 0, to: g }), ph = sl.at[0] * 3.1 + sl.at[2] * 1.7; S.crew.delete(f); f.rate = 0; f.base(P.mood); f.mesh.material = M.skin; f.line.material = M.skinInk; f.mesh.frustumCulled = f.line.frustumCulled = false;
    const way = WAYS[P.act] || Acts.idle; f.act = (b, t, dt) => { way(b, t, dt); if (P.hold) b.set("aR", -.34, .62, .3); };
    if (P.hold) { const h = new THREE.Group(), k = P.hold; f.handQ.R = new THREE.Quaternion(); if (HOLD[k]) mesh(HOLD[k](P.hc), M.paint, M.ink, h); else { const t = T[k], p = { c: P.hc }; for (const key in t.p) if (p[key] === undefined) p[key] = t.p[key][0]; const by = {}; for (const q of t.m(p)) (by[q[5] === "g" ? "g" : "m"] = by[q[5] === "g" ? "g" : "m"] || []).push(q[4] === 0 ? q.slice(0, 4) : q); if (by.m) mesh(by.m, M.paint, M.ink, h); if (by.g) mesh(by.g, M.glass, null, h, false); h.scale.setScalar(TOY[k] || .7); } f.hold(h, "R", [0, 0, .03]); }
    if (P.w.dome) { const h = new THREE.Group(), top = Math.max(.02, f.crownY - .36); mesh([[G.ball(.5, 20), 0xd8f6ff, [0, .05 + top * .5, 0], 0, [1, 1 + top * .8, 1]]], M.glass, null, h, false); mesh([[G.torus(.33, .05, 22), 0xffc83d, [0, -.36, 0], [Math.PI / 2, 0, 0]]], M.paint, M.ink, h); f.hold(h, "ead", [0, .3, 0]); }
    g.position.set(...o.at); g.rotation.set(0, o.ry || 0, 0); g.scale.setScalar(o.s); g.x0 = o.at[0]; g.y0 = o.at[1]; g.r0 = o.ry || 0; g.s0 = o.s; g.an = (n, q) => { f.t = ph + q; f.update(0); }; stage.add(g); junk.push({ dispose() { f.remove(); } }); return g;
  }
  // the same things as furniture for the room around the pictures (the stage's own light and paint)
  const LIT2 = new THREE.MeshBasicMaterial({ vertexColors: true });
  function prop(k, P = {}, o = {}) { const t = T[k], p = Object.assign({}, P); for (const key in t.p) if (p[key] === undefined) p[key] = t.p[key][0]; const by = { m: [], l: [], g: [], r: [] }, g = new THREE.Group(); for (const q of t.m(p)) by[q[5] || "m"].push(q[4] === 0 ? q.slice(0, 4) : q); if (by.m.length) S.solid(by.m, { to: g }); if (by.l.length) S.solid(by.l, { to: g, mat: LIT2, cast: false, recv: false }); if (by.g.length) S.solid(by.g, { to: g, mat: S.toon(0xffffff, { vc: true, opacity: .36 }), ink: 0, cast: false }); g.position.set(...(o.at || [0, 0, 0])); g.rotation.y = o.ry || 0; g.scale.setScalar(o.s || 1); (o.to || S.scene).add(g); return g; }
  function move(q) {                                          // everything that lives in the picture: flags, boats, fish, wheels, fire
    clockT = q; for (const n of stage.children) { if (n.an) n.an(n, q); if (n.rotor) { const [w, s] = n.rotor; if (s.fl) { w.scale.set(1 + Math.sin(q * 9.1) * .07, 1 + Math.sin(q * 11.3) * .12 + Math.sin(q * 17.7) * .06, 1); w.rotation.y = Math.sin(q * 5) * .12; } else w.rotation[s.ax || "z"] = q * s.v * (n.scale.x < 0 ? -1 : 1); } }
  }

  // ---------------------------------------------------------------- the empty world: light, sky, floor, walls
  function weather(w) {
    const L = (c, v) => c.value.set(v); L(U.top, w.top || 0x2f8fe6); L(U.mid, w.mid || 0x8fd3ff); L(U.low, w.low || 0xfff0c8); L(U.sunC, w.sunC || 0xfff6d8); U.stars.value = w.stars || 0; U.size.value = w.size || .0001; U.dir.value.set(...(w.dir || [.3, .5, -.8])).normalize();
    sun.color.set(w.light || 0xffffff); sun.intensity = w.power === undefined ? 2.3 : w.power; hemi.color.set(w.amb || 0xffffff); hemi.groundColor.set(w.ground || 0xb08a70); hemi.intensity = w.ambP === undefined ? 1.55 : w.ambP; world.fog = w.fog ? new THREE.Fog(...w.fog) : new THREE.Fog(0xffffff, 300, 900);
    const d = v3(...(w.sun || [.45, .85, .55])).normalize(), [fx, fy, fz, r] = w.lit || [0, 1, 0, 7]; sun.target.position.set(fx, fy, fz); sun.position.copy(sun.target.position).addScaledVector(d, 40); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 90; c.updateProjectionMatrix();
  }
  function look([p, a, fov]) { cam.position.set(...p); cam.up.set(0, 1, 0); cam.fov = fov; cam.aspect = ASPECT; cam.updateProjectionMatrix(); cam.lookAt(...a); }
  const back = (parts, o = {}) => { const m = mesh(parts, o.lit ? M.lit : M.paint, o.ink === 0 ? null : M.ink, stage, !!o.cast); m.fix = 1; return m; };
  const plate = (w, h, at, rot, draw, rep, size = 256) => { const t = S.tex(size, size, draw, rep || true), g = new THREE.PlaneGeometry(w, h), m0 = own(S.toon(0xffffff, { map: t, rim: 0 })), m = new THREE.Mesh(g, m0); m.position.set(...at); m.rotation.set(...rot); m.receiveShadow = true; stage.add(m); junk.push(t, g, m0); return m; };
  // a few big snowflakes that sink slowly
  const flakes = () => { const R = dice(7), l = Array.from({ length: 46 }, () => [R.num(-4.5, 4.5), R.num(0, 7), R.num(-6, 3), R.num(.018, .042), R.num(0, 6)]), m = S.many([[G.ball(1, 8), 0xffffff]], l.map(f => [f[0], f[1], f[2], 0, f[3]]), { to: stage, ink: 0, cast: false, mat: M.lit }); m.an = (n, q) => { l.forEach((f, i) => n.put(i, [f[0] + Math.sin(q * .7 + f[4]) * .18, 7 - (((q * .35 + f[1]) % 7) + 7) % 7, f[2], 0, f[3]])); n.instanceMatrix.needsUpdate = true; }; m.fix = 1; };
  let sea = null; const water = o => { if (!sea) { sea = S.water({ size: 160, seg: 70, at: [0, 0, 0] }); world.add(sea); } sea.visible = true; sea.position.set(0, o.y || 0, o.z); const u = sea.U; u.uDeep.value.set(o.deep || 0x1a86cf); u.uSh.value.set(o.shallow || 0x44c5e0); u.uNear.value = o.near || 14; u.uFar.value = o.far || 60; u.uK.value = o.scale || .7; return sea; };
  let cast = [], free = []; const DYES = [0xe8413c, 0xffc83d, 0x52b648, 0x2b7fe0, 0x9254de, 0xff70b0, 0x22b5a5, 0xff7a2d, 0xfff8ea].map(c => "#" + c.toString(16).padStart(6, "0"));
  const someone = (R, x, y, z, o = {}) => { const w = cast.shift(); if (!w) return null; const sit = o.sit, sl = { k: "who", p: { w: o.dome ? Object.assign({}, w, { dome: 1 }) : w, act: R.of(sit ? SITS : STANDS), mood: R.of(["happy", "happy", "joy", "wow"]), dye: "", tall: 0, hold: !sit && !o.bare && R.yes(.4) ? R.of(Object.keys(HOLD).concat(Object.keys(TOY))) : "", hc: R.of(X.V) }, at: [x, y, z], ry: o.ry || 0, rz: 0, rx: 0, s: o.s || .84, mv: o.mv === undefined ? .4 : o.mv, no: (o.no || "") + (sit ? " tall" : ""), g: "who" }; slots.push(sl); return sl; };
  const kitOf = R => ({ R, T, X, S, C: X.C, who: (...a) => someone(R, ...a), crowd: l => R.mix(l).forEach(a => someone(R, ...a) || free.push(a)), weather, look, back, plate, water, flakes, put(k, x, y, z, o = {}) { if (!T[k]) throw new Error("no thing " + k); const p = Object.assign({}, o.p); for (const key in T[k].p) if (p[key] === undefined) p[key] = R.of(T[k].p[key]); const sl = { k, p, at: [x, y, z], ry: o.ry || 0, rz: o.rz || 0, rx: o.rx || 0, s: o.s || 1, mv: o.mv, keep: o.keep, no: o.no || "", ink: o.ink, g: o.g, up: o.up }; slots.push(sl); return sl; } });
  const scenes = makeScenes();

  function wipe() { for (const j of junk) j.dispose(); junk = []; stage.removeFromParent(); stage = new THREE.Group(); world.add(stage); slots = []; if (sea) sea.visible = false; }

  // ---------------------------------------------------------------- drawing
  const TW = q.width || 1040, TH = Math.round(TW / ASPECT), rt = () => { const r = new THREE.WebGLRenderTarget(TW, TH, { samples: 4 }); r.texture.colorSpace = THREE.SRGBColorSpace; r.texture.generateMipmaps = false; return r; }, A = rt(), B = rt();
  const sw = 264, sh = Math.round(sw / ASPECT), small = new THREE.WebGLRenderTarget(sw, sh); small.texture.colorSpace = THREE.SRGBColorSpace;
  const paint = to => { const r = S.renderer; if (sea) sea.U.uT.value = sea.hold ? 3 : shown; r.setRenderTarget(to); r.render(world, cam); r.setRenderTarget(null); }, shot = () => { paint(small); const d = new Uint8Array(sw * sh * 4); S.renderer.readRenderTargetPixels(small, 0, 0, sw, sh, d); return d; };
  // what changed between two shots: how many pixels, how strongly, where. The picture's y runs down.
  function compare(a, b) {
    const on = new Uint8Array(sw * sh); let n = 0, sum = 0, x0 = sw, x1 = 0, y0 = sh, y1 = 0, cx = 0, cy = 0;
    for (let i = 0, p = 0; i < sw * sh; i++, p += 4) { const d = Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]); if (d < 66) continue; const x = i % sw, y = sh - 1 - Math.floor(i / sw); on[y * sw + x] = 1; n++; sum += Math.min(d, 380); cx += x; cy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!n) return null; const pts = [], step = Math.max(1, Math.floor(n / 420)); let k = 0; for (let i = 0; i < on.length; i++) if (on[i] && k++ % step === 0) pts.push((i % sw + .5) / sw, (Math.floor(i / sw) + .5) / sh);
    const hx = new Uint32Array(sw), hy = new Uint32Array(sh); for (let i = 0; i < on.length; i++) if (on[i]) { hx[i % sw]++; hy[Math.floor(i / sw)]++; } const cut = (h, k) => { let s = 0, i = 0; while (i < h.length && s + h[i] < n * k) s += h[i++]; return i; };
    return { area: n / (sw * sh), power: sum / n / 380, all: [x0 / sw, y0 / sh, (x1 + 1) / sw, (y1 + 1) / sh], box: [cut(hx, .03) / sw, cut(hy, .03) / sh, (cut(hx, .97) + 1) / sw, (cut(hy, .97) + 1) / sh], c: [cx / n / sw, cy / n / sh], pts, on };
  }

  // ---------------------------------------------------------------- differences
  const NAMES = { color: "لون", count: "عدد", gone: "شي ناقص", size: "حجم", turn: "اتجاه", move: "مكان", shape: "شكل", light: "نور", text: "كتابة", clock: "الوقت", swap: "تبديل", tilt: "ميلان" };
  function ideas(sl, R) {                                      // every way this thing could differ
    const t = T[sl.k], out = [], add = (kind, p, o) => { if (!sl.no.includes(kind)) out.push({ kind, sl, p: p || sl.p, o: o || sl }); }; if (sl.keep) return out;
    if (sl.k === "who") {
      const p = sl.p, w = q => Object.assign({}, p, q), other = (l, v) => R.of(l.filter(x => x !== v)), held = Object.keys(HOLD).concat(Object.keys(TOY)); add("act", w({ act: other(ACTOF(p.act), p.act) })); add("dress", w({ dye: R.of(DYES) })); if (!SITS.includes(p.act)) add("hold", w(p.hold && R.yes(.4) ? { hold: "" } : { hold: other(held, p.hold), hc: R.of(X.V) })); add("mood", w({ mood: p.mood === "sad" || p.mood === "angry" ? "joy" : R.of(["sad", "angry", "wow"].filter(m => m !== p.mood)) })); if (R.yes(.4)) add("tall", w({ tall: 170 })); add("gone", null, { gone: 1 });
      if (sl.mv) add("move", null, Object.assign({}, sl, { at: [sl.at[0] + sl.mv * (R.yes(.5) ? 1 : -1), sl.at[1], sl.at[2]] })); add("turn", null, Object.assign({}, sl, { ry: sl.ry + (R.yes(.5) ? 1.5 : -1.5) })); return out;
    }
    for (const key in t.p) {
      const all = t.p[key], v = sl.p[key], i = all.indexOf(v), rest = all.filter(x => x !== v); if (!rest.length) continue; let to = R.of(rest);
      const kind = /^(c|c2|fc)$/.test(key) ? "color" : key === "n" ? "count" : key === "on" ? "light" : key === "s" ? "text" : key === "h" || key === "m" ? (sl.k === "clock" || sl.k === "alarm" ? "clock" : "shape") : key === "k" && all.includes(-1) ? "turn" : "shape";
      if (kind === "count" && i >= 0) to = R.of([all[i - 1], all[i + 1]].filter(x => x !== undefined)); if (kind === "color") { const lum = c => { const q = C(c); return [q.r, q.g, q.b]; }, a = lum(v), far = rest.filter(x => { const b = lum(x); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > .34; }); if (far.length) to = R.of(far); }
      add(kind, Object.assign({}, sl.p, { [key]: to }));
    }
    if (!t.big && !t.flat) {
      add("gone", null, { gone: 1 }); if (!t.hang) add("size", null, Object.assign({}, sl, { s: sl.s * (R.yes(.55) ? 1.38 : .68) }));
      if (sl.mv !== 0) { const d = (sl.mv || .42) * (R.yes(.5) ? 1 : -1); add("move", null, Object.assign({}, sl, { at: [sl.at[0] + d, sl.at[1] + (sl.up || 0) * (R.yes(.5) ? 1 : -1), sl.at[2]] })); }
      if (!t.sym && !t.fish) add("turn", null, Object.assign({}, sl, { ry: sl.ry + (R.yes(.5) ? 1.25 : -1.25) })); if (t.wall && !/sign|chalk/.test(sl.k)) add("tilt", null, Object.assign({}, sl, { rz: sl.rz + (R.yes(.5) ? .3 : -.3) }));
    }
    return out;
  }
  // nobody may be cut off by the edge of the picture
  const inside = sl => { cam.updateMatrixWorld(); const w = .5 * sl.s + (sl.mv || 0) * .5, x = k => v3(sl.at[0] + k * w, sl.at[1] + .6, sl.at[2]).project(cam).x; for (let i = 0; i < 20; i++) if (x(1) > .97) sl.at[0] -= .07; else if (x(-1) < -.97) sl.at[0] += .07; else break; };
  const frame = () => new Promise(r => { const off = S.on(() => { off(); r(); }); });

  // a finished picture: {name, diffs: [{kind, area, box, c, pts, pow}], …}. o: seed, scene, want (how many), level 0…1 (0: big and clear, 1: small and hidden), busy() → give up
  async function make(o) {
    const R = dice(o.seed), def = scenes[o.scene]; pic = null; wipe(); cast = R.mix(o.cast || []); free = []; const people = cast.length; let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 11) { await frame(); t0 = performance.now(); } return !(o.stop && o.stop()); };
    def.make(kitOf(R)); if (cast.length) { const dome = slots.some(q => q.k === "who" && q.p.w.dome) ? 1 : 0; for (const a of R.mix([[-2.3, 0, 2.3], [2.3, 0, 2.3], [-.85, 0, 2.45], [.85, 0, 2.45]])) someone(R, ...a, { dome, mv: .25 }); } for (const sl of slots) if (sl.k === "who") inside(sl); if (sea) { sea.U.uT.value = 3; sea.hold = 1; } for (const sl of slots) { sl.a = node(sl); if (!await rest()) return null; } move(clockT = 1.3); world.updateMatrixWorld(true); const base = shot(); if (!await rest()) return null;
    // look for differences, one thing after the other; each is drawn and measured
    const lots = R.mix(slots).map(sl => R.mix(ideas(sl, R))).filter(l => l.length), good = [], seen = {}; const swaps = {}; for (const sl of slots) if (sl.g) (swaps[sl.g] = swaps[sl.g] || []).push(sl);
    for (const g in swaps) if (swaps[g].length > 1 && R.yes(.5)) { const [a, b] = R.mix(swaps[g]); if (a.k !== b.k || JSON.stringify(a.p) !== JSON.stringify(b.p)) lots.splice(R.int(0, 5), 0, [{ kind: "swap", sl: a, two: b }]); }
    if (o.thief && free.length) { const a = R.of(free), sl = { k: "raccoon", p: { c: 0xa3acb8, k: 0 }, at: [a[0], a[1], a[2]], ry: (a[3] && a[3].ry) || R.num(-.3, .3), rx: 0, rz: 0, s: .58, mv: 0, no: "", g: "" }; inside(sl); lots.unshift([{ kind: "thief", sl, p: sl.p, o: sl, add: 1 }]); }
    const isMan = l => l[0].sl.k === "who", men = people ? Math.max(1, Math.round(o.want * (o.folk || .34))) : 0; if (people) { const a = lots.filter(isMan), b = lots.filter(l => !isMan(l)); lots.length = 0; lots.push(...a.slice(0, men + 1), ...b, ...a.slice(men + 1)); }
    const lo = S.lerp(.0042, .0014, o.level), hi = S.lerp(.09, .035, o.level), need = o.want + (o.spare === undefined ? 5 : o.spare), near = (a, b) => { const gx = Math.max(a.box[0] - b.box[2], b.box[0] - a.box[2], 0), gy = Math.max(a.box[1] - b.box[3], b.box[1] - a.box[3], 0) / ASPECT; return Math.hypot(gx, gy) < .03 || Math.hypot(a.c[0] - b.c[0], (a.c[1] - b.c[1]) / ASPECT) < .1; };
    for (const l of lots) {
      if (good.length >= need) break; let done = 0;
      for (const d of l) {
        if (done >= 1) break; if ((seen[d.kind] || 0) >= Math.ceil(o.want / 3) + 1) continue; if (good.some(x => x.sl === d.sl || x.two === d.sl || x.sl === d.two)) break;
        const old = d.add ? [] : d.two ? [d.sl.a, d.two.a] : [d.sl.a], neu = d.two && d.sl.k === "who" ? [node(d.sl, Object.assign({}, d.sl.p, { w: d.two.p.w })), node(d.two, Object.assign({}, d.two.p, { w: d.sl.p.w }))] : d.two ? [node(d.sl, d.sl.p, Object.assign({}, d.sl, { at: d.two.at, s: d.sl.s })), node(d.two, d.two.p, Object.assign({}, d.two, { at: d.sl.at, s: d.two.s }))] : d.o.gone ? [] : [node(d.sl, d.p, d.o)];
        for (const n of old) n.visible = false; move(clockT); world.updateMatrixWorld(true); const m = compare(base, shot()); for (const n of old) n.visible = true; for (const n of neu) n.visible = false; d.old = old; d.neu = neu;
        const ok = m && m.area >= (d.add ? .0016 : lo) && m.area <= hi * (d.kind === "swap" ? 1.6 : 1) && m.power > .2 && m.box[0] > .004 && m.box[2] < .996 && !good.some(x => near(x, m)); if (!await rest()) return null;
        if (!ok) { for (const n of neu) n.removeFromParent(); continue; } Object.assign(d, m); d.pow = m.area ** .5 * (m.power + .15); good.push(d); seen[d.kind] = (seen[d.kind] || 0) + 1; done = 1;
      }
    }
    // a mixed choice: as different from each other as possible, easier ones first when it should be easy
    const left = good.slice().sort((a, b) => o.level < .34 ? b.pow - a.pow : o.level > .66 ? a.pow - b.pow : R() - .5), got = left.filter(d => d.kind === "thief"), cnt = {}; for (const d of got) left.splice(left.indexOf(d), 1); if (men) { const l = R.mix(left.filter(d => d.sl.k === "who")); for (let i = 0; i < men && l.length; i++) { l.sort((a, b) => (cnt[a.kind] || 0) - (cnt[b.kind] || 0)); const d = l.shift(); got.push(d); left.splice(left.indexOf(d), 1); cnt[d.kind] = (cnt[d.kind] || 0) + 1; } } while (got.length < o.want && left.length) { left.sort((a, b) => (cnt[a.kind] || 0) - (cnt[b.kind] || 0)); const d = left.shift(); got.push(d); cnt[d.kind] = (cnt[d.kind] || 0) + 1; }
    for (const d of left) for (const n of d.neu) n.removeFromParent();
    const ord = got.slice().sort((a, b) => b.pow - a.pow); ord.forEach((d, i) => { d.say = tell(d); d.hard = i < ord.length / 3 ? 1 : i < ord.length * 2 / 3 ? 2 : 3; if (R.yes(.5)) [d.old, d.neu] = [d.neu, d.old]; });      // which of the two pictures has the changed one is up to chance
    if (sea) sea.hold = 0; pic = { name: def.name, scene: o.scene, seed: o.seed, diffs: got, tried: good.length }; both(); return pic;
  }
  // one of the two pictures as a JPEG (data address): width w, quality q. What was asked for is drawn now
  function jpeg(b, w = 900, q = .74) {
    const h = Math.round(w / cam.aspect), t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); t.texture.colorSpace = THREE.SRGBColorSpace; side(b); paint(t); const d = new Uint8Array(w * h * 4); S.renderer.readRenderTargetPixels(t, 0, 0, w, h, d); t.dispose(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); return c.toDataURL("image/jpeg", q);
  }
  let pic = null, turn = 0; const side = b => { if (pic) for (const d of pic.diffs) { const c = typeof b === "function" ? b(d) : b; for (const n of d.old) n.visible = !c; for (const n of d.neu) n.visible = !!c; } };      // b: 0 or 1, or a function that says for every difference whether it is there
  // a still of its own, w wide: give it back with dispose()
  const still = (b, w = 620) => { const t = new THREE.WebGLRenderTarget(w, Math.round(w / ASPECT), { samples: 4 }); t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.generateMipmaps = false; side(b); paint(t); return t; };
  function both() { side(0); paint(A); side(1); paint(B); }
  function tick(dt) { if (!pic) return; clockT += dt; turn ^= 1; if (!turn) move(shown = clockT); else move(shown); side(turn); paint(turn ? B : A); }
  return { make, tick, both, jpeg, still, prop, A, B, scenes, T, world, cam, NAMES, get pic() { return pic; }, get slots() { return slots; }, look, S, paint, side, wipe };
}
