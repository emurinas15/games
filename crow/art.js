/* Stop That Crow! — sticker art: crows, innocent birds, the Crow King, the loot, the owners' hands, the nest, the village.
   Soft plump shapes, bold dark outline, flat colours, shiny eyes, pink cheeks. All original. */
import { INK, ell, sticker } from '../shared/kit.js';

export const LOOT = ['necklace', 'ring', 'watch', 'falafel', 'icecream'];
export const PAL = {
  crow: { body: '#4C547E', dark: '#363D61', belly: '#6E78A8', beak: '#F0A93B', beak2: '#D98A22' },
  angel: { body: '#7C86B4', dark: '#626C9A', belly: '#A9B2D8', beak: '#F5BE62', beak2: '#E0A03C' },
  blue: { body: '#55B4F0', dark: '#3590CF', belly: '#FFE3B8', beak: '#F7B63E', beak2: '#DE9526' },
  red: { body: '#F0655A', dark: '#CC453C', belly: '#FFD3C2', beak: '#F7B63E', beak2: '#DE9526' },
  king: { body: '#5A4A86', dark: '#43366A', belly: '#8875BC', beak: '#F0A93B', beak2: '#D98A22' }
};
const P = d => new Path2D(d);
const BODY = P('M-.78 .02C-.66 -.4 -.24 -.52 .06 -.6C.12 -1.02 .76 -1.06 .86 -.6C.92 -.36 .84 -.2 .74 -.04C.78 .5 .24 .76 -.16 .64C-.5 .54 -.7 .3 -.78 .02Z');
const BELLY = P('M.7 -.1C.76 .46 .24 .72 -.14 .6C-.34 .52 -.44 .4 -.46 .28C-.1 .4 .4 .3 .7 -.1Z');
const TUFT = P('M.3 -.88C.2 -1.06 .16 -1.16 .04 -1.2C.22 -1.24 .34 -1.18 .4 -1.08C.4 -1.2 .36 -1.28 .3 -1.36C.48 -1.32 .58 -1.16 .58 -.94Z');
const CREST = P('M.2 -.84C.12 -1.1 .06 -1.26 -.12 -1.4C.24 -1.42 .58 -1.24 .66 -.94Z');
const TAIL = [P('M-.62 .1C-.9 -.02 -1.2 -.14 -1.42 -.1C-1.46 .04 -1.3 .14 -1.16 .16C-.96 .24 -.76 .26 -.6 .22Z'), P('M-.6 .16C-.86 .16 -1.16 .2 -1.36 .32C-1.32 .46 -1.14 .48 -1 .44C-.8 .42 -.64 .36 -.54 .3Z')];
const WING = P('M-.06 -.14C.3 -.4 .92 -.36 1.24 -.06C1.22 .08 1.08 .12 .98 .08C.98 .22 .84 .28 .74 .22C.72 .36 .56 .4 .46 .32C.38 .44 .2 .42 .1 .3C-.1 .26 -.18 .02 -.06 -.14Z');
const WINGLINE = P('M.34 .1C.44 .16 .5 .2 .5 .26M.6 .02C.72 .06 .76 .1 .78 .16M.2 -.14C.44 -.24 .7 -.22 .92 -.12');
const BEAKU = P('M.8 -.68C1.04 -.74 1.3 -.62 1.36 -.4C1.18 -.4 1 -.38 .82 -.4C.76 -.48 .76 -.6 .8 -.68Z');
const BEAKL = P('M.82 -.42C1 -.4 1.12 -.39 1.24 -.38C1.14 -.24 .94 -.2 .8 -.28Z');

const LW = .085;
function st(c, p, fill, w = LW) { sticker(c, p, fill, w); }

/* One bird. (x,y) = middle of the body, r = size, faces dir (1 = right).
   o: { t, flap (seconds, wing speed is inside), fs flap speed, pal, mood: sly|angel|happy|shock|phew|eat|smug, loot, halo 0..1 (1 = on), haloFall 0..1, crown, tilt, crest, alpha, wear:'necklace' } */
export function drawBird(c, x, y, r, o = {}) {
  const pal = PAL[o.pal || 'crow'], t = o.t || 0, dir = o.dir || 1, mood = o.mood || 'sly';
  const fl = Math.sin(t * (o.fs || 11)), th = -2.72 + fl * .82;
  c.save(); c.translate(x, y - (o.wa != null ? 0 : fl * r * .06)); c.globalAlpha *= o.alpha ?? 1; c.scale(dir * r, r); c.rotate(o.tilt || 0);
  const wing = (px, py, a, col, len) => { c.save(); c.translate(px, py); c.rotate(a); c.scale(len, -1); st(c, WING, col); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .05; c.lineCap = 'round'; c.stroke(WINGLINE); c.restore(); };
  if (mood !== 'phew') wing(.16, -.3, o.wb ?? th + .5, pal.dark, .95); // the far wing
  TAIL.forEach((p, i) => st(c, p, i ? pal.body : pal.dark));
  // little feet
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const fx of [-.12, .14]) { const f = new Path2D(); f.moveTo(fx, .6); f.lineTo(fx - .06, .82); f.moveTo(fx - .2, .88); f.lineTo(fx - .06, .8); f.lineTo(fx + .1, .88);
    c.strokeStyle = INK; c.lineWidth = .17; c.stroke(f); c.strokeStyle = pal.beak; c.lineWidth = .075; c.stroke(f); }
  st(c, o.crest ? CREST : TUFT, pal.body);
  st(c, BODY, pal.body);
  c.fillStyle = pal.belly; c.fill(BELLY); c.lineWidth = LW; c.strokeStyle = INK; c.stroke(BODY);
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(ell(.34, -.8, .1, .04, -.5));
  if (o.wear === 'necklace') { const a = [[.1, -.34], [.2, -.2], [.34, -.1], [.5, -.08], [.66, -.14]]; a.forEach(([q, w]) => { c.fillStyle = '#FFF6EA'; c.fill(ell(q, w, .085, .085)); c.lineWidth = .04; c.strokeStyle = INK; c.stroke(ell(q, w, .085, .085)); }); }
  // cheek
  c.fillStyle = 'rgba(255,140,165,.75)'; c.fill(ell(.42, -.36, .11, .075));
  // beak
  const open = mood === 'shock' || mood === 'eat' && Math.sin(t * 14) > 0 || mood === 'laugh' || mood === 'nya';
  if (open) { c.save(); c.translate(.8, -.4); c.rotate(.32); c.translate(-.8, .4); st(c, BEAKL, pal.beak2, .07); c.restore();
    if (mood === 'nya') { const w = Math.sin(t * 16) * .05, q = P(''); q.moveTo(.9, -.42); q.bezierCurveTo(1.02, -.3, .98 + w, -.1, 1.06 + w, .02); q.bezierCurveTo(1.14 + w, .14, 1.34 + w, .06, 1.3 + w, -.08); q.bezierCurveTo(1.27 + w, -.24, 1.2, -.34, 1.16, -.44); q.closePath(); st(c, q, '#FF7F98', .06); } c.save(); c.translate(.8, -.5); c.rotate(-.18); c.translate(-.8, .5); st(c, BEAKU, pal.beak, .07); c.restore(); }
  else { st(c, BEAKL, pal.beak2, .07); st(c, BEAKU, pal.beak, .07); }
  // eye
  const ex = .54, ey = -.64;
  c.strokeStyle = INK; c.lineCap = 'round';
  if (mood === 'angel' || mood === 'laugh' || mood === 'nya') { c.lineWidth = .075; c.beginPath(); mood === 'angel' ? c.arc(ex, ey - .04, .13, .15 * Math.PI, .85 * Math.PI) : c.arc(ex, ey + .08, .13, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  else {
    const R = mood === 'shock' ? .24 : .2, e = ell(ex, ey, R, R);
    c.fillStyle = '#fff'; c.fill(e); c.lineWidth = .06; c.stroke(e);
    const pr = mood === 'shock' ? .08 : .125; c.fillStyle = INK; c.fill(ell(ex + .045, ey + .01, pr, pr)); c.fillStyle = '#fff'; c.fill(ell(ex + .085, ey - .04, .045, .045));
    if (mood === 'sly' || mood === 'smug' || mood === 'eat') { c.save(); c.clip(e); c.fillStyle = pal.dark; c.beginPath(); c.moveTo(ex - .3, ey - .3); c.lineTo(ex + .3, ey - .3); c.lineTo(ex + .3, ey - .01); c.lineTo(ex - .3, ey - .12); c.fill(); c.restore();
      c.lineWidth = .075; c.beginPath(); c.moveTo(ex - .2, ey - .13); c.lineTo(ex + .22, ey - .015); c.stroke(); }
  }
  // the near wing
  if (mood === 'phew') { wing(.0, -.3, -1.5 + Math.sin(t * 9) * .12, pal.dark, .78);   // wiping its brow
    c.fillStyle = '#8FD8FF'; for (const [dx, dy, s] of [[.98, -1.02, .09], [.16, -1.3, .07]]) { const d = P(''); d.moveTo(dx, dy - s * 1.6); d.quadraticCurveTo(dx + s * 1.5, dy + s * .6, dx, dy + s); d.quadraticCurveTo(dx - s * 1.5, dy + s * .6, dx, dy - s * 1.6); st(c, d, '#8FD8FF', .045); } }
  else wing(-.02, -.18, o.wa ?? th, pal.dark, o.wa != null ? .85 : 1);
  if (o.crown) { c.save(); c.translate(.44, -.98); c.rotate(-.12); crown(c, .42); c.restore(); }
  c.restore();
  if (o.halo) halo(c, x + dir * r * .46 + (o.haloFall || 0) * dir * r * .5, y - r * 1.3 + (o.haloFall || 0) ** 2 * r * 2.6, r * .42, (o.haloFall || 0) * 1.4 * dir + Math.sin(t * 2) * .06, 1 - Math.max(0, (o.haloFall || 0) - .6) * 2.5);
  if (o.loot) { const k = loot0(o.tilt || 0), bx = x + dir * r * 1.16 * k.c + dir * r * .32 * k.s, by = y - r * .32 * k.c + r * 1.16 * k.s; c.save(); c.globalAlpha *= o.alpha ?? 1; drawLoot(c, o.loot, bx, by + r * .42, r * .62, Math.sin(t * 5) * .16); c.restore(); }
}
const loot0 = a => ({ c: Math.cos(a), s: Math.sin(a) });
export function lootSpot(x, y, r, dir) { return { x: x + dir * r * 1.16, y: y + r * .1 }; }

function halo(c, x, y, s, rot, a) {
  if (a <= 0) return; c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot);
  c.lineWidth = s * .46; c.strokeStyle = INK; c.stroke(ell(0, 0, s, s * .34)); c.lineWidth = s * .28; c.strokeStyle = '#FFD84D'; c.stroke(ell(0, 0, s, s * .34));
  c.lineWidth = s * .08; c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(0, 0, s, s * .34, 0, 3.5, 4.6); c.stroke(); c.restore();
}
function crown(c, s) {
  const p = new Path2D(); p.moveTo(-s, s * .3); p.quadraticCurveTo(-s * 1.1, -s * .5, -s * 1.12, -s * .8); p.quadraticCurveTo(-s * .7, -s * .4, -s * .48, -s * .28); p.quadraticCurveTo(-s * .2, -s * .8, 0, -s * 1.15);
  p.quadraticCurveTo(s * .2, -s * .8, s * .48, -s * .28); p.quadraticCurveTo(s * .7, -s * .4, s * 1.12, -s * .8); p.quadraticCurveTo(s * 1.1, -s * .5, s, s * .3); p.quadraticCurveTo(0, s * .55, -s, s * .3); p.closePath();
  sticker(c, p, '#FFD84D', s * .2);
  for (const [x, y, q] of [[-s * 1.12, -s * .85, '#FF8FA8'], [0, -s * 1.2, '#7DCB6B'], [s * 1.12, -s * .85, '#6FC4F5']]) sticker(c, ell(x, y, s * .17, s * .17), q, s * .12);
}

/* the stolen things. (x,y) = middle, s = about half the height */
export function drawLoot(c, kind, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.lineCap = 'round'; c.lineJoin = 'round'; const w = s * .13;
  if (kind === 'necklace') {
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + .35 + i / 12 * (Math.PI * 2 - .7), big = i === 6, px = Math.cos(a) * s * .68, py = Math.sin(a) * s * .82; sticker(c, ell(px, py, s * (big ? .27 : .17), s * (big ? .27 : .17)), big ? '#FFC7DA' : '#FFF6EA', w * .75);
      c.fillStyle = '#fff'; c.fill(ell(px - s * .05, py - s * .06, s * .05, s * .05)); }
  } else if (kind === 'ring') {
    c.strokeStyle = INK; c.lineWidth = s * .4; c.stroke(ell(0, s * .32, s * .5, s * .52)); c.strokeStyle = '#FFCB3D'; c.lineWidth = s * .2; c.stroke(ell(0, s * .32, s * .5, s * .52));
    const d = new Path2D(); d.moveTo(-s * .5, -s * .58); d.quadraticCurveTo(-s * .3, -s * .92, 0, -s * .92); d.quadraticCurveTo(s * .3, -s * .92, s * .5, -s * .58); d.quadraticCurveTo(s * .25, -s * .2, 0, -s * .02); d.quadraticCurveTo(-s * .25, -s * .2, -s * .5, -s * .58); d.closePath();
    sticker(c, d, '#8FE3FF', w); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = w * .7; c.beginPath(); c.moveTo(-s * .2, -s * .62); c.quadraticCurveTo(-s * .12, -s * .4, 0, -s * .24); c.stroke();
  } else if (kind === 'watch') {
    c.strokeStyle = INK; c.lineWidth = w * 2.2; const ch = new Path2D(); ch.moveTo(0, -s * .55); ch.bezierCurveTo(-s * .4, -s * .9, s * .5, -s * .95, s * .1, -s * 1.25); c.stroke(ch); c.strokeStyle = '#E9B93A'; c.lineWidth = w; c.stroke(ch);
    sticker(c, ell(0, -s * .52, s * .16, s * .13), '#E9B93A', w); sticker(c, ell(0, s * .18, s * .7, s * .7), '#FFCB3D', w); sticker(c, ell(0, s * .18, s * .5, s * .5), '#FFFDF4', w * .7);
    c.strokeStyle = INK; c.lineWidth = w * .8; c.beginPath(); c.moveTo(0, -s * .1); c.lineTo(0, s * .18); c.lineTo(s * .2, s * .3); c.stroke();
  } else if (kind === 'falafel') {
    const lf = new Path2D(); lf.moveTo(-s * .84, s * .1); lf.quadraticCurveTo(-s * 1.12, -s * .5, -s * .66, -s * .56); lf.quadraticCurveTo(-s * .5, -s * 1, -s * .1, -s * .74); lf.quadraticCurveTo(s * .3, -s * 1.08, s * .54, -s * .64); lf.quadraticCurveTo(s * 1.1, -s * .6, s * .84, s * .1); lf.closePath(); sticker(c, lf, '#8ED36B', w);
    for (const [fx, fy] of [[-.45, -.26], [.02, -.38], [.46, -.24]]) { sticker(c, ell(fx * s, fy * s, s * .27, s * .25), '#B8763A', w); c.fillStyle = '#D79A58'; c.fill(ell(fx * s - s * .07, fy * s - s * .09, s * .06, s * .045)); }
    sticker(c, ell(-s * .22, -s * .1, s * .15, s * .15), '#FF6F5E', w * .8);
    const p = new Path2D(); p.moveTo(-s * 1.02, -s * .3); p.bezierCurveTo(-s * .7, s * .02, -s * .3, -s * .02, 0, s * .02); p.bezierCurveTo(s * .3, -s * .02, s * .7, s * .02, s * 1.02, -s * .3); p.bezierCurveTo(s * 1.2, s * .3, s * .7, s * 1, 0, s * 1); p.bezierCurveTo(-s * .7, s * 1, -s * 1.2, s * .3, -s * 1.02, -s * .3); p.closePath(); sticker(c, p, '#F3D09A', w);
    c.fillStyle = 'rgba(190,130,70,.45)'; for (const [a, b, q] of [[-.4, .35, .11], [.25, .5, .13], [.52, .22, .07], [-.1, .68, .07]]) c.fill(ell(a * s, b * s, q * s, q * s * .7));
  } else {
    const co = new Path2D(); co.moveTo(-s * .48, s * .02); co.quadraticCurveTo(-s * .2, s * .7, 0, s * 1.15); co.quadraticCurveTo(s * .2, s * .7, s * .48, s * .02); co.closePath(); sticker(c, co, '#E9AE62', w);
    c.save(); c.clip(co); c.strokeStyle = 'rgba(150,90,40,.55)'; c.lineWidth = w * .6; for (let i = -3; i < 5; i++) { c.beginPath(); c.moveTo(i * s * .3 - s * .5, 0); c.lineTo(i * s * .3 + s * .2, s * 1.2); c.moveTo(i * s * .3 + s * .5, 0); c.lineTo(i * s * .3 - s * .2, s * 1.2); c.stroke(); } c.restore();
    const sc = new Path2D(); sc.moveTo(-s * .62, s * .06); sc.bezierCurveTo(-s * .85, -s * .95, s * .85, -s * .95, s * .62, s * .06); sc.quadraticCurveTo(s * .45, s * .24, s * .3, s * .08); sc.quadraticCurveTo(s * .1, s * .3, -s * .1, s * .08); sc.quadraticCurveTo(-s * .4, s * .28, -s * .62, s * .06); sc.closePath(); sticker(c, sc, '#FF9FC0', w);
    c.fillStyle = 'rgba(255,255,255,.65)'; c.fill(ell(-s * .26, -s * .4, s * .15, s * .08, -.6)); sticker(c, ell(s * .08, -s * .78, s * .17, s * .17), '#F0534A', w * .8);
  }
  c.restore();
}

/* the owner's hands: sleeve and skin fit the thing they lost. k = 0 hidden .. 1 up; joy = 0..1 a happy squeeze */
const OWNER = { necklace: ['#B58BE0', '#F3CDA8'], ring: ['#FF9FB8', '#C98F62'], watch: ['#6E7F96', '#F0C9A2'], falafel: ['#FFB74D', '#A8734A'], icecream: ['#7DCB6B', '#F9D9BC'] };
export function drawOwner(c, kind, x, base, s, k, joy = 0) {
  const [sl, skin] = OWNER[kind], y = base + s * 1.7 * (1 - k) - joy * s * .15, w = s * .1;
  if (kind === 'icecream') s *= .8;    // a small child's hands
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1);
    const a = P(''); a.moveTo(s * .5, s * .28); a.quadraticCurveTo(s * .75, s * .9, s * .72, s * 2); a.lineTo(s * 1.5, s * 2); a.quadraticCurveTo(s * 1.4, s * .8, s * 1.02, s * .12); a.closePath(); sticker(c, a, sl, w);
    const cuff = P(''); cuff.moveTo(s * .44, s * .34); cuff.quadraticCurveTo(s * .82, s * .4, s * 1.08, s * .02); cuff.quadraticCurveTo(s * 1.24, s * .1, s * 1.22, s * .24); cuff.quadraticCurveTo(s * .95, s * .66, s * .5, s * .6); cuff.closePath(); sticker(c, cuff, '#fff', w);
    // a cupped hand: the fingers meet in the middle
    const h = P(''); h.moveTo(s * 1.02, s * .1); h.bezierCurveTo(s * 1.12, -s * .3, s * 1.02, -s * .56, s * .86, -s * .56); h.bezierCurveTo(s * .7, -s * .56, s * .74, -s * .2, s * .62, -s * .06);
    h.bezierCurveTo(s * .4, s * .04, s * .16, s * .02, 0, 0); h.bezierCurveTo(-s * .1, s * .2, 0, s * .44, s * .22, s * .5); h.bezierCurveTo(s * .6, s * .6, s * .92, s * .46, s * 1.02, s * .1); h.closePath(); sticker(c, h, skin, w);
    c.strokeStyle = 'rgba(43,33,24,.45)'; c.lineWidth = w * .6; c.beginPath(); c.moveTo(s * .1, s * .16); c.quadraticCurveTo(s * .3, s * .22, s * .46, s * .18); c.moveTo(s * .14, s * .32); c.quadraticCurveTo(s * .32, s * .37, s * .48, s * .32); c.stroke();
    if (kind === 'necklace') { c.fillStyle = '#E0527A'; c.fill(ell(s * .86, -s * .48, s * .07, s * .06)); }
    c.restore();
  }
  c.restore();
}

/* the Crow King with his treasure chest. (x,y) = middle of the chest; s = half the chest's width; fill = 0..1 how far it is pulled loose */
export function drawKing(c, x, y, s, t, fill = 0, mood = 'smug', withChest = true, dir = 1) {
  const shake = fill > 0 ? Math.sin(t * 34) * s * .02 * (1 + fill) : 0;
  drawBird(c, x - dir * s * .1 + shake, y - s * 1.02, s * .62, { pal: 'king', mood, crown: true, t, fs: 9, dir });
  if (withChest) drawChest(c, x + shake, y, s, t, fill);
}
export function drawChest(c, x, y, s, t, fill = 0, open = 0) {
  const w = s * .07, h = s * .56; c.save(); c.translate(x, y); c.lineJoin = 'round';
  if (open) for (const [dx, k] of [[-.5, 'ring'], [0, 'necklace'], [.48, 'watch']]) drawLoot(c, k, dx * s, -h * .75, s * .3, dx);
  const b = P(''); b.moveTo(-s * .95, -h * .15); b.quadraticCurveTo(-s, h * .5, -s * .84, h * .82); b.quadraticCurveTo(0, h * 1.02, s * .84, h * .82); b.quadraticCurveTo(s, h * .5, s * .95, -h * .15); b.closePath(); sticker(c, b, '#B9743C', w);
  if (fill > 0) { c.save(); c.clip(b); c.fillStyle = '#7DCB6B'; const fy = h - (h * 1.2) * fill; c.beginPath(); c.moveTo(-s, h * 1.1); for (let i = 0; i <= 12; i++) c.lineTo(-s + i / 6 * s, fy + Math.sin(i + t * 6) * s * .03); c.lineTo(s, h * 1.1); c.fill(); c.restore(); c.lineWidth = w; c.strokeStyle = INK; c.stroke(b); }
  c.save(); if (open) { c.translate(-s * .7, -h * .5); c.rotate(-.5 * open); c.translate(s * .7, h * .2); }
  const l = P(''); l.moveTo(-s, -h * .12); l.bezierCurveTo(-s * 1.02, -h * 1.02, -s * .6, -h * 1.05, 0, -h * 1.05); l.bezierCurveTo(s * .6, -h * 1.05, s * 1.02, -h * 1.02, s, -h * .12); l.quadraticCurveTo(0, h * .06, -s, -h * .12); l.closePath(); sticker(c, l, '#D08A4A', w);
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = w * .9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .74, -h * .66); c.quadraticCurveTo(-s * .5, -h * .88, -s * .14, -h * .88); c.stroke(); c.restore();
  for (const d of [-1, 1]) { const q = P(''); q.moveTo(d * s * .62, open ? 0 : -h * .96); q.quadraticCurveTo(d * s * .74, 0, d * s * .62, h * .88); c.strokeStyle = INK; c.lineWidth = s * .2; c.stroke(q); c.strokeStyle = '#FFCB3D'; c.lineWidth = s * .1; c.stroke(q); }
  sticker(c, ell(0, h * .04, s * .16, s * .19), '#FFCB3D', w); c.fillStyle = INK; c.fill(ell(0, h * .0, s * .045, s * .05)); c.fillRect(-s * .02, 0, s * .04, s * .1);
  c.restore();
}

/* the crows' nest: 5 places. (x,y) = left top, w = width; items = kinds that got away */
export function drawNest(c, x, y, w, items, t, wob = 0) {
  const s = w / 10.5, cy = y + s * 2.1; c.save(); c.translate(x + w / 2, cy); c.rotate(Math.sin(t * 22) * .03 * wob); c.translate(-x - w / 2, -cy);
  for (let i = 0; i < 5; i++) { const px = x + w * (.14 + i * .18), py = cy - s * .75 - (i % 2) * s * .15;
    if (items[i]) drawLoot(c, items[i], px, py, s * 1.02, Math.sin(i * 2) * .14); else { c.save(); c.globalAlpha *= .85; sticker(c, ell(px, py + s * .3, s * .56, s * .7), '#FFF8EC', Math.max(1.5, s * .13)); c.fillStyle = 'rgba(160,200,170,.8)'; c.fill(ell(px - s * .15, py + s * .1, s * .1, s * .08)); c.fill(ell(px + s * .2, py + s * .45, s * .08, s * .07)); c.restore(); } }
  const n = P(''); n.moveTo(x, cy); n.quadraticCurveTo(x + w * .25, cy + s * .55, x + w * .5, cy + s * .35); n.quadraticCurveTo(x + w * .75, cy + s * .55, x + w, cy); n.bezierCurveTo(x + w * .97, cy + s * 2.2, x + w * .7, cy + s * 2.5, x + w * .5, cy + s * 2.5); n.bezierCurveTo(x + w * .3, cy + s * 2.5, x + w * .03, cy + s * 2.2, x, cy); n.closePath();
  sticker(c, n, '#C08A52', Math.max(2, s * .2)); c.save(); c.clip(n); c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i * 2.4, qx = x + w * ((i * .37) % 1), qy = cy + s * (.5 + (i * .61) % 1.8); c.strokeStyle = i % 2 ? '#94633A' : '#DDAE74'; c.lineWidth = Math.max(1.4, s * .18); c.beginPath(); c.moveTo(qx - s * 1.2, qy - Math.sin(a) * s * .4); c.quadraticCurveTo(qx, qy - s * .3, qx + s * 1.2, qy + Math.sin(a) * s * .4); c.stroke(); }
  c.restore(); c.restore();
}

export function feather(c, x, y, s, rot, col) {
  c.save(); c.translate(x, y); c.rotate(rot); const p = P(''); p.moveTo(0, s); p.bezierCurveTo(-s * .55, s * .3, -s * .42, -s * .6, 0, -s); p.bezierCurveTo(s * .42, -s * .6, s * .55, s * .3, 0, s); sticker(c, p, col, Math.max(1.4, s * .14));
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(1, s * .08); c.beginPath(); c.moveTo(0, s * .8); c.quadraticCurveTo(s * .08, 0, 0, -s * .6); c.stroke(); c.restore();
}

/* the village: soft hills, crooked little houses, round clouds */
export function drawVillage(c, W, H, t, dusk = false) {
  const g = c.createLinearGradient(0, 0, 0, H); dusk ? (g.addColorStop(0, '#8E84C9'), g.addColorStop(.55, '#F2A9B4'), g.addColorStop(1, '#FFE0AE')) : (g.addColorStop(0, '#A9DFFF'), g.addColorStop(1, '#F6FBEF')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const m = Math.min(W, H);
  [[.12, .17, 1], [.78, .12, 1.25], [.46, .27, .8], [.94, .36, .9]].forEach(([fx, fy, k], i) => { const r = m * .075 * k, x = ((fx * W + t * 5 * (i % 2 ? 1 : -1)) % (W + r * 6) + W + r * 6) % (W + r * 6) - r * 3, y = fy * H;
    const p = P(''); p.moveTo(x - r * 1.7, y + r * .45); p.bezierCurveTo(x - r * 2.2, y - r * .3, x - r * 1.3, y - r * .7, x - r * .9, y - r * .4); p.bezierCurveTo(x - r * .7, y - r * 1.2, x + r * .5, y - r * 1.2, x + r * .6, y - r * .5); p.bezierCurveTo(x + r * 1.3, y - r * .9, x + r * 2.1, y - r * .1, x + r * 1.6, y + r * .45); p.quadraticCurveTo(x, y + r * .7, x - r * 1.7, y + r * .45); c.fillStyle = dusk ? 'rgba(255,235,225,.7)' : 'rgba(255,255,255,.92)'; c.fill(p); });
  const hill = (y0, a, f, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 30; i++) c.lineTo(W * i / 30, H * y0 - Math.sin(i / 30 * f + a) * H * .05); c.lineTo(W, H); c.fill(); };
  hill(.72, .6, 5, dusk ? '#B394B8' : '#BFE3A4');
  const cols = ['#FFE1B8', '#FFD0C4', '#FFF1C9', '#D9ECFF', '#F6D7EC'], roofs = ['#E2705E', '#C9794B', '#D9628A', '#5D9BC9', '#E08A3E'];
  const n = Math.max(4, Math.round(W / (m * .24))); for (let i = 0; i < n; i++) { const s = m * (.085 + .025 * ((i * 7) % 3)), x = W * (i + .5) / n, y = H * (.79 + .015 * Math.sin(i * 2.3)), lw = Math.max(2, s * .045);
    c.save(); c.translate(x, y); c.rotate(Math.sin(i * 3.1) * .04); const b = P(''); b.moveTo(-s * .62, s); b.quadraticCurveTo(-s * .7, 0, -s * .6, -s * .3); b.lineTo(s * .6, -s * .3); b.quadraticCurveTo(s * .7, 0, s * .62, s); b.closePath(); sticker(c, b, cols[i % 5], lw);
    const r = P(''); r.moveTo(-s * .84, -s * .22); r.quadraticCurveTo(-s * .4, -s * .6, -s * .06, -s * 1.02); r.quadraticCurveTo(s * .06, -s * 1.08, s * .14, -s * .98); r.quadraticCurveTo(s * .44, -s * .56, s * .84, -s * .22); r.quadraticCurveTo(0, -s * .08, -s * .84, -s * .22); r.closePath(); sticker(c, r, roofs[(i * 2) % 5], lw);
    const wi = P(''); wi.moveTo(-s * .2, s * .32); wi.lineTo(-s * .2, s * .06); wi.quadraticCurveTo(0, -s * .14, s * .2, s * .06); wi.lineTo(s * .2, s * .32); wi.closePath(); sticker(c, wi, dusk ? '#FFE27A' : '#fff', lw * .8); c.restore(); }
  hill(.88, 2, 7, dusk ? '#8F7BA6' : '#96CF7E');
}
/* after five escapes: the village at dusk with a string of lanterns. The crows themselves dance on top of the result window (drawTaunt) */
export function drawParty(c, W, H, t) {
  drawVillage(c, W, H, t, true); const r = Math.min(H * .12, W * .09);
  c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, H * .1); c.quadraticCurveTo(W / 2, H * .22, W, H * .1); c.stroke();
  for (let i = 1; i < 9; i++) { const k = i / 9, x = W * k, y = H * .1 + 2 * k * (1 - k) * H * .12 + 8; sticker(c, ell(x, y + r * .16, r * .16, r * .2, Math.sin(t * 2 + i) * .15), ['#FFD84D', '#FF9FB0', '#8FE3FF', '#9ADB78'][i % 4], 2.5); }
}
/* the crows' cheeky dance on the edge of the window: hop together → "nya nya" (tongue out, wings waving by the head) → hop →
   each one holds its loot out to the player and pulls it back → they roll with laughter. Loops until the page is left. */
export const TAUNT = [['hop', 2.2], ['nya', 2.6], ['hop', 1.5], ['show', 3], ['laugh', 2.4]];
export function tauntAt(t) { let q = t % TAUNT.reduce((a, m) => a + m[1], 0), i = 0; while (q >= TAUNT[i][1]) q -= TAUNT[i++][1]; return { move: TAUNT[i][0], q, k: q / TAUNT[i][1], round: i }; }
export function drawTaunt(c, x0, x1, top, r, t, loot, calm = 1) {
  const { move, q, k } = tauntAt(t), w = x1 - x0, soft = Math.min(1, k * 6, (1 - k) * 6);   // eases in and out of each move
  [[.18, 1, 'crow', 0], [.82, -1, 'crow', 2], [.5, 1, 'king', 1]].forEach(([fx, d0, pal, i]) => {
    const R = r * (pal === 'king' ? 1.14 : 1), have = loot[i] || LOOT[i], land = ease2(Math.min(1, Math.max(0, (t0(t) - i * .14) / .5)));
    let x = x0 + w * fx, y = top - R * .84, dir = d0, tilt = 0, sq = 0, wa = -2.72, wb = -2.3, mood = 'smug', hold = true;
    const beat = Math.PI * 2 * 1.9 * q;
    if (move === 'hop') { const h = Math.abs(Math.sin(beat / 2 + (i === 1 ? Math.PI / 2 : 0))); y -= h * R * .34 * calm * soft; sq = (1 - h) * .07 * soft; tilt = Math.sin(beat / 2) * .13 * calm * soft; wa += (.25 - h * 1.05) * -1 * soft * calm; wb += (.25 - h * 1.05) * -1 * soft * calm; if (Math.floor(q / 1.05) % 2) dir = -dir; }
    else if (move === 'nya') { mood = 'nya'; hold = false; const s = Math.sin(beat * .5); x += s * R * .12 * calm; tilt = s * .16 * calm - .1; const f = Math.sin(t * 22 + i) * .3 * calm; wa = -2.72 + 1.0 * soft + f * soft; wb = -2.3 + 1.05 * soft - f * soft; sq = Math.abs(s) * .04; }
    else if (move === 'show') { const a = (k * 3.4 - i * .8), on = a > 0 && a < 1.3, e = on ? Math.sin(Math.min(1, a / .5) * Math.PI / 2) * (a > .8 ? Math.max(0, 1 - (a - .8) / .1) : 1) : 0;   // here you are… no!
      tilt = .34 * e; x += dir * R * .1 * e; y += R * .03 * e; if (on && a > .85) { mood = 'smug'; y -= Math.sin((a - .85) / .45 * Math.PI) * R * .3 * calm; tilt = -.16; } wa = -2.72 - .5 * e; wb = -2.3 - .4 * e; }
    else { mood = 'laugh'; hold = false; const s = Math.sin(t * 19 + i); tilt = (-.3 + s * .05 * calm) * soft; y += s * R * .025 * calm; wa = -2.72 - 1.55 * soft + s * .08; wb = -2.3; sq = s * .02; }
    y = y - (1 - land) * R * 3.2; if (land < 1) { wa = -2.72 + Math.sin(t * 24) * .8; wb = wa + .5; }
    // while the beak is busy the loot stands next to them on the edge of the window
    if (!hold) drawLoot(c, have, x0 + w * fx + d0 * R * (i === 1 ? -1.15 : -.98), top - R * .44, R * .42, 0);
    c.save(); c.translate(x, top); c.scale(1 + sq, 1 - sq); drawBird(c, 0, y - top, R, { t, pal, mood, dir, tilt: tilt, wa, wb, crown: pal === 'king', loot: hold ? have : null }); c.restore();
  });
}
const ease2 = k => 1 - Math.pow(1 - k, 3) * Math.cos(k * 5), t0 = t => t;
