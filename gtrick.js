// عيونكم تكذب: a museum full of tricks. Is this line longer, or do the eyes lie? A quick answer, then the ruler comes and shows it.
import { game, TAU } from "./pickkit.js?v=1798818600";
import { ILL, W, H, setLevel } from "./illusions.js?v=1798818600";
export default async function () {
  let K = null; const X = await game({ air: ["room", 0.9],
    game: "trick", title: "عيونكم تكذب", people: "1–8 لاعبين", min: 1, max: 8, bots: true,
    steps: [["secret", "شوفوا الصورة", "فيها خدعة.. ولا صدق؟"], ["tap", "جاوبوا بسرعة", "الأسرع ياخذ أكثر"], ["vote", "والمسطرة تحكم", "تشوفون الحقيقة قدامكم"]],
    opts: [{ k: "n", label: "الصور", items: [[8, "8"], [12, "12"], [16, "16"]] }, { k: "lv", label: "المستوى", items: [["easy", "سهل"], ["mid", "وسط"], ["hard", "صعب"]] }], defaults: { n: 12, lv: "mid" },
    make(p) { p.right = 0; }, menu, play, clean, podium: [0, 0, .4], spot: (p, i, n) => ({ size: K && K.phase !== "setup" ? .74 : 1, at: K && K.phase !== "setup" ? [(i - (n - 1) / 2) * Math.min(1.1, 5.7 / n), .36, -2.62] : [(i - (n - 1) / 2) * Math.min(1.25, 6.1 / n), 0, -2.75 + (n > 5 ? i % 2 : 0) * .35] }),
  }), { S, G, THREE, Ease, Acts } = X, put = await X.things(); let cur = null, dirty = true, last = 0; K = X.K;

  // ---------------------------------------------------------------- the museum
  S.weather({ top: 0x2a1030, mid: 0x4a1d46, low: 0x6b2c58, sunC: 0xfff0d0, size: 0, dir: [.2, .7, .6], lightDir: [-.3, .8, 1], light: 0xfff0dc, power: 2.2, amb: 0xf4dcff, ground: 0x7a4a5a, ambP: 1.5, fog: [0x4a1d46, 30, 80], stars: 0 });
  X.room({ w: 24, d: 17, h: 8, z: -4.75, kind: "tile", floor: [0xf0dcc0, 0xb5576a], wall: [0x5b2450, 0x8a3a6c], trim: 0xf0c76a, stripes: [0x67295a, 0x964477], side: true });
  const gold = [0xb97716, 0xffd76a], PY = 3.42, PH = 3.7, PW = PH * W / H, art = X.sign({ w: PW, h: PH, px: W, at: [0, PY, -4.5], frame: false });
  { const L = []; for (const s of [-1, 1]) { L.push([G.box(PW + .74, .34, .3, .1), gold, [0, s * (PH / 2 + .19), 0]], [G.box(.34, PH + .74, .3, .1), gold, [s * (PW / 2 + .19), 0, 0]], [G.box(PW + .1, .07, .36, .02), 0x8a5210, [0, s * (PH / 2 + .03), .02]], [G.box(.07, PH + .1, .36, .02), 0x8a5210, [s * (PW / 2 + .03), 0, .02]]); for (const t of [-1, 1]) L.push([G.ball(.25, 16), gold, [s * (PW / 2 + .19), t * (PH / 2 + .19), .1], 0, [1, 1, .7]]); } S.solid(L, { at: [0, PY, -4.55] }); }
  S.solid([[G.cyl(.05, .05, .5, 8), gold, [0, 5.62, -4.4], [.7, 0, 0]], [G.pill(.13, 2.2, 12), gold, [0, 5.78, -4.15], [0, 0, Math.PI / 2]]]);
  // the other pictures on the walls: quiet ones
  const small = (k, x, y, w) => { const m = X.sign({ w, h: w * H / W, px: 480, at: [x, y, -4.55], frame: gold }), s = ILL[k].mk(); m.draw((c, a) => { c.scale(a / W, a / W); ILL[k].draw(c, s, 0, 0); }); }; small("snail", -7.2, 4.2, 2.7); small("wheels", -7.2, 2, 2.3); small("rings", 7.2, 4.2, 2.7); small("wall", 7.2, 2, 2.3); small("hatch", -10.3, 3.4, 2.4); small("waves", 10.3, 3.4, 2.4);
  // ropes on golden posts, vases on their stands, a carpet
  { const P = [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4], L = []; P.forEach(x => L.push([G.cyl(.2, .24, .08, 18), gold, [x, .04, -3.55]], [G.cyl(.04, .05, .8, 10), gold, [x, .44, -3.55]], [G.ball(.085, 12), gold, [x, .9, -3.55]])); S.solid(L); for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = []; for (let j = 0; j <= 10; j++) { const u = j / 10; q.push([a + 1.8 * u, .8 - Math.sin(u * Math.PI) * .24, -3.55]); } S.solid([[G.tube(q, .045, 20, 8), 0xe5323f, [0, 0, 0]]]); } }
  for (const [x, k, c] of [[-5.9, "vase", 0x2f8cf0], [5.9, "vase", 0xff8a3a], [-9, "plant", 0], [9, "plant", 0]]) { S.solid([[G.box(.9, .16, .9, .04), 0xfff4e4, [0, .08, 0]], [G.box(.7, .8, .7, .04), [0xd9c4b0, 0xfff4e4], [0, .5, 0]], [G.box(.9, .12, .9, .04), 0xfff4e4, [0, .94, 0]]], { at: [x, 0, -4] }); put(k, c ? { c } : {}, { at: [x, 1, -4], size: .95 }); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.4), S.toon(0xffffff, { map: S.tex(1024, 268, (c, a, b) => { c.fillStyle = "#a3203c"; c.fillRect(0, 0, a, b); c.strokeStyle = "#ffd76a"; c.lineWidth = 10; c.strokeRect(16, 16, a - 32, b - 32); c.lineWidth = 3; c.strokeRect(32, 32, a - 64, b - 64); c.fillStyle = "#c53a56"; for (let i = 0; i < 14; i++) { c.save(); c.translate(80 + i * 66, b / 2); c.rotate(Math.PI / 4); c.fillRect(-22, -22, 44, 44); c.restore(); } }), rim: 0 })); m.rotation.x = -Math.PI / 2; m.position.set(0, .012, -1.9); m.receiveShadow = true; S.scene.add(m); }
  { put("ladder", {}, { at: [-8.2, 0, -1.6], size: 1.4, turn: [0, .9, 0] }); }
  const cover = X.cloth(PW + .5, PH + .4, 0x23407c, 0x4a78d0, 0xffd76a, 6.5); cover.position.set(0, PY, -4.1); let veil = 1; const drop = k => { veil = k; cover.visible = k > .01; cover.position.y = lerp(-1.9, PY, k); cover.scale.y = lerp(.5, 1, k); cover.rotation.x = (1 - k) * .5; };
  const paint = () => { const s = cur; if (!s) return; art.draw(c => s.I.draw(c, s.s, s.p, S.t - s.t0)); };

  function clean() { cur = null; drop(1); S.roll(0); }
  function menu() { const L = ["snail", "tables", "towers", "wheels", "shade", "rails", "stripes"]; let i = Math.floor(rnd(0, 7)); const next = async () => { while (K.phase === "setup") { const k = L[i++ % L.length]; cur = { I: ILL[k], s: ILL[k].mk(), p: 0, t0: S.t }; dirty = true; drop(1); await S.wait(.2); await S.tween(.6, e => drop(1 - e), Ease.in); await S.wait(3); await S.tween(2.4, e => { cur.p = e; dirty = true; }, Ease.lin); await S.wait(2.2); await S.tween(.4, drop, Ease.out); } }; next(); S.cut([-1.8, 2.7, 4.6], [-.3, 2.45, -4.4], 40); S.offset(.2, .02, true); S.handheld(1); S.lit(0, 1.5, -3, 9); }

  async function play(team) {
    team.forEach(p => { p.right = p.fast = p.wrong = 0; }); setLevel({ easy: 1.35, mid: 1, hard: .72 }[K.opts.lv]); S.offset(.16, 0, true); S.handheld(0); view(true); drop(1); K.ribbon("عيونكم تكذب", "بعض الصور خدعة.. وبعضها صدق!", 1900); await S.wait(2.2);
    K.count(async () => { const N = K.opts.n, L = X.fresh("trick", Object.keys(ILL), N, { peek: true }); while (L.length < N) L.push(pick(Object.keys(ILL))); for (let r = 0; r < N; r++) { await round(L[r], r, N); if (!K.team.length) return K.toMenu(); } over(); }, "يلا!");
  }
  const view = now => S[now ? "cut" : "glide"]([0, 2.97, 4.4], [0, 2.97, -4.4], 40, 2);
  X.deck("trick", Object.keys(ILL));
  async function round(k, r, N) {
    X.saw("trick", k);
    const I = ILL[k], s = I.mk(); cur = { I, s, p: 0, t0: S.t, k }; dirty = true; paint(); K.board(null); K.clock("", "الصورة " + (r + 1) + " من " + N); X.note("شوفوا الصورة!", "خدعة ولا صدق؟"); view(); for (const p of K.team) if (p.fig) { p.fig.act = Acts.think; p.fig.base("neutral"); }
    await S.wait(.35); sfx.whoosh(1); sfx.cloth(); await S.tween(.55, e => drop(1 - e), Ease.in); cur.t0 = S.t; await S.wait(I.quick ? .1 : .5);
    const secs = I.quick || { easy: 15, mid: 12, hard: 9 }[K.opts.lv], t = X.title(I.q, "", "side"), C = X.cards(s.o, { cls: "side under", cols: 1 }); sfx.pop(.9);
    const A = await X.ask({ ti: I.q, o: s.o, secs, right: s.r, skill: k === "words" ? .85 : .52, live: p => { X.mark(p, "✔"); if (p.fig) p.fig.act = Acts.idle; } }); K.clock(null); C.show(A); X.note("تشوفون الحين..", "المسطرة تحكم"); await S.wait(1.1);
    // the proof
    sfx.roll(2); S.soon(.25, () => sfx.slide(.6)); S.glide([0, 3.1, 3.5], [0, 3.1, -4.4], 40, 1); await S.tween(2.5, e => { cur.p = e; dirty = true; }, Ease.lin); cur.p = 1; dirty = true; C.right(s.r); t.set(s.v); sfx.ding(); const ok = [...A].filter(([, a]) => a.ok).sort((a, b) => a[1].t - b[1].t); ok.forEach(([, a], i) => { a.pts = 3 + Math.max(0, 2 - i); }); if (ok.length) { S.confetti([0, 4.6, -3.4], 50); sfx.good(); } else sfx.aww();
    for (const p of K.team) { const a = A.get(p); X.mark(p); if (p.fig) { p.fig.act = a && a.ok ? Acts.cheer : Acts.sad; p.fig.feel(a && a.ok ? "joy" : a ? "dizzy" : "sad", 3); } if (a && a.ok) { p.right++; if (p === ok[0][0]) p.fast++; X.points(p, a.pts); } else p.wrong++; }
    X.told(A, (p, a) => ({ ti: a && a.ok ? ok[0][0] === p ? "الأسرع!" : "ما انخدعتوا!" : a ? "خدعتكم عيونكم!" : "راح الوقت!", an: s.o[s.r] })); say(ok.length ? "good" : "bad", { chance: .4 }); await S.wait(2.4); C.off(); score(); await S.wait(2.3); t.off(); sfx.cloth(); for (const p of K.team) if (p.fig) p.fig.act = Acts.idle; await S.tween(.35, drop, Ease.out);
  }
  const score = () => X.board(p => ({ text: p.right ? p.right + " صح" : "" }), "side");
  function over() { const b = X.most("right"), f = X.most("fast"), w = X.most("wrong", 3); S.handheld(1); X.over({ awards: [X.award("📏", "ما تنطلي عليه خدعة", b, b && b.right + " من " + K.opts.n), X.award("⚡", "أسرع جواب", f), X.award("🌀", "أكثر واحد انخدع", w, w && w.wrong + " مرات")] }); }
  X.go(() => { if (!cur) return; const live = cur.I.live && veil < 1 && S.t - last > .03; if (dirty || live) { last = S.t; dirty = false; paint(); } }, { round, ILL, get cur() { return cur; }, TAU });
}
