// "How to hold the phone" panel for each game's setup screen: an animated picture and three short lines.
// Usage: <script src="guide.js"></script> then holdGuide("archery" | "directions" | "runner" | "maze" | "tennis" | "whack").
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
  /* archery: aim like a laser, hold the red button */
  @keyframes hgAim { 0%,100% { transform: rotate(-90deg) translateY(0) rotateZ(0deg); } 25% { transform: rotate(-96deg); } 50% { transform: rotate(-86deg); } 75% { transform: rotate(-92deg); } }
  @keyframes hgLaser { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-6deg); } 50% { transform: rotate(4deg); } 75% { transform: rotate(-2deg); } }
  @keyframes hgPress { 0%,40% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,60,60,.8); } 60%,85% { transform: scale(.85); box-shadow: 0 0 0 10px rgba(255,60,60,0); } 100% { transform: scale(1); } }
  /* directions: a quick flick each way, then back to the middle */
  @keyframes hgFlick { 0%,8% { transform: translate(0,0); } 12% { transform: translate(0,-38px); } 20%,28% { transform: translate(0,0); }
    32% { transform: translate(48px,0); } 40%,48% { transform: translate(0,0); } 52% { transform: translate(0,38px); } 60%,68% { transform: translate(0,0); }
    72% { transform: translate(-48px,0); } 80%,100% { transform: translate(0,0); } }
  @keyframes hgFlickArrow { 0%,8% { content: "⬆"; opacity: 1; } 20% { opacity: 0; } 28% { content: "➡"; opacity: 1; } 40% { opacity: 0; } 48% { content: "⬇"; opacity: 1; } 60% { opacity: 0; } 68% { content: "⬅"; opacity: 1; } 80%,100% { opacity: 0; } }
  /* runner: steer like a wheel, thumb on jump */
  @keyframes hgSteer { 0%,100% { transform: rotate(0deg); } 20%,35% { transform: rotate(-24deg); } 55%,70% { transform: rotate(24deg); } }
  @keyframes hgLane { 0%,100% { left: 50%; } 20%,35% { left: 22%; } 55%,70% { left: 78%; } }
  @keyframes hgJump { 0%,80%,100% { transform: scale(1); } 88% { transform: scale(.75); } }
  /* maze: a flat tray, tilt it and the ball rolls */
  @keyframes hgTray { 0%,100% { transform: rotateX(50deg) rotateY(0deg); } 20% { transform: rotateX(38deg) rotateY(0deg); } 40% { transform: rotateX(50deg) rotateY(16deg); }
    60% { transform: rotateX(62deg) rotateY(0deg); } 80% { transform: rotateX(50deg) rotateY(-16deg); } }
  @keyframes hgBall { 0%,100% { left: 50%; top: 50%; } 20% { left: 50%; top: 18%; } 40% { left: 82%; top: 50%; } 60% { left: 50%; top: 82%; } 80% { left: 18%; top: 50%; } }
  /* tennis: swing the phone like a racket */
  /* whack: point at the hole like a remote, then a quick jab down */
  @keyframes hgWhack { 0%,100% { transform: rotate(0) rotateX(50deg); } 20%,27% { transform: rotate(-24deg) rotateX(50deg); } 32% { transform: rotate(-24deg) translateY(12px) rotateX(72deg); } 38%,55% { transform: rotate(-24deg) rotateX(50deg); }
    66%,71% { transform: rotate(24deg) rotateX(50deg); } 76% { transform: rotate(24deg) translateY(12px) rotateX(72deg); } 82%,90% { transform: rotate(24deg) rotateX(50deg); } }
  @keyframes hgMole { 0%,20%,40%,62%,82%,100% { transform: translateY(14px); } 26%,31% { transform: translateY(0); } 70%,75% { transform: translateY(0); } }
  /* slice: point, hold, move, let go */
  @keyframes hgPoint { 0%,12% { transform: rotate(-26deg); } 50%,62% { transform: rotate(26deg); } 92%,100% { transform: rotate(-26deg); } }
  @keyframes hgCut { 0%,12% { stroke-dashoffset: 150; opacity: 1; } 50%,66% { stroke-dashoffset: 0; opacity: 1; } 76%,100% { stroke-dashoffset: 0; opacity: 0; } }
  @keyframes hgHold { 0%,8% { transform: scale(1); } 12%,50% { transform: scale(.8); background: #fff; } 54%,100% { transform: scale(1); } }
  @keyframes hgHalf { 0%,56% { transform: none; opacity: 1; } 78%,92% { transform: translate(10px, 46px) rotate(24deg); opacity: 0; } 93% { transform: none; opacity: 0; } 100% { opacity: 1; } }
  @keyframes hgFoe { 0%,100% { transform: translate(0,0); } 30% { transform: translate(-26px,14px); } 60% { transform: translate(8px,30px); } 80% { transform: translate(-18px,4px); } }
  /* cars: both hands on the phone, turning it like a wheel */
  @keyframes hgWheel { 0%,100% { transform: rotate(0deg); } 22%,36% { transform: rotate(-32deg); } 60%,76% { transform: rotate(32deg); } }
  @keyframes hgCar { 0%,100% { transform: translateX(0) rotate(0deg); } 22%,36% { transform: translateX(-52px) rotate(-12deg); } 60%,76% { transform: translateX(52px) rotate(12deg); } }
  @keyframes hgSwing { 0%,100% { transform: rotate(-70deg); } 45% { transform: rotate(-70deg); } 62% { transform: rotate(60deg); } 75% { transform: rotate(60deg); } }
  `;
  const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);

  const phone = (x, y, extra, inner) => `<div class="ph" style="left:${x}px;top:${y}px;${extra || ""}"><div class="scr">${inner || ""}</div></div>`;
  const GUIDES = {
    archery: {
      icon: "🏹", color: "#ffb347", sub: "الجوال هو القوس: أعلاه يصوّب مثل الليزر",
      art: `<div class="tv" style="left:22px;top:60px"><div style="position:absolute;inset:8px 22px;border-radius:50%;background:radial-gradient(circle,#ffd43b 22%,#ff6b6b 23% 45%,#4dabf7 46% 70%,#fff 71%)"></div></div>
        <div class="lbl" style="left:28px;top:122px">التلفزيون</div>
        <div style="position:absolute;left:96px;top:83px;width:110px;height:2px;transform-origin:right center;background:repeating-linear-gradient(90deg,#ff4d6d 0 6px,transparent 6px 10px);animation:hgLaser 3s ease-in-out infinite"></div>
        <div style="position:absolute;left:200px;top:40px;width:46px;height:86px;transform-origin:50% 50%;animation:hgAim 3s ease-in-out infinite">${phone(0, 0, "", '<div style="position:absolute;left:50%;top:55%;width:24px;height:24px;margin:-12px;border-radius:50%;background:#ff3c3c;animation:hgPress 2.4s infinite"></div>')}</div>
        <div class="lbl" style="left:186px;top:150px">أعلى الجوال ← للشاشة</div>`,
      steps: ["امسكي الجوال بالطول و<b>وجّهي أعلاه للشاشة</b> كأنه ليزر.", "حرّكي معصمك <b>بهدوء</b> عشان تحرّكين علامة التصويب.", "<b>اضغطي الزر الأحمر مطوّلاً</b> للشد، وأفلتيه عشان تطلقين."],
    },
    directions: {
      icon: "🧭", color: "#c084fc", sub: "حركة سريعة وقصيرة، وبعدها ارجعي للوسط",
      art: `<div style="position:absolute;left:50%;top:50%;width:46px;height:86px;margin:-43px 0 0 -23px;animation:hgFlick 4s ease-in-out infinite">${phone(0, 0)}</div>
        <div class="arr" style="left:50%;top:6px;transform:translateX(-50%)">⬆</div><div class="arr" style="left:50%;bottom:4px;transform:translateX(-50%)">⬇</div>
        <div class="arr" style="right:18px;top:50%;transform:translateY(-50%)">➡</div><div class="arr" style="left:18px;top:50%;transform:translateY(-50%)">⬅</div>`,
      steps: ["امسكي الجوال بالطول و<b>أعلاه للشاشة</b>.", "لما يطلع سهم: <b>حرّكي الجوال بسرعة</b> باتجاهه (مثل نفضة صغيرة).", "<b>ارجعي للوسط</b> قبل الحركة اللي بعدها. فيه زر «توسيط» لو انحرفت."],
    },
    runner: {
      icon: "🏃", color: "#ff4fa3", sub: "مثل مقود السيارة: ميّلي يمين ويسار",
      art: `<div style="position:absolute;left:16px;right:16px;bottom:14px;height:26px;display:flex;gap:4px">
          <div style="flex:1;border-radius:6px;background:rgba(255,255,255,.08)"></div><div style="flex:1;border-radius:6px;background:rgba(255,255,255,.08)"></div><div style="flex:1;border-radius:6px;background:rgba(255,255,255,.08)"></div></div>
        <div style="position:absolute;bottom:18px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:#ff4fa3;box-shadow:0 0 12px #ff4fa3;animation:hgLane 4s ease-in-out infinite"></div>
        <div style="position:absolute;left:50%;top:22px;width:46px;height:86px;margin-left:-23px;transform-origin:50% 90%;animation:hgSteer 4s ease-in-out infinite">${phone(0, 0, "", '<div style="position:absolute;left:50%;bottom:6px;width:26px;height:26px;margin-left:-13px;border-radius:50%;background:#ff4fa3;animation:hgJump 1.6s infinite;font-size:8px;display:flex;align-items:center;justify-content:center;font-weight:900">قفز</div>')}</div>`,
      steps: ["امسكي الجوال <b>بالطول وقدامك</b> بالإيدين.", "<b>ميّليه يمين ويسار</b> مثل المقود عشان تنتقلين بين الممرات.", "<b>«قفز»</b> فوق الأصفر ومرتين للشقلبة، و<b>«انزلاق»</b> تحت الأزرق."],
    },
    maze: {
      icon: "🌀", color: "#3bc9db", sub: "الجوال صينية مسطحة والكرة تتدحرج عليها",
      art: `<div style="position:absolute;left:50%;top:50%;width:84px;height:130px;margin:-65px 0 0 -42px;transform-style:preserve-3d;animation:hgTray 6s ease-in-out infinite">
          <div class="ph" style="left:0;top:0;width:84px;height:130px;border-radius:14px"><div class="scr" style="background:repeating-linear-gradient(90deg,transparent 0 18px,rgba(59,201,219,.5) 18px 20px),repeating-linear-gradient(0deg,transparent 0 22px,rgba(59,201,219,.5) 22px 24px),#13233a">
            <div style="position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#3bc9db);box-shadow:0 0 8px #3bc9db;animation:hgBall 6s ease-in-out infinite"></div></div></div></div>`,
      steps: ["امسكي الجوال <b>مسطّح والشاشة لفوق</b> مثل الصينية.", "<b>ميّليه لقدام ولورا ويمين ويسار</b>، والكرة تتدحرج بنفس الاتجاه.", "ميلان خفيف يعني بطيء، وميلان أكثر يعني أسرع. «توسيط» يصفّر الوضعية."],
    },
    whack: {
      icon: "🔨", color: "#ff922b", sub: "الجوال مطرقتك: أشّري فيه على الحفرة ودقّيه لتحت",
      art: `<div style="position:absolute;left:50%;top:22px;width:150px;height:44px;margin-left:-75px;display:flex;justify-content:space-around">
          <div style="width:40px;height:30px;border-radius:50%;background:#2a1709;position:relative;overflow:hidden"><div style="position:absolute;left:10px;top:4px;width:20px;height:24px;border-radius:10px 10px 4px 4px;background:#a47148;animation:hgMole 4s infinite"></div></div>
          <div style="width:40px;height:30px;border-radius:50%;background:#2a1709;position:relative;overflow:hidden"><div style="position:absolute;left:10px;top:4px;width:20px;height:24px;border-radius:10px 10px 4px 4px;background:#ffe066;animation:hgMole 4s 1.8s infinite"></div></div></div>
        <div style="position:absolute;left:50%;top:78px;width:84px;height:100px;margin-left:-42px;transform-origin:50% 100%;animation:hgWhack 4s ease-in-out infinite">
          <div class="ph" style="left:0;top:0;width:84px;height:100px;border-radius:14px"><div class="scr"></div></div></div>`,
      steps: ["امسكي الجوال <b>مثل الريموت وأعلاه موجّه للشاشة</b>.", "<b>أشّري فيه</b> على الحفرة اللي طلع منها المخلوق، والمطرقة تروح مكان ما تأشّرين. «توسيط» يرجعها للنص.", "<b>دقّي الجوال لتحت بسرعة</b> عشان تضربين — أو <b>اضغطي زر «اضربي»</b> في جوالك. أول وحدة تضرب تاخذ النقطة!"],
    },
    slice: {
      icon: "", color: "#ffc23d", sub: "الجوال ريموت: أشّري، اضغطي، حرّكي، وأفلتي",
      art: `<svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><path d="M62 24H178L188 92H52Z" fill="#f0384a" stroke="#2f8f3a" stroke-width="7" stroke-linejoin="round"/>
          <path d="M120 24H178L188 92H120Z" fill="#f0384a" stroke="#2f8f3a" stroke-width="7" stroke-linejoin="round" style="transform-origin:150px 60px;animation:hgHalf 4s infinite"/>
          <g style="animation:hgFoe 4s ease-in-out infinite"><circle cx="96" cy="48" r="11" fill="#7a2cff"/><circle cx="92" cy="46" r="3.6" fill="#fff"/><circle cx="100" cy="46" r="3.6" fill="#fff"/></g>
          <path d="M120 10V104" stroke="#fff" stroke-width="4" stroke-dasharray="150" style="animation:hgCut 4s infinite"/></svg>
        <div style="position:absolute;left:50%;top:108px;width:46px;height:86px;margin-left:-23px;transform-origin:50% 100%;animation:hgPoint 4s ease-in-out infinite">${phone(0, 0, "", '<div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:#ff4fa3;animation:hgHold 4s infinite"></div>')}</div>`,
      steps: ["امسكي الجوال <b>مثل الريموت وأعلاه للشاشة</b>، والدائرة تروح مكان ما تأشّرين.", "<b>اضغطي الزر مطوّل</b> عند طرف الشكل، وحرّكي الجوال للطرف الثاني.", "<b>أفلتي</b> والليزر يقص. اختاري وقت يكون المخلوق بعيد عن الخط!"],
    },
    cars: {
      icon: "", color: "#ffc23d", sub: "الجوال بالعرض هو المقود",
      art: `<div style="position:absolute;left:50%;top:14px;width:130px;height:66px;margin-left:-65px;animation:hgWheel 4s ease-in-out infinite">
          <div class="ph" style="left:0;top:0;width:130px;height:66px;border-radius:13px"><div class="scr" style="inset:4px 8px;background:#43200e"><i style="position:absolute;left:5px;bottom:5px;width:24px;height:30px;border-radius:6px;background:#e0362c"></i><i style="position:absolute;right:5px;bottom:5px;width:24px;height:30px;border-radius:6px;background:#27b35a"></i><i style="position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-16px;border-radius:50%;border:4px solid #ffc23d"></i></div></div>
          <i style="position:absolute;left:-15px;top:18px;width:24px;height:36px;border-radius:12px;background:#e8b48a"></i><i style="position:absolute;right:-15px;top:18px;width:24px;height:36px;border-radius:12px;background:#e8b48a"></i></div>
        <svg viewBox="0 0 240 190" style="position:absolute;inset:0;width:100%;height:100%"><path d="M76 190L98 112H142L164 190Z" fill="#50545f"/><path d="M120 120V190" stroke="#fff4e4" stroke-width="4" stroke-dasharray="12 10"/>
          <g style="animation:hgCar 4s ease-in-out infinite;transform-origin:120px 168px"><rect x="103" y="146" width="34" height="32" rx="9" fill="#ff4fa3"/><rect x="109" y="151" width="22" height="10" rx="4" fill="#9fdcf2"/><rect x="98" y="152" width="7" height="13" rx="3" fill="#17120f"/><rect x="135" y="152" width="7" height="13" rx="3" fill="#17120f"/><rect x="98" y="168" width="7" height="12" rx="3" fill="#17120f"/><rect x="135" y="168" width="7" height="12" rx="3" fill="#17120f"/></g></svg>`,
      steps: ["امسكي الجوال <b>بالعرض بإيدينك الثنتين</b> ولفّيه مثل المقود.", "الإبهام اليمين: <b>بنزين</b> وفوقه نيترو. اليسار: <b>فرامل ورجوع</b> وفوقه السلاح.", "<b>بنزين مع فرامل وأنتِ تلفّين = تفحيط!</b> وتقدرين تخلّين البنزين لحاله من جوالك."],
    },
    tennis: {
      icon: "🎾", color: "#3ddc84", sub: "جوال مضرب في يدك + جوال كاميرا مسنود قدامك",
      art: `<div style="position:absolute;left:40px;top:30px;width:46px;height:86px;transform-origin:50% 100%;animation:hgSwing 2.4s cubic-bezier(.5,0,.3,1) infinite">${phone(0, 0)}</div>
        <div class="lbl" style="left:30px;top:150px">المضرب بيدك</div>
        <div style="position:absolute;right:46px;top:44px">${phone(0, 0, "transform:rotate(90deg)", '<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,#3ddc84 0 5px,transparent 6px)"></div>')}</div>
        <div style="position:absolute;right:66px;top:110px;width:6px;height:44px;background:#e9e9f2;border-radius:3px"></div>
        <div class="lbl" style="right:22px;top:160px">الكاميرا الخلفية تشوفكم</div>`,
      steps: ["<b>جوال المضرب</b>: امسكيه من تحت مثل يد المضرب، وأرجحيه عشان تضربين.", "<b>جوال الكاميرا</b>: سنديه على بعد 2 إلى 3 متر، و<b>الكاميرا الخلفية</b> تكون مقابلتكم.", "لاعبتين: الكاميرا تقسم الصورة نصين وتقرّب على كل وحدة لحالها."],
    },
  };

  // cols: the box's own column template (e.g. "270px 1fr"); the guide's column is added after it.
  window.holdGuide = function (kind, cols) {
    const g = GUIDES[kind]; if (!g) return;
    const box = document.querySelector("#setup .box"); if (!box) return;
    const el = document.createElement("div");
    el.className = "hg"; el.style.setProperty("--hgc", g.color);
    el.innerHTML = `<h3>📱 طريقة مسك الجوال</h3><div class="sub">${g.icon ? g.icon + " " : ""}${g.sub}</div><div class="stage">${g.art}</div>` +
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
