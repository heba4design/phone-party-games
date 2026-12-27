// The commentator: 40 funny recorded lines (voice03.mp3 ... voice42.mp3) shared by all the games. The owner took out 1 and 2 (2026-12-27): never bring them back.
// Since then 116 more (v-<name>.mp3): 20 for every game and two to four that belong to one game only; the texts are in picks/sound/lines.json of the session that made them.
// Only one line is ever heard at a time, comments are spaced out, and a line is not repeated until its group has been used up.
(function () {
  "use strict";
  // this file is on every game page of the TV, so it also brings the part that wakes the sound when nobody has touched the TV
  { const g = document.createElement("script"); g.src = "soundgate.js" + (window.VOICE_VER ? "?v=" + window.VOICE_VER : ""); document.head.append(g); }
  const GAP = 15;                      // quiet seconds after a comment before another small one may come
  const GROUPS = {
    start: [3], good: [4, 5, 6, 7], bad: [8, 9, 10, 11], ten: [12, 13], timeup: [14], win: [15], tie: [16], again: [17],
    wall: [18, 19], trick: [20], loop: [21, 22], turbo: [23], coins: [24],
    bonk: [25], ground: [26, 27], boss: [28], bossdown: [29], bomb: [30],
    bull: [31], miss: [32, 33], smash: [34], whiff: [35], net: [36],
    turn: [37], memory: [38], forgot: [39], lost: [40], ghost: [41], exit: [42],
  };
  const COMMON = ["start", "good", "bad", "ten", "timeup", "win", "tie", "again"];
  const USES = { cook: ["turbo", "coins"], cars: ["wall", "turbo"], slice: [], runner: ["wall", "trick", "loop", "turbo", "coins"], munch: ["turbo", "ghost", "coins", "loop"], screen: ["bull", "miss"],
    tennis: ["smash", "whiff", "net"], directions: ["turn", "memory", "forgot"], fish: ["boss", "bossdown"] };
  const game = (location.pathname.split("/").pop() || "").replace(".html", "");
  // newer lines, files v-<name>.mp3: some for all games, and of every game its own (they come first). picks/sound/voices.py fills this in
  const OWN = /*own*/{"common":{"start":["start1","start2","start3","start4"],"good":["good1","good2","good3","good4"],"bad":["bad1","bad2","bad3","bad4"],"ten":["ten1","ten2"],"timeup":["timeup1"],"win":["win1","win2"],"tie":["tie1"],"again":["again1"]},"games":{"dish":{"good":["dish-good1","dish-good2"],"bad":["dish-bad1","dish-bad2"]},"grow":{"good":["grow-good1"],"bad":["grow-bad1","grow-bad2"]},"trick":{"good":["trick-good1"],"bad":["trick-bad1","trick-bad2"]},"track":{"good":["track-good1"],"bad":["track-bad1","track-bad2"]},"count":{"good":["count-good1"],"bad":["count-bad1","count-bad2"]},"dress":{"good":["dress-good1"],"bad":["dress-bad1","dress-bad2"]},"door":{"good":["door-good1"],"bad":["door-bad1","door-bad2"]},"mimic":{"good":["mimic-good1"],"bad":["mimic-bad1","mimic-bad2"]},"loud":{"good":["loud-good1","loud-good2"],"bad":["loud-bad1","loud-bad2"]},"mosquito":{"good":["mosquito-good1"],"bad":["mosquito-bad1","mosquito-bad2"]},"glass":{"good":["glass-good1"],"bad":["glass-bad1","glass-bad2"]},"feel":{"good":["feel-good1"],"bad":["feel-bad1","feel-bad2"]},"flip":{"good":["flip-good1"],"bad":["flip-bad1","flip-bad2"]},"safe":{"good":["safe-good1"],"bad":["safe-bad1","safe-bad2"]},"barber":{"good":["barber-good1"],"bad":["barber-bad1","barber-bad2"]},"chute":{"good":["chute-good1"],"bad":["chute-bad1","chute-bad2"]},"rescue":{"good":["rescue-good1"],"bad":["rescue-bad1","rescue-bad2"]},"shapes":{"good":["shapes-good1"],"bad":["shapes-bad1","shapes-bad2"]},"invent":{"good":["invent-good1"],"bad":["invent-bad1","invent-bad2"]},"hide":{"good":["hide-good1"],"bad":["hide-bad1","hide-bad2"]},"stash":{"good":["stash-good1"],"bad":["stash-bad1","stash-bad2"]},"clue":{"good":["clue-good1"],"bad":["clue-bad1","clue-bad2"]},"tidy":{"good":["tidy-good1"],"bad":["tidy-bad1","tidy-bad2"]},"feast":{"good":["feast-good1"],"bad":["feast-bad1","feast-bad2"]},"chairs":{"good":["chairs-good1"],"bad":["chairs-bad1","chairs-bad2"]},"bowl":{"good":["bowl-good1"],"bad":["bowl-bad1"]},"tray":{"good":["tray-good1"],"bad":["tray-bad1"]},"cars":{"good":["cars-good1"],"bad":["cars-bad1"]},"cook":{"good":["cook-good1"],"bad":["cook-bad1"]},"tennis":{"good":["tennis-good1"],"bad":["tennis-bad1"]},"bomb":{"good":["bomb-good1"],"bad":["bomb-bad1"]},"sketch":{"good":["sketch-good1"],"bad":["sketch-bad1"]},"spy":{"good":["spy-good1"],"bad":["spy-bad1"]},"buzz":{"good":["buzz-good1"],"bad":["buzz-bad1"]},"giant":{"good":["giant-good1"],"bad":["giant-bad1"]}}}/*own-end*/, mine = id => typeof id === "string" && id.startsWith(game + "-") ? 1 : 0;
  for (const o of [OWN.common, (OWN.games || {})[game]]) for (const k in o || {}) GROUPS[k] = (GROUPS[k] || []).concat(o[k]);
  const clips = {}, bags = {}, lastOf = {};
  let ctx = null, now = null, next = null, quietUntil = 0, timer = 0, lastId = 0;
  const T = () => performance.now() / 1000;
  const file = id => (typeof id === "string" ? "v-" + id : "voice" + String(id).padStart(2, "0")) + ".mp3" + (window.VOICE_VER ? "?v=" + window.VOICE_VER : "");

  async function load() {               // one after the other, so the game itself loads first
    let dec; try { dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); } catch (_) { return; }
    for (const id of [...new Set(COMMON.concat(USES[game] || []).flatMap(k => GROUPS[k]))]) {
      try { const r = await fetch(file(id)); if (r.ok) clips[id] = await dec.decodeAudioData(await r.arrayBuffer()); } catch (_) {}
    }
  }
  function unlock() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; } (window.SNDCTX = window.SNDCTX || []).push(ctx); }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  const other = () => typeof Snd !== "undefined" && Snd.hold;      // sound.js: the effects step back while a line is spoken, and its button for silence counts here too
  function pick(group) {
    let bag = (bags[group] || []).filter(id => clips[id]);
    if (!bag.length) { bag = GROUPS[group].filter(id => clips[id]); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } bag.sort((a, b) => mine(a) - mine(b)); }
    const id = bag.pop(); bags[group] = bag; return id;
  }
  function play(group) {
    const id = pick(group); if (!id) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips[id]; g.gain.value = 1;
    s.connect(g).connect(ctx.destination); s.start(); if (other()) Snd.hold(s.buffer.duration);
    const me = now = { s, g, id, end: T() + s.buffer.duration }; lastOf[group] = T(); lastId = id;
    log.push({ id, group, at: T(), dur: s.buffer.duration }); if (log.length > 200) log.shift();
    s.onended = () => { if (now !== me) return; now = null; quietUntil = T() + GAP; if (next) { const n = next; next = null; timer = setTimeout(() => say(n, { must: true }), 450); } };
    return true;
  }
  // opts.chance: how often this event gets a comment · opts.every: seconds before the same group again
  // opts.must: start / end of a round: skips the quiet time, but still waits for the line that is playing
  function say(group, opts) {
    const o = opts || {}; if (other() && Snd.muted) return false; if (group === "start" && Math.random() > (GROUPS.start.length > 2 ? .75 : .35)) return false;      // one line only is left for the start: not every time
    if (!ctx || ctx.state !== "running") {
      if (ctx && o.must && !o.again) setTimeout(() => say(group, { must: true, again: true }), 120);
      return false;
    }
    if (o.must) { if (now) { next = group; return true; } return play(group); }
    if (now || next || T() < quietUntil) return false;
    if (T() - (lastOf[group] || -1e9) < (o.every || 40)) return false;
    if (Math.random() > (o.chance === undefined ? 1 : o.chance)) return false;
    return play(group);
  }
  function stop() {
    next = null; clearTimeout(timer); clearTimeout(finish.t);
    if (now) { const n = now; now = null; try { n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); n.s.stop(ctx.currentTime + 0.15); } catch (_) {} }
  }
  // the end of a match: "time is up" when the clock ran out, then who won, and sometimes an invitation to play again
  function finish(o) {
    if (now && now.end - T() > 1.2) stop();
    if (o.timeup) say("timeup", { must: true });
    say(o.tie ? "tie" : o.players > 1 ? "win" : "again", { must: true });
    if (o.players > 1) { clearTimeout(finish.t); finish.t = setTimeout(() => { if (!o.still || o.still()) say("again", { must: true }); }, 14000); }
  }
  const log = [];
  window.VO = { say, stop, finish, unlock, log, clips, groups: GROUPS };
  if (document.readyState === "complete") load(); else addEventListener("load", load);
  addEventListener("pointerdown", unlock, true); addEventListener("keydown", unlock, true); addEventListener("soundwake", unlock);
})();
