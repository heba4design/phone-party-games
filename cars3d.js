// The 3D side of the car race (cars.html): tracks, scenery, cars, dust. Distances are metres.
// Headings: forward is (sin h, cos h) in x/z, and "off" is the distance to the right of the middle of the road.
export const HALF = 7.5, WALL = HALF + 6.5;              // half the road's width, and where the fence stands

// Road shapes: points the road passes through, in tens of metres. Every game can also draw a new one ("random").
export const TRACKS = {
  desert: { name: "صحراء الغروب", hill: 5, pts: [[0, 0], [14, -2], [26, 2], [30, 12], [22, 18], [12, 15], [6, 20], [10, 29], [2, 34], [-8, 28], [-7, 15], [-10, 5]] },
  city: { name: "مدينة الليل", hill: 2.5, pts: [[0, 0], [16, 0], [25, 3], [26, 13], [18, 17], [18, 26], [9, 30], [-2, 28], [-6, 20], [-15, 16], [-16, 6], [-9, 0]] },
  snow: { name: "جبل الثلج", hill: 8, pts: [[0, 0], [12, 3], [21, -4], [31, 0], [33, 11], [24, 17], [13, 14], [4, 18], [-2, 27], [-12, 24], [-14, 12], [-9, 3]] },
  island: { name: "جزيرة النخيل", hill: 4, pts: [[0, 0], [11, -5], [23, -2], [29, 7], [21, 13], [25, 22], [16, 30], [5, 27], [1, 18], [-9, 17], [-15, 8], [-8, 1]] },
};
const THEMES = {
  desert: { top: 0x4a1f6b, hor: 0xff9a4d, sun: 0xffe0a0, sunY: .16, light: 0xffc48a, amb: 0xc98a8a, gnd: 0x9a5a38, power: 2.2, ambP: 1.7, fog: [0xf2945a, 150, 620], soil: [0xe0a05c, 0xc9803f, 0xf0bd7c], road: "#4a3f46", wall: ["#ee4a12", "#fff4e4"] },
  city: { top: 0x070320, hor: 0x5a2a8c, sun: 0xfff2c9, sunY: .5, light: 0x9fb4ff, amb: 0x7a6cc0, gnd: 0x352a55, power: 1.5, ambP: 2.2, fog: [0x2b1650, 120, 560], soil: [0x2a2745, 0x221f3a, 0x343056], road: "#2c2b3d", wall: ["#ff4fa3", "#2b1a55"] },
  snow: { top: 0x3f8fd6, hor: 0xd9f1ff, sun: 0xffffff, sunY: .4, light: 0xffffff, amb: 0xbfdcf5, gnd: 0x8fa9c9, power: 2.1, ambP: 1.9, fog: [0xd3ebfa, 130, 600], soil: [0xf3f9ff, 0xdcebf8, 0xffffff], road: "#5a6675", wall: ["#1f7fd6", "#ffffff"] },
  island: { top: 0x1d7fe0, hor: 0xa9ecff, sun: 0xffffe0, sunY: .55, light: 0xfff3d0, amb: 0xbfe6ee, gnd: 0x8a9a5a, power: 2.4, ambP: 1.7, fog: [0xa6e4f5, 180, 760], soil: [0x6fc04a, 0x58a83a, 0xf2dc9a], road: "#50545f", wall: ["#ffc23d", "#1f9cf0"] },
};

export function createRace(THREE, canvas) {
  const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.autoClear = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(64, 1, .2, 2200);
  const sunL = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6); const fill = new THREE.DirectionalLight(0xffffff, .9); scene.add(sunL, hemi, fill, fill.target);      // fill: shines from the camera, so the back of the car is never black
  let W = 1, H = 1, world = null, T = null, theme = THEMES.desert;

  // ---------------------------------------------------------------- building blocks
  // many simple solids in one mesh, each with its own colour: [geometry, colour, position, rotation, scale]
  function merged(list) {
    const P = [], N = [], C = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (const [geo, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of list) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m.compose(new V3(...p), q.setFromEuler(e.set(...r)), new V3(...s))); g.computeVertexNormals();
      const a = g.attributes; c.set(col); for (let i = 0; i < a.position.count; i++) { P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); C.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g;
  }
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
  const soft = new THREE.MeshLambertMaterial({ vertexColors: true });
  function tex(w, h, draw, repeat) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function instances(geo, mat, list) {                   // list: [x, y, z, turn, size]
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    list.forEach(([x, y, z, a = 0, s = 1], i) => im.setMatrixAt(i, m.compose(new V3(x, y, z), q.setFromAxisAngle(up, a), new V3(s, s, s)))); im.count = list.length; im.frustumCulled = false; world.add(im); return im;
  }

  // ---------------------------------------------------------------- the road
  function randomPoints() {
    const n = 11, o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = rnd(11, 22); o.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); } return o;
  }
  function layout(pts, hill) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0] * 10, 0, p[1] * 10)), true, "centripetal");
    const n = Math.round(curve.getLength() / 3); let P = curve.getSpacedPoints(n).slice(0, n);
    const at = i => P[(i + P.length) % P.length];
    const bend = i => { const a = at(i - 3), b = at(i), c = at(i + 3), h1 = Math.atan2(b.x - a.x, b.z - a.z), h2 = Math.atan2(c.x - b.x, c.z - b.z); let d = h2 - h1; d = Math.atan2(Math.sin(d), Math.cos(d)); return d / 9; };
    for (let k = 0; k < 400; k++) {                      // round off corners that are too tight to drive
      let worst = 0; for (let i = 0; i < P.length; i++) worst = Math.max(worst, Math.abs(bend(i))); if (worst < 1 / 30) break;
      P = P.map((p, i) => Math.abs(bend(i)) > 1 / 45 ? p.clone().lerp(at(i - 1).clone().add(at(i + 1)).multiplyScalar(.5), .5).lerp(at(i - 6).clone().add(at(i + 6)).multiplyScalar(.5), .06) : p);
    }
    const c2 = new THREE.CatmullRomCurve3(P, true), L = c2.getLength(), N = Math.round(L / 2); P = c2.getSpacedPoints(N).slice(0, N);
    const f = [rnd(0, TAU), rnd(0, TAU)], S = [], step = L / N;
    for (let i = 0; i < N; i++) { const u = i / N; P[i].y = hill * (Math.sin(TAU * 2 * u + f[0]) * .7 + Math.sin(TAU * 3 * u + f[1]) * .5); }
    for (let i = 0; i < N; i++) { const a = P[(i + N - 1) % N], b = P[(i + 1) % N], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; S.push({ x: P[i].x, y: P[i].y, z: P[i].z, tx: dx / l, tz: dz / l, h: Math.atan2(dx, dz), slope: (b.y - a.y) / l, k: 0 }); }
    for (let i = 0; i < N; i++) { let d = S[(i + 4) % N].h - S[(i + N - 4) % N].h; d = Math.atan2(Math.sin(d), Math.cos(d)); S[i].k = d / (8 * step); }     // + turns left
    // two stretches of road must not run into each other
    let gap = 1e9; for (let i = 0; i < N; i += 3) for (let j = i + 36; j < N; j += 3) { if (N - j + i < 36) continue; gap = Math.min(gap, Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z)); }
    return { S, N, L, step, gap, tight: Math.max(...S.map(s => Math.abs(s.k))) };
  }
  function sample(s, o = {}) {
    const f = ((s / T.step) % T.N + T.N) % T.N, i = Math.floor(f), k = f - i, a = T.S[i], b = T.S[(i + 1) % T.N];
    o.x = lerp(a.x, b.x, k); o.y = lerp(a.y, b.y, k); o.z = lerp(a.z, b.z, k); o.tx = lerp(a.tx, b.tx, k); o.tz = lerp(a.tz, b.tz, k); o.h = Math.atan2(o.tx, o.tz); o.slope = lerp(a.slope, b.slope, k); o.k = lerp(a.k, b.k, k); return o;
  }
  // where a point is along the road; near: where it was a moment ago (undefined = look everywhere)
  function locate(x, z, near, o = {}) {
    let best = 1e9, bi = 0; const from = near === undefined ? 0 : Math.round(near / T.step) - 14, to = near === undefined ? T.N : from + 29;
    for (let i = from; i < to; i++) { const a = T.S[((i % T.N) + T.N) % T.N], d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < best) { best = d; bi = ((i % T.N) + T.N) % T.N; } }
    const a = T.S[bi]; o.s = bi * T.step + (x - a.x) * a.tx + (z - a.z) * a.tz; sample(o.s, o); o.off = (x - o.x) * -o.tz + (z - o.z) * o.tx; return o;
  }
  const place = (s, off, o = {}) => { sample(s, o); o.x -= o.tz * off; o.z += o.tx * off; return o; };

  // ---------------------------------------------------------------- the world around it
  function ribbon(cols, mat, from = 0, to = T.N, vScale = 12) {       // cols: [off, height, u] across the road
    const P = [], U = [], I = [], n = cols.length;
    for (let i = from; i <= to; i++) { const a = T.S[i % T.N]; for (const [off, y, u] of cols) { P.push(a.x - a.tz * off, a.y + y, a.z + a.tx * off); U.push(u, i * T.step / vScale); } }
    for (let i = 0; i < to - from; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; world.add(m); return m;
  }
  const PROPS = {
    cactus: () => merged([[cyl(.5, .6, 5), 0x3f8f4a, [0, 2.5, 0]], [ball(.5), 0x3f8f4a, [0, 5, 0]], [cyl(.3, .3, 1.5), 0x3f8f4a, [1, 2.6, 0], [0, 0, 1.57]], [cyl(.3, .3, 1.9), 0x4fa35a, [1.7, 3.4, 0]], [cyl(.3, .3, 1.3), 0x3f8f4a, [-.9, 3.3, 0], [0, 0, 1.57]], [cyl(.3, .3, 1.5), 0x4fa35a, [-1.5, 4, 0]]]),
    rock: () => merged([[ball(1.5, 0), 0xa8623a, [0, .7, 0], [.4, .2, 0], [1.3, .9, 1]], [ball(.9, 0), 0xc47a48, [1.5, .4, .6], [1, 0, .5]]]),
    mesa: () => merged([[cyl(16, 24, 24, 9), 0xb5592f, [0, 10, 0]], [cyl(14, 16, 8, 9), 0xd47a42, [0, 26, 0]], [cyl(13, 14, 5, 9), 0xa04a26, [0, 32, 0]]]),
    palm: () => merged([...[0, 1, 2, 3, 4].map(i => [cyl(.28 - i * .02, .34 - i * .02, 1.7, 7), i % 2 ? 0x9a6a3a : 0xb07c46, [i * i * .09, .8 + i * 1.6, 0], [0, 0, -i * .09]]), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * TAU; return [cone(.75, 4.2, 4), i % 2 ? 0x2f9a45 : 0x45b554, [1.5 + Math.cos(a) * 1.8, 7.9, Math.sin(a) * 1.8], [Math.sin(a) * 1.85, 0, -Math.cos(a) * 1.85], [1, 1, .4]]; }), [ball(.34), 0x6b3d1a, [1.8, 7.5, .3]], [ball(.34), 0x6b3d1a, [1.2, 7.4, -.3]]]),
    pine: () => merged([[cyl(.4, .5, 1.8), 0x6b4a30, [0, .9, 0]], ...[0, 1, 2].flatMap(i => [[cone(2.5 - i * .6, 3), 0x1f6b54, [0, 3 + i * 1.7, 0]], [cone(1.75 - i * .42, 1.7), 0xf4faff, [0, 3.85 + i * 1.7, 0]]])]),
    snowman: () => merged([[ball(1.2), 0xffffff, [0, 1, 0]], [ball(.85), 0xffffff, [0, 2.6, 0]], [ball(.6), 0xffffff, [0, 3.8, 0]], [cone(.12, .8), 0xff7a1a, [0, 3.8, .85], [1.57, 0, 0]], [cyl(.5, .5, .7), 0x2b1206, [0, 4.6, 0]], [cyl(.8, .8, .1), 0x2b1206, [0, 4.25, 0]], [cyl(.75, .75, .28), 0xee4a12, [0, 3.2, 0]], [ball(.09, 0), 0x111111, [.22, 3.95, .55]], [ball(.09, 0), 0x111111, [-.22, 3.95, .55]]]),
    peak: () => merged([[cone(46, 70, 6), 0x7f9cc0, [0, 28, 0]], [cone(22, 33.5, 6), 0xffffff, [0, 46.8, 0]]]),
    lamp: () => merged([[cyl(.12, .18, 8), 0x8a84b0, [0, 4, 0]], [box(2.6, .16, .3), 0x8a84b0, [1.2, 8, 0]], [box(1, .22, .5), 0xfff2b0, [2.2, 7.85, 0]]]),
    umbrella: () => merged([[cyl(.08, .08, 3), 0xffffff, [0, 1.5, 0]], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [new THREE.ConeGeometry(2, .9, 1, 1, true, i / 8 * TAU, TAU / 8), i % 2 ? 0xffffff : 0xff4fa3, [0, 3.1, 0]]), [box(2.4, .15, 1), 0xffc23d, [2.4, .5, 0], [0, 0, .1]]]),
    stand: () => merged([...[0, 1, 2, 3, 4].map(i => [box(22, 1, 2), i % 2 ? 0xfff4e4 : 0xff7a1a, [0, .5 + i, -i * 2]]), ...Array.from({ length: 70 }, () => { const r = Math.floor(rnd(0, 5)); return [ball(.42, 0), pick([0xff4fa3, 0x35c8ff, 0xffd43b, 0x51cf66, 0xffffff, 0xee4a12]), [rnd(-10.5, 10.5), 1.5 + r, -r * 2]]; }), [box(23, .4, 11), 0xee4a12, [0, 9.5, -4]], [cyl(.2, .2, 9), 0xffffff, [-10.8, 5, 0]], [cyl(.2, .2, 9), 0xffffff, [10.8, 5, 0]]]),
  };
  let props = {}, groundAt = null, seaY = -99, trackBox = null;
  function buildWorld(id, themeId) {
    if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== soft) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    world = new THREE.Group(); scene.add(world); theme = THEMES[themeId];
    const def = TRACKS[id]; let best = null;
    if (def) best = layout(def.pts, def.hill);
    else for (let i = 0; i < 40; i++) { const t = layout(randomPoints(), TRACKS[themeId].hill); if (!best || Math.min(t.gap, 46) - Math.max(0, 900 - t.L) / 20 > Math.min(best.gap, 46) - Math.max(0, 900 - best.L) / 20) best = t; if (best.gap > 46 && best.L > 900) break; }
    T = best; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of T.S) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); } trackBox = [x0, x1, z0, z1];
    // light, sky, fog
    sunL.color.set(theme.light); sunL.intensity = theme.power; const sd = new V3(.55, theme.sunY, .8).normalize(); sunL.position.copy(sd).multiplyScalar(100); if (theme.sunY < .3) sunL.position.y += 40;
    hemi.color.set(theme.amb); hemi.groundColor.set(theme.gnd); hemi.intensity = theme.ambP; scene.fog = new THREE.Fog(...theme.fog);
    sky.material.uniforms.top.value.set(theme.top); sky.material.uniforms.hor.value.set(theme.hor); sky.material.uniforms.sun.value.set(theme.sun); sky.material.uniforms.sd.value.copy(sd); sky.material.uniforms.stars.value = themeId === "city" ? 1 : 0;
    // ground: level with the road close to it, dunes and hills further away
    const M = 260, gw = x1 - x0 + M * 2, gd = z1 - z0 + M * 2, nx = 150, nz = 150, geo = new THREE.PlaneGeometry(gw, gd, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), pos = geo.attributes.position, col = [], c = new THREE.Color(), cc = theme.soil.map(h => new THREE.Color(h));
    const wave = (x, z) => Math.sin(x * .021 + 1.3) * Math.cos(z * .017) + Math.sin(x * .011 - z * .019) * .8 + Math.sin(x * .05 + z * .043) * .25, coarse = T.S.filter((_, i) => i % 3 === 0);
    const near = (x, z) => { let b = 1e12, s = null; for (const a of coarse) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < b) { b = d; s = a; } } return [Math.sqrt(b), s.y]; };
    const amp = { desert: 7, city: 0, snow: 9, island: 4 }[themeId]; seaY = themeId === "island" ? -def_hill(themeId) - 3.2 : -99;
    groundAt = (x, z) => { const [d, y] = near(x, z), f = smooth(WALL + 6, 70, d); let h = lerp(y - .9, y * .4 + wave(x, z) * amp, f); if (themeId === "island") h = lerp(h, seaY - 7, smooth(60, 120, d)); if (themeId === "snow") h += Math.max(0, d - 120) * .22; return [h, d]; };
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), [h, d] = groundAt(x, z); pos.setY(i, h); c.copy(cc[0]).lerp(cc[1], clamp(.5 + wave(x * 2, z * 2) * .4, 0, 1)); if (themeId === "island") c.lerp(cc[2], smooth(seaY + 5, seaY + 1.5, h)); else c.lerp(cc[2], clamp(h * .05, 0, .8)); const n = rnd(.95, 1.05); col.push(c.r * n, c.g * n, c.b * n); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); world.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    if (themeId === "island") { const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(0, seaY, 0), new THREE.MeshLambertMaterial({ color: 0x18a8d8 })); world.add(sea); }
    // shoulders, road, kerbs, fences
    const side = new THREE.MeshLambertMaterial({ color: theme.soil[themeId === "island" ? 2 : 1], side: THREE.DoubleSide });
    ribbon([[-WALL - 9, -3.4, 0], [-WALL - 1, -.16, 0], [-HALF, -.03, 1]], side); ribbon([[HALF, -.03, 1], [WALL + 1, -.16, 0], [WALL + 9, -3.4, 0]], side);
    const road = tex(256, 512, (g, w, h) => {
      g.fillStyle = theme.road; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.08)"; g.fillRect(rnd(0, w), rnd(0, h), 2, 3); }
      g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(w * .2, 0, w * .12, h); g.fillRect(w * .68, 0, w * .12, h);
      g.fillStyle = "#fff4e4"; g.fillRect(6, 0, 7, h); g.fillRect(w - 13, 0, 7, h); g.fillStyle = "rgba(255,244,228,.85)"; for (const x of [.345, .655]) g.fillRect(w * x - 2, 0, 5, h * .45);
    }, true);
    ribbon([[-HALF, .02, 0], [0, .06, .5], [HALF, .02, 1]], new THREE.MeshLambertMaterial({ map: road, side: THREE.DoubleSide }));
    const kerb = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(8, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#e0262c"; g.fillRect(0, 0, w, h / 2); }, true) });
    let a0 = -1; for (let i = 0; i <= T.N; i++) { const on = i < T.N && Math.abs(T.S[i].k) > 1 / 110; if (on && a0 < 0) a0 = i; if (!on && a0 >= 0) { if (i - a0 > 5) for (const s of [-1, 1]) ribbon([[s * (HALF - .35), .07, 0], [s * (HALF + .9), .1, 1]], kerb, a0, i, 4); a0 = -1; } }
    const fence = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(128, 32, (g, w, h) => { g.fillStyle = theme.wall[0]; g.fillRect(0, 0, w, h); g.fillStyle = theme.wall[1]; g.fillRect(0, 0, w / 2, h); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, h - 5, w, 5); }, true) });
    if (themeId === "city") { fence.emissive.set(0xffffff); fence.emissiveMap = fence.map; fence.emissiveIntensity = .7; }
    for (const s of [-1, 1]) { const m = ribbon([[s * WALL, -.3, 0], [s * WALL, .95, 1]], fence, 0, T.N, 8), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
    // the start: a chequered line and an arch
    const st = place(0, 0), chk = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 3).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex(160, 32, (g, w, h) => { for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#fff"; g.fillRect(i * 8, j * 8, 8, 8); } }) })); chk.position.set(st.x, st.y + .12, st.z); chk.rotation.set(-Math.atan(st.slope), st.h, 0, "YXZ"); world.add(chk);
    const arch = new THREE.Group(), ban = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: tex(1024, 128, (g, w, h) => { g.fillStyle = "#2b1206"; g.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#2b1206" : "#fff4e4"; g.fillRect(i * 16, j * 12, 16, 12); g.fillRect(i * 16, h - 24 + j * 12, 16, 12); } g.fillStyle = "#ffc23d"; g.font = "72px Lalezar, Tahoma"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("البداية  ·  النهاية", w / 2, h / 2 + 4); }) });
    for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 5, 2.6), ban); b.position.set(0, 7.6, s ? -.4 : .4); b.rotation.y = s; arch.add(b); }
    arch.add(new THREE.Mesh(merged([[cyl(.55, .7, 9), 0xff7a1a, [HALF + 2.4, 4, 0]], [cyl(.55, .7, 9), 0xff7a1a, [-HALF - 2.4, 4, 0]], [ball(.9), 0xffc23d, [HALF + 2.4, 9, 0]], [ball(.9), 0xffc23d, [-HALF - 2.4, 9, 0]]]), soft)); arch.position.set(st.x, st.y, st.z); arch.rotation.y = st.h; world.add(arch);
    // turn signs on the outside of sharp corners
    const signs = { L: [], R: [] }; let last = -99; for (let i = 0; i < T.N; i++) { const k = T.S[i].k; if (Math.abs(k) > 1 / 75 && i - last > 5) { last = i; const sd2 = k > 0 ? 1 : -1, p = place(i * T.step, sd2 * (WALL + 1.2)); signs[k > 0 ? "L" : "R"].push([p.x, p.y, p.z, p.h + Math.PI]); } }
    for (const d of ["L", "R"]) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: tex(128, 128, (g, w) => { g.fillStyle = "#ffc23d"; g.fillRect(0, 0, w, w); g.strokeStyle = "#2b1206"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, w - 8); g.lineWidth = 17; if (d === "L") { g.translate(w, 0); g.scale(-1, 1); } for (const x of [28, 62]) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 36, 64); g.lineTo(x, 100); g.stroke(); } }) }); instances(new THREE.PlaneGeometry(2.4, 2.4).translate(0, 2.4, 0), m, signs[d]); }
    // scenery, kept off the road everywhere
    const spots = (n, lo, hi, size = () => 1) => { const o = []; for (let k = 0; k < n * 4 && o.length < n; k++) { const a = pick(T.S), s = Math.random() < .5 ? -1 : 1, off = rnd(lo, hi) * s, x = a.x - a.tz * off, z = a.z + a.tx * off, [h, d] = groundAt(x, z); if (d < lo - 2 || h < seaY + 1) continue; o.push([x, h - .1, z, rnd(0, TAU), size()]); } return o; };
    const ringOf = (n, r0, r1, size) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + rnd(-.1, .1), x = (x0 + x1) / 2 + Math.cos(a) * ((x1 - x0) / 2 + rnd(r0, r1)), z = (z0 + z1) / 2 + Math.sin(a) * ((z1 - z0) / 2 + rnd(r0, r1)); return [x, groundAt(x, z)[0] - 3, z, rnd(0, TAU), size()]; });
    const put = (k, list) => instances(props[k] = props[k] || PROPS[k](), soft, list);
    if (themeId === "desert") { put("cactus", spots(120, 20, 95, () => rnd(.7, 1.5))); put("rock", spots(90, 19, 100, () => rnd(.6, 2.6))); put("palm", spots(26, 19, 34, () => rnd(.8, 1.2))); put("mesa", ringOf(15, 130, 230, () => rnd(.8, 1.9))); }
    if (themeId === "snow") { put("pine", spots(330, 19, 130, () => rnd(.7, 1.9))); put("snowman", spots(14, 18, 24, () => rnd(.8, 1.3))); put("peak", ringOf(18, 170, 260, () => rnd(.7, 1.6))); }
    if (themeId === "island") { put("palm", spots(190, 19, 75, () => rnd(.8, 1.5))); put("umbrella", spots(34, 19, 60)); put("rock", spots(24, 22, 70, () => rnd(.6, 1.6))); }
    if (themeId === "city") {
      const lamps = []; for (let i = 0; i < T.N; i += 14) { const s = i % 28 ? 1 : -1, p = place(i * T.step, s * (WALL + 1)); lamps.push([p.x, p.y - .3, p.z, p.h + (s > 0 ? 0 : Math.PI)]); } put("lamp", lamps);
      for (let v = 0; v < 4; v++) {
        const hue = ["#ffc23d", "#ff7ab8", "#7ae0ff", "#ffe9b0"][v], wall = ["#1b1638", "#241640", "#14203f", "#2a1a3a"][v], t = tex(128, 256, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 16) for (let x = 8; x < w - 8; x += 16) { g.fillStyle = Math.random() < .5 ? hue : "rgba(255,255,255,.06)"; g.fillRect(x, y, 9, 10); } });
        const b = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .85 }), list = spots(34, 34, 120), im = instances(box(1, 1, 1).translate(0, .5, 0), b, list), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
        list.forEach(([x, y, z, a], i) => { const w = rnd(13, 22); im.setMatrixAt(i, m.compose(new V3(x, y - 2, z), q.setFromAxisAngle(up, a), new V3(w, rnd(22, 80), w))); });
      }
    }
    for (const s of [-1, 1]) { const p = place(26, s * (WALL + 5)); instances(props.stand = props.stand || PROPS.stand(), soft, [[p.x, p.y - .2, p.z, p.h + (s > 0 ? Math.PI / 2 : -Math.PI / 2)]]); }
    snow.visible = themeId === "snow"; clearDust(); return T;
  }
  const def_hill = id => TRACKS[id].hill * 1.2;

  // ---------------------------------------------------------------- sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sd: { value: new V3(0, 1, 0) }, stars: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, hor, sun, sd; uniform float stars;
      void main(){ vec3 n=normalize(d); float h=max(0.,n.y); vec3 c=mix(hor,top,pow(h,.55)); float a=dot(n,sd);
        c+=sun*pow(max(0.,a),9.)*.28; c=mix(c,sun,smoothstep(.9965,.9972,a));
        vec3 q=floor(n*150.); float r=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5); c+=stars*step(.997,r)*smoothstep(.08,.4,n.y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---------------------------------------------------------------- dust, sparks, smoke, snow
  const MAX = 900, D = { p: new Float32Array(MAX * 3), c: new Float32Array(MAX * 4), z: new Float32Array(MAX) }, live = Array.from({ length: MAX }, () => null); let di = 0;
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(D.p, 3)); pGeo.setAttribute("col", new THREE.BufferAttribute(D.c, 4)); pGeo.setAttribute("sz", new THREE.BufferAttribute(D.z, 1));
  const pMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 500 } }, vertexShader: "attribute vec4 col; attribute float sz; varying vec4 c; uniform float k; void main(){ c=col; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(160.,sz*k/max(.5,-m.z)); gl_Position=projectionMatrix*m; }",
    fragmentShader: "varying vec4 c; void main(){ float r=length(gl_PointCoord-.5); if(r>.5||c.a<.01) discard; gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.28,r)); }" });
  const dustMesh = new THREE.Points(pGeo, pMat); dustMesh.frustumCulled = false; scene.add(dustMesh);
  const tmpC = new THREE.Color();
  function puff(x, y, z, vx, vy, vz, color, size, life, grow = 1, g = 0) { tmpC.setStyle(color, THREE.LinearSRGBColorSpace); live[di] = { x, y, z, vx, vy, vz, r: tmpC.r, g: tmpC.g, b: tmpC.b, s: size, t: 0, life, grow, gr: g }; di = (di + 1) % MAX; }
  function clearDust() { live.fill(null); D.c.fill(0); skid.fill(0); sGeo.attributes.position.needsUpdate = true; }
  function stepDust(dt) {
    for (let i = 0; i < MAX; i++) { const q = live[i]; if (!q) { D.c[i * 4 + 3] = 0; continue; } q.t += dt; if (q.t > q.life) { live[i] = null; D.c[i * 4 + 3] = 0; continue; } q.vy -= q.gr * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const u = q.t / q.life; D.p.set([q.x, q.y, q.z], i * 3); D.c.set([q.r, q.g, q.b, (1 - u) * .75], i * 4); D.z[i] = q.s * (1 + u * q.grow); }
    for (const k of ["position", "col", "sz"]) pGeo.attributes[k].needsUpdate = true;
  }
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 2400 }, (_, i) => i % 3 === 1 ? rnd(0, 30) : rnd(-40, 40)), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: .22, transparent: true, opacity: .85, fog: false })); snow.frustumCulled = false; scene.add(snow);
  // tyre marks: a ring of flat quads
  const SK = 900, skid = new Float32Array(SK * 12); let si = 0; const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute("position", new THREE.BufferAttribute(skid, 3)); sGeo.setIndex(Array.from({ length: SK }, (_, i) => [0, 1, 2, 2, 1, 3].map(k => i * 4 + k)).flat());
  const skids = new THREE.Mesh(sGeo, new THREE.MeshBasicMaterial({ color: 0x15100f, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); skids.frustumCulled = false; scene.add(skids);
  function skidMark(a, b, y, w = .16) { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .05 || l > 4) return; const nx = -dz / l * w, nz = dx / l * w; skid.set([a[0] + nx, y, a[1] + nz, a[0] - nx, y, a[1] - nz, b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz], si * 12); si = (si + 1) % SK; sGeo.attributes.position.needsUpdate = true; }

  // ---------------------------------------------------------------- cars
  const side2d = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
  const slab = (pts, w, bevel = .12) => new THREE.ExtrudeGeometry(side2d(pts), { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -w / 2 + bevel).rotateY(-Math.PI / 2);
  const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x777777 });
  const blob = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: tex(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(0,0,0,.65)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, w, w); }) });
  const wheelG = merged([[cyl(.44, .44, .38, 16), 0x17120f, [0, 0, 0], [0, 0, Math.PI / 2]], [cyl(.25, .25, .4, 10), 0xf2e6d4, [0, 0, 0], [0, 0, Math.PI / 2]], ...[0, 1, 2].map(i => [box(.41, .07, .5), 0x6f645a, [0, 0, 0], [i * 1.047, 0, 0]])]);
  const flameG = merged([[cone(.26, 1.7), 0x49c6ff, [0, 0, -.85], [-Math.PI / 2, 0, 0]], [cone(.13, 1.1), 0xffffff, [0, 0, -.5], [-Math.PI / 2, 0, 0]]]), flameM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9 });
  const tags = new Set();
  function makeCar(color, name, number, style = 0) {
    const g = new THREE.Group(), body = new THREE.Group(), dark = new THREE.Color(color).multiplyScalar(.45).getHex(), hull = [[[-2.15, .42], [2.2, .42], [2.25, .66], [1.5, .9], [.55, 1.02], [-1.2, 1.1], [-2.15, 1.04]], [[-2.1, .42], [2.1, .42], [2.2, .85], [1.1, 1.02], [.5, 1.06], [-1.3, 1.06], [-2.2, .92]], [[-2.2, .42], [2.3, .42], [2.3, .58], [.9, .92], [-.4, 1.12], [-1.5, 1.24], [-2.15, .95]]][style % 3];
    body.add(new THREE.Mesh(merged([[slab(hull, 1.82), color], [box(1.94, .2, 3.3), 0x1d1512, [0, .4, 0]], [box(.34, .04, 1.5), 0xfff4e4, [0, 1.0, 1.15], [.2, 0, 0]],
      [box(1.5, .5, .08), 0x9fdcf2, [0, 1.25, .42], [-.55, 0, 0]], [box(1.3, .3, 1.15), 0x2b1f1a, [0, 1.0, -.35]], [ball(.36, 2), color, [0, 1.48, -.38]], [box(.5, .17, .2), 0x141414, [0, 1.5, -.12]], [box(.9, .5, .16), dark, [0, 1.22, -.92], [-.15, 0, 0]],
      [box(1.9, .09, .5), dark, [0, 1.66, -1.98], [.12, 0, 0]], [box(.1, .6, .34), 0x1d1512, [.66, 1.36, -1.95]], [box(.1, .6, .34), 0x1d1512, [-.66, 1.36, -1.95]],
      [box(.46, .17, .1), 0xfffbe0, [.6, .74, 2.22]], [box(.46, .17, .1), 0xfffbe0, [-.6, .74, 2.22]], [box(1.7, .34, .06), 0x1d1512, [0, .82, -2.28]], [box(.5, .2, .1), 0xff2030, [.56, .84, -2.3]], [box(.5, .2, .1), 0xff2030, [-.56, .84, -2.3]], [box(.5, .2, .1), 0xfff4e4, [0, .84, -2.3]],
      [cyl(.11, .11, .3), 0x8a8580, [.4, .5, -2.3], [Math.PI / 2, 0, 0]], [cyl(.11, .11, .3), 0x8a8580, [-.4, .5, -2.3], [Math.PI / 2, 0, 0]]]), shiny));
    const plate = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ map: tex(64, 64, (q, w) => { q.fillStyle = "#fff4e4"; q.fillRect(0, 0, w, w); q.fillStyle = "#2b1206"; q.font = "50px Lalezar, Tahoma"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(number, 32, 36); }) }));
    for (const s of [-1, 1]) { const p = s < 0 ? plate : plate.clone(); p.position.set(s * 1.03, .78, -.75); p.rotation.y = s * Math.PI / 2; body.add(p); }
    const wheels = [[.92, 1.36], [-.92, 1.36], [.92, -1.36], [-.92, -1.36]].map(([x, z]) => { const h = new THREE.Group(), m = new THREE.Mesh(wheelG, soft); h.add(m); h.position.set(x, .44, z); g.add(h); return [h, m]; });
    const flames = [-.4, .4].map(x => { const f = new THREE.Mesh(flameG, flameM); f.position.set(x, .5, -2.35); f.visible = false; body.add(f); return f; });
    const shield = new THREE.Mesh(new THREE.SphereGeometry(2.9, 20, 12), new THREE.MeshBasicMaterial({ color: 0x7ae0ff, transparent: true, opacity: .26, depthWrite: false })); shield.position.y = .9; shield.visible = false; g.add(shield);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.6).rotateX(-Math.PI / 2), blob); shadow.position.y = .13; scene.add(shadow);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, map: tex(256, 64, (q, w, h) => { q.font = "42px Lalezar, Tahoma"; q.textAlign = "center"; q.textBaseline = "middle"; q.lineWidth = 9; q.lineJoin = "round"; q.strokeStyle = "#2b1206"; q.strokeText(name, w / 2, h / 2); q.fillStyle = color; q.fillText(name, w / 2, h / 2); }) })); tag.scale.set(4, 1, 1); tag.position.y = 3.1; g.add(tag); tags.add(tag);
    g.add(body); g.rotation.order = "YXZ"; scene.add(g);
    return { g, body, wheels, flames, shield, shadow, tag, spin: 0 };
  }
  function dropCar(m) { tags.delete(m.tag); for (const o of [m.g, m.shadow]) { scene.remove(o); o.traverse(x => { if (x.material && x.material.map && x.material !== blob) { x.material.map.dispose(); x.material.dispose(); } }); } }
  // c: the car's state, kept by cars.html
  function poseCar(m, c, dt, t) {
    m.g.position.set(c.x, c.y, c.z); m.g.rotation.set(-Math.atan(c.pitch || 0), c.h + (c.spin > 0 ? c.spin * 11 : 0), 0);
    m.lean = lerp(m.lean || 0, clamp(c.st * c.v * .0032, -.14, .14), Math.min(1, dt * 8)); m.body.rotation.set(c.squat || 0, c.drift ? -c.st * .3 : 0, m.lean); m.body.position.y = Math.abs(c.v) > 4 ? Math.sin(t * 34 + c.id2) * .018 * (c.rough ? 4 : 1) : 0;
    m.spin += c.v * dt / .44; m.wheels.forEach(([h, w], i) => { if (i < 2) h.rotation.y = -c.st * .5; w.rotation.x = m.spin; });
    const hot = c.boost > 0; m.flames.forEach(f => { f.visible = hot; f.scale.set(1, 1, rnd(.7, 1.4)); }); m.shield.visible = c.shield > 0 && (c.shield > 1.2 || Math.sin(t * 20) > 0); m.shield.rotation.y = t;
    m.shadow.position.set(c.x, c.roadY + .1, c.z); m.shadow.rotation.set(-Math.atan(c.slope || 0), c.h, 0, "YXZ"); const k = 1 / (1 + (c.y - c.roadY) * .25); m.shadow.scale.set(k, 1, k);
  }

  // ---------------------------------------------------------------- things on the road
  const extra = new THREE.Group(); scene.add(extra);
  const qTex = tex(128, 128, (g, w) => { const q = g.createLinearGradient(0, 0, w, w); q.addColorStop(0, "#ff4fa3"); q.addColorStop(1, "#ffc23d"); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, w - 10); g.fillStyle = "#fff"; g.font = "104px Lalezar, Tahoma"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("؟", w / 2, w / 2 + 8); });
  const chev = tex(64, 128, (g, w, h) => { g.fillStyle = "#0d4a6e"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5ff0ff"; g.lineWidth = 13; for (let y = -64; y < h + 64; y += 64) { g.beginPath(); g.moveTo(6, y + 44); g.lineTo(w / 2, y + 12); g.lineTo(w - 6, y + 44); g.stroke(); } }, true); chev.repeat.set(1, 1.5);
  const boxM = new THREE.MeshLambertMaterial({ map: qTex, emissive: 0xffffff, emissiveMap: qTex, emissiveIntensity: .45 }), padM = new THREE.MeshBasicMaterial({ map: chev, polygonOffset: true, polygonOffsetFactor: -2 }), oilM = new THREE.MeshPhongMaterial({ color: 0x120a18, shininess: 120, specular: 0x8866cc, transparent: true, opacity: .93, polygonOffset: true, polygonOffsetFactor: -4 });
  const canG = merged([[cyl(.34, .34, .95, 12), 0x1f9cf0, [0, 0, 0]], [cyl(.17, .3, .3, 12), 0xffffff, [0, .6, 0]], [cyl(.36, .36, .22, 12), 0xfff4e4, [0, 0, 0]]]), rocketG = merged([[cyl(.28, .28, 1.5, 10), 0xfff4e4, [0, 0, 0], [Math.PI / 2, 0, 0]], [cone(.28, .7, 10), 0xee2a1a, [0, 0, 1.1], [Math.PI / 2, 0, 0]], [box(1, .07, .45), 0xee2a1a, [0, 0, -.6]], [box(.07, 1, .45), 0xee2a1a, [0, 0, -.6]]]);
  const wedge = new THREE.ExtrudeGeometry(side2d([[0, 0], [7, 0], [7, 1.7]]), { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5).rotateY(-Math.PI / 2);
  const things = { box: () => new THREE.Mesh(box(1.7, 1.7, 1.7), boxM), can: () => new THREE.Mesh(canG, soft), pad: () => new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7).rotateX(-Math.PI / 2).rotateY(Math.PI), padM), oil: () => new THREE.Mesh(new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2), oilM),
    rocket: () => new THREE.Mesh(rocketG, soft), ramp: () => { const o = new THREE.Group(); o.add(new THREE.Mesh(wedge, new THREE.MeshLambertMaterial({ color: 0xff7a1a }))); const top = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.2).rotateX(-Math.PI / 2).rotateY(Math.PI), padM); top.position.set(0, .88, 3.5); top.rotation.x = -Math.atan(1.7 / 7); o.add(top); return o; } };
  const addThing = (kind, p, lift = 0) => { const m = things[kind](); m.position.set(p.x, p.y + lift, p.z); m.rotation.set(-Math.atan(p.slope || 0), p.h, 0, "YXZ"); extra.add(m); return m; };
  const dropThing = m => extra.remove(m);
  const clearThings = () => { while (extra.children.length) extra.remove(extra.children[0]); };

  // ---------------------------------------------------------------- drawing
  function resize(w, h) { W = w; H = h; renderer.setSize(w, h, false); }
  function begin(t, dt) { chev.offset.y = t * -1.6 % 1; stepDust(dt); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear(); renderer.setScissorTest(true); }
  function render(v, x, y, w, h) {                       // v: eye and target points, fov, the car whose name is hidden
    cam.aspect = w / h; cam.fov = v.fov; cam.updateProjectionMatrix(); cam.position.copy(v.eye); cam.up.set(Math.sin(v.roll || 0) * .4, 1, 0); cam.lookAt(v.look); sky.position.copy(v.eye);
    if (snow.visible) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.setY(i, (a.getY(i) - .06 + 30) % 30); } a.needsUpdate = true; snow.position.set(v.eye.x, v.eye.y - 12, v.eye.z); }
    pMat.uniforms.k.value = h * renderer.getPixelRatio() * .9; fill.position.copy(v.eye); fill.target.position.copy(v.look);
    for (const t of tags) { const d = t.parent.position.distanceTo(v.eye); t.visible = !(v.mine && v.mine.tag === t) && d > 15 && d < 130; t.scale.set(4 * Math.max(1, d / 38), Math.max(1, d / 38), 1); }
    renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h); renderer.render(scene, cam);
  }
  return { buildWorld, sample, locate, place, makeCar, dropCar, poseCar, puff, skidMark, addThing, dropThing, clearThings, clearDust, resize, begin, render, V3, get track() { return T; }, get box() { return trackBox; }, info: () => renderer.info.render, layout, randomPoints };
}
