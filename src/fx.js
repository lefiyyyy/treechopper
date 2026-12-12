import * as THREE from 'three';
import { textures } from './assets.js';
import { light, surface } from './materials.js';
import { q } from './quality.js';

const TAU = Math.PI * 2;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const col = (c) => (c.isColor ? c : new THREE.Color(c));

// Particle looks, all drawn by the shader so no pictures are needed.
export const KIND = { dot: 0, star: 1, petal: 2, square: 3, puff: 4, spark: 5, ring: 6, leaf: 7, chip: 8, flake: 9 };

class Particles {
  constructor(scene, max, additive) {
    this.max = max;
    this.n = 0;
    this.P = [];
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.dat = new Float32Array(max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aDat', new THREE.BufferAttribute(this.dat, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uH: { value: 600 }, uMax: { value: 900 } },
      vertexShader: `attribute vec4 aCol; attribute vec3 aDat; varying vec4 vC; varying float vK; varying float vR; uniform float uH, uMax;
        void main(){ vC=aCol; vK=aDat.y; vR=aDat.z; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aDat.x*uH/max(-m.z,.1), uMax); }`,
      fragmentShader: `varying vec4 vC; varying float vK; varying float vR;
        void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float c=cos(vR), s=sin(vR); p=mat2(c,-s,s,c)*p; float r=length(p); float a=0.; vec3 k=vC.rgb; int t=int(vK+.5);
          if(t==0){ a=pow(max(1.-r,0.),1.8); k=mix(k,vec3(1.),a*a*.6);} 
          else if(t==1){ vec2 q=abs(p); a=clamp(1.-(pow(q.x,.5)+pow(q.y,.5)),0.,1.)*2.5; a=min(a,1.); k=mix(k,vec3(1.),a*.5);} 
          else if(t==2){ vec2 q=p; q.x*=1.+.5*q.y; float d=length(q*vec2(1.5,1.)); float notch=step(.12,abs(p.x)+ (1.-smoothstep(.55,.9,p.y))); a=(1.-smoothstep(.86,.95,d))*notch; k*=.85+.25*p.y; }
          else if(t==3){ vec2 q=abs(p); a=step(max(q.x,q.y),.7); }
          else if(t==4){ float d=min(min(length(p-vec2(-.28,-.1))-.5,length(p-vec2(.3,-.05))-.45),length(p-vec2(0.,.28))-.45); a=1.-smoothstep(-.04,.03,d); k*=.88+.16*p.y; }
          else if(t==5){ a=pow(max(1.-abs(p.x)*6.,0.),1.)*max(1.-abs(p.y),0.); k=mix(k,vec3(1.),a*.6);} 
          else if(t==6){ a=smoothstep(.2,.0,abs(r-.78)); }
          else if(t==7){ vec2 q=p; float w=.55*(1.-q.y*q.y); a=step(abs(q.x),w); k*=q.x>0.?1.:.8; }
          else if(t==8){ vec2 q=p; a=step(abs(q.x),.36+.08*sin(q.y*9.))*step(abs(q.y),.8); k*=q.x>0.1?.8:1.05; }
          else { float an=atan(p.y,p.x); float m=abs(cos(an*3.)); a=step(r,.95)*smoothstep(.9,1.,m+ (1.-r)*.25); }
          a*=vC.a; if(a<.01) discard; gl_FragColor=vec4(k,a); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 12 : 11;
    scene.add(this.points);
  }

  emit(o) {
    if (this.P.length >= this.max) return;
    this.P.push(o);
  }

  update(dt) {
    const P = this.P;
    let w = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) continue;
      if (p.t >= 0) {
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d;
        if (p.pull) { const s = p.pull * dt; p.vx += (p.tx - p.x) * s; p.vy += (p.ty - p.y) * s; p.vz += (p.tz - p.z) * s; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt;
        if (p.floor && p.y < 0.12) { p.y = 0.12; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.5; }
      }
      P[w] = p;
      const k = Math.max(p.t, 0) / p.life;
      this.pos[w * 3] = p.x; this.pos[w * 3 + 1] = p.y; this.pos[w * 3 + 2] = p.z;
      this.col[w * 4] = p.c.r + (p.c2.r - p.c.r) * k; this.col[w * 4 + 1] = p.c.g + (p.c2.g - p.c.g) * k; this.col[w * 4 + 2] = p.c.b + (p.c2.b - p.c.b) * k;
      this.col[w * 4 + 3] = p.t < 0 ? 0 : p.a * (k < 0.1 ? k * 10 : 1 - Math.max(0, (k - p.hold) / (1 - p.hold)));
      this.dat[w * 3] = p.s + (p.s2 - p.s) * k; this.dat[w * 3 + 1] = p.k; this.dat[w * 3 + 2] = p.r;
      w++;
    }
    P.length = w;
    const g = this.geo;
    g.setDrawRange(0, w); this.points.visible = w > 0; if (!w) return;
    for (const n of ['position', 'aCol', 'aDat']) { const a = g.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, w * a.itemSize); a.needsUpdate = true; }
  }
}

/** A glowing band that follows the edge of the axe. */
export class Ribbon {
  constructor(scene, len = 26) {
    this.len = len; this.pts = [];
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new Float32Array(len * 6); this.uv = new Float32Array(len * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    const ix = [];
    for (let i = 0; i < len - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uA: { value: new THREE.Color('#ffffff') }, uB: { value: new THREE.Color('#ff3366') }, uK: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 uA,uB; uniform float uK;
        void main(){ float e=smoothstep(0.,.95,vUv.y); float a=vUv.x*vUv.x*(.18+.82*e*e); float core=smoothstep(.86,.98,vUv.y); gl_FragColor=vec4(mix(uB,uA,e)*(1.+core),a*uK); }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 13;
    scene.add(this.mesh);
  }

  color(a, b) { this.mat.uniforms.uA.value.set(a); this.mat.uniforms.uB.value.set(b); }

  push(a, b, on) {
    if (on) this.pts.unshift([a.x, a.y, a.z, b.x, b.y, b.z]);
    else this.pts.pop();
    if (this.pts.length > this.len || (on && this.pts.length > this.len - 1)) this.pts.length = this.len - 1;
    if (!on && this.pts.length) this.pts.length = Math.max(0, this.pts.length - 1);
    const n = this.pts.length;
    this.mesh.visible = n > 2;
    if (n <= 2) return;
    for (let i = 0; i < n; i++) { this.pos.set(this.pts[i], i * 6); const u = 1 - i / (n - 1); this.uv.set([u, 0, u, 1], i * 4); }
    this.geo.setDrawRange(0, (n - 1) * 6);
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.uv.needsUpdate = true;
  }

  clear() { this.pts.length = 0; this.mesh.visible = false; }
}

// ------------------------------------------------------------ shared one-off shapes
const shade = (fragment, uniforms = {}, opts = {}) =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...opts,
    uniforms: { uK: { value: 0 }, uA: { value: new THREE.Color(1, 1, 1) }, uB: { value: new THREE.Color(1, 1, 1) }, uT: { value: 0 }, ...uniforms },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uK,uT; uniform vec3 uA,uB;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} ${fragment}`,
  });

const arcGeo = (() => {
  // A sickle: thin at both ends, fat in the middle.
  const n = 48, pos = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = (u - 0.5) * Math.PI * 1.25, w = Math.sin(u * Math.PI) ** 0.8 * 0.36;
    pos.push(Math.cos(a) * (1 - w), Math.sin(a) * (1 - w), 0, Math.cos(a), Math.sin(a), 0);
    uv.push(u, 0, u, 1);
    if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
})();
const planeGeo = new THREE.PlaneGeometry(1, 1);
const floorGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
const ballGeo = new THREE.SphereGeometry(1, 32, 20);

const F = {
  slash: 'void main(){ float head=uK*1.6; float a=smoothstep(head-1.1,head-.35,vUv.x)*(1.-smoothstep(head-.02,head+.04,vUv.x)); float e=smoothstep(.0,.9,vUv.y); a*=.25+.75*e; a*=1.-smoothstep(.65,1.,uK); gl_FragColor=vec4(mix(uB,uA,e*e)*1.25,a); }',
  wave: 'void main(){ float r=length(vUv*2.-1.); float R=uK; float a=smoothstep(R-.34*(1.-uK*.5),R-.02,r)*(1.-smoothstep(R-.02,R,r)); a*=1.-uK*uK; gl_FragColor=vec4(mix(uB,uA,smoothstep(R-.1,R,r)),a); }',
  pillar: 'void main(){ float y=vUv.y; float f=abs(dot(normalize(vN),normalize(vV))); float s=.55+.45*n2(vec2(vUv.x*14.,y*3.-uT*7.)); float a=pow(f,1.4)*(1.-smoothstep(.3,1.,y))*s; a*=smoothstep(0.,.08,uK)*(1.-smoothstep(.45,1.,uK)); gl_FragColor=vec4(mix(uB,uA,f*f),a*1.3); }',
  disc: 'void main(){ vec2 p=vUv*2.-1.; float r=length(p); float a=atan(p.y,p.x); float s=n2(vec2(a*2.5+9./max(r,.12)-uT*7.,r*7.)); float b=smoothstep(.26,.34,r)*(1.-smoothstep(.55,1.,r)); gl_FragColor=vec4(mix(uB,uA,s*s+smoothstep(.42,.3,r)),b*(.35+s)*uK); }',
  moon: 'void main(){ vec2 p=vUv*2.-1.; float r=length(p); float disc=1.-smoothstep(.6,.615,r); float cr=n2(p*4.+3.)*.6+n2(p*9.)*.4; vec3 c=mix(uB,uA,.55+.45*smoothstep(.3,.6,cr)); float halo=pow(max(1.-abs(r-.6)/.4,0.),3.)*step(.6,r); gl_FragColor=vec4(mix(c,uB,1.-disc),(disc*.96+halo*.7)*uK); }',
  galaxy: 'void main(){ vec2 p=vUv*2.-1.; float r=length(p); float a=atan(p.y,p.x); float arm=.5+.5*cos(a*2.+log(r+.05)*6.5+uT*2.4); float d=n2(p*9.+uT*.2); float s=step(.982,h(floor(p*70.)))*step(r,.9); float b=pow(arm,2.2)*(1.-smoothstep(.2,1.,r))*(.5+d)+pow(max(1.-r*2.6,0.),2.)*1.6; vec3 c=mix(uB,uA,clamp(1.-r*1.3,0.,1.)); gl_FragColor=vec4(c*b*1.5+s,min(b*1.25+s,1.)*uK); }',
  fire: 'void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float n=n2(vec2(vUv.x*9.,vUv.y*26.-uT*6.)); vec3 c=mix(uB,uA,clamp(n*1.1+f*.3,0.,1.)); gl_FragColor=vec4(c*(.85+f*.8),uK); }',
  hole: 'void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float e=pow(f,2.6); gl_FragColor=vec4(mix(vec3(0.),uA*1.5,e),uK); }',
  flat: 'void main(){ gl_FragColor=vec4(uA,uK); }',
  burst: 'void main(){ vec2 p=vUv*2.-1.; float r=length(p); float a=atan(p.y,p.x); float s=.5+.28*n2(vec2(a*6.,3.))+.22*abs(sin(a*7.)); float R=s*(.3+uK*.9); float b=1.-smoothstep(R-.06,R,r); gl_FragColor=vec4(mix(uA,uB,smoothstep(.1,R,r)),b*(1.-smoothstep(.45,1.,uK))); }',
};

export class FX {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera;
    this.glow = new Particles(scene, 2600, true);
    this.solid = new Particles(scene, 1600, false);
    this.jobs = [];
    this.clock = 0;
    this.shake = 0; this.kick = 0; this.zoom = 0;
    this.hitStop = 0;   // seconds during which everything nearly freezes
    this.freeze = 0;    // seconds during which only the world (not the hero) stands still
    this.grey = 0;
    this.gloom = 0; this.gloomT = 0; // dusk that falls during finishers
    // Two full-screen sheets: one draws speed lines and flashes, one inverts colours for impact frames.
    const full = new THREE.PlaneGeometry(2, 2);
    this.over = new THREE.Mesh(full, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uL: { value: 0 }, uC: { value: new THREE.Color(1, 1, 1) }, uF: { value: 0 }, uFC: { value: new THREE.Color(1, 1, 1) }, uT: { value: 0 }, uV: { value: 0 }, uA: { value: 1.6 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uL,uF,uT,uV,uA; uniform vec3 uC,uFC; float h(float n){return fract(sin(n*91.7)*43758.5);}
        void main(){ vec2 p=vUv*vec2(uA,1.); float r=length(p); float a=atan(p.y,p.x); float id=floor(a*38.); float t=floor(uT*22.); float n=h(id+t*7.); float w=abs(fract(a*38.)-.5); float from=mix(1.15,.5,n);
          float line=step(.62,n)*smoothstep(from,from+.5,r)*smoothstep(.5,.1,w)*uL; float vig=smoothstep(.7,1.9,r)*uV; vec4 c=vec4(uC,line*.85); c=mix(c,vec4(0.,0.,0.02,1.),vig*(1.-c.a)); c=mix(c,vec4(uFC,1.),uF); gl_FragColor=c; }`,
    }));
    this.neg = new THREE.Mesh(full, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneMinusSrcColorFactor,
      uniforms: { uK: { value: 0 } },
      vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float uK; void main(){ gl_FragColor=vec4(vec3(uK),1.); }',
    }));
    for (const [m, o] of [[this.over, 50], [this.neg, 49]]) { m.frustumCulled = false; m.renderOrder = o; m.visible = false; scene.add(m); }
    this.negT = 0;
  }

  // ---------------------------------------------------------------- scheduling
  at(delay, fn) { this.jobs.push({ t: -delay, dur: 0, fn, once: true }); }

  tween(dur, fn, end, delay = 0) { const j = { t: -delay, dur, fn, end }; this.jobs.push(j); return j; }

  update(dt, real) {
    this.clock += dt;
    for (let i = 0; i < this.jobs.length; i++) {
      const j = this.jobs[i];
      j.t += dt;
      if (j.t < 0 || j.dead) continue;
      if (j.once) { j.dead = true; j.fn(); continue; }
      const k = Math.min(j.t / j.dur, 1);
      j.fn(k, dt);
      if (k >= 1) { j.dead = true; j.end?.(); }
    }
    this.jobs = this.jobs.filter((j) => !j.dead);
    this.glow.update(dt); this.solid.update(dt);
    const o = this.over.material.uniforms;
    o.uT.value += real;
    o.uL.value *= Math.exp(-real * 5); o.uF.value *= Math.exp(-real * 9); o.uV.value *= Math.exp(-real * 3.2);
    this.over.visible = o.uL.value > 0.02 || o.uF.value > 0.01 || o.uV.value > 0.02;
    if (this.negT > 0) { this.negT -= real; this.neg.visible = true; this.neg.material.uniforms.uK.value = 1; } else this.neg.visible = false;
    this.shake *= Math.exp(-real * 7); this.kick *= Math.exp(-real * 6); this.zoom *= Math.exp(-real * 3);
    this.hitStop = Math.max(0, this.hitStop - real); this.freeze = Math.max(0, this.freeze - real);
    this.grey = Math.max(0, this.grey - real);
    this.gloomT = Math.max(0, this.gloomT - real);
    this.gloom += ((this.gloomT > 0 ? 1 : 0) - this.gloom) * (1 - Math.exp(-real * (this.gloomT > 0 ? 16 : 6)));
    if (this.gloom < 0.003) this.gloom = 0;
    light.gloom.value = this.gloom;
  }

  size(height, aspect) { const h = height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)); this.glow.mat.uniforms.uMax.value = this.solid.mat.uniforms.uMax.value = q.dot; this.glow.mat.uniforms.uH.value = this.solid.mat.uniforms.uH.value = h; this.over.material.uniforms.uA.value = aspect; }

  lines(k = 1, color = '#ffffff') { const u = this.over.material.uniforms; u.uL.value = Math.max(u.uL.value, k); u.uC.value.set(color); }
  flash(k = 0.8, color = '#ffffff') { if (this.soft) return; const u = this.over.material.uniforms; u.uF.value = Math.max(u.uF.value, k); u.uFC.value.set(color); }
  dark(k = 0.8) { const u = this.over.material.uniforms; u.uV.value = Math.max(u.uV.value, k); }
  impact(t = 0.07) { if (!this.soft) this.negT = t; }
  dusk(t) { this.gloomT = Math.max(this.gloomT, t); }
  rumble(k) { if (this.soft) k *= 0.3; this.shake = Math.max(this.shake, k); }

  // ---------------------------------------------------------------- building blocks
  spray(n, o) {
    const sys = o.add === false ? this.solid : this.glow;
    const c = (Array.isArray(o.color) ? o.color : [o.color || '#ffffff']).map(col);
    const c2 = o.color2 ? col(o.color2) : null;
    const v = o.v ?? 6, sp = o.spread ?? 1, d = o.dir;
    if (q.dots < 1) { n *= q.dots; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); }
    for (let i = 0; i < n; i++) {
      let x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1);
      const l = Math.hypot(x, y, z) || 1;
      x /= l; y /= l; z /= l;
      if (o.up) y = Math.abs(y);
      if (o.flat) { y *= 0.12; }
      if (d) { x = d.x + x * sp; y = d.y + y * sp; z = d.z + z * sp; }
      const s = v * rnd(0.45, 1.15), r = o.r ?? 0, cc = c[(Math.random() * c.length) | 0];
      const size = (o.size ?? 0.5) * rnd(0.7, 1.35);
      sys.emit({
        x: o.p.x + rnd(-1, 1) * r, y: o.p.y + rnd(-1, 1) * (o.ry ?? r), z: o.p.z + rnd(-1, 1) * r, vx: x * s, vy: y * s, vz: z * s,
        t: -(o.delay ?? 0) * Math.random(), life: (o.life ?? 0.6) * rnd(0.7, 1.3), g: o.g ?? 0, drag: o.drag ?? 1.5, s: size, s2: size * (o.grow ?? 0.2), c: cc, c2: c2 || cc, a: o.a ?? 1, k: o.k ?? 0,
        r: rnd(TAU), w: (o.spin ?? 0) * rnd(-1, 1), hold: o.hold ?? 0.45, floor: o.floor, pull: o.pull, tx: o.to?.x, ty: o.to?.y, tz: o.to?.z,
      });
    }
  }

  mesh(geo, frag, a, b, opts) {
    const mat = shade(F[frag], {}, opts);
    mat.uniforms.uA.value.set(a); mat.uniforms.uB.value.set(b || a);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false; m.renderOrder = 12;
    this.scene.add(m);
    return m;
  }

  drop(m) { this.scene.remove(m); m.material.dispose?.(); }

  /** One bright crescent cut through the air. */
  slash(p, { r = 4, roll = 0, yaw = 0, pitch = 0, a = '#ffffff', b = '#ff5588', dur = 0.28, delay = 0, grow = 0.25, both = true } = {}) {
    const m = this.mesh(arcGeo, 'slash', a, b);
    m.position.copy(p); m.rotation.set(pitch, yaw, roll, 'YXZ'); m.visible = false;
    if (both && Math.random() < 0.5) m.scale.y = -1;
    this.tween(dur, (k) => { m.visible = true; m.material.uniforms.uK.value = k; const s = r * (1 + grow * k); m.scale.set(s, Math.sign(m.scale.y) * s, s); }, () => this.drop(m), delay);
  }

  wave(p, { r = 8, a = '#ffffff', b = '#88ccff', dur = 0.5, delay = 0, y = 0.12 } = {}) {
    const m = this.mesh(floorGeo, 'wave', a, b);
    m.position.set(p.x, y, p.z); m.scale.setScalar(r); m.visible = false;
    this.tween(dur, (k) => { m.visible = true; m.material.uniforms.uK.value = 1 - (1 - k) ** 2.2; }, () => this.drop(m), delay);
  }

  pillar(p, { r = 2, h = 26, a = '#ffffff', b = '#ffaa22', dur = 0.7, delay = 0 } = {}) {
    const m = this.mesh(tubeGeo, 'pillar', a, b);
    m.position.set(p.x, 0, p.z); m.visible = false;
    this.tween(dur, (k, dt) => { m.visible = true; m.material.uniforms.uK.value = k; m.material.uniforms.uT.value += dt; const s = r * (0.5 + 0.9 * Math.min(k * 6, 1) - 0.5 * k); m.scale.set(s, h, s); }, () => this.drop(m), delay);
  }

  burst(p, { r = 4, a = '#ffffff', b = '#ffaa00', dur = 0.3, delay = 0 } = {}) {
    const m = this.mesh(planeGeo, 'burst', a, b);
    m.position.copy(p); m.visible = false;
    const spin = rnd(TAU);
    this.tween(dur, (k) => { m.visible = true; m.quaternion.copy(this.camera.quaternion); m.rotateZ(spin); m.material.uniforms.uK.value = k; m.scale.setScalar(r * 2); }, () => this.drop(m), delay);
  }

  bolt(from, to, { w = 0.35, a = '#ffffff', b = '#58c7ff', dur = 0.28, delay = 0, jag = 1, forks = 2 } = {}) {
    const n = 11, mk = () => {
      const pos = [], uv = [], ix = [], v = new THREE.Vector3(), side = new THREE.Vector3().subVectors(to, from).cross(this.camera.getWorldDirection(new THREE.Vector3())).normalize();
      for (let i = 0; i <= n; i++) {
        const k = i / n, j = Math.sin(k * Math.PI) * jag;
        v.lerpVectors(from, to, k).x += rnd(-1, 1) * j; v.y += rnd(-0.4, 0.4) * j; v.z += rnd(-1, 1) * j;
        const ww = w * (1 - k * 0.35);
        pos.push(v.x - side.x * ww, v.y - side.y * ww, v.z - side.z * ww, v.x + side.x * ww, v.y + side.y * ww, v.z + side.z * ww); uv.push(0, k, 1, k);
        if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(ix);
      return g;
    };
    const mat = shade('void main(){ float x=abs(vUv.x*2.-1.); float core=1.-smoothstep(.12,.3,x); float g=pow(1.-x,2.); gl_FragColor=vec4(mix(uB,uA,core),(core+g*.7)*uK); }');
    mat.uniforms.uA.value.set(a); mat.uniforms.uB.value.set(b);
    const m = new THREE.Mesh(planeGeo, mat);
    m.frustumCulled = false; m.renderOrder = 14; m.visible = false; this.scene.add(m);
    let next = 0;
    this.tween(dur, (k) => {
      m.visible = true;
      if (k >= next) { if (m.geometry !== planeGeo) m.geometry.dispose(); m.geometry = mk(); next += 0.25; }
      mat.uniforms.uK.value = (1 - k) * (Math.random() < 0.2 ? 0.4 : 1);
    }, () => { m.geometry.dispose(); this.drop(m); }, delay);
    for (let i = 0; i < forks; i++) {
      const s = new THREE.Vector3().lerpVectors(from, to, rnd(0.2, 0.7));
      this.bolt(s, s.clone().add(new THREE.Vector3(rnd(-3, 3), rnd(-4, -1), rnd(-3, 3))), { w: w * 0.45, a, b, dur: dur * 0.8, delay: delay + 0.02, jag: jag * 0.5, forks: 0 });
    }
  }

  /** Big brushed sign that slams onto the screen, like in a manga panel. */
  sign(text, p, { size = 7, color = '#ffffff', edge = '#000000', dur = 0.9, delay = 0, tilt = 0.12 } = {}) {
    const key = text + color + edge;
    this.signs ||= {};
    if (!this.signs[key]) {
      const c = document.createElement('canvas'); c.width = 256 * Math.min(text.length, 3); c.height = 256;
      const g = c.getContext('2d');
      g.font = `900 ${text.length > 3 ? 120 : 210}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = edge; g.lineWidth = 34; g.strokeText(text, c.width / 2, 134);
      g.strokeStyle = color; g.lineWidth = 8; g.strokeText(text, c.width / 2, 134); g.fillStyle = '#fff'; g.fillText(text, c.width / 2, 134);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace;
      this.signs[key] = { t, r: c.width / c.height };
    }
    const { t, r } = this.signs[key];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, rotation: tilt }));
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    s.position.copy(p).addScaledVector(right, size * 0.95 * (this.signSide = -(this.signSide || 1))); s.renderOrder = 40; s.visible = false; this.scene.add(s);
    this.tween(dur, (k) => {
      s.visible = true;
      const pop = k < 0.12 ? 2.6 - 1.6 * (k / 0.12) ** 0.5 : 1 + 0.05 * Math.sin(k * 60) * (1 - k);
      s.scale.set(size * r * pop, size * pop, 1); s.material.opacity = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35; s.position.y += 0.01;
    }, () => { this.scene.remove(s); s.material.dispose(); }, delay);
  }

  /** Leaves a see-through copy of the hero frozen in his current pose. */
  ghost(rig, { color = '#58c7ff', dur = 0.45, a = 0.65 } = {}) {
    if (q.level === 0 && (this.skipGhost = !this.skipGhost)) return;
    const src = rig.mesh;
    src.updateWorldMatrix(true, false);
    const sk = new THREE.Skeleton(src.skeleton.bones, src.skeleton.boneInverses);
    sk.update(); sk.computeBoneTexture(); sk.update = () => {};
    const mat = surface({ color: [0, 0, 0, a], transparent: true, dim: 0, lit: 0, glow: col(color).toArray(), rim: [0.8, 0.8, 0.8] });
    mat.blending = THREE.AdditiveBlending;
    const m = new THREE.SkinnedMesh(src.geometry, mat);
    m.bind(sk, src.bindMatrix); m.matrixAutoUpdate = false; m.matrix.copy(src.matrixWorld); m.frustumCulled = false; m.renderOrder = 10;
    this.scene.add(m);
    this.tween(dur, (k) => { mat.uniforms.uColor.value.w = a * (1 - k); }, () => { this.scene.remove(m); mat.dispose(); sk.boneTexture?.dispose(); });
  }

  // ---------------------------------------------------------------- everyday effects
  chips(p, dir, { leaves = true, colors = ['#d9a066', '#b5753c', '#8a552a'], leaf = ['#7ccf4a', '#4fa32e'] } = {}) {
    this.spray(9, { p, dir: { x: dir.x * 0.8, y: 0.7, z: dir.z * 0.8 }, spread: 0.8, v: 9, g: 24, drag: 0.5, life: 0.8, size: 0.42, grow: 0.8, k: KIND.chip, spin: 14, color: colors, add: false, hold: 0.7, floor: true });
    if (leaves) this.spray(5, { p: { x: p.x, y: p.y + 5, z: p.z }, r: 2.4, v: 2, g: 3, drag: 1.5, life: 1.7, size: 0.5, grow: 0.9, k: KIND.leaf, spin: 5, color: leaf, add: false, hold: 0.7 });
    this.spray(6, { p, v: 13, life: 0.22, size: 0.9, k: KIND.spark, color: '#fff7c8', grow: 0.1 });
  }

  dust(p, n = 4, dir, size = 0.9) {
    this.spray(n, { p, dir, spread: 0.6, v: 3.5, g: -1.2, drag: 3, life: 0.55, size, grow: 1.9, k: KIND.puff, color: ['#ffffff', '#eeeadd'], add: false, a: 0.8, hold: 0.2, up: true, r: 0.25, spin: 1 });
  }

  element(kind, p, dir, colors) {
    const c = colors;
    switch (kind) {
      case 'ice': this.spray(12, { p, v: 10, g: 16, life: 0.6, size: 0.6, k: KIND.star, color: c, spin: 8 }); this.spray(5, { p, v: 3, life: 0.6, size: 1.4, grow: 1.6, k: KIND.puff, color: '#d8f6ff', add: false, a: 0.5 }); break;
      case 'fire': this.spray(18, { p, dir: { x: dir.x, y: 1, z: dir.z }, v: 7, g: -7, life: 0.55, size: 1.1, color: c, color2: '#7a0c00', r: 0.4 }); break;
      case 'gold': case 'sun': this.spray(14, { p, v: 9, g: 12, life: 0.6, size: 0.75, k: KIND.star, color: c, spin: 9 }); break;
      case 'cyber': case 'glitch': this.spray(14, { p, v: 9, life: 0.45, size: 0.5, k: KIND.square, color: c, r: 0.6, grow: 0.5 }); break;
      case 'void': case 'dark': case 'amethyst': this.spray(14, { p, v: 7, life: 0.6, size: 0.9, color: c, r: 0.5 }); this.spray(4, { p, v: 8, life: 0.4, size: 0.8, k: KIND.star, color: '#ffffff' }); break;
      case 'wind': this.slash(p.clone(), { r: 2.6, yaw: rnd(TAU), pitch: rnd(-1, 1), a: c[0], b: c[1], dur: 0.3 }); this.spray(8, { p, v: 8, life: 0.5, size: 0.5, k: KIND.leaf, color: ['#c5ffe0', '#7ccf4a'], spin: 12, add: false }); break;
      case 'chaos': case 'thunder': for (let i = 0; i < 2; i++) this.bolt(p.clone(), p.clone().add(new THREE.Vector3(rnd(-3, 3), rnd(0, 3.5), rnd(-3, 3))), { w: 0.16, a: '#ffffff', b: c[1], dur: 0.2, jag: 0.5, forks: 0 }); this.spray(10, { p, v: 14, life: 0.25, size: 0.9, k: KIND.spark, color: c }); break;
      case 'sakura': this.spray(16, { p, v: 6, g: 2.5, drag: 1.8, life: 1.3, size: 0.48, grow: 0.9, k: KIND.petal, color: ['#ffd1e6', '#ff9cc6', '#ffffff'], add: false, spin: 6, hold: 0.7 }); break;
      case 'galaxy': this.spray(16, { p, v: 8, life: 0.7, size: 0.7, k: KIND.star, color: [...c, '#fff3b0'], spin: 4 }); this.spray(6, { p, v: 4, life: 0.5, size: 1.6, color: c[1] }); break;
      default: break;
    }
  }
}

export { arcGeo, planeGeo, ballGeo, F, shade, rnd, textures };
