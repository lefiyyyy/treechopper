/**
 * Everything that talks to CrazyGames (HTML5 SDK v3). Anywhere else, for example after a double click on the file,
 * the calls simply do nothing and the save stays in the browser.
 */
const KEY = 'tree-chopper-save';
const web = location.protocol.startsWith('http');
const onSite = /crazygames/i.test(location.hostname), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));

class CrazySdk {
  constructor() { this.api = null; this.playing = false; this.muted = false; this.busy = false; this.onMute = null; this.ready = this.init(); }

  async init() {
    if (!web) return false;
    try {
      for (let i = 0; i < 80 && !window.CrazyGames?.SDK; i++) await nap(100);
      const api = window.CrazyGames?.SDK;
      if (!api) return false;
      await api.init();
      // On every other website the SDK reports "disabled" and all of its methods throw.
      if (!['crazygames', 'local'].includes(api.environment)) return false;
      this.api = api;
      this.call(() => api.game.loadingStart());
      const mute = (s) => { this.muted = !!s?.muteAudio; this.onMute?.(this.muted); };
      mute(this.call(() => api.game.settings));
      this.call(() => api.game.addSettingsChangeListener(mute));
      return true;
    } catch (e) { console.warn('CrazyGames SDK not available', e); return false; }
  }

  /** Waits for the SDK, but never so long that the player notices it. */
  async wait() { return Promise.race([this.ready, nap(onSite ? 8000 : local ? 2500 : window.top !== window ? 1500 : 0).then(() => false)]); }

  /** An SDK problem must never stop the game. */
  call(fn) { if (!this.api) return undefined; try { const r = fn(); r?.catch?.(() => {}); return r; } catch (e) { console.warn('CrazyGames SDK', e?.code || e); return undefined; } }

  /** "mobile", "tablet", "desktop", or null when nobody knows. */
  get device() { return this.call(() => this.api.user.systemInfo?.device?.type) || null; }

  loaded() { this.call(() => this.api.game.loadingStop()); }

  /** Tells CrazyGames when somebody really plays and when a menu is open. */
  play(on) { if (!this.api || this.playing === on) return; this.playing = on; this.call(() => (on ? this.api.game.gameplayStart() : this.api.game.gameplayStop())); }

  /** Confetti on the website. Only for rare moments. */
  happy() { this.call(() => this.api.game.happytime()); }

  /** A video between two worlds. Resolves when the game may go on, also when there was no video. */
  midgame(pause) {
    if (!this.api || this.busy) return Promise.resolve(false);
    this.busy = true; this.play(false);
    return new Promise((ok) => {
      let shown = false;
      const done = () => { if (!this.busy) return; this.busy = false; if (shown) pause(false); ok(shown); };
      try { this.api.ad.requestAd('midgame', { adStarted: () => { shown = true; pause(true); }, adFinished: done, adError: done }); } catch { done(); }
      // If the SDK never answers the player goes on anyway.
      setTimeout(() => { if (!shown) done(); }, 4000);
    });
  }

  // ---------------------------------------------------------------- progress
  load() {
    let s = null;
    if (this.api) { try { s = this.api.data.getItem(KEY); this.cloud = true; } catch (e) { this.cloud = false; console.warn('Data module is off', e?.code || ''); } }
    if (!s) { try { s = localStorage.getItem(KEY); } catch { /* private window */ } }
    return s;
  }

  save(text) {
    if (this.cloud) { try { this.api.data.setItem(KEY, text); return; } catch { this.cloud = false; } }
    try { localStorage.setItem(KEY, text); } catch { /* private window: play without saving */ }
  }
}

export const sdk = new CrazySdk();
