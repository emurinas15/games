/* Bamboo Physio game kit — shared pieces for the Head Balance games.
   Sound (music, ambience, effects, mute), sticker drawing helpers, cartoon kid,
   playroom backgrounds and on-device face tracking. Nothing is recorded or sent. */

import { STYLES, styleNotes } from './songs.js';
export const INK = '#2b2118';
export const $ = id => document.getElementById(id);
export const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ======================= SOUND ======================= */
export const S = {
  AC: null, BUS: {},
  soundOn: LS.get('bp-sound', '1') === '1',
  musicOn: LS.get('bp-music', '1') === '1',
  sfxOn: LS.get('bp-sfx', '1') === '1',
  ambOn: LS.get('bp-amb', '0') === '1',
  track: 'pond', amb: 'pond', bpm: () => 84,
  mu: { on: false, timer: null, step: 0, next: 0 }, ambNode: null
};

export function audio() {
  if (!S.AC) { try { S.AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (!S.BUS.master) { makeBuses(S.AC); loadSamples(S.AC, SONG_NOTES[S.track] || (STYLES[S.track] ? styleNotes(S.track) : {})); }
  if (S.AC.state === 'suspended') S.AC.resume();
  return S.AC;
}
/* 2 Dec (Edgar): games started silent — the sound engine was first made after the camera loaded (outside the tap), and phones
   keep such sound blocked until the next tap (that was the 🔊 button). Now the very first tap anywhere unlocks the sound. */
(function unlockOnFirstTap() {
  const evs = ['pointerdown', 'touchend', 'keydown', 'click'];
  const go = () => { const a = audio(); if (!a) return;
    try { const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0); } catch (e) {}   // iPhone needs a sound started inside the tap
    if (a.state === 'running') evs.forEach(e => document.removeEventListener(e, go, true));
    else a.resume().then(() => { if (a.state === 'running') evs.forEach(e => document.removeEventListener(e, go, true)); }).catch(() => {}); };
  evs.forEach(e => document.addEventListener(e, go, true));
})();
function makeBuses(a) {
  const B = S.BUS;
  B.master = a.createGain(); B.master.connect(a.destination);
  for (const k of ['sfx', 'music', 'amb']) { B[k] = a.createGain(); B[k].connect(B.master); }
  B.rev = a.createConvolver();
  const len = a.sampleRate * 1.8, b = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  B.rev.buffer = b; const rg = a.createGain(); rg.gain.value = .28; B.rev.connect(rg); rg.connect(B.music);
  applyGains(true);
}
export function applyGains(now) {
  const a = S.AC, B = S.BUS; if (!a || !B.master) return; const t = a.currentTime;
  const set = (n, v) => { n.gain.cancelScheduledValues(t); if (now) n.gain.setValueAtTime(v, t); else n.gain.setTargetAtTime(v, t, .08); };
  set(B.master, S.soundOn ? 1 : 0); set(B.sfx, S.sfxOn ? 1 : 0); set(B.music, S.musicOn ? .205 * (S.musicVol ?? 1) * (S.musicK ?? 1) : 0); set(B.amb, S.ambOn ? .6 * (S.ambVol ?? 1) * (S.ambK ?? 1) : 0);
}
document.addEventListener('visibilitychange', () => { if (!S.AC) return; if (document.hidden) S.AC.suspend(); else if (S.mu.on) S.AC.resume(); });

/* simple effect voice */
export function tone({ f0 = 440, f1 = f0, dur = .15, type = 'sine', vol = .25, at = 0, filter = null, q = 1 }) {
  const a = S.AC; if (!a) return; const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (filter) { const bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = filter; bf.Q.value = q; o.connect(bf); node = bf; }
  node.connect(g); g.connect(S.BUS.sfx); o.start(t); o.stop(t + dur + .02);
}
export function noise({ dur = .25, freq = 900, vol = .3, type = 'lowpass', at = 0 }) {
  const a = S.AC; if (!a) return; const t = a.currentTime + at;
  const n = a.sampleRate * dur, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(S.BUS.sfx); s.start(t);
}
export const SFX = {
  tick() { tone({ f0: 660, dur: .1, type: 'triangle', vol: .2 }); },
  go() { tone({ f0: 990, dur: .25, type: 'triangle', vol: .24 }); },
  star() { tone({ f0: 880, dur: .18, type: 'triangle', vol: .22 }); tone({ f0: 1320, dur: .3, type: 'triangle', vol: .2, at: .1 }); },
  chime() { [1047, 1319, 1568, 2093].forEach((f, i) => tone({ f0: f, dur: .5, type: 'sine', vol: .14, at: i * .08 })); },
  poof() { noise({ dur: .25, freq: 900, vol: .35 }); },
  boing() { tone({ f0: 180, f1: 520, dur: .22, vol: .25 }); },
  tink(p = 1) { tone({ f0: 2400 * p, dur: .09, type: 'sine', vol: .12 }); tone({ f0: 3600 * p, dur: .05, type: 'sine', vol: .06 }); },
  plunk() { tone({ f0: 500, f1: 1400, dur: .08, vol: .2 }); tone({ f0: 300, f1: 160, dur: .35, vol: .16, at: .06 }); },
  buzz() { tone({ f0: 210, f1: 230, dur: .5, type: 'sawtooth', vol: .07, filter: 600, q: 2 }); },
  sparkle() { [1568, 2093, 2637].forEach((f, i) => tone({ f0: f, dur: .25, type: 'sine', vol: .08, at: i * .06 })); }
};

/* ---- real acoustic instrument samples (FluidR3_GM soundfont, CC BY 3.0) ----
   One normalized mp3 per note in shared/sounds/<instrument>/<note>.mp3. Falls back to synth if missing. */
const SAMPLE_BASE = new URL('./sounds/', import.meta.url);
const NOTE = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const noteName = m => NOTE[m % 12] + (Math.floor(m / 12) - 1);
const sampleCache = new WeakMap();
export function loadSamples(ac, list) {
  let c = sampleCache.get(ac); if (!c) { c = {}; sampleCache.set(ac, c); }
  const jobs = [];
  for (const [inst, notes] of Object.entries(list)) for (const m of new Set(notes)) {
    const k = inst + m; if (k in c) continue; c[k] = null;
    jobs.push(fetch(new URL(inst + '/' + noteName(m) + '.mp3', SAMPLE_BASE)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej))).then(buf => { c[k] = buf; }).catch(() => {}));
  }
  return Promise.all(jobs);
}
/* plays a note if its sample is loaded; returns the gain node (so callers can add reverb) or null */
export function playSample(ac, inst, m, t, v, dest, len = 2.2, rate = 1) {
  const c = sampleCache.get(ac), buf = c && c[inst + m]; if (!buf) return null;
  const s = ac.createBufferSource(); s.buffer = buf; if (rate !== 1) s.playbackRate.value = rate; const g = ac.createGain();
  g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0.0001, t + len, .12);
  s.connect(g); g.connect(dest); s.start(t); s.stop(t + len + .8); return g;
}
export const SONG_NOTES = {
  pond: { marimba: [76,79,72,74,81,77,71], acoustic_guitar_nylon: [60,64,67,57,53,55,59,62], acoustic_bass: [48,45,41,43] },
  night: { kalimba: [79,76,72,74,77,81,84,83,86,88], celesta: [76,74,77,71,72,69,67], acoustic_bass: [48,50,43,41] }
};
function sampled(inst, m, t, v, wet) {
  const g = playSample(S.AC, inst, m, t, v / .7, S.BUS.music); if (!g) return false;
  if (wet) { const w = S.AC.createGain(); w.gain.value = wet; g.connect(w); w.connect(S.BUS.rev); }
  return true;
}

/* ---- music: acoustic loops (sampled, synth fallback), tempo set by the game ---- */
const mhz = m => 440 * Math.pow(2, (m - 69) / 12);
function mOut(node, wet, bus) { node.connect(bus || S.BUS.music); if (wet) { const g = S.AC.createGain(); g.gain.value = wet; node.connect(g); g.connect(S.BUS.rev); } }
function mEnv(t, a, d, p) { const g = S.AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
function mOsc(type, f, t, dur) { const o = S.AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + .05); return o; }
function marimba(m, t, v) { if (sampled('marimba', m, t, v, .3)) return; const f = mhz(m); const g1 = mEnv(t, .004, .7, v); mOsc('sine', f, t, .75).connect(g1); mOut(g1, .3); const g2 = mEnv(t, .002, .07, v * .35); mOsc('sine', f * 3.93, t, .1).connect(g2); mOut(g2, .1); }
function uke(m, t, v) { if (sampled('acoustic_guitar_nylon', m, t, v * 1.3, .25)) return; const lp = S.AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; const g = mEnv(t, .003, .45, v); mOsc('triangle', mhz(m), t, .5).connect(lp); lp.connect(g); mOut(g, .25); }
function bass(m, t, v, d = .5) { if (sampled('acoustic_bass', m, t, v * 1.2, .1)) return; const g = mEnv(t, .01, d, v); mOsc('sine', mhz(m), t, d + .05).connect(g); mOut(g, .1); }
function celesta(m, t, v) { if (sampled('celesta', m, t, v * 1.4, .5)) return; const f = mhz(m); const g1 = mEnv(t, .003, 1.6, v); mOsc('sine', f, t, 1.7).connect(g1); mOut(g1, .55); const g2 = mEnv(t, .002, .35, v * .35); mOsc('sine', f * 2, t, .4).connect(g2); mOut(g2, .4); }
function kalimba(m, t, v) { if (sampled('kalimba', m, t, v, .45)) return; const f = mhz(m); const g1 = mEnv(t, .002, 1.1, v); mOsc('sine', f, t, 1.2).connect(g1); mOut(g1, .5); const g2 = mEnv(t, .001, .12, v * .4); mOsc('sine', f * 5.4, t, .15).connect(g2); mOut(g2, .2); }
function plip(t, v, bus) { const a = S.AC, o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1500, t + .06); const g = mEnv(t, .001, .08, v); o.connect(g); mOut(g, bus ? 0 : .45, bus); o.start(t); o.stop(t + .12); }
const _ = null;
const TRACKS = {
  /* Pond Stroll: ukulele + marimba + water plip */
  pond: { spb: 2, len: 32,
    mel: [76,_,79,76,72,_,74,76, 81,_,79,76,72,_,_,_, 77,_,81,77,72,_,74,77, 79,_,77,74,71,_,74,_],
    chords: [[60,64,67],[57,60,64],[53,57,60],[55,59,62]], roots: [48,45,41,43],
    play(s, t) { const b = Math.floor(s / 8), i = s % 8;
      if (this.mel[s]) marimba(this.mel[s], t, .28);
      if ([0,3,4,6].includes(i)) this.chords[b].forEach((n, k) => uke(n, t + k * .018, .07));
      if (i === 0 || i === 4) bass(this.roots[b], t, .22);
      if (i === 2 || i === 6) plip(t, .05); } },
  /* Firefly Waltz: kalimba + celesta, slow 3/4 */
  night: { spb: 2, len: 48,
    mel: [79,_,76,_,72,_, 74,_,77,_,81,_, 79,_,76,_,74,_, 72,_,_,_,_,_,
          76,_,79,_,84,_, 83,_,79,_,74,_, 77,_,76,_,74,_, 72,_,_,_,_,_],
    chords: [[60,64],[62,65],[60,64],[59,62],[60,64],[59,62],[57,60],[55,60]],
    roots: [48,50,48,43,48,43,41,48],
    play(s, t) { const b = Math.floor(s / 6), i = s % 6;
      if (this.mel[s]) kalimba(this.mel[s], t, .22);
      if (i === 0) bass(this.roots[b], t, .18, 1.0);
      if (i === 2 || i === 4) this.chords[b].forEach(n => celesta(n + 12, t, .035)); } }
};
/* little spider effects that can sit inside a music arrangement (and be played on their own) */
export const SPIDER_FX = {
  // eight tiny leg taps running past, left to right
  '~skitter'(t, v, bus) { const a = S.AC;
    for (let k = 0; k < 8; k++) { const tt = t + k * .045 + (k % 2) * .012, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'square'; o.frequency.setValueAtTime(1700 + (k % 3) * 260, tt); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 4;
      g.gain.setValueAtTime(.0001, tt); g.gain.exponentialRampToValueAtTime(.09 * v, tt + .003); g.gain.exponentialRampToValueAtTime(.0001, tt + .03);
      const pn = a.createStereoPanner ? a.createStereoPanner() : null; o.connect(f); f.connect(g);
      if (pn) { pn.pan.value = -.8 + k * .22; g.connect(pn); pn.connect(bus); } else g.connect(bus); o.start(tt); o.stop(tt + .04); } },
  // a plucked, boingy web thread
  '~twang'(t, v, bus) { const a = S.AC, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(196, t + .5);
    o2.type = 'sine'; o2.frequency.value = 6; const d = a.createGain(); d.gain.value = 14; o2.connect(d); d.connect(o.frequency);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(500, t + .6);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .8);
    o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o2.start(t); o.stop(t + .85); o2.stop(t + .85); },
  // a slow creaky door / old floorboard
  '~creak'(t, v, bus) { const a = S.AC, o = a.createOscillator(), g = a.createGain(), bp = a.createBiquadFilter(), am = a.createOscillator(), ad = a.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(140, t + .7); o.frequency.linearRampToValueAtTime(110, t + 1.1);
    am.type = 'square'; am.frequency.setValueAtTime(18, t); am.frequency.linearRampToValueAtTime(30, t + 1.1); ad.gain.value = .5;
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 5;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07 * v, t + .15); g.gain.setValueAtTime(.07 * v, t + .9); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2);
    const mod = a.createGain(); mod.gain.value = .5; am.connect(ad); ad.connect(mod.gain);
    o.connect(bp); bp.connect(mod); mod.connect(g); g.connect(bus); o.start(t); am.start(t); o.stop(t + 1.25); am.stop(t + 1.25); },
  // soft jazz brush
  '~brush'(t, v, bus) { const a = S.AC, n = a.sampleRate * .16, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * Math.min(1, i / (n * .15));
    const src = a.createBufferSource(); src.buffer = b; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
    const g = a.createGain(); g.gain.value = .35 * v; src.connect(f); f.connect(g); g.connect(bus); src.start(t); }
};
/* small synth rock kit (Floor Is Lava rock and roll) */
function noiseBuf(a, dur, shape) { const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, shape); const s = a.createBufferSource(); s.buffer = b; return s; }
/* ---- LIVE CONCERT mode (19 Nov, Floor Is Lava: Edgar "make it sound like a live concert, it's very flat").
   A style with live:true gets: a big arena echo (2.8 s, 25 ms pre-delay, darker tail) on everything — guitar amps,
   drums, bass, voices — plus crowd sounds: '~crowd' (murmuring crowd bed, m = seconds), '~cheer' (crowd roar swell
   with whistles), '~clap' (a crowd clapping on the beat). */
let LIVE = false;
function hall() { const B = S.BUS, a = S.AC; if (B.hall) return B.hall;
  const len = Math.floor(a.sampleRate * 2.8), pre = Math.floor(a.sampleRate * .025), b = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0;
    for (let i = pre; i < len; i++) { const k = (i - pre) / (len - pre), cut = .55 - .45 * k;   // darker as it fades, like a big room
      lp += ((Math.random() * 2 - 1) - lp) * cut; d[i] = lp * Math.pow(1 - k, 2.2) * (i < pre + 600 ? (i - pre) / 600 : 1); } }
  const cv = a.createConvolver(); cv.buffer = b; const g = a.createGain(); g.gain.value = .55; cv.connect(g); g.connect(B.music);
  return (B.hall = cv); }
function liveBus() { const B = S.BUS, a = S.AC; if (B.live) return B.live;
  const g = a.createGain(); g.connect(B.music); const w = a.createGain(); w.gain.value = .38; g.connect(w); w.connect(hall()); return (B.live = g); }
let CROWD = null;
function crowdBuf(a) { if (CROWD) return CROWD;   // 6 s of stereo crowd murmur: noise shaped by many overlapping voice-rate wobbles
  const n = a.sampleRate * 6, b = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), V = [];
    for (let j = 0; j < 14; j++) V.push({ r: 2.5 + Math.random() * 6, p: Math.random() * 7, r2: .3 + Math.random() * .8 });
    for (let i = 0; i < n; i++) { const t = i / a.sampleRate; let e = 0;
      for (const v of V) e += Math.max(0, Math.sin(t * v.r * 6.283 + v.p)) * (.6 + .4 * Math.sin(t * v.r2 * 6.283 + v.p * 2));
      d[i] = (Math.random() * 2 - 1) * (.25 + e / 14) * Math.min(1, i / 2000, (n - i) / 2000); } }
  return (CROWD = b); }
function crowdVoice(a, t, dur, v, bus, shape) {   // shape(k) 0..1 over the duration
  const s = a.createBufferSource(); s.buffer = crowdBuf(a); const hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), pk = a.createBiquadFilter(), g = a.createGain();
  hp.type = 'highpass'; hp.frequency.value = 280; lp.type = 'lowpass'; lp.frequency.value = 2600; pk.type = 'peaking'; pk.frequency.value = 900; pk.gain.value = 5;
  g.gain.setValueAtTime(.0001, t); for (let i = 1; i <= 12; i++) g.gain.linearRampToValueAtTime(Math.max(.0001, v * shape(i / 12)), t + dur * i / 12);
  s.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(g); g.connect(bus); s.start(t, Math.random() * 3, dur + .1); }
const DRUM_FX = {
  '~crowd'(t, v, bus, m = 2.2) { crowdVoice(S.AC, t, m, .5 * v, bus, k => Math.min(1, k * 4, (1 - k) * 4)); },
  '~cheer'(t, v, bus) { const a = S.AC; crowdVoice(a, t, 3.2, 1.1 * v, bus, k => k < .15 ? k / .15 : Math.pow(1 - (k - .15) / .85, 1.6));
    for (let j = 0; j < 4; j++) { const t0 = t + .1 + Math.random() * 1.2, o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null;   // whistles
      o.type = 'sine'; const f = 1900 + Math.random() * 700; o.frequency.setValueAtTime(f * .8, t0); o.frequency.linearRampToValueAtTime(f * 1.15, t0 + .18); o.frequency.linearRampToValueAtTime(f, t0 + .6);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.05 * v, t0 + .05); g.gain.exponentialRampToValueAtTime(.0001, t0 + .65);
      o.connect(g); if (p) { p.pan.value = Math.random() * 1.6 - .8; g.connect(p); p.connect(bus); } else g.connect(bus); o.start(t0); o.stop(t0 + .7); } },
  '~clap'(t, v, bus) { const a = S.AC;   // a crowd clapping together, each hand a little early or late
    for (let j = 0; j < 14; j++) { const t0 = t + (Math.random() - .5) * .045, s = noiseBuf(a, .03, 6), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null;
      f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1400; f.Q.value = 1.1; g.gain.value = .16 * v * (.6 + Math.random() * .6);
      s.connect(f); f.connect(g); if (p) { p.pan.value = Math.random() * 1.8 - .9; g.connect(p); p.connect(bus); } else g.connect(bus); s.start(Math.max(a.currentTime, t0)); } },
  '~kick'(t, v, bus) { const a = S.AC, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .12);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .32);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + .35); },
  '~hat'(t, v, bus) { const a = S.AC, s = noiseBuf(a, .05, 4), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = .6 * v; s.connect(f); f.connect(g); g.connect(bus); s.start(t); },
  '~crash'(t, v, bus) { const a = S.AC, s = noiseBuf(a, 1.4, 2.5), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'highpass'; f.frequency.value = 5000; g.gain.value = .3 * v; s.connect(f); f.connect(g); g.connect(bus); s.start(t); },
  // 80s studio snare: short tone body + bright noise, with a roomy reverb send
  '~snare80'(t, v, bus) { const a = S.AC, o = a.createOscillator(), og = a.createGain(), s = noiseBuf(a, .2, 2.5), f = a.createBiquadFilter(), g = a.createGain(), w = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(170, t + .08);
    og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.35 * v, t + .003); og.gain.exponentialRampToValueAtTime(.0001, t + .12);
    f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = .6; g.gain.value = .55 * v; w.gain.value = .9;
    o.connect(og); og.connect(bus); s.connect(f); f.connect(g); g.connect(bus); og.connect(w); g.connect(w); w.connect(S.BUS.rev);
    o.start(t); o.stop(t + .15); s.start(t); },
  // rock tom (m = pitch in Hz)
  '~tom'(t, v, bus, hz = 160) { const a = S.AC, o = a.createOscillator(), g = a.createGain(), w = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz, t + .05);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .35);
    w.gain.value = .5; o.connect(g); g.connect(bus); g.connect(w); w.connect(S.BUS.rev); o.start(t); o.stop(t + .4); },
  // a round little bubble pop (m = pitch multiplier)
  // gentle tambourine (14 Nov): a little shake into one jingly hit — bright filtered noise with a few metallic ringing partials
  '~tamb'(t, v, bus) { const a = S.AC;
    const hit = (tt, vv, d) => { const s = noiseBuf(a, d, 3), hp = a.createBiquadFilter(), bp = a.createBiquadFilter(), g = a.createGain();
      hp.type = 'highpass'; hp.frequency.value = 5500; bp.type = 'peaking'; bp.frequency.value = 9500; bp.gain.value = 6; g.gain.value = vv;
      s.connect(hp); hp.connect(bp); bp.connect(g); g.connect(bus); const w = a.createGain(); w.gain.value = .3; g.connect(w); w.connect(S.BUS.rev); s.start(tt);
      for (const f of [5400, 7150, 8900, 11200]) { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = f * (1 + (Math.random() - .5) * .01);
        og.gain.setValueAtTime(.0001, tt); og.gain.exponentialRampToValueAtTime(vv * .035, tt + .003); og.gain.exponentialRampToValueAtTime(.0001, tt + d * 1.4);
        o.connect(og); og.connect(bus); o.start(tt); o.stop(tt + d * 1.5); } };
    hit(t - .07, .12 * v, .06); hit(t - .035, .18 * v, .06); hit(t, .5 * v, .22); },
  // soft cajon (14 Nov, Sprout folk): low wooden thump, and a gentle hand slap with a little snare buzz
  '~cajonB'(t, v, bus) { const a = S.AC, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(58, t + .12);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.7 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .26);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + .3);
    const s = noiseBuf(a, .05, 6), f = a.createBiquadFilter(), ng = a.createGain(); f.type = 'lowpass'; f.frequency.value = 900; ng.gain.value = .25 * v;
    s.connect(f); f.connect(ng); ng.connect(bus); s.start(t); },
  '~cajonS'(t, v, bus) { const a = S.AC, s = noiseBuf(a, .14, 5), f = a.createBiquadFilter(), g = a.createGain(), w = a.createGain();
    f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = .9; g.gain.value = .55 * v; w.gain.value = .25;
    s.connect(f); f.connect(g); g.connect(bus); g.connect(w); w.connect(S.BUS.rev); s.start(t);
    const o = a.createOscillator(), og = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(170, t + .05);
    og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.18 * v, t + .004); og.gain.exponentialRampToValueAtTime(.0001, t + .09);
    o.connect(og); og.connect(bus); o.start(t); o.stop(t + .1); },
  // Banana Head jungle (18 Nov): hand bongo (m = pitch in Hz) — quick pitch drop + a little skin slap
  '~bongo'(t, v, bus, hz = 300) { const a = S.AC, o = a.createOscillator(), g = a.createGain(), w = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.45, t); o.frequency.exponentialRampToValueAtTime(hz, t + .025);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42 * v, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + (hz > 250 ? .13 : .2));
    w.gain.value = .25; o.connect(g); g.connect(bus); g.connect(w); w.connect(S.BUS.rev); o.start(t); o.stop(t + .25);
    const s = noiseBuf(a, .025, 6), f = a.createBiquadFilter(), ng = a.createGain(); f.type = 'bandpass'; f.frequency.value = hz * 6; f.Q.value = 1.2; ng.gain.value = .18 * v;
    s.connect(f); f.connect(ng); ng.connect(bus); s.start(t); },
  // soft shaker: a short swell of bright seeds
  '~shaker'(t, v, bus) { const a = S.AC, n = Math.floor(a.sampleRate * .08), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.min(1, x / .3) * Math.pow(1 - x, 2); }
    const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'highpass'; f.frequency.value = 6500; g.gain.value = .16 * v;
    s.connect(f); f.connect(g); g.connect(bus); s.start(t); },
  // goofy slide whistle: whoop up, then a little droop down
  '~slidewhistle'(t, v, bus) { const a = S.AC, o = a.createOscillator(), g = a.createGain(), vib = a.createOscillator(), vd = a.createGain(), w = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1700, t + .32); o.frequency.exponentialRampToValueAtTime(1250, t + .42); o.frequency.exponentialRampToValueAtTime(760, t + .7);
    vib.frequency.value = 7; vd.gain.value = 18; vib.connect(vd); vd.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * v, t + .04); g.gain.setValueAtTime(.09 * v, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + .75);
    w.gain.value = .35; o.connect(g); g.connect(bus); g.connect(w); w.connect(S.BUS.rev); o.start(t); vib.start(t); o.stop(t + .8); vib.stop(t + .8);
    const s = noiseBuf(a, .7, 1), f = a.createBiquadFilter(), ng = a.createGain(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = .8;
    ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.025 * v, t + .05); ng.gain.exponentialRampToValueAtTime(.0001, t + .7);
    s.connect(f); f.connect(ng); ng.connect(bus); s.start(t); },
  // a playful monkey call, voiced (buzzy source through two vowel formants). m: 0 = 'hoo-hoo-hoo-ah-ah' hoot series,
  // 1 = happy cheer 'ooh-ooh-ah-ah-ah', 2 = curious 'ooh-ooh?'. Soft, rounded and a bit far away (reverb, no harsh screech).
  '~ape'(t, v, bus, kind = 0, pan = 0) { APE(t, v, bus, kind, pan); },
  '~bubble'(t, v, bus, p = 1) { const a = S.AC, o = a.createOscillator(), g = a.createGain(), w = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(380 * p, t); o.frequency.exponentialRampToValueAtTime(1300 * p, t + .07);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
    w.gain.value = .4; o.connect(g); g.connect(bus); g.connect(w); w.connect(S.BUS.rev); o.start(t); o.stop(t + .11);
    DRUM_FX['~hat'](t + .075, .12 * v, bus); }
};
/* one note of a styled arrangement (see songs.js): real sample, or a synth stand-in */
/* guitar amp for the rock track: drive (tanh waveshaper) -> cabinet filters -> music bus (stereo kept) */
const AMP_INST = { distortion_guitar: 1, overdriven_guitar: 1, electric_guitar_clean: 1 };
function amp(key) { const B = S.BUS, a = S.AC; B.amps = B.amps || {}; if (B.amps[key]) return B.amps[key];
  const C = AMP_CFG[key] || AMP_CFG.overdriven_guitar;
  const sh = a.createWaveShaper(), n = 2048, c = new Float32Array(n), k = C.k, as = C.asym || 0;
  // asym > 0: a little uneven clipping like a valve amp (warmer, less fizzy)
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, y = x + as * x * x; c[i] = Math.tanh(k * y) / Math.tanh(k) - as * .5 * Math.tanh(k * as) / Math.tanh(k); }
  sh.curve = c; sh.oversample = '4x';
  const hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), mid = a.createBiquadFilter(), post = a.createGain();
  hp.type = 'highpass'; hp.frequency.value = C.hp || 90; lp.type = 'lowpass'; lp.frequency.value = C.lp || 4800; lp.Q.value = .8;
  mid.type = 'peaking'; mid.frequency.value = C.midF || 1400; mid.gain.value = C.midG ?? 3; mid.Q.value = .9; post.gain.value = C.post;
  let last = lp;
  if (C.lp2) { const l2 = a.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = C.lp2; l2.Q.value = .5; lp.connect(l2); last = l2; }   // speaker-cab roll-off
  sh.connect(hp); hp.connect(mid); mid.connect(lp); last.connect(post); post.connect(B.music);
  const w = a.createGain(); w.gain.value = .12; post.connect(w); w.connect(B.rev);
  if (LIVE) { const hw = a.createGain(); hw.gain.value = .3; post.connect(hw); hw.connect(hall()); }   // a bit drier = punchier   // live: guitars fill the arena
  return (B.amps[key] = sh); }
/* amp settings per guitar sample. 19 Nov (Edgar: the Lava riff "doesn't even sound like a guitar — use AC/DC guitars"):
   the soundfont's overdriven guitar is already distorted, so the amp distorted it twice into a buzz. The AC/DC sound is
   a clean electric guitar into a Marshall turned up only to crunch: low gain, valve-like uneven clipping, strong mids,
   a speaker cabinet that cuts the fizz. That is 'electric_guitar_clean' here. */
const AMP_CFG = {
  // 19 Nov evening (Edgar: crunch was "metallic and flat" — "just a distortion guitar, punchy, AC/DC style"): the
  // soundfont distortion guitar is already distorted, so the amp only rounds it off (gentle soft-clip) and the cab
  // shapes it: tight lows, a warm mid push, no fizz.
  distortion_guitar: { k: 1.4, hp: 95, midF: 750, midG: 3, lp: 4600, lp2: 6500, post: .3 },
  overdriven_guitar: { k: 9, post: .1 },
  electric_guitar_clean: { k: 3.2, asym: .18, hp: 110, midF: 900, midG: 4.5, lp: 3800, lp2: 5200, post: .14 }
};
/* real-guitar feel (14 Nov, Sprout folk): each note a little off the grid and in loudness, a hair out of tune,
   strings spread across the stereo field, a new note on a string stops the one ringing on it (like a real string),
   and a 'wooden body' EQ (warm low-mids, a bit of presence, softer fizz) instead of the flat dry sample */
const HUMAN = { acoustic_guitar_steel: 1 };
function guitarBody() { const B = S.BUS, a = S.AC; if (B.gbody) return B.gbody;
  const lo = a.createBiquadFilter(); lo.type = 'peaking'; lo.frequency.value = 210; lo.Q.value = .9; lo.gain.value = 3.5;
  const box = a.createBiquadFilter(); box.type = 'peaking'; box.frequency.value = 520; box.Q.value = 1.2; box.gain.value = -2;
  const pr = a.createBiquadFilter(); pr.type = 'peaking'; pr.frequency.value = 3200; pr.Q.value = .8; pr.gain.value = 2.5;
  const hs = a.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 8500; hs.gain.value = -4;
  lo.connect(box); box.connect(pr); pr.connect(hs); hs.connect(B.music);
  const w = a.createGain(); w.gain.value = .32; hs.connect(w); w.connect(B.rev);   // a little room
  B.gbody = lo; return lo; }
const ringing = {};
function playEvent([inst, m, v, len, wet, delay, pan, str], t) {
  if (delay) t += delay;
  if (HUMAN[inst]) { const a = S.AC; t += (Math.random() - .5) * .012; v *= .86 + Math.random() * .28;
    let dest = guitarBody();
    if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan; p.connect(dest); dest = p; }
    const g = playSample(a, inst, m, Math.max(a.currentTime, t), v / .7, dest, len, Math.pow(2, (Math.random() - .5) * 8 / 1200));
    if (g) { if (str != null) { const k = inst + str, old = ringing[k];
        if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0.0001, t, .02); } ringing[k] = g; }
      if (wet) { const w = a.createGain(); w.gain.value = wet; g.connect(w); w.connect(S.BUS.rev); } return; } }
  if (AMP_INST[inst]) { const a = S.AC; let dest = amp(inst);
    if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan; p.connect(dest); dest = p; }
    if (playSample(a, inst, m, t, v / .7, dest, len)) return; }
  if (inst === '~snare') { const a = S.AC, n = a.sampleRate * .12, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const src = a.createBufferSource(); src.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .7;
    const g = a.createGain(); g.gain.value = v * 2; src.connect(f); f.connect(g); g.connect(S.BUS.music); src.start(t); return; }
  if (SPIDER_FX[inst]) { SPIDER_FX[inst](t, v, S.BUS.music); return; }
  if (DRUM_FX[inst]) { DRUM_FX[inst](t, v, LIVE ? liveBus() : S.BUS.music, m, pan); return; }
  const g = playSample(S.AC, inst, m, t, v / .7, LIVE ? liveBus() : S.BUS.music, len);
  if (g) { if (wet) { const w = S.AC.createGain(); w.gain.value = wet; g.connect(w); w.connect(S.BUS.rev); } return; }
  if (m < 55) bass(m, t, v, Math.min(1, len)); else kalimba(m, t, v);
}
function musicTick() {
  const a = S.AC, M = S.mu; if (!M.on || !a) return;
  const style = STYLES[S.track];
  LIVE = !!(style && style.live);
  if (style) {
    const sd = 60 / (S.bpmFixed ? S.bpm() : style.bpm) / 2;
    if (M.next < a.currentTime - .5) M.next = a.currentTime + .05;
    while (M.next < a.currentTime + .15) { if (S.musicOn && S.soundOn) for (const e of style.play(M.step)) playEvent(e, M.next); M.step++; M.next += sd; }
    return;
  }
  const tr = TRACKS[S.track]; if (!tr) return;   // S.track = 'none': no music, the clock still runs so ambience can play
  const sd = 60 / S.bpm() / tr.spb;
  if (M.next < a.currentTime - .5) M.next = a.currentTime + .05;
  while (M.next < a.currentTime + .15) { if (S.musicOn && S.soundOn) tr.play(M.step % tr.len, M.next); M.step++; M.next += sd; }
}
export function musicStart() { const a = audio(); if (!a || S.mu.on) return; Object.assign(S.mu, { on: true, step: 0, next: a.currentTime + .1 }); S.mu.timer = setInterval(musicTick, 25); syncAmb(); }
export function musicStop() { S.mu.on = false; clearInterval(S.mu.timer); syncAmb(); }

/* ---- ambience: pond (water, frogs, birds) or night (crickets, breeze) ---- */
function syncAmb() { const want = S.mu.on && S.ambOn && S.soundOn; if (want && !S.ambNode) ambStart(); else if (!want && S.ambNode) ambStop(); }
/* pond ambience: lapping water, trickling bubbles, frog ribbits, bird warbles. Returns stop() */
function pondAmb(a,B){
  const len=a.sampleRate*4,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
  let l=0;for(let i=0;i<len;i++){l=(l+.04*(Math.random()*2-1))/1.04;d[i]=l*3;}
  const src=a.createBufferSource();src.buffer=buf;src.loop=true;
  const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=450;bp.Q.value=.6;
  const g=a.createGain();g.gain.value=.25;src.connect(bp);bp.connect(g);g.connect(B);src.start();
  const timers=[];let alive=true;
  const swell=()=>{if(!alive)return;g.gain.setTargetAtTime(.12+Math.random()*.28,a.currentTime,.6);timers[0]=setTimeout(swell,700+Math.random()*1200);};swell();
  const bubble=t=>{const o=a.createOscillator(),gg=a.createGain(),f=500+Math.random()*1100;o.type='sine';
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1.5+Math.random()*.6),t+.02+Math.random()*.02);
    gg.gain.setValueAtTime(.0001,t);gg.gain.exponentialRampToValueAtTime(.012+Math.random()*.03,t+.003);gg.gain.exponentialRampToValueAtTime(.0001,t+.045);
    o.connect(gg);gg.connect(B);o.start(t);o.stop(t+.06);};
  const trickle=()=>{if(!alive)return;const t=a.currentTime+.03,n=1+Math.floor(Math.random()*3);for(let k=0;k<n;k++)bubble(t+Math.random()*.12);timers[1]=setTimeout(trickle,90+Math.random()*220);};trickle();
  const ribbit=t=>{const f=170+Math.random()*90;for(let k=0;k<2;k++){const tt=t+k*.16,o=a.createOscillator();o.type='sawtooth';
      o.frequency.setValueAtTime(f*1.05,tt);o.frequency.linearRampToValueAtTime(f*.92,tt+.11);
      const am=a.createGain();am.gain.value=.5;const lfo=a.createOscillator();lfo.type='square';lfo.frequency.value=32+Math.random()*10;
      const dep=a.createGain();dep.gain.value=.5;lfo.connect(dep);dep.connect(am.gain);
      const f2=a.createBiquadFilter();f2.type='bandpass';f2.frequency.value=900;f2.Q.value=2.5;
      const e=a.createGain();e.gain.setValueAtTime(.0001,tt);e.gain.exponentialRampToValueAtTime(.16,tt+.015);e.gain.setValueAtTime(.16,tt+.07);e.gain.exponentialRampToValueAtTime(.0001,tt+.12);
      o.connect(am);am.connect(f2);f2.connect(e);e.connect(B);o.start(tt);lfo.start(tt);o.stop(tt+.14);lfo.stop(tt+.14);}};
  const warble=t=>{const base=2600+Math.random()*900,n=2+Math.floor(Math.random()*3);for(let k=0;k<n;k++){const tt=t+k*.2,o=a.createOscillator();o.type='sine';
      o.frequency.setValueAtTime(base,tt);o.frequency.exponentialRampToValueAtTime(base*(1.2+Math.random()*.3),tt+.08);o.frequency.exponentialRampToValueAtTime(base*.9,tt+.16);
      const v=a.createOscillator();v.frequency.value=22+Math.random()*10;const vd=a.createGain();vd.gain.value=base*.06;v.connect(vd);vd.connect(o.frequency);
      const e=a.createGain();e.gain.setValueAtTime(.0001,tt);e.gain.exponentialRampToValueAtTime(.03,tt+.02);e.gain.exponentialRampToValueAtTime(.0001,tt+.17);
      o.connect(e);e.connect(B);o.start(tt);v.start(tt);o.stop(tt+.2);v.stop(tt+.2);}};
  const life=()=>{if(!alive)return;const t=a.currentTime+.05,r=Math.random();
    if(r<.45){ribbit(t);if(Math.random()<.4)ribbit(t+.6+Math.random()*.4);}else if(r<.8)warble(t);
    timers[2]=setTimeout(life,1500+Math.random()*2500);};timers[2]=setTimeout(life,800);
  return ()=>{alive=false;timers.forEach(clearTimeout);try{src.stop(a.currentTime+.05)}catch(e){}};
}
/* lava: a warm low rumble with slow bloopy bubbles and the odd soft pop */
function lavaAmb(a,B){
  const len=a.sampleRate*4,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
  let l=0;for(let i=0;i<len;i++){l=(l+.015*(Math.random()*2-1))/1.015;d[i]=l*5;}
  const src=a.createBufferSource();src.buffer=buf;src.loop=true;
  const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=160;const g=a.createGain();g.gain.value=.5;src.connect(lp);lp.connect(g);g.connect(B);src.start();
  const timers=[];let alive=true;
  const swell=()=>{if(!alive)return;g.gain.setTargetAtTime(.3+Math.random()*.4,a.currentTime,.8);timers[0]=setTimeout(swell,900+Math.random()*1400);};swell();
  const blub=t=>{const f=110+Math.random()*90,o=a.createOscillator(),e=a.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.6,t+.14);
    e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(.16,t+.02);e.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(e);e.connect(B);o.start(t);o.stop(t+.22);};
  const life=()=>{if(!alive)return;const t=a.currentTime+.05,n=1+Math.floor(Math.random()*2);for(let k=0;k<n;k++)blub(t+k*.12);timers[1]=setTimeout(life,500+Math.random()*1300);};life();
  return ()=>{alive=false;timers.forEach(clearTimeout);try{src.stop(a.currentTime+.05)}catch(e){}};
}
/* monkey voice: one syllable = buzzy pitch glide f0a→f0b through formants that move from vowel A to vowel B */
const VOW = { oo: [330, 780], oh: [470, 900], ah: [780, 1250], eh: [560, 1650] };
function apeSyl(a, out, t, f0a, f0b, dur, va, vb, vol) {
  const o = a.createOscillator(), vib = a.createOscillator(), vd = a.createGain(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0a, t); o.frequency.exponentialRampToValueAtTime(f0b, t + dur * .75);
  vib.frequency.value = 9 + Math.random() * 3; vd.gain.value = f0a * .025; vib.connect(vd); vd.connect(o.frequency);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; o.connect(lp);
  const e = a.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, dur * .3));
  e.gain.setValueAtTime(vol, t + dur * .6); e.gain.exponentialRampToValueAtTime(.0001, t + dur); e.connect(out);
  [[0, 1, 7], [1, .45, 9]].forEach(([fi, gv, q]) => { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(VOW[va][fi], t); f.frequency.linearRampToValueAtTime(VOW[vb][fi], t + dur * .8);
    const g = a.createGain(); g.gain.value = gv * 2.2; lp.connect(f); f.connect(g); g.connect(e); });
  o.start(t); vib.start(t); o.stop(t + dur + .02); vib.stop(t + dur + .02);
}
function APE(t, v, bus, kind = 0, pan = 0) {
  const a = S.AC; if (!a) return; if (S.apeSample && S.apeSample(t, v, bus, kind, pan)) return;   // a game can bring real recordings (Banana Head, 23 Dec)
  let out = a.createGain(); out.gain.value = v;
  const w = a.createGain(); w.gain.value = .55; out.connect(w); w.connect(S.BUS.rev);   // a little far away
  if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(bus); } else out.connect(bus);
  const p = .9 + Math.random() * .25, V = .12;
  if (kind === 0) {        // hoo · hoo · hoo-hoo-hoo (rising, faster) · ah-ah
    let tt = t; [0, .1, .2, .3, .42].forEach((k, n) => { const d = .2 - n * .022; apeSyl(a, out, tt, 300 * p * (1 + k), 380 * p * (1 + k), d, 'oo', 'oh', V * (.7 + n * .07)); tt += d + .1 - n * .014; });
    apeSyl(a, out, tt + .04, 560 * p, 640 * p, .16, 'oh', 'ah', V * 1.1); apeSyl(a, out, tt + .26, 600 * p, 520 * p, .2, 'ah', 'ah', V);
  } else if (kind === 1) { // happy cheer
    apeSyl(a, out, t, 380 * p, 520 * p, .14, 'oo', 'oh', V); apeSyl(a, out, t + .2, 400 * p, 560 * p, .14, 'oo', 'oh', V);
    [0, 1, 2].forEach(n => apeSyl(a, out, t + .42 + n * .17, 600 * p, 680 * p - n * 40, .13, 'eh', 'ah', V * 1.05));
  } else {                 // curious 'ooh-ooh?'
    apeSyl(a, out, t, 330 * p, 380 * p, .18, 'oo', 'oo', V); apeSyl(a, out, t + .28, 340 * p, 520 * p, .26, 'oo', 'oh', V);
  }
  setTimeout(() => { try { out.disconnect(); } catch (e) {} }, (t - a.currentTime + 3) * 1000);
}
export const monkeyCall = (kind = 1, v = .7, pan = 0) => { const a = audio(); if (a && S.BUS.sfx) APE(a.currentTime + .02, v, S.BUS.sfx, kind, pan); };
/* jungle (Banana Head, 18 Nov): kept LIGHT — a faint leaf rustle, tropical bird calls now and then, and a monkey far away
   every so often. No heavy drone. */
function jungleAmb(a, B) {
  const len = a.sampleRate * 4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .5;
  const g = a.createGain(); g.gain.value = .02; src.connect(bp); bp.connect(g); g.connect(B); src.start();
  const timers = []; let alive = true;
  const rustle = () => { if (!alive) return; g.gain.setTargetAtTime(.008 + Math.random() * .035, a.currentTime, .5); timers[0] = setTimeout(rustle, 600 + Math.random() * 1500); }; rustle();
  const pan = (node, x) => { if (!a.createStereoPanner) { node.connect(B); return; } const p = a.createStereoPanner(); p.pan.value = x; node.connect(p); p.connect(B); };
  const whistle = (t, f1, f2, f3, dur, vol, x) => { const o = a.createOscillator(), e = a.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur * .45); o.frequency.exponentialRampToValueAtTime(f3, t + dur);
    e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + .03); e.gain.setValueAtTime(vol, t + dur * .7); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(e); pan(e, x); const w = a.createGain(); w.gain.value = .5; e.connect(w); w.connect(S.BUS.rev); o.start(t); o.stop(t + dur + .02); };
  const birds = [
    (t, x) => { whistle(t, 1700, 2600, 1500, .32, .035, x); whistle(t + .4, 1700, 2600, 1500, .32, .03, x); },                 // 'wee-oo wee-oo'
    (t, x) => { for (let k = 0; k < 6; k++) whistle(t + k * .07, 3100, 3500, 3000, .06, .02, x); },                         // little trill
    (t, x) => { whistle(t, 2200, 2250, 2100, .14, .03, x); whistle(t + .2, 2900, 3000, 2800, .14, .028, x); whistle(t + .4, 2400, 2450, 2300, .2, .025, x); },   // three-note song
    (t, x) => { whistle(t, 600, 640, 560, .3, .03, x); whistle(t + .45, 560, 600, 520, .4, .028, x); },                      // soft 'hoo-hoo' dove
    (t, x) => { whistle(t, 1200, 2400, 900, .22, .03, x); }                                                                     // a quick 'whoop'
  ];
  const life = () => { if (!alive) return; const t = a.currentTime + .05, x = Math.random() * 1.6 - .8;
    birds[Math.floor(Math.random() * birds.length)](t, x);
    timers[1] = setTimeout(life, 1400 + Math.random() * 2600); }; timers[1] = setTimeout(life, 600);
  const monkeys = () => { if (!alive) return; APE(a.currentTime + .05, .3 + Math.random() * .15, B, Math.random() < .5 ? 0 : 2, Math.random() * 1.6 - .8);
    timers[2] = setTimeout(monkeys, 9000 + Math.random() * 8000); }; timers[2] = setTimeout(monkeys, 4000);
  return () => { alive = false; timers.forEach(clearTimeout); try { src.stop(a.currentTime + .05); } catch (e) {} };
}
function ambStart() {
  const a = S.AC, B = S.BUS.amb;
  if (S.amb === 'none') return;
  if (S.amb === 'lava') { S.ambNode = { stop: lavaAmb(a, B) }; return; }
  if (S.amb === 'jungle') { S.ambNode = { stop: jungleAmb(a, B) }; return; }
  if (S.amb !== 'night') { S.ambNode = { stop: pondAmb(a, B) }; return; }
  const len = a.sampleRate * 3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let l = 0; for (let i = 0; i < len; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; const g = a.createGain(); g.gain.value = .2;
  src.connect(lp); lp.connect(g); g.connect(B); src.start();
  let alive = true, timer = 0;
  const ev = () => { if (!alive) return; const t = a.currentTime + .05; cricket(t, B); if (Math.random() < .12) owl(t + .4, B); timer = setTimeout(ev, 500 + Math.random() * 900); };
  ev();
  S.ambNode = { stop() { alive = false; clearTimeout(timer); try { src.stop(a.currentTime + .05); } catch (e) {} } };
}
function ambStop() { S.ambNode.stop(); S.ambNode = null; }
function frog(t, B) { const f = 90 + Math.random() * 40, n = 2 + Math.floor(Math.random() * 2);
  for (let k = 0; k < n; k++) { const tt = t + k * .13, lp = S.AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480; const g = mEnv(tt, .01, .09, .09); mOsc('square', f, tt, .12).connect(lp); lp.connect(g); g.connect(B); } }
function bird(t, B) { const base = 2300 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3);
  for (let k = 0; k < n; k++) { const tt = t + k * .11, o = S.AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * 1.45, tt + .07); const g = mEnv(tt, .005, .07, .035); o.connect(g); g.connect(B); o.start(tt); o.stop(tt + .1); } }
function cricket(t, B) { const f = 4200 + Math.random() * 500, n = 3;
  for (let k = 0; k < n; k++) { const tt = t + k * .045, g = mEnv(tt, .004, .03, .025); mOsc('sine', f, tt, .04).connect(g); g.connect(B); } }
function owl(t, B) { [0, .45].forEach((d, k) => { const tt = t + d, o = S.AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(420 - k * 20, tt); o.frequency.exponentialRampToValueAtTime(380 - k * 20, tt + .35); const g = mEnv(tt, .06, .3, .05); o.connect(g); g.connect(B); o.start(tt); o.stop(tt + .45); }); }

/* ---- sound controls: speaker button #snd + grown-ups segs #music-seg #amb-seg #sfx-seg ---- */
export function bindSound(getText, opt = {}) {   // opt.ambKey: this game keeps its own ambience on/off (e.g. Spider Swat night sounds, on by default)
  const segSet = (id, val) => document.querySelectorAll('#' + id + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(val)));
  function sync() {
    const u = getText(), b = $('snd');
    b.textContent = S.soundOn ? '🔊' : '🔇'; b.setAttribute('aria-label', u.mute); b.setAttribute('aria-pressed', !S.soundOn);
    for (const id of ['music-seg', 'amb-seg', 'sfx-seg']) document.querySelectorAll('#' + id + ' button').forEach(x => x.textContent = u[x.dataset.v === '1' ? 'on' : 'off']);
    segSet('music-seg', +S.musicOn); segSet('amb-seg', +S.ambOn); segSet('sfx-seg', +S.sfxOn);
  }
  const after = () => { audio(); applyGains(); syncAmb(); sync(); };
  $('snd').onclick = () => { S.soundOn = !S.soundOn; LS.set('bp-sound', S.soundOn ? '1' : '0'); after(); };
  const bind = (id, key, ls) => document.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => { S[key] = b.dataset.v === '1'; LS.set(ls, b.dataset.v); after(); });
  bind('music-seg', 'musicOn', 'bp-music'); bind('amb-seg', 'ambOn', opt.ambKey || 'bp-amb'); bind('sfx-seg', 'sfxOn', 'bp-sfx');
  return sync;
}

/* ======================= DRAWING ======================= */
export function ell(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, Math.PI * 2); return p; }
export function sticker(c, path, fill, lw) { c.fillStyle = fill; c.fill(path); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(path); }
export function starPath(r) { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); return p; }

/* playroom (day) or dusk garden (night) */
export function drawRoom(c, W, H, night = false) {
  const g = c.createLinearGradient(0, 0, 0, H);
  if (night) { g.addColorStop(0, '#3B3570'); g.addColorStop(.6, '#5B4E8C'); g.addColorStop(1, '#7E6BA8'); }
  else { g.addColorStop(0, '#CDEEFF'); g.addColorStop(1, '#A9DBF7'); }
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (night) {
    c.fillStyle = 'rgba(255,248,214,.85)';
    for (const [x, y, r] of [[.12,.1,2],[.3,.2,1.5],[.7,.08,2.2],[.88,.22,1.6],[.5,.16,1.3],[.2,.32,1.2],[.82,.38,1.4]]) { c.beginPath(); c.arc(x * W, y * H, r * 1.6, 0, 7); c.fill(); }
    const mr = Math.min(W, H) * .06; sticker(c, ell(W * .82, H * .12, mr, mr), '#FFF1B8', 3);
    c.fillStyle = 'rgba(230,210,140,.55)'; c.fill(ell(W * .8, H * .11, mr * .25, mr * .2)); c.fill(ell(W * .845, H * .14, mr * .15, mr * .12));
    c.fillStyle = '#4A3E78'; c.beginPath(); c.ellipse(W * .2, H * 1.02, W * .6, H * .2, 0, 0, 7); c.ellipse(W * .85, H * 1.04, W * .55, H * .18, 0, 0, 7); c.fill();
    return;
  }
  c.fillStyle = 'rgba(255,255,255,.75)';
  for (const [x, y, s] of [[.18,.2,1],[.8,.3,.8],[.55,.12,.6]]) { const cx = x * W, cy = y * H, r = Math.min(W, H) * .06 * s; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.arc(cx + r, cy - r * .4, r * 1.2, 0, 7); c.arc(cx + r * 2.1, cy, r * .9, 0, 7); c.fill(); }
  const py = H * .9; c.fillStyle = '#7CCBEA'; c.beginPath(); c.ellipse(W / 2, py + H * .08, W * .75, H * .12, 0, 0, 7); c.fill();
}

/* cartoon child (no-camera mode). roll = side tilt; yaw/pitch shift the face. Returns face geometry. */
export function drawKid(c, W, H, cx, neckY, hw, roll, t, yaw = 0, pitch = 0) {
  const lw = Math.max(3, hw * .05);
  const sh = new Path2D(); sh.moveTo(cx - hw * 1.15, H + 10); sh.bezierCurveTo(cx - hw * 1.1, neckY + hw * .2, cx - hw * .6, neckY + hw * .02, cx - hw * .2, neckY + hw * .02);
  sh.quadraticCurveTo(cx, neckY + hw * .16, cx + hw * .2, neckY + hw * .02); sh.bezierCurveTo(cx + hw * .6, neckY + hw * .02, cx + hw * 1.1, neckY + hw * .2, cx + hw * 1.15, H + 10); sh.closePath();
  sticker(c, sh, '#4FB3A9', lw); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(ell(cx - hw * .55, neckY + hw * .2, hw * .25, hw * .08, -.2));
  c.save(); c.translate(cx, neckY); c.rotate(roll);
  const r = hw * .5, fx = yaw * r * .45, fy = pitch * r * .35;
  sticker(c, ell(0, -r * .15, r * .32, r * .4), '#F2BE94', lw);
  sticker(c, ell(-r * .98 + fx * .3, -r * 1.05, r * .2 * (1 - Math.max(0, yaw) * .5), r * .26), '#F6C9A0', lw);
  sticker(c, ell(r * .98 + fx * .3, -r * 1.05, r * .2 * (1 + Math.min(0, yaw) * .5), r * .26), '#F6C9A0', lw);
  sticker(c, ell(0, -r * 1.1, r, r * 1.02), '#F6C9A0', lw);
  const hair = new Path2D(); hair.moveTo(-r * 1.02, -r * 1.0 + fy * .3); hair.bezierCurveTo(-r * 1.1, -r * 2.3, r * 1.1, -r * 2.3, r * 1.02, -r * 1.0 + fy * .3);
  hair.quadraticCurveTo(r * .6 + fx * .3, -r * 1.55 + fy * .5, r * .1 + fx * .3, -r * 1.42 + fy * .5); hair.quadraticCurveTo(-r * .4 + fx * .3, -r * 1.7 + fy * .5, -r * 1.02, -r * 1.0 + fy * .3); hair.closePath(); sticker(c, hair, '#5B3A29', lw);
  const bl = (Math.sin(t * 1.3) > 0.985) ? .15 : 1;
  for (const s of [-1, 1]) { c.fillStyle = INK; c.fill(ell(s * r * .36 + fx, -r * 1.05 + fy, r * .1, r * .13 * bl)); c.fillStyle = '#fff'; c.fill(ell(s * r * .36 + fx + r * .035, -r * 1.1 + fy, r * .035, r * .035 * bl));
    c.fillStyle = 'rgba(255,130,150,.6)'; c.fill(ell(s * r * .6 + fx, -r * .82 + fy, r * .14, r * .09)); }
  c.fillStyle = '#EFAF85'; c.fill(ell(fx * 1.15, -r * .93 + fy * 1.1, r * .09, r * .07));
  c.lineWidth = lw * .8; c.strokeStyle = INK; c.beginPath(); c.arc(fx, -r * .82 + fy, r * .22, .2 * Math.PI, .8 * Math.PI); c.stroke();
  c.restore();
  const top = -r * 2.02;
  // local face point -> screen
  const to = (lx, ly) => ({ x: cx + Math.cos(roll) * lx - Math.sin(roll) * ly, y: neckY + Math.sin(roll) * lx + Math.cos(roll) * ly });
  return { top: { x: cx + Math.sin(roll) * -top, y: neckY + Math.cos(roll) * top }, r, fx, fy, to };
}

/* ======================= LOCK ON TO THE PLAYER (23 Nov, Edgar) =======================
   "Sometimes the therapist stands behind the player and the control goes to the therapist's head or hands."
   The trackers now look for a few extra people, and lockOn() keeps following the SAME person (or the same two
   people in 2-player games) from frame to frame; everyone else in the picture is removed from the results
   before the game sees them, so the game code does not change.
   · Choosing: the biggest person (closest to the phone) near the middle of the picture. For the first 1.5 s the
     choice can still move to a better candidate (the child settling in front of the phone); then it is locked.
   · Following: each frame the locked person is the one nearest to where they were, of a similar size.
   · Lost (child leaves the picture or is hidden): for 3 s only someone back at the same place, of the same size,
     can take the lock again — a grown-up in the background can't. After 3 s the lock is free again.
   · The lock is cleared when the game hasn't asked for a picture for 1.5 s (menus, end card), so each round
     starts fresh. */
const LOCK = { soft: 1500, lost: 3000, idle: 1500, step: .7, back: .8, size: [.7, 1.45], sizeBack: [.75, 1.35],
  young: 8000, youngLost: 1000, memFor: 2500, beat: 1.4, beatFor: 1000 };
/* 8 Dec (Edgar: "the player stands in place but the camera doesn't find him; close everything and reopen and it does,
   in almost every game"). Cause: the grown-up's face, big and close while placing the phone, got the lock. When he
   stepped away, the size guard (mem) let only someone at least 70% as big take over — a child standing back never was,
   and mem never expired. Now: a young lock (held < 8 s, e.g. the grown-up placing the phone) is dropped 1 s after it is
   lost and leaves no size guard; a young lock also gives way to someone clearly better placed (bigger / more central)
   for 1 s; and the size guard itself ends 2.5 s after a lost player is forgotten. Real players (lock older than 8 s)
   keep the full protection from a grown-up behind them. */   // step/back in face (or shoulder) widths: a grown-up right next to the child is about 1 width away
export function lockOn(tracker, o = {}) {
  const kind = o.kind || 'face', want = typeof o.players === 'function' ? o.players : () => (o.players || 1);
  let locks = [], lastCall = -1e9, lastN = 0, mem = 0, memT = 0;   // mem: size of the last player who was lost this round
  const people = (res, asp) => {
    const L = (kind === 'face' ? res.faceLandmarks : res.landmarks) || [], out = [];
    L.forEach((lm, i) => {
      const P = j => lm[j] && { x: lm[j].x * asp, y: lm[j].y, v: lm[j].visibility ?? 1 };
      let a, b;
      if (kind === 'face') { a = P(234); b = P(454); }
      else { a = P(11); b = P(12); if (!(a && b && a.v > .3 && b.v > .3)) { const e1 = P(7), e2 = P(8);   // no shoulders: use the head
          if (e1 && e2 && e1.v > .3 && e2.v > .3) { const c = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 }, w = Math.hypot(e2.x - e1.x, e2.y - e1.y) * 2;
            out.push({ i, x: c.x, y: c.y + w * .6, s: w }); }
          return; } }
      if (!a || !b) return;
      out.push({ i, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, s: Math.max(1e-4, Math.hypot(b.x - a.x, b.y - a.y)) });
    });
    return out;
  };
  const score = (p, asp) => p.s * (1 - Math.min(.8, Math.abs(p.x / asp - .5) * 1.2 + Math.abs(p.y - .5) * .4));
  function choose(res, img, now) {
    const n = want(), vw = img.videoWidth || img.width || 640, vh = img.videoHeight || img.height || 480, asp = vw / vh;
    if (now - lastCall > LOCK.idle || n !== lastN) { locks = []; mem = 0; }
    if (mem && now - memT > LOCK.memFor) mem = 0;
    lastCall = now; lastN = n;
    const C = people(res, asp), used = new Set(), pick = [];
    // 1) locked people: nearest candidate of a similar size, closest pairs first
    const hard = locks.filter(l => now - l.born >= LOCK.soft), pairs = [];
    for (const l of hard) for (const c of C) {
      const lost = now - l.seen > 120, d = Math.hypot(c.x - l.x, c.y - l.y) / l.s, r = c.s / l.s, sz = lost ? LOCK.sizeBack : LOCK.size;
      if (d < (lost ? LOCK.back : LOCK.step) && r > sz[0] && r < sz[1]) pairs.push({ l, c, d });
    }
    pairs.sort((a, b) => a.d - b.d);
    const got = new Set();
    for (const p of pairs) { if (got.has(p.l) || used.has(p.c.i)) continue; got.add(p.l); used.add(p.c.i); Object.assign(p.l, { x: p.c.x, y: p.c.y, s: p.c.s, seen: now, sc: score(p.c, asp) }); p.l.idx = p.c.i; }
    for (const l of hard) if (!got.has(l)) l.idx = -1;
    const young = l => l.seen - l.born < LOCK.young;
    // a young lock gives way to someone clearly better placed for a moment (the player stepping in while a grown-up is still in view)
    for (const l of hard) {
      if (!got.has(l) || !young(l)) { l.chT = 0; continue; }
      const off = c => Math.abs(c.x / asp - .5);   // distance from the middle of the picture (0–0.5)
      const best = C.filter(c => !used.has(c.i)).sort((a, b) => score(b, asp) - score(a, asp))[0];
      // better overall, or in the middle (where every setup screen puts the player) while the lock is off to the side
      if (best && (score(best, asp) > l.sc * LOCK.beat || (off(best) < .15 && off(l) > .25 && best.s > l.s * .4))) {
        l.chT = l.chT || now;
        if (now - l.chT >= LOCK.beatFor) { used.delete(l.idx); used.add(best.i); Object.assign(l, { x: best.x, y: best.y, s: best.s, seen: now, born: now - LOCK.soft, sc: score(best, asp), idx: best.i, chT: 0 }); }
      } else l.chT = 0;
    }
    // forget a lock that has been lost for too long (a young one quickly, and without the size guard)
    for (const l of locks) if (!young(l) && now - l.seen >= LOCK.lost) { mem = Math.max(mem, l.s); memT = now; }
    locks = locks.filter(l => now - l.seen < (young(l) ? LOCK.youngLost : LOCK.lost));
    // 2) soft (new) locks and free places: the best remaining candidates
    const keep = locks.filter(l => now - l.born >= LOCK.soft), soft = locks.filter(l => now - l.born < LOCK.soft);
    // after a player was lost mid-round, only someone about as big as them (as close to the phone) can take over
    const free = C.filter(c => !used.has(c.i) && c.s >= mem * .7).sort((a, b) => score(b, asp) - score(a, asp));
    const slots = Math.max(0, n - keep.length);
    for (let k = 0; k < slots && free.length; k++) {
      // a soft lock moves to the best candidate near it if there is one, else to the overall best
      const sl = soft[k], c = free.shift();
      if (sl) Object.assign(sl, { x: c.x, y: c.y, s: c.s, seen: now, idx: c.i, sc: score(c, asp) });
      else locks.push({ x: c.x, y: c.y, s: c.s, seen: now, born: now, idx: c.i, sc: score(c, asp) });
      used.add(c.i);
    }
    locks = locks.filter(l => now - l.born >= LOCK.soft || l.seen === now);
    for (const l of locks) if (l.idx >= 0 && (l.seen === now)) pick.push(l.idx);
    return pick;
  }
  const keys = kind === 'face' ? ['faceLandmarks', 'faceBlendshapes', 'facialTransformationMatrixes'] : ['landmarks', 'worldLandmarks', 'segmentationMasks'];
  return new Proxy(tracker, { get(t, k) {
    if (k === 'detectForVideo') return (img, now, ...rest) => {
      const res = t.detectForVideo(img, now, ...rest); if (!res) return res;
      const idx = choose(res, img, now), out = { ...res };
      for (const key of keys) if (Array.isArray(res[key])) out[key] = idx.map(i => res[key][i]).filter(Boolean);
      return out; };
    if (k === 'lockReset') return () => { locks = []; mem = 0; };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
}

/* ======================= CAMERA / FACE TRACKING ======================= */
export async function startFaceTracker(video, extra = {}) {   // extra: more FaceLandmarker options, e.g. {outputFaceBlendshapes:true} (Peekaboo Masks)
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream; await video.play();
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: d }, runningMode: 'VIDEO', numFaces: 3, ...extra });   // 23 Nov: look for 3 faces, lockOn keeps the player's
  let t; try { t = await timeoutP(vision.FaceLandmarker.createFromOptions(files, opts('GPU')), 30000); }
  catch (e) { t = await vision.FaceLandmarker.createFromOptions(files, opts('CPU')); }
  return lockOn(t, { kind: 'face', players: 1 });
}
export function coverMap(video, W, H) { const vw = video.videoWidth || 640, vh = video.videoHeight || 480, s = Math.max(W / vw, H / vh); return { vw, vh, s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2 }; }
/* landmarks -> mirrored screen points */
export function faceFrame(tracker, video, now, W, H) {
  let res; try { res = tracker.detectForVideo(video, now); } catch (e) { return null; }
  const lm = res && res.faceLandmarks && res.faceLandmarks[0]; if (!lm) return null;
  const m = coverMap(video, W, H);
  return i => ({ x: m.ox + (1 - lm[i].x) * m.vw * m.s, y: m.oy + lm[i].y * m.vh * m.s });
}
export function drawMirroredVideo(c, video, W, H) {
  const m = coverMap(video, W, H); c.save(); c.translate(W, 0); c.scale(-1, 1);
  c.drawImage(video, W - m.ox - m.vw * m.s, m.oy, m.vw * m.s, m.vh * m.s); c.restore();
}

/* ======================= CAMERA / BODY (POSE) TRACKING ======================= */
export async function startPoseTracker(video, opt = {}) {   // opt.numPoses: 2 for side-by-side games (Spider Swat 2 players)
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream; await video.play();
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate: d }, runningMode: 'VIDEO', numPoses: (opt.numPoses || 1) + 2 });   // 23 Nov: 2 extra, lockOn keeps the player(s)
  let t; try { t = await timeoutP(vision.PoseLandmarker.createFromOptions(files, opts('GPU')), 30000); }
  catch (e) { t = await vision.PoseLandmarker.createFromOptions(files, opts('CPU')); }
  return lockOn(t, { kind: 'pose', players: opt.players || opt.numPoses || 1 });
}
/* every person the tracker sees -> an array of point functions like poseFrame's (null if the frame failed) */
export function poseFrames(tracker, video, now, W, H) {
  let res; try { res = tracker.detectForVideo(video, now); } catch (e) { return null; }
  const L = (res && res.landmarks) || [], m = coverMap(video, W, H);
  return L.map(lm => i => ({ x: m.ox + (1 - lm[i].x) * m.vw * m.s, y: m.oy + lm[i].y * m.vh * m.s, v: lm[i].visibility ?? 1 }));
}
/* pose landmarks -> mirrored screen points with visibility (v) */
export function poseFrame(tracker, video, now, W, H) {
  let res; try { res = tracker.detectForVideo(video, now); } catch (e) { return null; }
  const lm = res && res.landmarks && res.landmarks[0]; if (!lm) return null;
  const m = coverMap(video, W, H);
  return i => ({ x: m.ox + (1 - lm[i].x) * m.vw * m.s, y: m.oy + lm[i].y * m.vh * m.s, v: lm[i].visibility ?? 1 });
}

/* ======================= SLOW CAMERA START (18 Nov) =======================
   Edgar: a game sat on "Getting ready…" and never started. Usual causes: another tab or app still holds the front
   camera, the camera permission prompt was missed/blocked, or a slow connection on the first start (the tracker files
   are ~10 MB). camLoad(fn) runs the camera+tracker start and, if it takes more than 10 s, shows a small card with
   what to check and a "Try again" button (reloads the page). timeoutP lets a hanging GPU start fall back to the CPU. */
export function timeoutP(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); }
const SLOW_TXT = {
  en: { t: 'Still getting ready…', a: 'Close other tabs or apps that use the camera (another game too).', b: 'Make sure the camera is allowed: tap 🔒 next to the address → Camera → Allow.', c: 'On a slow connection the first start can take up to a minute.', btn: 'Try again' },
  he: { t: 'עדיין מתכוננים…', a: 'סגרו לשוניות או אפליקציות אחרות שמשתמשות במצלמה (גם משחק אחר).', b: 'ודאו שהמצלמה מורשית: לוחצים על 🔒 ליד הכתובת ← מצלמה ← לאפשר.', c: 'בחיבור איטי ההפעלה הראשונה יכולה לקחת עד דקה.', btn: 'לנסות שוב' } };
export function slowWatch(after = 10000) {
  let el = null; const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
  const id = setTimeout(() => {
    const T = SLOW_TXT[lang()]; el = document.createElement('div'); el.dir = lang() === 'he' ? 'rtl' : 'ltr';
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:50;width:min(92vw,460px);background:#FFF8EC;border:3px solid #2b2118;border-radius:22px;box-shadow:0 4px 0 #2b2118;padding:12px 16px;font:500 15px/1.35 Andika,Fredoka,sans-serif;color:#2b2118';
    el.innerHTML = `<div style="font:700 18px Fredoka,sans-serif;margin-bottom:6px">${T.t}</div><div>🌿 ${T.a}</div><div>🌿 ${T.b}</div><div>🌿 ${T.c}</div>`;
    const b = document.createElement('button'); b.textContent = T.btn;
    b.style.cssText = 'margin-top:10px;background:#8BD16B;border:3px solid #2b2118;border-radius:18px;padding:6px 18px;font:700 16px Fredoka,sans-serif;color:#2b2118;box-shadow:0 3px 0 #2b2118;cursor:pointer';
    b.onclick = () => location.reload(); el.appendChild(b); document.body.appendChild(el);
  }, after);
  return () => { clearTimeout(id); if (el) el.remove(); };
}
export async function camLoad(fn) { const stop = slowWatch(); try { return await fn(); } finally { stop(); } }
/* warm the shared tracker code while the start card is showing, so pressing Play is quicker (camera games only) */
if (typeof document !== 'undefined') setTimeout(() => {
  if (!document.querySelector('video')) return;
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';
  import(base + 'vision_bundle.mjs').catch(() => {});
  fetch(base + 'wasm/vision_wasm_internal.wasm').catch(() => {});
}, 1500);

/* ======================= SETTINGS (20 Nov, Edgar) =======================
   The "For grown-ups" section was hidden at the bottom of the start card. Now a ⚙️ button sits in the top-right
   corner (only while a start / end card is showing, never during play) and opens the same settings in a panel.
   Works for every game automatically: the game's <details id="grown"> body is moved into the panel. */
const SET_TXT = { en: { t: 'Settings', s: 'For grown-ups', x: 'Close' }, he: { t: 'הגדרות', s: 'למבוגרים', x: 'סגירה' } };
function setupSettings() {
  const det = document.getElementById('grown'), body = det && det.querySelector('.g-body'), tr = document.querySelector('.top .tr');
  if (!det || !body || !tr) return;
  const st = document.createElement('style');
  st.textContent = `
.gear{font-size:21px}
.set-ov{position:fixed;inset:0;z-index:40;background:rgba(43,33,24,.45);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--safe-t) + 60px) 12px calc(var(--safe-b) + 12px)}
.set-ov[hidden]{display:none!important}
.set-card{position:relative;width:min(460px,100%);max-height:100%;overflow:auto;touch-action:pan-y;background:var(--cream);border:4px solid var(--ink);border-radius:30px;box-shadow:0 6px 0 var(--ink);padding:14px 16px 12px}
.set-card h2{margin:0;text-align:center;font:900 28px/1.1 Grandstander,Fredoka,sans-serif}
.set-card .set-sub{margin:0 0 6px;text-align:center;font:600 14px Fredoka,sans-serif;opacity:.7}
.set-x{position:absolute;top:10px;inset-inline-end:10px;width:40px;height:40px;border-radius:50%;border:3px solid var(--ink);background:#fff;font:900 18px Fredoka,sans-serif;color:var(--ink);box-shadow:0 3px 0 var(--ink);cursor:pointer}
.set-x:active{transform:translateY(3px);box-shadow:none}`;
  document.head.appendChild(st);
  const btn = document.createElement('button'); btn.className = 'snd gear'; btn.id = 'gear'; btn.type = 'button'; btn.textContent = '⚙️';
  tr.appendChild(btn);   // far right of the top bar
  const ov = document.createElement('div'); ov.className = 'set-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="set-card" role="dialog"><button class="set-x" type="button">✕</button><h2></h2><p class="set-sub"></p></div>';
  const card = ov.querySelector('.set-card'); card.appendChild(body); document.body.appendChild(ov);
  // the switches first, the long explanation under them
  const rows = [...body.children].filter(e => e.classList.contains('g-row')), lastRow = rows[rows.length - 1];
  if (lastRow) { let e = body.firstElementChild; const lead = []; while (e && !e.classList.contains('g-row')) { if (e.tagName === 'P') lead.push(e); e = e.nextElementSibling; }
    lead.reverse().forEach(p => lastRow.insertAdjacentElement('afterend', p)); }
  det.hidden = true;
  const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
  const label = () => { const T = SET_TXT[lang()]; ov.querySelector('h2').textContent = '⚙️ ' + T.t; ov.querySelector('.set-sub').textContent = T.s;
    btn.setAttribute('aria-label', T.t); ov.querySelector('.set-x').setAttribute('aria-label', T.x); card.dir = lang() === 'he' ? 'rtl' : 'ltr'; };
  label(); new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const open = v => { ov.hidden = !v; if (v) card.scrollTop = 0; };
  btn.onclick = () => { audio(); SFX.tink && SFX.tink(); open(true); };
  ov.querySelector('.set-x').onclick = () => open(false);
  ov.onclick = e => { if (e.target === ov) open(false); };
  // the gear shows only on the start / end screens
  const cards = ['start', 'end'].map(id => document.getElementById(id)).filter(Boolean);
  const vis = () => { const on = cards.some(c => !c.hidden); btn.hidden = !on; if (!on) open(false); };
  vis(); cards.forEach(c => new MutationObserver(vis).observe(c, { attributes: true, attributeFilter: ['hidden'] }));
}
if (typeof document !== 'undefined') setupSettings();

/* ======================= HOME BUTTON (15 Dec, Edgar) =======================
   "Back to the menu" in every game: a small yellow 🏠 circle joined to the left end of the Bamboo Physio pill,
   so it adds almost no width and the games' "keep clear of the top bar" checks (.brand rects) still cover it.
   On the start / end card one tap goes to the menu. During play the first tap only asks ("Home?" in the pill
   for 3 s) and a second tap leaves — so a bump or a child's hand doesn't end the game by accident. */
const HOME_TXT = { en: { a: 'Back to the menu', q: 'Home?' }, he: { a: 'חזרה לתפריט', q: 'הביתה?' } };
function setupHome() {
  const brand = document.querySelector('.top .brand');
  if (!brand || document.getElementById('homeb')) return;
  const st = document.createElement('style');
  st.textContent = `
.top .brand{position:relative;padding-inline-start:44px!important}
.homeb{position:absolute;left:-3px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:3px solid var(--ink,#2b2118);background:#FFD84D;box-shadow:0 3px 0 var(--ink,#2b2118);font-size:19px;line-height:1;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent}
.homeb:active{transform:translateY(calc(-50% + 3px));box-shadow:none}
@media (max-width:400px){.top .brand svg{display:none}.top .brand{padding-inline-start:46px!important}}
.brand.ask{background:#FFF1B8}
.brand.ask .homeb{animation:homeb-wig .5s ease-in-out 2}
@keyframes homeb-wig{25%{transform:translateY(-50%) rotate(-12deg)}75%{transform:translateY(-50%) rotate(12deg)}}`;
  document.head.appendChild(st);
  brand.dir = 'ltr';
  const btn = document.createElement('button'); btn.className = 'homeb'; btn.id = 'homeb'; btn.type = 'button'; btn.textContent = '🏠';
  brand.prepend(btn);
  const span = brand.querySelector('span'), name = span ? span.textContent : '';
  const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
  const label = () => btn.setAttribute('aria-label', HOME_TXT[lang()].a);
  label(); new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const cards = ['start', 'end'].map(id => document.getElementById(id)).filter(Boolean);
  const onCard = () => !cards.length || cards.some(c => !c.hidden);
  let askT = 0;
  const unask = () => { clearTimeout(askT); askT = 0; brand.classList.remove('ask'); if (span) span.textContent = name; };
  const go = () => { location.href = '../'; };
  btn.addEventListener('pointerdown', e => e.stopPropagation());
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (onCard() || askT) { go(); return; }
    brand.classList.add('ask'); if (span) span.textContent = HOME_TXT[lang()].q;
    askT = setTimeout(unask, 3000);
  });
}
if (typeof document !== 'undefined') setupHome();

/* ======================= PLAY UNTIL: TIME OR A GOAL (20 Nov, Edgar) =======================
   Score games (Spider Swat, Jump Race, Jungle Pose, Bee & Flowers) can end at a goal instead of a clock:
   in Settings, "Play until" ⏱ Time / 🎯 Goal, and a slider for the goal (e.g. 10–100 jumps).
   setupGoal({ key, row, min, max, step, def, unit: {en,he}, hide, onChange }) → { get, paint }
     row  = element (or selector) the two new rows go after (default: start of the settings)
     hide = element(s) hidden while the goal is on (e.g. the round-length row)
     get() = the goal number, or 0 when playing by time */
const GOAL_TXT = { en: { until: 'Play until', time: '⏱ Time', goal: '🎯 Goal', target: 'Goal', reached: 'Goal reached!', inT: 'in ', fast: 'Fastest: ', left: 'to go' },
  he: { until: 'משחקים עד', time: '⏱ זמן', goal: '🎯 יעד', target: 'יעד', reached: 'הגעתם ליעד!', inT: 'תוך ', fast: 'הכי מהר: ', left: 'נשארו' } };
export const goalText = () => GOAL_TXT[document.documentElement.lang === 'he' ? 'he' : 'en'];
export const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
/* fastest time to reach a goal, kept on this device only. Returns { best, isNew } (best in seconds, 0 = none yet) */
export function goalBest(key, n, secs) {
  const k = key + '-gbest-' + n, old = +LS.get(k, '0') || 0;
  if (secs != null && (!old || secs < old)) { LS.set(k, String(Math.round(secs))); return { best: Math.round(secs), isNew: old > 0 }; }
  return { best: old, isNew: false };
}
let goalCss = false;
export function setupGoal(o) {
  if (!goalCss) { goalCss = true; const s = document.createElement('style'); s.textContent = `
.goal-sl{display:flex;align-items:center;gap:10px;width:100%;margin:2px 0 8px}
.goal-sl input{flex:1;-webkit-appearance:none;appearance:none;height:16px;border:3px solid var(--ink);border-radius:999px;background:#fff;margin:0;touch-action:pan-x}
.goal-sl input::-webkit-slider-thumb{-webkit-appearance:none;width:32px;height:32px;border-radius:50%;background:var(--sun);border:3px solid var(--ink);box-shadow:0 3px 0 var(--ink);cursor:pointer}
.goal-sl input::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:var(--sun);border:3px solid var(--ink);box-shadow:0 3px 0 var(--ink);cursor:pointer}
.goal-sl b{min-width:92px;text-align:center;background:#FFF1B8;border:3px solid var(--ink);border-radius:16px;padding:2px 8px;font:700 16px Fredoka,sans-serif;white-space:nowrap}`;
    document.head.appendChild(s); }
  const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
  let on = LS.get(o.key + '-goalon', '0') === '1', n = +LS.get(o.key + '-goal', String(o.def)) || o.def;
  n = Math.min(o.max, Math.max(o.min, Math.round(n / o.step) * o.step));
  const r1 = document.createElement('div'); r1.className = 'g-row';
  r1.innerHTML = '<span></span><div class="seg"><button data-v="0"></button><button data-v="1"></button></div>';
  const r2 = document.createElement('div'); r2.className = 'goal-sl';
  r2.innerHTML = `<input type="range" min="${o.min}" max="${o.max}" step="${o.step}"><b></b>`;
  const at = typeof o.row === 'string' ? document.querySelector(o.row) : o.row;
  if (at) { at.insertAdjacentElement('afterend', r1); r1.insertAdjacentElement('afterend', r2); }
  else { const b = document.querySelector('.g-body'); const first = b.querySelector('.g-row'); b.insertBefore(r1, first); b.insertBefore(r2, first); }
  const inp = r2.querySelector('input'); inp.value = n;
  const hides = [].concat(o.hide || []).map(h => typeof h === 'string' ? document.querySelector(h) : h).filter(Boolean);
  function paint() {
    const T = GOAL_TXT[lang()];
    r1.querySelector('span').textContent = T.until;
    r1.querySelectorAll('button').forEach(b => { b.textContent = b.dataset.v === '1' ? T.goal : T.time; b.setAttribute('aria-pressed', String(b.dataset.v === (on ? '1' : '0'))); });
    r2.hidden = !on; inp.value = n; r2.querySelector('b').textContent = '🎯 ' + n + ' ' + (o.unit[lang()] || o.unit.en);
    hides.forEach(h => h.hidden = on);
  }
  r1.querySelectorAll('button').forEach(b => b.onclick = () => { on = b.dataset.v === '1'; LS.set(o.key + '-goalon', on ? '1' : '0'); paint(); o.onChange && o.onChange(); });
  inp.oninput = () => { n = +inp.value; LS.set(o.key + '-goal', String(n)); paint(); o.onChange && o.onChange(); };
  paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  return { get: () => on ? n : 0, paint };
}

/* ======================= START CARD FITS THE SCREEN (22 Nov, Edgar) =======================
   "I want everything inside the home page. No scrolling." The start card shows all its content; if it is taller
   than the space between the top bar and the bottom of the screen, the whole card is zoomed down to fit. */
function fitHome() {
  const top = document.querySelector('.top');
  document.querySelectorAll('.card.home').forEach(card => {
    if (card.hidden) return;
    card.style.zoom = 1; card.style.setProperty('--hmax', 'none');
    const r = card.getBoundingClientRect(), topB = top ? top.getBoundingClientRect().bottom : 0;
    const avail = r.bottom - topB - 10, need = card.scrollHeight + (card.offsetHeight - card.clientHeight);
    const z = need > avail ? Math.max(0.5, avail / need) : 1;
    card.style.zoom = z;
    card.style.setProperty('--hmax', Math.floor(avail / z) + 'px');   // fallback only if even the smallest zoom is not enough
  });
}
if (typeof document !== 'undefined') {
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; fitHome(); }); };
  later(); addEventListener('resize', later); addEventListener('orientationchange', later);
  document.fonts && document.fonts.ready.then(later); addEventListener('load', later);
  document.querySelectorAll('.card.home').forEach(c => new MutationObserver(later)
    .observe(c, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true }));
}

/* full screen while playing — hides the phone browser's address bar (Edgar 14 Dec). Needs a tap; ignored where not allowed (iPhone Safari). */
export function goFull() { try { const d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen; if (!document.fullscreenElement && !document.webkitFullscreenElement && rq) { const r = rq.call(d, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } } catch (e) {} }
