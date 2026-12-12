import * as THREE from 'three';
import { surface } from './materials.js';
import { Sculpt, ball, box, cone, cyl, torus } from './shapes.js';
import { eye } from './toys.js';
import { KIND, shade } from './fx.js';
import { Label, fit, speech } from './labels.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const paint = () => surface({ tinted: true, side: THREE.DoubleSide });

/** Pieces of Chip, the beaver who shows new players around. He looks along +Z and is about 3.6 high. */
let pieces = null;
function model() {
  if (pieces) return pieces;
  const fur = '#8f5628', light = '#b9773f', cream = '#f3d6a4', S = () => new Sculpt();
  const body = S().add(ball(1.05, 16, 11), fur, { p: [0, 1.15, 0], s: [1, 1.08, 0.92], top: light }).add(ball(0.82, 14, 9), cream, { p: [0, 1.02, 0.4], s: [0.92, 1.05, 0.72] }).add(torus(0.74, 0.17, 7, 16), '#e8301e', { p: [0, 1.95, 0.02], r: [PI / 2, 0, 0] }).add(cone(0.34, 0.8, 4), '#e8301e', { p: [0.42, 1.62, 0.72], r: [0.2, 0, PI + 0.35], s: [1, 1, 0.4] });
  for (const x of [-1, 1]) body.add(ball(0.4, 10, 7), '#d99a58', { p: [x * 0.5, 0.17, 0.34], s: [0.9, 0.5, 1.3] });
  const head = S().add(ball(0.95, 16, 11), fur, { p: [0, 0, 0], s: [1.1, 0.95, 1], top: light }).add(ball(0.5, 12, 8), cream, { p: [0, -0.2, 0.74], s: [1.3, 0.82, 0.82] }).add(ball(0.2, 8, 6), '#2a1a18', { p: [0, 0.08, 1.16], s: [1.2, 0.8, 0.8] });
  for (const x of [-1, 1]) {
    head.add(box(0.21, 0.4, 0.1), '#ffffff', { p: [x * 0.115, -0.58, 1.02] }).add(ball(0.26, 9, 6), fur, { p: [x * 0.86, 0.5, -0.1] }).add(ball(0.14, 7, 5), '#e8a0a0', { p: [x * 0.9, 0.5, 0.08] });
    head.add(ball(0.2, 8, 6), '#ff9a8a', { p: [x * 0.72, -0.18, 0.62], s: [1, 0.7, 0.6] }); eye(head, x * 0.37, 0.2, 0.74, 0.27, [x * -0.1, 0.05]);
  }
  // A hard hat, safety first.
  head.add(new THREE.SphereGeometry(1.02, 16, 7, 0, PI * 2, 0, PI / 2), '#ffc21a', { p: [0, 0.4, -0.04], s: [1.05, 0.82, 1.02], top: '#ffe66a' }).add(cyl(1.14, 1.14, 0.12, 18), '#ffb30a', { p: [0, 0.42, 0.14], s: [1, 1, 1.12] }).add(box(0.28, 0.2, 1.6), '#ffffff', { p: [0, 1.17, -0.04] });
  const arm = S().add(cyl(0.2, 0.24, 0.85, 7), fur, { p: [0, -0.38, 0] }).add(ball(0.27, 8, 6), '#d99a58', { p: [0, -0.86, 0] });
  const axe = S().add(cyl(0.08, 0.1, 1.9, 6), '#a9693a', { p: [0, 0.3, 0] }).add(box(0.72, 0.5, 0.12), '#dfe8f2', { p: [0.36, 1.0, 0] }).add(box(0.12, 0.62, 0.14), '#ffffff', { p: [0.74, 1.0, 0] });
  const tail = S().add(ball(1, 12, 7), '#5c3a20', { p: [0, 0, -0.95], s: [0.66, 0.16, 1.1], top: '#7a5030' });
  for (let i = 0; i < 4; i++) tail.add(box(1.0 - Math.abs(i - 1.2) * 0.2, 0.06, 0.07), '#3f2612', { p: [0, 0.15, -0.4 - i * 0.36], r: [0, 0.5, 0] }).add(box(1.0 - Math.abs(i - 1.2) * 0.2, 0.06, 0.07), '#3f2612', { p: [0, 0.15, -0.4 - i * 0.36], r: [0, -0.5, 0] });
  const b = (s) => s.build();
  return (pieces = { body: b(body), head: b(head), arm: b(arm), axe: b(axe), tail: b(tail) });
}

export class Buddy {
  constructor(game) {
    this.game = game; this.fx = game.fx; this.sound = game.sound;
    const g = model(), mat = paint(), mk = (geo, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); o.add(new THREE.Mesh(geo, mat)); return o; };
    this.o = new THREE.Group(); this.spin = new THREE.Group(); this.spin.position.y = 1.5; this.in = new THREE.Group(); this.in.position.y = -1.5; this.spin.add(this.in); this.o.add(this.spin);
    this.head = mk(g.head, 0, 2.72, 0.1); this.l = mk(g.arm, 0.98, 1.75, 0.1); this.r = mk(g.arm, -0.98, 1.75, 0.1); this.tail = mk(g.tail, 0, 0.5, -0.75);
    const axe = new THREE.Mesh(g.axe, mat); axe.position.set(0, -0.9, 0); axe.rotation.set(PI / 2, 0, 0); this.r.add(axe);
    this.in.add(new THREE.Mesh(g.body, mat), this.head, this.l, this.r, this.tail);
    this.o.scale.setScalar(1.12); this.o.visible = false; game.scene.add(this.o);
    this.bubble = new Label(520, 160, 0.0135, { order: 32, onTop: true }); this.bubble.sprite.visible = false; game.scene.add(this.bubble.sprite);
    this.pos = this.o.position; this.yaw = 0; this.t = 0; this.act = null; this.k = 0; this.talk = 0; this.up = 0; this.upV = 0; this.to = null; this.flap = 0;
  }

  /** A picture of his face for the little card on the screen. */
  face() {
    const o = new THREE.Group(), m = new THREE.Mesh(model().head, paint()); o.add(m); m.rotation.set(0.08, 0.28, -0.06);
    return this.game.snap(o, { from: [0, 0.35, 5.6], at: [0, 0.16, 0], fov: 27 });
  }

  say(text, time = 2.6) { this.talk = time; this.age = 0; this.bubble.draw((g, w, h) => speech(g, w, h, text)); this.sound.synth('squeak', 0.8 + Math.random() * 0.25); }

  /** Jumps out of the ground. */
  pop(x, z) {
    this.pos.set(x, 0, z); this.o.visible = true; this.act = null; this.to = null; this.up = -1; this.upV = 9; this.hidden = false;
    const p = this.game.player.pos; this.yaw = Math.atan2(p.x - x, p.z - z);
    this.dirt(22); this.sound.synth('boing', 1.15); this.fx.wave(V(x, 0, z), { r: 5, a: '#ffffff', b: '#ffd24a', dur: 0.4 });
  }

  dig() { if (this.hidden || !this.o.visible) return; this.hidden = true; this.to = null; this.talk = 0; this.act = 'dig'; this.k = 0; this.dirt(16); this.sound.synth('squish'); }
  dirt(n) { this.fx.spray(n, { p: this.pos.clone().setY(0.3), r: 0.7, ry: 0.1, dir: { x: 0, y: 1, z: 0 }, spread: 0.7, v: 11, g: 26, life: 0.9, size: 0.6, k: KIND.chip, color: ['#8a552a', '#5c3a20', '#59b23a'], add: false, floor: true, spin: 12 }); this.fx.dust(this.pos.clone().setY(0.3), 7, null, 1.4); }
  flip() { this.act = 'flip'; this.k = 0; this.sound.synth('whoosh', 1.4); }
  wave() { this.act = 'wave'; this.k = 0; }
  dance(t = 2) { this.act = 'dance'; this.k = 0; this.long = t; }
  /** Hops to a place. */
  go(x, z) { this.to = V(x, 0, z); }

  update(dt) {
    if (!this.o.visible) { this.bubble.sprite.visible = false; return; }
    const { game } = this, p = game.player.pos; this.t += dt; this.k += dt;
    let look = Math.atan2(p.x - this.pos.x, p.z - this.pos.z), hop = 0;
    if (this.to) {
      const dx = this.to.x - this.pos.x, dz = this.to.z - this.pos.z, d = Math.hypot(dx, dz), v = Math.min(d, 30 * dt);
      if (d < 0.2) this.to = null; else { this.pos.x += (dx / d) * v; this.pos.z += (dz / d) * v; look = Math.atan2(dx, dz); const h = Math.abs(Math.sin(this.t * 11)); hop = h * 1.5; if (h < 0.2 && !this.step) { this.step = true; this.fx.dust(this.pos.clone().setY(0.2), 2, null, 0.8); this.sound.synth('step', 1.4); } if (h > 0.5) this.step = false; }
    }
    this.yaw += wrap(look - this.yaw) * (1 - Math.exp(-dt * 10));
    // A spring makes him shoot out of the ground and settle down.
    this.upV += (-this.up * 130 - this.upV * 9) * dt; this.up += this.upV * dt;
    const breath = Math.sin(this.t * 3.4) * 0.025, sq = Math.max(-0.95, Math.min(0.6, this.up)) + breath;
    let sink = 0, fx = 0, air = hop, la = 0.35 + breath * 3, ra = 0.5, lz = 0, sway = 0;
    if (this.to) { la = Math.sin(this.t * 22) * 0.9; ra = -la; }
    if (this.act === 'flip') { const k = Math.min(1, this.k / 0.6); fx = -k * PI * 2; air = Math.sin(k * PI) * 3.4; la = ra = 2.6; if (k >= 1) { this.act = null; this.up = -0.3; this.fx.dust(this.pos.clone().setY(0.2), 5, null, 1); } }
    if (this.act === 'wave') { lz = 2.5 + Math.sin(this.t * 14) * 0.45; la = 0; if (this.k > 1.6) this.act = null; }
    if (this.act === 'dance') { air = Math.abs(Math.sin(this.t * 9)) * 1.1; la = 2.6 + Math.sin(this.t * 18) * 0.5; ra = 2.6 - Math.sin(this.t * 18) * 0.5; sway = Math.sin(this.t * 9) * 0.22; if (this.k > this.long) this.act = null; }
    if (this.act === 'dig') { const k = Math.min(1, this.k / 0.32); sink = k * k * 4.6; if (k >= 1) { this.o.visible = false; this.act = null; } }
    if (this.talk > 0) { this.talk -= dt; this.flap = Math.sin(this.t * 26) * 0.07; } else this.flap *= 0.8;
    this.o.position.y = air - sink; this.o.rotation.y = this.yaw; this.spin.rotation.set(fx, 0, sway);
    this.in.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);
    this.head.rotation.set(this.flap, Math.sin(this.t * 1.7) * 0.1, Math.sin(this.t * 2.3) * 0.06 + sway); this.head.position.y = 2.72 + this.flap * 0.5;
    this.l.rotation.set(-la, 0, 0.35 + lz); this.r.rotation.set(-ra, 0, -0.3); this.tail.rotation.x = -0.25 + Math.sin(this.t * 7) * 0.16;
    const b = this.bubble.sprite; b.visible = this.talk > 0;
    if (b.visible) { this.age += dt; const k = Math.min(1, this.age * 7), w = (k < 1 ? k * 1.15 : 1) * Math.min(1, this.talk * 6); b.position.set(this.pos.x, 5.9 + air - sink, this.pos.z);
      fit(b, game.camera, 7 * w, 2.15 * w, (game.camera.aspect < 1 ? 0.6 : 0.3) * w, true);
    }
    const c = game.camera.position; this.spin.visible = Math.hypot(c.x - this.pos.x, c.z - this.pos.z) > 4.2; if (!this.spin.visible) b.visible = false;
  }

  dispose() { this.o.removeFromParent(); this.bubble.sprite.removeFromParent(); this.bubble.dispose(); }
}

/** Running arrows on the floor from the player to a goal, and a big arrow that bounces above it. */
export class Pointer {
  constructor(scene) {
    const mat = shade('uniform float uLen; void main(){ float v=vUv.y*uLen, x=abs(vUv.x-.5)*2.; float d=fract((v+x*1.1)/2.3-uT*1.5); float a=smoothstep(.0,.1,d)*(1.-smoothstep(.42,.5,d))*(1.-smoothstep(.82,.95,x)); a*=smoothstep(0.,2.2,v)*smoothstep(0.,1.6,uLen-v); gl_FragColor=vec4(mix(uA,uB,d*1.2),a*uK); }', { uLen: { value: 1 } }, { blending: THREE.NormalBlending });
    mat.uniforms.uA.value.set('#fff27a'); mat.uniforms.uB.value.set('#ff9a1a'); mat.uniforms.uK.value = 0.95; this.mat = mat;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(PI), mat); this.floor.frustumCulled = false; this.floor.renderOrder = 6; this.floor.visible = false;
    const s = new Sculpt().add(cone(0.95, 1.3, 4), '#ffc21a', { p: [0, 0.65, 0], r: [PI, PI / 4, 0], top: '#fff27a' }).add(box(0.62, 1.1, 0.62), '#ffc21a', { p: [0, 1.8, 0], top: '#fff9c0' });
    this.arrow = new THREE.Mesh(s.build(), surface({ tinted: true, lit: 0.45, glow: [0.18, 0.14, 0] })); this.arrow.visible = false;
    scene.add(this.floor, this.arrow); this.t = 0;
  }

  /** at: where it leads to (null hides it). height: how high the arrow floats. */
  update(dt, from, at, height = 5) {
    this.t += dt; this.mat.uniforms.uT.value += dt;
    this.floor.visible = this.arrow.visible = !!at; if (!at) return;
    const dx = at.x - from.x, dz = at.z - from.z, len = Math.hypot(dx, dz) - 2.4;
    this.floor.visible = len > 2.5;
    if (this.floor.visible) { const l = Math.min(len, 46), k = (l / 2 + 1.4) / (len + 2.4); this.floor.position.set(from.x + dx * k, 0.11, from.z + dz * k); this.floor.rotation.y = Math.atan2(dx, dz); this.floor.scale.set(3.6, 1, l); this.mat.uniforms.uLen.value = l; }
    this.arrow.position.set(at.x, height + Math.abs(Math.sin(this.t * 4.5)) * 1.1, at.z); this.arrow.rotation.y = this.t * 2.2;
  }
}
