import { items } from './assets.js';
import { AXES, axeById } from './axes.js';
import { petById } from './world.js';
import { SKINS, skinById } from './skins.js';
import { sdk } from './sdk.js';
import { gift } from './balance.js';

const fresh = () => ({
  v: 1, wood: 0, cups: 0, rebirths: 0, axes: ['Axe_1'], axe: 'Axe_1', skins: ['Hero'], skin: 'Hero',
  pets: [], on: [], nextPet: 1, trails: [], trail: null, world: 0, worlds: 1, parts: {}, put: {}, bosses: [], top: 0,
  daily: { next: 0, last: 0 }, spins: 1, freeSpin: 0, mad: [], found: [], trees: 0, specials: 0, guide: 0, played: 0, champion: 0, taught: false,
  opt: { sound: 0.8, music: 0.45, look: 1, names: true, bots: true, flash: true, auto: false, mouse: 'lock' },
});

export class State {
  constructor() {
    this.s = fresh();
    try {
      const old = JSON.parse(sdk.load() || 'null');
      // Whoever has already felled trees needs no lesson.
      if (old) this.s = { ...fresh(), taught: old.trees > 0 || old.rebirths > 0, ...old, opt: { ...fresh().opt, ...old.opt }, daily: { ...fresh().daily, ...old.daily } };
    } catch { /* a blocked or broken save simply starts a new game */ }
    this.tidySkins();
    this.session = 0; this.claimed = []; this.buffs = {}; this.boosters = {}; this.ultra = 0; this.ultraT = 0; this.trial = null; this.dirty = true; this.listeners = [];
  }

  /** Looks that are no longer sold leave the wardrobe. What they cost comes back as trophies. */
  tidySkins() {
    const k = this.s, gone = k.skins.filter((id) => !SKINS.some((s) => s.id === id));
    this.refund = gone.reduce((sum, id) => sum + (skinById[id]?.price || 0), 0);
    if (gone.length) { k.skins = k.skins.filter((id) => !gone.includes(id)); k.cups += this.refund; }
    if (!k.skins.includes('Hero')) k.skins.unshift('Hero');
    if (!k.skins.includes(k.skin)) k.skin = 'Hero';
  }

  /** The first island is loaded alone. Everybody who needs more than that waits a little longer. */
  get needsAll() { return this.s.world > 0 || !skinById[this.s.skin]?.hero; }

  save() { sdk.save(JSON.stringify(this.s)); }
  wipe() { this.s = fresh(); this.save(); }
  change() { this.dirty = true; }

  /** 0..19: how far the player has come. It decides titles and the size of gifts. */
  get level() { return Math.min(this.s.top, 20); }
  reach(world, loc) { const l = world * 4 + loc; if (l > this.s.top) { this.s.top = l; this.change(); } }
  get title() { return this.s.rebirths && this.s.top < 1 ? 'Rebirth' : items.titles[this.level] || 'Noob'; }

  get axe() { return axeById[this.trial?.id || this.s.axe]; }
  get petPower() { let m = 0; for (const u of this.s.on) { const p = this.s.pets.find((q) => q.u === u); if (p) m += this.petMult(p); } return Math.max(1, m); }
  petMult(p) { return petById[p.id].mult * [1, 1.6, 2.6][p.lv || 0]; }
  get slots() { return Math.min(9, 3 + this.s.rebirths); }
  // Trying an axe shows its moves, the damage stays that of the axe you own.
  get damage() { return Math.max(1, Math.round(axeById[this.s.axe].dmg * this.petPower * (1 + this.s.rebirths * 0.1) * (this.buff('power') ? 2 : 1) * (this.ultraT > 0 ? 2 : 1))); }
  get loot() { return Math.round(this.petPower * (1 + this.s.rebirths * 0.1) * (this.boost('cups') ? 2 : 1) * 10) / 10; }
  get chopRate() { return (this.boost('chop') ? 1.6 : 1) * (this.ultraT > 0 ? 1.55 : 1); }
  get runRate() { const t = items.trails.find((x) => x.id === this.s.trail); return 1 + (t ? t.effect / 100 : 0) + (this.buff('speed') ? 0.5 : 0) + (this.mad(6) ? 1.1 : 0); }
  get jumpRate() { return (this.buff('bounce') ? 2.2 : 1) * (this.mad(7) ? 2.6 : 1); }

  buff(n) { return (this.buffs[n] || 0) > 0; }
  boost(n) { return (this.boosters[n] || 0) > 0; }
  mad(type) { return this.s.mad.some((m) => m.type === type && m.left > 0); }

  addWood(n) { this.s.wood += Math.round(n * (this.boost('wood') ? 2 : 1)); this.change(); }
  addCups(n) { const v = Math.max(1, Math.round(n)); this.s.cups += v; this.change(); return v; }
  pay(n) { if (this.s.cups < n) return false; this.s.cups -= n; this.change(); return true; }

  // bridges are remembered per world and place
  bridge(w, i) { return this.s.parts[`${w}-${i}`] || 0; }
  bridgeWood(w, i) { return this.s.put[`${w}-${i}`] || 0; }
  putWood(w, i, need, amount) {
    const k = `${w}-${i}`;
    let have = (this.s.put[k] || 0) + amount, done = this.s.parts[k] || 0, built = 0;
    while (have >= need && done < 3) { have -= need; done++; built++; }
    if (done >= 3) { this.s.wood += Math.floor(have); have = 0; }
    this.s.put[k] = have; this.s.parts[k] = done; this.change();
    return built;
  }
  bossDone(w) { return this.s.bosses.includes(w); }

  addPet(id, lv = 0) {
    const p = { u: this.s.nextPet++, id, lv };
    this.s.pets.push(p);
    if (this.s.on.length < this.slots) this.s.on.push(p.u);
    this.change();
    return p;
  }
  equipBest() { this.s.on = [...this.s.pets].sort((a, b) => this.petMult(b) - this.petMult(a)).slice(0, this.slots).map((p) => p.u); this.change(); }
  canMerge(p) { return (p.lv || 0) < 2 && this.s.pets.filter((q) => q.id === p.id && (q.lv || 0) === (p.lv || 0)).length >= 3; }
  merge(p) {
    if (!this.canMerge(p)) return null;
    const use = this.s.pets.filter((q) => q.id === p.id && (q.lv || 0) === (p.lv || 0)).slice(0, 3).map((q) => q.u);
    this.s.pets = this.s.pets.filter((q) => !use.includes(q.u)); this.s.on = this.s.on.filter((u) => !use.includes(u));
    return this.addPet(p.id, (p.lv || 0) + 1);
  }

  get canRebirth() { return this.s.champion > this.s.rebirths || this.bossDone(Math.min(this.s.rebirths, 4)); }
  rebirth() {
    const k = this.s;
    Object.assign(k, { wood: 0, cups: 0, rebirths: k.rebirths + 1, axes: ['Axe_1'], axe: 'Axe_1', pets: [], on: [], world: 0, worlds: 1, parts: {}, put: {}, bosses: [], top: 0, mad: [] });
    this.change(); this.save();
  }

  gift(kind, row) { return gift(kind, row, this.s.top); }

  tick(dt) {
    this.session += dt; this.s.played += dt;
    for (const n in this.buffs) if (this.buffs[n] > 0) { this.buffs[n] -= dt; if (this.buffs[n] <= 0) this.change(); }
    for (const n in this.boosters) if (this.boosters[n] > 0) { this.boosters[n] -= dt; if (this.boosters[n] <= 0) this.change(); }
    for (const m of this.s.mad) m.left -= dt;
    if (this.s.mad.some((m) => m.left <= 0)) { this.s.mad = this.s.mad.filter((m) => m.left > 0); this.change(); }
    if (this.ultraT > 0) { this.ultraT -= dt; if (this.ultraT <= 0) { this.ultra = 0; this.change(); } }
    if (this.trial) { this.trial.left -= dt; if (this.trial.left <= 0) { this.trial = null; this.change(); } }
    this.saveT = (this.saveT || 0) + dt;
    if (this.saveT > 4) { this.saveT = 0; this.save(); }
  }
}
export { AXES };
