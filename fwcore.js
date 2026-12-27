// The rules of الثعلب التايه, without any picture: used by the game, by the hints and by the program that makes the levels.
// # wall  . floor  (space) nothing  S start  E exit  * date  abc keys  ABC doors  o box  w water (a box fills it)  _ plate  G gate of the plates
// s switch  g gate (shut)  h gate (open)  ~ ice  ^v<> wind  123 magic doors  % crumbling  ! spikes  @ swap  f flag
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];                     // 0 up, 1 right, 2 down, 3 left
export function parse(map) {
  const h = map.length, w = Math.max(...map.map(r => r.length)), L = { w, h, t: new Array(w * h).fill(" "), start: 0, exit: 0, dates: [], keys: [], boxes: [], crumb: {}, water: {}, ports: {}, plates: [], flags: [], sw: [], nc: 0, nw: 0 }, P = {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = map[y][x] || " "; const i = y * w + x; if (c === "S") { L.start = i; c = "."; } else if (c === "E") L.exit = i; else if (c === "*") { L.dates.push(i); c = "."; } else if ("abc".includes(c)) { L.keys.push([i, "abc".indexOf(c)]); c = "."; } else if (c === "o") { L.boxes.push(i); c = "."; } else if (c === "%") L.crumb[i] = L.nc++; else if (c === "w") L.water[i] = L.nw++; else if ("123".includes(c)) { (P[c] = P[c] || []).push(i); } else if (c === "_") L.plates.push(i); else if (c === "f") { L.flags.push(i); c = "."; } else if (c === "s") L.sw.push(i); L.t[i] = c; }
  for (const c in P) { L.ports[P[c][0]] = P[c][1]; L.ports[P[c][1]] = P[c][0]; } return L;
}
export const init = L => ({ p: L.start, k: 0, g: 0, c: 0, f: 0, s: 0, b: [...L.boxes] });      // place, keys, dates (got), crumbled, filled water, switch, boxes
export const copy = s => ({ p: s.p, k: s.k, g: s.g, c: s.c, f: s.f, s: s.s, b: s.b.length ? [...s.b] : s.b });
export const held = (L, s, p = s.p) => L.plates.length > 0 && L.plates.some(q => q === p || s.b.includes(q));
export function solid(L, s, i, box) {                                    // may somebody (or a box) not enter?
  const c = L.t[i]; if (c === "#" || c === undefined) return true; if (c === "A" || c === "B" || c === "C") return box || !(s.k & (1 << "ABC".indexOf(c))); if (c === "G") return !held(L, s); if (c === "g") return !s.s; if (c === "h") return !!s.s; if (box && (c === "E" || c === "1" || c === "2" || c === "3" || c === "%" || c === " " || "^v<>".includes(c) || c === "s" || c === "@")) return true; return false;
}
export const hole = (L, s, i) => { const c = L.t[i]; return c === " " || c === "%" && !!(s.c & (1 << L.crumb[i])) || c === "w" && !(s.f & (1 << L.water[i])); };
// one press: gives what happens, in order; s is changed. null = nothing moves (a bump), ev[].dead = fell
export function move(L, s, d) {
  const ev = [], step = (dir, push) => {
    const x = s.p % L.w + DX[dir], y = (s.p / L.w | 0) + DY[dir]; if (x < 0 || y < 0 || x >= L.w || y >= L.h) return 0; const n = y * L.w + x; if (solid(L, s, n)) return 0; const bi = s.b.indexOf(n);
    if (bi >= 0) { if (!push) return 0; const bx = x + DX[dir], by = y + DY[dir], m = by * L.w + bx; if (bx < 0 || by < 0 || bx >= L.w || by >= L.h || solid(L, s, m, true) || s.b.includes(m)) return 0; s.b[bi] = m; const e = { k: "push", b: n, to: m }; ev.push(e); if (L.t[m] === "w" && !(s.f & (1 << L.water[m]))) { s.f |= 1 << L.water[m]; s.b.splice(bi, 1); e.fill = 1; } }
    const old = s.p; if (L.t[old] === "%") { s.c |= 1 << L.crumb[old]; ev.push({ k: "crumb", i: old }); } s.p = n; ev.push({ k: "go", to: n, d: dir }); const t = L.t[n]; if (hole(L, s, n)) { ev.push({ k: "fall", i: n, dead: 1 }); return 3; }
    L.keys.forEach(q => { if (q[0] === n && !(s.k & (1 << q[1]))) { s.k |= 1 << q[1]; ev.push({ k: "key", i: n, c: q[1] }); } }); const gi = L.dates.indexOf(n); if (gi >= 0 && !(s.g & (1 << gi))) { s.g |= 1 << gi; ev.push({ k: "date", i: n, n: gi }); } if (t === "s") { s.s ^= 1; ev.push({ k: "switch", i: n }); } if (t === "@") ev.push({ k: "swap", i: n }); if (t === "E") { ev.push({ k: "exit" }); return 3; } return t === "~" ? 2 : 1;
  };
  let r = step(d, true); if (!r) return null; let guard = 0;
  while (r && r !== 3 && guard++ < 60) { const t = L.t[s.p]; if (t === "~" && r === 2) { r = step(d, false); if (r && r !== 3) ev[ev.length - 1].slide = 1; if (r) ev.forEach((e, i) => { if (e.k === "go" && i) e.slide = 1; }); continue; } const w = "^>v<".indexOf(t); if (w >= 0) { d = w; r = step(w, false); ev.push({ k: "wind", d: w }); if (r === 1 && "^>v<".includes(L.t[s.p])) continue; if (r === 2) continue; if (L.ports[s.p] === undefined) break; } if (L.ports[s.p] !== undefined && r !== 0) { const to = L.ports[s.p]; s.p = to; ev.push({ k: "port", to }); break; } break; }
  return ev;
}
const id = (L, s) => s.p + "|" + s.k + "|" + s.g + "|" + s.c + "|" + s.f + "|" + s.s + "|" + (s.b.length > 1 ? [...s.b].sort((a, b) => a - b).join() : s.b.length ? s.b[0] : "");
// shortest way out. all: with every date. from: the present state. Gives { path: [d…], len, turns, seen } or null
export function solve(L, q = {}) {
  const full = (1 << L.dates.length) - 1, from = copy(q.from || init(L)); if (!q.all) from.g = full; const Q = [[from, null, -1, 0]], seen = new Set([id(L, from)]), max = q.max || 120000; for (let h = 0; h < Q.length; h++) {
    const it = Q[h], s = it[0]; if (L.t[s.p] === "E") { if (!q.all || s.g === full) { const path = []; let n = it; while (n[1]) { path.push(n[2]); n = n[1]; } path.reverse(); let turns = 0; for (let i = 1; i < path.length; i++) if (path[i] !== path[i - 1]) turns++; return { path, len: path.length, turns, seen: seen.size, end: s }; } continue; }
    if (seen.size > max) return null; for (let d = 0; d < 4; d++) { const n = copy(s), ev = move(L, n, d); if (!ev || ev[ev.length - 1].dead || ev.some(e => e.dead)) continue; if (!q.all) n.g = full; const k = id(L, n); if (seen.has(k)) continue; seen.add(k); Q.push([n, it, d, it[3] + 1]); }
  } return null;
}
