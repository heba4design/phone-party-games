/* Every game brings its own colours: this sets the site's colour variables from the world of the game that is on the screen.
   Loaded after theme.css by the home page (skin.wear(game) while the shelf moves) and by every TV page (by its file name).
   Light and dark (skin.tone): every device keeps its own choice, localStorage "tone" = day | night; until somebody presses the button it follows the device.
   <html data-tone="light | dark">. Pages paint cards with roles only: --card, --on (text on it), --line, --drop, --chip, --alt, --field, --sel, --acc, --soft, --page …;
   wear() gives them their colours for the game and the tone, theme.css those of a page without a game. --ink, --cream, --orange, --amber are the same in both. */
(function () {
  "use strict";
  const root = document.documentElement, want = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false }, heard = [], worn = new Map();
  const read = () => { try { const v = localStorage.getItem("tone"); return v === "day" || v === "night" ? v : ""; } catch (_) { return ""; } }, line = d => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + d + "</svg>"; let own = read();
  const SUN = line('<circle cx="24" cy="24" r="8.5"/><path d="M24 4.5v5M24 38.5v5M4.5 24h5M38.5 24h5M10.2 10.2l3.6 3.6M34.2 34.2l3.6 3.6M10.2 37.8l3.6-3.6M34.2 13.8l3.6-3.6"/>'), MOON = line('<path d="M41 28.6A17.6 17.6 0 1119.4 7a14.2 14.2 0 0021.6 21.6z"/>');
  const show = () => { root.dataset.tone = tone.dark ? "dark" : "light"; worn.forEach((g, el) => wear(g, el === root ? null : el)); heard.forEach(f => { try { f(tone.dark); } catch (e) { console.error(e); } }); };
  const tone = {
    get dark() { return own ? own === "night" : !!want.matches; }, get chosen() { return !!own; }, on(f) { heard.push(f); return f; },
    flip() { own = tone.dark ? "day" : "night"; try { localStorage.setItem("tone", own); } catch (_) { void _; } show(); },
    // makes a button of b: the sun in the dark, the moon in the light; words: with a word beside it
    button(b, words) { const draw = () => { const d = tone.dark, t = d ? "ثيم فاتح" : "ثيم غامق"; b.innerHTML = (d ? SUN : MOON) + (words ? (d ? "فاتح" : "غامق") : ""); b.title = t; b.setAttribute("aria-label", t); }; b.type = "button"; b.addEventListener("click", () => tone.flip()); heard.push(draw); draw(); return b; }
  };
  if (want.addEventListener) want.addEventListener("change", () => { if (!own) show(); }); addEventListener("storage", e => { if (e.key === "tone") { own = read(); show(); } }); addEventListener("pageshow", e => { if (e.persisted && own !== read()) { own = read(); show(); } });
  // game: [name, dark (panels), main (buttons), light (titles on the dark)]
  const W = {
    fish: ["صيدة العمر", "#0b3b46", "#ff8f5a", "#ffd98a"], archery: ["بالنص!", "#163a5c", "#ff7a66", "#ffd84d"], diff: ["وش الفرق؟", "#4a2413", "#4fc3b0", "#ffd08a"],
    munch: ["كُل واهرب", "#123d1c", "#ff8078", "#c9f26b"], cars: ["نيترو", "#4a1430", "#ffb52e", "#ffc7d4"],
    fourway: ["الثعلب التايه", "#14502a", "#ffb13b", "#d8f58a"], sketch: ["شخبطة", "#0e4a4c", "#ff7a86", "#ffe066"], cook: ["اخطف الزبون", "#23304f", "#ff7f6c", "#ffd27a"],
    tower: ["البرج المايل", "#0f3f66", "#ffb45c", "#c4ecff"], tennis: ["مضرب نار", "#16174f", "#5fd0ff", "#ffd45e"], pearl: ["نفَس واحد", "#06384f", "#5fe0d0", "#ffe3c2"],
    spy: ["الدخيل", "#3d0f24", "#ffb84a", "#8fe6de"], bowl: ["دحرجها", "#33204d", "#6cc7ff", "#ffcf7d"], directions: ["يمين يسار!", "#5a1f2f", "#ff9dc0", "#ffe3ee"],
    odd: ["وش هالشي؟", "#43200e", "#ffb03a", "#ffd98a"], row: ["التمساح ورانا!", "#17452f", "#ffc04a", "#a8f2dc"], slice: ["قصّ ولا تلمسه", "#0f4540", "#ff7682", "#c8f57a"],
    snap: ["صوّرها أول!", "#1d4a3a", "#57d3c8", "#ffd56b"], tray: ["لا تكبّ الشاهي", "#4d1d33", "#ffa24a", "#ffd0b0"], runner: ["نيون 360", "#160a3a", "#ff5cbc", "#5ff0ff"],
    buzz: ["أنا أعرف!", "#2c1650", "#ffbf3f", "#ffb0da"], balloon: ["نفخة زيادة", "#4b1f45", "#3fcadc", "#ffd06b"], bid: ["مين يزوّد؟", "#0d3f31", "#ffc23d", "#ffe3a0"],
    bridge: ["مين عنده الزر؟", "#123e6b", "#ffb43a", "#fff0c2"], quick: ["رمشة عين", "#0b4560", "#6be08a", "#ffe04a"], hush: ["لا تقولها!", "#40175c", "#ff8fac", "#ffd54a"],
    robo: ["الروبوت العطلان", "#1d2157", "#45d6b8", "#ffd77a"], witness: ["الشاهد والرسام", "#31204f", "#c9a2ff", "#fff0b8"],
    first: ["مين جا أول؟", "#5e2313", "#5cc8f2", "#ffd98c"], place: ["وين هالمكان؟", "#14305e", "#8fdc5a", "#ffd27f"], size: ["كم حجمه؟", "#0e4a55", "#ffd54a", "#c5f7a8"],
    fake: ["حقيقي ولا مفبرك؟", "#2c2a33", "#ff6257", "#fff1cf"],
    recall: ["شاهد عيان", "#571420", "#ffd257", "#ffdccf"], giant: ["الروبوت العملاق", "#27323d", "#ffc62b", "#9fe0ff"], ice: ["طيّحهم", "#17407a", "#9be8ff", "#e9fbff"],
    letter: ["إنسان حيوان جماد", "#3b2a78", "#ff7d5c", "#ffe27a"], bomb: ["القنبلة", "#1f1f2e", "#ff5fa2", "#7ff0d0"], night: ["ليلة البطولة", "#33186b", "#ffd23e", "#fff0b0"],
    trick: ["عيونكم تكذب", "#2a2450", "#ff6f61", "#fff3c4"],
    track: ["عينكم عليه!", "#12406a", "#ff9d5c", "#e2f6ff"],
    count: ["كم شفتوا؟", "#17415c", "#ffb84a", "#d9f0ff"],
    dress: ["لبّسوها مثله!", "#5a1c4d", "#ffb3d9", "#fff0c0"],
    door: ["البواب الغريب", "#4a1233", "#ffcf4a", "#ffd9e6"],
    loud: ["علّوا الصوت!", "#0f4a78", "#ffd23f", "#d6f2ff"],
    mosquito: ["الناموسة", "#1a1d4a", "#9be86a", "#ffe28a"],
    glass: ["نفّاخ الزجاج", "#3b1420", "#ff9a3d", "#a8f0ff"],
    feel: ["قولوها كأنكم..", "#4b1638", "#ff9fb8", "#ffe9a0"],
    flip: ["اقلبها!", "#5a2a12", "#ffb938", "#ffe6b0"],
    barber: ["صالون الوحوش", "#23405a", "#ff8fb0", "#c9f3ff"],
    rescue: ["رسمتكم تنقذهم", "#274d3d", "#ffcf5e", "#ffe9d0"],
    shapes: ["ثلاث أشكال وبس", "#3d2168", "#ffd447", "#ffc4dd"],
    invent: ["وش فايدة اختراعي؟", "#123c5e", "#7ee0c2", "#fff0a8"],
    clue: ["قضية الليلة", "#1b2340", "#ffb84d", "#ffe9b8"],
    tidy: ["كانت كذا!", "#3a2a5e", "#ff9f6b", "#ffe3b0"],
    feast: ["كُلوا بعد!", "#4d1f10", "#ffc04a", "#ffd9c0"],
    chairs: ["الكرسي لي!", "#5b1730", "#ffd34d", "#ffe0ea"]

  };
  // skies that looked too much like those of other games: found by the "top" colour the game asks for
  const NIGHT = { top: 0x0a1040, mid: 0x2b2f7e, low: 0x7a4a9a, sunC: 0xfff3d0, size: .035, dir: [-.3, .34, -1], light: 0xffe2b8, power: 1.95, amb: 0xc9c0ff, ground: 0xb0643c, ambP: 1.45, fog: [0x4a3a86, 26, 70], stars: 1 };
  const SKY = {
    tray: { 0x2f3a9a: NIGHT },
    balloon: {
      0x3a3a9a: { top: 0x2b8be6, mid: 0x86d2ff, low: 0xe4f7ff, sunC: 0xfffbe6, size: .05, dir: [-.35, .4, -1], light: 0xfff6e2, power: 2.5, amb: 0xe2f2ff, ground: 0xe0b088, ambP: 1.35, fog: [0xbfe6fb, 40, 120], stars: 0 },
      0x23246e: { top: 0x4a55b8, mid: 0xff9a78, low: 0xffdc9a, sunC: 0xfff2c8, size: .08, dir: [-.3, .12, -1], light: 0xffe2c0, power: 2.4, amb: 0xffe0d4, ground: 0xc07a5a, ambP: 1.3, fog: [0xffb890, 36, 110], stars: 0 }
    }
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",") + ")"; };
  const put = el => (k, v) => el.style.setProperty(k, v);
  function wear(g, el) {                                   // el: only this part of the page (a card of the home page)
    const w = W[g]; if (!w) return; const [, ink, main, light] = w, set = put(el || root); worn.set(el || root, g); if (!el) root.dataset.world = g;
    set("--ink", ink); set("--orange", main); set("--amber", light); set("--edge", mix(main, ink, .5)); set("--deep", mix(ink, "#000000", .42)); set("--lift", mix(ink, "#ffffff", .14));
    set("--cream", mix("#ffffff", light, .14)); set("--sand", mix("#ffffff", main, .24)); set("--sand2", mix("#ffffff", main, .4)); set("--sandsh", mix(mixHex("#ffffff", main, .45), ink, .16)); set("--veil", rgb(ink).join(","));
    const k = (a, b, n) => mixHex(a, b, n), B = "#000000", O = "#ffffff", R = tone.dark
      ? { card: k(ink, B, .1), on: k(O, light, .2), line: k(ink, light, .4), drop: k(ink, B, .58), chip: k(ink, O, .13), chip2: k(ink, O, .23), chipsh: k(ink, B, .46), alt: k(ink, O, .17), field: k(ink, B, .4), sel: light, onsel: ink, selsh: k(light, ink, .5), acc: light, soft: k(ink, light, .74), page: k(ink, B, .4), tab: k(ink, O, .13), ok: "#7be38a", okbg: k("#1d6b38", ink, .25), bad: "#ff9f8f" }
      : { card: k(O, light, .14), on: ink, line: ink, drop: ink, chip: k(O, main, .24), chip2: k(O, main, .4), chipsh: k(k(O, main, .45), ink, .16), alt: O, field: O, sel: ink, onsel: light, selsh: k(ink, B, .42), acc: k(main, ink, .5), soft: k(ink, O, .3), page: main, tab: ink, ok: "#1f7a35", okbg: "#e7ffd9", bad: "#b3200a" };
    for (const n in R) set("--" + n, R[n]);
  }
  const mixHex = (a, b, k) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
  const page = location.pathname.split("/").pop().replace(/\.html$/, ""), here = page === "screen" ? "archery" : page;
  window.skin = { wear, tone, sky: q => { const n = SKY[here] && SKY[here][q.top]; return n ? Object.assign({}, q, n) : q; }, name: g => W[g] && W[g][0], games: Object.keys(W) };
  root.dataset.tone = tone.dark ? "dark" : "light"; if (W[here]) wear(here);
  // the older pages get their button here: beside «الرئيسية» on the TV (as long as a menu is up), on the card with the name on the phone
  addEventListener("DOMContentLoaded", () => { const q = k => document.getElementById(k), at = q("join") || (q("homeBtn") || q("menuBtn") || document.body.dataset.ton !== undefined) && document.body; if (!at) return; const b = document.createElement("button"); b.id = "toneBtn"; at.append(tone.button(b)); });
})();
