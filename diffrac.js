// «شقلوب», the raccoon who meddles with the photos of «وش الفرق؟»: once as a thing that hides in the pictures, once as a puppet that peeks out on the board.
// Like all of our creatures it has no eyes, only the black band where they would be.
const H = Math.PI / 2, FUR = 0x8f93a3, DARK = 0x35313d, PALE = 0xf4ece0, RED = 0xee3a2c, MOUTH = 0x7a1f1a;
export function racoon(G) {
  const two = [-1, 1], head = [
    [G.ball(.33, 20), [0x7d8192, FUR], [0, .3, 0], 0, [1.2, .96, 1.02]], [G.ball(.33, 18), PALE, [0, .44, .022], 0, [.9, .26, .97]], [G.ball(.33, 18), DARK, [0, .34, .04], 0, [1.12, .3, 1.02]], [G.ball(.17, 14), PALE, [0, .17, .235], 0, [1.28, .86, .78]], [G.ball(.052, 10), DARK, [0, .25, .365], 0, [1.3, .9, .9]], [G.torus(.095, .019, 14, Math.PI), MOUTH, [0, .175, .358], [-.15, 0, Math.PI]],
    ...two.flatMap(k => [[G.cone(.11, .26, 5), PALE, [k * .38, .18, .03], [0, 0, -k * 1.95], [1, 1, .6]], [G.cone(.13, .24, 12), FUR, [k * .24, .62, -.01], [0, 0, -k * .36]], [G.cone(.075, .15, 10), DARK, [k * .24, .6, .07], [0, 0, -k * .36]]]),
  ];
  const body = [[G.ball(.3, 16), [0x7d8192, FUR], [0, .36, 0], 0, [1, 1.16, .92]], [G.ball(.24, 14), PALE, [0, .33, .09], 0, [.9, 1.1, .84]], [G.torus(.18, .058, 18), RED, [0, .66, .01], [H, 0, 0]], [G.cone(.1, .24, 4), RED, [.1, .53, .24], [Math.PI - .25, 0, .25], [1, 1, .45]]];
  const tail = [[.06, .02, -.06, .1], [.2, .05, -.14, .125], [.35, .14, -.18, .14], [.47, .28, -.19, .145], [.53, .45, -.18, .135], [.53, .61, -.16, .11], [.5, .74, -.14, .075]].map(([x, y, z, r], i) => [G.ball(r, 12), i % 2 ? DARK : FUR, [x, y, z]]);
  return { head, body, tail, leg: [[G.ball(.11, 12), DARK, [0, .07, .06], 0, [1, .66, 1.5]]], arm: [[G.pill(.062, .2, 8), FUR, [0, -.13, 0]], [G.ball(.082, 10), DARK, [0, -.29, 0]]], paw: [[G.ball(.085, 12), DARK, 0, 0, [1.15, .8, .9]]] };
}
const at = (L, x, y, z) => L.map(p => [p[0], p[1], [(p[2] ? p[2][0] : 0) + x, (p[2] ? p[2][1] : 0) + y, (p[2] ? p[2][2] : 0) + z], p[3], p[4]]);
// standing still, one paw over the mouth: a thing of the toy box
export const racStill = G => { const P = racoon(G); return [...P.body, ...at(P.head, 0, .68, 0), ...at(P.tail, 0, .18, -.16), ...at(P.leg, -.15, 0, 0), ...at(P.leg, .15, 0, 0), [G.tube([[.25, .54, .04], [.4, .5, .22], [.2, .78, .36]], .06, 12, 8), FUR], [G.ball(.085, 10), DARK, [.14, .82, .38]], [G.tube([[-.25, .54, .02], [-.47, .42, .05], [-.27, .28, .16]], .06, 12, 8), FUR], [G.ball(.085, 10), DARK, [-.25, .27, .17]]]; };

// the puppet. mode: giggle, run, dizzy, dance, sulk. half: only the head and two paws, as if it looked over an edge
export function puppet(S) {
  const { THREE, G } = S, P = racoon(G), g = new THREE.Group(), all = new THREE.Group(), grp = (parts, x, y, z, to = all) => { const q = new THREE.Group(); q.position.set(x, y, z); S.solid(parts, { to: q }); to.add(q); return q; }; g.add(all); S.scene.add(g); g.visible = false;
  const body = grp(P.body, 0, 0, 0), tail = grp(P.tail, 0, .18, -.16), head = grp(P.head, 0, .68, 0), legL = grp(P.leg, .15, 0, 0), legR = grp(P.leg, -.15, 0, 0), armL = grp(P.arm, .25, .56, .03), armR = grp(P.arm, -.25, .56, .03), pawL = grp(P.paw, .3, .7, .36), pawR = grp(P.paw, -.3, .7, .36);
  const R = { g, head, mode: "giggle", t: 0, half: false, on: false, spin: 0, s: .2,
    show(half, mode) { R.half = half; R.mode = mode; R.on = g.visible = true; R.t = 0; for (const q of [body, tail, legL, legR, armL, armR]) q.visible = !half; pawL.visible = pawR.visible = half; all.rotation.set(0, 0, 0); all.position.set(0, half ? -.72 : 0, 0); return R; }, hide() { R.on = g.visible = false; },
    upd(dt) {
      if (!R.on) return; R.t += dt; const t = R.t, m = R.mode, s = Math.sin; head.rotation.set(0, 0, 0); head.position.y = .68; for (const q of [armL, armR, legL, legR]) q.rotation.set(0, 0, 0); legL.position.y = legR.position.y = 0; all.rotation.x = 0; tail.rotation.set(0, s(t * 5) * .25, s(t * 3.4) * .12);
      if (m === "giggle") { head.rotation.z = s(t * 3) * .12; head.position.y = .68 + Math.abs(s(t * 13)) * .03 * (.4 + .6 * Math.max(0, s(t * 2.2))); armR.rotation.set(-2.3, 0, -.5); armL.rotation.z = .5; }
      if (m === "run") { const w = t * 17; legL.position.y = Math.max(0, s(w)) * .16; legR.position.y = Math.max(0, -s(w)) * .16; legL.rotation.x = -s(w) * .7; legR.rotation.x = s(w) * .7; armL.rotation.x = s(w) * 1.1; armR.rotation.x = -s(w) * 1.1; all.position.y = Math.abs(Math.cos(w)) * .07; all.rotation.x = .2; head.rotation.x = -.12; }
      if (m === "dizzy") { head.rotation.set(s(t * 6) * .2, 0, Math.cos(t * 6) * .3); armL.rotation.z = 2 + s(t * 15) * .3; armR.rotation.z = -2 + s(t * 15 + 2) * .3; all.rotation.z += R.spin * dt; }
      if (m === "dance") { const w = t * 8; all.position.y = Math.abs(s(w)) * .12; head.rotation.z = s(w) * .2; armL.rotation.z = 2.4 + s(w) * .5; armR.rotation.z = -2.4 + s(w) * .5; legL.position.y = Math.max(0, s(w)) * .14; legR.position.y = Math.max(0, -s(w)) * .14; }
      if (m === "sulk") { head.rotation.x = .38; head.position.y = .64; armL.rotation.set(-.9, 0, -.5); armR.rotation.set(-.9, 0, .5); tail.rotation.set(.4, 0, -.6); }
    } }; return R;
}
