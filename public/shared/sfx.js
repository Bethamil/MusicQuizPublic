// Alle jingles en effecten worden live gesynthetiseerd; geen samples, geen rechten.
export const ctx = new (window.AudioContext || window.webkitAudioContext)();
const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
export const master = ctx.createGain(); master.connect(comp);
const fx = ctx.createGain(); fx.gain.value = .55; fx.connect(master);
export const analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .75; master.connect(analyser);
const bins = new Uint8Array(analyser.frequencyBinCount);
export const level = () => { analyser.getByteFrequencyData(bins); let s = 0; for (let i = 1; i < 24; i++) s += bins[i]; return s / 23 / 255; };

const noise = (() => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
const hz = n => 440 * 2 ** ((n - 69) / 12);
function env(t, a, peak, d, out = fx) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; }
function osc(type, f, t, d, g, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(g); o.start(t); o.stop(t + d + .1); return o; }
function hiss(t, d, peak, type, f, to, out) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const q = ctx.createBiquadFilter(); q.type = type; q.Q.value = 1.2; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(q); q.connect(env(t, .004, peak, d, out)); s.start(t); s.stop(t + d + .1); }

const kick = (t, o) => osc('sine', 150, t, .28, env(t, .002, 1, .3, o), 42);
const snare = (t, o) => { hiss(t, .16, .5, 'highpass', 1500, null, o); osc('triangle', 210, t, .1, env(t, .002, .4, .1, o), 130); };
const hat = (t, o, p = .14) => hiss(t, .045, p, 'highpass', 8000, null, o);
const bass = (t, n, d, o) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(160, t + d); f.connect(env(t, .005, .5, d, o)); osc('sawtooth', hz(n), t, d, f); };
const brass = (t, notes, d, o, p = .16) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(4200, t + .06); f.frequency.exponentialRampToValueAtTime(900, t + d); f.connect(env(t, .012, p, d, o)); for (const n of notes) for (const c of [-7, 7]) { const x = osc('sawtooth', hz(n), t, d, f); x.detune.value = c; } };
const bell = (t, n, d = .5, p = .22) => { osc('sine', hz(n), t, d, env(t, .003, p, d)); osc('sine', hz(n) * 2.76, t, d * .4, env(t, .002, p * .35, d * .4)); };

export const sfx = {
  whoosh: () => { const t = ctx.currentTime; hiss(t, .45, .35, 'bandpass', 300, 5200); },
  join: () => { const t = ctx.currentTime, n = [72, 74, 76, 79, 81][Math.random() * 5 | 0]; bell(t, n, .3); bell(t + .08, n + 7, .4); },
  answered: () => { const t = ctx.currentTime; osc('square', 620, t, .05, env(t, .002, .1, .06)); bell(t + .02, 88, .15, .1); },
  tick: () => { const t = ctx.currentTime; osc('square', 1400, t, .03, env(t, .001, .16, .035)); },
  needle: () => { const t = ctx.currentTime; osc('sine', 90, t, .14, env(t, .002, .7, .14), 50); for (let i = 0; i < 9; i++) hiss(t + .1 + Math.random() * .8, .012, .22, 'highpass', 3000); },
  scratch: () => { const t = ctx.currentTime; hiss(t, .13, .6, 'bandpass', 700, 3600); hiss(t + .15, .16, .6, 'bandpass', 3400, 500); },
  lock: () => { const t = ctx.currentTime; kick(t, fx); brass(t, [43, 50], .5, fx, .2); },
  flip: () => { const t = ctx.currentTime; hiss(t, .1, .3, 'bandpass', 1200, 4000); bell(t + .1, 84, .3, .14); },
  good: () => { const t = ctx.currentTime; brass(t, [60, 64, 67], .16, fx); brass(t + .16, [65, 69, 72], .16, fx); brass(t + .32, [67, 71, 74, 79], .9, fx, .2); kick(t, fx); snare(t + .32, fx); [84, 88, 91, 96].forEach((n, i) => bell(t + .34 + i * .07, n, .5, .12)); },
  wrong: () => { const t = ctx.currentTime; brass(t, [48, 49], .28, fx, .25); brass(t + .3, [44, 45], .6, fx, .25); },
  buzz: () => { const t = ctx.currentTime; kick(t, fx); brass(t, [55, 62, 67], .12, fx, .3); brass(t + .13, [62, 67, 74], .6, fx, .3); },
  score: () => { const t = ctx.currentTime; for (let i = 0; i < 8; i++) bell(t + i * .06, 72 + [0, 2, 4, 7, 9, 12, 14, 16][i], .2, .09); },
  slam: (i = 0) => { const t = ctx.currentTime; kick(t, fx); snare(t, fx); brass(t, [48 + i * 2, 55 + i * 2, 60 + i * 2, 64 + i * 2], .3, fx, .2); },
  roll: (d = 2) => { const t = ctx.currentTime; for (let x = 0; x < d; x += .042) hiss(t + x, .05, .08 + .28 * x / d, 'bandpass', 420); setTimeout(() => hiss(ctx.currentTime, 1.4, .5, 'highpass', 5000), d * 1000); },
  bumper: () => { // vier maten op 126 bpm
    const t = ctx.currentTime + .02, b = 60 / 126;
    for (let i = 0; i < 8; i++) { kick(t + i * b, fx); if (i % 2) snare(t + i * b, fx); hat(t + (i + .5) * b, fx, .2); }
    [[0, 48], [.75, 48], [1.5, 51], [2, 53], [2.75, 53], [3.5, 55], [4, 48], [4.75, 48], [5.5, 58], [6, 55]].forEach(([x, n]) => bass(t + x * b, n - 12, b * .7, fx));
    brass(t, [60, 63, 67], b * .5, fx); brass(t + 1.5 * b, [60, 63, 67], b * .5, fx); brass(t + 2 * b, [65, 68, 72], b, fx);
    brass(t + 4 * b, [60, 63, 67], b * .5, fx); brass(t + 5.5 * b, [62, 65, 70], b * .5, fx); brass(t + 6 * b, [63, 67, 70, 75], b * 2.4, fx, .2);
    hiss(t + 6 * b, 1.6, .4, 'highpass', 4500);
  },
};

/** Doorlopende muziekjes: 'lobby' (funk), 'denk' (spanning). Geeft een stop-functie terug. */
export function loop(kind) {
  const out = ctx.createGain(); out.gain.value = 0; out.gain.linearRampToValueAtTime(kind === 'lobby' ? .26 : .34, ctx.currentTime + 1); out.connect(master);
  const s16 = 60 / (kind === 'lobby' ? 104 : 92) / 4; let step = 0, at = ctx.currentTime + .1;
  const CH = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64]], ROOT = [33, 38, 31, 36];
  const play = (i, t) => {
    const bar = (i >> 4) % 4, s = i % 16, r = ROOT[bar];
    if (kind === 'lobby') {
      if ([0, 7, 10].includes(s)) kick(t, out); if (s === 4 || s === 12) snare(t, out); if (s % 2 === 0 || s === 15) hat(t, out, s % 4 === 2 ? .2 : .1);
      const b = { 0: 0, 3: 12, 6: 10, 7: 12, 10: 0, 13: 7, 14: 10 }[s]; if (b !== undefined) bass(t, r + b, s16 * 1.7, out);
      if (s === 2 || s === 5 || s === 11) brass(t, CH[bar].map(n => n + 12), s16 * 1.1, out, .06);
    } else {
      if (s === 0 || s === 8) kick(t, out); if (s % 4 === 2) hat(t, out, .12);
      if (s % 4 === 0) bass(t, 36 + [0, 0, 1, 1][bar], s16 * 2.4, out);
      if (s % 2 === 0) { const n = 72 + [0, 3, 7, 10, 7, 3, 1, 0][s / 2]; osc('triangle', hz(n), t, .12, env(t, .004, .13, .14, out)); }
    }
  };
  const id = setInterval(() => { while (at < ctx.currentTime + .15) { play(step++, at); at += s16; } if (at < ctx.currentTime - 1) at = ctx.currentTime; }, 40);
  return () => { clearInterval(id); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => out.disconnect(), 1200); };
}

// ---- fragmenten: draaien als een echte plaat, dus ook afremmen, achteruit en op het verkeerde toerental
const buffers = new Map();
/** Haalt een fragment alvast op. Uitpakken doen we pas bij het afspelen: uitgepakt is elk fragment ruim 10 MB. */
export const load = url => { if (!buffers.has(url)) buffers.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { buffers.delete(url); throw e; })); return buffers.get(url); };
const unpack = async url => ctx.decodeAudioData((await load(url)).slice(0));
const flip = b => { const o = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) o.getChannelData(c).set(b.getChannelData(c).slice().reverse()); return o; };

/** Oude platen zijn veel zachter gemasterd dan nieuwe. Achter elkaar moeten ze even hard klinken, anders valt de zachte weg. Alleen het stuk dat we horen telt. */
const gelijk = (b, sec) => { const d = b.getChannelData(0), eind = Math.min(d.length, sec * b.sampleRate); let s = 0, n = 0; for (let i = 0; i < eind; i += 50) { s += d[i] * d[i]; n++; } return Math.max(.5, Math.min(1.8, .16 / (Math.sqrt(s / n) || 1))); };

export class Deck {
  constructor() { this.gain = ctx.createGain(); this.gain.connect(master); this.src = null; this.vol = .95; this.maat = 1; this.turn = 0; this.held = this.still = false; this.due = null; }
  /** Harder of zachter; geldt ook voor wat hierna start. */
  volume(v, d = .4) { this.vol = v; if (!this.src || this.held || this.still) return; this.gain.gain.cancelScheduledValues(ctx.currentTime); this.gain.gain.setTargetAtTime(v * this.maat, ctx.currentTime, d); }
  start(buffer, rate, loopIt, maat = 1) {
    this.maat = maat;
    this.src?.stop(); const s = this.src = ctx.createBufferSource(), t = ctx.currentTime, g = this.gain.gain; s.buffer = buffer; s.loop = loopIt; this.rate = rate; this.still = false;
    s.connect(this.gain); g.cancelScheduledValues(t); g.setValueAtTime(.0001, t);
    if (this.held) s.playbackRate.value = .0001; // geladen tijdens een pauze: stil klaarliggen tot die voorbij is
    else { s.playbackRate.setValueAtTime(rate * .3, t); s.playbackRate.linearRampToValueAtTime(rate, t + .35); g.linearRampToValueAtTime(this.vol * maat, t + .15); }
    s.start();
  }
  async single(url, { rate = 1, reverse = false } = {}) { const me = ++this.turn, b = await unpack(url); if (me === this.turn) this.start(reverse ? flip(b) : b, rate, true); }
  async medley(urls, each, onTrack) {
    const me = ++this.turn, bs = await Promise.all(urls.map(unpack)); if (me !== this.turn) return; const maten = bs.map(b => gelijk(b, each)); let i = 0;
    const go = () => { this.start(bs[i % bs.length], 1, false, maten[i % bs.length]); onTrack?.(i % bs.length); i++; this.plan(go, each * 1000); };
    go();
  }
  /** Volgend fragment; wacht mee zolang de plaat stilstaat. */
  plan(fn, ms) { clearTimeout(this.timer); this.due = { fn, ms, from: performance.now() }; if (!this.held && !this.still) this.timer = setTimeout(fn, ms); }
  slow(d) {
    if (this.due) { clearTimeout(this.timer); this.due.ms = Math.max(0, this.due.ms - (performance.now() - this.due.from)); this.due.from = performance.now(); }
    const s = this.src, t = ctx.currentTime; if (!s) return; s.playbackRate.cancelScheduledValues(t); s.playbackRate.setValueAtTime(s.playbackRate.value, t); s.playbackRate.linearRampToValueAtTime(.0001, t + d); this.gain.gain.cancelScheduledValues(t); this.gain.gain.setTargetAtTime(0, t + d * .75, .06);
  }
  go() {
    if (this.due) this.plan(this.due.fn, this.due.ms);
    const s = this.src, t = ctx.currentTime; if (!s) return; s.playbackRate.cancelScheduledValues(t); s.playbackRate.setValueAtTime(.05, t); s.playbackRate.linearRampToValueAtTime(this.rate, t + .45); this.gain.gain.cancelScheduledValues(t); this.gain.gain.setTargetAtTime(this.vol * this.maat, t, .08);
  }
  /** Iemand drukt: de plaat remt af. */
  brake() { if (this.still) return; if (!this.held) this.slow(.7); this.still = true; }
  resume() { if (!this.still) return; this.still = false; if (!this.held) this.go(); }
  /** Pauze van de quizmaster; geldt ook voor wat nog aan het laden is. */
  hold(on) { if (on === this.held) return; if (on && !this.still) this.slow(.7); this.held = on; if (!on && !this.still) this.go(); }
  stop() { this.turn++; clearTimeout(this.timer); this.due = null; const s = this.src; if (s) { if (!this.held && !this.still) this.slow(.5); this.src = null; setTimeout(() => { try { s.stop(); } catch {} }, 1100); } this.still = false; }
}
