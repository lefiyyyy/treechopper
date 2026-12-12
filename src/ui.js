import * as THREE from 'three';
import { icons, items } from './assets.js';
import { AXES } from './axes.js';
import { SKINS } from './skins.js';
import { eggById, petById } from './world.js';
import { short } from './labels.js';
import { note, q } from './quality.js';

const $ = (id) => document.getElementById(id);
/** Tiny helper that makes page elements: h('div.card', {onclick}, 'text', child). */
function h(sel, props = {}, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const k in props) { if (k === 'style') e.style.cssText = props[k]; else if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
const img = (n, cls = '') => h(`img${cls ? '.' + cls : ''}`, { src: icons[n] || n, alt: '', draggable: false });
const ink = (t, tag = 'span') => h(`${tag}.ink`, {}, t);
const clock = (s) => { s = Math.max(0, Math.ceil(s)); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Legendary', 'Divine'];
const CHANCE = [50, 25, 15, 9, 1];
const rgb = (c) => `rgb(${c.slice(0, 3).map((v) => Math.round(v * 255)).join(' ')})`;
const rarityColor = (r) => rgb(items.rarity[RARITY[r]] || Object.values(items.rarity)[r] || [1, 1, 1]);
export const GIFT_MINUTES = [1, 3, 7, 12, 18, 24, 30];
const PRIZE = (kind) => [['cups', 0], ['wood', 0], ['cups', 1], ['wood', 1], ['cups', 2], ['spin', 2], kind === 'DailyRewards' ? ['cups', 3] : ['spin', 5]];

export class UI {
  constructor(game) {
    this.game = game; this.state = game.state; this.open = null;
    this.hud(); this.popup = $('popup');
    this.popup.addEventListener('pointerdown', (e) => { if (e.target === this.popup) this.close(); });
    this.floatPool = []; this.live = [];
  }

  // ---------------------------------------------------------------- always visible
  hud() {
    const el = $('hud'), g = this.game;
    const val = (icon) => { const s = h('span', {}, '0'); return [h('div', {}, img(icon), s), s]; };
    const [a, wood] = val('wood'), [b, cups] = val('golden_trophy'), [c, reb] = val('rebirth');
    const side = (icon, text, fn, id) => { const e = h('button', { onclick: () => { g.sound.sfx('pop'); this.side.classList.remove('all'); fn(); }, title: text }, img(icon), ink(text)); if (id) this[id] = e; return e; };
    this.el = { wood, cups, reb, dmg: ink(''), loot: ink('') };
    this.gear = h('button.gear', { title: 'Settings', onclick: () => { g.sound.sfx('pop'); this.show('settings'); } }, img('settings_1'));
    this.hint = h('div.hint'); this.guide = h('div.guide'); this.timers = h('div.timers');
    this.ultra = h('i'); this.ultraBox = h('div.ultra', {}, this.ultra);
    this.auto = h('button.auto', { onclick: () => { const o = this.state.s.opt; o.auto = !o.auto; g.sound.sfx('pop'); this.refresh(); } }, ink('Auto chop'));
    this.bossFill = h('i'); this.bossText = ink('');
    this.boss = h('div.boss', { hidden: true }, ink('Boss tree'), h('div.track', {}, this.bossFill, this.bossText));
    this.stick = h('div.stick', {}, h('i'));
    this.jumpB = h('button.tbtn.one', { title: 'Jump' }, img('jumpbutton')); this.chopB = h('button.tbtn.two', { title: 'Chop' }, img('axe'));
    el.append(h('div.money', {}, a, b, c), h('div.stats', {}, this.el.dmg, this.el.loot), this.gear,
      (this.side = h('div.side', {},
        side('axe', 'Axes', () => this.show('axes')), side('paw', 'Pets', () => this.show('pets')),
        side('t_shirt', 'Looks', () => this.show('looks')), side('green_planet', 'Worlds', () => this.show('worlds')),
        side('rebirth', 'Rebirth', () => this.show('rebirth'), 'rebB'), side('calendar', 'Daily', () => this.show('daily'), 'dailyB'),
        side('red_gift', 'Gifts', () => this.show('gifts'), 'giftB'), side('wheel', 'Wheel', () => this.show('wheel'), 'wheelB'),
        side('madness', 'Madness', () => this.show('madness')),
        (this.moreB = h('button.more', { title: 'More', onclick: () => { g.sound.sfx('pop'); this.side.classList.toggle('all'); } }, h('i'), ink('More'))))),
      this.hint, this.guide, this.timers, this.ultraBox, h('div.ultraName', {}, ink('Ultra')), this.auto, this.boss, (this.tip = h('div.tip')), this.stick, this.jumpB, this.chopB);
  }

  /** The line in the corner always says what the mouse does right now. */
  refreshTip() {
    const free = this.state.s.opt.mouse === 'free';
    if (this.tipKey === free) return;
    this.tipKey = free; this.tip.replaceChildren(ink(free ? 'Hold right click: look around' : 'TAB: free the mouse'), ...(free ? [h('br'), ink('TAB: lock the mouse')] : []));
    document.body.classList.toggle('free', free);
  }

  refresh() {
    this.refreshTip();
    const s = this.state, k = s.s;
    for (const n of ['wood', 'cups']) { const t = short(k[n]); this.el[n].textContent = t; this.el[n].className = t.length > 5 ? 'longer' : t.length > 3 ? 'long' : ''; } this.el.reb.textContent = k.rebirths;
    this.el.dmg.textContent = `DMG (${short(s.damage)})`; this.el.loot.textContent = `LOOT (${s.loot})`;
    this.auto.classList.toggle('on', k.opt.auto); this.auto.firstChild.textContent = k.opt.auto ? 'Auto chop on' : 'Auto chop off';
    this.rebB.classList.toggle('dot', s.canRebirth); this.dailyB.classList.toggle('dot', this.dailyReady()); this.wheelB.classList.toggle('dot', k.spins > 0);
    this.giftB.classList.toggle('dot', GIFT_MINUTES.some((m, i) => s.session >= m * 60 && !s.claimed.includes(i)));
    this.moreB.classList.toggle('dot', s.canRebirth || this.dailyReady() || k.spins > 0 || this.giftB.classList.contains('dot'));
    if (this.open && this.live_) this.show(this.open, this.arg, true);
  }

  tick() {
    const s = this.state;
    const f = s.ultraT > 0 ? s.ultraT / 12 : s.ultra / 90;
    this.ultra.style.height = `${Math.round(f * 100)}%`; this.ultraBox.classList.toggle('on', s.ultraT > 0);
    const list = [];
    if (s.trial) list.push(['axe', `Trying ${s.axe.name}`, s.trial.left]);
    for (const [n, i, t] of [['power', 'axe', 'Double damage'], ['speed', 'sparkle', 'Sugar rush'], ['bounce', 'jumpbutton', 'Moon jumps']]) if (s.buff(n)) list.push([i, t, s.buffs[n]]);
    for (const [n, i, t] of [['wood', 'wood', 'x2 wood'], ['cups', 'golden_trophy', 'x2 trophies'], ['chop', 'axe', 'Fast chopping']]) if (s.boost(n)) list.push([i, t, s.boosters[n]]);
    for (const m of s.s.mad) list.push(['madness', m.title, m.left]);
    const key = list.map((l) => l[1] + Math.ceil(l[2])).join();
    if (key !== this.timerKey) { this.timerKey = key; this.timers.replaceChildren(...list.map(([i, t, l]) => h('div', {}, img(i), ink(`${t} ${clock(l)}`)))); }
    if (this.open && ['gifts', 'wheel', 'boost', 'madness'].includes(this.open) && performance.now() - (this.tickT || 0) > 1000) { this.tickT = performance.now(); this.onTick?.(); }
  }

  setHint(text, small, big) { const k = text + small; if (k === this.hintKey) return; this.hintKey = k; this.hint.className = `hint${big ? ' big' : ''}`; this.hint.style.opacity = text ? 1 : 0; if (text) this.hint.replaceChildren(ink(text), small ? h('small', {}, ink(small)) : ''); }
  setGuide(text, prog, part = 0) {
    const k = text + prog; if (k === this.guideKey) return; const fresh = this.guideText && text !== this.guideText; this.guideKey = k; this.guideText = text;
    this.guide.style.display = text ? '' : 'none'; if (!text) return;
    this.guide.replaceChildren(h('i', { style: `transform:scaleX(${part})` }), h('b.ink', {}, 'Goal'), ink(text), ink(prog));
    if (fresh) { this.guide.classList.remove('new'); void this.guide.offsetWidth; this.guide.classList.add('new'); }
  }

  /** One big word that slams onto the screen. */
  stamp(text, color = '#ffe43a') { const e = h('div.stamp.ink', { style: `color:${color}` }, ...[...text].map((c, i) => h('span', { style: `--i:${i}` }, c === ' ' ? '\u00a0' : c))); document.body.append(e); setTimeout(() => e.remove(), 1300); }
  setBoss(b) { this.boss.hidden = !b; if (b) { this.bossFill.style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`; this.bossText.textContent = `${short(Math.ceil(b.hp))}/${short(b.max)}`; } }

  toast(text, color = '#fff', time = 2) { const t = $('toast'); t.replaceChildren(h('span.ink', { style: `color:${color}` }, text)); t.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), time * 1000); }

  /** Numbers that jump out of the trees. */
  float(text, icon, at, { big = false, color = '#fff' } = {}) {
    if (this.live.length > (q.level ? 26 : 18)) return;
    const e = this.floatPool.pop() || h('div.float.ink');
    e.className = `float ink${big ? ' big' : ''}`; e.style.color = color; e.replaceChildren(text, icon ? img(icon) : '');
    $('floats').append(e);
    this.live.push({ e, p: at.clone(), t: 0, vx: (Math.random() - 0.5) * 3.4, vy: 5 + Math.random() * 2 });
  }

  floats(dt, cam, w, hh) {
    const v = new THREE.Vector3();
    this.live = this.live.filter((f) => {
      f.t += dt; f.p.y += f.vy * dt; f.p.x += f.vx * dt; f.vy -= 7 * dt;
      const k = f.t / 0.95;
      v.copy(f.p).project(cam);
      if (k >= 1 || v.z > 1) { f.e.remove(); this.floatPool.push(f.e); return false; }
      const s = k < 0.15 ? 0.5 + k * 4.3 : 1.15 - (k - 0.15) * 0.25;
      f.e.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * hh}px) translate(-50%,-50%) scale(${s})`; f.e.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
      return true;
    });
  }

  // ---------------------------------------------------------------- popups
  close() { if (!this.open) return; this.open = null; this.arg = null; this.onTick = null; this.popup.className = ''; this.popup.replaceChildren(); this.game.sound.sfx('pop', { vol: 0.6 }); this.game.onClose(); }

  show(name, arg, again) {
    const scroll = again ? this.popup.querySelector('.body')?.scrollTop : 0;
    this.open = name; this.arg = arg; this.onTick = null; this.live_ = ['axes', 'looks', 'pets', 'egg', 'pet', 'boost', 'rebirth', 'worlds'].includes(name);
    this.game.onOpen();
    const { title, rib, w, body } = this[`view_${name}`](arg);
    const win = h('div.win', { style: `--w:${w || 860}px;--rib:${rib || '#ffd21f'}`, role: 'dialog', 'aria-label': title }, h('button.x', { title: 'Close', onclick: () => this.close() }, img('mainui_1')), h('h2.ink', {}, title), ...[body].flat());
    if (again) win.style.animation = 'none';
    this.popup.className = 'on'; this.popup.replaceChildren(win);
    if (scroll) win.querySelector('.body').scrollTop = scroll;
  }

  btn(text, fn, cls = '', icon, off) { return h(`button.btn${cls ? '.' + cls : ''}`, { onclick: () => { if (!off) fn(); }, disabled: !!off }, ink(text), icon ? img(icon) : null); }
  price(n, fn, label) { const poor = this.state.s.cups < n; return this.btn(`${label ? label + ' ' : ''}${n ? short(n) : 'Free'}`, () => { if (poor) { this.toast('Not enough trophies to buy', '#ff6a5a'); this.game.sound.sfx('pop', { rate: 0.6 }); } else fn(); }, poor ? 'red' : '', 'golden_trophy'); }

  view_axes() {
    const s = this.state, k = s.s, g = this.game;
    const sel = (this.axeSel ||= k.axe);
    const a = AXES.find((x) => x.id === sel), own = k.axes.includes(a.id);
    const icon = (x) => (x.wild ? g.icon('axe', x.id) : icons[x.icon]);
    const card = (x) => h(`button.card${x.id === sel ? '.sel' : ''}${x.wild ? '.wild' : ''}`, { style: x.wild ? `--c1:${x.colors[0]};--c2:${x.colors[1]}` : '', title: x.name, onclick: () => { this.axeSel = x.id; g.sound.sfx('pop'); this.show('axes', null, true); } },
      img(icon(x), 'pic'), k.axe === x.id ? img('checkmark', 'ok') : null, x.wild ? h('span.new.ink', {}, 'New') : null, h('span.tag.ink', {}, k.axes.includes(x.id) ? 'Owned' : short(x.price), k.axes.includes(x.id) ? null : img('golden_trophy')));
    const buy = () => { if (!s.pay(a.price)) return; k.axes.push(a.id); k.axe = a.id; s.trial = null; s.change(); g.sound.sfx('itempurchesed'); g.equipAxe(); this.toast(`${a.name}!`, '#6dff68'); };
    return { title: 'Axe shop', w: 980, body: h('div.body', {}, h('div.grid', {}, AXES.map(card)),
      h('div.show', { style: a.wild ? `background:radial-gradient(circle at 50% 30%, ${a.colors[0]}, ${a.colors[1]})` : '' }, h('h3.ink', {}, a.name), h('div.stage', {}, img('rotateeffect', 'rays'), img(icon(a), 'pic')), ink(`Damage ${short(a.dmg)}`),
        a.wild ? h('p', {}, a.blurb) : null,
        own ? this.btn(k.axe === a.id ? 'In your hands' : 'Use', () => { k.axe = a.id; s.trial = null; s.change(); g.sound.sfx('success'); g.equipAxe(); }, 'blue', null, k.axe === a.id && !s.trial) : this.price(a.price, buy, 'Buy'),
        !own ? this.btn(s.trial?.id === a.id ? `Trying: ${clock(s.trial.left)}` : 'Try 30 seconds', () => { s.trial = { id: a.id, left: 30 }; s.change(); g.equipAxe(); g.sound.sfx('success'); this.close(); this.toast(a.wild ? `${a.name}: 4 hits, then the finisher` : a.name, a.colors?.[0] || '#fff', 3); }, 'violet') : null, !own ? h('p', {}, 'Trying shows the moves. The damage stays yours.') : null)) };
  }

  view_looks(tab = this.lookTab || 'skins') {
    this.lookTab = tab;
    const s = this.state, k = s.s, g = this.game;
    const tabs = h('div.tabs', {}, ['skins', 'trails'].map((t) => h(`button${t === tab ? '.on' : ''}`, { onclick: () => this.show('looks', t, true) }, ink(t === 'skins' ? 'Skins' : 'Trails'))));
    const list = tab === 'skins' ? SKINS : [...items.trails].map((t) => ({ ...t, name: `+${t.effect}% speed` })).sort((a, b) => a.effect - b.effect || a.price - b.price);
    const own = tab === 'skins' ? k.skins : k.trails, key = tab === 'skins' ? 'skin' : 'trail';
    const selKey = `${key}Sel`; const sel = (this[selKey] ||= k[key] || list[0].id);
    const x = list.find((q) => q.id === sel) || list[0];
    const icon = (q) => (tab === 'trails' ? icons[q.icon] : q.hero ? g.icon('skin', q.id) : icons[q.icon]);
    const put = () => { k[key] = k[key] === x.id && tab === 'trails' ? null : x.id; s.change(); g.sound.sfx('success'); if (tab === 'skins') g.player.setSkin(); else g.player.refresh(); };
    return { title: 'Looks', rib: '#ff7ac0', w: 940, body: [tabs, h('div.body', {}, h('div.grid', {}, list.map((q) => h(`button.card${q.id === sel ? '.sel' : ''}${q.hero ? '.wild' : ''}`, { style: q.hero ? '--c1:#e9f2ff;--c2:#8fb8ff' : '', title: q.name, onclick: () => { this[selKey] = q.id; g.sound.sfx('pop'); this.show('looks', tab, true); } }, img(icon(q), 'pic'), k[key] === q.id ? img('checkmark', 'ok') : null, q.hero ? h('span.new.ink', {}, 'New') : null, h('span.tag.ink', {}, own.includes(q.id) ? 'Owned' : short(q.price), own.includes(q.id) ? null : img('golden_trophy'))))),
      h('div.show', {}, h('h3.ink', {}, x.name), h('div.stage', {}, img('rotateeffect', 'rays'), img(icon(x), 'pic')), tab === 'trails' ? h('p', {}, 'A trail makes you run faster.') : null,
        own.includes(x.id) ? this.btn(k[key] === x.id ? (tab === 'trails' ? 'Take off' : 'Wearing it') : 'Put on', put, 'blue', null, k[key] === x.id && tab === 'skins') : this.price(x.price, () => { if (s.pay(x.price)) { own.push(x.id); g.sound.sfx('itempurchesed'); put(); } }, 'Buy')))] };
  }

  view_pets() {
    const s = this.state, k = s.s, g = this.game;
    const list = [...k.pets].sort((a, b) => k.on.includes(b.u) - k.on.includes(a.u) || s.petMult(b) - s.petMult(a));
    const sel = list.find((p) => p.u === this.petSel) || list[0];
    const d = sel && petById[sel.id], on = sel && k.on.includes(sel.u);
    return { title: 'Pets', rib: '#ff9a3d', w: 940, body: h('div.body', {},
      h('div.col', {}, h('div.row', {}, ink(`Following you: ${k.on.length}/${s.slots}`), this.btn('Equip the best', () => { s.equipBest(); g.player.refresh(); g.sound.sfx('success'); }, 'blue')),
        list.length ? h('div.grid', {}, list.map((p) => h(`button.card${p === sel ? '.sel' : ''}${p.lv ? `.lv${p.lv}` : ''}`, { title: petById[p.id].name, onclick: () => { this.petSel = p.u; g.sound.sfx('pop'); this.show('pets', null, true); } }, img(petById[p.id].icon, 'pic'), k.on.includes(p.u) ? img('checkmark', 'ok') : null, h('span.tag.ink', {}, `x${Math.round(s.petMult(p) * 10) / 10}`)))) : h('p.note', {}, 'No pets yet. Hatch one at the egg next to the road.')),
      sel ? h('div.show', {}, h('h3.ink', { style: `color:${rarityColor(d.rar)}` }, d.name.trim()), h('div.stage', {}, img('rotateeffect', 'rays'), img(d.icon, 'pic')), ink(`${['', 'Golden ', 'Rainbow '][sel.lv || 0]}${RARITY[d.rar]} x${Math.round(s.petMult(sel) * 10) / 10}`),
        this.btn(on ? 'Take off' : 'Equip', () => { if (on) k.on = k.on.filter((u) => u !== sel.u); else if (k.on.length < s.slots) k.on.push(sel.u); else { this.toast('All places are taken', '#ff6a5a'); return; } s.change(); g.player.refresh(); g.sound.sfx('success'); }, on ? 'red' : ''),
        this.btn('Merge 3 into 1', () => { const n = s.merge(sel); if (n) { this.petSel = n.u; g.player.refresh(); g.sound.sfx('yay'); this.toast(`${n.lv === 2 ? 'Rainbow' : 'Golden'} ${d.name.trim()}!`, '#ffe43a'); } }, 'gold', null, !s.canMerge(sel)),
        this.btn('Delete', () => { k.pets = k.pets.filter((p) => p !== sel); k.on = k.on.filter((u) => u !== sel.u); s.change(); g.player.refresh(); g.sound.sfx('pop'); }, 'red', 'trash_can')) : null) };
  }

  view_egg(id) {
    const s = this.state, e = eggById[id];
    const hatch = (n) => { if (s.s.pets.length + n > 60) { this.toast('Your pet bag is full', '#ff6a5a'); return; } if (s.pay(e.price * n)) this.hatch(e, n); };
    return { title: e.name, rib: rgb(e.col), w: 800, body: h('div.body', {}, h('div.col', {}, h('div.pets', {}, e.pets.map((p, i) => h('div.card', {}, img(petById[p].icon, 'pic'), h('span.tag.ink', {}, `${CHANCE[i]}%`)))),
      h('div.row', { style: 'background:none;border:0;justify-content:center' }, this.price(e.price, () => hatch(1), 'Hatch for'), this.price(e.price * 3, () => hatch(3), 'Hatch 3 for')), h('p.note', {}, 'Pets multiply your damage, wood and trophies.'))) };
  }

  /** The egg shakes, breaks and shows the new pet. */
  hatch(e, n) {
    const g = this.game, s = this.state;
    const one = (left) => {
      let r = Math.random() * 100, i = 0;
      while (i < 4 && r >= CHANCE[i]) r -= CHANCE[i++];
      const id = e.pets[i], d = petById[id];
      const tint = `filter: sepia(1) saturate(4) hue-rotate(${Math.round(new THREE.Color(...e.col.slice(0, 3)).getHSL({}).h * 360 - 40)}deg)`;
      const box = h('div.hatch', {}, h('img.egg', { src: icons.eggs_2, alt: '', style: tint }));
      document.body.append(box); g.sound.sfx('eggshake');
      let stage = 0; const open = () => {
        if (stage++) { if (stage > 1 && box.dataset.done) { box.remove(); if (left > 1) one(left - 1); else this.refresh(); } return; }
        clearTimeout(timer); g.sound.sfx('crackedegg'); s.addPet(id); g.player.refresh();
        box.replaceChildren(img('rotateeffect', 'rays'), h('img.half.t', { src: icons.eggs_0, alt: '', style: tint }), h('img.half.b', { src: icons.eggs_1, alt: '', style: tint }), h('img.got', { src: icons[d.icon], alt: '' }), h('h3.ink', { style: `color:${rarityColor(d.rar)}` }, RARITY[d.rar]), h('h4.ink', {}, `${d.name.trim()} x${d.mult}`), h('p.ink', {}, document.body.classList.contains('touch') ? 'Tap to continue' : 'Click to continue'));
        setTimeout(() => { box.dataset.done = 1; g.sound.sfx('yay'); }, 350);
      };
      const timer = setTimeout(open, 1300); box.onclick = open;
    };
    one(n);
  }

  view_pet({ id, price }) {
    const d = petById[id], s = this.state, g = this.game;
    return { title: d.name.trim(), rib: rarityColor(d.rar), w: 420, body: h('div.body', {}, h('div.col', {}, h('div.show', { style: 'width:100%' }, h('div.stage', {}, img('rotateeffect', 'rays'), img(d.icon, 'pic')), ink(`${RARITY[d.rar]} x${d.mult}`)), this.price(price, () => { if (s.pay(price)) { s.addPet(id); g.player.refresh(); g.sound.sfx('yay'); this.toast(`${d.name.trim()} joined you!`, '#6dff68'); } }, 'Buy for'))) };
  }

  view_worlds() {
    const s = this.state, g = this.game, colors = ['#29d94f', '#b95cff', '#ff5ab0', '#ffa52a', '#4d8dff'];
    return { title: 'Worlds', rib: '#40e34a', w: 620, body: h('div.body', {}, h('div.col', {}, items.worlds.map((w, i) => { const ok = i < s.s.worlds; return h('button.row', { style: `background:${ok ? colors[i] : '#7f8b96'}`, disabled: !ok, onclick: () => { this.close(); g.travel(i); } }, h('span', {}, ink(w.name)), img(ok ? (i === s.s.world ? 'player' : 'green_planet') : 'lock')); }), h('p.note', {}, 'Beat the boss of a world to open the portal to the next one.'))) };
  }

  view_rebirth() {
    const s = this.state, g = this.game, ok = s.canRebirth, need = items.worlds[Math.min(s.s.rebirths, 4)].name;
    return { title: 'Rebirth', w: 680, body: h('div.body', {}, h('div.col', {}, h('div.row', {}, ink('You lose all wood, trophies, axes, pets and bridges')), h('div.row', { style: 'background:#23a746' }, h('span', {}, ink('+10% axe power, +1 pet place'), h('small', {}, 'Skins and trails stay yours.')), img('rebirth')),
      ok ? null : h('p.note', {}, `To unlock: beat the boss of ${need}.`), this.btn('Rebirth', () => { s.rebirth(); g.afterRebirth(); }, '', 'rebirth', !ok))) };
  }

  dailyReady() { const d = this.state.s.daily; return !d.last || new Date(d.last).toDateString() !== new Date().toDateString(); }
  prize(kind, [type, row], big) { const n = type === 'spin' ? row : this.state.gift(kind, [type, row]); return { type, n, icon: { cups: big ? 'bigpacktrophy' : 'smallpacktrophy', wood: big ? 'bigpackwood' : 'smallpackwood', spin: 'wheel' }[type], text: type === 'spin' ? `${n} spins` : short(n) }; }
  give(p) { const s = this.state; if (p.type === 'cups') s.s.cups += p.n; else if (p.type === 'wood') s.s.wood += p.n; else s.s.spins += p.n; s.change(); s.save(); this.game.sound.sfx('success'); this.toast(`+${p.text}${p.type === 'cups' ? ' trophies' : p.type === 'wood' ? ' wood' : ''}`, '#6dff68'); }

  view_daily() {
    const d = this.state.s.daily, ready = this.dailyReady(), next = d.next % 7;
    return { title: 'Daily rewards', rib: '#ff5a5a', w: 760, body: h('div.body', {}, h('div.col', {}, h('div.days', {}, PRIZE('DailyRewards').map((p, i) => { const q = this.prize('DailyRewards', p, i > 3); const done = i < next; return h(`div.day${done ? '.done' : ''}${i === next && ready ? '.now' : ''}`, {}, ink(`Day ${i + 1}`), img(q.icon), ink(q.text), done ? img('checkmark', 'ok') : null); })),
      this.btn(ready ? 'Collect reward' : 'Come back tomorrow!', () => { const p = this.prize('DailyRewards', PRIZE('DailyRewards')[next]); d.next = next + 1; d.last = Date.now(); this.give(p); this.show('daily', null, true); }, '', null, !ready))) };
  }

  view_gifts() {
    const s = this.state;
    const cells = PRIZE('TimeRewards').map((p, i) => {
      const q = this.prize('TimeRewards', p, i > 3), left = GIFT_MINUTES[i] * 60 - s.session, done = s.claimed.includes(i);
      const text = ink(done ? 'Done' : left > 0 ? clock(left) : 'Open!');
      return { i, text, left: () => GIFT_MINUTES[i] * 60 - s.session, done, el: h(`button.day${done ? '.done' : left <= 0 ? '.now' : ''}`, { disabled: done || left > 0, onclick: () => { s.claimed.push(i); this.give(q); this.show('gifts', null, true); } }, ink(q.text), img(q.icon), text) };
    });
    this.onTick = () => { for (const c of cells) if (!c.done) { const l = c.left(); if (l <= 0) { this.show('gifts', null, true); return; } c.text.textContent = clock(l); } };
    const tick = this.onTick; queueMicrotask(() => { if (this.open === 'gifts') this.onTick = tick; });
    return { title: 'Gifts', rib: '#ff5a9d', w: 760, body: h('div.body', {}, h('div.col', {}, h('div.days', {}, cells.map((c) => c.el)), h('p.note', {}, 'Gifts open while you play. The timer starts again when you leave.'))) };
  }

  view_wheel() {
    const s = this.state, g = this.game;
    const slices = [['cups', 0, '#ff5a5a'], ['wood', 0, '#ffb32a'], ['cups', 1, '#ffe43a'], ['wood', 1, '#6ddf4a'], ['spin', 2, '#37d6d0'], ['cups', 2, '#3f8dff'], ['wood', 2, '#a45cff'], ['power', 0, '#ff7ac0']];
    const weight = [22, 22, 15, 14, 9, 6, 6, 6];
    const prize = (p) => (p[0] === 'power' ? { type: 'power', icon: 'axe', text: 'x2 DMG' } : { ...this.prize('WheelRewards', p), icon: { cups: 'golden_trophy', wood: 'wood', spin: 'wheel' }[p[0]] });
    const c = h('canvas', { width: 800, height: 800 }), x = c.getContext('2d');
    const list = slices.map((p) => ({ ...prize(p), c: p[2] }));
    const draw = () => {
      x.clearRect(0, 0, 800, 800); x.translate(400, 400);
      x.fillStyle = '#0a0a10'; x.beginPath(); x.arc(0, 0, 396, 0, 7); x.fill();
      list.forEach((p, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2 - Math.PI / 8;
        x.fillStyle = p.c; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 378, a, a + Math.PI / 4); x.fill(); x.strokeStyle = '#0a0a10'; x.lineWidth = 7; x.stroke();
        x.save(); x.rotate(a + Math.PI / 8 + Math.PI / 2); const im = this.pics?.[p.icon]; if (im) x.drawImage(im, -55, -340, 110, 110);
        x.font = `${p.text.length > 5 ? 38 : 50}px GameFont`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#0a0a10'; x.strokeText(p.text, 0, -180); x.fillStyle = '#fff'; x.fillText(p.text, 0, -180); x.restore();
      });
      x.fillStyle = '#0a0a10'; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 52, 0, 7); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0);
    };
    this.pics ||= {};
    Promise.all(['golden_trophy', 'wood', 'wheel', 'axe'].map((n) => this.pics[n] || new Promise((ok) => { const i = new Image(); i.onload = () => { this.pics[n] = i; ok(); }; i.src = icons[n]; }))).then(draw);
    const label = () => (s.s.spins > 0 ? `Spin (${s.s.spins})` : `Free spin in ${clock(300 - s.s.freeSpin)}`);
    const b = this.btn(label(), () => {
      if (this.spinning || s.s.spins < 1) return;
      this.spinning = true; s.s.spins--; b.firstChild.textContent = label();
      let r = Math.random() * 100, i = 0; while (i < 7 && r >= weight[i]) r -= weight[i++];
      const turn = (this.wheelTurn = Math.ceil((this.wheelTurn || 0) / 360) * 360 + 360 * 6 - i * 45 + (Math.random() - 0.5) * 34);
      c.style.transform = `rotate(${turn}deg)`; g.sound.sfx('wheel_fortune');
      setTimeout(() => { this.spinning = false; const p = list[i]; if (p.type === 'power') { s.buffs.power = 60; s.change(); g.sound.sfx('yay'); this.toast('Double damage for 60 s!', '#ffe43a'); } else this.give(p); b.firstChild.textContent = label(); }, 4100);
    });
    const tick = () => { if (!this.spinning) b.firstChild.textContent = label(); };
    queueMicrotask(() => { if (this.open === 'wheel') this.onTick = tick; });
    return { title: 'Wheel of fortune', rib: '#37d6d0', w: 600, body: h('div.body', {}, h('div.col', {}, h('div.wheelBox', {}, img('pointer', 'pin'), c), b)) };
  }

  view_madness() {
    const s = this.state, g = this.game, max = 1 + s.s.rebirths, list = [...items.mad].sort((a, b) => a.lvl - b.lvl);
    const cards = list.map((m) => {
      const on = s.s.mad.find((q) => q.type === m.type), open = s.level >= m.lvl && s.s.rebirths >= m.reb;
      return h(`div.m${open ? '' : '.off'}`, {}, img(m.icon), h('h4.ink', {}, m.title), h('p', {}, m.desc), open ? this.btn(on ? 'Stop' : 'Start', () => { if (on) s.s.mad = s.s.mad.filter((q) => q !== on); else { if (s.s.mad.length >= max) { this.toast(`Only ${max} at the same time`, '#ff6a5a'); return; } s.s.mad.push({ type: m.type, title: m.title, left: 300 }); } s.change(); g.applyMadness(); g.sound.sfx('success'); this.show('madness', null, true); }, on ? 'red' : '') : this.btn(m.reb && s.s.rebirths < m.reb ? 'Rebirth once' : `Area ${m.lvl + 1}`, () => {}, '', 'lock', true));
    });
    return { title: 'Madness', rib: '#ff3a1c', w: 900, body: h('div.body', {}, h('div.col', {}, h('p.note', {}, `Each madness lasts 5 minutes. Active: ${s.s.mad.length}/${max}. Rebirth to raise the limit.`), h('div.mad', {}, cards))) };
  }

  view_boost() {
    const s = this.state, g = this.game, cool = (n) => Math.max(0, (s.cool?.[n] || 0) - s.session);
    const row = (n, icon, text) => { const c = cool(n); return h('div.row', {}, img(icon), h('span', {}, ink(text), h('small', {}, '2 minutes')), this.btn(s.boost(n) ? `On ${clock(s.boosters[n])}` : c ? clock(c) : 'Start', () => { (s.cool ||= {})[n] = s.session + 240; s.boosters[n] = 120; s.change(); g.sound.sfx('success'); }, '', null, s.boost(n) || c > 0)); };
    queueMicrotask(() => { if (this.open === 'boost') this.onTick = () => this.show('boost', null, true); });
    return { title: 'Boosters', rib: '#ffd21f', w: 560, body: h('div.body', {}, h('div.col', {}, row('wood', 'wood', 'x2 wood'), row('cups', 'golden_trophy', 'x2 trophies'), row('chop', 'axe', 'Fast chopping'))) };
  }

  view_trophy() {
    const s = this.state, g = this.game;
    return { title: 'You are the champion!', w: 700, body: h('div.body', {}, h('div.col', {}, h('div.show', { style: 'width:100%' }, h('div.stage', {}, img('rotateeffect', 'rays'), img('golden_trophy', 'pic'))), h('p.note', {}, `${short(s.s.trees)} trees chopped. Take the cup and start again, stronger.`), this.btn('Rebirth', () => { s.s.champion = s.s.rebirths + 1; s.rebirth(); g.afterRebirth(); }, '', 'rebirth'))) };
  }

  view_settings() {
    const s = this.state, o = s.s.opt, g = this.game, touch = document.body.classList.contains('touch');
    const slide = (text, key, max, color) => { const i = h('input', { type: 'range', min: 0, max: 100, value: (o[key] / max) * 100, 'aria-label': text }); const up = () => { i.style.setProperty('--v', `${i.value}%`); }; i.style.setProperty('--c', color); up(); i.oninput = () => { o[key] = (i.value / 100) * max; if (key === 'look') o[key] = Math.max(0.15, o[key]); up(); g.sound.volume(); s.save(); }; return h('div.row', {}, ink(text), i); };
    const flag = (text, key) => h('div.row', {}, ink(text), this.btn(o[key] ? 'On' : 'Off', () => { o[key] = !o[key]; s.change(); s.save(); g.player.refresh(); this.show('settings', null, true); }, o[key] ? '' : 'red'));
    let sure = false;
    const reset = this.btn('Start over', () => { if (!sure) { sure = true; reset.firstChild.textContent = 'Really delete everything?'; return; } s.wipe(); location.reload(); }, 'red');
    return { title: 'Settings', rib: '#4fb7ff', w: 560, body: h('div.body', {}, h('div.col', {}, slide('Sounds', 'sound', 1, '#ffd21f'), slide('Music', 'music', 1, '#ffd21f'), slide('Camera speed', 'look', 2.2, '#3ee0a0'), touch ? null : h('div.row', {}, ink('Mouse (TAB)'), this.btn(o.mouse === 'free' ? 'Free' : 'Locked', () => { g.setMouse(o.mouse === 'free' ? 'lock' : 'free'); this.show('settings', null, true); }, 'blue')), flag('Names', 'names'), flag('Bot players', 'bots'), flag('Flashes and shaking', 'flash'),
      h('div.row', {}, ink('Graphics'), this.btn(q.auto === false ? q.names[q.level] : 'Auto', () => { const w = [undefined, 0, 1, 2], i = w.indexOf(note.want === 'auto' ? undefined : note.want); g.setGfx(w[(i + 1) % 4]); this.show('settings', null, true); }, 'blue')),
      h('div.row', {}, ink('Tutorial'), this.btn('Play again', () => { this.close(); g.teach(); }, 'blue')),
      h('p.note', {}, touch ? 'Left thumb: run. Right thumb: look around. Tap the jump button twice for a spin, hold the axe button to chop.' : 'WASD to move, Space to jump (twice for a spin), hold the left mouse button to chop, wheel to zoom. TAB frees or locks the mouse. While it is free, hold the right mouse button (or Q and E) to look around.'), reset)) };
  }
}
