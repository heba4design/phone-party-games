// Sizes, weights, depths and seconds in words: «5.5 متر», «3,474 كم», «12.4 كيلو», «2,800 طن». A small file of its own, so that the phones need not load the things themselves.
const num = (x, d) => { const v = +(x * (1 + 1e-10)).toFixed(d); return Math.abs(v) >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: d }) : String(v); };
const digits = a => a >= 100 ? 0 : a >= 10 ? 1 : 2;
// unit(v) = { k: how many of the unit are one metre (kilo …), u: its name, d: digits after the point }
const mk = (unit, short) => { const as = (v, m, dec) => { const q = unit(m); return num(v * q.k, dec === undefined ? q.d : dec) + " " + q.u; }; return { unit, as, f: v => as(v, v), short }; };
export const unitOf = m => m >= 1e9 ? { k: 1e-9, u: "مليون كم", d: 2 } : m >= 1000 ? { k: .001, u: "كم", d: digits(m / 1000) } : m >= 1 ? { k: 1, u: "متر", d: digits(m) } : m >= .1 ? { k: 100, u: "سم", d: 0 } : m >= .01 ? { k: 100, u: "سم", d: 1 } : { k: 1000, u: "ملم", d: 1 };
const t = (x, d) => num(x, d);
export const UN = {
  // m: length in metres · kg: weight in kilos · d: depth, always in metres · s: seconds
  m: mk(unitOf, v => v >= 1e9 ? t(v / 1e9, 2) + " مليون" : v >= 1e7 ? t(v / 1e6, 0) + " ألف" : v >= 1000 ? t(v / 1000, 2) + " كم" : v >= 1 ? t(v, 2) + " م" : v >= .01 ? t(v * 100, 1) + " سم" : t(v * 1000, 1) + " ملم"),
  kg: mk(v => v >= 1000 ? { k: .001, u: "طن", d: digits(v / 1000) } : v >= 1 ? { k: 1, u: "كيلو", d: digits(v) } : { k: 1000, u: "غرام", d: v >= .1 ? 0 : v >= .001 ? 1 : 2 }, v => v >= 1000 ? t(v / 1000, 2) + " طن" : v >= 1 ? t(v, 2) + " كيلو" : t(v * 1000, 2) + " غ"),
  d: mk(v => ({ k: 1, u: "متر", d: v < 20 ? 1 : 0 }), v => t(v, 1) + " م"),
  s: mk(() => ({ k: 1, u: "ثانية", d: 1 }), v => t(v, 1) + " ث"),
};
export const fmt = UN.m.f, fmtAs = UN.m.as;
