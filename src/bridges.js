import * as THREE from 'three';
import { surface } from './materials.js';
import { Sculpt, ball, blade, box, cone, cyl, ico, octa, random, rope, roughen, torus, tube } from './shapes.js';
import { TAU, board, chicken, duck, eye, toilet, toiletLid, woodSign } from './toys.js';

/** Gap between two islands and the length of one of the three parts of a bridge. */
export const GAP = 44, PART = GAP / 3;

const L = PART, PI = Math.PI;
const rainbow = ['#ff4b4b', '#ff9a2a', '#ffe03a', '#4fdc5a', '#3ab4ff', '#6a6aff', '#c45aff'];
const FLAT = [PI / 2, 0, 0];          // lays a cylinder along Z
const ACROSS = [0, 0, PI / 2];        // lays a cylinder along X
const keyboard = [['PRES', 'S►F◄', 'TO♥♥', 'CHOP'], ['TREE', 'GOGO', 'BRRR', 'R!!!'], ['ALT+', '+F4=', 'NOPE', 'ESC?']];

/**
 * Every bridge consists of three parts. build(k) makes part k (0..2):
 *   s      solid pieces            g      glowing pieces
 *   parts  pieces that move: { s, g, p, r, move(object, time, bridge) }
 *   keys   pieces that go down under your feet: { s, p, rect: [x0, x1, z0, z1], note, top }
 *   extra  finished objects (signs) with a position
 * The floor is at y = 0 and the part runs from z = 0 to z = PART.
 */
export const BRIDGES = [
  // ------------------------------------------------------------ Planet Earth
  {
    name: 'The Wobbly Bridge', chips: ['#d9a066', '#ff6a5a'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), r = random(k + 5), parts = [];
      for (const x of [-4.6, 0, 4.6]) s.add(cyl(0.34, 0.34, L, 8), '#6b4423', { p: [x, -0.72, L / 2], r: FLAT });
      for (let i = 0; i < 10; i++) {
        const z = 0.74 + i * (L / 10), c = ['#c58a4a', '#b5793c', '#d39b5b', '#a86c34'][Math.floor(r() * 4)];
        s.add(roughen(box(12.8 + r() * 0.9, 0.4, 1.3), 0.08, i + k * 11), c, { p: [(r() - 0.5) * 0.5, -0.2, z], r: [0, (r() - 0.5) * 0.06, 0] });
        for (const x of [-4.6, 4.6]) s.add(cyl(0.09, 0.09, 0.06, 6), '#3b3b44', { p: [x, 0.02, z] });
      }
      const step = L / 3;
      for (const x of [-6.7, 6.7]) for (let i = 0; i < 3; i++) {
        const z = step * (i + 0.5), h = 3.9 + r() * 0.5;
        s.add(cyl(0.34, 0.42, h + 1, 7), '#7a4a24', { p: [x, (h - 1) / 2, z], r: [0, 0, (r() - 0.5) * 0.08] }).add(cone(0.4, 0.7, 7), '#5e3818', { p: [x, h + 0.3, z] });
        for (const y of [1.7, 1.95, 2.2, 3.2]) s.add(torus(0.42, 0.1, 5, 9), '#e8d3a0', { p: [x, y, z], r: FLAT });
        for (const y of [1.95, 3.2]) s.add(rope([x, y, z - step / 2], [x, y, z + step / 2], 0, 0.1), '#e8d3a0');
        if ((i + k) % 2 === 0) {
          const a = x > 0 ? -1 : 1;
          s.add(box(1.7, 0.18, 0.18), '#5e3818', { p: [x + a * 0.8, h - 0.1, z] }).add(cyl(0.03, 0.03, 0.6, 4), '#23232c', { p: [x + a * 1.5, h - 0.45, z] }).add(cone(0.48, 0.42, 6), '#23232c', { p: [x + a * 1.5, h - 0.8, z] }).add(cyl(0.4, 0.4, 0.14, 6), '#23232c', { p: [x + a * 1.5, h - 1.75, z] });
          g.add(cyl(0.3, 0.36, 0.75, 6), '#ffc94a', { p: [x + a * 1.5, h - 1.33, z], top: '#fff3b0' });
        }
      }
      // Little flags over the way, every part has its own string.
      const flags = new Sculpt(); flags.add(rope([-6.7, 4.2, 0], [6.7, 4.2, 0], 1.5, 0.06, 14), '#ffffff');
      for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 11, x = -6.7 + u * 13.4, y = 4.2 - 1.5 * 4 * u * (1 - u) * 0.92; flags.add(blade([[-0.42, 0], [0.42, 0], [0, -0.95]], 0.04, 0), rainbow[i % 7], { p: [x, y, 0] }); }
      parts.push({ s: flags, p: [0, 0, L * 0.5], move: (o, t) => { o.rotation.x = Math.sin(t * 2.2 + k) * 0.16; o.position.y = Math.sin(t * 1.4 + k) * 0.08; } });
      // Somebody sits on the railing.
      if (k === 1) parts.push({ s: chicken(), p: [-6.7, 4.4, step * 1.5], r: 1.2, move: (o, t) => { o.rotation.y = 1.2 + Math.sin(t * 0.9) * 0.9; o.position.y = 4.4 + Math.max(0, Math.sin(t * 5)) * 0.12; } });
      return { s, g, parts, extra: k ? [] : [[woodSign(['MAX. 1 COW', 'AT A TIME'], { w: 4, h: 1.9, y: 2.7 }), 8.6, 0, -2.4]] };
    },
  },
  {
    name: 'Rubber Duck Crossing', chips: ['#ffd21f', '#ffffff'],
    build(k) {
      const s = new Sculpt(), parts = [];
      for (let i = 0; i < 8; i++) s.add(box(12.6, 0.42, L / 8 - 0.14), i % 2 ? '#ffffff' : '#58c0f0', { p: [0, -0.21, (i + 0.5) * (L / 8)] });
      for (const x of [-5.4, 5.4]) s.add(box(0.7, 0.5, L), '#2f7fc0', { p: [x, -0.62, L / 2] });
      for (const x of [-6.5, 6.5]) {
        for (let i = 0; i < 4; i++) s.add(cyl(0.2, 0.2, 2.6, 8), '#ffffff', { p: [x, 1.1, (i + 0.5) * (L / 4)] }).add(ball(0.32, 8, 6), '#ff5a4a', { p: [x, 2.5, (i + 0.5) * (L / 4)] });
        for (let i = 0; i < 4; i++) s.add(rope([x, 2.1, i * (L / 4) - L / 8], [x, 2.1, (i + 1) * (L / 4) - L / 8], 0.5, 0.09), '#ffe9a8');
        const ring = [x * 1.03, 1.3, L * (x > 0 ? 0.5 : 0.25)];
        for (let i = 0; i < 8; i++) s.add(torus(0.85, 0.26, 7, 4, TAU / 8), i % 2 ? '#ffffff' : '#ff5a4a', { p: ring, r: [(i * TAU) / 8, PI / 2, 0] });
      }
      // The ducks carry everything.
      const big = duck({ hat: k === 1 ? 'shower' : k === 2 ? 'captain' : null });
      for (const [x, z] of [[-9.4, L * 0.3], [9.4, L * 0.72]]) parts.push({ s: big, p: [x, -3.2, z], k: 1.45, squeak: true, r: x > 0 ? -0.25 : 0.25, move: (o, t) => { o.position.y = -3.2 + Math.sin(t * 1.5 + x + z) * 0.35; o.rotation.z = Math.sin(t * 1.1 + z) * 0.07; } });
      for (const x of [-3.4, 3.4]) s.join(duck(), { p: [x, -4.6, L / 2], r: [0, x > 0 ? 0.1 : -0.1, 0], s: 1.1 });
      return { s, parts, extra: k ? [] : [[woodSign(['DUCKS ARE', 'ON DUTY'], { w: 4, h: 1.9, y: 2.7 }), 8.8, 0, -2.4]] };
    },
  },
  {
    name: 'Dragon Bone Pass', chips: ['#f4ead0', '#6dff68'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), parts = [], bone = '#f0e6cc', dark = '#cbb98f';
      for (let i = 0; i < 6; i++) {
        const z = (i + 0.5) * (L / 6), w = k === 0 ? 10.6 + i * 0.4 : 12.8;
        s.add(roughen(box(w, 0.7, L / 6 - 0.22), 0.16, i + k * 7), i % 2 ? bone : '#e6dabb', { p: [0, -0.35, z] });
        s.add(cyl(1.0, 1.0, L / 6 - 0.5, 8), dark, { p: [0, -1.1, z], r: FLAT }).add(cone(0.6, 1.7, 5), bone, { p: [0, -2.2, z], r: [PI, 0, 0] });
        for (const x of [-1, 1]) s.add(ball(0.55, 8, 6), bone, { p: [x * (w / 2), -0.2, z], s: [1, 0.85, 1.5] });
      }
      // Ribs reach around the path like giant fingers.
      for (let i = 0; i < 3; i++) for (const x of [-1, 1]) {
        const z = (i + 0.5) * (L / 3), h = k === 0 ? 4 + i * 1.6 : k === 1 ? 8.6 : 8.2 - i * 1.4;
        s.add(tube([[x * 6.2, -0.4, z], [x * 8.4, h * 0.35, z - 0.3], [x * 7.6, h * 0.8, z - 0.2], [x * 3.4, h * 1.12, z + 0.5]], 0.36, 12, 6), bone, { top: '#fffaf0' });
        s.add(cone(0.36, 1.5, 6), '#fffaf0', { p: [x * 2.8, h * 1.13, z + 0.55], r: [0, 0, x * 1.45] });
      }
      for (let i = 0; i < 4; i++) g.add(ico(0.34, 1), '#7dff6a', { p: [(i % 2 ? 1 : -1) * 6.3, 0.75, (i + 0.5) * (L / 4)], s: [0.8, 1.5, 0.8], top: '#e6ffd0' });
      if (k === 0) s.add(tube([[0, -1, 0.4], [-2.5, -3.2, -1.5], [-7, -4.2, 0.5], [-10, -2.6, 4]], 0.7, 14, 6), dark).add(cone(0.7, 2.2, 6), bone, { p: [-10.6, -1.9, 5.2], r: [0.9, 0, 0.5] });
      if (k === 2) {
        // The skull looks down on everybody who walks out of its throat.
        const h = new Sculpt(), e = new Sculpt();
        h.add(roughen(ball(5.2, 14, 9), 0.5, 3), bone, { p: [0, 8.6, 0], s: [1.2, 0.62, 1.0], top: '#fffaf0' }).add(roughen(box(7.4, 2.1, 5.2), 0.5, 8), bone, { p: [0, 7.0, 3.6] });
        for (const x of [-1, 1]) {
          h.add(ball(1.5, 10, 8), '#2a1c2c', { p: [x * 2.9, 8.9, 3.6], s: [1, 0.85, 0.8] }).add(ball(0.42, 8, 6), '#2a1c2c', { p: [x * 0.9, 7.9, 6.1] });
          h.add(tube([[x * 4.6, 10.6, -1], [x * 7.2, 12.6, -2.2], [x * 8.4, 15.4, -1.4], [x * 7.4, 17.4, 0.6]], 0.75, 12, 7), dark, { top: '#fffaf0' }).add(cone(0.75, 1.7, 7), '#fffaf0', { p: [x * 7.1, 18, 1.2], r: [0.7, 0, x * 0.35] });
          e.add(ball(0.75, 10, 8), '#7dff6a', { p: [x * 2.9, 8.9, 4.3], top: '#f2ffe0' });
          for (let i = 0; i < 4; i++) h.add(cone(0.42, 1.7 - i * 0.18, 5), '#fffaf0', { p: [x * (3.4 - i * 0.12), 5.5, 5.4 - i * 1.3], r: [PI, 0, 0] });
        }
        for (const x of [-1.7, 0, 1.7]) h.add(cone(0.42, 1.6, 5), '#fffaf0', { p: [x, 5.4, 6.0], r: [PI, 0, 0] });
        for (const x of [-1, 1]) h.add(tube([[x * 5.4, 7.4, -0.5], [x * 7.4, 4, 0.2], [x * 7.2, 0.4, 2.4]], 0.6, 10, 6), bone);
        parts.push({ s: h, g: e, p: [0, 0, L - 3.4], move: (o, t) => { o.rotation.x = Math.sin(t * 0.8) * 0.025; o.position.y = Math.max(0, Math.sin(t * 0.8)) * 0.25; } });
      }
      return { s, g, parts, extra: k ? [] : [[woodSign(['HE WAS A', 'GOOD DRAGON'], { w: 4.2, h: 1.9, y: 2.7 }), 8.6, 0, -2.4]] };
    },
  },

  // ------------------------------------------------------------ Wonder World
  {
    name: 'The Piano Bridge', chips: ['#ffffff', '#ffd24a'],
    build(k) {
      const s = new Sculpt(), keys = [], g = new Sculpt(), w = L / 7, parts = [];
      s.add(box(13.2, 0.5, L), '#15151f', { p: [0, -1.1, L / 2] });
      for (const x of [-1, 1]) {
        s.add(box(0.9, 1.5, L), '#1b1b28', { p: [x * 6.85, -0.2, L / 2], top: '#34344c' }).add(box(0.95, 0.14, L), '#ffc93a', { p: [x * 6.85, 0.6, L / 2] });
        // Notes on thin legs stand along both sides.
        for (let i = 0; i < 2; i++) {
          const z = L * (0.25 + i * 0.5), y = 2.6 + ((i + k + (x > 0 ? 1 : 0)) % 3) * 0.8, c = ['#ffc93a', '#ff6fae', '#58d8ff'][(i + k) % 3];
          const n = new Sculpt().add(ball(0.72, 12, 8), c, { p: [0, 0, 0], s: [1.15, 0.82, 0.6], r: [0, 0, 0.35], top: '#ffffff' }).add(box(0.18, 2.6, 0.18), c, { p: [0.68, 1.4, 0] }).add(blade([[0, 0], [0.9, -0.5, 1.0, -1.4], [0.6, -0.8, 0, -0.7]], 0.1, 0.03), c, { p: [0.72, 2.7, 0] });
          s.add(cyl(0.07, 0.07, y, 6), '#c8c8d8', { p: [x * 7.0, y / 2, z] });
          parts.push({ s: n, p: [x * 7.0, y + 0.4, z], r: PI, move: (o, t) => { o.position.y = y + 0.4 + Math.abs(Math.sin(t * 2.6 + z + x)) * 0.45; o.rotation.z = Math.sin(t * 2.6 + z) * 0.18; } });
        }
      }
      const white = new Sculpt().add(box(12.5, 0.8, w - 0.12), '#fdfdff', { p: [0, -0.4, 0] }).add(box(12.4, 0.02, w - 0.4), '#f0f2fa', { p: [0, 0.0, 0] });
      const black = new Sculpt().add(box(7.4, 0.5, w * 0.52), '#14141c', { p: [0, 0, 0], top: '#3c3c50' });
      const scale = [0, 2, 4, 5, 7, 9, 11];
      for (let i = 0; i < 7; i++) {
        keys.push({ s: white, name: 'white', p: [0, 0, (i + 0.5) * w], rect: [-6.3, 6.3, i * w, (i + 1) * w], note: k * 12 + scale[i] });
        if (i !== 2 && i !== 6) keys.push({ s: black, name: 'black', p: [2.5, 0.06, (i + 1) * w], rect: [-1.2, 6.3, (i + 1) * w - w * 0.26, (i + 1) * w + w * 0.26], note: k * 12 + scale[i] + 1, top: 1 });
      }
      return { s, g, parts, keys, extra: k ? [] : [[woodSign(['PLEASE DANCE', 'ON THE KEYS'], { w: 4.2, h: 1.9, y: 2.7 }), 8.8, 0, -2.4]] };
    },
  },
  {
    name: 'The Candy Bridge', chips: ['#ff7ab8', '#ffffff'],
    build(k) {
      const s = new Sculpt(), parts = [], r = random(k + 31);
      const nx = 5, nz = 6, dx = 12.8 / nx, dz = L / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = (i - (nx - 1) / 2) * dx, z = (j + 0.5) * dz, bite = k === 1 && (i === 4 && (j === 2 || j === 3));
        if (bite) continue;
        s.add(box(dx - 0.16, 0.7, dz - 0.16), '#6b3a1c', { p: [x, -0.45, z] }).add(box(dx * 0.72, 0.12, dz * 0.72), '#8a5028', { p: [x, -0.06, z], top: '#9b5f34' });
      }
      s.add(box(13, 0.5, L), '#4a2410', { p: [0, -0.95, L / 2] });
      for (const x of [-1, 1]) {
        // Cream runs along the edge and drips down.
        for (let i = 0; i < 9; i++) { const z = (i + 0.5) * (L / 9), d = 0.6 + r() * 1.7; s.add(ball(0.95, 10, 7), '#fff6fb', { p: [x * 6.6, -0.1, z], s: [1, 0.75, 1] }).add(cyl(0.36, 0.2, d, 8), '#ffe3f1', { p: [x * 7.1, -0.5 - d / 2, z] }).add(ball(0.24, 8, 6), '#ffe3f1', { p: [x * 7.1, -0.5 - d, z] }); }
        for (let i = 0; i < 5; i++) s.add(ball(0.42, 10, 7), rainbow[(i * 2 + k) % 7], { p: [x * 6.7, 0.75, (i + 0.5) * (L / 5)], top: '#ffffff' });
      }
      // A striped arch over every part.
      const arch = (z, a, b) => { for (let i = 0; i < 22; i++) { const u0 = (i / 22) * PI, u1 = ((i + 0.5) / 22) * PI, x = -Math.cos((u0 + u1) / 2) * 7.2, y = Math.sin((u0 + u1) / 2) * 7.4; s.add(cyl(0.46, 0.46, 1.12, 9), i % 2 ? a : b, { p: [x, y, z], r: [0, 0, -(u0 + u1) / 2] }); } };
      arch(L * 0.16, '#ffffff', ['#ff3b5b', '#3ac06a', '#3a8aff'][k]);
      s.add(ball(0.9, 12, 8), '#ff3b5b', { p: [-0.9, 7.6, L * 0.16 + 0.5], s: [1.2, 0.8, 0.5], r: [0, 0, 0.4] }).add(ball(0.9, 12, 8), '#ff3b5b', { p: [0.9, 7.6, L * 0.16 + 0.5], s: [1.2, 0.8, 0.5], r: [0, 0, -0.4] }).add(ball(0.5, 10, 7), '#ffffff', { p: [0, 7.6, L * 0.16 + 0.7] });
      for (const [x, z, c] of [[-7.5, L * 0.58, '#ff4f9a'], [7.5, L * 0.5, '#35c7ff'], [-7.5, L * 0.9, '#ffc531'], [7.5, L * 0.86, '#8b5bff']]) {
        s.add(cyl(0.14, 0.14, 4.2, 6), '#fff6e6', { p: [x, 2, z] });
        const p = new Sculpt(); for (let i = 0; i < 5; i++) p.add(cyl(1.5 - i * 0.3, 1.5 - i * 0.3, 0.42 + i * 0.1, 18), i % 2 ? '#ffffff' : c, { r: FLAT });
        parts.push({ s: p, p: [x, 4.9, z], move: (o, t) => { o.rotation.z = t * 1.3 * (x > 0 ? 1 : -1); } });
      }
      if (k === 1) { // a donut that somebody lost
        const d = new Sculpt().add(torus(1.5, 0.75, 10, 20), '#d99a56').add(torus(1.5, 0.78, 8, 20), '#ff7ab8', { p: [0, 0, 0.16], s: [1, 1, 0.9] });
        for (let i = 0; i < 16; i++) { const a = r() * TAU, q = 1.2 + r() * 0.7; d.add(box(0.1, 0.34, 0.1), rainbow[i % 7], { p: [Math.cos(a) * q, Math.sin(a) * q, 0.9], r: [0, 0, r() * 3] }); }
        parts.push({ s: d, p: [5.2, 2.15, L * 0.42], r: -0.9, move: (o, t) => { o.rotation.z = Math.sin(t * 1.2) * 0.25; } });
      }
      return { s, parts, extra: k ? [] : [[woodSign(['DO NOT LICK', 'THE BRIDGE'], { w: 4, h: 1.9, y: 2.7, paint: '#ffd9ea', color: '#8a1a52' }), 9.2, 0, -2.4]] };
    },
  },
  {
    name: 'Carl the Caterpillar', chips: ['#9be84a', '#ff5aa8'],
    build(k) {
      const s = new Sculpt(), parts = [], n = 3, d = L / n;
      for (let i = 0; i < n; i++) {
        const z = (i + 0.5) * d, j = i + k * n, c = j % 2 ? '#7fd63a' : '#a8ee5a';
        const b = new Sculpt().add(ball(1, 20, 13), c, { s: [8.2, 4.6, 3.3], p: [0, 0, 0], top: '#d6ff9a' });
        for (const x of [-1, 1]) {
          b.add(ball(0.75, 10, 7), '#ffe14a', { p: [x * 7.5, 1.3, 0], s: [0.6, 1, 1] }).add(cone(0.34, 1.7, 6), '#4b8f1c', { p: [x * 7.9, 3.3, 0.6], r: [0, 0, -x * 0.5] }).add(ball(0.5, 8, 6), '#ff5aa8', { p: [x * 8.35, 4.2, 0.6] });
        }
        parts.push({ s: b, p: [0, -4.75, z], move: (o, t) => { o.position.y = -4.78 + Math.sin(t * 2.4 - j * 0.9) * 0.1; o.scale.set(1 + Math.sin(t * 2.4 - j * 0.9) * 0.02, 1, 1); } });
        // Every foot wears a sneaker.
        for (const x of [-1, 1]) {
          const f = new Sculpt().add(cyl(0.55, 0.48, 2.6, 8), '#5fae2a', { p: [0, -1.2, 0] }).add(box(1.25, 0.8, 2.1), ['#ff4a5a', '#3a8aff', '#ffc531'][j % 3], { p: [0, -2.7, 0.35] }).add(box(1.35, 0.3, 2.3), '#ffffff', { p: [0, -3.15, 0.38] }).add(box(0.5, 0.1, 0.9), '#ffffff', { p: [0, -2.26, 0.6] });
          parts.push({ s: f, p: [x * 6.4, -6.4, z], move: (o, t) => { const a = Math.sin(t * 2.4 - j * 0.9 + (x > 0 ? PI : 0)); o.rotation.x = a * 0.4; o.position.y = -6.4 + Math.max(0, a) * 0.5; } });
        }
      }
      // A striped blanket keeps the way flat.
      for (let i = 0; i < 12; i++) s.add(box(11.6, 0.3, L / 12), ['#e8395a', '#fff1d6', '#ff9a2a', '#fff1d6'][i % 4], { p: [0, -0.15, (i + 0.5) * (L / 12)] });
      for (const x of [-1, 1]) { s.add(box(0.5, 0.36, L), '#ffc93a', { p: [x * 5.9, -0.15, L / 2] }); for (let i = 0; i < 8; i++) s.add(cone(0.22, 0.9, 5), '#ffc93a', { p: [x * 6.3, -0.75, (i + 0.5) * (L / 8)], r: [PI, 0, x * 0.4] }); }
      if (k === 2) {
        // Carl looks back over his shoulder to see who is walking on him.
        const h = new Sculpt(); h.add(ball(4, 20, 14), '#a8ee5a', { top: '#e2ffb0' });
        for (const x of [-1, 1]) { eye(h, x * 1.6, 1.5, 3.1, 1.25, [x * -0.2, -0.1]); h.add(tube([[x * 1.4, 3.6, 0], [x * 2.0, 5.2, 0.2], [x * 3.1, 6.0, 0.6]], 0.2, 8, 6), '#4b8f1c').add(ball(0.62, 10, 8), '#ff5aa8', { p: [x * 3.3, 6.1, 0.7] }).add(ball(0.62, 10, 8), '#ff9ac8', { p: [x * 2.75, -0.35, 2.8], s: [1, 0.7, 0.5] }); }
        h.add(tube([[-1.5, -0.7, 3.65], [-0.8, -1.5, 3.8], [0.8, -1.5, 3.8], [1.5, -0.7, 3.65]], 0.17, 12, 6), '#3a1a1a').add(box(0.62, 0.6, 0.16), '#ffffff', { p: [0.1, -1.6, 3.78] }).add(cyl(1.5, 2.1, 1.1, 14), '#23232c', { p: [0.4, 4.4, -0.6], r: [0, 0, -0.14] }).add(cyl(2.4, 2.4, 0.2, 16), '#23232c', { p: [0.3, 3.8, -0.6], r: [0, 0, -0.14] }).add(cyl(1.75, 1.9, 0.35, 14), '#e8395a', { p: [0.35, 4.05, -0.6], r: [0, 0, -0.14] });
        s.add(tube([[-4, -4, L - 4], [-9.5, -4.4, L - 2.5], [-12.4, -1, L - 4], [-12.6, 1.6, L - 4.6]], 2.4, 14, 10), '#8fdc42');
        parts.push({ s: h, p: [-12.6, 3.8, L - 4.6], r: 2.45, move: (o, t) => { o.rotation.y = 2.45 + Math.sin(t * 0.7) * 0.35; o.rotation.z = Math.sin(t * 1.3) * 0.09; o.position.y = 3.8 + Math.sin(t * 2.4) * 0.16; } });
      }
      return { s, parts, extra: k ? [] : [[woodSign(['PLEASE WIPE', 'YOUR FEET', '- Carl'], { w: 4, h: 2.3, y: 2.8 }), 9.0, 0, -2.4]] };
    },
  },

  // ------------------------------------------------------------ Meme Land
  {
    name: 'The Hot Dog Bridge', chips: ['#ffcf3a', '#e8401e'],
    build(k) {
      const s = new Sculpt(), parts = [];
      const cap = (x, y, rx, ry, c, top, over) => { s.add(cyl(1, 1, L, 18), c, { p: [x, y, L / 2], r: FLAT, s: [rx, 1, ry], top }); if (k === 0) s.add(ball(1, 18, 10), c, { p: [x, y, 0.02], s: [rx, ry, over], top }); if (k === 2) s.add(ball(1, 18, 10), c, { p: [x, y, L], s: [rx, ry, over], top }); };
      // Bun on both sides, sausage in the middle (its top is flat enough to walk on).
      for (const x of [-1, 1]) cap(x * 6.5, -1.1, 2.1, 2.9, '#d98e3c', '#f2c173', 2);
      s.add(box(10.6, 1.5, L), '#c8481c', { p: [0, -0.75, L / 2], top: '#e2602c' });
      for (const x of [-1, 1]) s.add(cyl(0.75, 0.75, L, 10), '#d8521f', { p: [x * 5.1, -0.75, L / 2], r: FLAT, top: '#e9733c' });
      s.add(cyl(1, 1, L, 18), '#b03c14', { p: [0, -1.4, L / 2], r: FLAT, s: [5.2, 1, 2.6] }).add(box(11, 1.4, L), '#e9b568', { p: [0, -3.6, L / 2] });
      if (k === 0) s.add(cyl(5.3, 5.3, 1.5, 20, 1, false, 0, PI), '#c8481c', { p: [0, -0.75, 0.02], r: [0, PI / 2, 0], s: [1, 1, 0.34], top: '#e2602c' });
      // Grill marks, mustard and salad.
      for (let i = 0; i < 4; i++) s.add(box(9.4, 0.05, 0.4), '#8a2a0c', { p: [0, 0.01, (i + 0.5) * (L / 4)], r: [0, 0.35, 0] });
      const z = []; for (let i = 0; i <= 12; i++) z.push([i % 2 ? 2.6 : -2.6, 0.02, (i / 12) * L]);
      s.add(tube(z, 0.4, 72, 6), '#ffd21f', { s: [1, 0.35, 1], top: '#ffe96a' });
      const r = random(k + 3);
      for (const x of [-1, 1]) for (let i = 0; i < 9; i++) s.add(roughen(ico(0.8, 0), 0.5, i), i % 3 ? '#5fc43a' : '#8fe05a', { p: [x * (5.0 + r() * 0.5), 0.05 + r() * 0.35, (i + 0.5) * (L / 9)], s: [0.9, 0.5, 1] });
      for (let i = 0; i < 3; i++) s.add(cyl(1.0, 1.0, 0.24, 14), '#e8301e', { p: [(i - 1) * 0.6 + (i % 2 ? 5.1 : -5.1), 0.55, (i + 0.5) * (L / 3)], r: [0.4, 0, i % 2 ? 0.7 : -0.7], top: '#ff7a5a' });
      // Toothpicks with olives hold the bun.
      for (const x of [-1, 1]) for (const u of [0.22, 0.78]) {
        s.add(cyl(0.1, 0.1, 6, 6), '#f0d9a8', { p: [x * 7.1, 3.2, L * u] }).add(ball(0.75, 12, 8), '#7aa83a', { p: [x * 7.1, 4.4, L * u], s: [1, 1.15, 1] }).add(ball(0.26, 8, 6), '#e8301e', { p: [x * 7.1, 5.2, L * u] });
        const f = new Sculpt().add(blade([[0, 0], [2.1, -0.15], [1.5, -0.65], [2.1, -1.2], [0, -1.3]], 0.06, 0), ['#ff4a5a', '#3a9aff', '#ffc531'][(k + (x > 0 ? 1 : 0)) % 3]);
        parts.push({ s: f, p: [x * 7.1, 6.6, L * u], r: x > 0 ? 0.3 : PI - 0.3, move: (o, t) => { o.rotation.y = (x > 0 ? 0.3 : PI - 0.3) + Math.sin(t * 3 + u * 9) * 0.3; } });
      }
      if (k === 1) for (const [x, c, b] of [[-10.8, '#e8261a', 'KETCHUP'], [10.8, '#ffc81f', 'MUSTARD']]) {
        s.add(cyl(1.7, 1.9, 6.4, 16), c, { p: [x, -0.4, L / 2] }).add(cyl(0.8, 1.7, 1.1, 16), c, { p: [x, 3.3, L / 2] }).add(cone(0.6, 2.0, 12), '#ffffff', { p: [x, 4.8, L / 2] }).add(cyl(1.74, 1.86, 2.4, 16), '#ffffff', { p: [x, 0, L / 2] });
        s.add(tube([[x, 5.6, L / 2], [x * 0.95, 7.3, L / 2], [x * 0.84, 7.2, L / 2], [x * 0.74, 5.0, L / 2], [x * 0.69, 1.4, L / 2]], 0.26, 16, 6), c); void b;
      }
      return { s, parts, extra: k ? [] : [[woodSign(['1 BRIDGE, PLEASE', 'EXTRA MUSTARD'], { w: 4.6, h: 1.9, y: 2.7, paint: '#fff1c8', color: '#c8301a' }), 10.6, 0, -2.4]] };
    },
  },
  {
    name: 'Toilet Paper Road', chips: ['#ffffff', '#8fd8ff'],
    build(k) {
      const s = new Sculpt(), parts = [], r = random(k + 70);
      const tiles = 4, d = L / tiles;
      for (let i = 0; i < tiles; i++) {
        const z = (i + 0.5) * d;
        s.add(box(12.4, 0.24, d - 0.1), '#ffffff', { p: [0, -0.12, z] });
        for (let j = 0; j < 11; j++) s.add(box(0.6, 0.24, 0.1), '#e3e9f2', { p: [(j - 5) * 1.16, -0.13, (i + 1) * d] });
        // Quilted pattern: little flowers pressed into the paper.
        for (let q = 0; q < 7; q++) { const x = (q - 3) * 1.8, zz = z + (q % 2 ? 0.8 : -0.8); for (let a = 0; a < 5; a++) s.add(cyl(0.19, 0.19, 0.03, 7), '#dbe6f4', { p: [x + Math.cos((a / 5) * TAU) * 0.3, 0.005, zz + Math.sin((a / 5) * TAU) * 0.3] }); }
      }
      for (const x of [-3.6, 3.6]) s.add(cyl(0.3, 0.3, L, 8), '#b8c4d0', { p: [x, -0.55, L / 2], r: FLAT });
      for (const x of [-1, 1]) {
        const z = L * (x > 0 ? 0.32 : 0.68);
        s.join(toilet(), { p: [x * 8.4, -0.9, z], r: [0, -x * PI / 2, 0], s: 1.15 }).add(cyl(0.9, 1.2, 3, 10), '#9fb2c4', { p: [x * 8.4, -2.4, z] });
        // The lids clap whenever they feel like it.
        parts.push({ s: toiletLid(), p: [x * (8.4 + 0.75), 0.98, z], r: -x * PI / 2, k: 1.15, move: (o, t) => { const a = Math.max(0, Math.sin(t * 1.7 + k * 2 + x)); o.rotation.order = 'YXZ'; o.rotation.x = 0.16 - a * 0.0 + (PI / 2 - 0.16) * (1 - Math.min(1, Math.abs(Math.sin(t * 1.1 + k * 1.7 + x * 2)) * 3)); } });
        for (const u of x > 0 ? [0.72, 0.94] : [0.08, 0.3]) s.add(cyl(0.17, 0.17, 3.6, 8), '#d9a066', { p: [x * 6.7, 2.2, L * u] }).add(ball(0.95, 12, 7), '#e8401e', { p: [x * 6.7, 0.1, L * u], s: [1, 0.8, 1], top: '#ff7a4a' }).add(ball(0.27, 8, 6), '#d9a066', { p: [x * 6.7, 4.05, L * u] });
      }
      if (k === 2) { // the huge roll under the far end
        s.add(cyl(4.6, 4.6, 12.2, 26), '#ffffff', { p: [0, -4.72, L - 1.2], r: ACROSS }).add(cyl(4.62, 4.62, 12.0, 26, 1, true), '#eef3fa', { p: [0, -4.72, L - 1.2], r: ACROSS });
        for (const x of [-1, 1]) s.add(cyl(1.7, 1.7, 0.2, 18), '#b98a56', { p: [x * 6.12, -4.72, L - 1.2], r: ACROSS }).add(cyl(1.25, 1.25, 0.24, 18), '#5c4026', { p: [x * 6.14, -4.72, L - 1.2], r: ACROSS });
      }
      if (k === 0) for (let i = 0; i < 4; i++) s.add(box(12.4 - i * 0.5, 0.16, 0.9), '#f4f7fc', { p: [r() * 0.3, -0.3 - i * 0.55, -0.35 - i * 0.22], r: [-0.9, 0, 0.02 * i] });
      return { s, parts, extra: k ? [] : [[woodSign(['ONE WAY', '(2-PLY)'], { w: 3.8, h: 1.9, y: 2.7, paint: '#ffffff', color: '#1f5fa8' }), 9.4, 0, -2.4]] };
    },
  },
  {
    name: 'The Keyboard Bridge', chips: ['#00fff0', '#ff3ad6'],
    build(k) {
      const s = new Sculpt(), keys = [], parts = [];
      s.add(box(14, 0.7, L), '#1b1d28', { p: [0, -1.35, L / 2] });
      for (const x of [-1, 1]) s.add(box(0.8, 1.7, L), '#262a3a', { p: [x * 6.9, -0.6, L / 2], top: '#3a4058' });
      const cols = 4, rows = 4, dx = 12.6 / cols, dz = L / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const ch = [...keyboard[k][j]][i];
        // Read from left to right by somebody who runs towards +Z.
        const x = ((cols - 1) / 2 - i) * dx, z = (j + 0.5) * dz;
        const cap = new Sculpt(), q = new THREE.CylinderGeometry(0.62, 0.72, 0.8, 4, 1); q.rotateY(PI / 4);
        cap.add(q, '#2c3144', { p: [0, -0.4, 0], s: [dx * 1.02, 1, dz * 1.02], top: '#515a7a' });
        keys.push({ s: cap, name: 'cap', p: [x, 0, z], rect: [x - dx / 2, x + dx / 2, z - dz / 2, z + dz / 2], click: true, face: () => {
          const m = board(`key:${ch}`, dx * 0.84, dz * 0.84, (g, w, h) => { g.fillStyle = '#3d4460'; g.fillRect(0, 0, w, h); g.font = `${h * 0.62}px GameFont, sans-serif`; g.fillStyle = '#f4f8ff'; g.fillText(ch, w / 2, h * 0.54); }, { res: 40, lit: 0.5 });
          m.rotation.set(-PI / 2, 0, PI, 'XYZ'); m.position.y = 0.012; return m;
        } });
      }
      // Light of every colour shines out between the keys.
      const under = new Sculpt().add(box(12.9, 0.3, L - 0.1), '#ffffff', { p: [0, -0.86, L / 2] });
      for (const x of [-1, 1]) under.add(box(0.2, 0.24, L), '#ffffff', { p: [x * 6.9, 0.36, L / 2] });
      if (k === 2) s.add(tube([[4, -1, L - 1], [8, -3, L + 1], [11, -6, L - 4], [14, -5, L - 12], [13, -9, L - 20]], 0.45, 30, 7), '#15161f');
      if (k === 1) { // and the mouse that belongs to it
        const m = new Sculpt().add(ball(2.2, 18, 12), '#e8ecf6', { s: [0.85, 0.62, 1.35], top: '#ffffff' }).add(box(0.1, 0.2, 2), '#5a6280', { p: [0, 1.25, 1.2], r: [0.42, 0, 0] }).add(cyl(0.34, 0.34, 0.3, 12), '#00d8ff', { p: [0, 1.3, 1.1], r: ACROSS });
        eye(m, 0.8, 0.9, 2.1, 0.36); eye(m, -0.8, 0.9, 2.1, 0.36); m.add(tube([[0, 0, -2.8], [1.4, 0.2, -4.4], [-0.6, 0, -6], [1.5, -1, -8]], 0.14, 20, 5), '#8a92b0');
        parts.push({ s: m, p: [-11, 0.4, L / 2], r: 1.2, move: (o, t) => { o.position.set(-11 + Math.sin(t * 0.9) * 1.6, 0.4 + Math.sin(t * 2) * 0.25, L / 2 + Math.cos(t * 0.7) * 4); o.rotation.y = 1.2 + Math.sin(t * 0.7) * 0.8; } });
      }
      return { s, rgb: under, parts, keys, extra: k ? [] : [[woodSign(['DO NOT PRESS', 'ALT + F4'], { w: 4.2, h: 1.9, y: 2.7, paint: '#262a3a', color: '#7dfcff' }), 9.2, 0, -2.4]] };
    },
  },

  // ------------------------------------------------------------ World of Blocks
  {
    name: 'The Block Bridge', chips: ['#8f9aa8', '#7be04a'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), r = random(k + 90), u = L / 12, parts = [];
      const block = (x, y, z, c, q = 1) => s.add(box(u * q, u * q, u * q), c, { p: [x * u, (y - 0.5) * u, (z + 0.5) * u] });
      const stone = ['#8f9aa8', '#818c9a', '#9ca7b4', '#78828f', '#6f9a5c'];
      for (let z = 0; z < 12; z++) for (let x = -5; x <= 5; x++) block(x, 0, z, stone[Math.floor(r() * (r() < 0.3 ? 5 : 4))]);
      // A stepped arch below, like everybody builds it.
      for (let z = 0; z < 12; z++) { const h = Math.round(Math.abs(Math.sin(((z + k * 12) / 36) * PI * 3)) * -2 + 3); for (const x of [-4, 4]) for (let y = 1; y <= h; y++) block(x, -y, z, stone[(z + y) % 4]); }
      for (const x of [-6, 6]) for (let z = 0; z < 12; z++) {
        s.add(box(u, u, u), z % 2 ? '#7a5230' : '#86603a', { p: [x * u, -0.1, (z + 0.5) * u] });
        if (z % 4 === 1) { for (let y = 1; y < 3; y++) s.add(box(u * 0.42, u, u * 0.42), '#a97a46', { p: [x * u, y * u, (z + 0.5) * u] }); s.add(box(u * 0.9, u * 0.3, u * 0.9), '#86603a', { p: [x * u, 2.6 * u, (z + 0.5) * u] }); s.add(box(0.22, 0.8, 0.22), '#6b4423', { p: [x * u, 3.1 * u, (z + 0.5) * u] }); g.add(box(0.34, 0.34, 0.34), '#ffe27a', { p: [x * u, 3.55 * u, (z + 0.5) * u], top: '#fffbe0' }); }
        for (const y of [0.95, 1.85]) s.add(box(u * 0.2, u * 0.24, u), '#a97a46', { p: [x * u, y * u, (z + 0.5) * u] });
        if (r() < 0.3) for (let y = 1; y < 2 + r() * 4; y++) s.add(box(0.14, u, u * 0.8), y % 2 ? '#4fb33a' : '#3f9a2e', { p: [x * u + Math.sign(x) * (u / 2 + 0.08), -y * u + 0.4, (z + 0.5) * u] });
      }
      if (k === 1) { s.join(chicken(), { p: [6 * u, 3.0 * u, 7.5 * u], r: [0, -1, 0], s: 1.1 }); }
      if (k === 2) parts.push({ s: new Sculpt().add(box(u * 2, u, u * 2), '#8a5a36', {}).add(box(u * 2.04, u * 0.4, u * 2.04), '#5fc43a', { p: [0, u * 0.42, 0] }).add(box(u * 0.2, u * 0.8, u * 0.2), '#3f9a2e', { p: [0, u, 0] }).add(box(u * 0.5, u * 0.5, u * 0.5), '#ff4f5a', { p: [0, u * 1.5, 0] }).add(box(u * 0.2, u * 0.2, u * 0.54), '#ffe14a', { p: [0, u * 1.5, 0] }), p: [-9.5 * u, 1, 6 * u], move: (o, t) => { o.position.y = 1 + Math.sin(t) * 0.5; } });
      return { s, g, parts, extra: k ? [] : [[woodSign(['THIS TOOK', 'ME 9 HOURS'], { w: 4, h: 1.9, y: 2.7 }), 9.0, 0, -2.4]] };
    },
  },
  {
    name: 'Toy Brick Bridge', chips: ['#ff3b3b', '#ffd21f'],
    build(k) {
      const s = new Sculpt(), r = random(k + 17), parts = [], C = ['#e8261a', '#1f6fe0', '#ffcf1a', '#1faa4a', '#ff7a1a', '#f4f6fa'];
      const brick = (t, x, y, z, nx, nz, c, h = 1.0) => { const u = 1.05; t.add(box(nx * u - 0.05, h, nz * u - 0.05), c, { p: [x, y - h / 2, z] }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) t.add(cyl(0.32, 0.32, 0.2, 9), c, { p: [x + (i - (nx - 1) / 2) * u, y + 0.1, z + (j - (nz - 1) / 2) * u], top: '#ffffff' }); };
      const rows = 7, d = L / rows; let last = -1;
      for (let j = 0; j < rows; j++) {
        const z = (j + 0.5) * d, cut = j % 2 ? [3, 4, 5] : [5, 4, 3]; let x = -6.3;
        for (const n of cut) { let c = Math.floor(r() * 6); if (c === last) c = (c + 1) % 6; last = c; brick(s, x + (n * 1.05) / 2, -0.12, z, n, 2, C[c]); x += n * 1.05; }
      }
      s.add(box(12.6, 0.5, L), '#9aa4b2', { p: [0, -1.4, L / 2] });
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) {
        const z = (i + 0.5) * (L / 3), n = 2 + ((i + k + (x > 0 ? 1 : 0)) % 3);
        for (let y = 0; y < n; y++) brick(s, x * 7.3, 0.9 + y * 1.0, z, 2, 2, C[(i + y * 2 + k) % 6]);
      }
      for (const x of [-1, 1]) s.add(box(0.5, 0.5, L), C[(k + (x > 0 ? 1 : 3)) % 6], { p: [x * 7.3, 0.2, L / 2] });
      if (k === 1) { // a little windmill made of bricks
        for (let y = 0; y < 5; y++) brick(s, -10.6, -2 + y * 1.4, L / 2, 4 - Math.floor(y / 2), 4 - Math.floor(y / 2), y % 2 ? '#f4f6fa' : '#e8261a', 1.4);
        const f = new Sculpt().add(cyl(0.5, 0.5, 0.6, 10), '#ffcf1a', { r: FLAT }); for (let a = 0; a < 4; a++) f.add(box(0.9, 3.4, 0.16), a % 2 ? '#1f6fe0' : '#f4f6fa', { p: [Math.sin((a / 4) * TAU) * 2, Math.cos((a / 4) * TAU) * 2, 0], r: [0, 0, -(a / 4) * TAU] });
        parts.push({ s: f, p: [-9.2, 3.4, L / 2 - 2.0], r: PI, move: (o, t) => { o.rotation.z = t * 1.6; } });
      }
      return { s, parts, extra: k ? [] : [[woodSign(['WEAR SHOES!', 'TRUST ME.'], { w: 4, h: 1.9, y: 2.7, paint: '#ffcf1a', color: '#c8201a' }), 9.6, 0, -2.4]] };
    },
  },
  {
    name: 'The Minecart Line', chips: ['#d9a066', '#b8c4d0'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), parts = [], n = 9, d = L / n, r = random(k + 44);
      for (let i = 0; i < n; i++) s.add(box(12.8, 0.4, d - 0.14), ['#9a6a3a', '#a87644', '#8c5e32'][Math.floor(r() * 3)], { p: [0, -0.2, (i + 0.5) * d] });
      for (const x of [-1, 1]) {
        s.add(box(0.6, 0.8, L), '#6b4423', { p: [x * 5.6, -0.8, L / 2] });
        // Crossed beams below.
        for (let i = 0; i < 2; i++) { const z = (i + 0.5) * (L / 2); s.add(box(0.6, 9, 0.6), '#7a5230', { p: [x * 5.6, -5.2, z] }).add(box(0.4, 9.6, 0.4), '#86603a', { p: [x * 5.6, -5, z + L / 4], r: [0.88, 0, 0] }).add(box(0.4, 9.6, 0.4), '#86603a', { p: [x * 5.6, -5, z + L / 4], r: [-0.88, 0, 0] }); }
        for (let i = 0; i < 3; i++) { const z = (i + 0.5) * (L / 3); s.add(box(0.55, 2.8, 0.55), '#7a5230', { p: [x * 6.7, 1.2, z] }); if (i === 1) g.add(box(0.5, 0.6, 0.5), '#ffd24a', { p: [x * 6.7, 2.95, z], top: '#fffbe0' }); }
        s.add(box(0.3, 0.35, L), '#86603a', { p: [x * 6.7, 2.0, L / 2] }).add(box(0.3, 0.35, L), '#86603a', { p: [x * 6.7, 1.0, L / 2] });
      }
      // Two rails for the player and one track outside for the cart.
      for (const x of [-1.5, 1.5]) s.add(box(0.26, 0.2, L), '#b8c4d0', { p: [x, 0.08, L / 2], top: '#eef3fa' });
      for (let i = 0; i < 7; i++) s.add(box(4.6, 0.14, 0.7), '#5e3818', { p: [0, 0.0, (i + 0.5) * (L / 7)] }).add(box(3.6, 0.3, 0.6), '#5e3818', { p: [-9.6, -0.55, (i + 0.5) * (L / 7)] });
      for (const x of [-10.6, -8.6]) s.add(box(0.24, 0.28, L), '#b8c4d0', { p: [x, -0.28, L / 2] });
      s.add(box(0.5, 0.5, L), '#6b4423', { p: [-9.6, -0.95, L / 2] });
      for (let i = 0; i < 2; i++) s.add(box(4.2, 0.4, 0.5), '#6b4423', { p: [-7.6, -1.1, (i + 0.5) * (L / 2)] });
      if (k === 1) {
        const c = new Sculpt(); c.add(box(2.9, 0.3, 3.8), '#4a5260', { p: [0, 0.6, 0] });
        for (const x of [-1, 1]) c.add(box(0.25, 1.7, 3.8), '#7c8796', { p: [x * 1.4, 1.4, 0], top: '#a8b4c2' }).add(box(2.9, 1.7, 0.25), '#6c7786', { p: [0, 1.4, x * 1.8] });
        for (const x of [-1, 1]) for (const z of [-1.1, 1.1]) c.add(cyl(0.5, 0.5, 0.25, 10), '#23232c', { p: [x * 1.02, 0.25, z], r: ACROSS });
        // One pig on holiday.
        c.add(box(1.5, 1.3, 1.7), '#ffa6b4', { p: [0, 1.7, -0.2] }).add(box(1.4, 1.3, 1.2), '#ffa6b4', { p: [0, 2.8, 0.6] }).add(box(0.7, 0.45, 0.2), '#ff7a90', { p: [0, 2.6, 1.28] }).add(box(1.5, 0.36, 0.2), '#15151c', { p: [0, 3.05, 1.24] }).add(box(1.6, 0.14, 1.4), '#ffcf3a', { p: [0, 3.5, 0.6] }).add(box(1.0, 0.5, 0.9), '#ffcf3a', { p: [0, 3.8, 0.5] });
        for (const x of [-1, 1]) c.add(box(0.12, 0.2, 0.06), '#c8465c', { p: [x * 0.17, 2.6, 1.4] });
        parts.push({ s: c, p: [-9.6, 0, 0], move: (o, t, b) => { const far = b.done >= 3 ? L * 1.35 : L * 0.36, v = Math.sin(t * 0.55); o.position.z = L / 2 + v * far; o.position.y = -0.1 + Math.abs(Math.sin(t * 9)) * 0.05; o.rotation.y += ((Math.cos(t * 0.55) > 0 ? 0 : PI) - o.rotation.y) * 0.08; } });
      }
      if (k === 2) for (const [x, z] of [[5.0, 11.6], [5.0, 9.9], [4.9, 10.8]]) s.add(box(1.6, 1.6, 1.6), '#d8321e', { p: [x + (z === 10.8 ? 0 : 0), z === 10.8 ? 2.4 : 0.8, z] }).add(box(1.64, 0.5, 1.64), '#f6eedc', { p: [x, z === 10.8 ? 2.4 : 0.8, z] });
      return { s, g, parts, extra: k ? [] : [[woodSign(['NEXT TRAIN:', 'MAYBE'], { w: 4, h: 1.9, y: 2.7 }), 9.0, 0, -2.4]] };
    },
  },

  // ------------------------------------------------------------ Magic Land
  {
    name: 'The Book Bridge', chips: ['#b06bff', '#ffd24a'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), parts = [], d = L / 3, C = ['#8a1f3a', '#1f4f8a', '#2f7a3a', '#6a2f9a', '#b5651d', '#1f7a7a', '#a8323a', '#3a3a8a', '#8a6a1f'];
      for (let i = 0; i < 3; i++) {
        const z = (i + 0.5) * d, c = C[k * 3 + i], tilt = [0.0, 0.03, -0.025][i];
        s.add(box(12.9, 0.3, d - 0.16), c, { p: [0, -0.15, z], r: [0, tilt, 0] }).add(box(12.9, 0.3, d - 0.16), c, { p: [0, -1.75, z], r: [0, tilt, 0] }).add(box(12.4, 1.35, d - 0.6), '#f6ecd2', { p: [0.2, -0.95, z], r: [0, tilt, 0] });
        for (let q = 0; q < 4; q++) s.add(box(12.44, 0.05, d - 0.56), '#d9c9a0', { p: [0.2, -0.5 - q * 0.3, z], r: [0, tilt, 0] });
        s.add(cyl(0.85, 0.85, d - 0.18, 10), c, { p: [-6.4, -0.95, z], r: FLAT, s: [0.6, 1, 1.12] });
        // Golden frame on the cover, a ribbon between the pages.
        for (const q of [-1, 1]) s.add(box(11.2, 0.04, 0.16), '#ffc93a', { p: [0, 0.015, z + q * (d / 2 - 0.55)] }).add(box(0.16, 0.04, d - 1.1), '#ffc93a', { p: [q * 5.6, 0.015, z] }).add(octa(0.5), '#ffc93a', { p: [q * 4.7, 0.0, z], s: [1, 0.1, 1] });
        s.add(torus(1.0, 0.1, 5, 18), '#ffc93a', { p: [0, 0.01, z], r: FLAT, s: [1, 1, 0.3] }).add(cone(0.62, 0.04, 3 + ((i + k) % 3)), '#ffe58a', { p: [0, 0.03, z] }).add(box(0.5, 0.06, 2.1), '#ff4f5a', { p: [6.9, -1.1, z + 0.7], r: [0, 0, -0.7] });
      }
      // Candles float beside the way.
      for (const x of [-1, 1]) for (let i = 0; i < 2; i++) {
        const z = L * (0.25 + i * 0.5), y = 2.2 + ((i + k) % 2) * 1.1, c = new Sculpt().add(cyl(0.34, 0.38, 1.5, 10), '#fff6e0', { top: '#ffffff' }).add(ball(0.2, 8, 6), '#fff6e0', { p: [0.3, 0.4, 0.15], s: [0.8, 1.6, 0.8] }).add(cyl(0.7, 0.4, 0.22, 10), '#c8962a', { p: [0, -0.8, 0] });
        parts.push({ s: c, g: new Sculpt().add(ball(0.26, 8, 6), '#ffb53a', { p: [0, 1.15, 0], s: [0.8, 1.9, 0.8], top: '#fffbe0' }), p: [x * 7.4, y, z], move: (o, t) => { o.position.y = y + Math.sin(t * 1.3 + z + x) * 0.35; } });
      }
      // Books that learned to fly.
      const wing = (c) => new Sculpt().add(box(1.7, 0.1, 2.2), c, { p: [0.85, 0, 0] }).add(box(1.5, 0.16, 2.0), '#fffaf0', { p: [0.8, 0.12, 0] });
      const bx = k % 2 ? 11 : -11;
      for (const q of [1, -1]) parts.push({ s: wing(C[(k * 2 + 1) % 9]), p: [bx, 3, L / 2], mirror: q < 0, move: (o, t) => { const a = t * 0.8 + k * 2; o.position.set(bx + Math.sin(a) * 2.2, 3.4 + Math.sin(a * 1.7) * 0.9, L / 2 + Math.cos(a) * 4.5); o.rotation.y = a + PI / 2; o.rotation.order = 'YXZ'; o.rotation.z = q * (0.35 + Math.sin(t * 7 + k) * 0.55); } });
      return { s, g, parts, extra: k ? [] : [[woodSign(['SHHH!', 'BRIDGE IS READING'], { w: 4.8, h: 1.9, y: 2.7 }), 9.2, 0, -2.4]] };
    },
  },
  {
    name: 'The Rainbow Bridge', chips: ['#ffe03a', '#ff6fd0'],
    build(k) {
      const s = new Sculpt(), g = new Sculpt(), keys = [], parts = [], w = 12.6 / 7, r = random(k + 61), n = 4, d = L / n;
      for (let i = 0; i < 7; i++) for (let j = 0; j < n; j++) {
        const x = (i - 3) * w, z = (j + 0.5) * d;
        keys.push({ s: new Sculpt().add(box(w - 0.07, 0.6, d - 0.07), rainbow[i], { p: [0, -0.3, 0] }), name: `bow${i}`, p: [x, 0, z], rect: [x - w / 2, x + w / 2, z - d / 2, z + d / 2], chime: i + j, glow: true });
      }
      s.add(box(12.4, 0.2, L), '#ffffff', { p: [0, -0.75, L / 2] });
      for (const x of [-1, 1]) {
        for (let i = 0; i < 7; i++) { const q = 1.3 + r() * 0.9; s.add(ico(q, 2), i % 3 ? '#ffffff' : '#e6eeff', { p: [x * (7.3 + r() * 0.7), -0.8 + r() * 0.4, (i + 0.5) * (L / 7)], s: [1, 0.75, 1.1], top: '#ffffff' }); }
        for (let i = 0; i < 2; i++) {
          const z = L * (0.25 + i * 0.5), y = 3.4; s.add(cyl(0.11, 0.11, 3.4, 6), '#ffffff', { p: [x * 7.2, 1.7, z] });
          const pts = []; for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU + PI / 2, e = q % 2 ? 0.42 : 1; pts.push([Math.cos(a) * e, Math.sin(a) * e]); }
          parts.push({ g: new Sculpt().add(blade(pts, 0.2, 0.1), rainbow[(i * 2 + k + (x > 0 ? 3 : 0)) % 7], { top: '#ffffff' }), p: [x * 7.2, y + 0.8, z], move: (o, t) => { o.rotation.y = t * 1.5 + z; o.position.y = y + 0.8 + Math.sin(t * 2 + z) * 0.15; } });
        }
      }
      if (k === 1) { // a cloud that is in love with the view
        const c = new Sculpt(); for (const [x, y, q] of [[0, 0, 2.2], [2, -0.3, 1.6], [-2, -0.3, 1.7], [0.8, 1.1, 1.5], [-0.9, 0.9, 1.4]]) c.add(ico(q, 2), '#ffffff', { p: [x, y, 0], s: [1, 0.85, 0.9] });
        for (const x of [-1, 1]) c.add(ball(0.22, 8, 6), '#23232c', { p: [x * 0.75, 0.25, 1.98], s: [1, 1.4, 1] }).add(ball(0.34, 8, 6), '#ffb0cc', { p: [x * 1.35, -0.3, 1.8], s: [1, 0.6, 0.5] }); c.add(tube([[-0.4, -0.25, 2.05], [0, -0.5, 2.1], [0.4, -0.25, 2.05]], 0.07, 8, 5), '#23232c');
        parts.push({ s: c, p: [10.5, 2.5, L / 2], r: -PI / 2, move: (o, t) => { o.position.y = 2.5 + Math.sin(t * 0.9) * 0.6; o.rotation.z = Math.sin(t * 0.6) * 0.1; } });
      }
      if (k === 2) { // the pot of gold at the end
        s.add(ball(1.9, 16, 11), '#2a2a38', { p: [9.4, 0.4, L - 1.6], s: [1, 0.9, 1], top: '#4a4a60' }).add(torus(1.5, 0.28, 8, 18), '#23232f', { p: [9.4, 1.75, L - 1.6], r: FLAT }); for (let i = 0; i < 20; i++) { const a = r() * TAU, q = r() * 1.3; g.add(cyl(0.36, 0.36, 0.12, 10), '#ffc81f', { p: [9.4 + Math.cos(a) * q, 1.95 + r() * 0.5, L - 1.6 + Math.sin(a) * q], r: [r(), 0, r()], top: '#fff3a0' }); }
        s.add(ico(2.4, 2), '#ffffff', { p: [9.4, -2.0, L - 1.6], s: [1.3, 0.6, 1.1] });
      }
      return { s, g, parts, keys, extra: k ? [] : [[woodSign(['GOLD AT THE END', '(PROBABLY)'], { w: 4.6, h: 1.9, y: 2.7, paint: '#fff6fb', color: rainbow }), 9.6, 0, -2.4]] };
    },
  },
  {
    name: 'Dennis the Dragon', chips: ['#3ae0a0', '#ff7a12'],
    build(k) {
      const s = new Sculpt(), parts = [], g = new Sculpt(), n = 5, d = L / n, A = '#1fa87a', B = '#38cf98', belly = '#ffe6a0';
      for (let i = 0; i < n; i++) {
        const z = (i + 0.5) * d, j = i + k * n, w = k === 0 ? 6.6 + Math.min(2, i * 0.5) : 8.4 - (k === 2 ? i * 0.2 : 0);
        s.add(ball(1, 18, 10), j % 2 ? A : B, { p: [0, -3.9, z], s: [w, 4.1, d * 0.78] }).add(ball(1, 16, 8), belly, { p: [0, -4.8, z], s: [w * 0.82, 3.9, d * 0.7] });
        for (const x of [-1, 1]) {
          // Spikes along both sides, scales in between.
          s.add(cone(0.8, 2.3, 5), '#ff8a1a', { p: [x * 6.7, 0.75, z], r: [-0.25, 0, -x * 0.35], top: '#ffe03a' });
          for (let q = 0; q < 2; q++) s.add(cone(0.95, 0.5, 6), q ? A : '#157f5c', { p: [x * (7.1 + q * 0.6), -1.5 - q * 1.2, z + (q ? 0.7 : -0.4)], r: [0.2, 0, -x * (1.1 + q * 0.2)] });
        }
      }
      for (let i = 0; i < 12; i++) s.add(box(11.4, 0.3, L / 12), ['#b5243c', '#ffd24a', '#b5243c', '#8a1a30'][i % 4], { p: [0, -0.15, (i + 0.5) * (L / 12)] });
      for (const x of [-1, 1]) for (let i = 0; i < 9; i++) s.add(cone(0.2, 0.8, 5), '#ffd24a', { p: [x * 5.9, -0.6, (i + 0.5) * (L / 9)], r: [PI, 0, x * 0.5] });
      if (k === 0) {
        const t = new Sculpt().add(tube([[0, 0, 0], [3, -0.6, -2.5], [7.5, 0.6, -3.5], [11, 3.2, -1.5], [12.2, 6, 1]], 1.35, 22, 9), A).add(blade([[-1.6, 0], [0, 2.8], [1.6, 0], [0, -0.8]], 0.4, 0.15), '#ff8a1a', { p: [12.3, 7, 1.4], r: [0.3, 0.6, 0], top: '#ffe03a' });
        parts.push({ s: t, p: [2.5, -4, 1.2], move: (o, q) => { o.rotation.y = Math.sin(q * 1.1) * 0.12; o.rotation.z = Math.sin(q * 0.8) * 0.05; } });
      }
      if (k === 1) for (const x of [-1, 1]) {
        const w = new Sculpt().add(blade([[0, 0.6], [5, 4.2, 10.5, 4.6], [14.5, 3.0], [12.6, 1.2, 13.0, -1.2], [10.4, -0.3, 9.4, -2.2], [7.2, -0.8, 5.6, -2.8], [3.8, -1.0, 0, -1.8]], 0.12, 0.05), '#ff9a3a', { r: [-PI / 2, 0, 0], top: '#ffd27a' });
        w.add(tube([[0, 0.1, -0.6], [5, 0.25, -3.7], [10.5, 0.2, -4.6], [14.5, 0.1, -3.0]], 0.42, 14, 6), A); for (const [a, b] of [[12.8, 1.1], [9.4, 2.1], [5.6, 2.7]]) w.add(tube([[4.5, 0.2, -3.2], [(4.5 + a) / 2, 0.2, (b - 3.2) / 2 - 0.4], [a, 0.1, b]], 0.18, 8, 5), A);
        parts.push({ s: w, p: [x * 7.4, -1.4, L * 0.55], mirror: x < 0, move: (o, t) => { o.rotation.z = x * (0.22 + Math.sin(t * 1.9) * 0.4); } });
      }
      if (k === 2) {
        const h = new Sculpt(), e = new Sculpt();
        h.add(ball(2.6, 16, 11), B, { s: [1.1, 0.9, 1.15], top: '#7df0c4' }).add(roughen(box(3.6, 1.7, 3.4), 0.2, 4), B, { p: [0, -0.35, 2.9] }).add(box(3.2, 0.7, 3.2), belly, { p: [0, -1.5, 2.5], r: [0.16, 0, 0] });
        for (const x of [-1, 1]) { eye(h, x * 1.5, 1.4, 1.75, 0.95, [0, -0.2], '#fff6c8'); h.add(box(1.5, 0.35, 0.5), A, { p: [x * 1.5, 2.2, 2.2], r: [0, 0, x * 0.35] }).add(tube([[x * 1.4, 1.7, -1], [x * 2.4, 3.6, -2], [x * 2.1, 4.9, -2.9]], 0.42, 8, 6), '#ffe6a0').add(ball(0.32, 8, 6), '#157f5c', { p: [x * 0.8, 0.55, 4.6] }).add(cone(0.24, 0.7, 5), '#ffffff', { p: [x * 1.5, -1.2, 4.2], r: [PI, 0, 0] }).add(blade([[0, 0], [2.2, 1.3], [1.9, 0], [2.4, -1.0], [0, -0.8]], 0.12, 0.05), '#ff9a3a', { p: [x * 2.5, 0.3, -0.4], s: [x, 1, 1], r: [0, x * 0.5, 0] }); }
        s.add(tube([[4, -4, L - 3.5], [10, -4, L - 1], [13.4, 0, L - 3.4], [12.6, 4.6, L - 4.4]], 2.0, 18, 10), A, { top: B }); void e;
        parts.push({ s: h, p: [12.6, 6, L - 4.6], r: -2.4, breath: true, move: (o, t) => { o.rotation.y = -2.4 + Math.sin(t * 0.6) * 0.5; o.rotation.x = Math.sin(t * 0.9) * 0.12; o.position.y = 6 + Math.sin(t * 1.4) * 0.3; } });
      }
      return { s, g, parts, extra: k ? [] : [[woodSign(['HIS NAME', 'IS DENNIS'], { w: 4, h: 1.9, y: 2.7 }), 9.6, 0, -2.4]] };
    },
  },
];

// ------------------------------------------------------------ putting a part together
const built = {};
const geo = (key, sculpt) => (built[key] ||= sculpt.build());
const solid = () => surface({ tinted: true });
const shine = () => surface({ tinted: true, lit: 0.25, glow: [0.22, 0.2, 0.16] });

/** Builds part k of bridge number n, once as the real thing and once as the pale outline that shows what is still missing. */
export function makePart(n, k) {
  const b = BRIDGES[n].build(k), id = `${n}-${k}`, real = new THREE.Group(), moves = [], keys = [], all = new Sculpt();
  const put = (s, g, key, at) => {
    const o = new THREE.Group();
    if (s) { o.add(new THREE.Mesh(geo(`${key}s`, s), solid())); }
    if (g?.list.length) o.add(new THREE.Mesh(geo(`${key}g`, g), shine()));
    if (at) at.add(o);
    return o;
  };
  put(b.s, b.g, id, real); all.join(b.s); if (b.g?.list.length) all.join(b.g);
  if (b.rgb) { real.add(new THREE.Mesh(geo(`${id}rgb`, b.rgb), surface({ skin: 5, lit: 0, color: [0.5, 0.7, 0.9, 1] }))); all.join(b.rgb); }
  (b.parts || []).forEach((p, i) => {
    const o = put(p.s, p.g, `${id}p${i}`, real), q = (p.k || 1);
    o.position.set(...p.p); o.rotation.y = p.r || 0; o.scale.set(p.mirror ? -q : q, q, q);
    for (const m of o.children) if (p.mirror) m.material.side = THREE.DoubleSide;
    if (p.s) all.join(p.s, { p: p.p, r: [0, p.r || 0, 0], s: [p.mirror ? -q : q, q, q] });
    moves.push({ o, ...p });
  });
  for (const q of b.keys || []) {
    const o = new THREE.Group(), m = new THREE.Mesh(geo(`key${n}${q.name}`, q.s), q.glow ? surface({ tinted: true, lit: 0.55, glow: [0.12, 0.12, 0.12] }) : solid());
    o.add(m); if (q.face) o.add(q.face()); o.position.set(...q.p); real.add(o);
    all.join(q.s, { p: q.p });
    keys.push({ ...q, o, y: q.p[1], down: 0, on: false });
  }
  const ghost = new THREE.Mesh(geo(`${id}ghost`, all), surface({ color: [1, 1, 1, 0.3], transparent: true, lit: 0.8 }));
  ghost.material.depthWrite = true; ghost.renderOrder = 3;
  const extra = (b.extra || []).map(([o, x, y, z]) => { o.position.set(x, y, z); o.rotation.y = PI; return o; });
  return { real, ghost, moves, keys, extra };
}
