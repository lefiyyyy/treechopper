import * as THREE from 'three';
import { items, geometries, textures } from './assets.js';
import { axeValue } from './balance.js';
import { surface } from './materials.js';
import { Sculpt, blade, box, cone, cyl, ico, octa, torus } from './shapes.js';

// What flies off the trunk when an ordinary axe hits.
const ELEMENT = {
  Axe_7: 'ice', Axe_5: 'dark', Axe_6: 'gold', Axe_8: 'cyber', Axe_9: 'void', Axe_10: 'cyber', Axe_12: 'fire', Axe_14: 'gold',
  Axe_15: 'wind', Axe_16: 'amethyst', Axe_17: 'sun', Axe_11: 'chaos',
};

/** The new axes. Every few swings they end in their own big finisher. */
const WILD = [
  { id: 'X_Sakura', name: 'Sakura Moon', finisher: 'sakura', element: 'sakura', colors: ['#ffd1e6', '#ff6fae', '#fff6fb'], blurb: 'Pirouette, kneel, and moonlight does the cutting.' },
  { id: 'X_Dragon', name: 'Dragon Fang', finisher: 'dragon', element: 'fire', colors: ['#ffd24a', '#ff4a12', '#fff1c0'], blurb: 'A rising corkscrew that lets the dragon out.' },
  { id: 'X_Thunder', name: 'Thunder God', finisher: 'thunder', element: 'thunder', colors: ['#fff27a', '#3fb8ff', '#ffffff'], blurb: 'One step. Nine cuts. Then the sky catches up.' },
  { id: 'X_Void', name: 'Void Reaper', finisher: 'void', element: 'void', colors: ['#c46bff', '#4a0fb8', '#f3d9ff'], blurb: 'Opens a black hole. The tree goes in.' },
  { id: 'X_Glitch', name: 'Glitch Zero', finisher: 'glitch', element: 'glitch', colors: ['#00fff0', '#ff00c8', '#ffffff'], blurb: 'Snap. Time stops. Twelve copies strike at once.' },
  { id: 'X_Galaxy', name: 'Galaxy Breaker', finisher: 'galaxy', element: 'galaxy', colors: ['#8fb4ff', '#7b3cff', '#fff3b0'], blurb: 'Throw it into space. It comes back as a star.' },
];

export const ELEMENT_COLORS = {
  ice: ['#bdf3ff', '#4fc3ff'], dark: ['#c9c9d6', '#51516b'], gold: ['#fff09a', '#ffb300'], cyber: ['#7dfcff', '#2f7bff'], void: ['#d08bff', '#6a1ad6'],
  fire: ['#ffd24a', '#ff4a12'], wind: ['#e6fff3', '#79f0c0'], amethyst: ['#eab8ff', '#a33bff'], sun: ['#ffe27a', '#6fb4ff'], chaos: ['#ff6b6b', '#7a0018'],
  sakura: ['#ffd1e6', '#ff6fae'], thunder: ['#fff27a', '#3fb8ff'], glitch: ['#00fff0', '#ff00c8'], galaxy: ['#b9cfff', '#7b3cff'],
};

export const AXES = [
  ...items.axes.map((a) => ({ ...a, element: ELEMENT[a.id] || null })),
  ...WILD.map((a) => ({ ...a, ...axeValue(a.id), wild: true })),
].sort((a, b) => a.dmg - b.dmg);
export const axeById = Object.fromEntries(AXES.map((a) => [a.id, a]));

// ------------------------------------------------------------ models of the new axes
const handle = (s, dark, wrap, ring) => {
  s.add(cyl(0.12, 0.13, 3.3, 8), dark, { p: [0, -0.65, 0] });
  for (let i = 0; i < 6; i++) s.add(torus(0.125, 0.035, 5, 8), wrap, { p: [0, -2.05 + i * 0.19, 0], r: [Math.PI / 2 + (i % 2 ? 0.3 : -0.3), 0, 0] });
  s.add(cyl(0.19, 0.16, 0.16, 8), ring, { p: [0, -2.28, 0] }).add(cyl(0.18, 0.18, 0.12, 8), ring, { p: [0, -0.8, 0] });
  return s;
};

const BUILD = {
  X_Dragon() {
    const s = handle(new Sculpt(), '#4a1010', '#e0a52c', '#ffcf4a');
    s.add(blade([[0.1, 1.15], [0.7, 1.55, 1.5, 1.75], [1.85, 0.9, 1.35, -0.45], [1.0, 0.1, 0.72, 0.05], [0.55, 0.25, 0.1, 0.1]], 0.14), '#c81e0a', { top: '#ff9a1f' });
    s.add(blade([[-0.05, 1.0], [-0.55, 1.2, -1.15, 1.75], [-1.0, 0.95, -0.75, 0.6], [-1.1, 0.55, -1.25, 0.2], [-0.6, 0.15, -0.05, 0.2]], 0.1, 0.06), '#8d1206', { top: '#ff6a12' });
    for (let i = 0; i < 3; i++) s.add(cone(0.11, 0.5, 5), '#fff1c0', { p: [0.55 + i * 0.28, 1.72 + i * 0.07, 0], r: [0, 0, -0.35 - i * 0.12] });
    s.add(cone(0.13, 0.8, 5), '#ffcf4a', { p: [0, 1.65, 0] }).add(cyl(0.26, 0.2, 1.25, 8), '#5c1410', { p: [0, 0.6, 0] });
    const g = new Sculpt().add(ico(0.2, 1), '#fff6a8', { p: [0.42, 0.95, 0.12] }).add(ico(0.2, 1), '#fff6a8', { p: [0.42, 0.95, -0.12] })
      .add(blade([[1.55, 1.7], [1.93, 0.9, 1.4, -0.42], [1.75, 0.8, 1.55, 1.7]], 0.04, 0.02), '#ffe58a');
    return { solid: s.build(), glow: g.build(), glowColor: [1, 0.55, 0.15], rim: [0.9, 0.3, 0.05] };
  },
  X_Thunder() {
    const s = handle(new Sculpt(), '#16244f', '#f2c21c', '#ffe14a');
    s.add(blade([[0.1, 1.2], [0.75, 1.75], [0.7, 1.2], [1.55, 1.55], [1.25, 0.72], [1.75, 0.5], [1.1, -0.35], [0.95, 0.25], [0.1, 0.1]], 0.16, 0.07), '#f6b90f', { top: '#fff27a' });
    s.add(blade([[-0.05, 1.1], [-0.6, 1.45], [-0.5, 0.95], [-1.2, 0.9], [-0.55, 0.45], [-0.75, 0.0], [-0.05, 0.2]], 0.14, 0.06), '#2c6fe0', { top: '#7cd4ff' });
    s.add(cyl(0.25, 0.25, 1.2, 6), '#1d3372', { p: [0, 0.62, 0] }).add(octa(0.28), '#ffe14a', { p: [0, 1.5, 0], s: [0.8, 1.7, 0.8] });
    const g = new Sculpt().add(octa(0.2), '#d8fbff', { p: [0, 0.65, 0.22] }).add(octa(0.2), '#d8fbff', { p: [0, 0.65, -0.22] });
    const z = [[0.25, 0.9], [0.75, 1.1], [0.62, 0.72], [1.25, 0.8], [0.62, 0.4], [0.72, 0.62], [0.25, 0.55]];
    g.add(blade(z, 0.2, 0.05), '#aef2ff');
    return { solid: s.build(), glow: g.build(), glowColor: [0.5, 0.95, 1], rim: [0.2, 0.5, 0.9] };
  },
  X_Void() {
    const s = handle(new Sculpt(), '#191322', '#5a2a9c', '#8c4bff');
    s.add(blade([[-0.15, 1.35], [0.9, 2.15, 2.1, 1.1], [2.35, 0.75, 2.3, 0.25], [1.55, 1.1, 0.2, 0.55]], 0.13, 0.07), '#1a0f2b', { top: '#39215e' });
    s.add(blade([[0.0, 0.5], [0.7, 0.45, 1.05, -0.25], [0.5, 0.1, 0.0, 0.05]], 0.1, 0.05), '#2a1547', { top: '#4c2b80' });
    s.add(cone(0.15, 0.9, 5), '#39215e', { p: [-0.35, 1.35, 0], r: [0, 0, 0.95] }).add(cyl(0.24, 0.2, 1.1, 6), '#120c1c', { p: [0, 0.65, 0] });
    const g = new Sculpt().add(blade([[0.35, 1.72], [1.35, 1.95, 2.2, 0.75], [2.32, 0.5, 2.3, 0.25], [2.0, 1.2, 0.35, 1.55]], 0.06, 0.02), '#e2b3ff')
      .add(ico(0.2, 1), '#f3d9ff', { p: [0, 0.75, 0.16] }).add(ico(0.2, 1), '#f3d9ff', { p: [0, 0.75, -0.16] });
    for (let i = 0; i < 4; i++) g.add(octa(0.09), '#c46bff', { p: [-0.55 - i * 0.16, 0.5 + i * 0.3, (i % 2 ? 0.15 : -0.12)], s: [1, 1.8, 1] });
    return { solid: s.build(), glow: g.build(), glowColor: [0.75, 0.35, 1], rim: [0.55, 0.2, 0.95] };
  },
  X_Sakura() {
    const s = handle(new Sculpt(), '#3a2230', '#ffffff', '#ff8fc0');
    s.add(blade([[0.05, 1.35], [1.2, 2.1, 1.75, 0.65], [1.6, -0.45, 0.45, -0.6], [1.25, -0.05, 1.05, 0.7], [0.85, 1.1, 0.05, 0.75]], 0.12, 0.08), '#ff9cc6', { top: '#fff2f8' });
    s.add(cyl(0.2, 0.2, 1.0, 8), '#b04a78', { p: [0, 0.6, 0] });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s.add(ico(0.2, 1), '#ffd1e6', { p: [Math.cos(a) * 0.24 - 0.1, 1.0 + Math.sin(a) * 0.24, 0.2], s: [1, 1, 0.45] }); }
    s.add(ico(0.13, 1), '#ffe27a', { p: [-0.1, 1.0, 0.28] });
    for (let i = 0; i < 3; i++) s.add(ico(0.13, 1), '#ffb6d6', { p: [-0.22 - i * 0.1, 0.35 - i * 0.32, 0.12 - i * 0.07] });
    const g = new Sculpt().add(blade([[0.5, 1.62], [1.42, 1.6, 1.78, 0.6], [1.7, -0.35, 0.6, -0.6], [1.5, -0.2, 1.6, 0.6], [1.4, 1.35, 0.5, 1.52]], 0.05, 0.02), '#ffffff');
    return { solid: s.build(), glow: g.build(), glowColor: [1, 0.7, 0.85], rim: [0.5, 0.2, 0.35] };
  },
  X_Glitch() {
    const s = new Sculpt();
    for (let i = 0; i < 11; i++) s.add(box(0.24, 0.3, 0.24), i % 3 === 1 ? '#00c9c0' : i % 4 === 2 ? '#d4009f' : '#1b1b26', { p: [0, -2.2 + i * 0.3, 0] });
    const rows = ['..0111..', '.0011122', '00111222', '0011122.', '.001112.', '..0011..'];
    const col = ['#22222e', '#f4f4ff', '#00fff0'];
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s.add(box(0.27, 0.27, 0.22), col[+c], { p: [(x - 2) * 0.27, 1.6 - y * 0.27, 0] }); }));
    const g = new Sculpt();
    const bits = [[1.7, 1.4], [1.95, 0.8], [1.75, 0.3], [-0.85, 1.5], [-1.1, 0.9], [1.4, 1.95], [-0.75, 0.4]];
    bits.forEach(([x, y], i) => g.add(box(0.17, 0.17, 0.17), i % 2 ? '#ff00c8' : '#00fff0', { p: [x, y, (i % 3 - 1) * 0.12] }));
    return { solid: s.build(), glow: g.build(), glowColor: [0.6, 0.9, 1], rim: [0.5, 0, 0.45] };
  },
  X_Galaxy() {
    const s = handle(new Sculpt(), '#1d1650', '#ffd76a', '#fff3b0');
    const b = [[0.1, 1.2], [0.8, 1.95, 1.65, 1.75], [1.35, 0.75, 1.65, -0.3], [0.8, -0.35, 0.1, 0.1]];
    s.add(blade(b, 0.18, 0.09), '#4b5cff', { top: '#c17bff' }).add(blade(b, 0.18, 0.09), '#4b5cff', { top: '#c17bff', s: [-1, 1, 1] });
    s.add(octa(0.3), '#fff3b0', { p: [0, 1.65, 0], s: [0.8, 1.9, 0.8] }).add(cyl(0.26, 0.22, 1.2, 8), '#2b2080', { p: [0, 0.6, 0] });
    const g = new Sculpt().add(ico(0.32, 1), '#fff8d0', { p: [0, 0.75, 0] }).add(torus(0.58, 0.035, 5, 28), '#ffe9a0', { p: [0, 0.75, 0], r: [1.15, 0.25, 0] });
    return { solid: s.build(), glow: g.build(), glowColor: [1, 0.9, 0.6], rim: [0.35, 0.3, 0.9], galaxy: true };
  },
};

const built = {};
const materials = {};

/** A ready axe. Origin is the point where the right hand holds it, the handle runs along Y. */
export function makeAxe(id) {
  const spec = axeById[id];
  if (!built[id]) built[id] = prepare(spec);
  const b = built[id];
  const g = new THREE.Group();
  for (const [geo, mat] of b.meshes) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); }
  g.userData = { id, top: b.top, bottom: b.bottom, edge: b.edge };
  return g;
}

const GRIP = 1.0; // distance from the end of the handle to the right hand

function prepare(spec) {
  let meshes;
  if (spec.wild) {
    const m = BUILD[spec.id]();
    const solid = surface({ tinted: true, dim: 0.35, rim: m.rim, side: THREE.DoubleSide, ...(m.galaxy ? { skin: 1, skinA: [0.1, 0.05, 0.35], skinB: [0.6, 0.25, 0.95] } : {}) });
    const glow = surface({ tinted: true, dim: 0, lit: 0, glow: m.glowColor.map((c) => c * 0.25), side: THREE.DoubleSide });
    meshes = [[m.solid, solid], [m.glow, glow]];
  } else {
    const key = spec.tex;
    materials[key] ||= surface({ map: textures[key] });
    meshes = [[geometries[spec.mesh].clone(), materials[key]]];
  }
  // Find the middle of the handle, so that every axe runs exactly through the closed fist.
  const main = meshes[0][0];
  const p = main.attributes.position;
  main.computeBoundingBox();
  const bottom = main.boundingBox.min.y, top = main.boundingBox.max.y;
  let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > bottom + 0.2 && y < bottom + 1.5) { const x = p.getX(i), z = p.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  }
  if (x1 < x0) { x0 = x1 = z0 = z1 = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < bottom + 0.2) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); } }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const thick = Math.max(x1 - x0, z1 - z0);
  for (const [geo] of meshes) geo.translate(-cx, -(bottom + GRIP), -cz);
  // Slim the part between the fingers so that they close around it.
  const want = 0.24;
  if (thick > want) {
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 1.0 && Math.abs(p.getX(i)) < thick) { const k = THREE.MathUtils.smoothstep(y, 0.75, 1.0); const f = THREE.MathUtils.lerp(want / thick, 1, k); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
    }
  }
  main.computeBoundingBox();
  main.computeBoundingSphere();
  const side = main.boundingBox.max.x >= -main.boundingBox.min.x ? main.boundingBox.max.x : main.boundingBox.max.x;
  return { meshes, bottom: -GRIP, top: top - bottom - GRIP, edge: side, thick };
}
