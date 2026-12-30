/* Bamboo Physio game kit — keeps the camera, the player tracking and the sound alive (30 Dec 2026, Edgar).
   Problem: games often went silent or sat on "waiting for camera" until every other app was closed. Causes found:
   - a game left open in another tab / in the background kept holding the camera, so the next one could not get it
   - a camera that was busy for a moment was tried only once; a camera that froze mid-game was never reopened
   - sound paused by the phone (screen lock, call, other app) was only woken in some games, and never on iPhone ("interrupted")
   - nothing kept the screen on, so the phone could lock mid-game (which pauses both)
   - the graphics chip can drop the tracker while in the background: it then sees nobody, forever
   Nothing is recorded or sent. Every game uses openCam / closeCam / makeTracker / guardAudio from here. */

const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
const wait = ms => new Promise(r => setTimeout(r, ms));
const race = (p, ms, name) => { let id; return Promise.race([p, new Promise((_, rej) => { id = setTimeout(() => rej(new Error(name)), ms); })]).finally(() => clearTimeout(id)); };
const visible = () => document.hidden ? new Promise(r => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); }) : Promise.resolve();

/* ---------- small note at the bottom of the screen (never over the face) ---------- */
const TXT = {
  en: { cam: '📷 The camera is coming back…', busy: '📷 Another app is using the camera. Close it and the game goes on.', snd: '🔈 Tap anywhere for sound' },
  he: { cam: '📷 המצלמה חוזרת…', busy: '📷 אפליקציה אחרת משתמשת במצלמה. סגרו אותה והמשחק ימשיך.', snd: '🔈 נגיעה במסך תחזיר את הצליל' } };
let pill = null, pillKey = '';
function note(key) {
  if (key === pillKey) return; pillKey = key;
  if (!key) { if (pill) pill.hidden = true; return; }
  if (!pill) { pill = document.createElement('div'); pill.id = 'dev-note'; pill.setAttribute('role', 'status');
    pill.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:60;max-width:88vw;background:#FFF8EC;border:3px solid #2b2118;border-radius:22px;box-shadow:0 4px 0 #2b2118;padding:8px 18px;font:600 17px/1.3 Fredoka,Andika,sans-serif;color:#2b2118;text-align:center;pointer-events:none';
    document.body.appendChild(pill); }
  pill.dir = lang() === 'he' ? 'rtl' : 'ltr'; pill.textContent = TXT[lang()][key]; pill.hidden = false;
}

/* ======================= CAMERA ======================= */
const cam = { video: null, stream: null, want: null, busy: null, vt: -1, still: 0, fails: 0, nextTry: 0, waitT: 0 };
const drop = s => { if (s) s.getTracks().forEach(t => t.stop()); };
function release() { drop(cam.stream); cam.stream = null; cam.vt = -1; cam.still = 0; }

async function granted() { try { return (await navigator.permissions.query({ name: 'camera' })).state === 'granted'; } catch (e) { return false; } }
async function getStream(c) {
  const p = navigator.mediaDevices.getUserMedia(c);
  p.catch(() => {});
  if (!(await granted())) return p;   // the permission question may be on the screen: wait for the answer
  let late = false; p.then(s => { if (late) drop(s); }, () => {});
  try { return await race(p, 9000, 'camslow'); } catch (e) { late = true; throw e; }
}
async function attach(video, tries) {
  let err = null;
  for (let i = 0; i < tries; i++) {
    await visible(); if (!cam.want) throw new Error('closed');
    if (i) await wait(500 * i);
    const last = i === tries - 1 && i > 0; let s = null;
    try {
      s = await getStream({ video: last ? true : cam.want, audio: false });   // last try: any camera, any size
      if (!cam.want) { drop(s); throw new Error('closed'); }
      if (document.hidden) { drop(s); i--; continue; }                         // left meanwhile: start over on return
      video.srcObject = s;
      await race(video.play(), 5000, 'noplay');
      for (let k = 0; k < 50 && video.readyState < 2; k++) await wait(100);     // a real picture, not just an open camera
      if (video.readyState < 2) throw new Error('nopicture');
      cam.stream = s; cam.vt = -1; cam.still = 0; cam.fails = 0; return s;
    } catch (e) {
      drop(s); err = e; if (document.hidden) { i--; continue; }
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.message === 'closed')) throw e;
    }
  }
  throw err || new Error('nocam');
}
/* opens the camera into <video>, tries again if it is busy, and keeps it open until closeCam() */
export async function openCam(video, size = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  if (cam.busy) await cam.busy.catch(() => {});
  release(); cam.video = video;
  cam.want = { facingMode: size.facing || 'user', width: { ideal: size.w || 640 }, height: { ideal: size.h || 480 } };
  cam.busy = attach(video, 4);
  try { const s = await cam.busy; awake(); return s; } catch (e) { cam.want = null; throw e; } finally { cam.busy = null; }
}
export function closeCam() { cam.want = null; release(); note(''); if (lock) { lock.release().catch(() => {}); lock = null; } }
function reopen() {
  if (!cam.want || cam.busy || document.hidden || performance.now() < cam.nextTry) return;
  release();
  cam.busy = attach(cam.video, 2);
  cam.busy.catch(() => { cam.fails++; cam.nextTry = performance.now() + Math.min(5000, 1000 * cam.fails); }).finally(() => { cam.busy = null; });
}
function checkCam() {
  if (!cam.want || document.hidden) return;
  if (!cam.stream && cam.waitT && performance.now() - cam.waitT > 1500) note(cam.fails > 1 ? 'busy' : 'cam');
  if (cam.busy) return;
  const v = cam.video, t = cam.stream && cam.stream.getVideoTracks()[0];
  if (!t || t.readyState === 'ended') { cam.waitT = cam.waitT || performance.now(); return reopen(); }
  if (v.paused) v.play().catch(() => {});
  if (v.currentTime === cam.vt) cam.still++; else { cam.still = 0; cam.vt = v.currentTime; cam.waitT = 0; if (pillKey !== 'snd') note(''); }
  if (cam.still >= 4) { cam.waitT = performance.now(); reopen(); }              // 4 s without a new picture
}

/* the screen stays on while the camera is in use */
let lock = null;
function awake() { if (!cam.want || document.hidden || !('wakeLock' in navigator) || (lock && !lock.released)) return;
  navigator.wakeLock.request('screen').then(l => { if (cam.want) lock = l; else l.release(); }).catch(() => {}); }

/* ======================= SOUND ======================= */
const acs = [];
export function guardAudio(ac) {
  if (!ac || acs.some(g => g.ac === ac)) return ac;
  acs.push({ ac, ran: ac.state === 'running', t: -1, still: 0, off: 0 });
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iPhone: also play when the side switch is on silent
  ac.addEventListener('statechange', () => { if (ac.state !== 'running' && !document.hidden) wake(ac); });
  return ac;
}
function wake(ac) { if (ac.state !== 'running' && ac.state !== 'closed') { try { ac.resume().catch(() => {}); } catch (e) {} } }
const wakeAll = () => { if (!document.hidden) acs.forEach(g => wake(g.ac)); };
['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, wakeAll, { capture: true, passive: true }));   // stays on for good
function checkSound() {
  if (document.hidden) return;
  let silent = false; const b = document.getElementById('snd'), muted = b && b.getAttribute('aria-pressed') === 'true';
  for (const g of acs) {
    const a = g.ac; if (a.state === 'closed') continue;
    if (a.state === 'running') { g.ran = true; g.off = 0;
      if (a.currentTime === g.t) g.still++; else { g.still = 0; g.t = a.currentTime; }
      if (g.still >= 3) { g.still = 0; a.suspend().then(() => a.resume()).catch(() => {}); }   // says "running" but its clock stands still
    } else if (g.ran) { wake(a); if (++g.off >= 3) silent = true; }
  }
  if (silent && !muted) { if (!pillKey) note('snd'); } else if (pillKey === 'snd') note('');
}

/* ======================= TRACKER (finds the player in the picture) ======================= */
const models = {};
function getModel(url) {   // downloaded once, then kept in the browser, so the next start doesn't depend on the connection
  return models[url] = models[url] || (async () => {
    let box = null; try { box = await caches.open('bp-models-1'); const hit = await box.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
    let err; for (let i = 0; i < 3; i++) { if (i) await wait(800 * i);
      try { const r = await fetch(url); if (!r.ok) throw new Error('model ' + r.status);
        const b = await race(r.arrayBuffer(), 90000, 'modelslow');
        if (box) box.put(url, new Response(b.slice(0))).catch(() => {}); return new Uint8Array(b); } catch (e) { err = e; } }
    throw err;
  })().catch(e => { delete models[url]; throw e; });
}
const EMPTY = () => ({ landmarks: [], worldLandmarks: [], segmentationMasks: [], faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [], close() {} });
/* Kind = vision.PoseLandmarker / vision.FaceLandmarker. Rebuilds itself if the phone drops the graphics memory. */
export async function makeTracker(Kind, files, opts) {
  const { modelAssetPath, delegate } = opts.baseOptions; let cur = null, lost = false, fixing = false, bad = 0, builds = 0;
  async function build(d) {
    const model = await getModel(modelAssetPath);
    const canvas = document.createElement('canvas');
    const p = Kind.createFromOptions(files, { ...opts, canvas, baseOptions: { modelAssetBuffer: model.slice(), delegate: d } });
    let late = false; p.then(t => { if (late) try { t.close(); } catch (e) {} }, () => {});
    let t; try { t = await race(p, d === 'GPU' ? 15000 : 90000, 'timeout'); } catch (e) { late = true; throw e; }
    canvas.addEventListener('webglcontextlost', () => { if (cur === t) { lost = true; fix(); } });
    return t;
  }
  async function fix() {
    if (fixing) return; fixing = true; const old = cur; builds++;
    try { await visible(); let t; try { t = await build(builds > 2 ? 'CPU' : delegate); } catch (e) { t = await build('CPU'); }
      cur = t; lost = false; bad = 0; try { old.close(); } catch (e) {} }
    catch (e) { console.warn('tracker', e); setTimeout(() => { if (lost) fix(); }, 4000); }
    finally { fixing = false; }
  }
  cur = await build(delegate);
  return new Proxy({}, { get(_, k) {
    if (k === 'then') return undefined;
    if (k === 'detectForVideo') return (...a) => {
      if (lost) return EMPTY();
      try { const r = cur.detectForVideo(...a); bad = 0; return r; }
      catch (e) { if (++bad >= 10) { lost = true; fix(); return EMPTY(); } throw e; } };
    const v = cur[k]; return typeof v === 'function' ? v.bind(cur) : v; } });
}

/* ======================= LEAVING AND COMING BACK ======================= */
function leave() { release(); acs.forEach(g => { if (g.ac.state === 'running') g.ac.suspend().catch(() => {}); }); }   // free the camera for the next app right away
function back() { if (document.hidden) return; acs.forEach(g => { g.off = 0; }); wakeAll(); cam.nextTry = 0; awake(); checkCam(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else back(); });
addEventListener('pagehide', leave); addEventListener('pageshow', back); addEventListener('focus', wakeAll);
setInterval(() => { checkCam(); checkSound(); }, 1000);
