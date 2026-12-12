import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();

/** Collects coloured pieces and welds them into one model. */
export class Sculpt {
  constructor() { this.list = []; }

  add(geometry, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, top = null } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const sc = Array.isArray(s) ? s : [s, s, s];
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...sc));
    g.applyMatrix4(_m);
    if (sc[0] * sc[1] * sc[2] < 0) flip(g);
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    const n = g.attributes.position.count;
    const t = new Float32Array(n * 3);
    const a = new THREE.Color(color), b = top ? new THREE.Color(top) : a;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < n; i++) {
      const k = top ? (g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1) : 0;
      _c.copy(a).lerp(b, k).toArray(t, i * 3);
    }
    g.setAttribute('tint', new THREE.BufferAttribute(t, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'tint'].includes(k)) g.deleteAttribute(k);
    this.list.push(g);
    return this;
  }

  /** Adds a finished group of pieces again, moved, turned or scaled. */
  join(other, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
    const sc = Array.isArray(s) ? s : [s, s, s], m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc));
    for (const q of other.list) { const g = q.clone().applyMatrix4(m); if (sc[0] * sc[1] * sc[2] < 0) flip(g); this.list.push(g); }
    return this;
  }

  build() {
    const g = mergeGeometries(this.list);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

function flip(g) {
  for (const k in g.attributes) {
    const a = g.attributes[k], n = a.itemSize;
    for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) {
      const x = a.array[(i + 1) * n + j]; a.array[(i + 1) * n + j] = a.array[(i + 2) * n + j]; a.array[(i + 2) * n + j] = x;
    }
  }
}

/** A flat blade cut from a list of points, with a bevelled cutting edge. */
export function blade(points, thick = 0.14, bevel = 0.09) {
  const s = new THREE.Shape();
  points.forEach((p, i) => {
    if (i === 0) s.moveTo(p[0], p[1]);
    else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else s.lineTo(p[0], p[1]);
  });
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -thick / 2);
  return g;
}

export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const octa = (r) => new THREE.OctahedronGeometry(r);
export const ball = (r, w = 14, h = 9) => new THREE.SphereGeometry(r, w, h);
/** A tube through a list of points: ropes, wires, horns, tails. */
export const tube = (pts, r = 0.12, n = 10, sides = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, sides);
/** A rope between two points that hangs through in the middle. */
export const rope = (a, b, sag = 0.6, r = 0.1, n = 6) => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], r, n, 5);
export const torus = (r, t, a = 6, b = 16, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);

/** Same wobble every time, so a tree looks identical after it grows back. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roughen(g, amount, seed = 1) {
  const r = random(seed), seen = new Map(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, [(r() - 0.5) * amount, (r() - 0.5) * amount, (r() - 0.5) * amount]);
    const d = seen.get(k);
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  return g;
}
