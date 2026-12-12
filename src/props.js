import * as THREE from 'three';
import { surface } from './materials.js';
import { Sculpt, ball, blade, box, cone, cyl, ico, octa, random, roughen, torus, tube } from './shapes.js';
import { TAU, board, chicken, cow, duck, eye, toilet, toiletLid, woodSign, write } from './toys.js';

const PI = Math.PI, FLAT = [PI / 2, 0, 0], ACROSS = [0, 0, PI / 2];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rainbow = ['#ff4b4b', '#ff9a2a', '#ffe03a', '#4fdc5a', '#3ab4ff', '#6a6aff', '#c45aff'];
const S = () => new Sculpt();

/**
 * The funny things that stand between the trees. They look along +Z.
 *   r      how much room they need (0: you can walk through)   h   height of the speech bubble
 *   build  returns { s, g, parts: [{ s, g, p, r, k, move(object, time, me) }], extra: [[object, x, y, z, yaw]] }
 *   say    what they say when you come close or hit them
 *   hit    extra reaction to an axe, touch: reaction to being stepped on
 * "me" holds where the player is as seen from the thing: me.x, me.z, me.d and me.yaw.
 */
export const PROPS = {
  // ------------------------------------------------------------ Planet Earth
  trampoline: {
    name: 'trampoline', r: 0, step: 3.6, h: 5, say: ['BOING!', 'Again! Again!', 'Higher!'],
    build() {
      const s = S(), m = S();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.add(cyl(0.14, 0.16, 0.9, 6), '#5a6478', { p: [Math.cos(a) * 3.4, 0.35, Math.sin(a) * 3.4] }); }
      for (let i = 0; i < 12; i++) s.add(torus(3.5, 0.36, 8, 3, TAU / 12), i % 2 ? '#ffffff' : '#ff4a5a', { p: [0, 0.75, 0], r: [PI / 2, 0, (i / 12) * TAU] });
      m.add(cyl(3.3, 3.3, 0.1, 28), '#2a3350', { top: '#3f4d78' }); for (let i = 0; i < 3; i++) m.add(torus(0.9 + i * 0.9, 0.06, 4, 24), '#ffd21f', { p: [0, 0.07, 0], r: FLAT });
      return { s, parts: [{ s: m, p: [0, 0.72, 0], id: 'net' }] };
    },
    touch: 'bounce',
  },
  gnomes: {
    name: 'garden gnomes', r: 2.4, h: 5.2, say: ['We saw that.', 'Do not blink.', 'Tiny but angry.', 'Nice trees. OUR trees.'],
    build() {
      const parts = [], s = S(), g = S();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.add(roughen(ico(0.42, 0), 0.2, i), '#8f98a6', { p: [Math.cos(a) * 1.0, 0.2, Math.sin(a) * 1.0] }); }
      for (let i = 0; i < 3; i++) s.add(cyl(0.16, 0.16, 1.5, 6), '#6b4423', { p: [0, 0.3, 0], r: [1.2, (i / 3) * PI, 0] }); g.add(cone(0.5, 1.4, 6), '#ff8a1a', { p: [0, 0.9, 0], top: '#ffe96a' }).add(cone(0.3, 0.9, 5), '#ffe03a', { p: [0.25, 0.7, 0.2] });
      ['#e8301e', '#2f7fe0', '#2fae4a', '#ffb81f', '#9a4ae0'].forEach((c, i) => {
        const n = S(), a = (i / 5) * TAU + 0.3;
        n.add(cone(0.8, 1.5, 10), c === '#2f7fe0' ? '#e8d04a' : '#2f5fb0', { p: [0, 0.72, 0] }).add(ball(0.52, 12, 8), '#ffd2b0', { p: [0, 1.65, 0] }).add(cone(0.6, 1.5, 10), c, { p: [0, 2.65, -0.05], r: [-0.12, 0, 0] });
        n.add(cone(0.5, 1.15, 8), '#ffffff', { p: [0, 1.15, 0.3], r: [PI - 0.2, 0, 0], s: [1, 1, 0.6] }).add(ball(0.17, 8, 6), '#ff9a7a', { p: [0, 1.62, 0.55] }).add(box(0.9, 0.24, 0.9), '#3a2010', { p: [0, 0.12, 0.1] });
        for (const x of [-1, 1]) { eye(n, x * 0.2, 1.86, 0.42, 0.14); n.add(box(0.3, 0.09, 0.1), '#ffffff', { p: [x * 0.21, 2.06, 0.5], r: [0, 0, -x * 0.35] }); }
        // All of them always look at the player.
        parts.push({ s: n, p: [Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5], k: 1.05, move: (o, t, me) => { if (me.d < 26) { const w = Math.atan2(me.x - o.position.x, me.z - o.position.z); let d = w - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * 0.06; } o.position.y = me.d < 9 ? Math.abs(Math.sin(t * 9 + i)) * 0.16 : 0; } });
      });
      return { s, g, parts };
    },
  },
  cowpole: {
    name: 'cow on a pole', r: 1.5, h: 12.2, say: ['Moo?', 'How did I get up here?', 'Nice view though.', 'Please call my mum.'],
    build() {
      const s = S();
      s.add(roughen(cyl(0.75, 1.25, 6.6, 9), 0.14, 3), '#8a5a30', { p: [0, 3.3, 0], top: '#b07a44' }).add(cyl(1.5, 1.5, 0.5, 10), '#a97038', { p: [0, 6.75, 0], top: '#e0b070' }).add(torus(0.9, 0.12, 5, 14), '#d9a066', { p: [0, 7.02, 0], r: FLAT });
      for (let i = 0; i < 5; i++) { const a = i * 2.2; s.add(cyl(0.14, 0.2, 1.3, 6), '#7a4a24', { p: [Math.cos(a) * 1.2, 1.2 + i * 1.1, Math.sin(a) * 1.2], r: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2] }); }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; s.add(cone(0.22, 1.1, 3), '#5fc43a', { p: [Math.cos(a) * 1.6, 0.4, Math.sin(a) * 1.6], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] }); }
      return { s, parts: [{ s: cow(), p: [0, 7.0, -0.2], k: 1.1, move: (o, t) => { o.rotation.z = Math.sin(t * 1.3) * 0.07; o.rotation.y = Math.sin(t * 0.45) * 0.6; } }] };
    },
    sound: 'moo',
  },
  duckpond: {
    name: 'very big duck', r: 4.6, h: 9.2, say: ['QUACK.', 'I am the captain now.', 'Bath time is all the time.', 'Squeak!'],
    build() {
      const s = S(), r = random(9);
      s.add(cyl(4.6, 4.6, 0.2, 24), '#4fc3f5', { p: [0, 0.14, 0], top: '#9fe8ff' });
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; s.add(roughen(ico(0.7 + r() * 0.35, 0), 0.25, i), i % 3 ? '#9aa4b2' : '#b4bdc9', { p: [Math.cos(a) * 4.7, 0.2, Math.sin(a) * 4.7] }); }
      for (const a of [0.7, 2.6, 4.4]) s.add(cyl(0.9, 0.9, 0.1, 10), '#3fae4a', { p: [Math.cos(a) * 3.4, 0.28, Math.sin(a) * 3.4] }).add(cone(0.3, 0.4, 6), '#ff8ac0', { p: [Math.cos(a) * 3.4, 0.5, Math.sin(a) * 3.4], r: [PI, 0, 0] });
      const baby = duck({ body: '#ffe04a' }), parts = [{ s: duck({ hat: 'captain' }), p: [0, 0, 0], k: 1.35, move: (o, t) => { o.position.y = Math.sin(t * 1.4) * 0.22 - 0.2; o.rotation.z = Math.sin(t * 1.0) * 0.06; o.rotation.y = Math.sin(t * 0.3) * 0.5; } }];
      for (let i = 0; i < 2; i++) parts.push({ s: baby, p: [0, 0, 0], k: 0.28, move: (o, t) => { const a = t * 0.5 + i * 0.55; o.position.set(Math.cos(a) * 3.7, 0.1 + Math.sin(t * 3 + i) * 0.07, Math.sin(a) * 3.7); o.rotation.y = -a; } });
      return { s, parts };
    },
    sound: 'squeak',
  },
  ufo: {
    name: 'cow taxi', r: 0, h: 8.4, say: ['Put me down!', 'Moooo-ve over!', 'We come in peace. Mostly.', 'I only wanted grass!'],
    build() {
      const u = S(), g = S(), s = S(), beam = S();
      u.add(ball(1, 24, 12), '#aab6c8', { s: [5.2, 1.15, 5.2], top: '#eef4ff' }).add(cyl(3.2, 4.4, 0.7, 24), '#7c8aa2', { p: [0, -0.75, 0] }).add(torus(4.9, 0.25, 6, 28), '#5a6880', { r: FLAT });
      g.add(ball(2.1, 18, 10), '#8ff5ff', { p: [0, 0.85, 0], s: [1, 0.95, 1], top: '#e6ffff' }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.add(ball(0.34, 8, 6), rainbow[i % 7], { p: [Math.cos(a) * 4.2, -0.5, Math.sin(a) * 4.2] }); }
      u.add(ball(0.72, 12, 9), '#7be04a', { p: [0, 2.9, 0], s: [1, 1.15, 0.9] }); eye(u, 0.32, 3.1, 0.5, 0.26, [0, -0.5], '#15151c'); eye(u, -0.32, 3.1, 0.5, 0.26, [0, -0.5], '#15151c');
      beam.add(cyl(1.9, 4.0, 10.6, 20, 1), '#b8ffd0', { p: [0, 5.3, 0], top: '#ffffff' });
      s.add(cyl(4.0, 4.0, 0.06, 24), '#c8ffd8', { p: [0, 0.04, 0] });
      return { s, parts: [{ s: u, g, p: [0, 12, 0], move: (o, t) => { o.position.y = 12 + Math.sin(t * 1.1) * 0.4; o.rotation.y = t * 0.8; o.rotation.z = Math.sin(t * 0.9) * 0.06; } }, { s: cow(), p: [0, 4, 0], k: 0.9, move: (o, t) => { o.position.y = 3.6 + Math.sin(t * 0.7) * 1.8; o.rotation.set(Math.sin(t * 0.9) * 0.5, t * 0.9, Math.sin(t * 0.7) * 0.5); } }, { s: beam, beam: true, p: [0, 0, 0] }] };
    },
    sound: 'moo', solid: false, reach: 4,
  },
  outhouse: {
    name: 'occupied toilet', r: 2.7, h: 9.6, say: ['OCCUPIED!', 'No paper left. Help.', 'One more minute!', 'Go behind a tree.'],
    build() {
      const s = S(), w = S();
      for (let i = 0; i < 6; i++) for (const z of [-1, 1]) s.add(box(0.72, 6.2, 0.2), i % 2 ? '#a8733c' : '#96632f', { p: [(i - 2.5) * 0.76, 3.1, z * 2.1] });
      for (let i = 0; i < 5; i++) for (const x of [-1, 1]) s.add(box(0.2, 6.2, 0.8), i % 2 ? '#96632f' : '#a8733c', { p: [x * 2.25, 3.1, (i - 2) * 0.84] });
      for (const x of [-1, 1]) s.add(box(3.1, 0.35, 5.4), '#c8402a', { p: [x * 1.25, 7.0, 0], r: [0, 0, -x * 0.5], top: '#e86a4a' }); s.add(box(0.4, 0.4, 5.5), '#8a2a1a', { p: [0, 7.7, 0] });
      w.add(box(2.7, 5.2, 0.2), '#6b4423', { p: [1.35, 2.7, 0] }).add(box(2.3, 0.2, 0.1), '#4a2c14', { p: [1.35, 1.4, 0.14] }).add(ball(0.16, 8, 6), '#ffc93a', { p: [2.4, 2.7, 0.2] });
      const moon = new THREE.Shape(); moon.absarc(0, 0, 0.6, 0.6, 5.7, false); moon.quadraticCurveTo(-0.15, 0, 0.5, 0.34); w.add(new THREE.ShapeGeometry(moon), '#ffe9a8', { p: [1.3, 4.1, 0.12] });
      return { s, parts: [{ s: w, p: [-1.35, 0, 2.24], move: (o, t, me) => { const k = Math.sin(t * 0.8) > 0.75 || me.hit > 0; o.rotation.y = k ? -Math.abs(Math.sin(t * 17)) * 0.14 : 0; } }] };
    },
    sound: 'knock',
  },
  rock: {
    name: 'rock with feelings', r: 2.6, h: 6.6, say: ['I am a rock.', 'Still a rock.', 'Please do not sit on me.', 'You hit like a leaf.', 'I was a mountain once.'],
    build() {
      const s = S(), parts = [];
      s.add(roughen(ico(2.8, 2), 0.5, 4), '#8c95a3', { p: [0, 1.9, 0], s: [1.05, 0.85, 0.95], top: '#b9c2ce' }).add(roughen(ico(1.0, 1), 0.3, 6), '#7d8694', { p: [2.6, 0.5, 0.7] }).add(roughen(ico(0.8, 1), 0.3, 7), '#9aa3b0', { p: [-2.5, 0.4, 1.1] });
      s.add(ball(0.9, 10, 5), '#5fb33a', { p: [0.6, 4.1, -0.5], s: [1.6, 0.4, 1.3] }).add(tube([[-0.8, 1.2, 2.5], [0, 0.95, 2.65], [0.8, 1.25, 2.5]], 0.11, 8, 5), '#3a3f4a');
      for (const x of [-1, 1]) {
        s.add(ball(0.8, 14, 10), '#ffffff', { p: [x * 0.95, 2.6, 2.05] });
        // Loose pupils roll towards whoever is near.
        parts.push({ s: S().add(ball(0.4, 10, 7), '#15151c', { s: [1, 1, 0.5] }), p: [x * 0.95, 2.6, 2.75], move: (o, t, me) => { const a = Math.atan2(me.x - x * 0.95, Math.max(me.z - 2, 0.5)), k = me.d < 40 ? 1 : 0, q = Math.sin(a) * 0.38 * k + (me.hit > 0 ? Math.sin(t * 26 + x) * 0.3 : 0); o.position.x += (x * 0.95 + q - o.position.x) * 0.15; o.position.y += (2.6 + (me.hit > 0 ? Math.cos(t * 22 + x * 2) * 0.3 : me.y > 2 ? 0.35 : -0.14) - o.position.y) * 0.15; o.position.z = 2.05 + Math.sqrt(Math.max(0.1, 0.52 - (o.position.x - x * 0.95) ** 2 - (o.position.y - 2.6) ** 2)); } });
      }
      return { s, parts };
    },
    sound: 'stone',
  },
  football: {
    name: 'football', r: 0, h: 4, ball: 1.15, goal: true, say: ['GOOOAL!'],
    build() {
      const b = S(), s = S();
      b.add(ico(1.15, 3), '#ffffff'); const p = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set();
      for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = v.toArray().map((q) => q.toFixed(1)).join(); if (seen.has(k)) continue; seen.add(k); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize())); b.add(cyl(0.44, 0.44, 0.06, 5), '#23232c', { p: v.multiplyScalar(1.1).toArray(), r: [e.x, e.y, e.z] }); }
      for (const x of [-4, 4]) s.add(cyl(0.2, 0.2, 5, 8), '#ffffff', { p: [x, 2.5, 0] }).add(cyl(0.12, 0.12, 5.6, 6), '#e2e8f0', { p: [x, 2.4, -1.4], r: [0.55, 0, 0] }); s.add(cyl(0.2, 0.2, 8.4, 8), '#ffffff', { p: [0, 5, 0], r: ACROSS });
      for (let i = 0; i <= 10; i++) s.add(box(0.05, 5.7, 0.05), '#f4f7fc', { p: [(i - 5) * 0.8, 2.4, -1.4], r: [0.55, 0, 0] }); for (let i = 0; i < 6; i++) s.add(box(8, 0.05, 0.05), '#f4f7fc', { p: [0, 0.4 + i * 0.85, -2.65 + i * 0.5] });
      return { ballS: b, s };
    },
  },
  // ------------------------------------------------------------ snow
  snowman: {
    name: 'cool snowman', r: 2.2, h: 9.8, say: ['Stay cool.', 'Got a carrot?', 'Summer? Never heard of it.', 'My nose is a snack.'],
    build() {
      const s = S(), a = S();
      s.add(ball(2.3, 18, 12), '#ffffff', { p: [0, 1.9, 0], s: [1, 0.88, 1] }).add(ball(1.65, 18, 12), '#fafdff', { p: [0, 4.6, 0], s: [1, 0.92, 1] });
      for (const y of [4.0, 4.7, 5.4]) s.add(ball(0.2, 8, 6), ['#ff4a5a', '#ffc531', '#3ab4ff'][Math.round((y - 4) / 0.7)], { p: [0, y, 1.62 - Math.abs(y - 4.6) * 0.16] });
      s.add(torus(1.25, 0.32, 8, 20), '#ff4a5a', { p: [0, 5.9, 0], r: FLAT }).add(box(0.6, 1.9, 0.3), '#ff4a5a', { p: [0.9, 5.0, 1.3], r: [0.2, 0, 0.12] });
      a.add(ball(1.3, 16, 11), '#ffffff', { p: [0, 1.1, 0] }).add(cone(0.24, 1.5, 8), '#ff8a1a', { p: [0, 1.0, 1.9], r: FLAT }).add(box(2.2, 0.16, 0.2), '#15151c', { p: [0, 1.6, 1.12] });
      for (const x of [-1, 1]) a.add(box(0.95, 0.62, 0.2), '#15151c', { p: [x * 0.55, 1.4, 1.2] }).add(box(0.3, 0.1, 0.05), '#ffffff', { p: [x * 0.55 - 0.2, 1.55, 1.32], r: [0, 0, 0.5] }); a.add(tube([[-0.5, 0.5, 1.15], [0, 0.28, 1.28], [0.55, 0.6, 1.1]], 0.08, 8, 5), '#15151c');
      a.add(cyl(1.5, 1.5, 0.16, 18), '#23232c', { p: [0, 2.15, 0] }).add(cyl(1.0, 1.05, 1.5, 16), '#23232c', { p: [0, 2.9, 0] }).add(cyl(1.07, 1.07, 0.35, 16), '#ffc531', { p: [0, 2.4, 0] });
      const arm = (x) => S().add(tube([[0, 0, 0], [x * 1.3, 0.8, 0.2], [x * 2.2, 2.0, 0.4]], 0.13, 8, 5), '#6b4423').add(tube([[x * 1.8, 1.4, 0.3], [x * 2.5, 1.6, 0.6]], 0.09, 4, 5), '#6b4423').add(tube([[x * 2.0, 1.8, 0.3], [x * 1.8, 2.6, 0.5]], 0.09, 4, 5), '#6b4423');
      return { s, parts: [{ s: a, p: [0, 5.9, 0], move: (o, t) => { o.rotation.z = Math.sin(t * 2) * 0.09; o.rotation.x = Math.abs(Math.sin(t * 2)) * 0.06; } }, { s: arm(1), p: [1.4, 4.8, 0], move: (o, t) => { o.rotation.z = Math.sin(t * 4) * 0.3; } }, { s: arm(-1), p: [-1.4, 4.8, 0], move: (o, t) => { o.rotation.z = -0.5 + Math.sin(t * 2) * 0.15; } }] };
    },
    sound: 'snow',
  },
  penguins: {
    name: 'penguin party', r: 2.2, h: 5.6, say: ['Noot!', 'Slide with us!', 'Who ordered fish?', 'We can not fly. Yet.'],
    build() {
      const parts = [], s = S();
      s.add(cyl(3.6, 3.8, 0.3, 22), '#bfeaff', { p: [0, 0.1, 0], top: '#f2fcff' });
      for (let i = 0; i < 5; i++) {
        const p = S(), a = (i / 5) * TAU;
        p.add(ball(0.9, 14, 10), '#23283a', { p: [0, 1.15, 0], s: [0.92, 1.2, 0.85] }).add(ball(0.78, 12, 9), '#ffffff', { p: [0, 1.0, 0.24], s: [0.86, 1.12, 0.8] }).add(ball(0.66, 14, 10), '#23283a', { p: [0, 2.4, 0] }).add(ball(0.5, 10, 8), '#ffffff', { p: [0, 2.3, 0.26], s: [1.05, 0.85, 0.8] }).add(cone(0.2, 0.6, 6), '#ff9a1a', { p: [0, 2.3, 0.85], r: FLAT });
        for (const x of [-1, 1]) p.add(ball(0.11, 6, 5), '#15151c', { p: [x * 0.24, 2.5, 0.62] }).add(ball(0.5, 8, 6), '#23283a', { p: [x * 0.92, 1.35, 0], s: [0.25, 1.15, 0.6], r: [0, 0, x * 0.5] }).add(ball(0.34, 8, 5), '#ff9a1a', { p: [x * 0.36, 0.12, 0.3], s: [1, 0.4, 1.3] });
        if (i === 0) p.add(cone(0.5, 1.2, 8), '#ff4a5a', { p: [0, 3.3, 0], r: [-0.2, 0, 0.2] }).add(ball(0.2, 6, 5), '#ffffff', { p: [-0.12, 3.95, -0.1] }); if (i === 2) p.add(torus(0.58, 0.16, 6, 14), '#3ab4ff', { p: [0, 1.85, 0], r: FLAT }); if (i === 3) p.add(cyl(0.7, 0.7, 0.1, 12), '#ffcf3a', { p: [0, 2.95, 0] }).add(ball(0.42, 8, 5), '#ffcf3a', { p: [0, 3.0, 0] });
        parts.push({ s: p, p: [Math.cos(a) * 2.2, 0.22, Math.sin(a) * 2.2], k: 1.0, move: (o, t, me) => { const q = a + t * 0.35, b = Math.abs(Math.sin(t * 5 + i * 0.6)); o.position.set(Math.cos(q) * 2.3, 0.24 + b * (me.d < 12 ? 0.8 : 0.22), Math.sin(q) * 2.3); o.rotation.y = -q + PI / 2 + Math.sin(t * 2.5 + i) * 0.5; o.rotation.z = Math.sin(t * 5 + i * 0.6) * 0.22; } });
      }
      return { s, parts };
    },
    sound: 'honk',
  },
  icecream: {
    name: 'dropped ice cream', r: 3, h: 8.8, say: ['Five second rule!', 'Somebody is very sad now.', 'Still good.', 'Brain freeze!'],
    build() {
      const s = S(), r = random(4);
      s.add(ball(3, 18, 10), '#ff9ac8', { p: [0, 0.9, 0], s: [1.1, 0.85, 1.1], top: '#ffd0e6' }).add(ball(2.3, 18, 10), '#fff3d6', { p: [0.3, 3.2, 0], s: [1, 0.85, 1] }).add(cyl(4.4, 4.8, 0.2, 20), '#ffb6d8', { p: [0.3, 0.1, 0.3], s: [1, 1, 0.9] });
      const c = S().add(cone(2.0, 5.2, 14), '#e0a052', { p: [0, 2.6, 0], top: '#f0bd74' }); for (let i = 0; i < 4; i++) c.add(torus(1.75 - i * 0.42, 0.08, 4, 14), '#b87430', { p: [0, 0.6 + i * 1.1, 0], r: FLAT });
      s.join(c, { p: [0.5, 4.2, 0], r: [0, 0, -0.16] });
      for (let i = 0; i < 26; i++) { const a = r() * TAU, e = r() * 1.2; s.add(box(0.12, 0.5, 0.12), rainbow[i % 7], { p: [Math.cos(a) * Math.sin(e) * 3.25, 0.95 + Math.cos(e) * 2.5, Math.sin(a) * Math.sin(e) * 3.25], r: [r() * 3, r() * 3, 0] }); }
      for (const x of [-1, 1]) eye(s, x * 0.75, 3.3, 2.15, 0.46, [0, 0.4]); s.add(tube([[-0.5, 2.3, 2.2], [0, 2.55, 2.35], [0.6, 2.3, 2.2]], 0.1, 8, 5), '#7a3a2a');
      return { s };
    },
    sound: 'squish',
  },
  igloo: {
    name: 'igloo with TV', r: 4, h: 8, say: ['Shh, my show is on.', 'Wipe your boots!', 'Best reception on the ice.'],
    build() {
      const s = S(), g = S();
      for (let y = 0; y < 5; y++) { const a = (y / 5) * 1.45, q = Math.cos(a) * 4.1, n = Math.max(5, 14 - y * 2); for (let i = 0; i < n; i++) { const b = (i / n) * TAU + (y % 2) * 0.22; if (y < 2 && Math.abs(Math.atan2(Math.sin(b), Math.cos(b)) - PI / 2) < 0.42) continue; s.add(box((q * TAU) / n - 0.1, 1.0, 0.8), y % 2 ? '#f4fbff' : '#dff1fb', { p: [Math.cos(b) * q, 0.45 + Math.sin(a) * 4.1, Math.sin(b) * q], r: [0, -b + PI / 2, 0] }); } }
      s.add(ball(3.75, 16, 9), '#c4e2f2', { s: [1, 1, 1] }).add(torus(1.5, 0.5, 7, 12, PI), '#ffffff', { p: [0, 0.2, 4.3] }).add(new THREE.CircleGeometry(1.5, 16, 0, PI), '#1f3a52', { p: [0, 0.2, 4.2] });
      g.add(box(0.9, 0.7, 0.1), '#8ff0ff', { p: [0.3, 0.9, 4.25] });
      for (const x of [-1, 1]) s.add(cyl(0.06, 0.06, 2.2, 5), '#5a6478', { p: [x * 0.6, 5.2, 0], r: [0, 0, -x * 0.5] }).add(ball(0.2, 6, 5), '#ff4a5a', { p: [x * 1.15, 6.15, 0] }); s.add(box(2.0, 0.08, 0.08), '#5a6478', { p: [0, 5.4, 0] });
      return { s, g };
    },
    sound: 'snow',
  },
  iceduck: {
    name: 'frozen duck', r: 2.8, h: 8, say: ['...', 'Brrr-ack.', 'Tell my mum I said quack.', 'Since 1996.'],
    build() {
      const s = S(), b = S(), r = random(3);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.add(cone(0.6 + r() * 0.4, 1.4 + r(), 5), '#c8efff', { p: [Math.cos(a) * 3.1, 0.5, Math.sin(a) * 3.1], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], top: '#ffffff' }); }
      s.join(duck(), { p: [0, 0.5, -0.3], s: 0.95, r: [0, 0, 0.1] }); b.add(box(5, 6, 5.6), '#bfeeff', { p: [0, 3.0, 0], top: '#f2fdff' });
      return { s, parts: [{ s: b, ice: true, p: [0, 0, 0] }] };
    },
    sound: 'stone',
  },
  // ------------------------------------------------------------ beach
  beachball: {
    name: 'beach ball', r: 0, h: 4, ball: 1.9, say: ['Catch!'],
    build() {
      const b = S(); for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(1.9, 4, 12, (i / 6) * TAU, TAU / 6), ['#ff4a5a', '#ffffff', '#ffd21f', '#ffffff', '#3ab4ff', '#ffffff'][i]); for (const y of [-1, 1]) b.add(cyl(0.4, 0.4, 0.1, 10), '#ffffff', { p: [0, y * 1.86, 0] });
      return { ballS: b };
    },
  },
  crab: {
    name: 'DJ Crab', r: 3, h: 7.4, say: ['*untz untz untz*', 'Drop the claw!', 'No requests.', 'Crab rave? Crab rave.'],
    build() {
      const s = S(), c = S(), parts = [], g = S();
      s.add(box(5.6, 2.2, 1.8), '#23283a', { p: [0, 1.1, 1.4], top: '#3a4468' }); for (const x of [-1, 1]) s.add(cyl(0.95, 0.95, 0.16, 18), '#15151c', { p: [x * 1.5, 2.28, 1.4] }).add(cyl(0.35, 0.35, 0.2, 10), '#ffc531', { p: [x * 1.5, 2.3, 1.4] }).add(box(1.9, 3.6, 1.8), '#1b1f2e', { p: [x * 4.1, 1.8, 0.6] }).add(cyl(0.72, 0.72, 0.12, 16), '#5a6688', { p: [x * 4.1, 1.2, 1.52], r: FLAT }).add(cyl(0.42, 0.42, 0.12, 14), '#5a6688', { p: [x * 4.1, 2.8, 1.52], r: FLAT });
      for (let i = 0; i < 5; i++) g.add(box(0.5, 0.5 + (i % 3) * 0.3, 0.05), rainbow[i], { p: [(i - 2) * 0.75, 0.9, 2.33] });
      c.add(ball(1.6, 16, 9), '#ff5a2a', { p: [0, 0, 0], s: [1.35, 0.8, 1], top: '#ff8a4a' }); for (const x of [-1, 1]) { c.add(cyl(0.12, 0.12, 1.1, 6), '#ff5a2a', { p: [x * 0.6, 1.4, 0.5] }); eye(c, x * 0.6, 2.1, 0.5, 0.42); for (let i = 0; i < 3; i++) c.add(tube([[x * 1.6, -0.2, (i - 1) * 0.6], [x * 2.6, 0.3, (i - 1) * 0.8], [x * 3.0, -0.9, (i - 1) * 0.9]], 0.13, 6, 5), '#e0441a'); }
      c.add(torus(1.15, 0.14, 6, 16, PI), '#23232c', { p: [0, 1.7, 0.4] }).add(cyl(0.42, 0.42, 0.4, 10), '#ff3ad6', { p: [1.15, 1.7, 0.4], r: ACROSS }).add(cyl(0.42, 0.42, 0.4, 10), '#ff3ad6', { p: [-1.15, 1.7, 0.4], r: ACROSS });
      parts.push({ s: c, p: [0, 3.2, -0.4], move: (o, t) => { o.position.y = 3.1 + Math.abs(Math.sin(t * 5)) * 0.4; o.rotation.z = Math.sin(t * 5) * 0.16; } });
      for (const x of [-1, 1]) { const q = S().add(tube([[0, 0, 0], [x * 0.9, 0.9, 0.2], [x * 0.7, 1.9, 0.3]], 0.24, 8, 6), '#ff5a2a').add(ball(0.85, 12, 8), '#ff5a2a', { p: [x * 0.7, 2.7, 0.3], s: [0.8, 1.1, 0.5], top: '#ff9a5a' }).add(cone(0.3, 0.9, 6), '#ff5a2a', { p: [x * 1.25, 3.5, 0.3], r: [0, 0, -x * 0.3] }); parts.push({ s: q, p: [x * 1.9, 3.3, -0.2], move: (o, t) => { o.rotation.z = Math.sin(t * 5 + (x > 0 ? 0 : PI)) * 0.4; } }); }
      return { s, g, parts };
    },
    sound: 'beat',
  },
  flamingo: {
    name: 'flamingo on one leg', r: 1.6, h: 11, say: ['I forgot I have two legs.', 'Yoga is easy.', 'Do not push me.', 'Wobble wobble.'],
    build() {
      const s = S(), f = S(), pink = '#ff7ab0';
      s.add(cyl(2.4, 2.5, 0.16, 18), '#5fd0f0', { p: [0, 0.08, 0], top: '#b0f0ff' });
      f.add(cyl(0.13, 0.13, 4.4, 6), '#ff9a4a', { p: [0, 2.2, 0] }).add(ball(0.24, 8, 6), '#ff8a3a', { p: [0, 2.3, 0] }).add(box(0.9, 0.12, 1.0), '#ff8a3a', { p: [0, 0.1, 0.2] }).add(tube([[0.3, 4.2, 0], [0.6, 2.9, 0.9], [0.3, 3.2, -0.7]], 0.12, 8, 5), '#ff9a4a');
      f.add(ball(1.55, 16, 10), pink, { p: [0, 5.2, -0.2], s: [0.85, 0.85, 1.35], top: '#ffb0d4' }).add(cone(0.7, 1.8, 7), '#ff5a9a', { p: [0, 5.6, -2.4], r: [-1.2, 0, 0] }).add(tube([[0, 5.6, 1.3], [0, 7.2, 2.7], [0, 8.8, 1.7], [0, 9.7, 2.0]], 0.34, 16, 7), pink).add(ball(0.66, 12, 9), pink, { p: [0, 9.8, 2.2], s: [0.9, 0.9, 1.1] }).add(tube([[0, 9.8, 2.7], [0, 9.6, 3.6], [0, 9.0, 3.75]], 0.26, 8, 6), '#fff0f4').add(cone(0.24, 0.6, 6), '#15151c', { p: [0, 8.8, 3.75], r: [PI, 0, 0] });
      for (const x of [-1, 1]) { eye(f, x * 0.5, 10.0, 2.4, 0.2, [x, 0]); f.add(ball(1, 10, 7), '#ff5a9a', { p: [x * 1.15, 5.4, -0.5], s: [0.28, 0.7, 1.35] }); }
      return { s, parts: [{ s: f, p: [0, 0, 0], move: (o, t, me) => { const k = me.hit > 0 ? 0.28 : 0.07; o.rotation.z = Math.sin(t * 1.7) * k; o.rotation.x = Math.cos(t * 1.3) * k * 0.6; } }] };
    },
    sound: 'honk',
  },
  shark: {
    name: 'grass shark', r: 0, h: 5, solid: false, reach: 3, say: ['Dun dun... dun dun...', 'Just kidding. I eat salad.', 'Grass is nice too.', 'I took a wrong turn.'],
    build() {
      const s = S();
      s.add(blade([[-1.5, -0.4], [-0.6, 1.8, 1.4, 3.6], [0.9, 1.6, 1.5, -0.4]], 0.4, 0.14), '#5d7590', { r: [0, PI / 2, 0], p: [0, 0, 0], top: '#8aa4c0' }).add(blade([[-0.5, -0.3], [-0.2, 0.8, 0.8, 1.7], [0.4, 0.6, 0.7, -0.3]], 0.25, 0.1), '#5d7590', { r: [0, PI / 2, 0], p: [0, 0, -5.2], top: '#8aa4c0' });
      for (let i = 0; i < 10; i++) s.add(roughen(ico(0.5, 0), 0.25, i), i % 2 ? '#7a5230' : '#5fb33a', { p: [(i % 2 ? 1 : -1) * (0.7 + (i % 3) * 0.2), 0.1, 1.6 - i * 0.7], s: [1, 0.6, 1] });
      const b = S().add(ball(2, 18, 11), '#6c86a3', { s: [0.9, 0.8, 2.2], top: '#8fa9c4' }).add(ball(1.85, 16, 9), '#f2f6fa', { p: [0, -0.35, 0.3], s: [0.85, 0.7, 2.0] }).add(box(2.0, 0.5, 1.2), '#a8243a', { p: [0, -0.55, 3.4] });
      for (const x of [-1, 1]) { eye(b, x * 1.15, 0.6, 3.0, 0.4, [x * 0.6, 0]); for (let i = 0; i < 4; i++) b.add(cone(0.2, 0.55, 4), '#ffffff', { p: [x * (0.2 + i * 0.22), -0.4, 4.0 - i * 0.16], r: [PI, 0, 0] }); b.add(blade([[0, 0], [1.8, -0.4], [1.0, -1.2], [0, -0.9]], 0.2, 0.08), '#5d7590', { p: [x * 1.5, -0.2, 0.6], s: [x, 1, 1], r: [0.3, 0, 0] }); }
      b.add(blade([[-0.3, -1.6], [-0.9, 0], [-0.5, 1.9], [0.6, 2.4], [0.2, 0], [0.5, -1.8]], 0.2, 0.08), '#5d7590', { r: [0, PI / 2, 0], p: [0, 0.3, -4.4] });
      return { s: null, parts: [{ s, p: [0, 0, 0], id: 'fin', move: (o, t, me) => { const a = t * 0.8, q = 4.6; o.visible = !(me.hit > 0); o.position.set(Math.cos(a) * q, -0.1 + Math.sin(t * 3) * 0.15, Math.sin(a) * q); o.rotation.y = -a; } }, { s: b, p: [0, -6, 0], id: 'shark', move: (o, t, me) => { const k = 1 - me.hit / 1.6; o.visible = me.hit > 0; if (!o.visible) return; o.position.set(0, -4 + Math.sin(k * PI) * 10, -4 + k * 8); o.rotation.x = -1.1 + k * 2.2; } }] };
    },
    long: 1.6, sound: 'splash',
  },
  pineapple: {
    name: 'relaxed pineapple', r: 2.4, h: 10, say: ['Pizza? Too soon.', 'I woke up like this.', 'Chill, mate.', 'Sweet inside, spiky outside.'],
    build() {
      const s = S(), f = S();
      s.add(cyl(3.4, 3.6, 0.14, 18), '#ff7ab8', { p: [0, 0.07, 0] }).add(cyl(2.4, 2.5, 0.16, 18), '#ffffff', { p: [0, 0.1, 0] });
      f.add(ball(2.2, 18, 12), '#f2b01f', { p: [0, 2.9, 0], s: [1, 1.3, 1], top: '#ffd85a' });
      for (let y = 0; y < 6; y++) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + (y % 2) * 0.31, e = -0.95 + (y / 5) * 1.9, q = Math.cos(e) * 2.25; if (Math.sin(a) > 0.55 && y > 1 && y < 5) continue; f.add(cone(0.36, 0.5, 4), '#c8801a', { p: [Math.cos(a) * q, 2.9 + Math.sin(e) * 2.9, Math.sin(a) * q], r: [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5] }); }
      for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.2 + (i / 12) * 0.9; f.add(cone(0.34, 2.8 - i * 0.12, 4), i % 2 ? '#3fae3a' : '#5fd04a', { p: [Math.cos(a) * q, 6.8, Math.sin(a) * q], r: [Math.sin(a) * q * 0.75, 0, -Math.cos(a) * q * 0.75] }); }
      f.add(box(2.6, 0.18, 0.2), '#15151c', { p: [0, 4.05, 2.15] }); for (const x of [-1, 1]) f.add(box(1.15, 0.8, 0.22), '#15151c', { p: [x * 0.72, 3.75, 2.2] }).add(box(0.4, 0.12, 0.04), '#ffffff', { p: [x * 0.72 - 0.2, 3.92, 2.33], r: [0, 0, 0.5] }); f.add(tube([[-0.8, 2.6, 2.2], [0, 2.2, 2.38], [0.9, 2.7, 2.15]], 0.11, 8, 5), '#7a3a10').add(cyl(0.45, 0.35, 1.3, 10), '#8fe8ff', { p: [2.6, 2.3, 1.0], top: '#ffffff' }).add(cyl(0.05, 0.05, 1.2, 5), '#ff4a5a', { p: [2.75, 3.3, 1.0], r: [0, 0, -0.3] });
      return { s, parts: [{ s: f, p: [0, 0, 0], move: (o, t) => { o.rotation.z = Math.sin(t * 2.1) * 0.06; o.scale.y = 1 + Math.sin(t * 4.2) * 0.015; } }] };
    },
    sound: 'squish',
  },
  // ------------------------------------------------------------ Wonder World
  shrooms: {
    name: 'bouncy mushroom', r: 0, step: 3.2, h: 7, touch: 'bounce', say: ['BOING!', 'My head!', 'That tickles.'],
    build() {
      const s = S(), c = S(), spots = random(6);
      const m = (t, x, z, h, q, col, top) => { t.add(cyl(q * 0.32, q * 0.42, h, 10), '#fff6e6', { p: [x, h / 2, z] }).add(new THREE.SphereGeometry(q, 18, 8, 0, TAU, 0, PI * 0.5), col, { p: [x, h - 0.05, z], s: [1, 0.55, 1], top }).add(cyl(q * 0.96, q * 0.6, 0.2, 16), '#ffe2ec', { p: [x, h - 0.1, z] }); for (let i = 0; i < 8; i++) { const a = spots() * TAU, e = 0.3 + spots() * 0.9; t.add(ball(q * 0.13, 8, 5), '#ffffff', { p: [x + Math.cos(a) * Math.sin(e) * q * 0.98, h + Math.cos(e) * q * 0.54, z + Math.sin(a) * Math.sin(e) * q * 0.98], s: [1, 0.5, 1] }); } };
      m(c, 0, 0, 0.8, 3.4, '#ff4a6a', '#ff9ab0'); m(s, 4.4, -2.2, 2.8, 1.3, '#7a5cff', '#c0b0ff'); m(s, -4.2, 1.6, 1.8, 1.0, '#35c7ff', '#b0ecff');
      for (const x of [-1, 1]) eye(c, x * 0.5, 0.62, 1.15, 0.28);
      return { s, parts: [{ s: c, p: [0, 0, 0], id: 'net' }] };
    },
  },
  teapot: {
    name: 'endless teapot', r: 3.2, h: 11, say: ['One lump or two?', 'It never ends. Help.', 'Tea time! Always.', 'Careful, hot!'],
    build() {
      const s = S(), p = S(), c = S();
      s.add(cyl(3.4, 2.6, 0.3, 22), '#ffffff', { p: [2.4, 0.2, 0], s: [0.8, 1, 0.8] }).add(cyl(1.9, 1.2, 1.9, 18), '#ffffff', { p: [2.4, 1.3, 0], top: '#f4f0ff' }).add(torus(0.7, 0.18, 7, 14), '#ffc93a', { p: [4.5, 1.4, 0] }).add(cyl(1.75, 1.75, 0.1, 18), '#c8741f', { p: [2.4, 2.2, 0] }).add(torus(1.88, 0.1, 5, 22), '#ffc93a', { p: [2.4, 2.25, 0], r: FLAT });
      s.add(cyl(3.2, 3.4, 0.1, 20), '#d98a3a', { p: [2.6, 0.06, 1.0] });
      p.add(ball(2.1, 20, 13), '#58b4f0', { s: [1.1, 0.95, 1.1], top: '#c0e8ff' }).add(torus(1.6, 0.16, 6, 22), '#ffc93a', { p: [0, 1.55, 0], r: FLAT }).add(ball(1.5, 16, 6), '#58b4f0', { p: [0, 1.6, 0], s: [1, 0.4, 1] }).add(ball(0.34, 8, 6), '#ffc93a', { p: [0, 2.35, 0] }).add(tube([[1.8, -0.5, 0], [3.0, 0.2, 0], [3.5, 1.6, 0], [4.3, 1.9, 0]], 0.42, 14, 8), '#58b4f0').add(torus(1.25, 0.26, 7, 14, PI), '#58b4f0', { p: [-2.1, 0.1, 0], r: [0, 0, PI / 2] });
      for (const x of [-1, 1]) eye(p, x * 0.65, 0.5, 2.15, 0.4, [0.4, -0.5]); p.add(tube([[-0.4, -0.35, 2.28], [0, -0.55, 2.3], [0.4, -0.35, 2.28]], 0.09, 8, 5), '#1f4f7a'); for (let i = 0; i < 5; i++) p.add(ball(0.3, 8, 5), '#ff8ac0', { p: [Math.cos(i * 1.3 + 2) * 2.05, -0.6, Math.sin(i * 1.3 + 2) * 2.05] });
      c.add(cyl(0.2, 0.26, 5.2, 8), '#d98a3a', { top: '#f0b060' });
      return { s, parts: [{ s: p, p: [-1.6, 7.2, 0], move: (o, t) => { o.position.y = 7.2 + Math.sin(t) * 0.2; o.rotation.z = -0.55 + Math.sin(t) * 0.03; } }, { s: c, p: [2.45, 4.6, 0], move: (o, t) => { o.scale.x = o.scale.z = 1 + Math.sin(t * 14) * 0.12; } }] };
    },
    sound: 'splash',
  },
  door: {
    name: 'door to nowhere', r: 1.9, h: 9.4, say: ['Nobody home.', 'I told you. Nowhere.', 'Push. No, pull.'],
    build() {
      const s = S(), d = S(), g = S();
      for (const x of [-1, 1]) s.add(box(0.5, 7.2, 0.8), '#ffffff', { p: [x * 2.1, 3.6, 0] }); s.add(box(5.2, 0.6, 1.0), '#ffffff', { p: [0, 7.4, 0] }).add(cone(0.9, 1.2, 4), '#ffc93a', { p: [0, 8.2, 0], r: [0, PI / 4, 0], s: [2.4, 1, 0.4] }).add(box(5.4, 0.35, 2.2), '#c8c0e0', { p: [0, 0.17, 0] }).add(box(2.6, 0.12, 1.5), '#e8395a', { p: [0, 0.2, 1.6] });
      g.add(box(3.7, 7, 0.1), '#b08aff', { p: [0, 3.7, -0.15], top: '#ff9ae0' }); for (let i = 0; i < 14; i++) g.add(octa(0.16), '#ffffff', { p: [Math.sin(i * 7.1) * 1.5, 1 + ((i * 2.7) % 6), -0.02] });
      d.add(box(3.6, 6.9, 0.25), '#2f9a8a', { p: [1.8, 3.6, 0] }); for (const y of [1.9, 5.1]) for (const x of [1.0, 2.6]) d.add(box(1.1, 2.3, 0.12), '#3fbfa8', { p: [x, y, 0.14] }); d.add(ball(0.24, 8, 6), '#ffc93a', { p: [3.2, 3.5, 0.3] });
      return { s, g, parts: [{ s: d, p: [-1.8, 0, 0.2], move: (o, t, me) => { const w = me.d < 9 || me.hit > 0 ? -1.75 : -0.22 - Math.sin(t) * 0.06; o.rotation.y += (w - o.rotation.y) * 0.09; } }] };
    },
    hit: 'door', sound: 'knock',
  },
  chess: {
    name: 'chess club', r: 3, h: 9.4, say: ['Your move.', 'Checkmate in 43.', 'I only move in an L.', 'Horses are complicated.'],
    build() {
      const s = S(), k = S();
      for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) s.add(box(1.25, 0.24, 1.25), (x + z) % 2 ? '#3a2c5a' : '#f4ecff', { p: [(x - 2.5) * 1.25, 0.12, (z - 2.5) * 1.25] });
      const pawn = (x, z, c) => s.add(cyl(0.5, 0.6, 0.35, 12), c, { p: [x, 0.4, z] }).add(cyl(0.2, 0.42, 1.1, 10), c, { p: [x, 1.1, z] }).add(ball(0.4, 12, 8), c, { p: [x, 1.9, z], top: '#ffffff' });
      pawn(-1.9, 1.9, '#fff6e0'); pawn(0.6, 3.1, '#fff6e0'); pawn(3.1, 1.9, '#fff6e0'); pawn(-3.1, -1.9, '#2a2038'); pawn(1.9, -3.1, '#2a2038');
      k.add(cyl(1.6, 1.8, 0.6, 18), '#fff6e0', { p: [0, 0.5, 0] }).add(cyl(1.1, 1.5, 0.8, 18), '#fff6e0', { p: [0, 1.2, 0] }).add(blade([[-1.3, 1.5], [-1.5, 4.2, -0.4, 6.2], [0.2, 7.0], [0.5, 6.4], [1.6, 5.6, 2.3, 4.5], [2.2, 3.8, 1.5, 3.8], [0.8, 4.2, 0.4, 3.9], [1.1, 2.8, 1.3, 1.5]], 1.1, 0.2), '#fff6e0', { r: [0, -PI / 2, 0], top: '#ffffff' });
      for (const x of [-1, 1]) eye(k, x * 0.75, 5.3, 0.7, 0.34, [x * 0.8, 0]); for (let i = 0; i < 5; i++) k.add(ball(0.42, 8, 6), '#ff8ac0', { p: [0, 2.6 + i * 0.85, -1.55 + i * 0.22], s: [1, 1, 0.8] });
      return { s, parts: [{ s: k, p: [0, 0.2, 0], move: (o, t) => { const q = (t * 0.45) % 1, j = Math.floor(t * 0.45) % 4, P = [[0.6, 0.6], [-1.9, -0.6], [-0.6, -1.9], [1.9, -0.6]], a = P[j], b = P[(j + 1) % 4], e = Math.max(0, (q - 0.72) / 0.28), m = e * e * (3 - 2 * e); o.position.set(a[0] + (b[0] - a[0]) * m, 0.2 + Math.sin(m * PI) * 2.2, a[1] + (b[1] - a[1]) * m); o.rotation.y = Math.sin(t * 0.3) * 0.6; } }] };
    },
    sound: 'knock',
  },
  snail: {
    name: 'snail with a mortgage', r: 3, h: 9.6, say: ['I am in a hurry!', 'Rent is too high.', 'Be there in 3 weeks.', 'Nice neighbourhood.'],
    build() {
      const s = S(), sh = S(), h = S(), g = S();
      s.add(ball(1.2, 16, 9), '#ffd28a', { p: [0, 0.7, 0], s: [1.25, 0.6, 3.2], top: '#ffe9c0' });
      for (let i = 0; i < 8; i++) sh.add(ball(2.75 - i * 0.3, 18, 11), ['#ff7a9a', '#ffb0c4'][i % 2], { p: [(i % 2 ? 1 : 1) * 0, 3.3 + i * 0.02, -0.6 - i * 0.0], s: [0.55 + i * 0.07, 1, 1] });
      sh.add(box(1.4, 2.0, 0.2), '#7a4a24', { p: [0, 1.9, 2.15] }).add(ball(0.12, 6, 5), '#ffc93a', { p: [0.45, 1.9, 2.3] }).add(box(0.7, 1.6, 0.7), '#c8402a', { p: [0.8, 6.2, -1.2] }).add(box(0.9, 0.25, 0.9), '#8a2a1a', { p: [0.8, 7.0, -1.2] }); for (const z of [-1.9, 0.6]) for (const x of [-1, 1]) { g.add(box(0.1, 1.0, 1.0), '#ffe27a', { p: [x * 1.6, 3.6, z] }); sh.add(box(0.14, 1.1, 0.12), '#ffffff', { p: [x * 1.63, 3.6, z] }).add(box(0.14, 0.12, 1.1), '#ffffff', { p: [x * 1.63, 3.6, z] }); }
      h.add(ball(1.15, 14, 10), '#ffd28a', { p: [0, 0.9, 0], top: '#ffe9c0' }); for (const x of [-1, 1]) { h.add(tube([[x * 0.45, 1.6, 0.1], [x * 0.7, 2.6, 0.2], [x * 0.8, 3.3, 0.5]], 0.15, 8, 5), '#ffd28a'); eye(h, x * 0.82, 3.6, 0.55, 0.45); } h.add(tube([[-0.5, 0.6, 1.02], [0, 0.35, 1.15], [0.5, 0.6, 1.02]], 0.09, 8, 5), '#8a4a2a').add(box(0.9, 0.6, 0.4), '#8a5528', { p: [1.5, 0.5, -0.2] });
      return { s, parts: [{ s: sh, g, p: [0, 0, -0.4], move: (o, t) => { o.rotation.z = Math.sin(t * 1.2) * 0.04; } }, { s: h, p: [0, 0.2, 3.3], move: (o, t) => { o.position.z = 3.3 + Math.sin(t * 1.2) * 0.3; o.rotation.y = Math.sin(t * 0.5) * 0.4; } }] };
    },
    sound: 'squish',
  },
  eyeflowers: {
    name: 'nosy flowers', r: 1.6, h: 8.2, say: ['We are watching.', 'What are you doing?', 'Stop staring at us!', 'Gossip time!'],
    build() {
      const s = S(), parts = [];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.add(cone(0.4, 2.0, 4), '#3fae4a', { p: [Math.cos(a) * 1.9, 0.6, Math.sin(a) * 1.9], r: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], top: '#8fe05a' }); }
      [[0, 0, 6.4, '#ff6fae'], [2.2, 0.8, 4.6, '#ffc531'], [-2.1, 1.0, 4.0, '#8b5bff'], [0.9, -2.0, 5.0, '#35c7ff']].forEach(([x, z, h, c], i) => {
        s.add(tube([[x * 0.5, 0, z * 0.5], [x * 1.1, h * 0.5, z], [x, h, z]], 0.2, 10, 6), '#3f9a3a');
        const f = S(); for (let q = 0; q < 8; q++) { const a = (q / 8) * TAU; f.add(ball(0.62, 10, 7), c, { p: [Math.cos(a) * 1.25, Math.sin(a) * 1.25, -0.1], s: [1.05, 1.05, 0.4], top: '#ffffff' }); } eye(f, 0, 0, 0.1, 0.95, [0, 0]); f.add(ball(0.14, 6, 5), '#ffffff', { p: [0.2, 0.26, 1.18] });
        parts.push({ s: f, p: [x, h, z], k: i ? 0.8 : 1, move: (o, t, me) => { const w = me.d < 34 ? Math.atan2(me.x - x, me.z - z) : Math.sin(t * 0.5 + i) * 0.8; let d = w - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.order = 'YXZ'; o.rotation.y += d * 0.1; o.rotation.x = me.d < 34 ? Math.min(0.7, Math.max(-0.5, (h - 2.8 - me.y) / Math.max(me.d, 3))) : 0; o.position.y = h + Math.sin(t * 2 + i) * 0.14; } });
      });
      return { s, parts };
    },
    sound: 'squeak',
  },
  clock: {
    name: 'tired clock', r: 2.2, h: 10, say: ['It is chop o\'clock.', 'Late! Late! Late!', 'Wake me up at tree.', 'Tick. Tock. Nap.'],
    build() {
      const s = S(), a = S(), b = S(), f = S();
      f.add(cyl(2.7, 2.7, 0.8, 26), '#ffc531', { r: FLAT, top: '#ffe27a' }).add(cyl(2.35, 2.35, 0.1, 26), '#fffaf0', { p: [0, 0, 0.42], r: FLAT }); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; f.add(box(0.14, i % 3 ? 0.3 : 0.6, 0.1), '#3a2c5a', { p: [Math.sin(q) * 2.0, Math.cos(q) * 2.0, 0.48], r: [0, 0, -q] }); }
      for (const x of [-1, 1]) f.add(ball(0.95, 14, 9), '#e8395a', { p: [x * 1.7, 2.6, 0], r: [0, 0, -x * 0.6], s: [1, 0.7, 1] }).add(ball(0.5, 8, 6), '#ffc531', { p: [x * 1.5, -2.9, 0] }).add(tube([[x * 0.95 - 0.35, 0.72, 0.5], [x * 0.95, 0.5, 0.56], [x * 0.95 + 0.35, 0.72, 0.5]], 0.1, 6, 5), '#3a2c5a').add(ball(0.3, 8, 5), '#ffb0cc', { p: [x * 1.35, -0.2, 0.45], s: [1, 0.6, 0.3] }); f.add(torus(0.6, 0.12, 5, 12, PI), '#8a93a8', { p: [0, 3.2, 0] }).add(ball(0.32, 10, 7), '#8a3a4a', { p: [0, -0.75, 0.45], s: [0.8, 1.1, 0.3] });
      a.add(box(0.22, 1.5, 0.1), '#3a2c5a', { p: [0, 0.7, 0] }); b.add(box(0.14, 2.0, 0.1), '#e8395a', { p: [0, 0.9, 0] });
      s.add(box(6, 0.8, 3.4), '#b08aff', { p: [0, 0.4, 0], top: '#d8c4ff' }).add(box(2.6, 0.7, 2.6), '#ffffff', { p: [0, 1.0, 0] });
      const tilt = { move: (o, t, me) => { o.rotation.z = me.hit > 0 ? Math.sin(t * 46) * 0.12 : Math.sin(t * 1.2) * 0.1; o.position.y = 4.6 + Math.sin(t * 1.2) * 0.06; } };
      return { s, parts: [{ s: f, p: [0, 4.6, 0], ...tilt }, { s: a, p: [0, 4.6, 0.56], move: (o, t) => { o.rotation.z = -t * 0.25; } }, { s: b, p: [0, 4.6, 0.64], move: (o, t) => { o.rotation.z = -t * 3; } }] };
    },
    sound: 'ring',
  },
  cheese: {
    name: 'moon of cheese', r: 2.8, h: 8.6, say: ['Squeak!', 'This is MY moon.', 'One small bite for a mouse.', 'Certified 100% moon.'],
    build() {
      const s = S(), m = S(), r = random(8);
      s.add(roughen(ico(3, 3), 0.12, 2), '#ffcf3a', { p: [0, 2.6, 0], top: '#ffe98a' }); for (let i = 0; i < 16; i++) { const a = r() * TAU, e = Math.acos(r() * 1.6 - 0.6), q = 0.3 + r() * 0.5; s.add(ball(q, 10, 7), '#e0a01f', { p: [Math.cos(a) * Math.sin(e) * 2.95, 2.6 + Math.cos(e) * 2.95, Math.sin(a) * Math.sin(e) * 2.95], s: 1 }); }
      s.add(cyl(0.06, 0.06, 3, 5), '#c8d0da', { p: [1.0, 6.4, -0.6] }).add(box(1.5, 0.9, 0.05), '#ff6a3a', { p: [1.75, 7.4, -0.6] });
      m.add(ball(0.6, 12, 8), '#a8b0c0', { p: [0, 0.6, 0], s: [0.9, 1.1, 0.9] }).add(ball(0.46, 12, 8), '#b8c0d0', { p: [0, 1.4, 0.2] }).add(cone(0.16, 0.4, 6), '#b8c0d0', { p: [0, 1.32, 0.7], r: FLAT }).add(ball(0.09, 6, 5), '#ff7a9a', { p: [0, 1.32, 0.92] }); for (const x of [-1, 1]) { m.add(cyl(0.34, 0.34, 0.1, 12), '#ffb0c0', { p: [x * 0.42, 1.8, 0.1], r: FLAT }); eye(m, x * 0.2, 1.55, 0.52, 0.12); } m.add(tube([[0, 0.2, -0.5], [0.4, 0.3, -1.2], [-0.2, 0.9, -1.6]], 0.06, 8, 4), '#ff9ab0').add(ball(0.7, 12, 8), '#e6f6ff', { p: [0, 1.5, 0.1], s: [0.01, 0.01, 0.01] });
      return { s, parts: [{ s: m, p: [-0.4, 5.35, 0.3], move: (o, t) => { const j = Math.abs(Math.sin(t * 2.2)); o.position.y = 5.3 + j * 0.9; o.rotation.y = Math.sin(t * 0.6) * 1.2; } }] };
    },
    sound: 'squeak',
  },
  upside: {
    name: 'upside-down house', r: 2.6, h: 10.4, say: ['The carpet is up here.', 'Who turned the map?', 'Dinner fell on the ceiling.', 'You are upside down!'],
    build() {
      const s = S(), g = S();
      s.add(box(5, 4, 4.4), '#ffe6c0', { p: [0, 5.2, 0] }); for (const x of [-1, 1]) s.add(box(3.9, 0.4, 5.4), '#4a7ae0', { p: [x * 1.5, 2.3, 0], r: [0, 0, x * 0.75], top: '#7aa4ff' });
      s.add(box(0.9, 1.9, 0.9), '#c8402a', { p: [1.5, 1.0, -0.9] }).add(box(5.8, 0.6, 5.2), '#5fb33a', { p: [0, 7.5, 0], top: '#7a5230' }).add(roughen(ico(2.6, 1), 0.5, 4), '#7a5230', { p: [0, 8.1, 0], s: [1.1, 0.45, 0.9] }).add(box(1.5, 2.5, 0.2), '#8a3a24', { p: [0.9, 5.95, 2.25] }).add(ball(0.13, 6, 5), '#ffc93a', { p: [1.35, 5.9, 2.4] });
      g.add(box(1.3, 1.3, 0.16), '#ffe98a', { p: [-1.3, 5.3, 2.24] }); s.add(box(1.5, 0.14, 0.2), '#ffffff', { p: [-1.3, 5.3, 2.28] }).add(box(0.14, 1.5, 0.2), '#ffffff', { p: [-1.3, 5.3, 2.28] });
      for (const [x, z] of [[-2.2, 2.0], [2.3, 1.9], [-2.3, -1.8]]) s.add(cyl(0.12, 0.12, 0.9, 5), '#3f9a3a', { p: [x, 6.9, z] }).add(ball(0.34, 8, 6), '#ff6fae', { p: [x, 6.4, z] });
      return { s, g };
    },
    sound: 'knock',
  },
  // ------------------------------------------------------------ Meme Land
  banana: {
    name: 'very expensive banana', r: 2.8, h: 9.2, say: ['ART.', 'Please do not eat the art.', 'My cousin sold for millions.', 'It is about the tape.'],
    build() {
      const s = S();
      s.add(box(8, 7.4, 0.5), '#f4f4f8', { p: [0, 3.9, 0] }).add(box(8.4, 0.4, 0.9), '#d8d8e2', { p: [0, 0.2, 0] }).add(tube([[-2.0, 5.1, 0.5], [-1.0, 3.9, 0.65], [0.5, 3.4, 0.65], [2.1, 4.1, 0.5]], 0.62, 18, 8), '#ffd62a', { top: '#ffe96a' }).add(cone(0.5, 0.9, 7), '#6b4a1a', { p: [-2.2, 5.6, 0.5], r: [0, 0, 0.5] }).add(cone(0.5, 0.6, 7), '#6b4a1a', { p: [2.45, 4.35, 0.5], r: [0, 0, -1.1] }).add(box(0.95, 3.0, 0.1), '#9aa2b4', { p: [0.0, 3.55, 1.34], r: [0, 0, 0.5], top: '#c4cad8' });
      for (const x of [-1, 1]) s.add(cyl(0.12, 0.2, 1.4, 8), '#ffc93a', { p: [x * 3.2, 0.7, 2.6] }).add(ball(0.2, 8, 6), '#ffc93a', { p: [x * 3.2, 1.5, 2.6] }); s.add(tube([[-3.2, 1.4, 2.6], [0, 0.9, 2.6], [3.2, 1.4, 2.6]], 0.1, 14, 6), '#b5243c');
      const b = board('art', 2.6, 1.5, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#23232c'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); write(g, w, h, ['"Lunch"', 'tape on banana', '6.200.000 trophies'], { color: '#23232c' }); });
      return { s, extra: [[b, 2.4, 1.7, 0.29, 0]] };
    },
    sound: 'squish',
  },
  grave: {
    name: 'grave of Tree No. 1', r: 2, h: 7, say: ['F', 'Gone, but not forgotten.', 'He was a good tree.', 'Press F.'],
    build() {
      const s = S(), k = S();
      s.add(box(3.6, 4.2, 0.9), '#9aa4b4', { p: [0, 2.1, -0.8], top: '#c4ccd8' }).add(cyl(1.8, 1.8, 0.9, 20, 1, false), '#c4ccd8', { p: [0, 4.2, -0.8], r: FLAT }).add(box(4.6, 0.5, 1.8), '#7c8696', { p: [0, 0.25, -0.8] }).add(cyl(0.9, 1.05, 0.8, 10), '#8a5a30', { p: [-2.6, 0.4, 1.0], top: '#e0b070' }).add(roughen(cyl(1.6, 1.8, 0.35, 12), 0.2, 3), '#7a5230', { p: [0.2, 0.12, 1.6], s: [1, 1, 1.3] });
      for (const [x, z, c] of [[1.9, 0.6, '#ff6fae'], [2.4, 0.2, '#ffffff'], [2.0, 0.0, '#ffc531']]) s.add(cyl(0.06, 0.06, 1, 4), '#3f9a3a', { p: [x, 0.5, z], r: [0.2, 0, 0.2] }).add(ico(0.32, 1), c, { p: [x - 0.1, 1.1, z + 0.1] });
      const q = new THREE.CylinderGeometry(1.1, 1.35, 1.0, 4); q.rotateY(PI / 4); k.add(q, '#3d4460', { p: [0, 0.5, 0], top: '#6a7498' });
      const t = board('rip', 3.0, 3.0, (g, w, h) => { g.fillStyle = '#b4bcc9'; g.fillRect(0, 0, w, h); write(g, w, h, ['HERE LIES', 'TREE No. 1', 'he was', 'in the way'], { color: '#3a4250' }); });
      const f = board('F', 1.4, 1.4, (g, w, h) => { g.fillStyle = '#6a7498'; g.fillRect(0, 0, w, h); g.font = `${h * 0.8}px GameFont`; g.fillStyle = '#fff'; g.fillText('F', w / 2, h * 0.54); });
      return { s, parts: [{ s: k, p: [0.2, 0.1, 4.4], move: (o, t, me) => { o.scale.y = me.hit > 0 ? 0.6 : 1; } }], extra: [[t, 0, 3.0, -0.33, 0], [f, 0.2, 1.12, 4.4, 'flat']] };
    },
    hit: 'f', sound: 'stone',
  },
  stonks: {
    name: 'tree market', r: 2.9, h: 12, say: ['Trees only go up!', 'Buy high, chop low.', 'This is financial nonsense.', 'To the moon!'],
    build() {
      const a = S(), s = S();
      s.add(box(8.6, 6.6, 0.4), '#1b2440', { p: [0, 4.2, -0.4] }).add(box(9, 0.3, 0.7), '#5a6890', { p: [0, 0.95, -0.4] }); for (const x of [-3, 3]) s.add(cyl(0.18, 0.22, 2, 8), '#5a6890', { p: [x, 0.5, -0.4] });
      const P = [[-3.9, 2.2], [-2.4, 3.6], [-1.3, 2.9], [0.6, 5.0], [1.6, 4.3], [4.0, 7.8]]; for (let i = 0; i < 5; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], l = Math.hypot(x1 - x0, y1 - y0); a.add(box(l + 0.4, 0.75, 0.7), '#2ee36a', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: [0, 0, Math.atan2(y1 - y0, x1 - x0)] }); } a.add(cone(1.5, 2.2, 3), '#2ee36a', { p: [4.6, 8.7, 0], r: [0, 0, -0.6], s: [1, 1, 0.5], top: '#b0ffc8' });
      const b = board('market', 8.2, 6.2, (g, w, h) => { g.fillStyle = '#16203c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2c3a66'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo((w * i) / 8, 0); g.lineTo((w * i) / 8, h); g.moveTo(0, (h * i) / 8); g.lineTo(w, (h * i) / 8); g.stroke(); } g.font = '46px GameFont'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText('TREE +420%', 20, 42); g.fillStyle = '#ff6a5a'; g.font = '30px GameFont'; g.textAlign = 'right'; g.fillText('SLEEP -69%', w - 20, h - 34); });
      return { s, parts: [{ s: a, p: [0, 0, 0.5], move: (o, t) => { o.position.y = Math.abs(Math.sin(t * 2.2)) * 0.5; o.rotation.z = Math.sin(t * 2.2) * 0.02; } }], extra: [[b, 0, 4.2, -0.18, 0]] };
    },
    sound: 'coin',
  },
  rocket: {
    name: 'toilet rocket', r: 2.4, h: 8, say: ['3... 2... 1... FLUSH!', 'Houston, we have a number two.', 'Next stop: the moon.', 'Do not flush!'],
    build() {
      const s = S(), t = toilet(); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; t.add(blade([[0, 0], [1.5, -1.4], [1.5, -2.2], [0, -1.2]], 0.2, 0.06), '#ff4a5a', { p: [Math.cos(a) * 0.9, 1.4, Math.sin(a) * 0.9], r: [0, -a, 0] }); }
      for (const x of [-1, 1]) t.add(cyl(0.5, 0.5, 2.8, 12), '#ff4a5a', { p: [x * 1.6, 1.8, -0.6] }).add(cone(0.5, 1.0, 12), '#ffffff', { p: [x * 1.6, 3.7, -0.6] }).add(cyl(0.36, 0.55, 0.5, 10), '#4a5260', { p: [x * 1.6, 0.2, -0.6] });
      s.add(cyl(3, 3.3, 0.4, 20), '#5a6478', { p: [0, 0.2, 0], top: '#8a94a8' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.add(box(0.9, 0.06, 0.5), i % 2 ? '#ffc81f' : '#23232c', { p: [Math.cos(a) * 2.7, 0.42, Math.sin(a) * 2.7], r: [0, -a + PI / 2, 0] }); }
      s.add(cyl(0.16, 0.2, 7, 6), '#c8402a', { p: [-3.4, 3.5, -1.2] }).add(box(2, 0.25, 0.25), '#c8402a', { p: [-2.5, 5.4, -1.2] }); for (let i = 0; i < 6; i++) s.add(box(0.5, 0.1, 0.5), '#c8402a', { p: [-3.4, 1 + i, -1.2], r: [0, 0.6, 0] });
      return { s, parts: [{ s: t, p: [0, 1.1, 0], k: 1.35, id: 'body' }, { s: toiletLid(), p: [0, 3.32, -1.0], k: 1.35, id: 'lid', move: (o, q, me) => { o.position.y = 3.32 + me.lift; o.rotation.x = me.lift > 0.1 ? 0.2 : 0.16; } }] };
    },
    hit: 'launch', sound: 'splash',
  },
  catloaf: {
    name: 'cat loaf', r: 2.8, h: 7.8, say: ['Meow. I am bread.', 'Do not slice.', 'Fresh since 9 lives.', 'Purrfectly baked.'],
    build() {
      const s = S(), h = S();
      s.add(box(4.4, 3.2, 6), '#e0a052', { p: [0, 1.9, -0.6], top: '#f0c07a' }).add(ball(2.4, 18, 10), '#c87a30', { p: [0, 3.2, -0.6], s: [1, 0.55, 1.35], top: '#e8a85a' }); for (let i = 0; i < 3; i++) s.add(box(2.6, 0.1, 0.4), '#fff0d0', { p: [0, 4.46 - Math.abs(i - 1) * 0.18, -2.2 + i * 1.6], r: [0, 0.4, 0] });
      for (const x of [-1, 1]) s.add(ball(0.62, 10, 7), '#fff6e6', { p: [x * 1.0, 0.5, 2.8], s: [1, 0.75, 1.2] }); s.add(tube([[1.6, 1, -3.4], [3.2, 1.2, -4], [3.4, 3, -3.4]], 0.34, 10, 6), '#e8943a');
      h.add(box(3.5, 3.5, 0.7), '#d9954a', { p: [0, 0, 0] }).add(box(3.0, 3.0, 0.74), '#fff0d0', { p: [0, 0, 0.02] }).add(ball(1.35, 16, 11), '#f2a84a', { p: [0, -0.1, 0.7], top: '#ffcf8a' }).add(ball(0.5, 10, 7), '#fff6e6', { p: [0, -0.55, 1.85], s: [1.2, 0.8, 0.7] }).add(ball(0.15, 6, 5), '#ff7a9a', { p: [0, -0.3, 2.15] });
      for (const x of [-1, 1]) { h.add(cone(0.5, 0.9, 4), '#f2a84a', { p: [x * 0.85, 1.25, 0.6], r: [0, 0, -x * 0.3] }).add(tube([[x * 0.3, 0.2, 1.95], [x * 0.55, 0.36, 1.95], [x * 0.8, 0.2, 1.85]], 0.07, 6, 5), '#3a2010'); for (const y of [-0.5, -0.75]) h.add(box(1.1, 0.04, 0.04), '#ffffff', { p: [x * 1.2, y, 1.75], r: [0, -x * 0.4, x * (y + 0.6)] }); }
      return { s, parts: [{ s: h, p: [0, 2.6, 2.7], move: (o, t, me) => { o.rotation.z = Math.sin(t * 1.4) * 0.08 + (me.hit > 0 ? Math.sin(t * 24) * 0.1 : 0); o.scale.y = 1 + Math.sin(t * 2) * 0.02; } }] };
    },
    sound: 'meow',
  },
  error: {
    name: 'error message', r: 2.8, h: 10.4, say: ['Error: success.', 'Did you try turning it off?', 'Something went right.', 'Sent report to nobody.'],
    build() {
      const win = (key, title, lines, btn) => { const o = new THREE.Group(), s = S().add(box(6.2, 4.2, 0.4), '#c4ccd8', { p: [0, 0, -0.22] }); o.add(new THREE.Mesh(s.build(), surface({ tinted: true }))); o.add(board(`win:${key}`, 6, 4, (g, w, h) => { g.fillStyle = '#eef1f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2468d8'; g.fillRect(0, 0, w, h * 0.2); g.font = `${h * 0.12}px Rubik`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(title, w * 0.04, h * 0.11); g.fillStyle = '#e8402a'; g.fillRect(w * 0.9, h * 0.03, w * 0.08, h * 0.14); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('x', w * 0.94, h * 0.095); g.fillStyle = '#e8402a'; g.beginPath(); g.arc(w * 0.15, h * 0.45, h * 0.13, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `${h * 0.2}px Rubik`; g.fillText('!', w * 0.15, h * 0.46); g.fillStyle = '#23232c'; g.font = `${h * 0.115}px Rubik`; g.textAlign = 'left'; lines.forEach((l, i) => g.fillText(l, w * 0.29, h * (0.37 + i * 0.15))); btn.forEach((b, i) => { g.fillStyle = '#d4dae6'; g.fillRect(w * (0.3 + i * 0.35), h * 0.75, w * 0.31, h * 0.17); g.strokeStyle = '#7c8696'; g.lineWidth = 2; g.strokeRect(w * (0.3 + i * 0.35), h * 0.75, w * 0.31, h * 0.17); g.fillStyle = '#23232c'; g.textAlign = 'center'; g.font = `${h * 0.1}px Rubik`; g.fillText(b, w * (0.455 + i * 0.35), h * 0.84); }); }, { res: 72, lit: 0.1 })); return o; };
      const W = (errorWins ||= [win('a', 'tree.exe', ['Tree has stopped', 'working.'], ['OK', 'Chop it']), win('b', 'gravity.dll', ['Gravity not found.', 'Please jump.'], ['Jump', 'Cry']), win('c', 'bridge.sys', ['Bridge is 2-ply.', 'Continue?'], ['Yes', 'Also yes'])]);
      return { s: S().add(cyl(2.6, 2.9, 0.4, 20), '#3a4468', { p: [0, 0.2, 0] }), extra: [[W[0], 0.6, 3.0, 1.2, 0.05], [W[1], -0.5, 5.2, 0.3, -0.08], [W[2], 0.9, 7.6, -0.6, 0.1]], floatExtra: true };
    },
    sound: 'error',
  },
  loading: {
    name: 'endless loading', r: 2.4, h: 10, say: ['99%...', 'Almost there. Since 2009.', 'Downloading more trees...', 'Please wait forever.'],
    build() {
      const g = S(), s = S();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = new THREE.Color('#1f4f8a').lerp(new THREE.Color('#bff2ff'), i / 8).getStyle(); g.add(ball(0.28 + i * 0.055, 12, 8), c, { p: [Math.sin(a) * 2.4, Math.cos(a) * 2.4, 0] }); }
      s.add(cyl(2.2, 2.5, 0.5, 20), '#2c3a66', { p: [0, 0.25, 0] }).add(box(6.4, 1.5, 0.4), '#23283a', { p: [0, 1.7, 0] });
      const b = board('load', 6, 1.2, (c, w, h) => { c.fillStyle = '#15192a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2ee36a'; c.fillRect(8, h * 0.62, (w - 16) * 0.97, h * 0.28); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(8, h * 0.62, w - 16, h * 0.28); c.font = `${h * 0.42}px GameFont`; c.fillStyle = '#fff'; c.fillText('LOADING FUN... 99%', w / 2, h * 0.32); });
      return { s, extra: [[b, 0, 1.7, 0.22, 0]], parts: [{ g, p: [0, 5.8, 0], move: (o, t, me) => { o.rotation.z = -Math.floor(t * (me.hit > 0 ? 30 : 9)) * (TAU / 9); } }] };
    },
    sound: 'error',
  },
  conehead: {
    name: 'boss cone', r: 1.9, h: 8, say: ['Stop. Cone time.', 'I run this place.', 'Work zone. No work, though.', 'Deal with it.'],
    build() {
      const s = S(), g = S();
      s.add(box(4.2, 0.5, 4.2), '#ff6a1a', { p: [0, 0.25, 0] }).add(cyl(0.3, 1.8, 6, 18), '#ff7a1f', { p: [0, 3.4, 0], top: '#ffa04a' }).add(cyl(0.95, 1.25, 1.2, 18), '#ffffff', { p: [0, 3.05, 0] }).add(cyl(0.56, 0.78, 0.8, 18), '#ffffff', { p: [0, 4.7, 0] });
      s.add(box(2.5, 0.18, 0.2), '#15151c', { p: [0, 4.15, 1.05] }); for (const x of [-1, 1]) s.add(box(1.05, 0.7, 0.22), '#15151c', { p: [x * 0.66, 3.85, 1.12] }).add(box(0.16, 0.16, 0.04), '#ffffff', { p: [x * 0.66 - 0.25, 4.0, 1.24] }).add(box(0.16, 0.16, 0.04), '#ffffff', { p: [x * 0.66 - 0.05, 3.84, 1.24] }).add(tube([[x * 1.0, 2.2, 0], [x * 2.2, 1.6, 0.3], [x * 2.3, 2.7, 0.8]], 0.17, 8, 6), '#ff6a1a').add(ball(0.36, 8, 6), '#ffffff', { p: [x * 2.3, 2.9, 0.85] });
      s.add(tube([[-0.45, 2.7, 1.25], [0.1, 2.5, 1.3], [0.6, 2.85, 1.15]], 0.09, 8, 5), '#15151c').add(torus(1.2, 0.12, 6, 20), '#ffc81f', { p: [0, 2.2, 0.1], r: [1.35, 0, 0] }).add(box(0.7, 0.7, 0.16), '#ffc81f', { p: [0, 1.7, 1.65], r: [0, 0, PI / 4] });
      return { s, g };
    },
    sound: 'honk',
  },
  controller: {
    name: 'giant controller', r: 3.2, h: 6.6, say: ['Player 2 has joined.', 'Up, up, down, down...', 'Low battery.', 'It was the lag!'],
    build() {
      const s = S(), p = S(), g = S();
      p.add(box(5.4, 1.1, 3.2), '#e8ecf6', { p: [0, 0, 0], top: '#ffffff' }); for (const x of [-1, 1]) p.add(ball(1.75, 16, 10), '#e8ecf6', { p: [x * 2.9, -0.05, 0.4], s: [1, 0.5, 1.35], r: [0, x * 0.3, 0], top: '#ffffff' }).add(cyl(0.52, 0.6, 0.6, 14), '#3a4468', { p: [x * 1.2, 0.75, 1.0] }).add(cyl(0.72, 0.72, 0.18, 14), '#23283a', { p: [x * 1.2, 1.1, 1.0] });
      p.add(box(1.5, 0.3, 0.5), '#23283a', { p: [-2.9, 0.85, -0.2] }).add(box(0.5, 0.3, 1.5), '#23283a', { p: [-2.9, 0.85, -0.2] }); [['#ff4a5a', 0.6, 0], ['#3ab4ff', -0.6, 0], ['#ffc531', 0, -0.6], ['#2ee36a', 0, 0.6]].forEach(([c, x, z]) => p.add(cyl(0.32, 0.32, 0.4, 12), c, { p: [2.9 + x, 0.85, -0.2 + z], top: '#ffffff' })); g.add(cyl(0.32, 0.32, 0.2, 12), '#7dfcff', { p: [0, 0.6, -0.3] });
      for (const x of [-1, 1]) s.add(box(0.8, 2.2, 0.8), '#5a6478', { p: [x * 2.0, 1.1, -0.9] }).add(box(0.8, 1.2, 0.8), '#5a6478', { p: [x * 2.0, 0.6, 1.0] }); s.add(tube([[0, 2.6, -1.8], [0.5, 1, -3.4], [-1.6, 0.14, -3.8], [1.8, 0.14, -4.4], [3.6, 0.14, -2.6]], 0.14, 26, 5), '#23283a');
      return { s, parts: [{ s: p, g, p: [0, 2.5, 0], r: 0, move: (o, t, me) => { o.rotation.x = 0.42 + (me.hit > 0 ? Math.sin(t * 50) * 0.05 : 0); o.rotation.z = me.hit > 0 ? Math.sin(t * 43) * 0.06 : 0; } }] };
    },
    sound: 'blip',
  },
  potato: {
    name: 'holy potato', r: 2.2, h: 9, say: ['All hail the potato.', 'I can be fries. Can you?', 'You may boil. I may mash.', 'Potato.'],
    build() {
      const s = S(), p = S(), g = S();
      for (let i = 0; i < 3; i++) s.add(cyl(2.9 - i * 0.6, 3.1 - i * 0.6, 0.7, 6), i % 2 ? '#e6dabb' : '#f4ead0', { p: [0, 0.35 + i * 0.7, 0] }); s.add(box(1.8, 0.35, 1.6), '#b5243c', { p: [0, 2.3, 0], top: '#e8395a' });
      for (const x of [-1, 1]) { s.add(cyl(0.2, 0.24, 1.5, 8), '#fff6e0', { p: [x * 2.4, 1.3, 1.2] }); g.add(ball(0.2, 8, 6), '#ffb53a', { p: [x * 2.4, 2.35, 1.2], s: [0.8, 1.9, 0.8], top: '#fffbe0' }); }
      p.add(roughen(ball(1.35, 14, 10), 0.14, 5), '#c8965a', { s: [0.95, 1.25, 0.9], top: '#e0b47a' }); for (const [x, y, z] of [[0.7, 0.8, 0.8], [-0.9, -0.5, 0.6], [0.5, -0.9, 0.8]]) p.add(ball(0.13, 6, 5), '#8a5a2a', { p: [x, y, z] }); for (const x of [-1, 1]) eye(p, x * 0.42, 0.35, 1.1, 0.26); p.add(tube([[-0.3, -0.25, 1.22], [0, -0.4, 1.26], [0.3, -0.25, 1.22]], 0.07, 6, 5), '#5a3414');
      p.add(cyl(0.75, 0.65, 0.35, 8), '#ffc81f', { p: [0, 1.75, 0] }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.add(cone(0.2, 0.6, 4), '#ffc81f', { p: [Math.cos(a) * 0.62, 2.1, Math.sin(a) * 0.62] }).add(ball(0.12, 6, 5), '#ff4a5a', { p: [Math.cos(a) * 0.62, 2.45, Math.sin(a) * 0.62] }); }
      const halo = S(); for (let i = 0; i < 12; i++) halo.add(cone(0.16, 2.2, 4), '#fff3a0', { p: [Math.cos((i / 12) * TAU) * 2.4, Math.sin((i / 12) * TAU) * 2.4, 0], r: [0, 0, (i / 12) * TAU - PI / 2] });
      return { s, g, parts: [{ s: p, p: [0, 4.6, 0], move: (o, t) => { o.position.y = 4.6 + Math.sin(t * 1.5) * 0.3; o.rotation.y = Math.sin(t * 0.7) * 0.5; } }, { g: halo, p: [0, 4.8, -0.9], move: (o, t) => { o.rotation.z = t * 0.5; } }] };
    },
    sound: 'bell',
  },
  // ------------------------------------------------------------ World of Blocks
  qblock: {
    name: 'mystery block', r: 0, h: 8.8, solid: false, reach: 4, say: ['Try me.', 'What is inside? Money.', 'Give me a minute.'],
    build() {
      const b = S(), s = S(); b.add(box(2.6, 2.6, 2.6), '#ffb81f', { top: '#ffd85a' }); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.36, 0.36, 0.36), '#a86a10', { p: [x * 1.16, y * 1.16, z * 1.16] });
      for (let i = 0; i < 9; i++) s.add(box(0.9, 0.12, 0.9), i % 2 ? '#e8d8a0' : '#d8c484', { p: [((i % 3) - 1) * 0.95, 0.07, (Math.floor(i / 3) - 1) * 0.95] });
      const f = () => board('q', 1.9, 1.9, (g, w, h) => { g.fillStyle = '#ffc62f'; g.fillRect(0, 0, w, h); g.font = `${h * 0.95}px GameFont`; g.fillStyle = '#fff'; g.strokeStyle = '#a86a10'; g.lineWidth = 12; g.strokeText('?', w / 2, h * 0.55); g.fillText('?', w / 2, h * 0.55); });
      return { s, parts: [{ s: b, p: [0, 5.4, 0], id: 'body', faces: [f(), f(), f(), f()].map((m, i) => { m.position.set(Math.sin((i * PI) / 2) * 1.32, 0, Math.cos((i * PI) / 2) * 1.32); m.rotation.y = (i * PI) / 2; return m; }), move: (o, t, me) => { o.position.y = 5.4 + Math.sin(t * 2) * 0.15 + (me.hit > 0 ? Math.sin((1 - me.hit / 0.6) * PI) * 1.2 : 0); o.rotation.y = t * 0.5; } }] };
    },
    hit: 'coins', sound: 'coin',
  },
  crate: {
    name: 'DO NOT HIT crate', r: 1.8, h: 6.6, say: ['3...', 'Why would you?!', 'It literally says no.'],
    build() {
      const s = S(), f = S(); f.add(box(3.2, 3.2, 3.2), '#d8321e', { p: [0, 1.6, 0] }).add(box(3.26, 1.1, 3.26), '#f6eedc', { p: [0, 1.6, 0] }).add(cyl(0.12, 0.12, 0.8, 5), '#3a3a44', { p: [0.4, 3.5, 0.2], r: [0.2, 0, 0.3] });
      s.add(box(4.4, 0.1, 4.4), '#23232c', { p: [0, 0.05, 0] }); for (let i = 0; i < 4; i++) s.add(box(4.4, 0.12, 0.4), '#ffc81f', { p: [0, 0.06, -1.65 + i * 1.1] });
      const b = (k) => { const m = board('nohit', 3.1, 1.0, (g, w, h) => { g.fillStyle = '#f6eedc'; g.fillRect(0, 0, w, h); write(g, w, h, ['DO NOT', 'HIT'], { color: '#c8201a' }); }); m.position.set(Math.sin((k * PI) / 2) * 1.65, 1.6, Math.cos((k * PI) / 2) * 1.65); m.rotation.y = (k * PI) / 2; return m; };
      return { s, parts: [{ s: f, p: [0, 0.1, 0], id: 'body', faces: [0, 1, 2, 3].map(b), move: (o, t, me) => { o.visible = !me.gone; o.rotation.z = me.hit > 0 ? Math.sin(t * 40) * 0.05 : 0; } }] };
    },
    hit: 'boom', long: 1.5, sound: 'blip',
  },
  pigboat: {
    name: 'captain pig', r: 3, h: 7.6, say: ['Land ahoy! Oh.', 'Oink, matey.', 'Where did the water go?', 'Row, row, row!'],
    build() {
      const s = S(), b = S(), P = '#ffa6b4';
      for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 3.7) s.add(box(1.3, 0.18, 1.3), (x + z) % 2 ? '#3f8fe8' : '#58a8f8', { p: [x * 1.3, 0.09, z * 1.3] });
      b.add(box(2.8, 0.4, 5.2), '#a8733c', { p: [0, 0.5, 0] }); for (const x of [-1, 1]) b.add(box(0.4, 1.3, 5.2), '#8a5a2c', { p: [x * 1.5, 1.1, 0] }).add(box(3.4, 1.3, 0.4), '#8a5a2c', { p: [0, 1.1, x * 2.6] }).add(box(0.2, 0.2, 4), '#d9a066', { p: [x * 2.6, 1.4, 0.6], r: [0.35, x * 0.9, 0] });
      b.add(box(1.7, 1.5, 2.0), P, { p: [0, 1.8, -0.4] }).add(box(1.6, 1.5, 1.4), P, { p: [0, 3.1, 0.7] }).add(box(0.8, 0.55, 0.3), '#ff7a90', { p: [0, 2.85, 1.5] }); for (const x of [-1, 1]) b.add(box(0.3, 0.3, 0.06), '#ffffff', { p: [x * 0.5, 3.4, 1.42] }).add(box(0.16, 0.3, 0.08), '#15151c', { p: [x * 0.42, 3.4, 1.43] }).add(box(0.14, 0.2, 0.06), '#c8465c', { p: [x * 0.18, 2.85, 1.66] });
      b.add(box(1.9, 0.5, 1.7), '#ffffff', { p: [0, 4.1, 0.6] }).add(box(1.3, 0.5, 1.2), '#ffffff', { p: [0, 4.5, 0.6] }).add(box(1.95, 0.2, 1.75), '#1a3a8a', { p: [0, 3.95, 0.6] }).add(box(0.3, 0.3, 0.1), '#ffc81f', { p: [0, 4.2, 1.5] });
      return { s, parts: [{ s: b, p: [0, 0, 0], move: (o, t) => { o.position.y = 0.1 + Math.sin(t * 1.8) * 0.14; o.rotation.z = Math.sin(t * 1.5) * 0.09; o.rotation.x = Math.sin(t * 1.2) * 0.06; } }] };
    },
    sound: 'honk',
  },
  sword: {
    name: 'sword in the block', r: 2, h: 11.4, say: ['Only the worthy!', 'Try pulling harder.', 'You have an axe already.', 'Nope.'],
    build() {
      const s = S(), w = S(), u = 0.62;
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const h = Math.max(1, 3 - Math.max(Math.abs(x), Math.abs(z))); s.add(box(1.1, h * 0.9, 1.1), ['#8f9aa8', '#7c8796', '#9ca7b4'][(x * x + z + 4) % 3], { p: [x * 1.1, h * 0.45, z * 1.1] }); }
      const px = ['..w..', '..W..', '.wWw.', '.wWw.', '.wWw.', '.wWw.', '.wWw.', '.wWw.', 'ggGgg', 'g.b.g', '..b..', '..G..']; const C = { w: '#58d8f0', W: '#c0f6ff', g: '#8a6a1f', G: '#ffc81f', b: '#6b4423' };
      px.reverse().forEach((r, y) => [...r].forEach((c, x) => C[c] && w.add(box(u, u, u), C[c], { p: [(x - 2) * u, (11 - y) * u + 2.0, 0] })));
      return { s, parts: [{ s: w, p: [0, 0, 0], move: (o, t, me) => { o.rotation.z = me.hit > 0 ? Math.sin(t * 30) * 0.07 : 0; o.position.y = me.hit > 0 ? 0.3 : 0; } }] };
    },
    sound: 'stone',
  },
  tower: {
    name: 'falling block tower', r: 2.8, h: 12, say: ['One more row!', 'It NEVER is the long one.', 'Left! LEFT!', 'Game over? Never.'],
    build() {
      const s = S(), u = 1.1, C = { a: '#35d8e8', b: '#ffcf1a', c: '#9a4ae0', d: '#2ecc4a', e: '#e8302a', f: '#2f6fe0', g: '#ff8a1a' }, rows = ['aaaabb', 'ccc.bb', 'dcffff', 'dd.gge', '.d.gee', '...g.e'];
      rows.forEach((r, y) => [...r].forEach((c, x) => C[c] && s.add(box(u - 0.06, u - 0.06, u), C[c], { p: [(x - 2.5) * u, (y + 0.5) * u + 0.3, 0], top: '#ffffff' }).add(box(u * 0.6, u * 0.6, u + 0.06), C[c], { p: [(x - 2.5) * u, (y + 0.5) * u + 0.3, 0] })));
      s.add(box(7.6, 0.3, 2), '#3a4468', { p: [0, 0.15, 0] }); for (const x of [-1, 1]) s.add(box(0.3, 10, 1.2), '#3a4468', { p: [x * 3.65, 5, 0] });
      const f = S(); for (const [x, y] of [[0, 0], [0, 1], [0, 2], [1, 0]]) f.add(box(u - 0.06, u - 0.06, u), '#ff5aa8', { p: [x * u, y * u, 0], top: '#ffffff' });
      return { s, parts: [{ s: f, p: [0, 8, 0], move: (o, t) => { const q = (t * 0.28) % 1, n = Math.floor(t * 0.28) % 3; o.position.set([-2.5, -0.5, 0.5][n] * u, 13.5 - Math.floor(q * 9) * 0.6, 0); o.visible = q < 0.96; } }] };
    },
    sound: 'blip',
  },
  heart: {
    name: 'spare life', r: 0, h: 8, solid: false, reach: 3.5, say: ['+1 life!', 'Full health. Full heart.', 'Love you too.'],
    build() {
      const s = S(), u = 0.72, h = S(); ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'].reverse().forEach((r, y) => [...r].forEach((c, x) => c !== '.' && h.add(box(u, u, u * 1.5), c === 'w' ? '#ffffff' : '#ff3a4a', { p: [(x - 3) * u, (y - 2.5) * u, 0] })));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.add(box(0.8, 0.5, 0.8), i % 2 ? '#ff9aa8' : '#ffffff', { p: [Math.cos(a) * 2, 0.25, Math.sin(a) * 2] }); }
      return { s, parts: [{ s: h, p: [0, 4, 0], move: (o, t, me) => { const b = 1 + Math.max(0, Math.sin(t * 5)) * 0.1 + me.hit * 0.3; o.scale.setScalar(b); o.rotation.y = t * 0.9; o.position.y = 4 + Math.sin(t * 1.6) * 0.3; } }] };
    },
    sound: 'bell',
  },
  chickens: {
    name: 'chicken pyramid', r: 2.4, h: 9.2, say: ['Bawk.', 'Teamwork!', 'Why did we cross the road?', 'Nobody sneeze.'],
    build() {
      const parts = [], c = chicken(); [[-1.5, 0, 0], [0, 0, 0], [1.5, 0, 0], [-0.75, 2.1, 0], [0.75, 2.1, 0], [0, 4.2, 0]].forEach(([x, y, z], i) => parts.push({ s: c, p: [x * 1.15, y, z], k: 1.05, r: 0, move: (o, t, me) => { const k = me.hit > 0 ? 0.35 : 0.06; o.position.x = x * 1.15 + Math.sin(t * 2.2 + y * 0.5) * k * (1 + y * 0.4); o.position.y = y + Math.abs(Math.sin(t * 4 + i * 1.7)) * k; o.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.5; } }));
      return { s: S().add(cyl(3, 3.1, 0.14, 8), '#e8c84a', { p: [0, 0.07, 0] }), parts };
    },
    sound: 'bawk',
  },
  // ------------------------------------------------------------ Magic Land
  frog: {
    name: 'frog prince', r: 2.6, h: 8.2, say: ['One kiss? No?', 'Ribbit, Your Majesty.', 'I used to be taller.', 'The crown is real.'],
    build() {
      const s = S(), f = S(), G = '#5fcf3a';
      s.add(cyl(3.4, 3.4, 0.2, 20), '#3fae4a', { p: [0, 0.1, 0] }).add(cone(0.6, 1.0, 8), '#ff9ad0', { p: [2.8, 0.6, 1.3], r: [PI, 0, 0] });
      f.add(ball(2.1, 18, 12), G, { p: [0, 1.9, 0], s: [1.12, 0.9, 1], top: '#a8f07a' }).add(ball(1.75, 16, 10), '#f2ffd0', { p: [0, 1.5, 0.65], s: [1, 0.85, 0.9] }).add(ball(1.6, 18, 11), G, { p: [0, 3.7, 0.4], s: [1.2, 0.8, 1], top: '#a8f07a' }).add(tube([[-1.4, 3.4, 1.35], [0, 3.0, 1.95], [1.4, 3.4, 1.35]], 0.1, 10, 5), '#2a6a1a');
      for (const x of [-1, 1]) { f.add(ball(0.72, 12, 8), G, { p: [x * 0.95, 4.75, 0.6] }); eye(f, x * 0.95, 4.85, 0.85, 0.54, [0, -0.1], '#fffbe0'); f.add(ball(1.15, 12, 8), '#4fb82e', { p: [x * 2.0, 0.9, -0.3], s: [0.75, 0.8, 1.3] }).add(ball(0.5, 8, 5), '#4fb82e', { p: [x * 2.1, 0.25, 1.4], s: [1.2, 0.5, 1.6] }).add(ball(0.35, 8, 5), '#ff9ab0', { p: [x * 1.5, 3.35, 1.35], s: [1, 0.6, 0.4] }); }
      f.add(cyl(0.95, 0.8, 0.5, 10), '#ffc81f', { p: [0, 5.15, -0.1], r: [-0.1, 0, 0.12] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; f.add(cone(0.22, 0.75, 4), '#ffc81f', { p: [Math.cos(a) * 0.8, 5.7, Math.sin(a) * 0.8 - 0.1] }).add(ball(0.13, 6, 5), i % 2 ? '#ff4a5a' : '#3ab4ff', { p: [Math.cos(a) * 0.8, 6.12, Math.sin(a) * 0.8 - 0.1] }); }
      return { s, parts: [{ s: f, p: [0, 0.1, 0], move: (o, t, me) => { const b = Math.sin(t * 2.4) * 0.025; o.scale.set(1 + b, 1 - b, 1 + b); o.position.y = 0.1 + Math.max(0, Math.sin(t * 1.1) - 0.85) * 12 + (me.hit > 0 ? Math.sin((me.hit / 0.6) * PI) * 2 : 0); } }] };
    },
    sound: 'ribbit',
  },
  cauldron: {
    name: 'duck soup', r: 2.8, h: 9, say: ['It is a hot tub.', 'Add more bubbles.', 'Quack-a-dabra!', 'Recipe: 1 duck, 0 regrets.'],
    build() {
      const s = S(), g = S(), parts = [];
      s.add(ball(2.6, 18, 12), '#2a2a38', { p: [0, 2.6, 0], s: [1.1, 0.9, 1.1], top: '#4c4c66' }).add(torus(2.35, 0.36, 8, 22), '#23232f', { p: [0, 4.25, 0], r: FLAT }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; s.add(cone(0.4, 1.4, 6), '#23232f', { p: [Math.cos(a) * 1.8, 0.6, Math.sin(a) * 1.8], r: [PI, 0, 0] }); }
      for (let i = 0; i < 5; i++) s.add(cyl(0.24, 0.24, 2.6, 6), '#6b4423', { p: [0, 0.3, 0], r: [1.35, (i / 5) * PI, 0] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(cone(0.42, 1.6, 5), '#ff8a1a', { p: [Math.cos(a) * 1.1, 0.8, Math.sin(a) * 1.1], top: '#ffe96a' }); }
      g.add(cyl(2.2, 2.2, 0.16, 20), '#6dff5a', { p: [0, 4.2, 0], top: '#d0ffb0' }); s.add(cyl(0.16, 0.16, 5.4, 6), '#a8733c', { p: [1.7, 5.4, -0.6], r: [0, 0, -0.45] });
      for (let i = 0; i < 5; i++) parts.push({ g: S().add(ball(0.4, 10, 7), '#a8ff8a', { top: '#ffffff' }), p: [0, 4, 0], move: (o, t) => { const q = (t * 0.5 + i * 0.2) % 1, a = i * 2.5 + Math.floor(t * 0.5 + i * 0.2) * 1.7; o.position.set(Math.cos(a) * 1.4, 4.2 + q * 3, Math.sin(a) * 1.4); o.scale.setScalar(0.3 + q); o.visible = q < 0.9; } });
      parts.push({ s: duck({ hat: 'shower' }), p: [0, 3.6, 0.2], k: 0.62, move: (o, t) => { o.position.y = 3.55 + Math.sin(t * 2) * 0.14; o.rotation.y = t * 0.35; } });
      return { s, g, parts };
    },
    sound: 'squeak',
  },
  hat: {
    name: 'talking hat', r: 2.8, h: 10.4, say: ['Hmm... definitely a lumberjack.', 'I smell sawdust.', 'Better be... CHOPPING!', 'Do not put me on.'],
    build() {
      const s = S(), h = S(), b = S(), g = S(), M = '#5a3a9a';
      h.add(cyl(3.9, 4.0, 0.35, 24), M, { p: [0, 0.2, 0] }).add(cyl(1.6, 2.4, 2.6, 18), M, { p: [0, 1.6, 0] }).add(torus(2.25, 0.26, 7, 22), '#ffc81f', { p: [0, 0.75, 0], r: FLAT }).add(box(0.9, 0.9, 0.3), '#ffe27a', { p: [0, 0.8, 2.3] });
      for (const x of [-1, 1]) { eye(h, x * 0.75, 2.3, 1.85, 0.42); b.add(box(0.95, 0.25, 0.3), '#3a2068', { p: [x * 0.8, 0, 0], r: [0, 0, -x * 0.3] }); }
      const top = S().add(cyl(1.05, 1.62, 2.2, 16), M, { p: [0, 1.0, 0] }).add(cyl(0.5, 1.05, 1.9, 14), M, { p: [-0.35, 2.9, -0.1], r: [0, 0, 0.35] }).add(cone(0.52, 2.0, 12), M, { p: [-1.5, 4.1, -0.2], r: [0, 0, 1.0] }).add(ball(0.4, 8, 6), '#ffc81f', { p: [-2.35, 4.6, -0.2] });
      for (let i = 0; i < 8; i++) g.add(octa(0.26), '#ffe27a', { p: [Math.cos(i * 2.2) * (2.15 - i * 0.02), 1.4 + (i % 3) * 0.6, Math.sin(i * 2.2) * 2.15 * (Math.sin(i * 2.2) > 0.5 ? -1 : 1)], s: [1, 1, 0.5] });
      const mouth = S().add(ball(0.8, 12, 8), '#2a1048', { s: [1.25, 0.6, 0.4] });
      return { s, parts: [{ s: h, g, p: [0, 0.1, 0] }, { s: top, p: [0, 2.9, 0], move: (o, t) => { o.rotation.z = Math.sin(t * 1.1) * 0.13; o.rotation.x = Math.sin(t * 0.8) * 0.1; } }, { s: b, p: [0, 3.0, 2.0], move: (o, t) => { o.position.y = 3.0 + Math.max(0, Math.sin(t * 1.3)) * 0.25; } }, { s: mouth, p: [0, 1.45, 2.15], move: (o, t, me) => { o.scale.y = me.talk > 0 ? 0.4 + Math.abs(Math.sin(t * 13)) : 0.3; } }] };
    },
    sound: 'roar',
  },
  brooms: {
    name: 'broom parking', r: 2.4, h: 8.4, say: ['BROOMS ONLY.', 'Two hours max.', 'No helicopters.', 'You have been swept.'],
    build() {
      const s = S(), parts = [];
      s.add(box(8, 0.12, 4.6), '#4a5268', { p: [0, 0.06, 0] }); for (let i = 0; i < 4; i++) s.add(box(0.2, 0.14, 4.4), '#ffffff', { p: [(i - 1.5) * 2.6, 0.08, 0] });
      const broom = (c) => { const b = S().add(cyl(0.16, 0.18, 4.4, 7), '#a8733c', { r: FLAT, p: [0, 0, 1.2] }).add(cyl(0.42, 0.26, 0.6, 9), c, { p: [0, 0, -1.2], r: FLAT }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.add(cone(0.28, 2.0, 5), '#e8c45a', { p: [Math.cos(a) * 0.3, Math.sin(a) * 0.3, -2.3], r: [PI / 2 + Math.sin(a) * 0.14, 0, Math.cos(a) * 0.14] }); } return b; };
      ['#ff4a5a', '#3ab4ff', '#2ee36a'].forEach((c, i) => parts.push({ s: broom(c), p: [(i - 1) * 2.6, 2, 0], move: (o, t, me) => { o.position.y = 1.7 + Math.sin(t * 1.8 + i * 2) * 0.3 + (me.hit > 0 ? 1 : 0); o.rotation.x = -0.12 + Math.sin(t * 1.3 + i) * 0.08; } }));
      return { s, parts, extra: [[woodSign(['BROOM', 'PARKING', 'ONLY'], { w: 3.2, h: 2.8, y: 5.2, paint: '#2f6fe0', color: '#ffffff' }), 4.9, 0, -1.6, 0]] };
    },
    sound: 'whoosh',
  },
  egg: {
    name: 'runaway egg', r: 0, h: 5.6, flee: true, solid: false, reach: 3, say: ['NOPE!', 'You will never scramble me!', 'Catch me!', 'Too slow!'],
    build() {
      const b = S(), parts = []; b.add(ball(1.45, 18, 13), '#8fe8c8', { p: [0, 2.5, 0], s: [0.95, 1.25, 0.95], top: '#f2fff8' }); for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 0.5 + (i % 4) * 0.55; b.add(ball(0.26, 8, 5), ['#ff8ac0', '#ffc531', '#7a5cff'][i % 3], { p: [Math.cos(a) * Math.sin(e) * 1.38, 2.5 + Math.cos(e) * 1.8, Math.sin(a) * Math.sin(e) * 1.38], s: 0.9 }); }
      for (const x of [-1, 1]) { eye(b, x * 0.48, 3.0, 1.12, 0.34); b.add(tube([[x * 1.3, 2.4, 0], [x * 2.0, 2.9, 0.2], [x * 2.2, 3.6, 0.1]], 0.11, 6, 5), '#3a3a48'); } b.add(ball(0.3, 8, 6), '#6a2a3a', { p: [0, 2.35, 1.3], s: [0.8, 1.1, 0.4] });
      parts.push({ s: b, p: [0, 0, 0], move: (o, t, me) => { o.position.y = Math.abs(Math.sin(t * (me.run ? 16 : 3))) * (me.run ? 0.35 : 0.1); o.rotation.z = Math.sin(t * (me.run ? 16 : 3)) * (me.run ? 0.16 : 0.04); } });
      for (const x of [-1, 1]) parts.push({ s: S().add(cyl(0.12, 0.12, 1.3, 6), '#3a3a48', { p: [0, -0.6, 0] }).add(box(0.5, 0.28, 0.85), '#ff4a5a', { p: [0, -1.2, 0.18] }), p: [x * 0.5, 1.35, 0], move: (o, t, me) => { o.rotation.x = me.run ? Math.sin(t * 16 + (x > 0 ? PI : 0)) * 1.0 : 0; } });
      return { parts };
    },
    sound: 'squeak',
  },
  ballcrystal: {
    name: 'crystal ball', r: 2.2, h: 8.6, say: ['I see... more trees.', 'You will chop something soon.', 'Ask again later.', 'Your lucky number: wood.'],
    build() {
      const s = S(), g = S(), sw = S();
      s.add(cyl(2.4, 1.6, 0.6, 18), '#5a3a9a', { p: [0, 2.0, 0] }).add(cyl(0.6, 1.2, 1.8, 12), '#5a3a9a', { p: [0, 0.9, 0] }).add(torus(1.5, 0.3, 8, 18), '#ffc81f', { p: [0, 2.5, 0], r: FLAT }); for (let i = 0; i < 8; i++) s.add(cone(0.25, 0.9, 4), '#ffc81f', { p: [Math.cos((i / 8) * TAU) * 2.3, 1.5, Math.sin((i / 8) * TAU) * 2.3], r: [PI, 0, 0] });
      g.add(ball(2.0, 22, 14), '#8a5cff', { p: [0, 4.3, 0], top: '#9ff0ff' }); for (let i = 0; i < 12; i++) sw.add(octa(0.22), i % 2 ? '#ffffff' : '#ffc8ff', { p: [Math.cos(i * 2.1) * 2.5, Math.sin(i * 1.3) * 1.3, Math.sin(i * 2.1) * 2.5] });
      g.add(ball(0.5, 12, 8), '#ffffff', { p: [-0.75, 5.2, 1.4], s: [1, 0.7, 0.5] });
      return { s, g, parts: [{ g: sw, p: [0, 4.3, 0], move: (o, t, me) => { o.rotation.y = t * (me.hit > 0 ? 9 : 0.8); o.rotation.z = Math.sin(t * 0.5) * 0.3; } }] };
    },
    sound: 'bell',
  },
  unicorn: {
    name: 'rocking unicorn', r: 2.8, h: 9.6, say: ['Neigh. But magical.', 'Yee-haw!', 'I run on glitter.', 'Faster!'],
    build() {
      const s = S(), u = S(), W = '#ffffff';
      for (const x of [-1, 1]) u.add(tube([[x * 1.3, 1.4, -3.6], [x * 1.3, 0.25, -1.8], [x * 1.3, 0.15, 0], [x * 1.3, 0.25, 1.8], [x * 1.3, 1.4, 3.6]], 0.26, 20, 6), '#ff8ac0').add(cyl(0.26, 0.3, 2.6, 8), W, { p: [x * 0.95, 1.6, -1.4], r: [-0.2, 0, -x * 0.12] }).add(cyl(0.26, 0.3, 2.6, 8), W, { p: [x * 0.95, 1.6, 1.4], r: [0.2, 0, -x * 0.12] }); u.add(box(2.8, 0.24, 0.5), '#ffc81f', { p: [0, 0.5, -1.9] }).add(box(2.8, 0.24, 0.5), '#ffc81f', { p: [0, 0.5, 1.9] });
      u.add(ball(1.35, 16, 11), W, { p: [0, 3.5, 0], s: [0.95, 0.95, 1.75] }).add(tube([[0, 4.0, 1.6], [0, 5.6, 2.3], [0, 6.6, 2.5]], 0.75, 10, 9), W).add(ball(0.9, 14, 9), W, { p: [0, 6.8, 3.0], s: [0.85, 0.85, 1.35] }).add(ball(0.5, 10, 7), '#ffd0e2', { p: [0, 6.6, 4.0], s: [1, 0.85, 0.7] }).add(cone(0.26, 1.9, 8), '#ffc81f', { p: [0, 8.2, 3.2], r: [0.35, 0, 0], top: '#fff3b0' });
      for (let i = 0; i < 8; i++) u.add(ball(0.5, 8, 6), rainbow[i % 7], { p: [0, 7.5 - i * 0.48, 2.1 - i * 0.14 - (i > 4 ? (i - 4) * 0.2 : 0)], s: [0.7, 1, 1] }); for (let i = 0; i < 5; i++) u.add(tube([[0, 3.9, -2.2], [(i - 2) * 0.25, 4.2, -3.2], [(i - 2) * 0.35, 2.6, -3.7]], 0.17, 8, 5), rainbow[i]);
      for (const x of [-1, 1]) { eye(u, x * 0.62, 7.05, 3.3, 0.24, [x, 0]); u.add(cone(0.22, 0.6, 5), W, { p: [x * 0.5, 7.7, 2.5] }); } u.add(box(1.9, 0.3, 1.6), '#b06bff', { p: [0, 4.75, -0.2] });
      return { s, parts: [{ s: u, p: [0, 0, 0], move: (o, t, me) => { const a = Math.sin(t * 2.2) * (me.hit > 0 ? 0.4 : 0.14); o.rotation.x = a; o.position.z = a * 2.2; o.position.y = Math.abs(a) * 0.5; } }] };
    },
    sound: 'boing',
  },
  // ------------------------------------------------------------ a sign that knows a few jokes
  sign: { name: 'helpful sign', r: 1.2, h: 6.6, sign: true, say: ['Ouch!', 'I am doing my job!', 'Read me, do not hit me.'], sound: 'knock', build: (i) => ({ extra: [[woodSign(JOKES[i % JOKES.length], { w: 5.4, h: 3, y: 3.4 }), 0, 0, 0, 0]] }) },
};
let errorWins = null;

const JOKES = [
  ['FREE WOOD', '(it is a tree)'], ['YOU ARE HERE.', 'PROBABLY.'], ['DO NOT READ', 'THIS SIGN'], ['TREES: 33', 'REGRETS: 0'], ['BEWARE OF', 'THE SQUIRREL'],
  ['SMILE!', 'A TREE IS', 'WATCHING'], ['MEME MUSEUM', 'ENTRY: 1 LAUGH'], ['404', 'SIGN NOT FOUND'], ['LEFT: TREES', 'RIGHT: TREES'], ['NO SWIMMING', 'IN THE GRASS'],
  ['OTHER SIDE', 'OF THE SIGN', 'IS BETTER'], ['WIZARDS', 'PLEASE KNOCK'],
];

/** What stands where: for every area eight things, in the order of SPOTS. */
export const SPOTS = [[11, 16], [10, -27], [-11, -29], [-51, 26], [-31, 49], [-52, -28], [-31, -50], [36, 35]];
export const PLACES = [
  ['trampoline', 'gnomes', 'cowpole', 'duckpond', 'ufo', 'outhouse', 'rock', 'football'],
  ['snowman', 'penguins', 'icecream', 'igloo', 'iceduck', 'sign', 'rock', 'trampoline'],
  ['beachball', 'crab', 'flamingo', 'shark', 'pineapple', 'cowpole', 'sign', 'duckpond'],
  ['shrooms', 'teapot', 'door', 'chess', 'snail', 'eyeflowers', 'clock', 'gnomes'],
  ['snail', 'cheese', 'eyeflowers', 'teapot', 'upside', 'chess', 'sign', 'shrooms'],
  ['door', 'clock', 'shrooms', 'upside', 'eyeflowers', 'sign', 'cheese', 'ufo'],
  ['banana', 'grave', 'stonks', 'rocket', 'catloaf', 'error', 'ufo', 'sign'],
  ['loading', 'conehead', 'error', 'stonks', 'controller', 'banana', 'potato', 'rocket'],
  ['catloaf', 'potato', 'grave', 'controller', 'loading', 'conehead', 'gnomes', 'sign'],
  ['qblock', 'crate', 'pigboat', 'sword', 'heart', 'tower', 'chickens', 'sign'],
  ['crate', 'qblock', 'chickens', 'tower', 'ufo', 'pigboat', 'sign', 'trampoline'],
  ['heart', 'sword', 'tower', 'pigboat', 'crate', 'chickens', 'qblock', 'football'],
  ['frog', 'cauldron', 'hat', 'brooms', 'egg', 'ballcrystal', 'unicorn', 'shrooms'],
  ['egg', 'ballcrystal', 'unicorn', 'cauldron', 'frog', 'sign', 'brooms', 'trampoline'],
  ['hat', 'unicorn', 'brooms', 'frog', 'ballcrystal', 'door', 'cauldron', 'egg'],
];

// ------------------------------------------------------------ building one of them
const built = {};
const geo = (key, s) => (built[key] ||= s.build());
const BEAM = () => { const m = surface({ tinted: true, transparent: true, lit: 0, color: [1, 1, 1, 0.26], side: THREE.DoubleSide, holes: true }); return m; };
const ICE = () => surface({ tinted: true, transparent: true, lit: 0.6, color: [1, 1, 1, 0.42], rim: [0.6, 0.8, 0.9], holes: true });

export function makeProp(id, n = 0) {
  const d = PROPS[id], b = d.build(n), o = new THREE.Group(), moves = [], ids = {}, key = d.sign ? `sign${n}` : id;
  const put = (s, g, k, kind) => {
    const q = new THREE.Group();
    if (s?.list.length) q.add(new THREE.Mesh(geo(`${key}${k}s`, s), kind?.beam ? BEAM() : kind?.ice ? ICE() : surface({ tinted: true, holes: true })));
    if (g?.list.length) q.add(new THREE.Mesh(geo(`${key}${k}g`, g), surface({ tinted: true, lit: 0.25, glow: [0.2, 0.2, 0.18], holes: true })));
    if (kind) for (const m of q.children) if (m.material.transparent) m.renderOrder = 5;
    return q;
  };
  if (b.s || b.g) o.add(put(b.s, b.g, ''));
  (b.parts || []).forEach((p, i) => { const q = put(p.s, p.g, `p${i}`, p); q.position.set(...p.p); q.rotation.y = p.r || 0; q.scale.setScalar(p.k || 1); for (const f of p.faces || []) q.add(f); o.add(q); if (p.id) ids[p.id] = q; if (p.move) moves.push([q, p.move]); });
  (b.extra || []).forEach(([m, x, y, z, yaw], i) => { const q = new THREE.Group(); if (yaw === 'flat') q.rotation.set(-PI / 2, 0, 0); else q.rotation.y = yaw; q.add(m); q.position.set(x, y, z); o.add(q); if (b.floatExtra) moves.push([q, (w, t, me) => { w.position.y = y + Math.sin(t * 1.4 + i * 2) * 0.18; w.rotation.z = me.hit > 0 ? Math.sin(t * 30 + i) * 0.08 : Math.sin(t * 0.9 + i) * 0.03; }]); });
  const ballO = b.ballS ? put(b.ballS, null, 'ball') : null;
  return { id, def: d, o, moves, ids, ball: ballO };
}
