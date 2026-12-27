// Experiments calculated in advance: sim() lets a little world run and writes down every movement; the game shows it afterwards as slowly, as often and as far as it likes.
// A thing: { s: shapes, at, turn, fix, kin, den, rest, fric, v, w, flat, ccd, drag, rub, born, joint }
//   s     [["box", w, h, d, at?, turn?] | ["ball", r, at?] | ["can", r, h, at?, turn?] | ["hull", [[x, y, z] …]]], sizes as they are seen (not halves)
//   fix   does not move · kin(t) → [x, y, z, rx, ry, rz]: moves as told · flat: stays in its plane (no z) · born: comes into the world at this second
//   joint { at: [x, y, z], axis: [0, 0, 1], len }: hangs on this place like a pendulum
export const HZ = 60;
const quat = ([x, y, z]) => { const a = Math.cos(x / 2), b = Math.cos(y / 2), c = Math.cos(z / 2), d = Math.sin(x / 2), e = Math.sin(y / 2), f = Math.sin(z / 2); return { x: d * b * c + a * e * f, y: a * e * c - d * b * f, z: a * b * f + d * e * c, w: a * b * c - d * e * f }; };

export function tinker(R) {
  const nap = () => new Promise(r => setTimeout(r, 0));
  // o: secs, g, done(state) → true when nothing more will happen, alive() · returns { n, N, P (7 numbers a thing a step), hits: [{ t, i, f, x, y, z }], secs }
  async function sim(L, o = {}) {
    const W = new R.World({ x: 0, y: -(o.g || 11), z: 0 }), dt = 1 / HZ, n = Math.round((o.secs || 6) * HZ), N = L.length, P = new Float32Array(n * N * 7), B = new Array(N).fill(null), V = new Float32Array(N * 3), last = new Float32Array(N).fill(-9), hits = []; W.timestep = dt;
    const make = (d, i) => {
      const a = d.at || [0, 0, 0], q = quat(d.turn || [0, 0, 0]), D = d.fix ? R.RigidBodyDesc.fixed() : d.kin ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.dynamic(); D.setTranslation(a[0], a[1], a[2]).setRotation(q); if (d.v) D.setLinvel(d.v[0], d.v[1], d.v[2]); if (d.w) D.setAngvel({ x: d.w[0], y: d.w[1], z: d.w[2] }); if (d.ccd) D.setCcdEnabled(true); if (d.drag) D.setLinearDamping(d.drag); if (d.rub) D.setAngularDamping(d.rub); if (d.flat) { D.enabledTranslations(true, true, false); D.enabledRotations(false, false, true); }
      const b = W.createRigidBody(D); for (const s of d.s) { let c, at, tn; if (s[0] === "box") { c = R.ColliderDesc.cuboid(s[1] / 2, s[2] / 2, s[3] / 2); at = s[4]; tn = s[5]; } else if (s[0] === "ball") { c = R.ColliderDesc.ball(s[1]); at = s[2]; } else if (s[0] === "can") { c = R.ColliderDesc.cylinder(s[2] / 2, s[1]); at = s[3]; tn = s[4]; } else c = R.ColliderDesc.convexHull(new Float32Array(s[1].flat())); if (!c) continue; if (at) c.setTranslation(at[0], at[1], at[2]); if (tn) c.setRotation(quat(tn)); c.setDensity(d.den || 1).setFriction(d.fric === undefined ? .5 : d.fric).setRestitution(d.rest || 0); W.createCollider(c, b); }
      if (d.joint) { const j = d.joint, h = W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(j.at[0], j.at[1], j.at[2])), ax = j.axis || [0, 0, 1], c = Math.cos(j.a || 0), s = Math.sin(j.a || 0); void c; void s; W.createImpulseJoint(R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: j.len, z: 0 }, { x: ax[0], y: ax[1], z: ax[2] }), h, b, true); }
      return B[i] = b;
    };
    L.forEach((d, i) => { if (!d.born) make(d, i); }); let steps = n, mark = performance.now(); const S = { t: 0, k: 0, at: i => { const k = (S.k * N + i) * 7; return [P[k], P[k + 1], P[k + 2]]; }, up: i => { const k = (S.k * N + i) * 7, x = P[k + 3], z = P[k + 5]; return 1 - 2 * (x * x + z * z); }, calm: 0 };
    for (let k = 0; k < n; k++) {
      const t = k * dt; let still = true; L.forEach((d, i) => { if (d.born && !B[i] && t >= d.born) make(d, i); if (d.kin && B[i]) { const a = d.kin(t); B[i].setNextKinematicTranslation({ x: a[0], y: a[1], z: a[2] }); if (a.length > 3) B[i].setNextKinematicRotation(quat(a.slice(3))); } if (o.each && B[i]) o.each(B[i], i, t, W); }); W.step();
      for (let i = 0; i < N; i++) {
        const b = B[i], d = L[i], q = (k * N + i) * 7; if (!b) { const a = d.at || [0, 0, 0], r = quat(d.turn || [0, 0, 0]); P[q] = a[0]; P[q + 1] = a[1]; P[q + 2] = a[2]; P[q + 3] = r.x; P[q + 4] = r.y; P[q + 5] = r.z; P[q + 6] = r.w; still = false; continue; }
        if (k && (d.fix || !d.kin && b.isSleeping())) { P.copyWithin(q, q - N * 7, q - N * 7 + 7); V[i * 3] = V[i * 3 + 1] = V[i * 3 + 2] = 0; continue; } const p = b.translation(), r = b.rotation(); P[q] = p.x; P[q + 1] = p.y; P[q + 2] = p.z; P[q + 3] = r.x; P[q + 4] = r.y; P[q + 5] = r.z; P[q + 6] = r.w; if (d.fix || d.kin) continue; still = false;
        const v = b.linvel(), f = Math.hypot(v.x - V[i * 3], v.y - V[i * 3 + 1] + (o.g || 11) * dt, v.z - V[i * 3 + 2]); if (k > 2 && f > .5 && t - last[i] > .08) { hits.push({ t, i, f, x: p.x, y: p.y, z: p.z }); last[i] = t; } V[i * 3] = v.x; V[i * 3 + 1] = v.y; V[i * 3 + 2] = v.z;
      }
      S.k = k; S.t = t; S.calm = still ? S.calm + dt : 0; if (S.calm > .5 || o.done && o.done(S)) { steps = k + 1; break; } if (performance.now() - mark > 5) { await nap(); mark = performance.now(); if (o.alive && !o.alive()) { W.free(); return null; } }
    }
    W.free(); const rec = { n: steps, N, P, hits, secs: (steps - 1) * dt }; rec.at = (i, t) => { const k = (Math.min(steps - 1, Math.max(0, Math.round(t * HZ))) * N + i) * 7; return [P[k], P[k + 1], P[k + 2]]; }; rec.up = (i, t) => { const k = (Math.min(steps - 1, Math.max(0, Math.round(t * HZ))) * N + i) * 7; return 1 - 2 * (P[k + 3] ** 2 + P[k + 5] ** 2); }; return rec;
  }
  return { sim };
}
// puts an object (position + quaternion) where thing i of the record is at second t
export function place(rec, i, t, o) {
  const { P, N, n } = rec, f = Math.min(n - 1, Math.max(0, t * HZ)), a = Math.floor(f), b = Math.min(n - 1, a + 1), u = f - a, p = (a * N + i) * 7, q = (b * N + i) * 7; o.position.set(P[p] + (P[q] - P[p]) * u, P[p + 1] + (P[q + 1] - P[p + 1]) * u, P[p + 2] + (P[q + 2] - P[p + 2]) * u);
  let s = 0; for (let k = 3; k < 7; k++) s += P[p + k] * P[q + k]; const z = s < 0 ? -1 : 1; o.quaternion.set(P[p + 3] + (P[q + 3] * z - P[p + 3]) * u, P[p + 4] + (P[q + 4] * z - P[p + 4]) * u, P[p + 5] + (P[q + 5] * z - P[p + 5]) * u, P[p + 6] + (P[q + 6] * z - P[p + 6]) * u).normalize();
}
