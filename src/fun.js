import * as THREE from 'three';
import { Label, speech } from './labels.js';
import { KIND } from './fx.js';
import { PLACES, PROPS, SPOTS, makeProp } from './props.js';
import { q as gfx } from './quality.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const CONFETTI = ['#ff4f9a', '#35c7ff', '#ffc531', '#7be04a', '#b06bff'];

/** Brings the funny things on the map to life: they talk, react to an axe, bounce, roll, run away and explode. */
export class Fun {
  constructor(world) {
    Object.assign(this, { world, fx: world.fx, sound: world.sound, state: world.state, list: [], clock: 0 });
    this.bubbles = [0, 1].map(() => { const l = new Label(520, 160, 0.0125, { order: 25 }); l.sprite.visible = false; world.scene.add(l.sprite); return { l, t: 0, p: null }; });
  }

  clear() { this.list = []; for (const b of this.bubbles) { b.t = 0; b.p = null; b.l.sprite.visible = false; } }

  /** Puts the eight things of one area on their spots. */
  place(area, cx, cz, group) {
    const n = this.world.index * 3 + area;
    PLACES[n].forEach((id, i) => {
      const [x, z] = SPOTS[i], p = makeProp(id, n + i), d = p.def;
      // Everybody looks towards the road, a bit to the side where the player comes from.
      const yaw = Math.atan2(-x * 0.7, -22 - z * 0.25);
      Object.assign(p, { area, x: cx + x, z: cz + z, home: [cx + x, cz + z], cz, yaw: d.sign ? yaw * 0.9 : yaw, t: Math.random() * 20, mute: 0, sq: 0, sv: 0, me: { x: 0, y: 0, z: 0, d: 999, hit: 0, talk: 0, lift: 0, run: false, gone: false }, mats: [], key: `${this.world.index}-${id}` });
      p.o.position.set(p.x, 0, p.z); p.o.rotation.y = p.yaw; group.add(p.o);
      p.o.traverse((m) => { if (m.isMesh) p.mats.push(m.material); });
      if (d.r && d.solid !== false) { p.r = d.r; this.world.solids.push({ x: p.x, z: p.z, r: d.r }); }
      if (p.ball) { const a = p.yaw; p.b = { r: d.ball, from: V(p.x + Math.sin(a) * (d.goal ? 9 : 0), d.ball, p.z + Math.cos(a) * (d.goal ? 9 : 0)), v: V(), wait: 0 }; p.ball.position.copy(p.b.from); group.add(p.ball); p.ball.traverse((m) => { if (m.isMesh) p.mats.push(m.material); }); }
      this.list.push(p);
    });
  }

  get total() { const w = this.world.index * 3; return new Set(PLACES.slice(w, w + 3).flat()).size; }
  get found() { return this.state.s.found.filter((k) => k.startsWith(`${this.world.index}-`)).length; }

  say(p, text) {
    const b = this.bubbles.find((q) => q.p === p) || this.bubbles.find((q) => q.t <= 0) || this.bubbles[0];
    b.p = p; b.t = 2.8; p.me.talk = 2.2; p.mute = 14;
    b.l.draw((g, w, h) => speech(g, w, h, text));
  }

  /** The first time something is discovered it pays a small reward. */
  discover(p) {
    const s = this.state, d = this.world.data.locs[p.area];
    if (s.s.found.includes(p.key)) return;
    s.s.found.push(p.key);
    const all = this.found >= this.total, cups = s.addCups(d.common.cups * s.loot * (all ? 25 : 4)), ui = this.world.game.ui;
    ui.toast(all ? 'You found every funny thing here!' : `${p.def.name[0].toUpperCase()}${p.def.name.slice(1)} found! ${this.found}/${this.total}`, '#ffe43a', all ? 4 : 2.4);
    ui.float(`+${this.world.short(cups)}`, 'golden_trophy', V(p.x, 5, p.z), { big: true, color: '#ffe43a' });
    this.sound.sfx('yay', { vol: 0.5 }); this.confetti(V(p.x, 4, p.z), all ? 90 : 34);
  }

  confetti(p, n = 40) { this.fx.spray(n, { p, v: 13, g: 11, drag: 1.2, life: 1.6, size: 0.45, k: KIND.square, color: CONFETTI, add: false, spin: 10, hold: 0.8, grow: 0.9, up: true }); }

  /** An axe swings through the air: maybe there is something funny in front of it. */
  poke(pos, yaw) {
    let best = null, bd = 99;
    for (const p of this.list) {
      const at = p.b ? p.ball.position : p, dx = at.x - pos.x, dz = at.z - pos.z, d = Math.hypot(dx, dz) - (p.b ? p.b.r : p.r || p.def.reach || p.def.step || 2);
      const front = Math.cos(Math.atan2(dx, dz) - yaw);
      if (d < 3.4 && (front > 0.2 || d < 0.6) && d < bd && !p.me.gone && p.me.lift < 0.1) { bd = d; best = p; }
    }
    if (best) this.hit(best, pos, yaw);
    return !!best;
  }

  hit(p, pos, yaw) {
    const { fx, sound } = this, d = p.def, me = p.me, at = p.b ? p.ball.position.clone() : V(p.x + (pos.x - p.x) * 0.5, 2.6, p.z + (pos.z - p.z) * 0.5);
    if (me.hit > 0 && d.long) return;
    fx.hitStop = Math.max(fx.hitStop, 0.03); fx.rumble(0.18); fx.burst(at, { r: 1.8, a: '#ffffff', b: '#ffd24a', dur: 0.18 });
    fx.spray(9, { p: at, v: 9, g: 14, life: 0.7, size: 0.6, k: KIND.star, color: ['#ffd24a', '#ffffff', '#ff8ac0'], spin: 9 });
    if (p.b) { this.kick(p, Math.sin(yaw), Math.cos(yaw), 40, 15); this.discover(p); return; }
    p.sv = 7; me.hit = d.long || 0.6; sound.synth(d.sound || 'boing'); this.discover(p);
    if (d.hit !== 'boom') this.say(p, pick(d.say));
    this[`do_${d.hit}`]?.(p);
    if (d.flee) this.caught(p);
  }

  // ---------------------------------------------------------------- special reactions
  do_door(p) {
    if (p.used > this.clock) return;
    p.used = this.clock + 5;
    const pl = this.world.game.player, ways = this.world.ways, w = pick(ways);
    this.fx.burst(V(p.x, 4, p.z), { r: 6, a: '#ffffff', b: '#b08aff' }); this.sound.synth('warp');
    this.fx.at(0.35, () => { this.fx.flash(0.5, '#d8c0ff'); pl.teleport(w[0], p.cz + w[1], pl.yaw); pl.pos.y = 14; pl.grounded = false; this.fx.burst(V(w[0], 14, p.cz + w[1]), { r: 5, a: '#ffffff', b: '#b08aff' }); this.fx.at(0.8, () => this.world.game.ui.toast('Told you. Nowhere.', '#d8c0ff')); });
  }

  do_f(p) { this.fx.sign('F', V(p.x, 7.6, p.z), { size: 5, color: '#ffffff', edge: '#2a3350', dur: 1.2 }); }

  do_launch(p) {
    const me = p.me, body = p.ids.body, y = body.position.y; let boom = false;
    this.sound.synth('charge');
    this.fx.tween(5.2, (k) => {
      const up = k < 0.45 ? Math.max(0, (k - 0.1) / 0.35) ** 2 * 46 : 46 * (1 - (k - 0.45) / 0.55) ** 1.0; me.lift = up; body.position.y = y + up; body.rotation.y = k < 0.45 ? up * 0.1 : 4.6 * (1 - (k - 0.45) / 0.55); body.rotation.z = k >= 0.45 ? Math.sin(k * 40) * 0.16 * (1 - k) * 2 : (Math.random() - 0.5) * 0.06;
      if (k > 0.1 && !boom) { boom = true; this.sound.synth('explode', 1.3); this.fx.rumble(0.6); this.fx.wave(V(p.x, 0, p.z), { r: 9, a: '#fff3b0', b: '#ff7a12' }); }
      if (k < 0.47 && k > 0.06) this.fx.spray(4, { p: V(p.x, y + up + 0.3, p.z), r: 0.8, dir: { x: 0, y: -1, z: 0 }, spread: 0.3, v: 14, life: 0.5, size: 1.5, color: ['#ffe96a', '#ff7a12'], color2: '#7a0c00' });
      else if (k > 0.47 && Math.random() < 0.3) this.fx.dust(V(p.x, y + up + 5, p.z), 1, null, 1.6);
    }, () => { me.lift = 0; body.position.y = y; body.rotation.set(0, 0, 0); this.fx.dust(V(p.x, 0.5, p.z), 10, null, 1.6); this.sound.synth('land', 1); p.sv = 6; });
  }

  do_boom(p) {
    const c = V(p.x, 1.6, p.z), pl = this.world.game.player;
    ['3...', '2...', '1...'].forEach((t, i) => this.fx.at(i * 0.45, () => { this.say(p, t); this.sound.synth('blip', 1 + i * 0.4); p.sv = 3; }));
    this.fx.at(1.4, () => {
      p.me.gone = true; this.sound.synth('explode'); this.fx.rumble(1.2); this.fx.flash(0.5, '#fff3b0'); this.fx.burst(c, { r: 10, a: '#fff6c0', b: '#ff7a12', dur: 0.4 }); this.fx.wave(c.clone().setY(0), { r: 16, a: '#ffd24a', b: '#ff2a1a' });
      this.fx.spray(50, { p: c, v: 20, g: 18, life: 1.1, size: 1, k: KIND.chip, color: ['#d8321e', '#f6eedc', '#23232c'], add: false, spin: 12, floor: true }); this.confetti(c, 50);
      const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d < 13 && !(pl.lock > 0)) { pl.swing = null; pl.move = null; pl.vel.set((dx / d) * 26, 42, (dz / d) * 26); pl.grounded = false; pl.jumps = 1; pl.char.anim.clip = null; pl.char.anim.jump('spin'); }
      this.fx.at(0.9, () => this.world.game.ui.toast('It said DO NOT HIT!', '#ff8a7a')); this.world.game.bots.react(pl.pos, 45, 'wow');
      p.back = this.clock + 7;
    });
  }

  do_coins(p) {
    if (p.used > this.clock) { this.say(p, 'Give me a minute.'); return; }
    p.used = this.clock + 25; const s = this.state, n = s.addCups(this.world.data.locs[p.area].common.cups * s.loot * 2);
    this.say(p, 'Ka-ching!'); this.world.game.ui.float(`+${this.world.short(n)}`, 'golden_trophy', V(p.x, 8, p.z), { big: true, color: '#ffe43a' });
    this.fx.spray(22, { p: V(p.x, 7, p.z), v: 12, g: 26, up: true, life: 1, size: 0.9, k: KIND.star, color: ['#ffd24a', '#fff3b0'] });
  }

  caught(p) {
    const s = this.state, n = s.addCups(this.world.data.locs[p.area].common.cups * s.loot * 3), c = V(p.x, 3, p.z);
    this.world.game.ui.toast('You caught the runaway egg!', '#8fffd0'); this.world.game.ui.float(`+${this.world.short(n)}`, 'golden_trophy', c, { big: true, color: '#ffe43a' });
    this.confetti(c, 40); this.fx.burst(c, { r: 5, a: '#ffffff', b: '#8fe8c8' }); p.me.gone = true; p.back = this.clock + 8; [p.x, p.z] = p.home;
  }

  // ---------------------------------------------------------------- balls
  kick(p, dx, dz, v, up) { p.b.v.set(dx * v, up, dz * v); p.b.wait = 0; this.sound.synth('kick'); }

  roll(p, dt, pl) {
    const b = p.b, o = p.ball, q = o.position;
    if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { this.fx.burst(b.from.clone(), { r: 3, a: '#ffffff', b: '#ffd24a' }); q.copy(b.from); b.v.set(0, 6, 0); } return; }
    const dx = q.x - pl.pos.x, dz = q.z - pl.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d < b.r + 0.9 && pl.pos.y < q.y + b.r) {
      const sp = Math.hypot(pl.vel.x, pl.vel.z); if (sp > 3 || d < b.r + 0.3) { const v = Math.max(8, sp * 1.35); if (Math.hypot(b.v.x, b.v.z) < v * 0.8) { this.kick(p, dx / d, dz / d, v, sp > 12 ? 7 : 2); this.discover(p); } }
    }
    const still = b.v.lengthSq() < 0.05 && q.y <= b.r + 0.02; if (still) return;
    b.v.y -= 34 * dt; q.addScaledVector(b.v, dt);
    const f = Math.exp(-dt * (q.y <= b.r + 0.05 ? 0.85 : 0.1)); b.v.x *= f; b.v.z *= f;
    if (q.y < b.r) { q.y = b.r; if (b.v.y < -5) this.sound.synth('kick', 0.5); b.v.y = Math.abs(b.v.y) > 3 ? -b.v.y * 0.62 : 0; }
    const out = (x0, z0, r) => { const x = q.x - x0, z = q.z - z0, l = Math.hypot(x, z), w = r + b.r; if (l < w && l > 0.01 && q.y < 7) { q.x = x0 + (x / l) * w; q.z = z0 + (z / l) * w; const k = (b.v.x * x + b.v.z * z) / l; if (k < 0) { b.v.x -= 1.75 * k * (x / l); b.v.z -= 1.75 * k * (z / l); } } };
    for (const t of this.world.trees) if (t.state === 'up' && Math.abs(t.x - q.x) < 6) out(t.x, t.z, t.boss ? t.r : 1.2);
    for (const s of this.world.solids) if (Math.abs(s.x - q.x) < 9) out(s.x, s.z, s.r);
    const L = this.world.limits(p.area); for (const [k, a, z] of [['x', L[0], L[1]], ['z', L[2], L[3]]]) { if (q[k] < a + b.r + 1) { q[k] = a + b.r + 1; b.v[k] = Math.abs(b.v[k]) * 0.8; } if (q[k] > z - b.r - 1) { q[k] = z - b.r - 1; b.v[k] = -Math.abs(b.v[k]) * 0.8; } }
    const m = o.children[0], s = Math.hypot(b.v.x, b.v.z); if (s > 0.2) m.rotateOnWorldAxis(V(b.v.z / s, 0, -b.v.x / s), (s * dt) / b.r);
    if (p.def.goal) { const x = q.x - p.x, z = q.z - p.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw), lx = x * c - z * n, lz = x * n + z * c; if (Math.abs(lx) < 3.7 && lz < 0 && lz > -2.4 && q.y < 4.8) { b.wait = 1.6; b.v.set(0, 0, 0); this.sound.sfx('yay'); this.sound.synth('ring'); this.fx.sign('GOAL!', V(p.x, 8, p.z), { size: 9, color: '#ffe43a', edge: '#c8301a', dur: 1.5 }); this.confetti(V(p.x, 4, p.z), 90); this.world.game.bots.react(pl.pos, 60, 'wow'); const g = this.state.addCups(this.world.data.locs[p.area].common.cups * this.state.loot); this.world.game.ui.float(`+${this.world.short(g)}`, 'golden_trophy', V(p.x, 6, p.z), { big: true, color: '#ffe43a' }); } }
  }

  // ---------------------------------------------------------------- every frame
  /** True when somebody stands on something soft. */
  soft(x, z) { return this.list.some((p) => p.def.touch === 'bounce' && Math.hypot(p.x - x, p.z - z) < p.def.step); }

  flee(p, dt, pl) {
    const me = p.me, near = me.d < (me.run ? 19 : 12); if (near && !me.run) { this.say(p, pick(p.def.say)); this.sound.synth('squeak', 1.3); }
    me.run = near; if (!near) return;
    let a = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z) + Math.sin(this.clock * 2.6) * 0.7;
    // Near the edge it turns and runs past the player.
    const L = this.world.limits(p.area), cx = (L[0] + L[1]) / 2, cz = (L[2] + L[3]) / 2, ex = Math.max(0, Math.abs(p.x - cx) - (L[1] - L[0]) / 2 + 14) / 14, ez = Math.max(0, Math.abs(p.z - cz) - (L[3] - L[2]) / 2 + 14) / 14, e = Math.min(1, Math.max(ex, ez));
    const vx = Math.sin(a) * (1 - e) + (cx - p.x) / 40 * e, vz = Math.cos(a) * (1 - e) + (cz - p.z) / 40 * e; a = Math.atan2(vx, vz);
    let d = a - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 8);
    let x = p.x + Math.sin(p.yaw) * 19.5 * dt, z = p.z + Math.cos(p.yaw) * 19.5 * dt;
    for (const t of [...this.world.trees, ...this.world.solids]) { const q = Math.hypot(x - t.x, z - t.z), r = t.r + 0.8; if (q < r && q > 0.01 && (t.state === undefined || t.state === 'up')) { x = t.x + ((x - t.x) / q) * r; z = t.z + ((z - t.z) / q) * r; } }
    p.x = Math.min(L[1] - 3, Math.max(L[0] + 3, x)); p.z = Math.min(L[3] - 3, Math.max(L[2] + 3, z));
    if (Math.random() < dt * 8) this.fx.dust(V(p.x, 0.2, p.z), 1, null, 0.7);
  }

  update(dt, pl, cam) {
    this.clock += dt;
    for (const p of this.list) {
      const far = Math.hypot(p.x - cam.x, p.z - cam.z); p.o.visible = far < gfx.props; if (p.ball) p.ball.visible = far < gfx.props && !(p.b.wait > 0);
      if (far > Math.min(150, gfx.props + 10)) continue;
      const me = p.me, dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw);
      me.x = dx * c - dz * n; me.z = dx * n + dz * c; me.y = pl.pos.y; me.d = Math.hypot(dx, dz); me.hit = Math.max(0, me.hit - dt); me.talk = Math.max(0, me.talk - dt); p.mute -= dt;
      if (me.gone && p.back < this.clock) { me.gone = false; this.fx.burst(V(p.x, 2, p.z), { r: 4, a: '#ffffff', b: '#ffd24a' }); p.sv = 8; }
      if (p.def.flee && !me.gone) { this.flee(p, dt, pl); p.o.position.x = p.x; p.o.position.z = p.z; p.o.rotation.y = p.yaw; }
      if (p.def.flee) p.o.visible &&= !me.gone;
      // springy body after a hit
      p.sv += (-p.sq * 260 - p.sv * 9) * dt; p.sq += p.sv * dt; const q = Math.max(-0.4, Math.min(0.5, p.sq)); if (Math.abs(q) > 0.001 || p.o.scale.y !== 1) p.o.scale.set(1 + q * 0.5, 1 - q * 0.8, 1 + q * 0.5);
      for (const [o, move] of p.moves) move(o, p.t + this.clock, me);
      if (p.b) this.roll(p, dt, pl);
      if (p.def.touch === 'bounce' && me.d < p.def.step && pl.grounded && pl.pos.y < 0.3 && !pl.move && !(pl.lock > 0)) {
        pl.vel.y = 52; pl.grounded = false; pl.jumps = 1; pl.air = 1; pl.fall = 0; pl.char.anim.jump(Math.random() < 0.5 ? 'flip' : 'spin'); this.sound.synth('boing'); p.sv = 5; this.discover(p);
        this.fx.wave(V(p.x, 0.8, p.z), { r: 5, a: '#ffffff', b: '#ffd24a', dur: 0.3, y: 0.9 }); if (p.mute < 8) this.say(p, pick(p.def.say));
      }
      if (p.def.hit === 'coins' && me.d < 2 && pl.vel.y > 2 && pl.pos.y > 0.6 && me.hit <= 0 && !(p.used > this.clock)) this.hit(p, pl.pos, pl.yaw);
      if (p.def.hit === 'door' && me.z > 0 && me.d < 2.75 && Math.hypot(pl.vel.x, pl.vel.z) > 2 && !(p.used > this.clock)) { me.hit = 0.6; this.discover(p); this.do_door(p); }
      if (me.d < 11 && p.mute <= 0 && !me.gone && !p.def.touch && !p.b && !p.def.flee) { this.say(p, p.def.hit === 'boom' ? 'Do. Not. Hit.' : pick(p.def.say.slice(0, 3))); p.mute = 26; }
    }
    for (const b of this.bubbles) {
      b.t -= dt; const s = b.l.sprite; s.visible = b.t > 0 && !!b.p && !b.p.me.gone; if (!s.visible) continue;
      const k = Math.min(1, (2.8 - b.t) * 7), w = (k < 1 ? k * 1.12 : 1) * (b.t < 0.2 ? b.t * 5 : 1); s.scale.set(6.5 * w, 2 * w, 1); s.position.set(b.p.x, b.p.def.h + b.p.me.lift + 0.6, b.p.z);
    }
  }
}
