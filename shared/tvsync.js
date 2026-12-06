/* Bamboo Physio · TV delay test (6 Dec 2026, Edgar)
   When the phone is mirrored to a TV, the TV shows (and plays) everything a little late. This measures how late.
   No flashing anywhere (safe for photosensitive epilepsy). A grown-up does it, about 20 seconds:
     1. "Tap when you hear the bell" — 3 bells at uneven gaps. Reaction taps give a rough delay (± ~0.1 s),
        enough to know which beat each later tap belongs to (a delay can be longer than one beat).
     2. "Tap along with the drum" — 14 steady beats. After a few beats people anticipate instead of reacting,
        so reaction time drops out. First 3 taps dropped, middle value of the rest = the delay.
   Consistency check: if the taps are too scattered (weak rhythm, distraction, a toddler on the phone) the
   result is not saved — "Let's try again". After 2 misses, the usual delay for this kind of phone is offered.
   Nothing on the phone moves with the beat (a mirrored phone shows it at the same moment as the phone,
   which would give 0); the drum only bounces when YOU tap.
   The sound must come out of the TV's own speakers (a soundbar / Bluetooth speaker adds its own delay).
   A web page can't tell that the screen is being mirrored; the store apps can (iOS UIScreen.isCaptured,
   Android DisplayManager) and then use tvDefault() / this test automatically.

   Usage:  import { openTvSync, tvDefault } from '../shared/tvsync.js';
           openTvSync({ lang: () => lang, onDone: sec => { ... } });   // sec = measured seconds, or null if cancelled
   Test:   window.__tvSim = { lag: .8, rt: .27, jit: .03 } before opening → taps itself.                        */
import { audio, S, musicStart, musicStop } from './kit.js';

const DEV = (() => { const u = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(u) ? 'and' : 'pc'; })();
/* usual mirroring delay when nothing was measured: AirPlay ≈ ½ s, Android Cast / Smart View ≈ 1 s, computer (often a cable) ≈ ¼ s */
const USUAL = { ios: .5, and: 1, pc: .25 };
export const tvDefault = () => USUAL[DEV];

const IOI = .7, BEATS = 14, DROP = 3, MIN_USE = 6, MAX_SD = .08, RT = .27;   // beat every 0.7 s; reaction time of a grown-up to a bell ≈ 0.27 s
const fmt = s => String(Math.round(s * 20) / 20);

const T = {
  en: { title: '📺 Measure the TV delay', lead: 'For a grown-up, about 20 seconds.',
    how: ['Turn the TV sound up — use the TV’s own speakers.', 'Hold the phone and look at the TV, not the phone.', 'Listen, and tap the big drum on the phone.'],
    start: 'Start', cancel: 'Cancel',
    p1: '1 of 2 · Tap the drum as soon as you hear the bell 🔔', p2: '2 of 2 · Now tap along with the drum beat 🥁', wait: 'Listen…',
    ok: v => 'Your TV delay: ' + v + (v === '1' ? ' second' : ' seconds'), okP: 'Saved on this phone. The bats will be fair on this TV.', done: 'Done', again: 'Measure again',
    noBell: 'We didn’t get 3 taps for the bells. Is the TV sound up?',
    messy: 'The taps were a bit scattered. Let’s try again — tap steadily with the drum.',
    usual: v => 'Use the usual delay (' + v + ' s)', usualP: 'Still not working? You can use the usual delay for this kind of phone.' },
  he: { title: '📺 מדידת השהיית הטלוויזיה', lead: 'למבוגר, בערך 20 שניות.',
    how: ['הגבירו את הקול בטלוויזיה — ברמקולים של הטלוויזיה עצמה.', 'החזיקו את הטלפון והסתכלו על הטלוויזיה, לא על הטלפון.', 'הקשיבו, והקישו על התוף הגדול בטלפון.'],
    start: 'מתחילים', cancel: 'ביטול',
    p1: '1 מתוך 2 · הקישו על התוף ברגע שאתם שומעים את הפעמון 🔔', p2: '2 מתוך 2 · עכשיו הקישו יחד עם קצב התוף 🥁', wait: 'מקשיבים…',
    ok: v => 'השהיית הטלוויזיה שלכם: ' + v + ' שניות', okP: 'נשמר בטלפון הזה. העטלפים יהיו הוגנים מול הטלוויזיה הזאת.', done: 'סיום', again: 'למדוד שוב',
    noBell: 'לא קיבלנו 3 הקשות לפעמונים. הקול בטלוויזיה מוגבר?',
    messy: 'ההקשות היו קצת מפוזרות. ננסה שוב — הקישו בקצב קבוע יחד עם התוף.',
    usual: v => 'להשתמש בהשהיה הרגילה (' + v + ' שנ׳)', usualP: 'עדיין לא מצליח? אפשר להשתמש בהשהיה הרגילה לסוג הטלפון הזה.' }
};

const CSS = `
.tvs{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(43,33,24,.4)}
.tvs[hidden]{display:none}
.tvs-box{width:min(440px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;background:#FFF8EC;border:4px solid #2b2118;border-radius:30px;box-shadow:0 6px 0 #2b2118;padding:14px 16px 12px;font-family:Andika,Fredoka,sans-serif;color:#2b2118;text-align:center}
.tvs-box h2{font:900 24px Grandstander,Fredoka,sans-serif;margin:0 0 4px}
.tvs-box p{font:600 16px Fredoka,sans-serif;margin:6px 0;line-height:1.3}
.tvs-box ol{text-align:start;margin:6px 0 10px;padding-inline-start:24px}.tvs-box li{font-size:16px;margin:4px 0;line-height:1.3}
.tvs-box li::marker{font-weight:900;color:#3E8E46}
.tvs-go{display:block;width:100%;border:4px solid #2b2118;border-radius:999px;background:#5DB760;color:#fff;font:900 26px Grandstander,Fredoka,sans-serif;padding:8px 0 6px;box-shadow:0 5px 0 #2b2118;cursor:pointer;-webkit-text-stroke:1.2px #2b2118;paint-order:stroke fill;margin:8px 0 4px}
.tvs-go:active{transform:translateY(4px);box-shadow:0 1px 0 #2b2118}
.tvs-soft{display:block;margin:8px auto 0;background:#fff;border:3px solid #2b2118;border-radius:999px;padding:6px 18px;font:700 16px Fredoka,sans-serif;color:#2b2118;box-shadow:0 3px 0 #2b2118;cursor:pointer}
.tvs-pad{display:block;margin:10px auto 6px;width:min(220px,46vh);height:min(220px,46vh);border-radius:50%;border:5px solid #2b2118;background:radial-gradient(circle at 40% 35%,#FFE9A8,#F6B94C 70%);box-shadow:0 7px 0 #2b2118;font-size:min(110px,23vh);line-height:1;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.tvs-pad.hit{animation:tvsHit .16s ease-out}
@keyframes tvsHit{40%{transform:scale(.93,.9) translateY(4px)}}
.tvs-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;min-height:16px;margin:4px 0}
.tvs-dots i{width:12px;height:12px;border-radius:50%;border:2px solid #2b2118;background:#fff}.tvs-dots i.on{background:#5DB760}
.tvs-big{font:900 30px Grandstander,Fredoka,sans-serif;margin:8px 0}
.tvs-st{min-height:22px;font:700 17px Fredoka,sans-serif}
@media (max-height:520px){.tvs-box{padding:8px 12px}.tvs-box h2{font-size:20px}.tvs-box li{font-size:14px;margin:2px 0}.tvs-go{font-size:22px;margin:4px 0}}
`;

let el = null;
function build() {
  if (el) return el;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.className = 'tvs'; el.hidden = true;
  el.innerHTML = '<div class="tvs-box" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(el);
  return el;
}

/* sounds go straight to the speakers (not through the music/sfx buses), so they play even when the game's sound is off */
function bell(a, t) {
  const g = a.createGain(); g.connect(a.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .9);
  for (const [f, v] of [[1320, 1], [2640, .35], [3960, .15]]) { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + .95); }
}
function drum(a, t, accent) {   // short woody "tok" + a low thump: a sharp start makes the beat easy to place
  const g = a.createGain(); g.connect(a.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(accent ? .6 : .48, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + .22);
  const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(accent ? 900 : 760, t); o.frequency.exponentialRampToValueAtTime(420, t + .08);
  o.connect(g); o.start(t); o.stop(t + .25);
  const k = a.createOscillator(), kg = a.createGain(); k.frequency.setValueAtTime(150, t); k.frequency.exponentialRampToValueAtTime(55, t + .15);
  kg.gain.setValueAtTime(.5, t); kg.gain.exponentialRampToValueAtTime(.001, t + .18); k.connect(kg); kg.connect(a.destination); k.start(t); k.stop(t + .2);
}

const median = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
const sd = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length); };

/* the maths, kept apart so it can be tested: bells/beats/taps are times in ms (performance clock) */
export function tvSolve(bells, belltaps, beats, taps) {
  if (belltaps.length < bells.length) return { ok: false, why: 'noBell' };
  const rough = Math.max(0, median(bells.map((b, i) => (belltaps[i] - b) / 1000)) - RT);
  const off = [];
  for (const t of taps) {   // each tap belongs to the beat that best fits the rough delay
    let best = null;
    for (const b of beats) { const o = (t - b) / 1000; if (best === null || Math.abs(o - rough) < Math.abs(best - rough)) best = o; }
    if (best !== null) off.push(best);
  }
  const use = off.slice(DROP);
  if (use.length < MIN_USE) return { ok: false, why: 'messy', rough };
  const m = median(use), keep = use.filter(o => Math.abs(o - m) < .2);   // up to 2 wild taps don't count; more = scattered
  if (keep.length < Math.max(MIN_USE, use.length - 2)) return { ok: false, why: 'messy', rough };
  const s = sd(keep), lag = Math.min(2.5, Math.max(0, median(keep)));
  if (s > MAX_SD || Math.abs(lag - rough) > .35) return { ok: false, why: 'messy', rough, sd: s };
  return { ok: true, lag: Math.round(lag * 20) / 20, sd: s, rough };
}

export function openTvSync({ lang = () => 'en', onDone = () => {} } = {}) {
  build();
  const box = el.querySelector('.tvs-box');
  let fails = 0, timers = [], musicWas = false, closed = false;
  const u = () => T[lang() === 'he' ? 'he' : 'en'];
  const dir = () => { box.dir = lang() === 'he' ? 'rtl' : 'ltr'; };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const close = v => { if (closed) return; closed = true; clear(); el.hidden = true; if (musicWas) musicStart(); onDone(v); };
  musicWas = !!(S.mu && S.mu.on); if (musicWas) musicStop();

  function intro() {
    dir(); const t = u();
    box.innerHTML = '<h2>' + t.title + '</h2><p>' + t.lead + '</p><ol>' + t.how.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
      '<button class="tvs-go" id="tvs-start">' + t.start + '</button><button class="tvs-soft" id="tvs-x">' + t.cancel + '</button>';
    box.querySelector('#tvs-start').onclick = run; box.querySelector('#tvs-x').onclick = () => close(null);
  }

  function run() {
    const a = audio(); if (!a) { close(null); return; }
    dir(); const t = u();
    box.innerHTML = '<p class="tvs-st" id="tvs-st">' + t.wait + '</p><button class="tvs-pad" id="tvs-pad" aria-label="drum">🥁</button><div class="tvs-dots" id="tvs-dots"></div>' +
      '<button class="tvs-soft" id="tvs-x">' + t.cancel + '</button>';
    const pad = box.querySelector('#tvs-pad'), stEl = box.querySelector('#tvs-st'), dots = box.querySelector('#tvs-dots');
    box.querySelector('#tvs-x').onclick = () => close(null);
    dots.innerHTML = '<i></i>'.repeat(3 + BEATS);
    /* audio clock → performance clock (no output latency added: we want everything between the game and the ear) */
    const p0 = performance.now(), c0 = a.currentTime, perf = ct => p0 + (ct - c0) * 1000;
    const bells = [], beats = [], belltaps = [], taps = [];
    let tb = c0 + .9;
    for (let i = 0; i < 3; i++) { bell(a, tb); bells.push(perf(tb)); tb += 2.6 + Math.random() * .9; }   // uneven gaps: no rhythm to guess
    const b0 = tb + .6;
    for (let i = 0; i < BEATS; i++) { const bt = b0 + i * IOI; drum(a, bt, i % 4 === 0); beats.push(perf(bt)); }
    const phase2At = perf(b0) - 900, end = perf(b0 + (BEATS - 1) * IOI) + 2600;
    let ph = 1; stEl.textContent = t.p1;
    timers.push(setTimeout(() => { ph = 2; stEl.textContent = t.p2; }, phase2At - performance.now()));
    const mark = () => { const n = belltaps.length + taps.length, d = dots.children[Math.min(n - 1, dots.children.length - 1)]; if (d) d.classList.add('on');
      pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); };
    const tap = ts => {
      if (closed) return;
      if (ph === 1 || ts < phase2At) { if (belltaps.length < 3) { belltaps.push(ts); mark(); } }
      else { taps.push(ts); mark(); }
    };
    pad.onpointerdown = e => { e.preventDefault(); tap(e.timeStamp > 1e12 ? performance.now() : e.timeStamp); };
    const sim = window.__tvSim;
    if (sim) {   // testing: tap by itself — reaction to bells, then anticipation on the beats
      const j = () => (Math.random() * 2 - 1) * (sim.jit ?? .03) * 1000;
      bells.forEach(b => timers.push(setTimeout(() => tap(performance.now()), b + (sim.lag + (sim.rt ?? RT)) * 1000 + j() - performance.now())));
      beats.forEach((b, i) => { if (i >= (sim.skip ?? 0)) timers.push(setTimeout(() => tap(performance.now()), b + sim.lag * 1000 + j() + (i < 2 ? 150 : 0) - performance.now())); });
    }
    timers.push(setTimeout(() => result(tvSolve(bells, belltaps, beats, taps)), end - performance.now()));
  }

  function result(r) {
    dir(); const t = u(); clear();
    window.__tvLast = r;
    if (r.ok) {
      const v = fmt(r.lag);
      box.innerHTML = '<h2>✓</h2><p class="tvs-big">' + t.ok(v) + '</p><p>' + t.okP + '</p>' +
        '<button class="tvs-go" id="tvs-ok">' + t.done + '</button><button class="tvs-soft" id="tvs-again">' + t.again + '</button>';
      box.querySelector('#tvs-ok').onclick = () => close(r.lag);
      box.querySelector('#tvs-again').onclick = run;
      return;
    }
    fails++;
    const usual = tvDefault();
    box.innerHTML = '<p class="tvs-big">🙂</p><p>' + (r.why === 'noBell' ? t.noBell : t.messy) + '</p>' +
      '<button class="tvs-go" id="tvs-again">' + t.again + '</button>' +
      (fails >= 2 ? '<p>' + t.usualP + '</p><button class="tvs-soft" id="tvs-usual">' + t.usual(fmt(usual)) + '</button>' : '') +
      '<button class="tvs-soft" id="tvs-x">' + t.cancel + '</button>';
    box.querySelector('#tvs-again').onclick = run;
    box.querySelector('#tvs-x').onclick = () => close(null);
    const us = box.querySelector('#tvs-usual'); if (us) us.onclick = () => close(usual);
  }

  closed = false; el.hidden = false; intro();
  return { close: () => close(null) };
}
