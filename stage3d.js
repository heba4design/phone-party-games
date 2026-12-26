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
  S.weather = (q, dur = 0) => {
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
  S.cut = (p, a, f) => { goal.p.set(...p); goal.a.set(...a); if (f) goal.f = f; view.p.copy(goal.p); view.a.copy(goal.a); view.f = goal.f; };
  S.glide = (p, a, f, r = .5) => { goal.p.set(...p); goal.a.set(...a); if (f) goal.f = f; goal.r = r; };
  // S.eye = [from, to, fov] holds the camera still (for looking at details while testing); null lets it go
  S.shake = k => { shake = Math.max(shake, k); }; S.punch = k => { kick = Math.max(kick, k); }; S.roll = k => { roll = k; }; S.handheld = k => { drift = k; };
  S.offset = (x, y, now) => { offTo = [x, y]; if (now) off = [x, y]; };      // moves the picture sideways (part of the screen), to make room for a panel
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

  // ---------------------------------------------------------------- figures
  const FACES = typeof Faces !== "undefined" ? Faces : window.Faces; const eyeGeo = new THREE.SphereGeometry(.3645, 26, 22, Math.PI / 2 - .92, 1.84, Math.PI / 2 - .86, 1.72);
  // only a mouth: nobody has eyes, brows or a nose (the owner's wish for everything that is alive)
  function paintFace(g, L, mood) {
    const w = 256, X = x => 128 + x * 128, Y = y => 128 + y * 128, ink = "#2b1206"; g.clearRect(0, 0, w, w); g.save(); g.translate(128, 158); g.scale(1.5, 1.5); g.translate(-128, -182); g.lineCap = g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = 9;
    const line = (...p) => { g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); if (p.length === 4) g.lineTo(X(p[2]), Y(p[3])); else g.quadraticCurveTo(X(p[2]), Y(p[3]), X(p[4]), Y(p[5])); g.stroke(); }, oval = (x, y, a, b, f) => { g.beginPath(); g.ellipse(X(x), Y(y), a * 128, b * 128, 0, 0, TAU); g.fillStyle = f; g.fill(); };
    // an open mouth: the tongue has no line of its own (with one it looked like an eye), only the lips do
    const open = (path, inside) => { path(); g.fillStyle = "#7a1f1a"; g.fill(); g.save(); g.clip(); inside(); g.restore(); path(); g.stroke(); };
    // a surprised mouth is straight above and long below; a round one looks like an eye, most of all inside a hood
    const shout = (rx, y0, y1, teeth) => open(() => { const y = y0 + (y1 - y0) * 1.33; g.beginPath(); g.moveTo(X(-rx), Y(y0)); g.lineTo(X(rx), Y(y0)); g.bezierCurveTo(X(rx * 1.04), Y(y), X(-rx * 1.04), Y(y), X(-rx), Y(y0)); }, () => { if (teeth) { g.fillStyle = "#fff"; g.fillRect(X(-rx), Y(y0) - 1, rx * 256, 12); } oval(0, y1, rx * .7, (y1 - y0) * .32, "#ff8a7a"); });
    const grin = (k = 1) => open(() => { g.beginPath(); g.moveTo(X(-.3), Y(.3)); g.lineTo(X(.3), Y(.3)); g.bezierCurveTo(X(.28), Y(.3 + .38 * k), X(-.28), Y(.3 + .38 * k), X(-.3), Y(.3)); }, () => { g.fillStyle = "#fff"; g.fillRect(X(-.3), Y(.29), 77, 13); oval(0, .3 + .3 * k, .17, .1 * k, "#ff8a7a"); });
    switch (mood) {
      case "grin": grin(); break; case "joy": grin(1.25); break; case "wow": shout(.19, .25, .64, 1); break; case "o": shout(.135, .31, .56); break;
      case "sad": line(-.2, .5, 0, .28, .2, .5); break; case "angry": line(-.2, .49, 0, .32, .2, .49); break;
      case "cry": g.beginPath(); g.moveTo(X(-.24), Y(.56)); g.bezierCurveTo(X(-.24), Y(.2), X(.24), Y(.2), X(.24), Y(.56)); g.quadraticCurveTo(X(0), Y(.46), X(-.24), Y(.56)); g.fillStyle = "#7a1f1a"; g.fill(); g.stroke(); break;
      case "grit": g.beginPath(); g.roundRect(X(-.24), Y(.32), 61, 28, 8); g.fillStyle = "#fff"; g.fill(); g.stroke(); g.lineWidth = 5; line(-.22, .43, .22, .43); for (const x of [-.12, 0, .12]) line(x, .33, x, .53); break;
      case "dizzy": g.beginPath(); g.moveTo(X(-.24), Y(.44)); g.bezierCurveTo(X(-.12), Y(.28), X(-.06), Y(.6), X(.05), Y(.42)); g.quadraticCurveTo(X(.14), Y(.28), X(.24), Y(.46)); g.stroke(); break; case "puff": g.beginPath(); g.moveTo(X(-.13), Y(.38)); g.bezierCurveTo(X(-.12), Y(.5), X(-.01), Y(.5), X(0), Y(.4)); g.bezierCurveTo(X(.01), Y(.5), X(.12), Y(.5), X(.13), Y(.38)); g.stroke(); break;
      case "sleep": open(() => { g.beginPath(); g.moveTo(X(-.12), Y(.37)); g.lineTo(X(.12), Y(.37)); g.bezierCurveTo(X(.12), Y(.58), X(-.12), Y(.58), X(-.12), Y(.37)); }, () => oval(0, .54, .09, .05, "#ff8a7a")); break; case "sly": line(-.18, .4, .06, .54, .25, .3); break; case "neutral": line(-.15, .42, .15, .42); break;
      case "tongue": g.beginPath(); g.moveTo(X(-.04), Y(.42)); g.bezierCurveTo(X(-.05), Y(.68), X(.17), Y(.68), X(.16), Y(.4)); g.fillStyle = "#ff8a7a"; g.fill(); g.stroke(); line(-.22, .36, 0, .47, .22, .36); break;
      default: line(-.22, .34, 0, .58, .22, .34);
    }
    g.restore();
  }
  const B = { body: 0, head: 1, uaL: 2, laL: 3, hL: 4, uaR: 5, laR: 6, hR: 7, ulL: 8, llL: 9, fL: 10, ulR: 11, llR: 12, fR: 13 }, UPINV = new THREE.Matrix4().makeTranslation(0, 1, 0);
  const headGeo = (A, L, color) => {                     // everything that sits on the head bone
    const k = () => [B.head, 0, 1], add = (g, c, p, r, s) => A.add(g, c, matOf(p, r, s), k), skin = L.skin, hair = L.hair, dark = FACES.mix(hair, "#000000", .25);
    add(G.ball(.36, 30), skin); const hood = (c, R = .43, d = .09, hem) => { add(G.ball(R, 30), c, [0, 0, -d]); if (hem) add(G.torus(.255, .022, 30), hem, [0, -.005, .262]); }, ears = () => { add(G.ball(.075, 12), skin, [.352, -.03, 0]); add(G.ball(.075, 12), skin, [-.352, -.03, 0]); };
    const checks = (x, y, z) => { const a = Math.atan2(x, z), b = Math.atan2(y, Math.hypot(x, z)); return (Math.floor(a * 7 + 50) + Math.floor(b * 9 + 50)) % 2 ? "#d8332a" : "#fffaf2"; };
    const scarf = c => { const f = typeof c === "function"; const ball = new THREE.SphereGeometry(.418, 44, 32).toNonIndexed(), p = ball.attributes.position, cols = []; if (f) for (let i = 0; i < p.count; i += 6) { const q = c((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); for (let j = 0; j < 6; j++) cols.push(q); } A.add(ball, f ? (x, y, z, i) => cols[i] : c, matOf([0, .01, -.095]), k);
      const flap = f ? (x, y, z) => (Math.floor(x * 17 + 50) + Math.floor(y * 17 + 50)) % 2 ? "#d8332a" : "#fffaf2" : c; add(G.box(.17, .5, .1, .05, 4), flap, [.3, -.3, -.02], [.05, 0, .16]); add(G.box(.17, .5, .1, .05, 4), flap, [-.3, -.3, -.02], [.05, 0, -.16]); add(G.box(.56, .52, .1, .05, 4), flap, [0, -.3, -.27], [-.12, 0, 0]);
      add(G.torus(.372, .03, 34), 0x17110f, [0, .2, -.085], [Math.PI / 2 - .2, 0, 0]); add(G.torus(.392, .03, 34), 0x17110f, [0, .145, -.09], [Math.PI / 2 - .2, 0, 0]); };
    switch (L.k) {
      case "shemagh": scarf(checks); break; case "elder": scarf("#fffaf2"); break;
      case "hijab": case "hijab2": { const c = L.cloth === 2 ? "#4a3d7a" : FACES.mix(color, "#ffffff", .42), d = FACES.mix(c, "#000000", .14); hood(c, .432, .09, d); add(G.lathe([[.17, -.17], [.3, -.18], [.315, -.13], [.275, 0], [.2, .12]], 26), c, [0, -.29, -.03]); break; }
      case "curly": ears(); add(G.ball(.372, 24), hair, [0, .055, -.06]); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 26 * 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .55 && y < .62) continue; add(G.ball(.115, 10), hair, [x * .35, y * .35 + .06, z * .33 - .05]); } break;
      case "pony": ears(); add(G.ball(.378, 26), hair, [0, .06, -.06]); add(G.ball(.15, 14), hair, [0, .13, -.43], [0, 0, 0], [1, 1, 1]); add(G.pill(.105, .3, 12), hair, [0, -.1, -.52], [.28, 0, 0]); add(G.cone(.09, .16, 10), color, [.1, .2, -.38], [0, 0, Math.PI / 2]); add(G.cone(.09, .16, 10), color, [-.1, .2, -.38], [0, 0, -Math.PI / 2]); break;
      case "cap": ears(); add(G.ball(.372, 24), hair, [0, .03, -.06]); add(new THREE.SphereGeometry(.4, 28, 14, 0, TAU, 0, Math.PI * .47), color, [0, .055, -.02], [-.16, 0, 0]); add(G.cyl(.4, .405, .05, 28), FACES.mix(color, "#000000", .25), [0, .07, -.02], [-.16, 0, 0]); add(G.box(.42, .035, .3, .017), FACES.mix(color, "#000000", .25), [0, .0, -.5], [.24, 0, 0]); add(G.ball(.04, 10), FACES.mix(color, "#000000", .25), [0, .45, -.09]); break;
      case "bob": add(G.ball(.41, 28), hair, [0, -.01, -.1], [0, 0, 0], [1.02, 1, .96]); add(G.box(.78, .3, .5, .13, 4), hair, [0, -.17, -.14]); add(G.ball(.2, 16), hair, [.17, .2, .14], [0, 0, -.5], [1.1, .7, 1]); add(G.ball(.2, 16), hair, [-.17, .2, .14], [0, 0, .5], [1.1, .7, 1]); break;
      case "spiky": ears(); add(G.ball(.372, 24), hair, [0, .05, -.05]); for (const [x, z, rx, rz] of [[0, .16, .5, 0], [.17, .1, .4, -.5], [-.17, .1, .4, .5], [0, -.06, -.1, 0], [.22, -.1, -.2, -.8], [-.22, -.1, -.2, .8], [.1, -.26, -.8, -.3], [-.1, -.26, -.8, .3]]) add(G.cone(.13, .34, 8), hair, [x * 1.15, .4 - Math.abs(x) * .5 - Math.abs(z) * .4, z], [rx, 0, rz]); add(G.torus(.367, .034, 30), color, [0, .13, 0], [Math.PI / 2 - .12, 0, 0]); break;
      case "cat": hood(hair, .432, .09, "#fff4e4"); for (const s of [1, -1]) { add(G.cone(.125, .22, 4), hair, [s * .25, .4, -.08], [0, Math.PI / 4, -s * .42]); add(G.cone(.07, .13, 4), "#ffb9a8", [s * .245, .385, -.03], [.1, Math.PI / 4, -s * .42]); } for (const x of [-.09, 0, .09]) add(G.pill(.02, .13, 6), dark, [x, .37, .15], [.95, 0, 0]); break;
      case "falcon": hood(hair, .432, .09, "#fff4e4"); add(G.cone(.1, .24, 10), 0xffc23d, [0, .24, .38], [2.2, 0, 0]); for (const [x, a] of [[0, 0], [.08, -.3], [-.08, .3]]) add(G.cone(.05, .2, 6), dark, [x, .46, -.16], [-.6, 0, a]); break;
      case "camel": hood(hair, .432, .09, "#fff4e4"); for (const s of [1, -1]) add(G.ball(.085, 12), hair, [s * .4, .24, -.1], [0, 0, s * .6], [1.5, .8, .6]); for (const [x, y, z, r] of [[0, .44, .06, .11], [.1, .41, .02, .09], [-.1, .41, .02, .09], [0, .4, .16, .08]]) add(G.ball(r, 12), dark, [x, y, z]); break;
    }
  };
  function figureGeo(L, color) {
    const A = gather(), mix = FACES.mix, light = mix(color, "#ffffff", .5), shade = mix(color, "#000000", .16), pants = "#4a2f63", shoe = "#fff4e4", one = b => () => [b, 0, 1];
    A.add(G.lathe([[0, -.1], [.12, -.1], [.185, -.06], [.212, .02], [.218, .1], [.206, .2], [.176, .3], [.125, .375], [.075, .41], [0, .425]], 28), (x, y) => y < -.005 ? pants : y > .115 && y < .185 ? light : color, null, one(B.body));
    A.add(G.torus(.09, .032, 18), shade, matOf([0, .4, 0], [Math.PI / 2, 0, 0]), one(B.body)); A.add(G.ball(.034, 10), "#fff4e4", matOf([0, .15, .212]), one(B.body));
    headGeo(A, L, color);
    const limb = (r0, r1, a, b, paint) => { const n = 14, pts = []; for (let i = 0; i <= n; i++) pts.push([i === 0 || i === n ? .001 : lerp(r0, r1, i / n), -2 * i / n]); const g = G.lathe(pts.reverse(), 12); A.add(g, paint, null, (x, y) => { const t = clamp((-y - .72) / .56, 0, 1); return [a, b, 1 - t]; }); };
    for (const [a, b, h] of [[B.uaL, B.laL, B.hL], [B.uaR, B.laR, B.hR]]) { limb(.07, .056, a, b, (x, y) => y > -.95 ? color : y > -1.1 ? light : L.skin); A.add(G.ball(.084, 14), L.skin, matOf([0, -.04, 0], null, [1, 1.05, .9]), one(h)); A.add(G.ball(.035, 8), L.skin, matOf([0, -.02, .075], null, [1, 1.5, 1]), one(h)); }
    for (const [a, b, h] of [[B.ulL, B.llL, B.fL], [B.ulR, B.llR, B.fR]]) { limb(.088, .068, a, b, (x, y) => y > -1.78 ? pants : L.skin); A.add(G.ball(.1, 14), shoe, matOf([0, -.005, .045], null, [.92, .72, 1.42]), one(h)); A.add(G.box(.17, .035, .27, .016), color, matOf([0, -.062, .047]), one(h)); }
    return A.done();
  }
  const KEYS = 27, I = { hx: 0, hy: 1, hz: 2, lx: 3, ly: 4, lz: 5, nx: 6, ny: 7, nz: 8, aL: 9, aR: 12, fL: 15, fR: 18, pL: 21, pR: 22, sq: 23, top: 24 };
  const STAND = [0, .42, 0, 0, 0, 0, 0, 0, 0, .3, .42, .03, -.3, .42, .03, .115, .08, 0, -.115, .08, 0, 0, 0, 1, 0, 0, 0];
  const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), DOWN = v3(0, -1, 0), ONE = v3(1, 1, 1);
  class Figure {
    constructor(q) {
      this.look = q.look || 0; this.color = q.color || "#ff4fa3"; const L = this.L = FACES.LOOKS[this.look % FACES.LOOKS.length];
      this.root = new THREE.Group(); const g = figureGeo(L, this.color); this.mat = Array.from({ length: 14 }, () => new THREE.Bone()); const inv = this.mat.map((_, i) => [B.laL, B.laR, B.llL, B.llR].includes(i) ? UPINV.clone() : new THREE.Matrix4()); this.sk = new THREE.Skeleton(this.mat, inv);
      const mk = m => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = "detached"; s.bind(this.sk, new THREE.Matrix4()); s.frustumCulled = false; this.root.add(s); return s; }; this.mesh = mk(S.paint); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.line = mk(S.ink(1));
      this.fc = document.createElement("canvas"); this.fc.width = this.fc.height = 256; this.ft = new THREE.CanvasTexture(this.fc); this.ft.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 4; this.fm = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ map: this.ft, transparent: true, depthWrite: false })); this.fm.matrixAutoUpdate = false; this.fm.renderOrder = 1; this.fm.frustumCulled = false; this.root.add(this.fm);
      this.p = Float32Array.from(STAND); this.q = Float32Array.from(STAND); this.rate = .07; this.t = rnd(0, 20); this.mood = "happy"; this.moodTo = 0; this.act = Acts.idle; this.head = v3(); this.hands = { L: v3(), R: v3() }; this.handQ = { L: null, R: null }; this.held = []; this.size = q.size || 1; this.root.scale.setScalar(this.size); this.talk = 0; this.paintFace(); (q.to || scene).add(this.root); if (q.at) this.root.position.set(...q.at); if (q.turn) this.root.rotation.y = q.turn; crew.add(this); if (q.name) this.tag(q.name); this.update(.001);
    }
    paintFace() { paintFace(this.fc.getContext("2d"), this.L, this.faceNow || this.mood); this.ft.needsUpdate = true; }
    feel(mood, secs) { this.mood = mood; this.moodTo = secs ? S.t + secs : 0; this.faceNow = null; this.paintFace(); return this; }
    base(mood) { this.rest = mood; if (!this.moodTo) this.feel(mood); return this; }
    set(k, ...v) { const i = I[k]; for (let j = 0; j < v.length; j++) this.q[i + j] = v[j]; return this; }
    reset() { this.q.set(STAND); return this; }
    snap() { this.p.set(this.q); return this; }
    tag(name, color, h = .3) { if (this.name) S.drop(this.name); this.name = S.text(name, { pill: true, color: color || this.color, h, top: true, to: this.root }); this.name.position.y = 1.7 + h * .5; return this; }
    hold(obj, side = "R", at = [0, -.04, 0], turn = [0, 0, 0]) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.add(obj); obj.position.set(...at); obj.rotation.set(...turn); this.root.add(g); this.held.push({ g, b: B["h" + side] }); return g; }
    letGo(g) { this.held = this.held.filter(h => h.g !== g); S.drop(g); }
    toLocal(v) { return this.root.worldToLocal(v); }
    remove() { crew.delete(this); S.drop(this.root); this.ft.dispose(); this.mesh.geometry.dispose(); }
    update(dt) {
      this.t += dt; if (this.moodTo && S.t > this.moodTo) { this.moodTo = 0; this.mood = this.rest || "happy"; this.paintFace(); }
      if (this.act) this.act(this, this.t, dt); const k = this.rate ? ease(dt, this.rate) : 1, p = this.p, q = this.q; for (let i = 0; i < KEYS; i++) p[i] += (q[i] - p[i]) * k;
      const m = this.mat, sq = p[I.sq], wide = 1 / Math.sqrt(Math.max(.2, sq)); _a.set(p[0], p[1], p[2]); _q.setFromEuler(EU.set(p[3], p[4], p[5], "YXZ")); m[B.body].matrixWorld.compose(_a, _q, _b.set(wide, sq, wide));
      const at = (x, y, z) => v3(x * wide, y * sq, z * wide).applyQuaternion(_q).add(_a), neck = at(0, .41, 0); _q2.setFromEuler(EU.set(p[6], p[7], p[8], "YXZ")).premultiply(_q); const hd = v3(0, .3 * sq, .015).applyQuaternion(_q2).add(neck); this.head.copy(hd); m[B.head].matrixWorld.compose(hd, _q2, _b.set(1 + (wide - 1) * .5, 1 + (sq - 1) * .5, 1 + (wide - 1) * .5)); this.fm.matrix.copy(m[B.head].matrixWorld); this.fm.matrixWorldNeedsUpdate = true;
      const limb = (s, e, la, lb, pole, u, l) => {
        _c.copy(e).sub(s); let d = _c.length() || .001; const full = la + lb, st = d > full ? d / full : 1, a = la * st, b = lb * st; _c.divideScalar(d); const x = clamp((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x)); _d.copy(pole).addScaledVector(_c, -pole.dot(_c)); if (_d.lengthSq() < 1e-6) _d.set(0, 0, 1); _d.normalize(); const j = v3().copy(s).addScaledVector(_c, x).addScaledVector(_d, h);
        for (const [bone, f, to] of [[u, s, j], [l, j, e]]) { const dir = v3().copy(to).sub(f), len = dir.length() || .001; dir.divideScalar(len); QU.setFromUnitVectors(DOWN, dir); m[bone].matrixWorld.compose(f, QU, _b.set(1, len, 1)); if (bone === l) { m[l + 1].matrixWorld.compose(e, QU, ONE); } }
      };
      const hL = v3(p[9], p[10], p[11]), hR = v3(p[12], p[13], p[14]), fL = v3(p[15], p[16], p[17]), fR = v3(p[18], p[19], p[20]); this.hands.L.copy(hL); this.hands.R.copy(hR);
      limb(at(.185, .32, 0), hL, .2, .2, v3(.7, -.5, -.6).applyQuaternion(_q), B.uaL, B.laL); limb(at(-.185, .32, 0), hR, .2, .2, v3(-.7, -.5, -.6).applyQuaternion(_q), B.uaR, B.laR);
      limb(at(.1, -.02, 0), fL, .18, .18, v3(.25, .1, 1), B.ulL, B.llL); limb(at(-.1, -.02, 0), fR, .18, .18, v3(-.25, .1, 1), B.ulR, B.llR); m[B.fL].matrixWorld.compose(fL, QU.setFromEuler(EU.set(p[21], .16, 0)), ONE); m[B.fR].matrixWorld.compose(fR, QU.setFromEuler(EU.set(p[22], -.16, 0)), ONE);
      for (const s of ["L", "R"]) if (this.handQ[s]) { const b = m[B["h" + s]].matrixWorld; b.compose(this.hands[s], this.handQ[s], ONE); }
      for (const h of this.held) { h.g.matrix.copy(m[h.b].matrixWorld); h.g.matrixWorldNeedsUpdate = true; }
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

  // ---------------------------------------------------------------- a crowd: one drawing for everybody, hopping in the shader
  S.crowd = (spots, q = {}) => {
    const g = S.geo([[G.lathe([[0, -.05], [.2, -.03], [.22, .15], [.17, .36], [0, .42]], 12), 0xffffff, [0, .3, 0]], [G.ball(.27, 14), 0xf0c09a, [0, .93, 0]], [G.ball(.285, 14), (x, y, z) => 0x2b1a12, [0, .98, -.05]], [G.smile(.095, .1, .04), 0x7a1f1a, [0, .91, .255]], [G.pill(.06, .3, 6), 0xffffff, [.25, .75, 0], [0, 0, -.5]], [G.pill(.06, .3, 6), 0xffffff, [-.25, .75, 0], [0, 0, .5]]]);
    const U = { uT: { value: 0 }, uJ: { value: q.hop === undefined ? .06 : q.hop } }, m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), hop = "float ph = instanceMatrix[3][0] * 3.7 + instanceMatrix[3][2] * 5.1; transformed.y += abs(sin(uT * (5. + fract(ph) * 3.) + ph)) * uJ * step(.0, 1.); transformed.x += sin(uT * 2. + ph) * .03 * transformed.y;";
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uJ;").replace("#include <begin_vertex>", "#include <begin_vertex>\n" + hop); };
    const I2 = new THREE.InstancedMesh(g, m, spots.length), cols = q.colors || ["#ff4fa3", "#35c8ff", "#ffc23d", "#57d16b", "#ff7a3d", "#b07bff", "#fff4e4"]; I2.frustumCulled = false; spots.forEach((p, i) => { I2.setMatrixAt(i, matOf([p[0], p[1], p[2]], [0, p[3] || 0, 0], p[4] || rnd(.85, 1.1))); I2.setColorAt(i, C(Array.isArray(cols) ? pick(cols) : cols)); }); scene.add(I2);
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
    rows.slice(0, 3).forEach((r, i) => { const pl = at3[i], h = H[pl], b = S.solid([[G.box(1.18, h, 1.05, .08), [0xc24a06, col[pl]], [0, h / 2, 0]], [G.box(1.24, .12, 1.12, .05), 0xfff4e4, [0, h + .02, 0]]], { at: [X[i], 0, 0], to: g }); const n = S.text(String(pl + 1), { h: .5, to: b, color: "#fff4e4" }); n.position.set(0, h * .5, .6); const f = S.figure({ look: r.look, color: r.color, name: r.name, to: g, at: [X[i], h + .08, 0] }); f.act = pl === 0 ? Acts.cheer : pl === 1 ? Acts.dance : Acts.clap; f.base(pl === 0 ? "joy" : pl === 1 ? "grin" : "happy"); f.root.visible = false; if (pl === 0 && f.name) f.name.position.y += .36; figs.push(f); b.scale.y = .01; const d = q.now ? 0 : (2 - pl) * .55 + .2; S.tween(q.now ? .01 : .5, t => { b.scale.y = Math.max(.01, t); }, Ease.back, d).then(() => { f.root.visible = true; f.p[1] = 1.4; S.puff([at[0] + X[i], at[1] + h + .1, at[2] + .4]); if (i === 0 && !q.now) { S.confetti([at[0], at[1] + 3, at[2] + 1], 110); if (q.crowned) q.crowned(); } }); });
    at3.forEach((pl, w) => { if (pl) return; const crown = S.solid([[G.cyl(.2, .19, .12, 10), 0xffc23d, [0, 0, 0]], ...[0, 1, 2, 3, 4].map(i => [G.cone(.06, .17, 6), 0xffc23d, [Math.cos(i * TAU / 5) * .16, .12, Math.sin(i * TAU / 5) * .16]]), ...[0, 1, 2, 3, 4].map(i => [G.ball(.035, 8), 0xee4a12, [Math.cos(i * TAU / 5) * .16, .22, Math.sin(i * TAU / 5) * .16]])], { to: figs[w].root }); offs.push(S.on(() => { crown.position.copy(figs[w].head); crown.position.y += .43 + Math.sin(S.t * 3) * .02; crown.rotation.y = S.t; })); });
    g.clear2 = () => { offs.forEach(f => f()); figs.forEach(f => f.remove()); S.drop(g); }; g.figs = figs; return g;
  };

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
    const dx = drift * Math.sin(S.real * .7) * .1, dy = drift * Math.sin(S.real * .53 + 1) * .07; cam.position.copy(view.p); cam.position.x += dx + s * .28 * Math.sin(T * 1.3); cam.position.y += dy + s * .28 * Math.sin(T * 1.7 + 2); cam.up.set(0, 1, 0); cam.lookAt(view.a.x + s * .1 * Math.sin(T * 2.1), view.a.y + s * .1 * Math.cos(T * 1.9), view.a.z); cam.rotateZ(roll + s * .05 * Math.sin(T * 1.1)); cam.aspect = S.W / S.H; const narrow = cam.aspect < 1.6 && !S.noFit ? Math.min(1.35, 1.6 / cam.aspect) : 1; cam.fov = Math.atan(Math.tan(view.f * Math.PI / 360) * narrow) * 360 / Math.PI * (1 - kick * .12);
    off[0] += (offTo[0] - off[0]) * ease(raw, .35); off[1] += (offTo[1] - off[1]) * ease(raw, .35); if (Math.abs(off[0]) + Math.abs(off[1]) > .001) cam.setViewOffset(S.W, S.H, off[0] * S.W, off[1] * S.H, S.W, S.H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sky.position.copy(cam.position); const r = reach; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(S.sunDir, 50); void r; renderer.render(scene, cam);
    // fewer pixels when the picture is slow, but only as long as that really helps (some screens simply show 30 pictures a second)
    slowMs += (raw * 1000 - slowMs) * .04; if (++tick % 90 === 0 && !document.hidden) { if (tried) { if (slowMs > tried.ms * .92) { dpr = tried.dpr; rest = 20; } tried = null; } else if (rest > 0) rest--; else if (slowMs > 24 && dpr > .75) { tried = { ms: slowMs, dpr }; dpr = Math.max(.75, dpr * .8); } else if (slowMs < 13 && dpr < cap) dpr = Math.min(cap, dpr * 1.08); }
  };
  S.ms = () => slowMs; S.dpr = () => dpr; S.B = B; S.matOf = matOf; S.I = I; addEventListener("resize", size); size();
  return S;
}
export { TAU, INK, clamp, lerp, rnd, pick, smooth, ease };
