// The referee's eyes: two small vision models that run on the big screen itself. The photos never leave the room.
export function makeEyes(o = {}) {
  const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0", GS = "https://storage.googleapis.com/mediapipe-models/", E = { on: false, bad: false, how: "", det: null, cls: null };
  const paths = { det: GS + "object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite", cls: GS + "image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite" };
  E.ready = (async () => {
    try {
      const V = await import(MP + "/vision_bundle.mjs"), F = await V.FilesetResolver.forVisionTasks(MP + "/wasm"); const make = async (K, path, q) => { for (const delegate of o.cpu ? ["CPU"] : ["GPU", "CPU"]) { try { const t = await K.createFromOptions(F, Object.assign({ baseOptions: { modelAssetPath: path, delegate }, runningMode: "IMAGE" }, q)); E.how += delegate + " "; return t; } catch (e) { E.err = e; } } return null; };
      [E.det, E.cls] = await Promise.all([make(V.ObjectDetector, paths.det, { scoreThreshold: .18, maxResults: 12 }), make(V.ImageClassifier, paths.cls, { maxResults: 12 })]); E.on = !!(E.det || E.cls); E.bad = !E.on;
    } catch (e) { E.err = e; E.bad = true; } return E.on;
  })();
  // what is on the picture: [{n, s, b:[x, y, w, h] (0…1)}] from the detector and [{n, s}] from the classifier
  E.look = cv => { const r = { det: [], cls: [], ms: performance.now() }; try { if (E.det) for (const d of E.det.detect(cv).detections) { const c = d.categories[0], b = d.boundingBox; r.det.push({ n: c.categoryName, s: c.score, b: [b.originX / cv.width, b.originY / cv.height, b.width / cv.width, b.height / cv.height] }); } } catch (e) { E.err = e; } try { if (E.cls) for (const c of E.cls.classify(cv).classifications[0].categories) r.cls.push({ n: c.categoryName || c.displayName, s: c.score }); } catch (e) { E.err = e; } r.ms = performance.now() - r.ms; return r; };
  E.close = () => { try { if (E.det) E.det.close(); if (E.cls) E.cls.close(); } catch (_) { void _; } E.on = false; };
  return E;
}
