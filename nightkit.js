// ليلة البطولة: the site plays several games one after another and adds up the points.
// Two sides use this file: the tournament's own page (gnight.js) and every game that is opened in the middle of a tournament (?night=1, see the end of makeShow in stagekit.js).
// What happened so far stands in localStorage "night", so it lives on from page to page:
// { on, id, n: how many games, who: "site" or "last" (who picks the next one), games: [keys], at: which one is next, done: [{ g, pts: { player: points }, coop }], P: { player: { id, name, look, color, pts, wins } }, t }
const KEY = "night", HOURS = 5;
export const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return s && s.on && s.P && Array.isArray(s.games) && Date.now() - s.t < HOURS * 36e5 ? s : null; } catch (_) { return null; } };
export const save = s => { s.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { void _; } return s; };
export const drop = () => { try { localStorage.removeItem(KEY); } catch (_) { void _; } };

// the games of a night: key, kind, fewest and most people, the short way to play it (the other settings stay as the people of this house like them), and what it is about
const L = (g, kind, min, max, o, line) => ({ g, kind, min, max, o, line, coop: kind === "team" });
export const LIST = [
  L("balloon", "move", 1, 4, { n: 3 }, "انفخوا على المايك، بس لا تفجّرونه!"),
  L("bowl", "move", 1, 4, { rounds: 3 }, "مرجحوا يدكم ودحرجوا الكورة على القوارير"),
  L("fish", "move", 1, 4, { time: 90 }, "ارموا الصنارة، وأول ما تعض السمكة اسحبوا!"),
  L("pearl", "move", 1, 4, { trip: "one" }, "اسبحوا ولمّوا اللؤلؤ قبل ما يخلص النفَس"),
  L("tray", "move", 1, 4, { time: 90 }, "الجوال صينية شاهي: امشوا ولا تكبّون شي"),
  L("tower", "move", 1, 4, { mode: "vs", time: 60 }, "نزّلوا الغرف فوق بعض وثبّتوا البرج"),
  L("box", "move", 2, 8, { mode: "duel", rounds: 1 }, "الجوال قفاز: الكموا وميلوا وصدّوا"),
  L("ice", "move", 2, 8, { n: "3" }, "ميّلوا الجوال وتزحلقوا، وطيّحوا الباقين!"),
  L("quick", "fast", 2, 8, { rounds: 5 }, "ثبّتوا الجوال، وأول ما تطلع الإشارة ارفعوه!"),
  L("bomb", "fast", 2, 8, { n: "5" }, "قولوا كلمة وارموها قبل ما تنفجر عندكم!"),
  L("snap", "fast", 2, 6, { n: "5" }, "الروبوت يطلب أشياء من البيت، صوّروها أول"),
  L("buzz", "know", 2, 8, { n: 3 }, "أسئلة سريعة، والأسرع على الجرس يجاوب"),
  L("first", "know", 2, 8, { n: "6" }, "قطار الزمن: مين فيهم جا قبل الثاني؟"),
  L("place", "know", 2, 8, { n: "5" }, "صورة من مكان، حطّوا الدبوس على الخريطة"),
  L("size", "know", 2, 8, { n: "6" }, "كبّروا الشي بإصبعكم لين يصير بحجمه الحقيقي"),
  L("fake", "know", 2, 8, { n: "10" }, "خبر أو صورة: ميّلوا الجوال، حقيقي ولا مفبرك؟"),
  L("noise", "know", 2, 8, { n: "6" }, "اسمعوا الصوت من الشاشة وخمّنوا وش هو"),
  L("diff", "eye", 2, 8, { mode: "solo", n: "5" }, "وجّهوا الجوال ودوّروا الفرق بين الصورتين"),
  L("odd", "eye", 2, 8, { n: "5" }, "صورة لشي غريب أو قديم، وش فايدته؟"),
  L("next", "eye", 2, 8, { n: "6" }, "يوقف المشهد فجأة.. توقّعوا وش بيصير!"),
  L("recall", "eye", 2, 8, { n: "2" }, "ركّزوا بالمشهد، وبعدها تجيكم أسئلة عنه"),
  L("letter", "talk", 2, 8, { n: "2", t: "60" }, "يطلع حرف، واكتبوا كلمات تبدأ فيه"),
  L("sketch", "talk", 3, 8, { n: 1, t: 45 }, "ارسموا بالجوال، والباقين يخمّنون"),
  L("bid", "talk", 3, 6, { n: "6" }, "زايدوا على الكنوز وانتبهوا من المقلّد!"),
  L("hush", "talk", 4, 8, { n: 1, t: 45 }, "وصّفوا الكلمة بدون الكلمات الممنوعة"),
  L("spy", "talk", 4, 8, { n: 3, t: 2 }, "كلكم تعرفون السر إلا واحد. اكشفوه!"),
  L("giant", "team", 2, 6, { n: "3" }, "كل واحد يحرّك يد أو رجل، والمهمة سوا"),
  L("row", "team", 2, 8, { mode: "coop", len: "short" }, "كل جوال مجداف: جدّفوا بنفس اللحظة"),
  L("bridge", "team", 2, 8, { n: 4 }, "الأمر عندكم والزر عند غيركم، صارخوا!"),
  L("robo", "team", 2, 4, { n: 3 }, "كل جوال جزء من الروبوت: عيون وأذن وجسم"),
  L("witness", "team", 3, 8, { n: 3 }, "كل جوال شاف جزء من اللص، ارسموه وامسكوه!"),
];
export const game = g => LIST.find(x => x.g === g) || null;
export const deck = K => K.deck("night.game", LIST, x => x.g);

// The games of a night for so many people. Those that were not played for the longest time come first; as many different kinds as possible, never two of a kind after each other;
// one at most that everybody plays together, and never as the last one (the last one counts double).
export function plan(D, people, n, was = [], not = []) {
  const all = D.take(LIST.length, x => x.min <= people && people <= x.max), out = was.slice(), kind = i => { const x = game(out[i]); return x && x.kind; };
  while (out.length < n) {
    const i = out.length, ok = (x, soft) => !out.includes(x.g) && !not.includes(x.g) && !(x.coop && (i === n - 1 || out.some(g => (game(g) || {}).coop))) && (soft > 1 || x.kind !== kind(i - 1)) && (soft > 0 || !out.some((_, j) => kind(j) === x.kind));
    const x = [0, 1, 2].reduce((a, soft) => a || all.find(q => ok(q, soft)), null); if (!x) break; out.push(x.g);
  }
  return out;
}
// one game in the place of another: the rest of the night stays as it is
export function other(D, people, s, i = s.at, not = []) {
  const near = [s.games[i - 1], s.games[i + 1]].map(g => (game(g) || {}).kind), all = D.take(LIST.length, x => x.min <= people && people <= x.max && !s.games.includes(x.g) && !not.includes(x.g) && !(x.coop && (i >= s.n - 1 || s.games.some((g, j) => j !== i && (game(g) || {}).coop))));
  return (all.find(x => !near.includes(x.kind)) || all[0] || {}).g || null;
}

// points of one game. Everybody for themselves: by their place among the people (computer players do not count); two teams; or all together
const STEP = [10, 7, 5, 4, 3, 2, 1, 1];
export function points(r, team, dbl) {
  const out = new Map(), k = dbl ? 2 : 1, man = p => p && p.id && !p.bot;
  if (r.coop) { for (const p of team) if (man(p)) out.set(p.id, (r.won ? 5 : 2) * k); return out; }
  if (r.rows.some(q => q.who)) { const tie = r.rows.length > 1 && r.rows.every(q => q.place === r.rows[0].place); for (const q of r.rows) for (const p of q.who || [q.p]) if (man(p)) out.set(p.id, (tie ? 5 : q.place === 1 ? 8 : 3) * k); return out; }
  const M = r.rows.filter(q => man(q.p)); for (const q of M) { const i = M.filter(o => o.place < q.place).length; out.set(q.p.id, (STEP[i] || 1) * k); } return out;
}
export const total = s => 10 * (s.n - 1) + 20;      // the most that anybody can get in a night
// best first. The same points: who won more games stands before, then who was better in the last game
export const table = s => { const l = s.done[s.done.length - 1], q = p => l && l.pts[p.id] || 0, L = Object.values(s.P).sort((a, b) => b.pts - a.pts || b.wins - a.wins || q(b) - q(a) || (a.name < b.name ? -1 : 1)); L.forEach((p, i) => { const o = L[i - 1]; p.place = o && o.pts === p.pts && o.wins === p.wins && q(o) === q(p) ? o.place : i + 1; }); return L; };
export const hues = s => Object.fromEntries(Object.values(s.P).map(p => [p.id, p.color]));
export const keep = (s, p) => { const o = s.P[p.id] || (s.P[p.id] = { id: p.id, pts: 0, wins: 0 }); o.name = p.name; o.look = p.look; o.color = p.color; return o; };

export const cup = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 7H3c0 8 3 11 9 11M30 7h7c0 8-3 11-9 11" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M9 4h22c0 13-3 19-11 20C12 23 9 17 9 4z" fill="currentColor"/><path d="M20 23v7M12 35c0-4 3-6 8-6s8 2 8 6z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';
const plus = v => "\u2066+" + v + "\u2069";

// ---------------------------------------------------------------- a game in the middle of a night
export function hook(K, cfg) {
  const s = load(); if (!s) return; const back = q => location.replace(pageUrl("night", q)); if (s.games[s.at] !== cfg.game) { back("go=1"); return; }
  addEventListener("pageshow", e => { if (e.persisted) location.reload(); }); K.hues = () => hues(s);
  const me = game(cfg.game) || { o: {} }, last = s.at === s.n - 1, D = deck(K), send = K.send, start = K.start, menu = K.toMenu, finish = K.finish, name = "اللعبة " + (s.at + 1) + " من " + s.n; let got = null, gone = false;
  // the short way to play, without writing it down as this house's settings; nothing to set on the phones
  for (const k in me.o) { K.opts[k] = me.o[k]; if (cfg.optChanged) cfg.optChanged(k); } cfg.opts = []; cfg.bots = false; if (cfg.teamsOn && cfg.changed) for (const p of K.players.values()) cfg.changed(p); K.optsDom();
  document.head.insertAdjacentHTML("beforeend", `<style>
    #lobby .ppl.nt{display:flex;align-items:center;gap:calc(var(--u)*.7);background:#ffd23e;color:#33186b;border-color:#33186b;font-size:calc(var(--u)*1.7);padding:calc(var(--u)*.4) calc(var(--u)*1.5) calc(var(--u)*.4) calc(var(--u)*1)}#lobby .ppl.nt svg{width:calc(var(--u)*2.4);height:calc(var(--u)*2.4)}
    #opts:empty{display:none}.ntd{align-self:flex-start;background:#ff4f8b;color:#fff;border:calc(var(--u)*.28) solid var(--ink);border-radius:99px;font:800 calc(var(--u)*1.6)/1.5 var(--text);padding:calc(var(--u)*.2) calc(var(--u)*1.6);margin-bottom:calc(var(--u)*-.4)}
    .chip em.nt{flex:none;font:400 calc(var(--u)*1.9)/1 var(--display);font-style:normal;background:#ffd23e;color:#33186b;border-radius:99px;padding:calc(var(--u)*.35) calc(var(--u)*.9) calc(var(--u)*.2)}
    .rk .nt{flex:none;order:9;font:400 calc(var(--u)*2.3)/1 var(--display);background:#ffd23e;color:#33186b;border:calc(var(--u)*.22) solid #33186b;border-radius:99px;padding:calc(var(--u)*.45) calc(var(--u)*.9) calc(var(--u)*.25);transform:rotate(-4deg);animation:ntp .5s 1.4s cubic-bezier(.2,1.9,.4,1) backwards}@keyframes ntp{0%{transform:scale(0) rotate(40deg)}}.many .rk .nt{font-size:calc(var(--u)*1.7);padding:calc(var(--u)*.35) calc(var(--u)*.7) calc(var(--u)*.15)}</style>`);
  const tag = $("lobby").querySelector(".ppl"), acts = $("bGo").parentNode; tag.classList.add("nt"); tag.innerHTML = cup + "<span>ليلة البطولة · " + name + "</span>"; if ($("bBot")) $("bBot").remove(); if (last) $("lobby").querySelector(".main").insertAdjacentHTML("afterbegin", '<div class="ntd">اللعبة الأخيرة: النقاط دبل!</div>');
  const sw = document.createElement("button"); sw.className = "alt"; sw.id = "bSwap"; sw.textContent = "بدّلوا اللعبة"; acts.insertBefore(sw, $("note")); $("bAgain").textContent = last ? "يلا للتتويج!" : "كمّلوا البطولة"; $("bMenu2").style.display = "none"; $("over").querySelector(".hint").textContent = "أو اضغطوا كلكم «" + (last ? "للتتويج!" : "كمّلوا!") + "» في جوالاتكم";
  K.chip = p => { const o = s.P[p.id]; return '<em class="nt">' + (o ? o.pts : 0) + "</em>"; };

  const go = (g, q) => { if (gone) return true; gone = true; sfx.whoosh(1); send({ t: "open", game: g }); setTimeout(() => { location.href = pageUrl(g, q); }, 150); return true; };
  sw.onclick = () => { const g = other(D, Math.max(1, K.humans().length), s); if (!g) { K.note("ما بقى لعبة ثانية تناسب عددكم"); sfx.no(); return; } s.games[s.at] = g; save(s); go(g, "night=1"); };
  K.start = () => K.phase === "over" ? go("night", "go=1") : start(); K.toMenu = () => { if (K.phase === "over") go("night", "go=1"); else menu(); };
  $("bGo").onclick = $("bAgain").onclick = $("bRestart").onclick = () => K.start(); $("bMenu").onclick = $("bMenu2").onclick = () => K.toMenu();
  K.send = o => { if (o.t === "roster") { o.tag = "ليلة البطولة · " + name; if (K.phase === "over") o.go = last ? "للتتويج!" : "كمّلوا!"; } else if (o.t === "result" && got && got.has(o.to)) o.add = plus(got.get(o.to)) + " بالبطولة"; return send(o); };
  K.finish = r => {
    r.rows.forEach((q, i) => { const o = r.rows[i - 1]; if (!q.place) q.place = o && typeof q.score === "number" && q.score === o.score ? o.place : i + 1; });
    if (!got) { got = points(r, K.team, last); for (const p of K.humans()) keep(s, p); for (const [id, v] of got) { const o = s.P[id]; if (!o) continue; o.pts += v; if (!r.coop && v === (r.rows.some(q => q.who) ? 8 : 10) * (last ? 2 : 1)) o.wins++; } s.done.push({ g: cfg.game, pts: Object.fromEntries(got), coop: r.coop ? 1 : 0 }); s.at++; save(s); }
    finish(r); for (const el of $("oRows").children) { const v = Math.max(0, ...el.dataset.p.split(" ").map(i => got.get(i) || 0)); if (v) el.insertAdjacentHTML("beforeend", '<div class="nt">' + plus(v) + "</div>"); }
  };
  K.refresh();
}
