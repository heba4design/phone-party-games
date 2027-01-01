// The 3D side shared by the new games: a cartoon look (flat light, ink lines), the players' figures, water, sky, sparks and a camera with a hand.
// Distances are metres. A figure looks along +z; its left hand is on the +x side.
const TAU = Math.PI * 2, INK = 0x2b1206;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, ease = (dt, tau) => 1 - Math.exp(-dt / tau);
export const Ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }, lin: t => t };

export async function loadThree() {
  for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { return await import(u); } catch (_) {} }
  throw new Error("three");
}
export async function loadRapier() {
  for (const u of ["https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.12.0/rapier.es.js", "https://unpkg.com/@dimforge/rapier3d-compat@0.12.0/rapier.es.js"]) { try { const m = await import(u), R = m.default && m.default.World ? m.default : m; await R.init(); return R; } catch (_) {} }
  throw new Error("rapier");
}

export async function makeStage(canvas, o = {}) {
  const THREE = await loadThree(), V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z), C = h => new THREE.Color(h);
  try { await Promise.race([Promise.all([document.fonts.load("40px Lalezar", "أب"), document.fonts.load("800 40px Tajawal", "أب")]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!o.keep });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 900);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3), hemi = new THREE.HemisphereLight(0xffffff, 0xb08a70, 1.55);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(sun, sun.target, hemi);
  const S = { THREE, V3, v3, C, scene, cam, renderer, sun, hemi, W: 1, H: 1, t: 0, real: 0, TAU, clamp, lerp, rnd, pick, smooth, ease, Ease, INK };

  // ---------------------------------------------------------------- materials
  const ramp = (() => { const n = 128, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1, v = .1 + .42 * smooth(-.06, .04, x) + .48 * smooth(.34, .44, x); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v * 255; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const rimmed = (m, k) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "float rimK = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);\noutgoingLight += diffuseColor.rgb * smoothstep(.25, .5, rimK) * " + k.toFixed(2) + ";\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "rim" + k; return m; };
  const mats = new Map();
  S.toon = (color = 0xffffff, q = {}) => {
    const key = JSON.stringify([color, q.map ? q.map.uuid : 0, q.vc, q.opacity, q.glow, q.side, q.rim]); if (mats.has(key)) return mats.get(key);
    const m = rimmed(new THREE.MeshToonMaterial({ color, gradientMap: ramp, vertexColors: !!q.vc, map: q.map || null, transparent: q.opacity !== undefined || !!q.alpha, opacity: q.opacity === undefined ? 1 : q.opacity, side: q.side || THREE.FrontSide }), q.rim === undefined ? .16 : q.rim);
    if (q.glow) { m.emissive = C(q.glowC || color); m.emissiveIntensity = q.glow; } mats.set(key, m); return m;
  };
  S.flat = (color = 0xffffff, q = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, q));
  S.paint = S.toon(0xffffff, { vc: true });
  // ink lines: the same solid, a little fatter, seen from the inside. Equally thick on the screen near and far, thinner in the distance.
  const inks = new Map();
  S.ink = (k = 1, color = INK) => {
    const key = k + "/" + color; if (inks.has(key)) return inks.get(key);
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uW: { value: .0024 * k }, uC: { value: C(color) } }]), side: THREE.BackSide, fog: true,
      vertexShader: "attribute vec3 aN;\nuniform float uW;\n#include <common>\n#include <fog_pars_vertex>\n#include <skinning_pars_vertex>\nvoid main() {\nvec3 objectNormal = aN; vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n#ifdef USE_INSTANCING\ntransformed = (instanceMatrix * vec4(transformed, 1.)).xyz; objectNormal = mat3(instanceMatrix) * objectNormal;\n#endif\nvec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal); float d = max(.4, -mvPosition.z);\nfloat w = uW * mix(1.15, .42, smoothstep(9., 70., d)) * 2. * d / projectionMatrix[1][1]; mvPosition.xyz += n * min(w, .075);\ngl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}",
      fragmentShader: "uniform vec3 uC;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() {\ngl_FragColor = vec4(uC, 1.);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}" });
    inks.set(key, m); return m;
  };

  // ---------------------------------------------------------------- shapes
  const G = S.G = {
    ball: (r = .5, n = 20) => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * .7))), cyl: (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), cone: (r, h, n = 16) => new THREE.ConeGeometry(r, h, n), torus: (r, w, n = 28, a = TAU) => new THREE.TorusGeometry(r, w, 10, n, a),
    pill: (r, l, n = 12) => new THREE.CapsuleGeometry(r, l, 6, n), disc: (r, n = 28) => new THREE.CircleGeometry(r, n), plane: (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b), rock: (r, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .16 * Math.sin(x * 9.1 / r + y * 5.3 / r) * Math.cos(z * 7.7 / r + y * 3.1 / r); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; },
    lathe: (pts, n = 24, a = 0, l = TAU) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n, a, l),
    box: (w, h, d, r = .06, n = 2) => {                  // a box with round edges
      r = Math.min(r, w / 2, h / 2, d / 2) * .999; const N = 2 * n + 1, g = new THREE.BoxGeometry(1, 1, 1, N, N, N), p = g.attributes.position, q = g.attributes.normal, a = v => { const i = Math.round((v + .5) * N); return i <= n ? [-1, i / n - 1] : [1, (i - n - 1) / n]; }, d3 = new V3();
      for (let i = 0; i < p.count; i++) { const x = a(p.getX(i)), y = a(p.getY(i)), z = a(p.getZ(i)); d3.set(x[1], y[1], z[1]).normalize(); p.setXYZ(i, x[0] * (w / 2 - r) + d3.x * r, y[0] * (h / 2 - r) + d3.y * r, z[0] * (d / 2 - r) + d3.z * r); q.setXYZ(i, d3.x, d3.y, d3.z); } return g;
    },
    hard: (w, h, d) => new THREE.BoxGeometry(w, h, d),
    push: (pts, depth, bevel = .03) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; },
    tube: (pts, r, n = 24, m = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), closed), n, r, m, closed),
    // a small open mouth, straight above and round below: it cannot be taken for an eye
    smile: (w = .08, h = .08, depth = .03) => G.push([[-w, 0], [w, 0], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * w * .98, -Math.sin(a) * h - .001]; })], depth, 0),
    star: (r, k = .48, depth = .2, n = 5) => G.push(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), depth, r * .1),
  };
  const M4 = new THREE.Matrix4(), EU = new THREE.Euler(), QU = new THREE.Quaternion(), P3 = v3(), S3 = v3();
  const matOf = (p, r, s) => new THREE.Matrix4().compose(P3.set(...(p || [0, 0, 0])), QU.setFromEuler(EU.set(...(r || [0, 0, 0]))), typeof s === "number" ? S3.set(s, s, s) : S3.set(...(s || [1, 1, 1])));
  // many painted solids in one: [shape, colour or [below, above], place, turn, size]. aN = the normal without hard edges, for the ink.
  function gather() {
    const A = { P: [], N: [], C: [], E: [], I: [], SI: [], SW: [], n: 0 };
    A.add = (g, col, m, skin) => {
      if (m) { g = g.clone(); g.applyMatrix4(m); } const p = g.attributes.position, q = g.attributes.normal, cnt = p.count, sum = new Map(), key = i => Math.round(p.getX(i) * 4e3) + "," + Math.round(p.getY(i) * 4e3) + "," + Math.round(p.getZ(i) * 4e3), keys = [];
      for (let i = 0; i < cnt; i++) { const k = keys[i] = key(i); let s = sum.get(k); if (!s) sum.set(k, s = [0, 0, 0]); s[0] += q.getX(i); s[1] += q.getY(i); s[2] += q.getZ(i); }
      let c0 = null, c1 = null, lo = 0, hi = 1; if (typeof col !== "function") { if (Array.isArray(col)) { c0 = C(col[0]); c1 = C(col[1]); g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; } else c0 = C(col); } const cc = new THREE.Color();
      for (let i = 0; i < cnt; i++) {
        A.P.push(p.getX(i), p.getY(i), p.getZ(i)); A.N.push(q.getX(i), q.getY(i), q.getZ(i)); const s = sum.get(keys[i]), l = Math.hypot(...s) || 1; A.E.push(s[0] / l, s[1] / l, s[2] / l);
        if (typeof col === "function") cc.set(col(p.getX(i), p.getY(i), p.getZ(i), i)); else if (c1) cc.copy(c0).lerp(c1, clamp((p.getY(i) - lo) / (hi - lo || 1), 0, 1)); else cc.copy(c0); A.C.push(cc.r, cc.g, cc.b);
        if (skin) { const w = skin(p.getX(i), p.getY(i), p.getZ(i)); A.SI.push(w[0], w[1], 0, 0); A.SW.push(w[2], 1 - w[2], 0, 0); }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) A.I.push(g.index.getX(i) + A.n); else for (let i = 0; i < cnt; i++) A.I.push(i + A.n); A.n += cnt; return A;
    };
    A.done = () => { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F("position", A.P, 3); F("normal", A.N, 3); F("color", A.C, 3); F("aN", A.E, 3); if (A.SI.length) { g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(A.SI, 4)); F("skinWeight", A.SW, 4); } g.setIndex(A.I); return g; };
    return A;
  }
  S.geo = parts => { const A = gather(); for (const [g, c, p, r, s] of parts) A.add(g, c, matOf(p, r, s)); return A.done(); };
  // one painted object. q.ink: thickness of its line (0 = none), q.mat, q.cast, q.recv
  S.solid = (parts, q = {}) => {
    const g = parts.isBufferGeometry ? parts : S.geo(parts), m = new THREE.Mesh(g, q.mat || S.paint); m.castShadow = q.cast !== false; m.receiveShadow = q.recv !== false;
    if (q.ink !== 0) { const k = new THREE.Mesh(g, S.ink(q.ink || 1, q.inkC)); m.add(k); m.line = k; } if (q.at) m.position.set(...q.at); if (q.turn) m.rotation.set(...q.turn); if (q.size) m.scale.setScalar(q.size); if (q.to !== null) (q.to || scene).add(m); return m;
  };
  // the same object many times: list of [x, y, z, turn, size] or matrices. colours: one per copy (the paint is multiplied by it)
  S.many = (parts, list, q = {}) => {
    const g = parts.isBufferGeometry ? parts : S.geo(parts), n = q.max || list.length, m = new THREE.InstancedMesh(g, q.mat || S.paint, n); m.count = list.length; m.castShadow = q.cast !== false; m.receiveShadow = !!q.recv; m.frustumCulled = false;
    m.put = (i, p) => m.setMatrixAt(i, p.isMatrix4 ? p : matOf([p[0], p[1], p[2]], Array.isArray(p[3]) ? p[3] : [0, p[3] || 0, 0], p[4] === undefined ? 1 : p[4])); list.forEach((p, i) => m.put(i, p)); if (q.colors) for (let i = 0; i < n; i++) m.setColorAt(i, C(q.colors[i % q.colors.length]));
    if (q.ink !== 0) { const k = new THREE.InstancedMesh(g, S.ink(q.ink || 1, q.inkC), n); k.instanceMatrix = m.instanceMatrix; k.count = m.count; k.frustumCulled = false; m.add(k); m.line = k; } m.show = c => { m.count = c; if (m.line) m.line.count = c; }; (q.to || scene).add(m); return m;
  };
  S.tex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep !== true) t.repeat.set(...rep); } t.redraw = f => { f(c.getContext("2d"), w, h); t.needsUpdate = true; }; return t; };
  S.group = (...a) => { const g = new THREE.Group(); a.forEach(x => g.add(x)); scene.add(g); return g; };
  const temps = new Set(); S.temp = x => { temps.add(x); return x; };                 // things that fly by and drop themselves: clearTime takes them along when they are still on their way
  S.drop = x => { if (!x) return; temps.delete(x); x.removeFromParent(); };

  // ---------------------------------------------------------------- sky, light, weather
  const skyU = { top: { value: C(0x2f8fe6) }, mid: { value: C(0x8fd3ff) }, low: { value: C(0xfff0c8) }, sunC: { value: C(0xfff6d8) }, dir: { value: v3(.3, .5, -.8).normalize() }, stars: { value: 0 }, t: { value: 0 }, size: { value: .045 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec3 vD; uniform vec3 top, mid, low, sunC, dir; uniform float stars, t, size;\nfloat h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }\nvoid main() { vec3 d = normalize(vD); float y = d.y; vec3 c = mix(low, mid, smoothstep(-.02, .22, y)); c = mix(c, top, smoothstep(.16, .75, y));\nfloat s = acos(clamp(dot(d, dir), -1., 1.)); c = mix(c, sunC, .16 * (1. - smoothstep(size * 4.6, size * 4.7, s))); c = mix(c, sunC, .28 * (1. - smoothstep(size * 2.3, size * 2.36, s))); c = mix(c, sunC, 1. - smoothstep(size, size * 1.04, s));\nif (stars > 0. && y > 0.) { vec2 q = vec2(atan(d.x, d.z) * 26., y * 34.); vec2 i = floor(q), f = fract(q) - .5; float r = h(i); float tw = .6 + .4 * sin(t * (1. + r * 3.) + r * 40.); c += stars * step(.86, r) * tw * (1. - smoothstep(.02, .07 + .06 * h(i + 7.), length(f + (vec2(h(i + 3.), h(i + 9.)) - .5) * .6))) * smoothstep(0., .25, y); }\ngl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}" }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); S.skyMesh = sky;
  // q: top, mid, low, sunC (colours), dir [x,y,z] where the sun stands, light, power, amb, ground, ambP, fog [colour, from, to], stars, size
  S.weather = (q, dur = 0) => { if (window.skin && skin.sky) q = skin.sky(q);
    const set = k => { const L = (c, v) => c.lerp(C(v), k); if (q.top !== undefined) L(skyU.top.value, q.top); if (q.mid !== undefined) L(skyU.mid.value, q.mid); if (q.low !== undefined) L(skyU.low.value, q.low); if (q.sunC !== undefined) L(skyU.sunC.value, q.sunC); if (q.stars !== undefined) skyU.stars.value = lerp(skyU.stars.value, q.stars, k); if (q.size) skyU.size.value = lerp(skyU.size.value, q.size, k);
      if (q.light !== undefined) L(sun.color, q.light); if (q.power !== undefined) sun.intensity = lerp(sun.intensity, q.power, k); if (q.amb !== undefined) L(hemi.color, q.amb); if (q.ground !== undefined) L(hemi.groundColor, q.ground); if (q.ambP !== undefined) hemi.intensity = lerp(hemi.intensity, q.ambP, k);
      if (q.dir) { const d = v3(...q.dir).normalize(); skyU.dir.value.lerp(d, k).normalize(); S.sunDir.copy(q.lightDir ? v3(...q.lightDir).normalize() : v3(d.x, Math.max(.45, d.y), d.z).normalize()); } if (q.fog) { if (!scene.fog) scene.fog = new THREE.Fog(q.fog[0], q.fog[1], q.fog[2]); L(scene.fog.color, q.fog[0]); scene.fog.near = lerp(scene.fog.near, q.fog[1], k); scene.fog.far = lerp(scene.fog.far, q.fog[2], k); } };
    if (!dur) return set(1); let last = 0; return S.tween(dur, (t, raw) => { const k = raw >= 1 ? 1 : clamp((raw - last) / (1 - last || 1), 0, 1); last = raw; set(k); }, Ease.lin);
  };
  S.sunDir = v3(.4, .8, .45).normalize(); const focus = v3(); let reach = 14;
  // where the shadows are sharp: the middle and the radius
  S.lit = (x, y, z, r = 14) => { focus.set(x, y, z); reach = r; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 120; c.updateProjectionMatrix(); };
  S.lit(0, 0, 0, 14);

  // ---------------------------------------------------------------- water: painted ripples that keep shadows
  S.water = (q = {}) => {
    const U = { uT: { value: 0 }, uDeep: { value: C(q.deep || 0x0f6fb8) }, uSh: { value: C(q.shallow || 0x2fb7d9) }, uFoam: { value: C(q.foam || 0xe9fdff) }, uK: { value: q.scale || .55 }, uLine: { value: q.line === undefined ? .018 : q.line }, uAmp: { value: q.amp === undefined ? .07 : q.amp }, uRing: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFlow: { value: new THREE.Vector2(...(q.flow || [0, 0])) }, uNear: { value: q.near || 10 }, uFar: { value: q.far || 70 } };
    const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, transparent: q.opacity !== undefined, opacity: q.opacity === undefined ? 1 : q.opacity });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uT, uAmp;").replace("#include <begin_vertex>", "vec3 transformed = position; vec4 w0 = modelMatrix * vec4(position, 1.); transformed.z += uAmp * (sin(w0.x * .9 + uT * 1.3) + sin(w0.z * 1.2 - uT * 1.1 + w0.x * .4)); vW = w0.xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uT, uK, uNear, uFar; uniform float uLine; uniform vec3 uDeep, uSh, uFoam; uniform vec4 uRing[16]; uniform vec2 uFlow;\nvec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }\nfloat cell(vec2 p, float t) { vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = h2(i + g); o = .5 + .42 * sin(t + 6.2831 * o); vec2 r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }")
        .replace("#include <color_fragment>", "#include <color_fragment>\nvec2 wp = vW.xz - uFlow * uT; float far0 = length(vW.xz - cameraPosition.xz); float c1 = cell(wp * uK, uT * .7), c2 = cell(wp * uK * .37 + 9., uT * .4);\nvec3 wc = mix(uSh, uDeep, smoothstep(uNear, uFar, far0)); wc = mix(wc, uDeep, .35 * smoothstep(.25, .0, c2)); float l = (1. - smoothstep(uLine, uLine + .035, c1)) * (1. - smoothstep(18., 60., far0)); wc = mix(wc, uFoam, l * .5); wc = mix(wc, uFoam, .55 * (1. - smoothstep(.0, .035, abs(c2 - .5))) * smoothstep(14., 60., far0) * .5);\nfor (int i = 0; i < 16; i++) { vec4 q = uRing[i]; if (q.w <= 0.) continue; float d = length(vW.xz - q.xy) - q.z - .05 * sin(uT * 3. + atan(vW.z - q.y, vW.x - q.x) * 5.); wc = mix(wc, uFoam, q.w * (1. - smoothstep(.05, .08, abs(d - .06)))); wc = mix(wc, uFoam, q.w * .6 * (1. - smoothstep(.03, .05, abs(d - .3 - .1 * sin(uT * 1.6))))); }\ndiffuseColor.rgb = wc;");
    };
    const w = new THREE.Mesh(new THREE.PlaneGeometry(q.size || 300, q.size || 300, q.seg || 100, q.seg || 100), m); w.rotation.x = -Math.PI / 2; w.position.set(...(q.at || [0, 0, 0])); w.receiveShadow = true; scene.add(w);
    w.U = U; w.ring = (i, x, z, r, k = 1) => U.uRing.value[i].set(x, z, r, k); w.height = (x, z) => w.position.y + U.uAmp.value * (Math.sin(x * .9 + S.t * 1.3) + Math.sin(z * 1.2 - S.t * 1.1 + x * .4)); S.on(() => { U.uT.value = S.t; }); return w;
  };

  // ---------------------------------------------------------------- time: frames, tweens, slow motion
  const sore = new Set(); S.safe = (f, ...a) => { try { return f(...a); } catch (e) { const m = String(e && e.message); if (!sore.has(m)) { sore.add(m); console.error(e); } } };      // one mistake must not stop the whole picture: it is told once, the rest goes on
  const frames = new Set(), tweens = new Set(), waits = new Set(); let slowK = 1, slowTo = 0, hold = 0;
  S.on = f => { frames.add(f); return () => frames.delete(f); };
  S.tween = (dur, fn, e = Ease.io, delay = 0) => new Promise(done => { tweens.add({ t: -delay, dur, fn, e, done }); });
  S.wait = s => new Promise(done => waits.add({ t: s, done }));
  const asks = new Set(); S.until = f => new Promise(done => asks.add({ f, done }));                 // goes on when f() is true; like wait and tween it is forgotten by clearTime
  S.soon = (s, f) => { S.wait(s).then(f); };
  S.slow = (k, secs) => { slowK = k; slowTo = S.real + secs; }; S.freeze = secs => { hold = Math.max(hold, secs); };
  S.clearTime = () => { tweens.clear(); waits.clear(); asks.clear(); for (const x of temps) x.removeFromParent(); temps.clear(); slowK = 1; hold = 0; };

  // ---------------------------------------------------------------- the camera
  const view = { p: v3(0, 3, 8), a: v3(0, 1, 0), f: 42 }, goal = { p: v3(0, 3, 8), a: v3(0, 1, 0), f: 42, r: .5 }; let shake = 0, kick = 0, roll = 0, off = [0, 0], offTo = [0, 0], drift = 0;
  S.view = view; S.goal = goal;
  S.cut = (p, a, f) => { jump = true; goal.p.set(...p); goal.a.set(...a); if (f) goal.f = f; view.p.copy(goal.p); view.a.copy(goal.a); view.f = goal.f; };
  S.glide = (p, a, f, r = .5) => { goal.p.set(...p); goal.a.set(...a); if (f) goal.f = f; goal.r = r; };
  // S.eye = [from, to, fov] holds the camera still (for looking at details while testing); null lets it go
  // S.need: half of the width (in metres, where the camera looks) that has to be in the picture, whatever the shape of the window. 0: no such wish
  S.need = 0;
  S.shake = k => { shake = Math.max(shake, k); }; S.punch = k => { kick = Math.max(kick, k); }; S.roll = k => { roll = k; }; S.handheld = k => { drift = k; };
  S.offset = (x, y, now) => { offTo = [x, y]; if (now) { off = [x, y]; jump = true; } };      // moves the picture sideways (part of the screen), to make room for a panel
  // S.keep = { x0, y0, x1, y1, pts }: these points of the scene stay inside this part of the picture (0 to 1): the view gets wider and moves aside until they do. It changes nothing when they are inside anyway
  S.keep = null; const keep = { k: 1, x: 0, y: 0, K: 1, X: 0, Y: 0 }; let jump = true; S.kept = keep;
  const keepIn = (raw, t) => {
    const q = S.keep; let k = 1, x = 0, y = 0;
    if (q && q.pts.length) {
      cam.updateMatrixWorld(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of q.pts) { P3.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = Math.max(.1, -P3.z) * 2 * t, u = P3.x / z / cam.aspect, v = -P3.y / z; a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); }
      k = Math.min(3, Math.max(1, (b - a) / (q.x1 - q.x0), (d - c) / (q.y1 - q.y0))); const fit = (o, lo, hi) => lo > hi ? (lo + hi) / 2 - o : Math.min(hi, Math.max(lo, o)) - o; x = fit(off[0], .5 + b / k - q.x1, .5 + a / k - q.x0); y = fit(off[1], .5 + d / k - q.y1, .5 + c / k - q.y0);
    }
    // small movements (a boat on the waves, a hop) do not pull at the picture
    if (jump || !q || k > keep.K || k < keep.K * .94 || Math.abs(x - keep.X) > .006 || Math.abs(y - keep.Y) > .01) { keep.K = k; keep.X = x; keep.Y = y; } const e = jump ? 1 : ease(raw, .28); jump = false; keep.k += (keep.K - keep.k) * e; keep.x += (keep.X - keep.x) * e; keep.y += (keep.Y - keep.y) * e;
  };
  S.screen = p => { const q = P3.copy(p).project(cam); return { x: (q.x + 1) / 2 * S.cw, y: (1 - q.y) / 2 * S.ch, on: q.z < 1 }; };

  // ---------------------------------------------------------------- sparks and bits
  const POOLS = {}; const bitGeo = {
    dot: () => new THREE.CircleGeometry(.5, 14), star: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + Math.PI / 2, r = i % 2 ? .24 : .55; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }, bit: () => new THREE.PlaneGeometry(.7, .45), drop: () => { const s = new THREE.Shape(); s.moveTo(0, .7); s.bezierCurveTo(.1, .3, .4, .1, .4, -.15); s.bezierCurveTo(.4, -.6, -.4, -.6, -.4, -.15); s.bezierCurveTo(-.4, .1, -.1, .3, 0, .7); return new THREE.ShapeGeometry(s); },
    puff: () => new THREE.SphereGeometry(.5, 12, 9), ring: () => new THREE.RingGeometry(.4, .5, 32), line: () => new THREE.PlaneGeometry(.12, 1), heart: () => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.9, .1, -.45, .75, 0, .25); s.bezierCurveTo(.45, .75, .9, .1, 0, -.5); return new THREE.ShapeGeometry(s); } };
  function pool(kind) {
    if (POOLS[kind]) return POOLS[kind]; const n = 500, solid = kind === "puff", m = new THREE.InstancedMesh(bitGeo[kind](), solid ? S.toon(0xffffff, { rim: .1 }) : new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, fog: false }), n); m.count = 0; m.frustumCulled = false; m.renderOrder = solid ? 0 : 6; m.setColorAt(0, C(0xffffff)); scene.add(m); return POOLS[kind] = { m, list: [], solid, kind };
  }
  // q: n, at [x,y,z] or V3, v (speed), up, dir, spread, g (gravity), life, size, colors, kind, drag, grow, spin, floor
  S.burst = (kind, at, q = {}) => {
    const P = pool(kind), a = at.isVector3 ? at : P3.set(...at), cols = (q.colors || [0xffffff]).map(c => C(c));
    for (let i = 0; i < (q.n || 12); i++) {
      if (P.list.length >= 500) P.list.shift(); const th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1)), v = (q.v === undefined ? 3 : q.v) * rnd(.45, 1), s = (q.size || .16) * rnd(.65, 1.25), sp = q.spread || 0; const d = q.dir ? [q.dir[0] + rnd(-1, 1) * (q.fan === undefined ? .35 : q.fan), q.dir[1] + rnd(-1, 1) * (q.fan === undefined ? .35 : q.fan), q.dir[2] + rnd(-1, 1) * (q.fan === undefined ? .35 : q.fan)] : [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
      P.list.push({ x: a.x + rnd(-sp, sp), y: a.y + rnd(-sp, sp) * (q.flat ? 0 : 1), z: a.z + rnd(-sp, sp), vx: d[0] * v, vy: d[1] * v + (q.up || 0), vz: d[2] * v, g: q.g === undefined ? 9 : q.g, drag: q.drag || 0, t: 0, life: (q.life || .8) * rnd(.7, 1.15), s, grow: q.grow || 0, a: rnd(0, TAU), w: rnd(-1, 1) * (q.spin === undefined ? 6 : q.spin), b: rnd(0, TAU), c: cols[i % cols.length], floor: q.floor, flatOn: q.flatOn, stretch: q.stretch || 0 });
    }
  };
  S.puff = (at, q = {}) => S.burst("puff", at, Object.assign({ n: 7, v: 1.2, g: -1.2, life: .55, size: .26, colors: [0xfff4e4, 0xf3dfc4], drag: 3, spin: 0 }, q));
  S.pow = (at, k = 1, colors = [0xffffff, 0xffc23d, 0xff7a1a]) => { S.burst("star", at, { n: Math.round(9 * k), v: 4.5 * k, size: .2 * k, life: .55, g: 4, colors }); S.burst("ring", at, { n: 1, v: 0, size: .5 * k, grow: 7 * k, life: .32, g: 0, spin: 0, colors: [0xffffff] }); };
  S.splash = (at, k = 1) => { S.burst("drop", at, { n: Math.round(16 * k), v: 1.6 * k, up: 3.4 * k, g: 11, size: .13 * k, life: .8, colors: [0xffffff, 0xbdf0ff, 0x6fd3f2], spin: 0 }); S.burst("ring", [at.x === undefined ? at[0] : at.x, (at.y === undefined ? at[1] : at.y) + .03, at.z === undefined ? at[2] : at.z], { n: 2, v: 0, size: .5 * k, grow: 2.6 * k, life: .9, g: 0, spin: 0, flatOn: 1, colors: [0xffffff, 0xd8f7ff] }); };
  S.confetti = (at, n = 70, k = 1) => S.burst("bit", at, { n, v: 5 * k, up: 5 * k, g: 6, drag: 1.4, life: 2.6, size: .19, spin: 10, colors: [0xff4fa3, 0x35c8ff, 0xffc23d, 0x57d16b, 0xffffff, 0xff7a1a] });
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), flatQ = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -Math.PI / 2), Z = v3(0, 0, 1);
  function sparks(dt) {
    for (const k in POOLS) {
      const P = POOLS[k], L = P.list, m = P.m; let n = 0;
      for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > L[i].life) L.splice(i, 1);
      for (const p of L) {
        const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.w *= .5; }
        const u = p.t / p.life, s = Math.max(.0001, (p.s + p.grow * p.t) * (p.grow ? 1 : u < .12 ? u / .12 : 1 - smooth(.55, 1, u)));
        if (P.solid) qa.identity(); else if (p.flatOn) qa.copy(flatQ); else if (P.kind === "bit") qa.setFromEuler(EU.set(p.a, p.b, p.a * .7)); else { if (P.kind === "line" && Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz) > .3) { const e = cam.matrixWorld.elements; p.a = Math.atan2(p.vx * e[4] + p.vy * e[5] + p.vz * e[6], p.vx * e[0] + p.vy * e[1] + p.vz * e[2]) - Math.PI / 2; } qa.copy(cam.quaternion); qa.multiply(qb.setFromAxisAngle(Z, p.a)); }
        S3.setScalar(s); if (p.stretch) S3.y = s * (1 + p.stretch); m.setMatrixAt(n, M4.compose(P3.set(p.x, p.y, p.z), qa, S3)); m.setColorAt(n, p.c); n++;
      }
      m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } if (P.kind === "ring") m.material.opacity = .9;
    }
  }

  // ---------------------------------------------------------------- writing in the scene
  S.text = (str, q = {}) => {                            // a sign that always faces the camera
    const c = document.createElement("canvas"), g = c.getContext("2d"), px = q.px || 72; let sp = null; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const draw = (s, col) => { const f = px + "px Lalezar, 'Segoe UI', Tahoma, sans-serif"; g.font = f; const w = Math.ceil(g.measureText(s).width + px * (q.pill ? 1.1 : .6)), h = Math.ceil(px * 1.5); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; t.dispose(); } g.clearRect(0, 0, w, h); g.font = f; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = /^[\d+\-−×x.:% ]+$/.test(s) ? "ltr" : "rtl"; g.lineJoin = "round";
      if (q.pill) { g.fillStyle = "#2b1206"; g.beginPath(); g.roundRect(2, px * .16, w - 4, px * 1.18, px * .5); g.fill(); g.fillStyle = col; g.fillText(s, w / 2, px * .8); } else { g.strokeStyle = q.stroke || "#2b1206"; g.lineWidth = px * .24; g.strokeText(s, w / 2, px * .78); g.fillStyle = col; g.fillText(s, w / 2, px * .78); } t.needsUpdate = true; if (sp) sp.scale.set((q.h || .4) * w / h, q.h || .4, 1); };
    draw(str, q.color || "#fff4e4"); sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: q.top ? false : true, depthWrite: false, fog: false, sizeAttenuation: !q.fixed })); sp.scale.set((q.h || .4) * c.width / c.height, q.h || .4, 1); sp.renderOrder = 9; sp.write = (s, col) => { if (sp.__s === s + col) return; sp.__s = s + col; draw(s, col || q.color || "#fff4e4"); }; if (q.at) sp.position.set(...q.at); if (q.to !== null) (q.to || scene).add(sp); return sp;
  };
  let glowTex = null; S.glow = (color, w, h, at, q = {}) => { if (!glowTex) glowTex = S.tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.55)"); r.addColorStop(.6, "rgba(255,255,255,.14)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const mt = { map: glowTex, color, transparent: true, opacity: q.k === undefined ? .7 : q.k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }, m = q.flat ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(Object.assign(mt, { side: THREE.DoubleSide }))) : new THREE.Sprite(new THREE.SpriteMaterial(mt)); m.scale.set(w, h, 1); if (q.flat) m.rotation.set(...q.flat); m.position.set(...at); m.renderOrder = 4; if (q.to !== null) (q.to || scene).add(m); return m; };   // soft light around lamps
  S.rise = (str, at, color = "#ffc23d", h = .55, dur = 1.1) => { const s = S.temp(S.text(str, { color, h, at: at.isVector3 ? at.toArray() : at, top: true })), y = s.position.y, w = s.scale.clone(); S.tween(dur, (t, r) => { s.position.y = y + t * h * 2; const k = r < .15 ? Ease.back(r / .15) : 1; s.scale.set(w.x * k, w.y * k, 1); s.material.opacity = 1 - smooth(.65, 1, r); }, Ease.out).then(() => { S.drop(s); s.material.map.dispose(); s.material.dispose(); }); return s; };

  // ---------------------------------------------------------------- a rope (fishing line, rod, whip): r.set([points]) every frame
  S.rope = (n, r, q = {}) => {
    const m = 6, P = new Float32Array((n + 1) * m * 3), N = new Float32Array((n + 1) * m * 3), I3 = [], g = new THREE.BufferGeometry(), t = v3(), sd = v3(), up = v3(), rad = i => typeof r === "number" ? r : lerp(r[0], r[1], i / n); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I3.push(a, a + m, b, b, a + m, b + m); }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(N, 3); pa.setUsage(THREE.DynamicDrawUsage); g.setAttribute("position", pa); g.setAttribute("normal", na); g.setAttribute("aN", na); g.setIndex(I3); const o = new THREE.Mesh(g, S.toon(q.color === undefined ? 0xfff4e4 : q.color, { rim: 0 })); o.frustumCulled = false; o.castShadow = q.cast !== false; if (q.ink !== 0) { const k = new THREE.Mesh(g, S.ink(q.ink || .6)); k.frustumCulled = false; o.add(k); }
    o.set = pts => { for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; t.copy(b).sub(a).normalize(); sd.set(-t.z, 0, t.x); if (sd.lengthSq() < 1e-5) sd.set(1, 0, 0); sd.normalize(); up.crossVectors(sd, t); for (let j = 0; j < m; j++) { const w = j / m * TAU, c = Math.cos(w), e = Math.sin(w), k = (i * m + j) * 3, x = sd.x * c + up.x * e, y = sd.y * c + up.y * e, z = sd.z * c + up.z * e, R = rad(i); N[k] = x; N[k + 1] = y; N[k + 2] = z; P[k] = pts[i].x + x * R; P[k + 1] = pts[i].y + y * R; P[k + 2] = pts[i].z + z * R; } } pa.needsUpdate = na.needsUpdate = true; };
    o.pts = Array.from({ length: n + 1 }, () => v3()); (q.to || scene).add(o); return o;
  };
  // a little bar in the scene that always looks at the camera: set(0 … 1, colour)
  S.gauge = (w = 1, h = .16, color = "#57d16b", to) => {
    const g = new THREE.Group(), rr = (a, b) => { const sh = new THREE.Shape(), r = b / 2, x = -a / 2, y = -b / 2; sh.moveTo(x + r, y); sh.lineTo(x + a - r, y); sh.absarc(x + a - r, y + r, r, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(x + r, y + b); sh.absarc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5, false); return new THREE.ShapeGeometry(sh, 8); }, mk = (geo, c, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false })); m.renderOrder = o; g.add(m); return m; };
    mk(rr(w + h * .55, h * 1.6), INK, 10); const f = mk(new THREE.PlaneGeometry(1, h).translate(.5, 0, 0), color, 11); f.position.x = -w / 2; g.set = (v, c) => { f.scale.x = Math.max(.001, clamp(v, 0, 1) * w); if (c) f.material.color.set(c); }; g.set(1); (to || scene).add(g); g.stop = S.on(() => { if (!g.parent) return g.stop(); g.parent.getWorldQuaternion(QU).invert(); g.quaternion.copy(QU.multiply(cam.quaternion)); }); return g;
  };

  // ---------------------------------------------------------------- figures: the characters of mochi.js on bones. Games say where hands and feet go as if everybody had
  // long limbs and a small head (the figures were like that at first: shoulders at .74 m, arms of .4 m, a head from .77 to 1.49 m). `update` turns that into what a small
  // creature with a big head can do: hands go as far from its own shoulder, around the head and the belly. b.put("aR", x, y, z) instead of b.set(…) = exactly there.
  const MO = typeof Mochi !== "undefined" ? Mochi : window.Mochi, FACES = typeof Faces !== "undefined" ? Faces : window.Faces;
  const B = { body: 0, head: 1, uaL: 2, laL: 3, hL: 4, uaR: 5, laR: 6, hR: 7, ulL: 8, llL: 9, fL: 10, ulR: 11, llR: 12, fR: 13 };
  const U = 1.34 / 636, PELVIS = 95 * U, NECK = 240 * U, SHX = 111 * U, SHY = 206 * U, ELB = 62 * U, ARM = 118 * U, HIPX = 80 * U, HIPY = 105 * U, FOOT = 38 * U, LEG = HIPY - FOOT;
  const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  // where the bones are while the arms hang: the clothes are made for that
  const CHEST = .35, restFor = far => { const up = far * (1 + CHEST); const L = Array.from({ length: 14 }, () => new THREE.Matrix4()), put = (i, x, y, z, a = 0, l = 1) => L[i].compose(v3(x, y, z), new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), a), v3(1, l, 1)).invert(), r = Math.SQRT1_2; put(0, 0, PELVIS + far, 0); put(1, 0, NECK + up, 0); for (const [s, a, l] of [[1, 2, 8], [-1, 5, 11]]) { put(a, s * SHX, SHY + up, 0, s * Math.PI / 4, ELB); put(a + 1, s * (SHX + ELB * r), SHY + up - ELB * r, 0, s * Math.PI / 4, ARM - ELB); put(a + 2, s * (SHX + ARM * r), SHY + up - ARM * r, 0, s * Math.PI / 4); put(l, s * HIPX, HIPY + far, 0, 0, LEG + far); put(l + 1, s * HIPX, HIPY + far, 0, 0, LEG + far); put(l + 2, s * HIPX, FOOT, 0); } return L; }, REST = restFor(0);
  function figureGeo(mo) {
    const n = mo.n, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), K = new Float32Array(n * 3), w = MO.weights(mo), nm = new THREE.BufferAttribute(mo.N, 3); for (let i = 0; i < n * 3; i++) P[i] = mo.P[i] * U; for (let i = 0; i < n; i++) { K[i * 3] = LIN[mo.C[i * 4]]; K[i * 3 + 1] = LIN[mo.C[i * 4 + 1]]; K[i * 3 + 2] = LIN[mo.C[i * 4 + 2]]; }
    g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", nm); g.setAttribute("aN", nm); g.setAttribute("color", new THREE.BufferAttribute(K, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(w.I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(w.W, 4)); g.setIndex(new THREE.BufferAttribute(mo.F, 1)); return g;
  }
  const lipGeo = new Map(), lips = mo => { const k = mo.shape + mo.low; let g = lipGeo.get(k); if (!g) { const q = MO.patch(mo.shape, 14, 11, mo.low); g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(q.P.map((v, i) => v * U - (i % 3 === 1 ? NECK : 0)), 3)); g.setAttribute("uv", new THREE.BufferAttribute(q.U, 2)); g.setIndex(new THREE.BufferAttribute(q.F, 1)); lipGeo.set(k, g); } return g; };
  const KEYS = 27, I = { hx: 0, hy: 1, hz: 2, lx: 3, ly: 4, lz: 5, nx: 6, ny: 7, nz: 8, aL: 9, aR: 12, fL: 15, fR: 18, pL: 21, pR: 22, sq: 23, top: 24, xL: 25, xR: 26 };      // xL, xR: 1 = this hand goes exactly where it was told
  const STAND = [0, .42, 0, 0, 0, 0, 0, 0, 0, .3, .42, .03, -.3, .42, .03, .115, .08, 0, -.115, .08, 0, 0, 0, 1, 0, 0, 0];
  const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _e = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), DOWN = v3(0, -1, 0), ONE = v3(1, 1, 1);
  class Figure {
    constructor(q) {
      this.look = q.look === undefined || q.look === null ? 0 : q.look; this.color = q.color || "#ff4fa3"; const mo = this.model = MO.model(this.look, { dye: q.dye || "", tall: q.tall || 0 }), sh = MO.SHAPE[mo.shape], up = this.up = (q.tall || 0) * U;      // tall: so many units longer legs, and a longer chest (the dressing game)
       this.hs = [sh[0] * U, sh[1] * U, sh[2] * U]; this.hc = sh[5] * U - NECK; this.tall = mo.top * U; this.crownY = this.tall - up * (1 + CHEST) - sh[5] * U;      // crownY: from the middle of the head to the top of the hat
      this.root = new THREE.Group(); const g = figureGeo(mo); this.mat = Array.from({ length: 14 }, () => new THREE.Bone()); this.sk = new THREE.Skeleton(this.mat, up ? restFor(up) : REST); this.grip = { L: new THREE.Matrix4(), R: new THREE.Matrix4() };
      const mk = m => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = "detached"; s.bind(this.sk, new THREE.Matrix4()); s.frustumCulled = false; this.root.add(s); return s; }; this.mesh = mk(S.paint); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.line = mk(S.ink(.75));
      this.fc = document.createElement("canvas"); this.fc.width = MO.MW; this.fc.height = MO.MH; this.ft = new THREE.CanvasTexture(this.fc); this.ft.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 4; this.ft.premultiplyAlpha = true; this.fm = new THREE.Mesh(lips(mo), new THREE.MeshBasicMaterial({ map: this.ft, transparent: true, premultipliedAlpha: true, depthWrite: false })); this.fm.matrixAutoUpdate = false; this.fm.renderOrder = 1; this.fm.frustumCulled = false; this.root.add(this.fm);
      this.p = Float32Array.from(STAND); this.q = Float32Array.from(STAND); this.rate = .07; this.t = rnd(0, 20); this.mood = "happy"; this.moodTo = 0; this.act = Acts.idle; this.head = v3(); this.hands = { L: v3(), R: v3() }; this.handQ = { L: null, R: null }; this.held = []; this.size = q.size || 1; this.root.scale.setScalar(this.size); this.talk = 0; this.paintFace(); (q.to || scene).add(this.root); if (q.at) this.root.position.set(...q.at); if (q.turn) this.root.rotation.y = q.turn; crew.add(this); if (q.name) this.tag(q.name); this.update(.001);
    }
    paintFace() { MO.mouth(this.fc.getContext("2d"), this.model.o.m, this.faceNow || this.mood, this.model.skin); this.ft.needsUpdate = true; }
    feel(mood, secs) { this.mood = mood; this.moodTo = secs ? S.t + secs : 0; this.faceNow = null; this.paintFace(); return this; }
    base(mood) { this.rest = mood; if (!this.moodTo) this.feel(mood); return this; }
    set(k, ...v) { const i = I[k]; for (let j = 0; j < v.length; j++) this.q[i + j] = v[j]; if (k === "aL") this.q[25] = 0; else if (k === "aR") this.q[26] = 0; return this; }
    put(k, ...v) { this.set(k, ...v); this.q[k === "aL" ? 25 : 26] = 1; return this; }
    reset() { this.q.set(STAND); return this; }
    snap() { this.p.set(this.q); return this; }
    tag(name, color, h = .3) { if (this.name) S.drop(this.name); this.name = S.text(name, { pill: true, color: color || this.color, h, top: true, to: this.root }); this.name.position.y = Math.max(1.5, this.tall + .12) + h * .5; return this; }
    hold(obj, side = "R", at = [0, -.04, 0], turn = [0, 0, 0]) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.add(obj); obj.position.set(...at); obj.rotation.set(...turn); this.root.add(g); this.held.push({ g, b: B["h" + side], side }); return g; }
    letGo(g) { this.held = this.held.filter(h => h.g !== g); S.drop(g); }
    toLocal(v) { return this.root.worldToLocal(v); }
    remove() { crew.delete(this); S.drop(this.root); this.ft.dispose(); this.fm.material.dispose(); this.mesh.geometry.dispose(); }
    // a hand that would be inside the head or the belly goes to the outside
    around(e, s) {
      const [a, b, c] = this.hs, m = .075; _e.copy(e).sub(this.head).applyQuaternion(_q3); let x = _e.x / (a + m), y = _e.y / (b + m), z = _e.z / (c + m), f = Math.sqrt(x * x + y * y + z * z); if (f < 1) { if (Math.abs(x) < .15 && z < .3) _e.x += s * .12; f = Math.max(f, .12); _e.multiplyScalar(1 / f).applyQuaternion(_q2); e.copy(_e).add(this.head); }
      _e.copy(e).sub(_a).applyQuaternion(_q3.copy(_q).invert()); if (_e.y > -.16 && _e.y < .3) { x = _e.x / .36; z = _e.z / .27; f = Math.sqrt(x * x + z * z); if (f < 1) { f = Math.max(f, .15); _e.x /= f; _e.z /= f; e.copy(_e.applyQuaternion(_q)).add(_a); } } _q3.copy(_q2).invert();
    }
    update(dt) {
      this.t += dt; if (this.moodTo && S.t > this.moodTo) { this.moodTo = 0; this.mood = this.rest || "happy"; this.paintFace(); }
      if (this.act) this.act(this, this.t, dt); const k = this.rate ? ease(dt, this.rate) : 1, p = this.p, q = this.q; for (let i = 0; i < KEYS; i++) p[i] += (q[i] - p[i]) * k;
      const m = this.mat, sq = p[I.sq], wide = 1 / Math.sqrt(Math.max(.2, sq)); _q.setFromEuler(EU.set(p[3], p[4], p[5], "YXZ"));
      // sitting: both feet are in front of the body. Then the body is as high as it was told, standing it is lower because of the short legs
      const sit = smooth(.13, .24, Math.min(p[17], p[20]) - p[2]), up = p[1] - .42, old = (x, y, z) => v3(x * wide, y * sq, z * wide).applyQuaternion(_q).add(_c.set(p[0], p[1], p[2])), sL = old(.185, .32, 0), sR = old(-.185, .32, 0), oL = old(.1, -.02, 0), oR = old(-.1, -.02, 0);
      _a.set(p[0], lerp(PELVIS + this.up + (up < 0 ? up * .7 : up), p[1], sit), p[2]); m[B.body].matrixWorld.compose(_a, _q, _b.set(wide, sq, wide));
      const at = (x, y, z) => v3(x * wide, y * sq, z * wide).applyQuaternion(_q).add(_a), neck = at(0, NECK - PELVIS + this.up * CHEST, 0), hq = 1 + (sq - 1) * .5, hw = 1 + (wide - 1) * .5; _q2.setFromEuler(EU.set(p[6] * .85, p[7], p[8], "YXZ")).premultiply(_q); _q3.copy(_q2).invert(); this.head.set(0, this.hc * hq, 0).applyQuaternion(_q2).add(neck); m[B.head].matrixWorld.compose(neck, _q2, _b.set(hw, hq, hw)); this.fm.matrix.copy(m[B.head].matrixWorld); this.fm.matrixWorldNeedsUpdate = true;
      const limb = (s, e, la, lb, pole, u, l) => {
        _c.copy(e).sub(s); let d = _c.length() || .001; const full = la + lb, st = d > full ? d / full : 1, a = la * st, b = lb * st; _c.divideScalar(d); const x = clamp((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x)); _d.copy(pole).addScaledVector(_c, -pole.dot(_c)); if (_d.lengthSq() < 1e-6) _d.set(0, 0, 1); _d.normalize(); const j = v3().copy(s).addScaledVector(_c, x).addScaledVector(_d, h);
        for (const [bone, f, to] of [[u, s, j], [l, j, e]]) { const dir = v3().copy(to).sub(f), len = dir.length() || .001; dir.divideScalar(len); QU.setFromUnitVectors(DOWN, dir); m[bone].matrixWorld.compose(f, QU, _b.set(1, len, 1)); if (bone === l) m[l + 1].matrixWorld.compose(e, QU, ONE); }
      };
      const arm = (s, i, from, side, x, bone) => {
        const s0 = at(s * SHX, SHY - PELVIS + this.up * CHEST, 0), e = v3(p[i], p[i + 1], p[i + 2]), raw = _d.copy(e).clone(); if (x < .999) { e.sub(from); if (e.length() > .001) e.multiplyScalar(.95); e.add(s0); this.around(e, s); _d.copy(e).sub(s0); const l = _d.length(); if (l > .56) e.copy(s0).addScaledVector(_d, .56 / l); if (x > .001) e.lerp(raw, x); }
        this.hands[side].copy(e); limb(s0, e, ELB, ARM - ELB, v3(s * .7, -.5, -.6).applyQuaternion(_q), bone, bone + 1); if (this.handQ[side]) this.grip[side].compose(e, this.handQ[side], ONE); else this.grip[side].copy(m[bone + 2].matrixWorld);
      };
      arm(1, 9, sL, "L", p[25], B.uaL); arm(-1, 12, sR, "R", p[26], B.uaR);
      const leg = (s, i, from, tilt, bone) => {
        const h = at(s * HIPX, HIPY - PELVIS, 0), rise = p[i + 1] - .08, y = FOOT + (up > 0 ? Math.min(rise, up) + Math.max(0, rise - up) * .6 : rise * .6), f = v3(p[0] * .6 + (p[i] - p[0] * .6 - s * .115) * .8 + s * HIPX, y, p[2] * .6 + (p[i + 2] - p[2] * .6) * .55);
        if (sit > 0) { _d.set(p[i], p[i + 1], p[i + 2]).sub(from); const l = _d.length() || 1; _d.multiplyScalar(Math.max(LEG, l * .42) / l); _d.x *= .5; f.lerp(_d.add(h), sit); }
        const d = v3().copy(f).sub(h), len = d.length() || .001; d.divideScalar(len); QU.setFromUnitVectors(DOWN, d); m[bone].matrixWorld.compose(h, QU, _b.set(1, len, 1)); m[bone + 1].matrixWorld.copy(m[bone].matrixWorld); const pitch = Math.atan2(d.z, -d.y); m[bone + 2].matrixWorld.compose(f, QU.setFromEuler(EU.set(tilt - pitch * lerp(.25, .85, sit), s * .1, 0)), ONE);
      };
      leg(1, 15, oL, p[21], B.ulL); leg(-1, 18, oR, p[22], B.ulR);
      for (const h of this.held) { h.g.matrix.copy(h.b === B.hL ? this.grip.L : h.b === B.hR ? this.grip.R : m[h.b].matrixWorld); h.g.matrixWorldNeedsUpdate = true; }
    }
  }
  const crew = new Set(); S.crew = crew; S.figure = q => new Figure(q);
  // ways to move: each writes where the body wants to be, the figure follows softly
  const Acts = S.Acts = {
    idle(b, t) { b.reset(); b.q[1] = .42 + Math.sin(t * 2.2) * .008; b.q[10] += Math.sin(t * 2.2) * .012; b.q[13] += Math.sin(t * 2.2 + .6) * .012; b.q[8] = Math.sin(t * .8) * .05; b.q[7] = Math.sin(t * .47) * .22; },
    ready(b, t) { b.reset(); const s = Math.abs(Math.sin(t * 5)); b.q[1] = .38 + s * .03; b.q[3] = .12; b.set("aL", .28, .6, .16).set("aR", -.28, .6, .16); },
    cheer(b, t) { b.reset(); const j = Math.abs(Math.sin(t * 7)); b.q[1] = .42 + j * .2; b.set("fL", .13, .08 + j * .2, 0).set("fR", -.13, .08 + j * .2, 0); b.set("aL", .3 + Math.sin(t * 14) * .05, 1.12 + j * .15, .05).set("aR", -.3 + Math.sin(t * 14 + 1) * .05, 1.12 + j * .15, .05); b.q[6] = -.15; b.q[23] = 1 + (j - .5) * .1; },
    dance(b, t) { b.reset(); const s = Math.sin(t * 7), c = Math.cos(t * 7); b.q[0] = s * .07; b.q[1] = .4 + Math.abs(c) * .05; b.q[4] = s * .35; b.q[5] = -s * .12; b.set("aL", .34, .72 + s * .22, .16).set("aR", -.34, .72 - s * .22, .16); b.set("fL", .13, .08 + Math.max(0, s) * .1, 0).set("fR", -.13, .08 + Math.max(0, -s) * .1, 0); b.q[8] = s * .16; },
    clap(b, t) { b.reset(); const k = Math.abs(Math.sin(t * 9)); b.set("aL", .05 + k * .14, .72, .3).set("aR", -.05 - k * .14, .72, .3); b.q[1] = .41 + k * .015; },
    wave(b, t) { b.reset(); b.set("aR", -.36 + Math.sin(t * 9) * .09, 1.06, .1); b.q[8] = .1; },
    sad(b, t) { b.reset(); b.q[1] = .37; b.q[3] = .32; b.q[6] = .45; b.set("aL", .22, .26, .2).set("aR", -.22, .26, .2); b.q[8] = Math.sin(t * 1.4) * .05; },
    sit(b, t) { b.reset(); b.q[1] = .3 + Math.sin(t * 2) * .005; b.set("fL", .13, .08, .3).set("fR", -.13, .08, .3); b.set("aL", .2, .36, .24).set("aR", -.2, .36, .24); b.q[7] = Math.sin(t * .5) * .2; },
    think(b, t) { b.reset(); b.set("aR", -.08, .74, .28).set("aL", .1, .5, .22); b.q[6] = -.12; b.q[8] = -.12 + Math.sin(t * 1.3) * .03; },
    point(b, t) { b.reset(); b.set("aR", -.2, .72, .5); b.q[3] = .1; b.q[4] = .25; b.q[1] = .41 + Math.sin(t * 6) * .006; },
    walk(b, t, dt) { b.reset(); const w = b.t * (b.pace || 8), s = Math.sin(w), c = Math.cos(w); b.q[1] = .41 + Math.abs(c) * .03; b.q[3] = .06; b.set("fL", .11, .08 + Math.max(0, c) * .11, s * .2).set("fR", -.11, .08 + Math.max(0, -c) * .11, -s * .2); b.q[21] = -Math.max(0, c) * .4; b.q[22] = -Math.max(0, -c) * .4; b.set("aL", .27, .44, -s * .2).set("aR", -.27, .44, s * .2); b.q[4] = s * .12; },
    run(b, t) { b.reset(); const w = b.t * (b.pace || 14), s = Math.sin(w), c = Math.cos(w); b.q[1] = .4 + Math.abs(c) * .07; b.q[3] = .28; b.set("fL", .1, .1 + Math.max(0, c) * .24, s * .32).set("fR", -.1, .1 + Math.max(0, -c) * .24, -s * .32); b.q[21] = -Math.max(0, c) * .7; b.q[22] = -Math.max(0, -c) * .7; b.set("aL", .25, .56, -s * .28).set("aR", -.25, .56, s * .28); b.q[4] = s * .2; },
    fall(b, t) { b.reset(); b.q[3] = .5; b.set("aL", .42, 1 + Math.sin(t * 22) * .15, 0).set("aR", -.42, 1 + Math.sin(t * 22 + 2) * .15, 0); b.set("fL", .16, .2 + Math.sin(t * 20) * .1, -.1).set("fR", -.16, .2 - Math.sin(t * 20) * .1, -.1); },
  };

  // ---------------------------------------------------------------- people of the background: small and simple, of the same kind as the players. A list of parts for S.geo, about 1.15 high, sitting at y 0
  // hat: 0 red shemagh, 1 hijab, 2 curls, 3 white ghutra, 4 cap, 5 ponytail, 6 cook. up: arms in the air
  S.mini = (hat, shirt, skin, wear, up) => {
    const p = [[G.lathe([[0, 0], [.25, 0], [.28, .1], [.21, .34], [0, .43]], 14), shirt], [G.ball(.33, 14), skin, [0, .73, 0], null, [1.06, .97, 1]], [G.smile(.09, .09, .04), 0x7a1f1a, [0, .665, .31]]];
    for (const q of [-1, 1]) p.push([G.pill(.065, .16, 6), shirt, up ? [q * .29, .46, .02] : [q * .25, .27, .14], up ? [0, 0, -q * .8] : [.9, 0, -q * .4]], [G.ball(.078, 8), skin, up ? [q * .42, .6, .03] : [q * .19, .22, .29]]);
    // a hood: a ball that is open in front (open: half the angle of the hole), turned down a little for hair
    const hood = (r, open, c, y, z, down) => [G.lathe(Array.from({ length: 8 }, (_, i) => { const a = Math.PI + (open - Math.PI) * i / 7; return [Math.sin(a) * r + 1e-4, Math.cos(a) * r]; }), 16), c, [0, y, z], [Math.PI / 2 + down, 0, 0], [1.05, 1, .99]];
    if (hat === 0 || hat === 3) p.push(hood(.385, .83, hat ? 0xfffaf2 : (x, y, z) => (Math.floor((Math.atan2(x, z) + 4) * 2.55) + Math.floor(y * 9 + 50)) % 2 ? 0xe2453a : 0xfffaf2, .755, -.02, -.12), [G.torus(.31, .03, 18), 0x2b2329, [0, .95, -.05], [1.42, 0, 0]], [G.box(.52, .4, .1, .04), hat ? 0xf2ebe0 : 0xf4b7ae, [0, .46, -.25]]);
    if (hat === 1) p.push(hood(.385, .85, wear, .75, -.02, 0), [G.lathe([[.12, 0], [.3, .02], [.24, .17]], 14), wear, [0, .38, 0]]);
    if (hat === 2) p.push(hood(.37, 1.12, wear, .77, -.03, .42), ...[-2, -1, 0, 1, 2].map(i => [G.ball(.12, 8), wear, [Math.sin(i * .62) * .31, .82 + Math.cos(i * .62) * .24, .02]]));
    if (hat === 4) p.push([G.lathe([[.375, 0], [.36, .12], [.27, .24], [.13, .3], [0, .31]], 16), wear, [0, .82, -.02]], [G.box(.44, .05, .24, .02), wear, [0, .84, .4], [.16, 0, 0]]);
    if (hat === 5) p.push(hood(.37, 1.12, wear, .77, -.03, .42), [G.pill(.1, .24, 7), wear, [0, .98, -.4], [.9, 0, 0]]);
    if (hat === 6) p.push([G.cyl(.27, .27, .2, 16), 0xfffaf2, [0, 1.05, -.02]], [G.ball(.31, 14), 0xffffff, [0, 1.2, -.02], null, [1, .55, 1]]);
    return p;
  };
  // ---------------------------------------------------------------- a crowd: one drawing for everybody with the same thing on the head, hopping in the shader
  const FOLK = [["#ff9cc0", "#8fd0ff", "#ffc23d", "#8ee6c4", "#b9a1ff", "#ff8a70", "#a5e65c", "#6fe0ea", "#ff7a3d", "#f6f1ff"], ["#8447c4", "#19b3a6", "#ff5f8f", "#ffb01e", "#3f7ae0", "#7a4a2a", "#e23a4a", "#46a852", "#2f3a66", "#ffd7e6"]];
  S.crowd = (spots, q = {}) => {
    const U = { uT: { value: 0 }, uJ: { value: q.hop === undefined ? .06 : q.hop } }, m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), hop = "float ph = instanceMatrix[3][0] * 3.7 + instanceMatrix[3][2] * 5.1; transformed.y += abs(sin(uT * (5. + fract(ph) * 3.) + ph)) * uJ * step(.0, 1.); transformed.x += sin(uT * 2. + ph) * .03 * transformed.y;";
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uJ; attribute float who; attribute vec3 iSkin, iWear;").replace("#include <begin_vertex>", "#include <begin_vertex>\n" + hop).replace("#include <color_vertex>", "#include <color_vertex>\nvColor.xyz = color.xyz * (who > 2.5 ? iWear : who > 1.5 ? iSkin : who > .5 ? instanceColor.xyz : vec3(1.));"); };
    const I2 = new THREE.Group(), cols = q.colors || ["#ff4fa3", "#35c8ff", "#ffc23d", "#57d16b", "#ff7a3d", "#b07bff", "#fff4e4"], kinds = [[], [], [], [], [], []]; spots.forEach((p, i) => kinds[(i * 5 + Math.floor(rnd(0, 3))) % 6].push(p));
    kinds.forEach((L, hat) => {
      if (!L.length) return; const g = S.geo(S.mini(hat, 0xff00ff, 0x00ffff, 0xffff00, true)), c = g.attributes.color, who = new Float32Array(c.count); for (let i = 0; i < c.count; i++) { const [x, y, z] = [c.getX(i), c.getY(i), c.getZ(i)], k = x > .99 && y < .01 && z > .99 ? 1 : x < .01 && y > .99 && z > .99 ? 2 : x > .99 && y > .99 && z < .01 ? 3 : 0; who[i] = k; if (k) c.setXYZ(i, 1, 1, 1); } g.setAttribute("who", new THREE.BufferAttribute(who, 1)); g.deleteAttribute("aN");
      const M = new THREE.InstancedMesh(g, m, L.length), tint = FOLK.map(P => { const a = new Float32Array(L.length * 3); L.forEach((_, i) => { const k = C(pick(P)); a.set([k.r, k.g, k.b], i * 3); }); return new THREE.InstancedBufferAttribute(a, 3); }); g.setAttribute("iSkin", tint[0]); g.setAttribute("iWear", tint[1]); M.frustumCulled = false; L.forEach((p, i) => { M.setMatrixAt(i, matOf([p[0], p[1], p[2]], [0, p[3] || 0, 0], p[4] || rnd(.85, 1.1))); M.setColorAt(i, C(Array.isArray(cols) ? pick(cols) : cols)); }); I2.add(M);
    }); scene.add(I2);
    const heat = { now: U.uJ.value, rest: U.uJ.value }; S.on(dt => { U.uT.value = S.t; heat.now = lerp(heat.now, heat.rest, ease(dt, 1.2)); U.uJ.value = heat.now; }); I2.cheer = (k = .4) => { heat.now = Math.max(heat.now, k); }; I2.calm = k => { heat.rest = k; }; return I2;
  };

  // ---------------------------------------------------------------- things that stand around
  S.props = {
    trophy: (at, size = 1, to) => { const g = S.solid([[G.lathe([[0, 0], [.3, 0], [.3, .1], [.24, .14], [.12, .2], [.07, .34], [.09, .42], [.24, .52], [.36, .74], [.4, 1.02], [.37, 1.04], [.3, .8], [.18, .6], [0, .55]], 28), (x, y) => y < .12 ? 0x5a2f18 : y > 1 ? 0xfff0b0 : 0xffc23d], ...[1, -1].map(s => [G.torus(.17, .035, 16, Math.PI * 1.15), 0xffb01e, [s * .4, .84, 0], [0, 0, s > 0 ? -Math.PI / 2 - .25 : Math.PI / 2 - .25 + .2]]), [G.star(.13, .48, .05), 0xffffff, [0, .84, .37]]], { at, size, to }); S.on(() => { g.rotation.y = Math.sin(S.t * 1.3) * .5; }); return g; },
    palm: (x, y, z, s = 1, lean = .12) => {
      const parts = [], leaf = (len, w, droop) => { const n = 9, P = [], I3 = []; for (let i = 0; i <= n; i++) { const u = i / n, r = u * len, h = Math.sin(u * 1.9) * len * .3 - u * u * droop, ww = w * Math.sin(Math.min(1, u * 1.25 + .1) * Math.PI) ** .7 * (1 - u * .35) + .012; P.push(r, h - ww * .55, -ww, r, h, 0, r, h - ww * .55, ww); if (i < n) { const a = i * 3; I3.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } } const m = P.length / 3; for (let i = 0; i < m; i++) P.push(P[i * 3], P[i * 3 + 1] - .035, P[i * 3 + 2]); const k = I3.length; for (let i = 0; i < k; i += 3) I3.push(I3[i] + m, I3[i + 2] + m, I3[i + 1] + m); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I3); g.computeVertexNormals(); return g; };
      let px = 0, py = 0; for (let i = 0; i < 9; i++) { const a = i * lean * .45; parts.push([G.cyl(.105 - i * .004, .15 - i * .005, .44, 10), i % 2 ? 0xb67c47 : 0x9a6236, [px, py + .2, 0], [0, 0, -a]]); px += Math.sin(a) * .4; py += Math.cos(a) * .4; }
      for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + (i % 2) * .1, L = i % 2 ? 1.75 : 1.5; parts.push([leaf(L, .27, i % 2 ? 1.25 : .55), i % 2 ? [0x2f8f45, 0x55b95a] : [0x46a852, 0x86d46a], [px, py + .02, 0], [0, a, 0]]); } for (let i = 0; i < 6; i++) parts.push([G.ball(.1, 9), 0xd9822b, [px + Math.cos(i) * .16, py - .1 - (i % 2) * .1, Math.sin(i) * .16]]);
      const m = S.solid(parts, { at: [x, y, z], turn: [0, rnd(0, TAU), 0], size: s }), ph = rnd(0, 9); S.on(() => { m.rotation.z = Math.sin(S.t * .9 + ph) * .018; }); return m; },
    cloud: (x, y, z, s = 1, c = [0xe9f2ff, 0xffffff]) => { const parts = [], n = 5 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5; parts.push([G.ball(1, 14), c, [u * 4.4, Math.cos(u * 3) * .55 + rnd(-.1, .1), rnd(-.4, .4)], null, [1 + rnd(-.1, .3), .85 + Math.cos(u * 3) * .4, 1]]); } parts.push([G.ball(1, 14), c[0], [0, -.28, 0], null, [2.7, .5, 1.1]]); const m = S.solid(parts, { at: [x, y, z], size: s, ink: 0, cast: false, recv: false, mat: S.flat(0xffffff, { vertexColors: true, fog: false }) }); m.speed = rnd(.1, .3); S.on(dt => { m.position.x += m.speed * dt; if (m.position.x > 130) m.position.x = -130; }); return m; },
    rock: (x, y, z, s = 1, c = [0x7d6a63, 0xb09a8c]) => S.solid([[G.rock(.6, 1), c, [0, .2, 0], null, [1.2, .8, 1]]], { at: [x, y, z], size: s, turn: [0, rnd(0, TAU), 0] }),
    lamp: (x, y, z, h = 2.4, c = 0xffd98a) => S.solid([[G.cyl(.05, .07, h, 10), 0x5a3a26, [0, h / 2, 0]], [G.box(.3, .36, .3, .06), c, [0, h + .16, 0]], [G.cone(.27, .2, 4), 0x5a3a26, [0, h + .43, 0], [0, Math.PI / 4, 0]], [G.cyl(.18, .22, .06, 12), 0x5a3a26, [0, .03, 0]]], { at: [x, y, z] }),
    flags: (a, b, n = 12, sag = .6) => { const parts = [], cols = [0xff4fa3, 0xffc23d, 0x35c8ff, 0x57d16b, 0xfff4e4], tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-.16, 0, 0, .16, 0, 0, 0, -.36, 0, .16, 0, -.01, -.16, 0, -.01, 0, -.36, -.01], 3)); tri.computeVertexNormals(); const p = i => { const u = i / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)]; }, yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 1; i < n; i++) parts.push([tri, cols[i % 5], p(i), [0, yaw, 0]]); const pts = Array.from({ length: n + 1 }, (_, i) => p(i)); parts.push([G.tube(pts, .012, 30, 5), INK]); return S.solid(parts, { ink: 0, mat: S.toon(0xffffff, { vc: true, side: THREE.DoubleSide, rim: 0 }) }); },
    // a boat of the Gulf: curved wooden hull and a slanting sail. Its nose is at +x, about 7 long
    dhow: (q = {}) => {
      const g = new THREE.Group(), n = 22, m = 10, P = [], I3 = [], C3 = [], c1 = C(q.wood || 0x8a4f2a), c2 = C(q.trim || 0xf2c14e), c3 = C(q.low || 0x3d6b74), L = 3.5, half = u => .98 * Math.pow(Math.sin(Math.PI * clamp(.09 + u * .87, 0, 1)), .62) * (u > .72 ? 1 - ((u - .72) / .28) ** 2 * .82 : 1), sheer = u => .72 + (u - .42) ** 2 * 2.1 + (u > .8 ? (u - .8) * 1.5 : 0), keel = u => -.42 + Math.max(0, u - .78) ** 2 * 11 + Math.max(0, .16 - u) * 1.6;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, w = half(u), top = sheer(u), bot = keel(u), k = Math.abs(v) ** 1.9, x = (u - .5) * 2 * L + k * (u > .8 ? .5 * (u - .8) * 5 : 0); P.push(x, lerp(bot, top, k), Math.sign(v) * Math.abs(v) ** .55 * w); const c = k > .9 ? c2 : k < .16 ? c3 : c1; C3.push(c.r * (k > .9 ? 1 : .82 + .18 * ((j % 2) ? 1 : .8)), c.g * (.82 + .18 * ((j % 2) ? 1 : .8)), c.b * (.82 + .18 * ((j % 2) ? 1 : .8))); if (i < n && j < m) { const a = i * (m + 1) + j; I3.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
      const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); h.setAttribute("color", new THREE.Float32BufferAttribute(C3, 3)); h.setIndex(I3); h.computeVertexNormals(); h.setAttribute("aN", h.attributes.normal.clone()); const hull = new THREE.Mesh(h, S.toon(0xffffff, { vc: true, side: THREE.DoubleSide })); hull.castShadow = hull.receiveShadow = true; hull.add(new THREE.Mesh(h, S.ink(1.1))); g.add(hull); g.hull = hull;
      S.solid([[G.box(5.2, .1, 1.62, .04), [0x9a6236, 0xd49a5e], [-.1, .34, 0]], [G.box(.16, .1, 1.7, .04), 0x8a4f2a, [-1.1, .66, 0]], [G.box(.16, .1, 1.5, .04), 0x8a4f2a, [1.5, .7, 0]], [G.pill(.09, 1.1, 8), 0x8a4f2a, [3.75, 1.65, 0], [0, 0, -.75]], [G.ball(.15, 10), c2.getHex(), [4.2, 2.07, 0]]], { to: g });
      if (q.sail !== false) { const mast = S.solid([[G.cyl(.06, .1, 5, 10), 0x7a4a28, [.3, 2.75, 0], [0, 0, -.1]], [G.cyl(.05, .05, 5.6, 8), 0x7a4a28, [.55, 4.1, .1], [0, 0, 1.02]]], { to: g }); void mast; const a = [2.95, 2.75], b = [-1.75, 5.55], c = [-1.95, 1.15], N2 = 12, Q = [], J = []; for (let i = 0; i <= N2; i++) for (let j = 0; j <= N2 - i; j++) { const u = i / N2, v = j / N2, w = 1 - u - v; Q.push(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, .12 + Math.sin(Math.PI * Math.min(1, w * 1.1)) * Math.min(1, (u + .12) * (v + .1) * 5) * 1.15); } const at = (i, j) => { let k = 0; for (let x = 0; x < i; x++) k += N2 - x + 1; return k + j; }; for (let i = 0; i < N2; i++) for (let j = 0; j < N2 - i; j++) { J.push(at(i, j), at(i + 1, j), at(i, j + 1)); if (j < N2 - i - 1) J.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } const s2 = new THREE.BufferGeometry(); s2.setAttribute("position", new THREE.Float32BufferAttribute(Q, 3)); s2.setIndex(J); s2.computeVertexNormals(); s2.setAttribute("aN", s2.attributes.normal.clone()); const sail = new THREE.Mesh(s2, S.toon(q.cloth || 0xfff4e4, { side: THREE.DoubleSide, rim: 0 })); sail.castShadow = true; g.add(sail); const back = new THREE.Mesh(s2, S.ink(1.1)); back.scale.set(1.012, 1.012, 1); sail.add(back); g.sail = sail; }
      if (q.at) g.position.set(...q.at); if (q.size) g.scale.setScalar(q.size); g.rotation.y = q.turn || 0; if (q.to !== null) (q.to || scene).add(g); return g;
    },
    // a house of the old town: thick walls, crown of steps on the roof, wooden door, sometimes a wind tower
    house: (x, y, z, w = 3, h = 2.4, d = 2.6, q = {}) => {
      const c = q.color || pick([0xfff0d8, 0xf6dcb4, 0xffe6cf, 0xf3cfa0]), dk = FX(c, .82), wood = q.door || pick([0x1f8a9c, 0x8a4f2a, 0x3f7ab8, 0x2f8f6a]), parts = [[G.box(w, h, d, .07), [dk, c], [0, h / 2, 0]], [G.box(w + .14, .16, d + .14, .05), dk, [0, h + .02, 0]], [G.box(.72, 1.25, .1, .04), wood, [w * .14, .62, d / 2 + .02]], [G.cyl(.36, .36, .1, 18), wood, [w * .14, 1.22, d / 2 + .02], [Math.PI / 2, 0, 0]], [G.ball(.045, 8), 0xffc23d, [w * .14 + .22, .68, d / 2 + .1]]];
      for (let i = 0; i < Math.floor(w / .62); i++) parts.push([G.push([[-.2, 0], [.2, 0], [.2, .16], [.1, .16], [.1, .3], [-.1, .3], [-.1, .16], [-.2, .16]], .1, .015), c, [-w / 2 + .36 + i * (w - .72) / Math.max(1, Math.floor(w / .62) - 1), h + .1, d / 2]]); for (const u of w > 2.4 ? [-.3, .42] : [-.28]) { parts.push([G.box(.46, .62, .08, .03), 0x5a3a26, [w * u, h * .62, d / 2 + .02]], [G.box(.36, .5, .1, .02), 0xffd98a, [w * u, h * .62, d / 2 + .03]], [G.box(.05, .54, .12, .01), 0x5a3a26, [w * u, h * .62, d / 2 + .035]], [G.box(.4, .05, .12, .01), 0x5a3a26, [w * u, h * .62, d / 2 + .035]]); }
      if (q.tower) { const t = 1.5; parts.push([G.box(1, t, 1, .05), [dk, c], [-w * .24, h + t / 2, -d * .12]], [G.box(1.12, .12, 1.12, .04), dk, [-w * .24, h + t, -d * .12]]); for (const s1 of [-.24, 0, .24]) parts.push([G.box(.13, t * .62, .08, .03), 0x5a3a26, [-w * .24 + s1, h + t * .55, -d * .12 + .48]]); } return S.solid(parts, { at: [x, y, z], turn: [0, q.turn || 0, 0], size: q.size || 1 });
    },
    // sea birds going round: a centre, a radius
    gulls: (x, y, z, r = 8, n = 5) => { const list = []; for (let i = 0; i < n; i++) { const g = new THREE.Group(), wing = s => { const w = S.solid([[G.box(.75, .035, .24, .015), 0xffffff, [s * .37, 0, 0]], [G.box(.2, .036, .2, .015), INK, [s * .78, 0, -.03]]], { to: g, ink: .7, cast: false }); return w; }; S.solid([[G.ball(.13, 10), 0xffffff, [0, 0, 0], null, [.8, .8, 2]], [G.cone(.035, .12, 6), 0xffa02e, [0, 0, .3], [Math.PI / 2, 0, 0]]], { to: g, ink: .7, cast: false }); list.push({ g, a: wing(1), b: wing(-1), ph: i * TAU / n + rnd(-.3, .3), r: r * rnd(.7, 1.2), h: rnd(-1, 1), v: rnd(.16, .26) }); scene.add(g); } S.on(() => { for (const b of list) { const a = b.ph + S.t * b.v; b.g.position.set(x + Math.cos(a) * b.r, y + b.h + Math.sin(S.t * .7 + b.ph) * .5, z + Math.sin(a) * b.r * .6); b.g.rotation.set(0, -a, .25); const f = Math.sin(S.t * 7 + b.ph * 9) * .5 * (Math.sin(S.t * .9 + b.ph) > -.2 ? 1 : .15) + .15; b.a.rotation.z = f; b.b.rotation.z = -f; } }); return list; },
  };
  function FX(c, k) { const q = C(c); return new THREE.Color(q.r * k, q.g * k, q.b * k).getHex(); } S.shade = FX;

  // ---------------------------------------------------------------- the winners on their steps. rows: [{look, color, name}] best first
  S.podium = (rows, at = [0, 0, 0], q = {}) => {
    const g = new THREE.Group(); g.position.set(...at); scene.add(g); const H = [1.15, .8, .5], X = [0, 1.25, -1.25], col = [0xffc23d, 0xdfe6ee, 0xe39a5c], figs = [], offs = [], num = rows.every(r => typeof r.score === "number"), at3 = rows.slice(0, 3).map((r, i) => num ? rows.filter(o => o.score > r.score).length : i);
    rows.slice(0, 3).forEach((r, i) => { const pl = at3[i], h = H[pl], b = S.solid([[G.box(1.18, h, 1.05, .08), [0xc24a06, col[pl]], [0, h / 2, 0]], [G.box(1.24, .12, 1.12, .05), 0xfff4e4, [0, h + .02, 0]]], { at: [X[i], 0, 0], to: g }); const n = S.text(String(pl + 1), { h: .5, to: b, color: "#fff4e4" }); n.position.set(0, h * .5, .6); const f = S.figure({ look: r.look, color: r.color, name: r.name, to: g, at: [X[i], h + .08, 0] }); f.act = pl === 0 ? Acts.cheer : pl === 1 ? Acts.dance : Acts.clap; f.base(pl === 0 ? "joy" : pl === 1 ? "grin" : "happy"); f.root.visible = false; if (pl === 0 && f.name) f.name.position.y += f.lift = .36; figs.push(f); b.scale.y = .01; const d = q.now ? 0 : (2 - pl) * .55 + .2; S.tween(q.now ? .01 : .5, t => { b.scale.y = Math.max(.01, t); }, Ease.back, d).then(() => { f.root.visible = true; f.p[1] = 1.4; S.puff([at[0] + X[i], at[1] + h + .1, at[2] + .4]); if (i === 0 && !q.now) { S.confetti([at[0], at[1] + 3, at[2] + 1], 110); if (q.crowned) q.crowned(); } }); });
    at3.forEach((pl, w) => { if (pl) return; const crown = S.solid([[G.cyl(.2, .19, .12, 10), 0xffc23d, [0, 0, 0]], ...[0, 1, 2, 3, 4].map(i => [G.cone(.06, .17, 6), 0xffc23d, [Math.cos(i * TAU / 5) * .16, .12, Math.sin(i * TAU / 5) * .16]]), ...[0, 1, 2, 3, 4].map(i => [G.ball(.035, 8), 0xee4a12, [Math.cos(i * TAU / 5) * .16, .22, Math.sin(i * TAU / 5) * .16]])], { to: g }); offs.push(S.on(() => { const f = figs[w]; crown.visible = f.root.visible; crown.position.copy(f.head).add(f.root.position); crown.position.y += f.crownY + .05 + Math.sin(S.t * 3) * .02; crown.rotation.y = S.t; })); });
    g.clear2 = () => { offs.forEach(f => f()); figs.forEach(f => f.remove()); S.drop(g); if (podNow === g) podNow = null; }; g.figs = figs; g.rows = rows; podNow = g; return g;
  };
  let podNow = null; const step = p => podNow ? podNow.figs[podNow.rows.slice(0, 3).findIndex(r => r.name === p.name && r.color === p.color)] || null : null; S.stand = p => { const f = step(p); return f && f.root.visible && f.root.parent ? f : null; };      // the figure that stands on the steps for this player
  S.redress = p => { if (!podNow) return; const i = podNow.rows.slice(0, 3).findIndex(r => r.name === p.name && r.color === p.color), a = podNow.figs[i]; if (!a || !a.root.parent) return; const f = S.figure({ look: p.look, color: a.color, name: p.name, to: podNow, at: a.root.position.toArray() }); f.act = a.act; f.t = a.t; f.p.set(a.p); f.p[23] = 1.25; f.base(a.rest || "happy"); f.feel("joy", 1.6); f.root.visible = a.root.visible; if (f.name && a.name) f.name.position.y += a.lift || 0; f.lift = a.lift; podNow.figs[i] = f; a.remove(); S.puff(f.root.getWorldPosition(v3()).setY(podNow.position.y + a.root.position.y + .7)); };

  // ---------------------------------------------------------------- every frame
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5), cap = dpr, slowMs = 16, tick = 0, tried = null, rest = 0;
  function size() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === S.cw && h === S.ch && S.pr === dpr) return; S.cw = w; S.ch = h; S.pr = dpr; S.W = w; S.H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
  S.quality = k => { cap = Math.min(window.devicePixelRatio || 1, k); dpr = Math.min(dpr, cap); };
  S.frame = raw => {                                     // raw: seconds since the last picture. Returns the (slowed) time that passed in the game
    S.real += raw; size(); let dt = Math.min(raw, .05); if (hold > 0) { hold -= raw; dt = 0; } else if (slowK !== 1) { if (S.real > slowTo) slowK = lerp(slowK, 1, ease(raw, .12)); if (Math.abs(slowK - 1) < .02) slowK = 1; dt *= slowK; }
    S.dt = dt; S.t += dt; skyU.t.value = S.t; for (const w of [...waits]) if ((w.t -= dt) <= 0) { waits.delete(w); w.done(); }
    for (const w of [...tweens]) { w.t += dt; if (w.t < 0) continue; const r = Math.min(1, w.t / w.dur); S.safe(w.fn, w.e(r), r); if (r >= 1) { tweens.delete(w); w.done(); } }
    for (const w of [...asks]) if (S.safe(w.f)) { asks.delete(w); w.done(); } for (const f of frames) S.safe(f, dt, raw); for (const b of crew) S.safe(() => b.update(dt)); sparks(dt); return dt;
  };
  S.draw = raw => {
    const k = ease(raw, goal.r); if (S.eye) { view.p.set(...S.eye[0]); view.a.set(...S.eye[1]); view.f = S.eye[2] || 40; } else { view.p.lerp(goal.p, k); view.a.lerp(goal.a, k); view.f += (goal.f - view.f) * k; } shake = Math.max(0, shake - raw * 1.9 * Math.max(.35, shake)); kick *= Math.exp(-raw * 6); const s = shake * shake, T = S.real * 31;
    const dx = drift * Math.sin(S.real * .7) * .1, dy = drift * Math.sin(S.real * .53 + 1) * .07; cam.position.copy(view.p); cam.position.x += dx + s * .28 * Math.sin(T * 1.3); cam.position.y += dy + s * .28 * Math.sin(T * 1.7 + 2); cam.up.set(0, 1, 0); cam.lookAt(view.a.x + s * .1 * Math.sin(T * 2.1), view.a.y + s * .1 * Math.cos(T * 1.9), view.a.z); cam.rotateZ(roll + s * .05 * Math.sin(T * 1.1)); cam.aspect = S.W / S.H; let narrow = cam.aspect < 1.6 && !S.noFit ? Math.min(1.35, 1.6 / cam.aspect) : 1; if (S.need) narrow = Math.max(narrow, S.need / (Math.tan(view.f * Math.PI / 360) * cam.aspect * view.p.distanceTo(view.a))); off[0] += (offTo[0] - off[0]) * ease(raw, .35); off[1] += (offTo[1] - off[1]) * ease(raw, .35); const tn = Math.tan(view.f * Math.PI / 360) * narrow; keepIn(raw, tn);
    cam.fov = Math.atan(tn * keep.k) * 360 / Math.PI * (1 - kick * .12); const ox = off[0] + keep.x, oy = off[1] + keep.y; if (Math.abs(ox) + Math.abs(oy) > .001) cam.setViewOffset(S.W, S.H, ox * S.W, oy * S.H, S.W, S.H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sky.position.copy(cam.position); const r = reach; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(S.sunDir, 50); void r; renderer.render(scene, cam);
    // fewer pixels when the picture is slow, but only as long as that really helps (some screens simply show 30 pictures a second)
    slowMs += (raw * 1000 - slowMs) * .04; if (++tick % 90 === 0 && !document.hidden) { if (tried) { if (slowMs > tried.ms * .92) { dpr = tried.dpr; rest = 20; } tried = null; } else if (rest > 0) rest--; else if (slowMs > 24 && dpr > .75) { tried = { ms: slowMs, dpr }; dpr = Math.max(.75, dpr * .8); } else if (slowMs < 13 && dpr < cap) dpr = Math.min(cap, dpr * 1.08); }
  };
  S.ms = () => slowMs; S.dpr = () => dpr; S.B = B; S.matOf = matOf; S.I = I; addEventListener("resize", size); size();
  return S;
}
export { TAU, INK, clamp, lerp, rnd, pick, smooth, ease };
