// The players' characters: three little creatures and their wardrobe (300 pieces), built by formulas right here, so that nothing has to be loaded.
// The characters and the clothes were designed by the owner with ChatGPT (Mochi_300.zip, Mochi.html). Used by the TV pages (stage3d.js, facekit.js) and by the phones (pocket.js).
// Put together by dev/mochi/make.js until December 2026. Changed by hand since 1 January 2027 (longer legs, girls' and boys' things): change this file, do not make it again.
"use strict";
const Mochi = (() => {
  // ---------------------------------------------------------------- shapes. Everything is measured in units of 1/636 m, as in the owner's files; a piece is a list of rings of points
  const { sin: S, cos: C, PI, abs: A, hypot: H, max: M, min: m, sqrt: sq } = Math, TAU = 2 * PI;
  const pal = { w: "FFF6E9", i: "FFE4B8", y: "FFDA55", g: "F2A13B", o: "FF8B36", r: "F54A51", p: "FF89B9", f: "D94284", l: "BC8AEF", v: "854BC4", b: "64BFFF", u: "3678DC", n: "303F68", s: "9FECCD", t: "15C6BD", j: "218D63", a: "A7D947", k: "42404B", d: "633824", c: "B06942", h: "DFA364", z: "CBD2E0", q: "717F99", e: "F0A9A4", x: "EB674E" };
  let parts = {}, T = p => p, id = "A", limb = 0, fine = 1, tall = 0, chest = false;      // fine: 1 for a phone or a portrait, 0 for the games, where eight of them stand in one picture
  const each = f => { f(-1); f(1); }, rep = (n, f) => { for (let i = 0; i < n; i++) f(i, TAU * i / n); }, clamp = (x, a, b) => M(a, m(b, x)), pow = (x, e) => e === 1 ? x : Math.sign(x) * A(x) ** e;
  const plus = (p, q) => p.map((v, i) => v + q[i]), mul = (p, s) => p.map(v => v * s), unit = p => mul(p, 1 / (H(p[0], p[1], p[2]) || 1)), cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  const local = (fn, draw) => { const old = T; T = p => old(fn(p)); draw(); T = old; }, tagged = (l, draw) => { const o = limb; limb = l; draw(); limb = o; };      // limb: what the points move with (see WEIGHTS)
  const place = (x, y, z, scale, ang, draw) => { const c = C(ang), s = S(ang); local(([a, b, h]) => [x + scale * (a * c - b * s), y + scale * (a * s + b * c), z + scale * h], draw); };
  function grid(col, n, h, fn, loop, flip) {
    const o = parts[col] || (parts[col] = { p: [], g: [], f: [] }), rows = loop ? h : h + 1, at = [], one = [], from = o.p.length;
    for (let j = 0; j < rows; j++) {
      const L = []; for (let i = 0; i < n; i++) L.push(T(fn(TAU * i / n, j / h, j))); const a = L[0], b = L[n >> 1], c = L[n >> 2];
      at[j] = o.g.length; one[j] = A(a[0] - b[0]) + A(a[1] - b[1]) + A(a[2] - b[2]) + A(a[0] - c[0]) + A(a[1] - c[1]) + A(a[2] - c[2]) < .7;      // a ring that is only a point
      for (let i = 0; i < (one[j] ? 1 : n); i++) { const q = L[i]; o.p.push(q[0], q[1], q[2]); o.g.push(limb); }
    }
    if (tall) stretch(o.p, from);
    for (let j = 0; j < h; j++) { const J = (j + 1) % rows, p = one[j], q = one[J]; if (p && q) continue;
      for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = at[j] + (p ? 0 : i), b = at[j] + (p ? 0 : k), c = at[J] + (q ? 0 : i), d = at[J] + (q ? 0 : k); if (flip) { if (!p) o.f.push(a, b, c); if (!q) o.f.push(b, d, c); } else { if (!p) o.f.push(a, c, b); if (!q) o.f.push(b, c, d); } } }
  }
  // taller characters (the dressing game: usually a shirt covers nearly all of the trousers): legs `tall` units longer, a chest CHEST of that. The cloth is drawn out between the shoe and the hips and between
  // the hips and the shoulders; what is sewn on it moves along and keeps its shape
  const CHEST = .35, upper = y => y + tall + clamp((y - 76) / 124, 0, 1) * tall * CHEST, lower = y => y <= 36 ? y : y < 58 ? y + (y - 36) / 22 * .66 * tall : y < 118 ? y + tall * (.66 + (y - 58) / 60 * .34) : y + tall;
  function stretch(p, from) {
    let lo = 1e9, hi = -1e9, a = 1e9, b = -1e9, z = 0; for (let i = from; i < p.length; i += 3) { lo = m(lo, p[i + 1]); hi = M(hi, p[i + 1]); a = m(a, p[i]); b = M(b, p[i]); z += p[i + 2]; } z /= (p.length - from) / 3 || 1; const c = (lo + hi) / 2, round = b - a > 120; let to, k = 1.25;
    if (chest) { if (limb === 1 || limb === 2) { to = c + tall * (1 + CHEST); k = 1; } else if (hi - lo > 50 || round) { for (let i = from + 1; i < p.length; i += 3) p[i] = upper(p[i]); return; } else { to = upper(c); k = 1.15; } }
    else if (hi - lo > 60) { for (let i = from + 1; i < p.length; i += 3) p[i] = lower(p[i]); return; }
    else { to = z < -50 ? c + tall * .8 : round && c < 52 ? c : 36 + (c - 36) * (82 + tall) / 82; if (round && c > 110) k = 1; }
    for (let i = from + 1; i < p.length; i += 3) p[i] = to + (p[i] - c) * k;
  }
  // round things that are small need fewer corners when they are seen from far away
  const seg = (k, n) => fine ? n : m(n, k < 13 ? 6 : k < 30 ? 8 : k < 75 ? 10 : k < 130 ? 14 : 18);
  function ball(col, x, y, z, w, h = w, d = w, r = 0, e = 1, n = 16) {
    const c = C(r), s = S(r), k = M(w, h, d); let v; if (fine) v = M(8, n * .625 | 0); else if (e < .75) { n = k < 48 ? 8 : 16; v = k < 48 ? 6 : 8; } else { n = seg(k, 18); v = n < 8 ? 4 : n < 12 ? 6 : n * .6 | 0; }
    grid(col, n, v, (a, t) => { const p = PI * (t - .5), cp = C(p), u = w * pow(cp * C(a), e), q = h * pow(S(p), e); return [x + u * c - q * s, y + u * s + q * c, z + d * pow(cp * S(a), e)]; });
  }
  const box = (col, x, y, z, w, h, d, r = 0, e = .48) => ball(col, x, y, z, w, h, d, r, e, 16);
  function loft(col, rows, x = 0, z = 0, e = 1, n = 32, waves = 0, amp = 0) {
    if (!fine) n = waves ? 64 : n > 40 ? 32 : n > 32 ? 24 : n > 24 ? 20 : n > 16 ? 16 : 10;
    grid(col, n, rows.length, (a, t, j) => { const [y, w, d = w, dx = 0, dz = 0] = rows[j], b = waves ? amp * C(a * waves) : 0; return [x + dx + (w + b) * pow(C(a), e), y, z + dz + (d + b) * pow(S(a), e)]; }, true);
  }
  function band(col, x, y, z, w, h, d = w, r = 5, e = 1, n = 32) { const l = m(h * .8, r); loft(col, [[y - h, w - l, d - l], [y - h + l, w, d], [y + h - l, w, d], [y + h, w - l, d - l], [y + h, w - 2 * l - 2, d - 2 * l - 2], [y - h, w - 2 * l - 2, d - 2 * l - 2]], x, z, e, n); }
  function tube(col, path, r, closed = false) {
    const L = path.length, vec = [], n = fine ? 10 : 7, R = (j, t) => typeof r === "function" ? r(j, t) : r; let prev;
    for (let j = 0; j < L; j++) { const a = path[j - 1] || (closed ? path[L - 1] : path[0]), b = path[j + 1] || (closed ? path[0] : path[L - 1]), t = unit(b.map((q, i) => q - a[i])), f = prev || (A(t[2]) < .9 ? [0, 0, 1] : [0, 1, 0]), v = unit(cross(t, f)), u = unit(cross(v, t)); vec.push([u, v]); prev = u; }
    grid(col, n, closed ? L : L - 1, (a, t, j) => { const [u, v] = vec[j], k = R(j, t), c = C(a) * k, s = S(a) * k, p = path[j]; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; }, closed, true);
    if (!closed) for (const j of [0, L - 1]) { const k = R(j, j ? 1 : 0); ball(col, path[j][0], path[j][1], path[j][2], k, k, k, 0, 1, 10); }
  }
  const line = (c, r, ...path) => tube(c, path, r), arc = (c, x, y, z, w, h, r, start = 0, end = TAU) => { const closed = end - start >= TAU - .0001, st = closed ? fine ? 32 : M(w, h) < 40 ? 12 : 22 : fine ? 18 : M(w, h) < 40 ? 7 : 12; tube(c, Array.from({ length: st + (closed ? 0 : 1) }, (_, i) => { const a = start + i * (end - start) / st; return [x + w * C(a), y + h * S(a), z]; }), r, closed); };
  function curve(col, r, ...ps) { const path = [], st = fine ? 18 : 9; for (let j = 0; j <= st; j++) { let a = ps; const t = j / st; while (a.length > 1) a = a.slice(1).map((p, i) => plus(mul(a[i], 1 - t), mul(p, t))); path.push(a[0]); } tube(col, path, r); }
  function shape(col, points, z, d, round = .14) {
    let x = 0, y = 0, sum = 0; points.forEach(([a, b], i) => { const [u, v] = points[(i + 1) % points.length]; x += a; y += b; sum += a * v - b * u; }); if (sum > 0) points = points.slice().reverse(); x /= points.length; y /= points.length;
    const q = [], L = points.length; points.forEach((p, i) => { for (const k of [-1, 1]) q.push(plus(mul(p, 1 - round), mul(points[(i + k + L) % L], round))); }); const row = [[0, -1], [.88, -.94], [1, -.5], [1, .5], [.88, .94], [0, 1]];
    grid(col, q.length, 5, (a, t, j) => { const [b, h] = row[j], [u, v] = q[Math.round(a * q.length / TAU)]; return [x + (u - x) * b, y + (v - y) * b, z + d * h]; });
  }
  function star(col, x, y, z, r) { shape(col, Array.from({ length: 10 }, (_, i) => [x + r * S(i * PI / 5) * (i % 2 ? .54 : 1), y + r * C(i * PI / 5) * (i % 2 ? .54 : 1)]), z, r * .21); }
  function bow(col, mid, x, y, z, r, tails = false) { each(s => { if (tails) box(col, x + s * r * .3, y - .55 * r, z - r * .18, .22 * r, .54 * r, r * .15, s * .42); ball(col, x + s * .48 * r, y, z, .49 * r, .46 * r, .31 * r, -s * .06, .72); }); ball(mid, x, y, z + .15 * r, .26 * r, .31 * r, .28 * r); }
  function flower(col, mid, x, y, z, r, n = 5) { rep(n, (i, a) => ball(col, x + .54 * r * S(a), y + .54 * r * C(a), z, r * .39, r * .48, r * .27, -a)); ball(mid, x, y, z + .14 * r, r * .39, r * .39, r * .29); }
  function heart(col, x, y, z, r) { const n = fine ? 40 : 16; shape(col, Array.from({ length: n }, (_, i) => { const a = TAU * i / n; return [x + r * S(a) ** 3, y + r * (13 * C(a) - 5 * C(2 * a) - 2 * C(3 * a) - C(4 * a)) / 16]; }), z, r * .21); }
  function leaf(col, x, y, z, w, h, r = 0) { ball(col, x, y, z, w, h, w * .48, r, 1.22); }
  function spike(col, x, y, z, r, h, ang = 0) { place(x, y, z, 1, ang, () => loft(col, [[-4, .1], [0, r * .9], [h * .19, r], [h * .7, r * .57], [h * .95, r * .24], [h, .1]], 0, 0, 1, 16)); }
  function cloud(col, x, y, z, r) { each(s => ball(col, x + s * r * .53, y - r * .1, z, r * .46, r * .43, r * .38)); ball(col, x, y + r * .07, z, r * .56, r * .59, r * .49); }
  function stripes(col, x, y, z, w, h, n) { rep(n, i => box(col, x, y + (i - (n - 1) / 2) * h * 2.9, z, w, h, h)); }
  // the shell of a hat: outside from the edge to the top, back inside, and a thick edge
  function cap(col, front = 80, back = -80, thick = 17, style = 0) {
    const n = fine ? 48 : 28, k = fine ? 12 : 7, rows = 2 * k + 2;
    grid(col, n, rows, (a, t, j) => { let edge = back + (front - back) * clamp((S(a) + .24) * 1.13, 0, 1); if (style === 1) edge += 10 * C(7 * a); if (style === 2) edge += 36 * C(a); const l = Math.asin(clamp(edge / 201, -.94, .94)), v = j <= k ? j / k : (2 * k + 1 - j) / k; let p = l + (PI / 2 - l) * clamp(v, 0, 1), d = j <= k ? thick : 4; if (j === rows) { d = thick; p = l; } return [(210 + d) * C(p) * C(a), (201 + d) * S(p), (195 + d) * C(p) * S(a)]; });
  }
  function hood(c, edge = c) {
    const n = fine ? 48 : 28, k = fine ? 15 : 9, rows = 2 * k + 2;
    grid(c, n, rows, (a, t, j) => { let p = 1.02 + (PI - 1.02) * (j <= k ? j / k : (2 * k + 1 - j) / k), d = j <= k ? 23 : 4; if (j === rows) { p = 1.02; d = 23; } return [(210 + d) * S(p) * C(a), (201 + d) * S(p) * S(a), (195 + d) * C(p)]; });
    arc(edge, 0, 0, 111, 193, 185, 15);
  }

  // ---------------------------------------------------------------- the owner's pieces (made by ChatGPT, Mochi.html): kept as they came, small changes are listed in dev/mochi/make.js
/* eslint-disable */
function headFit([x,y,z]){
 if(id=='A')return [x,y+434,z]
 let [w,h,d,e,k]=id=='C'?[226,193,177,3.15,0]:[189,203,179,2.12,.239]
 let a=x/210,b=y/201,c=z/195,L=H(a,b,c)||1,r=(A(a)**e+A(b)**e+A(c)**e)**(1/e)||1
 let mix=clamp(1-(L-1)*1.45,0,1),q=1+(L/r-1)*mix,ky=1-k*clamp(b*q,-.94,.93)
 return [x+(w*q*ky-210)*a*(.45+.55*mix),233+h+y+(h*q-201)*b*(.5+.5*mix),z+(d*q*ky-195)*c*(.45+.55*mix)]}
function crown(c,w,h,y=67,d=w*.93){loft(c,[[y,w-6,d-6],[y+9,w,d],[y+h*.55,w-4,d-4],[y+h*.85,w*.83,d*.83],[y+h,w*.48,d*.48],[y+h,.1,.1],[y+h-15,.1,.1],[y+h-15,w*.46,d*.46],[y+h*.8,w*.76,d*.76],[y+h*.5,w-18,d-18],[y,w-18,d-18]])}
function brim(c,w,d,y,drop=0,inner=205){loft(c,[[y-11,inner,inner*.9],[y-drop-11,w-8,d-8],[y-drop,w,d],[y-drop+10,w-7,d-7],[y+12,inner,inner*.9]])}
function peak(c,y,w=195){ball(c,0,y,155,w,20,116,0,.7)}
function ear(c,i,s,x,y,r,h,angle){place(s*x,y,0,1,-angle*s,()=>{spike(c,0,0,0,r,h);spike(i,0,18,r*.55,r*.64,h*.72)})}
function head(n){
 if(n>40)return hair(n)
 if(n>=31&&n<=38)hood('lwi bsyrr'.replace(' ','')[n-31],['l','w','w','b','s','y','r','x'][n-31])
 switch(n){
 case 1:cap('p',62,-35,30);band('p',0,55,0,244,42,225,15);rep(24,(i,a)=>ball('p',231*C(a),56,213*S(a),19,39,19));ball('w',0,267,0,79);break
 case 2:cap('u',69,-42,23);peak('y',68);ball('y',0,226,0,32,16,32);break
 case 3:crown('s',216,162);band('t',0,110,0,220,23,207);brim('s',268,250,83,47);break
 case 4:crown('y',211,155);brim('y',305,273,83,26);band('x',0,104,0,215,23,201);bow('x','r',134,113,164,63);for(let j=0;j<3;j++)band('g',0,145+j*28,0,209-j*19,5,196-j*18);break
 case 5:cap('v',69,2,15);ball('l',29,155,0,244,104,203,-.18);ball('v',63,252,0,18,32,19,-.53);break
 case 6:cap('u',72,-57,24);curve('u',(j,t)=>95-70*t,[0,165,0],[148,365,0],[253,212,0],[251,108,0]);ball('w',251,99,0,55);for(let [x,y,z] of [[-115,120,138],[22,169,156],[127,108,150],[80,245,50]])ball('y',x,y,z,23);break
 case 7:cap('o',66,-88,25);each(s=>ball('o',216*s,-24,0,49,131,88,-s*.12));for(let j=-2;j<=2;j++)ball('i',j*61,94,190-13*j*j,59,59,39);break
 case 8:crown('y',215,165);brim('y',294,258,106,87);band('b',0,19,0,298,13,262);break
 case 9:arc('f',0,0,0,222,216,20,-.28,PI+.28);bow('p','e',0,246,12,146);break
 case 10:arc('t',0,0,0,238,238,21,0,PI);each(s=>{ball('l',s*231,-3,0,37,103,95,0,.65);ball('t',s*265,-3,0,43,88,82)});break
 case 11:case 12:{let c=n==11?'r':'w';cap('w',87,-145,19);each(s=>{place(209*s,-19,0,1,s*.17,()=>{box('w',0,0,0,48,166,124,0,.67);if(n==11)for(let j=-3;j<=3;j++)for(let k=-1;k<=1;k++)if((j+k)%2==0)box('r',k*29,j*42,126-8*A(k)-1.8*j*j,15,21,7)})});if(n==11){for(let j=-4;j<=4;j++)for(let h=0;h<2;h++){if((j+h)%2)continue;local(([x,y,z])=>{let a=j*.26+x/197,el=.46+h*.15+y/210;return [(232+z)*C(el)*S(a),(224+z)*S(el),(218+z)*C(el)*C(a)]},()=>box('r',0,0,0,24,15,4,0,.29))}}for(let j of [0,1])band('k',0,136+j*27,0,199-j*21,16,192-j*20,12);break}
 case 13:cap('r',84,-40,28);each(s=>place(0,126,0,1,s*.34,()=>{band(s>0?'r':'f',0,0,0,230,48,209,18);rep(12,(i,a)=>ball('p',225*C(a),0,207*S(a),27,44,17,.26,.5))}));break
 case 14:case 15:hood(n==14?'l':'s');if(n==14)each(s=>ball(s>0?'l':'v',s*38,-192,67,161,35,71,s*.23));else {rep(16,(i,a)=>ball('s',183*C(a),-214+6*C(a*8),132*S(a),58,32,44));flower('p','y',151,128,131,58)}break
 case 16:crown('b',211,139,94);band('i',0,119,0,219,30,203);rep(18,(i,a)=>box('u',217*C(a),120,204*S(a),20,20,15,.785));break
 case 17:band('g',0,88,0,209,13,191);rep(20,(i,a)=>ball(i%3?'y':'t',205*C(a),90,192*S(a),34));leaf('y',0,37,207,33,49);ball('t',0,36,225,19);break
 case 18:brim('h',294,274,117,90);crown('h',213,155,93);for(let j=0;j<4;j++)rep(24,(i,a)=>box(j%2?'i':'g',(205-j*j*6)*C(a+j*.12),120+32*j,(191-j*j*6)*S(a+j*.12),24,16,21,.12));band('j',0,105,0,221,17,208);break
 case 19:cap('w',72,-19,24);ball('w',0,177,0,245,84,211,0,.7);band('n',0,93,0,214,32,200);peak('n',68);curve('y',10,[-146,106,151],[0,76,266],[146,106,151]);break
 case 20:crown('i',217,164);band('a',0,101,0,216,16,203);brim('i',263,249,81,30);each(s=>box('h',s*197,-48,-77,37,143,122,.13*s));box('h',0,-59,-184,190,136,29);break
 case 21:hood('w','b');each(s=>box('o',s*235,8,0,32,82,79));band('b',0,-196,0,144,17,136);break
 case 22:crown('w',217,159,85);band('i',0,113,0,220,38,208);for(let j=-1;j<=1;j++)ball('w',j*123,244-36*A(j),0,121,119,174);break
 case 23:crown('r',224,172,69);brim('r',282,253,61,26);shape('y',[[-55,163],[55,163],[47,99],[0,64],[-47,99]],214,13);break
 case 24:cap('y',60,0,26);brim('g',242,229,66,5);for(let j=-1;j<=1;j++)ball('y',j*59,190-7*j*j,0,19,45,135);break
 case 25:hood('v');each(s=>box('s',s*211,0,49,37,87,80));box('v',0,-189,117,116,34,48);stripes('k',0,-188,165,54,5,2);break
 case 26:cap('z',65,-125,26);each(s=>box('z',202*s,-29,82,34,115,62,-s*.16));for(let j=-2;j<=2;j++)box('q',j*48,114,187-6*j*j,12,30,9);curve('r',(i,t)=>16+38*S(PI*t),[0,220,0],[0,360,0],[111,374,0],[141,314,0]);break
 case 27:hood('t','g');arc('y',0,0,125,182,177,19);rep(8,(i,a)=>ball('g',185*C(a),177*S(a),146,13));each(s=>box('g',s*238,0,0,28,73,73));band('y',0,-194,0,173,24,141);break
 case 28:crown('c',214,165);band('d',0,101,0,218,24,204);local(([x,y,z])=>[x,y+85*(x/305)**4,z],()=>brim('c',310,257,59,20));each(s=>ball('c',87*s,203,0,101,54,138));break
 case 29:cap('a',63,-80,26);peak('j',62);for(let j=-2;j<=2;j++)for(let k=0;k<3;k++)if((k+j)%2==0)box('j',j*52,92+k*43,199-9*j*j-29*k,25,23,14);each(s=>ball('j',s*162,137,0,36,127,104,s*.69));box('j',0,234,0,46,21,53);break
 case 30:crown('n',205,124,108);local(([x,y,z])=>[(x-z)*.707,y,(x+z)*.707],()=>box('n',0,231,0,208,17,208,0,.18));line('y',10,[0,249,0],[241,246,0],[248,75,0]);spike('y',248,7,0,32,83);break
 case 31:each(s=>ear('l','p',s,138,137,76,131,.31));break
 case 32:each(s=>{ball('w',s*95,251,0,58,s>0?117:145,49,-s*.19);ball('p',s*95,262,36,31,s>0?77:91,20,-s*.19)});ball('w',151,333,50,67,37,39,-.62);break
 case 33:each(s=>ear('h','i',s,144,125,102,218,.56));break
 case 34:each(s=>{spike('k',100*s,178,0,39,255,-s*.22);for(let j=0;j<3;j++)ball('k',s*(108+6*j),211+j*26,0,45-j*3,14,44,-s*.22)});break
 case 35:for(let j=-3;j<=3;j++){let a=j*.56;spike('o',222*S(a),213*C(a),0,38,62,-a)}break
 case 36:each(s=>{line('d',13,[s*77,188,0],[s*133,278,0]);ball('d',s*133,280,0,41)});band('d',0,145,0,184,18,177);break
 case 37:rep(7,(i,a)=>ball('j',80*C(a),206,81*S(a),60,28,63));ball('a',0,245,0,23,48,24,-.35);for(let j=-2;j<=2;j++)leaf('i',j*65,159-14*j*j,155+8*j*j,16,24);break
 case 38:cap('a',95,4,26);for(let j=-3;j<=3;j++)curve('j',13,[j*18,223,0],[j*50,222,94],[j*53,162-8*j*j,158-4*j*j]);arc('x',0,0,123,195,185,21);for(let j=-2;j<=2;j++)ball('d',j*65,185-13*j*j,143,9,14,8);break
 case 39:cap('i',62,-40,20);ball('r',0,162,0,282,132,239);for(let j=-2;j<=2;j++)ball('w',j*96,199-18*j*j,221-11*j*j,43,39,22);break
 case 40:crown('h',216,154,74);rep(22,(i,a)=>box('g',211*C(a),114,198*S(a),24,24,13,.785));for(let j=0;j<3;j++)ball('p',j*15,184+58*j,0,215-j*45,73,193-j*39,.12);curve('p',(i,t)=>53-41*t,[50,290,0],[126,389,0],[37,407,0],[5,367,0]);break
 }}

function hair(n){
 let c='d w p v b l h t o b d s e n y f t l c a p d b y l s x v i b'.split(' ')[n-41]
 cap(c,[46,48,52,41,48,56,46,70,57,50,36,53,22,63,61,38,66,46,50,58,39,45,47,50,55,42,42,52,51,56][n-41],[46,58,64,69].includes(n)?-128:-65,19,n%3)
 let locks=(count,r,y,z=144)=>{for(let j=0;j<count;j++){let u=(j-(count-1)/2)*285/(count-1);ball(c,u,y-22*(u/143)**2,z-48*(u/143)**2,r,78,76,-u*.002)}}
 let buns=(x,y,r)=>each(s=>{ball('l',s*x,y-42,0,r*.89,36,r*.94);ball(c,s*x,y,0,r)})
 let side=(h,r=65)=>each(s=>ball(c,s*192,0,13,r,h,104))
 switch(n){
 case 41:locks(5,82,121);each(s=>ball(c,162*s,103,0,100,97,137));ball(c,0,184,0,138,93,145);break
 case 42:for(let j=0;j<3;j++)ball(c,11*j,140+73*j,0,232-53*j,83,194-43*j,.18);curve(c,(j,t)=>48-41*t,[43,303,0],[99,396,0],[-22,396,0],[-34,354,0]);break
 case 43:buns(162,180,103);locks(3,87,134);break
 case 44:locks(5,69,158);for(let j=1;j<5;j++)rep(13,(i,a)=>{let t=(j-2)*.45;if(S(a+j*.23)>.29&&j<4)return;ball(c,206*C(t)*C(a+j*.23),202*S(t),192*C(t)*S(a+j*.23),69+7*C(i*4))});ball(c,0,213,0,89);break
 case 45:for(let j=-3;j<=3;j++)spike(c,57*j,152-j*j*9,0,73,161-8*j*j,-.33*j-.32);break
 case 46:side(171);locks(4,63,118);break
 case 47:case 68:each(s=>{if(n==68&&s<0)return;for(let j=0;j<5;j++)ball(c,s*(202+15*S(4*j)),63-j*46,52,52,48,60,.45*s*(-1)**j);bow(n==47?'r':'y','g',s*201,-144,91,61);ball(c,s*199,-175,48,45,51,46)});ball(c,-43,134,148,153,66,71,.39);break
 case 48:ball('y',56,217,0,61,32,51);curve(c,(i,t)=>47+35*S(PI*t),[56,220,0],[137,369,-18],[227,303,-25],[250,176,-18]);break
 case 49:for(let j=-1;j<=1;j++)curve(c,(i,t)=>83*(1-t)+9,[130*j,127,64],[81*j,242,95],[175*j-66,269,57],[92*j+42,375-A(j)*102,0]);curve('y',(i,t)=>51-46*t,[0,136,164],[64,213,116],[-9,209,125],[26,295,86]);break
 case 50:for(let j=0;j<3;j++)curve('byp'[j],46,[-185,46+j*58,56],[-87,256+j*51,245],[133,-22+j*68,238],[202,78+j*58,71]);break
 case 51:curve(c,(j,t)=>87-52*t,[126,153,82],[1,282,170],[-57,13,222],[-194,167,94]);break
 case 52:each(s=>{ball('l',s*204,-20,0,53,25,61,.34*s);each(t=>ball(c,s*(224+t*26),-68,0,45,74,59,s*(.56+t*.31)))});ball(c,0,112,174,71,66,51);break
 case 53:ball(c,0,155,0,235,105,216,0,.62);locks(4,63,97);break
 case 54:for(let j=-2;j<=2;j++)ball(c,0,215-j*j*20,75*j,58,94,69);break
 case 55:curve(c,54,[-82,178,102],[160,247,186],[266,-7,104],[148,-131,100],[221,-136,86]);break
 case 56:for(let j=-5;j<=5;j++)ball(c,210*S(j*.27),193*C(j*.27),100,39,64,56,.65-j*.27);break
 case 57:for(let j=-1;j<=1;j++)ball(c,92*j,171-j*j*29,72,85,131,111,-.53);break
 case 58:each(s=>curve(c,51,[s*156,109,0],[s*222,54,0],[s*178,-146,0],[s*270,-117,0]));ball(c,55,126,177,123,61,45,-.42);break
 case 59:case 64:ball(c,0,258,0,98,94,91);band(n==59?'y':'i',0,213,0,97,19,91);if(n==59)rep(8,(i,a)=>ball(c,59*C(a),268,61*S(a),49,76,46,.5));else side(162);break
 case 60:case 67:each(s=>{for(let j=0;j<3;j++)leaf(c,s*(118+j*41),160-81*j,105-j*39,69,123,.95*s)});locks(3,59,145);break
 case 61:ball(c,-58,121,138,142,76,75,.46);flower('w','y',126,135,144,53);break
 case 62:case 65:each(s=>{for(let j=0;j<4;j++)ball(c,s*(212+24*S(j*3.7)),108-j*63,0,61-5*j,53,57);if(n==65)ball('p',s*177,137,0,32,54,56,-s*.49)});if(n==62)bow('i','y',0,224,70,83);else locks(4,59,124);break
 case 63:for(let j=-1;j<=1;j++)curve(c,36,[0,211,0],[96*j,390,1],[161*j,289,0]);band('i',0,222,0,78,21,64);break
 case 66:case 69:each(s=>{let x=n==66?95:177,y=n==66?139:-58;let path=[];rep(32,(i,a)=>path.push([s*(x+(86-i*2.4)*C(a*1.32)),y+(86-i*2.4)*S(a*1.32),136+i*.7]));tube(c,path,34);if(n==69)ball(c,87*s,135,138,125,58,64,-.46*s)});break
 case 70:curve(c,64,[-165,58,44],[-120,194,181],[76,289,114],[141,224,89]);curve('w',34,[81,257,114],[208,250,94],[161,147,135],[111,188,149]);break
 }}
function wings(c,t,x,y,z,r){each(s=>{ball(c,x+s*r*.49,y+r*.26,z,.59*r,.36*r,.16*r,s*.7);ball(c,x+s*r*.42,y-r*.29,z,.41*r,.28*r,.16*r,-s*.54);if(t)ball(t,x+s*r*.54,y+r*.29,z+.13*r,.31*r,.16*r,.06*r,s*.7)})}
function fruit(){each(s=>{ball('r',s*26,-10,0,27);line('j',5,[s*26,11,0],[0,47,0])});leaf('s',17,47,0,11,22,-1.16)}
function wave(){curve('t',13,[39,-20,0],[-64,-59,0],[-23,70,0],[25,17,0]);cloud('w',7,22,7,27)}
function deco(n){
 switch(n){
 case 1:bow('p','f',0,0,0,52,true);break
 case 2:flower('w','y',0,0,0,48);break
 case 3:line('j',6,[0,-28,0],[0,12,0]);each(s=>leaf('a',s*21,18,0,17,31,-s*.94));break
 case 4:shape('y',[[-41,-23],[-56,34],[-25,12],[0,44],[25,12],[56,34],[41,-23]],0,15);heart('p',0,0,15,15);for(let j=-1;j<=1;j++)ball('y',50*j,40-8*j*j,0,11);break
 case 5:fruit();break
 case 6:wings('l','p',0,0,0,48);break
 case 7:star('y',-17,0,5,41);for(let j=-1;j<=1;j++)curve('xgo'[j+1],7,[0,11*j,0],[41,21*j+2,0],[59,-8+j*20,0]);break
 case 8:cloud('b',0,11,0,47);for(let j=-1;j<=1;j++)leaf('u',j*24,-26+6*j*j,0,7,12);break
 case 9:ball('l',0,0,0,34);each(s=>box('s',s*41,0,0,17,24,19));box('i',0,0,29,29,7,6,.47);break
 case 10:for(let j=-2;j<=2;j++)ball('x',j*14,5-3*j*j,0,15,42,12,-j*.33);ball('w',0,-24,12,17);break
 }}
function face(n){
 switch(n){
 case 1:heart('p',0,0,0,41);heart('w',0,0,9,23);break
 case 2:star('o',0,0,0,48);star('y',0,0,6,38);break
 case 3:box('b',0,0,0,55,20,6,.65);heart('p',0,0,7,15);each(s=>{for(let j=-1;j<=1;j++)ball('i',s*29-j*5,s*22+6*j,7,3)});break
 case 4:ball('l',0,0,0,34,34,12);arc('y',0,0,8,49,12,5);break
 case 5:fruit();break
 case 6:wave();break
 case 7:flower('e','y',0,0,0,39);break
 case 8:shape('y',[[-9,43],[32,43],[5,6],[29,7],[-28,-41],[-9,-4],[-34,-4]],0,8);break
 case 9:shape('r',[[-46,-13],[0,43],[46,-13],[0,-31]],0,9);curve('s',8,[-39,-11,0],[0,-40,0],[39,-11,0]);break
 case 10:wings('l','p',0,0,0,40);break
 case 11:case 12:case 13:case 14:case 15:{let c='dpbys'[n-11];each(s=>{curve(c,11,[s*148,0,2],[s*197,0,3],[s*211,0,-56]);if(n==11)arc(c,s*82,0,0,67,66,13);if(n==12){heart(c,s*78,0,0,79);heart('v',s*78,0,11,61)}if(n==13){ball('b',s*77,0,0,71,58,23);ball('s',s*77,0,14,54,42,19)}if(n==14){star('y',s*80,0,0,91);star('l',s*80,0,11,69)}});if(n==15){box('s',0,0,0,166,69,23);box('u',0,0,12,151,54,22)}else box(c,0,0,0,22,10,10);break}
 case 16:each(s=>curve('d',(i,t)=>7+9*S(t*PI),[s*4,0,0],[s*37,-25,0],[s*65,13,0],[s*41,20,0],[s*41,9,0]));break
 case 17:ball('e',0,0,0,44,31,9,.23);flower('w','y',0,0,8,24);break
 case 18:arc('v',0,0,0,54,54,9);line('g',4,[42,-33,0],[50,-82,0]);ball('y',50,-81,0,12);break
 case 19:for(let j=0;j<3;j++)leaf('t',j*14-12,19-j*9,0,13,40,-.2-j*.39);box('y',-12,-15,1,17,8,12,-.34);break
 case 20:each(s=>box('l',s*12,-23,0,11,23,8,s*.23));flower('r','w',0,6,6,32,8);break
 }}
function onFace(n){
 let wide=n>=11&&n<=15
 let x=wide||n==16?0:n==18?86:-109,y=wide?-43:n==16?-87:n==18?8:-58
 local(([a,b,z])=>{let u=x+a,v=y+b;return [u,v,195*sq(M(.05,1-(u/210)**2-(v/201)**2))+z+(wide?17:5)]},()=>face(n))
}

function back(n){
 let c='b p j l c r c h o w p b r d r s l o p t a p s c l j p r j w w z y y r l h t g x r v k n p y p y l s'.split(' ')[n-1]
 if(n<7){box(c,0,0,0,65,72,33,0,n==6?1:.73);arc(c,0,66,0,22,19,7,0,PI);if(n!=4&&n!=6)box(n==1?'y':c,0,-16,30,46,32,14);if(n==1){box('y',0,9,45,48,12,7);ball('i',0,0,51,8)}if(n==2)bow('w','i',0,14,49,53,true)
 if(n==3){box('h',0,65,11,81,21,22);each(s=>{box('j',s*36,64,12,8,23,24);box('d',s*29,3,45,9,41,6);box('i',s*29,5,50,14,12,6)})}
 if(n==4){band('v',0,48,0,54,8,30);each(s=>line('y',6,[0,46,35],[s*32,-19,45]))}
 if(n==5)each(s=>ball(c,s*45,59,0,24))
 if(n==6){for(let j=-1;j<=1;j++)leaf('a',j*27,56,19,14,30,-j*.97);for(let j=-2;j<=2;j++)leaf('i',j*19,j%2?14:-16,32-2*j*j,6,9)}return}
 if(n==7){box('c',0,-17,0,72,43,38);box('h',0,26,0,72,32,38,0,.72);each(s=>box('g',s*43,-2,0,8,60,41));box('y',0,0,0,74,7,42);box('y',0,0,43,15,14,6)}
 if(n==8){arc('h',0,10,0,56,63,10,0,PI);box('h',0,-18,0,72,45,39,0,.65);for(let j=0;j<3;j++)band('g',0,-49+20*j,0,73,5,41,4,.6);box('w',0,21,0,75,16,44);for(let j=-3;j<=3;j++)box('r',j*19,21+(j%2==0?7:-7),43,10,8,4)}
 if(n==9){box('o',0,-3,0,68,64,36);box('x',0,38,0,73,20,41);box('i',0,31,4,16,32,41);arc('o',0,60,0,22,18,7,0,PI)}
 if(n==10){ball('w',0,0,0,69);rep(6,(i,a)=>ball('k',47*C(a),47*S(a),45,20));ball('k',0,0,65,19,19,7);arc('t',0,0,0,70,70,6);rep(5,(i,a)=>curve('t',5,[0,0,72],[57*C(a),57*S(a),71],[71*C(a),71*S(a),0]))}
 if(n==11||n==12){wings(c,n==11?'l':null,0,0,0,n==11?126:101);ball('y',0,0,1,16,32,18)}
 if(n==13||n==14)each(s=>{for(let j=0;j<6;j++)ball(n==13?(j%2?'t':'y'):'i',s*(28+j*22),-6-j*3,0,20,54+j*2,13,-s*(.28+.05*j));for(let j=0;j<5;j++)ball(c,s*(22+j*25),36-j*7,8,23,38,18,-s*.65)})
 if(n==15)each(s=>{ball(c,s*52,0,0,41,78,23,s*.56);for(let j=-1;j<=1;j++)ball('k',s*(51-j*22),j*32,22,11,11,6)})
 if(n==16)each(s=>{leaf(c,61*s,9,0,42,86,-s*.93);line('a',6,[s*8,-28,17],[s*102,42,17]);line('a',6,[s*45,1,19],[s*47,33,19])})
 if(n==17)each(s=>{shape('l',[[0,0],[s*61,57],[s*133,-21],[s*75,-10],[s*51,-49],[s*28,-23]],0,15);line('v',7,[0,0,14],[s*60,53,14],[s*126,-16,14]);line('v',6,[s*61,53,14],[s*51,-39,14])})
 if(n==18){curve('o',(i,t)=>19+31*S(PI*t),[0,-67,0],[84,-20,29],[-6,22,46],[24,62,53]);leaf('i',30,73,55,30,48,-.45)}
 if(n==19){curve('p',22,[0,-69,0],[80,-7,42],[50,91,29],[-32,56,30]);for(let [x,y,z] of [[24,-47,16],[45,4,31],[19,54,35]])ball('f',x,y,z,23,17,24)}
 if(n==20)for(let j=-3;j<=3;j++)place(0,-61,0,1,j*.41,()=>{leaf('t',0,84,A(j)*-6,39,95,0);leaf('u',0,118,14-j*j*2,20,52,0);line('y',4,[0,36,16-j*j],[0,120,24-j*j*2])})
 if(n==21){ball('i',0,0,0,88,83,39);ball('j',0,0,9,81,78,45);rep(6,(i,a)=>ball('a',48*C(a),46*S(a),37,24,22,11,0,.67));ball('a',0,0,51,28,26,10)}
 if(n==22){ball('f',0,0,0,74,73,28);tube('p',Array.from({length:60},(_,j)=>[(70-j)*C(j*.18),(70-j)*S(j*.18),29]),18)}
 if(n==23){ball('s',0,0,0,46,81,29);for(let j=-1;j<=1;j++)spike('o',0,j*48-19,31,25,53)}
 if(n==24){ball('c',0,0,0,69,67,47);rep(10,(i,a)=>spike('i',60*S(a),60*C(a),0,16,29,-a));rep(5,(i,a)=>ball('i',34*C(a),33*S(a),42,13))}
 if(n==25){for(let j=-2;j<=2;j++)ball('l',j*21,20-5*j*j,-13,26,59,14,-j*.35);ball('p',0,-30,9,77,26,54);ball('w',0,0,23,36)}
 if(n==26){box('x',0,-48,0,48,31,33);band('h',0,-23,0,59,10,41);ball('a',0,17,0,37,58,29);each(s=>ball('j',s*39,10,0,19,31,18,-s*.47));flower('p','y',0,69,14,22)}
 if(n==27)flower('p','y',0,0,0,91,6)
 if(n==28){box('i',0,-26,0,54,46,34);ball('r',0,26,0,79,50,44);box('t',0,-44,33,19,27,7);for(let j=-1;j<=1;j++)ball('w',j*39,52-22*j*j,31,14)}
 if(n==29){for(let j=0;j<4;j++)ball('c',0,j*24-61,0,29,20,25);each(s=>{for(let j=0;j<3;j++)leaf('a',s*(22+j*17),59-j*16,0,21,53,-s*(.6+j*.62));for(let j=0;j<3;j++)ball('g',s*(34+9*j),5+j*6,12,9,16,9)})}
 if(n==30){for(let j=0;j<3;j++)arc('pyb'[j],0,-15,0,79-17*j,80-17*j,10,0,PI);cloud('w',0,-29,9,72)}
 if(n==31){box('w',0,0,0,66,75,33);box('b',0,-12,32,44,29,12);stripes('u',0,-12,44,28,4,2);for(let j=-1;j<=1;j++)box('o',j*24,39,33,8,5,6);each(s=>box('b',s*64,0,0,13,43,31))}
 if(n==32||n==33)each(s=>{box(c,s*34,13,0,32,64,32,0,.77);band(n==32?'q':'t',s*34,1,0,34,10,34);if(n==32){spike('o',s*34,-36,0,27,48,PI);spike('y',s*34,-40,19,17,30,PI)}else arc('t',0,68,0,36,21,7,0,PI)})
 if(n==34){each(s=>arc('y',s*38,28,0,34,31,12));box('g',0,-28,0,12,44,13);box('y',0,-66,0,31,11,18)}
 if(n==35){rep(3,(i,a)=>ball('r',55*S(a),55*C(a),0,30,52,14,-a));ball('y',0,0,12,26)}
 if(n==36){box('l',0,0,0,62,76,31,0,.65);each(s=>line('i',9,[s*49,55,26],[0,-8,39],[s*29,-64,32]));box('v',0,-8,43,21,15,7)}
 if(n==37){ball('h',0,0,0,77,66,17,.47);rep(4,(i,a)=>ball('pbyj'[i],45*C(a),41*S(a),16,14,14,6));each(s=>{line(s>0?'b':'r',8,[12,-22,22],[44+s*16,53,32]);leaf('i',49+s*17,67,33,13,23,-.32)})}
 if(n==38){box('y',0,0,0,52,49,39);for(let j=-1;j<=1;j++)box('t',37*j,0,38,6,45,6);each(s=>band('g',0,45*s,0,63,9,50));ball('t',0,50,0,54,29,37);arc('y',0,83,0,15,14,5)}
 if(n==39){ball('g',0,-18,0,52,57,37);ball('y',0,41,0,47,16,38);ball('y',0,63,0,11,19,11);arc('g',48,0,0,37,42,9);curve('y',(i,t)=>20-15*t,[-29,-23,0],[-74,-10,0],[-50,38,0],[-102,34,0]);ball('y',0,-69,0,47,11,31)}
 if(n==40){shape('x',[[0,90],[66,34],[0,-39],[-66,34]],0,11);curve('y',8,[-54,23,11],[0,0,18],[33,64,11],[52,40,11]);curve('i',5,[0,-29,0],[54,-55,0],[6,-86,0]);bow('b','y',24,-62,5,18)}
 if(n>=41&&n<=44){let w=n==41?111:99;shape(c,[[-39,63],[39,63],[w,-66],[0,-82],[-w,-66]],0,17);box(c,0,61,0,43,12,21);if(n==42)for(let j=-5;j<=5;j++){ball('w',j*18,-69+j*j*.53,11,15);ball('w',j*8,60,16,11)}
 if(n==43)each(s=>curve('y',7,[s*33,58,11],[s*36,-60,21],[s*75,-60,17],[s*89,-52,7]))
 if(n==44)for(let j=-1;j<=1;j++)ball('y',j*44,7-39*j*j,18,16)}
 if(n==45)bow('p','f',0,19,0,88,true)
 if(n==46){shape('y',[[-81,57],[81,57],[0,-87]],0,14);curve('h',17,[-70,57,0],[0,75,0],[70,57,0]);for(let j=-1;j<=1;j++)ball('r',32*j,-26+j*j*47,15,15,15,6)}
 if(n==47){arc('h',0,0,0,54,54,26);arc('p',0,0,13,54,54,20);rep(10,(i,a)=>box('yblu'[i%4],53*C(a),53*S(a),33,9,4,4,a*3))}
 if(n==48)place(0,0,0,1,-.61,()=>{box('y',0,0,0,25,74,22);box('p',0,77,0,24,17,21);box('w',0,58,0,26,9,23);spike('h',0,-67,0,25,42,PI);spike('k',0,-94,0,10,16,PI)})
 if(n==49){box('l',0,0,0,75,68,34,0,.68);each(s=>each(t=>ball('l',63*s,58*t,0,17)))}
 if(n==50){ball('s',0,0,0,47,126,18,0,.87);curve('o',11,[-39,-19,7],[0,-38,24],[0,26,24],[39,17,7])}
}

function upperWear(n){
 let c='olnyrxs bpjtybehk tenwnwsodujwbsy rjbzt rjpwnkdk ljpty'.split(' ').join('')[n-1]
 c=['olnyrxsbpj','tyhe lc kte n'.split(' ').join(''),'wnwwodujwb','syrjbztrjp','wnkdkljp ty'.replace(' ','')][(n-1)/10|0][(n-1)%10]
 if(n==13)c='u'
 let trim='ilwvw bjiwi tbbwwi xyww r o b t y i w w k n i d j x w q w y y b w q y i t w g e i l'.split(' ').join('')[n-1]
 let long=n>40,bot=long?27:99,wide=[18,46,47,48,50].includes(n),d=long?123:115,w=long?159:152
 let rows=[[bot,w-4,d-4],[bot+8,w,d],[long?91:128,151,119],[160,153,121],[197,143,112],[221,123,97],[247,83,71],[249,71,62],[232,78,64],[213,115,88],[192,133,102],[159,142,111],[128,141,108],[bot,w-16,d-15]]
 loft(c,rows,0,0,1,36)
 const ring=(co,y,h=7,ww=157,dd=124)=>band(co,0,y,0,ww,h,dd,5)
 const collar=(co,hh=15)=>band(co,0,235,0,108,hh,87,9)
 const lapel=co=>each(s=>box(co,s*47,218,94,43,22,15,-s*.48))
 const button=(co,y,x=0,r=10)=>ball(co,x,y,124-((y-150)/15)**2-x*x/391,r,r,8)
 const buttons=(co,count=3,x=0,r=10)=>rep(count,j=>button(co,205-j*(long?49:37),x,r))
 const pocket=(co,x,y=148)=>box(co,x,y,123-.0027*x*x,26,21,9,0,.56)
 const center=(co,r=5)=>line(co,r,[0,238,79],[0,213,105],[0,173,122],[0,bot+5,d+1])
 const zip=co=>{center(co,4);box(co,0,210,117,9,13,6)}
 const hooded=co=>{each(s=>ball(co,57*s,228,63,74,24,44,s*.39));ball(co,0,231,-67,115,45,69)}
 each(s=>tagged(s>0?1:2,()=>place(111*s,206,0,1,s*PI/4,()=>{
 let a=[3,7,28,48,50].includes(n)?77:94,r=[18,46,47].includes(n)?66:52,sc=({6:'x',10:'w',15:'w',25:'q',36:'r',40:s>0?'b':'p'})[n]||c
 loft(sc,[[-a,r,52],[-a+9,r+2,53],[-40,55,59],[0,57,58],[27,45,49],[39,29,35],[41,12,15],[32,12,15],[14,39,40],[-32,44,46],[-a,r-10,43]],0,0,1,24)
 if(n!=9&&n!=21)band(trim||c,0,-a+7,0,r+4,10,56,6,1,24)
 if([3,22,32,37,45,47].includes(n))band(trim,0,-44,0,57,10,61)
 if(n==5||n==27)box('w',47*s,-35,22,10,53,17)
 if(n==31)for(let j=0;j<2;j++)ball('o',s*55,-24-35*j,8,16)
 if(n==35)cloud('w',0,-38,52,31)
 if(n==23||n==36)ball(n==23?'o':'z',0,0,0,66,43,66)
 if(n==48)ball('p',0,-20,0,67,58,65)
 })))
 switch(n){
 case 1:hooded(c);shape('i',[[-49,173],[49,173],[77,132],[77,117],[-77,117],[-77,132]],119,15);break
 case 2:collar(c,20);ring(c,107,12);for(let x of [-70,0,70])for(let j=0;j<4;j++)ball(c,x,131+j*23,123-x*x/391-3*j,14,19,10,(-1)**j*.64);break
 case 3:ring('w',139,13);ring('w',194,12,150,117);collar('r');break
 case 4:center('g');buttons('v',3,0,14);lapel(c);break
 case 5:collar(c);zip('w');break
 case 6:ring('b',125,31);collar(c);break
 case 7:lapel('j');buttons('i',2);break
 case 8:for(let j=-3;j<=3;j++)for(let k=0;k<4;k++)if((k+j)%2==0)box('w',j*36,119+k*30,121-j*j*4-1.6*k*k,19,16,6);lapel('b');buttons('i');break
 case 9:collar(c,26);band('p',0,245,0,116,14,96);break
 case 10:collar('w');ring('i',103,6);buttons('i');each(s=>box('i',s*82,143,104,8,22,8,-s*.53));break
 case 11:for(let j=0;j<3;j++)band('t',0,122+45*j,0,166-j*j*6,26,131-j*j*5,22);collar('t',23);break
 case 12:hooded(c);buttons('b',2,0,16);break
 case 13:lapel('b');center('w');each(s=>{pocket('b',s*62,160);button('w',170,62*s,9)});break
 case 14:case 44:collar('i',22);center('i',16);ring('i',bot+3,16,w+6,d+6);if(n==14)rep(19,(i,a)=>ball('i',153*C(a),104,118*S(a),17));break
 case 15:for(let j=-2;j<=2;j++)each(s=>{let x=j*46;line('v',3,[x-19,116,119-(x-19)**2/370],[x+16*s,168,122-(x+16*s)**2/370],[x+34*s,210,106-(x+34*s)**2/342])});buttons('w',2,0,15);break
 case 16:hooded(c);for(let j of [145,190]){box('d',0,j,125,58,8,7);box('i',0,j,135,13,20,8)}break
 case 17:lapel('x');line('w',5,[-43,105,117],[-41,155,122],[67,209,105]);each(s=>button('i',207,85*s,8));break
 case 18:shape('t',[[-86,226],[-204,147],[0,65],[204,147],[86,226]],96,28);line('y',10,[-159,155,123],[0,99,128],[159,155,123]);break
 case 19:lapel('e');each(s=>buttons('i',3,s*34));ring('e',150,12);box('i',0,150,128,27,18,7);box('e',0,150,132,16,10,5);break
 case 20:lapel('b');center('w');buttons('w',3,14);ring('w',101,5);break
 case 21:each(s=>buttons('r',2,s*42,12));collar('w');break
 case 22:ring('o',121,9);ring('o',181,10,154,123);center('n',10);break
 case 23:case 37:collar(n==23?'b':'t');box(n==23?'u':'i',0,170,119,71,32,12);for(let j=-1;j<=1;j++)ball('ryb'[j+1],j*40,170,132,12);box('b',0,124,121,35,9,9);break
 case 24:lapel('t');each(s=>pocket('t',s*62,137));center('w');break
 case 25:each(s=>box('y',s*67,169,108,13,62,8,-s*.2));ring('y',132,11);break
 case 26:lapel('i');center('d');ring('i',105);each(s=>pocket('h',s*64,136));break
 case 27:for(let j=-4;j<=4;j++)for(let k=0;k<2;k++)box((j+k)%2?'k':'w',j*25,148+k*25,121-1.9*j*j,13,13,5);collar(c);break
 case 28:curve('w',16,[-100,110,91],[0,162,162],[85,222,73]);collar('w');break
 case 29:each(s=>line('i',15,[s*81,231,75],[-s*37,141,127]));ring('k',136,13);bow('k','k',0,134,130,28,true);break
 case 30:each(s=>line('n',19,[s*110,226,63],[s*63,199,112],[0,182,128]));bow('y','y',0,175,129,34,true);break
 case 31:ball('i',0,158,111,74,62,23);stripes('h',0,151,134,55,3,2);break
 case 32:ring('d',122,13);ring('d',178,15);collar('y');break
 case 33:rep(9,(i,a)=>leaf('j',92*C(a),211,117*S(a),24,39,a));for(let j=-2;j<=2;j++)leaf('i',j*44,142+30*(j%2)**2,121-j*j*5,8,14);break
 case 34:ring('r',113,19);for(let j=-2;j<=2;j++){box('j',j*48,182,117-j*j*7,9,44,8);button('d',117,j*46,7)}break
 case 35:cloud('w',0,157,121,67);break
 case 36:ring('q',113);shape('r',[[-41,195],[41,195],[34,149],[0,129],[-34,149]],125,9);break
 case 38:shape('y',[[0,213],[45,213],[13,173],[48,173],[-30,112],[-4,154],[-37,154]],127,9);collar('u');break
 case 39:rep(12,(i,a)=>leaf('y',103*C(a),207,105*S(a),23,46,.8*C(a)));each(s=>leaf('i',s*26,132,122,13,31,s*-.81));break
 case 40:for(let j=0;j<2;j++)each(s=>box((j?'pb':'ly')[s>0?1:0],s*60,130+j*57,97,61,30,24));collar('p');break
 case 41:collar('w');box('w',0,193,112,12,32,8);buttons('i',2,0,7);pocket('w',61,169);break
 case 42:lapel('q');buttons('z',3);break
 case 43:case 45:case 46:each(s=>{for(let j=0;j<(n==45?2:1);j++)line(j?'y':trim,10,[s*(78+16*j),232,82],[s*(13+18*j),193,120],[s*(13+18*j),39,125])});ring(trim,35,10,162,127);break
 case 47:ring('f',59,24,162,127);for(let j=-2;j<=2;j++)box('y',j*48,58,154-j*j*8,13,13,7,.785);box('y',0,172,119,36,36,9,.785);box('f',0,172,129,24,24,7,.785);collar('g');break
 case 48:for(let j=0;j<3;j++)rep(14,(i,a)=>ball(j==1?'e':'p',(150-14*j)*C(a),54+j*46,(116-j*6)*S(a),47,38,39));bow('i','w',0,195,128,51,true);break
 case 49:hooded(c);center('i');ring('i',134,13);bow('i','w',0,137,132,43,true);break
 case 50:lapel('l');for(let j=-2;j<=2;j++)for(let k=0;k<2;k++)button('l',61+77*k+21*(j%2)**2,j*49,14);break
 }}

function bottom(n){
 let c=['nbjryptlvw','bylboiwhtl','lxsbypjslh','wnkhzubwnj','syrbbzlpwt'][(n-1)/10|0][(n-1)%10],skirt=n>=21&&n<=30||n==47||n==48
 let short=[11,23,25,37,47,48].includes(n)
 if(n==17)c='u'
 let hem=[1,2,6,10,15,17,40].includes(n)
 if(!skirt||short)each(s=>{limb=s>0?3:4;let main=n==9?(s>0?'b':'x'):n==23?'t':n==25?'n':n==47?'p':n==48?'h':short?(n==37?'k':'i'):c
 let rad=n==20?83:[6,10,43].includes(n)?74:65
 loft(main,[[33,rad-4,92],[40,rad,97],[65,n==20?67:rad+1,99],[93,68,101],[125,66,96],[129,55,85],[100,58,88],[44,54,83],[33,54,82]],s*78,5,.81,24)
 if(short&&!skirt)band(c,s*78,99,4,74,28,110,10,.77)
 if(hem||n==44||n==46)band(({1:'b',2:'i',6:'w',10:'i',15:'y',17:'b',40:'i',44:'x',46:'q'})[n],s*78,45,5,69,15,102,7,.84)
 });limb=0
 if(!skirt)loft(n==9?'i':c,[[51,30,32],[57,67,49],[74,111,72],[94,144,104],[117,151,120],[128,139,108],[127,126,99],[79,105,69],[65,55,41],[55,24,26]])
 band(n==43?'j':n==9?'i':c,0,118,0,154,13,122,8)
 if(skirt){limb=7
 let y=short?63:26,w=short?168:175
 loft(c,[[y,w+17,162],[y+7,w+17,161],[short?76:66,188,155],[95,172,140],[121,144,112],[118,133,101],[y,165,134]],0,0,1,80,n==21?16:0,n==21?7:0)
 if([22,23,25,26,47,48].includes(n))for(let j=0;j<([22,23,48].includes(n)?(n==22?3:2):1);j++)rep(14,(i,a)=>ball(n==48&&j?'i':n==26&&i%2?'f':c,(176-j*8)*C(a),y+13+j*28,(148-j*6)*S(a),39,n==26?54:n==25?41:27,31,n==26?C(a)*-.34:0))
 if(n==24){each(s=>box('b',92*s,68,145,29,25,9));for(let j=0;j<3;j++)ball('i',0,43+j*24,164-j*6,10)}
 if(n==27){band('g',0,35,0,198,8,166);for(let j=-2;j<=2;j++)box('y',j*52,66,162-7*j*j,14,14,8,.78)}
 if(n==28)for(let j=0;j<4;j++)band('bsyp'[j],0,38+23*j,0,202-j*6,15,170-j*5,12)
 if(n==29){each(s=>curve('w',6,[s*148,36,143],[s*82,29,192],[43,95,149]));bow('v','v',66,83,157,49,true)}
 if(n==30)for(let j=-3;j<=3;j++)for(let i=0;i<3;i++)if((j+i)%2==0)box('i',j*43,44+26*i,164-5*j*j-7*i,22,16,6)
 if(n==47||n==48)for(let j=-3;j<=3;j++)ball(n==47?'i':j%2?'y':'l',j*39,95+6*C(j*4),151-4*j*j,10,n==47?10:5,6,.57*j)
 limb=0;return}
 each(s=>{limb=s>0?3:4
 let x=78*s
 if([3,11,34,40].includes(n)){let col=n==34?'o':n==11?'i':n==40?'a':'j';box(col,113*s,79,88,33,29,16);box(col,113*s,90,101,34,12,9);ball('y',113*s,88,112,8)}
 if(n==4||n==37||n==36){box('w',s*125,76,84,10,40,10);if(n==36)for(let j=0;j<4;j++)box(j%2?'k':'w',s*119,45+18*j,90,14,10,7)}
 if(n==5||n==33)for(let j=-1;j<=1;j++)for(let k=0;k<3;k++)if((j+k)%2==0)box(n==5?'d':'w',x+j*38,48+k*31,105-14*j*j,20,16,6)
 if(n==6||n==10||n==18)for(let j=-1;j<=1;j++)ball(c,x+j*39,76,85-12*j*j,23,40,21,-j*.13)
 if(n==7||n==17||n==46)box(n==7?'y':n==17?'e':'b',x,70,106,32,25,8,.12*s,n==7?1:.53)
 if(n==8||n==43||n==49)for(let j=-1;j<=1;j++)ball(n==49?'d':'w',x+34*j,68+17*C(j*3+s),106-11*j*j,n==49?22:10,n==43?15:14,7,.51*j)
 if(n==12){line('t',4,[x,41,108],[x,89,110]);for(let j=-2;j<=2;j++)leaf('s',x+j*13,85-4*j*j,110,9,25,-j*.91)}
 if(n==13||n==14||n==16||n==32||n==42){for(let j=0;j<2;j++)band(n==13?'p':n==14?'b':n==16?'i':n==32?'y':'d',x,49+36*j,5,70,n==32?8:18,105,10,.82)}
 if(n==18||n==39)ball(n==18?'b':'g',x*.69,100,113,13,13,7)
 if(n==19)for(let j=0;j<2;j++)curve('w',8,[x-59,63+j*33,73],[x-18,103+j*33,129],[x+21,32+j*33,129],[x+58,67+j*33,77])
 if(n==31||n==35){if(n==31)arc('o',x,70,107,31,26,9);else{box('q',x,74,107,34,24,9);box('y',x,74,114,26,5,6)}}
 if(n==41)for(let j=0;j<3;j++)ball('i',s*125,49+j*23,77,15,8,9)
 if(n==44)for(let j=-1;j<=1;j++){box('j',x+j*35,85,106-j*j*13,7,27,6);leaf('d',x+j*31,46,107-j*j*11,5,9)}
 if(n==45)cloud('w',x,66,103,43)
 });limb=0
 if(n==33)box('w',0,91,115,103,29,11)
 if(n==34){band('o',0,110,0,155,12,122);box('y',0,104,126,22,14,6)}
 if(n==38)bow('i','w',0,103,122,34,true)
 if(n==41){curve('s',(i,t)=>28-21*t,[93,70,-54],[154,30,-121],[233,83,-91]);for(let j=0;j<3;j++)spike('o',143+j*27,71,-94,12,21)}
 if(n==2){each(s=>{box('i',s*104,100,87,7,21,6,-.92*s);box('u',s*42,110,113,6,12,5)});ball('i',0,103,116,9)}if(n==43)for(let j=-2;j<=2;j++)leaf('j',j*41,96,127-6*j*j,19,24,-.46*j)
 if(n==50)rep(20,(j,a)=>ball(j%2?'o':'w',161*C(a),92,127*S(a),39,34,37))
}
function shoes(n){
 let c=['olrtpbdlyx','ybhvczpkzb','dkt yaljchp'.replace(' ',''),'pd ayl yrqb j'.split(' ').join(''),'rjp lbrnatz'.replace(' ','')][(n-1)/10|0][(n-1)%10]
 let sole=['wwibwwdl yw'.replace(' ',''),'owkl iwwyqb'.replace(' ',''),'cktyawlchp','whi owwiibw'.replace(' ',''),'wjwlwkbktz'][(n-1)/10|0][(n-1)%10]
 each(s=>tagged(s>0?5:6,()=>place(80*s,0,0,1,0,()=>{
 let boot=n>=11&&n<=20||n==2||n==10||n==30,open=n>=21&&n<=25,high=boot?77:51
 let base=n==10?17:0
 box(sole,0,base+6,15,70,12,109,0,.55)
 if(!open){
 loft(c,[[base+7,68,108,0,15],[22,70,110,0,15],[36,69,104,0,13],[boot?42:44,67,96,0,6],[high+3,65,90],[high+5,55,79],[36,54,78],[12,53,85]],0,0,.73,28)
 ball(c,0,24,66,68,23,62,0,.72)
 band(c,0,high,0,65,7,91,5,.77)
 }else{
 box(sole,0,12,9,69,11,101,0,.64)
 if(n!=24)for(let j=0;j<(n==25?2:1);j++){let off=n==25?j*56-26:0;box(c,0,51,off+31,68,13,n==25?17:36);each(t=>box(c,t*60,33,off+31,12,27,n==25?17:35))}
 }
 let laces=(co,count=3)=>rep(count,i=>box(co,0,44+i*(boot?10:2),110-i*12,34,7,8))
 let cuff=(co,r=13)=>band(co,0,high,0,72,r,100,8,.78)
 let toe=co=>ball(co,0,24,99,61,23,32,0,.72)
 let spot=(co,x,y,z,r)=>ball(co,x,y,z,r,r,r)
 if([1,2,4,10,13,14,48].includes(n))laces(n==13?'r':n==4?'s':'w')
 if([1,3,9,11,13,14,16,18,20,41,48].includes(n))for(let j=-2;j<=2;j++)box(sole,0,1,15+j*41,67,8,17)
 switch(n){
 case 1:toe('w');break
 case 2:cuff('y');ball('g',s*67,76,16,8,12,13);break
 case 3:toe('i');each(t=>ball('i',t*66,34,39,7,9,9));break
 case 4:each(t=>curve('i',7,[61*t,24,81],[78*t,47,40],[67*t,9,0],[61*t,35,-54]));break
 case 5:each(t=>box('i',t*47,43,62,7,12,20,t*.29));break
 case 6:box('y',0,51,74,66,10,17);ball('w',59*s,43,62,10);break
 case 7:box('h',0,46,65,58,9,19);box('d',0,55,68,27,3,6);break
 case 8:bow('p','p',0,26,128,36);break
 case 9:for(let j=-2;j<=2;j++)ball('h',j*20,48-1.4*j*j,87+7*(j%2),7,4,8);curve('t',8,[-61,44,0],[0,95,-154],[61,44,0]);break
 case 10:each(t=>{for(let u of [-45,82])ball('v',57*t,7,u,21,21,21)});break
 case 11:cuff('o');leaf('b',0,54,101,12,16);break
 case 12:case 17:rep(14,(i,a)=>ball('i',57*C(a),76,83*S(a),17,18,19));if(n==17)rep(12,(i,a)=>ball('p',60*C(a),43,85*S(a),21));break
 case 13:cuff('c');break
 case 14:each(t=>line('i',5,[t*25,78,88],[-t*25,53,100]));break
 case 15:line('i',5,[-40,78,77],[0,54,94],[40,78,77]);break
 case 16:for(let j=0;j<2;j++){band('o',0,44+25*j,0,74,9,111,6,.78);box('y',0,44+j*25,112,17,10,6)}break
 case 18:band('y',0,64,0,73,13,103,6,.75);break
 case 19:for(let j=0;j<3;j++)box('q',0,47+j*8,99-17*j,61,6,9);break
 case 20:box('o',0,62,92,42,15,9);ball('i',s*66,38,0,11,22,22);break
 case 21:arc('c',-23*s,29,97,19,16,7);box('h',0,61,44,50,6,9);break
 case 22:flower('g','y',0,60,69,22);break
 case 23:ball('p',0,64,36,21,8,19);break
 case 24:each(t=>line('v',8,[0,21,92],[t*31,54,52],[t*58,15,-24]));flower('w','y',0,49,80,19);break
 case 25:for(let z of [0,58])box('i',s*41,66,z,16,8,16);break
 case 26:rep(7,(j)=>ball('w',16*(j-3),51-(j-3)**2,83,10));break
 case 27:curve('j',(i,t)=>27-22*t,[0,22,91],[0,21,157],[0,61,156]);flower('g','y',0,45,91,19);break
 case 28:box('d',0,0,-51,54,10,32);arc('h',0,28,123,25,9,4);break
 case 29:cuff('j',7);for(let j=-2;j<=2;j++)box('i',20*j,44-1.4*j*j,86,6,6,29);break
 case 30:cuff('w');ball('w',65*s,58,40,21);break
 case 31:each(t=>{ball('w',t*21,68,77,15,37,12,-t*.24);ball('p',t*21,70,86,9,26,6,-t*.24)});break
 case 32:case 35:ball(n==32?'i':'p',0,35,123,24,15,7);for(let j=-1;j<=1;j++)ball(n==32?'i':'p',j*24,46,109-5*j*j,9);if(n==35)each(t=>spike('p',41*t,38,69,17,30,-t*.34));break
 case 33:case 38:for(let j=-1;j<=1;j++)ball('i',j*36,22,120-8*j*j,16,17,n==33?28:10);break
 case 34:for(let j=-1;j<=1;j++)ball('y',j*42,20,104,29,16,55);break
 case 36:for(let j=0;j<2;j++)box('d',0,42,67+j*34,64,8,10);each(t=>ball('w',s*68,45+t*14,4,16,16,33));break
 case 37:for(let j=-2;j<=2;j++)ball('d',22*j,44-j*j,96-21*(j%2)**2,10,5,11);break
 case 39:spike('u',0,33,-85,25,62);band('i',0,18,14,72,6,108);break
 case 40:rep(7,(i,a)=>ball('a',48*C(a),42,61+47*S(a),21,12,22,0,.62));break
 case 41:rep(10,(i,a)=>leaf('a',58*C(a),53,80*S(a),14,17,a));for(let j=-1;j<=1;j++)leaf('i',j*29,32,126-j*j*8,7,10);break
 case 42:toe('r');for(let j=-1;j<=1;j++)ball('d',j*21,41,115-j*j*4,5);break
 case 43:case 44:rep(12,(i,a)=>{ball('i',57*C(a),53,83*S(a),17,16,22);if(n==43)box('ypb'[i%3],59*C(a),66,86*S(a),9,4,5,a)});if(n==44)ball('r',0,56,100,18);break
 case 45:cloud('w',0,32,120,45);break
 case 46:each(t=>{for(let j=0;j<2;j++){ball('k',t*64,12,j*104-43,12,23,23);ball('i',t*74,12,j*104-43,7,11,11)}box('y',t*36,24,120,16,5,7)});box('i',0,48,84,41,15,13);break
 case 47:box('w',0,46,95,49,24,21);box('b',0,53,115,36,11,5);arc('r',0,21,130,12,12,5);break
 case 48:each(t=>ball('w',66*t,35,32,10,21,21));break
 case 49:box('t',0,10,130,75,11,69);each(t=>box('s',32*t,19,141,6,5,46));break
 case 50:ball('b',0,33,118,20,18,9);each(t=>ball('o',s*64,29,42*t,14,31,32));ball('o',0,24,-110,22,22,48);break
 }
 })))
}
const names={
Head:'طاقية صوف|كاب|باكيت|قبعة قش|بيريه|طاقية نوم|قبعة أذنين|قبعة مطر|طوق فيونكة|سماعات|شماغ وعقال|غترة وعقال|شماغ شتوي|حجاب ناعم|حجاب بزهرة|طاقية مطرزة|هامة خليجية|قبعة مزارع|قبعة قبطان|قبعة صحراء|رائد فضاء|شيف|إطفائي|بنّاء|سباق|فارس|غوّاص|كاوبوي|محقق|تخرّج|قطة|أرنب|ثعلب الصحراء|مها|ديناصور|نحلة|فراولة|بطيخ|فطر|آيس كريم|غيمة|دوّامة كريمة|كعكتان|كيرلي|سبايكي|كاريه بغرّة|ضفيرتان|ذيل حصان|لهب|قوس قزح|غرّة ملفوفة|ربطتان منخفضتان|قصّة دائرية|موهوك|خصلة متموجة|ضفيرة تاج|مرفوع للخلف|أطراف مقلوبة|كعكة مضفّرة|طبقات أوراق|غرّة بزهرة|خصل حلزونية|نافورة|نصف رفعة|ربطات فقاعات|لفّتان أماميتان|طبقات قصيرة|ضفيرة جانبية|غرّة ستارة|موجة البحر',
Charm:'فيونكة|زهرة|نبتة|تاج|كرز|فراشة|نجمة منطلقة|غيمة ماطرة|حلوى|صدفة',
Face:'قلب|نجمة|لاصق بقلب|كوكب|كرز|موجة|زهرة|برق|بطيخ|فراشة|نظارة دائرية|نظارة قلوب|سباحة|نظارة نجوم|نظارة مستقبلية|شنب|لصقة زهرة|عدسة واحدة|ريشة|وردة بشريطة',
Back:'مدرسة|فيونكة|مستكشف|كيس رياضي|أذنا دب|شنطة فراولة|صندوق كنز|سلة نزهة|صندوق توصيل|كرة بشبكة|فراشة|نحلة|ببغاء|صقر|دعسوقة|أوراق|تنين|ذيل ثعلب|ذيل قطة|ذيل طاووس|سلحفاة|حلزون|أشواك ديناصور|قنفذ|محارة|صبارة|زهرة|بيت فطر|نخلة|قوس قزح|حقيبة فضاء|نفاثة|غوص|مفتاح ألعاب|مروحة|مظلة|لوحة ألوان|فانوس|دلة|طائرة ورقية|بطل خارق|ملكي|بشت|رداء منقط|فيونكة كبيرة|بيتزا|دونات|قلم|مخدة|لوح أمواج',
Top:'هودي|صوف|خطوط عريضة|كارديغان|رياضي|لونان|بولو|كاروهات|ياقة عالية|جامعي|شتوي|مطر|جينز|فرو|صديري مبطن|معطف عروات|درّاج|بونشو|معطف بحزام|بيجامة|شيف|إطفائي|فضاء|طبيب|بنّاء|طيار|سباق|كرة قدم|كاراتيه|بحار|ديناصور|نحلة|فراولة|بطيخ|غيوم|فارس|روبوت|بطل خارق|دوار الشمس|رقع|ثوب سعودي|ثوب شتوي|بشت|فروة|عباية سوداء|عباية ليلكية|جلابية|فستان|روب|قميص نوم',
Bottom:'جوغر|جينز|كارغو|رياضي|مربعات|بالوني|رقع الركب|بيجامة|لونان|سروال|شورت طويل|شاطئ|مخطط|ثلج|مطر|فرو|جينز برقع|مخمل|تموجات|أطراف واسعة|كسرات|كشكش|تول|تنورة جينز|تنورة بالونية|بتلات|خليجية|قوس قزح|لف بفيونكة|كاروهات|فضاء|إطفائي|شيف|بنّاء|فارس|سباق|كرة قدم|كاراتيه|بحار|مستكشف|ديناصور|نحلة|فراولة|بطيخ|غيوم|روبوت|قنديل|كب كيك|بقع|عوامة',
Shoes:'سنيكرز|سنيكرز عالي|قماش|جري|سهل اللبس|سير|لوفر|فيونكة|قبقاب|عجلات|مطر|ثلج|هايكنج|رباط|كاوبوي|فضاء|فرو|إطفائي|فارس|روبوت|نجدي|خليجي|شاطئ|شبشب إصبع|صندل|لؤلؤ|خف مطرز|خشبي|قش|شراب|أرنب|دب|ديناصور|بطّة|قطة|نحلة|دعسوقة|فيل|قرش|سلحفاة|فراولة|بطيخ|دونات|كب كيك|غيمة|سيارة|قارب|كرة قدم|زعنفة|صاروخ'}
/* eslint-enable */

  // ---------------------------------------------------------------- the wardrobe: which kinds there are, what everybody has from the start, what is only for girls and what only for boys (the others suit everybody)
  const L2 = s => new Set(s.split(" ").filter(Boolean).map(Number));
  const KINDS = [
    { k: "hair", slot: "h", type: "Head", a: 41, b: 70, name: "الشعر", one: "شعر", free: [47, 45], girl: L2("43 44 46 47 48 50 52 53 55 56 58 59 60 61 62 63 64 65 66 67 68 69"), boy: L2("41 45 49 51 54 57") },
    { k: "hat", slot: "h", type: "Head", a: 1, b: 40, name: "القبعات", one: "قبعة", free: [9, 14, 2, 11], girl: L2("1 4 5 9 14 15 17 31 32 37 40"), boy: L2("11 12 13 16 19 23 24 25 26 28 29 35") },
    { k: "top", slot: "t", type: "Top", a: 1, b: 50, name: "فوق", one: "لبس علوي", free: [33, 46, 1, 41], girl: L2("2 4 9 14 15 18 19 30 33 39 40 45 46 47 48 49 50"), boy: L2("10 17 20 22 25 26 27 28 29 31 36 37 38 41 42 43 44") },
    { k: "bottom", slot: "b", type: "Bottom", a: 1, b: 50, name: "تحت", one: "لبس سفلي", free: [21, 17, 1, 2], girl: L2("6 8 13 17 20 21 22 23 24 25 26 27 28 29 30 43 47 48 50"), boy: L2("3 10 11 12 32 34 35 36 37 38 41 46") },
    { k: "shoes", slot: "s", type: "Shoes", a: 1, b: 50, name: "الحذاء", one: "حذاء", free: [8, 2, 1, 21], girl: L2("2 5 8 14 17 24 26 27 30 31 35 37 41 43 44"), boy: L2("7 15 18 19 20 21 22 33 39 46 48 50") },
    { k: "back", slot: "k", type: "Back", a: 1, b: 50, name: "الظهر", one: "شي للظهر", free: [2, 11, 1, 41], girl: L2("2 6 8 11 12 15 16 19 20 22 25 27 30 45"), boy: L2("10 14 17 23 41 43") },
    { k: "face", slot: "f", type: "Face", a: 1, b: 20, name: "الوجه", one: "زينة وجه", free: [12, 11], girl: L2("1 3 5 7 10 12 14 17 20"), boy: L2("16") },
    { k: "charm", slot: "c", type: "Charm", a: 1, b: 10, name: "زينة الراس", one: "زينة راس", free: [1, 3], girl: L2("1 2 4 5 6"), boy: L2("") },
    { k: "mouth", slot: "m", type: "Mouth", a: 1, b: 10, name: "الفم", one: "فم", free: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], girl: null },
  ];
  names.Mouth = "ابتسامة|ضحكة|فم القطة|لسان برّا|نص ابتسامة|سنون الأرنب|ضحكة كبيرة|ابتسامة صغيرة|سن واحد|غمازات"; const NAMES = {}; for (const t in names) NAMES[t] = names[t].split("|"); NAMES.Top[49] = "بيجامة نوم";
  const SLOTS = "mhcftbsk", MAX = { m: 10, h: 70, c: 10, f: 20, t: 50, b: 50, s: 50, k: 50 }, MUST = { m: 1, t: 1, b: 1, s: 1 }, TYPE = { h: "Head", c: "Charm", f: "Face", t: "Top", b: "Bottom", s: "Shoes", k: "Back" };
  const kindOf = it => KINDS.find(q => q.slot === it[0] && +it.slice(1) >= q.a && +it.slice(1) <= q.b), isFree = it => { const q = kindOf(it); return !!q && q.free.includes(+it.slice(1)); }, isGirl = it => { const q = kindOf(it), n = +it.slice(1); return !q || !q.girl ? null : q.girl.has(n) ? true : q.boy.has(n) ? false : null; }, suits = (it, side) => side ? isGirl(it) !== (side === "b") : isGirl(it) === null;      // suits: side "g" or "b"; not known = only what is for everybody
  const nameOf = it => { const q = kindOf(it); return q ? NAMES[q.type][+it.slice(1) - 1] : ""; }, itemsOf = q => Array.from({ length: q.b - q.a + 1 }, (_, i) => q.slot + (q.a + i)), ITEMS = [].concat(...KINDS.map(itemsOf));
  // every colour is open for everybody. Charts of 9 families (red orange yellow lime green turquoise blue purple pink) in 6 steps from light to dark, and a row without a family.
  // Bodies are sweets, never the colour of a human skin (no peach, tan or brown); the owner's own eight are among them. SWEET: what somebody new gets at random
  const SWEET = "ff9cc2 fff6ee 93e6c3 8ed1ff ffe071 c6a5ff b9e769 ff8a7a ff72b6 f2464f ff8420 ffc400 5fdc7f 12e0d8 c4e6ff 2b8cf5 9b5ce2 ffd8e9 baf5f1 a6da2c".split(" ");
  const SKINS = "ffc9cf ffcf5c fff6c2 e5f6cb ccf4d3 baf5f1 c4e6ff e9dffe ffd8e9 ff8a7a ffb938 ffe071 b9e769 93e6c3 6ff0e8 8ed1ff c6a5ff ff9cc2 ff6b6b ffa01f ffd733 a6da2c 5fdc7f 12e0d8 5cb0ff b07cf7 ff72b6 f2464f ff8420 ffc400 8cc411 1fc45c 10c4bc 2b8cf5 9b5ce2 f0459f cc323e ee6400 e0b000 6d9a08 0f9548 00908b 1c63cc 7a3fc0 c22b80 892028 c44d00 b89200 4e6f08 0b6432 015c59 1b3f8a 4f2b85 812258 ffffff fff6ee e4e9f2 c9d0dc a3adbf 7b8597 5a6175 453f57 2c2836".split(" ");
  const DYES = "ffd3d3 fedfbb fff3bd e5f6cb ccf4d3 baf5f1 c9e4ff e4d8ff ffd3e6 ffa8a6 fec48a ffe98a cfee97 9feccd 74ece4 9fd0ff cdb5ff ffaed4 ff7f7c ffa752 ffda55 a7d947 65e287 25d8cf 64bfff b98bf5 ff85c3 f54a51 ff8b36 ffc62e 8abf14 1fc45c 15c6bd 2b8cf5 9a62e6 f1479f c62b37 dd5c00 dba400 5d7a2e 218d63 068a86 2263c4 7440bd c52c7f 84202a 9a3d00 8f6a00 45590c 0b5a35 0b5757 303f68 4a2a7a 7a2153 ffffff fff0d9 e6cda6 c49158 8a5232 55321f cbd2e0 7f8a9c 2b2833".split(" ");

  // ---------------------------------------------------------------- a look as a short word, e.g. "Aff9cc2.m1.h47.t33-0ffda55.b21.s8": shape, colour of the body, pieces with the colours that were changed
  const RE = /^([ACD])([0-9a-f]{6})((?:\.[mhcftbsk]\d{1,2}(?:-\d{1,2}[0-9a-f]{6})*)*)$/;
  function parse(code) {
    const q = typeof code === "string" && code.length < 400 && RE.exec(code); if (!q) return null; const o = { shape: q[1], skin: q[2], paint: {} }; for (const k of SLOTS) o[k] = MUST[k] || 0;
    for (const w of q[3].split(".").slice(1)) { const [a, ...dye] = w.split("-"), k = a[0], n = +a.slice(1); if (n > MAX[k]) continue; o[k] = n; if (dye.length) { o.paint[k] = {}; for (const d of dye) o.paint[k][+d.slice(0, -6)] = d.slice(-6); } } return o;
  }
  // MUST: these four are always named in the word, also when there is nothing (".t0"): a word that says nothing about them means number 1
  const code = o => o.shape + o.skin + SLOTS.split("").filter(k => o[k] || MUST[k]).map(k => "." + k + o[k] + Object.keys(o[k] && o.paint[k] || {}).map(i => "-" + i + o.paint[k][i]).join("")).join("");
  const clean = s => { const o = parse(s); return o ? code(o) : null; };
  // putting a piece on, or taking it off again when it is worn already. A hat leaves no room for something on the head, hair does
  function wear(o, it) { const k = it[0], n = +it.slice(1); delete o.paint[k]; if (o[k] === n && k !== "m") { o[k] = 0; return o; } o[k] = n; if (k === "h" && n <= 40 && o.c) { o.c = 0; delete o.paint.c; } if (k === "c" && o.h && o.h <= 40) { o.h = 0; delete o.paint.h; } return o; }
  const one = (L, r) => L[Math.floor(r() * L.length)];
  // a nice colour for the largest part of a piece. What is always black or white (thobe, bisht, shemagh …) keeps its colour
  const BRIGHT = "ffda55 f2a13b ff8b36 eb674e f54a51 ff89b9 d94284 bc8aef 854bc4 64bfff 3678dc 303f68 9feccd 15c6bd 218d63 a7d947 fff6e9 cbd2e0 42404b".split(" "), LOCKS = "42404b 633824 b06942 f2a13b ffe4b8 ff89b9 854bc4 64bfff 15c6bd b3262e".split(" "), SAME = { t: [41, 42, 43], h: [11, 12] };
  // what the games choose for a boy is never pink; whoever likes it paints it
  const PINK = "ff9cc2 ff72b6 ffd8e9 ff89b9 d94284".split(" "), hues = (L, girl) => girl === false ? L.filter(c => !PINK.includes(c)) : L;
  function tint(o, k, r, girl) { const n = o[k]; if (!n || SAME[k] && SAME[k].includes(n)) return; const c = colours(code(o), k); if (c.length) o.paint[k] = { [c[0][0]]: one(hues(k === "h" && n > 40 ? LOCKS : BRIGHT, girl), r) }; }
  function dressed(any, r, girl) { const o = parse(one(["A", "C", "D"], r) + one(hues(SWEET, girl), r)), h = r(); o.t = any("top"); o.b = any("bottom"); o.s = any("shoes"); o.m = any("mouth"); if (h < .5) o.h = any("hair"); else if (h < .92) o.h = any("hat"); if (!o.h || o.h > 40 && r() < .3) o.c = any("charm"); if (r() < .25) o.f = any("face"); if (r() < .3) o.k = any("back"); for (const [k, p] of [["t", .65], ["b", .5], ["s", .4], ["h", .5], ["k", .3]]) if (r() < p) tint(o, k, r, girl); return code(o); }
  // somebody new: a creature in things everybody has, all from the same half (girl true, false or undefined = either). A girl gets what is only for girls wherever there is something
  function starter(girl, r = Math.random) { if (girl === undefined || girl === null) girl = r() < .5; return dressed(k => { const q = KINDS.find(x => x.k === k), own = q.free.filter(n => isGirl(q.slot + n) === girl), any = q.free.filter(n => isGirl(q.slot + n) === null); return one(girl && own.length ? own : own.concat(any), r); }, r, girl); }
  // something else from what this phone owns
  function shuffle(r = Math.random) { const w = won(), side = wish() || who(), girl = side ? side === "g" : r() < .5; return dressed(k => { const L = itemsOf(KINDS.find(x => x.k === k)).filter(it => has(it, w)), F = L.filter(it => { const g = isGirl(it); return g === null || g === girl; }); return +one(F.length ? F : L, r).slice(1); }, r, girl); }
  // a computer player: anything from the whole wardrobe
  function guest(r = Math.random) {
    const girl = r() < .5, o = parse(one(["A", "C", "D"], r) + one(hues(SWEET, girl), r)), any = k => { const q = KINDS.find(x => x.k === k), L = []; for (let n = q.a; n <= q.b; n++) if (isGirl(q.slot + n) !== !girl) L.push(n); return one(L, r); };
    o.t = any("top"); o.b = any("bottom"); o.s = any("shoes"); o.m = any("mouth"); o.h = r() < .45 ? any("hair") : any("hat"); if (o.h > 40 && r() < .35) o.c = any("charm"); if (r() < .3) o.f = any("face"); if (r() < .35) o.k = any("back"); return code(o);
  }
  // the people in the games who are nobody's player (a referee, an auctioneer, drummers …), by number
  const CAST = ["A8ed1ff.m1.h11.t41.b1.s21", "Dff9cc2.m1.h14.t46.b1.s26", "C93e6c3.m2.h44.t1.b1.s1", "Affe071.m1.h48.t4.b21.s8", "Cff8a7a.m1.h2.t28.b37.s48", "A4fd6c9.m1.h12.t43.b1.s22", "Dc6a5ff.m1.h46.t33.b24.s5", "Ab9e769.m1.h15.t45.b1.s43", "D93e6c3.m2.h45.t5.b4.s4", "Affc22e.m1.h31.t2.b16.s32", "C8ed1ff.m1.h2-042404b.t3-0fff6e9-142404b.b1-042404b.s1", "Afff6ee.m2.t23.b31.s16.k31"];
  const of = n => CAST[((n | 0) % CAST.length + CAST.length) % CAST.length], look = q => typeof q === "string" ? clean(q) || CAST[0] : of(q || 0);

  // ---------------------------------------------------------------- one piece as numbers: P places, N directions, K which of its colours, G which limb, F triangles
  const SHAPE = { A: [210, 201, 195, 2, 0, 434], C: [226, 193, 177, 3.15, 0, 426], D: [189, 203, 179, 2.12, .239, 436] };
  // a point of a head: h half width, v height in units from the middle of the head
  const skinZ = (s, x, y) => { const [w, h, d, e, k] = SHAPE[s], Y = y / h, ky = 1 - k * clamp(Y, -.94, .93), r = 1 - A(x / (w * ky)) ** e - A(Y) ** e; return r <= 0 ? 0 : d * ky * r ** (1 / e); };
  function draw(type, n) {
    if (type === "Head") local(headFit, () => head(n));
    if (type === "Charm") place(0, (id === "C" ? 619 : id === "A" ? 635 : 639) + [0, 25, 42, 31, 25, 46, 32, 24, 41, 27, 36][n], 40, 1.48, 0, () => deco(n));
    if (type === "Face") local(headFit, () => onFace(n));
    if (type === "Back") local(([x, y, z]) => [-x, 152 + y, -140 - z], () => { back(n); box(n > 40 && n <= 44 ? "d" : "q", 0, 0, -18, 22, 21, 23); });
    if (type === "Top") local(([x, y, z]) => { const a = clamp((145 - y) / 44, 0, 1), k = 1 + (n > 40 ? .095 : .074) * a + (n > 40 ? .14 * clamp((80 - y) / 48, 0, 1) : 0); return [x * k, y, z * k]; }, () => upperWear(n));
    if (type === "Bottom") local(([x, y, z]) => { const t = clamp((y - 76) / 22, 0, 1), rr = H(x / 143, z / 113), h = rr > 1 ? 1 - t * .84 * (1 - 1 / rr) : 1; return [x * h, y, z * h]; }, () => bottom(n));
    if (type === "Shoes") local(([x, y, z]) => [x * (1 + .045 * clamp((y - 22) / 20, 0, 1)), y, z * (1 + .12 * clamp((y - 12) / 28, 0, 1))], () => shoes(n));
    if (type === "Skull") { const [w, h, d, e, k, cy] = SHAPE[id]; grid("#", fine ? 48 : 28, fine ? 32 : 20, (a, t) => { const p = PI * (t - .5), x = C(p) * C(a), y = S(p), z = C(p) * S(a), r = (A(x) ** e + A(y) ** e + A(z) ** e) ** (-1 / e), ky = 1 - k * clamp(y * r, -.94, .93); return [x * r * w * ky, cy + y * r * h, z * r * d * ky]; }); }
    // arms and legs, measured on the owner's body. The trunk is always inside the clothes
    if (type === "Arms") each(s => tagged(s > 0 ? 1 : 2, () => place(111 * s, 206, 0, 1, s * PI / 4, () => loft("#", [[-152, .1], [-150, 12], [-145, 24], [-135, 34], [-125, 40, 39], [-114, 43.5, 41], [-100, 45, 43], [-75, 46, 45], [-50, 46], [-49, .1]], 0, 0, 1, 24))));
    // only seen when somebody wears nothing above or below: the egg of the owner's body
    if (type === "Trunk") grid("#", fine ? 40 : 24, fine ? 24 : 14, (a, t) => { const p = PI * (t - .5); return [140 * C(p) * C(a), 157 + 105 * S(p), 109 * C(p) * S(a)]; });
    if (type === "Legs") each(s => tagged(s > 0 ? 3 : 4, () => loft("#", [[0, .1], [1, 26, 38], [5, 36, 53], [9, 41, 60], [16, 46.5, 67], [24, 50, 72], [32, 52, 74.5], [48, 54, 76.5], [70, 55, 77], [100, 55, 76], [120, 52, 70], [124, .1]], 80 * s, 9, .74, 24)));
  }
  const pieces = new Map();
  function piece(type, n, s, hi, far = 0) {
    const own = type === "Head" || type === "Face" || type === "Charm" || type === "Skull", key = type + n + (own ? s : "") + hi + (far ? "/" + far : ""); let q = pieces.get(key); if (q) return q;
    parts = {}; T = p => p; id = s; fine = hi; limb = 0; tall = far; chest = type === "Top" || type === "Trunk"; draw(type, n); tall = 0; const cols = Object.keys(parts); let nv = 0, nf = 0; for (const c of cols) { nv += parts[c].g.length; nf += parts[c].f.length; }
    q = { cols, P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), K: new Uint8Array(nv), G: new Uint8Array(nv), F: new Uint16Array(nf), area: cols.map(() => 0) }; let v = 0, f = 0; const { P, N } = q;
    cols.forEach((c, ci) => {
      const o = parts[c]; P.set(o.p, v * 3); q.G.set(o.g, v); q.K.fill(ci, v, v + o.g.length);
      for (let i = 0; i < o.f.length; i += 3) { const a = o.f[i] + v, b = o.f[i + 1] + v, d = o.f[i + 2] + v, A3 = a * 3, B3 = b * 3, D3 = d * 3, x1 = P[B3] - P[A3], y1 = P[B3 + 1] - P[A3 + 1], z1 = P[B3 + 2] - P[A3 + 2], x2 = P[D3] - P[A3], y2 = P[D3 + 1] - P[A3 + 1], z2 = P[D3 + 2] - P[A3 + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; q.area[ci] += H(x, y, z); q.F[f++] = a; q.F[f++] = b; q.F[f++] = d; for (const k of [A3, B3, D3]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } } v += o.g.length;
    });
    let top = 0; for (let i = 0; i < nv * 3; i += 3) { const l = H(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; if (P[i + 1] > top) top = P[i + 1]; } q.top = top; parts = {};
    pieces.set(key, q); if (pieces.size > 260) pieces.delete(pieces.keys().next().value); return q;
  }

  // ---------------------------------------------------------------- a whole character. q.fine, q.dye (colour of the shirt: a team, a helper), q.only (list of slots, for a picture of one piece), q.tall (so many units longer legs, and a longer chest)
  const hex3 = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)], models = new Map();
  // hem: from this height up a skirt or a long robe hides legs and shoes; they are made narrower there (shoes also flatter under a long one), or they would look out through it, most of all in a walk or a dance
  const shows = o => ({ hem: o.t > 40 ? 36 : [23, 25, 47, 48].includes(o.b) ? 66 : o.b > 20 && o.b < 31 ? 36 : 0, long: o.t > 40, legs: o.t > 40 || !o.b || !o.s || [11, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 37, 47, 48].includes(o.b) || o.s >= 21 && o.s <= 25 });
  function model(lk, q = {}) {
    lk = look(lk); const hi = q.fine ? 1 : 0, far = q.tall || 0, drawn = ["Bottom", "Legs", "Top", "Trunk"], dye = q.dye ? q.dye.replace("#", "").toLowerCase() : "", key = lk + "/" + hi + "/" + dye + "/" + (q.only || "") + "/" + far; let r = models.get(key); if (r) { models.delete(key); models.set(key, r); return r; }
    const o = parse(lk); if (dye && !o.t) o.t = 1; const w = shows(o), on = k => !q.only || q.only.includes(k), L = [], add = (type, n, kind, slot, up = 0) => L.push({ g: piece(type, n, o.shape, hi, drawn.includes(type) ? far : 0), kind, slot, up: drawn.includes(type) || type === "Shoes" ? up : up + far * (type === "Back" ? 1 + CHEST * .6 : 1 + CHEST), long: type === "Top" && n > 40, hem: type === "Legs" || type === "Shoes" ? w.hem : 0 });
    if (on("#")) add("Skull", 0, "head"); if (on("a")) { add("Arms", 0, "body"); if (w.legs) add("Legs", 0, "body"); if (!o.t || !o.b && !w.long) add("Trunk", 0, "body"); } if (o.t && on("t")) add("Top", o.t, "body", "t"); if (o.b && on("b") && !(w.long && on("t"))) add("Bottom", o.b, "body", "b"); if (o.s && on("s")) add("Shoes", o.s, "body", "s"); if (o.k && on("k")) add("Back", o.k, "back", "k"); if (o.h && on("h")) add("Head", o.h, "head", "h"); if (o.f && on("f")) add("Face", o.f, "head", "f");
    if (o.c && on("c")) { let up = 0; if (o.h > 40) { const h = piece("Head", o.h, o.shape, hi), c = SHAPE[o.shape], bare = c[5] + c[1] * .98; let y = bare; for (let i = 0; i < h.P.length; i += 3) if (A(h.P[i]) < 46 && h.P[i + 2] > 4 && h.P[i + 2] < 78 && h.P[i + 1] > y) y = h.P[i + 1]; up = M(0, y - bare - 5); } add("Charm", o.c, "head", "c", up); }
    let nv = 0, nf = 0; for (const e of L) { nv += e.g.K.length; nf += e.g.F.length; } r = { look: lk, o, P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), C: new Uint8Array(nv * 4), W: new Uint8Array(nv), F: new Uint16Array(nf), n: nv, top: 0, up: far * (1 + CHEST), shape: o.shape, skin: o.skin }; let v = 0, f = 0;
    for (const e of L) {
      const g = e.g, n = g.K.length, big = g.area.indexOf(M(...g.area)), cols = g.cols.map((c, i) => hex3(c === "#" ? o.skin : dye && e.slot === "t" && i === big ? dye : o.paint[e.slot] && o.paint[e.slot][i] || pal[c].toLowerCase()));
      r.P.set(g.P, v * 3); r.N.set(g.N, v * 3); if (far && e.slot === "k") for (let i = v * 3; i < (v + n) * 3; i += 3) { r.P[i] *= 1.24; r.P[i + 1] = 152 + (r.P[i + 1] - 152) * 1.24; r.P[i + 2] = -112 + (r.P[i + 2] + 112) * 1.24; } if (e.up) for (let i = 0; i < n; i++) r.P[(v + i) * 3 + 1] += e.up; if (e.hem) for (let i = v * 3; i < (v + n) * 3; i += 3) { const y = r.P[i + 1]; if (e.slot === "s" && e.hem < 40 && y > 22) r.P[i + 1] = 22 + (y - 22) * .42; const up = step(e.hem, e.hem + 34, y), toe = step(e.hem - 20, e.hem + 2, y), x = r.P[i] < 0 ? -80 : 80; r.P[i] = x + (r.P[i] - x) * (1 - .3 * up); r.P[i + 2] = 9 + (r.P[i + 2] - 9) * (1 - .17 * toe - .15 * up); } for (let i = 0; i < n; i++) { const c = cols[g.K[i]], j = (v + i) * 4; r.C[j] = c[0]; r.C[j + 1] = c[1]; r.C[j + 2] = c[2]; r.C[j + 3] = 255; r.W[v + i] = e.kind === "head" ? 9 : e.kind === "back" ? 8 : g.G[i] || (e.long && g.P[i * 3 + 1] < 112 ? 7 : 0); }
      for (let i = 0; i < g.F.length; i++) r.F[f++] = g.F[i] + v; v += n; r.top = M(r.top, g.top + e.up);
    }
    r.low = 0; if (o.f && on("f")) { const g = piece("Face", o.f, o.shape, hi), cy = SHAPE[o.shape][5]; let yb = 999; for (let i = 0; i < g.P.length; i += 3) if (A(g.P[i]) < 46 && g.P[i + 2] > 0 && g.P[i + 1] < yb) yb = g.P[i + 1]; if (yb < 900) r.low = clamp(30 - MY - (yb - cy), 0, 40); }
    models.set(key, r); if (models.size > 40) models.delete(models.keys().next().value); return r;
  }
  // which colours a piece has, the biggest first: [[number, hex]]
  function colours(lk, slot) { const o = parse(look(lk)); if (!o[slot] || slot === "m") return []; const g = piece(TYPE[slot], o[slot], o.shape, 1), all = g.area.reduce((a, b) => a + b, 0); return g.cols.map((c, i) => [i, o.paint[slot] && o.paint[slot][i] || pal[c].toLowerCase(), g.area[i] / all, pal[c].toLowerCase()]).sort((a, b) => b[2] - a[2]); }

  // ---------------------------------------------------------------- the mouth: the only thing in a face. A patch that follows the head, 216 × 162 units, its middle MY under the middle of the head
  const MW = 256, MH = 192, MY = 104, dark = h => { const [r, g, b] = hex3(h); return r * .3 + g * .59 + b * .11 < 118; };
  function patch(s, n = 14, k = 11, low = 0) {
    const P = [], N = [], U = [], F = [], cy = SHAPE[s][5], at = (x, y) => [x, cy + y, skinZ(s, x, y)]; for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / k, x = (u - .5) * 216, y = 81 - MY - v * 162 - low, a = at(x, y), b = at(x + 2, y), c = at(x, y + 2), q = unit(cross(b.map((e, z) => e - a[z]), c.map((e, z) => e - a[z]))); P.push(a[0] + q[0] * 2, a[1] + q[1] * 2, a[2] + q[2] * 2); N.push(...q); U.push(u, 1 - v); if (i < n && j < k) { const z = j * (n + 1) + i; F.push(z, z + n + 1, z + 1, z + 1, z + n + 1, z + n + 2); } } return { P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), F: new Uint16Array(F) };
  }
  // g: a canvas of MW × MH; style 1 … 10 is what the player chose, it shows when the character is simply happy
  function mouth(g, style, mood, skin) {
    const ink = dark(skin) ? "#ffe9d2" : "#542818", in1 = "#7a1f2a", pink = "#ff8a9a", R = 278; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, MW, MH); if (style === 0) return; g.translate(MW / 2, MH / 2); g.lineCap = g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = 10;
    const path = (...p) => { g.beginPath(); g.moveTo(p[0] * R, p[1] * R); if (p.length === 4) g.lineTo(p[2] * R, p[3] * R); else if (p.length === 6) g.quadraticCurveTo(p[2] * R, p[3] * R, p[4] * R, p[5] * R); else for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(p[i] * R, p[i + 1] * R, p[i + 2] * R, p[i + 3] * R, p[i + 4] * R, p[i + 5] * R); }, line = (...p) => { path(...p); g.stroke(); };
    // an open mouth is straight above and round below: a round one would look like an eye. The tongue has no line of its own
    const open = (w, y, d, teeth, tongue = .75) => { const f = () => { g.beginPath(); g.moveTo(-w * R, y * R); g.lineTo(w * R, y * R); g.bezierCurveTo(w * .96 * R, (y + d * 1.33) * R, -w * .96 * R, (y + d * 1.33) * R, -w * R, y * R); }; f(); g.fillStyle = in1; g.fill(); g.save(); g.clip(); if (teeth) { g.fillStyle = "#fff"; g.fillRect(-w * R, y * R - 2, w * 2 * R, teeth * R); } g.fillStyle = pink; g.beginPath(); g.ellipse(0, (y + d * 1.05) * R, w * tongue * R, d * .36 * R, 0, 0, TAU); g.fill(); g.restore(); f(); g.stroke(); };
    const smile = () => line(-.2, -.06, 0, .16, .2, -.06), rest = [
      smile, () => open(.2, -.07, .2, .045), () => line(-.17, -.05, -.17, .1, -.01, .1, 0, -.02, .01, .1, .17, .1, .17, -.05),
      () => { g.beginPath(); g.moveTo(-.07 * R, .03 * R); g.bezierCurveTo(-.08 * R, .25 * R, .12 * R, .25 * R, .11 * R, .02 * R); g.fillStyle = pink; g.fill(); g.lineWidth = 8; g.stroke(); g.lineWidth = 10; line(-.2, -.06, 0, .13, .2, -.06); }, () => line(-.17, .03, .05, .15, .22, -.09),
      () => { g.fillStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.roundRect(-.075 * R, .02 * R, .15 * R, .115 * R, .03 * R); g.fill(); g.stroke(); line(0, .05, 0, .125); g.lineWidth = 10; line(-.19, -.04, 0, .11, .19, -.04); }, () => open(.25, -.1, .3, .06), () => line(-.09, -.01, 0, .09, .09, -.01),
      () => { g.fillStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.moveTo(.055 * R, .025 * R); g.lineTo(.085 * R, .115 * R); g.lineTo(.135 * R, -.01 * R); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 10; smile(); }, () => { line(-.18, -.03, 0, .15, .18, -.03); g.lineWidth = 8; line(-.235, -.075, -.2, -.01, -.15, -.035); line(.235, -.075, .2, -.01, .15, -.035); },
    ];
    switch (mood) {
      case "grin": open(.22, -.08, .22, .05); break; case "joy": case "love": open(.25, -.1, .3, .06); break; case "wow": open(.15, -.13, .34, .045, .72); break; case "o": open(.1, -.08, .2, 0, .7); break;
      case "sad": line(-.18, .09, 0, -.12, .18, .09); break; case "angry": g.lineWidth = 11; line(-.18, .08, 0, -.07, .18, .08); break; case "cry": g.beginPath(); g.moveTo(-.2 * R, .13 * R); g.bezierCurveTo(-.2 * R, -.18 * R, .2 * R, -.18 * R, .2 * R, .13 * R); g.quadraticCurveTo(0, .04 * R, -.2 * R, .13 * R); g.fillStyle = in1; g.fill(); g.stroke(); break;
      case "grit": g.beginPath(); g.roundRect(-.21 * R, -.09 * R, .42 * R, .18 * R, .05 * R); g.fillStyle = "#fff"; g.fill(); g.stroke(); g.lineWidth = 5; g.strokeStyle = "#542818"; line(-.19, 0, .19, 0); for (const x of [-.1, 0, .1]) line(x, -.07, x, .07); break;
      case "dizzy": line(-.2, .02, -.12, -.12, -.06, .14, .03, 0, .1, -.12, .14, .12, .22, 0); break; case "puff": line(-.12, -.03, -.11, .08, -.01, .08, 0, -.01, .01, .08, .11, .08, .12, -.03); break; case "sleep": open(.09, -.03, .12, 0, .7); break; case "sly": line(-.17, .03, .05, .15, .23, -.1); break; case "neutral": line(-.13, .02, .13, .02); break;
      case "tongue": case "wink": rest[3](); break; default: (rest[(style || 1) - 1] || smile)();
    }
  }

  // ---------------------------------------------------------------- a small painter of its own (the phones load no 3D library): turns a model into a picture
  const kits = new Map(), buffer = (gl, t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  function gpu(own) {                                    // own: a canvas on the page. Without it a hidden one, for pictures
    let K = kits.get(own || 0); if (K && !K.gl.isContextLost()) return K; const cv = own || document.createElement("canvas"), gl = cv.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !own }); if (!gl || gl.isContextLost()) throw new Error("webgl");
    const mk = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u = {}, at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; at[n] = gl.getAttribLocation(p, n); } return { p, u, at }; };
    // pose: how far the two arms and the head are turned
    const head = "attribute vec3 p, n; attribute float g; uniform vec4 rot; uniform vec3 mid, sc, pose; uniform float fat, up, off; varying vec3 N;\nvec3 spin(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); }\nvec3 turn(vec3 v) { vec3 a = vec3(v.x * rot.x + v.z * rot.y, v.y, v.z * rot.x - v.x * rot.y); return vec3(a.x, a.y * rot.z - a.z * rot.w, a.z * rot.z + a.y * rot.w); }\nvec4 put() { vec3 o = vec3(0.); float a = 0.; if (g > 8.5) { o = vec3(0., 240. + up, 0.); a = pose.z; } else if (g > .5 && g < 1.5) { o = vec3(111., 206. + up, 0.); a = pose.x; } else if (g > 1.5 && g < 2.5) { o = vec3(-111., 206. + up, 0.); a = pose.y; }\nvec3 m = spin(n, a), q = turn(spin(p + vec3(0., off, 0.) - o, a) + o + m * fat - mid); N = turn(m); float w = 1. - q.z / 3000.; return vec4(q.xy * sc.xy + vec2(0., sc.z) * w, -q.z / 1400. * w, w); }\n";
    const body = mk(head + "attribute vec4 c; varying vec3 K; void main() { K = c.rgb; gl_Position = put(); }", "precision mediump float; varying vec3 N, K; uniform vec4 ink;\nvoid main() { if (ink.a > 0.) { gl_FragColor = vec4(ink.rgb, 1.); return; } vec3 m = normalize(N); if (!gl_FrontFacing) m = -m; float l = dot(m, normalize(vec3(-.42, .74, .62))), v = .72 + .15 * smoothstep(-.12, .1, l) + .13 * smoothstep(.34, .52, l), r = 1. - max(0., m.z); gl_FragColor = vec4(K * (v + smoothstep(.55, .8, r * r) * .1), 1.); }");
    const lips = mk(head + "attribute vec2 t; varying vec2 V; void main() { V = t; gl_Position = put(); }", "precision mediump float; varying vec3 N; varying vec2 V; uniform sampler2D map; void main() { gl_FragColor = texture2D(map, V); }");
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); const mc = document.createElement("canvas"); mc.width = MW; mc.height = MH; const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (own && !K) { cv.addEventListener("webglcontextlost", e => e.preventDefault()); cv.addEventListener("webglcontextrestored", () => kits.delete(cv)); }
    K = { cv, gl, body, lips, mc, mg: mc.getContext("2d"), tex, key: "", bufs: new Map(), pat: {} }; kits.set(own || 0, K); return K;
  }
  // q: w, h (pixels), yaw, pitch, mid [x, y, z], half (units from the middle to the upper edge), ink (units), mood (null = no mouth), bob, lift, pose, on (a canvas on the page). The picture lies in the canvas that comes back
  function paint(mo, q) {
    let K; try { K = gpu(q.on); } catch (e) { return raster(mo, q); }
    const { gl, cv } = K; if (cv.width !== q.w || cv.height !== q.h) { cv.width = q.w; cv.height = q.h; } gl.viewport(0, 0, q.w, q.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let b = K.bufs.get(mo); if (!b) { b = { p: buffer(gl, gl.ARRAY_BUFFER, mo.P), n: buffer(gl, gl.ARRAY_BUFFER, mo.N), c: buffer(gl, gl.ARRAY_BUFFER, mo.C), g: buffer(gl, gl.ARRAY_BUFFER, mo.W), f: buffer(gl, gl.ELEMENT_ARRAY_BUFFER, mo.F), n2: mo.F.length }; K.bufs.set(mo, b); if (K.bufs.size > 24) { const [k, o] = K.bufs.entries().next().value; for (const x of ["p", "n", "c", "g", "f"]) gl.deleteBuffer(o[x]); K.bufs.delete(k); } }
    const yaw = q.yaw || 0, pit = q.pitch || 0, bob = q.bob || 0, sy = 1 / q.half, set = P => { gl.useProgram(P.p); gl.uniform4f(P.u.rot, C(yaw), S(yaw), C(pit), S(pit)); gl.uniform3fv(P.u.mid, q.mid); gl.uniform3f(P.u.sc, sy * q.h / q.w * (1 - bob * .5), sy * (1 + bob), q.lift || 0); gl.uniform3fv(P.u.pose, q.pose || [0, 0, 0]); gl.uniform1f(P.u.up, mo.up || 0); gl.uniform1f(P.u.off, P === K.lips ? mo.up || 0 : 0); }, off = () => { for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i); }, at = (P, n, buf, k, t = gl.FLOAT, norm = false) => { const i = P.at[n]; if (i === undefined || i < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, t, norm, 0, 0); };
    off(); set(K.body); at(K.body, "p", b.p, 3); at(K.body, "n", b.n, 3); at(K.body, "c", b.c, 4, gl.UNSIGNED_BYTE, true); at(K.body, "g", b.g, 1, gl.UNSIGNED_BYTE); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.f); gl.disable(gl.BLEND);
    gl.uniform1f(K.body.u.fat, 0); gl.uniform4f(K.body.u.ink, 0, 0, 0, 0); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, b.n2, gl.UNSIGNED_SHORT, 0);
    if (q.ink) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(K.body.u.fat, q.ink); gl.uniform4f(K.body.u.ink, .169, .071, .024, 1); gl.drawElements(gl.TRIANGLES, b.n2, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); }
    if (q.mood !== null) {
      const pk = mo.shape + mo.low, pt = K.pat[pk] || (K.pat[pk] = (p => ({ p: buffer(gl, gl.ARRAY_BUFFER, p.P), n: buffer(gl, gl.ARRAY_BUFFER, p.N), t: buffer(gl, gl.ARRAY_BUFFER, p.U), f: buffer(gl, gl.ELEMENT_ARRAY_BUFFER, p.F), k: p.F.length }))(patch(mo.shape, 14, 11, mo.low))), key = mo.o.m + (q.mood || "happy") + mo.skin;
      gl.bindTexture(gl.TEXTURE_2D, K.tex); if (K.key !== key) { K.key = key; mouth(K.mg, mo.o.m, q.mood || "happy", mo.skin); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, K.mc); }
      off(); set(K.lips); gl.uniform1f(K.lips.u.fat, 0); at(K.lips, "p", pt.p, 3); at(K.lips, "n", pt.n, 3); at(K.lips, "t", pt.t, 2); if (K.lips.at.g >= 0) gl.vertexAttrib1f(K.lips.at.g, 9); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pt.f); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, pt.k, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
    }
    return cv;
  }
  // the same picture without the graphics chip, for a device that has none to give: slower and at half the sharpness
  let flat = null; function raster(mo, q) {
    const w = q.on ? m(260, q.w >> 1) : q.w >> 1, h = Math.round(w * q.h / q.w), cv = q.on || (flat || (flat = document.createElement("canvas"))); cv.width = w; cv.height = h; const g = cv.getContext("2d"), im = g.createImageData(w, h), D = im.data, Z = new Float32Array(w * h).fill(-1e9), yaw = q.yaw || 0, pit = q.pitch || 0, [cy, sy, cp, sp] = [C(yaw), S(yaw), C(pit), S(pit)], k = h / 2 / q.half, ps = q.pose || [0, 0, 0], up = mo.up || 0;
    const turn = (x, y, z) => { const a = x * cy + z * sy, b = z * cy - x * sy; return [a, y * cp - b * sp, b * cp + y * sp]; };
    const pass = (P, Nn, W, F, fat, shade, front) => {
      const n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Q = new Float32Array(n), L = new Float32Array(n); for (let i = 0; i < n; i++) { const j = i * 3, t = W ? W[i] : 9, a = t === 9 ? ps[2] : t === 1 ? ps[0] : t === 2 ? ps[1] : 0, ox = t === 1 ? 111 : t === 2 ? -111 : 0, oy = (t === 9 ? 240 : 206) + up, c = C(a), e = S(a), nx = Nn[j] * c - Nn[j + 1] * e, ny = Nn[j] * e + Nn[j + 1] * c, px = P[j] - ox, py = P[j + 1] - oy, v = turn((a ? px * c - py * e + ox : P[j]) + nx * fat - q.mid[0], (a ? px * e + py * c + oy : P[j + 1]) + ny * fat - q.mid[1], P[j + 2] + Nn[j + 2] * fat - q.mid[2]), p = 1 - v[2] / 3000, d = turn(nx, ny, Nn[j + 2]), l = d[0] * -.399 + d[1] * .703 + d[2] * .589, r = 1 - M(0, d[2]); X[i] = w / 2 + v[0] * k / p; Y[i] = h / 2 - v[1] * k / p - (q.lift || 0) * h / 2; Q[i] = v[2]; L[i] = .72 + .15 * step(-.12, .1, l) + .13 * step(.34, .52, l) + step(.55, .8, r * r) * .1; }
      for (let f = 0; f < F.length; f += 3) { const a = F[f], b = F[f + 1], c = F[f + 2], x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (front ? area >= 0 : area <= 0) continue; const xa = M(0, Math.ceil(m(x0, x1, x2) - .5)), xb = m(w - 1, Math.floor(M(x0, x1, x2) - .5)), ya = M(0, Math.ceil(m(y0, y1, y2) - .5)), yb = m(h - 1, Math.floor(M(y0, y1, y2) - .5));
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const u = ((x2 - x1) * (y + .5 - y1) - (y2 - y1) * (x + .5 - x1)) / area, v = ((x0 - x2) * (y + .5 - y2) - (y0 - y2) * (x + .5 - x2)) / area, t = 1 - u - v; if (u < 0 || v < 0 || t < 0) continue; const z = Q[a] * u + Q[b] * v + Q[c] * t, i = y * w + x; if (z < Z[i]) continue; shade(i * 4, a, b, c, u, v, t, L[a] * u + L[b] * v + L[c] * t, () => { Z[i] = z; }); } }
    };
    pass(mo.P, mo.N, mo.W, mo.F, 0, (i, a, b, c, u, v, t, l, ok) => { ok(); a *= 4; D[i] = mo.C[a] * l; D[i + 1] = mo.C[a + 1] * l; D[i + 2] = mo.C[a + 2] * l; D[i + 3] = 255; }, true); if (q.ink) pass(mo.P, mo.N, mo.W, mo.F, q.ink, (i, a, b, c, u, v, t, l, ok) => { ok(); D[i] = 43; D[i + 1] = 18; D[i + 2] = 6; D[i + 3] = 255; }, false);
    if (q.mood !== null) { const e = document.createElement("canvas"); e.width = MW; e.height = MH; const eg = e.getContext("2d"); mouth(eg, mo.o.m, q.mood || "happy", mo.skin); const E = eg.getImageData(0, 0, MW, MH).data, p = patch(mo.shape, 14, 11, mo.low), U = p.U; if (up) for (let i = 1; i < p.P.length; i += 3) p.P[i] += up; pass(p.P, p.N, null, p.F, 0, (i, a, b, c, u, v, t) => { const x = clamp((U[a * 2] * u + U[b * 2] * v + U[c * 2] * t) * MW | 0, 0, MW - 1), y = clamp((1 - (U[a * 2 + 1] * u + U[b * 2 + 1] * v + U[c * 2 + 1] * t)) * MH | 0, 0, MH - 1), j = (y * MW + x) * 4, al = E[j + 3] / 255; if (!al) return; for (let z = 0; z < 3; z++) D[i + z] = D[i + z] * (1 - al) + E[j + z] * al; }, true); }
    g.putImageData(im, 0, 0); return cv;
  }
  // the head as a round picture. The lower edge follows the circle, a high hat may look out above it
  const heads = new Map();
  function portrait(lk, mood = "happy", px = 168, dye = "") {
    lk = look(lk); const key = lk + mood + px + dye; let u = heads.get(key); if (u !== undefined) return u; const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d");
    try { const mo = model(lk, { dye }), cv = paint(mo, { w: px * 2, h: px * 2, yaw: -.32, pitch: .06, mid: [0, SHAPE[mo.shape][5] + 22, 0], half: 300, ink: 5, mood }); g.beginPath(); g.moveTo(0, 0); g.lineTo(px, 0); g.lineTo(px, px * .5); g.arc(px / 2, px / 2, px * .455, 0, PI); g.lineTo(0, px * .5); g.closePath(); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, px, px); } catch (e) { console.error(e); }
    u = c.toDataURL(); heads.set(key, u); if (heads.size > 160) heads.delete(heads.keys().next().value); return u;
  }
  // one piece alone (hats, hair and things for the face on the player's own head), painted into a canvas g of px × px
  const ZONE = { h: [[0, 470, 0], 335, -.42, .1], f: [[0, 400, 0], 235, -.3, .02], c: [[0, 640, 40], 170, -.35, .08], t: [[0, 172, 0], 205, -.36, .14], b: [[0, 84, 0], 172, -.36, .16], s: [[0, 42, 10], 168, -.62, .32], k: [[0, 150, -160], 150, PI - .42, .1], m: [[0, 330, 0], 112, 0, -.35] };
  function thumb(g, px, it, lk, q = {}) {
    const o = parse(look(lk)), k = it[0], n = +it.slice(1), worn = o[k] === n; if (q.paint) o.paint[k] = q.paint; else if (!worn) delete o.paint[k]; o[k] = n; const [mid, half, yaw, pitch] = ZONE[k], long = k === "t" && n > 40, only = k === "h" || k === "f" || k === "m" ? "#" + k : k, tall = k === "h" && [42, 63, 7, 33, 32, 34].includes(n) ? 1.16 : 1; if (k === "f" || k === "m") o.h = 0; const mo = model(code(o), { only });
    const cv = paint(mo, { w: px * 2, h: px * 2, yaw: q.yaw === undefined ? yaw : q.yaw, pitch, mid: k === "h" ? [0, mid[1] + SHAPE[o.shape][5] - 434 + (tall > 1 ? 40 : 0), 0] : long ? [0, 142, 0] : mid, half: long ? 215 : k === "k" && [13, 14, 20].includes(n) ? 200 : half * tall, ink: half * .017, mood: k === "f" || k === "m" || k === "h" ? "happy" : null }); g.clearRect(0, 0, px, px); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, px, px);
  }

  // a piece without anybody in it (a present that has just been opened): how it stands in the middle of a picture, whichever way it is turned. mid and half are for paint()
  const boxes = new Map(); function solo(it, lk, dye) {
    const o = parse(look(lk)), k = it[0], n = +it.slice(1); for (const s of SLOTS) if (s !== k && s !== "m") o[s] = 0; if (o[k] !== n) delete o.paint[k]; if (dye) o.paint[k] = dye; o[k] = n; const mo = model(code(o), { only: k, fine: 1 }), key = it + o.shape; let b = boxes.get(key);
    if (!b) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = mo.P; for (let i = 0; i < P.length; i += 3) for (let j = 0; j < 3; j++) { if (P[i + j] < lo[j]) lo[j] = P[i + j]; if (P[i + j] > hi[j]) hi[j] = P[i + j]; } const mid = lo.map((v, j) => (v + hi[j]) / 2); let r = 0, h = 0; for (let i = 0; i < P.length; i += 3) { r = M(r, H(P[i] - mid[0], P[i + 2] - mid[2])); h = M(h, A(P[i + 1] - mid[1])); } b = { mid, r, h, half: M(r, h * 1.04 + r * .16) * 1.1 }; boxes.set(key, b); }
    return { mo, mid: b.mid, half: b.half, r: b.r, h: b.h };
  }
  // the same as a still picture of px × px in the canvas g
  function alone(g, px, it, lk, q = {}) { const s = solo(it, lk, q.paint), back = it[0] === "k", cv = paint(s.mo, { w: px * 2, h: px * 2, yaw: q.yaw === undefined ? back ? PI - .5 : -.5 : q.yaw, pitch: q.pitch === undefined ? .16 : q.pitch, mid: s.mid, half: s.half, ink: s.half * .02, mood: null }); g.clearRect(0, 0, px, px); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, px, px); }

  // ---------------------------------------------------------------- for the 3D figures of the games: which bones a point follows. Numbers as in stage3d.js: body 0, head 1, upper and lower arm left 2 3, right 5 6, leg 8 11, foot 10 13
  const step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  function weights(mo) {
    const n = mo.n, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), P = mo.P, up = mo.up || 0;
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1] - up, k = mo.W[i], j = i * 4; let a = 0, b = 0, c = 0, wb = 0, wc = 0;
      if (k === 9) a = 1; else if (k === 1 || k === 2) { const s = k === 1 ? 1 : -1; a = s > 0 ? 2 : 5; b = a + 1; c = a + 2; const l = ((x - s * 111) * s + 206 - y) * Math.SQRT1_2; wc = step(86, 112, l); wb = step(30, 92, l) - wc; if (wb < 0) wb = 0; } else if (k === 3 || k === 4) { a = k === 3 ? 8 : 11; } else if (k === 5 || k === 6) a = k === 5 ? 10 : 13; else if (k === 7) { const w = .8 * step(112, 42, y), l = step(-70, 70, x); b = 8; c = 11; wb = w * l; wc = w * (1 - l); }
      I[j] = a; I[j + 1] = b; I[j + 2] = c; W[j] = 1 - wb - wc; W[j + 1] = wb; W[j + 2] = wc; } return { I, W };
  }

  // ---------------------------------------------------------------- the collection on this phone: what was won. Everybody always has the free things
  const store = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
  const won = () => new Set((store.get("mochiOwn") || "").split(",").filter(it => ITEMS.includes(it))), has = (it, w) => isFree(it) || (w || won()).has(it);
  const keep = it => { const w = won(); w.add(it); store.set("mochiOwn", [...w].join(",")); }, who = v => { if (v === "g" || v === "b") store.set("mochiWho", v); const w = store.get("mochiWho"); return w === "g" || w === "b" ? w : ""; }, wish = v => { if (v !== undefined) store.set("mochiPick", v); const p = store.get("mochiPick"); return p === null ? who() : p; };
  // won, but not looked at yet
  const fresh = () => new Set((store.get("mochiNew") || "").split(",").filter(it => ITEMS.includes(it))), seen = it => { const f = fresh(); if (f.delete(it)) store.set("mochiNew", [...f].join(",")); };
  // who: is the player a girl ("g") or a boy ("b")? Asked once, at the start (who.js). wish: which half the wardrobe shows, "" = all; only a filter, it decides nothing about the presents.
  // Not asked yet: only pieces that are for everybody come
  // a present: something that this phone does not have yet and that suits its player. Never the same piece twice, never anything that is only for the other half; "" = everything that suits them is theirs.
  // Every kind has the same chance, and as long as there is a choice: not the kinds of the last three presents, nothing that somebody else got on this TV today (not: "h3,t12"), and when several
  // win together (of: [which of them, how many]) every one of them something else
  function prize(q = {}, r = Math.random) {
    const w = won(), side = who(), not = new Set(String(q.not || "").split(",")), [i, n] = q.of || [0, 1], last = (store.get("mochiKinds") || "").split(",").filter(Boolean); let L = KINDS.map(k => itemsOf(k).filter(it => !has(it, w) && suits(it, side))).filter(l => l.length); if (!L.length) return "";
    const only = f => { const M = L.map(l => l.filter(f)).filter(l => l.length); if (M.length) L = M; }; if (n > 1) only(it => +it.slice(1) % n === i % n); only(it => !not.has(it)); only(it => !last.includes(kindOf(it).k));
    const it = one(one(L, r), r); keep(it); store.set("mochiNew", [...fresh().add(it)].join(",")); store.set("mochiKinds", [kindOf(it).k, ...last].slice(0, 3).join(",")); return it;
  }
  // how many pieces are theirs, and how many that can become: what is only for the other half does not count
  const count = () => { const w = won(), side = who(), n = ITEMS.filter(it => has(it, w)).length; return [n, n + ITEMS.filter(it => !has(it, w) && (!side || suits(it, side))).length]; };
  // the look of this phone's player; the first time somebody new
  const mine = v => { if (v) { const c = clean(v); if (c) store.set("mochiLook", c); return c; } let c = clean(store.get("mochiLook")); if (!c) { const w = who(); c = starter(w ? w === "g" : undefined); store.set("mochiLook", c); } return c; };

  // the answer is there: a character that nobody has dressed yet, and that has won nothing, gets clothes that suit it. Every other one stays as it is
  const greet = () => { if (!store.get("mochiMet") && !won().size && who()) return mine(starter(who() === "g")); return mine(); };

  return { KINDS, ITEMS, SKINS, DYES, SLOTS, SHAPE, MW, MH, TYPE, parse, code, clean, wear, look, of, starter, guest, shuffle, model, colours, patch, mouth, paint, face: portrait, thumb, solo, alone, weights, kindOf, itemsOf, isFree, isGirl, suits, nameOf, has, won, keep, who, wish, prize, fresh, seen, count, mine, greet, piece, shows, dark, hex3, store, raster };
})();
if (typeof module !== "undefined") module.exports = { Mochi };
