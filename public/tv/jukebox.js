// Speelt een heel nummer van YouTube, zonder beeld. Aan het eind begint het opnieuw.
import { api } from './tube.js';

export class Jukebox {
  constructor(id) {
    this.turn = 0; this.on = null; this.held = false;
    this.ready = api.then(() => new Promise(ok => { this.p = new YT.Player(id, { width: 320, height: 200, playerVars: { controls: 0, disablekb: 1, playsinline: 1, origin: location.origin }, events: {
      onReady: ok,
      onStateChange: e => { if (!this.on) return; if (e.data === 0) { this.p.seekTo(0, true); this.p.playVideo(); } if (e.data === 1 && this.held) this.p.pauseVideo(); },
      onError: e => { console.warn('YouTube', this.on, 'fout ' + e.data); this.fail(); },
    } }); }));
  }
  /** at = beginseconde; lost() wordt aangeroepen als YouTube niet start of onderweg stilvalt. */
  play(yt, { at = 0, vol = 100, lost } = {}) {
    const me = ++this.turn; this.on = yt; this.lost = lost; this.vol = vol; this.fade?.kill();
    let pos = null, seen = performance.now() + 6000; clearInterval(this.watch); // de eerste keer mag laden langer duren
    this.ready.then(() => { if (me !== this.turn) return; this.p.unMute(); this.p.setVolume(0); this.p.loadVideoById({ videoId: yt, startSeconds: at }); this.volume(this.vol, .6); });
    this.watch = setInterval(() => {
      const t = this.p?.getPlayerState?.() === 1 ? this.p.getCurrentTime() : null, now = performance.now();
      if (this.held || (t !== null && t !== pos)) { pos = t; seen = Math.max(seen, now); if (t !== null) seen = now; } else if (now - seen > 2500) this.fail();
    }, 200);
  }
  volume(v, d = .4) {
    this.vol = v; this.fade?.kill(); if (!this.p?.setVolume) return;
    const o = { v: this.p.getVolume() ?? 0 }; this.fade = gsap.to(o, { v, duration: d, ease: 'none', onUpdate: () => this.p.setVolume(o.v) });
  }
  hold(on) { this.held = on; if (!this.on) return; try { on ? this.p.pauseVideo() : this.p.playVideo(); } catch {} }
  stop() {
    if (!this.on) return; this.on = this.lost = null; const me = ++this.turn; clearInterval(this.watch); this.volume(0, .35);
    this.fade?.eventCallback('onComplete', () => { if (me === this.turn) this.p.pauseVideo(); });
  }
  fail() { const f = this.lost; this.stop(); f?.(); }
}
