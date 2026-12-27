// What is seen of the archery game: the camera, the archers, sights, name plates, numbers that fly up. The rules are in archeryplay.js, the 3D world in archery3d.js.
import { createRange } from "./archery3d.js?v=1798346876";
import { pacer } from "./toon3d.js?v=1798346876";
const TAU = Math.PI * 2, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), unit = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
let R = null, SK = null, W = 1, H = 1, U = 1, ctx = null; const pace = pacer({ full: Math.min(devicePixelRatio || 1, 1.25), set: q => R.size(W, H, q), easy: n => R.easy(n) });

// ------------------------------------------------------------------ the archers
function bend(A, B, l1, l2, pole) {                      // two bones from A to B: where the joint goes, bulging towards pole
  let L = len(sub(B, A)); const dir = unit(sub(B, A)), max = (l1 + l2) * .998; if (L > max) { L = max; B = add(A, dir, L); } L = Math.max(L, Math.abs(l1 - l2) + .02); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); return [add(add(A, dir, a), unit(add(pole, dir, -dot(pole, dir))), h), B];
}
const BODY = new Map(), dark = c => "#" + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .52).toString(16).padStart(2, "0")).join("");
function pose(p, a, dt) {
  let B = BODY.get(p.id); if (!B) BODY.set(p.id, B = { up: 0, pull: 0, aim: [0, .98, .1], cheer: 0, sad: 0, x: stand(p) });
  const k = r => 1 - Math.exp(-dt * r), t = clock + p.slot * 1.3, busy = K.phase === "play" || K.phase === "countdown"; B.x += (stand(p) - B.x) * k(6); B.up += ((busy ? 1 : 0) - B.up) * k(7); B.cheer += ((p.mood > 0 ? 1 : 0) - B.cheer) * k(8); B.sad += ((p.mood < 0 ? 1 : 0) - B.sad) * k(6);
  const [sx, sy] = sway(p), d = rayAt(...aimPx(p.cx + sx, p.cy + sy)), far = add(CAM.pos, d, (26 - CAM.pos[1]) / d[1]); B.aim = unit(mixv(B.aim, unit(sub(far, [B.x, 0, 1.42])), k(24)));
  const since = clock - p.loose, w = Math.max(.25, wait(p)), load = clamp(since / w, 0, 1), pull = pulled(p); B.pull = p.draw ? Math.max(pull, B.pull) : since < .06 ? B.pull * .3 : 0; const kick = since < .3 ? 1 - since / .3 : 0;
  const up0 = B.up * (1 - B.cheer), ry = lerp(.25, 1.02, up0), hop = B.cheer * Math.abs(Math.sin(t * 6)) * .26, breathe = Math.sin(t * 2.6) * .008, hip = [0, -.02 - kick * .03, SK.hip - .07 + breathe + hop], up = unit([.02 - kick * .05, .03 + B.sad * .4, 1]); let right = [Math.cos(ry), -Math.sin(ry), 0]; right = unit(add(right, up, -dot(right, up)));
  const front = unit(cross(up, right)), chest = add(hip, up, SK.torso), shR = add(add(chest, right, SK.shw), up, -.05), shL = add(add(chest, right, -SK.shw), up, -.05), hr = [Math.cos(ry * .8), -Math.sin(ry * .8), 0], legs = []; for (const s of [-1, 1]) { const Hp = add(add(hip, hr, s * SK.hpw), [0, 0, -.04]), foot = [s * .1, -s * .2 * (1 - B.cheer * .5), .09 + hop], [kn, an] = bend(Hp, foot, SK.th, SK.sn, [s * .2 + .5, .5, 0]); legs.push([Hp, kn, an]); }
  const A = B.aim, low = [.12, .5, -.62], aimR = unit(mixv(low, A, up0)); let grip = add(shL, aimR, .5), hand = add(grip, aimR, -(.13 + .5 * B.pull)), bowUp = [.24, 0, 1];
  if (busy && since < w && !p.draw) { const q = [.1, -.3, 1.62], n = add(grip, aimR, -.13), away = add(n, [.16, -.28, .04]); hand = load < .22 ? mixv(add(grip, aimR, -.62), away, load / .22) : load < .5 ? mixv(away, q, soft((load - .22) / .28)) : mixv(q, n, soft((load - .5) / .4)); }
  if (up0 < .98) { hand = mixv([.3, .1, .82], hand, up0); }
  if (B.cheer > .02) { const c = B.cheer; grip = mixv(grip, [-.36, .1, 1.98 + hop + Math.sin(t * 9) * .04], c); hand = mixv(hand, [.36, .06, 1.94 + hop - Math.sin(t * 9) * .05], c); bowUp = mixv(bowUp, [-.5, 0, .9], c); }
  const [elL, wrL] = bend(shL, grip, SK.ua, SK.fa, [-.4, -.1, -1]), [elR, wrR] = bend(shR, hand, SK.ua, SK.fa, up0 > .5 ? [1, -.7, .35] : [.8, -.6, -.4]); const nor = B.cheer > .5 ? [0, 1, 0] : aimR, bu = unit(add(bowUp, nor, -dot(bowUp, nor)));
  const head = add(add(chest, up, .12), [0, .03 + B.sad * .07, .205 - B.sad * .05]), hf = unit(B.sad > .5 ? [0, .8, -.6] : B.cheer > .5 ? [Math.sin(t * 2) * .3, 1, .15] : mixv([Math.sin(t * .5) * .4, 1, 0], A, B.up)), J = new Float32Array(63);
  [hip, chest, head, shL, elL, wrL, shR, elR, wrR, ...legs[0], ...legs[1], wrL].forEach((q, i) => { J[i * 3] = B.x + q[0]; J[i * 3 + 1] = q[1]; J[i * 3 + 2] = q[2]; }); [bu, nor, front, hf].forEach((q, i) => J.set(q, (16 + i) * 3));
  const L = R.LOOKS[p.look % 6]; a.dress(Object.assign({}, L, { shirt: [p.color, dark(p.color)], band: L.girl ? 0xffffff : undefined, cap: L.hair === "cap" ? parseInt(p.color.slice(1), 16) : undefined, name: p.name, num: "" })); a.set(J, dt, p.mood > 0 ? 1 : p.mood < 0 ? -1 : p.draw ? .5 : 0); a.scale(1.12);
  a.tool(B.pull * (p.draw ? 1 : .2), busy && p.arrows !== 0 && (p.draw > 0 || load > .62), p.hot);
}

// ------------------------------------------------------------------ the camera
let shot = null, from = null, cutT = 0, cutD = 1, winner = null, happy = true;
const goTo = (name, secs) => { if (shot && shot.name === name) return; from = shot ? shot.now : null; shot = { name, t: 0, now: from }; cutT = 0; cutD = from ? secs : 0; };
function director(dt) {
  if (K.phase === "setup" || (K.phase === "over" && !winner)) goTo("menu", 1.2); else if (K.phase === "countdown") goTo("open", .01); else if (K.phase === "play") goTo("play", .7); else goTo("won", .9);
  shot.t += dt; cutT += dt; const t = shot.t; let c;
  if (shot.name === "menu") { const a = Math.sin(clock * .11) * .5; c = { pos: [Math.sin(a) * 24, 16 - Math.cos(a) * 24, 4.6 + Math.sin(clock * .17)], at: [0, 20, 3.4], fov: 44 }; }
  else if (shot.name === "open") { const u = soft(t / 3.4), a = lerp(2.75, 0, u), r = lerp(17, 22, u); c = { pos: [Math.sin(a) * r, 14 - Math.cos(a) * r, lerp(3, 3.5, u) + 8.5 * Math.sin(Math.PI * u)], at: mixv([0, 0, 2], CAM.at, soft((t - .8) / 2.4)), fov: lerp(50, CAM.fov, u) }; }
  else if (shot.name === "won") { const a = Math.sin(t * .4) * .5 + .3, x = winner ? stand(winner) : 0, r = winner ? 4.6 : 9 + people().length * .4; c = { pos: [x + Math.sin(a) * r, Math.cos(a) * r, winner ? 1.9 : 4.4], at: [x, 0, 1.25], fov: 40 }; }
  else c = CAM; let now = c; if (cutT < cutD && from) { const k = soft(cutT / cutD); now = { pos: mixv(from.pos, c.pos, k), at: mixv(from.at, c.at, k), fov: lerp(from.fov, c.fov, k) }; }
  shot.now = now; if (quake > 0) { const q = quake * .16; now = { pos: add(now.pos, [Math.sin(clock * 61) * q, 0, Math.cos(clock * 53) * q]), at: add(now.at, [Math.sin(clock * 47) * q * 1.6, 0, Math.cos(clock * 59) * q * 1.6]), fov: now.fov, roll: Math.sin(clock * 43) * quake * .012 }; } R.look(now);
}

// ------------------------------------------------------------------ what the rules ask for
const hex = c => parseInt(c.slice(1), 16);
window.VIEW = {
  get at() { return R.at; }, place(i, castle, fresh) { R.place(i); R.defend(castle); if (fresh) { R.reset(); BODY.clear(); winner = null; } },
  add: t => R.add(t), drop: t => R.drop(t), clean(t) { if (t.disc) for (const a of t.disc.children.slice()) if (a.userData.vane) { a.visible = false; t.disc.remove(a); } },
  stuck(f, t, q) { if (!f.m) f.m = R.arrow(f.hot ? "#ff7a1a" : f.p.color); const a = path(f, q[1] - .6), d = sub(q, a); R.aim(f.m, q[0], q[1], q[2], ...d, .34); f.stuck = true; R.stick(f.m, t); R.smash(q[0], q[1] - .2, q[2], t ? 5 : 4, t ? [0xe2b765, 0xc99a45] : [0xb99a6a, 0x8a7a5a], 2.4, .5); if (f.hot) R.burst(q[0], q[1] - .3, q[2], 26, 0xff8a2a, 5, { size: .3 }); },
  bull(q, c) { R.burst(q[0], q[1] - .4, q[2], 46, hex(c), 7, { size: .24, life: .9 }); R.burst(q[0], q[1] - .4, q[2], 30, 0xffe08a, 5, { size: .3, life: .7 }); },
  golden(t) { R.smash(t.x, t.y - .2, t.z, 22, [0xffd23b, 0xffb52e, 0xfff0b0], 8, 1.1); R.burst(t.x, t.y - .3, t.z, 80, 0xffd23b, 9, { size: .3, life: 1.1 }); },
  pop(t) { const c = t.kind === "gift" ? 0xffffff : t.bomb ? 0xff5a2a : t.col; R.burst(t.x, t.y - .2, t.z, 34, c, 7, { size: .24, g: 4 }); R.smash(t.x, t.y, t.z, 10, [c, c, 0xffffff], 5, .7); },
  shatter(t, soft) { const c = t.gold ? 0xffc23d : t.col; R.smash(t.x, t.y, Math.max(.3, t.z), soft ? 6 : 16, [c, c, 0xffffff], soft ? 2.5 : 7, 1.1); if (!soft) R.burst(t.x, t.y - .2, t.z, 26, c, 6, { size: .22 }); },
  feathers(t) { R.smash(t.x, t.y, t.z + .4, 12, [0xffdf3a, 0xffffff, 0xf5b81f], 4, .7); },
  boom(x, y, k, z = 1) { R.burst(x, y, z, 90 * k, 0xff8a2a, 13, { size: .7, life: .8, g: 3 }); R.burst(x, y, z, 50 * k, 0xffe08a, 8, { size: .9, life: .5, g: 0 }); R.smash(x, y, z, 18, [0xe0362c, 0x4a4f5e, 0xffc23d], 9, 1.2); },
  ouch(t, q, c) { R.burst(q[0], q[1] - .3, q[2], 18, hex(c), 5, { size: .22 }); }, shield(t) { R.smash(t.x, t.y - 1, t.z, 14, [0xa4693a, 0x7a4a2a, 0x6f7586], 6, 1.1); },
  poof(t) { const n = t.kind === "boss" ? 3 : 1; R.burst(t.x, t.y, t.z, 40 * n, 0xffffff, 5 * Math.sqrt(n), { size: .5, life: .7, g: -1 }); R.smash(t.x, t.y, t.z, 12 * n, [{ run: 0xff7a59, tank: 0x7d6bff, fly: 0x35c8b4, boss: 0xe0365f }[t.kind], 0xffffff], 6, .9); if (n > 1) R.confetti(4, 0, 14); },
  crash(t) { R.smash(t.x, 3.2, 1, 22, [0xd8cdb8, 0xb5a88f, 0xf0e6d2], 7, 1.3); R.burst(t.x, 3.2, 1.2, 40, 0xffb08a, 7, { size: .5 }); },
  win(p, won) { winner = p; happy = won; if (won) R.confetti(6, p ? stand(p) : 0, 2); },
};

// ------------------------------------------------------------------ over the picture
const FONT = "Lalezar, Changa, 'Segoe UI', sans-serif", TEXT = "Tajawal, 'Segoe UI', sans-serif";
function word(t, x, y, s, col, o = {}) { ctx.font = (o.bold || "") + " " + s + "px " + (o.font || FONT); ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = /[\u0600-\u06FF]/.test(t) ? "rtl" : "ltr"; if (o.edge !== 0) { ctx.lineJoin = "round"; ctx.lineWidth = o.edge || s * .22; ctx.strokeStyle = o.ink || "rgba(28,13,5,.85)"; ctx.strokeText(t, x, y); } ctx.fillStyle = col; ctx.fillText(t, x, y); }
const slab = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const flame = (x, y, s) => { const k = 1 + Math.sin(clock * 15) * .07; s *= k; ctx.fillStyle = "#ff6a1a"; ctx.beginPath(); ctx.moveTo(x, y - 17 * s); ctx.bezierCurveTo(x + 16 * s, y - 4 * s, x + 15 * s, y + 15 * s, x, y + 15 * s); ctx.bezierCurveTo(x - 15 * s, y + 15 * s, x - 15 * s, y, x - 7 * s, y - 7 * s); ctx.bezierCurveTo(x - 5 * s, y - s, x + s, y - 5 * s, x, y - 17 * s); ctx.fill(); ctx.fillStyle = "#ffd43b"; ctx.beginPath(); ctx.ellipse(x, y + 8 * s, 6 * s, 7 * s, 0, 0, 7); ctx.fill(); };
function sight(p) {                                      // where a phone points: a ring that closes while the bow is drawn
  const [sx, sy] = sway(p), [x, y] = aimPx(p.cx + sx, p.cy + sy), k = pulled(p), r = lerp(31, 17, k) * U, ready = p.cool <= clock && p.arrows !== 0, c = p.hot ? "#ff7a1a" : p.color; ctx.globalAlpha = ready ? 1 : .5; ctx.lineCap = "round";
  for (const [w, col] of [[8.5 * U, "rgba(20,8,2,.6)"], [4.6 * U, c]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, n = p.triple > 0 && !(i % 2) ? 16 : 9; ctx.moveTo(x + Math.cos(a) * (r - 6 * U), y + Math.sin(a) * (r - 6 * U)); ctx.lineTo(x + Math.cos(a) * (r + n * U), y + Math.sin(a) * (r + n * U)); } ctx.stroke(); }
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 4.4 * U, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.8 * U, 0, 7); ctx.fill();
  if (p.draw) { ctx.lineWidth = 5 * U; ctx.strokeStyle = "rgba(20,8,2,.55)"; ctx.beginPath(); ctx.arc(x, y, r + 13 * U, 0, 7); ctx.stroke(); ctx.strokeStyle = k >= 1 ? (clock - p.draw > SHAKY ? "#ff5a5a" : "#fff") : "#ffd43b"; ctx.beginPath(); ctx.arc(x, y, r + 13 * U, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); } else if (!ready && p.arrows !== 0) { const u = clamp(1 - (p.cool - clock) / wait(p), 0, 1); ctx.lineWidth = 4 * U; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, r + 9 * U, -Math.PI / 2, -Math.PI / 2 + u * TAU); ctx.stroke(); }
  ctx.globalAlpha = 1; if (people().length > 1) word(p.name, x, y - r - 23 * U, 21 * U, p.color, { edge: 5 * U });
}
function plate(p, lead) {                                // a name with its score, at the archer's feet
  const at = R.project(BODY.get(p.id) ? BODY.get(p.id).x : stand(p), 0, 0); if (!at) return; const n = people().length, w = Math.min(214 * U, W / n - 12 * U), h = 58 * U, x = at.x - w / 2, y = H - h - 9 * U, off = !K.online(p); ctx.globalAlpha = off ? .5 : 1; slab(x, y + 4 * U, w, h, 18 * U, "rgba(20,8,2,.45)"); slab(x, y, w, h, 18 * U, "#fff4e4"); slab(x, y, w, 9 * U, [18 * U, 18 * U, 0, 0], p.color);
  const nw = w * .5; let s = 21 * U; ctx.font = "800 " + s + "px " + TEXT; while (ctx.measureText(p.name).width > nw && s > 9 * U) { s -= U; ctx.font = "800 " + s + "px " + TEXT; } word(p.name, x + w - 13 * U, y + 26 * U, s, "#2b1206", { font: TEXT, bold: "800", edge: 0, align: "right" });
  word(String(Math.round(p.shown)), x + 13 * U, y + 35 * U, 36 * U, "#d8430c", { edge: 0, align: "left" }); let sub = p.arrows >= 0 ? p.arrows ? "باقي " + many(p.arrows, "سهم", "سهمين", "أسهم") : "خلصت الأسهم" : p.twice > 0 ? "دبل " + Math.ceil(p.twice) : p.quick > 0 ? "سريع " + Math.ceil(p.quick) : p.triple > 0 ? "ثلاثي ×" + p.triple : p.hot ? "سهم النار" : p.run > 1 ? p.run + " ورا بعض" : lead ? "المتصدر" : off ? "غير متصل" : "";
  if (sub) word(sub, x + w - 13 * U, y + 46 * U, 15 * U, p.hot || p.twice > 0 ? "#d8430c" : "#7a5a48", { font: TEXT, bold: "800", edge: 0, align: "right" }); if (p.hot) flame(x + w / 2, y - 8 * U, .95 * U); ctx.globalAlpha = 1;
}
function hud() {
  ctx.setTransform(HD, 0, 0, HD, 0, 0); ctx.clearRect(0, 0, W, H); const l = people(), on = K.phase === "play" || K.phase === "countdown"; if (K.phase === "setup" || K.phase === "over") return;
  const near = K.phase === "play" || (K.phase === "countdown" && shot && shot.name === "open" && shot.t > 3.1);      // not while the camera still flies over the range
  if (near) { const top = Math.max(1, ...l.map(p => p.score)); for (const p of l) plate(p, l.length > 1 && p.score === top); for (const p of l) if (K.online(p)) sight(p); }
  for (const t of T) if (t.hp && t.max > 1 && !t.dead) { const a = R.project(t.x, t.y, t.z + t.r * 1.5); if (a) { const w = 130 * U; slab(a.x - w / 2, a.y, w, 13 * U, 7 * U, "rgba(20,8,2,.7)"); slab(a.x + w / 2 - 2 * U - (w - 4 * U) * t.hp / t.max, a.y + 2 * U, (w - 4 * U) * t.hp / t.max, 9 * U, 5 * U, "#ff4f6d"); } }
  for (const f of floats) { const a = R.project(f.x, f.y, f.z); if (!a) continue; const u = f.t / 1.5, s = 40 * U * f.size * (f.t < .12 ? .5 + f.t / .12 * .7 : 1.2 - Math.min(.2, (f.t - .12) * 1.4)); ctx.globalAlpha = clamp((1 - u) * 3, 0, 1); word(f.text, a.x, a.y - 58 * U * u, s, f.color); if (f.small) word(f.small, a.x, a.y - 58 * U * u + s * .78, 22 * U, "#fff"); ctx.globalAlpha = 1; }
  if (K.phase === "play" && ban && clock - banT < 2.6) { const u = clock - banT, a = Math.min(1, u * 5, (2.6 - u) * 3), y = H * .2; ctx.globalAlpha = a; word(ban, W / 2, y - (1 - Math.min(1, u * 5)) * 20 * U, 50 * U, "#ffd43b"); ctx.globalAlpha = 1; }
  if (on && K.opts.more && K.opts.wind) { const n = Math.round(Math.abs(wind) * 18 * K.opts.wind), x = 118 * U, y = 118 * U, w = clamp(Math.abs(wind) * 46, 10, 46) * U, s = Math.sign(wind); slab(x - 92 * U, y - 30 * U, 184 * U, 60 * U, 18 * U, "rgba(28,13,5,.82)"); ctx.strokeStyle = "#8fd8ff"; ctx.lineWidth = 7 * U; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x - 38 * U - s * w / 2, y); ctx.lineTo(x - 38 * U + s * w / 2, y); ctx.lineTo(x - 38 * U + s * (w / 2 - 13 * U), y - 11 * U); ctx.moveTo(x - 38 * U + s * w / 2, y); ctx.lineTo(x - 38 * U + s * (w / 2 - 13 * U), y + 11 * U); ctx.stroke(); word("ريح " + n, x + 42 * U, y, 24 * U, "#fff", { edge: 0 }); }
}
function bar() {
  const m = mode(), o = K.opts; $("modeLine").textContent = m === "castle" ? "الموجة " + Math.max(1, waveNo) + " من " + SIEGE.length : m === "fair" && wave && wave.def ? wave.def.name.split("!")[0] : MODES[m]; const big = $("bigLine");
  if (m === "castle") { const h = "<i>" + "♥".repeat(Math.max(0, hearts)) + "</i>" + "♥".repeat(Math.max(0, HEARTS - hearts)); if (big.__h !== h) { big.__h = h; big.innerHTML = h; } big.className = "hearts"; }
  else { big.__h = null; const s = Math.max(0, Math.ceil(K.phase === "countdown" && o.goal === "time" ? o.time : left)); big.textContent = o.goal === "time" ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : o.goal === "points" ? Math.max(0, ...people().map(p => p.score)) + " / " + o.points : many(people().reduce((a, p) => a + Math.max(0, p.arrows), 0), "سهم", "سهمين", "أسهم"); big.className = o.goal === "time" && K.phase === "play" && left < 10.5 ? "low" : ""; }
}

// ------------------------------------------------------------------ every frame
let prev = 0, HD = 1;
function resize() { W = innerWidth; H = innerHeight; U = Math.min(W / 1280, H / 720); HD = Math.min(devicePixelRatio || 1, 1.5); const h = $("hud"); h.width = W * HD; h.height = H * HD; ctx = h.getContext("2d"); if (R) R.size(W, H, pace.ratio); }
function picture(dt) {
  const l = people(); R.archers.forEach((a, i) => { if (l[i] && K.phase !== "setup") pose(l[i], a, dt); else a.hide(); }); director(dt);
  for (const f of flights) { if (f.stuck) continue; if (!f.m) f.m = R.arrow(f.hot ? "#ff7a1a" : f.p.color); const q = path(f, f.y), a = path(f, Math.max(.7, f.y - .8)); R.aim(f.m, ...q, ...sub(q, a)); const c = f.hot ? "#ff7a1a" : f.p.color; f.seen = [[...a], ...f.past.slice(1)]; ghosts.set(f, { pts: f.seen, c, a: .9, hot: f.hot }); if (f.hot && Math.random() < .8) R.burst(...q, 3, 0xff8a2a, 1.6, { size: .42, life: .35, g: -1 }); }
  for (const [f, g] of ghosts) { R.streak(g.pts, g.c, g.a, g.hot ? .2 : .1); if (f.done) { g.a -= dt * 3.4; if (g.a <= 0) { ghosts.delete(f); if (f.m && !f.stuck) f.m.visible = false; } } }
  R.waves(seaUp, clock); R.draw(dt, clock, K.phase === "won" ? (happy ? 1 : 0) : joy + (K.phase === "play" && left < 10 && K.opts.goal === "time" && mode() !== "castle" ? .25 : 0)); hud();
}
const ghosts = new Map();
function loop(now) {
  requestAnimationFrame(loop); const real = Math.min(.1, (now - prev) / 1000 || 0); prev = now; K.tick(); if (K.paused) { picture(0); return; } tick(real); bar(); picture(real); pace.step(real);
}
window.__archery = { K, get R() { return R; }, get T() { return T; }, get flights() { return flights; }, get wave() { return wave; }, get state() { return { phase: K.phase, gt, left, hearts, waveNo, slow: pace.slow, qual: pace.ratio, ease: pace.ease, rest: pace.rest, floats: floats.length }; }, BODY, tick, picture, path, rayAt, aimPx, pxAim, nextWave, WAVES, siege, foe, finish, set gt(v) { gt = v; } };      // for testing
(async () => {
  let THREE = null; for (const u of ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js", "https://unpkg.com/three@0.160.0/build/three.module.min.js"]) { try { THREE = await import(u); break; } catch (_) {} }
  if (!THREE) { $("setupMsg").textContent = "ما قدرنا نحمّل الرسوم ثلاثية الأبعاد، تأكدوا من الإنترنت وحدّثوا الصفحة"; return; } try { await Promise.race([Promise.all([document.fonts.load("40px Lalezar", "سهم 123"), document.fonts.load("800 30px Tajawal", "سهم 123")]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  try { R = createRange(THREE, $("gl")); SK = R.SK; } catch (e) { console.error(e); $("setupMsg").textContent = "المتصفح هذا ما يدعم الرسوم ثلاثية الأبعاد، جرّبوا كروم"; return; }
  resize(); addEventListener("resize", resize); idle(); $("go").disabled = false; requestAnimationFrame(loop);
})();
