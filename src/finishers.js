import * as THREE from 'three';
import { KIND, ballGeo, planeGeo, rnd } from './fx.js';
import { makeAxe } from './axes.js';
import { surface } from './materials.js';
import { Sculpt, cone, ico } from './shapes.js';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/**
 * The big endings of the wild axes.
 * Each one gets the tree's position and calls hit(share) whenever damage should land.
 * All times are in seconds from the start of the move and match the clips in anim.js.
 */
export const FINISHERS = {
  sakura({ fx, sound, player, at: c, hit }) {
    fx.dusk(1.5);
    sound.synth('bell');
    const back = player.pos.clone().sub(c).setY(0).normalize();
    fx.spray(60, { p: player.pos.clone().setY(2.2), r: 1.2, v: 9, flat: true, g: 1.5, drag: 1.3, life: 2, size: 0.5, grow: 0.9, k: KIND.petal, color: ['#ffd1e6', '#ff9cc6', '#ffffff'], add: false, spin: 6, hold: 0.75, delay: 0.5 });
    // A giant moon rises behind the tree.
    const moon = fx.mesh(planeGeo, 'moon', '#fff6fb', '#ff8fc0', { blending: THREE.NormalBlending });
    moon.renderOrder = 1;
    fx.tween(2.3, (k) => {
      moon.position.copy(c).addScaledVector(back, -13).setY(THREE.MathUtils.lerp(3, 11.5, 1 - (1 - Math.min(k * 2.2, 1)) ** 3));
      moon.quaternion.copy(fx.camera.quaternion); moon.scale.setScalar(27);
      moon.material.uniforms.uK.value = Math.min(k * 6, 1) * (1 - Math.max(0, (k - 0.78) / 0.22));
    }, () => fx.drop(moon));
    fx.at(0.2, () => { fx.dark(1); });
    // Silence first, then all the cuts appear.
    for (let i = 0; i < 9; i++) {
      const t = 0.86 + i * 0.055;
      fx.slash(c.clone().add(V(rnd(-0.6, 0.6), rnd(1.5, 6.5), rnd(-0.6, 0.6))), { r: rnd(5, 8), yaw: rnd(TAU), pitch: rnd(-0.5, 0.5), roll: rnd(TAU), a: '#ffffff', b: '#ff6fae', dur: 0.34, delay: t });
      fx.at(t, () => { sound.synth('shing', 0.85 + i * 0.05); hit(0.07); fx.rumble(0.18); });
    }
    fx.at(1.4, () => {
      fx.impact(0.06); fx.flash(0.5, '#ffd1e6'); fx.rumble(0.6); sound.synth('boom'); hit(0.37);
      fx.sign('桜', c.clone().setY(8.5), { color: '#ff6fae', edge: '#3d0a22', size: 5.6, dur: 0.8 });
      fx.wave(c, { r: 12, a: '#ffffff', b: '#ff6fae', dur: 0.7 });
      fx.spray(130, { p: c.clone().setY(5), r: 1.5, ry: 4, v: 13, g: 2.2, drag: 1.2, life: 2.4, size: 0.55, grow: 0.9, k: KIND.petal, color: ['#ffd1e6', '#ff9cc6', '#ffffff', '#ff6fae'], add: false, spin: 7, hold: 0.8 });
    });
  },

  dragon({ fx, sound, player, at: c, hit }) {
    fx.dusk(1.55);
    sound.synth('charge');
    fx.spray(40, { p: player.pos.clone().setY(0.4), r: 2.6, ry: 0.2, v: 1, g: -16, drag: 0.6, life: 0.6, size: 0.9, color: ['#ffd24a', '#ff4a12'], delay: 0.3 });
    const D = dragonModel(fx);
    const start = player.pos.clone();
    const path = (k, out) => {
      // Rises around the tree in a tightening spiral, then dives into it from above.
      if (k < 0.74) {
        const u = k / 0.74, a = u * TAU * 2.35 + Math.atan2(start.x - c.x, start.z - c.z), r = THREE.MathUtils.lerp(7.4, 5.4, u);
        return out.set(c.x + Math.sin(a) * r, 1.2 + u * 14, c.z + Math.cos(a) * r);
      }
      const u = (k - 0.74) / 0.26, a = TAU * 2.35 + Math.atan2(start.x - c.x, start.z - c.z), r = 5.4 * (1 - u);
      return out.set(c.x + Math.sin(a + u * 2) * r, 15.2 + Math.sin(u * Math.PI) * 3 - u * 13.5, c.z + Math.cos(a + u * 2) * r);
    };
    const total = 1.15, p = V(), q = V();
    fx.at(0.46, () => {
      sound.synth('roar'); fx.lines(1, '#ffcf6a'); fx.rumble(0.5); hit(0.25); fx.kick = 7;
      fx.sign('龍', player.pos.clone().setY(9), { color: '#ff5a1a', edge: '#2a0500', size: 5.6, dur: 0.85 });
      fx.slash(player.pos.clone().setY(3.2), { r: 5.5, yaw: Math.atan2(c.x - start.x, c.z - start.z) - Math.PI / 2, roll: 0.2, a: '#fff1c0', b: '#ff4a12', dur: 0.4 });
    });
    fx.tween(total, (k, dt) => {
      D.group.visible = true;
      D.move((s) => path(Math.max(0, k * 1.18 - s * 0.36), p), k, dt);
      path(Math.min(k * 1.18, 1), q);
      fx.spray(3, { p: q, r: 0.5, v: 3, g: -4, life: 0.6, size: 1.3, color: ['#ffd24a', '#ff6a12'], color2: '#8a1200' });
    }, () => D.dispose(), 0.48);
    [0.75, 0.95, 1.15].forEach((t) => fx.at(t, () => hit(0.1)));
    fx.at(1.5, () => {
      hit(0.45); fx.hitStop = 0.09; fx.impact(0.05); fx.flash(0.55, '#ffcf6a'); fx.rumble(1.1); fx.kick = 10; sound.synth('explode');
      fx.burst(c.clone().setY(3), { r: 8, a: '#fff6c0', b: '#ff4a12', dur: 0.4 });
      fx.pillar(c, { r: 3.4, h: 30, a: '#fff1a8', b: '#ff3a08', dur: 0.9 });
      fx.wave(c, { r: 15, a: '#fff1a8', b: '#ff4a12', dur: 0.65 }); fx.wave(c, { r: 9, a: '#ffffff', b: '#ffb03a', dur: 0.5, delay: 0.1 });
      fx.spray(90, { p: c.clone().setY(1.5), r: 1, v: 17, up: true, g: 12, life: 0.9, size: 1.2, color: ['#ffd24a', '#ff6a12', '#ff2a00'], color2: '#4a0800' });
      fx.spray(20, { p: c.clone().setY(1), r: 2, v: 7, up: true, life: 1.1, size: 2.4, grow: 1.8, k: KIND.puff, color: ['#4a3a38', '#6b5550'], add: false, a: 0.7, hold: 0.2 });
    });
  },

  thunder({ fx, sound, player, at: c, hit }) {
    fx.dusk(1.25);
    sound.synth('charge');
    const to = c.clone().sub(player.pos).setY(0).normalize();
    for (let i = 0; i < 6; i++) fx.at(0.08 + i * 0.06, () => fx.bolt(player.pos.clone().add(V(rnd(-2, 2), 0.1, rnd(-2, 2))), player.pos.clone().add(V(rnd(-1, 1), rnd(2, 5), rnd(-1, 1))), { w: 0.1, b: '#3fb8ff', dur: 0.14, jag: 0.5, forks: 0 }));
    fx.at(0.3, () => { fx.dark(1.1); fx.lines(0.8, '#bff0ff'); });
    fx.at(0.5, () => {
      // He crosses the tree faster than the eye: copies of him stay behind on the line.
      const from = player.pos.clone(), dest = c.clone().addScaledVector(to, 5.2);
      player.dash(dest, 0.09, 5);
      sound.synth('zap'); fx.kick = 12; fx.lines(1.3, '#ffffff');
      const side = V(to.z, 0, -to.x);
      for (let i = 0; i < 3; i++) fx.slash(c.clone().setY(2.6 + i * 1.4), { r: 8.5, yaw: Math.atan2(side.x, side.z) - Math.PI / 2, roll: rnd(-0.35, 0.35), a: '#ffffff', b: '#3fb8ff', dur: 0.35, delay: i * 0.03 });
      fx.bolt(from.setY(2), dest.clone().setY(2), { w: 0.5, b: '#3fb8ff', dur: 0.3, jag: 0.9, forks: 3 });
    });
    for (let i = 0; i < 9; i++) {
      const t = 0.66 + i * 0.045;
      fx.slash(c.clone().add(V(rnd(-0.8, 0.8), rnd(1.5, 7), rnd(-0.8, 0.8))), { r: rnd(3.5, 6.5), yaw: rnd(TAU), pitch: rnd(-0.6, 0.6), roll: rnd(TAU), a: '#ffffff', b: i % 2 ? '#fff27a' : '#3fb8ff', dur: 0.2, delay: t });
      fx.at(t, () => { hit(0.05); fx.rumble(0.2); if (i % 3 === 0) sound.synth('shing', 1.2 + i * 0.06); });
    }
    fx.at(1.12, () => {
      hit(0.55); fx.impact(0.09); fx.hitStop = 0.08; fx.flash(0.75, '#e8fbff'); fx.rumble(1.2); sound.synth('thunder');
      fx.sign('雷', c.clone().setY(9), { color: '#3fb8ff', edge: '#06122e', size: 6, dur: 0.8 });
      const sky = c.clone().add(V(rnd(-3, 3), 38, rnd(-3, 3)));
      fx.bolt(sky, c.clone().setY(0), { w: 1.5, b: '#3fb8ff', dur: 0.5, jag: 2.6, forks: 5 });
      fx.bolt(sky.clone().add(V(6, 0, 3)), c.clone().add(V(4, 0, 2)), { w: 0.7, b: '#fff27a', dur: 0.4, jag: 2.2, forks: 3, delay: 0.08 });
      fx.bolt(sky.clone().add(V(-7, 0, 2)), c.clone().add(V(-4, 0, -3)), { w: 0.7, b: '#3fb8ff', dur: 0.4, jag: 2.2, forks: 3, delay: 0.14 });
      fx.pillar(c, { r: 2.4, h: 36, a: '#ffffff', b: '#3fb8ff', dur: 0.5 }); fx.wave(c, { r: 15, a: '#ffffff', b: '#3fb8ff', dur: 0.55 });
      fx.spray(70, { p: c.clone().setY(1), v: 22, up: true, life: 0.45, size: 1.4, k: KIND.spark, color: ['#fff27a', '#aef2ff', '#ffffff'] });
    });
  },

  void({ fx, sound, player, at: c, hit, tree }) {
    fx.dusk(1.5);
    sound.synth('warp');
    const o = c.clone().setY(6.4);
    const hole = fx.mesh(ballGeo, 'hole', '#b45cff', '#b45cff', { blending: THREE.NormalBlending });
    const disc = fx.mesh(planeGeo, 'disc', '#f3d9ff', '#7a22ff');
    const disc2 = fx.mesh(planeGeo, 'disc', '#ffb3f5', '#4a0fb8');
    hole.renderOrder = 15; disc.renderOrder = 16; disc2.renderOrder = 14;
    const eaten = tree.boss ? null : tree.tilt;
    for (let i = 0; i < 3; i++) fx.slash(player.pos.clone().setY(2.6 + i * 0.6), { r: 6.5, pitch: Math.PI / 2, yaw: rnd(TAU), a: '#f3d9ff', b: '#7a22ff', dur: 0.35, delay: 0.2 + i * 0.15 });
    fx.tween(1.5, (k, dt) => {
      const grow = k < 0.7 ? 1 - (1 - k / 0.7) ** 3 : Math.max(0, 1 - ((k - 0.7) / 0.12) ** 2);
      const s = 3.3 * grow + 0.001;
      if (eaten && k > 0.12 && k < 0.8) {
        const e = THREE.MathUtils.clamp((k - 0.12) / 0.5, 0, 1), q = 1 - e * e;
        eaten.scale.set(q * 0.98 + 0.02, q * 0.98 + 0.02, q * 0.98 + 0.02); eaten.position.y = 5.6 * e * e; eaten.rotation.y = e * e * 9;
      }
      for (const m of [hole, disc, disc2]) { m.position.copy(o); m.material.uniforms.uT.value += dt; }
      hole.scale.setScalar(s * (1 + Math.sin(k * 60) * 0.02)); hole.material.uniforms.uK.value = 1;
      disc.rotation.set(-1.25, 0.22, 0); disc.scale.setScalar(s * 6.4); disc.material.uniforms.uK.value = grow;
      disc2.quaternion.copy(fx.camera.quaternion); disc2.scale.setScalar(s * 4.4); disc2.material.uniforms.uK.value = grow * 0.6;
      if (k < 0.68) {
        // Everything nearby is dragged in.
        for (let i = 0; i < 4; i++) { const a = rnd(TAU), r = rnd(8, 13); fx.spray(1, { p: V(c.x + Math.cos(a) * r, rnd(0.2, 11), c.z + Math.sin(a) * r), v: 2, life: 0.55, size: 0.8, grow: 0.2, color: ['#d08bff', '#7a22ff', '#ffffff'], pull: 34, to: o, drag: 2 }); }
        fx.spray(1, { p: V(c.x + rnd(-7, 7), 0.3, c.z + rnd(-7, 7)), v: 2, life: 0.6, size: 0.5, grow: 0.3, k: KIND.chip, color: ['#8a552a', '#59b23a'], add: false, pull: 26, to: o, drag: 2, spin: 12 });
        fx.rumble(0.22); 
      }
      fx.dark(0.95);
    }, () => { fx.drop(hole); fx.drop(disc); fx.drop(disc2); }, 0.25);
    [0.6, 0.8, 1.0].forEach((t) => fx.at(t, () => hit(0.09)));
    fx.at(1.12, () => { fx.sign('虚', c.clone().setY(9.5), { color: '#b45cff', edge: '#0c0218', size: 6, dur: 0.85 }); });
    fx.at(1.38, () => {
      hit(0.73); fx.impact(0.16); fx.hitStop = 0.12; fx.rumble(1.4); fx.kick = 12; sound.synth('explode', 0.7);
      fx.burst(o, { r: 10, a: '#ffffff', b: '#7a22ff', dur: 0.4 });
      fx.wave(c, { r: 18, a: '#f3d9ff', b: '#7a22ff', dur: 0.75 }); fx.wave(c, { r: 11, a: '#ffffff', b: '#b45cff', dur: 0.5, delay: 0.12 });
      fx.spray(120, { p: o, v: 24, life: 0.8, size: 1.1, color: ['#d08bff', '#7a22ff', '#ffffff'], drag: 2.6 });
      fx.spray(30, { p: o, v: 15, g: 20, life: 1.2, size: 0.6, k: KIND.chip, color: ['#8a552a', '#d9a066'], add: false, spin: 14, floor: true });
    });
  },

  glitch({ fx, sound, player, at: c, hit }) {
    fx.at(0.28, () => {
      sound.synth('snap'); fx.freeze = 1.0; fx.grey = 0.98; fx.impact(0.05); fx.wave(player.pos, { r: 45, a: '#ffffff', b: '#00fff0', dur: 0.6 });
      fx.sign('零', c.clone().setY(9.5), { color: '#00fff0', edge: '#1a001a', size: 5.6, dur: 0.8 });
    });
    // Twelve copies of the axe hang around the tree while time stands still.
    const n = 12, copies = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, ring = i % 2, r = 6.2 + ring * 1.4, y = 2 + (i % 3) * 2.4;
      const g = makeAxe('X_Glitch');
      const mat = surface({ tinted: true, dim: 0, lit: 0.2, glow: i % 2 ? [0.5, 0, 0.4] : [0, 0.45, 0.45], side: THREE.DoubleSide });
      g.traverse((m) => { if (m.isMesh) m.material = mat; });
      g.visible = false; fx.scene.add(g); copies.push(g);
      const out = V(Math.sin(a), 0, Math.cos(a));
      const p0 = c.clone().addScaledVector(out, r).setY(y);
      const face = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a + Math.PI / 2 + Math.PI);
      fx.tween(1.35, (k, dt) => {
        const t = k * 1.35, born = 0.1 + i * 0.045;
        g.visible = t > born;
        if (t <= born) return;
        if (Math.abs(t - born) < dt * 1.5) { fx.spray(7, { p: p0, v: 5, life: 0.25, size: 0.5, k: KIND.square, color: ['#00fff0', '#ff00c8', '#ffffff'], r: 0.7 }); sound.synth('blip', 0.8 + i * 0.08); }
        const go = THREE.MathUtils.clamp((t - 0.82) / 0.1, 0, 1);
        const jit = go ? 0 : 0.07;
        g.position.copy(p0).addScaledVector(out, -go * (r - 1.3)).add(V(rnd(-jit, jit), rnd(-jit, jit), rnd(-jit, jit)));
        g.quaternion.copy(face).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), go ? -1.5 * go : 0.7));
        const s = 1.15 * (go >= 1 ? Math.max(0, 1 - (t - 0.92) * 4) : 1); g.scale.setScalar(Math.max(s, 0.001));
      }, () => { fx.scene.remove(g); if (i === n - 1) mat.dispose(); }, 0.25);
    }
    fx.at(1.14, () => {
      fx.freeze = 0; fx.grey = 0; fx.impact(0.1); fx.hitStop = 0.1; fx.flash(0.5, '#ffffff'); fx.rumble(1.2); fx.kick = 9; hit(1); sound.synth('crash');
      for (let i = 0; i < 12; i++) fx.slash(c.clone().setY(rnd(1.5, 7.5)), { r: rnd(4, 8), yaw: (i / 12) * TAU, pitch: rnd(-0.3, 0.3), roll: rnd(TAU), a: '#ffffff', b: i % 2 ? '#ff00c8' : '#00fff0', dur: 0.32, delay: i * 0.012 });
      fx.wave(c, { r: 15, a: '#ffffff', b: '#ff00c8', dur: 0.55 }); fx.wave(c, { r: 13, a: '#ffffff', b: '#00fff0', dur: 0.55, delay: 0.06 });
      fx.spray(110, { p: c.clone().setY(4), r: 1.2, ry: 3.5, v: 17, life: 0.75, size: 0.6, k: KIND.square, color: ['#00fff0', '#ff00c8', '#ffffff'], drag: 2.5, grow: 0.4 });
    });
  },

  galaxy({ fx, sound, player, at: c, hit }) {
    fx.at(0.3, () => fx.dusk(1.1));
    const sky = c.clone().setY(27);
    fx.at(0.34, () => { sound.synth('launch'); fx.lines(0.7, '#b9cfff'); fx.rumble(0.35); fx.wave(player.pos, { r: 7, a: '#fff3b0', b: '#7b3cff', dur: 0.45 }); });
    // The small axe shoots up, a galaxy opens, and a huge one falls out of it.
    const small = makeAxe('X_Galaxy'); small.visible = false; fx.scene.add(small);
    const p0 = V();
    fx.tween(0.5, (k) => {
      if (!small.visible) { player.axeWorld(p0); small.visible = true; }
      small.position.lerpVectors(p0, sky, k * k); small.rotation.z = k * 40;
      fx.spray(3, { p: small.position, r: 0.3, v: 1.5, life: 0.6, size: 1, color: ['#fff3b0', '#8fb4ff', '#7b3cff'] });
    }, () => fx.scene.remove(small), 0.36);
    const gal = fx.mesh(planeGeo, 'galaxy', '#fff3d0', '#6a3cff');
    fx.tween(1.65, (k, dt) => {
      gal.position.copy(sky).setY(25); gal.rotation.set(-Math.PI / 2 + 0.55, 0, 0);
      gal.quaternion.slerpQuaternions(gal.quaternion, fx.camera.quaternion, 0.45);
      gal.scale.setScalar(36 * Math.min(1, k * 3.2)); gal.material.uniforms.uT.value += dt * 3; gal.material.uniforms.uK.value = Math.min(1, k * 4) * (1 - Math.max(0, (k - 0.8) / 0.2)); fx.dark(0.95);
    }, () => fx.drop(gal), 0.5);
    const big = makeAxe('X_Galaxy'); big.visible = false; big.scale.setScalar(4.6); fx.scene.add(big);
    const dir = c.clone().sub(player.pos).setY(0).normalize();
    const yaw = Math.atan2(dir.x, dir.z) - Math.PI / 2;
    fx.at(0.92, () => sound.synth('fall'));
    fx.tween(0.26, (k) => {
      big.visible = true;
      big.position.copy(c).addScaledVector(dir, -2.5 * (1 - k)).setY(THREE.MathUtils.lerp(30, 7, k * k)); big.rotation.set(0, yaw, -1.15 - k * 1.05, 'YXZ');
      fx.spray(10, { p: big.position, r: 2.2, v: 3, life: 0.55, size: 2.3, color: ['#fff3b0', '#8fb4ff', '#7b3cff'] });
      fx.lines(1.1, '#ffffff');
    }, () => {
      hit(1); fx.impact(0.12); fx.hitStop = 0.14; fx.flash(0.95, '#fff8e0'); fx.rumble(1.8); fx.kick = 15; sound.synth('explode', 0.55);
      fx.sign('星', c.clone().setY(10), { color: '#ffd76a', edge: '#12083a', size: 6.6, dur: 0.9 });
      fx.burst(c.clone().setY(2.5), { r: 12, a: '#ffffff', b: '#7b3cff', dur: 0.5 });
      fx.pillar(c, { r: 4.5, h: 45, a: '#fff8e0', b: '#7b3cff', dur: 1.0 }); fx.pillar(c, { r: 2.2, h: 45, a: '#ffffff', b: '#ffd76a', dur: 0.7 });
      fx.wave(c, { r: 24, a: '#fff3b0', b: '#7b3cff', dur: 0.9 }); fx.wave(c, { r: 15, a: '#ffffff', b: '#8fb4ff', dur: 0.6, delay: 0.1 });
      fx.spray(150, { p: c.clone().setY(2), v: 26, up: true, g: 10, life: 1.2, size: 1.1, k: KIND.star, color: ['#fff3b0', '#8fb4ff', '#c17bff', '#ffffff'], spin: 5, drag: 1.8 });
      fx.spray(24, { p: c.clone().setY(0.6), r: 2.5, ry: 0.4, v: 10, up: true, life: 1.1, size: 2.6, grow: 2, k: KIND.puff, color: ['#cfc6ff', '#ffffff'], add: false, a: 0.75, hold: 0.2 });
      fx.tween(0.5, (k) => { big.scale.setScalar(4.6 * (1 - k * k)); big.position.y = 7 + k * 3; }, () => fx.scene.remove(big), 0.35);
    }, 1.0);
  },
};

// ------------------------------------------------------------ the dragon
let dragonParts = null;
function dragonModel(fx) {
  if (!dragonParts) {
    const head = new Sculpt();
    head.add(ico(0.95, 1), '#ff5a12', { s: [0.8, 0.72, 1.1], top: '#ffb03a' }).add(ico(0.62, 1), '#ff7a1f', { p: [0, -0.06, 1.05], s: [0.75, 0.55, 1.1], top: '#ffcf4a' });
    head.add(ico(0.5, 1), '#d93208', { p: [0, -0.52, 0.8], s: [0.7, 0.28, 1.35], r: [0.35, 0, 0] });
    for (const s of [-1, 1]) {
      head.add(cone(0.17, 1.7, 5), '#fff1c0', { p: [s * 0.42, 0.95, -0.7], r: [-0.95, 0, -s * 0.25] }).add(cone(0.1, 0.7, 5), '#fff1c0', { p: [s * 0.62, 0.4, -0.75], r: [-1.1, 0, -s * 0.8] });
      head.add(ico(0.17, 1), '#ffffff', { p: [s * 0.46, 0.34, 0.5] }).add(ico(0.09, 0), '#2a0500', { p: [s * 0.52, 0.36, 0.62] });
      head.add(cone(0.06, 0.34, 4), '#ffffff', { p: [s * 0.3, -0.36, 1.5], r: [Math.PI, 0, 0] }).add(cone(0.05, 0.28, 4), '#ffffff', { p: [s * 0.27, -0.38, 1.1], r: [Math.PI, 0, 0] });
      head.add(cone(0.05, 2.1, 4), '#ffe58a', { p: [s * 0.75, 0.0, 1.5], r: [1.2, 0, -s * 1.0] });
      head.add(cone(0.22, 0.9, 4), '#c81e0a', { p: [s * 0.78, -0.05, -0.35], r: [-1.3, 0, -s * 0.8] });
    }
    const seg = new Sculpt().add(ico(0.8, 1), '#e83a08', { s: [0.8, 0.8, 0.8], top: '#ff7a1a' }).add(cone(0.24, 0.85, 4), '#ffe27a', { p: [0, 0.85, -0.12], r: [-0.45, 0, 0] });
    dragonParts = { head: head.build(), seg: seg.build() };
  }
  const n = 34, group = new THREE.Group();
  group.visible = false;
  const mat = surface({ tinted: true, dim: 0, lit: 0.8, glow: [0.16, 0.03, 0], rim: [0.75, 0.4, 0.05] });
  const head = new THREE.Mesh(dragonParts.head, mat);
  const body = new THREE.InstancedMesh(dragonParts.seg, mat, n);
  head.frustumCulled = body.frustumCulled = false;
  head.scale.setScalar(2.1);
  group.add(head, body); fx.scene.add(group);
  const a = V(), b = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), s = V();
  return {
    group,
    move(path, k, dt) {
      a.copy(path(0)); b.copy(path(0.045));
      const d = a.clone().sub(b);
      if (d.lengthSq() > 1e-6) { m.lookAt(a, b, up); head.quaternion.setFromRotationMatrix(m); }
      head.position.copy(a);
      for (let i = 0; i < n; i++) {
        const f = (i + 1) / n;
        a.copy(path(f)); b.copy(path(Math.max(0, f - 0.03)));
        if (a.distanceToSquared(b) < 1e-6) { m.compose(a, q, s.setScalar(0.0001)); body.setMatrixAt(i, m); continue; }
        m.lookAt(b, a, up); q.setFromRotationMatrix(m);
        const w = 1.75 * (1 - f * 0.72) * (1 + 0.12 * Math.sin(i * 1.2 - k * 30));
        body.setMatrixAt(i, m.compose(a, q, s.setScalar(w)));
      }
      body.instanceMatrix.needsUpdate = true;
      void dt;
    },
    dispose() { fx.scene.remove(group); mat.dispose(); body.dispose(); },
  };
}
