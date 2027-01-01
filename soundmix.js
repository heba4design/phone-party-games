// Every game gets the sound of its place while people play: names of loops and how strong each is. Games that make that sound themselves have no line here.
// Only on the TV. soundgate.js loads it.
(() => {
  if (window.SoundMix || typeof Snd === "undefined" || !Snd.play) return;
  const page = (location.pathname.split("/").pop() || "").replace(".html", "");
  const AIR = {
    bowl: { night: .9 }, tray: { talk: .6, night: .6 }, sketch: { talk: .4 }, hush: { talk: .3 }, spy: { night: .85 }, buzz: { room: .5 }, bid: { talk: .8 }, snap: { talk: .4 }, odd: { room: .8 }, diff: { room: .9 }, witness: { night: .7, talk: .35 }, giant: { wind: .45 }, letter: { room: 1 },
    size: { wind: .5 }, place: { wind: .5 }, first: { wind: .5 }, fake: { talk: .5 }, recall: { crowd: .45 }, night: { crowd: .4 },
  };
  const playing = () => !!window.SHOW && ["intro", "countdown", "play"].includes(SHOW.phase) && !SHOW.paused;
  const was = {}, a = AIR[page]; const look = () => { if (!a || !Snd.ac) return; const w = playing() ? a : {}; for (const n of new Set([...Object.keys(was), ...Object.keys(w)])) { const k = w[n] || 0; if ((was[n] || 0) !== k) { Snd.loop(n, k); if (k) was[n] = k; else delete was[n]; } } };
  if (a) setInterval(look, 250);
  window.SoundMix = { page, AIR, look, air: was };
})();
