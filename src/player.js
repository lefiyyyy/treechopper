import * as THREE from 'three';
import { items, textures } from './assets.js';
import { Character, skinById } from './skins.js';
import { CLIPS, clamp } from './anim.js';
import { FINISHERS } from './finishers.js';
import { ELEMENT_COLORS } from './axes.js';
import { KIND, Ribbon } from './fx.js';
import { LOC_Z, makePet, petById } from './world.js';
import { Label, ink } from './labels.js';
import { rest } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SPEED = 25, GRAVITY = 62.5, JUMP = Math.sqrt(2 * GRAVITY * 6);
const ULTRA_REACH = 11;  // the Ultra fells every tree within this distance
const REACH = 8.2;      // how far from a trunk chopping still starts
const STAND = 2.35;     // gap between the hero and the bark while chopping
const COMBO = ['chop', 'slashL', 'slashR', 'upper', 'spin', 'slam'];
const WILD_COMBO = ['slashL', 'slashR', 'spin', 'upper'];
const tau = Math.PI * 2;
const wrap = (a) => ((((a + Math.PI) % tau) + tau) % tau) - Math.PI;

export class Player {
  constructor(game) {
    Object.assign(this, { game, fx: game.fx, sound: game.sound, state: game.state, world: game.world });
    this.pos = V(0, 0, 0); this.vel = V(); this.yaw = 0; this.turn = 0;
    this.cam = { yaw: 0, pitch: 0, zoom: 0 };
    this.grounded = true; this.jumps = 0; this.air = 0; this.combo = 0; this.fall = 0;
    this.trail = new Ribbon(game.scene); this.a = V(); this.b = V();
    this.name = new Label(384, 128, 0.0105); game.scene.add(this.name.sprite);
    this.pets = []; this.petRoot = new THREE.Group(); game.scene.add(this.petRoot);
    this.speedTrail = new Ribbon(game.scene, 30);
    this.setSkin();
  }

  // ---------------------------------------------------------------- looks
  setSkin() {
    if (!rest.done && !skinById[this.state.s.skin].hero) { rest.ready.then(() => this.setSkin()); return; }
    const old = this.char;
    this.char = new Character(skinById[this.state.s.skin], this.state.axe.id);
    this.game.scene.add(this.char.root);
    old?.dispose();
    this.char.anim.onStep = (side, s) => {
      if (s < 0.6) return;
      const r = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this.fx.dust(this.pos.clone().addScaledVector(r, side * 0.35).setY(this.pos.y + 0.15), 1, V(-Math.sin(this.yaw) * 0.5, 0.25, -Math.cos(this.yaw) * 0.5), 0.65);
      this.sound.synth('step', 0.9 + Math.random() * 0.3);
    };
    this.refresh();
  }

  refresh() {
    const s = this.state;
    this.char.setAxe(s.axe.id);
    const c = s.axe.wild ? s.axe.colors : ELEMENT_COLORS[s.axe.element] || ['#ffffff', '#ff3b68'];
    this.trail.color(c[0], c[1]);
    const key = s.s.on.join(',') + s.s.pets.length;
    if (key !== this.petKey) {
      this.petKey = key; this.petRoot.clear(); this.pets = [];
      s.s.on.forEach((u) => {
        const p = s.s.pets.find((q) => q.u === u); if (!p) return;
        const o = makePet(p.id, p.lv); o.scale.setScalar(0.78 * (1 + (p.lv || 0) * 0.12)); o.position.copy(this.pos); this.petRoot.add(o);
        this.pets.push({ o, k: Math.random() * 6 });
      });
    }
    const t = items.trails.find((x) => x.id === s.s.trail);
    this.trailOn = !!t;
    if (t) { const k = t.grad.keys, n = Math.max(1, t.grad.nc - 1); this.speedTrail.color(new THREE.Color(...k[0].slice(0, 3)), new THREE.Color(...k[n].slice(0, 3))); }
    this.shownTitle = s.title;
    this.name.draw((g, w) => { ink(g, 'YOU', w / 2, 34, 46, '#ffffff'); ink(g, s.title, w / 2, 88, 38, '#ffe43a'); });
    this.name.sprite.visible = s.s.opt.names;
  }

  // ---------------------------------------------------------------- moving
  teleport(x, z, yaw = 0) { this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.cam.yaw = yaw; this.move = null; this.grounded = true; this.trail.clear(); this.speedTrail.clear(); for (const p of this.pets) p.o.position.copy(this.pos); }

  /** Moves him along a line, faster than he could run (used by lunges and finishers). */
  dash(to, dur, ghosts = 0) {
    this.move = { from: this.pos.clone(), to: V(to.x, 0, to.z), t: 0, dur };
    const c = this.state.axe.colors?.[1] || '#58c7ff';
    for (let i = 0; i < ghosts; i++) this.fx.at((i / ghosts) * dur, () => this.fx.ghost(this.char.rig, { color: c, dur: 0.4 + i * 0.06 }));
  }

  jump() {
    if (this.lock > 0) return;
    const k = Math.sqrt(this.state.jumpRate);
    if (this.grounded || this.air < 0.09) {
      this.vel.y = JUMP * k; this.grounded = false; this.jumps = 1;
      const fast = Math.hypot(this.vel.x, this.vel.z) > 15;
      this.hops = (this.hops || 0) + 1;
      this.char.anim.jump(fast && this.hops % 3 === 0 ? 'flip' : 'jump');
      this.sound.sfx('jumpsound', { vol: 0.7 }); this.fx.dust(this.pos.clone().setY(this.pos.y + 0.2), 6, V(0, 0.1, 0), 0.9);
      this.squash = 0.12;
    } else if (this.jumps === 1) {
      // Second jump: a spinning boost with a ring of air under his feet.
      this.vel.y = JUMP * 0.9 * k; this.jumps = 2; this.char.anim.jump('spin');
      this.sound.sfx('jumpsound', { vol: 0.7, rate: 1.35 }); this.sound.synth('whoosh', 1.3);
      this.fx.wave(this.pos, { r: 3.2, a: '#ffffff', b: '#bfe8ff', dur: 0.35, y: this.pos.y + 0.1 });
      this.fx.spray(8, { p: this.pos, v: 6, flat: true, life: 0.35, size: 0.7, k: KIND.spark, color: '#ffffff' });
    }
  }

  /** through: during the Ultra he runs straight through the trees. */
  collide(x, z, through = false) {
    for (const s of this.world.solids) { const dx = x - s.x, dz = z - s.z, r = s.r + 0.55, d = Math.hypot(dx, dz); if (d < r && d > 0.001) { x = s.x + (dx / d) * r; z = s.z + (dz / d) * r; } }
    if (!through) for (const t of this.world.trees) if (!t.boss && t.state === 'up') { const dx = x - t.x, dz = z - t.z, r = t.r + 0.3; if (Math.abs(dx) < r && Math.abs(dz) < r) { const d = Math.hypot(dx, dz); if (d < r && d > 0.001) { x = t.x + (dx / d) * r; z = t.z + (dz / d) * r; } } }
    return [x, z];
  }

  update(dt, input) {
    const { state, world } = this, anim = this.char.anim;
    this.lock = Math.max(0, (this.lock || 0) - dt);
    const top = SPEED * state.runRate;
    const len = Math.hypot(input.x, input.y);
    const sin = Math.sin(this.cam.yaw), cos = Math.cos(this.cam.yaw);
    // Screen right is -X when looking along +Z.
    let wx = 0, wz = 0;
    if (len > 0.1 && this.lock <= 0) { const k = Math.min(len, 1) / len; wx = (sin * input.y - cos * input.x) * k; wz = (cos * input.y + sin * input.x) * k; }
    const want = Math.hypot(wx, wz);
    const speed = Math.hypot(this.vel.x, this.vel.z);

    if (want > 0) {
      const dir = Math.atan2(wx, wz), vdir = Math.atan2(this.vel.x, this.vel.z);
      // Turning around at full speed plants the feet first.
      if (this.grounded && speed > top * 0.75 && Math.abs(wrap(dir - vdir)) > 2.2) { anim.startSkid(wrap(dir - this.yaw)); this.skidFx(); this.vel.x *= 0.25; this.vel.z *= 0.25; }
      const acc = this.grounded ? 130 : 75;
      const slow = this.swing && state.ultraT <= 0 ? 0.55 : 1;
      const tx = wx * top * slow, tz = wz * top * slow;
      const dx = tx - this.vel.x, dz = tz - this.vel.z, d = Math.hypot(dx, dz), m = Math.min(acc * dt, d);
      if (d > 0) { this.vel.x += (dx / d) * m; this.vel.z += (dz / d) * m; }
      if (!this.swing || !this.target) { const t = wrap(dir - this.yaw); this.turn = t * 2.5; this.yaw += t * (1 - Math.exp(-dt * 12)); }
      this.moving = (this.moving || 0) + dt;
      anim.skid = Math.min(anim.skid, 0.4);
    } else {
      if (this.moving > 0.35 && speed > top * 0.6 && this.grounded && !this.swing && !this.move) { anim.startSkid(Math.random() - 0.5); this.skidFx(); }
      this.moving = 0; this.turn = 0;
      const m = Math.max(0, speed - (this.grounded ? 68 : 20) * dt) / (speed || 1);
      this.vel.x *= m; this.vel.z *= m;
    }

    // falling
    this.vel.y -= GRAVITY * (this.vel.y < 0 ? 2 : 1) * dt / (state.mad(7) || state.buff('bounce') ? 1.7 : 1);
    let x = this.pos.x + this.vel.x * dt, z = this.pos.z + this.vel.z * dt;
    if (this.move) {
      const m = this.move; m.t += dt; const k = Math.min(m.t / m.dur, 1), e = 1 - (1 - k) ** 2;
      x = m.from.x + (m.to.x - m.from.x) * e; z = m.from.z + (m.to.z - m.from.z) * e; this.vel.x = this.vel.z = 0;
      if (k >= 1) this.move = null;
    } else [x, z] = this.collide(x, z, state.ultraT > 0);
    if (world.blocked(this.pos.z, z)) z = this.pos.z;
    if (world.inside(x, z)) { this.pos.x = x; this.pos.z = z; } else if (world.inside(x, this.pos.z)) { this.pos.x = x; this.vel.z *= 0.5; } else if (world.inside(this.pos.x, z)) { this.pos.z = z; this.vel.x *= 0.5; }
    const floor = world.floor(this.pos.x, this.pos.z);
    const was = this.pos.y;
    this.pos.y += this.vel.y * dt;
    this.fall = this.grounded ? this.pos.y : Math.max(this.fall, this.pos.y);
    if (this.pos.y <= floor && was >= floor - 1.5) {
      if (!this.grounded) {
        const h = this.fall - floor, p = clamp((h - 4) / 13);
        anim.touchDown(h > 9 ? Math.max(0.8, p) : p);
        this.sound.synth('land', 0.6 + p); this.fx.dust(this.pos.clone().setY(floor + 0.2), 6 + p * 14, V(0, 0.05, 0), 1 + p);
        if (h > 9 && !world.fun.soft(this.pos.x, this.pos.z)) { this.fx.wave(this.pos, { r: 6, a: '#ffffff', b: '#ffffff', dur: 0.4, y: floor + 0.12 }); this.fx.rumble(0.35); }
      }
      this.pos.y = floor; this.vel.y = 0; this.grounded = true; this.jumps = 0; this.air = 0;
    } else { if (this.grounded && this.pos.y > floor + 0.02) { this.grounded = false; anim.jump('fall'); } this.air += dt; }
    if (this.pos.y < -26) { const l = world.locOf(this.pos.z - 20); this.teleport(0, LOC_Z[l] + (l === 3 ? -48 : 30), this.yaw); this.pos.y = 9; this.grounded = false; this.fx.burst(this.pos.clone().setY(3), { r: 4, a: '#ffffff', b: '#9ad6ff' }); }

    this.chop(dt, input);
    const real = Math.hypot(this.vel.x, this.vel.z);
    const size = state.mad(0) ? 2 : state.mad(1) ? 0.45 : 1;
    this.size = (this.size || 1) + (size - (this.size || 1)) * Math.min(1, dt * 4);
    this.char.root.scale.setScalar(this.size);
    this.char.headSize(state.mad(2) ? 2.1 : 1);
    this.char.root.position.copy(this.pos); this.char.root.rotation.set(0, this.yaw, 0);
    this.char.update(dt, { speed: real / SPEED, turn: clamp(this.turn, -1, 1), grounded: this.grounded, vy: this.vel.y, sprint: true });

    // glowing edge of the axe, only while it is moving fast
    this.char.edge(this.a, this.b);
    const fast = anim.busy && anim.clipT > 0.22 && anim.clipT < 0.86 && !this.tossed;
    if (this.fx.hitStop <= 0) this.trail.push(this.a, this.b, fast);
    if (state.axe.wild && Math.random() < dt * 14) this.ambient();
    const back = V(-Math.sin(this.yaw) * 0.45, 0, -Math.cos(this.yaw) * 0.45).add(this.pos);
    this.speedTrail.push(V(back.x, this.pos.y + 1.0, back.z), V(back.x, this.pos.y + 3.2, back.z), this.trailOn && real > 4);
    if (state.ultraT > 0) {
      this.char.material.uniforms.uRim.value.setRGB(1, 0.55, 0.1);
      this.fx.spray(1, { p: this.pos.clone().setY(this.pos.y + 1.6), r: 0.8, ry: 1.6, v: 1.5, g: -9, life: 0.5, size: 1, color: ['#ffd24a', '#ff7a12'] });
    } else { const g = this.fx.gloom; this.char.material.uniforms.uRim.value.setRGB(0.1 + g * 0.45, 0.11 + g * 0.5, 0.16 + g * 0.75); }

    this.name.sprite.position.set(this.pos.x, this.pos.y + 6.15 * this.size, this.pos.z);
    this.movePets(dt);
  }

  skidFx() {
    this.sound.synth('skid');
    const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    for (let i = 0; i < 5; i++) this.fx.at(i * 0.05, () => this.fx.dust(this.pos.clone().addScaledVector(f, 0.9).setY(this.pos.y + 0.15), 2, V(f.x * 0.9, 0.35, f.z * 0.9), 0.9));
  }

  /** Small things that always come off the wild axes. */
  ambient() {
    const a = this.state.axe, p = this.a.clone().lerp(this.b, Math.random()), k = { sakura: KIND.petal, thunder: KIND.spark, glitch: KIND.square, galaxy: KIND.star }[a.element] ?? KIND.dot;
    this.fx.spray(1, { p, r: 0.35, v: 0.8, g: a.element === 'fire' ? -4 : a.element === 'sakura' ? 1.6 : 0, life: 0.8, size: k === KIND.dot ? 0.6 : 0.4, k, color: a.colors.slice(0, 2), add: k !== KIND.petal, spin: 4, hold: 0.5, grow: 0.5 });
  }

  axeWorld(v) { this.char.axe.updateWorldMatrix(true, false); return v.setFromMatrixPosition(this.char.axe.matrixWorld); }

  movePets(dt) {
    const n = this.pets.length;
    this.pets.forEach((p, i) => {
      const row = Math.floor(i / 3), col = (i % 3) - (Math.min(n - row * 3, 3) - 1) / 2;
      const bx = -Math.sin(this.yaw) * (2.9 + row * 1.7), bz = -Math.cos(this.yaw) * (2.9 + row * 1.7), rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
      const to = V(this.pos.x + bx + rx * col * 2.4, this.pos.y + 1.9 + row * 1.2 + Math.sin(this.game.clock * 3 + p.k) * 0.18, this.pos.z + bz + rz * col * 2.4);
      const k = 1 - Math.exp(-dt * (7 - row));
      const d = to.clone().sub(p.o.position);
      p.o.position.addScaledVector(d, k);
      p.o.rotation.y += wrap(this.yaw - p.o.rotation.y) * k;
      p.o.rotation.x = clamp(Math.hypot(d.x, d.z) * 0.12, 0, 0.5);
    });
  }

  // ---------------------------------------------------------------- chopping
  chop(dt, input) {
    const { world, state, fx } = this, anim = this.char.anim;
    const ultra = state.ultraT > 0, near = world.nearest(this.pos.x, this.pos.z, ultra ? ULTRA_REACH - 3 : REACH);
    // With the Ultra the axe swings by itself as soon as there is something to cut.
    if (ultra && near && this.lock <= 0) input = { ...input, chop: true };
    if (!this.swing) this.target = near;
    const s = this.swing;
    if (s) {
      s.t += dt;
      if (this.target && !s.free && !(ultra && this.moving > 0 && !this.target.boss)) { const t = this.target; this.yaw += wrap(Math.atan2(t.x - this.pos.x, t.z - this.pos.z) - this.yaw) * (1 - Math.exp(-dt * 20)); }
      if (s.toss) {
        const on = s.t > s.toss[0] * s.dur && s.t < s.toss[1] * s.dur;
        if (on !== !!this.tossed) { this.tossed = on; this.char.axe.visible = !on; if (!on) { fx.burst(this.axeWorld(V()), { r: 1.6, a: '#ffffff', b: '#8fb4ff', dur: 0.2 }); this.sound.synth('shing'); } }
      }
      if (!s.hit && !s.big && s.t >= s.at) { s.hit = true; this.strike(s); }
      if (s.t >= s.dur) { this.swing = null; this.tossed = false; this.char.axe.visible = true; }
      return;
    }
    if (!input.chop || !this.grounded && !near) { if (!input.chop) this.combo = Math.max(0, this.combo - dt * 0.8); return; }
    if (this.lock > 0) return;
    const wild = state.axe.wild, list = wild ? WILD_COMBO : COMBO;
    const step = Math.floor(this.combo);
    const rate = state.chopRate;
    if (near && (!ultra || near.boss)) this.stepIn(near);
    if (wild && near && step >= list.length && this.grounded && (!ultra || near.boss)) { this.finisher(near); return; }
    const name = list[step % list.length];
    const c = CLIPS[name];
    const quick = !this.grounded && name === 'slam' ? 'slashL' : name;
    anim.play(quick, rate);
    const def = CLIPS[quick] || c;
    this.swing = { t: 0, dur: (def.dur * 0.86) / rate, at: (def.dur * def.hit) / rate, name: quick, hit: false };
    this.combo = step + 1;
    this.sound.sfx('axeswing', { vol: 0.55, rate: name === 'slam' || name === 'spin' ? 0.85 : 1.05 });
  }

  /** A quick hop towards the trunk, so that the blade really reaches it. */
  stepIn(t) {
    const dx = this.pos.x - t.x, dz = this.pos.z - t.z, d = Math.hypot(dx, dz) || 1, r = t.r * (t.boss ? 1 : 0.75) + STAND;
    if (Math.abs(d - r) < 0.35) return;
    const to = V(t.x + (dx / d) * r, 0, t.z + (dz / d) * r);
    if (d > r || d < r - 0.8) { this.dash(to, clamp(Math.abs(d - r) * 0.035, 0.08, 0.2)); if (d - r > 2.5) this.fx.dust(this.pos.clone().setY(0.2), 4, null, 0.9); }
  }

  point(t, y = 2.4) { const dx = this.pos.x - t.x, dz = this.pos.z - t.z, d = Math.hypot(dx, dz) || 1, r = t.boss ? t.r : 0.85; return { p: V(t.x + (dx / d) * r, y, t.z + (dz / d) * r), dir: V(dx / d, 0, dz / d) }; }

  strike(s) {
    const t = this.target, { fx, state, sound } = this;
    if (state.ultraT > 0 && this.game.reap(this.pos, ULTRA_REACH, this.yaw) && !t?.boss) return;
    if (!t) { this.world.fun.poke(this.pos, this.yaw); return; }
    if (t.state !== 'up') return;
    const big = s.name === 'slam' || s.name === 'spin';
    const { p, dir } = this.point(t, s.name === 'slam' ? 1.8 : 2.5);
    sound.sfx('chop', { vol: 0.9, rate: big ? 0.85 : 1 });
    fx.chips(p, dir, { colors: t.special ? [...t.chips, '#ffffff'] : undefined, leaf: t.special ? t.chips : undefined });
    const a = state.axe;
    if (a.element) fx.element(a.element, p, dir, a.wild ? a.colors : ELEMENT_COLORS[a.element]);
    fx.hitStop = Math.max(fx.hitStop, big ? 0.06 : 0.032); fx.rumble(big ? 0.4 : 0.16); if (big) fx.kick = 3;
    if (big) { fx.burst(p, { r: 2.4, a: '#ffffff', b: a.colors?.[1] || '#ffd24a', dur: 0.2 }); fx.wave(V(t.x, 0, t.z), { r: 5.5, a: '#ffffff', b: a.colors?.[1] || '#ffe6a8', dur: 0.35 }); }
    this.game.damage(t, state.damage * (big ? 2 : 1), { big, power: big ? 1.8 : 1, at: p });
    if (state.ultraT <= 0 && ++state.ultra >= 90) this.game.startUltra();
  }

  /** Runs the special ending of a wild axe. */
  finisher(t) {
    const a = this.state.axe, c = CLIPS[a.finisher], { fx, state, game } = this;
    this.combo = 0; this.target = t;
    this.char.anim.play(a.finisher, 1);
    this.swing = { t: 0, dur: c.dur, at: 99, name: a.finisher, big: true, toss: c.toss, free: a.finisher === 'thunder' };
    this.lock = c.dur * 0.92; this.vel.set(0, 0, 0); this.grounded = true; this.pos.y = Math.max(0, this.pos.y);
    const center = V(t.x, 0, t.z);
    let total = 0;
    const base = state.damage * 10;
    t.safe = true;
    const near = this.world.trees.filter((o) => o !== t && o.state === 'up' && !o.boss && Math.hypot(o.x - t.x, o.z - t.z) < 15);
    FINISHERS[a.finisher]({
      fx, sound: this.sound, player: this, at: center, tree: t,
      hit: (share) => {
        total += share;
        const last = total > 0.97;
        if (last) t.safe = false;
        if (t.state === 'up') game.damage(t, base * share, { keep: !last, power: last ? 3 : 1.4, at: this.point(t, 2 + Math.random() * 3).p, big: last, color: a.colors[1] });
        if (last) { for (const o of near) if (o.state === 'up') fx.at(Math.hypot(o.x - t.x, o.z - t.z) * 0.012, () => game.damage(o, base * 0.5, { power: 2, at: V(o.x, 3, o.z), color: a.colors[1] })); game.cheerAround(center); }
      },
    });
  }

  // ---------------------------------------------------------------- camera
  camera(dt, cam) {
    const c = this.cam, fx = this.fx;
    const size = Math.max(0.6, this.size || 1);
    // During a finisher the camera steps back and looks at the tree as well.
    const big = !!this.swing?.big;
    this.cine = (this.cine || 0) + ((big ? 1 : 0) - (this.cine || 0)) * (1 - Math.exp(-dt * (big ? 9 : 3.5)));
    const q = this.cine < 0.002 ? 0 : this.cine;
    const dist = (13.5 + c.zoom) * (0.4 + 0.6 * size) + q * 8, p = c.pitch + q * (0.16 - Math.min(c.pitch, 0.5) * 0.3);
    const t = V(this.pos.x, this.pos.y * (1 - q * 0.7), this.pos.z);
    if (q && this.target) { t.x += (this.target.x - t.x) * 0.6 * q; t.z += (this.target.z - t.z) * 0.6 * q; t.y += q * 2.4; }
    this.name.sprite.visible = this.state.s.opt.names && this.state.s.taught && q < 0.3;
    this.focus ||= t.clone();
    const k = 1 - Math.exp(-dt * 16);
    this.focus.x += (t.x - this.focus.x) * k; this.focus.z += (t.z - this.focus.z) * k; this.focus.y += (t.y - this.focus.y) * (1 - Math.exp(-dt * 11));
    if (this.focus.distanceToSquared(t) > 900) this.focus.copy(t);
    const up = 2.0, h = Math.cos(p) * dist - Math.sin(p) * up, y = Math.sin(p) * dist + Math.cos(p) * up;
    const sx = (Math.random() - 0.5) * fx.shake, sy = (Math.random() - 0.5) * fx.shake;
    cam.position.set(this.focus.x - Math.sin(c.yaw) * h + Math.cos(c.yaw) * sx, Math.max(0.6, this.focus.y + 2.5 * size + y + sy), this.focus.z - Math.cos(c.yaw) * h - Math.sin(c.yaw) * sx);
    const look = p - 0.077;
    cam.rotation.set(-look, c.yaw + Math.PI, (Math.random() - 0.5) * fx.shake * 0.03, 'YXZ');
    // Upright phones see less to the sides, so the view gets wider.
    const fov = 60 + (cam.aspect < 1 ? Math.min(16, (1 - cam.aspect) * 30) : 0) - fx.kick;
    if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
void petById; void textures;
