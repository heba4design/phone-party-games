// كم حجمه؟ : the measuring ground. A thing is shown all by itself: nothing stands beside it, neither here nor on the phones, that would give its size away.
// Everybody says how large it is in truth; then a measuring tape climbs along it and stops at the real number.
import { quizKit, fitText } from "./quizkit.js?v=1798794774";
import { toys, plate } from "./toys.js?v=1798794774";
import { faceImg } from "./faceimg.js?v=1798794774";
import { SIZES, SHADE, sizeMaker, fmt, fmtAs, unitOf } from "./sizethings.js?v=1798794774";
import { snapper, pack, ship } from "./snapkit.js?v=1798794774";

export default async function () {
  const { makeStage } = await import(mod("stage3d.js")), S = await makeStage($("c")), { G, THREE, v3, Ease, Acts } = S, put = toys(S), make = sizeMaker(S, put), SN = snapper(S, 460);
  let T = [], my = 0, mode = "menu", pod = null;
  const GY = 1, INK = 0x2b1206, PI = Math.PI;
  const KIND = {
    scale: { i: "📏", n: "كم حجمه؟", how: "اسحبوا المتر لين الرقم الصح", c: "#ffd23d" }, close: { i: "🎯", n: "أي رقم صح؟", how: "أربع أرقام قريبة من بعض", c: "#6fd3ff" }, shade: { i: "🔦", n: "وش هالظل؟", how: "اعرفوه من ظله، وعطونا حجمه", c: "#ffb35c" },
  };
  // what the level changes: s = seconds, far = how many times too large or too small a guess may be and still get points, gap = how close the four numbers are, bot = how far off the computer players are, bots = how often they find the right one of four
  const LEVEL = {
    e: { s: { scale: 26, shade: 28, close: 15 }, far: 3, gap: 1.5, bot: .42, bots: .6 }, m: { s: { scale: 20, shade: 22, close: 12 }, far: 2, gap: 1.25, bot: .42, bots: .42 }, h: { s: { scale: 15, shade: 17, close: 9 }, far: 1.5, gap: 1.13, bot: .4, bots: .34 },
  };
  const PLAN = { 6: "scale close shade scale close scale", 9: "scale close scale shade scale close scale shade scale", 12: "scale close scale shade close scale shade scale close scale shade scale", all: "" };

  const K = makeShow({
    game: "size", title: "كم حجمه؟", people: "1–8 لاعبين", min: 2, max: 8, bots: true, keep: o => Q.keep(o),
    steps: [["swipe", "اسحبوا المتر", "يطلع شي على الشاشة، وتسحبون المتر في جوالكم لين رقمه الحقيقي"], ["watch", "شوفوا القياس", "المتر يطلع على الشي قدّامكم، ويوقف عند حجمه الصح"], ["vote", "الأقرب يكسب", "والبعيد ما ياخذ شي! ومرات ما يطلع لكم إلا ظله"]],
    opts: [{ k: "n", label: "الجولات", items: [["6", "6"], ["9", "9"], ["12", "12"]] }, { k: "lv", label: "المستوى", items: [["e", "سهل"], ["m", "عادي"], ["h", "صعب"]] }], defaults: { n: "9", lv: "m" },
    make: p => { p.score = 0; }, message: (p, m) => { if (m.t === "act" && m.k === "need") sendPic(p, String(m.q)); else Q.message(p, m); }, start, menu, joined: p => C.joined(p), changed: p => { C.changed(p); if (mode === "play") { spots(); dress(p); } }, left(p) { C.left(p); const n = T.length; T = T.filter(q => q !== p); undress(p); if (mode === "play" && n !== T.length) { Q.strip(T); if (!T.some(q => !q.bot) && K.phase === "play") over(); } },
  });
  const D = K.deck("size.item", SIZES);
  const C = K.cast(S, (p, i, n) => ({ at: [(i - (n - 1) / 2) * Math.min(1.12, 7.4 / n) - .2, .5, 6 + (n > 5 && i % 2 ? -.6 : 0)], act: Acts.idle, mood: "happy", size: n > 5 ? .74 : .8, turn: -(i - (n - 1) / 2) * .05 }));
  const Q = quizKit(S, K, { pose: (p, k) => { p.pose = k; act(p); }, above: 1.5, awards: [["📐", "عين ميزان", p => -(p.near || 9), p => p.near !== undefined && p.near < .12]] });

  // ---------------------------------------------------------------- the measuring ground: rings on the ground, always the same ones: they say nothing about the size of what stands on them
  const SKY = [
    { top: 0x2f8fe6, mid: 0x8fd4ff, low: 0xeafaff, sunC: 0xfff6d8, dir: [-.5, .55, -.7], lightDir: [-.4, .85, .6], light: 0xfff4dc, power: 2.3, amb: 0xffffff, ground: 0x8fc46a, ambP: 1.6, stars: 0, fog: [0xd8f2ff, 50, 210], c: [0x8ed06a, 0x7cc25a] },
    { top: 0x5a4fb8, mid: 0xff9d7a, low: 0xffd98a, sunC: 0xfff0b0, dir: [-.6, .1, -.8], lightDir: [-.5, .8, .6], light: 0xffdfb4, power: 2.2, amb: 0xffece0, ground: 0xc78a5a, ambP: 1.55, stars: 0, fog: [0xffcfa0, 50, 210], c: [0xf0bd78, 0xe5ab64] },
    { top: 0x141a4a, mid: 0x2c3f8f, low: 0x6a62b8, sunC: 0xfff8e0, dir: [-.4, .45, -.8], lightDir: [-.35, .85, .6], light: 0xd8e0ff, power: 2, amb: 0xd0d8ff, ground: 0x6a6aa8, ambP: 1.6, stars: 1, fog: [0x3f4c98, 50, 200], c: [0x6f7fd0, 0x6070c0] },
    { top: 0x3aa6c8, mid: 0xbdf0e6, low: 0xfff4d8, sunC: 0xffffff, dir: [.5, .3, -.8], lightDir: [.35, .85, .6], light: 0xfff0dc, power: 2.25, amb: 0xf4fff8, ground: 0xb89078, ambP: 1.6, stars: 0, fog: [0xe4fbf0, 50, 210], c: [0xf2dfa8, 0xe6cd8c] },
  ];
  const RM = [0, 1].map(i => { const m = S.toon(0xffffff, { rim: .0101 + i * .0001 }); m.depthWrite = false; return m; }), skyTo = (i, d) => { const s = SKY[i % SKY.length], a = RM.map(m => m.color.clone()), b = s.c.map(c => new THREE.Color(c)); S.weather(s, d); if (d) S.tween(d, e => RM.forEach((m, k) => m.color.lerpColors(a[k], b[k], e))); else RM.forEach((m, k) => m.color.copy(b[k])); };
  const RG = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(i ? G.disc(1, 72) : G.disc(1, 40), RM[0]); m.rotation.x = -PI / 2; m.position.y = GY; m.renderOrder = -9 + i * .1; m.receiveShadow = true; m.frustumCulled = false; S.scene.add(m); return m; });
  { const lid = new THREE.Mesh(G.plane(700, 700), new THREE.MeshBasicMaterial({ colorWrite: false })); lid.rotation.x = -PI / 2; lid.position.y = GY - .012; lid.renderOrder = -7; S.scene.add(lid); }
  const rings = (k, x) => { const e0 = Math.ceil(Math.log2(.55 / k)), n = RG.length; RG.forEach((m, i) => { const e = e0 + n - 1 - i; m.scale.setScalar(Math.pow(2, e) * k); m.material = RM[((e % 2) + 2) % 2]; m.position.x = x; }); };
  skyTo(0); S.lit(0, 2, .6, 12); for (let i = 0; i < 9; i++) S.props.cloud(rnd(-62, 62), rnd(16, 32), rnd(-85, -50), rnd(1.6, 3.2));
  { const hills = []; for (let i = 0; i < 18; i++) hills.push([-120 + i * 14 + rnd(-4, 4), GY - .5, -95 + rnd(-10, 10), rnd(0, 6), rnd(.8, 1.6)]); S.many([[G.ball(12, 16), [0x6fae8a, 0xa8dcb0], [0, 0, 0], null, [1.3, .62, 1]], [G.ball(8, 14), [0x62a07e, 0x98d0a4], [11, 0, 4], null, [1.2, .6, 1]]], hills, { ink: .7, cast: false }); }
  // the platform the players look from
  { const w = 0xb0713c, parts = []; for (let i = 0; i < 26; i++) parts.push([G.box(.56, .12, 3.2, .04), i % 2 ? [0x9a5f30, 0xc98a52] : [0xa3683a, 0xd4965c], [-7.25 + i * .58, .43, 6.6]]); for (let i = 0; i < 11; i++) parts.push([G.box(.16, .8, .16, .04), [0x8a4f2a, 0xb0713c], [-7 + i * 1.4, .8, 5.05]], [G.ball(.12, 12), 0xffc23d, [-7 + i * 1.4, 1.25, 5.05]]); parts.push([G.box(15, .12, .2, .05), 0xffd23d, [0, 1.13, 5.05]], [G.box(15, .3, .12, .04), [0x8a4f2a, w], [0, .32, 5.0]]); S.solid(parts, { ink: .9 }); }

  // ---------------------------------------------------------------- the round table a thing turns on, with its sign; the lit cloth behind it for the shadows
  const TB = S.group(); let SIGN = null; { const n = 20, parts = [[G.cyl(2.15, 2.3, .5, 44), 0xfff4e4, [0, .25, 0]], [G.torus(2.15, .09, 44), 0xffc23d, [0, .5, 0], [PI / 2, 0, 0]], [G.cyl(1.9, 1.9, .06, 40), [0xd9c39a, 0xffe9c4], [0, .53, 0]]]; for (let i = 0; i < n; i += 2) { const a = i / n * PI * 2; parts.push([G.box(.72, .3, .08, .03), 0xe8322c, [Math.sin(a) * 2.24, .23, Math.cos(a) * 2.24], [0, a, 0]]); } S.solid(parts, { to: TB }); TB.position.y = GY; TB.visible = false; const s = plate(S, 2.3, .62, { to: TB, at: [0, .4, 2.5], wood: 0x8a4f2a }); s.g.rotation.x = -.2; s.set("كم؟"); SIGN = s.g; }
  const rise = () => { TB.visible = SIGN.visible = true; return S.tween(.45, e => { TB.position.y = GY - 1.1 * (1 - e); }, Ease.back); }, sink = () => TB.visible ? S.tween(.4, e => { TB.position.y = GY - 1.2 * e; }, Ease.in).then(() => { TB.visible = false; }) : Promise.resolve();
  const DARK = new THREE.MeshBasicMaterial({ color: INK, fog: false }), CL = S.group(); { const w = 6.9, h = 5.3, map = S.tex(512, 393, (c, a, b) => { const g = c.createRadialGradient(a / 2, b * .52, 20, a / 2, b * .52, a * .62); g.addColorStop(0, "#fffef4"); g.addColorStop(.55, "#ffefbd"); g.addColorStop(1, "#f5bd6c"); c.fillStyle = g; c.fillRect(0, 0, a, b); }), sheet = new THREE.Mesh(G.plane(w, h), new THREE.MeshBasicMaterial({ map, fog: false })); sheet.position.set(0, h / 2 + .2, 0); CL.add(sheet); S.solid([...[-1, 1].flatMap(s => [[G.cyl(.11, .13, h + .5, 14), [0x8a4f2a, 0xb0713c], [s * (w / 2 + .05), h / 2 + .15, 0]], [G.ball(.2, 14), 0xffc23d, [s * (w / 2 + .05), h + .5, 0]]]), [G.cyl(.1, .1, w + .2, 14), 0xb0713c, [0, h + .24, 0], [0, 0, PI / 2]]], { to: CL }); CL.position.set(0, GY, -2.5); CL.visible = false; }
  const clothUp = () => { CL.visible = true; return S.tween(.55, e => { CL.position.y = GY - 6.4 * (1 - e); }, Ease.back); }, clothDown = () => CL.visible ? S.tween(.4, e => { CL.position.y = GY - 6.6 * e; }, Ease.in).then(() => { CL.visible = false; }) : Promise.resolve();
  // the plinth for long things: the tape runs along its front
  const PH = .74, PL = S.group(); { S.solid([[G.box(1, PH, 1, .02).translate(0, PH / 2, 0), [0x9a5f30, 0xc98a52]]], { to: PL, ink: .8 }); S.solid([[G.box(1.02, .1, 1.04, .02).translate(0, PH - .05, 0), 0xe0ac6c]], { to: PL, ink: .8 }); PL.visible = false; }

  // ---------------------------------------------------------------- the measuring tape. u runs along it from 0; it stands beside high things and lies in front of long ones
  const short = v => v >= 1000 ? +(v / 1000).toFixed(2) + " كم" : v >= 1 ? +v.toFixed(2) + " م" : v >= .01 ? +(v * 100).toFixed(1) + " سم" : +(v * 1000).toFixed(1) + " ملم";
  const TW = 1.1, TP = S.group(), TI = S.group(); TP.add(TI); TP.visible = false; const band = S.solid([[G.box(TW, 1, .06, .02).translate(0, .5, 0), 0xffd23d]], { to: TI, ink: .8 }), tipEnd = S.solid([[G.box(TW + .1, .14, .12, .04), 0xe8322c]], { to: TI, ink: .8 }), reel = S.solid([[G.cyl(.62, .62, .5, 30), [0xd9551a, 0xff8a3c], [0, .3, -.34], [PI / 2, 0, 0]], [G.cyl(.4, .4, .54, 26), 0xfff4e4, [0, .3, -.34], [PI / 2, 0, 0]], [G.cyl(.12, .12, .6, 14), INK, [0, .3, -.34], [PI / 2, 0, 0]]], { to: TI }); void reel;
  const NL = 16, cols = 4, rows = NL / cols, atlas = S.tex(1024, rows * 150, () => {}), lm = new THREE.MeshBasicMaterial({ map: atlas, transparent: true, fog: false });
  const LB = Array.from({ length: NL }, (_, i) => { const g = new THREE.PlaneGeometry(.86, .504), u = g.attributes.uv, a = i % cols, b = Math.floor(i / cols); for (let j = 0; j < 4; j++) u.setXY(j, (a + u.getX(j)) / cols, 1 - (b + 1 - u.getY(j)) / rows); const m = new THREE.Mesh(g, lm); m.position.z = .045; TI.add(m); return m; });
  const NT = 90, zero = Array.from({ length: NT }, () => [0, -9, 0]), minor = S.many([[G.hard(.17, .03, .02), INK, [-TW / 2 + .09, 0, .035]], [G.hard(.17, .03, .02), INK, [TW / 2 - .09, 0, .035]]], zero, { to: TI, ink: 0, cast: false });
  for (const m of [band, tipEnd]) m.receiveShadow = false;
  // near(z): how much smaller something has to be at z, so that from the camera it covers the same as at the place of a long thing
  const near = z => (15.6 - z) / (15.6 - LZ), LZ = -.4;
  // TA.l: how much of its length L is out (0 … 1). put(ax, x, L, k): where it begins, k = units for a metre: numbers in even steps, small lines between them
  const TA = { l: 0, L: 5, ax: "h", x: 0, on: false, step: 1, n: 0, sub: 5, put(ax, x, L, k) {
    TA.ax = ax; TA.x = x; TA.L = L; TA.l = 0; const hz = ax === "h"; if (hz) { TP.position.set(x, GY, -.25); TP.rotation.set(0, 0, 0); TI.rotation.set(0, 0, 0); TP.scale.setScalar(1); } else { TP.position.set(x * near(1.75), GY + .3, 1.75); TP.rotation.set(-.5, 0, 0); TI.rotation.set(0, 0, -PI / 2); TP.scale.setScalar(near(1.75)); }
    const raw = (hz ? .62 : 1.02) / k, e = Math.pow(10, Math.floor(Math.log10(raw) + 1e-9)), d = [1, 2, 5, 10].find(q => q * e >= raw * .999); TA.step = d * e; TA.sub = d === 2 ? 4 : 5; TA.n = Math.min(NL, Math.floor(L / k / TA.step)); atlas.redraw((c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < TA.n; i++) fitText(c, short((i + 1) * TA.step), (i % cols + .5) * 256, (Math.floor(i / cols) + .5) * 150, 232, { px: 100, bold: 1 }); }); LB.forEach(m => { m.rotation.z = hz ? 0 : PI / 2; }); TP.visible = true; TA.draw(k);
  }, draw(k) {
    const l = Math.max(.02, TA.l * TA.L), hz = TA.ax === "h"; band.scale.y = l; tipEnd.position.y = l; LB.forEach((m, i) => { const u = (i + 1) * TA.step * k; m.visible = i < TA.n && u > (hz ? .95 : 1.15) && u < l - (hz ? .25 : .5); if (m.visible) m.position.y = u; }); let n = 0; for (let i = 1; i < NT && n < NT; i++) { const u = i * TA.step / TA.sub * k; if (u > l - .1) break; if (i % TA.sub === 0 && u > .9) continue; minor.put(n++, [0, u, 0]); } minor.show(n); minor.instanceMatrix.needsUpdate = true;
  } };

  // ---------------------------------------------------------------- the guesses on the tape: a face for everybody. st: how large it wants to be (0 = the tape has not reached it yet)
  const MK = new Map(), marksOn = { v: false }; const dress = p => { const o = MK.get(p); if (!o) return; faceImg(p).then(im => { o.tex.redraw((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#2b1206"; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.fillStyle = p.color; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); c.fillStyle = "#fff4e4"; c.beginPath(); c.arc(64, 64, 46, 0, 7); c.fill(); if (im) c.drawImage(im, 16, 14, 96, 96); }); }); };
  const undress = p => { const o = MK.get(p); if (o) { S.drop(o.g); MK.delete(p); } }, mark = (p, v) => { undress(p); const g = S.group(), tex = S.tex(128, 128, () => {}), face = new THREE.Mesh(G.plane(.84, .84), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthTest: false })); face.renderOrder = 6; const line = S.solid([[G.hard(1, .07, .04).translate(.5, 0, 0), new THREE.Color(p.color).getHex()]], { to: g, ink: .8, cast: false }), dot = S.solid([[G.cone(.15, .26, 14), new THREE.Color(p.color).getHex(), [0, 0, 0], [0, 0, PI / 2]]], { to: g, ink: .8, cast: false }), lab = S.text(fmt(v), { h: .36, color: p.color, top: true, to: g }); g.add(face); const o = { p, v, g, tex, face, line, dot, lab, s: 0, st: 0 }; g.visible = false; MK.set(p, o); dress(p); return o; };
  const markDraw = (k, dt) => { const L = [...MK.values()].sort((a, b) => a.v - b.v), n = L.length, hz = TA.ax === "h", nc = n > 5 ? 3 : 2, sc = hz || nc < 3 ? 1 : .8, max = TA.L - .1; if (!n) return;      // three rows of faces over a long thing: smaller ones, so that they stay below the sign
    L.forEach((o, i) => { o.c = i % nc; o.u = clamp(o.v * k, .06, max); o.over = o.v * k > max; o.w = o.u; }); const sp = hz ? .8 : .88 * sc; for (let c = 0; c < nc; c++) { const A = L.filter(o => o.c === c); for (let i = 1; i < A.length; i++) A[i].w = Math.max(A[i].w, A[i - 1].w + sp); for (let i = A.length - 1; i >= 0; i--) A[i].w = Math.min(A[i].w, i + 1 < A.length ? A[i + 1].w - sp : max); }
    for (const o of L) { o.s += (o.st - o.s) * (1 - Math.exp(-dt / .09)); o.g.visible = o.s > .02; if (!o.g.visible) continue; const q = o.s; let ax, ay, bx, by, z; if (hz) { ax = TA.x + TW / 2 + .16; ay = GY + o.u; bx = TA.x + TW / 2 + .95 + o.c * .92; by = GY + Math.max(.32, o.w); z = -.1; } else { ax = (TA.x + o.u) * near(1.15); ay = GY + PH + .1; bx = (TA.x + o.w) * near(1.15); by = GY + clamp(PH + F.top + .55, 2.1, nc < 3 ? 3.7 : 3.3) + o.c * .84 * sc; z = 1.15; } o.g.position.set(0, 0, z); o.face.position.set(bx, by, .08); o.face.scale.setScalar(q * sc); o.lab.visible = o.st > 1.1 && nc < 3; o.lab.position.set(bx, by - .62 * q, .12); const dx = bx - ax, dy = by - ay; o.line.position.set(ax, ay, 0); o.line.rotation.z = Math.atan2(dy, dx); o.line.scale.set(Math.max(.01, Math.hypot(dx, dy) * Math.min(1, q)), 1, 1); o.dot.position.set(ax, ay, .02); o.dot.rotation.z = hz ? (o.over ? -PI / 2 : 0) : o.over ? PI : PI / 2; o.dot.scale.setScalar(Math.min(1, q)); } };

  // ---------------------------------------------------------------- where a thing stands while it is measured: always equally large in the picture, only the numbers on the tape differ. s = units of its measured side, k = units for a metre
  const F = { x: null, o: null, ax: "h", s: 1, k: 1, cx: 0, xl: 0, z: 0, top: 0 };
  const frame = (x, o) => { F.x = x; F.o = o; F.ax = x.ax; if (x.ax === "h") { F.s = Math.min(4.5 / o.h, 5.6 / o.w); const w = o.w * F.s, all = w + .5 + TW + 2.5; F.cx = -5.8 + Math.max(0, 11.6 - all) / 2 + w / 2; F.z = 0; F.k = F.s / x.m; TA.put("h", F.cx + w / 2 + .5 + TW / 2, 5.3, F.k); } else { F.s = Math.min(8 / o.w, (o.h > 2 * o.w ? 4 : 2.4) / o.h); const w = o.w * F.s, L = Math.min(10.2 - o.x0 * F.s, F.s * 1.7), all = Math.max(w, L + o.x0 * F.s); F.xl = -4.8 + (10.2 - all) / 2; F.cx = F.xl + w / 2; F.z = LZ; PL.scale.set(w + .3, 1, Math.min(3.4, Math.max(1.5, o.d * F.s + .3))); F.k = F.s / x.m; TA.put("l", F.xl + o.x0 * F.s, L, F.k); } F.top = o.h * F.s; };
  document.head.insertAdjacentHTML("beforeend", "<style>#szn{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:400 calc(var(--u)*5.4)/1 var(--display);color:#ffd23d;-webkit-text-stroke:calc(var(--u)*1.2) var(--ink);paint-order:stroke fill;white-space:nowrap;pointer-events:none;z-index:3;display:none}#szn.on{display:block}</style>"); $("hud").insertAdjacentHTML("beforeend", '<div id="szn"></div>');
  const num = { on: false, set(t) { $("szn").textContent = t; }, show(v) { num.on = v; $("szn").classList.toggle("on", v); } };      // the number that runs along with the end of the tape
  const quiet = () => { marksOn.v = TA.on = false; num.show(false); TP.visible = PL.visible = false; for (const p of [...MK.keys()]) undress(p); };
  S.on(dt => { if (TA.on) TA.draw(F.k); if (marksOn.v) markDraw(F.k, dt); if (num.on) { const l = TA.l * TA.L, s = S.screen(TA.ax === "h" ? v3(TA.x, GY + l + .55, 0) : v3((TA.x + l) * near(1.6), GY + 1.3, 1.6)), e = $("szn"); e.style.left = s.x + "px"; e.style.top = s.y + "px"; } });

  const VIEW = { menu: [[1.35, 3.6, 15.4], [1.25, 2.85, 0], 34], all: [[0, 3.75, 15.6], [0, 2.95, 0], 34], near: [[.8, 3.4, 13], [-.1, 2.95, 0], 34] }, view = (v, r) => S.glide(...v, r);

  // ---------------------------------------------------------------- the players on the platform: they look at the thing, and turn round when they know how it went
  function act(p) { if (!p.fig) return; p.fig.act = p.pose === "up" ? Acts.wave : p.pose === "yes" ? Acts.cheer : p.pose === "no" ? Acts.sad : Acts.idle; face(p, p.pose === "yes" || p.pose === "no" ? 0 : PI); }
  const face = (p, a) => { const r = p.fig.root, b = r.rotation.y; let d = a - b; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < .02) return; S.tween(.35, e => { r.rotation.y = b + d * e; }, Ease.out); };
  const rowAt = (i, n) => [(i - (n - 1) / 2) * Math.min(1.02, 6 / n) - .05, .5, 6.35 + (n > 6 && i % 2 ? .4 : 0)], stand = (p, i) => { if (!p.fig) return; const s = T.length > 5 ? .72 : .8, r = p.fig.root; p.fig.size = s; r.scale.setScalar(s); r.position.set(...rowAt(i, T.length)); r.rotation.set(0, PI, 0); r.visible = true; p.fig.act = Acts.idle; if (p.fig.name) p.fig.name.visible = false; }, spots = () => T.forEach(stand);

  // ---------------------------------------------------------------- pictures for the phones: the thing by itself, or only its shadow
  const PIC = new Map(), pid = (x, dark) => x.id + (dark ? "~" : ""); function sendPic(p, id) { const o = PIC.get(id); if (o && p && !p.bot) ship(m => K.tell(p, m), id, o.d, { w: o.w, h: o.h }); }
  const shoot = (x, o, dark) => { const id = pid(x, dark); if (!PIC.has(id)) { const r = SN.shot(o.g, { yaw: turnOf(x) }); if (r) { if (dark) { const g = r.cv.getContext("2d"); g.globalCompositeOperation = "source-in"; g.fillStyle = "#2b1206"; g.fillRect(0, 0, r.w, r.h); } PIC.set(id, { d: pack(r.cv), w: r.w, h: r.h }); } if (PIC.size > 8) PIC.delete(PIC.keys().next().value); } for (const p of T) sendPic(p, id); };
  const turnOf = x => x.ax === "h" ? -.45 : 0;

  function clean() { my++; S.clearTime(); if (pod) pod.clear2(); pod = null; Q.clean(); quiet(); TB.visible = CL.visible = false; for (const o of loose) o.free(); loose.clear(); tag.g.visible = false; for (const p of K.players.values()) { p.pose = ""; if (p.fig && p.fig.name) p.fig.name.visible = true; } }
  const loose = new Set(), add = o => { S.scene.add(o.g); loose.add(o); return o; }, away = o => { loose.delete(o); o.free(); };
  const tag = plate(S, 3.5, .95, { wood: 0x3fa353, bg: "#fffdf4" }); tag.g.visible = false; tag.g.traverse(m => { m.castShadow = false; }); const tagAt = (t, em, x, y, z) => { tag.set(t, em); tag.g.visible = true; tag.g.position.set(x, y, z); S.tween(.4, e => tag.g.scale.setScalar(Math.max(.01, e)), Ease.back); };

  // the menu: one thing after another turns on the table, and the tape beside it goes up and down without any number on it
  function menu() {
    clean(); mode = "menu"; T = []; C.place(); skyTo(0); rings(1.2, 0); S.cut(...VIEW.menu); S.offset(.17, .02, true); S.handheld(1); Q.menu(); const L = ["giraffe", "eiffel", "sunflower", "saturn", "phonebox", "burjk", "racket", "pisa"], run = my; let i = 0, o = null, t0 = -99, size = 1; TB.visible = true; TB.position.y = GY; SIGN.visible = false; TA.put("h", 2.98, 4.9, 1); TA.n = 0;
    const off = S.on(dt => { if (run !== my) { off(); return; } let t = S.t - t0; if (t > 5.2) { if (o) away(o); o = add(make(L[i++ % L.length])); size = Math.min(3.6 / o.h, 3.4 / Math.hypot(o.w, o.d * .6)); o.g.position.set(0, GY + .56, 0); o.g.rotation.y = -.75; t0 = S.t; t = 0; } o.g.scale.setScalar(Math.max(.01, size * (t < .5 ? Ease.back(t / .5) : t > 4.9 ? Math.max(0, 1 - (t - 4.9) / .3) : 1))); o.g.rotation.y += dt * .5; TA.l = .56 + .36 * Math.sin(S.t * 1.3); TA.draw(1); });
  }

  // ---------------------------------------------------------------- the rounds
  const fits = (x, lv) => lv === "e" ? x.lv < 3 : lv === "h" ? x.lv === 3 || x.lv === 2 && Math.random() < .35 : x.lv > 1 || Math.random() < .1;
  function plan(kind, lv) {
    if (PLAN.force && PLAN.force.length) { const [k, id] = PLAN.force.shift().split(" "); return { kind: k, x: SIZES.find(x => x.id === id) }; }      // for tests
    // the shadows and the four numbers are hard enough with the famous things too
    const ok = kind === "shade" ? x => SHADE.has(x.id) : kind === "close" ? x => lv === "e" ? x.lv < 3 : x.lv < 3 || Math.random() < .5 : x => fits(x, lv); return { kind, x: D.take(1, ok)[0] || D.take(1, () => true)[0] };
  }
  let NEXT = null; const ready = j => { if (j.o) return; j.o = make(j.x.id); if (j.kind !== "close") shoot(j.x, j.o, j.kind === "shade"); };

  async function start(team) {
    clean(); const run = my; mode = "play"; T = team; K.phase = "play"; K.refresh(); T.forEach(p => { p.score = 0; p.hit = p.run = p.best = 0; p.near = undefined; p.cc = ""; }); C.place(); spots(); Q.strip(T); Q.wait("ساحة القياس", "شوفوا الشاشة"); PIC.clear();
    const lv = K.opts.lv, n = +K.opts.n, kinds = (PLAN.all || PLAN[n]).split(" "), kind = i => kinds[i % kinds.length]; NEXT = plan(kind(0), lv); ready(NEXT);
    skyTo(0); rings(1.2, 0); S.cut([-5, 2.4, 11], [-1, 2.6, 0], 40); S.offset(0, 0, true); view(VIEW.all, .9); K.ribbon("ساحة القياس", "خمّنوا الحجم الحقيقي!", 2200); say("start"); await S.wait(2.1); if (run !== my) return;
    for (let i = 0; i < n; i++) { const j = NEXT, last = i === n - 1; let got = last; const then = () => { if (got) return; got = true; NEXT = plan(kind(i + 1), lv); ready(NEXT); }; NEXT = null; await round(run, j, i, n, last ? 2 : 1, then); if (run !== my) return; then(); }
    over();
  }
  async function round(run, j, i, n, mul, then) {
    const Y = KIND[j.kind], alive = () => run === my; ready(j); if (i) skyTo(i, 1.6); view(VIEW.all, .5); S.offset(.17, 0); spots(); D.saw([j.x]); Q.head({ i: Y.i, n: Y.n, c: Y.c, small: mul > 1 ? "الجولة الأخيرة · دبل!" : "الجولة " + (i + 1) + " من " + n }); Q.wait(Y.n, mul > 1 ? "الجولة الأخيرة، النقاط دبل!" : Y.how); K.ribbon(mul > 1 ? "الأخيرة: النقاط دبل!" : Y.n, mul > 1 ? Y.n : Y.how, 1700); sfx.whoosh(.8); await S.wait(.7); if (!alive()) return;
    await (j.kind === "close" ? four : guess)(alive, j, mul, then); if (!alive()) return; away(j.o); quiet(); spots();
  }
  const story = async (alive, x, then) => { S.soon(.5, () => { if (alive()) then(); }); await Q.story(alive, { nm: x.name, us: fmt(x.m), ul: x.d, p: x.fact }); };
  const diff = r => r < 1.04 && r > .96 ? "بالضبط!" : r < 1.9 && r > .52 ? "فرق \u2066" + Math.round(Math.abs(r - 1) * 100) + "%\u2069" : r > 1 ? "أكبر \u2066×" + +r.toFixed(r < 10 ? 1 : 0) + "\u2069" : "أصغر \u2066×" + +(1 / r).toFixed(1 / r < 10 ? 1 : 0) + "\u2069";
  // the closest gets 10, then 7, 5, 3 ..; exactly right 12, a tenth off at least 8, a quarter off at least 4. Whoever is further off than the level allows gets nothing, the closest one too
  function rate(ans, m, mul, far) { const R = [...ans].map(([p, a]) => ({ p, v: a.v, r: a.v / m, e: Math.abs(Math.log(a.v / m)) })).sort((a, b) => a.e - b.e), V = [10, 7, 5, 3, 2], pts = new Map(), an2 = new Map(); R.forEach(r => { const at = R.findIndex(q => Math.abs(q.e - r.e) < 1e-6), v = r.e <= .04 ? 12 : r.e > Math.log(far) ? 0 : Math.max(V[at] || 1, r.e < .096 ? 8 : r.e < .224 ? 4 : 0); r.n = v * mul; pts.set(r.p, r.n); an2.set(r.p, { ok: v > 0 && (at === 0 || r.e < .224) }); r.p.near = Math.min(r.p.near === undefined ? 9 : r.p.near, r.e); }); return { R, pts, an2 }; }

  // it comes up on the round table and turns. dark: only its shadow is to be seen. → a function that stops the turning
  async function appear(alive, x, o, dark) {
    const show = Math.min(3.5 / o.h, 4.4 / Math.hypot(o.w, o.d * .6)); add(o); o.g.position.set(0, GY + .56, 0); o.g.scale.setScalar(.01); o.g.rotation.y = turnOf(x); if (dark) { o.m.material = DARK; clothUp(); } rise(); sfx.stone(.6); await S.wait(dark ? .5 : .3); if (!alive()) return () => {};
    S.tween(.55, e => o.g.scale.setScalar(Math.max(.01, show * e)), Ease.back); sfx.boing(1); if (!dark) S.pow([0, GY + 1.6, 1], .8); let turn = !dark || K.opts.lv !== "h"; const spin = S.on(dt => { if (turn) o.g.rotation.y += dt * (dark ? .45 : x.ax === "h" ? .7 : .55); }); await S.wait(.6); return () => { turn = false; spin(); };
  }
  // the light goes on: it was this
  async function unveil(alive, x, o) { sfx.roll(.6); await S.wait(.6); if (!alive()) return; o.m.material = S.paint; clothDown(); K.flash("#fff7d8", .7, 320); S.pow([0, GY + 1.8, 1], 1); sfx.tada(.6); Q.ask(x.name, "هذا هو!"); await S.wait(1.3); }
  // it comes down from the table, and the tape climbs along it until the real number. L: [[player, value], …] · pass(v): the tape has come to v
  async function measure(alive, x, o, L, pass) {
    const a = o.g.rotation.y, r0 = turnOf(x), b = Math.round((a - r0) / (2 * PI)) * 2 * PI + r0, p0 = o.g.position.clone(), s0 = o.g.scale.x; sink(); frame(x, o); TP.visible = false; for (const [p, v] of L) mark(p, v); const q = unitOf(x.m), dec = x.m * q.k < 10 ? Math.max(1, q.d) : q.d, W = [...MK.values()].sort((c, d) => c.v - d.v), f = F.ax === "h", y1 = GY + (f ? 0 : PH); let i = 0, txt = "", next = 0; if (!f) { PL.visible = true; PL.position.set(F.cx, GY - PH, F.z); S.tween(.45, e => { PL.position.y = GY - PH * (1 - e); }, Ease.out); }
    await S.tween(.6, e => { o.g.rotation.y = lerp(a, b, e); o.g.scale.setScalar(lerp(s0, F.s, e)); o.g.position.set(lerp(p0.x, F.cx, e), lerp(p0.y, y1, e) + Math.sin(e * PI) * .5, lerp(0, F.z, e)); }, Ease.io); if (!alive()) return; sfx.thud(.6); S.puff([F.cx, y1 + .1, 1], { n: 6, size: .25 });
    const goal = F.s / TA.L, reach = v => { while (i < W.length && W[i].v <= v) { const k = W[i++]; k.st = 1; sfx.pop(.85 + i * .09); } }; TP.visible = true; TA.on = marksOn.v = true; TA.l = 0; num.set(fmtAs(0, x.m, 0)); num.show(true); sfx.whip(.6); await S.wait(.35); if (!alive()) return; S.soon(1.9, () => { if (alive()) sfx.roll(.7); });
    await S.tween(3.5, (e, r) => { TA.l = goal * e; const v = x.m * e, t = r >= 1 ? fmt(x.m) : fmtAs(v, x.m, dec); if (t !== txt) { txt = t; num.set(t); } reach(v); if (pass) pass(v); if (S.t > next) { next = S.t + .05 + r * r * .16; sfx.tock(.55 + e * .7); } }, r => 1 - Math.pow(1 - r, 2.6)); if (!alive()) return; TA.l = goal; num.show(false); o.g.scale.setScalar(F.s);
    const ty = y1 + F.top; tagAt(fmt(x.m), x.name, f ? clamp(Math.min(F.cx, TA.x - TW / 2 - 1.8), -3.2, 2) : clamp(F.cx, -1.6, 1), f ? Math.min(6.55, ty + .72) : L.length ? 6.6 : ty + .8, 1); sfx.stamp(1); S.shake(.4); S.confetti([F.cx, ty + .6, 1.4], 50, .9); await S.wait(.55); if (!alive()) return; if (i < W.length) sfx.whip(.5); await S.tween(.75, e => { TA.l = lerp(goal, 1, e); reach(TA.l * TA.L / F.k); }, Ease.io); reach(Infinity);
  }
  // how large is it? (or: whose shadow is this, and how large is it?)
  async function guess(alive, j, mul, then) {
    const x = j.x, o = j.o, dark = j.kind === "shade", lv = LEVEL[K.opts.lv], what = dark ? (x.ax === "h" ? "الارتفاع" : "الطول") : x.d, title = dark ? "وش هو؟ وكم حجمه؟" : x.name, stop = await appear(alive, x, o, dark); if (!alive()) return stop(); Q.ask(title, what + "؟");
    const ans = await Q.gather(alive, { k: "scale", secs: lv.s[j.kind], last: true, msg: { q: title, sub: what + "؟", id: pid(x, dark), ax: x.ax, w: +o.w.toFixed(3), h: +o.h.toFixed(3), x0: +o.x0.toFixed(3) }, parse: (p, m) => { const v = +m.v; return v > .0005 && v < 30000 ? v : null; }, saved: (p, v) => ({ l: fmt(v), em: "تخمينكم" }), bot: () => [rnd(4, 12), x.m * Math.exp((Math.random() + Math.random() - 1) * 2 * (lv.bot + (dark ? .12 : 0)))] }); stop(); if (!alive()) return;
    Q.wait("شوفوا الشاشة"); if (dark) { await unveil(alive, x, o); if (!alive()) return; } Q.ask("نقيس..", x.d); await measure(alive, x, o, [...ans].map(([p, a]) => [p, a.v])); if (!alive()) return;
    const { R, pts, an2 } = rate(ans, x.m, mul, lv.far), best = R[0], hit = best && best.n > 0; for (const [p, k] of MK) k.st = hit && p === best.p ? 1.35 : .86; Q.ask(fmt(x.m), hit || !best ? x.d : "محد قرّب منه!"); Q.list(R.slice(0, 6).map((r, i) => ({ p: r.p, t: r.e <= .04 ? "بالضبط!" : fmt(r.v), v: r.n ? "+" + r.n : "0", w: i === 0 && hit })));
    Q.judge(an2, pts, { u: x.name + " · " + fmt(x.m), res: p => { const r = R.find(q => q.p === p); return { h: !r ? "راح الوقت!" : r.e <= .04 ? "بالضبط!" : r === best && hit ? "الأقرب!" : diff(r.r) }; } }); if (hit) sfx.great(1); else sfx.aww(.8); await leave(alive, x, o, 3.2, then);
  }
  // four numbers that are close to each other: which one is true?
  const nums = (m, gap) => { const q = unitOf(m), t = +(m * q.k).toFixed(q.d), dec = (String(t).split(".")[1] || "").length, step = dec ? Math.pow(10, -dec) : t >= 100 ? (t % 10 === 0 ? 10 : t % 5 === 0 ? 5 : 1) : t >= 50 && t % 5 === 0 ? 5 : t < 2 ? .1 : t < 10 ? .5 : 1, at = Math.floor(Math.random() * 4), V = [t], r = v => +(Math.round(v / step) * step).toFixed(2); for (let i = at + 1; i < 4; i++) V.push(Math.max(r(V[V.length - 1] + step), r(t * Math.pow(gap, i - at)))); for (let i = at - 1; i >= 0; i--) { const v = Math.min(r(V[0] - step), r(t * Math.pow(gap, i - at))); if (v <= 0) V.push(r(V[V.length - 1] * gap + step)); else V.unshift(v); } return V.map(v => ({ s: +v.toFixed(2) + " " + q.u, ok: v === t, v: v === t ? m : v / q.k })); };
  async function four(alive, j, mul, then) {
    const x = j.x, o = j.o, lv = LEVEL[K.opts.lv], OP = nums(x.m, lv.gap), secs = lv.s.close, stop = await appear(alive, x, o); if (!alive()) return stop(); Q.ask(x.name, x.d + "؟"); Q.opts(OP);
    const ans = await Q.choose(alive, OP, { secs, skill: lv.bots, val: () => 6 + Math.round(4 * Q.left() / secs), msg: { q: x.name, sub: x.d + "؟" } }); stop(); if (!alive()) return; Q.wait("شوفوا الشاشة"); OP.forEach((_, i) => Q.voters(i, T.filter(p => ans.get(p) && ans.get(p).i === i)));
    const out = new Set(); await measure(alive, x, o, [...ans].map(([p, a]) => [p, OP[a.i].v]), v => OP.forEach((q, i) => { if (!q.ok && !out.has(i) && v > q.v) { out.add(i); Q.wear(i, "no"); } })); if (!alive()) return;
    OP.forEach((q, i) => Q.wear(i, q.ok ? "yes" : "no")); const pts = new Map(); for (const [p, a] of ans) if (a.ok) pts.set(p, (a.w + (p.run >= 2 ? 2 : 0)) * mul); for (const [p, k] of MK) k.st = pts.has(p) ? 1.05 : .8; if (pts.size) sfx.great(1); else sfx.aww(.8); Q.judge(ans, pts, { u: x.name + " · " + fmt(x.m), res: (p, r) => r && p.run >= 3 ? { x: "🔥 " + p.run + " ورا بعض!" } : {} }); await leave(alive, x, o, 3, then);
  }
  // the story of it, and off it goes
  async function leave(alive, x, o, secs, then) { await S.wait(secs); if (!alive()) return; for (const k of MK.values()) k.st = 0; S.tween(.25, e => tag.g.scale.setScalar(Math.max(.01, 1 - e))).then(() => { tag.g.visible = false; }); view(VIEW.near, .6); await story(alive, x, then); if (!alive()) return; tag.g.visible = false; view(VIEW.all, .4); sfx.whoosh(.7); PL.visible = TP.visible = false; await S.tween(.35, e => { o.g.position.y = GY + 9 * e; }, Ease.in); }

  function over() {
    clean(); mode = "end"; C.place(); for (const p of K.players.values()) if (p.fig) p.fig.root.visible = false; skyTo(1, 1.5); rings(1.2, 0); const L = [...T].sort((a, b) => b.score - a.score), tie = L.length > 1 && L[0].score === L[1].score; for (const [id, x, z, s, t] of [["giraffe", -4.6, -2.2, 4.6, .4], ["burjk", 4.7, -2.6, 5, 0], ["elephant", -7.6, -3, 3, .5]]) { const o = add(make(id)); o.g.position.set(x, GY, z); o.g.scale.setScalar(s); o.g.rotation.y = t; }
    pod = S.podium(L.slice(0, 3), [0, GY, 1.4], { crowned: () => sfx.tada() }); view([[0, 3.7, 12.4], [0, 2.7, .6], 35], .7); S.offset(.24, 0); for (let i = 0; i < 5; i++) S.soon(1.6 + i * .6, () => S.confetti(v3(rnd(-3, 3), 5.6, 1), 34, .9));
    K.finish({ title: tie ? "تعادل!" : L[0] ? wins(L[0].name) : "انتهت", color: tie || !L[0] ? "" : L[0].color, sub: "باقي \u2066" + D.left() + "\u2069 شي ما شفتوه", rows: L.map(p => ({ p, score: p.score, note: p.near !== undefined && p.near < .5 ? "أقرب تخمين: " + diff(Math.exp(p.near)) : "" })), awards: Q.awards(T), tie, delay: 1900 });
  }
  menu(); K.run(S, dt => { Q.update(dt); });
  window.__game = { K, S, Q, D, F, TA, MK, KIND, PLAN, LEVEL, plan, ready, round, nums, rate, frame, measure, tagAt, mark, marks: markDraw, clean, make, add, SIGN, TB, away, quiet, PL, TP, view, VIEW, over, SIZES, rings, get T() { return T; }, get my() { return my; }, get mode() { return mode; }, set next(j) { NEXT = j; } };
}
