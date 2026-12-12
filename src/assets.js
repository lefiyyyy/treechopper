import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import raw from './assets/data/items.json';
import { balance } from './balance.js';
import layout from './assets/data/layout.json';
import { q } from './quality.js';

// The build decides what these addresses are: files next to the page (CrazyGames) or data inside the one HTML file.
const files = import.meta.glob('./assets/**/*.{glb,webp,m4a}', { eager: true, query: '?url', import: 'default' });

const pick = (dir, ext) =>
  Object.fromEntries(
    Object.entries(files)
      .filter(([path]) => path.startsWith(`./assets/${dir}/`) && path.endsWith(ext))
      .map(([path, uri]) => [path.slice(`./assets/${dir}/`.length, -ext.length), uri]),
  );

export const icons = pick('icons', '.webp');
export const sounds = pick('audio', '.m4a');
const textureUris = pick('textures', '.webp');
const modelUris = pick('models', '.glb');

const items = balance(raw);
export { items, layout };
export const textures = {};
export const geometries = {};
/** Models made of several pieces (each piece can have its own texture). */
export const parts = {};
export const rigs = {};

export async function bytes(uri) {
  if (!uri.startsWith('data:')) { const r = await fetch(uri); if (!r.ok) throw new Error(`${r.status} ${uri}`); return r.arrayBuffer(); }
  const raw = atob(uri.slice(uri.indexOf(',') + 1));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

function loadImage(uri) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('A picture could not be decoded'));
    img.src = uri;
  });
}

/** Smaller pictures for phones with little memory. */
function shrink(img, max) {
  if (Math.max(img.width, img.height) <= max) return img;
  const c = document.createElement('canvas'), k = max / Math.max(img.width, img.height);
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function makeTexture(img, { repeat = true } = {}) {
  const t = new THREE.Texture();
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = q.sharp;
  if (img) fill(t, img);
  return t;
}
function fill(t, img) { if ((img.width || 0) <= 32) t.magFilter = THREE.NearestFilter; t.image = img; t.needsUpdate = true; }

// ------------------------------------------------------------ what is needed first
const inMap = { models: new Set(['hero']), textures: new Set(['hero', 'texture_main', 'grasstexture']) };
const walk = (n) => { if (n.n === 'Leaderboards') return; if (n.mesh) inMap.models.add(n.mesh); if (n.mpb?.t) inMap.textures.add(n.mpb.t); (n.k || []).forEach(walk); };
layout.map.k.forEach(walk);
for (const a of items.axes) { inMap.models.add(a.mesh); inMap.textures.add(a.tex); }
for (const d of [items.worlds[0].boss, ...items.worlds[0].locs.flatMap((l) => [l.common, l.rare])]) { inMap.models.add(d.mesh); inMap.textures.add(d.tex); }
for (const n of ['front_2048x2048', 'back_2048x2048_2', 'left_2048x2048_2', 'right_2048x2048', 'up_2048x2048_2', 'down_2048x2048']) inMap.textures.add(n);

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const again = async (fn) => { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i > 2) throw e; await new Promise((ok) => setTimeout(ok, 600 * (i + 1))); } } };

async function loadTexture(name) {
  const img = await again(() => loadImage(textureUris[name]));
  fill(textures[name], /_2048x2048/.test(name) ? shrink(img, q.sky) : q.level === 0 ? shrink(img, name === 'hero' || name === 'texture_main' ? 1024 : 512) : img);
}

function keep(name, gltf) {
  if (name === 'hero' || name.endsWith('_rig')) { rigs[name] = gltf.scene; return; }
  const list = [];
  gltf.scene.traverse((o) => { if (o.isMesh) list.push(o.geometry); });
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.computeBoundingBox();
  }
  parts[name] = list;
  geometries[name] = list[0];
}

async function load(models, pics, step, gently) {
  await Promise.all([
    ...pics.map(async (n) => { try { await loadTexture(n); } catch (e) { if (!gently) throw e; } step(); }),
    (async () => {
      // A few downloads at once, but one after the other is unpacked, so that the game never stutters.
      const todo = models.map((n) => ({ n, data: null })), start = (i) => { const t = todo[i]; if (t && !t.data) { t.data = again(() => bytes(modelUris[t.n])); t.data.catch(() => {}); } };
      for (let i = 0; i < todo.length; i++) {
        for (let k = 0; k < 8; k++) start(i + k);
        keep(todo[i].n, await loader.parseAsync(await todo[i].data, ''));
        step();
        if (gently) await new Promise((ok) => setTimeout(ok, 12));
      }
    })(),
  ]);
}

/** Everything else: the other worlds, all pets and all characters. ready resolves when really everything is there. */
export const rest = { done: false };
rest.ready = new Promise((ok) => { rest.finish = ok; });

const has = (set, uris, yes) => Object.keys(uris).filter((n) => set.has(n) === yes);

export async function loadAssets(onProgress) {
  for (const n in textureUris) textures[n] = makeTexture(null);
  const models = has(inMap.models, modelUris, true), pics = has(inMap.textures, textureUris, true);
  const total = models.length + pics.length; let done = 0;
  await load(models, pics, () => onProgress(++done / total), false);
}

/** gently: in the background while somebody plays. */
export async function loadRest(onProgress, gently) {
  // The people on the islands come first, then the pets and the other worlds.
  const models = has(inMap.models, modelUris, false).sort((a, b) => /_rig|hair/.test(b) - /_rig|hair/.test(a)), pics = has(inMap.textures, textureUris, false);
  const total = models.length + pics.length; let done = 0;
  const step = () => onProgress?.(Math.min(1, ++done / total));
  for (;;) {
    try { await load(models.filter((n) => !parts[n] && !rigs[n]), pics, step, gently); break; } catch (e) { console.error(e); await new Promise((ok) => setTimeout(ok, 4000)); pics.length = 0; }
  }
  rest.done = true; rest.finish();
  // Pictures for the menus, so that they open without empty boxes.
  if (gently) for (const n in icons) if (!icons[n].startsWith('data:')) { const i = new Image(); i.src = icons[n]; await i.decode?.().catch(() => {}); }
}
