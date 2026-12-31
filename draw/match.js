/* Finish the Picture — Silly mode, the matcher (31 Dec 2026, Edgar: "the picture should be very close to the doodle, and you can use only part of it").
   1) compare the doodle, and parts of it, with the line of every picture in shapes.js (position, direction, stretch and tilt all count)
   2) take one of the closest pictures and lay it on the child's own line: every detail is placed relative to the real, wobbly line
   3) nothing close enough? A closed shape becomes a creature with exactly that body (silly.js), a tangle becomes a scribble monster,
      and any other line becomes a long animal that follows it. All on the device. */
import { INK, F, L, O, eyes, mouth, face, head, crayon, ptsPath, scribble, clamp, lerp, ease, pop, KIND } from './pen.js';
import { LIB, useCtx } from './shapes.js';
import { makeSilly as creature, makeDuo, resample, bbox, classify } from './silly.js';
export { makeDuo, bbox };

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
let ready = null;
export function prepare() {
  if (ready) return ready;
  return ready = LIB.flatMap(t => (t.D || [t.d]).map(d => { const closed = /Z$/.test(d); let R = resample(flat(d), closed ? N + 1 : N); if (closed) R = R.slice(0, N);
    return { t, closed, P: R, V: [0, 1, 2, 3].map(v => { let Q = v & 1 ? [...R].reverse() : R; if (v & 2) Q = Q.map(p => ({ x: 100 - p.x, y: p.y })); return norm(Q, closed); }) }; }));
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
  // the used part of the doodle decides place and size on the page
  const U = w.P, b = bbox(U), k = clamp(sz / Math.max(b.w, b.h, 60), .4, 3.4), cx = b.x + b.w / 2, cy = b.y + b.h / 2, put = p => ({ x: 500 + (p.x - cx) * k, y: 480 + (p.y - cy) * k });
  const all = S.all.map(put), used = all.slice(w.i, w.j + 1), pre = all.slice(0, w.i + 1), post = all.slice(w.j), Q = U.map(put);
  const th = r.th, co = Math.cos(th), si = Math.sin(th), M = t.ln ? [co, -si, si, co] : af.M, big = q.s * k;
  const base = (x, y) => { const X = ((v & 2 ? 100 - x : x) - m.cx) / m.s, Y = (y - m.cy) / m.s; return { x: 500 + ((q.cx + (M[0] * X + M[1] * Y) * q.s) - cx) * k, y: 480 + ((q.cy + (M[2] * X + M[3] * Y) * q.s) - cy) * k }; };
  const TP = Array.from({ length: N }, (_, i) => { const j = (i + s) % N, X = m.X[j] * m.s + m.cx; return { x: v & 2 ? 100 - X : X, y: m.Y[j] * m.s + m.cy }; }), D = TP.map((p, i) => { const a = base(p.x, p.y); return { x: Q[i].x - a.x, y: Q[i].y - a.y }; });
  const at = (x, y) => { const p = base(x, y); let W = .0016, dx = 0, dy = 0; for (let i = 0; i < N; i++) { const g = 1 / ((TP[i].x - x) ** 2 + (TP[i].y - y) ** 2 + 6); const g2 = g * g; W += g2; dx += D[i].x * g2; dy += D[i].y * g2; } return { x: p.x + dx / W, y: p.y + dy / W }; };
  const sc = Math.max(.6, Math.sqrt(Math.abs(t.ln ? 1 : M[0] * M[3] - M[1] * M[2]))) * big / m.s, flip = v & 2 ? -1 : 1, rot = t.any ? 0 : clamp(th, -.5, .5) * (t.ln ? 1 : .8), mood = MOOD[Math.floor(R() * MOOD.length)], who = RUN[Math.floor(R() * RUN.length)], path = ptsPath(w.i || w.j < 95 ? used : all, false);
  let area = null; if (e.closed || t.area || t.loop || ['eight', 'glasses'].includes(t.id)) { area = ptsPath(used, true); if (t.area && !e.closed && ['icecream'].includes(t.id)) area = ptsPath(used, true); if (t.id === 'mountains' || t.id === 'seaserpent' || t.id === 'camel' || t.id === 'hedgehog') { area = ptsPath(used); const a = used[0], z = used[used.length - 1], y = Math.max(a.y, z.y) + (t.id === 'seaserpent' ? 60 : 0); area.lineTo(z.x, y); area.lineTo(a.x, y); area.closePath(); } }
  if (t.loop) { const n = used.length, out = []; const flip = v & 1, from = t.id === 'onefish' ? .15 : 0, to = t.id === 'onefish' ? .85 : t.loop; for (let i = 0; i < n; i++) { const u = flip ? 1 - i / (n - 1) : i / (n - 1); if (u >= from && u <= to + .02) out.push(used[i]); } area = ptsPath(out, true); }
  const box = bbox(used), pt = u => { const i = clamp(u, 0, 1) * (used.length - 1), a = Math.min(used.length - 2, Math.floor(i)), f = i - a; return { x: lerp(used[a].x, used[a + 1].x, f), y: lerp(used[a].y, used[a + 1].y, f), r: Math.atan2(used[Math.min(used.length - 1, a + 2)].y - used[Math.max(0, a - 1)].y, used[Math.min(used.length - 1, a + 2)].x - used[Math.max(0, a - 1)].x) }; };
  const dirU = used[0].x <= used[used.length - 1].x, mv = t.mv || ['hop', 'sway', 'jelly', 'sway'][Math.floor(R() * 4)];
  return { t, draw(c, T) {
    let n = 0; const q = { mood, who, under(h, colr) { const kk = ease((T - .7 - n++ * .055) / .25); if (kk <= 0) return; const y = Math.min(...used.map(p => p.y)) - h * .1 * sc, p = ptsPath(used), a = used[0], z = used[used.length - 1]; const R2 = new Path2D(); used.forEach((u, i) => i ? R2.lineTo(u.x, u.y) : R2.moveTo(u.x, u.y)); R2.lineTo(z.x, y); R2.lineTo(a.x, y); R2.closePath(); c.save(); c.globalAlpha *= kk; F(c, R2, colr, 0); c.restore(); }, g(x, y, fn, s = 1, r = 0) { const kk = pop((T - .75 - n++ * .055) / .28); if (kk <= 0) return; const p = at(x, y); c.save(); c.translate(p.x, p.y); c.rotate(rot); c.scale(sc * s * kk * flip, sc * s * kk); c.rotate(r); fn(); c.restore(); },
      along(u, fn) { const kk = pop((T - .75 - n++ * .055) / .28); if (kk <= 0) return; const p = pt(v & 1 ? 1 - u : u); c.save(); c.translate(p.x, p.y); c.scale(sc * kk * flip, sc * kk); fn(); c.restore(); },
      ln(P, colr, wd, ink) { const kk = ease((T - .7 - n++ * .055) / .28); if (kk <= 0) return; const p = ptsPath(resample(P.map(a => at(a[0], a[1])), 24).slice(0, Math.max(2, Math.ceil(24 * kk)))); if (ink) L(c, p, INK, (wd + 3.6) * sc); L(c, p, colr, wd * sc); },
      pl(P, colr, lw = 0) { const kk = ease((T - .7 - n++ * .055) / .25); if (kk <= 0) return; const p = new Path2D(); P.forEach((a, i) => { const z = at(a[0], a[1]); i ? p.lineTo(z.x, z.y) : p.moveTo(z.x, z.y); }); p.closePath(); c.save(); c.globalAlpha *= kk; F(c, p, colr, lw * sc); c.restore(); } };
    useCtx(c, T); if (T < .4) { const e = ease(T / .4); return crayon(c, ptsPath(S.all.map((p, i) => ({ x: lerp(p.x, all[i].x, e), y: lerp(p.y, all[i].y, e) }))), col, 22); }
    const a = T - 2.4, z = ease(a / .5), X = box.x + box.w / 2, Y = box.y + box.h; let mx = 0, my = 0, mr = 0, sx = 1, sy = 1;
    if (a > 0) { if (mv === 'hop') { my = -Math.abs(Math.sin(a * 4)) * 26 * z; sy = 1 + Math.sin(a * 8) * .02; } else if (mv === 'sway') mr = Math.sin(a * 2.4) * .05 * z; else if (mv === 'jelly') { sx = 1 + Math.sin(a * 9) * .03 * z; sy = 1 - Math.sin(a * 9) * .03 * z; } else if (mv === 'float') { my = Math.sin(a * 1.8) * 16 * z; mr = Math.sin(a * 1.3) * .035 * z; } else if (mv === 'shake') { my = -Math.abs(Math.sin(a * 11)) * 7 * z; mr = Math.sin(a * 7) * .012 * z; } }
    const left = 1 - .84 * ease((T - .5) / .7); if (left > .17) for (const P of [pre, post]) if (P.length > 2) { c.save(); c.globalAlpha *= left; crayon(c, ptsPath(P), col, 22); c.restore(); } if (left <= .17) for (const P of [pre, post]) if (P.length > 2) { c.save(); c.globalAlpha *= .16; crayon(c, ptsPath(P), col, 14); c.restore(); }
    c.save(); c.translate(X + mx, Y + my); c.rotate(mr); c.scale(sx, sy); c.translate(-X, -Y); t.b && t.b(q);
    if (t.tube) { c.save(); c.globalAlpha *= ease((T - .5) / .3); L(c, path, INK, (t.tube[0] + 4) * sc); L(c, path, t.tube[1], t.tube[0] * sc); c.restore(); }
    if (area && t.fill) { c.save(); scribble(c, area, box, t.fill, (T - .4) / .5); c.restore(); } if (e.closed && T > .4) L(c, area, INK, 7);
    const low = t.tube || t.ln || t.id === 'umbrella' || t.id === 'chair'; if (low) crayon(c, path, col, t.tube ? 15 : 19); t.f && t.f(q); if (!low) crayon(c, path, col, 19);
    if (t.run && T > 1.2) { const u = T < 2.2 ? .04 : ((T - 2.2) * .2) % 1, p = pt(dirU ? u : 1 - u), r = p.r + (dirU ? 0 : Math.PI); c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(Math.sin(r), Math.cos(r)) * (t.id === 'coaster' ? 1 : .6)); const s2 = sc * (t.run.s / .55) * pop((T - 1.2) / .3); c.scale(s2, s2); t.run.fn(who); c.restore(); }
    c.restore();
  } };
}

/* ---- no picture is close enough: keep the exact line and bring IT to life ---- */
const FUZZ = [['A scribble monster that never brushes its hair', 'מפלצת קשקושים שאף פעם לא מסתרקת'], ['A ball of wool that ate a cat', 'כדור צמר שבלע חתול'], ['Spaghetti with its own opinions', 'ספגטי עם דעות משלו'], ['A bird’s nest that woke up in a bad mood', 'קן ציפורים שהתעורר על צד שמאל'], ['This is what earphones look like in a pocket', 'ככה נראות אוזניות אחרי דקה בכיס']];
function fuzzy(raw, col, R) {
  const P = smooth(resample(raw, 140), 1), b = bbox(P), k = clamp(440 / Math.max(b.w, b.h), .4, 3), Q = P.map(p => ({ x: 500 + (p.x - b.x - b.w / 2) * k, y: 470 + (p.y - b.y - b.h / 2) * k })), B = bbox(Q), path = ptsPath(Q), cx = Q.reduce((a, p) => a + p.x, 0) / Q.length, cy = Q.reduce((a, p) => a + p.y, 0) / Q.length, s = Math.min(B.w, B.h) * .55, mood = MOOD[Math.floor(R() * 5)], fz = Q.map((p, i) => ({ x: p.x + Math.sin(i * 7.3) * 13, y: p.y + Math.cos(i * 5.1) * 13 })), J = FUZZ[Math.floor(R() * FUZZ.length)], low = x => Math.max(...Q.filter(p => Math.abs(p.x - x) < B.w * .14).map(p => p.y), cy);
  return { fam: 'scribble', id: 'scribble', cap: { en: J[0], he: J[1] }, draw(c, T) { if (T < .4) { const e = ease(T / .4); return crayon(c, ptsPath(P.map((p, i) => ({ x: lerp(p.x, Q[i].x, e), y: lerp(p.y, Q[i].y, e) }))), col, 22); }
    const a = Math.max(0, T - 2.2); c.save(); c.translate(cx, B.y + B.h); c.rotate(Math.sin(a * 3) * .05); c.scale(1 + Math.sin(a * 8) * .02, 1 - Math.sin(a * 8) * .02); c.translate(-cx, -B.y - B.h); const kk = pop((T - .8) / .3);
    if (kk > 0) for (const d of [-1, 1]) { const x = cx + d * B.w * .2, y = low(x) - 14, w = Math.sin(a * 9 + d) * 12; L(c, new Path2D(`M${x} ${y}L${x + w} ${B.y + B.h + 62 * kk}`), INK, 15); O(c, x + w + 12, B.y + B.h + 62 * kk, 30, 16, '#FFD84D'); }
    c.save(); c.globalAlpha *= .4 * ease((T - .5) / .5); crayon(c, ptsPath(fz), col, 44); c.restore(); crayon(c, path, col, 22); const f = pop((T - 1.1) / .35); if (f > 0) { c.save(); c.translate(cx, cy); c.scale(f, f); for (const d of [-1, 1]) O(c, d * s * .36, -s * .06, s * .3, s * .32, '#fff', 9); eyes(c, 0, -s * .05, s * .36, s * .13, mood === 'shock' ? 'shock' : 'happy', T); O(c, 0, s * .42, s * .34, s * .2, 'rgba(255,250,238,.9)', 0); mouth(c, 0, s * .36, s * .34, mood); c.restore(); } c.restore(); } };
}
const LONG = [['The longest %s in the world', '%s הכי ארוך בעולם', 'm'], ['A %s stretching after a nap', '%s מתמתח אחרי שינה', 'm'], ['Half %s, half snake', 'חצי %s, חצי נחש', 'm']], LK = [['cat', 'חתול'], ['dog', 'כלב'], ['mouse', 'עכבר'], ['bear', 'דוב'], ['duck', 'ברווז'], ['hippo', 'היפופוטם'], ['bunny', 'ארנב']];
function longOne(raw, col, R) {
  let P = smooth(resample(raw, 90), 2); if (P[0].x > P[89].x) P = P.reverse(); const b = bbox(P), k = clamp(520 / Math.max(b.w, b.h), .4, 3), Q = P.map(p => ({ x: 480 + (p.x - b.x - b.w / 2) * k, y: 480 + (p.y - b.y - b.h / 2) * k })), path = ptsPath(Q), [id, he] = LK[Math.floor(R() * LK.length)], J = LONG[Math.floor(R() * LONG.length)], K = KIND[id], mood = MOOD[Math.floor(R() * 5)];
  return { fam: 'long', id, cap: { en: J[0].replace('%s', id), he: J[1].replace('%s', he) }, draw(c, T) { if (T < .4) { const e = ease(T / .4); return crayon(c, ptsPath(P.map((p, i) => ({ x: lerp(p.x, Q[i].x, e), y: lerp(p.y, Q[i].y, e) }))), col, 22); }
    const a = Math.max(0, T - 2.2), g = pop((T - .9) / .3); if (g > 0) for (let i = 0; i < 6; i++) { const p = Q[8 + i * 14], w = Math.sin(a * 8 + i) * 10; L(c, new Path2D(`M${p.x} ${p.y}L${p.x + w} ${p.y + 74 * g}`), INK, 26); L(c, new Path2D(`M${p.x} ${p.y}L${p.x + w} ${p.y + 74 * g}`), K.col, 11); O(c, p.x + w + 8, p.y + 76 * g, 23, 13, ['#FF6B6B', '#5FC8E8', '#FFD84D'][i % 3]); }
    c.save(); c.globalAlpha *= ease((T - .5) / .3); L(c, path, INK, 78); L(c, path, K.col, 60); c.restore(); crayon(c, path, col, 16); const e = Q[89], f = pop((T - 1.2) / .3); if (f > 0) { c.save(); c.translate(e.x + 10, e.y - 24); c.rotate(Math.sin(T * 2) * .08); c.scale(1.3 * f, 1.3 * f); head(c, id, mood, T); c.restore(); } } };
}

const memo = [], jokes = {}, note = id => { memo.push(id); while (memo.length > 6) memo.shift(); };
const joke = (t, R) => { const a = t.J, l = jokes[t.id]; let i = Math.floor(R() * a.length); if (a.length > 1 && i === l) i = (i + 1) % a.length; jokes[t.id] = i; return a[i]; };
export function makeSilly(raw, col, R = Math.random, force = {}) {
  if (force.body) return creature(raw, col, R, force);
  const { A, S } = rank(raw), k = classify(raw), closed = S.closed[0] && S.closed[0].part > .5;
  if (force.pic) { const h = A.find(a => a.e.t.id === force.pic); const [en, he] = joke(h.e.t, R), o = build(h, S, col, R); return { fam: 'pic', id: force.pic, cost: h.cost, cap: { en, he }, draw: o.draw }; }
  if (k.fam === 'spiral' && !(closed && S.closed[0].part > .8 && A[0].cost < .15)) { const C = A.filter(a => a.e.t.spiral), F = C.filter(a => !memo.includes(a.e.t.id)), h = (F.length ? F : C)[0], [en, he] = joke(h.e.t, R), o = build(h, S, col, R); note(h.e.t.id); return { fam: 'pic', id: h.e.t.id, cost: h.cost, part: h.w.part, cap: { en, he }, draw: o.draw }; }
  const best = A[0], limit = closed ? .125 : .2, wild = closed && best.cost > .085 && R() < .1;   // now and then a creature with exactly this body, just for fun
  if (k.fam === 'tangle' && best.cost > .13) { const o = fuzzy(raw, col, R); o.cost = best.cost; return o; }
  if (best && best.cost < limit && !wild) {
    let C = A.filter(a => a.cost < best.cost + .022 && a.cost < limit); const F = C.filter(a => !memo.includes(a.e.t.id)); if (F.length) C = F;
    const h = C[Math.floor(R() ** 1.4 * C.length)], [en, he] = joke(h.e.t, R), o = build(h, S, col, R); note(h.e.t.id); return { fam: 'pic', id: h.e.t.id, cost: h.cost, part: h.w.part, cap: { en, he }, draw: o.draw };
  }
  if (closed) { const w = S.closed[0], body = S.all.slice(w.i, w.j + 1), pre = S.all.slice(0, w.i + 1), post = S.all.slice(w.j); const loopP = [...body, body[0]], kk = classify(loopP), o = creature(loopP, col, R, kk.closed ? {} : { fam: 'lumpy', P: resample(loopP, 80) }); return { ...o, fam: 'creature', cost: best.cost }; }
  const o = longOne(raw, col, R); o.cost = best.cost; return o;
}
