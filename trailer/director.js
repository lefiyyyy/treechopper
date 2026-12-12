/**
 * The film crew for the trailer. It is not a part of the game: it loads the game on the test server, plays it with a fixed
 * clock (exactly 1/60 second per picture) and sends every finished picture to render.mjs, which makes the video out of it.
 */
import { SHOTS } from './shots.js';
import { light } from '/src/materials.js';

const { THREE } = window.tools, game = window.game, { fx, player, world, state, ui } = game;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const out = (t) => 1 - (1 - clamp(t)) ** 3, inout = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const D = { W: 1920, H: 1080, tall: false, words: [], shake: 0 };

let seed = 7; const dice = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const film = document.createElement('canvas'), g = film.getContext('2d', { alpha: false });
let view = null, time = 0, cut = null;
world.showInfo = () => { world.info.sprite.visible = false; };

// The real game calls cull() after its own camera and before drawing. Here the film camera takes over.
const cull = world.cull.bind(world), dusk = world.dusk.bind(world);
// On a small preview the dark moments of the game would only be black.
world.dusk = (k) => dusk(k * 0.42);
// In the narrow picture the big signs move to the middle, so nothing is cut off.
const sign = fx.sign.bind(fx); fx.sign = (text, p, o = {}) => { const m = view && D.tall ? view(Math.max(0, time), true).to : null; return m ? sign(text, V(lerp(m.x, p.x, 0.3), Math.min(p.y, m.y + 5), lerp(m.z, p.z, 0.3)), { ...o, size: (o.size || 7) * 0.62 }) : sign(text, p, o); };
const pillar = fx.pillar.bind(fx); fx.pillar = (p, o = {}) => pillar(p, { ...o, r: (o.r || 2) * 0.55 });
world.cull = (cam) => {
  light.gloom.value = Math.min(light.gloom.value, 0.62);
  for (const l of world.locators) l.o.visible = false;
  world.info.sprite.visible = false; player.name.sprite.visible = false;
  for (const f of world.far) if (f.o.isSprite) f.hush = true;
  if (view) {
    const v = view(time, D.tall); let fov = v.fov || 50; if (D.tall) fov = v.tall || Math.min(95, fov * 1.22);
    const punch = cut ? 1 + 0.16 * (1 - out(time / 0.22)) * (cut.punch ?? 1) : 1; fov = fov * punch - fx.kick * 0.9;
    const k = fx.shake * (v.shake ?? 0.35); cam.position.copy(v.from).add(V((dice() - 0.5) * k, (dice() - 0.5) * k, (dice() - 0.5) * k)); cam.up.set(0, 1, 0); cam.lookAt(v.to); cam.rotateZ((v.roll || 0) + (dice() - 0.5) * k * 0.04);
    cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const u = fx.over.material.uniforms; u.uV.value = Math.min(u.uV.value, 0.3); u.uF.value = Math.min(u.uF.value, 0.62);
  cull(cam);
  for (const t of world.trees) if (t.fade) { t.fade = 0; for (const m of t.mats) m.uniforms.uFade.value = 0; }
  for (const f of world.far) if (f.o.isSprite) f.o.visible = false;
};

/** White letters with the thick edge of the game. */
export function letters(text, x, y, size, color = '#fff', { rot = 0, sx = 1, sy = 1, alpha = 1, edge = 0.24, grad } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.globalAlpha = alpha; g.font = `${size}px GameFont`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#0a0a10'; g.lineWidth = size * edge; g.strokeText(text, 0, size * 0.09); g.strokeText(text, 0, 0);
  if (grad) { const c = g.createLinearGradient(0, -size * 0.45, 0, size * 0.42); grad.forEach((q, i) => c.addColorStop(i / (grad.length - 1), q)); g.fillStyle = c; } else g.fillStyle = color;
  g.fillText(text, 0, 0); g.restore();
}

/** The name of the game. k: 0 to 1 how far it has burst apart. */
export function title(t, k = 0) {
  const { W, H, tall } = D, rows = tall ? H === W ? [['TREE', W * 0.5, H * 0.1, W * 0.155], ['CHOPPER', W * 0.5, H * 0.245, W * 0.14]] : [['TREE', W * 0.5, H * 0.088, W * 0.215], ['CHOPPER', W * 0.5, H * 0.205, W * 0.172]] : [['TREE CHOPPER', W * 0.5, H * 0.135, H * 0.2]];
  for (const [text, cx, cy, size] of rows) {
    g.font = `${size}px GameFont`; const w = [...text].map((c) => g.measureText(c).width), all = w.reduce((a, b) => a + b, 0); let x = cx - all / 2;
    // All edges first, so no letter covers its neighbour.
    for (const pass of [0, 1]) { x = cx - all / 2; [...text].forEach((c, i) => { const mid = x + w[i] / 2; x += w[i]; if (c === ' ') return; const a = (i - text.length / 2) * 0.35, f = k * k; g.save(); g.translate(mid + Math.sin(a) * f * W * 0.9 + Math.sin(t * 40 + i) * k * 6, cy + Math.sin(i * 1.3) * size * 0.03 - Math.cos(a * 2) * f * H * 0.8); g.rotate((i % 2 ? 1 : -1) * 0.035 + f * a * 3); g.scale(1 + f * 2, 1 + f * 2); g.globalAlpha = 1 - clamp(f * 1.4 - 0.3);
      g.font = `${size}px GameFont`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (!pass) { g.strokeStyle = '#0a0a10'; g.lineWidth = size * 0.27; g.strokeText(c, 0, size * 0.1); g.strokeText(c, 0, 0); } else { const r = g.createLinearGradient(0, -size * 0.4, 0, size * 0.4); r.addColorStop(0, '#fffbd0'); r.addColorStop(0.45, '#ffe22e'); r.addColorStop(1, '#ff9d0a'); g.fillStyle = r; g.fillText(c, 0, 0); }
      g.restore(); }); }
  }
}

/** A word that slams onto the screen, as in the game. at: height from 0 to 1. */
export function word(text, color, { at = 0.2, size = 1, dur = 0.9 } = {}) { D.words.push({ text, color, at, size, dur, t: 0 }); }

function paint() {
  const { W, H } = D; g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(game.renderer.domElement, 0, 0, W, H);
  // The numbers that jump out of the trees.
  const v = V(), m = Math.min(W, H) / 1080;
  for (const f of ui.live.filter((q) => q.e.classList.contains('big') || q.p.y > 0).slice(-(cut?.numbers ?? 6))) { v.copy(f.p).project(game.camera); if (v.z > 1 || Math.abs(v.x) > 1.1) continue; const k = f.t / 0.95, big = f.e.classList.contains('big'), s = (big ? 62 : 46) * m * (k < 0.15 ? 0.5 + (k / 0.15) * 0.7 : 1.1 - 0.1 * k), x = (v.x / 2 + 0.5) * W, y = (0.5 - v.y / 2) * H, text = f.e.textContent; g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; letters(text, x, y, s, f.e.style.color || '#fff', { alpha: g.globalAlpha }); const i = f.e.querySelector('img'); if (i?.complete) { g.font = `${s}px GameFont`; const tw = g.measureText(text).width; g.drawImage(i, x + tw / 2 + s * 0.1, y - s * 0.6, s * 1.15, s * 1.15); } }
  g.globalAlpha = 1;
  for (const w of D.words) {
    const n = [...w.text], size = Math.min(W / (n.length * 0.72), H * 0.17) * w.size; g.font = `${size}px GameFont`; const ws = n.map((c) => g.measureText(c).width); let x = W / 2 - ws.reduce((a, b) => a + b, 0) / 2; const gone = clamp((w.t - w.dur + 0.14) / 0.14);
    n.forEach((c, i) => { const k = clamp((w.t - i * 0.018) / 0.15), s = k < 1 ? lerp(3, 1, out(k)) : 1; if (k > 0 && c !== ' ') letters(c, x + ws[i] / 2, w.at * H + Math.sin(w.t * 14 + i * 0.8) * size * 0.03 - gone * H * 0.05, size, w.color, { sx: s * (1 + gone * 0.4), sy: s * (1 + gone * 0.4), rot: (1 - k) * -0.4 + (i % 2 ? 0.03 : -0.03), alpha: Math.min(1, k * 2) * (1 - gone) }); x += ws[i]; });
  }
  D.words = D.words.filter((w) => (w.t += 1 / 60) < w.dur);
  cut?.over?.(time, g, W, H);
  if (cut && cut.flash !== 0 && time < 0.07) { g.globalAlpha = (1 - time / 0.07) * (cut.flash ?? 0.5); g.fillStyle = cut.tint || '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- helpers for the scenes
export const stage = {
  V, game, fx, player, world_: world, state, THREE,
  async world(i) { if (world.index !== i) { seed = 11 + i; await game.travel(i, true); stage.still(); } },
  still() { game.keys.clear(); game.mouse.tap = false; state.ultraT = 0; state.ultra = 0; game.haul = null; player.swing = null; player.lock = 0; player.combo = 0; player.vel.set(0, 0, 0); player.move = null; player.char.axe.visible = true; ui.live = ui.live.filter((f) => (f.e.remove(), false)); fx.hitStop = 0; fx.shake = 0; fx.kick = 0; game.bots.hide?.(); D.words = []; player.size = 1; state.mad = () => false; for (let i = 0; i < 90; i++) fx.update(0.05, 0.05); fx.shake = fx.kick = 0; },
  axe(id, skin = 'Hero') { const s = state.s; for (const [k, v] of [['axes', id], ['skins', skin]]) if (!s[k].includes(v)) s[k].push(v); const other = s.skin !== skin; s.axe = id; s.skin = skin; if (other) player.setSkin(skin); s.pets = []; s.on = []; player.refresh(); state.change(); },
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  /** Puts the hero somewhere and turns him. */
  put(x, z, yaw = 0) { player.teleport(x, z); player.yaw = yaw; player.cam.yaw = yaw; player.vel.set(0, 0, 0); player.grounded = true; player.pos.y = 0; },
  clear(x, z, r) { for (const t of world.trees.filter((q) => Math.hypot(q.x - x, q.z - z) < r)) world.remove(t); for (const s of world.fun?.list || []) void s; },
  tree(x, z, { loc = world.locOf(z), special, hp = 1, rare } = {}) { const t = world.plant(loc, x, z, false, true), d = world.data.locs[loc]; t.def = rare ? d.rare : d.common; if (special) { let n = 0; do { world.dress(t, true); } while (t.def.special !== special && n++ < 400); } world.redress(t); t.max = t.hp = Math.max(1, t.max * hp); t.film = true; return t; },
  run(on = true) { game.keys[on ? 'add' : 'delete']('KeyW'); },
  chop(on = true) { game.mouse.tap = on; },
  finish(t) { player.combo = 99; player.target = t; player.finisher(t); },
};

const step = (dt) => { game.frame(dt); };
export async function setup(w, h, sharp = 1.5) {
  Object.assign(D, { W: w, H: h, tall: h >= w }); film.width = w; film.height = h; document.body.append(film); film.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#222;z-index:99';
  game.paused = true; game.pace.tick = () => {}; game.resize = () => {}; game.lesson?.finish(true); game.guide = () => {}; game.ui.toast = () => {}; Math.random = dice; ui.side.style.display = 'none';
  Object.assign(window.gfx, { far: 900, props: 900, land: 2000, dots: 1, dot: 1400 });
  state.s.opt.names = false; state.s.opt.bots = false; state.s.worlds = 5; state.s.rebirths = 3; state.change();
  const r = game.renderer; r.setPixelRatio(1); r.setSize(w * sharp, h * sharp, false); game.w = w; game.h = h; game.camera.aspect = w / h; game.camera.updateProjectionMatrix(); const size = fx.size.bind(fx); fx.size = () => size(h * sharp, w / h); fx.size();
  await window.tools.rest.ready;
}

/** Plays the film. only: names of scenes, every: 1 = each picture, 6 = quick look. send(n): stores the picture. */
export async function roll({ only, every = 1, send, stillAt } = {}) {
  let n = 0, total = 0; const marks = [];
  for (const s of SHOTS) {
    if (only && !only.includes(s.name)) { total += s.dur; continue; }
    stage.still(); view = null; cut = s; time = 0; D.words = []; const go = await s.setup(stage, D.tall); await stage.wait(120); stage.hit = go;
    view = go.cam; const frames = Math.round(s.dur * 60); marks.push([s.name, +total.toFixed(2), frames]);
    for (let i = 0; i < Math.round((go.pre ?? 0.25) * 60); i++) { time = -1; go.before?.(i / 60); view = (a, b) => go.cam(0, b); step(1 / 60); } view = go.cam;
    for (let i = 0; i < frames; i++) {
      time = i / 60; go.tick?.(time); const speed = go.speed ? go.speed(time) : 1;
      // A still first picture is needed for the cover.
      step(speed <= 0 ? 1e-6 : speed / 60); for (const l of ui.live) void l;
      if (stillAt !== undefined ? i === stillAt : i % every === 0) { paint(); await send(film, n++, `${s.name}-${i}`); } else { paint(); }
      if (stillAt !== undefined && i >= stillAt) break;
    }
    total += s.dur; go.end?.();
  }
  return { total, marks };
}
void THREE;
