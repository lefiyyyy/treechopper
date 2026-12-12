import { V, clamp, inout, lerp, out, title, word } from './director.js';

const P = Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** A camera that circles around a point. a: angle, r: distance, y: height, up: height it looks at, side: shifts the picture. */
const orbit = (c, { a0, a1 = a0, r0, r1 = r0, y0, y1 = y0, up = 4, up1 = up, fov = 50, tall, roll = 0, roll1 = roll, dur = 1, ease = inout, side = 0 }) => (t) => {
  const k = ease(clamp(t / dur)), a = lerp(a0, a1, k), r = lerp(r0, r1, k), p = typeof c === 'function' ? c() : c, sx = Math.cos(a) * side, sz = -Math.sin(a) * side;
  return { from: V(p.x + Math.sin(a) * r + sx, (p.y || 0) + lerp(y0, y1, k), p.z + Math.cos(a) * r + sz), to: V(p.x + sx, (p.y || 0) + lerp(up, up1, k), p.z + sz), fov, tall, roll: lerp(roll, roll1, k) };
};
/** A clear round place with a ring of trees around it, so that the big moves have something to break. gap: directions that stay open. */
const arena = (s, x, z, { r = 10, n = 14, special, gap = [], wide = 34 } = {}) => {
  s.clear(x, z, wide); const list = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P + ring * 0.2, q = r + ring * 6 + (i % 3) * 1.6; if (gap.some(([g, w]) => Math.abs(wrap(a - g)) < w)) continue; list.push(s.tree(x + Math.sin(a) * q, z + Math.cos(a) * q, { special: special && i % 4 === 1 ? special : undefined, rare: i % 3 === 0 })); }
  return list;
};

/** One of the big endings of the wild axes. from: how many seconds of it are skipped, side: where the hero stands, seen from the tree. */
const finisher = (name, axe, skin, w, opt) => ({ name, dur: opt.dur, tint: opt.tint, flash: opt.flash, async setup(s, tall) {
  await s.world(w); s.axe(axe, skin); const x = opt.x ?? 0, z = opt.z ?? 0, c = { ...opt.cam, ...(tall ? opt.tall : {}) }; arena(s, x, z, { gap: [[c.a0, 0.9], [c.a1 ?? c.a0, 0.9]], r: opt.r, special: opt.trees }); const t = s.tree(x, z, { hp: 4, special: opt.special });
  const turn = Math.sign((c.a0 - (c.a1 ?? c.a0)) || 1), a = opt.side ?? (c.a1 ?? c.a0) - turn * 1.25; s.put(x + Math.sin(a) * 3.2, z + Math.cos(a) * 3.2, a + P);
  return { pre: opt.from, before: (q) => { if (q === 0) s.finish(t); }, speed: opt.speed, cam: orbit({ x, z }, { dur: opt.dur, ...c }), tick: opt.tick };
} });

const smash = (special, colors, skin, a, w = 0, flip = 1) => ({ name: `smash-${special}`, dur: 0.42, tint: colors[0], flash: 0.7, async setup(s) {
  await s.world(w); s.axe('X_Dragon', skin); s.clear(0, 0, 34); arena(s, 0, 0, { gap: [[a, 1.1]], r: 12 }); const t = s.tree(0, 0, { special }); t.hp = 1; const b = a + 1.3 * flip; s.put(Math.sin(b) * 3, Math.cos(b) * 3, b + P);
  return { pre: 0.3, before: (q) => { if (q === 0) s.chop(); }, tick: () => { s.chop(false); if (t.state === 'up') s.game.damage(t, 5e6, { big: true }); }, cam: orbit({ x: 0, z: 0 }, { a0: a, a1: a + 0.25 * flip, r0: 11, r1: 9.4, y0: 1.2, up: 4.6, fov: 58, roll: -0.09 * flip, roll1: 0.05 * flip, dur: 0.42, tall: 74 }) };
} });

/** The picture everybody sees first: the hero, the axe, the blow. It stands still for a moment and then explodes. */
const STILL = 0.42, STRIKE = 0.235;
export const cover = { name: 'cover', dur: 1.2, flash: 0, punch: 0, async setup(s, tall) {
  const z = -20; await s.world(0); s.axe('X_Dragon', 'Hero'); s.clear(0, z, 40); const ring = [];
  for (const [x, d, rare] of [[-6.5, 5, 1], [-10.5, 9, 0], [-3.4, 12, 0], [3.2, 12.5, 1], [6.6, 5.5, 0], [11, 9, 1], [-15, 6, 0], [15.5, 6.5, 0], [-8, 17, 1], [7.5, 17, 0], [0.4, 19, 0], [-17, 14, 1], [18, 14, 1]]) ring.push(s.tree(x, z + d, { rare: !!rare }));
  s.put(0, z, P); const a = P + 0.35; let gone = false;
  return {
    pre: STRIKE, before: (q) => { if (q === 0) { s.player.char.anim.play('slashL', 1); ring.forEach((t, i) => { if (i < 6) { s.world_.hurt(t, 1e18, { x: 0, z: z + 2 }); t.t = [0.46, 0.3, 0.36, 0.34, 0.44, 0.32][i]; } }); } },
    tick: (q) => {
      if (q === 0) { const c = V(0.6, 3.6, z + 5); s.fx.burst(c, { r: 10, a: '#fffbe0', b: '#ff7a12', dur: 0.5 }); s.fx.wave(V(0, 0.15, z), { r: 12, a: '#ffffff', b: '#ff9a2a' }); for (const x of [-3, 0, 3]) s.fx.element('fire', V(x, 2 + Math.abs(x) * 0.3, z + 3), V(x / 4, 0.5, -0.4), ['#ffd24a', '#ff4a12', '#fff1c0']); for (const x of [-6, 6]) s.fx.chips(V(x, 4, z + 4), V(x / 7, 0.5, -0.8), {}); for (let i = 0; i < 6; i++) s.game.frame(1 / 120); }
      if (q > STILL && !gone) { gone = true; s.fx.rumble(1.3); s.fx.kick = 7; s.fx.flash(0.7, '#fff3c4'); s.fx.wave(V(0, 0.2, z), { r: 22, a: '#ffffff', b: '#ff7a12' }); s.fx.burst(V(0, 4, z + 4), { r: 15, a: '#fff6c8', b: '#ff5a12', dur: 0.45 }); for (let i = 0; i < 7; i++) s.fx.element('fire', V((i - 3) * 2.2, 2, z + 2), V((i - 3) / 3, 0.7, -0.6), ['#ffd24a', '#ff4a12', '#fff1c0']); }
    },
    speed: (q) => (q < STILL ? 0 : q < STILL + 0.12 ? 0.45 : 1),
    cam: (q) => { const k = out((q - STILL) / 0.78), r = lerp(tall ? 6.7 : 7.3, 5.2, k), b = a + lerp(0, -0.7, k); return { from: V(Math.sin(b) * r, lerp(1.35, 0.9, k), z + Math.cos(b) * r), to: V(tall ? 0.45 : 0.3, lerp(tall ? 4.0 : 3.55, 3.1, k), z), fov: 62, tall: 74, roll: lerp(-0.05, 0.09, k), shake: q < STILL ? 0 : 0.4 }; },
  };
}, over: (q) => { if (q < STILL + 0.4) title(q, clamp((q - STILL) / 0.4)); } };

const AXES = [['X_Sakura', '#ff6fae', 'slashL', 15, 0.35, 1.3, 'Hero'], ['X_Thunder', '#3fb8ff', 'spin', 27, -0.1, 2.0, 'Hero_Gold'], ['X_Void', '#a04bff', 'slashL', 16, 0.2, 1.0, 'Hero_Galaxy'], ['X_Glitch', '#00fff0', 'spin', 27, 0.35, 1.2, 'Hero_Frost'], ['X_Dragon', '#ff5a12', 'slashL', 14, 0.1, 1.5, 'Hero_Crimson'], ['X_Galaxy', '#8f6bff', 'slashL', 15, 0.35, 1.1, 'Hero']], EACH = 0.25;
const montage = { name: 'axes', dur: EACH * AXES.length, async setup(s) {
  await s.world(0); const z = -20; s.clear(0, z, 34); arena(s, 0, z, { gap: [[P, 1.2]], r: 13 }); for (const a of [...AXES].reverse()) s.axe(a[0], a[6]); s.put(0, z, P); let now = -1;
  return { pre: 0.1, tick: (q) => { const i = Math.min(AXES.length - 1, Math.floor(q / EACH + 1e-6)); if (i === now) return; now = i; const [id, color, clip, at, , , skin] = AXES[i]; s.axe(id, skin); s.put(0, z, P); const A = s.player.char.anim; A.play(clip, 1); for (let n = 0; n < at; n++) s.player.char.update(1 / 60, { speed: 0 }); A.clipRate = 0.14;
      s.fx.burst(V(0, 3.4, z + 2.5), { r: 10, a: '#ffffff', b: color, dur: 0.32 }); s.fx.wave(V(0, 0.2, z), { r: 9, a: '#ffffff', b: color }); s.fx.lines(0.8, color); s.fx.rumble(0.7); },
    cam: (q) => { const i = Math.min(AXES.length - 1, Math.floor(q / EACH + 1e-6)), k = out((q - i * EACH) / EACH), a = P + AXES[i][4], r = lerp(8, 6.6, k); return { from: V(Math.sin(a) * r, AXES[i][5], z + Math.cos(a) * r), to: V(0, 3.1, z), fov: 60 + (1 - k) * 12, tall: 74 + (1 - k) * 12, roll: [0.1, -0.12, 0.07, -0.09, 0.11, 0][i] }; } };
} };

const combo = { name: 'combo', dur: 1.15, async setup(s) {
  await s.world(0); s.axe('X_Dragon', 'Hero'); arena(s, 0, 0, { gap: [[P + 1.2, 1.0], [P + 1.9, 1.0]], r: 12 }); const t = s.tree(0, 0); t.hp = t.max = 1e9; s.put(0.5, -3.9, 0); s.state.s.mad = [];
  return { pre: 0.12, before: (q) => { if (q === 0) s.chop(); }, speed: () => 1.1, cam: orbit({ x: 0, z: -3 }, { a0: P + 1.05, a1: P + 1.85, r0: 7.4, r1: 6, y0: 1, y1: 1.5, up: 3.0, fov: 58, roll: 0.1, roll1: -0.07, dur: 1.15, tall: 76 }) };
} };

const timber = { name: 'timber', dur: 0.85, async setup(s) {
  await s.world(0); s.axe('X_Dragon', 'Hero'); arena(s, 0, 0, { gap: [[P * 0.5, 1.2], [P * 0.2, 0.7]], r: 13 }); const t = s.tree(0, 0, { rare: true }); t.hp = 1; s.put(-0.6, 3.2, P - 0.25); let said = false;
  return { pre: 0.3, before: (q) => { if (q === 0) s.chop(); }, tick: (q) => { if (!said) { said = true; word('TIMBER!', '#ffb32a', { at: 0.15, dur: 0.85 }); s.fx.kick = 6; } if (q > 0.1) s.chop(false); if (t.state === 'up') s.world_.hurt(t, 1e18, { x: -3, z: 0.7 }); }, speed: (q) => (q < 0.1 ? 0.5 : 1.1),
    cam: (q) => { const k = inout(q / 0.85); return { from: V(lerp(9, 10.4, k), lerp(0.9, 1.5, k), lerp(6.4, 7.2, k)), to: V(0, lerp(4.2, 3, k), lerp(0.9, 0.6, k)), fov: 60, tall: 80, roll: lerp(0.09, -0.06, k) }; } };
} };

const bridge = { name: 'bridge', dur: 1.6, async setup(s) {
  const w = 4, i = 1; await s.world(w); s.axe('X_Galaxy', 'Hero_Frost'); const b = s.world_.bridges[i], x = -0.4; s.state.s.parts[`${w}-${i}`] = 1; s.world_.refreshBridges(true); s.put(x, b.z0 + 1, 0); let n = 1, jumps = 0;
  const add = (k) => { n = k; s.state.s.parts[`${w}-${i}`] = k; s.world_.refreshBridges(); };
  return { pre: 0.2, before: (q) => { if (q === 0) s.run(); }, tick: (q) => { if (q > 0.02 && n === 1) add(2); if (q > 0.5 && n === 2) add(3); if (q > 0.3 && !jumps) { jumps = 1; s.player.jump(); } if (q > 0.62 && jumps === 1) { jumps = 2; s.player.jump(); } }, speed: () => 1,
    cam: (q) => { const p = s.player.pos, k = inout(q / 1.6); return { from: V(p.x + lerp(6.5, -5.5, k), p.y * 0.5 + lerp(2.2, 4.2, k), p.z - lerp(8, 6.5, k)), to: V(p.x, p.y * 0.8 + 3.2, p.z + lerp(7, 4, k)), fov: 64, tall: 82, roll: lerp(0.08, -0.08, k) }; }, end: () => { delete s.state.s.parts[`${w}-${i}`]; } };
} };

/** The hero runs through a forest that has no chance. */
const ultra = (name, w, dur, front, big) => ({ name, dur, numbers: big ? 3 : 5, async setup(s) {
  await s.world(w); s.axe('X_Thunder', big ? 'Hero_Gold' : 'Hero'); s.clear(0, 0, 90); for (let i = 0; i < 26; i++) for (const q of [-1, 1]) s.tree(q * ((big ? 8 : 5.6) + ((i * 7) % 5) * 1.1), -42 + i * 3.6 + (q > 0 ? 1.7 : 0), { rare: (i * 3 + q) % 4 === 0, special: i % 6 === 3 && q > 0 ? ['crystal', 'sakura', 'neon', 'candy'][(i / 6) | 0] : undefined });
  if (big) s.state.mad = (n) => n === 0; s.player.size = big ? 2 : 1; s.put(0, big ? -34 : front ? -20 : -50, 0); let said = false;
  return { pre: 0.3, before: (q) => { if (q === 0) { s.state.ultra = 90; s.game.startUltra(true); s.run(); } }, tick: (q) => { s.state.ultraT = 9; if (!said && !front && !big) { said = true; word('ULTRA MODE!', '#ffb32a', { at: 0.16, dur: 1 }); } },
    cam: (q) => { const p = s.player.pos, k = q / dur; return big ? { from: V(p.x + lerp(2.4, -1.6, k), 0.9, p.z + lerp(17, 11, k)), to: V(p.x, 5.8, p.z), fov: 62, tall: 80, roll: lerp(-0.1, 0.04, k), shake: 0.6 } : front ? { from: V(p.x + lerp(2, -1.8, k), 1.3, p.z + lerp(9, 7, k)), to: V(p.x, 3.5, p.z - 2), fov: 62, tall: 80, roll: lerp(0.1, -0.1, k) } : { from: V(p.x + lerp(-1.6, 1.4, k), lerp(7.4, 4.4, k), p.z - lerp(9.5, 7.4, k)), to: V(p.x, 3.4, p.z + 8), fov: 68, tall: 84, roll: lerp(-0.09, 0.07, k) }; } };
} });

/** The last picture looks like the first one, so the film runs in a circle. */
const ending = { name: 'ending', dur: 1.25, tint: '#ffffff', async setup(s, tall) {
  const z = -20; await s.world(0); s.axe('X_Dragon', 'Hero'); s.clear(0, z, 40); const ring = []; for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 3.6, r = 7.5 + (i % 3) * 4; ring.push(s.tree(Math.sin(a) * r, z + Math.cos(a) * r, { rare: i % 3 === 0, special: i % 5 === 2 ? ['sakura', 'crystal', 'candy'][(i / 5) | 0] : undefined })); } s.put(0, z, P); let step = 0;
  return { pre: 0.1, before: (q) => { if (q === 0) s.player.char.anim.play('spin', 1.15); },
    tick: (q) => { if (!step) { step = 1; s.fx.slash(V(0, 2.4, z), { r: 9, a: '#ffffff', b: '#ff7a12', dur: 0.4 }); s.fx.lines(0.9, '#ffd24a'); } if (q > 0.2 && step === 1) { step = 2; ring.forEach((t) => s.world_.hurt(t, 1e18, { x: 0, z: z - 1 })); s.fx.rumble(1.2); s.fx.kick = 6; s.fx.burst(V(0, 4, z + 4), { r: 15, a: '#fff6c8', b: '#ff7a12', dur: 0.45 }); s.fx.wave(V(0, 0.2, z), { r: 24, a: '#ffffff', b: '#ff9a2a' }); s.fx.wave(V(0, 0.3, z), { r: 15, a: '#ffffff', b: '#ffd24a', delay: 0.1 }); for (let i = 0; i < 7; i++) s.fx.element('fire', V((i - 3) * 2.2, 2, z + 2), V((i - 3) / 3, 0.7, -0.5), ['#ffd24a', '#ff4a12', '#fff1c0']); for (const x of [-6, -3, 3, 6]) s.fx.chips(V(x, 4, z + 5), V(x / 7, 0.6, -0.8), {}); } if (q > 0.52 && step === 2) { step = 3; s.player.char.anim.play('slashL', 1); s.fx.lines(0.5, '#ffd24a'); } if (q > 0.52 + 0.25 && step === 3) { step = 4; s.player.char.anim.clipRate = 0.03; } },
    cam: (q) => { const k = out(q / 1.1), a = P + lerp(-0.6, 0.35, k), r = lerp(10.5, tall ? 6.7 : 7.3, k); return { from: V(Math.sin(a) * r, lerp(2.6, 1.35, k), z + Math.cos(a) * r), to: V(lerp(0, tall ? 0.45 : 0.3, k), lerp(3.2, tall ? 4.0 : 3.55, k), z), fov: 62, tall: 74, roll: lerp(0.12, -0.05, k) }; } };
}, over: (q) => { if (q > 0.2) title(q, clamp(1 - (q - 0.2) / 0.16) * 0.8); } };

export const SHOTS = [
  cover, combo, timber, montage,
  finisher('sakura', 'X_Sakura', 'Hero_Crimson', 0, { dur: 1.15, from: 0.62, tint: '#ffd1e6', trees: 'sakura', cam: { a0: P + 0.5, a1: P - 0.25, r0: 11.5, r1: 10, y0: 1.4, y1: 2.6, up: 4.4, fov: 60, roll: 0.07, roll1: -0.05 }, tall: { fov: 62 } }),
  bridge,
smash('crystal', ['#bdf3ff'], 'Hero_Frost', P + 0.4), smash('holo', ['#ff6ff0'], 'Hero', P - 0.5, 1, -1), smash('lava', ['#ffb13a'], 'Hero_Crimson', P + 0.2, 2),
  finisher('dragon', 'X_Dragon', 'Hero', 1, { dur: 1.35, from: 0.3, tint: '#ffb13a', cam: { a0: P - 0.6, a1: P + 0.3, r0: 12.5, r1: 11, y0: 1.2, y1: 2.4, up: 4.8, fov: 62, roll: -0.08, roll1: 0.06 } }),
  finisher('thunder', 'X_Thunder', 'Hero_Gold', 3, { dur: 1.15, from: 0.22, tint: '#bfe8ff', cam: { a0: P + 0.7, a1: P, r0: 12, r1: 10.5, y0: 1.2, up: 4.2, fov: 60, roll: 0.1, roll1: -0.04 } }),
  ultra('ultra-back', 0, 1.35, false), ultra('ultra-front', 0, 1.05, true),
  finisher('glitch', 'X_Glitch', 'Hero_Frost', 4, { dur: 0.95, from: 0.36, tint: '#00fff0', side: P + 1.05, tall: { r0: 14, r1: 12.5 }, cam: { a0: P - 0.4, a1: P + 0.5, r0: 12.5, r1: 11, y0: 1.3, y1: 3, up: 4.6, fov: 60, roll: -0.1, roll1: 0.08 } }),
  ultra('titan', 2, 1.1, false, true),
  finisher('void', 'X_Void', 'Hero_Galaxy', 0, { dur: 1.3, from: 0.4, tint: '#c46bff', cam: { a0: P + 0.6, a1: P - 0.2, r0: 13, r1: 11, y0: 1.2, up: 5.4, fov: 62, roll: 0.08, roll1: -0.08 } }),
  finisher('galaxy', 'X_Galaxy', 'Hero_Galaxy', 0, { dur: 1.35, from: 0.78, tint: '#8fb4ff', speed: (t) => (t > 0.3 && t < 0.6 ? 0.6 : 1), cam: { a0: P - 0.5, a1: P + 0.35, r0: 13, r1: 10.5, y0: 1, y1: 2.2, up: 5.2, fov: 62, roll: -0.08, roll1: 0.04 } }),
  ending,
];
