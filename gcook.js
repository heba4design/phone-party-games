// اخطف الزبون: two restaurants facing each other. Call the people of the street in, take what they ordered out of the crates, grill it, serve it. And whatever sits or walks next door can be had too, by pulling or by the smell alone.
// The rules and the computer's cooks are in cookrules.js, what one sees of them in cook3d.js, the food in cookfood.js. Here: lobby, sounds, score cards, phones, results.
import { game } from "./pickkit.js?v=1798834051";
import { DISH } from "./cookfood.js?v=1798834051";
import { EVENTS, FURN, LEVELS, TEAMS, createRules } from "./cookrules.js?v=1798834051";
import { LOOKS, cookPlace } from "./cook3d.js?v=1798834051";
const BADGE = ['<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#ffe6d8" stroke="#2b1206" stroke-width="3"/><path d="M33 15c4 11-4 24-22 23 8-4 9-9 10-15 1-7 7-12 12-8z" fill="#ff4a2a" stroke="#2b1206" stroke-width="2.6" stroke-linejoin="round"/><path d="M26 15c2-4 9-4 10 1M32 13c-1-4 1-6 4-6" fill="none" stroke="#2f8a34" stroke-width="4" stroke-linecap="round"/><path d="M29 20c0 6-3 11-8 13" fill="none" stroke="#ffc2b0" stroke-width="2.4" stroke-linecap="round"/></svg>', '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#e0f3ff" stroke="#2b1206" stroke-width="3"/><g stroke-linecap="round" fill="none"><g stroke="#2b1206" stroke-width="7"><path d="M24 9v30M11 16.500l26 15M11 31.500l26-15"/></g><g stroke="#2b9bff" stroke-width="3.600"><path d="M24 9v30M11 16.500l26 15M11 31.500l26-15M20 12l4 4 4-4M20 36l4-4 4 4M12 21l5-1-1-5M36 21l-5-1 1-5M12 27l5 1-1 5M36 27l-5 1 1 5"/></g></g></svg>'];
const small = k => { k.nm.scale.multiplyScalar(1 / 1.3); k.nm.renderOrder = 9; k.nm = null; }, FOOD = Object.keys(DISH), LX = -7.45, guests = n => arNum(n, "زبون واحد", "زبونين", "زباين", "زبون");

export default async function () {
  let K = null, P3 = null, mode = "", last = -1, order = [], sendT = 0, boardT = 0;
  document.head.insertAdjacentHTML("beforeend", "<style>#board.wide .pc { width: calc(var(--u) * 21); }</style>");      // two boards only: room for both names of a team
  const X = await game({
    game: "cook", title: "اخطف الزبون", people: "1–4 لاعبين", min: 1, max: 4, bots: true, teams: TEAMS.map(t => t.name), teamColors: TEAMS.map(t => t.color),
    steps: [["talk", "نادوا زبون", "قرّبوا منه بالشارع واضغطوا الزر"], ["tap", "اطبخوا طلبه", "من الصناديق للشواية لطاولته"], ["rub", "واخطفوا زبون الجار", "اضغطوا بسرعة لين ينشد لكم"]],
    opts: [{ k: "level", label: "الصعوبة", items: [["easy", "على مهلكم"], ["mid", "حامية"], ["hard", "نار"]] }, { k: "time", label: "الوقت", items: [[2, "دقيقتين"], [3, "3 دقايق"], [5, "5 دقايق"]] }, { k: "fun", label: "المفاجآت", items: [["many", "كثيرة"], ["few", "قليلة"], ["none", "بدون"]] }], defaults: { level: "easy", time: 3, fun: "many" },
    make(p) { p.m = null; p.in = { x: 0, y: 0 }; }, keep: o => o.k === "st" ? "st" : undefined, menu, play, clean,
    message(p, m) { if (m.t === "aim") p.in = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1) }; else if (m.t === "act" && m.k === "go" && p.m && mode === "play") R.act(p.m); },
    spot(p, i, n) { const many = n > 2, x = LX + (many ? .64 : 0) + (i - (n - 1) / 2) * (many ? .68 : 1.5); return { at: [x, many && i % 2 ? .5 : .05, many ? 6.4 - i % 2 * 1.4 : 6.7], size: many ? 1.3 : 1.5, turn: .08, act: waiter(p, i, n) }; },
    dressed(p) { if (P3) P3.kit(p); }, left(p) { if (p.m && mode === "play") R.left(p); p.m = null; },
    // no restaurant has more than two cooks: whoever comes as the third sends somebody across, a computer player first
    changed(p) { if (!K || K.phase !== "setup") return; const L = K.ordered().filter(q => q.team === p.team); if (L.length > 2) { const o = L.filter(q => q !== p).sort((a, b) => (b.bot ? 1 : 0) - (a.bot ? 1 : 0))[0]; o.team = 1 - p.team; X.cast.changed(o); K.refresh(); } },
    check(k) { const n = t => k.ordered().filter(p => p.team === t).length, top = Math.max(1, n(0), n(1)); for (const t of [0, 1]) for (let i = 0; i < 2 && n(t) < top; i++) { const b = k.addBot(); if (!b) break; if (b.team !== t) { b.team = t; X.cast.changed(b); } } },
  }), { S, G, v3, Ease, Acts } = X; K = X.K;
  P3 = await cookPlace(X); for (const p of K.players.values()) if (p.fig) P3.kit(p);

  // ---------------------------------------------------------------- sounds
  const { tone, noise, run: tune } = Snd, A = {
    take() { sfx.pop(.6); tone(520, 780, .07, "triangle", .1); }, nope() { tone(200, 140, .16, "square", .07); }, sizzle: () => sfx.sizzle(.8), ding: () => sfx.ding(.9), whiff: () => sfx.whish(.6), serve() { sfx.plate(.7); sfx.bell(.6); }, cash: () => sfx.coin(), bonk() { sfx.clank(.8); sfx.punch(.5); }, slip: () => sfx.slide(.8), hit: () => sfx.punch(.8), fire: () => sfx.fire(.9), burnt() { sfx.steam(.8); sfx.aww(.6); },
    box() { sfx.magic(.4); tune([784, 988, 1319, 1568], .06, "triangle", .1, .12); }, call() { tone(500, 900, .14, "triangle", .13); tone(900, 700, .16, "triangle", .1, .14); }, yes() { tone(700, 1100, .1, "sine", .1); }, tug(q) { tone(260 + q * 320, 330 + q * 420, .07, "sawtooth", .07); noise(.05, 900, 500, .14); }, rob() { tune([330, 415, 523, 659, 880], .05, "sawtooth", .07, .1); }, angry() { tone(260, 120, .4, "sawtooth", .08); },
    mega() { for (let i = 0; i < 4; i++) tone(i % 2 ? 580 : 420, i % 2 ? 420 : 580, .12, "sawtooth", .07, i * .13); }, squeak() { for (let i = 0; i < 4; i++) tone(2200, 2900, .05, "sine", .08, i * .1); }, meow() { tone(600, 950, .18, "sawtooth", .07); tone(950, 500, .35, "sawtooth", .07, .18); }, event() { tune([523, 523, 784, 1047], .09, "square", .06, .12); }, honk() { tone(390, 390, .12, "square", .06); tone(390, 390, .18, "square", .06, .17); }, laugh: () => sfx.laugh(.7), tick: () => sfx.tick(),
  };
  P3.sound.chop = k => { if (k === "rice") sfx.scratch && sfx.scratch(.3); else if (DISH.salad.need.includes(k) || k === "bread") { sfx.wood(.5); noise(.03, 2600, 1400, .1); } else sfx.slap(.35); };

  // ---------------------------------------------------------------- what flies, bursts and rises
  const chiliG = S.geo([[G.tube([[-.5, -.1, 0], [-.2, .05, 0], [.15, .05, 0], [.4, -.05, 0]], .12, 14, 9), 0xff3a1a, [0, 0, 0]], [G.ball(.13, 10), [0x2f8a34, 0x5cba4a], [-.5, -.1, 0]]]), arc = (m, a, b, h, secs) => S.tween(secs, (_, r) => { m.position.set(lerp(a.x, b.x, r), lerp(a.y, b.y, r) + Math.sin(r * Math.PI) * h, lerp(a.z, b.z, r)); m.rotation.set(r * 9, r * 7, 0); }, Ease.lin).then(() => S.drop(m)), at = (e, h) => v3(P3.wx(e.x), h, P3.wz(e.y));
  const R = createRules({ K, A, fx: {
    pop(e, h, t, c = "#fff4e4", big) { S.rise(t, at(e, h + 1), c, big ? .74 : .54, big ? 1.5 : 1.15); }, burst(e, h, n, cols, v) { S.burst("bit", at(e, h + .7), { n, v: v * .8, up: 2, g: 8, life: .7, size: .2, colors: cols }); S.burst("star", at(e, h + .8), { n: Math.ceil(n / 4), v: v * .7, g: 2, life: .5, size: .24, colors: cols }); },
    fling(m, k) { const a = at(m, 1.6), b = at({ x: m.x + rnd(-2, 2), y: clamp(m.y + rnd(.6, 1.6), 1, 8.6) }, .1); arc(S.temp(P3.food(k, .7)), a, b, 1.5, .7).then(() => S.burst("bit", b, { n: 7, v: 1.8, up: 1.6, life: .5, size: .14, colors: [0xffd27a, 0x8ed05a, 0xff7a4a] })); },
    toss(m, c) { const o = S.temp(S.solid(chiliG, { recv: false })); arc(o, at(m, 1.4), at(c, 1.1), 1.8, .35).then(() => S.pow(at(c, 1.2), .8, [0xff5a1a, 0xffb01e, 0xffe27a])); }, wave(m) { S.burst("ring", at(m, .1), { n: 3, v: 0, size: .8, grow: 15, life: .8, g: 0, spin: 0, flatOn: 1, colors: [0xffc23d, 0xffe27a, 0xffffff] }); },
    shake(k) { S.shake(k * .35); }, over: finish,
  } });

  // ---------------------------------------------------------------- lobby: the cooks wait with a dish in front of the restaurants while people walk by
  function waiter(p, i, n) { const d = FOOD[(i * 2 + 1) % FOOD.length], out = i - (n - 1) / 2; return (b, t, dt) => { (p.ready && !p.bot && K.phase === "setup" ? Acts.cheer : Acts.idle)(b, t, dt); const k = p.kit; if (!k || k.f !== p.fig) return; k.to = out < 0 ? -1 : 1; k.carry(b, DISH[d].need, dt, null, n > 2); k.use(b, null); if (!(p.ready && !p.bot)) b.q[8] = Math.sin(t * 1.6 + i) * .07; }; }
  const bench = S.solid([[G.box(2.3, .36, 1, .05), [0x8a4f2a, 0xb97a40], [0, .18, 0]], [G.box(2.4, .1, 1.1, .03), [0xb97a40, 0xe0aa68], [0, .41, 0]]], { at: [LX + .98, .02, 5] }); bench.visible = false;
  function clean() { mode = ""; bench.visible = false; S.eye = null; S.noFit = false; if (P3) P3.calm(); for (const p of K.players.values()) { p.m = null; if (p.fig) { p.fig.rate = .07; p.fig.handQ.L = p.fig.handQ.R = null; if (p.kit) { if (p.kit.nm) small(p.kit); p.kit.disc.visible = true; p.kit.tool.visible = false; p.kit.mood = ""; } } } }
  function menu() { mode = "menu"; if (!P3) return; P3.theme(0); R.idle(); S.cut([LX + .25, 3.35, 18.6], [LX + .15, 2.1, 3], 34); S.offset(.18, .02, true); S.handheld(1); S.lit(-3, 0, 1, 13); }

  // ---------------------------------------------------------------- a match
  async function play(team) {
    if (!order.length) { order = shuffle(LOOKS.map((_, i) => i)); if (order[0] === last) order.push(order.shift()); } last = order.shift(); P3.theme(last); P3.owned(team); R.start(team); mode = "play"; sendT = boardT = 0; S.noFit = true; S.offset(0, 0, true); S.handheld(0); S.lit(0, 0, 0, 12.5); S.cut([0, 7.5, 22], [0, 2.2, -2], 34); if (LOOKS[last].sea) X.air("waves", .5); else X.air("fry", .25); X.air("talk", .6);
    for (const p of team) { p.m.sent = ""; K.tell(p, { t: "q", k: "cook", tm: p.team, n: TEAMS[p.team].name }); state(p); }
    K.ribbon(LOOKS[last].name, team.length > 2 ? "مطعم " + TEAMS[0].name + " ضد مطعم " + TEAMS[1].name : "اخدموا زباين أكثر من الجار", 1800); await S.wait(2.15); if (K.phase !== "intro") return; K.count(() => {}, "افتحوا!", "كل زبون بنقطة");
  }
  // what a phone shows: the orders of the own restaurant, the tray, what the button does now. It is sent when something changed
  function state(p) {
    const m = p.m, t = m.team, s = R.sides, got = new Set(), F = FURN[t]; for (const q of R.chefs) if (q.team === t) for (const k of q.tray) got.add(k); for (const q of F.slots) for (const k of q.tray || []) got.add(k); for (const q of F.grills) if (q.g && q.g.t < R.lv.burn) got.add("~" + q.g.k + "+");
    const L = R.seated(t).filter(c => c.left !== undefined).sort((a, b) => a.seat - b.seat), q = m.can, tip = R.tipFor(m), o = L.map(c => [c.dish, Math.round(c.left * 100), Math.round(LEVELS[K.opts.level].wait * (c.kind === "kid" ? .7 : c.kind === "granny" ? 1.25 : c.kind === "critic" ? .8 : 1)), c.worth, c.pull > 0 ? 1 : 0, DISH[c.dish].need.map(k => got.has(k) ? 2 : got.has("~" + k) || got.has(k.replace("+", "")) && k.endsWith("+") ? 1 : 0).join(""), c.id, c.seat]);
    const rest = [m.tray.join(), q ? q.l : "", q ? q.k : "", R.itemOf(m, q), Math.max(0, s[t].score), Math.max(0, s[1 - t].score), tip, s[t].hot > 0 ? 1 : 0, s[t].shut > 0 ? 1 : 0], key = rest.join("|") + o.map(c => [c[0], Math.round(c[1] / 12), c[3], c[4], c[5], c[6], c[7]].join()).join("/"); if (key === m.sent) return; m.sent = key; K.tell(p, { t: "c", k: "st", o, r: rest });
  }
  function boards() {
    const s = R.sides, l = Math.max(0, Math.ceil(R.left2)), ev = R.ev; K.clock(Math.floor(l / 60) + ":" + String(l % 60).padStart(2, "0"), s.extra ? "زبون الحسم" : ev ? EVENTS[ev.id][0] : "", l <= 10); K.board([0, 1].map(t => ({ p: { id: "t" + t, name: TEAMS[t].name, color: TEAMS[t].color, face: BADGE[t] }, score: s[t].score, text: s[t].shut > 0 ? "مقفّل " + Math.ceil(s[t].shut) + " ث" : s[t].hot > 0 ? "ولّعوها!" : R.chefs.filter(m => m.team === t).map(m => m.name).join(" و"), bar: s[t].heat, barC: s[t].hot > 0 ? "#ff7a1a" : TEAMS[t].color, on: s[t].hot > 0, dim: s[t].shut > 0 })), "wide");
  }
  function update(dt) {
    if (mode === "menu") { bench.visible = K.players.size > 2; R.stroll(dt); P3.update(R, dt, { still: true }); return; } if (mode === "end") { P3.cheerOn(dt); return; } if (mode !== "play" && mode !== "stop") return;
    if (mode === "play") R.step(dt); const e = P3.eye(); S.glide(e[0], e[1], e[2], .34); const wants = [new Set(), new Set()], real = m => !R.isAi(m); if (K.phase === "play" && !R.over) for (const m of R.chefs) if (real(m)) for (const k of R.wanted(m)) wants[m.team].add(k); P3.update(R, dt, { now: R.gt, still: mode === "stop", wants, real: m => K.phase === "play" && mode === "play" && real(m), playing: mode === "play" });
    if (K.phase === "play" && mode === "play") { if ((boardT -= dt) <= 0) { boardT = .1; boards(); } if ((sendT -= dt) <= 0) { sendT = .1; for (const m of R.chefs) if (!m.p.bot) state(m.p); } }
  }

  // ---------------------------------------------------------------- the end: first everybody where they are, then the winners in front of their restaurant
  async function finish({ tie, w, names }) {
    if (K.phase !== "play") return; mode = "stop"; boards(); const team = R.chefs.map(m => m.p), sc = R.sides.map(s => Math.max(0, s.score)), o = K.opts, key = "cookBest" + o.level + o.time, old = +(localStorage.getItem(key) || 0), real = R.chefs.filter(m => !m.p.bot), top = Math.max(0, ...real.map(m => sc[m.team])), rec = top > old; if (rec) try { localStorage.setItem(key, top); } catch (_) {}
    const aw = R.chefs.map(m => ({ m, t: names.get(m) })).filter(a => a.t !== "ضيف شرف").sort((a, b) => (b.m.p.bot ? 0 : 1) - (a.m.p.bot ? 0 : 1)).slice(0, 3).map(({ m, t }) => X.award({ "حرامي الزباين": "🦝", "ملك المقلاة": "🍳", "سفير الشارع": "📣", "أبو الكرم": "🍽️", "وزارة النكت": "😂", "محترف الحرايق": "🔥", "صديق الموز": "🍌", "حارس الكراسي": "🪑", "كيس الملاكمة": "🥊" }[t] || "⭐", t, m.p, { "حرامي الزباين": "خطف " + guests(m.robbed), "ملك المقلاة": arNum(m.bonks, "ضربة", "ضربتين", "ضربات", "ضربة"), "سفير الشارع": "جاب " + guests(m.brought), "أبو الكرم": "خدم " + guests(m.served), "وزارة النكت": arNum(m.jokes, "نكتة", "نكتتين", "نكت", "نكتة"), "محترف الحرايق": "حرق " + arNum(m.burnt, "مرة", "مرتين", "مرات", "مرة"), "صديق الموز": "طاح " + arNum(m.slips, "مرة", "مرتين", "مرات", "مرة"), "حارس الكراسي": "رجّع " + guests(m.saves), "كيس الملاكمة": "انضرب " + arNum(m.hits, "مرة", "مرتين", "مرات", "مرة") }[t]));
    for (const m of R.chefs) { const won = tie || m.team === w, p = m.p, k = p.kit; K.tell(p, { t: "q", k: "note", ti: "قفّلنا!", tx: "شوفوا الشاشة الكبيرة" }); if (!p.fig) continue; p.fig.act = (b, t, dt) => { (won ? Acts.cheer : Acts.sad)(b, t, dt); if (k && k.f === p.fig) { k.carry(b, won ? m.tray : [], dt); k.use(b, null); } }; p.fig.feel(won ? "joy" : "sad", 9); const a = p.fig.root.rotation.y; S.tween(.4, e => { p.fig && (p.fig.root.rotation.y = lerp(a, 0, e)); }); }
    sfx.gong ? sfx.gong(.7) : sfx.bell(1); if (!tie) S.confetti([w ? 7 : -7, 3, 0], 90); await S.wait(1.7); if (K.phase !== "play") return;
    // the picture behind the results
    const t0 = tie ? 0 : w, cx = tie ? 0 : t0 ? 7.2 : -6.4, W2 = R.chefs.filter(m => tie || m.team === t0), L2 = R.chefs.filter(m => !W2.includes(m)); P3.calm(); mode = "end"; S.noFit = false; S.cut([cx + .15, 3.35, 17.2], [cx, 2.05, 3], 34); S.offset(.21, .02, true); S.handheld(1); S.lit(cx, 0, 1, 13);
    const put = (m, x, z, won, i, n) => { const p = m.p, f = p.fig; if (!f) return; f.root.visible = true; f.root.position.set(x, .05, z); f.root.rotation.set(0, (cx - x) * .07, 0); f.root.scale.setScalar(1.5); f.size = 1.5; if (f.name) { if (p.kit && p.kit.nm) small(p.kit); f.name.position.set(0, Math.max(1.72, f.tall + .27), 0); } const d = FOOD[(i * 2 + 1) % FOOD.length], k = p.kit; if (k) { k.disc.visible = true; k.mood = ""; } f.base(won ? "joy" : "sad"); f.act = (b, t, dt) => { (won ? Acts.cheer : i % 2 ? Acts.sad : Acts.clap)(b, t + i * .2, dt); if (k && k.f === f) { k.to = i - (n - 1) / 2 < 0 ? -1 : 1; k.carry(b, won ? DISH[d].need : [], dt); k.use(b, null); } }; f.snap(); };
    W2.forEach((m, i) => put(m, cx + (i - (W2.length - 1) / 2) * (W2.length > 2 ? 1.28 : 1.55), W2.length > 2 ? 6.3 - i % 2 * .8 : 6.9, true, i, W2.length)); L2.forEach((m, i) => put(m, cx + (i ? 2.4 : -2.4), 5.4, false, i, L2.length)); P3.crowd([[cx - 3.5, 4.1, 1], [cx + 3.3, 4.2, 2], [cx - 1.3, 4.6, 2], [cx + 1.3, 4.5, 1]]); for (let i = 0; i < 5; i++) S.soon(.2 + i * .7, () => { if (!tie || i < 2) S.confetti([cx + rnd(-2.5, 2.5), 3.4, 5], 36); });
    const rows = [0, 1].map(t => { const who = team.filter(p => p.team === t); return { p: { name: "مطعم " + TEAMS[t].name, color: TEAMS[t].color, face: BADGE[t] }, score: sc[t], note: who.map(p => p.name).join("، "), who }; }).sort((a, b) => tie ? 0 : (a.p.color === TEAMS[w].color ? -1 : 1)); rows.forEach((r, i) => { r.place = tie ? 1 : i + 1; });
    K.finish({ title: tie ? "تعادل!" : "فاز مطعم " + TEAMS[w].name + "!", color: tie ? "" : TEAMS[w].color, sub: top > 0 ? rec ? "رقم قياسي جديد: " + guests(top) : "الرقم القياسي هنا: " + guests(old) : "", rows, awards: aw, tie, delay: 1500 });
  }
  X.go(update, { R, P3, get mode() { return mode; } }); if (K.phase === "setup") { X.clean(); menu(); X.cast.place(); }
}
