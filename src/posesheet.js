// Development only: draws a grid of poses so that moves can be checked frame by frame.
import * as THREE from 'three';
import { Character, skinById } from './skins.js';
import { CLIPS } from './anim.js';

export function sheet(game, cells, { cols = 6, size = 170, skin = 'Hero', axe = 'Axe_1', yaw = 0.6, dist = 9.5, y = 2.8, fov = 40, pitch = 0.1 } = {}) {
  game.paused = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 100), s = size * 2;
  const c = document.createElement('canvas'); c.width = cols * s; c.height = Math.ceil(cells.length / cols) * s;
  c.id = 'sheet'; c.style.cssText = `position:fixed;left:0;top:0;width:${cols * size}px;z-index:99;background:#9fc4d8`;
  document.getElementById('sheet')?.remove(); document.body.append(c);
  const g = c.getContext('2d'), rt = new THREE.WebGLRenderTarget(s, s, { samples: 4 }), px = new Uint8Array(s * s * 4);
  game.renderer.setClearColor(0x9fc4d8, 1);
  cells.forEach((cell, i) => {
    const ch = new Character(typeof cell.skin === "object" ? cell.skin : skinById[cell.skin || skin], cell.axe || axe, { seed: 0 });
    scene.add(ch.root);
    const motion = cell.motion || { speed: 0 };
    for (let k = 0; k < (cell.warm ?? 40); k++) ch.update(1 / 60, typeof motion === 'function' ? motion(0) : motion);
    if (cell.start) cell.start(ch.anim);
    if (cell.clip) ch.anim.play(cell.clip);
    const n = Math.round((cell.t ?? 0) * 60);
    for (let k = 0; k < n; k++) ch.update(1 / 60, typeof motion === 'function' ? motion(k / 60) : motion);
    ch.update(0.0001, typeof motion === 'function' ? motion(n / 60) : motion);
    const a = cell.yaw ?? yaw, d = cell.dist ?? dist, yy = cell.y ?? y;
    cam.position.set(Math.sin(a) * d, yy + Math.sin(cell.pitch ?? pitch) * d, Math.cos(a) * d); cam.lookAt(cell.look ? ch.root.localToWorld(new THREE.Vector3(...cell.look)) : new THREE.Vector3(0, yy, 0));
    if (cell.hand) { const p = new THREE.Vector3(); ch.root.updateMatrixWorld(true); ch.rig.grip.getWorldPosition(p); cam.position.set(p.x + Math.sin(a) * d, p.y + (cell.up ?? 0.6), p.z + Math.cos(a) * d); cam.lookAt(p); }
    game.renderer.setRenderTarget(rt); game.renderer.clear(); game.renderer.render(scene, cam); game.renderer.readRenderTargetPixels(rt, 0, 0, s, s, px);
    const im = g.createImageData(s, s); for (let r = 0; r < s; r++) im.data.set(px.subarray((s - 1 - r) * s * 4, (s - r) * s * 4), r * s * 4);
    g.putImageData(im, (i % cols) * s, Math.floor(i / cols) * s); g.fillStyle = '#000'; g.font = '26px sans-serif'; g.fillText(cell.name || `${cell.clip || ''} ${cell.t ?? ''}`, (i % cols) * s + 8, Math.floor(i / cols) * s + 28);
    scene.remove(ch.root); ch.dispose();
  });
  game.renderer.setRenderTarget(null); rt.dispose();
}
export { CLIPS };

/** Plays the real game step by step and keeps a picture at each of the given times. */
export function film(game, times, { cols = 3, width = 260, act, id = 'sheet' } = {}) {
  game.paused = true;
  const src = game.renderer.domElement, h = Math.round((width * src.height) / src.width), k = 2;
  const c = document.createElement('canvas'); c.width = cols * width * k; c.height = Math.ceil(times.length / cols) * h * k; c.id = id;
  c.style.cssText = `position:fixed;left:0;top:0;width:${cols * width}px;z-index:99;background:#000`;
  document.getElementById(id)?.remove(); document.body.append(c);
  const g = c.getContext('2d');
  let t = 0, i = 0;
  const grab = () => { g.filter = src.style.filter || 'none'; g.drawImage(src, (i % cols) * width * k, Math.floor(i / cols) * h * k, width * k, h * k); g.filter = 'none'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 5; g.font = '24px sans-serif'; g.strokeText(times[i].toFixed(2), (i % cols) * width * k + 10, Math.floor(i / cols) * h * k + 30); g.fillText(times[i].toFixed(2), (i % cols) * width * k + 10, Math.floor(i / cols) * h * k + 30); i++; };
  while (i < times.length && t < 60) { act?.(t); game.frame(1 / 60); t += 1 / 60; if (t >= times[i]) grab(); }
}

/** Puts the hero in front of a tree with a wild axe, ready for its finisher. */
export function stage(game, axe, { tree = 6, zoom = 4, pitch = 0.12, side = 0.5 } = {}) {
  const w = game.world, p = game.player, t = w.trees[tree];
  game.ui.open && game.ui.close(); game.state.trial = { id: axe, left: 999 }; game.fx.jobs.forEach((j) => { j.end?.(); }); game.fx.jobs = [];
  if (t.state !== 'up') { w.dress(t); t.state = 'up'; t.o.scale.setScalar(1); }
  t.hp = t.max; p.refresh(); p.swing = null; p.lock = 0; p.char.anim.clip = null; p.pos.set(t.x, 0, t.z - 4.2); p.yaw = 0; p.vel.set(0, 0, 0); p.cam.yaw = side; p.cam.pitch = pitch; p.cam.zoom = zoom; p.target = t; p.focus = null; p.trail.clear();
  for (let i = 0; i < 12; i++) game.frame(1 / 60);
  p.finisher(t);
  return t;
}

/** Test player: uses the same key and mouse events as a person and steps the clock by hand. */
export function robot(game) {
  game.paused = true;
  const key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
  const mouse = (on) => (on ? game.renderer.domElement : window).dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 0, buttons: on ? 1 : 0, bubbles: true, clientX: 400, clientY: 300 }));
  const step = (s) => { for (let i = 0; i < s * 60; i++) game.frame(1 / 60); };
  const p = game.player;
  const go = (x, z, near = 0.8, max = 25) => { let t = 0; key('KeyW', true); while (Math.hypot(p.pos.x - x, p.pos.z - z) > near && t < max) { p.cam.yaw = Math.atan2(x - p.pos.x, z - p.pos.z); if (game.ui.open) break; if (!game.keys.has('KeyW')) key('KeyW', true); game.frame(1 / 60); t += 1 / 60; } key('KeyW', false); step(0.5); return { at: [p.pos.x, p.pos.z].map((v) => +v.toFixed(1)), t: +t.toFixed(1), popup: game.ui.open }; };
  const chop = (until, max = 60) => { let t = 0; mouse(true); while (!until() && t < max) { game.frame(1 / 60); t += 1 / 60; } mouse(false); step(0.3); return +t.toFixed(1); };
  const button = (text) => { const b = [...document.querySelectorAll('#popup button')].find((q) => q.textContent.startsWith(text)); if (!b) return `no button "${text}"`; b.click(); return 'ok'; };
  return { key, mouse, step, go, chop, button };
}

/** Pictures of the world from any place. views: [{ p: camera, t: target, name }] */
export function look(game, views, { cols = 3, width = 260, id = 'sheet', fov = 50 } = {}) {
  game.paused = true;
  const src = game.renderer.domElement, h = Math.round((width * src.height) / src.width), k = 2, cam = game.camera, old = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
  const c = document.createElement('canvas'); c.width = cols * width * k; c.height = Math.ceil(views.length / cols) * h * k; c.id = id;
  c.style.cssText = `position:fixed;left:0;top:0;width:${cols * width}px;z-index:99;background:#000`;
  document.getElementById(id)?.remove(); document.body.append(c);
  const g = c.getContext('2d');
  views.forEach((v, i) => {
    cam.fov = v.fov || fov; cam.position.set(...v.p); cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    game.world.update(0.001, 0.001, cam.position); game.renderer.render(game.scene, cam);
    const x = (i % cols) * width * k, y = Math.floor(i / cols) * h * k; g.drawImage(src, x, y, width * k, h * k);
    g.font = '24px sans-serif'; g.lineWidth = 5; g.strokeStyle = '#000'; g.fillStyle = '#fff'; g.strokeText(v.name || '', x + 10, y + 30); g.fillText(v.name || '', x + 10, y + 30);
  });
  cam.position.copy(old.p); cam.quaternion.copy(old.q); cam.fov = old.f; cam.updateProjectionMatrix();
}

/** Every funny thing on its own little stage. */
export async function props(game, ids, { cols = 5, width = 160, t = 1.3, hit = 0 } = {}) {
  const { PROPS, makeProp } = await import('./props.js'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.1, 200), s = width * 2;
  game.paused = true; ids ||= Object.keys(PROPS);
  const c = document.createElement('canvas'); c.width = cols * s; c.height = Math.ceil(ids.length / cols) * s; c.id = 'sheet'; c.style.cssText = `position:fixed;left:0;top:0;width:${cols * width}px;z-index:99`; document.getElementById('sheet')?.remove(); document.body.append(c);
  const g = c.getContext('2d'), rt = new THREE.WebGLRenderTarget(s, s, { samples: 4 }), px = new Uint8Array(s * s * 4); game.renderer.setClearColor(0x8fd08a, 1);
  ids.forEach((id, i) => {
    const p = makeProp(id, i), me = { x: 2, y: 0, z: 10, d: 10, hit, talk: 1, lift: 0, run: false }; for (let k = 0; k < 60; k++) for (const [o, f] of p.moves) f(o, t + k / 60, me);
    scene.add(p.o); if (p.ball) { p.ball.position.set(0, PROPS[id].ball, 4); scene.add(p.ball); }
    const h = PROPS[id].h; cam.position.set(h * 1.1, h * 0.85, h * 2.1); cam.lookAt(0, h * 0.42, 0);
    game.renderer.setRenderTarget(rt); game.renderer.clear(); game.renderer.render(scene, cam); game.renderer.readRenderTargetPixels(rt, 0, 0, s, s, px);
    const im = g.createImageData(s, s); for (let r = 0; r < s; r++) im.data.set(px.subarray((s - 1 - r) * s * 4, (s - r) * s * 4), r * s * 4); g.putImageData(im, (i % cols) * s, Math.floor(i / cols) * s); g.fillStyle = '#000'; g.font = '22px sans-serif'; g.fillText(id, (i % cols) * s + 8, Math.floor(i / cols) * s + 26);
    scene.remove(p.o); if (p.ball) scene.remove(p.ball);
  });
  game.renderer.setRenderTarget(null); rt.dispose();
}
