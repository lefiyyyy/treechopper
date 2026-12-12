import * as THREE from 'three';
import { icons } from './assets.js';

const pics = {};
/** Icons used inside world labels, decoded once. */
export async function loadLabelIcons(names) {
  await Promise.all(names.map((n) => new Promise((ok) => { const i = new Image(); i.onload = ok; i.onerror = ok; i.src = icons[n]; pics[n] = i; })));
}
export const pic = (n) => pics[n];

/** Text in the style of the game: white letters, thick black edge and a small drop. */
export function ink(g, text, x, y, size, color = '#fff', { align = 'center', edge = 0.22 } = {}) {
  g.font = `${size}px GameFont, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#0a0a10'; g.lineWidth = size * edge;
  g.strokeText(text, x, y + size * 0.07); g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
}

/** A speech bubble that fills the whole canvas. */
export function speech(g, w, h, text) {
  const t = h - 44;
  g.fillStyle = '#0a0a10'; g.beginPath(); g.roundRect(6, 6, w - 12, t, 34); g.fill(); g.beginPath(); g.moveTo(w / 2 - 26, t); g.lineTo(w / 2 + 26, t); g.lineTo(w / 2, h - 6); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, 14, w - 28, t - 16, 28); g.fill(); g.beginPath(); g.moveTo(w / 2 - 15, t - 4); g.lineTo(w / 2 + 15, t - 4); g.lineTo(w / 2, h - 20); g.fill();
  let px = 44; g.font = `${px}px GameFont`; const m = g.measureText(text).width; if (m > w - 64) { px *= (w - 64) / m; g.font = `${px}px GameFont`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a1a24'; g.fillText(text, w / 2, 14 + (t - 16) / 2);
}

const side = new THREE.Vector3(), seen = new THREE.Vector3();
/** Sets the size of a sign in the world, but it never gets wider than a part of the screen. inside: it also stays between the edges. */
export function fit(s, cam, w, h, part, inside) {
  seen.copy(s.position).applyMatrix4(cam.matrixWorldInverse); const half = Math.max(0.1, -seen.z) * Math.tan(cam.fov * Math.PI / 360) * cam.aspect, k = Math.min(1, (half * 2 * part) / w);
  s.scale.set(w * k, h * k, 1);
  if (inside && seen.z < -1 && Math.abs(seen.x) < half * 1.15) { const max = half * 0.97 - (w * k) / 2, over = Math.abs(seen.x) - max; if (over > 0) s.position.addScaledVector(side.setFromMatrixColumn(cam.matrixWorld, 0), -Math.sign(seen.x) * over); }
}

/** A small canvas that floats in the world and always faces the camera. */
export class Label {
  constructor(w, h, scale, { onTop = false, order = 20 } = {}) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.NoColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t, transparent: true, depthWrite: false, depthTest: !onTop }));
    this.sprite.scale.set(w * scale, h * scale, 1);
    this.sprite.renderOrder = order; this.sprite.userData.label = this;
  }

  dispose() { this.t.dispose(); this.sprite.material.dispose(); }

  draw(fn) {
    this.g.clearRect(0, 0, this.c.width, this.c.height);
    fn(this.g, this.c.width, this.c.height);
    this.t.needsUpdate = true;
    return this;
  }
}

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
export function short(n) {
  n = Math.floor(n + 1e-6);
  if (n < 1000) return String(n);
  let u = 0;
  while (n >= 1000 && u < UNITS.length - 1) { n /= 1000; u++; }
  return (n >= 100 ? Math.floor(n) : Math.floor(n * 10) / 10) + UNITS[u];
}
