// The phone in all the new games. One page that stays open: when the TV opens another game only its part (pk<game>.js) is loaded,
// so the sensors, the sound and the connection go on working.
"use strict";
const Pocket = (() => {
  const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search), T = () => performance.now();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, signs = s => String(s).replace(/(^|[^\u2066\d])([+\u2212-]\d+(?:\.\d+)?)/g, "$1\u2066$2\u2069"), esc = s => signs(String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  // "+5" stays "+5" between Arabic words, and the "!" stands at the end of them, on canvases too
  for (const k of ["fillText", "strokeText"]) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (s, ...a) { const d = this.direction, l = this.textAlign; if (d !== "rtl" && /[\u0600-\u06ff]/.test(s)) { this.direction = "rtl"; if (l === "start") this.textAlign = "left"; else if (l === "end") this.textAlign = "right"; } f.call(this, this.direction === "rtl" ? signs(s) : s, ...a); this.direction = d; this.textAlign = l; }; }
  const WEB = !!window.NET_ROLE, VER = window.VOICE_VER || "", keep = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } }, lab = qs.has("id");
  // the new games: name, gesture, how, needs the sensors
  const GAMES = {
    archery: ["بالنص!", "aim", "وجّهوا الجوال مثل الريموت، شدّوا الوتر بإصبعكم، وفكّوه عشان ترمون", 1],
    slice: ["قصّ ولا تلمسه", "aim", "وجّهوا الجوال للشاشة، اضغطوا مطوّل وارسموا خط القص", 1],
    cars: ["نيترو", "tilt", "لفّوا الجوال مثل الدركسون، والبنزين تحت إبهامكم", 1],
    tennis: ["مضرب نار", "flick", "جوالكم هو المضرب: أرجحوه لما تنطبق الدائرتين على الأرض", 1],
    directions: ["يمين يسار!", "swipe", "اسحبوا بإصبعكم باتجاه السهم، أو اضغطوا الأسهم الكبيرة", 0],
    cook: ["اخطف الزبون", "tap", "حرّكوا طباخكم بالعصا، والزر الكبير يسوي اللي قدّامكم: ينادي، ياخذ، يشوي، يقدّم، ويخطف!", 0],
    fish: ["صيدة العمر", "flick", "انفضوا الجوال للأمام عشان ترمون، ولفّوه دواير عشان تسحبون السمكة", 1], bowl: ["دحرجها", "hold", "اضغطوا مطوّل، مرجحوا يدكم، وفكّوا إصبعكم عشان تدحرجون", 1], tray: ["لا تكبّ الشاهي", "flat", "خلّوا الجوال مسطّح مثل الصينية، وميّلوه شوي عشان تمشون", 1], quick: ["رمشة عين", "raise", "ثبّتوا الجوال، وأول ما تجي الإشارة ارفعوه بسرعة", 1],
    pearl: ["نفَس واحد", "tilt", "ميّلوا الجوال أو اسحبوا بإبهامكم عشان تسبحون، وهزّوه عشان تطلعون بسرعة", 1], row: ["التمساح ورانا!", "row", "ميّلوا الجوال لقدّام وورا مثل المجداف، كلكم بنفس الوقت", 1],
    bridge: ["مين عنده الزر؟", "talk", "الأوامر تطلع عندكم، والأزرار عند غيركم: صارخوا!", 1], fourway: ["الثعلب التايه", "hold", "كل واحد عنده اتجاه واحد بس، اضغطوا بالوقت الصح", 0], tower: ["البرج المايل", "tap", "المسوا الشاشة لما تكون القطعة فوق البرج بالضبط", 1],
    spy: ["الدخيل", "secret", "كلكم تعرفون المكان إلا واحد، لا تورّون أحد جوالكم", 0], sketch: ["شخبطة", "draw", "واحد يرسم على جواله، والباقين يخمّنون", 0], hush: ["لا تقولها!", "talk", "وصّفوا الكلمة لفريقكم بدون الكلمات الممنوعة", 0], buzz: ["أنا أعرف!", "tap", "أول واحد يضغط هو اللي يجاوب", 0], bid: ["مين يزوّد؟", "raise", "ارفعوا الجوال عشان تزايدون، وانتبهوا من الفخ", 1], snap: ["صوّرها أول!", "camera", "دوّروا بالبيت على المطلوب وصوّروه", 0],
    odd: ["وش هالشي؟", "tap", "شوفوا الصورة على الشاشة، واختاروا فايدتها من الجوال", 1], diff: ["وش الفرق؟", "aim", "وجّهوا الجوال على الشاشة مثل العدسة واضغطوا على كل فرق، ومرات توصلكم الصورة بجوالكم", 1],
    robo: ["الروبوت العطلان", "talk", "كل جوال له دور: العيون، والأذن، والجسم. تكلّموا مع بعض!", 0], witness: ["الشاهد والرسام", "talk", "كل جوال يشوف جزء من اللص: وصّفوه، ارسموه، وامسكوه سوا!", 0],
    first: ["مين جا أول؟", "tap", "شوفوا القطار على الشاشة، واختاروا اللي جا قبل", 0],
    place: ["وين هالمكان؟", "rub", "حرّكوا الخريطة بإصبعكم، ونزّلوا شخصيتكم على المكان", 0],
    size: ["كم حجمه؟", "swipe", "اسحبوا ولفّوا ونزّلوا لين الرقم الصح", 0],
    fake: ["حقيقي ولا مفبرك؟", "tilt", "ميّلوا الجوال: يمين يعني حقيقي، ويسار يعني مفبرك", 1],
    recall: ["شاهد عيان", "tap", "ركّزوا في المشهد، وبعدها جاوبوا على الأسئلة", 0],
    giant: ["الروبوت العملاق", "raise", "كل واحد يحرّك يد أو رجل من الروبوت بجواله", 1],
    ice: ["طيّحهم", "tilt", "ميّلوا الجوال أو اسحبوا بإبهامكم عشان تتزحلقون، واضغطوا عشان تدفّون", 1],
    letter: ["إنسان حيوان جماد", "draw", "يطلع حرف، واكتبوا من جوالكم كلمات تبدأ فيه", 0],
    bomb: ["القنبلة", "flick", "قولوا كلمة من التصنيف، وانفضوا الجوال عشان ترمونها لغيركم", 1],
    night: ["ليلة البطولة", "steps", "ألعاب ورا بعض، والنقاط تنجمع لين التتويج", 0],
    trick: ["عيونكم تكذب", "vote", "جاوبوا بسرعة، وبعدها نقيس ونشوف مين انخدع", 0],
    track: ["عينكم عليه!", "tap", "لا تضيّعون البطريق، ولما يوقفون اختاروا رقمه", 0],
    count: ["كم شفتوا؟", "tap", "اضغطوا الزر بعدد اللي شفتوه، وأول واحد صح يفوز", 0],
    dress: ["لبّسوها مثله!", "tap", "احفظوا اللبس، ولبّسوا شخصيتكم مثله من ذاكرتكم", 0],
    door: ["البواب الغريب", "vote", "أرسلوا أغراض للبواب، واكتشفوا قاعدته السرية", 0],
    loud: ["علّوا الصوت!", "talk", "صوتكم يرفع الطيارة، والهدوء ينزّلها", 0],
    glass: ["نفّاخ الزجاج", "blow", "ميّلوا الجوال وانفخوا على المايك عشان تشكّلون الزجاج", 1],
    feel: ["قولوها كأنكم..", "talk", "سجّلوا الجملة بإحساسكم السري، والباقين يخمّنون", 0],
    barber: ["صالون الوحوش", "rub", "الوحش على شاشة جوالكم: مرّروا اصبعكم واحلقوا شعره", 0],
    rescue: ["رسمتكم تنقذهم", "draw", "ارسموا اللي ينقذهم، ورسمتكم تصير حقيقية", 0],
    shapes: ["ثلاث أشكال وبس", "swipe", "حرّكوا الأشكال وكبّروها ولفّوها لين تصير رسمة", 0],
    invent: ["وش فايدة اختراعي؟", "draw", "ارسموا اختراع يحل مشكلتكم السرية", 0],
    clue: ["قضية الليلة", "talk", "كل جوال معه أدلة: قولوا لبعض وش شايفين", 0],
    tidy: ["كانت كذا!", "swipe", "واحد يوصف الغرفة، والباقين يرجّعون الأثاث بإصبعهم", 0],
    feast: ["كُلوا بعد!", "flick", "انفضوا الجوال يمين أو يسار وارموا الأكل بصحن غيركم", 1],
    chairs: ["الكرسي لي!", "swipe", "أول ما يقول المعلّق «اجلسوا!» اركضوا لكرسي", 0],
    runner: ["نيون 360", "swipe", "يمين ويسار، وقفز وانزلاق: بالأزرار أو بالسحب", 0],

  };
  // the other games have pages of their own, and between two games the phone is the list of all of them (phone.html)
  const OLD = { home: ["phone"] };
  const go = ([page, q]) => { location.href = WEB ? page + ".html?v=" + VER + (q ? "&" + q : "") : "/" + page + (q ? "?" + q : ""); };

  // ---------------------------------------------------------------- who I am
  let id = qs.get("id") || keep.get("archerId"); if (!id) { id = Math.random().toString(36).slice(2, 10); keep.set("archerId", id); }
  if (lab) { const m = {}; Mochi.store.get = k => k in m ? m[k] : null; Mochi.store.set = (k, v) => { m[k] = v; }; } Faces.px = 288;
  let name = qs.get("name") || keep.get("archerName") || "", look = qs.has("look") ? Mochi.look(isNaN(+qs.get("look")) ? qs.get("look") : +qs.get("look")) : Mochi.mine();
  const ico = { cog: '<circle cx="24" cy="24" r="7"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l5 5M32 32l5 5M37 11l-5 5M16 32l-5 5"/>', pause: '<path d="M17 11v26M31 11v26"/>', lay: '<rect x="6" y="23" width="36" height="19" rx="5"/><path d="M12 15a15 11 0 0 1 24 0M37 5v10H27"/>', list: '<rect x="7" y="7" width="14" height="14" rx="4"/><rect x="27" y="7" width="14" height="14" rx="4"/><rect x="7" y="27" width="14" height="14" rx="4"/><rect x="27" y="27" width="14" height="14" rx="4"/>', snd: '<path d="M7 18v12h8l11 9V9L15 18zM33 17q5 7 0 14"/>', off: '<path d="M7 18v12h8l11 9V9L15 18zM33 18l10 12M43 18L33 30"/>' }, svg = k => '<svg class="ln" viewBox="0 0 48 48" aria-hidden="true">' + ico[k] + "</svg>";
  $("app").innerHTML = '<div id="stage"></div><div id="bar"><div class="f"></div><b></b><button class="pill" id="cen">توسيط</button><button class="rnd" id="lay" style="display:none" aria-label="الجوال بالطول أو بالعرض">' + svg("lay") + '</button><button class="rnd" id="pau" aria-label="وقفة">' + svg("pause") + "</button></div>" +
    '<section class="full" id="lob"><div class="top"><button id="mine"><i class="f"></i><div><b></b><small>اللبس والألوان</small></div></button><button class="rnd" id="oth" aria-label="لعبة ثانية">' + svg("list") + '</button><button class="rnd" id="snd" aria-label="الصوت"></button><button class="rnd" id="ton"></button></div><div id="mid"><div id="tag"></div><div id="res"><div class="pl"></div><div class="ad"></div><p></p></div><h1></h1><div id="ges"></div><p id="how"></p><button class="pill lt" id="teamb"></button><div id="mates"></div></div><div id="lead" class="sheet"></div><button class="ok" id="rdy">جاهز</button></section>' +
    '<section class="full" id="wait"><div id="mid2" style="margin:auto;text-align:center"><h1 class="big">ألعاب الجوال</h1><p class="med">اختاروا اللعبة من الشاشة الكبيرة،<br>وجوالكم يلحقها بنفسه</p></div></section>' +
    '<section class="full" id="hold"><div class="f"></div><h2>لحظة!</h2><p>الجولة شغّالة، تدخلون اللي بعدها</p></section><section class="full" id="paus"><h2>وقفة</h2><p id="pwhy"></p><button class="ok" id="p1">كمّلوا</button><button class="pill lt" id="p2">من البداية</button><button class="pill lt" id="p3">القائمة</button></section>' +
    '<section class="full" id="tip"><h2>المسوا الشاشة</h2><p id="tipt"></p></section><section class="full" id="lost"><h2>ننتظر الشاشة..</h2><p>تأكدوا إن اللعبة مفتوحة على التلفزيون أو الكمبيوتر</p></section><div id="fl"></div><div id="toast"></div>';

  // ---------------------------------------------------------------- always upright, however the phone is turned. Only the page of a game for two thumbs (wide in A.page of pickpad.js) lies on its side: it opens so, like a film,
  // and from the moment the phone is really held that way it turns with the phone (also when the turning of the phone is locked). The button beside the pause turns it by hand; that choice is kept for the next games.
  // --q on #app: the unit for everything that was made for the upright shape; --st --sr --sb --sl: the safe edges as the page sees them
  const P = { W: 390, H: 700, id, rot: 0, wide: false, lie: false }; let hand = null, grav = 0, gravTo = 0, wasFlat = null;
  function fit() {
    const w = innerWidth, h = innerHeight, typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName), ang = ((screen.orientation && typeof screen.orientation.angle === "number" ? screen.orientation.angle : window.orientation || 0) + 360) % 360, flat = w > h * 1.05 && matchMedia("(pointer: coarse)").matches;
    if (flat !== wasFlat) { if (wasFlat !== null) hand = null; wasFlat = flat; } const lie = P.wide && !typing && (hand !== null ? hand : flat || !!grav), turn = flat ? !lie && !typing && w < 1100 : lie; P.rot = !turn ? 0 : flat ? (ang === 270 ? 90 : -90) : (grav || 1) * 90;
    const W = turn ? h : w, H = turn ? w : h, a = $("app"); a.style.width = W + "px"; a.style.height = H + "px"; a.style.transform = !turn ? "" : P.rot === -90 ? "translate(0," + h + "px) rotate(-90deg)" : "translate(" + w + "px,0) rotate(90deg)"; P.W = W; P.H = H; P.lie = lie; a.classList.toggle("lie", lie); a.classList.toggle("thumb", lie && P.wide === "ask");
    P.u = typing ? W / 100 : lie ? Math.min(W / 205, H / 96) : Math.min(W / 100, H / 158); const q = lie ? Math.min(W / 150, H / 112) : P.u; a.style.setProperty("--p", q + "px"); a.style.setProperty("--q", q + "px"); "trbl".split("").forEach((k, i) => a.style.setProperty("--s" + k, "env(safe-area-inset-" + ["top", "right", "bottom", "left"][(i + (P.rot === 90 ? 1 : P.rot === -90 ? 3 : 0)) % 4] + ")")); for (const k of ["stage", "bar"]) if (lie) $(k).style.setProperty("--p", P.u + "px"); else $(k).style.removeProperty("--p"); for (const f of P.fits || []) f();
  }
  P.fits = new Set(); addEventListener("resize", fit); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", () => setTimeout(fit, 80)); addEventListener("orientationchange", () => setTimeout(fit, 120)); fit();
  // where a finger is, inside an element: pixels from its own top left corner, whichever way the page is turned
  P.pt = (e, el) => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return P.rot === 0 ? { x, y, w: r.width, h: r.height } : P.rot === -90 ? { x: r.height - y, y: x, w: r.height, h: r.width } : { x: y, y: r.width - x, w: r.height, h: r.width }; };

  // ---------------------------------------------------------------- talking to the TV
  const send = o => { o.from = "pk"; o.id = id; fetch("/send", { method: "POST", body: JSON.stringify(o) }).catch(() => {}); }; P.send = send;
  let off = 0, best = 1e9, offs = []; P.at = (t = T()) => offs.length ? t + off : undefined; P.rtt = () => best;
  P.act = (k, o) => send(Object.assign({ t: "act", k, at: P.at() }, o));
  let aimAt = 0, aimS = ""; P.aim = (o, hz = 33) => { const t = T(); if (t - aimAt < 1000 / hz) return; const s = JSON.stringify(o); if (s === aimS && t - aimAt < 300) return; aimS = s; aimAt = t; send(Object.assign({ t: "aim" }, o)); };
  const cmd = (k, o) => send(Object.assign({ t: "cmd", k }, o)); P.cmd = cmd;
  const hello = (rejoin, open) => { if (name) send({ t: "hello", name, look, rejoin: !!rejoin, open: open ? 1 : 0 }); };
  const ping = () => send({ t: "ping", c: T() });

  // ---------------------------------------------------------------- which pictures and questions this phone has seen already (K.deck in stagekit.js): nothing comes back before all of them were seen
  const seenKey = "seen." + (lab ? id + "." : ""), seen = m => {
    const five = s => String(s || "").match(/[a-z\d]{5}/g) || [], get = d => (keep.get(seenKey + d) || "|").split("|"), put = (d, o, r) => keep.set(seenKey + d, o.join("") + "|" + r.join(""));
    if (Array.isArray(m.ask)) for (const d of m.ask) { const [o, r] = get(d); send({ t: "seen", d, o, r }); } else if (typeof m.d !== "string") return;
    else if (m.o !== undefined) put(m.d, five(m.o), five(m.r)); else if (m.c) { const [o, r] = get(m.d).map(five), c = five(m.c); put(m.d, o.filter(x => !c.includes(x)), r.filter(x => !c.includes(x)).concat(c)); }
  };

  // ---------------------------------------------------------------- touch, buzz, light, messages
  P.vib = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} }; P.canVib = !!navigator.vibrate;
  P.flash = (c = "#fff", ms = 180, k = .8) => { $("fl").animate([{ opacity: k, background: c }, { opacity: 0, background: c }], ms); };
  let toastTo = 0; P.toast = (s, ms = 1500) => { $("toast").textContent = s; $("toast").className = "on"; clearTimeout(toastTo); toastTo = setTimeout(() => { $("toast").className = ""; }, ms); };
  let lock = null; async function awake() { try { if (navigator.wakeLock && (!lock || lock.released) && !document.hidden) lock = await navigator.wakeLock.request("screen"); } catch (_) {} } document.addEventListener("visibilitychange", () => { if (!document.hidden) awake(); });
  const fullscreen = () => { if (lab || document.fullscreenElement || !matchMedia("(pointer: coarse)").matches) return; const d = document.documentElement; if (d.requestFullscreen) d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("portrait").catch(() => {})).catch(() => {}); };

  // ---------------------------------------------------------------- how the phone moves, in real units (radians, metres): the same on every phone, nothing to adjust
  const M = (() => {
    const D = Math.PI / 180, on = new Set(), S = { ok: false, seen: 0, q: [0, 0, 0, 1], u: [0, .7, .7], w: [0, 0, 0], spd: 0, a: [0, 0, 0], acc: 0, still: 0, circ: 0, shake: 0, denied: false }; let pq = null, pt = 0, sgn = 1, unit = 1, moT = 0, gyroAt = 0, um = null, pd = null, pa = null, cT = [0, 0, 0], cA = [0, 0, 0], y0 = .8, x0 = 0, yaw0 = null, el0 = 0, cam = false, centred = false, ratio = [0, 0];
    const rotv = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
    const stamp = e => { const n = T(); return e.timeStamp && Math.abs(n - e.timeStamp) < 400 ? e.timeStamp : n; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = v => Math.hypot(v[0], v[1], v[2]);
    function orient(e) {
      if (e.beta === null || e.beta === undefined) return; const t = stamp(e), a = (e.alpha || 0) * D / 2, b = e.beta * D / 2, g = e.gamma * D / 2, cx = Math.cos(b), sx = Math.sin(b), cy = Math.cos(g), sy = Math.sin(g), cz = Math.cos(a), sz = Math.sin(a), q = [sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz];
      S.q = q; S.u = [2 * (q[0] * q[2] - q[3] * q[1]), 2 * (q[1] * q[2] + q[3] * q[0]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])]; const first = !S.ok; S.ok = true; S.seen = T();
      if (pq) { const dt = (t - pt) / 1000; if (dt >= .007) { const [x, y, z, w] = [-pq[0], -pq[1], -pq[2], pq[3]], d = [w * q[0] + x * q[3] + y * q[2] - z * q[1], w * q[1] - x * q[2] + y * q[3] + z * q[0], w * q[2] + x * q[1] - y * q[0] + z * q[3], w * q[3] - x * q[0] - y * q[1] - z * q[2]], s = d[3] < 0 ? -1 : 1, n = Math.hypot(d[0], d[1], d[2]), k = n < 1e-6 ? 0 : 2 * Math.atan2(n, Math.abs(d[3])) / dt / n * s; const f = 1 - Math.exp(-dt / .022); if (dt < .25) for (let i = 0; i < 3; i++) S.w[i] += (d[i] * k - S.w[i]) * f; pq = q; pt = t; } } else { pq = q; pt = t; }
      if (first && !centred) center(); if (T() - moT > 300) sample(t);
    }
    function motion(e) {
      const t = stamp(e), r = e.rotationRate, g = e.accelerationIncludingGravity, l = e.acceleration; moT = T(); if (r && r.alpha !== null && r.alpha !== undefined) { const m = Math.hypot(r.alpha, r.beta, r.gamma) * D * unit, o = len(S.w); if (m + o > 1 && unit === 1) { ratio[0] += o; ratio[1] += m; if (ratio[1] > 0 && ratio[0] > 60 && ratio[0] / ratio[1] > 18) unit = 57.3; if (ratio[0] > 400) ratio = [ratio[0] / 2, ratio[1] / 2]; } S.gyro = m; gyroAt = moT; }
      if (g && g.x !== null && g.x !== undefined) {
        if (!S.ok || T() - S.seen > 700) { const n = Math.hypot(g.x, g.y, g.z) || 1; if (n > 7 && n < 13) { const k = sgn; for (let i = 0; i < 3; i++) S.u[i] += ([g.x, g.y, g.z][i] / n * k - S.u[i]) * .12; } }
        const d = g.x * S.u[0] + g.y * S.u[1] + g.z * S.u[2]; if (S.ok && Math.abs(d) > 5 && Math.abs(d) < 14) sgn = sgn * .94 + Math.sign(d) * .06; const k = sgn < 0 ? -1 : 1, v = l && l.x !== null && l.x !== undefined ? [l.x * k, l.y * k, l.z * k] : [g.x * k - 9.81 * S.u[0], g.y * k - 9.81 * S.u[1], g.z * k - 9.81 * S.u[2]]; S.a = S.ok ? rotv(S.q, v) : v; S.dev = v; S.acc = len(S.a);
      }
      S.seenM = moT; sample(t);
    }
    let lt = 0; function sample(t) {
      const dt = clamp((t - lt) / 1000, .001, .1); lt = t; const o = len(S.w); S.spd = T() - gyroAt < 200 ? Math.max(S.gyro, o * .7) : o; const calm = S.spd * .35 + S.acc * .12; S.still += (calm - S.still) * (1 - Math.exp(-dt / .12)); S.shake += (Math.min(S.acc, 30) - S.shake) * (1 - Math.exp(-dt / (S.acc > S.shake ? .09 : .28)));
      // turning the phone round and round: either its tilt or its push goes round in a circle
      if (!um) um = S.u.slice(); for (let i = 0; i < 3; i++) um[i] += (S.u[i] - um[i]) * (1 - Math.exp(-dt / .7)); const d = [S.u[0] - um[0], S.u[1] - um[1], S.u[2] - um[2]], turn = (prev, cur, out, min) => { const m = prev ? len(prev) * len(cur) : 0, c = prev && m > min * min ? cross(prev, cur) : null, f = 1 - Math.exp(-dt / .2); for (let i = 0; i < 3; i++) out[i] += ((c ? clamp(c[i] / m / dt, -30, 30) : 0) - out[i]) * f; return len(out); };
      const r1 = turn(pd, d, cT, .07), r2 = turn(pa, S.a, cA, 2.2); pd = d; pa = S.a.slice(); S.circ = Math.max(r1, r2); for (const f of on) f(dt, t);
    }
    const pitch = () => Math.atan2(S.u[1], S.u[2]), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const nose = () => { const q = S.q; return cam ? [-2 * (q[0] * q[2] + q[1] * q[3]), -2 * (q[1] * q[2] - q[0] * q[3]), -(1 - 2 * (q[0] * q[0] + q[1] * q[1]))] : [2 * (q[0] * q[1] - q[2] * q[3]), 1 - 2 * (q[0] * q[0] + q[2] * q[2]), 2 * (q[1] * q[2] + q[0] * q[3])]; };
    function center() { if (!S.ok && !S.seenM) return; centred = true; y0 = clamp(pitch(), .05, 1.35); x0 = clamp(-Math.asin(clamp(S.u[0], -1, 1)), -.16, .16); cam = S.u[1] > .8; const n = nose(); yaw0 = Math.atan2(n[0], n[1]); el0 = Math.asin(clamp(n[2], -1, 1)); }
    // turning like a wheel or leaning: x to the right, y away from me. From the position the phone was held in at the start
    const tilt = () => ({ x: -Math.asin(clamp(S.u[0], -1, 1)) - x0, y: y0 - pitch() });
    const level = () => ({ x: -Math.asin(clamp(S.u[0], -1, 1)), y: Math.asin(clamp(S.u[1], -1, 1)) });      // against the real horizon: x right side down, y top edge up
    // like a remote control: where the phone points, in radians from the middle. When it points far outside, the middle comes along
    const aim = (lx = .55, ly = .5) => { const n = nose(); if (yaw0 === null) yaw0 = Math.atan2(n[0], n[1]); let x = wrap(Math.atan2(n[0], n[1]) - yaw0), y = Math.asin(clamp(n[2], -1, 1)) - el0; if (x > lx) { yaw0 += x - lx; x = lx; } if (x < -lx) { yaw0 += x + lx; x = -lx; } if (y > ly) { el0 += y - ly; y = ly; } if (y < -ly) { el0 += y + ly; y = -ly; } return { x, y }; };
    // waits for a peak of something (a throw, a punch). q: min, end (part of the peak), hold (ms), gap (ms), ref [least, first, most]: what counts as full strength follows the player
    const peak = (val, q, cb) => { let act = false, top = 0, t0 = 0, tt = 0, offAt = -1e9, ref = q.ref[1]; const f = (dt, t) => { const v = val(); if (!act) { if (v > q.min && t - offAt > (q.gap || 250)) { act = true; top = v; t0 = tt = t; if (q.start) q.start(t); } return; } if (v > top) { top = v; tt = t; } if (v < top * (q.end || .6) || t - t0 > (q.hold || 260)) { act = false; offAt = t; const power = clamp((top - q.min * .8) / (ref - q.min * .8), .05, 1); ref = clamp(lerp(ref, top, top > ref ? .5 : .07), q.ref[0], q.ref[2]); cb({ top, power, t0, t: tt }); } }; on.add(f); return () => on.delete(f); };
    const need = () => typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function"; let listening = false, asking = false;
    const listen = again => { if (listening && !again) return; if (listening) { removeEventListener("deviceorientation", orient); removeEventListener("devicemotion", motion); } listening = true; addEventListener("deviceorientation", orient); addEventListener("devicemotion", motion); };
    async function ask() { if (!need() || lab) { listen(); return true; } if (S.ok || S.seenM || asking) return true; asking = true; try { const r = await Promise.all([DeviceMotionEvent.requestPermission(), typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission() : "granted"]); S.denied = r.some(x => x !== "granted"); if (!S.denied) listen(true); } catch (_) {} asking = false; return !S.denied; }
    listen(); if (need() && !lab) ask();      // allowed on an earlier page already: then it works without a tap
    return Object.assign(S, { on: f => { on.add(f); return () => on.delete(f); }, center, tilt, level, aim, peak, pitch, ask, need, live: () => T() - Math.max(S.seen, S.seenM || 0) < 1500, rotv, nose: () => nose(), yaw: () => yaw0 || 0, off: () => on.clear() });
  })(); P.M = M;

  // ---------------------------------------------------------------- the microphone: how strongly somebody blows into it (0 … 1), the same for quiet and loud microphones
  P.mic = (() => {
    let st = null, an = null, buf = null, top = .12, floor = .01, gen = 0; const m = { on: false, denied: false, err: "", level: 0, raw: 0 };
    m.start = async () => { if (m.on) return true; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { m.denied = true; m.err = "none"; return false; } const my = gen; let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { m.denied = true; m.err = e.name || "err"; return false; }
      if (my !== gen || m.on) { s.getTracks().forEach(t => t.stop()); return m.on; } st = s; Snd.on(); const ac = Snd.ac; if (ac.state !== "running") ac.resume().catch(() => {}); an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; ac.createMediaStreamSource(st).connect(an); buf = new Float32Array(an.fftSize); for (const t of s.getAudioTracks()) t.onended = () => { if (st === s) { m.stop(); m.denied = true; } }; m.on = true; m.denied = false; m.err = ""; return true; };
    m.stop = () => { gen++; if (st) st.getTracks().forEach(t => { t.onended = null; t.stop(); }); st = null; m.on = false; m.level = 0; };
    m.read = dt => { if (!m.on) return 0; an.getFloatTimeDomainData(buf); let e = 0, lo = 0, lp = 0, turns = 0, p = 0; const k = 1 - Math.exp(-2 * Math.PI * 350 / Snd.ac.sampleRate); for (let i = 0; i < buf.length; i++) { const v = buf[i]; e += v * v; lp += (v - lp) * k; lo += lp * lp; if (v * p < 0) turns++; p = v; } const rms = Math.sqrt(e / buf.length), low = Math.sqrt(lo / buf.length), windy = clamp(low / (rms + 1e-6) * 1.7 - .35, .25, 1); const v = rms * windy; m.raw = v; floor += (Math.min(v, floor * 2 + .002) - floor) * dt * .4; top = Math.max(top * (1 - dt * .02), v * .85, .07); const want = clamp((v - floor * 1.8 - .008) / (top - floor), 0, 1); m.level += (want - m.level) * (1 - Math.exp(-dt / (want > m.level ? .05 : .11))); return m.level; }; return m;
  })();

  // ---------------------------------------------------------------- small helpers for the games' parts
  P.html = h => { $("stage").innerHTML = h; return $("stage"); }; P.$ = s => $("stage").querySelector(s); P.gest = Gest; P.face = (l, c, q) => Faces.svg(l, c, q); P.clamp = clamp; P.lerp = lerp; P.esc = esc; P.T = T; P.bare = on => $("stage").classList.toggle("bare", !!on); P.dark = on => document.body.classList.toggle("dark", !!on); P.mateOf = i => (P.all || []).find(q => q.id === i);
  // a canvas that fills its place: draw(g, w, h, dt) in CSS pixels
  P.canvas = (el, draw) => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none"; el.appendChild(c); const k = Math.min(2.5, devicePixelRatio || 1); c.paint = dt => { const w = el.clientWidth, h = el.clientHeight; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); draw(g, w, h, dt); }; return c; };
  // what a phone shows while somebody else plays: whose turn it is, and faces to send to the screen
  P.watch = (title, sub = "", who = null) => { const el = P.html('<div class="col sp"><div></div><div>' + (who ? '<div style="width:' + 38 * P.u + "px;height:" + 38 * P.u + 'px;margin:0 auto ' + 3 * P.u + 'px">' + Faces.svg(who.look, who.color, { mood: "happy" }) + "</div>" : "") + '<div class="big">' + esc(title) + '</div><div class="med" style="margin-top:' + 2 * P.u + 'px">' + esc(sub) + '</div></div><div class="grid" style="grid-template-columns:repeat(3,1fr)">' + ["clap", "ha", "wow", "fire", "love", "boo"].map(e => '<button class="opt" data-e="' + e + '" style="font-size:' + 10 * P.u + 'px">' + Faces.react(e) + "</button>").join("") + "</div></div>"); el.querySelectorAll("[data-e]").forEach(b => { b.onclick = () => { send({ t: "emo", e: b.dataset.e }); P.vib(12); sfx.pop(1.3); }; }); return el; };
  // a button that is held: down() and up()
  // a thumb as a stick on a page that is drawn: it starts where it lands and comes along when it goes further than r units. → { x, y (up is positive), on, cx, cy }
  // button(q): this touch is for the button, press() is called at once; any(): a touch that stays where it is counts as the button too
  P.thumb = (cv, o) => {
    const S = { x: 0, y: 0, on: false, cx: 0, cy: 0 }; let id = null, x0 = 0, y0 = 0, to = 0, done = false; const R = () => P.u * (o.r || 16), free = () => { clearTimeout(to); id = null; S.on = false; S.x = S.y = 0; };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); const q = P.pt(e, cv); if (o.button(q)) return o.press(); if (id !== null) return; id = e.pointerId; x0 = S.cx = q.x; y0 = S.cy = q.y; done = false; S.x = S.y = 0; try { cv.setPointerCapture(id); } catch (_) { void _; } if (!o.any || !o.any()) S.on = true; else to = setTimeout(() => { if (!S.on) { done = true; o.press(); } }, 110); });
    cv.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const q = P.pt(e, cv); if (!S.on) { if (Math.hypot(q.x - x0, q.y - y0) < 9) return; clearTimeout(to); S.on = true; } let x = (q.x - S.cx) / R(), y = (S.cy - q.y) / R(); const l = Math.hypot(x, y); if (l > 1) { S.cx += (x - x / l) * R(); S.cy -= (y - y / l) * R(); x /= l; y /= l; } const m = l < .12 ? 0 : Math.min(1, (l - .12) / .7) / Math.min(1, l); S.x = x * m; S.y = y * m; });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) cv.addEventListener(t, e => { if (e.pointerId !== id) return; const tap = !S.on && !done && t === "pointerup"; free(); if (tap) o.press(); }); S.free = free; let was = P.lie; const turned = () => { if (!cv.isConnected) return P.fits.delete(turned); if (was !== P.lie) { was = P.lie; free(); } }; P.fits.add(turned); return S;
  };
  P.press = (el, down, up) => { let pid = null; el.addEventListener("pointerdown", e => { e.preventDefault(); if (pid !== null) return; pid = e.pointerId; try { el.setPointerCapture(pid); } catch (_) {} el.classList.add("dn"); down(e); }); const end = e => { if (e.pointerId !== pid) return; pid = null; el.classList.remove("dn"); if (up) up(e); }; el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); };

  // ---------------------------------------------------------------- which screen is shown
  let game = null, G = null, loading = null, ownAt = 0, seenAt = 0, kicked = false, ros = null, me = null, view = "", res = null, startedAt = T();
  const show = v => { if (view === v) return; view = v; if (v !== "who") Wardrobe.close(); if (window.Gift) Gift.close(); for (const k of ["lob", "wait", "hold"]) $(k).classList.toggle("on", k === v); $("stage").classList.toggle("on", v === "play"); $("bar").classList.toggle("on", v === "play"); if (v !== "play") { P.dark(false); if (v !== "who" && document.activeElement) document.activeElement.blur(); } };
  let worn = [];      // the style that a game brought into the page goes away with it: the short class names of one game must not meet those of the next
  async function open(g) {
    if (game === g || loading === g) return; loading = g; close(); if (window.parkpad) { parkpad.wear(g); const old = $("mid").querySelector(".prop"); if (old) old.remove(); $("mid").querySelector("h1").insertAdjacentHTML("beforebegin", parkpad.prop(g)); } $("mid").querySelector("h1").textContent = window.skin && skin.name(g) || GAMES[g][0]; $("ges").innerHTML = Gest(GAMES[g][1]); $("how").textContent = GAMES[g][2]; $("cen").style.display = GAMES[g][3] ? "" : "none";
    let m; try { const file = "./pk" + g + ".js" + (VER ? "?v=" + VER : ""); m = await import(file); } catch (e) { console.error(e); if (window.loadAgain && loadAgain(true)) return; if (loading === g) { loading = null; setTimeout(() => open(g), 1200); } return; } if (loading !== g) return; loading = null; game = g; res = null; const had = new Set(document.querySelectorAll("style")); G = m.default(P); worn = [...document.querySelectorAll("style")].filter(e => !had.has(e)); G.isOpen = false; hello(true, 1); for (let i = 0; i < 6; i++) setTimeout(ping, 150 + i * 260);
  }
  function close() { if (G) { try { if (G.isOpen && G.close) G.close(); } catch (e) { console.error(e); } } G = null; game = null; shape(); M.off(); $("stage").innerHTML = ""; for (const e of worn.splice(0)) e.remove(); P.bare(false); P.dark(false); offs = []; best = 1e9; ros = me = null; }
  function begin() { if (!G || G.isOpen) return; G.isOpen = true; shape(); M.off(); $("stage").innerHTML = ""; P.bare(false); P.dark(false); try { G.open($("stage")); } catch (e) { console.error(e); } if (G.me && me) G.me(me, ros); }
  let guard = false;      // an entry in the phone's list of pages stands between a running game and the way out
  function end() { if (!G || !G.isOpen) return; G.isOpen = false; try { if (G.close) G.close(); } catch (e) { console.error(e); } shape(); M.off(); P.mic.stop(); }
  // how the phone is held: 1 = the right edge up, -1 = the left one, 0 = upright; in between it stays what it was
  const held = () => { const [x, y] = M.u, a = Math.abs(x), b = Math.abs(y); return a > .45 && a > b * 1.6 ? Math.sign(x) : b > .45 && b > a * 1.6 ? 0 : grav; };
  const lieKey = () => G.wide === true || G.wide === "wheel" ? "pkLie" : "pkLie." + game;      // wide: true = it opens sideways; "wheel" = so too, but turning is steering, it has to last; "may" = it opens upright and lies when the phone does; "ask" = only the button turns it, because the tilt steers
  function shape() {
    const on = !!(G && G.isOpen && G.wide); if (!!P.wide === on) return; P.wide = on && G.wide; $("lay").style.display = on ? "" : "none"; gravTo = 0; grav = on && M.live() && G.wide !== "ask" ? held() : 0; hand = on && !wasFlat && !grav ? (keep.get(lieKey()) || (G.wide === true || G.wide === "wheel" ? "1" : "0")) === "1" : null; fit();
    const n = +(keep.get("pkLieTold") || 0); if (on && P.lie && P.rot && !grav && n < 4) { keep.set("pkLieTold", n + 1); P.toast("لفّوا الجوال بالعرض", 2200); }
  }
  function gravity(t) { if (!M.live() || P.wide === "ask") return; if (hand === !!grav) hand = null; const q = held(); if (q === grav) gravTo = 0; else if (!gravTo) gravTo = t; else if (t - gravTo > (P.wide === "wheel" ? 1100 : 300)) { grav = q; gravTo = 0; if (hand === !!q) hand = null; fit(); } }
  P.shape = shape;      // a page whose parts differ (the robot's roles) changed what it wants
  P.settle = () => { if (!P.wide || P.wide === "ask" || !M.live()) return; grav = held(); gravTo = 0; hand = null; fit(); };      // now: the page takes the shape in which the phone is really held
  const color = c => { P.color = c; $("app").style.setProperty("--me", c); };
  // a little phone and many buttons: what has no room on the start page goes, the least important first
  const snug = () => { const l = $("lob"), m = $("mid"), C = ["s1", "s2", "s3", "s4"]; l.classList.remove(...C); if (l.offsetParent) for (const c of C) { if (m.scrollHeight <= m.clientHeight + 2) break; l.classList.add(c); } }; P.fits.add(snug);
  let sig = ""; function lobby() {
    const over = ros && ros.phase === "over", boss = ros && ros.lead === id, s = JSON.stringify([over, boss, me, ros && ros.players, ros && ros.o, ros && ros.bots, ros && ros.n, res, name, look, Snd.muted, ros && ros.tag, ros && ros.go]); if (s === sig) return; sig = s; const c = me ? me.color : "#ffc23d"; $("mine").querySelector(".f").innerHTML = Faces.svg(look, c, { mood: over ? (res && (res.place === 1 || res.co) ? "joy" : "happy") : me && me.ready ? "joy" : "happy" }); $("mine").querySelector("b").textContent = name || "اسمك؟"; $("mine").classList.toggle("lg", String(name).length > 8); $("snd").innerHTML = svg(Snd.muted ? "off" : "snd");
    $("tag").textContent = ros && ros.tag || ""; $("res").children[1].textContent = over && res && res.add || "";      // in the middle of a tournament: which game of how many, and what this one was worth
    $("res").classList.toggle("on", !!(over && res)); $("ges").style.display = $("how").style.display = over && res ? "none" : ""; $("mid").querySelector("h1").style.display = over && res ? "none" : ""; if (over && res) { $("res").firstChild.textContent = res.co ? res.title : res.n > 1 ? res.place === 1 ? "الأول!" : "المركز " + res.place : res.score === undefined ? "خلصنا!" : res.score; $("res").classList.toggle("lg", $("res").firstChild.textContent.length > 8); $("res").lastChild.textContent = res.co ? res.note || "" : res.n > 1 ? (res.score !== undefined && res.score !== "" ? "النتيجة: " + res.score : res.title || "") : res.note || res.title || ""; }
    $("rdy").classList.toggle("done", !!(me && me.ready)); $("rdy").textContent = me && me.ready ? "جاهز ✔" : over ? ros.go || "مرة ثانية!" : "جاهز"; $("mates").innerHTML = ros ? ros.players.filter(q => q.id !== id).slice(0, 8).map(q => '<i class="' + (q.ready ? "r" : "") + '">' + Faces.svg(q.look, q.color, { mood: q.ready ? "joy" : "happy" }) + "</i>").join("") : "";
    const tm = me && me.tn; $("teamb").classList.toggle("on", !!tm && !over); if (tm) { $("teamb").textContent = "فريق " + tm + " ⇄"; $("teamb").style.background = me.tc || ""; }
    const L = $("lead"), opts = boss && !over ? ros.o || [] : [], bots = boss && ros.bots >= 0 && !over; L.classList.toggle("on", !!(opts.length || bots)); $("lob").classList.toggle("boss", opts.length + (bots ? 1 : 0) > 1); L.innerHTML = opts.map(o => '<div class="o"><b>' + o.l + '</b><div class="is">' + o.i.map(i => '<button data-o="' + o.k + '" data-v=\'' + JSON.stringify(i[0]) + "' class=\"" + (i[0] === o.v ? "on" : "") + '">' + i[1] + "</button>").join("") + "</div></div>").join("") + (bots ? '<div class="o"><b>لاعب آلي</b><div class="is"><button data-b="nobot"' + (ros.bots ? "" : " disabled") + ">− شيلوا واحد</button><button data-b=\"bot\"" + (ros.n < ros.max ? "" : " disabled") + ">+ زيدوا واحد</button></div></div>" : ""); snug();
  }
  // the wardrobe: name, clothes, colours. What is changed is seen on the TV at once
  const tune = { pop: v => sfx.pop(v || 1), click: () => sfx.click(), good: () => sfx.good(), dice: () => { sfx.pop(.8); setTimeout(() => sfx.pop(1.1), 90); setTimeout(() => sfx.pop(1.4), 180); }, gift: () => { sfx.whoosh(.55); [1568, 1319, 1175, 988].forEach((f, i) => setTimeout(() => sfx.pop(f / 880), 240 + i * 340)); }, land: () => sfx.pop(.42), shake: () => { for (let i = 0; i < 4; i++) setTimeout(() => sfx.click(), i * 95); }, open: () => sfx.win() }, wsnd = (k, v) => { try { (tune[k] || tune.pop)(v); } catch (_) {} };
  let toldAt = 0, toldTo = 0; const tellLook = () => { clearTimeout(toldTo); const w = 450 - (T() - toldAt); if (w > 0) { toldTo = setTimeout(tellLook, w); return; } toldAt = T(); hello(true); };
  function dress(tab) {
    Wardrobe.open({ into: $("app"), name, look, first: !name || !Wardrobe.met(), tab, pt: P.pt, vib: P.vib, snd: wsnd, live: l => { look = P.look = l; if (name) tellLook(); },
      done: (n, l) => { name = P.name = n; look = P.look = l; if (!lab) keep.set("archerName", name); editing = false; sfx.good(); sig = ""; hello(true); route(); setTimeout(fit, 300); } });
  }
  // a girl or a boy (who.js)? Every phone is asked once, before anything else, but never over a running game. Somebody new is dressed by the answer
  let known = lab || !!Who.get(); const which = () => Who.ask({ into: $("app"), feel: () => { sfx.pop(1.3); P.vib(18); } }).then(() => { if (known) return; known = true; const l = Mochi.greet(); if (l !== look) { look = P.look = l; tellLook(); } sig = ""; route(); });
  // whoever wins gets something new for the character: a present comes down (gift.js). It is kept at once, whether it is opened or not
  let taken = keep.get("mochiGift") || ""; function gift(m) {
    if (taken === String(m.gift)) return; taken = String(m.gift); if (!lab) keep.set("mochiGift", taken); const kit = import("./gift.js?v=1798834051" + (VER ? "?v=" + VER : "")), from = T(); (known ? Promise.resolve() : which()).then(() => { const it = Mochi.prize({ of: m.of, not: m.not });
    setTimeout(() => kit.then(() => { if (view !== "lob" || !ros || ros.phase !== "over") return; Gift.phone({ it, into: $("app"), look, color: P.color, text: m.co ? "لأنكم فزتوا مع بعض" : "هدية المركز الأول", pt: P.pt, vib: P.vib, snd: wsnd, opened: i => send({ t: "won", it: i }), wear: l => { look = P.look = l; tellLook(); }, done: () => { sig = ""; lobby(); } }); }).catch(e => console.error(e)), Math.max(300, 900 + (m.late || 600) - (T() - from))); });
  }
  let editing = !name || (!lab && !Wardrobe.met()); function route() {
    if (editing && name && me && !me.wait && ros && ros.phase !== "setup" && ros.phase !== "over") { editing = false; sig = ""; P.toast("بدت اللعبة!"); }      // the game does not wait for the wardrobe
    if (!known) { if (me && !me.wait && ros && ros.phase !== "setup" && ros.phase !== "over") Who.close(); else { if (!Who.open) which(); if (editing) { show("who"); return; } } }
    if (editing) { if (view !== "who") { show("who"); dress(); } return; } if (kicked) { show("hold"); $("hold").querySelector("h2").textContent = "طلعتوا من اللعبة"; $("hold").querySelector("p").textContent = "المسوا الشاشة عشان ترجعون"; return; }
    if (!game || !ros) { if (!game && !loading) { end(); show("wait"); } else show("lob"), lobby(); return; }
    const live = ros.phase !== "setup" && ros.phase !== "over"; if (!live) { end(); $("paus").classList.remove("on"); show("lob"); lobby(); if (guard) { guard = false; history.back(); } return; }
    if (!me || me.wait) { end(); show("hold"); $("hold").querySelector(".f").innerHTML = Faces.svg(look, (me && me.color) || "#ffc23d", { mood: "sleep" }); $("hold").querySelector("h2").textContent = "لحظة!"; $("hold").querySelector("p").textContent = "الجولة شغّالة، تدخلون اللي بعدها"; return; }
    show("play"); begin(); const pz = ros.phase === "paused"; $("paus").classList.toggle("on", pz); if (pz) { const b = ros.lead === id; $("p2").style.display = $("p3").style.display = b ? "" : "none"; $("pwhy").textContent = b ? "كلكم واقفين، كمّلوا متى ما بغيتوا" : "أي واحد يقدر يكمّل اللعبة"; }
  }

  function receive(m) {
    if (m.from !== "screen" || (m.to && m.to !== id)) return; const t = T(); seenAt = t; if ($("lost").classList.contains("on")) { $("lost").classList.remove("on"); if (G) hello(true, 1); }
    if (m.t === "seen") return seen(m); if (m.t === "open") { if (NEW(m.game)) { ownAt = t; open(m.game); } else if (OLD[m.game] && !lab && !editing) go(OLD[m.game]); return; }      // the TV is on its way there: so are we
    if (m.t === "game") { if (NEW(m.game)) { if (m.game === game) ownAt = t; else if (!game || t - ownAt > 1500) open(m.game); } else if (lab) { if (game && t - ownAt > 1200) { end(); close(); route(); } } else if (OLD[m.game] && !editing && t - ownAt > (m.game === "home" ? 1200 : 2500) && t - startedAt > 600) go(OLD[m.game]); return; }
    if (m.t === "pong") { const r = t - m.c; if (r < 0 || r > 3000) return; offs.push([r, m.s + r / 2 - t]); if (offs.length > 14) offs.shift(); const b = offs.reduce((x, y) => y[0] < x[0] ? y : x); best = b[0]; off = b[1]; return; }
    if (m.t === "kicked") { kicked = true; end(); route(); return; }
    if (m.t === "roster") { if (m.game !== game) return; ownAt = t; const was = me; ros = m; P.all = m.players; P.phase = m.phase; me = m.players.find(q => q.id === id) || null; P.me = me; if (me) { P.look = look; if (!was || was.color !== me.color) { color(me.color); $("bar").querySelector(".f").innerHTML = Faces.svg(look, me.color); $("bar").querySelector("b").textContent = name; } } if (m.phase === "setup") res = null; route(); if (me && G && G.isOpen && G.me) G.me(me, m); if (!me && !kicked && t - rejoinAt > 1500) { rejoinAt = t; hello(true); } return; }
    if (m.t === "center") { M.center(); if (G && G.center) G.center(); return; } if (m.t === "result") { res = m; P.vib(m.place === 1 ? [60, 60, 60, 60, 160] : 80); if (m.place === 1 && !m.co) sfx.win(); lobby(); if (m.gift) gift(m); return; }
    if (G && G.msg) { if (!G.isOpen && G.early) G.early(m); if (G.isOpen) G.msg(m); }
  }
  let rejoinAt = 0; const NEW = g => !!GAMES[g]; new EventSource("/events").onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } receive(m); };

  // ---------------------------------------------------------------- buttons
  const first = () => { Snd.on(); awake(); if (!game || GAMES[game][3]) M.ask(); }; document.addEventListener("click", first); document.addEventListener("touchend", first, { passive: true });
  skin.tone.button($("ton")).addEventListener("click", () => sfx.pop());
  $("rdy").onclick = () => { fullscreen(); const on = !(me && me.ready); sfx.pop(on ? 1.4 : .9); P.vib(on ? 30 : 12); send({ t: "ready", on, rejoin: true, name, look }); if (me) { me.ready = on; lobby(); } }; $("mine").onclick = () => { editing = true; route(); }; $("snd").onclick = () => { Snd.mute(); lobby(); sfx.pop(); }; $("teamb").onclick = () => { cmd("team"); sfx.pop(); };
  // the phone's own «back», and the swipe from the edge that does the same, throw nobody out of a running game: the first one only says where the pause is
  addEventListener("pointerup", () => { if (guard || !ros || !me || ros.phase === "setup" || ros.phase === "over") return; guard = true; history.pushState({ play: 1 }, ""); }, true);
  addEventListener("popstate", () => { if (!guard) return; guard = false; P.vib(20); P.toast("للوقفة والرجوع اضغطوا الزر اللي فوق", 2600); });
  let sure = 0; $("oth").onclick = () => { P.vib(20); if (sure) { clearTimeout(sure); sure = 0; $("oth").classList.remove("on"); sfx.good(); P.toast("نرجع لقائمة الألعاب", 2500); cmd("home"); return; } sfx.pop(); $("oth").classList.add("on"); P.toast("اضغطوا مرة ثانية ونختار لعبة ثانية", 2600); sure = setTimeout(() => { sure = 0; $("oth").classList.remove("on"); }, 3000); };      // twice, so that nobody does it by accident
  $("lead").onclick = e => { const b = e.target.closest("button"); if (!b) return; sfx.click(); P.vib(10); if (b.dataset.b) cmd(b.dataset.b); else cmd("opt", { o: b.dataset.o, v: JSON.parse(b.dataset.v) }); };
  $("cen").onclick = () => { M.center(); if (G && G.center) G.center(); P.toast("تم التوسيط"); P.vib(25); sfx.click(); }; $("pau").onclick = () => cmd("pause"); $("lay").onclick = () => { const to = !P.lie; hand = to; keep.set(lieKey(), to ? "1" : "0"); fit(); P.vib(20); sfx.pop(to ? 1.3 : .9); P.toast(to ? "امسكوا الجوال بالعرض" : "امسكوا الجوال بالطول", 1400); }; $("p1").onclick = () => cmd("resume"); $("p2").onclick = () => cmd("restart"); $("p3").onclick = () => cmd("menu"); $("hold").onclick = () => { if (kicked) { kicked = false; hello(true); route(); } };
  let tipOff = 0, askedAt = 0, moved = false, quiet = 0; const dead = () => M.denied || !M.need() || (askedAt && T() - askedAt > 900);      // allowed, but this phone sends nothing: play by touch
  $("tip").addEventListener("click", () => { if (dead()) { tipOff = T() + 1e7; $("tip").classList.remove("on"); P.noMotion = true; if (G && G.touch) G.touch(); } });
  $("tip").onclick = () => { if (P.noMotion) return; M.ask().then(() => { if (!askedAt) askedAt = T(); setTimeout(tips, 1000); }); }; function tips() { const live = M.live(); if (live) { moved = true; quiet = 0; } else quiet++; const need = view === "play" && game && GAMES[game][3] && G && G.motion !== false && !(P.lie && P.wide === "ask") && !P.noMotion && !live && (!moved || quiet > 1) && T() > tipOff;      // a short gap of a phone that did move does not cover the game
    $("tip").classList.toggle("on", need); if (need) $("tipt").innerHTML = M.denied ? "الحساسات مقفولة. سكّروا الصفحة وافتحوها من جديد، ولما يسألكم الجوال اضغطوا «سماح».<br><br>أو المسوا هنا والعبوا باللمس." : !dead() ? "عشان اللعبة تحس بحركة جوالكم، المسوا الشاشة واضغطوا «سماح»" : isSecureContext ? "ما نقدر نحس بحركة هذا الجوال. المسوا الشاشة والعبوا باللمس." : "افتحوا الرابط من رمز الشاشة عشان تشتغل الحركة"; }

  // ---------------------------------------------------------------- upkeep
  setInterval(() => { hello(false); if (T() - seenAt > 6000 && (game || view === "play") && !editing) $("lost").classList.add("on"); if (P.noMotion && M.live()) { P.noMotion = false; tipOff = 0; if (G && G.touch) G.touch(); } tips(); }, 1500); setInterval(ping, 2600);
  let last = T(); const loop = () => { requestAnimationFrame(loop); const t = T(), dt = Math.min(.1, (t - last) / 1000); last = t; if (quiet && M.live()) tips(); if (P.wide) gravity(t); if (G && G.isOpen && G.tick && ros && ros.phase !== "paused") { try { G.tick(dt); } catch (e) { console.error(e); } } }; requestAnimationFrame(loop);
  P.name = name; P.look = look; Object.defineProperty(P, "ros", { get: () => ros }); if (NEW(qs.get("g")) && !lab) { seenAt = ownAt = T(); open(qs.get("g")); } route(); hello(false); addEventListener("contextmenu", e => e.preventDefault()); document.addEventListener("gesturestart", e => e.preventDefault()); document.addEventListener("touchmove", e => { if (!(e.target.closest && e.target.closest(".scroll, #lead"))) e.preventDefault(); }, { passive: false });
  window.__pocket = { P, M, game: () => game, view: () => view, G: () => G, ros: () => ros }; return P;
})();
