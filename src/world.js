import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geometries, icons, items, layout, makeTexture, parts, textures } from './assets.js';
import { glowMaterial, light, surface } from './materials.js';
import { F, shade } from './fx.js';
import { fit, Label, ink, pic, short } from './labels.js';
import { SPECIAL, treeParts } from './trees.js';
import { makeAxe } from './axes.js';
import { ISLANDS } from './balance.js';
import { BRIDGES, GAP, PART, makePart } from './bridges.js';
import { makeIsland } from './island.js';
import { random } from './shapes.js';
import { Fun } from './fun.js';
import { PLACES, PROPS, SPOTS } from './props.js';
import { q } from './quality.js';
import { rest } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const quadGeo = new THREE.PlaneGeometry(1, 1);
/** Half width and half depth of an island. The original ones were 45 by 45, WIDER moves its layout to the new size. */
export const HX = 59, HZ = 57, WIDER = 1.27;
const CX = -0.4, STEP = HZ * 2 + GAP, BEACH = 20;
/** Centre of every area. The last one is the arena of the boss, which is only half as deep. */
export const LOC_Z = [0, STEP, STEP * 2, STEP * 3];
const ARENA = 52, BOSS_Z = LOC_Z[3] - 6.2;
/** Tight groups of trees per island. */
const GROVES = 5;
/** Spots for more trees than the original had. */
const MORE_TREES = [[53, -33], [-54, -51], [53, -51], [27, -51], [9, -51], [53, -9], [-54, 51], [-9, -51]];
const petById = Object.fromEntries(items.pets.map((p) => [p.id, p]));
const eggById = Object.fromEntries(items.eggs.map((e) => [e.id, e]));

/** Builds a pet model from its pieces (body plus face). A pet that is still on its way shows up a little later. */
export function makePet(id, glow = 0) {
  const g = new THREE.Group();
  if (!rest.done && !hasParts(petById[id].body)) { rest.ready.then(() => g.add(...makePet(id, glow).children)); return g; }
  const walk = (n, parent, root) => {
    const o = new THREE.Group();
    if (!root) { o.position.fromArray(n.p); o.quaternion.fromArray(n.q); }
    o.scale.fromArray(n.s);
    (parts[n.mesh] || []).forEach((geo, i) => {
      const tex = (n.texs || []).find((t) => t[0] === i)?.[1] || n.tex;
      const face = !root;
      o.add(new THREE.Mesh(geo, surface({ map: textures[tex], color: n.col, transparent: face, side: face ? THREE.DoubleSide : THREE.FrontSide, lit: face ? 0.6 : 1, rim: glow === 2 ? [0.9, 0.4, 1] : glow === 1 ? [1, 0.8, 0.2] : null })));
    });
    (n.k || []).forEach((c) => walk(c, o, false));
    parent.add(o);
  };
  walk(petById[id].body, g, true);
  return g;
}

const hasParts = (n) => (!n.mesh || !!parts[n.mesh]) && (n.k || []).every(hasParts);

/**
 * Trees that only stand around are drawn together, one call for all trees of the same kind.
 * As soon as one is hit, falls, grows or fades, its own model takes over.
 */
class Forest {
  constructor(scene) { this.scene = scene; this.kinds = new Map(); this.view = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.s = new THREE.Sphere(); }

  clear() { for (const k of this.kinds.values()) for (const m of k.meshes) { this.scene.remove(m); m.dispose(); m.material.dispose(); } this.kinds.clear(); }

  kind(t) {
    const key = t.def.special || `${t.def.mesh}:${t.def.tex}`;
    let k = this.kinds.get(key);
    if (!k) {
      const list = treeParts(t.def, true);
      let h = 0; for (const [g] of list) { if (!g.boundingSphere) g.computeBoundingSphere(); h = Math.max(h, g.boundingSphere.center.length() + g.boundingSphere.radius); }
      k = { n: 0, r: h, meshes: list.map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, 220); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; x.count = 0; this.scene.add(x); return x; }) };
      this.kinds.set(key, k);
    }
    return k;
  }

  update(trees, cam) {
    for (const k of this.kinds.values()) k.n = 0;
    this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const far = q.far, c = cam.position;
    for (const t of trees) {
      if (t.boss) { t.o.visible = t.state !== 'gone' && Math.hypot(t.x - c.x, t.z - c.z) < q.far + 60; continue; }
      const d = Math.hypot(t.x - c.x, t.z - c.z), near = d < far;
      const still = t.state === 'up' && !t.flash && !t.fade && t.lean < 0.0006 && t.lean > -0.0006 && t.leanV < 0.002 && t.leanV > -0.002;
      t.o.visible = near && !still && t.state !== 'gone';
      if (!still || !near) continue;
      const k = this.kind(t);
      this.s.center.set(t.x, 0, t.z); this.s.radius = k.r;
      if (k.n >= 220 || !this.view.intersectsSphere(this.s)) continue;
      // The last steps before the edge of sight they grow out of the ground.
      const s = Math.min(1, (far - d) / 9), a = k.n++ * 16, co = Math.cos(t.yaw) * s, si = Math.sin(t.yaw) * s;
      for (const x of k.meshes) { const e = x.instanceMatrix.array; e[a] = co; e[a + 1] = 0; e[a + 2] = -si; e[a + 3] = 0; e[a + 4] = 0; e[a + 5] = s; e[a + 6] = 0; e[a + 7] = 0; e[a + 8] = si; e[a + 9] = 0; e[a + 10] = co; e[a + 11] = 0; e[a + 12] = t.x; e[a + 13] = 0; e[a + 14] = t.z; e[a + 15] = 1; }
    }
    for (const k of this.kinds.values()) for (const x of k.meshes) { x.count = k.n; x.visible = k.n > 0; if (k.n) { x.instanceMatrix.clearUpdateRanges(); x.instanceMatrix.addUpdateRange(0, k.n * 16); x.instanceMatrix.needsUpdate = true; } }
  }
}

export class World {
  constructor(scene, fx, sound, state) {
    Object.assign(this, { scene, fx, sound, state });
    this.group = new THREE.Group(); scene.add(this.group);
    this.forest = new Forest(scene); this.far = [];
    this.trees = []; this.pads = []; this.solids = []; this.floats = []; this.bridges = []; this.spinners = [];
    this.makeSky();
    this.info = new Label(512, 320, 0.0125, { onTop: true, order: 30 }); this.info.sprite.visible = false; scene.add(this.info.sprite);
    this.clock = 0; this.groundHidden = false; this.short = short;
    this.ways = layout.way.map((p) => [Math.min(HX - 8, Math.max(8 - HX, p[0] * WIDER)), Math.min(HZ - 8, Math.max(8 - HZ, p[2] * WIDER))]);
    this.fun = new Fun(this);
  }

  makeSky() {
    const day = { front: 'front_2048x2048', back: 'back_2048x2048_2', left: 'left_2048x2048_2', right: 'right_2048x2048', up: 'up_2048x2048_2', down: 'down_2048x2048' };
    const night = { front: 'front_2048x2048_2', back: 'back_2048x2048', left: 'left_2048x2048', right: 'right_2048x2048_2', up: 'up_2048x2048', down: 'down_2048x2048_2' };
    this.sky = new THREE.Group(); this.sky.renderOrder = -10;
    this.skyFaces = {};
    const dirs = { front: V(0, 0, 1), back: V(0, 0, -1), left: V(-1, 0, 0), right: V(1, 0, 0), up: V(0, 1, 0), down: V(0, -1, 0) };
    const g = new THREE.PlaneGeometry(1000, 1000);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.0005 + uv.getX(i) * 0.999, 0.0005 + (1 - uv.getY(i)) * 0.999);
    for (const n in dirs) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: textures[day[n]], depthWrite: false, depthTest: false, fog: false }));
      m.position.copy(dirs[n]).multiplyScalar(500);
      m.up.set(0, n === 'up' ? 0 : n === 'down' ? 0 : 1, n === 'up' ? -1 : n === 'down' ? 1 : 0);
      m.lookAt(0, 0, 0); m.renderOrder = -10; m.frustumCulled = false;
      m.userData = { day: textures[day[n]], night: textures[night[n]] };
      this.sky.add(m); this.skyFaces[n] = m;
    }
    this.scene.add(this.sky);
  }

  dusk(k) { if (k === this.duskK) return; this.duskK = k; for (const n in this.skyFaces) this.skyFaces[n].material.color.setRGB(1 - k * 0.9, 1 - k * 0.92, 1 - k * 0.78); }

  setNight(on) {
    for (const n in this.skyFaces) { const m = this.skyFaces[n]; m.material.map = on ? m.userData.night : m.userData.day; }
    const k = on ? 0.42 : 1;
    light.sky.value.setRGB(0.921 * k, 0.938 * k, 0.972 * (on ? 0.62 : 1)); light.side.value.setRGB(0.575 * k, 0.575 * k, 0.575 * (on ? 0.65 : 1));
    light.ground.value.setRGB(0.792 * k, 0.766 * k, 0.714 * k); light.sun.value.setRGB(0.55 * k * 0.8, 0.521 * k * 0.8, 0.444 * k);
  }

  // ---------------------------------------------------------------- building the map
  node(n, parent, skip) {
    if (skip?.(n) || n.off) return null;
    const o = new THREE.Group();
    o.name = n.n; o.position.fromArray(n.p); o.quaternion.fromArray(n.q); o.scale.fromArray(n.s);
    if (n.mesh && (n.mpb || !n.box) && !n.trigger) {
      const geo = n.mesh === 'builtin:10202' ? boxGeo : n.mesh === 'builtin:10210' ? quadGeo : geometries[n.mesh];
      const quad = geo === quadGeo;
      const m = n.mpb || { c: [1, 1, 1, 1], til: [1, 1], rainbow: 1 };
      const clear = (n.mat || [''])[0].endsWith('|4');
      const mesh = new THREE.Mesh(geo, surface({ map: m.t ? textures[m.t] : null, color: clear ? m.c : [m.c[0], m.c[1], m.c[2], 1], tile: [m.til[0], m.til[1], 0, 0], transparent: clear, side: quad ? THREE.DoubleSide : THREE.FrontSide, lit: quad ? 0 : 1, skin: m.rainbow ? 5 : 0 }));
      if (clear) mesh.renderOrder = 3;
      o.add(mesh); o.userData.mesh = mesh;
    }
    if (n.float !== undefined) this.floats.push({ o, y: n.p[1], k: Math.random() * 6 });
    parent.add(o);
    (n.k || []).forEach((c) => this.node(c, o, skip));
    return o;
  }

  /** Welds everything inside a group into a few meshes, so the browser has less to draw. */
  weld(group) {
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(), by = new Map();
    group.traverse((o) => {
      if (!o.isMesh) return;
      const u = o.material.uniforms, key = [u.uMap.value?.uuid, u.uColor.value.toArray(), u.uTile.value.toArray(), o.material.transparent, o.material.defines.SKIN].join('|');
      if (!by.has(key)) by.set(key, { m: o.material, g: [] });
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(o.matrixWorld.clone().premultiply(inv));
      by.get(key).g.push(g);
    });
    const out = new THREE.Group();
    group.updateMatrix(); out.position.copy(group.position); out.quaternion.copy(group.quaternion); out.scale.copy(group.scale); out.name = group.name;
    for (const { m, g } of by.values()) { const x = new THREE.Mesh(mergeGeometries(g), m); if (m.transparent) x.renderOrder = 3; out.add(x); }
    const p = group.parent; p.remove(group); p.add(out);
    return out;
  }

  load(index) {
    this.index = index;
    this.data = items.worlds[index];
    // Pictures of the old signs would otherwise stay in the memory of the graphics card.
    this.group.traverse((o) => o.userData.label?.dispose());
    this.group.clear();
    for (const t of this.trees) this.scene.remove(t.o);
    this.fun.clear(); this.forest.clear(); this.far = [];
    Object.assign(this, { trees: [], pads: [], solids: [], floats: [], bridges: [], spinners: [], locators: [], grounds: [], boss: null });
    const map = layout.map.k;
    const by = (list, n) => list.find((x) => x.n === n);
    const start = this.node(by(map, 'StartZone'), this.group, (n) => n.n === 'Leaderboards');
    this.paint(start.children[0], this.data.locs[0].ground); this.resize(start.children[0], -HZ - BEACH / 2, BEACH);
    const locs = by(map, 'Locations').k;
    for (let i = 0; i < 3; i++) this.location(i, locs[i]);
    this.lastLocation(locs[3]);
    this.refreshBridges(true);
  }

  paint(o, c) { const m = o.userData.mesh; if (m) { m.material.uniforms.uColor.value.set(c[0], c[1], c[2], 1); this.grounds.push(m); } }

  /** Stretches a floor of the original layout to the new size, the pattern on it keeps its scale. */
  resize(o, z, depth, width = HX * 2) {
    const t = o.userData.mesh?.material.uniforms.uTile.value;
    if (t) { t.x *= width / o.scale.x; t.y *= depth / o.scale.z; }
    o.scale.x = width; o.scale.z = depth; o.position.x = CX; o.position.z = z;
  }

  /** Walkable rectangle of an area: x from, x to, z from, z to. */
  limits(i) { return i === 3 ? [CX - HX, CX + HX, LOC_Z[3] - HZ, LOC_Z[3] - HZ + ARENA] : [CX - HX, CX + HX, LOC_Z[i] - HZ - (i ? 0 : BEACH), LOC_Z[i] + HZ]; }

  scenery(i, z, hz, back, gates, free) {
    const isle = makeIsland(Math.min(this.index * 3 + i, 14), { hx: HX, hz, back, gates, keep: (x, q) => Math.abs(x) > 6.5 && free.every(([a, b, r]) => Math.hypot(a - x - CX, b - q - z) > r + 1.2) });
    isle.o.position.set(CX, 0, z); this.group.add(isle.o); this.floats.push(...isle.floats);
    this.far.push({ o: isle.plants, z, r: hz, k: 'props' }, { o: isle.edge, z, r: hz, k: 'far' }, ...isle.floats.map((f) => ({ o: f.o, z, r: hz, k: 'land' })), { o: isle.ground[0], z, r: hz, k: 'land' });
  }

  location(i, n) {
    const d = this.data.locs[i], z = LOC_Z[i], seen = {};
    const skip = (c) => ['Borders', 'TreesSpawnPoints', 'Canvas', 'Locator', 'PetEgg', 'ShowcasePet', 'CFXR3 Hit Light B (Air)', 'Text (TMP)', 'Colliders', 'BridgeSections', 'GhostsSections'].includes(c.n) && (seen[c.n] = c, true);
    // Hidden parts of the layout are still needed here, the game shows them itself.
    const unhide = (c) => { if (c.n.startsWith('Group_')) delete c.off; (c.k || []).forEach(unhide); };
    unhide(n);
    const o = this.node(n, this.group, skip); o.position.z = z;
    const ground = o.children.find((c) => c.name === 'Ground');
    for (const c of o.children) if (c.name !== 'Ground') this.far.push({ o: c, z, r: 24, k: 'props' });
    this.paint(ground.children[0], d.ground); this.paint(ground.children[1], d.road);
    this.resize(ground.children[0], 0, HZ * 2); this.resize(ground.children[1], 0, HZ * 2, 9);
    this.bridge(i, d, o.children.find((c) => c.name === 'Bridge'));
    if (i > 0) this.locators.push({ i, o: this.wall(z - HZ - 0.2) });

    // Shops at the side of the road.
    const stand = (z0) => ({ x: -12.4, z: z + z0 });
    const egg = d.egg && eggById[d.egg];
    const shop = layout.map.k.find((x) => x.n === 'Locations').k[0].k;
    if (egg) {
      const e = this.node(shop.find((c) => c.n === 'PetEgg'), o, (c) => c.n === 'Text (TMP)');
      const cap = e.children[0], inner = cap.children.find((c) => c.name === 'Egg');
      cap.userData.mesh.material.uniforms.uColor.value.set(...egg.cap.slice(0, 3), 1);
      inner.userData.mesh.material = surface({ color: egg.col, rim: [0.35, 0.35, 0.35] });
      this.spinners.push({ o: inner, v: 0.9 });
      this.sign(egg.name, stand(-0.8), 9.2);
      this.pads.push({ type: 'egg', id: d.egg, i, ...stand(-0.8), h: 2.5, shift: true });
    } else {
      const p = this.node({ ...shop.find((c) => c.n === 'ShowcasePet'), off: 0 }, o, (c) => c.n === 'Text (TMP)' || c.n === 'Pet67');
      const pet = makePet(d.show); pet.scale.setScalar(2.5); pet.position.y = 3.4; pet.rotation.y = Math.PI; p.add(pet);
      this.floats.push({ o: pet, y: 3.4, k: 0 }); this.spinners.push({ o: pet, v: 0.8 });
      this.sign(petById[d.show].name.trim(), stand(-0.8), 8.4, '#ffe14a');
      this.pads.push({ type: 'pet', id: d.show, price: d.petPrice, i, ...stand(-0.8), h: 2.5, shift: true });
    }
    this.solids.push({ ...stand(-0.8), r: 2.5 });
    // The giant axe on the shop stand is one of the new ones, so players notice them.
    const axes = o.children.find((c) => c.name === 'Axes');
    const show = axes?.children.find((c) => c.name === 'Axe');
    if (show) {
      show.clear();
      const a = makeAxe(['X_Sakura', 'X_Dragon', 'X_Thunder', 'X_Void', 'X_Glitch', 'X_Galaxy'][(this.index * 3 + i) % 6]);
      a.scale.setScalar(2); a.position.y = 3.4; a.rotation.y = Math.PI / 2; show.add(a); this.spinners.push({ o: a, v: 1.1 }); this.floats.push({ o: a, y: 3.4, k: 1 });
    }
    this.sign('Axes', stand(20.8), 10);
    this.pads.push({ type: 'axes', i, ...stand(20.8), h: 2.5, shift: true }); this.solids.push({ ...stand(20.8), r: 1.2 });
    if (i === 0) { this.sign('x2', { x: 7.5, z: z - 1.2 }, 3.4, '#fffb00', 1.5); this.pads.push({ type: 'boost', i, x: 7.5, z: z - 1.2, h: 2.5 }); }
    for (const p of this.pads) if (p.shift) { p.x += 4.75; p.shift = false; }

    const pts = n.k.find((c) => c.n === 'TreesSpawnPoints').k;
    const specials = [3 + (i * 7) % 11, 14 + (i * 5) % 9];
    const spots = [...pts.map((p) => [p.p[0] * WIDER, p.p[2] * WIDER]), ...MORE_TREES];
    spots.forEach(([x, q], k) => this.plant(i, x, q + z, specials.includes(k), true));
    this.fun.place(i, CX, z, this.group);
    const things = [...this.pads.map((p) => [p.x, p.z, p.h + 1]), ...this.solids.map((p) => [p.x, p.z, p.r])];
    SPOTS.forEach(([x, q], k) => { const p = PROPS[PLACES[this.index * 3 + i][k]]; things.push([x + CX, q + z, Math.max(p.r, p.step || 0, p.goal ? 6 : p.reach || 2.5) + 1]); });
    // The place in front of a goal belongs to the ball.
    for (const p of this.fun.list) if (p.area === i && p.b) things.push([p.b.from.x, p.b.from.z, 5]);
    this.groves(i, z, things);
    const free = [...this.trees.filter((t) => t.loc === i && !t.boss).map((t) => [t.x, t.z, 2.2]), ...things];
    this.scenery(i, z, HZ, i ? 0 : BEACH, [i > 0, true], free);
  }

  /** Turns some of the single trees into tight groups, good to slice with the Ultra. */
  groves(i, z, things) {
    const r = random(this.index * 31 + i * 7 + 5), [x0, x1] = this.limits(i), mine = this.trees.filter((t) => t.loc === i), seeds = [];
    const fits = (x, q, seed) => x > x0 + 5 && x < x1 - 5 && Math.abs(q - z) < HZ - 5 && Math.abs(x - CX) > 8.5
      && things.every(([a, b, w]) => Math.hypot(a - x, b - q) > w + 2.4)
      && this.trees.every((t) => t === seed || t.grove === seed || t.loc !== i || Math.hypot(t.x - x, t.z - q) > 6.5);
    const ring = (t) => { const a = r() * 6.28; return [0, 1, 2, 3, 4, 5].map((k) => { const d = 4.5 + r() * 0.7, b = a + (k / 6) * 6.283; return [t.x + Math.sin(b) * d, t.z + Math.cos(b) * d]; }).filter(([x, q]) => fits(x, q, t)); };
    const order = mine.map((t) => ({ t, spots: ring(t), k: r() })).filter((o) => o.spots.length >= 4).sort((a, b) => a.k - b.k);
    for (const { t, spots } of order) {
      if (seeds.length === GROVES) break;
      if (seeds.some((s) => Math.hypot(s.x - t.x, s.z - t.z) < 24)) continue;
      seeds.push(t); t.grove = t;
      for (const [x, q] of spots.slice(0, 5)) this.plant(i, x, q, false, true).grove = t;
    }
  }

  /** A bridge of its own design: three parts that are either built or only an outline. */
  bridge(i, d, old) {
    const n = this.index * 3 + i, z0 = LOC_Z[i] + HZ, made = [0, 1, 2].map((k) => makePart(n, k));
    old.position.z = z0 - LOC_Z[i] - 5 + 27.75;
    const b = { i, n, z0, name: BRIDGES[n].name, chips: BRIDGES[n].chips, need: ISLANDS[d.id].bridge, key: d.id, real: made.map((m) => m.real), ghost: made.map((m) => m.ghost), moves: made.map((m) => m.moves), keys: made.map((m) => m.keys), label: new Label(640, 200, 0.0175), shown: -1, done: 0 };
    made.forEach((m, k) => {
      for (const o of [m.real, m.ghost]) { o.position.set(CX, 0, z0 + k * PART); this.group.add(o); }
      this.far.push({ o: m.real, z: z0 + (k + 0.5) * PART, r: PART / 2, k: 'far', on: () => k < b.done }, { o: m.ghost, z: z0 + (k + 0.5) * PART, r: PART / 2, k: 'props', on: () => k >= b.done });
      for (const o of m.extra) { o.position.x += CX; o.position.z += z0; this.group.add(o); this.solids.push({ x: o.position.x, z: o.position.z, r: 1.4 }); }
    });
    b.label.sprite.position.set(CX, 7.4, z0 - 3); this.group.add(b.label.sprite);
    this.bridges.push(b);
    this.pads.push({ type: 'bridge', i, x: CX, z: z0 - 5, h: 4 });
  }

  wall(z) {
    const m = new THREE.Mesh(boxGeo, surface({ color: [0.5, 0.5, 0.5, 0.5], map: textures.grasstexture, tile: [10, 20, 0, 0], transparent: true }));
    m.position.set(CX, 23, z); m.scale.set(HX * 2, 48, 0.3); m.renderOrder = 4; this.group.add(m);
    return m;
  }

  sign(text, at, y, color = '#ffffff', k = 1) {
    const l = new Label(512, 128, 0.0135 * k).draw((g, w, h) => ink(g, text, w / 2, h / 2, text.length > 11 ? 58 : 76, color));
    l.sprite.position.set(at.x, y, at.z); this.group.add(l.sprite); this.far.push({ o: l.sprite, z: at.z, r: 0, k: 'props' });
    return l;
  }

  lastLocation(n) {
    const last = this.index === items.worlds.length - 1, z = BOSS_Z;
    n = JSON.parse(JSON.stringify(n));
    for (const c of n.k) if (c.n === 'TrophyZone') delete c.off;
    const o = this.node(n, this.group, (c) => ['Borders', 'Locator', 'BossTree', 'Colliders', 'Portal blue', 'Lock', 'PortalText', 'TrophyText'].includes(c.n) || c.n === (last ? 'Portal' : 'TrophyZone'));
    o.position.z = z;
    const floor = o.children.find((c) => c.name === 'Ground').children[0];
    this.paint(floor, this.data.locs[2].ground); this.resize(floor, LOC_Z[3] - HZ + ARENA / 2 - z, ARENA);
    this.locators.push({ i: 3, o: this.wall(LOC_Z[3] - HZ - 0.2) });
    if (!last) {
      const p = o.children.find((c) => c.name === 'Portal');
      for (const c of [...p.children]) if (c.name.startsWith('Column')) this.weld(c);
      const mat = shade(F.galaxy); mat.uniforms.uA.value.set('#d9fbff'); mat.uniforms.uB.value.set('#2f7bff'); mat.uniforms.uK.value = 1;
      const s = new THREE.Mesh(quadGeo, mat); s.position.set(1.2, 5.2, 4.85); s.scale.set(6.8, 9, 1); p.add(s);
      const back = new THREE.Mesh(quadGeo, surface({ color: [0.05, 0.1, 0.35, 0.75], transparent: true, lit: 0, side: THREE.DoubleSide })); back.position.set(1.2, 5.6, 4.95); back.scale.set(6.2, 10.5, 1); p.add(back);
      const lock = new THREE.Sprite(glowSprite('portallocktexture')); lock.position.set(1.2, 5.4, 4.2); lock.scale.set(6.6, 6.6, 1); p.add(lock);
      this.portal = { mat, lock };
      this.pads.push({ type: 'portal', x: 0.6, z: z - 29.17 + 7.2, h: 4.5, hz: 2.6, quiet: true });
      this.solids.push({ x: -8.4, z: z - 22, r: 1.9 }, { x: 9.7, z: z - 22, r: 1.9 });
    } else {
      this.portal = null;
      this.pads.push({ type: 'trophy', x: 1.7, z: z - 24.2, h: 7.5 });
      this.solids.push({ x: 1.7, z: z - 24.2, r: 5.6 });
    }
    const t = new Label(720, 400, 0.0165).draw((g, w) => {
      ink(g, 'Defeat the boss', w / 2, 70, 62, '#58ff6a'); ink(g, last ? 'and claim the trophy!' : 'and open the portal!', w / 2, 150, 62, '#58ff6a');
      ink(g, 'It heals when you', w / 2, 270, 44); ink(g, 'walk away!', w / 2, 330, 44);
    });
    t.sprite.position.set(-0.24 + 1.2, 6.2, z - 26.5);
    const info = o.children.find((c) => c.name === 'BossInfo');
    if (info) { info.position.set(17, 0, -20); info.quaternion.setFromAxisAngle(V(0, 1, 0), Math.PI / 2 + 1.2); t.sprite.position.set(17, 6.2, z - 21); this.solids.push({ x: 17, z: z - 20, r: 3 }); }
    this.group.add(t.sprite);

    // The boss
    const d = this.data.boss;
    const b = (this.boss = { boss: true, loc: 3, x: -31, z: z - 23.6, o: new THREE.Group(), hp: d.hp, max: d.hp, cups: d.cups, state: 'up', t: 0, r: 1.35 * d.scale, name: 'BOSS', lean: 0, leanV: 0, flash: 0, def: d, attack: 4, chips: ['#8a552a', '#59b23a'], mats: [] });
    const body = new THREE.Group(); b.body = body;
    for (const [g, m] of treeParts(d)) { body.add(new THREE.Mesh(g, m)); b.mats.push(m); }
    body.scale.setScalar(d.scale); b.tilt = new THREE.Group(); b.tilt.add(body); b.o.add(b.tilt);
    b.o.position.set(b.x, -0.72, b.z); b.o.rotation.y = 2.094;
    if (Math.abs(d.face[1]) < 100) {
      const face = new THREE.Mesh(quadGeo, new THREE.MeshBasicMaterial({ map: iconTexture('bossfaces_0'), transparent: true, side: THREE.DoubleSide, alphaTest: 0.4 }));
      face.position.fromArray(d.face); face.rotation.y = Math.atan2(d.face[0], d.face[2]); face.scale.set(6.4, 6.4, 1);
      b.tilt.add(face); b.face = face;
    }
    this.scene.add(b.o); this.trees.push(b); this.solids.push({ x: b.x, z: b.z, r: b.r });
    if (this.state.bossDone(this.index)) { b.state = 'gone'; b.o.visible = false; b.dead = true; }
    this.refreshPortal();
    this.scenery(2, LOC_Z[3] - HZ + ARENA / 2, ARENA / 2, 0, [true, false], [[b.x, b.z, b.r + 3], [1.2, z - 23, 11], [17, z - 20, 5]]);
  }

  refreshPortal() {
    if (!this.portal) return;
    const shut = !this.state.bossDone(this.index);
    this.portal.lock.visible = shut;
    this.solids = this.solids.filter((s) => !s.gate);
    if (shut) for (let x = -4.6; x < 7; x += 2.6) this.solids.push({ x: x, z: BOSS_Z - 21.9, r: 1.3, gate: true });
  }

  /** Trees that stand between the camera and the hero turn see-through. */
  clearView(cam, p, dt) {
    const dx = p.x - cam.x, dz = p.z - cam.z, l = dx * dx + dz * dz || 1;
    const reach = Math.sqrt(l) + 12;
    for (const list of [this.trees, this.fun.list]) for (const t of list) {
      if (!t.fade && Math.abs(t.x - cam.x) + Math.abs(t.z - cam.z) > reach * 1.5) continue;
      if (t.boss || t.state === 'gone') continue;
      const k = ((t.x - cam.x) * dx + (t.z - cam.z) * dz) / l, u = Math.min(Math.max(k, 0), 1);
      const d = Math.hypot(t.x - cam.x - dx * u, t.z - cam.z - dz * u);
      const want = k > -0.25 && k < 0.86 && d < (t.def?.build ? (t.r || 1.5) + 1.6 : 4.4) ? 0.75 : 0, now = t.fade || 0;
      if (want === now) continue;
      t.fade = want > now ? Math.min(want, now + dt * 5) : Math.max(want, now - dt * 5);
      for (const m of t.mats) m.uniforms.uFade.value = t.fade;
    }
  }

  // ---------------------------------------------------------------- bridges
  refreshBridges(first) {
    for (const b of this.bridges) {
      const done = this.state.bridge(this.index, b.i), part = this.state.bridgeWood(this.index, b.i);
      b.real.forEach((g, k) => {
        const on = k < done;
        if (on && !g.userData.on && !first) this.dropSection(g, b, k);
        g.userData.on = on; g.visible = on; b.ghost[k].visible = !on;
      });
      b.done = done;
      const key = `${done}:${Math.floor(part)}`;
      if (b.shown !== key) {
        b.shown = key;
        const total = b.need * 3, have = done * b.need + part;
        b.label.draw((g, w) => {
          ink(g, `Bridge parts built ${done}/3`, w / 2, 42, 46, '#ffe43a');
          g.fillStyle = '#0a0a10'; round(g, 40, 92, w - 80, 78, 20); g.fillStyle = '#e8eef2'; round(g, 48, 100, w - 96, 62, 14);
          g.fillStyle = '#6dff68'; const f = (w - 96) * Math.min(1, have / total); if (f > 6) round(g, 48, 100, Math.max(f, 26), 62, 14);
          ink(g, `${short(have)}/${short(total)}`, w / 2 - 20, 131, 44);
          const i = pic('wood'); g.drawImage(i, w / 2 + 110, 98, 66, 66);
        });
        b.label.sprite.visible = done < 3;
      }
    }
    for (const l of this.locators) l.o.visible = this.state.bridge(this.index, l.i - 1) < 3;
  }

  dropSection(g, b, k) {
    const p = V(CX, 0.5, b.z0 + (k + 0.5) * PART);
    g.position.y = 16;
    this.sound.sfx('bridgefall');
    this.fx.tween(0.42, (t) => { g.position.y = 16 * (1 - t * t); }, () => {
      g.position.y = 0; this.fx.rumble(0.5); this.fx.wave(p, { r: 12, a: '#ffffff', b: '#ffd24a', y: 0.7 });
      this.fx.dust(p, 18, { x: 0, y: 0.4, z: 0 }, 1.8);
      this.fx.spray(40, { p: p.clone().setY(3), v: 15, g: 14, life: 1.1, size: 0.8, k: 1, color: [...b.chips, '#ffffff'] });
    });
  }

  /** Moving pieces of the bridges and everything that reacts to feet. */
  playBridges(dt, player, cam) {
    const t = this.clock, p = player?.pos;
    for (const b of this.bridges) {
      if (cam.z < b.z0 - 150 || cam.z > b.z0 + GAP + 150) continue;
      for (let k = 0; k < b.done; k++) {
        const z = p ? p.z - b.z0 - k * PART : -99, x = p ? p.x - CX : -99, on = p && player.grounded && p.y < 0.2 && z > -1 && z < PART + 1 && Math.abs(x) < 8;
        for (const m of b.moves[k]) {
          m.move(m.o, t, b);
          if (m.squeak && on && Math.abs(z - m.p[2]) < 2.2 && !(m.quiet > t)) { m.quiet = t + 1.6; this.sound.synth('squeak', 0.75 + Math.random() * 0.3); m.hop = 1; }
          if (m.squeak) { m.hop = Math.max(0, (m.hop || 0) - dt * 2.5); m.o.scale.y = (m.k || 1) * (1 - Math.sin(m.hop * Math.PI) * 0.2); }
          if (m.breath) this.breathe(m, t, p);
        }
        let hit = null;
        for (const q of b.keys[k]) { const r = q.rect, in_ = on && x > r[0] && x < r[1] && z > r[2] && z < r[3]; q.want = in_; if (in_ && (!hit || q.top)) hit = q; }
        for (const q of b.keys[k]) {
          const down = q === hit; if (down && !q.on) this.pressKey(q, b, k, p);
          q.on = down; q.down += ((down ? 1 : 0) - q.down) * Math.min(1, dt * (down ? 30 : 7));
          q.o.position.y = q.y - q.down * 0.24; if (q.glow || q.name === 'white') q.o.children[0].material.uniforms.uFlashK.value = q.down * (q.glow ? 0.55 : 0);
        }
      }
    }
  }

  pressKey(q, b, k, p) {
    const at = V(p.x, 0.3, p.z);
    if (q.note !== undefined) { this.sound.synth('piano', q.note); this.fx.spray(3, { p: at, v: 5, g: -3, up: true, life: 0.8, size: 0.7, k: 1, color: ['#ffc93a', '#ff6fae', '#58d8ff'], spin: 4 }); } else if (q.chime !== undefined) { this.sound.synth('chime', q.chime); this.fx.spray(4, { p: at, v: 5, g: 2, up: true, life: 0.7, size: 0.6, k: 1, color: b.chips, spin: 6 }); } else this.sound.synth('key');
  }

  /** Dennis sneezes fire from time to time. */
  breathe(m, t, p) {
    m.next ??= t + 4; if (t < m.next) return;
    const k = t - m.next, o = m.o, f = V(0, -0.2, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), at = o.localToWorld(V(0, -0.8, 4.6));
    if (k < 0.03 && p && p.distanceTo(at) < 70) this.sound.synth('roar');
    this.fx.spray(5, { p: at, r: 0.5, dir: { x: f.x, y: f.y + 0.1, z: f.z }, spread: 0.16, v: 26, g: -4, drag: 1.2, life: 0.75, size: 1.9, color: ['#fff3a0', '#ff9a1a', '#ff4a12'], color2: '#7a0c00' });
    if (k > 1.1) m.next = t + 7 + Math.random() * 5;
  }

  // ---------------------------------------------------------------- where one can stand
  inside(x, z) {
    const path = Math.abs(x - CX) < 6.1;
    for (let i = 0; i < 4; i++) {
      const [x0, x1, z0, z1] = this.limits(i), rim = 1.3;
      if (z < z0 || z > z1) continue;
      // The decorated border can not be crossed, only the openings in front of the bridges.
      return x > x0 + rim && x < x1 - rim && (z > z0 + rim || (path && i > 0)) && (z < z1 - rim || (path && i < 3));
    }
    // Only the finished parts of a bridge can be walked on, so nobody runs into the gap by accident.
    const b = path && this.bridges.find((q) => z > q.z0 && z < q.z0 + GAP);
    return !!b && Math.floor((z - b.z0) / PART) < b.done;
  }

  blocked(z0, z1) { return this.locators.some((l) => l.o.visible && (z0 - l.o.position.z) * (z1 - l.o.position.z) <= 0); }

  floor(x, z) {
    for (const b of this.bridges) if (z > b.z0 && z < b.z0 + GAP) return Math.floor((z - b.z0) / PART) < b.done ? 0 : -100;
    return 0;
  }

  locOf(z) { const k = HZ + GAP / 2; return z < k ? 0 : z < LOC_Z[1] + k ? 1 : z < LOC_Z[2] + k ? 2 : 3; }

  // ---------------------------------------------------------------- trees
  plant(loc, x, z, special, instant) {
    const t = { loc, x, z, o: new THREE.Group(), r: 1.9, lean: 0, leanV: 0, flash: 0, t: 0, yaw: Math.random() * 6.28 };
    t.o.position.set(x, 0, z);
    this.scene.add(t.o); this.trees.push(t);
    this.dress(t, special); t.state = 'up';
    if (!instant) this.grow(t);
    return t;
  }

  dress(t, special) {
    const d = this.data.locs[t.loc], roll = Math.random();
    const names = Object.keys(SPECIAL);
    let def;
    if (special || roll < 0.07) {
      const id = names[Math.floor(Math.random() * names.length)], s = SPECIAL[id];
      def = { special: id, more: s.hp, cups: d.common.cups * s.cups, name: s.name, gift: s.gift, note: s.note, chips: s.chips };
    } else def = roll < 0.22 ? d.rare : d.common;
    t.def = def; this.redress(t);
  }

  /** Builds the model that belongs to t.def. */
  redress(t) {
    const def = t.def;
    t.hp = t.max = Math.ceil(ISLANDS[this.index * 4 + t.loc].hp * (def.more || 1)); t.cups = def.cups; t.special = def.special; t.chips = def.chips;
    for (const m of t.mats || []) m.dispose();
    t.o.clear(); t.mats = []; t.body = new THREE.Group(); t.body.rotation.y = t.yaw;
    for (const [g, m] of treeParts(def)) { const x = new THREE.Mesh(g, m); t.body.add(x); t.mats.push(m); }
    t.tilt = new THREE.Group(); t.tilt.add(t.body); t.o.add(t.tilt);
    t.o.visible = true; t.lean = 0; t.leanV = 0; t.flash = 0; t.fade = 0;
  }

  remove(t) { this.scene.remove(t.o); for (const m of t.mats) m.dispose(); this.trees = this.trees.filter((q) => q !== t); t.state = 'gone'; }

  grow(t) { t.state = 'grow'; t.t = 0; t.o.scale.setScalar(0.001); }

  /** Removes health and starts the fall when it reaches zero. Returns true when the tree went down. */
  hurt(t, dmg, from, { keep = false, power = 1, color } = {}) {
    if (t.state !== 'up') return false;
    t.hp = Math.max(keep ? Math.min(1, t.hp) : 0, t.hp - dmg);
    t.leanDir = Math.atan2(t.x - from.x, t.z - from.z);
    t.leanV = Math.min(t.leanV + 2.2 * power, 5); t.flash = keep ? 0.28 : 0.55;
    for (const m of t.mats) m.uniforms.uFlash.value.set(color || '#ffffff');
    if (t.hp > 0) return false;
    t.state = 'fall'; t.t = 0;
    return true;
  }

  updateTree(t, dt) {
    if (t.flash > 0) { t.flash = Math.max(0, t.flash - dt * 4.5); for (const m of t.mats) m.uniforms.uFlashK.value = t.flash; }
    if (t.state === 'up') {
      if (Math.abs(t.lean) > 0.0005 || Math.abs(t.leanV) > 0.001) {
        t.leanV += (-t.lean * 190 - t.leanV * 7) * dt; t.lean += t.leanV * dt;
        const a = t.lean * (t.boss ? 0.25 : 0.55), d = t.leanDir || 0;
        t.tilt.rotation.set(Math.cos(d) * a, 0, -Math.sin(d) * a);
      }
    } else if (t.state === 'fall') {
      t.t += dt;
      const k = Math.min(t.t / 0.75, 1), d = t.leanDir || 0;
      const a = (k * k * k) * (Math.PI / 2 - 0.06);
      const ax = V(Math.cos(d), 0, -Math.sin(d));
      t.tilt.quaternion.setFromAxisAngle(ax, a);
      if (k >= 1 && !t.thud) {
        t.thud = true;
        const end = V(t.x + Math.sin(d) * 8, 0.3, t.z + Math.cos(d) * 8);
        this.fx.rumble(t.boss ? 1.2 : 0.28); this.fx.dust(V(t.x + Math.sin(d) * 4, 0.3, t.z + Math.cos(d) * 4), 8, null, 1.8); this.fx.dust(end, 10, null, 2.2);
      }
      const e = Math.max(0, (t.t - 0.85) / 0.55);
      for (const m of t.mats) { m.uniforms.uCut.value = e > 0 ? 0.12 + e * 0.9 : 0; if (e > 0) m.uniforms.uFlash.value.set(t.special ? t.chips[0] : '#fff2a8'); }
      if (e >= 1) { t.state = 'gone'; t.t = 0; t.thud = false; t.o.visible = false; if (t.boss) t.dead = true; if (t.temp) this.gone = true; }
    } else if (t.state === 'gone') {
      t.t += dt;
      if (!t.boss && t.t > 9 + (t.yaw * 7) % 6) { this.dress(t); this.grow(t); if (Math.random() < 0.3) this.onGrow?.(t); }
    } else if (t.state === 'grow') {
      t.t += dt / 0.7;
      const k = Math.min(t.t, 1), s = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
      t.o.scale.set(s, Math.max(0.001, s * (0.6 + 0.4 * k)), s);
      if (k >= 1) { t.state = 'up'; t.o.scale.setScalar(1); }
    }
  }

  nearest(x, z, range, filter) {
    let best = null, bd = Infinity;
    for (const t of this.trees) {
      if (t.state !== 'up' || (filter && !filter(t))) continue;
      const d = Math.hypot(t.x - x, t.z - z) - t.r;
      if (d < range && d < bd) { bd = d; best = t; }
    }
    return best;
  }

  showInfo(t) {
    const s = this.info.sprite;
    if (!t) { s.visible = false; this.infoKey = null; return; }
    s.visible = true;
    const key = `${t.hp}|${t.max}|${t.cups}|${t.special}`;
    if (this.infoKey !== key || this.infoTree !== t) {
      this.infoKey = key; this.infoTree = t;
      this.info.draw((g, w) => {
        if (t.special || t.boss) ink(g, t.boss ? 'BOSS' : t.def.name, w / 2, 36, 46, t.boss ? '#ff4a3a' : t.chips[0]);
        const n = short(t.cups); g.font = '104px GameFont'; const tw = g.measureText(n).width;
        ink(g, n, w / 2 - 56, 124, 104); g.drawImage(pic('golden_trophy'), w / 2 - 56 + tw / 2 + 14, 70, 112, 112);
        g.fillStyle = '#0a0a10'; g.fillRect(56, 206, w - 112, 78); g.fillStyle = '#ffffff'; g.fillRect(63, 213, w - 126, 64);
        g.fillStyle = t.boss ? '#ff5a4a' : '#6dff68'; g.fillRect(63, 213, (w - 126) * Math.max(0, t.hp / t.max), 64);
        ink(g, `${short(Math.ceil(t.hp))}/${short(t.max)}`, w / 2, 246, 50);
      });
    }
    const d = this.fx.camera.position, k = t.boss ? 2.2 : 1, off = t.boss ? t.r + 3 : 2.2, len = Math.hypot(d.x - t.x, d.z - t.z) || 1;
    s.position.set(t.x + ((d.x - t.x) / len) * off, t.boss ? 13.5 : 5.4, t.z + ((d.z - t.z) / len) * off);
    fit(s, this.fx.camera, 6.4 * k, 4 * k, (this.fx.camera.aspect < 1 ? 0.42 : 0.25) * (t.boss ? 1.4 : 1));
  }

  /** Takes everything out of the picture that is too far away for this device. */
  cull(cam) {
    const z = cam.position.z;
    for (const f of this.far) f.o.visible = Math.abs(z - f.z) - f.r < q[f.k] && (!f.on || f.on());
    this.forest.update(this.trees, cam);
  }

  update(dt, real, center) {
    this.clock += dt; light.time.value = this.clock;
    this.sky.position.copy(center);
    for (const f of this.floats) f.o.position.y = f.y + Math.sin(this.clock * (f.slow ? 0.5 : 1.8) + f.k) * (f.slow ? 1.1 : 0.22);
    for (const s of this.spinners) s.o.rotation.y += s.v * dt;
    for (const t of this.trees) this.updateTree(t, dt);
    if (this.gone) { this.gone = false; for (const t of this.trees.filter((q) => q.temp && q.state === 'gone')) this.remove(t); }
    if (this.portal) this.portal.mat.uniforms.uT.value += dt;
    const player = this.game?.player;
    this.playBridges(dt, player, center); if (player) this.fun.update(dt, player, center);
    void real;
  }
}

function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill(); }
const iconTex = {};
export function iconTexture(name) {
  if (!iconTex[name]) { const i = pic(name); const t = makeTexture(i, { repeat: false }); t.flipY = true; iconTex[name] = t; }
  return iconTex[name];
}
function glowSprite(name) { return new THREE.SpriteMaterial({ map: iconTexture(name), transparent: true, depthWrite: false }); }
export { petById, eggById, icons, glowMaterial };
