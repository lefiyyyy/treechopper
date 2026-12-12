import * as THREE from 'three';
import './style.css';
import { items, loadAssets, loadRest, rest } from './assets.js';
import { light } from './materials.js';
import { State } from './state.js';
import { Sound } from './audio.js';
import { FX, KIND } from './fx.js';
import { LOC_Z, World } from './world.js';
import { Player } from './player.js';
import { Bots } from './bots.js';
import { UI } from './ui.js';
import { loadLabelIcons, short } from './labels.js';
import { AXES, makeAxe } from './axes.js';
import { Character, skinById } from './skins.js';
import { Pace, isPhone, note, pickQuality, q, remember } from './quality.js';
import { sdk } from './sdk.js';
import { Tutorial } from './tutorial.js';
import { Pointer } from './buddy.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const canvas = document.getElementById('view');

class Game {
  constructor(state) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.smooth, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1400);
    this.clock = 0; this.keys = new Set(); this.mouse = { chop: false, look: false };
    this.state = state;
    this.sound = new Sound(this.state); this.sound.muted = sdk.muted; sdk.onMute = (on) => this.sound.mute(on);
    this.fx = new FX(this.scene, this.camera);
    this.world = new World(this.scene, this.fx, this.sound, this.state);
    this.player = new Player(this);
    this.bots = new Bots(this);
    this.ui = new UI(this); this.world.game = this;
    this.icons = {}; this.pointer = new Pointer(this.scene); this.lesson = null;
    this.pace = new Pace(() => this.resize(), (n) => { remember({ learned: n }); document.body.classList.toggle('lite', n === 0); });
    document.body.classList.toggle('lite', q.level === 0);
    this.world.onGrow = (t) => { if (Math.hypot(t.x - this.player.pos.x, t.z - this.player.pos.z) < 40) this.sound.sfx('treegrowing', { vol: 0.25 }); };
    this.input(); this.resize();
    addEventListener('resize', () => this.resize()); visualViewport?.addEventListener('resize', () => this.resize());
    this.travel(this.state.s.world, true);
    this.applyMadness();
    this.state.s.seen ||= 0;
    if (!this.state.s.taught) this.teach();
    if (this.state.refund) setTimeout(() => this.ui.toast(`Old looks sold back: +${short(this.state.refund)} trophies`, '#ffe43a', 5), 1500);
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    if (this.renderer.getPixelRatio() !== q.scale) this.renderer.setPixelRatio(q.scale);
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.fx.size(h * this.renderer.getPixelRatio(), w / h);
  }

  /** want: "auto" or 0 to 2. */
  setGfx(want) {
    const { smooth, flatLight } = q; remember({ want, learned: undefined }); pickQuality();
    Object.assign(q, { smooth, flatLight }); this.pace.hold = 2; this.pace.top = 99; this.pace.capped = false; document.body.classList.toggle('lite', q.level === 0); this.resize();
  }

  /** The first minute with Chip the beaver. */
  teach() {
    this.ui.close(); this.bots.quiet = true; this.bots.place();
    if (this.world.index !== 0) this.travel(0, true);
    this.lesson = new Tutorial(this);
  }

  // ---------------------------------------------------------------- controls
  input() {
    const wake = () => this.sound.unlock();
    const opt = () => this.state.s.opt;
    addEventListener('keydown', (e) => {
      wake(); if (!e.repeat && /^(Key|Arrow|Space)/.test(e.code)) this.touchMode(false);
      if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) this.setMouse(opt().mouse === 'lock' ? 'free' : 'lock'); return; }
      if (e.code === 'Escape' && this.ui.open) { this.ui.close(); return; }
      if (e.target.tagName === 'INPUT') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (e.target !== document.body) e.target.blur?.(); }
      if (e.code === 'Space' && !e.repeat && !this.ui.open) this.player.jump();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.chop = this.mouse.look = false; });
    document.addEventListener('visibilitychange', () => { this.sound.hold(document.hidden); if (document.hidden) this.state.save(); });
    // iOS stops the sound after every interruption, the next touch brings it back.
    for (const n of ['touchend', 'click']) document.addEventListener(n, wake, { passive: true });
    for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, (e) => e.preventDefault());
    addEventListener('pagehide', () => this.state.save());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    const turn = (dx, dy) => { const c = this.player.cam, k = 0.0026 * opt().look; c.yaw -= dx * k; c.pitch = THREE.MathUtils.clamp(c.pitch + dy * k, -0.2, 1.35); };
    // The mouse has two modes. "lock": it turns the camera all the time. "free": the pointer stays visible and
    // only turns the camera while the right button is held. Only TAB (or the settings) changes the mode.
    const look = (on) => { this.mouse.look = on; canvas.classList.toggle('drag', on); };
    canvas.addEventListener('mousedown', (e) => {
      wake();
      const right = e.button !== 0 || (e.ctrlKey && /Mac/.test(navigator.platform));
      if (right) { e.preventDefault(); look(true); this.lx = e.clientX; this.ly = e.clientY; return; }
      this.mouse.chop = true;
      if (opt().mouse === 'lock' && !document.pointerLockElement && !this.ui.open) this.lock();
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.chop = false; if (this.mouse.look && !(e.buttons & 6)) look(false); });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) { turn(THREE.MathUtils.clamp(e.movementX, -220, 220), THREE.MathUtils.clamp(e.movementY, -220, 220)); return; }
      if (!this.mouse.look) return;
      if (!e.buttons) { look(false); this.mouse.chop = false; return; }
      turn((e.clientX - this.lx) * 1.5, (e.clientY - this.ly) * 1.5); this.lx = e.clientX; this.ly = e.clientY;
    });
    addEventListener('blur', () => look(false));
    document.addEventListener('pointerlockchange', () => {
      const on = !!document.pointerLockElement, mine = this.released; if (on) this.locked = true;
      this.released = false;
      // Esc also means "give me my mouse back", switching to another window does not.
      if (!on && !mine) setTimeout(() => { if (!document.pointerLockElement && document.hasFocus() && !this.ui.open) this.setMouse('free'); }, 120);
      this.ui.refreshTip();
    });
    // A frame that does not allow to catch the mouse: the pointer stays visible and the right button turns the camera.
    document.addEventListener('pointerlockerror', () => { if (!this.locked && (this.lockFail = (this.lockFail || 0) + 1) > 1) this.setMouse('free'); });
    // Fingers: the left side is the stick, it appears wherever the thumb lands. The rest of the screen turns the camera.
    const st = this.ui.stick, knob = st.firstChild; this.stick = { x: 0, y: 0 }; this.stickId = this.lookId = null;
    const push = (e) => {
      const r = st.offsetWidth / 2; let x = (e.clientX - this.sx) / r, y = (e.clientY - this.sy) / r; const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; this.sx = e.clientX - x * r; this.sy = e.clientY - y * r; place(); }
      this.stick = { x, y: -y }; knob.style.transform = `translate(${x * r * 0.62}px,${y * r * 0.62}px)`;
    };
    const place = () => { st.style.transform = `translate(${this.sx - this.homeX}px,${this.sy - this.homeY}px)`; };
    const drop = () => { this.stickId = null; this.stick = { x: 0, y: 0 }; knob.style.transform = st.style.transform = ''; st.classList.remove('on'); };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      wake(); this.touchMode(true);
      if (this.ui.side.classList.contains('all')) this.ui.side.classList.remove('all');
      if (this.stickId === null && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.3) {
        st.style.transform = ''; const r = st.getBoundingClientRect(); this.homeX = r.left + r.width / 2; this.homeY = r.top + r.height / 2;
        this.stickId = e.pointerId; st.classList.add('on');
        // Close to the drawn stick the thumb pushes it right away, anywhere else the stick comes to the thumb.
        if (Math.hypot(e.clientX - this.homeX, e.clientY - this.homeY) < r.width * 0.55) { this.sx = this.homeX; this.sy = this.homeY; } else { this.sx = e.clientX; this.sy = e.clientY; }
        place(); push(e);
      } else { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { if (document.body.classList.contains('touch') && (Math.abs(e.movementX) > 2 || Math.abs(e.movementY) > 2) && !this.touched(1500)) this.touchMode(false); return; }
      if (e.pointerId === this.stickId) push(e);
      else if (e.pointerId === this.lookId) { const k = 1.9 * Math.min(1.6, 800 / Math.max(innerWidth, innerHeight)); turn((e.clientX - this.lx) * k, (e.clientY - this.ly) * k); this.lx = e.clientX; this.ly = e.clientY; }
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === this.lookId) this.lookId = null; if (e.pointerId === this.stickId) drop(); });
    addEventListener('blur', drop);
    addEventListener('wheel', (e) => { if (!this.ui.open) this.player.cam.zoom = THREE.MathUtils.clamp(this.player.cam.zoom + Math.sign(e.deltaY) * 1.2, -7, 12); }, { passive: true });
    const { jumpB, chopB } = this.ui, hold = (b, down, up) => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); try { b.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } b.classList.add('on'); down(); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); up?.(); });
    };
    hold(jumpB, () => this.player.jump()); hold(chopB, () => { this.mouse.tap = true; }, () => { this.mouse.tap = false; });
    if (isPhone()) this.touchMode(true);
  }

  /** Shows the buttons for fingers, or hides them when somebody uses keys or a mouse. */
  touchMode(on) { if (on) this.lastTouch = performance.now(); if (document.body.classList.contains('touch') === on) return; document.body.classList.toggle('touch', on); this.stick = { x: 0, y: 0 }; this.mouse.tap = false; if (on) this.unlock(); }
  touched(ms) { return performance.now() - (this.lastTouch || -1e9) < ms; }

  lock() { if (document.body.classList.contains('touch')) return; try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* the right button still turns the camera */ } }
  unlock() { if (document.pointerLockElement) { this.released = true; document.exitPointerLock(); } }

  /** "lock" or "free". The choice is remembered, a click never changes it. */
  setMouse(mode) {
    const o = this.state.s.opt;
    if (o.mouse !== mode) { o.mouse = mode; this.state.save(); }
    if (mode === 'free') this.unlock(); else if (!this.ui.open) this.lock();
    this.ui.refreshTip();
  }

  read(real) {
    const k = this.keys, d = (a, b) => (k.has(a) || k.has(b) ? 1 : 0);
    if (this.ui.open) return { x: 0, y: 0, chop: false };
    const c = this.player.cam;
    if (k.has('KeyQ')) c.yaw += 2.1 * real; if (k.has('KeyE')) c.yaw -= 2.1 * real;
    return { x: d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft') + this.stick.x, y: d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown') + this.stick.y, chop: this.mouse.chop || this.mouse.tap || k.has('KeyF') || (this.state.s.opt.auto && !!this.player.target) };
  }

  onOpen() { this.unlock(); this.mouse.chop = false; this.mouse.look = false; this.keys.clear(); }
  onClose() { this.padOff = this.pad; if (this.state.s.opt.mouse === 'lock') this.lock(); }

  // ---------------------------------------------------------------- rules
  damage(t, dmg, { keep = false, power = 1, at, big = false, color, many = false } = {}) {
    if (t.state !== 'up') return;
    // A tree cannot give more wood than it has health left.
    const s = this.state, w = Math.max(1, Math.round(Math.min(dmg, t.hp)));
    s.addWood(w);
    if (!many) this.ui.float(`+${short(w)}`, 'wood', at || V(t.x, 4, t.z), { big, color: color || '#fff' });
    const down = this.world.hurt(t, w, this.player.pos, { keep: keep || t.safe, power, color });
    if (!down) return;
    s.s.trees++;
    const cups = s.addCups(t.cups * s.loot);
    if (this.haul) { this.haul.trees++; this.haul.cups += cups; }
    const top = V(t.x, 6.5, t.z);
    this.ui.float(`+${short(cups)}`, 'golden_trophy', top, { big: true, color: '#ffe43a' });
    this.fx.spray(14, { p: top, v: 8, g: 12, life: 0.9, size: 0.8, k: KIND.star, color: ['#ffd24a', '#fff3b0'] });
    if (t.boss) { this.bossDown(t); return; }
    this.sound.sfx('woodkill', { vol: many ? 0.4 : 0.8 }); if (!many) this.fx.hitStop = Math.max(this.fx.hitStop, 0.05);
    if (t.special) this.gift(t);
  }

  /** The special trees pay out a bonus when they fall. */
  gift(t) {
    const s = this.state, c = V(t.x, 0, t.z);
    s.s.specials++;
    this.ui.toast(t.def.note, t.chips[0]); this.sound.sfx('yay', { vol: 0.6 });
    this.fx.wave(c, { r: 13, a: '#ffffff', b: t.chips[1], dur: 0.7 }); this.fx.pillar(c, { r: 2, h: 24, a: '#ffffff', b: t.chips[0], dur: 0.7 });
    const kind = { petals: KIND.petal }[t.def.gift] ?? KIND.star;
    this.fx.spray(60, { p: V(t.x, 6, t.z), r: 2, ry: 3, v: 9, g: 3, life: 1.6, size: 0.7, k: kind, color: t.chips, spin: 5, add: kind !== KIND.petal, hold: 0.7, grow: 0.8 });
    if (['power', 'speed', 'bounce'].includes(t.def.gift)) s.buffs[t.def.gift] = 15;
    if (t.def.gift === 'lightning' || t.def.gift === 'petals') {
      const near = this.world.trees.filter((o) => o !== t && o.state === 'up' && !o.boss && Math.hypot(o.x - t.x, o.z - t.z) < 22).slice(0, 6);
      near.forEach((o, i) => this.fx.at(0.25 + i * 0.14, () => {
        if (o.state !== 'up') return;
        const p = V(o.x, 2, o.z);
        if (t.def.gift === 'lightning') { this.fx.bolt(V(o.x + 2, 30, o.z), V(o.x, 0, o.z), { w: 0.7, b: '#9ad6ff', dur: 0.3, jag: 1.6 }); this.sound.synth('zap'); this.fx.flash(0.15); } else { this.fx.slash(p, { r: 5, yaw: Math.random() * 6, roll: Math.random() * 6, a: '#ffffff', b: '#ff6fae' }); this.fx.spray(20, { p, v: 8, g: 2, life: 1.2, size: 0.5, k: KIND.petal, color: t.chips, add: false, spin: 6 }); this.sound.synth('shing'); }
        this.damage(o, Math.max(o.max, s.damage), { power: 2, at: p, color: t.chips[1] });
      }));
    }
    s.change();
  }

  /** One swing of the Ultra: every tree around him falls at once and pays everything it has. */
  reap(center, range, yaw) {
    const { fx, world, state } = this, a = state.axe, b = a.colors?.[1] || '#ff9a1a', at = center.clone().setY(center.y + 2.4);
    const list = world.trees.filter((t) => !t.boss && t.state === 'up' && !t.doomed && Math.hypot(t.x - center.x, t.z - center.z) < range);
    if (!list.length) return 0;
    for (let i = 0; i < 3; i++) fx.slash(at, { r: range * (0.7 + i * 0.15), yaw: yaw + i * 2.1, pitch: -1.45 + (Math.random() - 0.5) * 0.4, a: '#ffffff', b: i === 1 ? '#ffd24a' : b, dur: 0.26 + i * 0.04, delay: i * 0.03 });
    fx.wave(V(center.x, 0, center.z), { r: range, a: '#fff3b0', b, dur: 0.4 }); fx.hitStop = Math.max(fx.hitStop, 0.04); fx.rumble(0.3 + Math.min(0.5, list.length * 0.07)); fx.kick = 3; this.sound.synth('shing');
    let wood = 0;
    for (const t of list) {
      const dx = t.x - center.x, dz = t.z - center.z, d = Math.hypot(dx, dz) || 1;
      t.doomed = true; wood += t.hp;
      fx.at(d * 0.014, () => { t.doomed = false; if (t.state !== 'up') return; fx.chips(V(t.x, 2.4, t.z), V(dx / d, 0, dz / d), { colors: t.special ? t.chips : undefined }); this.damage(t, t.max, { power: 2.4, many: true }); });
    }
    this.ui.float(`+${short(wood * (state.boost('wood') ? 2 : 1))}`, 'wood', V(center.x, center.y + 5, center.z), { big: true });
    if (list.length >= 3) fx.sign(`x${list.length}`, V(center.x + Math.sin(yaw) * 13, center.y + 9, center.z + Math.cos(yaw) * 13), { size: 6, color: '#ffe43a', edge: '#c8301a', dur: 0.7 });
    return list.length;
  }

  startUltra(quiet) { const s = this.state; s.ultraT = 12; this.haul = quiet ? null : { trees: 0, cups: 0 }; this.sound.sfx('ultramode'); if (!quiet) this.ui.toast('ULTRA MODE!', '#ffb32a'); else this.ui.stamp('ULTRA MODE!', '#ffb32a'); this.fx.lines(1.2, '#ffd24a'); this.fx.flash(0.4, '#ffd24a'); this.fx.wave(this.player.pos, { r: 12, a: '#fff3b0', b: '#ff7a12', dur: 0.7 }); this.fx.pillar(this.player.pos, { r: 2, a: '#fff3b0', b: '#ff7a12', dur: 0.8 }); s.change(); }

  bossDown(t) {
    const s = this.state, w = this.world.index;
    if (!s.s.bosses.includes(w)) s.s.bosses.push(w);
    s.s.worlds = Math.max(s.s.worlds, Math.min(w + 2, items.worlds.length));
    const last = w === items.worlds.length - 1;
    if (last) s.s.champion = Math.max(s.s.champion, s.s.rebirths + 1);
    s.reach(w, last ? 4 : 3); s.change(); s.save();
    this.sound.sfx('bosskilled'); this.sound.sfx('yay'); sdk.happy(); this.music = null; this.world.refreshPortal();
    this.ui.toast(last ? 'The last boss is down! Take the cup!' : 'The portal is open!', '#6dff68', 4); this.ui.setBoss(null);
    this.world.solids = this.world.solids.filter((q) => q.x !== t.x || q.z !== t.z);
    for (let i = 0; i < 6; i++) this.fx.at(i * 0.18, () => { this.fx.burst(V(t.x + Math.random() * 14 - 4, 4 + Math.random() * 16, t.z + Math.random() * 14 - 7), { r: 7, a: '#fff6c0', b: '#ff7a12' }); this.fx.rumble(0.8); this.sound.synth('boom'); });
  }

  /** The boss strikes the floor: a red ring warns you, jump or leave it in time. */
  bossFight(dt) {
    const b = this.world.boss, p = this.player;
    const near = b && b.state === 'up' && this.world.locOf(p.pos.z) === 3 && p.pos.z > LOC_Z[3] - 58;
    if (!near) { if (b && b.state === 'up' && b.hp < b.max) { b.hp = b.max; } if (this.fighting) { this.fighting = false; this.ui.setBoss(null); } return; }
    this.fighting = true; this.ui.setBoss(b);
    if (b.face) { b.face.material.opacity = 1; }
    b.attack -= dt;
    if (b.attack <= 0) {
      b.attack = 4.5 + Math.random() * 2.5;
      const at = p.pos.clone().setY(0), r = 6.5;
      const ring = this.fx.mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), 'flat', '#ff2a1a', '#ff2a1a', { blending: THREE.NormalBlending });
      ring.position.copy(at).setY(0.09);
      this.sound.sfx('monster', { vol: 0.7 });
      this.fx.tween(1.05, (k) => { ring.scale.setScalar(r * (0.3 + 0.7 * k)); ring.material.uniforms.uK.value = 0.22 + 0.2 * Math.sin(k * 40); }, () => {
        this.fx.drop(ring); this.fx.rumble(0.9); this.sound.synth('boom'); this.fx.wave(at, { r: r * 1.5, a: '#ffd24a', b: '#ff2a1a', dur: 0.45 });
        this.fx.spray(34, { p: at, r: 3, ry: 0.2, v: 14, up: true, g: 26, life: 0.9, size: 0.8, k: KIND.chip, color: ['#8a552a', '#5c3a20', '#59b23a'], add: false, floor: true, spin: 12 });
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; this.fx.dust(V(at.x + Math.cos(a) * 4, 0.2, at.z + Math.sin(a) * 4), 2, null, 1.8); }
        if (b.state === 'up' && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < r && p.pos.y < 2.2 && !(p.lock > 0)) {
          const d = p.pos.clone().sub(V(b.x, 0, b.z)).setY(0).normalize();
          p.swing = null; p.char.anim.clip = null; p.move = null; p.char.axe.visible = true; p.tossed = false; p.vel.set(d.x * 46, 24, d.z * 46); p.grounded = false; p.lock = 0.55; p.char.anim.jump('spin'); this.fx.flash(0.3, '#ff5a4a');
        }
      });
    }
  }

  cheerAround(c) { this.bots.react(c, 38, 'wow'); }

  equipAxe() { this.player.combo = 0; this.player.refresh(); const a = this.state.axe; if (a.wild) { const p = this.player.pos.clone(); this.fx.burst(p.clone().setY(3), { r: 5, a: '#ffffff', b: a.colors[1] }); this.fx.wave(p, { r: 7, a: a.colors[0], b: a.colors[1] }); this.fx.element(a.element, p.setY(3), V(0, 1, 0), a.colors); } }

  async travel(i, first) {
    const s = this.state;
    if (i > 0 && !rest.done) { this.ui.toast('Loading the next world...', '#ffffff', 60); await rest.ready; }
    s.s.world = i; this.world.load(i); this.player.teleport(0, first ? -6 : -48);
    if (!first) { this.player.pos.y = 12; this.player.grounded = false; this.fx.flash(1, '#ffffff'); this.sound.sfx('success'); this.ui.toast(items.worlds[i].name, '#ffffff', 2.5); this.bots.place(); } else this.bots.place();
    this.loc = null; s.change(); s.save(); this.applyMadness();
  }

  /** A natural pause: CrazyGames may show a video here. During the basic launch nothing happens. */
  async break() { await sdk.midgame((on) => { this.paused = on; this.sound.mute(on || sdk.muted); this.keys.clear(); if (on) this.unlock(); }); }

  afterRebirth() { this.ui.close(); this.travel(0); this.break(); this.player.refresh(); this.sound.sfx('yay'); this.ui.toast('Reborn! +10% axe power', '#6dff68', 3); this.fx.pillar(this.player.pos, { r: 5, h: 50, a: '#ffffff', b: '#ffd24a', dur: 1.2 }); }

  applyMadness() {
    const s = this.state, w = this.world;
    const night = s.mad(3), rain = s.mad(4), snow = s.mad(5), party = s.mad(10), none = s.mad(12);
    w.setNight(night || party);
    if (rain) { light.sky.value.multiplyScalar(0.75); light.side.value.multiplyScalar(0.75); }
    for (const g of w.grounds) g.visible = !none;
    this.weather = { rain, snow, party, capy: s.mad(11), none };
    if (this.capys) { for (const c of this.capys) c.dispose(); this.capys = null; }
    if (this.weather.capy) this.capys = Array.from({ length: 10 }, (_, i) => { const c = new Character(skinById['Skin 9'], 'Axe_1', { seed: i }); c.a = (i / 10) * 6.28; this.scene.add(c.root); c.root.scale.setScalar(0.6 + (i % 4) * 0.45); return c; });
    this.music = null;
  }

  effects(dt) {
    const w = this.weather, p = this.player.pos, due = (n) => { const k = `due${n}`; this[k] = (this[k] || 0) + n * 60 * dt; const c = Math.floor(this[k]); this[k] -= c; return c; };
    if (w.rain) this.fx.spray(due(9), { p: V(p.x, 24, p.z + 6), r: 30, ry: 3, dir: { x: 0.05, y: -1, z: 0 }, spread: 0, v: 46, life: 0.6, size: 1.1, drag: 0, k: KIND.spark, color: ['#a8d8ff', '#d6eeff'], grow: 1, a: 0.7, hold: 0.8 });
    if (w.snow) this.fx.spray(due(3), { p: V(p.x, 22, p.z + 6), r: 32, ry: 3, dir: { x: 0.1, y: -1, z: 0 }, spread: 0.3, v: 6, life: 3.6, size: 0.55, drag: 0, k: KIND.flake, color: '#ffffff', grow: 1, spin: 2, add: false, hold: 0.85 });
    if (w.party) {
      const t = this.clock * 2.2; light.sky.value.setHSL((t * 0.13) % 1, 0.75, 0.68); light.side.value.setHSL((t * 0.13 + 0.4) % 1, 0.7, 0.45); light.sun.value.setHSL((t * 0.2 + 0.7) % 1, 0.8, 0.35);
      this.fx.spray(due(1), { p: V(p.x, 12, p.z), r: 18, ry: 5, v: 2, g: 3, life: 2.4, size: 0.5, k: KIND.square, color: ['#ff4f9a', '#35c7ff', '#ffc531', '#7be04a'], add: false, spin: 8, grow: 1, hold: 0.8 });
      if (Math.random() < dt * 0.5) this.bots.react(p, 40, 'wow');
    }
    if (this.capys) this.capys.forEach((c, i) => { c.a += dt * (0.35 + (i % 3) * 0.1); const r = 13 + (i % 3) * 6; c.root.position.set(p.x + Math.sin(c.a) * r, 0, p.z + Math.cos(c.a) * r); c.root.rotation.y = c.a + Math.PI / 2; c.update(dt, { speed: 0.8, grounded: true }); });
  }

  // ---------------------------------------------------------------- places on the floor
  pads(dt) {
    const p = this.player, s = this.state, w = this.world;
    let now = null;
    if (p.grounded) for (const a of w.pads) if (Math.abs(p.pos.x - a.x) < a.h && Math.abs(p.pos.z - a.z) < (a.hz || a.h)) { now = a; break; }
    if (this.lesson && !this.lesson.over && !(now?.type === 'egg' && this.lesson.now?.id === 'egg')) now = null;
    if (now?.type === 'bridge') {
      const b = w.bridges[now.i];
      if (b.done < 3 && s.s.wood >= 1) {
        const left = b.need * (3 - b.done) - s.bridgeWood(w.index, b.i);
        this.put = (this.put || 0) + dt;
        if (this.put > 0.05) {
          const n = Math.max(0, Math.ceil(Math.min(left, Math.max(s.s.wood * 0.06, b.need * 0.012, 1), s.s.wood))); this.put = 0; s.s.wood -= n;
          const built = s.putWood(w.index, b.i, b.need, n);
          this.sound.sfx('bubble', { vol: 0.35, gap: 0.09 });
          this.fx.spray(1, { p: p.pos.clone().setY(3), v: 6, dir: { x: 0, y: 0.8, z: 1 }, spread: 0.4, life: 0.7, size: 0.9, k: KIND.chip, color: ['#d9a066', ...b.chips], add: false, spin: 9, g: 8, grow: 0.8 });
          w.refreshBridges();
          if (built && s.bridge(w.index, b.i) >= 3) { this.sound.sfx('success'); this.ui.toast(`${b.name} is open!`, '#6dff68', 3); this.bots.react(p.pos, 40, 'wow'); }
        }
      }
    }
    if (now !== this.pad) {
      this.pad = now;
      if (now !== this.padOff) this.padOff = null;
      if (now && !this.padOff) {
        if (now.type === 'egg') this.ui.show('egg', now.id); else if (now.type === 'axes') this.ui.show('axes'); else if (now.type === 'pet') this.ui.show('pet', now); else if (now.type === 'boost') this.ui.show('boost'); else if (now.type === 'trophy') { if (s.bossDone(w.index)) this.ui.show('trophy'); } else if (now.type === 'portal' && s.bossDone(w.index)) this.travel(w.index + 1).then(() => this.break());
      } else if (!now && this.ui.open && ['egg', 'axes', 'pet', 'boost', 'trophy'].includes(this.ui.open) && this.keys.size) this.ui.close();
    }
  }

  guide(dt) {
    const g = this.state, s = g.s, ui = this.ui, p = this.player;
    if (this.lesson && !this.lesson.over) { ui.setGuide(''); ui.setHint(''); return; }
    const next = AXES.filter((a) => !s.axes.includes(a.id)).sort((a, b) => a.price - b.price)[0], b0 = this.world.bridges[0], pad = (type, i) => this.world.pads.find((q) => q.type === type && q.i === i);
    const built = Object.values(s.parts).reduce((a, b) => a + b, 0), here = Math.min(2, this.world.locOf(p.pos.z));
    // Text, progress, done, and the place the arrows on the floor lead to as soon as the player has enough.
    const steps = [
      () => ['Chop a tree', s.trees, 1, s.trees > 0], () => ['Get trophies', s.cups, 30, s.cups >= 30 || s.pets.length > 0], () => ['Hatch an egg', s.pets.length, 1, s.pets.length > 0, pad('egg', here)],
      () => ['Buy a better axe', s.cups, next?.price || 1, s.axes.length > 1, next && s.cups >= next.price && pad('axes', here)],
      () => ['Build a bridge part', s.wood, b0?.need || 1, built > 0, this.world.index === 0 && b0 && s.wood >= b0.need * 0.6 && pad('bridge', 0)],
      () => ['Open the first bridge', g.bridge(0, 0), 3, g.bridge(0, 0) >= 3 || s.bosses.length > 0 || s.rebirths > 0, this.world.index === 0 && b0 && s.wood >= b0.need * 0.6 && pad('bridge', 0)],
      () => ['Beat the boss', s.bosses.length, 1, s.bosses.length > 0 || s.rebirths > 0],
      () => ['Do your first rebirth', s.rebirths, 1, s.rebirths > 0],
    ];
    let at = null;
    if (s.guide < steps.length) {
      const [text, a, b, done, place] = steps[s.guide]();
      ui.setGuide(text, `${short(Math.min(Math.max(0, a), b))}/${short(b)}`, b ? Math.min(1, a / b) : 0);
      if (done) { s.guide++; this.sound.sfx('success', { vol: 0.6 }); } else if (place && Math.hypot(place.x - p.pos.x, place.z - p.pos.z) > 5) at = place;
    } else ui.setGuide('');
    if (!this.lesson) this.pointer.update(dt, p.pos, ui.open || this.fighting || p.swing?.big ? null : at, 9);
    if (s.trees < 1 && p.target) ui.setHint('Hold and chop!', '', true); else if (this.clock < 7 && s.trees < 1) ui.setHint(document.body.classList.contains('touch') ? 'Use the stick to run' : 'WASD to run', 'Walk up to a tree'); else ui.setHint('');
  }

  /** Takes a photo of something for the menus, without a background. */
  snap(o, { from = [0, 0, 9], at = [0, 0, 0], fov = 30, size = 256 } = {}) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 100), rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    scene.add(o); cam.position.set(...from); cam.lookAt(...at);
    this.renderer.setRenderTarget(rt); this.renderer.setClearColor(0, 0); this.renderer.clear(); this.renderer.render(scene, cam);
    const px = new Uint8Array(size * size * 4); this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); this.renderer.setRenderTarget(null); this.renderer.setClearColor(0, 1);
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), d = g.createImageData(size, size);
    for (let y = 0; y < size; y++) d.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    g.putImageData(d, 0, 0); rt.dispose(); return c.toDataURL('image/png');
  }

  /** Small pictures for the shop, drawn from the real 3D models. */
  icon(kind, id) {
    const key = kind + id;
    if (this.icons[key]) return this.icons[key];
    if (kind === 'axe') { const o = makeAxe(id), u = o.userData, g = new THREE.Group(); o.position.y = -(u.top + u.bottom) / 2; g.add(o); g.rotation.set(0.1, -0.35, -0.62); return (this.icons[key] = this.snap(g, { from: [0.15, 0, 9], at: [0.15, 0, 0] })); }
    const char = new Character(skinById[id], 'Axe_1', { seed: 1 }); char.axe.visible = false; for (let i = 0; i < 40; i++) char.update(0.05, { speed: 0 }); char.root.rotation.y = 0.45;
    this.icons[key] = this.snap(char.root, { from: [0, 2.9, 11.4], at: [0, 2.65, 0] }); char.dispose(); return this.icons[key];
  }

  // ---------------------------------------------------------------- the loop
  frame(real) {
    this.pace.tick(real); real = Math.min(real, 0.05);
    const { fx, state, player, world, ui } = this;
    const stop = fx.hitStop > 0 ? 0.06 : 1, dt = real * stop, wdt = fx.freeze > 0 ? 0 : dt;
    this.clock += real;
    state.tick(real);
    state.s.freeSpin += real; if (state.s.freeSpin >= 300) { state.s.freeSpin = 0; state.s.spins++; state.change(); }
    fx.soft = !state.s.opt.flash;
    const input = this.read(real);
    player.update(dt, input);
    if (this.haul && state.ultraT <= 0) { if (this.haul.trees) this.ui.toast(`Ultra: ${this.haul.trees} trees, +${short(this.haul.cups)} trophies!`, '#ffe43a', 3.5); this.haul = null; }
    this.bots.update(wdt, this.camera);
    world.update(wdt, real, this.camera.position);
    this.lesson?.update(dt, real);
    if (!ui.open) { this.pads(real); } else if (this.keys.size && this.pad) this.pads(real);
    this.bossFight(wdt);
    fx.update(dt, real); this.effects(dt);
    player.camera(real, this.camera); world.sky.position.copy(this.camera.position); world.dusk(fx.gloom); world.clearView(this.camera.position, player.pos, real);
    this.camera.updateMatrixWorld(); world.cull(this.camera); sdk.play(!ui.open);
    const loc = world.locOf(player.pos.z);
    if (loc !== this.loc) { this.loc = loc; state.reach(world.index, loc); }
    world.showInfo(player.swing?.big || player.target?.state !== 'up' || player.target.boss ? null : player.target);
    const song = this.fighting ? 'battlesound' : this.weather.party ? 'discomusic' : 'background_1';
    if (song !== this.music) { this.music = song; this.sound.playSong(song); }
    ui.floats(real, this.camera, this.w, this.h); ui.tick(); this.guide(real);
    if (state.dirty) { state.dirty = false; if (player.char.axeId !== state.axe.id || player.shownTitle !== state.title) player.refresh(); const m = state.s.mad.map((q) => q.type).join(); if (m !== this.madKey) { this.madKey = m; this.applyMadness(); } ui.refresh(); }
    const grey = fx.grey > 0 && q.level > 0 ? 'grayscale(.9) contrast(1.15)' : ''; if (grey !== this.grey) { this.grey = grey; canvas.style.filter = grey; }
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    let last = performance.now();
    const loop = (t) => { requestAnimationFrame(loop); const d = (t - last) / 1000; last = t; if (d > 0 && !this.paused) this.frame(d); };
    requestAnimationFrame(loop);
  }
}

const bar = document.querySelector('#loading .bar i'), fill = (k) => { bar.style.width = `${4 + k * 96}%`; };
try {
  pickQuality();
  await Promise.all([document.fonts.load('40px GameFont'), document.fonts.load('700 20px Rubik'), sdk.wait(), loadAssets(fill), loadLabelIcons(['wood', 'golden_trophy', 'bossfaces_0', 'bossfaces_2', 'portallocktexture'])]);
  const state = new State();
  if (state.needsAll) await loadRest(fill);
  const game = new Game(state);
  if (import.meta.env.DEV) { window.game = game; window.gfx = q; window.sdk = sdk; window.tools = { THREE, remember, note, rest, items, ...(await import('./axes.js')), ...(await import('./world.js')), ...(await import('./balance.js')) }; window.sheets = await import('./posesheet.js'); }
  // Prepares the effects now, so the first big hit does not stutter.
  game.renderer.compileAsync(game.scene, game.camera).catch(() => {});
  sdk.loaded();
  game.frame(0.016);
  game.start();
  document.getElementById('loading').classList.add('gone');
  setTimeout(() => document.getElementById('loading').remove(), 900);
  if (!rest.done) setTimeout(() => loadRest(null, true), 400);
} catch (e) {
  console.error(e);
  document.querySelector('#loading p').textContent = 'The game could not start. Your browser needs WebGL 2 (try a current Chrome, Edge, Firefox or Safari).';
}
