// What is drawn on the answers of «قضية الليلة», the same on the TV and on the phones: a clock for a time, a colour, a shape, a direction, a little picture.
//   order(q) → in which order the answers stand (numbers and days stay in their order, everything else is mixed) · hasPic(q, i) · pic(g, x, y, s, q, i) draws into a square of side s around x, y · split(q, i) → [small word, big word] or null
import { TAU, INK, disc, poly, star, ink, put, emoji, lin, box } from "./cluedraw.js?v=1798834051";
import { pearl } from "./cluepics.js?v=1798834051";
const COL = { "الحمرا": "#e8413c", "الزرقا": "#2b8cf5", "الخضرا": "#2fae57", "الصفرا": "#ffc23d", "الأحمر": "#e8413c", "الأبيض": "#ffffff", "الأخضر": "#2fae57", "الأزرق": "#2b8cf5" }, WAY = { "الشمال": 0, "الشرق": 1, "الجنوب": 2, "الغرب": 3 }, SHAPE = { "النجمة": 1, "الهلال": 1, "القلب": 1, "المثلث": 1 };
const EMO = {
  "المخبز": "🍞", "البقالة": "🛒", "المدرسة": "🏫", "المكتبة": "📚", "الملعب": "⚽", "خزانة المحطة": "🚂", "باب المنارة": "⛯", "دولاب المكتبة": "📚", "مخزن النادي": "⚽", "صندوق البريد": "📮", "السوق": "🏪", "المنارة": "⛯", "المزرعة": "🐄", "الجسر": "🌉", "الطريق": "🚗", "الرصيف": "⚓", "الجبل": "⛰️",
  "زينة": "🎉", "كتب": "📚", "ألوان": "🎨", "كراسي": "💺", "طحين": "🌾", "المدربين": "🏃", "المحاسبين": "🔢", "الممثلين": "🎭", "المحققين": "🔎", "المعلمين": "📏", "الميناء": "⚓", "المسرح": "🎭", "الباب الكبير": "🏛️", "باب الممثلين": "🎭", "السطح": "🏠", "القبو": "🔦", "الشباك الصغير": "▦", "باب القهوة": "☕", "باب الحديقة": "🌳", "باب المخزن": "📦",
  "مقص": "✂️", "أسنان": "😬", "منقار": "🐦", "نار": "🔥", "المنصة": "🏆", "دكة الاحتياط": "💺", "غرفة الملابس": "👕", "البوفيه": "🍔", "الميكروفون": "🎤", "طاولة الصوت": "🎧", "سلك الهوائي": "📡", "الكهرب": "💡", "شعلة": "🔥", "غيمة": "☁️", "ريحانة": "🌿", "نجمة": "⭐", "فلّة": "🌼",
  "نقصت دلة": "☕", "نقص فانوس": "🏮", "نقص مسند": "💺", "زادت صورة": "🌇", "برج الساعة": "⏰", "برج الحمام": "🐦", "باب السوق": "🏪", "بيت الطين": "🏠", "الراديو": "📻", "القهوة": "☕", "علبة الحلاوة": "🍬", "المنظار": "🔭", "القلعة": "🏰", "الدلة": "☕", "الفانوس": "🏮", "الساعة": "⏰", "الصندوق": "📦",
  "كنز": "💎", "بحر": "🌊", "قمر": "🌙", "فجر": "🌅", "بالعاصفة": "💨", "عند البير": "💧", "عند النخل": "🌴", "فاضي من الأول": "📭", "التلفون": "☎️", "الباب": "🚪", "الشباك": "▦", "داخل الكاس": "🏆", "فوق اللوحة": "📌", "بقفص كوكو": "🐦", "بدرج المكتب": "📂", "كوبين": "☕2", "3 أكواب": "☕3", "4 أكواب": "☕4", "5 أكواب": "☕5",
};
const TIME = /^(\d{1,2}):(\d\d)$/;
export const order = q => { const L = (q.o || []).map((_, i) => i); if (q.f || !q.k && q.o.every(s => /\d/.test(s))) return L; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
export const hasPic = (q, i) => { const t = q.o[i]; return !q.k && (TIME.test(t) || t in COL || t in WAY || t in SHAPE || t in EMO || q.l === "pearl"); };
// «غرفة 201», «النفق الأول»: the word that is the same everywhere small, the other one big
export const split = (q, i) => { if (q.k || hasPic(q, i)) return null; const L = q.o.map(s => s.split(" ")); return L.every(w => w.length === 2 && w[0] === L[0][0]) ? L[i] : null; };
export function pic(g, x, y, s, q, i) {
  const t = q.o[i], m = TIME.exec(t), r = s / 2; g.save(); g.translate(x, y); g.scale(r / 50, r / 50);
  if (m) {
    disc(g, 0, 0, 44, "#fffdf6", 7); g.strokeStyle = INK; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.lineWidth = k % 3 ? 2.5 : 5; g.beginPath(); g.moveTo(Math.sin(a) * 37, -Math.cos(a) * 37); g.lineTo(Math.sin(a) * (k % 3 ? 33 : 29), -Math.cos(a) * (k % 3 ? 33 : 29)); g.stroke(); }
    const h = (+m[1] % 12 + m[2] / 60) * TAU / 12, n = m[2] * TAU / 60, hand = (a, l, w, c) => { g.beginPath(); g.moveTo(-Math.sin(a) * 6, Math.cos(a) * 6); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); ink(g, w, c); }; hand(h, 20, 8, INK); hand(n, 31, 5, "#e8413c"); disc(g, 0, 0, 5, INK, 0);
  } else if (q.l === "pearl") pearl(g, 0, 0, 42, t);
  else if (t in COL) {
    if (q.l === "boat") { poly(g, [[-4, -44], [-4, 10], [-40, 10]], "#fff8ea", 5); poly(g, [[4, -32], [4, 10], [32, 10]], "#fff8ea", 5); g.beginPath(); g.moveTo(-46, 18); g.lineTo(46, 18); g.quadraticCurveTo(38, 42, 20, 42); g.lineTo(-22, 42); g.quadraticCurveTo(-38, 42, -46, 18); g.closePath(); g.fillStyle = COL[t]; g.fill(); ink(g, 6); }
    else { g.beginPath(); g.moveTo(-14, -26); g.bezierCurveTo(-14, -46, 14, -46, 14, -26); ink(g, 8); box(g, -42, -26, 84, 64, 12, COL[t], 6); for (const k of [-22, 22]) { g.beginPath(); g.moveTo(k, -24); g.lineTo(k, 36); ink(g, 4); } disc(g, 0, 4, 6, "#fff4e4", 4); }
  } else if (t in WAY) { disc(g, 0, 0, 44, "#eaf4ff", 6); g.save(); g.rotate(WAY[t] * TAU / 4); poly(g, [[0, -38], [15, 6], [0, -2], [-15, 6]], "#e8413c", 4); poly(g, [[0, 30], [9, 4], [0, -2], [-9, 4]], "#c9d4e8", 3); g.restore(); }
  else if (t in SHAPE) {
    const c = lin(g, 0, -44, 0, 44, ["#ffe27a", "#f0a21e"]); if (t === "النجمة") star(g, 0, 2, 44, c, 6); else if (t === "المثلث") poly(g, [[0, -40], [44, 34], [-44, 34]], c, 6);
    else if (t === "القلب") { g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-60, 0, -42, -44, -18, -38); g.bezierCurveTo(-6, -36, 0, -26, 0, -20); g.bezierCurveTo(0, -26, 6, -36, 18, -38); g.bezierCurveTo(42, -44, 60, 0, 0, 40); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 6); }
    else { g.beginPath(); g.arc(0, 0, 42, -TAU * .33, TAU * .33); g.bezierCurveTo(16, 24, 16, -24, Math.cos(-TAU * .33) * 42, Math.sin(-TAU * .33) * 42); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 6); }
  } else if (EMO[t] === "▦") { box(g, -36, -42, 72, 84, 8, "#8a4f2a", 6); box(g, -26, -32, 52, 64, 4, lin(g, 0, -32, 0, 32, ["#2b4aa0", "#7fb8ff"]), 4); g.beginPath(); g.moveTo(0, -32); g.lineTo(0, 32); g.moveTo(-26, 0); g.lineTo(26, 0); ink(g, 6, "#8a4f2a"); }
  else if (EMO[t] === "⛯") { poly(g, [[6, -33], [50, -48], [50, -16]], "rgba(255,214,90,.75)", 0); poly(g, [[-6, -33], [-50, -48], [-50, -16]], "rgba(255,214,90,.75)", 0); poly(g, [[-13, -22], [13, -22], [20, 42], [-20, 42]], "#fffaf0", 6); g.save(); g.beginPath(); g.moveTo(-13, -22); g.lineTo(13, -22); g.lineTo(20, 42); g.lineTo(-20, 42); g.closePath(); g.clip(); g.fillStyle = "#e8413c"; g.fillRect(-30, -10, 60, 14); g.fillRect(-30, 18, 60, 14); g.restore(); poly(g, [[-13, -22], [13, -22], [20, 42], [-20, 42]], "rgba(0,0,0,0)", 6); box(g, -12, -42, 24, 18, 4, "#ffe27a", 5); poly(g, [[-16, -41], [0, -52], [16, -41]], "#e8413c", 5); }
  else if (EMO[t] && EMO[t].length === 2 && EMO[t][0] === "☕") { const n = +EMO[t][1], L = n < 3 ? [n] : n === 3 ? [1, 2] : n === 4 ? [2, 2] : [2, 3], s = n < 3 ? 50 : n < 5 ? 46 : 38; L.forEach((c, j) => { for (let i = 0; i < c; i++) emoji(g, "☕", (i - (c - 1) / 2) * s, L.length < 2 ? 0 : (j - .5) * s, s); }); }
  else if (EMO[t]) emoji(g, EMO[t], 0, 0, 78); else { g.restore(); return false; }
  g.restore(); return true;
}
void put;
