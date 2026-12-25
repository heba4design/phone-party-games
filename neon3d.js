// The 3D world of the neon race: track, scenery, obstacles, runners. Used by runner.html.
// Everyone runs on the same track; positions are given as distance along it, lane and height.
export const LW = 2.3;                   // lane width in metres
export const ZONE_LEN = 350;
export const ZONES = [
  { name: "مدينة النيون", top: 0x0b0326, hor: 0xff4fa3, sun: 0xffc23d, a: 0xff4fa3, b: 0x3be8ff, road: 0x170a30, kind: 1 },
  { name: "بحر النور", top: 0x021526, hor: 0x0fb5c9, sun: 0xd8fbff, a: 0x3bf0ff, b: 0x7dffb0, road: 0x04202e, kind: 2 },
  { name: "الفضاء", top: 0x03020c, hor: 0x5a2bd6, sun: 0xd9b3ff, a: 0xa86bff, b: 0xffd43b, road: 0x0d0824, kind: 0 },
  { name: "أرض الحمم", top: 0x1a0404, hor: 0xff5a1a, sun: 0xffd36e, a: 0xff7a1a, b: 0xffd43b, road: 0x240c06, kind: 3 },
  { name: "الغابة المضيئة", top: 0x02130f, hor: 0x1fa866, sun: 0xeaffb0, a: 0x6bff8e, b: 0xff5fd0, road: 0x06201a, kind: 4 },
  { name: "صحراء القمر", top: 0x120b36, hor: 0xff8a3d, sun: 0xfff3cf, a: 0xffb13d, b: 0xff5fa8, road: 0x2a1408, kind: 5 },
  { name: "وادي الثلج", top: 0x061a45, hor: 0x4fa6f0, sun: 0xffffff, a: 0x8fe9ff, b: 0xc9a6ff, road: 0x0a2140, kind: 6 },
];
export const SEG_NAME = { loop: "لفّة 360!", cork: "بريمة 360!", tunnel: "النفق الدوّار!", drop: "نزلة قوية!" };

export function createWorld(THREE, canvas) {
  THREE.ColorManagement.enabled = false;
  const V3 = THREE.Vector3, C = h => new THREE.Color(h), TAU = Math.PI * 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(64, 1, 0.1, 900);
  const U = { uT: { value: 0 }, uFog: { value: C(0) }, uA: { value: C(0) }, uB: { value: C(0) }, uTop: { value: C(0) }, uHor: { value: C(0) },
    uSun: { value: C(0) }, uKind: { value: 1 }, uGA: { value: 1 }, uCam: { value: new V3() } };
  const FOG = "float fogF(float d){ return smoothstep(70., 240., d); }\n";
  const smooth = u => u * u * (3 - 2 * u);
  const ease = u => u - Math.sin(TAU * u) / TAU;

  // ---------------------------------------------------------------- the track: one frame per metre
  let F = [], segs = [], head = 0, pos = new V3(), rnd = Math.random, lastKind = "", lastSide = 1, sinceBig = 0, bag = [];
  function mulberry(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function frameAt(c, h, pitch, roll, lift, by, kind) {
    const f = new V3(-Math.sin(h) * Math.cos(pitch), Math.sin(pitch), -Math.cos(h) * Math.cos(pitch));
    const r0 = new V3(Math.cos(h), 0, -Math.sin(h)), u0 = new V3().crossVectors(r0, f);
    const u = u0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(r0, Math.sin(roll));
    const r = r0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(u0, -Math.sin(roll));
    const p = c.clone();
    if (lift) p.addScaledVector(u0, lift).addScaledVector(u, -lift);     // turn around an axis above the road
    F.push({ p, t: f, u, r, by, h, kind });
  }
  function addSeg(kind) {
    const from = F.length, h0 = head, y0 = pos.y, side = rnd() < 0.5 ? -1 : 1;
    let L = 50, A = 0;
    if (kind === "straight") L = 30 + Math.floor(rnd() * 25);
    else if (kind === "curve") { L = 75 + Math.floor(rnd() * 35); A = (Math.abs(h0) > 0.4 ? -Math.sign(h0) : side) * (0.6 + rnd() * 0.6); }
    else if (kind === "hill") { L = 95; A = 0.42 + rnd() * 0.14; }
    else if (kind === "drop") L = 130;
    else if (kind === "loop") L = 135;
    else if (kind === "cork") L = 115;
    else if (kind === "tunnel") { L = 160; A = -h0 * 0.8; }
    if (kind === "loop" || kind === "cork" || kind === "tunnel") lastSide = -lastSide;
    for (let s = 1; s <= L; s++) {
      const u = s / L;
      let pitch = 0, roll = 0, lift = 0;
      if (kind === "curve") { head = h0 + A * ease(u); roll = -Math.sign(A) * 0.55 * Math.sin(Math.PI * u) ** 2; }
      else if (kind === "hill") pitch = A * Math.sin(TAU * u);
      else if (kind === "drop") pitch = -0.92 * Math.sin(Math.PI * u) ** 2;
      else if (kind === "loop") pitch = TAU * ease(u);
      else if (kind === "cork") { roll = TAU * ease(u) * lastSide; lift = 4.6; }
      else if (kind === "tunnel") { head = h0 + A * ease(u); roll = TAU * smooth(u) * lastSide; lift = 2.6; }
      pos.add(new V3(-Math.sin(head) * Math.cos(pitch), Math.sin(pitch), -Math.cos(head) * Math.cos(pitch)));
      if (kind === "loop") pos.addScaledVector(new V3(Math.cos(head), 0, -Math.sin(head)), 15 * lastSide * (smooth(u) - smooth((s - 1) / L)));
      frameAt(pos, head, pitch, roll, lift, kind === "loop" ? y0 : pos.y, kind);
    }
    segs.push({ kind, from, to: F.length });
    lastKind = kind;
  }
  const BIG = ["loop", "cork", "tunnel", "drop"];
  function ensure(d) {
    while (F.length < d + 10) {
      if (BIG.includes(lastKind)) { addSeg("straight"); continue; }
      if (sinceBig >= 1) {
        if (!bag.length) bag = BIG.map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        sinceBig = 0; addSeg(bag.pop()); continue;
      }
      sinceBig++; addSeg(rnd() < 0.6 ? "curve" : "hill");
    }
  }
  const newS = () => ({ p: new V3(), t: new V3(), u: new V3(), r: new V3(), by: 0, h: 0, kind: "" });
  function sample(d, o) {
    d = Math.max(0, Math.min(F.length - 2, d));
    const i = Math.floor(d), k = d - i, a = F[i], b = F[i + 1];
    o.p.lerpVectors(a.p, b.p, k); o.t.lerpVectors(a.t, b.t, k).normalize(); o.u.lerpVectors(a.u, b.u, k).normalize(); o.r.lerpVectors(a.r, b.r, k).normalize();
    o.by = a.by + (b.by - a.by) * k; o.h = a.h; o.kind = a.kind;
    return o;
  }

  // ---------------------------------------------------------------- materials
  const stripV = `attribute vec2 aXD; attribute vec3 aA, aB, aR; varying vec2 vXD; varying vec3 vA, vB, vR; varying float vZ;
    void main(){ vXD=aXD; vA=aA; vB=aB; vR=aR; vec4 m=modelViewMatrix*vec4(position,1.); vZ=length(m.xyz); gl_Position=projectionMatrix*m; }`;
  const roadMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: stripV,
    fragmentShader: FOG + `varying vec2 vXD; varying vec3 vA, vB, vR; varying float vZ; uniform float uT; uniform vec3 uFog;
      float ln(float v, float w){ float a=fwidth(v); return smoothstep(w+a, w, abs(v)); }
      void main(){
        float x=vXD.x, d=vXD.y;
        vec3 c=vR*(.8+.25*step(.5,fract(d/8.)));
        float gx=ln(fract(x/1.15+.5)-.5,.02), gy=ln(fract(d/2.)-.5,.02);
        c+=vA*(gx+gy)*.13*(1.-smoothstep(20.,80.,vZ));
        float lane=ln(abs(x)-1.15,.05)*step(.45,fract(d/5.)); c=mix(c,vec3(1.),lane*.75);
        float run=fract(d/40.-uT*.55); c+=vB*smoothstep(.12,0.,run)*.35;
        float ch=abs(fract(d/10.+abs(x)*.12)-.5); c+=vB*smoothstep(.03,0.,ch)*.22;
        float e=smoothstep(3.1,3.9,abs(x)); c+=vA*e*e*.8;
        if(abs(x)>3.82) c=mix(vA,vec3(1.),.18)*(1.+.25*sin(d*.63-uT*9.));
        if(!gl_FrontFacing) c=vR*1.4+vA*(gy*.5+e);
        gl_FragColor=vec4(mix(c,uFog,fogF(vZ)),1.);
      }` });
  const tubeMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: stripV,
    fragmentShader: FOG + `varying vec2 vXD; varying vec3 vA, vB, vR; varying float vZ; uniform float uT;
      void main(){
        float a=vXD.x, d=vXD.y;
        float ring=smoothstep(.12,0.,abs(fract(d/5.)-.5));
        float sp=smoothstep(.34,.5,abs(fract(a*4.+d/40.-uT*.35)-.5));
        float sq=step(.82,fract(sin(floor(a*32.)*12.9+floor(d/2.5)*78.2+floor(uT*2.))*437.5));
        vec3 c=vA*ring*.9+vB*sp*.5+mix(vA,vB,.5)*sq*.35+vA*.06;
        gl_FragColor=vec4(c*(1.-fogF(vZ)),1.);
      }` });
  const litV = `varying vec3 vN, vC, vV, vP, vO; varying float vZ; uniform vec3 uCol;
    void main(){
      vec4 q=vec4(position,1.); vec3 n=normal, s=vec3(1.); vC=uCol; vO=position;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        n=mat3(instanceMatrix)*(n/max(s*s,vec3(.0001)));
      #endif
      #ifdef USE_INSTANCING_COLOR
        vC*=instanceColor;
      #endif
      vP=position*s; vec4 m=modelViewMatrix*q; vV=normalize(-m.xyz); vN=normalize(normalMatrix*n); vZ=length(m.xyz); gl_Position=projectionMatrix*m;
    }`;
  const lit = (color, o = {}) => new THREE.ShaderMaterial({ transparent: !!o.alpha || !!o.ghost, side: o.side || THREE.FrontSide, defines: o.def || {},
    uniforms: Object.assign({}, U, { uCol: { value: C(color) }, uGlow: { value: o.glow || 0 }, uAl: { value: o.alpha || 1 }, uRim: { value: C(o.rim === undefined ? 0xffffff : o.rim) } }),
    vertexShader: litV,
    fragmentShader: FOG + `varying vec3 vN, vC, vV, vP, vO; varying float vZ; uniform vec3 uFog, uA, uB, uRim; uniform float uGlow, uAl, uT;
      void main(){
        vec3 n=normalize(vN);
        float l=.42+.58*max(0.,dot(n,normalize(vec3(.35,.8,.5)))), rim=pow(1.-max(0.,dot(n,vV)),2.5), al=uAl;
        vec3 c=mix(vC*l,vC,uGlow)+uRim*rim*.45;
        #ifdef WINDOWS
          vec2 w=vec2(abs(vO.z)>.499 ? vP.x : vP.z, vP.y)/vec2(1.7,2.1), id=floor(w), f=fract(w);
          float on=step(.52,fract(sin(dot(id,vec2(12.98,78.23))+vC.r*9.)*43758.5));
          float pane=step(.2,f.x)*step(f.x,.75)*step(.25,f.y)*step(f.y,.75);
          c=mix(uA,uB,.5)*.1;
          if(abs(vO.y)<.499) c+=mix(uA,uB,fract(id.x*.37+id.y*.21))*on*pane*.9;
          float ed=max(step(.485,abs(vO.x))*step(.485,abs(vO.z)),step(.494,abs(vO.y)));
          c+=mix(uA,uB,step(.5,vC.g))*ed*.9;
        #endif
        #ifdef PANEL
          vec3 a=abs(vO)*2.;
          float e=max(smoothstep(.86,.97,a.x),smoothstep(.93,.99,a.y)); if(a.z<.99) e=1.;
          float st=step(.5,fract((vP.x+vP.y)*PANEL-uT*.6)), ic=0.;
          #if ICON == 1
            float u=mod(vP.x+.35,.7)-.35; ic=smoothstep(.10,.075,abs(vP.y-.09+abs(u)*.75)); c=mix(vC*(.82+.18*st),vec3(.17,.07,.02),ic);
          #elif ICON == 2
            float u=mod(vP.x+.575,1.15)-.575, w=fract(vP.y*1.35-abs(u)*1.1+uT*1.1); ic=smoothstep(.16,.12,abs(w-.5)); c=mix(vC*.34,vec3(1.),ic*.95)+vC*.12;
          #else
            float x=min(abs(vP.x-vP.y*.9),abs(vP.x+vP.y*.9)); ic=smoothstep(.24,.2,x)*step(length(vP.xy),.86); c=mix(vC*(.62+.2*st),vec3(1.),ic);
          #endif
          c+=vC*e*.9+vec3(.3)*e;
        #endif
        #ifdef MARK
          float mk=fract(vO.y*2.5-abs(vO.x)*1.1-uT*1.6); c=vC; al=(.20+.45*step(.62,mk))*smoothstep(.5,.4,abs(vO.x))*uAl;
        #endif
        #ifdef PAD
          float v=fract(vO.y*2.-abs(vO.x)*1.2-uT*2.6); c=mix(vC*.35,vec3(1.,1.,.85),step(.55,v)); al=.95;
        #endif
        gl_FragColor=vec4(mix(c,uFog,fogF(vZ)),al);
      }` });

  // ---------------------------------------------------------------- sky, ground, sparkles
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSun,uA,uB; uniform float uT,uKind;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      void main(){
        vec3 d=normalize(vD); float y=d.y;
        vec3 c=mix(uHor,uTop,smoothstep(-.02,.55,y)); c=mix(c,uHor*.5,smoothstep(0.,-.35,y));
        vec2 sp=vec2(atan(d.x,-d.z),y)*38., id=floor(sp), f=fract(sp)-.5-(vec2(h(id+7.),h(id+3.))-.5)*.6; float s=h(id);
        c+=vec3(1.)*step(.86,s)*smoothstep(.09,0.,length(f))*(.5+.5*sin(uT*3.+s*90.))*smoothstep(-.1,.25,y);
        float au=sin(d.x*5.+uT*.25+sin(d.z*4.+uT*.2)*1.4)*.5+.5;
        c+=mix(uA,uB,au)*pow(au,3.)*(uKind>5.5?1.1:.35)*smoothstep(.12,.3,y)*smoothstep(.75,.35,y);
        vec3 sd=normalize(vec3(0.,.17,-1.)); float r=acos(clamp(dot(d,sd),-1.,1.))/.27, yy=(y-.17)/.27;
        float gap=step(yy,.1)*step(fract(yy*6.+uT*.1),.12-.34*yy); float body=1.-gap;
        if(uKind<.5) body=.78+.22*sin(yy*22.+sin(d.x*9.)*2.);
        else if(uKind>4.5) body=uKind>5.5 ? 1. : smoothstep(.93,.96,acos(clamp(dot(d,normalize(vec3(.13,.24,-1.))),-1.,1.))/.27);
        vec3 sc=mix(uHor,uSun,smoothstep(-1.,.4,yy));
        c+=uSun*.3*exp(-max(0.,r-1.)*2.6)*step(1.,r);
        c=mix(c,sc*1.1,smoothstep(1.,.985,r)*body);
        if(uKind<.5 && d.z<0.){ float ty=y-.17-d.x*.25, rg=length(vec2(d.x,ty*4.5))/.27; c+=uB*smoothstep(.1,0.,abs(rg-1.75))*.8*step(0.,max(r-1.,-ty)); }
        gl_FragColor=vec4(c,1.);
      }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vW; varying float vZ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vZ=length(m.xyz); gl_Position=projectionMatrix*m; }",
    fragmentShader: `varying vec3 vW; varying float vZ; uniform vec3 uA,uB,uHor,uTop; uniform float uT,uKind,uGA;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p=vW.xz; vec3 c=mix(uTop,uHor,.12); float w=fwidth(p.x)+fwidth(p.y);
        if(uKind<1.5){ vec2 g=abs(fract(p/12.)-.5); c+=uA*.75*max(smoothstep(.47-w/24.,.5,g.x),smoothstep(.47-w/24.,.5,g.y)); }
        else if(uKind<2.5){ float v=n(p*.06+uT*.35)+n(p*.11-uT*.28); c=mix(uTop,uHor,.35)+uA*.7*smoothstep(.07,0.,abs(fract(v*3.)-.5)); }
        else if(uKind<3.5){ float v=abs(n(p*.05)-.5)+abs(n(p*.12+9.)-.5)*.5, l=smoothstep(.13,0.,v); c=uTop*.8+mix(uA,uB,l)*l*(1.1+.3*sin(uT*2.+p.x*.1)); }
        else if(uKind>5.5){ float v=abs(n(p*.045)-.5)+abs(n(p*.1+4.)-.5)*.4, l=smoothstep(.05,0.,v); c=mix(uTop,vec3(.72,.88,1.),.45+.25*n(p*.02))+uA*l*.5; }
        else if(uKind>4.5){ float v=sin(p.x*.06+n(p*.018)*9.); c=mix(uTop,uHor,.42+.28*v)+uB*.22*smoothstep(.86,1.,v)+vec3(.05,.02,0.)*n(p*.6); }
        else { vec2 q=p/7., i=floor(q), f=fract(q)-.5-(vec2(h(i),h(i+5.))-.5)*.6; float b=.5+.5*sin(uT*2.+h(i)*40.); c=mix(uTop,uHor,.16)+mix(uA,uB,step(.6,h(i+2.)))*smoothstep(.2,0.,length(f))*b; }
        c=mix(c,uHor,smoothstep(60.,420.,vZ)); gl_FragColor=vec4(c,uGA*(1.-smoothstep(330.,540.,vZ)));
      }` }));
  ground.rotation.x = -Math.PI / 2; ground.renderOrder = -9; ground.frustumCulled = false; scene.add(ground);
  const spk = new THREE.BufferGeometry();
  { const a = new Float32Array(420 * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 90; spk.setAttribute("position", new THREE.BufferAttribute(a, 3)); }
  const sparks = new THREE.Points(spk, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `uniform vec3 uCam; uniform float uT; varying float vA;
      void main(){ vec3 q=position+vec3(sin(uT+position.y),uT*1.4,cos(uT*.7+position.x)); q=mod(q-uCam,90.)-45.+uCam; vec4 m=viewMatrix*vec4(q,1.); float d=length(m.xyz);
        vA=smoothstep(45.,20.,d)*smoothstep(1.,5.,d); gl_PointSize=min(9.,130./d); gl_Position=projectionMatrix*m; }`,
    fragmentShader: "uniform vec3 uB; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(uB,vec3(1.),.4)*smoothstep(.5,0.,r)*vA,1.); }" }));
  sparks.frustumCulled = false; scene.add(sparks);

  // ---------------------------------------------------------------- track meshes, 20 m at a time
  const CH = 20, chunks = new Map();
  let first = 0;
  const zoneOf = d => ZONES[(first + Math.floor(Math.max(0, d) / ZONE_LEN)) % ZONES.length];
  const zc = C(0);
  function zoneMix(d, key, out) {
    out.setHex(zoneOf(d)[key]);
    const m = ((Math.max(0, d) % ZONE_LEN) / ZONE_LEN - 0.88) / 0.12;
    if (m > 0) out.lerp(zc.setHex(zoneOf(d + ZONE_LEN)[key]), smooth(m));
    return out;
  }
  function strip(i0, cross, mat, xd) {
    const n = cross.length, P = [], XD = [], A = [], B = [], R = [], idx = [], a = C(0), b = C(0), r = C(0), q = new V3();
    for (let s = 0; s <= CH; s++) {
      const f = F[i0 + s]; zoneMix(i0 + s, "a", a); zoneMix(i0 + s, "b", b); zoneMix(i0 + s, "road", r);
      for (let j = 0; j < n; j++) {
        q.copy(f.p).addScaledVector(f.r, cross[j][0]).addScaledVector(f.u, cross[j][1]);
        P.push(q.x, q.y, q.z); XD.push(xd(cross[j][0], j), i0 % 1000 + s); A.push(a.r, a.g, a.b); B.push(b.r, b.g, b.b); R.push(r.r, r.g, r.b);
      }
      if (s < CH) for (let j = 0; j < n - 1; j++) { const k = s * n + j; idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
    }
    const g = new THREE.BufferGeometry(), at = (nm, v, sz) => g.setAttribute(nm, new THREE.Float32BufferAttribute(v, sz));
    at("position", P, 3); at("aXD", XD, 2); at("aA", A, 3); at("aB", B, 3); at("aR", R, 3); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; scene.add(m); return m;
  }
  const ROAD_X = [[-4.16, 0.34], [-3.95, 0], [3.95, 0], [4.16, 0.34]];
  const TUBE = Array.from({ length: 19 }, (_, i) => [6.6 * Math.sin(i / 18 * TAU), 2.6 - 6.6 * Math.cos(i / 18 * TAU)]);
  function buildTo(lo, hi) {
    ensure(hi + 80);
    for (let c = Math.max(0, Math.floor(lo / CH)); c * CH < hi; c++) if (!chunks.has(c)) {
      const list = [strip(c * CH, ROAD_X, roadMat, x => x)];
      if (F[c * CH + CH / 2].kind === "tunnel") { const t = strip(c * CH, TUBE, tubeMat, (x, j) => j / 18); t.renderOrder = 5; list.push(t); }
      chunks.set(c, list); decorate(c * CH);
    }
    for (const [c, l] of chunks) if ((c + 1) * CH < lo) { for (const m of l) { scene.remove(m); m.geometry.dispose(); } chunks.delete(c); }
  }

  // ---------------------------------------------------------------- scenery (rings of reused instances)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(), Pv = new V3(), col = C(0), bas = new THREE.Matrix4();
  function pool(geo, mat, n) {
    const m = new THREE.InstancedMesh(geo, mat, n), zero = new THREE.Matrix4().makeScale(0, 0, 0); let i = 0;
    m.frustumCulled = false; m.setColorAt(0, C(0xffffff)); scene.add(m);
    const clear = () => { for (let k = 0; k < n; k++) m.setMatrixAt(k, zero); m.instanceMatrix.needsUpdate = true; i = 0; };
    clear();
    return { clear, add(x, c) { m.setMatrixAt(i, x); m.setColorAt(i, c); i = (i + 1) % n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
  }
  const boxes = pool(new THREE.BoxGeometry(1, 1, 1), lit(0xffffff, { def: { WINDOWS: 1 } }), 150);
  const cones = pool(new THREE.ConeGeometry(0.5, 1, 7), lit(0xffffff, { glow: 0.35 }), 420);
  const gems = pool(new THREE.OctahedronGeometry(0.5), lit(0xffffff, { glow: 0.25 }), 460);
  const pyrs = pool(new THREE.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4), lit(0xffffff, { glow: 0.12 }), 60);
  const rocks = pool(new THREE.IcosahedronGeometry(0.5, 1), lit(0xffffff), 140);
  const halos = pool(new THREE.TorusGeometry(0.5, 0.022, 8, 40), lit(0xffffff, { glow: 0.9, side: THREE.DoubleSide }), 90);
  const gates = pool(new THREE.TorusGeometry(5.6, 0.16, 8, 6), lit(0xffffff, { glow: 0.95, side: THREE.DoubleSide }), 60);
  const pools = [boxes, cones, gems, pyrs, rocks, halos, gates], eul = new THREE.Euler();
  const put = (pl, p, sx, sy, sz, c, ry = 0, rz = 0) => { Q.setFromEuler(eul.set(0, ry, rz)); pl.add(M.compose(p, Q, S.set(sx, sy, sz)), c); };
  function decorate(d) {
    const z = zoneOf(d + 10), k = z.kind, A = C(z.a), B = C(z.b), v = (x, y, w) => new V3(x, y, w);
    for (const off of [4, 14]) for (const sd of [-1, 1]) {
      const f = F[d + off], x = sd * ((f.kind === "loop" ? 36 : k === 1 ? 23 : 17) + rnd() * 32), c = rnd() < 0.5 ? A : B;
      const q = f.p.clone().setY(f.by).addScaledVector(v(Math.cos(f.h), 0, -Math.sin(f.h)), x);
      if (k === 1) { const h = 26 + rnd() * 62; put(boxes, q.setY(f.by - 30 + h / 2), 8 + rnd() * 9, h, 8 + rnd() * 9, col.setRGB(rnd(), rnd(), 0.9), f.h); }
      else if (k === 2) {
        if (rnd() < 0.5) for (let j = 0; j < 3; j++) put(cones, q.clone().add(v(rnd() * 9 - 4, -14 + rnd() * 6, rnd() * 9 - 4)), 3 + rnd() * 3, 20 + rnd() * 22, 3 + rnd() * 3, c);
        else { q.y += rnd() * 16 - 4; const s = 3 + rnd() * 6; put(rocks, q, s, s, s, col.copy(c).multiplyScalar(0.8)); put(halos, q, s * 2, s * 2, s * 2, B, rnd() * 3, rnd() * 3); }
      } else if (k === 0) {
        q.y += rnd() * 44 - 20; const s = 4 + rnd() * 12; put(rocks, q, s, s * (0.7 + rnd() * 0.5), s, col.copy(c).lerp(zc.setHex(0x2a1850), 0.55), rnd() * 6, rnd() * 6);
        if (rnd() < 0.45) put(halos, q, s * 2.3, s * 2.3, s * 2.3, B, rnd() * 3, 1 + rnd());
      } else if (k === 3) for (let j = 0; j < 3; j++) { const h = 14 + rnd() * 34; put(gems, q.clone().add(v(rnd() * 12 - 6, -18 + h * 0.4, rnd() * 12 - 6)), 4 + rnd() * 5, h, 4 + rnd() * 5, col.copy(rnd() < 0.5 ? A : B).multiplyScalar(0.85), rnd() * 6, (rnd() - 0.5) * 0.5); }
      else if (k === 5) {
        const y = f.by - 30;
        if (off === 4 && rnd() < 0.4) { const h = 34 + rnd() * 34; put(pyrs, v(q.x + sd * Math.cos(f.h) * 26, y + h / 2, q.z - sd * Math.sin(f.h) * 26), h * 1.25, h, h * 1.25, col.setHex(0xd98a45).lerp(c, 0.18), f.h + 0.5); }
        else { const h = 27 + rnd() * 9, tx = q.x, tz = q.z; put(cones, v(tx, y + h / 2, tz), 1.7, h, 1.7, col.setHex(0x7a4526)); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + rnd() * 0.4; put(gems, v(tx + Math.cos(a) * 3.1, y + h - 0.7, tz - Math.sin(a) * 3.1), 7.4, 0.5, 1.7, col.setHex(0x2fbf71).lerp(c, 0.2), a, -0.38); } }
      }
      else if (k === 6) {
        const y = f.by - 30;
        if (rnd() < 0.45) for (let j = 0; j < 3; j++) { const h = 22 + rnd() * 38; put(gems, v(q.x + rnd() * 12 - 6, y + h * 0.4, q.z + rnd() * 12 - 6), 3.5 + rnd() * 4, h, 3.5 + rnd() * 4, col.setHex(0xe8f8ff).lerp(c, 0.35), rnd() * 6, (rnd() - 0.5) * 0.35); }
        else { const h = 24 + rnd() * 16; put(cones, v(q.x, y + h * 0.3, q.z), 2, h, 2, col.setHex(0x3c2a3a)); for (let j = 0; j < 3; j++) { put(cones, v(q.x, y + h * (0.5 + j * 0.24), q.z), h * (0.5 - j * 0.11), h * 0.42, h * (0.5 - j * 0.11), col.setHex(0x2c6a78)); put(cones, v(q.x, y + h * (0.58 + j * 0.24), q.z), h * (0.34 - j * 0.075), h * 0.29, h * (0.34 - j * 0.075), col.setHex(0xf4fbff)); } }
      }
      else {
        const h = 22 + rnd() * 20, y = f.by - 26; put(cones, v(q.x, y + h * 0.3, q.z), 2.5, h, 2.5, col.setHex(0x3b1f4a));
        for (let j = 0; j < 3; j++) put(cones, v(q.x, y + h * (0.5 + j * 0.24), q.z), h * (0.55 - j * 0.12), h * 0.42, h * (0.55 - j * 0.12), col.copy(c).multiplyScalar(0.55 + j * 0.2), rnd() * 3);
      }
    }
    const f = F[d + 2];
    if (d > 0 && f.kind !== "tunnel" && (d % 60 === 0 || f.kind === "loop" || f.kind === "cork")) {
      bas.makeBasis(f.r, f.u, f.t.clone().negate()).setPosition(Pv.copy(f.p).addScaledVector(f.u, 2.2)); gates.add(bas, d % 40 ? A : B);
    }
  }

  // ---------------------------------------------------------------- things on the road: [geometry, material, size, height]
  const unit = () => new THREE.BoxGeometry(1, 1, 1);
  const kinds = {
    wall: [unit(), lit(0xff1f3d, { def: { PANEL: "1.1", ICON: 3 } }), [2.05, 2.25, 0.45], 1.13],
    bar: [unit(), lit(0xffd43b, { def: { PANEL: "1.6", ICON: 1 } }), [2.2, 0.66, 0.34], 0.4],
    beam: [unit(), lit(0x22c8f2, { def: { PANEL: "0.8", ICON: 2 } }), [2.3, 1.5, 0.3], 2.05],
    coin: [new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20).rotateX(Math.PI / 2), lit(0xffc92e, { glow: 0.8 }), [1, 1, 1], 0.95],
    pad: [new THREE.PlaneGeometry(1, 1), lit(0x52ff8f, { def: { PAD: 1 }, side: THREE.DoubleSide }), [2, 4.6, 1], 0.05],
    shield: [new THREE.IcosahedronGeometry(0.55, 0), lit(0x4dd2ff, { glow: 0.5 }), [1, 1, 1], 1.15],
    magnet: [new THREE.TorusGeometry(0.42, 0.17, 10, 18, Math.PI), lit(0xff4747, { glow: 0.5 }), [1, 1, 1], 1.0],
    mark: [new THREE.PlaneGeometry(1, 1), lit(0xffffff, { def: { MARK: 1 }, alpha: 0.95, side: THREE.DoubleSide }), [2.05, 4.6, 1], 0.06],      // the lane in front of an obstacle is painted in its colour
  };
  const MARK = { wall: C(0xff2a48), bar: C(0xffd43b), beam: C(0x35dcff) };
  for (const k in kinds) { const m = new THREE.InstancedMesh(kinds[k][0], kinds[k][1], 90); m.frustumCulled = false; if (k === "mark") { m.setColorAt(0, MARK.bar); m.material.depthWrite = false; m.renderOrder = 1; } scene.add(m); kinds[k].mesh = m; }
  const loc = new THREE.Matrix4(), st = newS(), mk = newS(), bm = new THREE.Matrix4();
  function paintLane(at, lane, type, n) {
    for (const back of [3.4, 8]) {
      if (n.mark >= 90) return; const f = sample(at - back, mk), K = kinds.mark; bm.makeBasis(f.r, f.u, Pv.copy(f.t).negate()); loc.makeRotationX(-Math.PI / 2).scale(S.set(...K[2]));
      M.multiplyMatrices(bm, loc).setPosition(Pv.copy(f.p).addScaledVector(f.r, lane * LW).addScaledVector(f.u, K[3])); K.mesh.setMatrixAt(n.mark, M); K.mesh.setColorAt(n.mark++, MARK[type]);
    }
  }
  function fillThings(v, rows, t) {
    const n = {}; for (const k in kinds) n[k] = 0;
    for (let i = Math.max(0, v.nextRow - 4); i < rows.length; i++) {
      const row = rows[i], z = row.at - v.dist;
      if (z > 170) break;
      if (z < -4) continue;
      const f = sample(row.at, st); bas.makeBasis(f.r, f.u, Pv.copy(f.t).negate());
      for (const it of row.items) {
        const K = kinds[it.type];
        if (it.gone && it.gone[v.id] || n[it.type] >= 90) continue;
        if (MARK[it.type] && z < 75) paintLane(row.at, it.lane, it.type, n);
        const open = it.type === "beam" && z < 0.1 ? 1 + (z - 0.1) / 1.6 : 1; if (open <= 0) continue;      // a beam rolls up as soon as its runner is through: it never hides them from the camera
        let x = it.lane * LW, y = K[3] + K[2][1] * (1 - open) / 2;
        const spin = it.type === "coin" ? t * 4 + row.at * 0.3 : it.type === "shield" || it.type === "magnet" ? t * 2.5 : 0;
        if (v.magnet > 0 && it.type === "coin" && z < 12) { const k = smooth(Math.min(1, 1 - z / 12)); x += (v.lanePos * LW - x) * k; y += (v.y + 1 - y) * k; }
        if (spin) { y += Math.sin(t * 3 + row.at) * 0.08; loc.makeRotationY(spin); }
        else if (it.type === "pad") loc.makeRotationX(-Math.PI / 2);
        else loc.identity();
        loc.scale(S.set(K[2][0], K[2][1] * open, K[2][2]));
        M.multiplyMatrices(bas, loc).setPosition(Pv.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.u, y)); K.mesh.setMatrixAt(n[it.type]++, M);
      }
    }
    for (const k in kinds) { kinds[k].mesh.count = n[k]; kinds[k].mesh.instanceMatrix.needsUpdate = true; if (kinds[k].mesh.instanceColor) kinds[k].mesh.instanceColor.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- the finish line: a checkered arch over the road
  const finish = { at: 0, g: new THREE.Group() };
  {
    const chk = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: "varying vec2 vQ; uniform float uT; void main(){ vQ=uv; vec3 q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }",
      fragmentShader: "varying vec2 vQ; void main(){ vec2 k=floor(vQ*vec2(16.,4.)); float c=mod(k.x+k.y,2.); gl_FragColor=vec4(mix(vec3(.08,.03,.1),vec3(1.,.98,.92),c),1.); }" });
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.1), chk), line = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 2), chk), gold = lit(0xffc23d, { glow: 0.55 });
    ban.position.y = 5.4; line.rotation.x = -Math.PI / 2; line.position.y = 0.07; finish.g.add(ban, line);
    for (const x of [-4.4, 4.4]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.8, 12), gold); q.position.set(x, 3.2, 0); finish.g.add(q); const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), lit(0xff4fa3, { glow: 0.6 })); b.position.set(x, 6.9, 0); finish.g.add(b); }
    finish.g.matrixAutoUpdate = false; finish.g.visible = false; scene.add(finish.g);
  }
  function setFinish(d) { finish.at = d; finish.g.visible = false; if (!d) return; ensure(d + 20); const f = sample(d, newS()); finish.g.matrix.makeBasis(f.r, f.u, f.t.clone().negate()).setPosition(f.p); finish.g.matrixWorldNeedsUpdate = true; }

  // ---------------------------------------------------------------- what flies along beside the road: cars over the city, whales in the sea, comets, balloons, birds
  const FLY = 22, fly = {}; for (const [k, geo] of [["box", unit()], ["ball", new THREE.SphereGeometry(0.5, 14, 10)], ["gem", new THREE.OctahedronGeometry(0.5)]]) { const m = new THREE.InstancedMesh(geo, lit(0xffffff, { glow: 0.45 }), FLY * 3); m.frustumCulled = false; m.setColorAt(0, C(0xffffff)); scene.add(m); fly[k] = m; }
  const fs = newS(), fc = C(0), fr = new THREE.Matrix4(), hash = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  function fillFlyers(v, t) {
    const n = { box: 0, ball: 0, gem: 0 };
    const put1 = (k, f, x, y, z, sx, sy, sz, c, turn = 0, tip = 0) => { bas.makeBasis(f.r, new V3(0, 1, 0), Pv.crossVectors(f.r, new V3(0, 1, 0)).normalize()); fr.makeRotationFromEuler(eul.set(tip, turn, 0)); fr.scale(S.set(sx, sy, sz)); const m = fly[k];
      M.multiplyMatrices(bas, fr).setPosition(Pv.copy(f.p).setY(f.by).addScaledVector(f.r, x).add(shk.set(0, y, 0)).addScaledVector(f.t, z)); m.setMatrixAt(n[k], M); m.setColorAt(n[k]++, c); };
    for (let i = 0; i < FLY; i++) {
      const back = i % 2, sp = (back ? -1 : 1) * (9 + hash(i) * 16), span = 250, d = v.dist + ((i * 41 + t * sp) % span + span) % span - 20; if (d < 2) continue;
      const z = zoneOf(d), k = z.kind, f = sample(d, fs), sd = i % 4 < 2 ? 1 : -1, x = sd * (9.5 + hash(i + 9) * 15), y = 1 + hash(i + 5) * 15, A = fc.setHex(i % 3 ? z.a : z.b).clone();
      if (k === 1) { put1("box", f, x, y, 0, 2, 0.75, 4.4, A); put1("box", f, x, y + 0.6, back ? -0.3 : 0.3, 1.5, 0.6, 2, fc.setHex(0x1b1030)); put1("ball", f, x, y, back ? 2.3 : -2.3, 1.7, 0.4, 0.4, fc.setHex(back ? 0xfff3c0 : 0xff3040)); }
      else if (k === 2) { if (i % 3) { const w = Math.sin(t * 2 + i) * 0.25; put1("ball", f, x, y - 6 + Math.sin(t + i) * 1.5, 0, 1.4, 1.8, 3.4, A, w); put1("gem", f, x, y - 6 + Math.sin(t + i) * 1.5, back ? -2 : 2, 0.3, 2.2, 2, A, -w * 2); } else { const w = Math.sin(t * 0.8 + i); put1("ball", f, x * 1.6, y + 2 + w * 2, 0, 5, 4.4, 13, fc.setHex(0x3f7fd0), 0, w * 0.1); put1("gem", f, x * 1.6, y + 2.6 + w * 2, back ? -7.4 : 7.4, 7, 0.7, 3, fc, 0, w * 0.3); } }
      else if (k === 0) { put1("gem", f, x * 1.3, y, 0, 1.3, 1.3, 2.6, fc.setHex(0xffffff), t * 2); put1("gem", f, x * 1.3, y, back ? -4 : 4, 0.7, 0.7, 8, A); }
      else if (k === 3) { put1("gem", f, x, y - 6 + (t * 3 + i * 3) % 24, 0, 0.7, 0.7, 0.7, A, t * 3 + i, t * 2); put1("gem", f, x * 0.8, y - 9 + (t * 4 + i * 5) % 26, 4, 0.45, 0.45, 0.45, fc.setHex(0xffe08a), t * 4 + i, t); }
      else if (k === 5 && i % 2) { const b = Math.sin(t * 0.6 + i); put1("ball", f, x * 1.25, y + 5 + b, 0, 5, 5.8, 5, A); put1("box", f, x * 1.25, y + 1 + b, 0, 1.2, 1, 1.2, fc.setHex(0x7a4a22)); }
      else { const w = Math.sin(t * 9 + i * 2) * 0.6, c = k === 6 ? fc.setHex(0xffffff) : A; put1("gem", f, x, y + 2, 0, 0.35, 0.35, 1.2, c); put1("gem", f, x - 0.7, y + 2 + w * 0.5, 0, 1.5, 0.12, 0.7, c); put1("gem", f, x + 0.7, y + 2 + w * 0.5, 0, 1.5, 0.12, 0.7, c); }
    }
    for (const k in fly) { fly[k].count = n[k]; fly[k].instanceMatrix.needsUpdate = true; if (fly[k].instanceColor) fly[k].instanceColor.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- the runner: a little neon robot
  function makeRunner(color, look = 0) {
    const g = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group(); g.add(spin); spin.add(body); spin.position.y = 0.95;
    const main = lit(color, { glow: 0.6, ghost: true }), dark = lit(0x2a2340, { ghost: true, rim: color }), white = lit(0xfff4e4, { ghost: true, glow: 0.2 }), glow = lit(color, { glow: 1, ghost: true });
    const mats = [main, dark, white, glow];
    const mesh = (geo, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
    const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
    const torso = grp(body, 0, 0.92, 0);
    mesh(new THREE.CapsuleGeometry(0.2, 0.26, 6, 14).scale(1.12, 1, 0.8), main, torso, 0, 0.26, 0);
    mesh(new THREE.SphereGeometry(0.16, 12, 10).scale(1.1, 0.8, 0.9), dark, torso);
    mesh(new THREE.BoxGeometry(0.3, 0.34, 0.14), dark, torso, 0, 0.3, 0.2);
    const jets = [-0.08, 0.08].map(x => mesh(new THREE.ConeGeometry(0.06, 0.2, 8).rotateX(Math.PI), glow, torso, x, 0.06, 0.24));
    const hd = grp(torso, 0, 0.68, 0);
    mesh(new THREE.SphereGeometry(0.24, 18, 14), white, hd); mesh(new THREE.SphereGeometry(0.2, 16, 12).scale(1.05, 0.62, 0.7), dark, hd, 0, 0, -0.11);
    mesh(cap(0.03, 0.2).rotateZ(Math.PI / 2), glow, hd, 0, 0.01, -0.25); 
    if (look % 5 === 0) { mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), dark, hd, 0, 0.3, 0.03); mesh(new THREE.SphereGeometry(0.07, 10, 8), glow, hd, 0, 0.43, 0.03); }                               // an antenna
    else if (look % 5 === 1) for (const x of [-1, 1]) { const q = mesh(new THREE.ConeGeometry(0.1, 0.22, 4), main, hd, x * 0.14, 0.24, 0.02); q.rotation.z = -x * 0.3; }                                       // cat ears
    else if (look % 5 === 2) { mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.12, 6, 1, true), glow, hd, 0, 0.24, 0).material.side = THREE.DoubleSide; for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.045, 0.12, 4), glow, hd, Math.cos(i * 1.047) * 0.16, 0.35, Math.sin(i * 1.047) * 0.16); }     // a crown
    else if (look % 5 === 3) for (const x of [-1, 1]) { const q = mesh(new THREE.CapsuleGeometry(0.05, 0.26, 4, 8), white, hd, x * 0.09, 0.36, 0.03); q.rotation.z = -x * 0.16; mesh(new THREE.CapsuleGeometry(0.025, 0.2, 4, 6), glow, q, 0, 0, -0.035); }      // rabbit ears
    else for (let i = 0; i < 4; i++) { const q = mesh(new THREE.ConeGeometry(0.06, 0.24, 5), glow, hd, 0, 0.27 - i * i * 0.022, -0.1 + i * 0.11); q.rotation.x = -0.4 + i * 0.4; }                               // a mohawk
    const limb = (p, x, y, r, a, b, m1, m2, foot) => {
      const j = grp(p, x, y, 0); mesh(cap(r, a), m1, j, 0, -a / 2, 0);
      const k = grp(j, 0, -a - 0.04, 0); mesh(cap(r * 0.85, b), m2, k, 0, -b / 2, 0);
      if (foot) mesh(new THREE.BoxGeometry(0.15, 0.1, 0.3), glow, k, 0, -b - 0.07, -0.06); else mesh(new THREE.SphereGeometry(0.075, 8, 8), glow, k, 0, -b - 0.04, 0);
      return [j, k];
    };
    const legs = [-1, 1].map(s => limb(body, s * 0.12, 0.9, 0.085, 0.36, 0.34, dark, main, true));
    const arms = [-1, 1].map(s => limb(torso, s * 0.29, 0.46, 0.06, 0.24, 0.24, main, dark, false));
    const bubble = mesh(new THREE.IcosahedronGeometry(1.15, 2), lit(0x4dd2ff, { alpha: 0.28, side: THREE.DoubleSide }), g, 0, 0.95, 0);
    const shadow = mesh(new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.45, depthWrite: false }), scene);
    shadow.matrixAutoUpdate = false;
    // two light trails behind the feet
    const TN = 16, tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * 4 * 3), ta = new Float32Array(TN * 4), ti = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i < TN; i++) { const o = (s * TN + i) * 2; ta[o] = ta[o + 1] = 1 - i / (TN - 1); if (i < TN - 1) ti.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    tg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); tg.setAttribute("aK", new THREE.BufferAttribute(ta, 1)); tg.setIndex(ti);
    const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(color) }, a: { value: 1 } },
      vertexShader: "attribute float aK; varying float k; void main(){ k=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 c; uniform float a; varying float k; void main(){ gl_FragColor=vec4(c*k*k*a,1.); }" });
    const trail = new THREE.Mesh(tg, tm); trail.frustumCulled = false; scene.add(trail);
    g.matrixAutoUpdate = false; scene.add(g);
    const sm = newS(), e = newS(), q = new V3(), L = (a, b, k) => a + (b - a) * k;
    return {
      // p: dist, lane, lanePos, y (height), slide 0..1, runA (step angle), trick + trickA 0..1, tumble 0..1, turbo, shield, hist [[x, height], ...]
      pose(p, t) {
        const f = sample(p.dist, sm), w = p.lanePos * LW, air = p.y > 0.05, sl = p.slide, ak = Math.min(1, p.y * 2), s = Math.sin(p.runA), c = Math.cos(p.runA);
        bas.makeBasis(f.r, f.u, q.copy(f.t).negate());
        g.matrix.copy(bas).scale(S.set(1.28, 1.28, 1.28)).setPosition(q.copy(f.p).addScaledVector(f.r, w).addScaledVector(f.u, p.y)); g.matrixWorldNeedsUpdate = true;
        const sc = 1 - Math.min(0.75, p.y * 0.25);
        shadow.matrix.copy(bas).scale(S.set(sc, 1, sc)).setPosition(q.copy(f.p).addScaledVector(f.r, w).addScaledVector(f.u, 0.04)); shadow.matrixWorldNeedsUpdate = true;
        // run cycle -> tucked jump -> feet-first slide
        for (let i = 0; i < 2; i++) {
          const a = i ? -s : s, b = i ? -c : c;
          legs[i][0].rotation.x = L(L(a * 0.95 + 0.2, i ? 1.35 : 0.25, ak), 1.45 - i * 0.2, sl);
          legs[i][1].rotation.x = L(L(-(0.5 + Math.max(0, -b) * 1.25), i ? -1.7 : -0.9, ak), -0.1 - i * 0.5, sl);
          arms[i][0].rotation.x = L(L(-a, 0.6, ak), -0.9, sl); arms[i][1].rotation.x = L(1.25, 0.5, Math.max(ak, sl));
          arms[i][0].rotation.z = (i ? 1 : -1) * L(0.12, 1.3, Math.max(ak, sl * 0.8));
        }
        torso.rotation.x = L(-0.22 - (p.turbo > 0 ? 0.22 : 0), 1.15, sl); hd.rotation.x = L(0.12, -0.9, sl);
        body.position.y = -0.95 + Math.abs(c) * 0.06 * (1 - ak) - sl * 0.62;
        spin.rotation.set(0, 0, (p.lanePos - p.lane) * 0.35);
        if (p.trick && p.trickA < 1) {
          const a = smooth(p.trickA) * TAU;
          if (p.trick === "front") spin.rotation.x = -a; else if (p.trick === "back") spin.rotation.x = a; else if (p.trick === "spin") spin.rotation.y = a * 2; else spin.rotation.z += a;
        }
        if (p.tumble > 0) spin.rotation.x -= p.tumble * TAU;
        if (p.cheer) {                                    // after the race: hands up and hopping
          const b = Math.abs(Math.sin(t * 5.2 + look)) * p.cheer, wv = Math.sin(t * 9 + look) * 0.22;
          for (let i = 0; i < 2; i++) { legs[i][0].rotation.x = b * 0.7; legs[i][1].rotation.x = -b * 1.2; arms[i][0].rotation.x = 0; arms[i][1].rotation.x = 0.15; arms[i][0].rotation.z = (i ? 1 : -1) * (2.55 + wv); }
          torso.rotation.x = -0.05; hd.rotation.x = -0.12; body.position.y = -0.95 + b * 0.5; spin.rotation.set(0, Math.sin(t * 1.7 + look) * 0.3, 0);
        }
        for (const j of jets) j.scale.setScalar(air || p.turbo > 0 ? 2 + Math.sin(t * 60) * 0.4 : 1);
        bubble.visible = !!p.shield; bubble.rotation.y = t;
        const pa = tg.attributes.position;
        for (let i = 0; i < TN; i++) {
          const h = p.hist[Math.min(p.hist.length - 1, i)] || [w, p.y]; sample(p.dist - i * (p.turbo > 0 ? 0.62 : 0.36), e);
          for (let j = 0; j < 2; j++) for (let b = 0; b < 2; b++) {
            q.copy(e.p).addScaledVector(e.r, h[0] + (j ? 0.16 : -0.16) + (b ? 0.07 : -0.07)).addScaledVector(e.u, h[1] + 0.1); pa.setXYZ((j * TN + i) * 2 + b, q.x, q.y, q.z);
          }
        }
        pa.needsUpdate = true;
      },
      show(a, still) { g.visible = shadow.visible = a > 0; trail.visible = a > 0 && !still; for (const m of mats) { m.uniforms.uAl.value = a; m.depthWrite = a > 0.9; } tm.uniforms.a.value = a; },
      dispose() { scene.remove(g, shadow, trail); },
    };
  }

  // ---------------------------------------------------------------- views
  const s1 = newS(), s2 = newS(), s3 = newS(), eye = new V3(), look = new V3(), up = new V3(), shk = new V3();
  let W = 1, H = 1;
  function size(w, h, k) { W = w; H = h; renderer.setPixelRatio(k); renderer.setSize(w, h, false); }
  function begin(t) { U.uT.value = t; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear(); renderer.setScissorTest(true); }
  function aim(v, w) {
    const asp = w / H, narrow = Math.max(0, Math.min(1, (1.1 - asp) / 0.65)), tb = v.turboK || 0, x = v.lanePos * LW;
    cam.aspect = asp; cam.fov = 62 + narrow * 16 + tb * 12; cam.updateProjectionMatrix();
    const a = sample(v.dist - 7.2 - narrow * 2.4 - tb * 0.8, s1), b = sample(v.dist + 6.5, s2), m = sample(v.dist, s3);
    eye.copy(a.p).addScaledVector(a.u, 4.15 + narrow * 0.7 + v.y * 0.3).addScaledVector(a.r, x * (0.55 + narrow * 0.3));
    look.copy(b.p).addScaledVector(b.u, 0.75 + v.y * 0.25).addScaledVector(b.r, x * (0.4 + narrow * 0.35)); up.copy(a.u).add(m.u).normalize();
    if (v.shake > 0) eye.add(shk.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(v.shake * 0.5));
    cam.position.copy(eye); cam.up.copy(up); cam.lookAt(look); cam.updateMatrixWorld();
    U.uCam.value.copy(eye); sky.position.copy(eye); ground.position.set(eye.x, m.by - 30, eye.z);
    zoneMix(v.dist, "a", U.uA.value); zoneMix(v.dist, "b", U.uB.value); zoneMix(v.dist, "top", U.uTop.value); zoneMix(v.dist, "hor", U.uHor.value); zoneMix(v.dist, "sun", U.uSun.value);
    U.uFog.value.copy(U.uHor.value).lerp(U.uTop.value, 0.35);
    const k = (v.dist % ZONE_LEN) / ZONE_LEN, next = k > 0.94;       // the ground fades out, changes, and fades in again
    U.uKind.value = zoneOf(next ? v.dist + ZONE_LEN : v.dist).kind;
    U.uGA.value = U.uKind.value === 0 ? 0 : next ? (k - 0.94) / 0.06 : k > 0.88 ? (0.94 - k) / 0.06 : 1;
  }
  function render(v, x0, w, rows, t) {
    aim(v, w); fillThings(v, rows, t); fillFlyers(v, t); finish.g.visible = finish.at > 0 && finish.at - v.dist < 240 && finish.at - v.dist > -25; renderer.setViewport(x0, 0, w, H); renderer.setScissor(x0, 0, w, H); renderer.render(scene, cam);
  }
  // call after render(): where a point of this view is on the screen
  function project(d, lane, y, x0, w) {
    const f = sample(d, st); Pv.copy(f.p).addScaledVector(f.r, lane * LW).addScaledVector(f.u, y).project(cam);
    return { x: x0 + (Pv.x + 1) / 2 * w, y: (1 - Pv.y) / 2 * H };
  }
  function reset(seed) {
    for (const l of chunks.values()) for (const m of l) { scene.remove(m); m.geometry.dispose(); }
    chunks.clear(); for (const p of pools) p.clear();
    rnd = mulberry(seed); first = seed % ZONES.length; finish.at = 0; F = []; segs = []; bag = []; head = 0; pos = new V3(); lastKind = ""; sinceBig = 0;
    frameAt(pos, 0, 0, 0, 0, 0, "straight"); addSeg("straight"); ensure(600);
  }
  reset(1);
  // the end: a flat, straight piece of road after d, and the camera walking to and fro in front of whoever stands there
  function podium(d) { for (let q = Math.floor(d) + 6; q < d + 500; q += 3) { ensure(q + 120); let ok = true; for (let i = q - 8; ok && i < q + 12; i += 2) { const a = F[i]; ok = a.kind === "straight" && a.u.y > 0.985 && Math.abs(a.t.y) < 0.09; } if (ok) return q; } return d + 6; }
  function star(d, t) {
    buildTo(Math.max(0, d - 90), d + 200); const v = { dist: d, lanePos: 0, y: 0, id: "", nextRow: 1e9 }; aim(v, W); const f = sample(d, s3), a = Math.sin(t * 0.33) * 0.42, R = 7.6;
    cam.aspect = W / H; cam.fov = 38; cam.updateProjectionMatrix(); eye.copy(f.p).addScaledVector(f.t, Math.cos(a) * R).addScaledVector(f.r, Math.sin(a) * R).addScaledVector(f.u, 1.75); look.copy(f.p).addScaledVector(f.u, 1.5); cam.position.copy(eye); cam.up.copy(f.u); cam.lookAt(look); cam.updateMatrixWorld();
    U.uCam.value.copy(eye); sky.position.copy(eye); ground.position.set(eye.x, f.by - 30, eye.z); fillThings(v, [], t); fillFlyers({ dist: Math.max(0, d - 120) }, t); finish.g.visible = finish.at > 0 && Math.abs(finish.at - d) < 60; renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.render(scene, cam);
  }
  return { reset, setFinish, ensure, buildTo, makeRunner, begin, render, podium, star, project, size, renderer, zoneOf,
    kindAt: d => F[Math.min(F.length - 1, Math.max(0, Math.floor(d)))].kind, segAt: d => segs.find(s => d >= s.from && d < s.to) };
}
