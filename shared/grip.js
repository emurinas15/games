/* Open or closed hand? (31 Dec 2026, for Finish the Picture; reusable)
   The body tracker only knows where the hand is. This cuts a small picture around the hand and asks MediaPipe's hand model for the
   fingers: fingertips far from the wrist = open, curled in = closed. Limits set on 4,800 labelled hand samples (open 1.6 and up, closed mostly under 1.2).
   Only a few looks per second, one hand at a time, so the game stays quick. On the device; nothing is recorded or sent.
     const G = makeGrip(); G.load(vision, files)              in the background; until it is ready every answer is null
     G.look(video, [{key, x, y, size}], activeKey, now)       hand positions in video pixels, size = shoulder width
     G.get(key, now) -> 'open' | 'closed' | null (can't tell) */
export function openness(P) {   // P = 21 hand points
  const d = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y, (P[a].z || 0) - (P[b].z || 0)); let s = 0;
  for (const [tip, base] of [[8, 5], [12, 9], [16, 13], [20, 17]]) s += d(tip, 0) / Math.max(d(base, 0), 1e-6);
  return s / 4;
}
export function makeGrip() {
  const S = {}, cv = document.createElement('canvas'), g = cv.getContext('2d'), N = 224; cv.width = cv.height = N; let L = null, last = 0, cost = 25, turn = 0;
  function feed(key, v, now) {
    const s = S[key] || (S[key] = { v: null, st: null, n: 0, t: 0 }); if (v == null) return; if (now - s.t > 1200) { s.v = null; s.st = null; s.n = 0; }
    s.t = now; s.v = s.v == null ? v : s.v * .45 + v * .55; const want = s.st === 'open' ? (s.v < 1.3 ? 'closed' : 'open') : s.st === 'closed' ? (s.v > 1.5 ? 'open' : 'closed') : s.v > 1.45 ? 'open' : s.v < 1.32 ? 'closed' : null;
    if (want === s.st) s.n = 0; else if (++s.n >= 2) { s.st = want; s.n = 0; }   // two looks in a row must agree
  }
  return {
    get ready() { return !!L; }, get cost() { return cost; }, feed,
    async load(vision, files) {
      if (L) return true;
      for (const d of ['GPU', 'CPU']) try { L = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: d }, runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: .35, minHandPresenceConfidence: .35 }); return true; } catch (e) { /* try the next one */ }
      return false;
    },
    look(video, hands, active, now) {
      if (!L || !hands.length || now - last < Math.min(300, Math.max(70, cost * 3))) return; last = now; turn++;
      const a = hands.find(h => h.key === active), rest = hands.filter(h => h !== a), h = a && (turn % 4 || !rest.length) ? a : rest[turn % rest.length] || a; if (!h) return;
      const z = Math.max(70, h.size * 1.1), t0 = performance.now(); let r = null; g.fillStyle = '#777'; g.fillRect(0, 0, N, N); g.drawImage(video, h.x - z / 2, h.y - z / 2, z, z, 0, 0, N, N);
      try { r = L.detect(cv); } catch (e) { return; } cost += (performance.now() - t0 - cost) * .2;
      const W = r.worldLandmarks && r.worldLandmarks[0], P = r.landmarks && r.landmarks[0]; if (P) { feed(h.key, openness(W || P), now); if (S[h.key]) S[h.key].miss = 0; } else if (S[h.key] && ++S[h.key].miss >= 3) S[h.key].st = null;   // not readable any more: say so, the game then uses holding still
    },
    get(key, now) { const s = S[key]; return s && now - s.t < 1200 ? s.st : null; }
  };
}
