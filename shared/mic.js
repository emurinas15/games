/* Bamboo Physio game kit — voice recordings made by the player (31 Dec 2026, Edgar: Blob Talk).
   Recordings are kept ONLY in this browser on this device (IndexedDB) and never leave it. The microphone is open only
   between startRec() and stop()/cancel(), never during a game.
     listClips() / addClip(buf,type) / delClip(id)     the saved recordings, oldest first: {id,buf,type}
     startRec(ac,{max,onLevel,onEnd})                  onLevel(0..1) while recording; onEnd({buf,type}) once, after stop() or max seconds
     prepVoice(ac,arrayBuffer)                         → {buf,start,dur,gain,env}: silence cut off both ends, even loudness, mouth levels; null = nothing heard */

/* ---------- storage (falls back to memory if the browser blocks it, e.g. private mode) ---------- */
let mem = null, memId = 1;
const open = () => new Promise((res, rej) => { let r; try { r = indexedDB.open('bp-voice', 1); } catch (e) { return rej(e); }
  r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function tx(mode, fn) { const db = await open(); try { return await new Promise((res, rej) => { const t = db.transaction('clips', mode), q = fn(t.objectStore('clips')); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => rej(t.error); }); } finally { db.close(); } }
export async function listClips() { if (mem) return [...mem]; try { return await tx('readonly', s => s.getAll()); } catch (e) { mem = []; return []; } }
export async function addClip(buf, type) {
  if (!mem) try { const id = await tx('readwrite', s => s.add({ buf, type })); try { navigator.storage.persist().catch(() => {}); } catch (e) {} return { id, saved: true }; } catch (e) { mem = await listClips().catch(() => []); mem = mem || []; }
  const id = 'm' + memId++; mem.push({ id, buf, type }); return { id, saved: false };
}
export async function delClip(id) { if (mem) mem = mem.filter(c => c.id !== id); if (typeof id === 'number') await tx('readwrite', s => s.delete(id)); }

/* ---------- recording ---------- */
const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };   // iPhone: "playback" (used by the games) blocks the microphone
export async function startRec(ac, { max = 20, onLevel, onEnd }) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) throw new Error('nomic');
  session('play-and-record');
  let stream, rec, src;
  const free = () => { if (src) try { src.disconnect(); } catch (e) {} if (stream) stream.getTracks().forEach(t => t.stop()); session('playback'); if (ac.state !== 'running') ac.resume().catch(() => {}); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true }, video: false });
    if (ac.state !== 'running') await ac.resume().catch(() => {});
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t));
    rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 96000 } : {});
    src = ac.createMediaStreamSource(stream);
  } catch (e) { free(); throw e; }
  const an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const d = new Uint8Array(an.fftSize), parts = []; let dropped = false, over = false;
  const lvl = setInterval(() => { an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; onLevel && onLevel(Math.min(1, Math.sqrt(s / d.length) / 128 * 6)); }, 40);
  const end = () => { if (over) return; over = true; clearInterval(lvl); clearTimeout(lim); document.removeEventListener('visibilitychange', hid); if (rec.state !== 'inactive') rec.stop(); else done(); };
  let sent = false;
  const done = async () => { if (sent) return; sent = true; over = true; clearInterval(lvl); clearTimeout(lim); free(); if (!dropped) { const b = new Blob(parts, { type: rec.mimeType }); onEnd({ buf: await b.arrayBuffer(), type: rec.mimeType }); } };
  rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); }; rec.onstop = done;
  const hid = () => { if (document.hidden) end(); }; document.addEventListener('visibilitychange', hid);
  const lim = setTimeout(end, max * 1000);
  rec.start();
  return { stop: end, cancel() { dropped = true; end(); } };
}

/* ---------- getting a recording ready to play ---------- */
export async function prepVoice(ac, ab) { return shape(await ac.decodeAudioData(ab.slice(0))); }
export function shape(buf) {
  const x = buf.getChannelData(0), sr = buf.sampleRate, n = Math.round(sr * .02), rms = []; let peak = 0;
  for (let i = 0; i < x.length; i += n) { let s = 0, m = Math.min(n, x.length - i); for (let j = 0; j < m; j++) { const v = x[i + j]; s += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); } rms.push(Math.sqrt(s / m)); }
  const top = [...rms].sort((a, b) => b - a), loud = top[Math.floor(top.length * .1)] || 0;
  if (loud < .003) return null;                                   // nobody spoke
  const th = loud * .12; let a = rms.findIndex(v => v > th), b = rms.length - 1; while (b > a && rms[b] <= th) b--;
  const start = Math.max(0, a * .02 - .08), end = Math.min(buf.duration, (b + 1) * .02 + .2);
  return { buf, start, dur: end - start, gain: Math.min(.95 / peak, .24 / loud, 8), env: rms.slice(Math.floor(start / .02)).map(v => Math.min(1, v / loud)) };
}
