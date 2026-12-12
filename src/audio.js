import { bytes, sounds } from './assets.js';

const SONGS = ['background_1', 'battlesound', 'discomusic'];

/** Original sounds plus a few made on the fly for the new axes. */
export class Sound {
  constructor(state) { this.state = state; this.buf = {}; this.last = {}; this.song = null; }

  /** Browsers only allow sound after the first click or key press. */
  async unlock() {
    // iOS also knows the state "interrupted", after a call or after the app was in the background.
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.held) this.ctx.resume().catch(() => {}); return; }
    const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.out = C.createGain(); this.music = C.createGain(); this.fx = C.createDynamicsCompressor(); this.all = C.createGain(); this.all.connect(C.destination);
    this.fx.connect(this.out); this.out.connect(this.all); this.music.connect(this.all);
    const n = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    this.volume();
    await Promise.all(Object.keys(sounds).filter((k) => !SONGS.includes(k)).map((k) => this.load(k)));
    if (this.want) this.playSong(this.want);
  }

  async load(k) { try { this.buf[k] = await this.ctx.decodeAudioData(await bytes(sounds[k])); } catch { /* one unreadable sound must not stop the game */ } }

  volume() { if (!this.ctx) return; const o = this.state.s.opt; this.out.gain.value = o.sound; this.music.gain.value = o.music * 0.5; this.all.gain.value = this.muted ? 0 : 1; }

  /** Silence because CrazyGames or a running video wants it. */
  mute(on) { this.muted = on; this.volume(); }

  /** Pause while the page is hidden. */
  hold(on) { this.held = on; if (!this.ctx) return; (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  sfx(name, { rate = 1, vol = 1, gap = 0.03 } = {}) {
    if (!this.ctx || !this.buf[name]) return;
    const t = this.ctx.currentTime;
    if (t - (this.last[name] || -1) < gap) return;
    this.last[name] = t;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.buf[name]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol;
    s.connect(g); g.connect(this.fx); s.start();
  }

  playSong(name) {
    this.want = name;
    if (!this.ctx || this.song?.name === name) return;
    // A song needs a lot of memory, so it is only unpacked when it is really played.
    if (!this.buf[name]) { if (!this.coming?.[name]) { (this.coming ||= {})[name] = true; this.load(name).then(() => { this.coming[name] = false; if (this.buf[name] && this.want === name) this.playSong(name); }); } return; }
    const t = this.ctx.currentTime;
    if (this.song) { const o = this.song; o.g.gain.linearRampToValueAtTime(0, t + 0.8); o.s.stop(t + 0.9); }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.buf[name]; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1);
    s.connect(g); g.connect(this.music); s.start();
    this.song = { name, s, g };
  }

  tone(type, f0, f1, dur, vol, at = 0) {
    const C = this.ctx, t = C.currentTime + at, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.02);
  }

  hiss(f0, f1, dur, vol, { q = 0.8, at = 0, type = 'bandpass', rise = 0.01 } = {}) {
    const C = this.ctx, t = C.currentTime + at, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  synth(name, k = 1) {
    if (!this.ctx) return;
    switch (name) {
      case 'shing': this.hiss(5200 * k, 9000 * k, 0.2, 0.25, { q: 5 }); this.tone('triangle', 2600 * k, 3900 * k, 0.22, 0.07); break;
      case 'bell': [880, 1318, 1760].forEach((f, i) => this.tone('sine', f, f * 0.995, 1.6, 0.13, i * 0.09)); this.hiss(900, 3000, 1, 0.08, { rise: 0.4 }); break;
      case 'boom': this.tone('sine', 150, 34, 0.6, 0.8); this.hiss(900, 90, 0.45, 0.5, { type: 'lowpass' }); break;
      case 'explode': this.tone('sine', 170 * k, 26, 1.0, 1); this.tone('triangle', 90 * k, 24, 0.8, 0.6, 0.02); this.hiss(2600 * k, 60, 1.1, 0.9, { type: 'lowpass' }); this.hiss(5000, 600, 0.25, 0.35); break;
      case 'charge': this.tone('sawtooth', 90, 520, 0.5, 0.1); this.hiss(400, 5000, 0.5, 0.22, { q: 2, rise: 0.4 }); break;
      case 'roar': this.tone('sawtooth', 210, 70, 0.9, 0.35); this.tone('square', 138, 52, 0.9, 0.2, 0.03); this.hiss(1400, 260, 0.9, 0.5, { q: 1.5, rise: 0.08 }); this.sfx('monster', { vol: 0.6, rate: 1.1 }); break;
      case 'zap': this.hiss(9000, 800, 0.16, 0.6); this.tone('square', 1900, 90, 0.16, 0.22); break;
      case 'thunder': this.hiss(7000, 1200, 0.12, 0.9); this.tone('sine', 120, 25, 1.3, 0.9, 0.03); this.hiss(1500, 60, 1.7, 0.9, { type: 'lowpass', at: 0.04 }); this.hiss(500, 60, 1.2, 0.5, { type: 'lowpass', at: 0.5 }); break;
      case 'warp': this.tone('sine', 60, 300, 1.1, 0.3); this.tone('sawtooth', 320, 40, 1.2, 0.1); this.hiss(200, 2600, 1.1, 0.3, { q: 3, rise: 0.9 }); break;
      case 'snap': this.hiss(3200, 2200, 0.05, 0.9, { q: 3 }); this.tone('sine', 1200, 40, 0.7, 0.22, 0.03); break;
      case 'blip': this.tone('square', 700 * k, 1100 * k, 0.05, 0.09); break;
      case 'crash': for (let i = 0; i < 6; i++) this.hiss(6500 - i * 500, 3000, 0.16, 0.4, { q: 4, at: i * 0.022 }); this.tone('square', 300, 40, 0.5, 0.25); this.tone('sine', 150, 30, 0.8, 0.9); break;
      case 'launch': this.hiss(600, 6000, 0.5, 0.5, { q: 1.5 }); this.tone('triangle', 240, 1800, 0.5, 0.2); break;
      case 'fall': this.tone('sawtooth', 1700, 180, 0.32, 0.16); this.hiss(6000, 500, 0.34, 0.5, { rise: 0.2 }); break;
      case 'skid': this.hiss(1600, 700, 0.26, 0.16, { q: 1.2 }); break;
      case 'step': this.hiss(420 * k, 180, 0.07, 0.16, { type: 'lowpass' }); break;
      case 'land': this.tone('sine', 120, 45, 0.16, 0.35 * k); this.hiss(800, 200, 0.14, 0.2 * k, { type: 'lowpass' }); break;
      case 'whoosh': this.hiss(500 * k, 2600 * k, 0.2, 0.2, { q: 1.3, rise: 0.08 }); break;
      // The funny things on the map.
      case 'boing': this.tone('triangle', 160 * k, 720 * k, 0.28, 0.4); this.tone('sine', 320 * k, 1300 * k, 0.22, 0.15, 0.05); break;
      case 'moo': this.tone('sawtooth', 150, 118, 0.85, 0.16); this.tone('triangle', 300, 225, 0.8, 0.3); this.hiss(420, 300, 0.7, 0.12, { q: 3, rise: 0.2 }); break;
      case 'squeak': this.tone('square', 900 * k, 1900 * k, 0.1, 0.09); this.tone('square', 1700 * k, 950 * k, 0.16, 0.08, 0.1); break;
      case 'knock': for (const t of [0, 0.13, 0.26]) { this.tone('sine', 210, 120, 0.08, 0.5, t); this.hiss(1100, 500, 0.05, 0.25, { at: t }); } break;
      case 'squish': this.hiss(700, 240, 0.2, 0.5, { q: 4, rise: 0.05 }); this.tone('sine', 260, 90, 0.2, 0.3); break;
      case 'splash': this.hiss(2600, 500, 0.4, 0.4, { q: 1.2, rise: 0.03 }); this.tone('sine', 420, 900, 0.16, 0.12, 0.08); break;
      case 'meow': this.tone('sawtooth', 520, 880, 0.2, 0.08); this.tone('triangle', 880, 430, 0.42, 0.28, 0.17); break;
      case 'ribbit': for (const t of [0, 0.17]) { this.tone('sawtooth', 150, 260, 0.12, 0.2, t); this.hiss(900, 1600, 0.1, 0.15, { q: 6, at: t }); } break;
      case 'bawk': for (const [t, f] of [[0, 620], [0.12, 700], [0.25, 1050]]) this.tone('square', f, f * 0.7, 0.1, 0.09, t); break;
      case 'honk': this.tone('square', 330, 300, 0.16, 0.14); this.tone('square', 415, 380, 0.26, 0.14, 0.18); break;
      case 'ring': for (let i = 0; i < 6; i++) this.tone('square', i % 2 ? 1500 : 1900, 1500, 0.07, 0.07, i * 0.075); break;
      case 'error': this.tone('square', 440, 430, 0.12, 0.12); this.tone('square', 294, 280, 0.24, 0.13, 0.14); break;
      case 'coin': this.tone('square', 988, 988, 0.08, 0.1); this.tone('square', 1319, 1319, 0.36, 0.1, 0.08); break;
      case 'stone': this.hiss(1900, 500, 0.12, 0.5, { q: 2 }); this.tone('sine', 190, 70, 0.14, 0.5); break;
      case 'snow': this.hiss(1500, 3200, 0.22, 0.3, { q: 0.7 }); break;
      case 'kick': this.tone('sine', 230, 70, 0.14, 0.6 * k); this.hiss(1400, 500, 0.06, 0.2 * k); break;
      case 'beat': for (let i = 0; i < 4; i++) { this.tone('sine', 150, 42, 0.14, 0.6, i * 0.22); this.hiss(7000, 6000, 0.05, 0.16, { at: i * 0.22 + 0.11 }); this.tone('sawtooth', [110, 110, 165, 147][i], 108, 0.1, 0.1, i * 0.22 + 0.11); } break;
      case 'key': this.hiss(3600 + Math.random() * 900, 1800, 0.035, 0.4, { q: 2 }); this.tone('sine', 300, 180, 0.04, 0.2); break;
      // Notes: k is the number of half tones above middle C.
      case 'piano': { const f = 261.63 * 2 ** (k / 12); this.tone('triangle', f, f * 0.998, 1.1, 0.26); this.tone('sine', f * 2, f * 1.997, 0.6, 0.1); this.tone('sine', f * 3, f * 2.99, 0.25, 0.04); break; }
      case 'chime': { const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, Math.round(k))] / 12); this.tone('sine', f, f, 0.9, 0.14); this.tone('sine', f * 2.76, f * 2.75, 0.35, 0.04); break; }
      default: break;
    }
  }
}
