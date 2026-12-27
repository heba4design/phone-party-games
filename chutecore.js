// The fall: height in metres after t seconds, the same on the TV and on the phones.
export const TOP = 2000, V = 146, BLIND = 700, LATE = 120; const T1 = 1.6;
export const high = t => t <= 0 ? TOP : t < T1 ? TOP - .5 * V / T1 * t * t : Math.max(0, TOP - .5 * V * T1 - V * (t - T1));
export const GROUND = T1 + (TOP - .5 * V * T1) / V;
export const brave = h => h < LATE ? 0 : Math.max(1, Math.round(10 * Math.pow(Math.max(0, 1 - (h - LATE) / 1450), 1.7)));
export const land = d => d < 1 ? 6 : d < 2.15 ? 4 : d < 3.3 ? 2 : 0;
