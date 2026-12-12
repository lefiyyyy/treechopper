import * as THREE from 'three';
import { geometries, items, rigs, textures } from './assets.js';
import { LOOKS } from './balance.js';
import { surface } from './materials.js';
import { Rig } from './rig.js';
import { Animator } from './anim.js';
import { makeAxe } from './axes.js';
import { q } from './quality.js';

const c = (hex) => new THREE.Color(hex).toArray();
const SKIN = { galaxy: 1, lava: 2, neon: 3, metal: 4, rainbow: 5, dye: 6 };

// ------------------------------------------------------------ skins for the player
/** The new character in his own colours, plus recolours of the same model. */
const HERO = [
  { id: 'Hero', name: 'Shadow' },
  { id: 'Hero_Crimson', name: 'Crimson', dye: ['#8f1020', '#e9e4ee'] },
  { id: 'Hero_Frost', name: 'Frost', dye: ['#2d6fb0', '#dff4ff'] },
  { id: 'Hero_Gold', name: 'Sunlight', dye: ['#b8860b', '#ffe36b'] },
  { id: 'Hero_Galaxy', name: 'Cosmos', fx: 'galaxy', a: '#180a4a', b: '#a43cff' },
];
const ORIGINAL = items.skins.map((s) => {
  const p = s._priceType;
  const special = { 'Skin 12': 900000, 'Skin 5': 1500 }[s.m_Name];
  return { id: s.m_Name, name: s.SkinTitle.replace(/([a-z])([A-Z])/g, '$1 $2').replace('Cock', 'Rooster'), price: special ?? (p.Type === 0 ? p.TrophiesPrice : 1000), icon: s.raw.Sprite, body: s.raw._bodyTexture, hair: s.raw._hairMesh, hairTex: s.raw._hairTexture, girl: ['Skin 2', 'Skin 4', 'Skin 6'].includes(s.m_Name) };
}).sort((a, b) => a.price - b.price);
const ALL = [...HERO.map((s) => ({ ...s, hero: true })), ...ORIGINAL];
/** Every skin the game knows. The bots still wear the old ones. */
export const skinById = Object.fromEntries(ALL.map((s) => [s.id, s]));
/** The skins a player can wear: the five looks of the hero, the capybara (Skin 9) and the rooster (Skin 10). */
for (const id in LOOKS) skinById[id].price = LOOKS[id];
export const SKINS = Object.keys(LOOKS).map((id) => skinById[id]).sort((a, b) => a.price - b.price);

// ------------------------------------------------------------ one-of-a-kind skins for the bots
const o = (id) => skinById[id];
export const BOT_SKINS = [
  { ...o('Skin 1'), fx: 'galaxy', a: '#14083c', b: '#ff4fd0' },
  { ...o('Hero'), dye: ['#b01030', '#f4f0ff'] },
  { ...o('Skin 6'), fx: 'neon', a: '#0a0a1c', b: '#00ffe0' },
  { ...o('Skin 8'), fx: 'lava', a: '#1c1210', b: '#ff5a12' },
  { ...o('Skin 4'), fx: 'metal', a: '#8a5a00', b: '#ffe27a' },
  { ...o('Hero'), dye: ['#1f8f5a', '#e8ffd0'] },
  { ...o('Skin 10') },
  { ...o('Skin 11'), fx: 'rainbow', a: '#000000', b: '#ffffff' },
  { ...o('Skin 2'), fx: 'galaxy', a: '#042a3c', b: '#3fe0ff' },
  { ...o('Skin 5'), fx: 'metal', a: '#3a4258', b: '#f4f8ff' },
  { ...o('Hero'), dye: ['#e8dff5', '#ff7ab8'] },
  { ...o('Skin 9') },
  { ...o('Skin 7'), fx: 'lava', a: '#0c0a24', b: '#6a5cff' },
  { ...o('Skin 3'), fx: 'neon', a: '#1a0414', b: '#ff2a8a' },
  { ...o('Skin 12') },
  { ...o('Hero'), fx: 'neon', a: '#071018', b: '#58ff6a' },
];

function bodyMaterial(s) {
  const opts = { map: textures[s.hero ? 'hero' : s.body], dim: 0.2, rim: [0, 0, 0] };
  if (s.dye) Object.assign(opts, { skin: SKIN.dye, skinA: c(s.dye[0]), skinB: c(s.dye[1]) });
  else if (s.fx) Object.assign(opts, { skin: SKIN[s.fx], skinA: c(s.a), skinB: c(s.b) });
  return surface(opts);
}

let hairMarked = false;
/** Marks which points of the new character belong to his hair, so hair and clothes can be dyed separately. */
function markHair() {
  if (hairMarked) return;
  hairMarked = true;
  rigs.hero.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, head = m.skeleton.bones.findIndex((b) => /Head$/.test(b.name)), ix = g.attributes.skinIndex, w = g.attributes.skinWeight;
    const a = new Float32Array(g.attributes.position.count);
    for (let i = 0; i < a.length; i++) for (let k = 0; k < 4; k++) if (ix.getComponent(i, k) === head) a[i] += w.getComponent(i, k);
    g.setAttribute('hair', new THREE.BufferAttribute(a, 1));
  });
}

/** A complete person: body, hair, axe and the animator that moves them. */
export class Character {
  constructor(skin, axeId, { seed, bot = false } = {}) {
    markHair();
    this.skin = skin;
    this.hero = !!skin.hero;
    this.material = bodyMaterial(skin);
    this.rig = this.hero
      ? new Rig('hero', { scale: 4.95, material: this.material, outlined: bot && !q.outline ? 0 : 0.032, gripScale: 1 })
      : new Rig(skin.girl ? 'girlbody_rig' : 'boybody_rig', { material: this.material, gripScale: 1 });
    this.root = this.rig.root;
    this.materials = [this.material];
    if (!this.hero && skin.hair) {
      const hm = skin.fx && skin.fx !== 'rainbow' ? surface({ map: textures[skin.hairTex], skin: SKIN[skin.fx], skinA: c(skin.a), skinB: c(skin.b) }) : surface({ map: textures[skin.hairTex] });
      this.hair = new THREE.Mesh(geometries[skin.hair], hm);
      this.hair.frustumCulled = false;
      this.materials.push(hm);
      const head = this.rig.bones.Head, q = this.rig.rest.q.Head.clone().invert();
      // Hair models are made in the upright space of the head.
      this.hair.quaternion.copy(q);
      head.add(this.hair);
    }
    this.anim = new Animator({ hero: this.hero, seed });
    this.setAxe(axeId);
  }

  setAxe(id) {
    if (this.axeId === id) return;
    this.axeId = id;
    if (this.axe) this.rig.grip.remove(this.axe);
    this.axe = makeAxe(id);
    this.axe.scale.setScalar(this.hero ? 0.95 : 1);
    this.rig.grip.add(this.axe);
    this.rig.handlePoint = this.hero ? (v) => this.axe.localToWorld(v.set(0, -0.62, 0)) : null;
  }

  update(dt, motion) {
    this.rig.apply(this.anim.update(dt, motion));
    this.axe.rotation.z = this.anim.twirl;
  }

  /** Upper and lower end of the cutting edge in the world, used by the swing trail. */
  edge(a, b) {
    const u = this.axe.userData;
    this.axe.updateWorldMatrix(true, false);
    this.axe.localToWorld(a.set(0.1, u.top * 0.45, 0));
    this.axe.localToWorld(b.set(u.edge * 0.75, u.top * 0.95, 0));
  }

  flash(k) { for (const m of this.materials) m.uniforms.uFlashK.value = k; }

  headSize(k) { this.rig.bones.Head.scale.setScalar(k); }

  dispose() { this.root.removeFromParent(); this.materials.forEach((m) => m.dispose()); }
}
