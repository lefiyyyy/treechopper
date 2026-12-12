import * as THREE from 'three';
import { icons } from './assets.js';
import { Buddy } from './buddy.js';
import { KIND } from './fx.js';
import { surface } from './materials.js';
import { Sculpt, ball, cone, cyl } from './shapes.js';
import { eggById } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
const START = -67, CONFETTI = ['#ff4f9a', '#35c7ff', '#ffc531', '#7be04a', '#b06bff'];

const acorn = () => new Sculpt().add(ball(0.72, 14, 10), '#ffb61a', { p: [0, -0.1, 0], s: [1, 1.2, 1], top: '#fff08a' }).add(cone(0.2, 0.4, 6), '#e08a08', { p: [0, -1.05, 0], r: [Math.PI, 0, 0] })
  .add(new THREE.SphereGeometry(0.84, 14, 6, 0, 6.29, 0, 1.45), '#8a4f1f', { p: [0, 0.22, 0], s: [1, 0.75, 1], top: '#b9773f' }).add(cyl(0.09, 0.12, 0.45, 6), '#6b3a14', { p: [0.04, 1.0, 0], r: [0, 0, -0.2] }).build();

const MOUSE = '<svg viewBox="0 0 64 92"><rect x="5" y="5" width="54" height="82" rx="27" fill="#fff" stroke="#0a0a10" stroke-width="6"/><path class="lb" d="M30 8h-1C16 8 8 18 8 31v7h22z" fill="#d6e8f8"/><path d="M32 6v33M6 39h52" stroke="#0a0a10" stroke-width="5"/><rect x="27" y="17" width="10" height="17" rx="5" fill="#ffe43a" stroke="#0a0a10" stroke-width="4"/></svg>';

/**
 * The first minute of the game. Chip the beaver leads the player through six tiny games:
 * run, look around, jump, chop, go wild, hatch a pet. Every step is learned by doing it, and everything can be skipped.
 */
export class Tutorial {
  constructor(game) {
    Object.assign(this, { game, fx: game.fx, sound: game.sound, world: game.world, player: game.player, state: game.state, t: 0, step: -1, coins: [], extra: [] });
    this.chip = new Buddy(game); this.pointer = game.pointer;
    this.build(); document.body.classList.add('learning');
    this.letters = ['W', 'A', 'S', 'D'];
    // On an AZERTY keyboard the same keys have other letters on them.
    navigator.keyboard?.getLayoutMap?.().then((m) => { this.letters = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((k, i) => (m.get(k) || this.letters[i]).toUpperCase()); this.gesture(); }).catch(() => {});
    const p = this.player; p.teleport(0, START); p.pos.y = 34; p.vel.y = -6; p.grounded = false; p.fall = 34; p.cam.pitch = 0.42; p.focus = p.pos.clone();
    p.char.anim.jump('spin');
    for (const q of this.world.trees.filter((q) => q.loc === 0 && Math.abs(q.x) < 13 && q.z < -28)) this.world.remove(q);
    this.next();
  }

  // ---------------------------------------------------------------- on the screen
  build() {
    this.card = el('coach', `<img alt=""><div><b class="ink"></b><span class="pips"></span></div><button class="skip">Skip</button>`);
    this.show = el('gesture');
    this.side = el('peek', '<i></i>');
    document.body.append(this.card, this.show, this.side);
    this.card.querySelector('img').src = this.chip.face(); this.title = this.card.querySelector('b'); this.pips = this.card.querySelector('.pips');
    this.card.querySelector('button').onclick = () => { this.sound.unlock(); this.sound.sfx('pop'); this.finish(true); };
  }

  get touch() { return document.body.classList.contains('touch'); }

  text(t) { if (t === this.shown) return; this.shown = t; this.title.textContent = t; this.title.classList.remove('in'); void this.title.offsetWidth; this.title.classList.add('in'); }
  count(n, of) { const k = `${n}/${of}`; if (k === this.pipKey) return; this.pipKey = k; this.pips.innerHTML = of > 1 ? Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') : ''; }

  /** Draws the moving keys, the mouse or the finger for the current step. */
  gesture(kind = this.kind) {
    this.kind = kind; const t = this.touch; this.key = `${kind}${t}`;
    this.show.className = `gesture ${kind || ''}${t ? ' hand' : ''}`;
    if (!kind) { this.show.innerHTML = ''; return; }
    if (t) { this.show.innerHTML = `<u></u><img src="${icons.finger}" alt="">`; this.aim(); return; }
    const [w, a, s, d] = this.letters;
    this.show.style.cssText = '';
    this.show.innerHTML = { move: `<div class="keys"><kbd data-k="KeyW ArrowUp">${w}</kbd><br><kbd data-k="KeyA ArrowLeft">${a}</kbd><kbd data-k="KeyS ArrowDown">${s}</kbd><kbd data-k="KeyD ArrowRight">${d}</kbd></div>`, jump: '<div class="keys"><kbd class="wide" data-k="Space">SPACE</kbd></div>', look: `<div class="mouse">${MOUSE}</div>`, chop: `<div class="mouse">${MOUSE}</div>`, egg: `<img src="${icons.finger}" alt="">` }[kind] || '';
    this.caps = [...this.show.querySelectorAll('kbd')];
    if (kind === 'egg') this.aim();
  }

  /** The finger always points at the real button, wherever that is on this screen. */
  aim() {
    const { ui } = this.game, kind = this.kind; let r;
    if (kind === 'move') r = ui.stick.getBoundingClientRect(); else if (kind === 'jump') r = ui.jumpB.getBoundingClientRect(); else if (kind === 'chop') r = ui.chopB.getBoundingClientRect();
    else if (kind === 'look') r = { left: innerWidth * 0.62, top: innerHeight * 0.42, width: 80, height: 80 };
    else if (kind === 'egg') { const b = document.querySelector('#popup .btn'); if (!b) { this.show.style.display = 'none'; return; } r = b.getBoundingClientRect(); }
    if (r) this.show.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--s:${Math.round(Math.max(60, Math.min(150, r.width)))}px`;
  }

  // ---------------------------------------------------------------- helpers
  coin(x, y, z) {
    const o = new THREE.Mesh((this.acorn ||= acorn()), (this.gold ||= surface({ tinted: true, lit: 0.7, glow: [0.16, 0.11, 0], rim: [0.6, 0.45, 0.1] })));
    o.position.set(x, y, z); o.scale.setScalar(0.01); this.game.scene.add(o); this.coins.push({ o, x, y, z, t: 0 }); return this.coins.at(-1);
  }

  /** Turns and collects the golden acorns. Returns how many were taken in this frame. */
  grab(dt) {
    const p = this.player.pos; let n = 0;
    this.coins = this.coins.filter((c) => {
      c.t += dt; const k = Math.min(1, c.t * 4); c.o.scale.setScalar(1.25 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)); c.o.rotation.y = c.t * 3.5; c.o.position.y = c.y + Math.sin(c.t * 4) * 0.25;
      if (Math.random() < dt * 9) this.fx.spray(1, { p: c.o.position, r: 1, v: 1, g: -2, life: 0.7, size: 0.6, k: KIND.star, color: '#fff3a0' });
      if (Math.hypot(p.x - c.x, p.z - c.z) > 2.9 || Math.abs(p.y + 2.6 - c.y) > 3.1) return true;
      n++; this.got = (this.got || 0) + 1; this.game.scene.remove(c.o); this.sound.synth('chime', this.got * 2); this.sound.synth('coin');
      this.fx.burst(c.o.position, { r: 3.4, a: '#ffffff', b: '#ffc21a', dur: 0.3 }); this.fx.spray(26, { p: c.o.position, v: 12, g: 12, life: 0.9, size: 0.8, k: KIND.star, color: ['#ffd24a', '#fff3b0', '#ffffff'], spin: 8 }); this.fx.rumble(0.14); this.fx.kick = 3;
      return false;
    });
    return n;
  }

  /** Chip waits behind the goal and to the side, so he never stands between the camera and the player. */
  beside(x, z, side = 1) {
    const p = this.player.pos, a = Math.atan2(x - p.x, z - p.z), s = Math.sin(a), c = Math.cos(a);
    this.chip.go(x + s * 3.5 - c * 5 * side, z + c * 3.5 + s * 5 * side);
  }

  tree(x, z, more, temp = true) {
    const t = this.world.plant(0, x, z, false, false), d = this.world.data.locs[0];
    t.def = { ...(Math.random() < 0.25 ? d.rare : d.common), more }; t.max = t.hp = 0; this.world.redress(t); t.temp = temp; this.extra.push(t); return t;
  }

  /** Is there enough room for another tree? */
  room(x, z, gap = 3.6) {
    const w = this.world, [x0, x1, z0, z1] = w.limits(0);
    return x > x0 + 4 && x < x1 - 4 && z > z0 + 4 && z < z1 - 4 && w.trees.every((t) => t.state === 'gone' || Math.hypot(t.x - x, t.z - z) > gap) && w.solids.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + 2.6);
  }

  stamp(text, color) { this.game.ui.stamp(text, color); }
  party(n = 60) { const p = this.player.pos; for (const a of [-1, 1]) this.fx.spray(n, { p: V(p.x + a * 5, 0.5, p.z + 4), dir: { x: -a * 0.25, y: 1, z: 0.1 }, spread: 0.45, v: 24, g: 20, drag: 1.1, life: 1.7, size: 0.5, k: KIND.square, color: CONFETTI, add: false, spin: 11, hold: 0.8, grow: 0.9 }); this.sound.sfx('yay', { vol: 0.6 }); }

  // ---------------------------------------------------------------- the six steps
  next() {
    this.step++; this.st = 0; this.age = 0; this.goal = null; this.high = 5; this.helped = false;
    const s = STEPS[this.step]; this.side.classList.remove('on');
    if (!s) { this.finish(false); return; }
    document.body.dataset.learn = s.id; this.now = s; this.count(0, s.of || 1); s.enter(this);
  }

  done(word, color) { if (this.wait) return; this.stamp(word, color); this.gesture(null); this.goal = null; this.wait = 0.75; }

  update(dt, real) {
    if (this.over) { this.after(real); return; }
    this.t += real; this.age += real; this.st += dt; this.card.classList.toggle('busy', !!this.game.ui.open);
    this.chip.update(real); this.pointer.update(real, this.player.pos, this.goal, this.high);
    if (this.key !== `${this.kind}${this.touch}`) this.gesture();
    if ((this.tick_ = (this.tick_ || 0) + 1) % 12 === 0 && (this.touch || this.kind === 'egg') && this.kind) this.aim();
    if (this.caps && !this.touch) for (const c of this.caps) c.classList.toggle('on', c.dataset.k.split(' ').some((k) => this.game.keys.has(k)));
    const took = this.grab(dt);
    if (this.wait > 0) { this.wait -= real; if (this.wait <= 0) { this.wait = 0; this.next(); } return; }
    // Nobody can get stuck: after a long time the next step simply begins.
    this.now.tick(this, dt, took);
    if (!this.wait && this.age > (this.now.max || 40) && !this.game.ui.open) this.next();
  }

  /** skipped: the player wants to play right away. */
  finish(skipped) {
    if (this.over) return;
    const { game, state } = this, s = state.s; this.over = true; this.left = skipped ? 0 : 5.5;
    for (const c of this.coins) game.scene.remove(c.o); this.coins = [];
    for (const t of this.extra) if (t.temp && t.state !== 'fall') this.world.remove(t);
    this.gesture(null); this.side.remove(); this.show.remove(); this.card.classList.add('out'); setTimeout(() => this.card.remove(), 400);
    this.pointer.update(0, this.player.pos, null);
    document.body.classList.remove('learning'); delete document.body.dataset.learn; document.body.classList.add('fresh'); setTimeout(() => document.body.classList.remove('fresh'), 2500);
    if (s.pets.length) s.guide = Math.max(s.guide, 3);
    s.taught = true; state.change(); state.save();
    if (skipped) this.chip.dig(); else { this.chip.say('Beat the boss! Bye!', 3); this.chip.dance(2.6); this.party(80); this.stamp("LET'S GO!", '#6dff68'); }
    game.bots.quiet = false; game.bots.place();
  }

  after(dt) {
    this.chip.update(dt);
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.chip.dig(); } else if (!this.chip.o.visible) { this.chip.dispose(); this.game.lesson = null; }
  }
}

const STEPS = [
  {
    id: 'move', of: 3,
    enter(t) { t.text('Run to the acorns!'); t.spots = [[2.8, -57.5], [-3.4, -49], [2.6, -41]]; t.n = 0; t.gesture('move'); },
    tick(t, dt, took) {
      // He falls out of the sky first, then Chip says hello.
      if (!t.hello && t.player.grounded) { t.hello = true; t.fx.flash(0.35); t.chip.pop(-6.5, START + 7); t.chip.say("Hi! I'm Chip!"); t.chip.wave(); t.coin(...[t.spots[0][0], 2.5, t.spots[0][1]]); }
      const c = t.player.cam; if (t.hello && t.n === 0) c.pitch += (0.1 - c.pitch) * Math.min(1, dt * 2);
      if (took) {
        t.n += took; t.count(t.n, 3);
        if (t.n >= 3) { t.chip.flip(); t.done('NICE!', '#6dff68'); return; }
        const [x, z] = t.spots[t.n]; t.coin(x, 2.5, z); t.beside(x, z, x > 0 ? 1 : -1);
      }
      t.goal = t.coins[0] || null;
    },
  },
  {
    id: 'look', max: 16,
    enter(t) {
      t.text(t.touch ? 'Drag to find Chip!' : 'Find Chip!'); t.chip.say('Catch me!', 0.7); t.gesture('look'); t.side.classList.add('on'); t.hide = 0.55; t.seen = 0;
    },
    tick(t, dt) {
      const p = t.player, c = t.chip;
      if (t.hide > 0) { t.hide -= dt; if (t.hide <= 0.25) c.dig(); if (t.hide <= 0) { const a = p.cam.yaw + (t.touch ? 1.5 : 1.9), r = 9; c.pop(Math.max(-50, Math.min(50, p.pos.x + Math.sin(a) * r)), Math.max(-72, p.pos.z + Math.cos(a) * r)); c.say('Over here!', 9); c.wave(); } return; }
      if (!t.touch) { const o = t.state.s.opt; t.text(o.mouse === 'free' ? 'Hold right click, find Chip!' : document.pointerLockElement ? 'Move the mouse, find Chip!' : 'Click, then find Chip!'); t.show.classList.toggle('right', o.mouse === 'free'); t.show.classList.toggle('click', o.mouse !== 'free' && !document.pointerLockElement); }
      if (!c.act) c.wave();
      const d = wrap(Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z) - p.cam.yaw);
      t.side.classList.toggle('r', d < 0); t.side.classList.toggle('on', Math.abs(d) > 0.45);
      t.seen = Math.abs(d) < 0.42 ? t.seen + dt : 0;
      if (t.seen > 0.12) { t.side.classList.remove('on'); c.say('You found me!', 1.6); c.flip(); t.fx.burst(c.pos.clone().setY(3), { r: 4, a: '#ffffff', b: '#ffd24a' }); t.done('PEEKABOO!', '#ffe43a'); }
    },
  },
  {
    id: 'jump', of: 2, max: 30,
    enter(t) { t.text('Jump!'); t.gesture('jump'); t.n = 0; const p = t.player.pos; t.at = [Math.max(-12, Math.min(12, p.x * 0.4)), Math.min(-30, p.z + 9)]; t.coin(t.at[0], 8.4, t.at[1]); t.beside(...t.at, -1); },
    tick(t, dt, took) {
      const c = t.coins[0]; t.goal = c || null; t.high = c ? c.y + 2.2 : 5;
      // Whoever misses it a few times gets a lower one.
      if (c && c.t > 6) c.y = Math.max(t.n ? 8.2 : 6.5, c.y - dt * 0.9);
      if (took) {
        t.n += took; t.count(t.n, 2);
        if (t.n >= 2) { t.chip.flip(); t.done('WOOSH!', '#58d8ff'); return; }
        t.text('Now jump twice!'); t.chip.say('Again in the air!', 2.4); t.coin(t.at[0], 12.6, t.at[1] + 6); t.beside(t.at[0], t.at[1] + 6, -1); t.gesture('jump'); t.show.classList.add('twice');
      }
    },
  },
  {
    id: 'chop', max: 45,
    enter(t) {
      t.text('Hold to chop!'); const p = t.player.pos; let best = [6, p.z + 12];
      for (let i = 0; i < 40; i++) { const a = (i % 2 ? 1 : -1) * (0.25 + (i >> 1) * 0.13), r = 11 + (i % 3), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (Math.abs(x) > 2 && t.room(x, z, 6.5)) { best = [x, z]; break; } }
      t.wood = t.tree(best[0], best[1], 0.5, false); t.fx.at(0.1, () => { t.fx.wave(V(best[0], 0, best[1]), { r: 7, a: '#ffffff', b: '#7be04a' }); t.sound.sfx('treegrowing', { vol: 0.6 }); });
      const s = Math.sign(best[0] - p.x) || 1; t.chip.go(best[0] + s * 5.5, best[1] - 1); t.gesture('chop');
    },
    tick(t) {
      const w = t.wood; t.goal = w.state === 'up' ? { x: w.x, z: w.z } : null; t.high = 13.5;
      if (w.hp < w.max && !t.helped) { t.helped = true; t.chip.say('Chop! Chop! Chop!', 2.2); t.chip.dance(1.6); }
      if (w.state === 'fall' || w.state === 'gone') { t.fx.hitStop = 0.1; t.chip.say('Timber!', 1.8); t.chip.flip(); t.party(34); t.done('TIMBER!', '#ffb32a'); }
    },
  },
  {
    id: 'ultra', max: 24,
    enter(t) { t.text('Ultra! Smash them!'); t.gesture(null); t.chip.say('Now go CRAZY!', 2.4); t.chip.dance(3); t.wave = 0; t.from = t.player.pos.clone(); t.ring(); },
    tick(t) {
      if (t.wave === 1 && t.st > 1.05) { t.wave = 2; t.state.ultra = 90; t.game.startUltra(true); t.state.ultraT = 11; t.fx.kick = 8; }
      const up = t.extra.filter((q) => q.temp && (q.state === 'up' || q.state === 'grow'));
      if (t.wave < 3) { const p = t.player.pos, near = up.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; t.goal = near ? { x: near.x, z: near.z } : null; t.high = 14; }
      // Whoever runs on gets the next trees right away.
      if (t.wave === 2 && t.st > 1.6 && (up.length < 3 || t.st > 4.5 || t.player.pos.distanceTo(t.from) > 13)) { t.wave = 3; t.lane(); t.chip.say('More! MORE!', 2); t.at3 = t.st; }
      if (t.wave >= 3) {
        const line = t.extra.filter((q) => q.line), left = line.filter((q) => q.state === 'up' || q.state === 'grow');
        t.goal = left.length ? { x: CXZ(left).x, z: CXZ(left).z } : null; t.high = 14;
        if (t.st > t.at3 + 1.2 && (left.length <= line.length * 0.25 || t.state.ultraT <= 0)) { t.party(50); t.done(line.length - left.length > 4 ? 'INSANE!' : 'WOW!', '#ff6fae'); }
      }
    },
  },
  {
    id: 'egg', max: 70,
    enter(t) {
      const egg = t.world.pads.find((p) => p.type === 'egg' && p.i === 0); t.egg = egg; t.text('Hatch your first pet!'); t.state.ultraT = Math.min(t.state.ultraT, 0.1);
      const s = t.state.s, need = eggById[egg.id].price; if (s.cups < need) { const n = need - s.cups; s.cups = need; t.state.change(); t.game.ui.float(`+${n}`, 'golden_trophy', t.player.pos.clone().setY(6), { big: true, color: '#ffe43a' }); t.sound.sfx('success'); }
      t.chip.go(egg.x + (egg.x > 0 ? -6.5 : 6.5), egg.z + 5); t.gesture(null); t.had = s.pets.length;
    },
    tick(t) {
      const s = t.state.s, open = t.game.ui.open === 'egg', hatching = !!document.querySelector('.hatch');
      t.goal = open || hatching ? null : t.egg; t.high = 9;
      if (hatching) t.age = 0;
      const want = open && !hatching && s.pets.length === t.had ? 'egg' : null; if (want !== t.kind) t.gesture(want);
      if (s.pets.length > t.had && !hatching) { if (t.game.ui.open) t.game.ui.close(); t.finish(false); }
    },
  },
];
const CXZ = (list) => list.reduce((a, b) => (Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z) ? b : a));

/** Trees shoot out of the ground all around the player. */
Tutorial.prototype.ring = function ring() {
  const p = this.player.pos; this.wave = 1;
  for (let i = 0; i < 11; i++) { const a = this.player.cam.yaw + (i / 10 - 0.5) * 4.1, r = 7.6 + (i % 2) * 2.6, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; this.fx.at(0.05 + i * 0.035, () => { if (this.over || !this.room(x, z, 2.8)) return; this.tree(x, z, 0.6); this.fx.dust(V(x, 0.3, z), 4, null, 1.5); this.sound.synth('boing', 0.8 + i * 0.07); }); }
};

/** A lane of trees that leads to the egg, made to be run through. */
Tutorial.prototype.lane = function lane() {
  const p = this.player.pos, e = this.world.pads.find((q) => q.type === 'egg' && q.i === 0), dz = e.z - 7 - p.z, n = Math.max(5, Math.min(9, Math.round(Math.abs(dz) / 4.4)));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const k = (i + 1) / n, x = p.x * (1 - k) + s * (4.6 + (i % 2)), z = p.z + dz * k + (s > 0 ? 1.6 : 0);
    this.fx.at(i * 0.06, () => { if (this.over || !this.room(x, z, 2.8)) return; this.tree(x, z, 0.6).line = true; this.sound.synth('boing', 0.9 + i * 0.08); });
  }
};
