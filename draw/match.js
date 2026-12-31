/* Finish the Picture — Silly mode, the matcher. The doodle always turns into something real (31 Dec 2026, Edgar: not a doodle with eyes and
   legs, and not a joke that ignores the doodle; something in between).
   1) compare the doodle, and parts of it, with the line of every picture in shapes.js (position, direction, stretch and tilt all count)
   2) take one of the closest pictures. The parts that are added keep their real proportions; the doodle decides which one it is, its size, tilt and
      stretch. The child's line itself stays; only a doodle that is far from everything leans a little towards the picture (keepOf).
   3) a big tangle becomes something that is a tangle in real life: spaghetti, wool, a nest, curly hair. All on the device. */
import { INK, F, L, O, eyes, mouth, face, head, crayon, ptsPath, scribble, critter, clamp, lerp, ease, pop, KIND } from './pen.js';
import { LIB, useCtx } from './shapes.js';
import { makeSilly as creature, makeDuo, resample, bbox, classify } from './silly.js';
export { makeDuo, bbox };

/* how much of the child's own line stays (1 = exactly the doodle). Edgar: "just a minimal amount necessary, if you can keep it realistic without
   straightening any lines, that's best; we're going for funny". Close to the picture: untouched. Far from everything: it leans towards the picture. */
const keepOf = cost => clamp(1 - (cost - .09) * 2.6, .55, 1);
const N = 40, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const smooth = (P, r) => { for (; r > 0; r--) P = P.map((p, i) => i && i < P.length - 1 ? { x: (P[i - 1].x + 2 * p.x + P[i + 1].x) / 4, y: (P[i - 1].y + 2 * p.y + P[i + 1].y) / 4 } : p); return P; };
const plen = P => P.reduce((a, p, i) => i ? a + dist(p, P[i - 1]) : 0, 0);
/* centred points, size 1, plus the direction of the line at every point */
function norm(P, closed) {
  const n = P.length, cx = P.reduce((a, p) => a + p.x, 0) / n, cy = P.reduce((a, p) => a + p.y, 0) / n; let s = 0; for (const p of P) s += (p.x - cx) ** 2 + (p.y - cy) ** 2; s = Math.sqrt(s / n) || 1;
  const X = P.map(p => (p.x - cx) / s), Y = P.map(p => (p.y - cy) / s), U = [], V = [];
  for (let i = 0; i < n; i++) { const a = closed ? (i - 1 + n) % n : Math.max(0, i - 1), b = closed ? (i + 1) % n : Math.min(n - 1, i + 1), x = X[b] - X[a], y = Y[b] - Y[a], l = Math.hypot(x, y) || 1; U.push(x / l); V.push(y / l); }
  return { X, Y, U, V, cx, cy, s, n };
}
/* our own path reader (M L Q C Z): much faster than asking the browser for points */
function flat(d) {
  const t = d.match(/[MLQCZ]|-?[\d.]+/g), P = []; let i = 0, cmd = '', x = 0, y = 0; const n = () => +t[i++];
  while (i < t.length) { if (/[MLQCZ]/.test(t[i])) cmd = t[i++]; if (cmd === 'Z') { P.push({ ...P[0] }); break; }
    if (cmd === 'M' || cmd === 'L') { x = n(); y = n(); P.push({ x, y }); if (cmd === 'M') cmd = 'L'; }
    else { const a = [x, y, n(), n(), n(), n()]; if (cmd === 'C') a.push(n(), n()); for (let k = 1; k <= 14; k++) { const u = k / 14, v = 1 - u; P.push(cmd === 'Q' ? { x: v * v * a[0] + 2 * v * u * a[2] + u * u * a[4], y: v * v * a[1] + 2 * v * u * a[3] + u * u * a[5] } : { x: v ** 3 * a[0] + 3 * v * v * u * a[2] + 3 * v * u * u * a[4] + u ** 3 * a[6], y: v ** 3 * a[1] + 3 * v * v * u * a[3] + 3 * v * u * u * a[5] + u ** 3 * a[7] }); } x = a[a.length - 2]; y = a[a.length - 1]; } }
  return P;
}
const d_ = e => e.d;
/* extra points on long straight pieces, so corners stay corners and edges can bend a little */
const dense = P => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(dist(a, b) / 2.5)); for (let k = 1; k <= n; k++) o.push({ x: lerp(a.x, b.x, k / n), y: lerp(a.y, b.y, k / n) }); } return o; };
let ready = null;
export function prepare() {
  if (ready) return ready;
  return ready = LIB.flatMap(t => (t.D || [t.d]).map(d => { const closed = /Z$/.test(d); let R = resample(flat(d), closed ? N + 1 : N); if (closed) R = R.slice(0, N);
    return { t, d, closed, P: R, V: [0, 1, 2, 3].map(v => { let Q = v & 1 ? [...R].reverse() : R; if (v & 2) Q = Q.map(p => ({ x: 100 - p.x, y: p.y })); return norm(Q, closed); }) }; }));
}
/* how well do two normalised lines fit (0 = the same)? shift = where a closed line starts */
function fitCost(q, m, shift, any) {
  const n = q.n; let re = 0, im = 0, ur = 0, ui = 0;
  for (let i = 0; i < n; i++) { const j = (i + shift) % n; re += q.X[i] * m.X[j] + q.Y[i] * m.Y[j]; im += q.Y[i] * m.X[j] - q.X[i] * m.Y[j]; ur += q.U[i] * m.U[j] + q.V[i] * m.V[j]; ui += q.V[i] * m.U[j] - q.U[i] * m.V[j]; }
  const a = Math.hypot(re, im), th = Math.atan2(im, re), res = Math.sqrt(Math.max(0, 1 - (a / n) ** 2)), dir = 1 - (ur * Math.cos(th) + ui * Math.sin(th)) / n;
  return { res, dir, th, cost: res * .5 + dir * .3 + (any ? Math.abs(th) * .01 : Math.max(0, Math.abs(th) - .22) * .4) };
}
function affine(q, m, shift) {   // best stretch + tilt: q ≈ M·m
  let xx = .02 * q.n, yy = .02 * q.n, xy = 0, a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < q.n; i++) { const j = (i + shift) % q.n, x = m.X[j], y = m.Y[j]; xx += x * x; yy += y * y; xy += x * y; a += q.X[i] * x; b += q.X[i] * y; c += q.Y[i] * x; d += q.Y[i] * y; }
  const D = xx * yy - xy * xy || 1e-6, M = [(a * yy - b * xy) / D, (b * xx - a * xy) / D, (c * yy - d * xy) / D, (d * xx - c * xy) / D]; let r = 0;
  for (let i = 0; i < q.n; i++) { const j = (i + shift) % q.n; r += (q.X[i] - M[0] * m.X[j] - M[1] * m.Y[j]) ** 2 + (q.Y[i] - M[2] * m.X[j] - M[3] * m.Y[j]) ** 2; } return { M, res: Math.sqrt(r / q.n) };
}
/* the parts of the doodle worth trying: all of it, all but an end, and closed loops inside it */
function parts(raw) {
  const M = 96, P = smooth(resample(raw, M), 2), len = plen(P), out = { open: [], closed: [] }, step = len / (M - 1);
  for (const [a, b] of [[0, 1], [0, .85], [.15, 1], [0, .7], [.3, 1], [.12, .88], [0, .55], [.45, 1]]) { const i = Math.round(a * (M - 1)), j = Math.round(b * (M - 1)); out.open.push({ i, j, part: b - a, Q: norm(resample(P.slice(i, j + 1), N), false), P: resample(P.slice(i, j + 1), N) }); }
  const C = []; for (let i = 0; i < M; i += 1) for (let j = i + Math.round(M * .34); j < M; j++) { const g = dist(P[i], P[j]), part = (j - i) / (M - 1); if (g < part * len * .15) C.push({ i, j, part, g: g / (part * len), k: part - g / (part * len) * 1.4 }); }
  C.sort((a, b) => b.k - a.k); for (const q of C) { if (out.closed.length >= 5) break; if (out.closed.some(o => Math.abs(o.i - q.i) + Math.abs(o.j - q.j) < 9)) continue; const S = P.slice(q.i, q.j + 1), R = resample([...S, S[0]], N + 1).slice(0, N); out.closed.push({ ...q, P: R, Q: norm(R, true) }); }
  out.all = P; out.len = len; return out;
}
export function rank(raw) {
  const S = parts(raw), A = [], full = S.closed.length && S.closed[0].part > .86;
  for (const e of prepare()) { let best = null; const W = e.closed ? S.closed : S.open;
    for (const w of W) { const pen = (1 - w.part) * (e.closed ? .3 : .3) + (e.closed ? w.g * .25 : full && !e.t.loop && !['eight', 'glasses', 'flower', 'onefish'].includes(e.t.id) ? .06 : 0);
      for (let v = 0; v < 4; v++) for (let s = 0; s < (e.closed ? N : 1); s += 2) { const r = fitCost(w.Q, e.V[v], s, e.t.any), k = r.cost + pen; if (!best || k < best.k) best = { k, w, v, s, pen, r }; } }
    if (!best) continue; if (e.closed) for (const s of [best.s - 1, best.s + 1]) { const q = (s + N) % N, r = fitCost(best.w.Q, e.V[best.v], q, e.t.any), k = r.cost + best.pen; if (k < best.k) best = { ...best, k, s: q, r }; }
    const af = affine(best.w.Q, e.V[best.v], best.s); A.push({ e, ...best, af, cost: best.k - best.r.res * .5 + (e.t.ln ? best.r.res * .5 : best.r.res * .22 + af.res * .34) }); }
  A.sort((a, b) => a.cost - b.cost); const seen = new Set(), B = A.filter(a => !seen.has(a.e.t.id) && seen.add(a.e.t.id)); return { A: B, S };   // of every picture only its best version
}

/* lay the picture on the line. Returns helpers that place details relative to the real line */
const MOOD = ['joy', 'happy', 'shock', 'happy', 'joy', 'grumpy'], RUN = ['cat', 'dog', 'mouse', 'bear', 'frog', 'penguin', 'bunny', 'hippo'];
function build(hit, S, col, R) {
  const { e, w, v, s, af, r } = hit, t = e.t, m = e.V[v], q = w.Q, sz = 500 * (t.z || 1);
  const U = w.P, th = t.any ? r.th : clamp(r.th * .7, -.3, .3), co = Math.cos(th), si = Math.sin(th), keep = keepOf(hit.cost);
  let ax = 1, ay = 1; if (!t.ln) { const a = Math.hypot(af.M[0], af.M[2]), b = Math.hypot(af.M[1], af.M[3]), g = clamp(Math.sqrt(a * b), .75, 1.2), f = Math.sqrt(clamp(a / Math.max(b, 1e-3), .76, 1.32)); ax = g * f; ay = g / f; }
  const M = [co * ax, -si * ay, si * ax, co * ay];
  const raw_ = (x, y) => { const X = ((v & 2 ? 100 - x : x) - m.cx) / m.s, Y = (y - m.cy) / m.s; return { x: q.cx + (M[0] * X + M[1] * Y) * q.s, y: q.cy + (M[2] * X + M[3] * Y) * q.s }; };
  const line = dense(flat(d_(e))), b = bbox(line.map(p => raw_(p.x, p.y))), k = sz / Math.max(b.w, b.h, 20), cx = b.x + b.w / 2, cy = b.y + b.h / 2, put = p => ({ x: 500 + (p.x - cx) * k, y: 480 + (p.y - cy) * k }), base = (x, y) => put(raw_(x, y)), big = q.s * k;
  const all = S.all.map(put), pre = all.slice(0, w.i + 1), post = all.slice(w.j), Q = U.map(put);
  const TP = Array.from({ length: N }, (_, i) => { const j = (i + s) % N, X = m.X[j] * m.s + m.cx; return { x: v & 2 ? 100 - X : X, y: m.Y[j] * m.s + m.cy }; });
  let D = TP.map((p, i) => { const a = base(p.x, p.y); let x = (Q[i].x - a.x) * keep, y = (Q[i].y - a.y) * keep; const l = Math.hypot(x, y), f = l > 90 ? (90 + (l - 90) * .4) / l : 1; return { x: x * f, y: y * f }; });
  for (let n = 0; n < 2; n++) D = D.map((p, i) => { const a = D[e.closed ? (i + N - 1) % N : Math.max(0, i - 1)], b = D[e.closed ? (i + 1) % N : Math.min(N - 1, i + 1)]; return { x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4 }; });
  const at = (x, y) => { const p = base(x, y); let W = .0004, dx = 0, dy = 0; for (let i = 0; i < N; i++) { const g = 1 / ((TP[i].x - x) ** 2 + (TP[i].y - y) ** 2 + 30); const g2 = g * g; W += g2; dx += D[i].x * g2; dy += D[i].y * g2; } return { x: p.x + dx / W, y: p.y + dy / W }; };
  // the finished outline = the child's own line, leaning towards the picture only as much as needed. used = the same line in the picture's own order
  const H = 160, from = resample(Q, H), tp = resample(line.map(p => base(p.x, p.y)), H), i0 = v & 1 ? N - 1 - s : s, dirr = v & 1 ? -1 : 1;
  const ui = from.map((_, i) => Math.round((e.closed ? (((i0 / N + dirr * i / H) % 1) + 1) % 1 : v & 1 ? 1 - i / (H - 1) : i / (H - 1)) * (H - 1)));
  const to = from.map((p, i) => ({ x: lerp(tp[ui[i]].x, p.x, keep), y: lerp(tp[ui[i]].y, p.y, keep) })), used = v & 1 ? [...to].reverse() : to, out = used;
  const sc = Math.max(.6, Math.sqrt(ax * ay)) * big / m.s, flip = v & 2 ? -1 : 1, rot = t.any ? 0 : th, mood = MOOD[Math.floor(R() * MOOD.length)], who = RUN[Math.floor(R() * RUN.length)], path = ptsPath(out, false);
  let area = null; if (e.closed || t.area || t.loop || ['eight', 'glasses'].includes(t.id)) { area = ptsPath(out, true); if (t.area && !e.closed && ['icecream'].includes(t.id)) area = ptsPath(used, true); if (t.id === 'mountains' || t.id === 'seaserpent' || t.id === 'camel' || t.id === 'hedgehog') { area = ptsPath(used); const a = used[0], z = used[used.length - 1], y = Math.max(a.y, z.y) + (t.id === 'seaserpent' ? 60 : 0); area.lineTo(z.x, y); area.lineTo(a.x, y); area.closePath(); } }
  if (t.loop) { const n = used.length, lp = []; const from = t.id === 'onefish' ? .15 : 0, to = t.id === 'onefish' ? .85 : t.loop; for (let i = 0; i < n; i++) { const u = i / (n - 1); if (u >= from && u <= to + .02) lp.push(used[i]); } area = ptsPath(lp, true); }
  const box = bbox(used), pt = u => { const i = clamp(u, 0, 1) * (used.length - 1), a = Math.min(used.length - 2, Math.floor(i)), f = i - a; return { x: lerp(used[a].x, used[a + 1].x, f), y: lerp(used[a].y, used[a + 1].y, f), r: Math.atan2(used[Math.min(used.length - 1, a + 2)].y - used[Math.max(0, a - 1)].y, used[Math.min(used.length - 1, a + 2)].x - used[Math.max(0, a - 1)].x) }; };
  const dirU = used[0].x <= used[used.length - 1].x, mv = t.mv || ['hop', 'sway', 'jelly', 'sway'][Math.floor(R() * 4)];
  return { t, draw(c, T0) {
    const T = T0 < .95 ? T0 : T0 - .35; let n = 0; const q = { mood, who, under(h, colr) { const kk = ease((T - .7 - n++ * .055) / .25); if (kk <= 0) return; const y = Math.min(...used.map(p => p.y)) - h * .1 * sc, p = ptsPath(used), a = used[0], z = used[used.length - 1]; const R2 = new Path2D(); used.forEach((u, i) => i ? R2.lineTo(u.x, u.y) : R2.moveTo(u.x, u.y)); R2.lineTo(z.x, y); R2.lineTo(a.x, y); R2.closePath(); c.save(); c.globalAlpha *= kk; F(c, R2, colr, 0); c.restore(); }, g(x, y, fn, s = 1, r = 0) { const kk = pop((T - .75 - n++ * .055) / .28); if (kk <= 0) return; const p = at(x, y); c.save(); c.translate(p.x, p.y); c.rotate(rot); c.scale(sc * s * kk * flip, sc * s * kk); c.rotate(r); fn(); c.restore(); },
      along(u, fn) { const kk = pop((T - .75 - n++ * .055) / .28); if (kk <= 0) return; const p = pt(u); c.save(); c.translate(p.x, p.y); c.scale(sc * kk * flip, sc * kk); fn(); c.restore(); },
      ln(P, colr, wd, ink) { const kk = ease((T - .7 - n++ * .055) / .28); if (kk <= 0) return; const p = ptsPath(resample(P.map(a => at(a[0], a[1])), 24).slice(0, Math.max(2, Math.ceil(24 * kk)))); if (ink) L(c, p, INK, (wd + 3.6) * sc); L(c, p, colr, wd * sc); },
      pl(P, colr, lw = 0) { const kk = ease((T - .7 - n++ * .055) / .25); if (kk <= 0) return; const p = new Path2D(); P.forEach((a, i) => { const z = at(a[0], a[1]); i ? p.lineTo(z.x, z.y) : p.moveTo(z.x, z.y); }); p.closePath(); c.save(); if (e.closed && area) c.clip(area); c.globalAlpha *= kk; F(c, p, colr, lw * sc); c.restore(); } };
    useCtx(c, T); if (T < .35) { const e = ease(T / .35); return crayon(c, ptsPath(S.all.map((p, i) => ({ x: lerp(p.x, all[i].x, e), y: lerp(p.y, all[i].y, e) }))), col, 22); }
    const a = T - 2.4, z = ease(a / .5), X = box.x + box.w / 2, Y = box.y + box.h; let mx = 0, my = 0, mr = 0, sx = 1, sy = 1;
    if (a > 0) { if (mv === 'hop') { my = -Math.abs(Math.sin(a * 4)) * 26 * z; sy = 1 + Math.sin(a * 8) * .02; } else if (mv === 'sway') mr = Math.sin(a * 2.4) * .05 * z; else if (mv === 'jelly') { sx = 1 + Math.sin(a * 9) * .03 * z; sy = 1 - Math.sin(a * 9) * .03 * z; } else if (mv === 'float') { my = Math.sin(a * 1.8) * 16 * z; mr = Math.sin(a * 1.3) * .035 * z; } else if (mv === 'shake') { my = -Math.abs(Math.sin(a * 11)) * 7 * z; mr = Math.sin(a * 7) * .012 * z; } }
    const left = 1 - ease((T - .4) / .35), gl = ease((T - .45) / .5); if (left > 0) for (const P of [pre, post]) if (P.length > 2) { c.save(); c.globalAlpha *= left; crayon(c, ptsPath(P), col, 22); c.restore(); }
    if (T0 < .95) { const P = from.map((p, i) => ({ x: lerp(p.x, to[i].x, gl), y: lerp(p.y, to[i].y, gl) })); return crayon(c, ptsPath(P, e.closed && gl > .6), col, lerp(22, 19, gl)); }   // the doodle straightens itself
    c.save(); c.translate(X + mx, Y + my); c.rotate(mr); c.scale(sx, sy); c.translate(-X, -Y); t.b && t.b(q);
    if (t.tube) { c.save(); c.globalAlpha *= ease((T - .5) / .3); L(c, path, INK, (t.tube[0] + 4) * sc); L(c, path, t.tube[1], t.tube[0] * sc); c.restore(); }
    if (area && t.fill) { c.save(); scribble(c, area, box, t.fill, (T - .4) / .5); c.restore(); } if (e.closed && T > .4) L(c, area, INK, 7);
    const low = t.tube || t.ln || t.id === 'umbrella' || t.id === 'chair'; if (low) crayon(c, path, col, t.tube ? 15 : 19); t.f && t.f(q); if (!low) crayon(c, path, col, 19);
    if (t.run && T > 1.2) { const u = T < 2.2 ? .04 : ((T - 2.2) * .2) % 1, p = pt(dirU ? u : 1 - u), r = p.r + (dirU ? 0 : Math.PI); c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(Math.sin(r), Math.cos(r)) * (t.id === 'coaster' ? 1 : .6)); const s2 = sc * (t.run.s / .55) * pop((T - 1.2) / .3); c.scale(s2, s2); t.run.fn(who); c.restore(); }
    c.restore();
  } };
}

/* ---- a big tangle: things that are a tangle in real life. Here the child's own line stays exactly as it is ---- */
const box_ = (Q, y0) => { const b = bbox(Q); return { ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2, r: Math.max(b.w, b.h) / 2, y1: b.y + b.h }; };
const at_ = (c, x, y, s, fn) => { if (s <= 0) return; c.save(); c.translate(x, y); c.scale(s, s); fn(); c.restore(); };
const pth = (c, d, col, w = 7) => F(c, new Path2D(d), col, w);
const TANGLE = [
  { id: 'spaghetti', y: 420, w: 430, h: 250, line: '#F3C85A', J: [['Spaghetti. One very long noodle.', 'ספגטי. אטרייה אחת ארוכה מאוד.'], ['Who ordered spaghetti with extra spaghetti?', 'מי הזמין ספגטי עם תוספת ספגטי?']],
    b(c, B, k, T) { at_(c, 500, B.y1 - 30, k, () => { O(c, 0, 26, 340, 84, '#fff', 8); O(c, 0, 18, 250, 52, '#EAF3F8', 0); }); },
    f(c, B, k, T) { const p = [[-.42, -.25], [.38, -.3], [0, -.62]]; p.forEach(([x, y], i) => at_(c, B.cx + x * B.w * .8, B.cy + y * B.h * .55, pop((T - 1.1 - i * .12) / .3), () => { O(c, 0, 0, 40, 38, '#A8593B', 7); O(c, -12, -12, 9, 6, 'rgba(255,255,255,.35)', 0); })); at_(c, B.cx, B.cy + B.h * .02, pop((T - 1.4) / .3), () => { pth(c, 'M-70 -22Q-44 -52 0 -34Q48 -56 72 -18Q62 30 22 26Q6 54 -14 28Q-64 34 -70 -22Z', '#E8453C', 6); pth(c, 'M-4 -28Q-26 -70 4 -84Q28 -58 -4 -28Z', '#6DBB5C', 5); }); at_(c, 838, B.y1 - 40, k, () => { L(c, new Path2D('M0 120L0 -60'), INK, 24); L(c, new Path2D('M0 120L0 -60'), '#C9D2DC', 13); pth(c, 'M-34 -150L-34 -84Q-30 -50 0 -50Q30 -50 34 -84L34 -150L18 -150L18 -92L8 -92L8 -150L-8 -150L-8 -92L-18 -92L-18 -150Z', '#C9D2DC', 6); }); } },
  { id: 'wool', y: 470, w: 380, h: 380, back: 1, J: [['Wool. The cat says it was already like this.', 'צמר. החתול אומר שזה היה ככה כשהוא הגיע.'], ['Grandma is still looking for her wool', 'סבתא עדיין מחפשת את הצמר שלה']],
    b(c, B, k, T, col) { at_(c, B.cx, B.cy, k, () => O(c, 0, 0, B.w * .5, B.h * .5, tint(col), 8)); L(c, new Path2D(`M${B.cx + 60} ${B.y1 - 12}Q${B.cx + 190} ${B.y1 + 50} ${B.cx + 250} ${B.y1 + 10}T${B.cx + 400} ${B.y1 + 20}`), col, 14 * k); },
    f(c, B, k, T) { at_(c, B.cx + B.w * .5 + 70, B.y1 + 8, pop((T - 1.1) / .35), () => critter(c, 'cat', 0, 0, 1.25, { t: T, mood: 'joy', arms: [-1.2, 1.6] })); } },
  { id: 'nest', y: 520, w: 480, h: 230, line: '#A9753F', J: [['A bird’s nest. Three tenants, all hungry.', 'קן ציפורים. שלושה דיירים, כולם רעבים.'], ['Mum went shopping. They are singing until she is back.', 'אמא יצאה לקניות. הם שרים עד שתחזור.']],
    b(c, B, k, T) { [[-.26, '#FFD84D'], [.02, '#8FD3F5'], [.29, '#FF9FA9']].forEach(([x, col], i) => { const z = pop((T - 1 - i * .14) / .3), up = Math.abs(Math.sin(T * 5 + i * 1.3)) * 16; at_(c, B.cx + x * B.w, B.y + 34 - up, z, () => { O(c, 0, 0, 62, 72, col, 7); L(c, new Path2D('M0 -70Q-12 -92 4 -104M2 -70Q12 -88 22 -92'), INK, 6); eyes(c, 0, -20, 24, 9, 'happy', T); const o = 8 + Math.abs(Math.sin(T * 5 + i * 1.3)) * 16; pth(c, `M-22 6L0 ${-2 - o * .3}L22 6L0 ${10 + o}Z`, '#FF9A3C', 5); }); }); at_(c, B.cx, B.cy, k, () => pth(c, `M${-B.w * .5} ${-B.h * .3}Q0 ${B.h * .06} ${B.w * .5} ${-B.h * .3}Q${B.w * .42} ${B.h * .56} 0 ${B.h * .56}Q${-B.w * .42} ${B.h * .56} ${-B.w * .5} ${-B.h * .3}Z`, '#D9A866', 8)); L(c, new Path2D(`M120 ${B.y1 + 34}Q500 ${B.y1 + 4} 900 ${B.y1 + 40}`), INK, 42 * k); L(c, new Path2D(`M120 ${B.y1 + 34}Q500 ${B.y1 + 4} 900 ${B.y1 + 40}`), '#8A5A3A', 30 * k); at_(c, 850, B.y1 + 14, k, () => pth(c, 'M0 0Q0 -70 60 -84Q72 -24 0 0Z', '#8AD36F', 6)); }, f() {} },
  { id: 'hair', y: 330, w: 420, h: 260, J: [['Good morning! Has anybody seen my hairbrush?', 'בוקר טוב! מישהו ראה את המברשת שלי?'], ['The hairdresser said: trust me', 'הספר אמר: תסמוך עליי']],
    b(c, B, k, T, col) { at_(c, B.cx, B.cy, k, () => O(c, 0, 10, B.w * .47, B.h * .5, tint(col), 7)); at_(c, B.cx, B.y1 + 80, k, () => { pth(c, 'M-150 250Q-150 130 -40 120L40 120Q150 130 150 250Z', '#5FC8E8', 8); for (const s of [-1, 1]) O(c, s * 142, -10, 30, 36, '#F6C79B', 7); pth(c, 'M-140 -60Q-140 -110 0 -110Q140 -110 140 -60L136 20Q110 136 0 138Q-110 136 -136 20Z', '#F6C79B', 8); }); },
    f(c, B, k, T) { at_(c, B.cx, B.y1 + 70, pop((T - 1) / .3), () => { eyes(c, 0, 0, 52, 18, 'shock', T); O(c, 0, 34, 15, 11, '#E9A978', 0); mouth(c, 0, 66, 70, 'joy'); for (const s of [-1, 1]) O(c, s * 88, 44, 22, 13, 'rgba(255,120,130,.35)', 0); }); } },
  { id: 'sheep', y: 440, w: 450, h: 330, J: [['A sheep. It is waiting for the hairdresser.', 'כבשה. היא מחכה לתור במספרה.'], ['Counts children to fall asleep', 'סופרת ילדים כדי להירדם']],
    b(c, B, k, T) { for (const [x, i] of [[-.27, 0], [-.12, 1], [.14, 2], [.28, 3]]) { const w = Math.sin(T * 5 + i * 1.6) * 8; at_(c, B.cx + x * B.w, B.y1 - 40, k, () => { L(c, new Path2D(`M0 0L${w} 120`), INK, 34); L(c, new Path2D(`M0 0L${w} 116`), '#6B5B62', 20); }); } at_(c, B.cx, B.cy, k, () => { let d = ''; const n = 13; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * B.w * .5, y = Math.sin(a) * B.h * .5, p = (i - .5) / n * Math.PI * 2; d += i ? `Q${Math.cos(p) * B.w * .66} ${Math.sin(p) * B.h * .68} ${x} ${y}` : `M${x} ${y}`; } pth(c, d + 'Z', '#FFFDF6', 8); }); },
    f(c, B, k, T) { at_(c, B.cx + B.w * .5 + 6, B.cy - 30, pop((T - 1.05) / .3), () => { c.rotate(Math.sin(T * 2.2) * .06); for (const s of [-1, 1]) O(c, s * 74, -24, 40, 17, '#6B5B62', 7, s * .35); O(c, 0, 10, 66, 84, '#6B5B62', 8); O(c, 0, -66, 54, 30, '#FFFDF6', 7); for (const s of [-1, 1]) { O(c, s * 24, -8, 17, 19, '#fff', 0); O(c, s * 22, -5, 8, 10, INK, 0); } mouth(c, 0, 48, 40, 'happy'); }); } }
];
const tint = h => { const n = parseInt(h.slice(1), 16), m = v => Math.round(v + (255 - v) * .62); return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`; };
function tangle(raw, col, R, id) {
  const P = smooth(resample(raw, 140), 1), b = bbox(P), C = TANGLE.filter(t => id ? t.id === id : !memo.slice(-3).includes(t.id)), t = C[Math.floor(R() * C.length)], a = b.w / Math.max(b.h, 1), f = clamp(Math.sqrt((t.w / t.h) / a), .74, 1.36), k = Math.min(t.w / (b.w * f), t.h / (b.h / f), 4), Q = P.map(p => ({ x: 500 + (p.x - b.x - b.w / 2) * k * f, y: t.y + (p.y - b.y - b.h / 2) * k / f })), B = box_(Q), path = ptsPath(Q), [en, he] = joke(t, R), wide = Math.min(20, 40 * k); note(t.id);
  return { fam: 'tangle', id: t.id, cap: { en, he }, draw(c, T) { const e = ease(T / .6), z = T < .55 ? 0 : pop((T - .55) / .35), g = Math.max(0, T - 2.4), X = 500, Y = B.y1; c.save(); c.translate(X, Y); c.rotate(Math.sin(g * 2.6) * .02); c.scale(1 + Math.sin(g * 7) * .012, 1 - Math.sin(g * 7) * .012); c.translate(-X, -Y);
    if (z > 0) t.b(c, B, z, T, col); const p = T < .6 ? ptsPath(P.map((p, i) => ({ x: lerp(p.x, Q[i].x, e), y: lerp(p.y, Q[i].y, e) }))) : path; if (t.line && T > .5) { c.save(); c.globalAlpha *= ease((T - .5) / .4); L(c, p, INK, wide + 13); L(c, p, t.line, wide + 5); c.restore(); if (T < .9) { c.save(); c.globalAlpha *= 1 - ease((T - .5) / .4); crayon(c, p, col, 22); c.restore(); } else { c.save(); c.globalAlpha *= .55; crayon(c, p, col, 7); c.restore(); } } else crayon(c, p, col, 22); if (z > 0) t.f(c, B, z, T, col); c.restore(); } };
}

const memo = [], jokes = {}, note = id => { memo.push(id); while (memo.length > 6) memo.shift(); };
const joke = (t, R) => { const a = t.J, l = jokes[t.id]; let i = Math.floor(R() * a.length); if (a.length > 1 && i === l) i = (i + 1) % a.length; jokes[t.id] = i; return a[i]; };
export function makeSilly(raw, col, R = Math.random, force = {}) {
  if (force.body) return creature(raw, col, R, force);
  if (TANGLE.some(t => t.id === force.pic)) return tangle(raw, col, R, force.pic);
  const { A, S } = rank(raw), k = classify(raw), closed = S.closed[0] && S.closed[0].part > .5, best = A[0];
  const show = h => { const [en, he] = joke(h.e.t, R), o = build(h, S, col, R); note(h.e.t.id); return { fam: 'pic', id: h.e.t.id, cost: h.cost, part: h.w.part, cap: { en, he }, draw: o.draw }; };
  if (force.pic) return show(A.find(a => a.e.t.id === force.pic));
  if (k.fam === 'spiral' && !(closed && S.closed[0].part > .8 && best.cost < .15)) { const C = A.filter(a => a.e.t.spiral), F = C.filter(a => !memo.includes(a.e.t.id)); return show((F.length ? F : C)[0]); }
  if (k.fam === 'tangle' && best.cost > .11) { const o = tangle(raw, col, R); o.cost = best.cost; return o; }
  // the closest pictures; the further away the doodle is from everything, the more choice there is
  let C = A.filter(a => a.cost < best.cost + .02 + best.cost * .08); const fresh = L => L.filter(a => !memo.includes(a.e.t.id));
  if (fresh(C).length) C = fresh(C); else { const N2 = fresh(A).filter(a => a.cost < best.cost + .07).slice(0, 2); if (N2.length) C = N2; }   // not the same picture twice in a row
  return show(C[Math.floor(R() ** 1.4 * C.length)]);
}
