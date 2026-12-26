// Comparing typed Arabic words the way people read them
const loose = s => String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/[ؤ]/g, "و").replace(/[ئ]/g, "ي").replace(/ء/g, "").replace(/ة/g, "ه").replace(/ظ/g, "ض").replace(/[گڭک]/g, "ك").replace(/ی/g, "ي").replace(/چ/g, "ج").replace(/پ/g, "ب").replace(/ڤ/g, "ف").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\u0621-\u064Aa-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const tok = w => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w).replace(/[اه]$/, "ه");
export const norm = s => loose(s).split(" ").filter(Boolean).map(tok);
export const join = s => norm(s).join("");
export function dist(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
// word: "سيارة|موتر": 2 right, 1 close, 0 no
export function judge(text, word) {
  const t = norm(text), all = t.join(""); if (!all) return 0; let r = 0;
  for (const w of String(word).split("|")) {
    const k = norm(w), one = k.join(""); if (all === one) return 2;
    if (t.length > k.length && t.length < k.length + 4) for (let i = 0; i + k.length <= t.length; i++) if (t.slice(i, i + k.length).join("") === one) return 2;
    if (dist(all, one) <= (one.length >= 8 ? 2 : one.length >= 4 ? 1 : 0)) r = 1; else if (k.length > 1 && k.some(x => x.length > 3 && t.includes(x))) r = 1;
  }
  return r;
}
// single letters for the boxes; spaces stay
export const letters = w => [...String(w).split("|")[0].replace(/[\u064B-\u0652\u0640]/g, "")];
export const ABC = [..."ابتجحخدرزسشصطعفقكلمنهوي"];
