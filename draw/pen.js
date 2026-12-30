/* Finish the Picture — drawing tools: soft sticker shapes, wax-crayon lines, and one family of little animals.
   All pictures use a 1000 x 1000 page; the missing shape sits around (500, 480) and is about half the page. */
import { INK } from '../shared/kit.js';
export { INK };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
export const pop = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);   // small overshoot, like a sticker popping on

const cache = new Map();
export const PD = d => { if (typeof d !== 'string') return d; let p = cache.get(d); if (!p) { p = new Path2D(d); cache.set(d, p); } return p; };
export function F(c, d, fill, lw = 9, ink = INK) { const p = PD(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } }
export function L(c, d, col = INK, lw = 9) { c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(PD(d)); }
export function O(c, x, y, rx, ry, fill, lw = 9, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, 7); F(c, p, fill, lw); }
export function at(c, x, y, s, r, fn) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (Array.isArray(s)) c.scale(s[0], s[1]); else if (s !== 1) c.scale(s, s); const out = fn(c); c.restore(); return out; }
export const shine = (c, x, y, rx, ry, rot = -.5, a = .45) => { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };

/* ---- wax crayon ---- */
const wax = new Map();
export function waxPat(c, col) {
  let p = wax.get(col); if (p) return p;
  const n = 160, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out';
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { g.globalAlpha = .25 + R() * .6; g.beginPath(); g.ellipse(R() * n, R() * n, .5 + R() * 2.2, .4 + R() * .9, -.7, 0, 7); g.fill(); }
  p = c.createPattern(k, 'repeat'); wax.set(col, p); return p;
}
export function crayon(c, path, col, w) {
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.globalAlpha *= .5; c.strokeStyle = col; c.lineWidth = w * .92; c.stroke(path); c.globalAlpha /= .5;
  c.strokeStyle = waxPat(c, col); c.lineWidth = w; c.stroke(path); c.restore();
}
export function ptsPath(P, close) {   // a soft line through the points
  const p = new Path2D(); if (!P.length) return p; p.moveTo(P[0].x, P[0].y);
  if (P.length < 3) { P.forEach(q => p.lineTo(q.x + .01, q.y)); return p; }
  for (let i = 1; i < P.length - 1; i++) p.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2);
  p.lineTo(P[P.length - 1].x, P[P.length - 1].y); if (close) p.closePath(); return p;
}
/* scribbled filling: crayon strokes sweep over the shape (k 0..1), then the colour settles */
export function scribble(c, area, box, col, k) {
  if (k <= 0) return; c.save(); c.clip(area);
  if (k >= 1) { c.fillStyle = col; c.globalAlpha *= .72; c.fillRect(box.x - 20, box.y - 20, box.w + 40, box.h + 40); c.globalAlpha /= .72; c.fillStyle = waxPat(c, col); c.fillRect(box.x - 20, box.y - 20, box.w + 40, box.h + 40); }
  else { const n = 11, p = new Path2D(), m = k * n, d = (box.w + box.h) / n; let first = true;
    for (let i = 0; i <= Math.min(n, Math.ceil(m)); i++) { const q = i > m ? 1 - (i - m) : 1, a = { x: box.x - 30 + i * d, y: box.y - 30 }, b = { x: box.x - 30, y: box.y - 30 + i * d }, s = i % 2 ? [a, b] : [b, a];
      if (first) { p.moveTo(s[0].x, s[0].y); first = false; } else p.lineTo(s[0].x, s[0].y); p.lineTo(lerp(s[0].x, s[1].x, q), lerp(s[0].y, s[1].y, q)); }
    crayon(c, p, col, d * .95); }
  c.restore();
}
/* the crayon itself, tip at 0,0. len 0..1 = how much is left */
export function drawCrayon(c, x, y, s, col, len = 1, lift = 0, rot = .62) {
  const h = s * (.75 + 1.55 * len);
  if (lift) { c.save(); c.globalAlpha *= .18; O(c, x + s * .15 + lift * .3, y + s * .1 + lift * .4, s * .42, s * .2, INK, 0); c.restore(); }
  at(c, x, y - lift, 1, rot, () => {
    const lw = Math.max(2.5, s * .1), w = s * .3;
    F(c, new Path2D(`M0 0 Q${-w * .25} ${-s * .1} ${-w * .85} ${-s * .55} L${w * .85} ${-s * .55} Q${w * .25} ${-s * .1} 0 0Z`), col, lw);
    F(c, new Path2D(`M${-w} ${-s * .52} L${w} ${-s * .52} L${w} ${-h} Q0 ${-h - s * .16} ${-w} ${-h}Z`), col, lw);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-w + lw * .4, -s * .8, 2 * w - lw * .8, -Math.max(0, h - s * 1.12));
    c.strokeStyle = INK; c.lineWidth = lw * .6; c.beginPath(); c.moveTo(-w, -s * .8); c.quadraticCurveTo(0, -s * .72, w, -s * .8); c.moveTo(-w, -h + s * .32); c.quadraticCurveTo(0, -h + s * .4, w, -h + s * .32); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-w * .62, -h + s * .1, w * .3, h - s * .72);
  });
}

/* how much the sad faces of the picture have cheered up: 0 = sad, 1 = big smile (follows the child's line) */
let CHEER = 0; export const cheer = () => CHEER; export const withCheer = (k, fn) => { const o = CHEER; CHEER = clamp(k, 0, 1); try { fn(); } finally { CHEER = o; } };
/* ---- faces ---- mood: happy sad shock grumpy sleep joy cool wink dizzy */
export function eyes(c, x, y, gap, r, mood = 'happy', t = 0) {
  const blink = (t * 1000 | 0) % 3700 < 130 && mood !== 'shock';
  for (const d of [-1, 1]) { const ex = x + d * gap;
    if (mood === 'joy' || (mood === 'wink' && d > 0)) { L(c, new Path2D(`M${ex - r} ${y + r * .3} Q${ex} ${y - r * 1.1} ${ex + r} ${y + r * .3}`), INK, r * .5); continue; }
    if (mood === 'sleep' || blink) { L(c, new Path2D(`M${ex - r} ${y} Q${ex} ${y + r * .9} ${ex + r} ${y}`), INK, r * .45); continue; }
    if (mood === 'shock') { O(c, ex, y, r * 1.35, r * 1.5, '#fff', r * .36); O(c, ex, y, r * .45, r * .5, INK, 0); continue; }
    if (mood === 'dizzy') { O(c, ex, y, r * 1.3, r * 1.3, '#fff', r * .34); const p = new Path2D(); for (let i = 0; i < 26; i++) { const a = i * .5 + t * 5 * d, q = r * i / 26; p[i ? 'lineTo' : 'moveTo'](ex + Math.cos(a) * q, y + Math.sin(a) * q); } L(c, p, INK, r * .24); continue; }
    O(c, ex, y, r * .85, r * 1.05, INK, 0); O(c, ex - r * .25, y - r * .4, r * .34, r * .38, '#fff', 0); O(c, ex + r * .3, y + r * .35, r * .16, r * .18, '#fff', 0);
    if (mood === 'grumpy' || mood === 'sad') {   // the brows level out, lift and fade as things get better
      const k = CHEER, q = 1 - clamp((k - .5) / .3, 0, 1); if (q <= 0) continue; const sad = mood === 'sad', tilt = (sad ? .4 : -.55) * (1 - Math.min(1, k * 1.5)), h = (sad ? 1.6 : 1.25) + k * .6;
      c.save(); c.globalAlpha *= q; L(c, new Path2D(`M${ex - r * (sad ? 1 : 1.2)} ${y - r * (h + d * tilt)} L${ex + r * (sad ? 1 : 1.2)} ${y - r * (h - d * tilt)}`), INK, r * (sad ? .36 : .5)); c.restore(); }
  }
}
export function mouth(c, x, y, w, mood = 'happy') {
  const lw = Math.max(3, w * .17);
  if (mood === 'shock') return O(c, x, y + w * .15, w * .28, w * .4, '#7A2E3A', lw);
  if (mood === 'joy') return F(c, new Path2D(`M${x - w * .6} ${y - w * .1} Q${x} ${y + w * .1} ${x + w * .6} ${y - w * .1} Q${x + w * .45} ${y + w * .75} ${x} ${y + w * .75} Q${x - w * .45} ${y + w * .75} ${x - w * .6} ${y - w * .1}Z`), '#C9485B', lw);
  if ((mood === 'sad' || mood === 'grumpy') && CHEER > 0) { const k = ease(CHEER / .75), o = clamp((CHEER - .8) / .2, 0, 1); if (o > 0) { const d = w * lerp(.3, .75, o); return F(c, new Path2D(`M${x - w * .55} ${y - w * .05} Q${x} ${y + w * .12} ${x + w * .55} ${y - w * .05} Q${x + w * .42} ${y + d} ${x} ${y + d} Q${x - w * .42} ${y + d} ${x - w * .55} ${y - w * .05}Z`), '#C9485B', lw); }
    return L(c, new Path2D(`M${x - w * .48} ${y + w * lerp(.3, 0, k)} Q${x} ${y + w * lerp(-.2, .55, k)} ${x + w * .48} ${y + w * lerp(.3, 0, k)}`), INK, lw); }
  if (mood === 'sad' || mood === 'grumpy') return L(c, new Path2D(`M${x - w * .45} ${y + w * .3} Q${x} ${y - w * .2} ${x + w * .45} ${y + w * .3}`), INK, lw);
  if (mood === 'dizzy') return L(c, new Path2D(`M${x - w * .6} ${y + w * .1} q${w * .2} ${-w * .3} ${w * .4} 0 t${w * .4} 0 t${w * .4} 0`), INK, lw);
  L(c, new Path2D(`M${x - w * .5} ${y} Q${x} ${y + w * .55} ${x + w * .5} ${y}`), INK, lw);
}
export function cheeks(c, x, y, gap, r) { c.fillStyle = 'rgba(255,120,140,.5)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + d * gap, y, r * 1.2, r * .8, 0, 0, 7); c.fill(); } }
export function face(c, x, y, s, mood = 'happy', t = 0) { cheeks(c, x, y + s * .28, s * .62, s * .17); eyes(c, x, y, s * .38, s * .16, mood, t); mouth(c, x, y + s * .3, s * .36, mood); }

/* ---- the little animals: origin = middle of the feet, about 220 tall at s = 1 ---- */
export const KIND = {
  hippo: { col: '#B9A8DE', lt: '#D9CEF0' }, cat: { col: '#FFB35C', lt: '#FFE3BC' }, dog: { col: '#D9A877', lt: '#F6E3CB' }, mouse: { col: '#C6CCD6', lt: '#EDF0F4' }, bear: { col: '#BD8A5E', lt: '#EBCFA9' },
  elephant: { col: '#9FC0DB', lt: '#CFE2F0' }, penguin: { col: '#53627C', lt: '#FFFFFF' }, owl: { col: '#B08A5C', lt: '#F0DDBB' }, hedgehog: { col: '#F3D9B5', lt: '#FFF0DB' }, frog: { col: '#93CF62', lt: '#D8F0B8' },
  sheep: { col: '#FFFFFF', lt: '#FFFFFF' }, lion: { col: '#FFCB5E', lt: '#FFE9B8' }, bunny: { col: '#EFE3DC', lt: '#FFFFFF' }, duck: { col: '#FFDD55', lt: '#FFF1AE' }
};
const wool = (x, y, rx, ry, n, b) => { const p = new Path2D(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, a0 = a - Math.PI / n; const X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; i ? p.quadraticCurveTo(x + Math.cos(a0) * rx * b, y + Math.sin(a0) * ry * b, X, Y) : p.moveTo(X, Y); } p.closePath(); return p; };
/* only the head, centred on 0,0, about 150 wide */
export function head(c, kind, mood = 'happy', t = 0) {
  const K = KIND[kind], g = K.col;
  if (kind === 'cat') for (const d of [-1, 1]) { F(c, new Path2D(`M${d * 66} -18 Q${d * 74} -84 ${d * 58} -92 Q${d * 32} -74 ${d * 18} -52Z`), g); F(c, new Path2D(`M${d * 56} -44 Q${d * 58} -72 ${d * 52} -76 Q${d * 38} -64 ${d * 34} -54Z`), '#FF9FB0', 0); }
  if (kind === 'dog') for (const d of [-1, 1]) F(c, new Path2D(`M${d * 44} -52 Q${d * 98} -62 ${d * 96} 6 Q${d * 90} 40 ${d * 66} 22 Q${d * 66} -16 ${d * 44} -52Z`), '#A8744B');
  if (kind === 'mouse') for (const d of [-1, 1]) { O(c, d * 62, -52, 38, 38, g); O(c, d * 62, -50, 22, 23, '#FFB9C4', 0); }
  if (kind === 'bear' || kind === 'hippo') for (const d of [-1, 1]) { const r = kind === 'bear' ? 26 : 17; O(c, d * 54, -48, r, r, g); O(c, d * 54, -46, r * .5, r * .5, K.lt, 0); }
  if (kind === 'elephant') for (const d of [-1, 1]) { F(c, new Path2D(`M${d * 40} -44 C${d * 90} -90 ${d * 138} -40 ${d * 122} 14 C${d * 112} 54 ${d * 70} 50 ${d * 48} 26Z`), g); F(c, new Path2D(`M${d * 62} -36 C${d * 92} -60 ${d * 114} -26 ${d * 106} 6 C${d * 98} 30 ${d * 76} 28 ${d * 64} 14Z`), '#FFC4CC', 0); }
  if (kind === 'owl') for (const d of [-1, 1]) F(c, new Path2D(`M${d * 66} -20 Q${d * 74} -70 ${d * 66} -82 Q${d * 40} -70 ${d * 24} -54Z`), g);
  if (kind === 'bunny') for (const d of [-1, 1]) { const w = Math.sin(t * 2 + d) * .05; at(c, d * 28, -44, 1, d * .16 + w, () => { O(c, 0, -52, 20, 58, g); O(c, 0, -48, 9, 40, '#FFB9C4', 0); }); }
  if (kind === 'hedgehog') { const p = new Path2D(), n = 15; for (let i = 0; i <= n; i++) { const a = Math.PI * (.86 + 1.28 * i / n), r = 116, a2 = a + Math.PI * 1.28 / n / 2; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 80, Math.sin(a) * 74); if (i < n) p.lineTo(Math.cos(a2) * r, Math.sin(a2) * r * .92); } p.closePath(); F(c, p, '#8A6246'); }
  if (kind === 'lion') F(c, wool(0, 0, 90, 82, 13, 1.36), '#E88B3A');
  if (kind === 'sheep') { for (const d of [-1, 1]) O(c, d * 78, 0, 26, 13, '#EBC8A8', 9, d * .45); F(c, wool(0, -6, 74, 64, 11, 1.4), '#fff'); O(c, 0, 14, 50, 44, '#F6D9BC'); }
  else if (kind === 'frog') { for (const d of [-1, 1]) O(c, d * 38, -52, 28, 28, g); O(c, 0, 0, 84, 58, g); }
  else O(c, 0, 0, 74, 62, g);
  if (kind === 'penguin') F(c, 'M0 -28 C20 -52 62 -44 58 2 C54 40 24 54 0 54 C-24 54 -54 40 -58 2 C-62 -44 -20 -52 0 -28Z', '#fff', 0);
  if (kind === 'cat') { L(c, 'M0 -60 L0 -40 M-20 -56 L-15 -40 M20 -56 L15 -40', '#D97F2C', 8); L(c, 'M-60 14 L-92 8 M-60 24 L-90 28 M60 14 L92 8 M60 24 L90 28', INK, 4); }
  if (kind === 'dog') O(c, 30, -12, 28, 30, '#A8744B', 0);
  if (kind === 'owl') for (const d of [-1, 1]) O(c, d * 30, -4, 31, 33, K.lt, 5);
  const ey = kind === 'frog' ? -52 : kind === 'sheep' ? 6 : kind === 'hippo' ? -18 : -6, eg = kind === 'frog' ? 38 : kind === 'sheep' ? 20 : 30, er = kind === 'owl' ? 14 : kind === 'sheep' ? 9 : 11.5;
  if (kind === 'bear' || kind === 'dog' || kind === 'lion') O(c, 0, 24, 32, 24, K.lt, 0);
  if (kind === 'hippo') { O(c, 0, 24, 62, 36, K.lt, 8); O(c, -22, 8, 6, 8, INK, 0); O(c, 22, 8, 6, 8, INK, 0); }
  cheeks(c, 0, kind === 'hippo' ? 24 : 20, kind === 'sheep' ? 36 : kind === 'hippo' ? 48 : 52, 11);
  eyes(c, 0, ey, eg, er, mood, t);
  if (kind === 'elephant') { const w = Math.sin(t * 2) * 8; F(c, new Path2D(`M-17 8 C-20 50 ${-10 + w} 74 ${16 + w} 82 Q${34 + w} 84 ${32 + w} 68 C${16 + w} 62 16 46 17 8`), g); L(c, 'M-15 30 L8 32 M-13 46 L10 46', 'rgba(43,33,24,.35)', 4); }
  else if (kind === 'duck' || kind === 'penguin' || kind === 'owl') { if (mood === 'joy' || mood === 'shock' || (CHEER > .7 && (mood === 'sad' || mood === 'grumpy'))) F(c, 'M-24 12 Q0 0 24 12 Q18 44 0 44 Q-18 44 -24 12Z', '#FF9A3C'); else F(c, kind === 'duck' ? 'M-32 16 Q0 -4 32 16 Q22 36 0 36 Q-22 36 -32 16Z' : 'M-16 10 Q0 0 16 10 Q8 30 0 32 Q-8 30 -16 10Z', '#FF9A3C', 7); if (kind === 'duck') L(c, 'M-28 18 Q0 24 28 18', INK, 4); }
  else { if (kind !== 'frog' && kind !== 'hippo') F(c, 'M-9 10 Q0 5 9 10 Q6 20 0 21 Q-6 20 -9 10Z', kind === 'mouse' || kind === 'bunny' || kind === 'cat' ? '#FF8FA0' : INK, kind === 'hedgehog' ? 0 : 0); mouth(c, 0, kind === 'frog' ? 10 : kind === 'hippo' ? 34 : 27, kind === 'frog' ? 54 : kind === 'sheep' ? 22 : 28, mood); }
}
/* the whole animal. o: mood, t, arms 'down'|'up'|'side', legs false = no feet, acc = accessory id */
export function critter(c, kind, x, y, s = 1, o = {}) {
  const K = KIND[kind], t = o.t || 0; if (CHEER > .55 && (o.mood === 'sad' || o.mood === 'grumpy')) y -= Math.abs(Math.sin(t * 6)) * 26 * s * (CHEER - .55);   // little hops when it's nearly there
  return at(c, x, y, s, o.r || 0, () => {
    const br = 1 + Math.sin(t * 2.6) * .012; c.scale(1 / br, br);
    if (kind === 'cat' || kind === 'mouse') L(c, `M52 -22 Q104 -30 96 -76`, INK, 22), L(c, `M52 -22 Q104 -30 96 -76`, kind === 'mouse' ? '#FFB9C4' : K.col, 10);
    if (o.legs !== false) for (const d of [-1, 1]) O(c, d * 30, -6, 26, 14, kind === 'duck' || kind === 'penguin' || kind === 'owl' ? '#FF9A3C' : K.col);
    if (kind === 'hedgehog') F(c, wool(0, -56, 74, 64, 12, 1.28), '#8A6246');
    if (kind === 'sheep') F(c, wool(0, -54, 62, 54, 10, 1.36), '#fff'); else F(c, 'M-54 -10 C-74 -80 -40 -118 0 -118 C40 -118 74 -80 54 -10 Q0 10 -54 -10Z', K.col);
    if (kind !== 'sheep') F(c, 'M-32 -12 C-42 -60 -24 -84 0 -84 C24 -84 42 -60 32 -12 Q0 0 -32 -12Z', K.lt, 0);
    const arm = o.arms || 'down', wing = kind === 'duck' || kind === 'penguin' || kind === 'owl';
    const A = d => { const p = arm === 'up' ? `M${d * 50} -78 Q${d * 84} -96 ${d * 88} -140` : arm === 'side' ? `M${d * 50} -78 Q${d * 82} -84 ${d * 112} -74` : `M${d * 52} -80 Q${d * 76} -58 ${d * 66} -34`; L(c, p, INK, wing ? 38 : 33); L(c, p, K.col, wing ? 21 : 16); };
    A(-1); A(1);
    c.save(); c.translate(0, -150); c.rotate(o.tilt || 0); head(c, kind, o.mood || 'happy', t); if (o.acc) accessory(c, o.acc, { x: 0, top: kind === 'frog' ? -76 : -58, w: 74, ex: 0, ey: kind === 'frog' ? -52 : -8, eg: kind === 'frog' ? 38 : 30, my: 20, ny: 58, t }); c.restore();
  });
}

/* ---- funny things to wear. f: x, top (top of the head), w (half width of the head), ey/eg (eyes), my (above the mouth), ny (neck), feet [{x,y}] ---- */
export function accessory(c, id, f) {
  const k = f.w / 74, t = f.t || 0;
  const on = (x, y, fn, r = 0) => at(c, x, y, k, r, fn);
  switch (id) {
    case 'party': on(f.x, f.top + 8 * k, () => { F(c, 'M-34 0 L2 -92 L38 0 Q0 14 -34 0Z', '#5FC8E8'); L(c, 'M-22 -24 L18 -54 M-26 -4 L30 -26', '#FFD84D', 9); O(c, 2, -94, 14, 14, '#FF8FC8', 7); }, .1); break;
    case 'chef': on(f.x, f.top + 6 * k, () => { F(c, 'M-40 0 L-38 -34 C-82 -44 -66 -98 -30 -86 C-18 -116 28 -114 34 -86 C70 -94 80 -42 40 -34 L40 0 Q0 10 -40 0Z', '#fff'); L(c, 'M-36 -30 Q0 -20 38 -30', INK, 5); }, -.06); break;
    case 'cowboy': on(f.x, f.top + 10 * k, () => { F(c, 'M-88 -8 Q-60 -26 -38 -18 Q-40 -76 -16 -72 Q0 -60 16 -72 Q40 -76 38 -18 Q60 -26 88 -8 Q40 22 0 18 Q-40 22 -88 -8Z', '#B9794A'); L(c, 'M-37 -22 Q0 -8 37 -22', '#7D4B2A', 9); }); break;
    case 'crown': on(f.x, f.top + 6 * k, () => { F(c, 'M-42 0 L-50 -58 L-22 -32 L0 -70 L22 -32 L50 -58 L42 0 Q0 10 -42 0Z', '#FFD84D'); O(c, 0, -18, 8, 8, '#FF6B6B', 0); O(c, -24, -14, 6, 6, '#5FC8E8', 0); O(c, 24, -14, 6, 6, '#5FC8E8', 0); }); break;
    case 'shades': { const r = f.eg * .86; L(c, new Path2D(`M${f.x - f.eg - r} ${f.ey} L${f.x - f.w * 1.02} ${f.ey - r * .4} M${f.x + f.eg + r} ${f.ey} L${f.x + f.w * 1.02} ${f.ey - r * .4} M${f.x - f.eg} ${f.ey - r * .4} L${f.x + f.eg} ${f.ey - r * .4}`), INK, 8 * k);
      for (const d of [-1, 1]) { F(c, new Path2D(`M${f.x + d * f.eg - r} ${f.ey - r * .7} L${f.x + d * f.eg + r} ${f.ey - r * .7} Q${f.x + d * f.eg + r} ${f.ey + r} ${f.x + d * f.eg} ${f.ey + r} Q${f.x + d * f.eg - r} ${f.ey + r} ${f.x + d * f.eg - r} ${f.ey - r * .7}Z`), '#3B3350', 7 * k); shine(c, f.x + d * f.eg - r * .3, f.ey - r * .2, r * .3, r * .14, -.6, .7); } break; }
    case 'tash': on(f.x, f.my, () => F(c, 'M0 0 C-14 -14 -36 -10 -44 4 Q-54 18 -74 4 Q-64 34 -34 28 Q-10 24 0 8 Q10 24 34 28 Q64 34 74 4 Q54 18 44 4 C36 -10 14 -14 0 0Z', '#5B3B26', 6), Math.sin(t * 5) * .06); break;
    case 'phones': on(f.x, 0, () => { const y0 = f.top / k, ye = f.ey / k + 6; L(c, new Path2D(`M-82 ${ye} C-86 ${y0 - 44} 86 ${y0 - 44} 82 ${ye}`), INK, 22); L(c, new Path2D(`M-82 ${ye} C-86 ${y0 - 44} 86 ${y0 - 44} 82 ${ye}`), '#FF6B6B', 9); for (const d of [-1, 1]) O(c, d * 82, ye + 4, 18, 29, '#FF6B6B', 8); }); break;
    case 'bow': on(f.x, f.ny, () => { F(c, 'M0 0 Q-20 -30 -50 -24 Q-56 0 -50 24 Q-20 30 0 0 Q20 -30 50 -24 Q56 0 50 24 Q20 30 0 0Z', '#A67CE8'); O(c, 0, 0, 12, 14, '#C8A8F5', 7); }); break;
    case 'snorkel': { const r = f.eg * .95; on(f.x, 0, () => {}); F(c, new Path2D(`M${f.x - f.eg - r} ${f.ey - r} H${f.x + f.eg + r} Q${f.x + f.eg + r * 1.3} ${f.ey + r} ${f.x + f.eg * .5} ${f.ey + r} L${f.x} ${f.ey + r * .5} L${f.x - f.eg * .5} ${f.ey + r} Q${f.x - f.eg - r * 1.3} ${f.ey + r} ${f.x - f.eg - r} ${f.ey - r}Z`), 'rgba(140,215,245,.5)', 9 * k);
      const p = new Path2D(`M${f.x + f.w * .35} ${f.my + 12 * k} Q${f.x + f.w * 1.25} ${f.my + 20 * k} ${f.x + f.w * 1.22} ${f.top - 40 * k}`); L(c, p, INK, 24 * k); L(c, p, '#FFB03A', 10 * k); break; }
    case 'boots': for (const q of f.feet || []) at(c, q.x, q.y, k * (q.s || 1), 0, () => { F(c, 'M-20 -52 L18 -52 L18 -20 Q52 -20 50 4 L-20 4Z', '#FFD84D', 8); L(c, 'M-20 -40 L18 -40', '#D9A91E', 6); }); break;
    case 'skates': for (const q of f.feet || []) at(c, q.x, q.y - 14 * k, k * (q.s || 1), 0, () => { F(c, 'M-20 -46 L16 -46 L18 -20 Q50 -18 48 0 L-20 0Z', '#FF8FC8', 8); for (const w of [-8, 34]) { O(c, w, 12, 12, 12, '#5FC8E8', 7); L(c, new Path2D(`M${w} 12 l${Math.cos(t * 9) * 8} ${Math.sin(t * 9) * 8}`), INK, 4); } }); break;
    case 'brolly': on(f.x + f.w * .9, f.top + 46 * k, () => { L(c, 'M0 40 L0 -96', INK, 9); F(c, 'M-86 -92 Q-70 -170 0 -172 Q70 -170 86 -92 Q58 -110 29 -92 Q0 -110 -29 -92 Q-58 -110 -86 -92Z', '#FF6B6B'); F(c, 'M-29 -92 Q-28 -150 0 -172 Q28 -150 29 -92 Q0 -110 -29 -92Z', '#FFD84D', 6); }, .16 + Math.sin(t * 3) * .05); break;
  }
}
/* effects around a character */
export function zzz(c, x, y, s, t) { c.save(); c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k = (t * .45 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.font = `900 ${s * (.6 + k * .7)}px Grandstander,Fredoka,sans-serif`; c.lineWidth = s * .16; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText('Z', x + k * s * 1.6, y - k * s * 2.2); c.fillStyle = '#fff'; c.fillText('Z', x + k * s * 1.6, y - k * s * 2.2); } c.restore(); }
export function notes(c, x, y, s, t) { for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1, X = x + Math.sin(k * 6 + i * 2) * s * .5 + (i - 1) * s * 1.1, Y = y - k * s * 2.4; c.save(); c.globalAlpha = Math.sin(k * Math.PI); at(c, X, Y, s / 60, Math.sin(k * 8) * .2, () => { L(c, 'M14 10 L14 -44 Q36 -36 34 -14', INK, 18); O(c, 0, 12, 18, 13, ['#FF6B6B', '#5FC8E8', '#7DCB6B'][i], 9, -.4); L(c, 'M14 10 L14 -44 Q36 -36 34 -14', ['#FF6B6B', '#5FC8E8', '#7DCB6B'][i], 7); }); c.restore(); } }
export function puff(c, x, y, r, k, col = '#fff') { if (k <= 0 || k >= 1) return; c.save(); c.globalAlpha *= 1 - k; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4; O(c, x + Math.cos(a) * r * (.4 + k), y + Math.sin(a) * r * (.4 + k) * .8, r * (.5 - k * .25), r * (.45 - k * .25), col, 6); } c.restore(); }
export function drops(c, x, y, r, k, col = '#8FD3F5', n = 9) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (.1 + .8 * i / (n - 1)), v = r * (1.3 + (i * 37 % 10) / 14); at(c, x + Math.cos(a) * v * k, y + Math.sin(a) * v * k * 1.3 + r * 1.8 * k * k, 1 - k * .5, 0, () => F(c, 'M0 -16 Q14 6 0 12 Q-14 6 0 -16Z', col, 5)); } }
