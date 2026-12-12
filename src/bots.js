import * as THREE from 'three';
import { items, layout } from './assets.js';
import { BOT_SKINS, Character } from './skins.js';
import { AXES, ELEMENT_COLORS } from './axes.js';
import { HX, HZ, LOC_Z, WIDER, makePet } from './world.js';
import { Label, ink, speech } from './labels.js';
import { clamp } from './anim.js';
import { q } from './quality.js';
import { rest } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const tau = Math.PI * 2;
const wrap = (a) => ((((a + Math.PI) % tau) + tau) % tau) - Math.PI;
const SAY = {
  idle: ['gg', 'nice trees today', 'one more bridge!', 'almost got the egg', 'lol', 'which axe is that?', 'brb', 'chop chop chop', 'so close to rebirth', 'this place is big'],
  wow: ['WOAH', 'WHAT WAS THAT', 'no way!!', 'that axe is insane', '!!!', 'do it again!', 'bro...', 'how??'],
  tree: ['got it!', 'timber!', 'easy', 'next one'],
  hi: ['hi!', 'hey :)', 'yo', 'nice hair'],
};

/** Computer players. They run around, chop trees, jump, rest and react to what you do. */
export class Bots {
  constructor(game) {
    this.game = game; this.list = [];
    this.names = [...items.nicks].sort(() => Math.random() - 0.5); this.made = {};
  }

  /** People are only built when they are really needed, that saves a lot of time at the start. */
  get(i) { return (this.made[i] ||= new Bot(this.game, BOT_SKINS[i], this.names[i], i)); }

  /** Every visit to a world is different: each island has 0 to 3 of them, but the world is never empty. */
  async place() {
    const turn = (this.turn = (this.turn || 0) + 1);
    for (const b of this.list) { b.active = false; b.hide(); b.release(); }
    this.list = [];
    if (!rest.done) await rest.ready;
    if (turn !== this.turn || this.quiet) return;
    const count = [0, 1, 2].map(() => pick([0, 1, 1, 2, 2, 3]));
    if (count[0] + count[1] + count[2] < 2) count[Math.floor(Math.random() * 3)] = 2;
    const homes = count.flatMap((n, loc) => Array(n).fill(loc)), order = BOT_SKINS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, homes.length);
    for (let i = 0; i < order.length; i++) {
      const b = this.get(order[i]); b.active = true; b.reset(homes[i]); this.list.push(b);
      await new Promise((ok) => setTimeout(ok, 60)); if (turn !== this.turn) return;
    }
  }

  update(dt, cam) {
    for (const b of this.list) {
      const show = b.active && this.game.state.s.opt.bots && Math.hypot(b.pos.x - cam.position.x, b.pos.z - cam.position.z) < q.bots + 40; b.char.root.visible = show; b.label.sprite.visible = show && this.game.state.s.opt.names; b.pet.visible = show; b.bubble.sprite.visible = show && b.talk > 0; if (show) b.update(dt, cam);
    }
  }

  react(center, range, kind) {
    for (const b of this.list) {
      if (!b.active) continue;
      const d = Math.hypot(b.pos.x - center.x, b.pos.z - center.z);
      if (d < range && Math.random() < 0.75) { b.mode = 'cheer'; b.t = 1.4 + Math.random() * 0.8; b.look = center; this.game.fx.at(Math.random() * 0.4, () => { b.char.anim.play('cheer', 0.9 + Math.random() * 0.3); if (Math.random() < 0.6) b.say(pick(SAY[kind])); }); }
    }
  }
}

class Bot {
  constructor(game, skin, name, i) {
    this.game = game; this.name = name; this.i = i;
    const level = Math.floor(Math.random() ** 1.5 * 12);
    this.axe = i % 5 === 1 ? pick(AXES.filter((a) => a.wild)) : AXES[Math.min(AXES.length - 1, level + Math.floor(Math.random() * 4))];
    this.char = new Character(skin, this.axe.id, { seed: i * 1.7, bot: true });
    this.pos = V(); this.yaw = Math.random() * tau; this.speed = 0; this.vy = 0; this.t = 0; this.talk = 0; this.frame = i;
    this.label = new Label(384, 128, 0.0105);
    this.label.draw((g, w) => { ink(g, name, w / 2, 34, name.length > 11 ? 34 : 42, '#ffffff'); ink(g, items.titles[level] || 'Noob', w / 2, 86, 34, '#9fe8ff'); });
    this.bubble = new Label(420, 150, 0.0115); this.bubble.sprite.visible = false;
    this.pet = makePet(items.pets[(i * 11) % 34].id); this.pet.scale.setScalar(0.74);
    game.scene.add(this.char.root, this.label.sprite, this.bubble.sprite, this.pet);
  }

  hide() { for (const o of [this.char.root, this.label.sprite, this.bubble.sprite, this.pet]) o.visible = false; }

  reset(loc) {
    this.release(); this.loc = loc;
    const p = pick(pick(layout.paths));
    this.pos.set(p[0] * WIDER, 0, p[2] * WIDER + LOC_Z[this.loc]); this.pet.position.copy(this.pos); this.think();
  }

  say(text) {
    this.talk = 2.6;
    this.bubble.draw((g, w, h) => speech(g, w, h, text));
  }

  think() {
    const r = Math.random();
    this.tree = null; this.mode = 'walk'; this.t = 9;
    if (r < 0.52) {
      const mine = this.game.player.target;
      const free = this.game.world.trees.filter((t) => t.loc === this.loc && t.state === 'up' && !t.boss && t !== mine && !t.special && !t.bot);
      if (free.length) { this.tree = free.sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z))[Math.floor(Math.random() * Math.min(5, free.length))]; this.tree.bot = this; this.to = this.around(this.tree); return; }
    }
    if (r < 0.66) { this.mode = 'wait'; this.t = 0.8 + Math.random() * 4; if (Math.random() < 0.3) this.say(pick(SAY.idle)); return; }
    if (r < 0.74) { const p = this.game.player.pos; if (this.game.world.locOf(p.z) === this.loc) { this.to = V(p.x + (Math.random() - 0.5) * 9, 0, p.z + (Math.random() - 0.5) * 9); this.greet = true; return; } }
    const p = pick(layout.way); this.to = V(clamp(p[0] * WIDER, 5 - HX, HX - 6), 0, clamp(p[2] * WIDER, 5 - HZ, HZ - 4) + LOC_Z[this.loc]);
  }

  around(t) { const a = Math.atan2(this.pos.x - t.x, this.pos.z - t.z) + (Math.random() - 0.5); return V(t.x + Math.sin(a) * 3.7, 0, t.z + Math.cos(a) * 3.7); }

  release() { if (this.tree?.bot === this) this.tree.bot = null; this.tree = null; }

  update(dt, cam) {
    const { world, state, fx } = this.game;
    this.frame++;
    if (state.mad(9)) { this.draw(0, cam, true); return; }
    if (state.mad(8)) dt *= 0.25;
    const top = 20 * (state.mad(6) ? 1.8 : 1);
    this.t -= dt; this.talk -= dt;
    let want = 0;
    if (this.mode === 'walk') {
      const dx = this.to.x - this.pos.x, dz = this.to.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 1 || this.t < 0) {
        if (d < 2 && this.tree && this.tree.state === 'up') { this.mode = 'chop'; this.t = 0.2; this.hits = 0; } else { if (this.greet && Math.random() < 0.7) { this.say(pick(SAY.hi)); this.char.anim.play('cheer'); } this.greet = false; this.release(); this.think(); }
      } else { want = clamp(d * 0.4, 0.45, 1); this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * (1 - Math.exp(-dt * 6)); }
      if (Math.random() < dt * 0.16 && this.pos.y === 0) { this.vy = 25; this.char.anim.jump(Math.random() < 0.3 ? 'flip' : 'jump'); }
    } else if (this.mode === 'chop') {
      const t = this.tree;
      if (!t || t.state !== 'up' || this.game.player.target === t && this.game.player.swing) { this.release(); if (Math.random() < 0.2) this.say(pick(SAY.tree)); this.think(); } else {
        this.yaw += wrap(Math.atan2(t.x - this.pos.x, t.z - this.pos.z) - this.yaw) * (1 - Math.exp(-dt * 10));
        if (this.t <= 0) {
          const c = ['chop', 'slashL', 'slashR', 'upper'][this.hits++ % 4]; this.char.anim.play(c, 0.95); this.t = 0.68;
          fx.at(0.28, () => {
            if (t.state !== 'up' || this.tree !== t) return;
            const dir = V(this.pos.x - t.x, 0, this.pos.z - t.z).normalize(), near = this.pos.distanceTo(this.game.player.pos) < 45;
            if (near) { const p = V(t.x + dir.x * 0.9, 2.4, t.z + dir.z * 0.9); fx.chips(p, dir, { leaves: false }); if (this.axe.element) fx.spray(6, { p, v: 6, life: 0.4, size: 0.6, color: ELEMENT_COLORS[this.axe.element] }); if (this.pos.distanceTo(this.game.player.pos) < 22) this.game.sound.sfx('chop', { vol: 0.16 }); }
            world.hurt(t, t.max / 9, this.pos, { power: 0.7 });
          });
        }
      }
    } else if (this.t <= 0) this.think();
    if (this.mode === 'cheer' && this.look) this.yaw += wrap(Math.atan2(this.look.x - this.pos.x, this.look.z - this.pos.z) - this.yaw) * (1 - Math.exp(-dt * 10));

    const before = this.speed;
    this.speed += clamp(want * top - this.speed, -65 * dt, 60 * dt);
    if (want === 0 && before > top * 0.7 && this.char.anim.skid <= 0 && this.pos.y === 0) this.char.anim.startSkid(Math.random() - 0.5);
    let x = this.pos.x + Math.sin(this.yaw) * this.speed * dt, z = this.pos.z + Math.cos(this.yaw) * this.speed * dt;
    [x, z] = this.game.player.collide(x, z);
    this.pos.x = clamp(x, 2.5 - HX, HX - 3.5); this.pos.z = clamp(z, LOC_Z[this.loc] - HZ + 2.5, LOC_Z[this.loc] + HZ - 2.5);
    if (this.pos.y > 0 || this.vy > 0) { this.vy -= 62.5 * (this.vy < 0 ? 2 : 1) * dt; this.pos.y += this.vy * dt; if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; this.char.anim.touchDown(0.25); } }
    this.draw(dt, cam, false);
  }

  draw(dt, cam, frozen) {
    const s = this.game.state, o = this.char.root, far = this.pos.distanceTo(cam.position);
    const size = s.mad(1) ? 0.45 : 1;
    o.position.copy(this.pos); o.rotation.set(0, this.yaw, 0); o.scale.setScalar(size); this.char.headSize(s.mad(2) ? 2.1 : 1);
    this.skipped = (this.skipped || 0) + dt;
    // Bots far away are animated less often.
    const every = (far < 45 ? 1 : far < 90 ? 2 : 4) * (q.level === 0 ? 2 : 1);
    if (!frozen && this.frame % every === 0 && far < 190) { this.char.update(this.skipped, { speed: this.speed / 25, grounded: this.pos.y === 0, vy: this.vy }); this.skipped = 0; }
    const y = this.pos.y + (this.char.skin.hair === 'hair_12' ? 6.7 : 6.2) * size;
    this.label.sprite.position.set(this.pos.x, y, this.pos.z); this.bubble.sprite.position.set(this.pos.x, y + 1.35, this.pos.z);
    const back = V(this.pos.x - Math.sin(this.yaw) * 2.6 - Math.cos(this.yaw) * 1.1, this.pos.y + 1.9 + Math.sin(this.game.clock * 3 + this.i) * 0.18, this.pos.z - Math.cos(this.yaw) * 2.6 + Math.sin(this.yaw) * 1.1);
    if (!frozen) { this.pet.position.lerp(back, 1 - Math.exp(-dt * 6)); this.pet.rotation.y += wrap(this.yaw - this.pet.rotation.y) * (1 - Math.exp(-dt * 7)); }
    this.pet.visible = far < Math.min(120, q.bots) && far > 7;
    // Nobody may stand in front of the camera.
    o.visible = far > 6.5 && far < q.bots; this.label.sprite.visible &&= far > 11 && far < q.bots; this.bubble.sprite.visible &&= far > 11 && far < q.bots;
  }
}
