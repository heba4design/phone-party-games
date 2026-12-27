// The first eight games of the site (kit.js, runner.html, tennisplay.js) made every sound out of beeps. Here their moments get the sounds of the big library (sound.js),
// and every game gets the sound of its place while people play: also the games of the stage that have none of their own.
// Only on the TV. The games' own files stay as they are: this file puts its functions around theirs. soundgate.js loads it.
(() => {
  if (window.SoundMix || typeof Snd === "undefined" || !Snd.play) return;
  const L = Snd.play, file = (location.pathname.split("/").pop() || "").replace(".html", ""), page = { screen: "archery", index: "archery" }[file] || file, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const also = f => old => (...a) => { old(...a); f(...a); }, only = f => () => f;                                  // next to the old sound · instead of it
  const rare = (name, secs, f) => () => { if (Snd.since(name) > secs) f(); }, later = (ms, f) => setTimeout(f, ms);  // not at every small thing
  const tick = only(() => L.count(.9)), go = only(() => L.go()), won = only(() => { L.tada(); later(420, () => L.cheer(.9)); }), joy = only(() => { L.great(); rare("clap", 4, () => L.clap(.8))(); });
  const MIX = {
    archery: { pull: only(() => L.stretch(.45)), loose: also(() => L.whip(.5)), thud: only(d => { L.thud(cl(.95 - (d || 0) * .006, .35, 1)); L.knock(.4); }), bull: also(rare("clap", 5, () => L.clap(.7))), gold: also(() => L.magic(.5)), miss: only(() => L.whish(.6)),
      pop: also(() => L.pop(1.3)), smash: only(() => L.glass(.8)), boom: only(() => L.boom()), bomb: only(() => L.boom()), wood: only(() => L.wood(.9)), hurt: only(() => { L.thud(1); L.aww(.6); }), gate: only(() => L.gate()), gift: also(() => L.coin(.7)), hot: only(() => L.fire(.9)), wave: also(() => L.drum(.8)), tick, go, end: won },
    directions: { bad: only(() => L.no(.8)), fever: also(() => L.fire(.8)), hex: only(() => L.zap(.7)), hit: only(() => L.punch(.7)), out: only(() => L.aww(.8)), chain: also(rare("clap", 4, () => L.clap(.6))), tick, go, end: won },
    runner: { jump: also(() => L.whoosh(.35)), flip: also(() => L.whip(.6)), slide: only(() => L.slide(.6)), turbo: also(() => L.whoosh(1.1)), smash: only(() => { L.wood(1); L.crack(.6); }), crash: only(() => L.crash(.9)), out: also(() => L.aww(.6)), power: also(() => L.magic(.5)), close: only(() => L.whish(.8)), tick, go, end: won },
    slice: { cut: also(() => L.swish(.9)), laser: also(() => L.zap(.4)), nom: only(() => { for (let i = 0; i < 3; i++) later(i * 170, () => L.chomp(.8)); }), hit: only(() => { L.punch(.9); L.zap(.5); }), split: only(() => L.unpop()), gift: also(() => L.coin(.6)), freeze: only(() => L.ice(.9)), fall: also(() => later(330, () => L.plop(.6))), tick, go, win: only(() => { L.tada(); L.clap(.9); }), lose: also(() => L.aww(.7)) },
    cars: { bump: only(s => s > .7 ? L.crash(.7) : L.bump(cl(.45 + (s || 0) * .5, .4, 1))), land: only(() => L.thud(.8)), nitro: only(() => { L.whoosh(1.1); L.fire(.5); }), rocket: also(() => L.whoosh(.9)), boom: only(() => L.boom(.9)), oil: only(() => L.splat(.7)), bolt: only(() => { L.zap(); L.boom(.7); }), jump: only(() => L.boing(.6)), shield: also(() => L.magic(.5)),
      lap: also(() => L.bell(.6)), out: only(() => { L.down(.8); L.aww(.6); }), cheer: only(v => L.cheer(cl(.45 + (v || 1) * .3, .4, 1))), tick, go, win: only(() => { L.tada(); L.clap(.8); }) },
    munch: { food: only(() => L.chomp(.8)), cage: only(() => { L.gate(.7); L.clank(.6); }), free: also(() => L.unpop(.8)), hunt: only(() => L.chomp()), slip: only(() => L.slide(.8)), dash: only(() => L.whoosh(.6)), zoom: only(() => L.whoosh(1)), magnet: only(() => L.zap(.5)), jump: only(() => L.boing(.6)), boing: only(() => L.boing(.9)), slam: only(() => L.thud(1.1)), freeze: only(() => L.ice(.9)),
      fire: only(() => L.fire(.8)), door: also(() => L.creak(.8)), port: only(() => L.magic(.7)), key: also(() => L.coin(.8)), lock: only(() => L.lock()), shot: only(() => L.boom(.6)), boom: only(() => L.boom(.9)), tick, go, win: joy },
    cook: { take: also(() => L.pop(.5)), sizzle: only(() => L.sizzle(.8)), ding: only(() => L.ding(.9)), whiff: only(() => L.whish(.6)), serve: only(() => { L.plate(.7); L.bell(.6); }), cash: only(() => L.coin()), bonk: only(() => { L.clank(.8); L.punch(.5); }), slip: only(() => L.slide(.8)), hit: only(() => L.punch(.8)), fire: only(() => L.fire(.9)), burnt: only(() => { L.steam(.8); L.aww(.6); }), box: also(() => L.magic(.4)), tick, go, win: won },
  };
  // tennisplay.js keeps its sounds in single functions
  const TENNIS = { sHit: also(p => L.tock(cl(.5 + (p || .5) * .5, .5, 1))), sWhiff: only(() => L.whish(.7)), sCheer: only((k = 1) => { L.clap(.75 * k); if (k > 1.2) L.cheer(.9); }), sAww: only(() => L.aww(.9)), sFire: only(() => L.fire(.9)) };

  // the sound of the place: names of loops and how strong each is. A function is asked again and again (places that change)
  let spot = 0; const here = (...l) => () => l[spot] || l[0], world = () => { try { return (0, eval)("WD").id; } catch (_) { return ""; } };
  const AIR = {
    archery: here({ wind: .7 }, { wind: .6 }, { night: 1 }, { wind: 1 }), directions: here({ wind: .6 }, { crowd: .5 }, { waves: .7 }, { hum: .4 }), runner: { wind: .9 }, tennis: { crowd: .55 }, slice: { boil: .6 }, cars: { crowd: .3 },
    munch: () => ({ ice: { wind: .8 }, garden: { night: .9 }, market: { talk: .8 }, volcano: { fire: .9 }, space: { hum: .4 } })[world()] || { wind: .4 }, cook: () => world() === "beach" ? { waves: .5, talk: .5 } : { talk: .8, fry: .25 },
    bowl: { night: .9 }, tray: { talk: .6, night: .6 }, sketch: { talk: .4 }, hush: { talk: .3 }, spy: { night: .85 }, buzz: { room: .5 }, bid: { talk: .8 }, snap: { talk: .4 }, odd: { room: .8 }, diff: { room: .9 }, witness: { night: .7, talk: .35 }, giant: { wind: .45 }, letter: { room: 1 },
    size: { wind: .5 }, place: { wind: .5 }, first: { wind: .5 }, fake: { talk: .5 }, recall: { crowd: .45 }, night: { crowd: .4 },
  };
  const playing = () => { if (window.GAME_ON) return window.GAME_ON(); if (window.SHOW) return ["intro", "countdown", "play"].includes(SHOW.phase) && !SHOW.paused; const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } }, k = g("K"); return k ? ["countdown", "play"].includes(k.phase) && !k.paused : ["play", "serve", "rally", "point", "countdown"].includes(g("phase")) && !g("paused"); };
  const was = {}; const look = () => { const a = AIR[page]; if (!a || !Snd.ac) return; const w = playing() ? typeof a === "function" ? a() : a : {}; for (const n of new Set([...Object.keys(was), ...Object.keys(w)])) { const k = w[n] || 0; if ((was[n] || 0) !== k) { Snd.loop(n, k); if (k) was[n] = k; else delete was[n]; } } };

  const own = f => { try { return (0, eval)(f); } catch (_) { return null; } };      // the games are plain scripts: their names are reached by name
  function start() {
    const T = MIX[page], G = T && (window.GAME_SFX || own("typeof sfx === 'object' ? sfx : null")); if (G && G !== L) for (const k in T) if (typeof G[k] === "function") G[k] = T[k](G[k]);
    if (page === "tennis") for (const k in TENNIS) { const old = own("typeof " + k + " === 'function' ? " + k + " : null"); if (old) { window.__mix = TENNIS[k](old); own(k + " = window.__mix"); } }
    const V = window.VIEW; if (V && typeof V.place === "function") { const old = V.place; V.place = function (i, ...a) { if (Number.isInteger(+i)) spot = +i; return old.call(this, i, ...a); }; }
    if (AIR[page]) setInterval(look, 250);
    // these pages have no button for silence: whoever wanted it in another game gets it here too (soundgate.js shows the way back)
    if (T) { let full = 0; setInterval(() => { const m = own("typeof master === 'object' ? master : null"); if (!m || !m.gain) return; if (Snd.muted && m.gain.value) { full = m.gain.value; m.gain.value = 0; } else if (!Snd.muted && full && !m.gain.value) m.gain.value = full; }, 300); }
  }
  if (document.readyState === "complete") start(); else addEventListener("load", start);
  window.SoundMix = { page, MIX, AIR, look, air: was };
})();
