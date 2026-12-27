// كُلوا بعد!: what the TV and the phones both know: the courses, the names of the bites, the plates and how a heap is built up
export const SETS = [
  { id: "start", name: "المقبلات", big: "قرص الجبن", n: ["السمبوسة", "الفلافل", "ورق العنب", "الكبة", "الخيار", "الزيتون"] },
  { id: "lunch", name: "الغدا", big: "الدجاجة الكاملة", n: ["الفخذ", "البطاطس", "الذرة", "الكباب", "الطماطم", "الجزر"] },
  { id: "fruit", name: "الفواكه", big: "البطيخة", n: ["الفراولة", "الموز", "البرتقال", "العنب", "الكمثرى", "التفاح"] },
  { id: "sweet", name: "الحلى", big: "الكيكة", n: ["اللقيمات", "البقلاوة", "الكنافة", "الدونات", "المعمول", "التمر"] },
  { id: "snack", name: "السهرة", big: "سطل الفشار", n: ["الفشار", "البسكوت", "الشوكولاتة", "الفول السوداني", "الحلاوة", "الكب كيك"] },
];
export const BIG = 6, HEAVY = 4, RAD = [.52, .64, .76, .88], MOST = 34, SHEET = { w: 7, h: 5, px: 170 };
const RINGS = [[.21], [.2, .37], [.2, .41], [.2, .4, .58]], STEP = .145, memo = {};
// place i on a plate of this size: [x, y, z, turn]. A flat floor of bites first, then smaller floors, then a shaky tower
export function slots(size) {
  if (memo[size]) return memo[size]; const L = []; let y = .06; for (let f = 0; L.length < 60; f++, y += STEP) { const R = RINGS[size].map(r => r - f * .1).filter(r => r > .06); L.push([Math.sin(f * 2.3) * .02 * f, y, Math.cos(f * 1.7) * .02 * f, f * 1.9]); R.forEach((r, k) => { const n = Math.max(3, Math.floor(6.283 * r / .205)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + f * .7 + k * .5; L.push([Math.cos(a) * r, y + (k ? -.02 : 0), Math.sin(a) * r, a * 2.4 + i]); } }); } return memo[size] = L;
}
export const weight = L => L.reduce((s, k) => s + (k === BIG ? HEAVY : 1), 0);
