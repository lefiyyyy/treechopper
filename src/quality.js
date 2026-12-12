import { sdk } from './sdk.js';

/**
 * Three levels, and all of them look sharp and detailed close to the player. Speed comes from things nobody misses: how many steps
 * away trees ("far"), toys ("props"), players ("bots") and grass ("plants") are still drawn, and how many sparks fly at once.
 * "pr" is the sharpness the level starts with (pixels per screen point), "best" the most and "least" the crisp minimum.
 */
const LEVELS = [
  { name: 'Low', pr: 1.5, best: 2, least: 1.5, far: 112, props: 88, bots: 76, land: 300, dots: 0.6, dot: 340, sky: 1024, plants: 110, sharp: 4, smooth: true, flatLight: true, outline: true },
  { name: 'Medium', pr: 1.75, best: 2.25, least: 1.5, far: 160, props: 130, bots: 110, land: 1400, dots: 0.85, dot: 600, sky: 2048, plants: 150, sharp: 8, smooth: true, flatLight: false, outline: true },
  { name: 'High', pr: 2, best: 2.5, least: 1.75, far: 260, props: 210, bots: 190, land: 1400, dots: 1, dot: 900, sky: 2048, plants: 150, sharp: 8, smooth: true, flatLight: false, outline: true },
];
/** Only for devices that stay below 30 frames with everything else already saved. */
const LAST = 1.2;

const SOFT = /swiftshader|llvmpipe|software|basic render/i; let chipName;
/** Name of the graphics chip, if the browser tells it. */
function chip() {
  if (chipName !== undefined) return chipName;
  return (chipName = readChip());
}
function readChip() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), x = gl.getExtension('WEBGL_debug_renderer_info');
    const n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
    return n;
  } catch { return ''; }
}

/** First guess from the hardware. While playing, the game corrects itself. */
function guess() {
  const n = chip(), ram = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8, phone = isPhone();
  if (SOFT.test(n)) return 0;
  if (/mali-(4|t|g3|g5[12])|adreno.*\b([2-4]\d\d|50\d|51[0-2])\b|powervr|sgx|videocore|intel.*(hd graphics( [2-4]\d{3})?\b(?! [56])|gma)/i.test(n)) return phone ? 0 : 1;
  if (ram <= 2) return 0;
  return ram <= 4 || cores <= 4 ? 1 : 2;
}

/** Touch screens alone say nothing (many laptops have one), so CrazyGames is asked first. */
export function isPhone() { const d = sdk.device; return d ? d !== 'desktop' : matchMedia('(pointer: coarse) and (hover: none)').matches; }

export const q = { ...LEVELS[2], level: 2, scale: 1.75, names: LEVELS.map((l) => l.name) };

const NOTE = 'tree-chopper-gfx';
/** Belongs to the device and not to the save, so a phone and a computer with the same account do not disturb each other. */
export const note = (() => { try { return JSON.parse(localStorage.getItem(NOTE)) || {}; } catch { return {}; } })();
export function remember(change) { Object.assign(note, change); try { localStorage.setItem(NOTE, JSON.stringify(note)); } catch { /* private window */ } }

/** want: "auto" or a level. learned: the level that this device could handle last time. */
export function pickQuality({ want, learned } = note) {
  const forced = Number(new URLSearchParams(location.search).get('gfx') ?? NaN);
  const n = !Number.isNaN(forced) ? forced : want === 'auto' || want === undefined ? Math.min(guess(), learned ?? 2) : Number(want);
  Object.assign(q, LEVELS[n], { level: n, auto: want === 'auto' || want === undefined });
  // A computer without any graphics chip draws with the processor.
  if (SOFT.test(chip())) Object.assign(q, { smooth: false, pr: 1, best: 1.5, least: 1 });
  q.scale = Math.min(devicePixelRatio || 1, q.pr);
  return q;
}

/** Watches the frame rate. Too slow: fewer pixels first, then fewer things. Plenty of time left: sharper again. */
export class Pace {
  constructor(onScale, onLevel) { Object.assign(this, { onScale, onLevel, t: 0, n: 0, slow: 0, good: 0, hold: 3, top: 99, fps: 60, wish: q.level, tries: 2 }); }

  tick(real) {
    // Gaps come from hidden tabs or from a world being built, they say nothing about the speed.
    if (real > 0.25) { this.t = this.n = 0; this.hold = 1.5; return; }
    if (this.hold > 0) { this.hold -= real; return; }
    this.t += real; this.n++;
    if (this.t < 1) return;
    const fps = (this.fps = this.n / this.t); this.t = this.n = 0;
    const dpr = devicePixelRatio || 1, max = Math.min(dpr, q.best, this.top), least = Math.min(dpr, q.level === 0 && fps < 30 && this.slow > 2 ? LAST : q.least);
    // Battery savers limit the frame rate. If fewer pixels change nothing, the picture may as well stay sharp.
    if (this.was) { this.same = fps - this.was < 2.5 ? (this.same || 0) + 1 : 0; this.was = 0; if (this.same > 1 && fps > 27) { this.capped = true; this.top = 99; this.set(this.first); return; } }
    if (this.capped && fps > 25) return;
    if (fps < 48) {
      this.good = 0; this.slow++;
      // Far away things go first, then a little sharpness, and never below the crisp minimum.
      if (this.slow > 1 && q.level > 0 && q.auto && (this.low = !this.low)) this.level(q.level - 1);
      else if (q.scale > least + 0.01) { this.first ??= q.scale; this.was = fps; this.top = q.scale * 0.95; this.set(Math.max(least, q.scale * (fps < 30 ? 0.8 : 0.9))); }
      else if (this.slow > 2 && q.level > 0 && q.auto) this.level(q.level - 1);
    } else {
      this.slow = 0; if (fps < 57) { this.good = 0; return; }
      if (++this.good > 5 && q.scale < max - 0.01) { this.good = 0; this.set(Math.min(max, q.scale * 1.12)); }
      // A short jam (something was loading) must not cost detail for good. One more try for each level.
      else if (this.good > 15 && q.auto && q.level < this.wish && this.tries-- > 0) { this.good = 0; this.level(q.level + 1); }
    }
  }

  level(n) {
    const keep = q.scale, { smooth, flatLight } = q; this.slow = 0;
    // Smoothing and light are fixed when the game starts, the rest can change right away.
    Object.assign(q, LEVELS[n], { level: n, smooth, flatLight }); this.set(Math.max(Math.min(keep, q.best), Math.min(devicePixelRatio || 1, q.least))); this.onLevel(n);
  }

  set(s) { q.scale = s; this.hold = 1; this.onScale(s); }
}
