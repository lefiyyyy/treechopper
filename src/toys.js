// Small models that are used in more than one place: on the bridges and between the trees.
import * as THREE from 'three';
import { surface } from './materials.js';
import { Sculpt, ball, box, cone, cyl, ico, torus, tube } from './shapes.js';

export const TAU = Math.PI * 2;

/** White ball with a black pupil that looks along +Z. */
export function eye(s, x, y, z, r = 0.3, look = [0, 0], white = '#ffffff') {
  s.add(ball(r, 12, 8), white, { p: [x, y, z] });
  const a = look[0], b = look[1], d = r * 0.62;
  return s.add(ball(r * 0.52, 10, 7), '#15151c', { p: [x + Math.sin(a) * d, y + Math.sin(b) * d, z + Math.cos(a) * Math.cos(b) * d] });
}

/** A rubber duck, about 5 high, looking along +Z. */
export function duck({ body = '#ffd21f', top = '#ffee7a', beak = '#ff8a1a', hat = null } = {}) {
  const s = new Sculpt();
  s.add(ball(2, 18, 12), body, { p: [0, 1.5, 0], s: [1.05, 0.82, 1.3], top }).add(cone(0.9, 1.9, 8), body, { p: [0, 2.5, -2.35], r: [-0.95, 0, 0], s: [1.2, 1, 0.55] });
  for (const x of [-1, 1]) s.add(ball(1, 12, 8), top, { p: [x * 1.95, 1.75, -0.35], s: [0.35, 0.72, 1.25], r: [0.25, 0, 0] });
  s.add(ball(1.42, 18, 12), body, { p: [0, 3.85, 1.0], top });
  s.add(ball(0.72, 12, 8), beak, { p: [0, 3.7, 2.35], s: [1.15, 0.32, 0.95] }).add(ball(0.6, 12, 8), '#e06a08', { p: [0, 3.45, 2.2], s: [1.05, 0.26, 0.8] });
  for (const x of [-1, 1]) s.add(ball(0.27, 10, 8), '#15151c', { p: [x * 0.62, 4.3, 2.13] }).add(ball(0.09, 6, 5), '#ffffff', { p: [x * 0.62 + 0.1, 4.42, 2.36] });
  if (hat === 'captain') s.add(cyl(1.15, 1.0, 0.55, 14), '#ffffff', { p: [0, 5.2, 0.85] }).add(cyl(1.0, 1.0, 0.28, 14), '#1a3a8a', { p: [0, 4.95, 0.9] }).add(box(1.5, 0.1, 0.7), '#15151c', { p: [0, 4.88, 1.8], r: [0.25, 0, 0] }).add(ico(0.2, 1), '#ffcf3a', { p: [0, 5.2, 1.9] });
  if (hat === 'shower') s.add(ball(1.3, 12, 7), '#8fd8ff', { p: [0, 4.75, 0.8], s: [1.05, 0.62, 1.05], top: '#ffffff' }).add(torus(1.25, 0.14, 6, 16), '#5ab4ee', { p: [0, 4.6, 0.8], r: [Math.PI / 2, 0, 0] });
  return s;
}

/** A cow, about 3.6 high, looking along +Z. */
export function cow() {
  const s = new Sculpt();
  s.add(box(1.9, 1.7, 3.2), '#ffffff', { p: [0, 2.1, 0] });
  for (const [x, y, z, a, b] of [[0.96, 2.4, 0.7, 0.9, 1.1], [-0.96, 2.1, -0.6, 1.1, 1.3], [0.96, 1.8, -1.0, 0.7, 0.8]]) s.add(box(0.06, a, b), '#23232c', { p: [x, y, z] });
  s.add(box(1.0, 0.06, 1.3), '#23232c', { p: [0.2, 2.96, -0.4] });
  for (const x of [-0.65, 0.65]) for (const z of [-1.2, 1.2]) s.add(box(0.5, 1.3, 0.5), '#ffffff', { p: [x, 0.65, z] }).add(box(0.54, 0.32, 0.54), '#3a3038', { p: [x, 0.16, z] });
  s.add(box(1.3, 1.2, 1.2), '#ffffff', { p: [0, 3.1, 2.0] }).add(box(1.1, 0.62, 0.5), '#ffb0c0', { p: [0, 2.78, 2.7] }).add(box(0.5, 0.06, 0.06), '#8a4a5a', { p: [0, 2.66, 2.96] });
  for (const x of [-1, 1]) {
    s.add(box(0.14, 0.14, 0.1), '#5a2a38', { p: [x * 0.28, 2.88, 2.95] }).add(cone(0.16, 0.5, 6), '#f0e2c0', { p: [x * 0.52, 3.9, 1.9], r: [0, 0, -x * 0.35] });
    s.add(box(0.6, 0.3, 0.14), '#23232c', { p: [x * 0.95, 3.42, 1.8], r: [0, 0, x * 0.3] }); eye(s, x * 0.34, 3.35, 2.6, 0.22, [x * -0.5, 0]);
  }
  s.add(ball(0.5, 10, 6), '#ffb0c0', { p: [0, 1.2, -0.5], s: [1, 0.6, 1] }).add(tube([[0, 2.8, -1.6], [0.2, 2.6, -2.0], [0.1, 1.7, -2.1]], 0.07, 6, 5), '#ffffff').add(ico(0.2, 0), '#23232c', { p: [0.1, 1.6, -2.1] });
  return s;
}

/** A toilet, about 3.4 high, looking along +Z. The lid is a separate piece that can open. */
export function toilet() {
  const s = new Sculpt();
  s.add(cyl(0.85, 1.05, 0.5, 14), '#f4f6fa', { p: [0, 0.25, 0.1] }).add(cyl(1.15, 0.75, 1.15, 14), '#ffffff', { p: [0, 1.0, 0.25], s: [1, 1, 1.18] }).add(torus(0.95, 0.2, 8, 18), '#eef2f8', { p: [0, 1.62, 0.3], r: [Math.PI / 2, 0, 0], s: [1.08, 1.25, 1] });
  s.add(cyl(0.85, 0.85, 0.06, 16), '#6fd0f5', { p: [0, 1.5, 0.3], s: [1, 1, 1.2] }).add(box(2.1, 1.7, 0.8), '#ffffff', { p: [0, 2.35, -1.2] }).add(box(2.25, 0.22, 0.95), '#e2e8f0', { p: [0, 3.28, -1.2] }).add(cyl(0.2, 0.2, 0.14, 10), '#b8c2cc', { p: [0, 3.42, -1.2] });
  return s;
}
export const toiletLid = () => new Sculpt().add(cyl(1.08, 1.08, 0.16, 16), '#ffffff', { p: [0, 1.25, 0.08], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.2] }).add(cyl(0.6, 0.6, 0.06, 14), '#eef2f8', { p: [0, 1.25, 0.18], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.2] });

export function chicken() {
  const s = new Sculpt();
  s.add(box(1.0, 0.9, 1.3), '#ffffff', { p: [0, 1.1, 0] }).add(box(0.62, 0.8, 0.55), '#ffffff', { p: [0, 1.85, 0.6] }).add(box(0.4, 0.2, 0.35), '#ffa62a', { p: [0, 1.82, 1.0] }).add(box(0.2, 0.26, 0.2), '#e8301e', { p: [0, 1.58, 0.95] }).add(box(0.16, 0.3, 0.5), '#e8301e', { p: [0, 2.35, 0.6] });
  for (const x of [-1, 1]) s.add(box(0.12, 0.5, 0.8), '#eceff4', { p: [x * 0.56, 1.15, 0] }).add(box(0.12, 0.65, 0.12), '#ffa62a', { p: [x * 0.25, 0.33, 0] }).add(box(0.3, 0.08, 0.4), '#ffa62a', { p: [x * 0.25, 0.04, 0.1] }).add(box(0.06, 0.12, 0.12), '#15151c', { p: [x * 0.33, 1.98, 0.7] });
  return s.add(box(0.7, 0.5, 0.3), '#ffffff', { p: [0, 1.5, -0.7], r: [0.5, 0, 0] });
}

// ------------------------------------------------------------ written things
const boards = {};
/** A drawn picture on a flat surface. The same picture is only drawn once. */
export function board(key, w, h, draw, { res = 64, lit = 0.35, double = false } = {}) {
  const b = (boards[key] ||= (() => {
    const c = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res);
    const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; draw(g, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
    return { t, g: new THREE.PlaneGeometry(w, h) };
  })());
  return new THREE.Mesh(b.g, surface({ map: b.t, lit, cutout: false, side: double ? THREE.DoubleSide : THREE.FrontSide }));
}

/** Several lines of text that always fit on their board. */
export function write(g, w, h, lines, { color = '#2a1a10', font = 'GameFont', pad = 0.1, size = 1 } = {}) {
  const row = (h * (1 - pad * 2)) / lines.length;
  lines.forEach((t, i) => {
    let px = row * 0.82 * size; g.font = `${px}px ${font}, sans-serif`;
    const m = g.measureText(t).width, max = w * (1 - pad * 1.4); if (m > max) { px *= max / m; g.font = `${px}px ${font}, sans-serif`; }
    g.fillStyle = Array.isArray(color) ? color[i % color.length] : color; g.fillText(t, w / 2, h * pad + row * (i + 0.5));
  });
}

const posts = {};
/** A wooden sign with a joke on it. Returns a group that looks along +Z. */
export function woodSign(lines, { w = 4.6, h = 2.5, y = 3.1, paint = '#e8c48a', color = '#3a2010' } = {}) {
  const s = new Sculpt(), o = new THREE.Group();
  for (const x of [-w * 0.32, w * 0.32]) s.add(cyl(0.16, 0.2, y + h * 0.4, 7), '#7a4a24', { p: [x, (y + h * 0.4) / 2, -0.16], r: [0, 0, x * 0.012] });
  s.add(box(w + 0.3, h + 0.3, 0.18), '#8a5528', { p: [0, y, 0] });
  for (const x of [-1, 1]) for (const q of [-1, 1]) s.add(cyl(0.09, 0.09, 0.1, 6), '#d0d6dc', { p: [x * (w / 2 - 0.1), y + q * (h / 2 - 0.1), 0.12], r: [Math.PI / 2, 0, 0] });
  o.add(new THREE.Mesh((posts[[w, h, y]] ||= s.build()), surface({ tinted: true })));
  const b = board(`sign:${lines.join('|')}:${w}x${h}`, w, h, (g, cw, ch) => {
    g.fillStyle = paint; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#00000022'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, (ch * i) / 4 + 3); g.bezierCurveTo(cw * 0.3, (ch * i) / 4 - 5, cw * 0.6, (ch * i) / 4 + 7, cw, (ch * i) / 4); g.stroke(); }
    write(g, cw, ch, lines, { color });
  });
  b.position.set(0, y, 0.1); o.add(b);
  return o;
}
