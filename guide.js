// "How to hold the phone" panel for each game's setup screen: an animated picture and three short lines.
// Usage: <script src="guide.js"></script> then holdGuide("archery" | "directions" | "runner" | "tennis" | "slice" | "cars" | "munch" | "cook").
// It is added as one more column on the left of the setup box (#setup .box).
(function () {
  "use strict";
  const CSS = `
  .hg { background: linear-gradient(180deg, rgba(255,255,255,.09), rgba(255,255,255,.03)); border: 1px solid rgba(255,255,255,.14);
    border-radius: 20px; padding: 16px 16px 14px; color: #fff; font-family: "Segoe UI", Tahoma, system-ui, sans-serif; direction: rtl;
    box-shadow: 0 10px 30px rgba(0,0,0,.35); align-self: start; }
  .hg h3 { margin: 0 0 4px; font-size: 18px; display: flex; align-items: center; gap: 8px; }
  .hg .sub { font-size: 12.5px; opacity: .7; margin-bottom: 8px; }
  .hg .stage { height: 190px; border-radius: 14px; background: radial-gradient(circle at 50% 40%, rgba(255,255,255,.1), rgba(0,0,0,.25));
    position: relative; overflow: hidden; perspective: 600px; margin-bottom: 10px; }
  .hg ul { list-style: none; margin: 0; padding: 0; font-size: 13.5px; line-height: 1.6; }
  .hg li { display: flex; gap: 8px; margin-bottom: 6px; align-items: flex-start; }
  .hg li b { color: var(--hgc, #ffd43b); }
  .hg li .n { flex: none; width: 20px; height: 20px; border-radius: 50%; background: var(--hgc, #ffd43b); color: #1a1030;
    font-weight: 900; font-size: 12px; display: flex; align-items: center; justify-content: center; margin-top: 2px; }
  .hg .ph { position: absolute; width: 46px; height: 86px; border-radius: 10px; background: #1b1b24; border: 3px solid #e9e9f2;
    box-shadow: 0 6px 18px rgba(0,0,0,.5); box-sizing: border-box; }
  .hg .ph::before { content: ""; position: absolute; top: 4px; left: 50%; width: 12px; height: 3px; margin-left: -6px; border-radius: 3px; background: #e9e9f2; opacity: .6; }
  .hg .ph .scr { position: absolute; inset: 9px 4px 6px; border-radius: 4px; background: linear-gradient(160deg, #3b2c7a, #1d1440); overflow: hidden; }
  .hg .tv { position: absolute; width: 70px; height: 46px; border: 3px solid #e9e9f2; border-radius: 6px; background: #12101f; }
  .hg .tv::after { content: ""; position: absolute; bottom: -9px; left: 50%; width: 22px; height: 6px; margin-left: -11px; background: #e9e9f2; border-radius: 0 0 4px 4px; }
  .hg .lbl { position: absolute; font-size: 11px; font-weight: 800; opacity: .85; white-space: nowrap; }
  .hg .arr { position: absolute; font-size: 24px; font-weight: 900; color: var(--hgc, #ffd43b); text-shadow: 0 0 10px var(--hgc, #ffd43b); }
  /* archery: point, hold the string, let go */
  @keyframes hgAimAt { 0%,8% { transform: rotate(16deg); } 26%,66% { transform: rotate(-9deg); } 88%,100% { transform: rotate(16deg); } }
  @keyframes hgSight { 0%,8% { transform: translate(56px,6px); } 26%,66% { transform: none; } 88%,100% { transform: translate(56px,6px); } }
  @keyframes hgHold4 { 0%,28% { transform: scale(1); } 32%,56% { transform: scale(.72); fill: #fff; } 60%,100% { transform: scale(1); } }
  @keyframes hgA1 { 0%,2% { opacity: .22; } 6%,16% { opacity: 1; } 22%,100% { opacity: .22; } } @keyframes hgA2 { 0%,24% { opacity: .22; } 28%,37% { opacity: 1; } 43%,100% { opacity: .22; } } @keyframes hgA3 { 0%,45% { opacity: .22; } 49%,57% { opacity: 1; } 63%,100% { opacity: .22; } } @keyframes hgA4 { 0%,65% { opacity: .22; } 69%,77% { opacity: 1; } 83%,100% { opacity: .22; } }
  /* directions: a quick flick each way, then back to the middle */
  @keyframes hgFlick { 0%,8% { transform: translate(0,0); } 12% { transform: translate(0,-38px); } 20%,28% { transform: translate(0,0); }
    32% { transform: translate(48px,0); } 40%,48% { transform: translate(0,0); } 52% { transform: translate(0,38px); } 60%,68% { transform: translate(0,0); }
    72% { transform: translate(-48px,0); } 80%,100% { transform: translate(0,0); } }
  /* runner: four big areas under the two thumbs */
  @keyframes hgLeft { 0%,4% { filter: none; } 6%,12% { filter: brightness(1.5); } 16%,100% { filter: none; } } @keyframes hgRight { 0%,26% { filter: none; } 28%,34% { filter: brightness(1.5); } 38%,100% { filter: none; } }
  @keyframes hgUp { 0%,50% { filter: none; } 52%,58% { filter: brightness(1.4); } 62%,100% { filter: none; } } @keyframes hgDown { 0%,74% { filter: none; } 76%,84% { filter: brightness(1.4); } 88%,100% { filter: none; } }
  @keyframes hgRun { 0%,6% { transform: none; } 12%,26% { transform: translateX(-21px); } 33%,50% { transform: none; } 57% { transform: translateY(-26px); } 65%,74% { transform: none; } 80%,88% { transform: translateY(9px) scaleY(.6); } 94%,100% { transform: none; } }
  /* tennis: swing the phone like a racket */
  /* slice: point, hold, move, let go */
  @keyframes hgPoint { 0%,12% { transform: rotate(-26deg); } 50%,62% { transform: rotate(26deg); } 92%,100% { transform: rotate(-26deg); } }
  @keyframes hgCut { 0%,12% { stroke-dashoffset: 150; opacity: 1; } 50%,66% { stroke-dashoffset: 0; opacity: 1; } 76%,100% { stroke-dashoffset: 0; opacity: 0; } }
  @keyframes hgHold { 0%,8% { transform: scale(1); } 12%,50% { transform: scale(.8); background: #fff; } 54%,100% { transform: scale(1); } }
  @keyframes hgHalf { 0%,56% { transform: none; opacity: 1; } 78%,92% { transform: translate(10px, 46px) rotate(24deg); opacity: 0; } 93% { transform: none; opacity: 0; } 100% { opacity: 1; } }
  @keyframes hgFoe { 0%,100% { transform: translate(0,0); } 30% { transform: translate(-26px,14px); } 60% { transform: translate(8px,30px); } 80% { transform: translate(-18px,4px); } }
  /* cars and munch: the phone sideways, a thumb on the round stick */
  @keyframes hgStick { 0%,10%,100% { transform: translate(0,0); } 20%,30% { transform: translate(0,-13px); } 42%,54% { transform: translate(-13px,-3px); } 66%,78% { transform: translate(13px,-3px); } 90% { transform: translate(0,0); } }
  @keyframes hgDrive { 0%,10%,100% { transform: translate(0,0); } 20%,30% { transform: translate(0,-12px); } 42%,54% { transform: translate(-52px,-12px) rotate(-12deg); } 66%,78% { transform: translate(52px,-12px) rotate(12deg); } 90% { transform: translate(0,0); } }
  @keyframes hgSwing { 0%,100% { transform: rotate(-70deg); } 45% { transform: rotate(-70deg); } 62% { transform: rotate(60deg); } 75% { transform: rotate(60deg); } }
  `;
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);

  const phone = (x, y, extra, inner) => `<div class="ph" style="left:${x}px;top:${y}px;${extra || ""}"><div class="scr">${inner || ""}</div></div>`;
  // the phone held sideways: the round stick on the left, the game's buttons on the right
  const pad = buttons => `<div style="position:absolute;left:50%;top:12px;width:176px;height:86px;margin-left:-88px">
      <div class="ph" style="left:0;top:0;width:176px;height:86px;border-radius:14px"><div class="scr" style="inset:4px 8px;background:#43200e">
        <i style="position:absolute;left:8px;top:50%;width:56px;height:56px;margin-top:-28px;border-radius:50%;background:#150803;border:3px solid #7a4a30;box-sizing:border-box"></i>
        <i style="position:absolute;left:23px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:50%;background:#ff4fa3;animation:hgStick 5s ease-in-out infinite"></i>${buttons}</div></div>
      <i style="position:absolute;left:-13px;top:34px;width:26px;height:44px;border-radius:13px;background:#e8b48a"></i><i style="position:absolute;right:-13px;top:34px;width:26px;height:44px;border-radius:13px;background:#e8b48a"></i></div>`;
  const btn = (r, t, w, h, c) => `<i style="position:absolute;right:${r}px;top:${t}px;width:${w}px;height:${h}px;border-radius:7px;background:${c}"></i>`;
  const GUIDES = {
    archery: {
      icon: "", color: "#ffc23d", sub: "الجوال هو القوس: أشّر، شدّ، وأفلت",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><rect x="66" y="8" width="108" height="66" rx="8" fill="#6cc3f2" stroke="#fff4e4" stroke-width="4"/><path d="M68 60h104v10a4 4 0 0 1-4 4H72a4 4 0 0 1-4-4z" fill="#6bb84e"/><path d="M108 82h24" stroke="#fff4e4" stroke-width="5" stroke-linecap="round"/>
          <g><circle cx="98" cy="42" r="17" fill="#f6f3ec"/><circle cx="98" cy="42" r="13" fill="#30323c"/><circle cx="98" cy="42" r="9.500" fill="#2f94e4"/><circle cx="98" cy="42" r="6" fill="#ea3b3b"/><circle cx="98" cy="42" r="2.800" fill="#ffd23b"/></g>
          <g style="animation:hgSight 4s ease-in-out infinite" fill="none" stroke="#ff4f6d" stroke-width="3"><circle cx="98" cy="42" r="9"/><path d="M98 28v7M98 49v7M84 42h7M105 42h7"/></g></svg>
        <div style="position:absolute;left:50%;top:98px;width:46px;height:86px;margin-left:-23px;transform-origin:50% 100%;animation:hgAimAt 4s ease-in-out infinite">${phone(0, 0, "", `<svg viewBox="0 0 32 65" style="position:absolute;inset:0;width:100%;height:100%"><rect width="32" height="65" fill="#43200e"/><path d="M3 24C9 13 23 13 29 24" fill="none" stroke="#ff4f6d" stroke-width="3" stroke-linecap="round"/><path d="M3 24L16 24L29 24" fill="none" stroke="#fff4e4" stroke-width="1"><animate attributeName="d" dur="4s" repeatCount="indefinite" keyTimes="0;.3;.56;.6;1" values="M3 24L16 24L29 24;M3 24L16 24L29 24;M3 24L16 42L29 24;M3 24L16 24L29 24;M3 24L16 24L29 24"/></path><circle cx="16" cy="42" r="8" fill="#ffc23d" style="transform-origin:16px 42px;animation:hgHold4 4s infinite"/></svg>`)}</div>`,
      steps: ["امسك الجوال <b>مثل الريموت وأعلاه للشاشة</b>، وعلامتك تمشي وين ما أشّرت.", "<b>اضغط الوتر مطوّل</b> لين تمتلي الدائرة. إذا طوّلت يدك ترجف!", "<b>أفلت إصبعك</b> والسهم ينطلق للمكان اللي عليه العلامة بالضبط."],
    },
    directions: {
      icon: "", color: "#ffc23d", sub: "نفضة سريعة باتجاه السهم، وارجع للوسط",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%" fill="#ffc23d"><path style="animation:hgA1 4s infinite" d="M120 4l17 19h-10v14h-14V23h-10z"/><path style="animation:hgA2 4s infinite" d="M226 95l-19-17v10h-14v14h14v10z"/><path style="animation:hgA3 4s infinite" d="M120 186l17-19h-10v-14h-14v14h-10z"/><path style="animation:hgA4 4s infinite" d="M14 95l19-17v10h14v14H33v10z"/></svg>
        <div style="position:absolute;left:50%;top:50%;width:46px;height:86px;margin:-43px 0 0 -23px;animation:hgFlick 4s ease-in-out infinite">${phone(0, 0, "", '<div style="position:absolute;inset:0;background:#43200e"></div><div style="position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border-radius:50%;background:#ff7a1a"></div>')}</div>`,
      steps: ["امسك الجوال <b>مثل الريموت وأعلاه للشاشة</b>.", "لما يطلع السهم: <b>انفض الجوال بسرعة</b> باتجاهه. نفضة صغيرة من المعصم تكفي.", "<b>رجّع يدك للوسط</b> وانتظر السهم اللي بعده. الرجعة ما تنحسب عليك."],
    },
    runner: {
      icon: "", color: "#ff4fa3", sub: "الجوال بالعرض: أربع مناطق كبيرة تحت إبهاميكم",
      art: `<div style="position:absolute;left:50%;top:12px;width:176px;height:86px;margin-left:-88px">
          <div class="ph" style="left:0;top:0;width:176px;height:86px;border-radius:14px"><div class="scr" style="inset:4px 7px;background:#150803;direction:ltr">
            <i style="position:absolute;left:0;top:0;width:33px;height:100%;background:#ff4fa3;border-radius:7px;animation:hgLeft 4s infinite"></i><i style="position:absolute;left:35px;top:0;width:42px;height:100%;background:#ff4fa3;border-radius:7px;animation:hgRight 4s infinite"></i>
            <i style="position:absolute;right:0;top:0;width:76px;height:54%;background:#ffd43b;border-radius:7px;animation:hgUp 4s infinite"></i><i style="position:absolute;right:0;bottom:0;width:76px;height:43%;background:#35d6f0;border-radius:7px;animation:hgDown 4s infinite"></i>
            <svg viewBox="0 0 156 72" style="position:absolute;inset:0;width:100%;height:100%"><path d="M22 27v18L10 36zM48 27v18l12-9z" fill="#fff"/><path d="M118 9l11 11h-6v9h-10v-9h-6z" fill="#2b1206"/><path d="M118 64l-11-10h6v-9h10v9h6z" fill="#06262e"/></svg></div></div>
          <i style="position:absolute;left:-13px;top:34px;width:26px;height:44px;border-radius:13px;background:#e8b48a"></i><i style="position:absolute;right:-13px;top:34px;width:26px;height:44px;border-radius:13px;background:#e8b48a"></i></div>
        <svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><path d="M78 190L104 114H136L162 190Z" fill="#241044"/><path d="M112 114L104 190M128 114L136 190" stroke="#ff4fa3" stroke-width="2"/>
          <g style="animation:hgRun 4s infinite"><circle cx="120" cy="152" r="7" fill="#fff"/><rect x="113" y="160" width="14" height="16" rx="6" fill="#ff4fa3"/></g></svg>`,
      steps: ["امسكوا الجوال <b>بالعرض</b> بالإيدين. ما يحتاج تطالعونه: <b>الشاشة كلها أزرار</b>.", "<b>الإبهام اليسار</b> للسهمين: كل ضغطة تنقل ممر.", "<b>الإبهام اليمين</b>: <b>الأصفر فوق قفز</b>، و<b>الأزرق تحت انزلاق</b>. نفس ألوان الحواجز على الشاشة."],
    },
    slice: {
      icon: "", color: "#ffc23d", sub: "الجوال ريموت: أشّر، اضغط، حرّك، وأفلت",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><path d="M62 24H178L188 92H52Z" fill="#f0384a" stroke="#2f8f3a" stroke-width="7" stroke-linejoin="round"/>
          <path d="M120 24H178L188 92H120Z" fill="#f0384a" stroke="#2f8f3a" stroke-width="7" stroke-linejoin="round" style="transform-origin:150px 60px;animation:hgHalf 4s infinite"/>
          <g style="animation:hgFoe 4s ease-in-out infinite"><circle cx="96" cy="48" r="11" fill="#7a2cff"/><circle cx="92" cy="46" r="3.6" fill="#fff"/><circle cx="100" cy="46" r="3.6" fill="#fff"/></g>
          <path d="M120 10V104" stroke="#fff" stroke-width="4" stroke-dasharray="150" style="animation:hgCut 4s infinite"/></svg>
        <div style="position:absolute;left:50%;top:108px;width:46px;height:86px;margin-left:-23px;transform-origin:50% 100%;animation:hgPoint 4s ease-in-out infinite">${phone(0, 0, "", '<div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:#ff4fa3;animation:hgHold 4s infinite"></div>')}</div>`,
      steps: ["امسك الجوال <b>مثل الريموت وأعلاه للشاشة</b>، والدائرة تروح وين ما أشّرت.", "<b>اضغط الزر مطوّل</b> عند طرف الشكل، وحرّك الجوال للطرف الثاني.", "<b>أفلت</b> والليزر يقص. اختر وقت يكون المخلوق بعيد عن الخط!"],
    },
    cars: {
      icon: "", color: "#ffc23d", sub: "الجوال بالعرض، والسيارة تمشي مع إبهامك",
      art: pad(btn(36, 8, 24, 24, "#ffc23d") + btn(6, 8, 24, 24, "#1f9cf0") + btn(6, 38, 54, 28, "#e0362c")) + `
        <svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><path d="M66 190L98 112H142L174 190Z" fill="#50545f"/><path d="M120 118V190" stroke="#fff4e4" stroke-width="4" stroke-dasharray="10 9"/>
          <g style="animation:hgDrive 5s ease-in-out infinite;transform-origin:120px 168px"><rect x="103" y="150" width="34" height="32" rx="9" fill="#ff4fa3"/><rect x="109" y="155" width="22" height="10" rx="4" fill="#9fdcf2"/><rect x="98" y="156" width="7" height="13" rx="3" fill="#17120f"/><rect x="135" y="156" width="7" height="13" rx="3" fill="#17120f"/></g></svg>`,
      steps: ["امسكوا الجوال <b>بالعرض</b>، وحطّوا إبهامكم على <b>الدائرة</b>.", "ادفعوها <b>لقدام تمشي</b>، <b>يمين ويسار تلف</b>، و<b>لورا</b> فرامل ورجوع.", "الإبهام الثاني: <b>نيترو</b> و<b>تفحيط</b> و<b>السلاح</b>. وتقدرون تبدّلون مكان المقبض يمين أو يسار."],
    },
    cook: {
      icon: "", color: "#ffc23d", sub: "الجوال بالعرض: مقبض وزر واحد",
      art: pad(btn(6, 8, 54, 59, "#2f9e44")) + `
        <svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><rect x="30" y="122" width="70" height="56" rx="12" fill="#ffd3bd"/><rect x="140" y="122" width="70" height="56" rx="12" fill="#c6e6fb"/><rect x="100" y="122" width="40" height="56" fill="#6f7f8f"/><path d="M120 128v10M120 146v10M120 164v10" stroke="#ffe066" stroke-width="4"/><rect x="30" y="122" width="70" height="9" rx="4" fill="#ff5238"/><rect x="140" y="122" width="70" height="9" rx="4" fill="#2b9bff"/>
          <g style="animation:hgDrive 5s ease-in-out infinite;transform-origin:120px 152px" stroke="#2b1206" stroke-width="3"><rect x="109" y="152" width="22" height="18" rx="8" fill="#fff"/><circle cx="120" cy="146" r="9" fill="#f3c08f"/><path d="M112 139v-11h16v11z" fill="#fff"/></g></svg>`,
      steps: ["امسكوا الجوال <b>بالعرض</b>، وحرّكوا الشيف <b>بالدائرة</b>.", "<b>زر واحد</b> يتغيّر لحاله حسب اللي قدامكم: خذ، اشوِ، قدّم، أو نادِ الزبون.", "للخطف: قربوا من زبون الجار واضغطوا الزر <b>بسرعة</b> لين تشدّونه. وإذا شدّوا زبونكم، اضغطوا ورجّعوه!"],
    },
    hands: {
      icon: "", color: "#ffc23d", head: "طريقة وضع الكاميرا", sub: "الجوال على الطاولة تحت الشاشة، وأنتم قدامه",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 170H240" stroke="#7a4a30" stroke-width="3"/><path d="M52 124L236 34V166Z" fill="#ffc23d" opacity=".14"/>
          <rect x="6" y="30" width="66" height="44" rx="5" fill="#150803" stroke="#fff4e4" stroke-width="3"/><path d="M39 74v8M26 82h26" stroke="#fff4e4" stroke-width="4"/><circle cx="39" cy="50" r="9" fill="#ff7a1a"/><path d="M34 48h2M42 48h2M35 54h8" stroke="#150803" stroke-width="2.6"/>
          <rect x="14" y="132" width="56" height="38" rx="4" fill="#7a4a30"/><rect x="38" y="94" width="17" height="38" rx="4" fill="#1b1b24" stroke="#fff4e4" stroke-width="2.5" transform="rotate(-8 46 113)"/><circle cx="51" cy="101" r="3" fill="#3ddc84"/>
          ${[[142, "#ff5238", 0], [200, "#2b9bff", .7]].map(([x, c, d]) => `<g stroke="${c}" stroke-width="8"><circle cx="${x}" cy="72" r="11" fill="${c}" stroke="none"/><path d="M${x} 88v36M${x} 124l-11 44M${x} 124l11 44M${x} 96l15 16"/><g style="transform-origin:${x}px 96px;animation:hgPoint 2.6s ease-in-out ${d}s infinite"><path d="M${x} 96l-20-18"/><g stroke="#fff4e4" stroke-width="5"><path d="M${x - 24} 72l-3-12M${x - 19} 70l2-13M${x - 28} 77l-9-6"/><circle cx="${x - 22}" cy="75" r="6" fill="#fff4e4" stroke="none"/></g></g></g>`).join("")}</svg>`,
      steps: ["سنّدوا الجوال <b>تحت الشاشة</b> وكاميرته الخلفية عليكم، أو استخدموا كاميرا الكمبيوتر.", "وقفوا على بعد <b>متر إلى مترين</b>، والإضاءة قدامكم مو وراكم.", "ارفعوا أيديكم <b>قدام صدوركم</b>. لاعبين؟ كل واحد في نصه من الصورة."],
    },
    munch: {
      icon: "", color: "#ffc23d", sub: "الجوال بالعرض، واللاعب يركض مع إبهامك",
      art: pad(btn(6, 8, 54, 22, "#ffc23d") + btn(6, 36, 54, 30, "#1f9cf0")) + `
        <svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%" stroke-linecap="round" stroke-linejoin="round"><rect x="26" y="112" width="188" height="72" rx="14" fill="#8ed06a"/><rect x="32" y="112" width="34" height="18" rx="6" fill="#2f8f3a"/><rect x="174" y="112" width="34" height="18" rx="6" fill="#2f8f3a"/><path d="M196 184v-28a10 10 0 0 1 20 0" fill="none"/>
          <g style="animation:hgDrive 5s ease-in-out infinite;animation-delay:.35s;transform-origin:120px 160px"><g transform="translate(-34 6)"><circle cx="120" cy="156" r="15" fill="#7c4ddb"/><path d="M108 145l-4-7M118 141v-8M129 143l4-8" stroke="#7c4ddb" stroke-width="5"/><circle cx="115" cy="152" r="4.5" fill="#fff"/><circle cx="126" cy="152" r="4.5" fill="#fff"/><circle cx="117" cy="152" r="2.2" fill="#2b1206"/><circle cx="128" cy="152" r="2.2" fill="#2b1206"/><path d="M113 163h13" stroke="#2b1206" stroke-width="3"/></g></g>
          <g style="animation:hgDrive 5s ease-in-out infinite;transform-origin:120px 158px"><circle cx="106" cy="157" r="11" fill="#c79a5e"/><path d="M116 168v9M125 168v9" stroke="#2b1206" stroke-width="5"/><rect x="111" y="150" width="19" height="21" rx="8" fill="#ff4fa3"/><circle cx="121" cy="141" r="11" fill="#f6c9a4"/><path d="M110 140c0-14 22-14 22 0-6-5-16-5-22 0z" fill="#3a2114"/><circle cx="118" cy="143" r="1.7" fill="#2b1206"/><circle cx="125" cy="143" r="1.7" fill="#2b1206"/></g></svg>`,
      steps: ["امسكوا الجوال <b>بالعرض</b>، وادفعوا <b>الدائرة</b> بإبهامكم لأي جهة تبونها.", "<b>الزر الأزرق</b> انطلاقة سريعة إذا قرّب الوحش، ويرجع بعد 3 ثواني.", "<b>الزر الأصفر</b> للسلاح اللي بالصندوق. إذا الجوال <b>ينبض</b> فيه وحش قريب، وإذا انمسكت <b>حرّك المقبض بسرعة</b>!"],
    },
    tennis: {
      icon: "", color: "#ffc23d", sub: "جوال يصير المضرب، وجوال ثاني يصير الكاميرا",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 168H240" stroke="#7a4a30" stroke-width="3"/><path d="M46 112L232 40V168H46Z" fill="#ffc23d" opacity=".13"/>
          <rect x="6" y="22" width="60" height="40" rx="5" fill="#150803" stroke="#fff4e4" stroke-width="3"/><path d="M36 26v32M10 42h52" stroke="#35a86b" stroke-width="2"/><path d="M26 68h20" stroke="#fff4e4" stroke-width="4"/>
          <rect x="22" y="132" width="34" height="36" rx="4" fill="#7a4a30"/><rect x="34" y="92" width="16" height="40" rx="4" fill="#1b1b24" stroke="#fff4e4" stroke-width="2.5" transform="rotate(-7 42 112)"/><circle cx="48" cy="99" r="3" fill="#3ddc84"/>
          <g stroke="#ff4f93" stroke-width="8"><circle cx="164" cy="72" r="11" fill="#ff4f93" stroke="none"/><path d="M164 88v36M164 124l-13 42M164 124l14 42M164 96l19 16"/></g>
          <g style="transform-origin:164px 96px;animation:hgSwing 2.4s cubic-bezier(.5,0,.3,1) infinite"><path d="M164 96L164 66" stroke="#ff4f93" stroke-width="8"/><rect x="156" y="26" width="17" height="38" rx="4" fill="#1b1b24" stroke="#fff4e4" stroke-width="2.5"/><path d="M160 34h9M160 42h9M160 50h9M164.500 31v26" stroke="#ff4f93" stroke-width="1.6"/></g></svg>
        <div class="lbl" style="left:14px;top:172px">الكاميرا جنب الشاشة</div><div class="lbl" style="right:36px;top:172px">المضرب بيدكم</div>`,
      steps: ["<b>جوال المضرب</b>: امسكوه من تحت مثل يد المضرب، وأرجحوه عشان تضربون.", "<b>جوال الكاميرا</b> (اختياري): سنّدوه جنب الشاشة، والكاميرا الخلفية مقابلكم على بعد مترين إلى ثلاثة.", "ما عندكم إلا جوال واحد؟ خلّوه كاميرا، و<b>يدكم تصير المضرب</b>."],
    },
  };

  // cols: the box's own column template (e.g. "270px 1fr"); the guide's column is added after it.
  window.holdGuide = function (kind, cols) {
    const g = GUIDES[kind]; if (!g) return;
    const box = document.querySelector("#setup .box"); if (!box) return;
    const el = document.createElement("div");
    el.className = "hg"; el.style.setProperty("--hgc", g.color);
    el.innerHTML = `<h3><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="var(--hgc)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6.500" y="2" width="11" height="20" rx="2.800"/><path d="M10.500 18.500h3"/></svg>${g.head || "طريقة مسك الجوال"}</h3><div class="sub">${g.icon ? g.icon + " " : ""}${g.sub}</div><div class="stage">${g.art}</div>` +
      "<ul>" + g.steps.map((s, i) => `<li><span class="n">${i + 1}</span><span>${s}</span></li>`).join("") + "</ul>";
    box.appendChild(el);
    // one more column on the left (the box is right-to-left, so the last column is the leftmost)
    const fit = () => {
      if (innerWidth > 1150) {
        box.style.gridTemplateColumns = (cols || "260px 1fr") + " 280px";
        box.style.maxWidth = "1400px"; el.style.display = "";
      } else { box.style.gridTemplateColumns = ""; box.style.maxWidth = ""; }
    };
    fit(); addEventListener("resize", fit);
  };
})();
