// The computer's chefs in cook.html: the rival of somebody who plays alone, the missing half of a pair, and whoever lost the connection.
"use strict";
const BOT = {                                            // v: speed, react: seconds before every press, rob: how often it goes after the neighbour's customers, hit: how often it swings the pan, rest: how long it enjoys itself after serving somebody, tug: seconds between pulls
  easy: { v: .66, react: 1.15, rob: .15, hit: .15, rest: 5.5, tug: .6 }, mid: { v: .82, react: .55, rob: .35, hit: .3, rest: 2, tug: .38 }, hard: { v: .97, react: .26, rob: .4, hit: .45, rest: 0, tug: .24 },
};
function walkField(m, x, y) {                            // the direction of the next step towards a place
  const d = Math.hypot(x - m.x, y - m.y); if (d < .9) return d < .12 ? [0, 0] : [(x - m.x) / d, (y - m.y) / d].map(v => v * Math.min(1, d * 3));
  let tx = clamp(Math.floor(x), 0, COLS - 1), ty = clamp(Math.floor(y), 0, ROWS - 1); const f = field(tx, ty), cx = Math.floor(m.x), cy = Math.floor(m.y); let b = null, bs = 1e8;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (isFree(cx + dx, cy + dy) && f[cell(cx + dx, cy + dy)] < bs) { bs = f[cell(cx + dx, cy + dy)]; b = [cx + dx + .5, cy + dy + .5]; }
  if (!b) return [0, 0]; const ex = b[0] - m.x, ey = b[1] - m.y, e = Math.hypot(ex, ey) || 1; return [ex / e, ey / e];
}
function plan(m) {                                       // what to do next: { x, y, k: the action wanted, o: with whom or what }
  const t = m.team, B = BOT[K.opts.level], F = FURN[t], mate = chefs.find(o => o !== m && o.team === t), mine = seated(t).filter(c => !mate || mate.order !== c || !isAi(mate)).sort((a, b) => a.left - b.left), theirs = seated(rival(t)), tail = tailOf(m), seats = freeSeats(t);
  const at = (o, dx, k, extra) => Object.assign({ x: o.x + dx, y: o.y, k, o }, extra), toward = t ? -1 : 1, near = (list, f = o => o) => [...list].sort((a, b) => dist(f(a), m) - dist(f(b), m))[0]; m.order = null;
  if (tail.length) return { x: flip(t, 10.2), y: SEATS[seats[0] || 1] + (seats.length ? 0 : 1.4), k: "go" };
  const rat = mice.find(q => q.team === t && dist(q, m) < 5); if (rat && m.panCd <= 0) return at(rat, 0, "bonk"); if (cat && !cat.flee && dist(cat, m) < 3.5 && m.panCd <= 0) return at(cat, 0, "bonk");
  const thief = m.cross && chefs.find(o => o.team !== t && o.spin <= 0 && o.shield <= 0 && dist(o, m) < 4.5 && ((t ? o.x > COLS - 11 : o.x < 11) || tailOf(o).length)); if (thief && m.panCd <= 0) return at(thief, 0, "bonk");
  const box = things.find(o => o.kind === "box" && o.t > .6 && dist(o, m) < 4); if (box) return { x: box.x, y: box.y, k: "go" };
  const held = m.cross && seated(t).find(c => c.pull > .1 && dist(c, m) < 7); if (held) return { x: flip(t, m.x > 9 && m.x < 19 ? 10.2 : 6.6), y: held.y, k: "hold", o: held };
  const d = dishOf(m.tray);
  if (d) {
    const c = mine.find(q => q.dish === d) || seated(t).find(q => q.dish === d); if (c) { m.order = c; return { x: flip(t, 6.5), y: c.y, k: "serve", o: c }; }
    const w = (m.sneaky ? theirs : []).concat(guests.filter(q => q.st === "walk" && q.y > 1 && q.y < ROWS - 1)).find(q => q.dish === d); if (w) return at(w, t ? .9 : -.9, "serve");
    const s = F.slots.find(q => !q.tray); if (s) return at(s, t ? -1 : 1, "table"); return { x: F.bin.x, y: F.bin.y - 1, k: "bin", o: F.bin };
  }
  if (!m.tray.length) {
    const s = F.slots.find(q => q.tray && mine.some(c => c.dish === dishOf(q.tray))); if (s) return at(s, t ? -1 : 1, "table");
    if (m.sneaky && seats.length) { const c = theirs.filter(q => q.guard <= 0).sort((a, b) => a.left - b.left)[0] || guests.find(q => q.st === "follow" && q.by.team !== t && q.guard <= 0); if (c) return at(c, t ? -1.1 : 1.1, "rob"); }
    const cooking = F.grills.some(q => q.g && q.g.by === m); if (seats.length && (mine.length < 2 || m.eager) && !cooking) { const w = near(guests.filter(c => c.st === "walk" && c.panic <= 0 && c.y > 1 && c.y < ROWS - 1 || c.st === "walk" && !c.panic && c.y > 1 && c.y < ROWS - 1)); if (w) return at(w, t ? 1 : -1, "call"); }
  }
  const bad = F.grills.find(q => q.g && q.g.t >= lv.burn); if (bad) return { x: bad.x, y: 2.6, k: "grill", o: bad };
  const c = mine.find(q => !m.tray.length || m.tray.every(k => DISH[q.dish].need.includes(done(k)))) || (m.tray.length ? null : mine[0]);
  if (!c) { if (m.tray.length && mine.length) { const s = F.slots.find(q => !q.tray); return s ? at(s, t ? -1 : 1, "table") : { x: F.bin.x, y: F.bin.y - 1, k: "bin", o: F.bin }; } const b = things.find(o => o.kind === "box" ); return b ? { x: b.x, y: b.y, k: "go" } : { x: flip(t, 6), y: 6.5, k: "go" }; }
  m.order = c; const need = DISH[c.dish].need, raw = m.tray.find(k => RAW[k]), miss = need.filter(k => !m.tray.includes(k) && !m.tray.some(q => done(q) === k)), hot = miss.find(k => k.endsWith("+"));
  if (raw) { const q = near(F.grills.filter(g => !g.g)); return q ? { x: q.x, y: 2.6, k: "grill", o: q } : { x: flip(t, 5.5), y: 3, k: "go" }; }
  if (hot) { const q = F.grills.find(g => g.g && g.g.k + "+" === hot); if (!q) { const r = F.crates.find(g => done(g.k) === hot); return at(r, t ? -1.05 : 1.05, "crate"); } if (q.g.t >= lv.cook - .6) return { x: q.x, y: 2.6, k: "grill", o: q }; }
  const cold = miss.find(k => !k.endsWith("+")); if (cold) return at(F.crates.find(g => g.k === cold), t ? -1.05 : 1.05, "crate"); const q = F.grills.find(g => g.g && g.g.k + "+" === hot); return q ? { x: q.x, y: 2.6, k: "wait", o: q } : { x: flip(t, 6), y: 5, k: "go" };
}
function botThink(m, dt) {
  const B = BOT[K.opts.level]; m.think -= dt; m.mind = (m.mind || 0) - dt; if (m.mind <= 0) { m.mind = rnd(4, 8); m.sneaky = Math.random() < B.rob; m.eager = Math.random() < .5; m.cross = Math.random() < B.hit; }
  if (m.rest === 1) { m.rest = 0; if (Math.random() < .7) m.idle = B.rest * rnd(.5, 1.2); } if (m.idle > 0) { m.idle -= dt; m.steer = [0, 0]; m.goal = null; return; }
  if (m.think <= 0 || !m.goal) { m.goal = plan(m); m.think = .15; } const q = m.goal; m.steer = walkField(m, q.x, q.y);
  if (bikes.some(b => Math.abs(b.y - m.y) < 4.5 && (b.warn > 0 || (m.y - b.y) * b.dir > -.8) && Math.abs(b.x - m.x) < 1.5 && Math.abs(b.x - m.x) > .85 && (b.x - m.x) * m.steer[0] > 0) && K.opts.level !== "easy") m.steer = [0, 0];
  if (m.x === m.lx && m.y === m.ly && Math.hypot(...m.steer) > .5) { m.stuck = (m.stuck || 0) + dt; if (m.stuck > .6) { m.steer = [rnd(-1, 1), rnd(-1, 1)]; if (m.stuck > 1) m.stuck = 0; } } else m.stuck = 0; m.lx = m.x; m.ly = m.y;
  if (!active(m)) { m.aiCd = B.react; return; } m.aiCd -= dt; if (m.aiCd > 0) return; const c = target(m); if (!c) return;
  if ((c.k === "rob" || c.k === "hold") && c.k === q.k) { act(m); m.aiCd = B.tug * rnd(.8, 1.3); return; }
  if (c.k === "bonk" && !(c.o.p === undefined)) { if (q.k !== "bonk") { m.aiCd = .5; if (Math.random() < B.hit * .6) act(m); return; } }
  if (c.k === q.k && (c.o === q.o || c.k === "crate" && c.o.k === q.o.k) || c.k === "serve" || (c.k === "bonk" && q.k === "bonk")) { act(m); m.aiCd = B.react * rnd(.7, 1.3); m.think = 0; } else if (c.k === "joke" && q.k === "wait" && Math.random() < .3) { act(m); m.aiCd = 1; } else if (q.k === "call" && c.k === "call") { act(m); m.aiCd = B.react; m.think = 0; }
}
