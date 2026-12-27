// Takes a picture of one object by itself, without a background: snapper(S).shot(object, { yaw, up }) → { cv, w, h } (canvas cut to what is to be seen).
// For the pictures the TV sends to the phones: ship(tell, id, cv) cuts them into pieces, and the phone puts them together again with pieces().
export function snapper(S, px = 460) {
  const { THREE } = S; let r = null; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(9, 1, .1, 400), sun = new THREE.DirectionalLight(0xfff6e4, 2.5), sky = new THREE.HemisphereLight(0xffffff, 0xd9b48c, 1.7), hold = new THREE.Group(), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(); sun.position.set(-3, 5, 6); sc.add(sun, sky, hold);
  return {
    shot(o, q = {}) {
      if (!r) { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(px, px, false); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping; }
      const home = o.parent, pos = o.position.clone(), rot = o.rotation.clone(), sca = o.scale.clone(); hold.rotation.set(0, q.yaw || 0, 0); hold.add(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); if (q.size) o.scale.setScalar(q.size); hold.updateMatrixWorld(true); if (q.box) box.set(new THREE.Vector3(...q.box[0]), new THREE.Vector3(...q.box[1])); else box.setFromObject(o); box.getSize(size); box.getCenter(mid);
      const R = Math.max(size.y, Math.hypot(size.x, size.z)) * .53, d = R / Math.tan(4.5 * Math.PI / 180), up = q.up === undefined ? .1 : q.up; cam.near = d * .2; cam.far = d * 3; cam.updateProjectionMatrix(); cam.position.set(mid.x, mid.y + Math.sin(up) * d, mid.z + Math.cos(up) * d); cam.lookAt(mid); r.render(sc, cam);
      if (home) home.add(o); else hold.remove(o); o.position.copy(pos); o.rotation.copy(rot); o.scale.copy(sca);
      const a = document.createElement("canvas"); a.width = a.height = px; const g = a.getContext("2d", { willReadFrequently: true }); g.drawImage(r.domElement, 0, 0); const D = g.getImageData(0, 0, px, px).data; let x0 = px, x1 = 0, y0 = px, y1 = 0; for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) if (D[(y * px + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0 || y1 <= y0) return null;
      const w = x1 - x0 + 1, h = y1 - y0 + 1, cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(a, x0, y0, w, h, 0, 0, w, h); return { cv, w, h };
    }, free() { if (r) { r.dispose(); r.forceContextLoss(); r = null; } },
  };
}
export const pack = cv => { let d = cv.toDataURL("image/webp", .84); if (!d.startsWith("data:image/webp")) d = cv.toDataURL("image/png"); return d; };
// send(o) is called for every piece: { t: "pic", q: id, i, n, d, …more }
export const ship = (send, id, data, more) => { const n = Math.ceil(data.length / 9000); for (let i = 0; i < n; i++) send(Object.assign({ t: "pic", q: id, i, n, d: data.slice(i * 9000, i * 9000 + 9000) }, i ? null : more)); };
// on the phone: const pics = pieces(); pics.take(m) for every "pic" message; pics.of(id) → { im, more } when it is complete
export function pieces(keep = 6) { const part = new Map(), done = new Map(); return { take(m) { if (done.has(m.q)) return; let o = part.get(m.q); if (!o || o.n !== m.n) { o = { n: m.n, d: [], got: 0, more: null }; part.set(m.q, o); } if (m.i === 0) o.more = m; if (o.d[m.i] === undefined) { o.d[m.i] = m.d; o.got++; } if (o.got === o.n) { part.delete(m.q); const im = new Image(), r = { im, more: o.more, ok: false }; im.onload = () => { r.ok = true; }; im.src = o.d.join(""); done.set(m.q, r); if (done.size > keep) done.delete(done.keys().next().value); } }, of(id) { const r = done.get(id); if (r) { done.delete(id); done.set(id, r); } return r && r.ok ? r : null; }, has: id => done.has(id) }; }
