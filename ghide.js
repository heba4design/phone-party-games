// Look for my character: one after the other everybody hides the own figure somewhere in the real house, through the camera of the phone, while the others close their eyes. Then all search.
// The phones do the seeing; the TV leads the turns, passes on the places (corners only, never a photo), shows a doll's house with everybody inside and counts.
import { game, TAU } from "./pickkit.js?v=1798390882";
import { gather } from "./pickaudio.js?v=1798390882";
import { post } from "./pickpost.js?v=1798390882";
import { house, ROOMS } from "./houseset.js?v=1798390882";
import { POSES, poser, strike } from "./hideposes.js?v=1798390882";
export default async function () {
  let K = null, run = 0, now = null, H = [], T = 0, t0 = 0, live = false, ag = [], dolls = [], jobs = [], order = [], hints = 0, card = null, set = null; const got = gather(60);
  const X = await game({ air: ["room", 0.9],
    game: "hide", title: "دوّروا شخصيتي", people: "2–8", min: 2, max: 8, bots: false,
    steps: [["camera", "خبّوا شخصيتكم", "بأي مكان، وبأي وضعية"], ["secret", "الباقين يغمّضون", "واحد واحد يخبّي"], ["camera", "الكل يدوّر!", "الكاميرا هي اللي تكشفها"]],
    opts: [{ k: "place", label: "المكان", items: [["one", "غرفة وحدة"], ["all", "البيت كله"]] }, { k: "h", label: "وقت التخبية", items: [[30, "30 ثانية"], [60, "60 ثانية"]] }, { k: "s", label: "وقت البحث", items: [[180, "3 دقايق"], [300, "5 دقايق"], [480, "8 دقايق"]] }], defaults: { place: "all", h: 60, s: 300 },
    make(p) { p.found = 0; p.keep = 0; p.fast = 0; p.st = ""; }, menu, play, clean, message, podium: [0, 0, 3.4],
    spot: (p, i, n) => { const on = K && K.phase !== "setup" && K.phase !== "over"; if (on && (live || p === now)) return null; if (on) return { size: .8, at: [(i % 2 ? 1 : -1) * (2.7 + (i >> 1) * 1.12), 0, 1.75 - (i >> 1) % 2 * .35] }; return { size: .8, at: [(i - (n - 1) / 2) * Math.min(1.25, 8.4 / n), 0, 2 - (n > 5 ? i % 2 : 0) * .45] }; },
    left: p => { const h = H.find(q => q === p); if (h && !h.by) { h.by = h; h.out = true; K.all({ t: "f", k: "done", w: h.slot, n: "" }); } mail.drop(p); ag = ag.filter(a => a.p !== p); if (now === p) now = null; },
  }), { S, G, THREE, Ease, Acts } = X, put = await X.things(); K = X.K; const mail = post(K, 2), snap = poser(X); set = house(X, put);
  const hidden = (b, t) => { b.reset(); b.put("aL", .3, 1.02, .22); b.put("aR", -.3, 1.02, .22); b.q[6] = .22; b.q[3] = .08; b.q[8] = Math.sin(t * 1.1 + b.root.position.x) * .06; b.q[1] = .4 + Math.sin(t * 2) * .006; }, away = f => { f.act = hidden; f.root.rotation.y = Math.PI + (f.root.position.x > 0 ? -.12 : .12); };
  // the lamp of the one who hides
  const torch = S.glow(0xffe9a8, 2.6, 2.6, [0, -50, 0], { k: .75, flat: [0, 0, 0] });

  function clean() {
    run++; live = false; now = null; H = []; jobs = []; mail.drop(); ag = []; hints = 0; dolls.forEach(d => d.remove()); dolls = []; if (card) { card.remove(); card = null; } torch.position.y = -50; for (const p of K.players.values()) { p.st = ""; p.by = null; p.spot = null; p.done = false; X.mark(p); if (p.fig) { p.fig.root.rotation.set(0, 0, 0); p.fig.root.scale.setScalar(1); if (p.fig.name) p.fig.name.visible = true; } }
  }
  function doll(p, k, at, size = .62, turn = 0) { const f = S.figure({ look: p.look, color: p.color, at, size }); f.act = strike(k); f.feel(POSES[k][3].mood, 0); f.rate = 0; const o = POSES[k][3].turn; if (o) f.root.rotation.set(o[0], o[1], o[2]); f.root.rotation.y += turn; dolls.push(f); return f; }
  function menu() {
    set.eve(); set.dark(null); S.cut([-1.7, 4.6, 16.4], [-1.1, 3.85, -2], 40); S.offset(.225, .01, true); S.handheld(1); S.lit(0, 3, 0, 14);
    const g = [Mochi.guest(), Mochi.guest(), Mochi.guest(), Mochi.guest()].map((look, i) => ({ look, color: ["#ff7a2d", "#38b76a", "#35a7ff", "#ff70b0"][i] })); doll(g[0], 1, [-4.02, 4.13, -2.2], .6); doll(g[1], 2, [1.5, 3.42, -1.9], .62); doll(g[2], 3, [1.05, .2, -2.1], .62); doll(g[3], 5, [-2.2, 1.55, -1.7], .6);
  }

  async function play(team) {
    const my = ++run, one = K.opts.place === "one"; H = []; live = false; now = null; team.forEach(p => { p.score = 0; p.found = p.keep = p.fast = 0; p.st = ""; p.cam = 0; p.spot = null; p.by = null; p.pics = null; }); set.day(true); set.dark(null); S.offset(0, 0, true); view(one, 0); X.cast.place(); K.ribbon("دوّروا شخصيتي!", one ? "كلها بغرفة وحدة" : "بأي مكان في البيت", 2000); team.forEach(p => { K.tell(p, { t: "q", k: "cam", one }); jobs.push(p); }); await S.wait(2.2); if (my !== run) return;
    const t = X.title("افتحوا الكاميرا من جوالاتكم", "نشوف المكان بس، وما نحفظ أي صورة", "itm"); await X.time(40, () => my !== run || K.team.every(p => p.cam || K.away(p)), { line: "", tick: () => K.team.forEach(p => { if (p.cam && !p.seenCam) { p.seenCam = 1; X.mark(p, p.cam > 0 ? "✔" : "✖"); } }) }); if (my !== run) return; t.off(); K.clock(null); K.team.forEach(p => { p.seenCam = 0; X.mark(p); });
    order = shuffle(K.team.filter(p => p.cam > 0)); if (order.length < 2) { K.big("نحتاج جوالين بكاميرا", "اسمحوا للكاميرا وجرّبوا مرة ثانية", "#ff9a7a", 3000); sfx.aww(); await S.wait(3.2); if (my === run) K.toMenu(); return; }
    await new Promise(go => K.count(go, "غمّضوا!", "إذا اهتز جوالكم، الدور عليكم")); if (my !== run) return; set.day(false, 1.4); set.dark("*", .6);
    for (let i = 0; i < order.length; i++) { if (!K.team.includes(order[i])) continue; await turn(my, order[i], i, order.length, one); if (my !== run) return; if (K.team.length < 2) return K.toMenu(); }
    now = null; H = K.team.filter(p => p.spot); if (!H.length) { set.day(true, .8); K.big("محد لحق يختبي!", "جرّبوا مكان فيه تفاصيل وألوان", "#ff9a7a", 2800); sfx.aww(); await S.wait(3); if (my === run) K.toMenu(); return; }
    await search(my, one); if (my !== run) return; await show(my); if (my !== run) return; over();
  }
  const view = (one, s = 1.2) => { const a = one ? [-.9, 3, 11.4] : [0, 4.7, 16.2], b = one ? [-1.1, 2.2, -2] : [0, 3.75, -2]; if (s) S.glide(a, b, 40, s); else S.cut(a, b, 40); };

  // ---------------------------------------------------------------- one hides, the others close their eyes
  // noises from everywhere cover up where it happens
  const cover = () => pick([() => sfx.thud(.3), () => sfx.drawer(.6), () => sfx.cloth(.7), () => sfx.zip(.5), () => sfx.lock(.6), () => sfx.steps(.6, 3), () => sfx.paper(.6)])();
  async function turn(my, p, i, n, one) {
    now = p; p.spot = null; p.lost = false; const id = p.turn = Math.floor(Math.random() * 1e8), secs = K.opts.h; X.cast.place(); K.team.forEach(q => { if (q !== p && q.fig) { away(q.fig); q.fig.feel("neutral", 0); X.mark(q, q.done ? "✔" : undefined); } });
    const f = p.fig; if (f) { X.mark(p); f.root.scale.setScalar(.62); f.size = .62; if (f.name) f.name.visible = true; f.base("sly"); const a = set.agent(f, { room: "living", one, sneak: true, sp: 1.25 }); a.p = p; set.put(a, "living", -1.4); ag = [a]; lit = ""; }
    for (const q of K.team) if (q !== p) K.tell(q, { t: "q", k: "eyes", ti: "غمّضوا!", tx: "شخصية " + p.name + " تختبي الحين", s: secs + 3 }); K.tell(p, { t: "q", k: "hide", n: id, s: secs, one, po: POSES.map(o => o[1]) });
    const t = X.title("الكل يغمّض!", "الدور على " + p.name, "itm"); K.clock("", (i + 1) + " من " + n); sfx.bell && sfx.bell(1); const step = S.t; let next = S.t + 2.5; const noises = S.on(() => { if (S.t > next) { next = S.t + rnd(2.2, 4.4); cover(); } }); await X.time(secs, () => my !== run || p.spot || p.lost || K.away(p) || !K.team.includes(p), { line: (i + 1) + " من " + n, hurry: 5, silent: false }); noises(); if (my !== run) return; void step;
    if (!p.spot && !p.lost && K.team.includes(p)) { K.tell(p, { t: "f", k: "now" }); await Promise.race([S.wait(5), S.until(() => my !== run || p.spot || p.lost || K.away(p))]); if (my !== run) return; }
    K.clock(null); torch.position.y = -50; if (p.fig && K.team.includes(p)) { const q = p.fig.root.position; S.puff([q.x, q.y + .4, q.z + .3], { n: 14, v: 1.6, size: .4 }); } if (p.spot) { p.done = true; t.set("اختبت!", "شخصية " + p.name + " صارت بمكانها"); sfx.magic ? sfx.magic() : sfx.good(); X.note("مخبّاة!", "غمّضوا مع الباقين", "", [p]); for (const q of K.team) if (q !== p) mail.to(q, "spot", p.spot, { w: p.slot }); } else { t.set("ما لحقت تختبي!", "شخصية " + p.name); sfx.aww(); }
    ag = []; now = null; set.dark("*", .6); X.cast.place(); if (p.fig) { away(p.fig); p.fig.base("happy"); } await S.wait(1.7); t.off();
  }

  // ---------------------------------------------------------------- everybody looks
  const row = () => H.map(h => ({ p: h, text: h.by ? h.out ? "طلعت" : "على يد " + h.by.name : "للحين مخبّاة", score: h.by ? "✔" : "؟", dim: !!h.by, on: !h.by }));
  async function search(my, one) {
    live = true; hints = 0; T = K.opts.s; H.forEach(h => { h.by = null; h.hint = 0; }); K.team.forEach(q => { q.quit = false; }); K.team.forEach(q => X.mark(q)); set.day(true, 1.2); set.dark(null); sfx.alarm ? sfx.alarm() : sfx.tada(); K.ribbon("افتحوا عيونكم!", H.length === 1 ? "فيه شخصية مخبّاة" : "فيه " + arNum(H.length, "شخصية وحدة", "شخصيتين", "شخصيات", "شخصية") + (one ? " بهالغرفة" : " بالبيت"), 2200);
    const L = () => H.map(h => ({ w: h.slot, n: h.name, c: h.color, look: h.look, by: h.by ? 2 : 0 })); for (const q of K.team) K.tell(q, { t: "q", k: "seek", s: T, me: q.slot, L: L() }); S.offset(.11, 0); view(one, 1.6); K.board(row(), "topr");
    ag = K.team.filter(q => q.fig).map((q, i) => { const f = q.fig; f.base("happy"); f.root.scale.setScalar(.62); f.size = .62; const a = set.agent(f, { one, sp: rnd(1.4, 1.9) }); a.p = q; const R = Object.keys(ROOMS); set.put(a, one ? "living" : R[i % 4]); a.wait = rnd(.2, 1); return a; });
    t0 = S.t; const at = [.28, .46, .62, .76, .88]; await X.time(T, () => my !== run || H.every(h => h.by) || !K.team.some(q => H.some(h => !h.by && h !== q)) || K.team.filter(q => q.quit).length > K.team.filter(q => !K.away(q)).length * .55, { line: "البحث", hurry: 15, tick: () => { const e = (S.t - t0) / T; if (hints < at.length && e > at[hints]) { hints++; tip(); } } }); if (my !== run) return; live = false; K.clock(null);
  }
  function tip() { const h = H.filter(q => !q.by).sort((a, b) => a.hint - b.hint)[0]; if (!h) return; const o = h.info || {}, L = []; if (typeof o.up === "number") L.push([o.up > .32 ? "ارفعوا روسكم، مكانها فوق!" : o.up < -.38 ? "دوّروا تحت، قريب من الأرض!" : "مكانها بمستوى نظركم"]); if (o.pal) L.push(["هذي ألوان مكانها", o.pal]); L.push(["وضعيتها: " + POSES[o.k || 0][1]]); const q = L[h.hint++ % L.length], m = { t: "f", k: "hint", n: "شخصية " + h.name, tx: q[0], c: q[1] }; K.all(m); for (const p of K.team) if (p.kept && p.kept.q && p.kept.q.k === "seek") p.kept.q.hint = m; const t = X.title("تلميح عن شخصية " + h.name, q[0], "itm"); if (q[1] && t.el) { const s = t.el.querySelector("small, p, span") || t.el; s.insertAdjacentHTML("beforeend", " " + q[1].map(c => '<i style="display:inline-block;width:calc(var(--u)*2.6);height:calc(var(--u)*2.6);border-radius:50%;border:calc(var(--u)*.35) solid var(--ink);background:' + esc(c) + ';vertical-align:-.35em;margin:0 calc(var(--u)*.3)"></i>').join("")); } sfx.ding(1); S.wait(8).then(() => t.off()); }
  function catchIt(p, w) {
    const h = H.find(o => o.slot === w); if (!live || !h || h.by || h === p || !K.team.includes(p)) return; const e = Math.max(0, S.t - t0), hide = Math.min(5, Math.floor(e / T * 5)); h.by = p; h.keep = e; p.found++; p.fast = Math.max(p.fast, 1e4 - e); const f = p.fig, at = f ? [f.root.position.x, f.root.position.y + 1.3, f.root.position.z] : null; X.points(p, 3, at); if (hide) X.points(h, hide, null); K.all({ t: "f", k: "done", w, n: p.name }); for (const q of K.team) { const L = q.kept && q.kept.q && q.kept.q.L; if (L) for (const o of L) if (o.w === w) o.by = 2; } K.board(row(), "topr");
    K.big("مسكوها!", "شخصية " + h.name + " على يد " + p.name, p.color, 2000); sfx.tada(); sfx.clap(1); say("good", { chance: .3 }); const a = ag.find(o => o.p === p); if (f && a) { a.path = []; a.goal = null; a.wait = 2.2; a.look = Acts.cheer; f.feel("joy", 2.4); const q = f.root.position, d = doll(h, (h.info || {}).k || 0, [q.x + .75 > 4.3 ? q.x - .75 : q.x + .75, q.y, q.z + .1], .55); S.puff([d.root.position.x, q.y + .5, q.z + .2], { n: 14, v: 1.6, size: .4 }); S.confetti([q.x, q.y + 1.6, q.z + .4], 40); const my = run; S.wait(2.6).then(() => { if (my !== run) return; const i = dolls.indexOf(d); d.rate = .07; d.act = i % 2 ? Acts.wave : Acts.clap; d.base("happy"); d.root.rotation.set(0, 0, 0); S.puff(d.root.position.toArray(), { n: 8 }); d.root.position.set((dolls.length - 1 - (H.length - 1) / 2) * 1.1, 0, 1.7); sfx.pop(1); }); }
  }
  // the ones nobody found
  async function show(my) {
    const L = H.filter(h => !h.by && K.team.includes(h)); K.board(null); S.offset(0, 0); dolls.forEach(d => d.remove()); dolls = []; K.team.forEach(q => { if (!L.includes(q)) X.note(L.length ? "شوفوا وين كانت!" : "لقيتوا الكل!", L.length ? "أصحابها يورّونكم" : "شوفوا الشاشة", "", [q]); }); if (!L.length) { K.big("لقيتوا الكل!", "ما بقى ولا شخصية", "#ffe45c", 2200); sfx.cheer(1); await S.wait(2.6); return; }
    L.forEach(h => { h.keep = T + 1; X.points(h, 5, null); K.tell(h, { t: "q", k: "show", pts: 5 }); }); const t = X.title(L.length === 1 ? "محد لقى شخصية " + L[0].name + "!" : "محد لقاهم!", L.map(h => h.name).join(" و") + ": ورّوهم وين خبيتوها", "itm"); sfx.win ? sfx.win() : sfx.tada(); ag = []; L.forEach((h, i) => { const x = (i - (L.length - 1) / 2) * 1.6; doll(h, (h.info || {}).k || 0, [x, .1, 1.9], .95); S.puff([x, .8, 2.2], { n: 16, v: 2, size: .5 }); }); S.confetti([0, 4, 2], 80); S.glide([0, 2.6, 10.5], [0, 1.6, 0], 40, 1.4); await X.time(14, () => my !== run, { line: "ورّوهم المكان", silent: true }); if (my !== run) return; t.off(); K.clock(null);
  }
  function over() { K.team.forEach(p => { p.note = p.found ? "شخصيات مكشوفة: " + p.found : ""; }); X.over({ awards: [X.award("🔎", "أقوى تدوير", X.most("found"), ""), X.award("🧩", "أحسن تخبية", X.most("keep"), ""), X.award("⚡", "أسرع كشف", X.most("fast"), "")].filter(Boolean) }); }

  function message(p, m) {
    if (m.t !== "act") return; if (m.k === "cam") { p.cam = m.ok ? 1 : -1; return; } if (m.k === "got") return catchIt(p, m.w | 0); if (m.k === "quit") { if (!live) return; p.quit = !!m.on; const n = K.team.filter(q => q.quit).length, all = K.team.filter(q => !K.away(q)).length; if (p.quit) K.toast(arNum(n, "شخص واحد", "شخصين", "أشخاص", "شخص") + " من " + all + " يبغون ينهون البحث", 2400); return; }
    if (m.k === "need") { if (m.w === -1) { if (!mail.busy(p)) { if (p.pics) sendPics(p); else if (!jobs.includes(p)) jobs.push(p); } } else { const h = [...K.players.values()].find(q => q.slot === m.w); if (h && h.spot && h !== p && !mail.busy(p)) mail.to(p, "spot", h.spot, { w: h.slot }); } return; }
    if (m.k === "lost" && now === p) { p.lost = true; return; } if (m.k === "spot") { const r = got(p, m, "spot"); if (!r || now !== p || !r.x || r.x.n !== p.turn) return; let o = null; try { o = JSON.parse(r.d); } catch (_) { return; } if (!Array.isArray(o.L) || !o.L.length) { p.lost = true; return; } const hex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : "#888888", k = Math.max(0, Math.min(POSES.length - 1, o.k | 0)), im = (p.pics || [])[k] || snap(p, k); p.info = { k, up: typeof o.up === "number" ? o.up : null, pal: Array.isArray(o.pal) ? o.pal.slice(0, 3).map(hex) : null }; p.spot = JSON.stringify({ im: im.d, u: im.u, tint: Math.max(0, Math.min(2, o.tint | 0)), col: hex(o.col), L: o.L.slice(0, 6).filter(q => q && typeof q.d === "string").map(q => ({ d: q.d, x: +q.x || 0, y: +q.y || 0, h: +q.h || 50, a: +q.a || 0 })) }); }
  }
  const sendPics = p => p.pics.forEach((r, k) => r && mail.to(p, "pose", r.d, { k, u: r.u })); let nap = 0, lit = "";
  X.go(dt => {
    set.go(dt); mail.step(); for (const a of ag) set.step(a, dt); if (now && now.fig && ag.length) { const q = now.fig.root.position; torch.position.set(q.x, q.y + .6, -.42); const r = set.under(now.fig); if (r !== lit) set.dark(lit = r, .6); }
    // the pictures of the figures, one every few frames
    nap -= dt; if (jobs.length && nap <= 0) { nap = .08; const p = jobs[0]; if (!K.players.has(p.id) || p.bot) jobs.shift(); else { if (!p.pics || p.picLook !== p.look) { p.pics = []; p.picLook = p.look; } const k = p.pics.length; if (k >= POSES.length) jobs.shift(); else { const r = p.pics[k] = snap(p, k); mail.to(p, "pose", r.d, { k, u: r.u }); } } }
  }, { catchIt, set, tip, get H() { return H; }, get turn() { return now; }, get live() { return live; }, mail, get jobs() { return jobs; }, get T() { return T; } }); void Ease; void TAU; void G; void THREE;
}
