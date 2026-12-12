import * as THREE from 'three';
import { geometries, textures } from './assets.js';
import { surface } from './materials.js';
import { Sculpt, box, cone, cyl, ico, octa, random, roughen, torus } from './shapes.js';

const TAU = Math.PI * 2;

/**
 * New trees. They appear rarely between the normal ones.
 * hp and cups are multiples of the normal tree of the same place, gift is the bonus for felling it.
 */
export const SPECIAL = {
  sakura: {
    name: 'Sakura Tree', hp: 1.5, cups: 4, chips: ['#ffd1e6', '#ff9cc6'], gift: 'petals', note: 'Petal storm!',
    build() {
      const r = random(5), s = new Sculpt(), g = new Sculpt();
      s.add(roughen(cyl(0.55, 1.05, 5, 7), 0.2, 2), '#5d3a3a', { p: [0, 2.4, 0], r: [0, 0, 0.08] });
      [[2.2, 6.2, 0.4, -0.9], [-2.1, 6.4, 0.6, 0.85], [0.4, 6.6, -2.0, 0.1]].forEach(([x, y, z, t]) => s.add(cyl(0.22, 0.5, 3.6, 6), '#6b4444', { p: [x * 0.5 - 0.2, y - 0.8, z * 0.5], r: [z ? -z * 0.25 : 0, 0, t] }));
      [[0, 9.2, 0, 3.1], [2.9, 7.9, 0.6, 2.3], [-2.9, 8.2, 0.7, 2.4], [0.6, 8.0, -2.8, 2.3], [-0.5, 7.8, 2.6, 2.1], [1.2, 11.2, -0.4, 1.9]].forEach(([x, y, z, q], i) =>
        s.add(roughen(ico(q, 1), 0.55, i + 3), ['#ff9cc6', '#ffb6d6', '#ffa8cf'][i % 3], { p: [x, y, z], s: [1, 0.78, 1], top: '#ffeaf4' }));
      for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 2 + r() * 3; s.add(ico(0.13, 0), '#ffd1e6', { p: [Math.cos(a) * d, 0.08, Math.sin(a) * d], s: [1, 0.3, 1] }); }
      g.add(ico(0.28, 1), '#fff6fb', { p: [1.4, 7.0, 2.6] });
      return { solid: s, sway: 0.012 };
    },
  },
  crystal: {
    name: 'Crystal Tree', hp: 2, cups: 6, chips: ['#bdf3ff', '#7a5cff'], gift: 'cups', note: 'x6 trophies!',
    build() {
      const r = random(11), s = new Sculpt(), g = new Sculpt();
      s.add(roughen(cyl(0.6, 1.15, 5.4, 6), 0.3, 4), '#3a3560', { p: [0, 2.6, 0], top: '#6a5fb0' });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.add(cone(0.35, 1.5, 5), '#4c4580', { p: [Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1], r: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] }); }
      const shard = (x, y, z, h, w, rx, rz, c, t) => g.add(octa(1), c, { p: [x, y, z], s: [w, h, w], r: [rx, r() * 3, rz], top: t });
      shard(0, 9.4, 0, 4.2, 1.25, 0, 0, '#5ad1ff', '#e6fbff');
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; shard(Math.cos(a) * 2.0, 7.0 + (i % 2), Math.sin(a) * 2.0, 2.7, 0.85, Math.sin(a) * 0.7, -Math.cos(a) * 0.7, i % 2 ? '#7a5cff' : '#45c4ff', '#f0e9ff'); }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.4; shard(Math.cos(a) * 2.5, 5.2, Math.sin(a) * 2.5, 1.6, 0.5, Math.sin(a) * 1.1, -Math.cos(a) * 1.1, '#9d7bff', '#d6f7ff'); }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.7; shard(Math.cos(a) * 2.4, 0.5, Math.sin(a) * 2.4, 0.9, 0.3, 0.2, 0.2, '#5ad1ff', '#ffffff'); }
      return { solid: s, glow: g, glowColor: [0.1, 0.22, 0.34], rim: [0.6, 0.85, 1] };
    },
  },
  lava: {
    name: 'Lava Tree', hp: 2, cups: 5, chips: ['#ffb03a', '#ff3a08'], gift: 'power', note: 'Double damage for 15 s!',
    build() {
      const s = new Sculpt(), g = new Sculpt();
      s.add(roughen(cyl(0.6, 1.3, 6, 7), 0.4, 9), '#231a1c', { p: [0, 2.8, 0], top: '#3a2a2a' });
      [[2.0, 6.6, 0, -0.9], [-2.0, 7.2, 0.4, 0.85], [0.2, 7.2, 1.8, 0], [0.1, 6.8, -1.9, 0]].forEach(([x, y, z, t]) => s.add(cyl(0.2, 0.5, 4, 6), '#2b1f20', { p: [x * 0.6, y - 0.7, z * 0.6], r: [z * 0.45, 0, t] }));
      [[0, 10, 0, 2.5], [2.9, 8.5, 0.2, 1.75], [-3.0, 9.0, 0.6, 1.85], [0.3, 8.7, 2.9, 1.7], [0.2, 8.3, -3.0, 1.7]].forEach(([x, y, z, q], i) => {
        g.add(roughen(ico(q * 0.9, 1), 0.3, i + 20), '#ff4a08', { p: [x, y, z], top: '#ffd24a' });
        const b = random(i + 40);
        for (let k = 0; k < 9; k++) { const a = b() * TAU, e = Math.acos(b() * 1.9 - 0.95); s.add(roughen(ico(q * 0.5, 0), 0.25, k), '#2a1a1a', { p: [x + Math.sin(e) * Math.cos(a) * q * 0.72, y + Math.cos(e) * q * 0.72, z + Math.sin(e) * Math.sin(a) * q * 0.72] }); }
      });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(box(0.14, 2.6, 0.14), '#ff7a12', { p: [Math.cos(a) * 1.02, 1.5 + (i % 2) * 1.6, Math.sin(a) * 1.02], r: [0.15, a, 0.12] }); }
      g.add(new THREE.CircleGeometry(2.6, 9), '#ff5a12', { p: [0, 0.06, 0], r: [-Math.PI / 2, 0, 0] });
      return { solid: s, glow: g, glowColor: [0.45, 0.12, 0], rim: [0.55, 0.15, 0] };
    },
  },
  candy: {
    name: 'Candy Tree', hp: 1.4, cups: 4, chips: ['#ff7ab8', '#7dfcff'], gift: 'speed', note: 'Sugar rush for 15 s!',
    build() {
      const s = new Sculpt();
      for (let i = 0; i < 12; i++) s.add(cyl(0.72, 0.72, 0.52, 12), i % 2 ? '#ffffff' : '#ff3b6b', { p: [Math.sin(i * 0.25) * 0.18, 0.26 + i * 0.52, 0], r: [0.16, 0, 0.1] });
      const lolly = (x, y, z, q, a, b, ry) => {
        s.add(cyl(0.12, 0.12, 3, 6), '#fff6e6', { p: [x * 0.6, y - q * 0.9, z * 0.6], r: [z * 0.22, 0, -x * 0.22] });
        for (let k = 0; k < 4; k++) s.add(cyl(q * (1 - k * 0.24), q * (1 - k * 0.24), 0.55 + k * 0.12, 18), k % 2 ? b : a, { p: [x, y, z], r: [Math.PI / 2, 0, ry] });
      };
      lolly(0, 10.2, 0, 2.6, '#ff4f9a', '#ffffff', 0); lolly(3.0, 8.0, 0.5, 1.7, '#35c7ff', '#ffffff', 0.5); lolly(-3.0, 8.4, 0.3, 1.8, '#ffc531', '#ffffff', -0.5);
      lolly(0.6, 7.4, 2.7, 1.4, '#7be04a', '#ffffff', 0.1); lolly(-0.4, 7.6, -2.7, 1.5, '#b06bff', '#ffffff', -0.1);
      ['#ff4f9a', '#35c7ff', '#ffc531', '#7be04a', '#b06bff', '#ff8a2a'].forEach((c, i) => { const a = (i / 6) * TAU; s.add(ico(0.5, 1), c, { p: [Math.cos(a) * 2.1, 0.35, Math.sin(a) * 2.1], s: [1, 0.8, 1], top: '#ffffff' }); });
      return { solid: s, sway: 0.004 };
    },
  },
  mushroom: {
    name: 'Glow Shroom', hp: 1.6, cups: 4, chips: ['#7dffd8', '#b06bff'], gift: 'bounce', note: 'Moon jumps for 15 s!',
    build() {
      const s = new Sculpt(), g = new Sculpt();
      const shroom = (x, z, h, q, c, t) => {
        s.add(roughen(cyl(q * 0.2, q * 0.34, h, 8), 0.12, 3), '#e8e0ff', { p: [x, h / 2, z], top: '#ffffff' });
        s.add(new THREE.SphereGeometry(q, 14, 7, 0, TAU, 0, Math.PI * 0.52), c, { p: [x, h - q * 0.1, z], s: [1, 0.72, 1], top: t });
        g.add(cyl(q * 0.93, q * 0.5, q * 0.2, 14), '#7dffd8', { p: [x, h - q * 0.16, z] });
        const r = random(Math.round(q * 10));
        for (let i = 0; i < 9; i++) { const a = r() * TAU, e = 0.25 + r() * 1.0; g.add(ico(q * (0.08 + r() * 0.07), 1), '#aaffea', { p: [x + Math.sin(e) * Math.cos(a) * q, h - q * 0.1 + Math.cos(e) * q * 0.72, z + Math.sin(e) * Math.sin(a) * q], s: [1, 0.7, 1] }); }
      };
      shroom(0, 0, 8.2, 4.2, '#5a23c8', '#c07bff'); shroom(3.4, 1.4, 4.0, 1.7, '#1f6fd6', '#7ad6ff'); shroom(-3.0, 2.2, 3.2, 1.4, '#c8239a', '#ff9ae0'); shroom(-1.6, -3.0, 2.4, 1.1, '#1f6fd6', '#7ad6ff');
      return { solid: s, glow: g, glowColor: [0.2, 0.5, 0.4], rim: [0.2, 0.1, 0.45], sway: 0.006 };
    },
  },
  cloud: {
    name: 'Storm Tree', hp: 1.8, cups: 5, chips: ['#ffffff', '#9ad6ff'], gift: 'lightning', note: 'Lightning strikes the trees around you!',
    build() {
      const s = new Sculpt(), g = new Sculpt();
      s.add(roughen(cyl(0.5, 1.0, 6.6, 7), 0.2, 8), '#6c7ba8', { p: [0, 3.2, 0], top: '#aebbe0' });
      [[0, 10, 0, 2.7], [2.6, 8.9, 0.4, 2.0], [-2.7, 9.1, 0.2, 2.1], [0.5, 8.7, 2.3, 1.9], [-0.3, 8.9, -2.4, 1.9], [1.5, 11.0, -0.8, 1.7], [-1.5, 11.1, 0.8, 1.6]].forEach(([x, y, z, q], i) => s.add(ico(q, 2), i % 3 ? '#b9c8ea' : '#9fb2dd', { p: [x, y, z], s: [1, 0.8, 1], top: '#ffffff' }));
      const bolt = [[0.0, 0.9], [0.35, 0.2], [0.05, 0.2], [0.3, -0.9], [-0.35, 0.0], [-0.02, 0.0], [-0.25, 0.9]];
      const shape = new THREE.Shape(bolt.map((p) => new THREE.Vector2(...p)));
      const bg = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
      [[2.0, 6.0, 1.2, 0.5], [-2.1, 6.2, 0.6, -0.6], [0.2, 5.7, -2.1, 2.9], [0.4, 6.3, 2.5, 0.1]].forEach(([x, y, z, r]) => g.add(bg, '#fff27a', { p: [x, y, z], r: [0, r, 0.1], s: 1.35 }));
      return { solid: s, glow: g, glowColor: [0.35, 0.3, 0.05], rim: [0.25, 0.4, 0.7], sway: 0.006 };
    },
  },
  holo: {
    name: 'Hologram Tree', hp: 2.4, cups: 9, chips: ['#00fff0', '#ff00c8'], gift: 'cups', note: 'x9 trophies!',
    build() {
      const s = new Sculpt(), g = new Sculpt();
      s.add(cyl(2.1, 2.4, 0.5, 8), '#1b1b2e', { p: [0, 0.25, 0], top: '#34345a' }).add(cyl(0.35, 0.5, 4, 6), '#2a2a48', { p: [0, 2, 0] });
      const ring = (q, y, c) => g.add(torus(q, 0.09, 4, 6), c, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
      const tier = (y0, y1, q, c) => {
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = new THREE.Vector3(Math.cos(a) * q, y0, Math.sin(a) * q), t = new THREE.Vector3(0, y1, 0), d = t.clone().sub(b), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.add(cyl(0.07, 0.09, d.length(), 4), c, { p: b.add(t).multiplyScalar(0.5).toArray(), r: [e.x, e.y, e.z] }); }
        ring(q, y0, c);
      };
      tier(4, 8.4, 3.7, '#00fff0'); tier(6.8, 11, 2.9, '#ff3ad6'); tier(9.4, 13.6, 2.0, '#00fff0');
      ring(2.0, 0.55, '#ff3ad6'); g.add(octa(0.55), '#ffffff', { p: [0, 14.4, 0], s: [0.8, 1.4, 0.8] });
      return { solid: s, glow: g, glowColor: [0.25, 0.35, 0.4], rim: [0, 0.4, 0.5] };
    },
  },
};

const cache = {};

/** Geometry and material list of a tree: an original model or one of the new ones. rest: for trees that only stand around. */
export function treeParts(def, rest = false) {
  const holes = !rest;
  if (def.special) {
    const c = (cache[def.special] ||= (() => {
      const b = SPECIAL[def.special].build();
      const list = [[b.solid.build(), { tinted: true, rim: b.rim, sway: b.sway }]];
      if (b.glow) list.push([b.glow.build(), { tinted: true, lit: 0.35, glow: b.glowColor, rim: b.rim, sway: b.sway, side: THREE.DoubleSide }]);
      return list;
    })());
    return c.map(([g, o]) => [g, surface({ ...o, holes })]);
  }
  return [[geometries[def.mesh], surface({ map: textures[def.tex], holes })]];
}
