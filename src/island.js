import * as THREE from 'three';
import { surface } from './materials.js';
import { Sculpt, ball, box, cone, cyl, ico, octa, random, roughen, tube } from './shapes.js';
import { TAU } from './toys.js';
import { q } from './quality.js';

const PI = Math.PI;
/** Rock under the island, things along its edge and plants on it, one line per area. */
const STYLE = [
  { rock: ['#6b4423', '#8a94a3'], edge: 'fence', plant: 'grass', leaf: ['#1fae36', '#5fe06a'], bloom: ['#ffffff', '#ffe14a', '#ff7ab8'] },
  { rock: ['#a9c6da', '#6d8bb0'], edge: 'snow', plant: 'snow', leaf: ['#ffffff', '#e2f2ff'], bloom: ['#8fd8ff', '#ffffff'] },
  { rock: ['#c99a5a', '#8a6a42'], edge: 'shell', plant: 'grass', leaf: ['#2fc028', '#a8f05a'], bloom: ['#ff6a3a', '#ffd21f', '#ff4fa0'] },
  { rock: ['#5a3490', '#37205e'], edge: 'shroom', plant: 'grass', leaf: ['#8a3fd0', '#d08bff'], bloom: ['#ffe14a', '#7dfcff', '#ff9ae0'] },
  { rock: ['#7a5230', '#59606e'], edge: 'hedge', plant: 'grass', leaf: ['#5fae12', '#b8f04a'], bloom: ['#ff8a2a', '#ffffff', '#ff5a5a'] },
  { rock: ['#2c1a4a', '#4a3a7a'], edge: 'crystal', plant: 'grass', leaf: ['#5a35a0', '#9a78e0'], bloom: ['#7dffd8', '#ff8af0', '#8fb4ff'] },
  { rock: ['#4a0a2c', '#2a1020'], edge: 'bulb', plant: 'grass', leaf: ['#c01060', '#ff5aa0'], bloom: ['#ffe14a', '#7dfcff', '#ffffff'] },
  { rock: ['#235a3a', '#3a4a55'], edge: 'cone', plant: 'grass', leaf: ['#12a860', '#5cf0a0'], bloom: ['#ff4fa0', '#ffffff', '#ffd21f'] },
  { rock: ['#2c2c34', '#4a4a58'], edge: 'bulb', plant: 'cubes', leaf: ['#4a4a5c', '#70708a'], bloom: ['#6dff68', '#00e0ff', '#ff3ad6'] },
  { rock: ['#7a5230', '#7c8796'], edge: 'block', plant: 'cubes', leaf: ['#2a9a3a', '#5fe06a'], bloom: ['#ff4f5a', '#ffe14a', '#ffffff'] },
  { rock: ['#86603a', '#8f9aa8'], edge: 'brick', plant: 'cubes', leaf: ['#5a9a0a', '#a8e83a'], bloom: ['#3a8aff', '#ffffff', '#ff8a1a'] },
  { rock: ['#6a4a2c', '#6f7a88'], edge: 'block', plant: 'cubes', leaf: ['#1f9a44', '#6ae07a'], bloom: ['#ff9a2a', '#ff5ad0', '#ffe14a'] },
  { rock: ['#3a5a4a', '#4a4a7a'], edge: 'lamp', plant: 'grass', leaf: ['#2a9a48', '#8af0a0'], bloom: ['#c88aff', '#ffe14a', '#ffffff'] },
  { rock: ['#1a3a7a', '#2a5aa8'], edge: 'crystal', plant: 'grass', leaf: ['#0a5ac0', '#5ab8ff'], bloom: ['#ffffff', '#b8ff6a', '#ffd8ff'] },
  { rock: ['#c87ab0', '#9a5a9a'], edge: 'candy', plant: 'grass', leaf: ['#ff8ad8', '#ffd0f0'], bloom: ['#ffffff', '#b06bff', '#7dfcff'] },
];

/** A floating rock: a flat top with a ragged body that gets thinner towards the bottom. */
function rock(hx, hz, deep, colors, seed, n = 11) {
  const r = random(seed), ring = [], pos = [], col = [], A = new THREE.Color(colors[0]), B = new THREE.Color(colors[1]);
  const edge = [];
  for (let i = 0; i < n; i++) edge.push([-hx + (2 * hx * i) / n, -hz]);
  for (let i = 0; i < n; i++) edge.push([hx, -hz + (2 * hz * i) / n]);
  for (let i = 0; i < n; i++) edge.push([hx - (2 * hx * i) / n, hz]);
  for (let i = 0; i < n; i++) edge.push([-hx, hz - (2 * hz * i) / n]);
  const levels = [[0, 1, 0], [-deep * 0.1, 0.985, 0.02], [-deep * 0.24, 0.9, 0.1], [-deep * 0.45, 0.68, 0.18], [-deep * 0.7, 0.4, 0.22], [-deep * 0.92, 0.14, 0.12]];
  levels.forEach(([y, k, w], j) => ring.push(edge.map(([x, z]) => { const q = k * (1 + (r() - 0.5) * 2 * w), a = 1 - j * 0.05; return [x * q, y + (j ? (r() - 0.5) * deep * 0.09 : 0), z * q * a]; })));
  const push = (a, b, c, j) => { for (const p of [a, b, c]) pos.push(...p); const c0 = A.clone().lerp(B, Math.min(1, j / 3.2)).multiplyScalar(0.86 + r() * 0.26); for (let i = 0; i < 3; i++) col.push(c0.r, c0.g, c0.b); };
  const N = edge.length, tip = [0, -deep, 0];
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < N; i++) { const a = ring[j][i], b = ring[j][(i + 1) % N], c = ring[j + 1][i], d = ring[j + 1][(i + 1) % N]; push(a, b, c, j); push(b, d, c, j); }
  for (let i = 0; i < N; i++) push(ring.at(-1)[i], ring.at(-1)[(i + 1) % N], tip, 5);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

const EDGE = {
  fence(s, i, r) { const h = 2.1 + (i % 2) * 0.2; for (const x of [-1.1, 0, 1.1]) s.add(box(0.5, h, 0.2), '#fff6e6', { p: [x, h / 2, 0], r: [0, 0, (r() - 0.5) * 0.08] }).add(cone(0.36, 0.5, 4), '#fff6e6', { p: [x, h + 0.2, 0], r: [0, PI / 4, 0], s: [1, 1, 0.4] }); for (const y of [0.7, 1.5]) s.add(box(3.7, 0.22, 0.14), '#e6d8c0', { p: [0, y, -0.14] }); },
  snow(s, i, r) { const q = 0.9 + r() * 1.1; s.add(ball(q, 9, 6), '#ffffff', { p: [0, 0.1, 0], s: [1.6, 0.8, 1.1] }); if (i % 4 === 0) s.add(cone(0.5, 2.6, 5), '#bfe8ff', { p: [0.6, 1.2, 0], r: [0, 0, -0.15], top: '#ffffff' }); if (i % 5 === 2) { s.add(cyl(0.16, 0.16, 2.8, 8), '#ffffff', { p: [-0.5, 1.4, 0] }); for (let k = 0; k < 3; k++) s.add(cyl(0.18, 0.18, 0.4, 8), '#ff4a5a', { p: [-0.5, 0.7 + k * 0.85, 0], r: [0, 0, 0.0] }); } },
  shell(s, i, r) { if (i % 3 === 0) { s.add(cyl(0.2, 0.24, 2.2, 7), '#d9b06a', { p: [0, 1.1, 0] }).add(cyl(0.24, 0.24, 0.14, 7), '#a87a3a', { p: [0, 0.8, 0] }).add(cyl(0.24, 0.24, 0.14, 7), '#a87a3a', { p: [0, 1.7, 0] }); } else if (i % 3 === 1) s.add(ball(0.62, 8, 5), '#ffd0c0', { p: [0, 0.3, 0], s: [1.2, 0.8, 0.7], top: '#ff9a8a' }); else { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; s.add(cone(0.24, 0.95, 4), '#ff8a3a', { p: [Math.cos(a) * 0.4, 0.14, Math.sin(a) * 0.4], r: [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5] }); } } s.add(roughen(ico(0.4 + r() * 0.3, 0), 0.2, i), '#e6d2a0', { p: [1.3, 0.15, 0.2] }); },
  shroom(s, i, r) { const h = 0.8 + r() * 1.8, q = 0.6 + r() * 0.7; s.add(cyl(q * 0.28, q * 0.4, h, 7), '#fff0fb', { p: [0, h / 2, 0] }).add(new THREE.SphereGeometry(q, 10, 4, 0, TAU, 0, PI / 2), ['#ff4a8a', '#ffb02a', '#4ad0ff'][i % 3], { p: [0, h - 0.05, 0], s: [1, 0.75, 1], top: '#ffffff' }); if (i % 2) s.add(cyl(0.12, 0.16, 0.7, 6), '#fff0fb', { p: [1.2, 0.35, 0.3] }).add(new THREE.SphereGeometry(0.42, 8, 4, 0, TAU, 0, PI / 2), '#ff8ac0', { p: [1.2, 0.66, 0.3] }); },
  hedge(s, i, r) { s.add(roughen(box(3.4, 1.7 + r() * 0.4, 1.5), 0.35, i), '#3f9a1a', { p: [0, 0.85, 0], top: '#8fe03a' }); if (i % 2) s.add(ico(0.22, 0), ['#ff5a5a', '#ffffff', '#ffb02a'][i % 3], { p: [r() - 0.5, 1.3, 0.85] }).add(ico(0.2, 0), '#ffe14a', { p: [r() * 2 - 1, 0.8, 0.82] }); if (i % 6 === 0) s.add(ball(0.95, 10, 7), '#3f9a1a', { p: [0, 2.4, 0], top: '#a8f05a' }); },
  crystal(s, i, r) { for (let k = 0; k < 3; k++) { const h = 0.8 + r() * 1.7; s.add(octa(1), ['#8f6bff', '#5ad1ff', '#ff8af0'][(i + k) % 3], { p: [(k - 1) * 0.75, h * 0.6, (r() - 0.5) * 0.5], s: [0.36, h, 0.36], r: [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.7], top: '#ffffff' }); } },
  bulb(s, i) { s.add(cyl(0.15, 0.2, 2.2, 6), '#23232f', { p: [0, 1.1, 0] }).add(cyl(0.5, 0.6, 0.2, 8), '#3a3a4a', { p: [0, 0.1, 0] }).add(ball(0.42, 9, 7), ['#ff3ad6', '#00e0ff', '#ffe14a', '#6dff68'][i % 4], { p: [0, 2.45, 0], top: '#ffffff' }).add(tube([[0, 2.0, 0], [1.75, 1.45, 0], [3.5, 2.0, 0]], 0.06, 6, 4), '#15151c'); for (const x of [0.9, 1.75, 2.6]) s.add(ico(0.16, 0), ['#ff3ad6', '#ffe14a', '#00e0ff'][(i + Math.round(x)) % 3], { p: [x, x === 1.75 ? 1.32 : 1.5, 0] }); },
  cone(s, i) { if (i % 3) { s.add(box(1.1, 0.14, 1.1), '#ff6a1a', { p: [0, 0.07, 0] }).add(cyl(0.1, 0.45, 1.6, 10), '#ff7a1f', { p: [0, 0.9, 0] }).add(cyl(0.23, 0.33, 0.4, 10), '#ffffff', { p: [0, 0.95, 0] }); } else { for (const x of [-1.2, 1.2]) s.add(box(0.2, 1.9, 0.2), '#d8dde6', { p: [x, 0.95, 0] }); for (let k = 0; k < 5; k++) s.add(box(0.64, 0.55, 0.16), k % 2 ? '#ffffff' : '#e8301e', { p: [(k - 2) * 0.62, 1.5, 0.1] }); } },
  block(s, i, r) { const n = 1 + Math.floor(r() * 2.4); for (let k = 0; k < n; k++) s.add(box(1.15, 1.15, 1.15), k === n - 1 ? ['#4fc04a', '#8f9aa8', '#c08a4a'][i % 3] : '#86603a', { p: [0, 0.57 + k * 1.15, 0] }); s.add(box(2.4, 0.3, 0.3), '#a97a46', { p: [1.75, 0.95, 0] }).add(box(2.4, 0.3, 0.3), '#a97a46', { p: [1.75, 0.4, 0] }); },
  brick(s, i, r) { const C = ['#e8261a', '#1f6fe0', '#ffcf1a', '#1faa4a', '#ff7a1a'], n = 1 + Math.floor(r() * 2.6); for (let k = 0; k < n; k++) { const c = C[(i + k * 2) % 5]; s.add(box(3.0, 0.9, 1.5), c, { p: [(k % 2) * 0.4, 0.45 + k * 0.92, 0] }); if (k === n - 1) for (const x of [-1, 0, 1]) s.add(cyl(0.32, 0.32, 0.2, 8), c, { p: [(k % 2) * 0.4 + x, 1.0 + k * 0.92, 0], top: '#ffffff' }); } },
  lamp(s, i) { if (i % 2) { s.add(cyl(0.14, 0.2, 2.6, 6), '#5a3a9a', { p: [0, 1.3, 0] }).add(tube([[0, 2.5, 0], [0.2, 3.2, 0], [0.9, 3.2, 0], [0.95, 2.8, 0]], 0.1, 8, 5), '#5a3a9a').add(octa(0.45), '#ffe27a', { p: [0.95, 2.3, 0], s: [0.8, 1.3, 0.8], top: '#ffffff' }); } else s.add(roughen(ico(0.8, 0), 0.4, i), '#6a7a9a', { p: [0, 0.3, 0], top: '#9ab0d0' }).add(cyl(0.1, 0.14, 0.7, 5), '#ffffff', { p: [0.8, 0.3, 0.3] }).add(cone(0.4, 0.5, 8), '#ff5aa8', { p: [0.8, 0.8, 0.3] }); },
  candy(s, i) { if (i % 2) { s.add(cyl(0.2, 0.2, 2.4, 8), '#ffffff', { p: [0, 1.2, 0] }); for (let k = 0; k < 4; k++) s.add(cyl(0.22, 0.22, 0.3, 8), '#ff3b6b', { p: [0, 0.4 + k * 0.6, 0] }); s.add(new THREE.TorusGeometry(0.55, 0.2, 6, 10, PI), '#ff3b6b', { p: [0.55, 2.4, 0] }); } else s.add(ball(0.75, 10, 7), ['#b06bff', '#7dfcff', '#ffe14a'][(i / 2) % 3], { p: [0, 0.4, 0], s: [1, 0.95, 1], top: '#ffffff' }); },
};

const cache = {};

/**
 * Everything that only decorates an area: the rock below, the border, plants and small islands in the distance.
 * hx, hz: half size of the platform. keep(x, z): places that must stay free. gates: [front, back] openings for bridges.
 */
export function makeIsland(n, { hx, hz, keep, back = 0, gates }) {
  const st = STYLE[n], key = `${n}:${hz}:${back}`;
  const c = (cache[key] ||= (() => {
    const r = random(n * 31 + 7), out = {};
    const rk = rock(hx, hz + back / 2, 34 + (n % 3) * 4, st.rock, n + 3);
    out.rock = rk;
    // border
    const e = new Sculpt(), place = (x, z, yaw, i) => { const t = new Sculpt(); EDGE[st.edge](t, i, r); e.join(t, { p: [x, 0, z], r: [0, yaw, 0] }); };
    const step = ['fence', 'hedge', 'block', 'bulb'].includes(st.edge) ? 3.6 : 4.4, dense = ['fence', 'hedge', 'bulb', 'block', 'brick'].includes(st.edge);
    let i = 0;
    for (let x = -hx + 2; x < hx - 1.5; x += step) { for (const [z, gate, y] of [[-hz - back + 0.7, gates[0], 0], [hz - 0.7, gates[1], PI]]) { i++; if (gate && Math.abs(x) < 12.6) continue; if (dense || r() < 0.85) place(x, z, y, i); } }
    for (let z = -hz - back + 2.6; z < hz - 2; z += step) for (const [x, y] of [[-hx + 0.7, PI / 2], [hx - 0.7, -PI / 2]]) { i++; if (dense || r() < 0.85) place(x, z, y, i); }
    out.edge = e.build();
    // plants
    const g = new Sculpt(), count = q.plants;
    for (let k = 0; k < count; k++) {
      const x = (r() * 2 - 1) * (hx - 3), z = -hz - back + 3 + r() * (hz * 2 + back - 6); if (!keep(x, z)) continue;
      const q = 0.75 + r() * 0.7, kind = r();
      if (st.plant === 'cubes') {
        if (kind < 0.5) g.add(box(0.4, 0.4 + r() * 0.6, 0.4), st.leaf[0], { p: [x, 0.25, z], top: st.leaf[1] }).add(box(0.36, 0.7, 0.36), st.leaf[0], { p: [x + 0.42, 0.3, z + 0.2], top: st.leaf[1] }); else if (kind < 0.8) g.add(box(0.16, 1.0 * q, 0.16), st.leaf[0], { p: [x, 0.5 * q, z] }).add(box(0.6, 0.6, 0.6), st.bloom[k % st.bloom.length], { p: [x, 1.1 * q, z] }); else g.add(box(0.8 * q, 0.5 * q, 0.8 * q), '#8f9aa8', { p: [x, 0.2 * q, z], r: [0, kind * 9, 0] });
      } else if (st.plant === 'snow') {
        if (kind < 0.7) g.add(ball(q, 8, 5), '#ffffff', { p: [x, 0, z], s: [1.3, 0.35, 1] }); else if (kind < 0.85) for (let j = 0; j < 3; j++) g.add(cyl(0.05, 0.07, 1.3, 4), '#7a5a44', { p: [x + (j - 1) * 0.14, 0.55, z], r: [(j - 1) * 0.3, 0, (j - 1) * 0.35] }); else g.add(roughen(ico(0.6 * q, 0), 0.2, k), '#9fc4e0', { p: [x, 0.2, z], top: '#ffffff' });
      } else if (kind < 0.62) { for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + kind * 7; g.add(cone(0.15, 1.0 * q, 3), st.leaf[0], { p: [x + Math.cos(a) * 0.2, 0.42 * q, z + Math.sin(a) * 0.2], r: [Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42], top: st.leaf[1] }); } } else if (kind < 0.9) {
        const c2 = st.bloom[k % st.bloom.length], h = 0.9 * q; g.add(cyl(0.05, 0.06, h, 4), st.leaf[0], { p: [x, h / 2, z] }); for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU; g.add(octa(0.2), c2, { p: [x + Math.cos(a) * 0.23, h, z + Math.sin(a) * 0.23], s: [1, 0.5, 1] }); } g.add(octa(0.15), c2 === '#ffe14a' ? '#ff8a2a' : '#ffe14a', { p: [x, h + 0.06, z] });
      } else g.add(roughen(ico(0.5 * q, 0), 0.2, k), st.rock[1], { p: [x, 0.15, z] });
    }
    out.plants = g.build();
    // small islands far outside
    out.islets = [0, 1, 2, 3].map((k) => {
      const side = k % 2 ? 1 : -1, q = 5 + r() * 5, s = new Sculpt(); const rg = rock(q, q * 0.85, q * 2, st.rock, n * 7 + k, 3); rg.deleteAttribute('normal'); rg.computeVertexNormals(); s.list.push(rg);
      s.add(box(q * 2, 0.5, q * 1.7), st.leaf[0], { p: [0, 0.2, 0], top: st.leaf[1] });
      const h = 3 + r() * 2; s.add(cyl(0.4, 0.7, h, 6), '#7a5230', { p: [-q * 0.3, h / 2, 0] }); if (n % 5 < 2) for (let j = 0; j < 3; j++) s.add(cone(2.4 - j * 0.55, 2.6, 7), st.leaf[0], { p: [-q * 0.3, h + j * 1.5, 0], top: st.leaf[1] }); else s.add(roughen(ico(2.3, 1), 0.5, k), st.leaf[0], { p: [-q * 0.3, h + 1.4, 0], top: st.leaf[1] });
      if (k === 1) s.add(box(2.8, 2.2, 2.4), '#fff0d8', { p: [q * 0.4, 1.4, 0] }).add(cone(2.4, 1.8, 4), '#e8402a', { p: [q * 0.4, 3.3, 0], r: [0, PI / 4, 0] }).add(box(0.1, 1.3, 0.8), '#7a4a24', { p: [q * 0.4 - side * 1.42, 1.0, 0] });
      if (k === 2) s.add(cyl(0.07, 0.07, 4, 5), '#ffffff', { p: [q * 0.4, 2.2, 0] }).add(box(1.7, 1.0, 0.08), st.bloom[0], { p: [q * 0.4 + 0.9, 3.7, 0] });
      return { g: s.build(), p: [side * (hx + 20 + r() * 24), -10 + r() * 20, -hz + (k + 0.5) * (hz / 2) + r() * 8], k: r() * 6 };
    });
    return out;
  })());
  const o = new THREE.Group(), solid = new THREE.Mesh(c.rock, surface({ tinted: true, side: THREE.DoubleSide }));
  solid.position.set(0, -0.98, -back / 2);
  const plants = new THREE.Mesh(c.plants, surface({ tinted: true, sway: st.plant === 'grass' ? 0.09 : 0 }));
  const edge = new THREE.Mesh(c.edge, surface({ tinted: true }));
  o.add(solid, edge, plants);
  const floats = c.islets.map((i) => { const m = new THREE.Mesh(i.g, surface({ tinted: true, side: THREE.DoubleSide })); m.position.set(...i.p); o.add(m); return { o: m, y: i.p[1], k: i.k, slow: true }; });
  return { o, floats, ground: [solid], plants, edge };
}
