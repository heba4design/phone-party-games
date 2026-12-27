// Changes one range of colours of a photo: tint(image, [hue from, hue to, new hue], width) → canvas. Hues in degrees; "from" may be larger than "to" (round the red).
export function tint(im, [a, b, to], W = 960) {
  const k = Math.min(1, W / (im.naturalWidth || im.width)), w = Math.round((im.naturalWidth || im.width) * k), h = Math.round((im.naturalHeight || im.height) * k), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const D = g.getImageData(0, 0, w, h), d = D.data, span = (b - a + 360) % 360, mid = a + span / 2, half = span / 2, st = (x, y, v) => { v = (v - x) / (y - x); return v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], q = d[i + 1], u = d[i + 2], mx = r > q ? (r > u ? r : u) : q > u ? q : u, mn = r < q ? (r < u ? r : u) : q < u ? q : u, C = mx - mn; if (C < 14 || mx < 16) continue; const s = C / mx, H = (mx === r ? ((q - u) / C + 6) % 6 : mx === q ? (u - r) / C + 2 : (r - q) / C + 4) * 60; let e = ((H - mid) % 360 + 540) % 360 - 180; const t = (1 - st(half - 4, half + 12, Math.abs(e))) * st(.1, .24, s) * st(16, 44, mx); if (t <= 0) continue;
    const n = ((to + e * .35) % 360 + 360) % 360 / 60, X = C * (1 - Math.abs(n % 2 - 1)), z = n | 0; let R = mn, Gx = mn, B = mn; if (z === 0) { R += C; Gx += X; } else if (z === 1) { R += X; Gx += C; } else if (z === 2) { Gx += C; B += X; } else if (z === 3) { Gx += X; B += C; } else if (z === 4) { R += X; B += C; } else { R += C; B += X; }
    d[i] = r + (R - r) * t; d[i + 1] = q + (Gx - q) * t; d[i + 2] = u + (B - u) * t;
  }
  g.putImageData(D, 0, 0); return c;
}
