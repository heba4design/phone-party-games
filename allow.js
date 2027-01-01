// The question for the microphone or the camera on a phone, one for all games. Whoever said no by mistake is asked again:
//   newer Chrome: a button that the browser draws itself (<microphone>, <camera>, <usermedia>). It asks again even after "never allow".
//   iPhone: a request that comes straight out of a tap is asked again, even after "don't allow" on the same page.
//   a browser that does not ask any more: three steps that open it, and the game goes on by itself as soon as it is allowed.
// allow(P, { kind: "mic" | "cam", open, err, why, other, later }) → true (it works) or false (without it)
//   open(): the request itself → true or false; err(): the name of the last error; why: what it is for; other: text of the button for playing without
//   later(): it was allowed after all, with the small button that stays in the bar for those who went on without
const INK = "#2b1206", U = n => "calc(var(--p)*" + n + ")", T = () => performance.now(), ua = typeof navigator === "undefined" ? "" : navigator.userAgent || "";
const APPLE = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), INAPP = /FBAN|FBAV|Instagram|Snapchat|musical_ly|TikTok|Bytedance|Line\/|WhatsApp|; wv\)/i.test(ua) || (APPLE && !/Safari\//.test(ua)), OTHER = (ua.match(/(CriOS|FxiOS|EdgiOS)/) || [])[1];
const K = {
  mic: { perm: "microphone", el: ["HTMLMicrophoneElement", "microphone"], want: { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }, ti: "اسمحوا للمايك", no: "المايك مقفول", again: "رفضتوا بالغلط؟ عادي،<br>نطلبه مرة ثانية", btn: "اطلبوه مرة ثانية", how: "نفتح المايك", name: "الميكروفون", none: ["ما فيه مايك هنا", "هذا المتصفح ما يعطينا المايك"], busy: ["المايك مشغول", "فيه تطبيق ثاني يستخدمه، سكّروه وجرّبوا"], hint: "المايك مقفول، المسوا هنا نطلبه", ic: '<rect x="17" y="4" width="14" height="25" rx="7"/><path d="M10 22c0 18 28 18 28 0M24 36v8M16 44h16"/>' },
  cam: { perm: "camera", el: ["HTMLCameraElement", "camera"], want: { video: { facingMode: { ideal: "environment" } } }, ti: "اسمحوا للكاميرا", no: "الكاميرا مقفولة", again: "رفضتوا بالغلط؟ عادي،<br>نطلبها مرة ثانية", btn: "اطلبوها مرة ثانية", how: "نفتح الكاميرا", name: "الكاميرا", none: ["ما فيه كاميرا هنا", "هذا المتصفح ما يفتح الكاميرا"], busy: ["الكاميرا مشغولة", "فيه تطبيق ثاني يستخدمها، سكّروه وجرّبوا"], hint: "الكاميرا مقفولة، المسوا هنا نطلبها", ic: '<path d="M6 15h8l4-6h12l4 6h8v24H6z"/><circle cx="24" cy="26" r="8"/>' },
};
const own = k => K[k].el[0] in window ? K[k].el[1] : "HTMLUserMediaElement" in window ? "usermedia" : "";
// "granted", "prompt", "denied", or "" when the browser does not tell
export const state = async k => { try { return (await navigator.permissions.query({ name: K[k].perm })).state; } catch (_) { return ""; } };
// how it is opened by hand, when the browser does not ask any more
const steps = k => INAPP ? null : APPLE && OTHER ? ["إعدادات الآيفون", { CriOS: "Chrome", FxiOS: "Firefox", EdgiOS: "Edge" }[OTHER], "شغّلوا " + K[k].name] : APPLE ? ["العلامة جنب عنوان الموقع", "إعدادات موقع الويب", K[k].name + ": سماح"] : ["العلامة جنب عنوان الموقع", "الأذونات", "شغّلوا " + K[k].name];
const CSS = `<style id="alwcss">
.alw{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${U(4.4)};padding:${U(17)} ${U(7)} calc(var(--p)*7 + env(safe-area-inset-bottom));text-align:center;color:#fff4e4;background:var(--me);background-image:linear-gradient(rgba(43,18,6,.66),rgba(43,18,6,.66))}
.alw .i{width:${U(29)};height:${U(29)};flex:none;fill:none;stroke:#ffc23d;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.alw .i .x{stroke:#ff5a45;stroke-width:5}.alw h2{margin:0;font:400 ${U(13.5)}/1.08 var(--display);color:#fff4e4;-webkit-text-stroke:${U(2.6)} ${INK};paint-order:stroke fill}.alw p{margin:0;font:800 ${U(5.8)}/1.5 var(--text);max-width:${U(84)}}.alw p.s{font-size:${U(4.6)};opacity:.86}
.alw .b{width:100%;max-width:${U(80)};flex:none;font:400 ${U(9.4)}/1.05 var(--display);color:${INK};background:#ffc23d;border:${U(1.2)} solid ${INK};border-radius:${U(7)};box-shadow:0 ${U(2.5)} 0 ${INK};padding:${U(5)} ${U(3)} ${U(3.6)}}.alw .b:active{transform:translateY(${U(2)});box-shadow:0 ${U(.5)} 0 ${INK}}.alw .b.g{font-size:${U(7)};background:#e6dacb;padding:${U(4)} ${U(3)} ${U(2.8)}}
.alw .o{flex:none;max-width:100%;background:#ffc23d;border:${U(1.2)} solid ${INK};border-radius:${U(7)};box-shadow:0 ${U(2.5)} 0 ${INK};padding:${U(1.6)} ${U(2)}}.alw .o>*{display:inline-block;font-family:var(--text);font-weight:800;font-size:clamp(16px,${U(6.4)},34px);color:${INK};background-color:#ffc23d;border:0;padding:.55em .7em}
.alw ol{list-style:none;margin:0;padding:0;width:100%;max-width:${U(84)};display:flex;flex-direction:column;gap:${U(2.4)}}.alw li{display:flex;align-items:center;gap:${U(3)};background:var(--card);color:var(--on);border:${U(1)} solid var(--line);border-radius:${U(5.4)};box-shadow:0 ${U(1.6)} 0 var(--drop);padding:${U(2)} ${U(3)};text-align:start;font:800 ${U(5.4)}/1.25 var(--text)}.alw li>b{flex:none;width:${U(9.6)};height:${U(9.6)};border-radius:50%;background:${INK};color:#ffc23d;font:400 ${U(6.6)}/${U(10.6)} var(--display);text-align:center}.alw li>span{flex:1;min-width:0}.alw li>svg{flex:none;width:${U(15)};height:${U(9)}}
.alw .n{animation:alwp 1.1s infinite}@keyframes alwp{50%{transform:scale(1.22)}}.alw .n{transform-box:fill-box;transform-origin:center}
#bar .alb{position:relative;background:#e5322c}#bar .alb svg{fill:none;stroke:#fff4e4;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
</style>`;
const PIC = [
  '<svg viewBox="0 0 60 36"><rect x="1.5" y="8" width="57" height="20" rx="10" fill="#ffe1bf" stroke="#2b1206" stroke-width="3"/><path d="M13 18h22" stroke="#2b1206" stroke-width="3.4" stroke-linecap="round" opacity=".35"/><g class="n"><circle cx="46" cy="18" r="8" fill="#e5322c"/><path d="M42.4 15.4h7.2M42.4 20.6h7.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="44.6" cy="15.4" r="1.9" fill="#fff"/><circle cx="47.6" cy="20.6" r="1.9" fill="#fff"/></g></svg>',
  '<svg viewBox="0 0 60 36"><g fill="none" stroke="#2b1206" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M50 9H22M50 18H22M50 27H22" opacity=".35"/><path class="n" d="M12 11l-7 7 7 7" stroke="#e5322c"/></g></svg>',
  '<svg viewBox="0 0 60 36"><rect x="9" y="6" width="42" height="24" rx="12" fill="#3fc25a" stroke="#2b1206" stroke-width="3"/><circle class="n" cx="21" cy="18" r="8" fill="#fff" stroke="#2b1206" stroke-width="3"/></svg>',
];

let cur = null, pill = null; const on = () => { const s = document.getElementById("stage"); return !s || s.classList.contains("on"); };
const unpill = () => { if (pill) { clearInterval(pill.t); pill.e.remove(); pill = null; } };
export function allow(P, q) {
  if (cur) { if (cur.kind === q.kind) return cur.promise; cur.end(false); } unpill(); const k = K[q.kind], host = document.getElementById("app") || document.body, bar = document.getElementById("bar"); if (!document.getElementById("alwcss")) document.head.insertAdjacentHTML("beforeend", CSS);
  let over = false, res, e = null, mode = "", trying = 0, slow = 0, dog = 0, st = null, tapped = false; const promise = new Promise(r => { res = r; });
  const end = ok => { if (over) return; over = true; clearTimeout(slow); clearInterval(dog); if (st) st.onchange = null; document.removeEventListener("visibilitychange", look); if (e) e.remove(); if (bar) bar.style.zIndex = ""; if (cur && cur.promise === promise) cur = null; res(ok); };
  const without = () => { end(false); if (q.later && on()) remind(P, q); };
  // one card for all states. main: what the big button does
  const put = (m, ti, tx, main, extra = "") => {
    if (over) return; mode = m; if (!e) { e = document.createElement("div"); e.className = "alw"; e.addEventListener("pointerdown", ev => ev.stopPropagation()); host.appendChild(e); if (bar) bar.style.zIndex = 13; }
    const bad = m !== "ask" && m !== "wait", tag = main && !P.rot && own(q.kind); e.innerHTML = (m === "how" ? "" : '<svg class="i" viewBox="0 0 48 48">' + k.ic + (bad ? '<path class="x" d="M7 7l34 34"/>' : "") + "</svg>") + "<h2>" + ti + "</h2>" + (tx ? "<p>" + tx + "</p>" : "") + extra + (main ? tag && m !== "how" ? '<div class="o"></div>' : '<button class="b' + (m === "how" ? " g" : "") + '" data-g>' + main + "</button>" : "") + (q.other && m !== "ask" ? '<button class="b g" data-w>' + q.other + "</button>" : m === "none" ? '<button class="b" data-w>تمام</button>' : "");
    const o = e.querySelector(".o"), g = e.querySelector("[data-g]"), w = e.querySelector("[data-w]"); if (g) g.onclick = () => { tapped = true; go(); }; if (w) w.onclick = without;
    // the button of the browser. What it hands over is not needed: after it the game's own request goes through without a question
    if (o) { const b = document.createElement(tag); b.setAttribute("lang", "ar"); try { b.setConstraints(tag === "usermedia" ? k.want : k.want.audio || k.want.video); } catch (_) {} const got = () => { try { const t = b.track ? [b.track] : b.stream ? b.stream.getTracks() : []; t.forEach(x => x.stop()); } catch (_) {} go(); }; b.addEventListener("track", got); b.addEventListener("stream", got); o.appendChild(b); }
  };
  const more = () => { put("again", k.no, k.again, k.btn); }, how = () => {
    const L = steps(q.kind); try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } catch (_) {}      // the address of the page has to be seen
    if (!L) return put("how", k.no, "افتحوا كاميرا جوالكم وامسحوا رمز الشاشة، عشان تفتح الصفحة بالمتصفح", "جرّبوا مرة ثانية"); put("how", k.how, "جوالكم ما عاد يسأل، افتحوه بثلاث خطوات", "جرّبوا مرة ثانية", "<ol>" + L.map((s, i) => "<li><b>" + (i + 1) + "</b><span>" + s + "</span>" + PIC[i] + "</li>").join("") + '</ol><p class="s">وأول ما تسمحون نكمّل لحالنا</p>');
  };
  async function go() {
    const my = ++trying, tap = tapped, t0 = T(); tapped = false; put("ask", k.ti, q.why || "", "", '<p class="s">إذا طلع لكم طلب، اختاروا «سماح»</p>'); clearTimeout(slow); slow = setTimeout(() => { if (my === trying && !over) put("wait", k.ti, "ما طلع لكم طلب؟", k.btn); }, 7000);
    let ok = false; try { ok = await q.open(); } catch (_) {} if (over || (my !== trying && !ok)) return; clearTimeout(slow); if (ok) return end(true); const why = q.err && q.err() || "", took = T() - t0;
    if (why === "none" || why === "NotFoundError" || why === "DevicesNotFoundError") return INAPP ? how() : put("none", k.none[0], k.none[1], ""); if (/NotReadable|TrackStart|Abort/.test(why)) return put("busy", k.busy[0], k.busy[1], "جرّبوا مرة ثانية");
    // refused. Was there a question at all? An answer that comes at once is the browser's, not the person's
    const s = await state(q.kind); if (over || my !== trying) return; const mute = took < 450; if (own(q.kind) && !P.rot) more(); else if (tap && mute) how(); else if (APPLE || !mute || s !== "denied") more(); else how();
  }
  // allowed in the settings meanwhile, or in the button of the browser: on we go
  const look = async () => { if (over || document.hidden || mode === "ask" || mode === "none") return; if (await state(q.kind) === "granted" && !over && mode !== "ask") go(); };
  dog = setInterval(() => { if (!on()) end(false); else look(); }, 1000); document.addEventListener("visibilitychange", look); if (navigator.permissions) navigator.permissions.query({ name: k.perm }).then(p => { if (over) return; st = p; p.onchange = look; }).catch(() => {});
  cur = { kind: q.kind, promise, end }; if (q.tap) tapped = true; go(); return promise;
}
export const cancel = () => { if (cur) cur.end(false); unpill(); };
// a small red button in the bar over the game: it is still off, a tap asks for it again
export function remind(P, q) {
  unpill(); const bar = document.getElementById("bar"), k = K[q.kind]; if (!bar) return; const e = document.createElement("button"); e.className = "rnd alb"; e.setAttribute("aria-label", k.hint); e.innerHTML = '<svg viewBox="0 0 48 48">' + k.ic + '<path d="M6 6l36 36"/></svg>'; bar.insertBefore(e, document.getElementById("cen") || bar.lastChild);
  const ask = () => { unpill(); allow(P, Object.assign({}, q, { tap: true })).then(ok => { if (ok) q.later(); }); }; e.onclick = ev => { ev.stopPropagation(); ask(); };
  pill = { e, t: setInterval(async () => { if (!on()) return unpill(); if (await state(q.kind) === "granted" && pill && pill.e === e) ask(); }, 1500) };
}
