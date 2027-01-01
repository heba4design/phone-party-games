// The rules of tennis.html: the ball, the points, the computer's players, and what the racket and camera phones say.
// The picture is in tennis3d.js, menus and writing on the screen in tennis.html.
"use strict";
// ---------------------------------------------------------------- constants
const CW = 8.23, CL = 23.77, NET = CL / 2, NH = 0.95, SVC = 6.4;                 // the court, in metres: x sideways, y from the near baseline to the far one, z up
const TIME_SCALE = 0.85, RAD = Math.PI / 180;
const RX = 8.5, YN = -4.5, YF = CL + 4.5, ZC = 16, WALL = 0.72;                  // glass walls all round: the ball comes back off them, so nothing is ever "out"
const LAG = 0.12;                                                                // a swing is told by the phone about this long after the arm really moved; a phone that says how long ago it was (ago) is counted exactly
let AI_SPEED = 4.3, AI_REACH = 1.6, AI_REACT = 0.3, AI_WHIFF = 0.08, AI_PACE = 1, AI_ERR = 0.08;
// every stage has its own opponent and its own place (venue: see tennis3d.js)
const STAGES = [
  { f: "المبتدئة", m: "المبتدئ", venue: 0, speed: 3.1, reach: 1.35, react: 0.48, whiff: 0.17, pace: 1.10, err: 0.14, shirt: ["#4cc26a", "#1f7a37"], hair: "bun", cap: true, skin: "#ffd9b8" },
  { f: "الهاوية", m: "الهاوي", venue: 1, speed: 3.6, reach: 1.45, react: 0.40, whiff: 0.13, pace: 1.06, err: 0.11, shirt: ["#20b5c9", "#0c6b7a"], hair: "long", skin: "#e0a873" },
  { f: "لاعبة النادي", m: "لاعب النادي", venue: 2, speed: 4.1, reach: 1.55, react: 0.33, whiff: 0.09, pace: 1.03, err: 0.09, shirt: ["#ff9d2e", "#c25e00"], hair: "pony", skin: "#ffe0c2" },
  { f: "المحترفة", m: "المحترف", venue: 3, speed: 4.6, reach: 1.65, react: 0.26, whiff: 0.06, pace: 0.96, err: 0.06, shirt: ["#ffe08a", "#ff8f3d"], hair: "hijab", skin: "#d99a66" },
  { f: "النجمة", m: "النجم", venue: 4, speed: 5.1, reach: 1.75, react: 0.20, whiff: 0.04, pace: 0.90, err: 0.04, shirt: ["#f0386b", "#a10f3d"], hair: "curly", shades: true, skin: "#a86b3f" },
  { f: "البطلة", m: "البطل", venue: 5, speed: 5.6, reach: 1.90, react: 0.14, whiff: 0.02, pace: 0.84, err: 0.03, shirt: ["#ffd65c", "#fff3cf"], hair: "pony", crown: true, skin: "#c5844f" },
];
const DIFFS = {
  easy:   { label: "سهل",   speed: 0.85, whiff: 0.06, pace: 1.04, games: 2 },
  normal: { label: "متوسط", speed: 1.00, whiff: 0.00, pace: 1.00, games: 2 },
  hard:   { label: "صعب",   speed: 1.12, whiff: -0.02, pace: 0.92, games: 3 },
};
const store = { get: (k, d) => { const v = localStorage.getItem(k); return v === null ? d : v; }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
let mode = "solo";                                                               // solo: against the computer · duo: two players · team: two players against two of the computer's
let diff = store.get("diff", "normal"); if (!DIFFS[diff]) diff = "normal";
const unlocked = d => Math.max(0, Math.min(STAGES.length - 1, +store.get("stage_" + d, 0) || 0));
let stage = unlocked(diff), place = store.get("tennisPlace", "auto");
function applyStage() {
  const s = STAGES[stage], d = DIFFS[diff];
  AI_SPEED = s.speed * d.speed; AI_REACH = s.reach; AI_REACT = s.react; AI_WHIFF = Math.max(0.01, s.whiff + d.whiff); AI_PACE = s.pace * d.pace; AI_ERR = s.err;
}
applyStage();
// how each figure looks: f ponytail, h hijab, m short hair, c cap
const LOOKS = [["f", "أنثى"], ["h", "أنثى بحجاب"], ["m", "ذكر"], ["c", "ذكر بكاب"]];
const GEN = { 1: store.get("gen1", "f"), 2: store.get("gen2", "m"), ai: store.get("genai", "f") };
for (const k in GEN) if (!LOOKS.some(l => l[0] === GEN[k])) GEN[k] = "f";
const male = g => g === "m" || g === "c";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), wrap = d => ((d + 540) % 360) - 180;
const gamesToWin = () => mode === "duo" ? 3 : DIFFS[diff].games, toWin = () => { const n = gamesToWin(); return "الفوز " + (n === 1 ? "بشوط واحد" : n === 2 ? "بشوطين" : "بـ " + n + " أشواط"); };
const foe = () => STAGES[stage][male(GEN.ai) ? "m" : "f"];
const pname = n => (HUM[n === 1 ? "p" : "a"].name || "لاعب " + n);

// Each shot type flies and bounces differently.
const SHOTS = {
  flat:  { name: "مستقيمة",          color: "#d6ff3c", rest: 0.75, keep: 0.80, g: 9.8 },
  top:   { name: "توب سبين",         color: "#ffa94d", rest: 0.84, keep: 0.93, g: 13.5 },
  lob:   { name: "لوب عالية",        color: "#74c0fc", rest: 0.55, keep: 0.70, g: 9.8 },
  slice: { name: "سلايس",            color: "#b197fc", rest: 0.50, keep: 0.88, g: 8.6 },
  drop:  { name: "ساقطة قرب الشبكة", color: "#63e6be", rest: 0.42, keep: 0.45, g: 9.8 },
  smash: { name: "ساحقة!",           color: "#ff6b6b", rest: 0.70, keep: 0.86, g: 9.8 },
  serve: { name: "إرسال",            color: "#d6ff3c", rest: 0.75, keep: 0.80, g: 9.8 },
};

// ---------------------------------------------------------------- sound
let audio = null, noiseBuf = null;
function initAudio() {
  if (audio) { if (audio.state === "suspended") audio.resume(); return; }
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)(); (window.SNDCTX = window.SNDCTX || []).push(audio); noiseBuf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (_) { audio = null; }
}
function tone(freq, dur, type, vol, slideTo, delay = 0) {
  if (!audio || audio.state !== "running" || window.Snd && Snd.muted) return;
  const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, filterType, freq, q) {
  if (!audio || audio.state !== "running" || window.Snd && Snd.muted) return;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(), t = audio.currentTime;
  s.buffer = noiseBuf; s.loop = true; f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur / 4)); a.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(a).connect(audio.destination); s.start(t, Math.random()); s.stop(t + dur);
}
addEventListener("soundwake", initAudio);      // soundgate.js
let sHit = p => { tone(240 + p * 120, 0.12, "triangle", 0.5, 70); noise(0.07, 0.35 + p * 0.3, "highpass", 1800); };
const sBounce = () => tone(150, 0.08, "sine", 0.3, 60), sWall = () => { tone(1250, 0.12, "sine", 0.12, 900); noise(0.05, 0.16, "highpass", 2600); };
let sWhiff = () => noise(0.16, 0.12, "bandpass", 900, 2);
let sCheer = (k = 1) => { noise(1.7 * k, 0.24, "bandpass", 1500, 0.6); noise(1.1 * k, 0.1, "bandpass", 2600, 1.4); tone(660, 0.12, "sine", 0.15); tone(880, 0.2, "sine", 0.15, 0, 0.11); };
let sAww = () => { noise(1.0, 0.10, "bandpass", 500, 0.8); tone(300, 0.35, "sine", 0.15, 180); };
const sPerfect = () => { tone(1175, 0.09, "triangle", 0.16); tone(1568, 0.16, "triangle", 0.16, 0, 0.07); };
let sFire = () => { noise(0.7, 0.3, "bandpass", 700, 0.7); tone(180, 0.5, "sawtooth", 0.1, 620); };

// ---------------------------------------------------------------- game state
const body = (x, y) => ({ x, y, swing: 0, side: 1, kind: "flat", run: 0, tx: x, ty: y, homeX: x, mood: 0 });
const pl = body(0, -0.5), ai = body(0, CL + 0.5), pl2 = body(2.3, -0.5), ai2 = body(2.3, CL + 0.5);
const ball = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, last: null, bounces: 0, land: null, meet: null, eta: 0, trail: [], shot: SHOTS.flat, type: "flat", power: 0.4, fire: false };
const score = { p: 0, a: 0, gp: 0, ga: 0 };
let phase = "wait";                                                              // wait | serve | rally | point | over
let server = "p", phaseT = 0, clock = 0, freeze = 0, shake = 0, slowmo = 0, rally = 0, paused = false, played = "", wonLast = null;
const fx = [];                                                                   // things that flash and fade: rings, sparks, words
let meter = { power: 0, t: 0, who: "p" };
const other = w => (w === "p" ? "a" : "p");
const VIEW = { point: () => 2.1, hit() {}, start() {}, over() {}, score() {}, busy: () => false };   // the picture's part in the show; tennis3d.js fills it in

function setMsg(t, small) { const m = $("msg"), html = t ? t.split("\n").map((l, i) => i ? "<small>" + l + "</small>" : l).join("") + (small ? "<small>" + small + "</small>" : "") : ""; if (m.__h !== html) { m.__h = html; m.innerHTML = html; } }
const safe = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function ptsText() {
  const n = ["0", "15", "30", "40"], { p, a } = score;
  return p >= 3 && a >= 3 ? (p === a ? ["40", "40", "تعادل"] : p > a ? ["أفضلية", "40", ""] : ["40", "أفضلية", ""]) : [n[p], n[a], ""];
}
function showScore() {
  $("gp").textContent = score.gp; $("ga").textContent = score.ga; const [p, a, w] = phase === "wait" ? ["", "", ""] : ptsText(); $("sp").textContent = p; $("sa").textContent = a;
  const need = gamesToWin(), close = s => score[s] >= 3 && score[s] > score[other(s)], last = s => close(s) && score["g" + s] === need - 1;
  $("note").textContent = phase === "wait" || phase === "over" ? "" : last("p") || last("a") ? "نقطة المباراة!" : close("p") || close("a") ? "نقطة الشوط" : w; VIEW.score();
}
function startServe() {
  phase = "serve"; phaseT = 1.7; rally = 0; ball.last = null; ball.bounces = 0; ball.land = ball.meet = null; ball.trail = []; ball.shot = SHOTS.serve; ball.type = "serve"; ball.fire = false; ball.vx = ball.vy = ball.vz = 0;
  for (const o of [pl, pl2, ai, ai2]) o.mood = 0;
  if (mode !== "duo") {
    ai.homeX = mode === "team" ? -2.3 : 0; for (const o of AIS()) { o.x = o.homeX; o.y = CL + 0.5; o.tx = o.x; o.ty = o.y; } if (mode === "solo" && server === "a") ai.x = ai.tx = 1.2;
  }
  if (!camActive("p")) pl.x = server === "p" ? 1.2 : 0;
  setMsg(mode === "duo" ? "إرسال " + safe(pname(server === "p" ? 1 : 2)) + "\nأرجح المضرب للبدء" : server === "p" ? "أرجحوا المضرب للإرسال" : ""); showScore(); VIEW.start(score.p + score.a === 0);
}
function startMatchNames() {
  $("nameP").textContent = mode === "duo" ? pname(1) : mode === "team" ? "فريقكم" : HUM.p.name || "أنت";
  $("nameA").textContent = mode === "duo" ? pname(2) : foe() + (mode === "team" ? " ×2" : "");
}
function startMatch() {
  score.p = score.a = score.gp = score.ga = 0; server = "p"; wonLast = null; for (const w of ["p", "a"]) HUM[w].heat = 0;
  applyStage(); played = mode + "/" + diff + "/" + stage; if (mode === "duo") { ai.x = 0; ai.y = CL + 0.5; } if (window.newMatch) newMatch(); startMatchNames();
  $("stageLine").textContent = (mode === "duo" ? "" : "المرحلة " + (stage + 1) + " من " + STAGES.length + " · ") + toWin();
  VO.stop(); VO.say("start", { must: true }); startServe();
}

// Launch the ball so it lands on (tx, ty) after about T seconds, clearing the net.
// netAt: a mishit — the height (below the tape) at which the ball reaches the net instead.
function shoot(who, type, fx_, fy, fz, tx, ty, T, netAt) {
  const sh = SHOTS[type]; let vz = 0;
  if (netAt != null) { const tn = Math.max(0.08, T * (NET - fy) / (ty - fy)); vz = (netAt - fz + 0.5 * sh.g * tn * tn) / tn; }
  else for (let i = 0; i < 40; i++) { vz = (0.5 * sh.g * T * T - fz) / T; const tn = T * (NET - fy) / (ty - fy); if (fz + vz * tn - 0.5 * sh.g * tn * tn > NH + 0.22) break; T += 0.06; }
  ball.x = fx_; ball.y = fy; ball.z = fz; ball.vx = (tx - fx_) / T; ball.vy = (ty - fy) / T; ball.vz = vz; ball.last = who; ball.bounces = 0; ball.shot = sh; ball.type = type; ball.why = null; rally++;
  // Follow the flight ahead, walls included: where it lands, and the top of its first bounce (the best place to meet it).
  const b = { x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz }, h = 1 / 120; let land = null, i = 0;
  for (; i < 1500; i++) {
    b.vz -= sh.g * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; walls(b);
    if (b.z <= 0.04 && b.vz < 0) { if (land) break; land = { x: b.x, y: b.y }; b.z = 0.04; b.vz *= -sh.rest; b.vx *= sh.keep; b.vy *= sh.keep; } else if (land && b.vz <= 0) break;
  }
  ball.land = land || { x: tx, y: ty }; ball.meet = { x: b.x, y: b.y }; ball.eta = i * h; ball.trail = []; phase = "rally"; setMsg("");
  if (type === "smash" && (who === "p" || mode === "duo")) VO.say("smash", { chance: 0.8 });
  return Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6;                              // km/h
}

// Whoever has won gets a present, a piece of clothes for their character (gift.js): it comes down on the TV and on the racket phone at the same time, and the phone opens it. L: the numbers of the rackets.
let kit = null, giftNo = 0, holdTo = 0; function presents(L, why) {
  const mine = ++giftNo, ms = 1900; kit = null; L = L.filter(n => held(n)); if (!L.length) return; const no = Date.now().toString(36); let not = ""; try { not = sessionStorage.getItem("giftsGiven") || ""; } catch (_) { void _; } L.forEach((n, i) => notify({ t: "gift", to: n, no, ms, why, of: [i, L.length], not })); holdTo = performance.now() + ms + 14000;      // no new match by an accidental swing before it is opened
  kit = import("./gift.js?v=1798794774").then(() => Gift.award(L.map(n => ({ id: String(n), name: pname(n), color: n === 2 ? "#2f9bff" : "#ff4f93" })), { ms, tone: (f, to, dur, type, vol, delay) => tone(f, dur, type, vol, to === f ? 0 : to, delay), still: () => phase === "over" && giftNo === mine && !setupOpen(), side: "right", head: p => VIEW.head(p.id === "1" ? "p" : mode === "team" ? "p2" : "a") })).catch(e => console.error(e));
}
function endPoint(winner, reason) {
  if (phase !== "rally") return;
  for (const w of cast()) if (isHuman(w) && sideOf(w) !== winner && ball.last === winner) { const Hm = HUM[w]; if (performance.now() - (Hm.soon || -1e9) < 1700) notify({ t: "miss", to: w === "p" ? 1 : 2, why: "early" }); Hm.soon = 0; }
  phase = "point"; score[winner]++; wonLast = winner; const duo = mode === "duo", nm = w => safe(pname(w === "p" ? 1 : 2));
  let text = (duo ? "نقطة لـ " + nm(winner) : winner === "p" ? "نقطة لكم!" : "نقطة للخصم") + (reason ? "\n" + reason : ""), big = false; const lead = score.p - score.a;
  for (const [o, s] of [[pl, "p"], [pl2, "p"], [ai, "a"], [ai2, "a"]]) o.mood = s === winner ? 1 : -1;
  if ((score.p >= 4 || score.a >= 4) && Math.abs(lead) >= 2) {
    const gw = lead > 0 ? "p" : "a"; score[gw === "p" ? "gp" : "ga"]++; score.p = score.a = 0; server = other(server); big = true; text = duo ? "الشوط لـ " + nm(gw) + "!" : gw === "p" ? "الشوط لكم!" : "الشوط للخصم";
    if (score.gp >= gamesToWin() || score.ga >= gamesToWin()) {
      phase = "over"; const won = score.gp > score.ga;
      if (duo) text = "الفوز لـ " + nm(won ? "p" : "a") + "!\nأرجحوا المضرب لمباراة جديدة";
      else if (!won) text = "الفوز لـ" + foe().replace(/^ال/, "ل") + " هالمرة\nأرجحوا المضرب وحاولوا من جديد";
      else if (stage >= STAGES.length - 1) text = "أبطال كل الملاعب!\nأرجحوا المضرب للعب من جديد";
      else { stage++; if (stage > unlocked(diff)) store.set("stage_" + diff, stage); text = "مبروك! فزتوا بالمرحلة " + stage + "\nالخصم الجاي: " + foe() + " — أرجحوا المضرب للبدء"; buildMenu(); }
    }
  }
  const net = ball.bounces === 0 && Math.abs(ball.y - NET) < 1.2;
  if (phase === "over") duo ? VO.finish({ players: 2, still: () => phase === "over" }) : VO.say(winner === "p" ? "good" : "again", { must: true });
  else if (net) VO.say("net", { chance: 0.5, every: 50 }); else if (winner === "p" || duo) VO.say("good", { chance: 0.3 }); else VO.say(Math.random() < 0.5 ? "whiff" : "bad", { chance: 0.4, every: 50 });
  winner === "p" || duo ? sCheer(big ? 1.6 : 1) : sAww(); setMsg(text); showScore();
  phaseT = VIEW.point({ winner, smash: ball.type === "smash" || ball.fire, rally, net, big, over: phase === "over" }); if (phase === "over") { VIEW.over(winner); const won = winner === "p"; presents(duo ? [won ? 1 : 2] : !won ? [] : mode === "team" ? [1, 2] : [1], duo ? "" : mode === "team" ? "co" : "solo"); }
}

// ---------------------------------------------------------------- effects
function impact(x, y, z, color, power, text, sub, who) {
  fx.push({ k: "ring", x, y, z, color, t: 0, life: 0.35, size: 0.6 + power * 0.9 }); fx.push({ k: "spark", x, y, z, color, power, t: 0, life: 0.05 }); fx.push({ k: "wave", x, y, z, color, t: 0, life: 0.45, size: 1.2 + power * 2.2 });
  if (text) fx.push({ k: "label", x, y, z: z + 0.9, color, text, sub, who, t: 0, life: 1.25 }); freeze = 0.035 + power * 0.045; shake = Math.max(shake, 3 + power * 9);
}
function stepFx(dt) { for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t >= e.life) fx.splice(i, 1); } }

// ---------------------------------------------------------------- hitting
// Who is on court: "p" player 1, "p2" the partner (team mode), "a" the opponent, "a2" the second computer opponent (team mode). The first letter is the side of the net.
const sideOf = w => w[0], who2o = w => ({ p: pl, p2: pl2, a: ai, a2: ai2 })[w], sideDir = w => (sideOf(w) === "p" ? 1 : -1);
const isHuman = w => w === "p" || (w === "p2" && mode === "team") || (w === "a" && mode === "duo"), AIS = () => (mode === "team" ? [ai, ai2] : [ai]), cast = () => mode === "team" ? ["p", "p2", "a", "a2"] : ["p", "a"];
// how far the ball still is in front of somebody (+) or already behind them (-)
const ahead = w => (ball.y - who2o(w).y) * sideDir(w);
// A swing counts from a little before the ball arrives until a little after it passed: the news from the phone is always a bit late.
const canReach = (w = "p") => {
  if (phase !== "rally" || ball.last !== other(sideOf(w)) || (ball.y - NET) * sideDir(w) >= 0 || ball.z > 3.3) return false;
  const d = ahead(w), v = Math.max(6, Math.abs(ball.vy)); return d < 2.4 + v * 0.04 && d > -1.7 - v * (LAG + 0.05) && Math.abs(ball.x - who2o(w).x) < 2.3;
};
// The swing's direction picks the shot; its strength only decides how fast and how deep it goes.
function classify(power, vert) {
  if (vert < -0.3) return (ball.z > 1.9 && power > 0.45) ? "smash" : power < 0.3 ? "drop" : "slice";
  if (vert > 0.6 && power < 0.5) return "lob"; if (vert > 0.3) return "top"; return "flat";
}
// Send the ball: same power always gives the same speed and depth (only a small spread is left). d is how far past the net it lands, on the other player's side.
function launch(who, type, power, aim, bx, by, bz, redo, net, extra) {
  const sh = SHOTS[type], Hm = HUM[who], last = Hm.lastShot, fire = extra && extra.fire; let d, T, scatter = 0.25 + power * 0.6, lim = 5.5;
  if (type === "serve")      { d = 2 + power * 4; T = 1.55 - power * 0.8; scatter = 0.6; lim = 3.4; }
  else if (type === "flat")  { d = 3 + power * 8.3 + rand(-0.3, 0.3); T = 1.9 - power * 1.2; }
  else if (type === "top")   { d = 4.5 + power * 6 + rand(-0.3, 0.3); T = 1.9 - power * 0.85; scatter *= 0.7; }
  else if (type === "lob")   { d = 7 + power * 4 + rand(-0.5, 0.5); T = 2.3; scatter = 0.7; }
  else if (type === "slice") { d = 3.5 + power * 6.5 + rand(-0.3, 0.3); T = 2.0 - power * 0.9; scatter *= 0.7; }
  else if (type === "drop")  { d = 1.0 + power * 3 + rand(0, 0.5); T = 1.35; scatter = 0.4; }
  else                       { d = 4 + power * 5 + rand(0, 0.8); T = 1.05 - power * 0.45; scatter = 0.8; }
  if (type !== "serve") T *= 1 - Math.min(0.14, rally * 0.009); if (fire) { T = Math.min(T * 0.72, 1.05); scatter = 0.3; d = Math.max(d, 7.5); }
  const ty = NET + sideDir(who) * d, y0 = redo ? last.y0 : by; if (redo) T *= clamp(Math.abs(ty - by) / Math.max(0.5, Math.abs(ty - y0)), 0.35, 1);   // already part of the way there
  const tx = clamp(aim + (redo ? last.off : rand(-scatter, scatter)), -lim, lim); if (redo) net = last.net; const netAt = !net ? null : redo ? last.netAt : NH * rand(0.25, 0.85);
  const kmh = shoot(sideOf(who), type, bx, by, bz, tx, ty, T, netAt); if (net) ball.why = net; if (redo) rally--; ball.power = fire ? 1 : power; ball.fire = !!fire; const o = who2o(who); o.kind = type; o.swing = 0.28;
  const word = fire ? "ضربة النار!" : extra && extra.word ? extra.word : type === "serve" ? "إرسال" : sh.name;
  sHit(power); impact(bx, by, bz, fire ? "#ff7a2e" : sh.color, fire ? 1 : power, word, (extra && extra.word ? sh.name + " · " : "") + Math.round(kmh) + " كم/س", who); if (fire) sFire(); else if (extra && extra.word === "بالمللي!") sPerfect();
  meter = { power, t: 1.4, who }; edgeFlash = { color: fire ? "#ff7a2e" : sh.color, t: 0.35 }; if (type === "smash" || fire) { slowmo = 0.3; freeze = Math.max(freeze, 0.09); }
  notify({ t: "hit", power, name: word, net: net || undefined, heat: Hm.heat, to: who === "p" ? 1 : 2 }); if (mode !== "duo") aiPlan(); VIEW.hit(who, type, power, fire);
  Hm.lastShot = { t: performance.now(), type, aim, off: tx - aim, y0, power, net, netAt, extra };
}
// m = { power 0..1, lat: sideways swing (- left, + right), vert: vertical swing (- down, + up) }
function playerSwing(m, who = "p") {
  const power = clamp(+m.power || 0.5, 0.05, 1), lat = +m.lat || 0, vert = +m.vert || 0, o = who2o(who), D = sideDir(who), Hm = HUM[who], last = Hm.lastShot, to = who === "p" ? 1 : 2;
  if (paused) return; o.swing = 0.28; o.kind = "flat"; if (phase === "wait" || VIEW.busy(true)) return;
  if (phase === "over") { if (performance.now() > holdTo) startMatch(); return; } if (phase === "point") return;
  // The phone first reported the backswing, then the real (stronger) swing: correct the shot just hit.
  if (m.up && last && phase === "rally" && ball.last === sideOf(who) && (ball.y - NET) * D < 0 && performance.now() - last.t < 700) { if (power > last.power) launch(who, last.type, power, last.aim, ball.x, ball.y, Math.max(ball.z, 0.5), true, null, last.extra); return; }
  if (phase === "serve" && server === sideOf(who)) { launch(who, "serve", power, Math.abs(lat) > 0.12 ? D * Math.sign(lat) * 1.8 : 0, o.x, o.y, 2.5, false); return; }        // in a team either partner may serve
  if (!canReach(who)) {
    if (m.up || m.back) return; if (phase === "rally" && ball.last === other(sideOf(who)) && (!ball.bounces || ahead(who) / Math.max(6, Math.abs(ball.vy)) > 0.32)) { Hm.soon = performance.now(); return; }      // far too early: probably the arm drawing back, told only if no real swing follows
    sWhiff(); if (phase === "rally" && ball.last === other(sideOf(who))) { const d = ahead(who); notify({ t: "miss", to, why: d > 0 ? "early" : "late" }); if (Math.abs(d) < 9) fx.push({ k: "label", x: o.x, y: o.y, z: 2.4, color: "#ffd43b", text: d > 0 ? "بدري!" : "متأخر!", who, t: 0, life: 0.9 }); } return; }
  const dx = ball.x - o.x, v = Math.max(6, Math.abs(ball.vy)), off = ahead(who) / v + (m.ago >= 0 ? clamp(m.ago / 1000 + 0.035, 0.04, 0.3) : LAG); o.side = dx * D >= 0 ? 1 : -1;       // off: how many seconds too early (+) or too late (-)
  const type = classify(power, vert), exact = Math.abs(off) < 0.075, good = Math.abs(off) < 0.15; Hm.heat = Math.min(1, (Hm.heat || 0) + (exact ? 0.34 : good ? 0.14 : 0.04)); const fire = Hm.heat >= 0.999 && type !== "drop" && type !== "lob"; if (fire) Hm.heat = 0;
  // Direction: mostly where the swing travels, plus timing (early = across, late = down the line).
  const timing = clamp(off / 0.2, -1, 1), swingAim = Math.abs(lat) > 0.12 ? D * Math.sign(lat) * (1.3 + 2 * Math.min(1, Math.abs(lat) / 0.9)) : 0; let tx = swingAim - o.side * D * timing * (swingAim ? 0.9 : 2.6); if (type === "drop") tx *= 0.75;
  launch(who, type, exact ? Math.min(1, power + 0.1) : power, tx, ball.x, clamp(ball.y, o.y - 1.5, o.y + 1.5), Math.max(ball.z, 0.5), false, null, { fire, word: exact ? "بالمللي!" : "" });
}
function aiPlan() {
  const tx = clamp(ball.meet.x, -6.5, 6.5), ty = clamp(ball.meet.y + 0.3, NET + 1.2, YF - 0.8);
  // with two opponents, the one nearer the ball takes it and the other covers the other side
  const list = AIS(), taker = list.reduce((a, b) => (Math.hypot(b.x - tx, b.y - ty) < Math.hypot(a.x - tx, a.y - ty) ? b : a));
  for (const o of list) { if (o === taker) { o.tx = tx; o.ty = ty; o.react = AI_REACT; o.whiff = Math.random() < AI_WHIFF + (ball.fire ? 0.38 : 0); } else { o.tx = o.homeX; o.ty = CL + 0.5; o.react = 0; o.whiff = false; } }      // now and then it simply misses
}
function aiHit(serve, o = ai) {
  o.swing = 0.28; const bx = serve ? o.x : ball.x, by = serve ? CL : ball.y, bz = serve ? 2.5 : Math.max(ball.z, 0.5); let type = "flat", tx, ty, T;
  if (serve) { type = "serve"; tx = rand(-2.5, 2.5); ty = rand(NET - SVC + 0.5, NET - 2); T = 1.15; }
  else {
    o.side = ball.x <= o.x ? 1 : -1; const r = Math.random(), nearNet = o.y < NET + 6;
    if (r < 0.40)      { type = "flat";  tx = rand(-3.3, 3.3); ty = rand(1.5, 5);   T = rand(1.3, 1.6); }
    else if (r < 0.58) { type = "top";   tx = rand(-3.2, 3.2); ty = rand(2, 5);     T = 1.6; }
    else if (r < 0.70) { type = "flat";  tx = (Math.random() < 0.5 ? -1 : 1) * rand(3, 3.8); ty = rand(6, 8.5); T = 1.5; }
    else if (r < 0.80) { type = "slice"; tx = rand(-3, 3);     ty = rand(3, 6);     T = 1.7; }
    else if (r < 0.92) { type = "drop";  tx = rand(-2.6, 2.6); ty = rand(NET - 3.4, NET - 1.5); T = 1.5; }
    else               { type = "lob";   tx = rand(-2.8, 2.8); ty = rand(1, 3);     T = 2.3; }
    if (bz > 2 && Math.random() < 0.3 + stage * 0.08) { type = "smash"; tx = rand(-3.4, 3.4); ty = rand(3, 7); T = 1.05; } else if (nearNet && Math.random() < 0.5) { type = "flat"; tx = rand(-3.6, 3.6); ty = rand(3, 7); T = 1.1; }
    if (Math.random() < AI_ERR) { type = "flat"; tx = rand(-1.2, 1.2); ty = rand(3.5, 6); T = 1.7; }          // a loose, easy ball: slow and to the middle
  }
  T *= AI_PACE * (serve ? 1 : 1 - Math.min(0.12, rally * 0.008)); o.kind = type; shoot("a", type, bx, by, bz, tx, ty, T); ball.power = type === "smash" ? 0.85 : 0.45; ball.fire = false; sHit(0.6);
  const special = type !== "flat" && type !== "serve"; impact(bx, by, bz, SHOTS[type].color, 0.45, special ? SHOTS[type].name : null, null, "a");
  freeze = 0; shake = Math.min(shake, 3); edgeFlash = { color: SHOTS[type].color, t: 0.2 }; for (const q of AIS()) { q.tx = q.homeX; q.ty = CL + 0.5; } VIEW.hit("a", type, 0.5, false);
}
// Where a player should stand for the incoming ball.
function plan(who = "p") {
  const near = sideOf(who) === "p", team = mode === "team", home = { x: team ? (who === "p" ? -2.3 : 2.3) : 0, y: near ? -0.5 : CL + 0.5 };
  if (phase !== "rally" || ball.last !== other(sideOf(who)) || !ball.meet) return home; if (team && (ball.meet.x < 0) !== (who === "p")) return home;       // the partner's half of the court
  const y = near ? clamp(ball.meet.y - 0.3, -2.5, NET - 1.5) : clamp(ball.meet.y + 0.3, NET + 1.5, CL + 2.5), L = ball.land, dy = ball.meet.y - L.y;           // follow the ball's line back to that depth
  return { x: (Math.abs(dy) > 0.01 ? L.x + (ball.meet.x - L.x) * ((y - L.y) / dy) : ball.meet.x) - 0.7 * sideDir(who), y };
}

// ---------------------------------------------------------------- inputs
const keys = {}; let lastKey = -1e9;
const KEY_SHOTS = { Space: { power: 0.6 }, KeyQ: { power: 0.7, vert: 0.6 }, KeyW: { power: 0.25, vert: 0.7 }, KeyE: { power: 0.7, vert: -0.6 }, KeyR: { power: 0.25, vert: -0.6 } };
addEventListener("keydown", e => {
  if (KEY_SHOTS[e.code]) {
    e.preventDefault(); if (!e.repeat) { const m = Object.assign({}, KEY_SHOTS[e.code]); m.lat = keys.ArrowLeft ? -0.6 : keys.ArrowRight ? 0.6 : 0; if (e.code === "KeyR" && ball.z > 1.9) m.power = 0.8; playerSwing(m); } return;
  }
  if (e.code === "KeyF") { camFlip *= -1; return; } if (e.code === "KeyC") { camReset(HUM.p); camReset(HUM.a); return; }
  if (e.code === "Equal" || e.code === "NumpadAdd" || e.code === "Minus" || e.code === "NumpadSubtract") { depthGain = clamp(depthGain + (e.code === "Minus" || e.code === "NumpadSubtract" ? -4 : 4), 8, 48); store.set("depthGain", depthGain); return; }
  keys[e.code] = true; if (e.code.startsWith("Arrow")) { lastKey = performance.now(); e.preventDefault(); }
});
addEventListener("keyup", e => { keys[e.code] = false; });

let lastCamHello = -1e9, camTip = "", camFlip = 1; const BASE_Y = -0.5; let depthGain = +store.get("depthGain", 24) || 24;      // court metres per "whole way to the phone"
// Everything known about one human player: the racket phone, and how the camera sees them. yP is the depth as if standing on the near side; player 2's is mirrored onto the far side.
const mkHuman = () => ({ name: "", heat: 0, lastRacket: -1e9, lastOrient: -1e9, lastPose: -1e9, rk: { d: [0, 0.7, 0.71], n: [0, -0.71, 0.7], td: [0, 0.7, 0.71], tn: [0, -0.71, 0.7] },
  camX: 0, yP: BASE_Y, camS0: 0, camS: 0, camN: 0, camT: 0, imgX: null, cal: { far: null, near: null }, buf: [], lastShot: null, jt: null, j: null, kt: null, k: null, hand: null, handPref: "auto" });
const HUM = { p: mkHuman(), a: mkHuman() };
for (const w of ["p", "a"]) { try { const c = JSON.parse(sessionStorage.getItem("cal2_" + w)); if (c && "far" in c && "near" in c) HUM[w].cal = c; } catch (_) {} }       // the measured spots survive a page refresh
HUM.p2 = HUM.a;                                                                  // the second phone and second person: opponent in "duo", partner in "team"
let edgeFlash = { color: "#fff", t: 0 };
const camReset = Hm => { Hm.camS0 = 0; Hm.camS = 0; Hm.camN = 0; Hm.yP = BASE_Y; }, Y_FAR = -2.2, Y_NEAR = NET - 1.4;
// Asked for on the racket phone: how big somebody looks at the farthest and at the nearest spot of the room.
function measure(who, which) {
  if (which !== "far" && which !== "near") return; const cal = HUM[who].cal, now = performance.now(), fresh = HUM[who].buf.filter(p => now - p.t < 800);
  const avg = k => { const v = fresh.map(p => p[k]).filter(n => n > 0); return v.length >= 3 && v.length >= fresh.length * 0.6 ? v.reduce((a, b) => a + b, 0) / v.length : 0; }, m = { s: avg("s"), w: avg("w") }; let ok = true, msg;
  if (!m.s && !m.w) { ok = false; msg = "الكاميرا ما تشوفك هنا، غيّر مكانك وأعد"; }
  else {
    cal[which] = m; msg = which === "far" ? "تم قياس أبعد مكان" : "تم قياس أقرب مكان"; const f = cal.far, n = cal.near;
    if (f && n) { const useS = f.s && n.s, a = useS ? f.s : f.w, b = useS ? n.s : n.w; if (!(a && b)) { ok = false; cal[which] = null; msg = "القياس ناقص، أعده"; } else if (b < a * 1.12) { ok = false; cal[which] = null; msg = "المكانين قريبين من بعض، زِد المسافة بينهم"; } else msg += "، تحرّك بينهم"; }
    else msg += which === "far" ? "، الحين روح لأقرب مكان" : "، الحين روح لأبعد مكان";
  }
  try { sessionStorage.setItem("cal2_" + (HUM[who] === HUM.p ? "p" : "a"), JSON.stringify(cal)); } catch (_) {} notify({ t: "cal", which, ok, msg, to: who === "p" ? 1 : 2 });
}
function calDepth(Hm, m) {
  const f = Hm.cal.far, n = Hm.cal.near, k = m.s > 0 && f.s && n.s ? "s" : m.w > 0 && f.w && n.w ? "w" : null; if (!k) return;
  const t = (1 / m[k] - 1 / f[k]) / (1 / n[k] - 1 / f[k]);                          // size on camera goes as 1 / distance, so this is the real place between the two spots
  Hm.camT += (clamp(t, -0.15, 1.1) - Hm.camT) * 0.35; Hm.yP = clamp(Y_FAR + (Y_NEAR - Y_FAR) * Hm.camT, -2.8, NET - 1.2);
}
const camActive = (w = "p") => performance.now() - HUM[w].lastPose < 1500, racketLive = (w = "p") => performance.now() - HUM[w].lastOrient < 1200;
// Where each player is expected in the camera picture when two play: player 1 stands on the left.
let sideSwap = false, sideVotes = 0; const zone = w => 0.5 + ((w === "p") !== sideSwap ? 1 : -1) * 0.25 * camFlip;
// One person seen by the camera -> that player's position, depth and body pose.
function feed(who, q, now) {
  const Hm = HUM[who]; if (now - Hm.lastPose > 20000) camReset(Hm); Hm.lastPose = now; Hm.imgX = q.x; if (q.h === "L" || q.h === "R") Hm.hand = q.h;       // measured again only after a long absence, not a short hide
  Hm.camX = mode === "solo" ? clamp((0.5 - q.x) * 12 * camFlip, -5.5, 5.5) : mode === "team" ? clamp((0.5 - q.x) * 14 * camFlip, -6.8, 6.8) : clamp((zone(who) - q.x) * 24 * camFlip, -5.5, 5.5);      // team: one shared floor
  Hm.buf.push({ t: now, s: +q.s || 0, w: +q.w || 0 }); if (Hm.buf.length > 20) Hm.buf.shift(); Hm.jt = Array.isArray(q.j) && q.j.length === 26 ? q.j : null; Hm.kt = Array.isArray(q.k) && q.k.length === 39 ? q.k : null;
  if (Hm.cal.far && Hm.cal.near) calDepth(Hm, q);
  else if (q.s > 0) {
    if (Hm.camN < 15) { Hm.camS0 = (Hm.camS0 * Hm.camN + q.s) / (Hm.camN + 1); Hm.camN++; }
    else { if (!Hm.camS) Hm.camS = Hm.camS0; Hm.camS += (q.s - Hm.camS) * 0.35; Hm.yP = clamp(BASE_Y + (1 - Hm.camS0 / Hm.camS) * depthGain, -2.8, NET - 1.2); }      // a real step forward is a real move to the net
  }
}
function assignPoses(list, now) {
  if (!list.length) return; const second = mode === "team" ? "p2" : "a", known = w => now - HUM[w].lastPose < 8000 && HUM[w].imgX != null, seenAt = w => (known(w) ? HUM[w].imgX : mode === "solo" ? 0.5 : zone(w));
  if (mode !== "solo" && list.some(q => q.id === 1 || q.id === 2)) {
    for (const q of list) if (q.id === 1 || q.id === 2) feed(q.id === 1 ? "p" : second, q, now); const q1 = list.find(q => q.id === 1), q2 = list.find(q => q.id === 2);
    if (q1 && q2) { const asExpected = ((q1.x - q2.x) * camFlip > 0) === !sideSwap; sideVotes = asExpected ? 0 : sideVotes + 1; if (sideVotes > 50) { sideSwap = !sideSwap; sideVotes = 0; } } return;      // standing the other way round for a while
  }
  if (mode === "solo") { const ref = seenAt("p"); feed("p", list.reduce((a, b) => (Math.abs(b.x - ref) < Math.abs(a.x - ref) ? b : a)), now); }
  else if (list.length >= 2) {
    const s = list.slice().sort((a, b) => a.x - b.x), lo = s[0], hi = s[s.length - 1], xp = seenAt("p"), xa = seenAt("a"), pHi = Math.abs(hi.x - xp) + Math.abs(lo.x - xa) <= Math.abs(lo.x - xp) + Math.abs(hi.x - xa);
    feed("p", pHi ? hi : lo, now); feed(second, pHi ? lo : hi, now);               // whichever pairing moves the two the least from where they were
  } else { const q = list[0]; feed(Math.abs(q.x - seenAt("p")) <= Math.abs(q.x - seenAt("a")) ? "p" : second, q, now); }       // only one visible: whoever was last seen nearest
}
// Which phone holds which racket. Two phones never share one: whoever comes second to a racket gets the other one, and somebody who came alone always plays as the first.
const SEAT = { 1: { id: "", name: "", t: -1e9 }, 2: { id: "", name: "", t: -1e9 } }, held = (n, ms = 5000) => performance.now() - SEAT[n].t < ms;
function seat(m, now) {
  const id = String(m.id || "racket" + (m.p === 2 ? 2 : 1)); let n = m.p === 2 ? 2 : 1; const o = 3 - n, mine = q => SEAT[q].id === id;
  if (!mine(n) && held(n)) { if (!mine(o) && held(o)) return 0; n = o; } else if (n === 2 && mode === "solo" && m.t !== "hello" && m.t !== "o" && !held(1, setupOpen() ? 4000 : 20000)) n = 1;
  const S = SEAT[n], other = SEAT[3 - n], came = S.id !== id || now - S.t > 5000; if (other.id === id) { other.id = ""; other.t = -1e9; RD[n] = RD[3 - n]; RD[3 - n] = false; }
  S.id = id; S.t = now; if (m.name) S.name = String(m.name).slice(0, 14); if (came) setTimeout(sendState, 0); return n;
}
function onMessage(m) {
  const now = performance.now(); if (m.from === "camera" && m.t === "frame") { gotFrame(m.img); return; } if (m.from === "racket" && m.t === "preview") { pvRemote = now + 3000; return; }
  if (m.from === "racket") {
    const n = seat(m, now); if (!n) return; const who = n === 2 ? (mode === "team" ? "p2" : "a") : "p", Hm = HUM[who]; Hm.lastRacket = now; if (m.hand === "auto" || m.hand === "L" || m.hand === "R") Hm.handPref = m.hand;
    if (m.name && m.name !== Hm.name) { Hm.name = String(m.name).slice(0, 14); if (window.named) named(); }
    if (m.t === "pause") { togglePause(); return; } if (m.t === "menu") { setPaused(true); return; } if (m.t === "ready") { readyMsg(n, !!m.on); return; }
    if (m.t === "won") { if (phase === "over" && kit) { kit.then(() => Gift.won(String(n), m.it)); holdTo = now + 2500; } return; }
    if (n === 2 && mode === "solo") return;                                      // a second racket only plays in the two-player modes
    if (m.t === "swing") { notify({ t: "swung", p: n }); playerSwing(m, who); } else if (m.t === "cal") measure(who, m.which);
    else if (m.t === "o" && Array.isArray(m.d) && Array.isArray(m.n) && m.d.length === 3 && m.n.length === 3) { Hm.lastOrient = now; Hm.rk.td = m.d.map(v => (+v || 0) / 100); Hm.rk.tn = m.n.map(v => (+v || 0) / 100); }      // where the phone's top points and where its screen looks: right, forward, up
  } else if (m.from === "camera") {
    lastCamHello = now; if (m.tip !== undefined) camTip = m.tip; if (m.t === "pose" && m.ok) assignPoses(Array.isArray(m.P) ? m.P : [m], now);
    else if (m.t === "swing") { const who = m.p === 2 ? (mode === "team" ? "p2" : "a") : "p"; if ((m.p !== 2 || mode !== "solo") && now - HUM[who].lastRacket > 4000) { HUM[who].lastArm = now; playerSwing(m, who); } }      // nobody holds a racket phone: the arm the camera saw is the racket
  }
}
new EventSource("/events").onmessage = e => { try { onMessage(JSON.parse(e.data)); } catch (_) {} };
function notify(obj) { obj.from = "screen"; fetch("/send", { method: "POST", body: JSON.stringify(obj) }).catch(() => {}); }
// The camera phone needs to know the mode: upright for one player, on its side for two.
setInterval(() => notify({ t: "mode", mode: mode === "solo" ? "solo" : "duo", names: { 1: HUM.p.name, 2: HUM.a.name }, held: { 1: held(1) ? SEAT[1].name : "", 2: held(2) ? SEAT[2].name : "", cam: performance.now() - lastCamHello < 5000 } }), 2000);
const handOf = w => { const Hm = HUM[w]; return !Hm ? "R" : Hm.handPref !== "auto" ? Hm.handPref : Hm.hand || "R"; };      // set on the racket phone, else what the camera saw

// ---------------------------------------------------------------- update
// Default standing pose, in torso lengths from the hip centre (x: their left is +, y: down is +): nose, shoulders L R, elbows, wrists, hips, knees, ankles.
const POSE0 = [0, -1.55, 0.33, -1, -0.33, -1, 0.42, -0.45, -0.42, -0.45, 0.45, 0.08, -0.45, 0.08, 0.17, 0, -0.17, 0, 0.18, 0.78, -0.18, 0.78, 0.2, 1.55, -0.2, 1.55];
const ease = (cur, to, k) => cur + (to - cur) * k;
function movePlayer(dt, who = "p") {
  const o = who2o(who), Hm = HUM[who], near = sideOf(who) === "p", ox = o.x, oy = o.y, kb = who === "p" && performance.now() - lastKey < 2500, target = plan(who), approach = (cur, to, speed) => { const d = to - cur, v = speed * dt; return Math.abs(d) < v ? to : cur + Math.sign(d) * v; };
  if (kb) { const v = 7 * dt; if (keys.ArrowLeft) o.x -= v; if (keys.ArrowRight) o.x += v; if (keys.ArrowUp) o.y += v; if (keys.ArrowDown) o.y -= v; }
  else if (camActive(who)) { const ty = near ? Hm.yP : CL - Hm.yP; o.x += (Hm.camX * sideDir(who) - o.x) * (1 - Math.exp(-12 * dt)); o.y += (ty - o.y) * (1 - Math.exp(-8 * dt)); }      // sideways: the body; depth: the real distance from the phone
  else if (mode !== "solo" && performance.now() - Hm.lastPose < 6000) { /* hidden behind the other player for a moment: stay put instead of wandering off */ }
  else { o.x = approach(o.x, clamp(target.x, -6, 6), 6.5); o.y = approach(o.y, target.y, 6.5); }
  o.x = clamp(o.x, -7, 7); o.y = near ? clamp(o.y, -2.8, NET - 1.2) : clamp(o.y, NET + 1.2, CL + 2.8); o.run += Math.hypot(o.x - ox, o.y - oy);
  const k = 1 - Math.exp(-24 * dt), rk = Hm.rk; for (let i = 0; i < 3; i++) { rk.d[i] += (rk.td[i] - rk.d[i]) * k; rk.n[i] += (rk.tn[i] - rk.n[i]) * k; }
  // body pose from the camera, eased so the figure moves like the player without jitter
  if (camActive(who) && (Hm.jt || Hm.kt)) {
    const kj = 1 - Math.exp(-17 * dt);
    if (Hm.jt) { if (!Hm.j) Hm.j = POSE0.slice(); for (let i = 0; i < 26; i++) Hm.j[i] = ease(Hm.j[i], Hm.jt[i] == null ? POSE0[i] : clamp(Hm.jt[i] / 100, -3, 3), kj); }
    if (Hm.kt) { if (!Hm.k) Hm.k = Hm.kt.map(v => (v || 0) / 100); for (let i = 0; i < 39; i++) if (Hm.kt[i] != null) Hm.k[i] = ease(Hm.k[i], clamp(Hm.kt[i] / 100, -3, 3), i % 3 === 2 ? kj * 0.6 : kj); } else Hm.k = null;
  } else if (!(mode !== "solo" && performance.now() - Hm.lastPose < 6000)) Hm.j = Hm.k = null;      // the pose stays while briefly hidden
}
function moveAi(dt, o) {
  o.react = Math.max(0, (o.react || 0) - dt); const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = AI_SPEED * dt;      // the opponent needs a moment to read the shot
  if (d > 0.01 && o.react <= 0) { const k = Math.min(1, v / d); o.x += dx * k; o.y += dy * k; o.run += d * k; }
  if (phase === "rally" && ball.last === "p" && ball.bounces === 1 && ball.z < 3.3 && Math.hypot(ball.x - o.x, ball.y - o.y) < AI_REACH) { if (o.whiff) { if (o.swing <= 0) { o.swing = 0.28; o.kind = "flat"; sWhiff(); } } else aiHit(false, o); }
}
// The glass sends the ball back and it stays in play. Returns the wall that was hit.
function walls(b) {
  let hit = "";
  if (b.x > RX) { b.x = 2 * RX - b.x; b.vx *= -WALL; hit = "r"; } else if (b.x < -RX) { b.x = -2 * RX - b.x; b.vx *= -WALL; hit = "l"; }
  if (b.y > YF) { b.y = 2 * YF - b.y; b.vy *= -WALL; hit = "f"; } else if (b.y < YN) { b.y = 2 * YN - b.y; b.vy *= -WALL; hit = "n"; }
  if (b.z > ZC) { b.z = 2 * ZC - b.z; b.vz *= -WALL; } return hit;
}
function physics(dt) {
  const py = ball.y, sh = ball.shot; ball.vz -= sh.g * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt; ball.eta -= dt; const w = walls(ball);
  if (w) { sWall(); fx.push({ k: "glass", wall: w, x: ball.x, y: ball.y, z: ball.z, color: "#ffffff", t: 0, life: 0.4, size: 1.1 }); }
  if ((py - NET) * (ball.y - NET) < 0 && ball.z < NH && Math.abs(ball.x) < CW / 2 + 1) {
    ball.y = py; fx.push({ k: "net", x: ball.x, t: 0, life: 0.6 });
    if (ball.bounces === 0) { ball.vy *= -0.12; ball.vx *= 0.3; endPoint(other(ball.last), ball.why || "الكرة بالشبكة"); } else ball.vy *= -0.3;       // coming back off the glass after its bounce: the net just stops it
  }
  if (ball.z <= 0.04 && ball.vz < 0) {
    const hard = Math.abs(ball.vz); ball.z = 0.04; ball.vz *= -sh.rest; ball.vx *= sh.keep; ball.vy *= sh.keep; if (hard > 0.8) { sBounce(); fx.push({ k: "mark", x: ball.x, y: ball.y, t: 0, life: 1.6, color: sh.color }); }
    if (phase === "rally") {                                                       // only the floor decides: one bounce on the other side is allowed, the second one loses the point
      const landedSide = ball.y > NET ? "a" : "p";
      if (ball.bounces === 0) { if (landedSide === ball.last) endPoint(other(ball.last), "ما عبرت الشبكة"); else ball.bounces = 1; } else endPoint(ball.last, "لمست الأرض مرتين");
    }
  }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z }); if (ball.trail.length > 30) ball.trail.shift();
}
function step(dt) {
  clock += dt; for (const o of [pl, pl2, ai, ai2]) o.swing = Math.max(0, o.swing - dt); if (phase === "wait") return;
  movePlayer(dt, "p"); const duo = mode === "duo", team = mode === "team"; if (team) movePlayer(dt, "p2");
  if (phase === "serve") {
    const bob = 0.35 + Math.abs(Math.sin(clock * 4)) * 0.75; if (duo) movePlayer(dt, "a");
    if (server === "p") { ball.x = pl.x - 0.42 * (handOf("p") === "L" ? -1 : 1); ball.y = pl.y + 0.42; ball.z = bob; }
    else { ball.x = ai.x + 0.42; ball.y = ai.y - 0.42; ball.z = bob; if (!duo && !VIEW.busy()) { phaseT -= dt; if (phaseT <= 0) aiHit(true); } }      // player 2 serves with their own swing
    return;
  }
  if (duo) movePlayer(dt, "a"); else for (const o of AIS()) moveAi(dt, o); physics(dt);
  if (phase === "point" && !VIEW.busy()) { phaseT -= dt; if (phaseT <= 0) startServe(); }
}
