// Glasses on a tray, the same rules on the phone (which decides) and on the TV (computer players).
// Places are parts of the tray's radius: x to the right, y away from the one who carries it.
const G = 6.6;
export function makeTray() {
  const T = { cups: [], r: .18, wind: 0, grip: 1 };
  T.spots = n => { const out = []; if (n === 1) return [[0, 0]]; const inner = n <= 6 ? 0 : n <= 8 ? 1 : 3, ring = n - inner, rad = n <= 3 ? .34 : n <= 5 ? .46 : .6; for (let i = 0; i < inner; i++) out.push(inner === 1 ? [0, 0] : [Math.cos(i * 2.094 + .5) * .24, Math.sin(i * 2.094 + .5) * .24]); for (let i = 0; i < ring; i++) { const a = i * Math.PI * 2 / ring + .3; out.push([Math.cos(a) * rad, Math.sin(a) * rad]); } return out; };
  T.fill = n => { T.r = n <= 4 ? .2 : n <= 6 ? .18 : n <= 8 ? .165 : .15; T.cups = T.spots(n).map(([x, y], i) => ({ x, y, vx: 0, vy: 0, hop: 0, vh: 0, edge: 0, id: i, ph: i * 1.7 })); };
  T.add = () => { if (T.cups.length >= 11) return false; T.cups.push({ x: 0, y: 0, vx: 0, vy: 0, hop: .5, vh: 0, edge: 0, id: 20 + Math.random(), ph: 3 }); return true; };
  // sx, sy: how far the right side and the far side hang down (sine). Returns the glasses that went over the rim
  T.step = (dt, sx, sy) => {
    const gone = [], n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, L = T.cups;
    for (let s = 0; s < n; s++) {
      for (const c of L) {
        if (c.hop > 0 || c.vh > 0) { c.vh -= 9 * h; c.hop += c.vh * h; if (c.hop <= 0) { c.hop = 0; c.vh = 0; } }
        const ax = G * (sx + T.wind), ay = G * sy, a = Math.hypot(ax, ay), v = Math.hypot(c.vx, c.vy), air = c.hop > .01, stick = G * .085 * T.grip, slide = G * .055 * T.grip;
        if (!air && v < .03 && a < stick) c.vx = c.vy = 0; else { c.vx += ax * h; c.vy += ay * h; const w = Math.hypot(c.vx, c.vy); if (!air && w > 1e-4) { const k = Math.max(0, 1 - slide * h / w) * Math.exp(-.75 * h); c.vx *= k; c.vy *= k; } }
        c.x += c.vx * h; c.y += c.vy * h;
        // the rim holds a slow glass, but not when the tray hangs too far
        const d = Math.hypot(c.x, c.y), lim = 1 - T.r * .92; if (d > lim) { const nx = c.x / d, ny = c.y / d, out = c.vx * nx + c.vy * ny, push = ax * nx + ay * ny; if (!c.over && (out > 1.05 || push > G * .25 / (.6 + .4 * T.grip))) c.over = true; if (c.over) { if (d > 1.02) { c.gone = true; continue; } if (out < .35) { c.vx += nx * 2.4 * h; c.vy += ny * 2.4 * h; } } else { c.x = nx * lim; c.y = ny * lim; if (out > 0) { c.vx -= nx * out * 1.25; c.vy -= ny * out * 1.25; } } c.edge = Math.min(1, c.edge + h * 6); } else { c.edge = Math.max(0, c.edge - h * 5); c.over = false; }
      }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .001, m = T.r * 2; if (d < m) { const k = (m - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; const rv = ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / d; if (rv < 0) { const q = rv * .62 / d; a.vx += dx * q; a.vy += dy * q; b.vx -= dx * q; b.vy -= dy * q; if (rv < -.25) T.clink = Math.max(T.clink || 0, -rv); } } }
    }
    T.cups = L.filter(c => { if (c.gone) gone.push(c); return !c.gone; }); return gone;
  };
  // a knock: everything hops and slides a little. fx, fy: where to
  T.bump = (p, fx = 0, fy = 0) => { for (const c of T.cups) { const a = Math.random() * 6.28, k = p * (.35 + Math.random() * .45); c.vx += Math.cos(a) * k * .8 + fx * p; c.vy += Math.sin(a) * k * .8 + fy * p; c.vh = Math.max(c.vh, p * 1.5); } };
  T.worst = () => T.cups.reduce((m, c) => Math.max(m, Math.hypot(c.x, c.y)), 0);
  return T;
}
