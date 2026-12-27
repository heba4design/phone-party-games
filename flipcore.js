// What a pancake does, the same on the phone (where it is thrown) and on the TV (computer players).
export const GR = 7.4, CEIL = { hi: 4.6, lo: 3.3 }, COOK = .165, GOOD = [.62, 1.04], BURN = 1.32;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// power 0 … 1 → how high (metres above the pan), how long, how many half turns (always an odd number: it comes down on the other side), does it stick to the ceiling
export function toss(power, tilt, ceil) { const h = .55 + Math.pow(cl(power, 0, 1), 1.15) * 4.75, s = h > ceil ? 1 : 0, top = Math.min(h, ceil), T = 2 * Math.sqrt(2 * top / GR), dx = cl(cl(tilt, -.6, .6) * 1.5 + (Math.random() - .5) * .34 * Math.sqrt(top), -1, 1); return { h: Math.round(top * 10) / 10, T, n: top < 1.7 ? 1 : top < 3.4 ? 3 : 5, dx, s }; }
export const height = (o, t) => { const k = t / o.T; return o.h * (1 - (2 * k - 1) ** 2); };
export const caught = (dx, px) => { const d = Math.abs(dx - px); return d < .17 ? "mid" : d < .46 ? "ok" : "miss"; };
export const stage = v => v < GOOD[0] ? 0 : v <= GOOD[1] ? 1 : v <= BURN ? 2 : 3;
export const airPts = h => Math.max(1, Math.round(h * 2));
export const plate = (a, b) => { const x = [stage(a), stage(b)]; return x[0] === 1 && x[1] === 1 ? { p: 10, w: "ذهبية!" } : x.includes(3) ? { p: 1, w: "فحم!" } : x.includes(0) ? { p: 3, w: "نيّة شوي" } : { p: 6, w: "محمّرة" }; };
const HEX = [[0, [255, 241, 204]], [.62, [246, 190, 92]], [.86, [226, 140, 44]], [1.06, [160, 88, 32]], [1.34, [62, 38, 26]], [1.8, [30, 22, 20]]];
export const tint = v => { let i = 0; while (i < HEX.length - 2 && v > HEX[i + 1][0]) i++; const [a, p] = HEX[i], [b, q] = HEX[i + 1], k = cl((v - a) / (b - a), 0, 1); return p.map((c, j) => Math.round(c + (q[j] - c) * k)); };
