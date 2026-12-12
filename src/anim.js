import { I, POSE_SIZE, pose } from './rig.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, PI } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => k * k * (3 - 2 * k);
const ease = {
  in: (k) => k * k * k,
  out: (k) => 1 - (1 - k) ** 3,
  io: smooth,
  lin: (k) => k,
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};

const FLIPS = [I.flipX, I.flipY, I.flipZ];
const LEGS = ['hipX', 'hipY', 'hipZ', 'lfX', 'lfY', 'lfZ', 'lfP', 'lfR', 'rfX', 'rfY', 'rfZ', 'rfP', 'rfR', 'hipRy'].map((n) => I[n]);

// ---------------------------------------------------------------- clips
// A clip is a list of [time 0..1, changes, easing]. Anything not mentioned keeps the value of the fighting stance.
const STANCE = { hipY: -0.13, lfX: 0.12, lfZ: 0.34, rfX: -0.14, rfZ: -0.34, lfR: 0.1, rfR: -0.5, spRx: 0.12, hdRx: -0.06, laF: 0.75, laO: 0.25, laE: 1.15, raF: 0.8, raO: 0.22, raE: 1.0, rhX: 0.1 };

const clip = (dur, hit, keys, extra = {}) => {
  let last = { ...STANCE };
  const out = keys.map(([t, change, e = 'io']) => {
    last = { ...STANCE, ...(change.keep ? last : {}), ...change };
    delete last.keep;
    return { t, p: pose(last), e: ease[e] };
  });
  return { dur, hit, keys: out, ...extra };
};

export const CLIPS = {
  // The everyday chop: both hands, straight down into the trunk.
  chop: clip(0.6, 0.44, [
    [0, {}],
    [0.28, { raF: 2.75, raO: 0.12, raE: 1.15, rhX: -0.15, spRx: -0.28, hipRy: -0.35, spRy: -0.35, hipY: 0.0, hdRx: 0.15, grip: 1, rfP: 0.35 }, 'out'],
    [0.44, { raF: 1.22, raE: 0.12, raO: 0.05, rhX: 1.0, spRx: 0.5, hipRy: 0.15, spRy: 0.2, hipY: -0.3, hipZ: 0.18, hdRx: -0.3, grip: 1, rfP: 0.7 }, 'in'],
    [0.6, { raF: 1.0, raE: 0.2, raO: 0.05, rhX: 1.1, spRx: 0.58, hipRy: 0.2, spRy: 0.22, hipY: -0.34, hipZ: 0.18, hdRx: -0.35, grip: 1, rfP: 0.7 }, 'out'],
    [1, { grip: 0.2 }],
  ]),
  // Flat swing from his right to his left.
  slashL: clip(0.58, 0.46, [
    [0, {}],
    [0.28, { hipRy: -0.75, spRy: -0.85, raF: 1.35, raO: 0.75, raT: 1.35, raE: 0.7, rhX: 0.5, spRz: -0.12, laF: 1.1, laE: 0.9, hdRy: 1.0, grip: 0.7, hipZ: -0.1 }, 'out'],
    [0.46, { hipRy: 0.25, spRy: 0.35, raF: 1.42, raO: 0.05, raT: 1.45, raE: 0.08, rhX: 1.15, hipY: -0.24, hipZ: 0.15, spRx: 0.22, hdRy: -0.4, laF: 0.2, laO: 0.8, rfP: 0.6 }, 'in'],
    [0.66, { hipRy: 0.7, spRy: 0.85, raF: 1.3, raO: -0.5, raT: 1.5, raE: 0.5, rhX: 1.2, hipY: -0.26, hipZ: 0.15, spRx: 0.25, hdRy: -1.0, laF: -0.3, laO: 0.9, rfP: 0.8 }, 'out'],
    [1, {}],
  ]),
  // Backhand answer, left to right.
  slashR: clip(0.56, 0.44, [
    [0, {}],
    [0.26, { hipRy: 0.7, spRy: 0.85, raF: 1.35, raO: -0.55, raT: -1.35, raE: 1.0, rhX: 0.6, hdRy: -1.0, laF: 0.5, laO: 0.7 }, 'out'],
    [0.44, { hipRy: -0.15, spRy: -0.25, raF: 1.42, raO: 0.2, raT: -1.45, raE: 0.08, rhX: 1.15, hipY: -0.24, spRx: 0.2, hipZ: 0.12, hdRy: 0.3, laF: -0.4, laO: 0.8 }, 'in'],
    [0.64, { hipRy: -0.6, spRy: -0.7, raF: 1.35, raO: 0.9, raT: -1.45, raE: 0.25, rhX: 1.1, hipY: -0.22, spRx: 0.15, hipZ: 0.12, hdRy: 0.9, laF: -0.6, laO: 0.7 }, 'out'],
    [1, {}],
  ]),
  // Rising cut that ends on his toes.
  upper: clip(0.6, 0.45, [
    [0, {}],
    [0.28, { hipY: -0.48, hipRy: -0.4, spRy: -0.5, spRx: 0.55, raF: -0.35, raO: 0.4, raT: 0.3, raE: 0.2, rhX: 0.9, laF: 0.9, laE: 1.2, hdRx: -0.4 }, 'out'],
    [0.45, { hipY: 0.02, hipRy: 0.2, spRy: 0.2, spRx: -0.15, raF: 1.6, raO: 0.1, raT: PI, raE: 0.05, rhX: 1.0, laF: -0.5, laO: 0.6, rfP: 0.9, lfP: 0.35 }, 'in'],
    [0.62, { hipY: 0.1, hipRy: 0.35, spRy: 0.35, spRx: -0.32, raF: 2.75, raO: 0.1, raT: PI, raE: 0.15, rhX: 0.8, laF: -0.8, laO: 0.6, rfP: 1.0, lfP: 0.6, hdRx: -0.3 }, 'out'],
    [1, {}],
  ]),
  // Full turn on one foot with the axe at arm's length.
  spin: clip(0.78, 0.6, [
    [0, {}],
    [0.2, { hipRy: -0.8, spRy: -0.8, hipY: -0.32, raF: 1.3, raO: 0.8, raT: 1.4, raE: 0.5, rhX: 0.9, hdRy: 1.0, laO: 0.9, laF: 0.6 }, 'out'],
    [0.6, { hipRy: 0, spRy: 0.1, hipY: -0.12, raF: 1.45, raO: 0.35, raT: 1.45, raE: 0.05, rhX: 1.2, laO: 1.4, laF: 0.2, laE: 0.3, flipY: TAU, rfY: 0.45, rfZ: -0.35, rfP: 0.9, spRz: 0.1 }, 'lin'],
    [0.76, { hipRy: 0.5, spRy: 0.5, hipY: -0.34, raF: 1.3, raO: -0.3, raT: 1.45, raE: 0.3, rhX: 1.2, laO: 1.2, laF: -0.3, flipY: TAU, hdRy: -0.6 }, 'out'],
    [1, { flipY: TAU }],
  ]),
  // Front flip that ends with the axe buried in the trunk.
  slam: clip(0.95, 0.62, [
    [0, {}],
    [0.14, { hipY: -0.5, spRx: 0.4, raF: -0.3, raE: 0.5, laF: -0.6, hdRx: -0.4 }, 'out'],
    [0.36, { hipY: 1.35, lfY: 1.45, rfY: 1.5, lfZ: 0.2, rfZ: 0.05, lfP: 0.6, rfP: 0.6, raF: 2.6, raE: 1.0, spRx: 0.3, flipX: PI, grip: 1 }, 'out'],
    [0.5, { hipY: 1.15, lfY: 1.15, rfY: 1.0, lfZ: 0.35, rfZ: -0.3, raF: 2.9, raE: 1.1, rhX: -0.3, spRx: -0.3, flipX: TAU, grip: 1 }, 'lin'],
    [0.62, { hipY: -0.5, spRx: 0.62, raF: 1.05, raE: 0.05, rhX: 1.15, lfZ: 0.55, rfZ: -0.5, rfP: 0.9, flipX: TAU, grip: 1, hdRx: -0.4, hipZ: 0.15 }, 'in'],
    [0.8, { hipY: -0.52, spRx: 0.66, raF: 0.98, raE: 0.1, rhX: 1.15, lfZ: 0.55, rfZ: -0.5, rfP: 0.9, flipX: TAU, grip: 1, hdRx: -0.4, hipZ: 0.15 }, 'out'],
    [1, { flipX: TAU }],
  ]),

  // ------------------------------------------------ finishers of the wild axes
  // Dragon Fang: coils low, then rises in a corkscrew.
  dragon: clip(1.35, 0.4, [
    [0, {}],
    [0.22, { hipY: -0.62, hipRy: -0.9, spRy: -0.9, spRx: 0.4, raF: -0.5, raO: 0.7, raT: 0.4, raE: 0.1, rhX: 0.9, hdRy: 1.3, laF: 1.4, laE: 0.3, lfZ: 0.5, rfZ: -0.55, rfP: 0.8 }, 'out'],
    [0.4, { hipY: 1.5, lfY: 1.4, rfY: 1.75, rfZ: 0.15, lfZ: -0.1, lfP: 1.0, rfP: 0.7, raF: 2.85, raO: 0.1, raT: PI, raE: 0.05, rhX: 0.9, laF: -0.5, laO: 0.9, spRx: -0.3, flipY: TAU }, 'in'],
    [0.62, { hipY: 1.95, lfY: 1.85, rfY: 2.2, rfZ: 0.1, lfZ: -0.1, lfP: 1.0, rfP: 0.7, raF: 2.95, raO: 0.1, raT: PI, raE: 0.05, rhX: 0.9, laF: -0.7, laO: 1.1, spRx: -0.4, flipY: TAU * 2 }, 'out'],
    [0.8, { hipY: -0.5, flipY: TAU * 2, raF: 0.4, raO: 0.9, raE: 0.2, rhX: 0.7, laF: 0.3, laO: 1.1, spRx: 0.4, lfZ: 0.45, rfZ: -0.4 }, 'in'],
    [1, { flipY: TAU * 2 }],
  ]),
  // Thunder God: sword-draw crouch, one blink-fast cut, then a frozen follow-through.
  thunder: clip(1.3, 0.42, [
    [0, {}],
    [0.14, { hipY: -0.5, hipRy: 0.6, spRy: 0.7, spRx: 0.5, raF: 0.7, raO: -0.75, raT: -1.2, raE: 1.3, rhX: 0.9, laF: 0.5, laE: 1.6, hdRy: -1.0, lfZ: 0.6, rfZ: -0.6, rfP: 0.9 }, 'out'],
    [0.36, { hipY: -0.54, hipRy: 0.65, spRy: 0.75, spRx: 0.52, raF: 0.7, raO: -0.8, raT: -1.2, raE: 1.35, rhX: 0.9, laF: 0.5, laE: 1.7, hdRy: -1.05, lfZ: 0.62, rfZ: -0.62, rfP: 0.9 }, 'lin'],
    [0.42, { hipY: -0.45, hipRy: -0.4, spRy: -0.5, spRx: 0.35, raF: 1.45, raO: 0.9, raT: -1.45, raE: 0, rhX: 1.2, laF: -0.9, laO: 0.6, lfZ: 0.8, rfZ: -0.75, rfP: 1.0, hdRy: 0.6 }, 'in'],
    [0.78, { hipY: -0.48, hipRy: -0.45, spRy: -0.55, spRx: 0.38, raF: 1.4, raO: 1.1, raT: -1.45, raE: 0, rhX: 1.1, laF: -1.0, laO: 0.6, lfZ: 0.8, rfZ: -0.75, rfP: 1.0, hdRy: 0.8 }, 'lin'],
    [1, {}],
  ]),
  // Void Reaper: three scythe turns, then pulls everything inwards.
  void: clip(1.6, 0.66, [
    [0, {}],
    [0.12, { hipRy: -0.8, spRy: -0.7, hipY: -0.4, raF: 1.2, raO: 0.9, raT: 1.4, raE: 0.2, rhX: 1.0, laO: 1.2 }, 'out'],
    [0.46, { hipY: 0.55, lfY: 0.55, rfY: 0.75, rfZ: -0.1, lfZ: 0.05, lfP: 0.9, rfP: 1.0, raF: 1.45, raO: 0.6, raT: 1.45, raE: 0, rhX: 1.2, laO: 1.5, laE: 0.1, laF: 0.2, flipY: TAU * 3 }, 'io'],
    [0.6, { hipY: 0.7, lfY: 0.7, rfY: 0.9, rfZ: -0.1, lfP: 0.9, rfP: 1.0, raF: 2.9, raE: 0.3, rhX: 0, laF: 2.6, laO: 0.4, laE: 0.2, spRx: -0.4, flipY: TAU * 3 }, 'out'],
    [0.66, { hipY: -0.55, raF: 0.9, raE: 0.05, rhX: 1.2, spRx: 0.7, laF: 0.9, laO: 0.1, laE: 0.2, flipY: TAU * 3, lfZ: 0.5, rfZ: -0.55, rfP: 1, grip: 1, hdRx: -0.5 }, 'in'],
    [0.86, { hipY: -0.58, raF: 0.85, raE: 0.05, rhX: 1.2, spRx: 0.72, laF: 0.85, laO: 0.1, flipY: TAU * 3, lfZ: 0.5, rfZ: -0.55, rfP: 1, grip: 1, hdRx: -0.5 }, 'lin'],
    [1, { flipY: TAU * 3 }],
  ]),
  // Sakura Moon: a slow pirouette, then kneels with the blade behind him while the cuts appear.
  sakura: clip(1.65, 0.36, [
    [0, {}],
    [0.14, { hipRy: -0.6, spRy: -0.8, hipY: -0.2, raF: 1.5, raO: 0.9, raT: 1.4, raE: 0.2, rhX: 0.9, laF: 1.5, laO: 0.6, laE: 0.2 }, 'out'],
    [0.36, { hipY: 0.18, rfY: 0.75, rfZ: -0.5, rfP: 1.1, lfZ: 0, lfP: 0.8, raF: 1.6, raO: 0.9, raT: 1.4, raE: 0, rhX: 1.2, laF: 2.4, laO: 0.7, laE: 0.2, flipY: TAU * 2, spRx: -0.12 }, 'io'],
    [0.5, { hipY: -0.72, lfZ: 0.45, rfZ: -0.45, rfP: 1.2, flipY: TAU * 2, raF: -0.5, raO: 1.0, raT: -0.6, raE: 0.1, rhX: 0.7, laF: 1.1, laO: -0.1, laE: 1.4, spRx: 0.35, hdRx: 0.35 }, 'out'],
    [0.86, { hipY: -0.74, lfZ: 0.45, rfZ: -0.45, rfP: 1.2, flipY: TAU * 2, raF: -0.55, raO: 1.05, raT: -0.6, raE: 0.1, rhX: 0.7, laF: 1.1, laO: -0.1, laE: 1.45, spRx: 0.38, hdRx: 0.4 }, 'lin'],
    [1, { flipY: TAU * 2 }],
  ]),
  // Galaxy Breaker: throws the axe into the sky, points at the tree, and the sky answers.
  galaxy: clip(1.9, 0.62, [
    [0, {}],
    [0.1, { hipY: -0.5, raF: -0.5, raE: 0.2, rhX: 0.4, spRx: 0.4, laF: 0.6 }, 'out'],
    [0.2, { hipY: 0.15, raF: 3.0, raE: 0, rhX: 0, spRx: -0.3, hdRx: -0.6, lfP: 0.7, rfP: 0.8, laF: -0.5, laO: 0.5 }, 'in'],
    [0.46, { hipY: 0, raF: 2.95, raE: 0.05, spRx: -0.25, hdRx: -0.6, laF: -0.2, laO: 0.4, lfX: 0.1, rfX: -0.15, lfZ: 0.1, rfZ: -0.1 }, 'lin'],
    [0.56, { hipY: -0.3, raF: 1.45, raE: 0, rhX: 0, hipRy: 0.5, spRy: 0.5, hdRy: -0.8, laF: -0.8, laO: 0.6, spRx: 0.15 }, 'back'],
    [0.8, { hipY: -0.3, raF: 1.45, raE: 0, rhX: 0, hipRy: 0.5, spRy: 0.5, hdRy: -0.8, laF: -0.8, laO: 0.6, spRx: 0.12 }, 'lin'],
    [0.9, { raF: 2.7, raE: 0.2, hipY: 0.02, hdRx: -0.4, spRx: -0.15 }, 'out'],
    [1, {}],
  ], { toss: [0.19, 0.89] }),
  // Glitch Zero: snaps his fingers, time stops, the copies strike together.
  glitch: clip(1.6, 0.7, [
    [0, {}],
    [0.12, { laF: 2.2, laO: 0.3, laE: 0.9, raF: 0.1, raO: 0.4, raE: 0.1, rhX: 0.5, hipY: -0.02, lfX: 0.1, rfX: -0.1, lfZ: 0.05, rfZ: -0.1, hdRz: 0.15, spRx: -0.1 }, 'out'],
    [0.2, { laF: 2.35, laO: 0.3, laE: 0.6, raF: 0.1, raO: 0.4, raE: 0.1, rhX: 0.5, hipY: 0, lfX: 0.1, rfX: -0.1, lfZ: 0.05, rfZ: -0.1, hdRz: 0.15, hdRx: 0.1, spRx: -0.12 }, 'back'],
    [0.6, { laF: 2.3, laO: 0.3, laE: 0.65, raF: 0.15, raO: 0.4, raE: 0.1, rhX: 0.5, hipY: 0, lfX: 0.1, rfX: -0.1, lfZ: 0.05, rfZ: -0.1, hdRz: 0.15, hdRx: 0.1, spRx: -0.12 }, 'lin'],
    [0.7, { hipY: -0.5, hipRy: 0.6, spRy: 0.7, raF: 1.4, raO: -0.4, raT: 1.45, raE: 0.1, rhX: 1.2, laF: -0.7, laO: 0.8, spRx: 0.3, lfZ: 0.6, rfZ: -0.6, rfP: 0.9, hdRy: -0.9 }, 'in'],
    [0.86, { hipY: -0.52, hipRy: 0.65, spRy: 0.8, raF: 1.35, raO: -0.5, raT: 1.45, raE: 0.1, rhX: 1.2, laF: -0.8, laO: 0.8, spRx: 0.32, lfZ: 0.6, rfZ: -0.6, rfP: 0.9, hdRy: -1.0 }, 'lin'],
    [1, {}],
  ]),

  // ------------------------------------------------ extras
  cheer: clip(1.5, 2, [
    [0, {}],
    [0.2, { hipY: 0.45, lfY: 0.35, rfY: 0.35, lfZ: 0, rfZ: 0, lfP: 0.6, rfP: 0.6, laF: 2.9, laO: 0.3, laE: 0.2, raF: 2.9, raO: 0.3, raE: 0.2, hdRx: -0.3 }, 'out'],
    [0.4, { hipY: -0.2, lfZ: 0, rfZ: 0, laF: 2.4, laO: 0.5, laE: 0.9, raF: 2.4, raO: 0.5, raE: 0.9 }, 'in'],
    [0.6, { hipY: 0.45, lfY: 0.35, rfY: 0.35, lfZ: 0, rfZ: 0, lfP: 0.6, rfP: 0.6, laF: 2.9, laO: 0.3, laE: 0.2, raF: 2.9, raO: 0.3, raE: 0.2, hdRx: -0.3 }, 'out'],
    [0.8, { hipY: -0.2, lfZ: 0, rfZ: 0, laF: 2.4, laO: 0.5, laE: 0.9, raF: 2.4, raO: 0.5, raE: 0.9 }, 'in'],
    [1, { lfZ: 0.05, rfZ: -0.05 }],
  ]),
};

function sample(clipDef, t, out) {
  const k = clipDef.keys;
  let i = 1;
  while (i < k.length - 1 && t > k[i].t) i++;
  const a = k[i - 1], b = k[i];
  const f = b.e(clamp((t - a.t) / (b.t - a.t)));
  for (let j = 0; j < POSE_SIZE; j++) out[j] = a.p[j] + (b.p[j] - a.p[j]) * f;
  return out;
}

/** Turns "what the body is doing" into a pose, every frame. */
export class Animator {
  constructor({ hero = false, seed = Math.random() * 10 } = {}) {
    this.hero = hero;
    this.cur = pose({ lfX: 0.02, rfX: -0.02 });
    this.target = new Float32Array(POSE_SIZE);
    this.tmp = new Float32Array(POSE_SIZE);
    this.phase = seed;
    this.clock = seed * 3;
    this.speed = 0;
    this.idle = 0;
    this.run = 0;
    this.skid = 0;
    this.land = 0;
    this.landPower = 0;
    this.lean = 0;
    this.air = null;
    this.clip = null;
    this.clipT = 0;
    this.twirl = 0;
    this.steps = 0;
    this.onStep = null;
  }

  play(name, rate = 1) {
    this.clip = CLIPS[name];
    this.clipName = name;
    this.clipT = 0;
    this.clipRate = rate;
    this.fired = false;
    this.idle = 0;
  }

  get busy() { return !!this.clip; }

  jump(kind) {
    this.air = { kind, t: 0 };
    this.skid = 0;
    this.land = 0;
  }

  touchDown(power) {
    this.air = null;
    this.land = 1;
    this.landPower = clamp(power);
  }

  startSkid(turn) {
    this.skid = 1;
    this.skidSide = turn >= 0 ? 1 : -1;
  }

  /** speed is 0..1 of full running speed, turn is the turning rate, vy the vertical speed. */
  update(dt, { speed = 0, turn = 0, grounded = true, vy = 0, sprint = false, stuck = false } = {}) {
    const T = this.target.fill(0);
    this.clock += dt;
    const c = this.clock;
    const set = (o) => { for (const n in o) T[I[n]] = o[n]; };
    const add = (o, w) => { for (const n in o) T[I[n]] += o[n] * w; };
    this.speed += (speed - this.speed) * (1 - Math.exp(-dt * 14));
    const s = clamp(this.speed), fast = clamp(this.speed - 1, 0, 1.5);
    this.lean += (clamp(turn, -1, 1) - this.lean) * (1 - Math.exp(-dt * 9));
    this.run = s > 0.5 && grounded ? this.run + dt : 0;
    const ninja = sprint && this.hero ? smooth(clamp((this.run - 1.6) * 2.5)) : 0;

    // --- standing
    const breath = sin(c * 2.1), slow = sin(c * 0.7);
    set({
      hipY: -0.035 + breath * 0.012, hipX: slow * 0.03, hipRz: slow * 0.03, hipRy: 0.12,
      spRx: 0.05 + breath * 0.025, spRy: -0.12 + slow * 0.04, spRz: -slow * 0.04,
      hdRx: -0.03 - breath * 0.02, hdRy: sin(c * 0.43) * 0.28 + sin(c * 0.91) * 0.08, hdRz: slow * 0.04,
      laF: 0.08 + breath * 0.02, laO: 0.2, laE: 0.35, raF: 0.15, raO: 0.38, raT: 1.2, raE: 1.05 + breath * 0.03, rhX: 0.32,
      lfX: 0.06, rfX: -0.1, lfZ: 0.08, rfZ: -0.08, lfR: 0.15, rfR: -0.35,
    });
    this.idle = s < 0.05 && grounded && !this.clip ? this.idle + dt : 0;
    let twirl = 0;
    if (this.idle > 3) {
      // After a while he lowers the axe beside him, one hand on his hip, and now and then spins it in his hand.
      const w = smooth(clamp((this.idle - 3) * 2));
      const loop = (this.idle - 3) % 9;
      const up = smooth(clamp(loop * 2)) * (1 - smooth(clamp((loop - 6.2) * 2.5)));
      add({ raF: -0.25 * up, raE: -0.85 * up, raO: -0.03 * up, raT: 0.3 * up, rhX: 1.03 * up, spRz: 0.05 * up, hipRz: 0.07 * up, hipX: -0.08 * up, laF: -0.1 * up, laO: 0.25 * up, laE: 1.1 * up }, w);
      const spin = clamp((loop - 6.9) / 1.1);
      if (spin > 0 && spin < 1) { twirl = smooth(spin) * TAU * 2; add({ raF: 0.7, raE: 0.2, rhX: 0.2, hdRx: 0.18 }, sin(spin * PI)); }
    }
    this.twirl = twirl;

    // --- running
    if (s > 0.02) {
      const cadence = lerp(1.5, 2.65, s) + fast * 0.9;
      const before = this.phase;
      this.phase += dt * cadence * TAU;
      if (grounded && Math.floor(before / PI) !== Math.floor(this.phase / PI)) { this.steps++; this.onStep?.(this.steps % 2 ? 1 : -1, s); }
      const ph = this.phase;
      const stride = lerp(0.35, 0.95, s) + fast * 0.15;
      const foot = (p) => {
        const u = ((p / TAU) % 1 + 1) % 1;
        if (u < 0.4) { const k = u / 0.4; return { z: lerp(stride, -stride, k), y: 0, p: lerp(-0.35, 0.55, smooth(k)) }; }
        const k = (u - 0.4) / 0.6;
        return { z: lerp(-stride, stride, smooth(k)), y: sin(k * PI) ** 0.8 * lerp(0.25, 0.78, s) * (1 - k * 0.25), p: lerp(1.25, -0.4, smooth(k)) };
      };
      const L = foot(ph), R = foot(ph + PI);
      const bob = abs(sin(ph - 0.6));
      const sw = sin(ph + 0.4);
      const R1 = {
        hipY: lerp(-0.06, -0.24, s) + bob * lerp(0.04, 0.2, s), hipRx: lerp(0.05, 0.2, s) + fast * 0.1 + ninja * 0.12, hipRy: -sw * 0.28 * s, hipRz: cos(ph) * 0.07 * s - this.lean * 0.28 * s, hipX: 0,
        spRx: 0.1 * s + ninja * 0.2, spRy: sw * 0.42 * s, spRz: -this.lean * 0.12 * s,
        hdRx: -0.22 * s - ninja * 0.3, hdRy: -sw * 0.14 * s + this.lean * 0.35, hdRz: 0,
        laF: lerp(sw * 0.95 * s, -0.95, ninja), laO: lerp(0.16, 0.22, ninja), laE: lerp(1.45, 0.1, ninja), lhX: 0,
        raF: lerp(0.45 - sw * 0.5 * s, -0.8, ninja), raO: lerp(0.5, 0.35, ninja), raT: lerp(0.75, 0, ninja), raE: lerp(1.15, 0.1, ninja), rhX: lerp(0.15 - sw * 0.12, 1.25, ninja),
        lfX: -0.05 * s, rfX: 0.05 * s, lfZ: L.z, lfY: L.y, lfP: L.p, rfZ: R.z, rfY: R.y, rfP: R.p, lfR: 0, rfR: 0,
      };
      const w = smooth(clamp(s * 2.2));
      for (const n in R1) T[I[n]] = lerp(T[I[n]], R1[n], w);
    }

    // --- sliding to a stop
    if (this.skid > 0) {
      this.skid -= dt / 0.46;
      const k = clamp(this.skid);
      const brace = smooth(clamp((1 - k) * 6)) * smooth(clamp(k * 2.4));
      const side = this.skidSide;
      const S = {
        hipY: -0.46, hipZ: -0.34, hipRx: -0.42, hipRy: 0.75 * side, spRx: 0.24, spRy: -0.35 * side, hdRx: 0.05, hdRy: -0.45 * side,
        laF: 0.6, laO: 1.35, laE: 0.35, raF: -0.2, raO: 1.15, raE: 0.7, rhX: -0.55,
        lfX: 0.16, lfZ: 0.72, lfY: 0, lfP: -0.5, rfX: -0.2, rfZ: 0.2, rfY: 0, rfP: -0.12, lfR: 0.5 * side, rfR: 0.5 * side,
      };
      for (const n in S) T[I[n]] = lerp(T[I[n]], S[n], brace);
      // A little overshoot forward as the weight settles.
      const settle = sin(clamp((0.35 - k) / 0.35) * PI) * (k < 0.35 ? 1 : 0);
      add({ spRx: 0.22, hipZ: 0.1, laF: -0.3, hdRx: 0.1 }, settle);
    }

    // --- in the air
    let flipX = 0, flipY = 0, flipZ = 0;
    if (!grounded || this.air) {
      const a = this.air || (this.air = { kind: 'fall', t: 0 });
      a.t += dt;
      const rise = clamp(vy / 22, -1, 1);
      const up = { hipRx: 0.08, spRx: -0.1, hdRx: -0.25, laF: 2.5, laO: 0.35, laE: 0.35, raF: 0.9, raO: 0.45, raE: 0.9, rhX: 0.2, lfX: 0, lfZ: 0.3, lfY: 0.62, lfP: 0.5, rfX: 0, rfZ: -0.3, rfY: 0.1, rfP: 1.1, hipRy: -0.2, spRy: 0.2 };
      const tuck = { hipRx: 0.15, spRx: 0.25, hdRx: 0, laF: 1.1, laO: 0.6, laE: 1.0, raF: 1.0, raO: 0.6, raE: 1.1, rhX: 0, lfZ: 0.28, lfY: 0.62, lfP: 0.5, rfZ: 0.02, rfY: 0.55, rfP: 0.8, lfX: 0.05, rfX: -0.05 };
      const fl = sin(c * 17) * 0.14;
      const down = { hipRx: 0.1, spRx: 0.08, hdRx: 0.25, laF: 0.5, laO: 1.75 + fl, laE: 0.3, raF: 0.45, raO: 1.35 - fl, raE: 0.35, rhX: 0.2, lfZ: 0.22, lfY: 0.22, lfP: 0.1, rfZ: -0.16, rfY: 0.34, rfP: 0.6, lfX: 0.12, rfX: -0.12, hipRy: 0.1 };
      const A = rise > 0 ? up : down;
      const m = 1 - clamp(abs(rise) * 1.7);
      for (const n in A) T[I[n]] = lerp(A[n], tuck[n] ?? A[n], m);
      if (a.kind === 'flip') {
        const k = clamp((a.t - 0.08) / 0.46);
        flipX = smooth(k) * TAU;
        const w = sin(k * PI);
        for (const n in tuck) T[I[n]] = lerp(T[I[n]], tuck[n], w * 0.9);
      } else if (a.kind === 'spin') {
        const k = clamp(a.t / 0.42);
        flipY = ease.out(k) * TAU * 2;
        flipZ = sin(k * PI) * 0.35;
        const w = sin(k * PI);
        const SP = { raF: 1.4, raO: 0.9, raE: 0, rhX: 1.2, laF: 1.2, laO: 1.2, laE: 0.1, lfY: 0.5, rfY: 0.7, rfZ: -0.1, lfZ: 0.05 };
        for (const n in SP) T[I[n]] = lerp(T[I[n]], SP[n], w);
      }
      T[I.squash] = clamp(vy / 24, -0.4, 1) * 0.07;
    }

    // --- touching down
    if (this.land > 0 && grounded) {
      this.land -= dt / lerp(0.24, 0.62, this.landPower);
      const k = clamp(this.land), p = this.landPower;
      const w = smooth(clamp(k * 1.5)) * lerp(0.55, 1, p) * (1 - s * (1 - p) * 0.5);
      const D = p > 0.75
        // Long fall: one knee and one fist on the floor.
        ? { hipY: -0.78, hipRx: 0.25, spRx: 0.5, hdRx: -0.45, laF: 0.75, laO: 0.1, laE: 0.1, raF: -0.6, raO: 1.35, raE: 0.2, rhX: -0.35, lfZ: 0.5, rfZ: -0.4, rfP: 1.2, lfY: 0, rfY: 0 }
        : { hipY: -0.42, spRx: 0.35, hdRx: -0.2, laF: -0.2, laO: 0.8, laE: 0.5, raF: 0.0, raO: 0.7, raE: 0.6, lfY: 0, rfY: 0 };
      for (const n in D) T[I[n]] = lerp(T[I[n]], D[n], w);
      T[I.squash] -= 0.13 * w * k;
    }

    // --- chopping goes on top; while running only the upper body joins in
    let rate = 26;
    if (this.clip) {
      const d = this.clip;
      this.clipT += (dt * this.clipRate) / d.dur;
      const P = sample(d, min(this.clipT, 1), this.tmp);
      const legs = 1 - smooth(clamp(s * 2));
      for (let j = 0; j < POSE_SIZE; j++) if (!LEGS.includes(j)) T[j] = P[j];
      for (const j of LEGS) T[j] = lerp(T[j], P[j], legs);
      flipX = P[I.flipX]; flipY = P[I.flipY]; flipZ = P[I.flipZ];
      rate = 60 * this.clipRate;
      if (this.clipT >= 1) this.clip = null;
    }

    if (stuck) return this.cur;
    const k = 1 - Math.exp(-dt * rate);
    for (let j = 0; j < POSE_SIZE; j++) this.cur[j] += (T[j] - this.cur[j]) * k;
    this.cur[FLIPS[0]] = flipX % TAU; this.cur[FLIPS[1]] = flipY % TAU; this.cur[FLIPS[2]] = flipZ % TAU;
    return this.cur;
  }
}
