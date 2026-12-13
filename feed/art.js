/* Feed the Animals — sticker art (Edgar 9 Dec 2026).
   Kawaii sticker style like the rest of Bamboo Apps: bold dark outlines, flat colours, shiny eyes, pink cheeks.
   drawFace(c, id, x, y, r, o)  — an animal face (only the face, so it doesn't fill the screen). o.open 0..1 = mouth open, o.blink
   drawFood(c, id, x, y, s, rot) — the food that sits on the child's hand
   drawCrawlKid(c, x, gy, s, col, hl, hr) — a child on hands and knees, seen from the front (menu, setup, how to play) */
import { INK, ell, sticker } from '../shared/kit.js';

export const ANIMALS = [
  { id: 'cow', food: 'hay', en: 'Cow', he: 'פרה', fen: 'Hay', fhe: 'חציר', col: '#FFFFFF' },
  { id: 'lion', food: 'meat', en: 'Lion', he: 'אריה', fen: 'Meat', fhe: 'בשר', col: '#FFC94D' },
  { id: 'bear', food: 'fish', en: 'Bear', he: 'דוב', fen: 'Fish', fhe: 'דג', col: '#B07A4F' },
  { id: 'cat', food: 'milk', en: 'Cat', he: 'חתול', fen: 'Milk', fhe: 'חלב', col: '#FFB46B' },
  { id: 'rabbit', food: 'carrot', en: 'Bunny', he: 'ארנב', fen: 'Carrot', fhe: 'גזר', col: '#F3EEF4' },
  { id: 'monkey', food: 'banana', en: 'Monkey', he: 'קוף', fen: 'Banana', fhe: 'בננה', col: '#9A6B47' }
];
const PINK = 'rgba(255,120,150,.55)';

let HAPPY = false;   // set by drawFace(o.happy): closed, smiling ^ ^ eyes while eating
function eyes(c, x, y, r, dx, blink) {
  for (const s of [-1, 1]) {
    const ex = x + s * dx;
    if (HAPPY) { c.strokeStyle = INK; c.lineWidth = r * .08; c.lineCap = 'round'; c.beginPath(); c.arc(ex, y + r * .04, r * .1, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    if (blink) { c.strokeStyle = INK; c.lineWidth = r * .07; c.lineCap = 'round'; c.beginPath(); c.arc(ex, y, r * .1, Math.PI * .15, Math.PI * .85); c.stroke(); continue; }
    c.fillStyle = INK; c.fill(ell(ex, y, r * .11, r * .14));
    c.fillStyle = '#fff'; c.fill(ell(ex - r * .035, y - r * .05, r * .045, r * .05)); c.fill(ell(ex + r * .04, y + r * .05, r * .02, r * .02));
  }
}
function cheeks(c, x, y, r, dx) { c.fillStyle = PINK; for (const s of [-1, 1]) c.fill(ell(x + s * dx, y, r * .13, r * .08)); }
function mouth(c, x, y, r, open, w = .14) {
  c.lineWidth = r * .065; c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
  if (open > .05) { const p = ell(x, y + r * .05 * open, r * w * 1.1, r * .16 * open + r * .03); sticker(c, p, '#A8324A', r * .06); c.fillStyle = '#FF8FA3'; c.fill(ell(x, y + r * .12 * open, r * w * .6, r * .06 * open)); return; }
  c.beginPath(); c.moveTo(x - r * w, y - r * .02); c.quadraticCurveTo(x - r * w / 2, y + r * .1, x, y); c.quadraticCurveTo(x + r * w / 2, y + r * .1, x + r * w, y - r * .02); c.stroke();
}
const lw = r => Math.max(2, r * .07);

export function drawFace(c, id, x, y, r, o = {}) {
  const open = o.open || 0, bl = !!o.blink, L = lw(r);
  HAPPY = !!o.happy;
  c.save();
  if (id === 'cow') {
    for (const s of [-1, 1]) {   // horns, ears
      const h = new Path2D(); h.moveTo(x + s * r * .38, y - r * .62); h.quadraticCurveTo(x + s * r * .5, y - r * 1.05, x + s * r * .66, y - r * .98); h.quadraticCurveTo(x + s * r * .6, y - r * .75, x + s * r * .56, y - r * .55); h.closePath(); sticker(c, h, '#FFF1C9', L);
      const e = new Path2D(); e.ellipse(x + s * r * .92, y - r * .28, r * .3, r * .15, s * .35, 0, 7); sticker(c, e, '#fff', L); c.fillStyle = '#FFB3C1'; c.fill(ell(x + s * r * .94, y - r * .27, r * .17, r * .07, s * .35));
    }
    const hd = new Path2D(); hd.ellipse(x, y - r * .05, r * .78, r * .82, 0, 0, 7); sticker(c, hd, '#fff', L);
    c.save(); c.clip(hd); c.fillStyle = INK; c.beginPath(); c.moveTo(x + r * .1, y - r * .9); c.bezierCurveTo(x + r * .5, y - r * .7, x + r * .25, y - r * .35, x + r * .62, y - r * .25); c.lineTo(x + r, y - r); c.closePath(); c.fill(); c.restore();
    c.lineWidth = L; c.strokeStyle = INK; c.stroke(hd);
    eyes(c, x, y - r * .22, r, r * .3, bl); cheeks(c, x, y + r * .05, r, r * .5);
    const mz = new Path2D(); mz.ellipse(x, y + r * .42, r * .58, r * .36, 0, 0, 7); sticker(c, mz, '#FFB3C1', L);
    c.fillStyle = '#C96A80'; for (const s of [-1, 1]) c.fill(ell(x + s * r * .2, y + r * .33, r * .07, r * .09));
    mouth(c, x, y + r * .56, r, open, .16);
  } else if (id === 'lion') {
    const mn = new Path2D(), n = 12;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, a2 = (i + .5) / n * Math.PI * 2; const px = x + Math.cos(a) * r * .95, py = y + Math.sin(a) * r * .95;
      if (!i) mn.moveTo(px, py); else mn.quadraticCurveTo(x + Math.cos(a2 - Math.PI / n) * r * 1.22, y + Math.sin(a2 - Math.PI / n) * r * 1.22, px, py); }
    mn.closePath(); sticker(c, mn, '#E8833A', L);
    for (const s of [-1, 1]) { const e = ell(x + s * r * .5, y - r * .55, r * .17, r * .17); sticker(c, e, '#FFC94D', L); c.fillStyle = '#E8A23A'; c.fill(ell(x + s * r * .5, y - r * .55, r * .08, r * .08)); }
    sticker(c, ell(x, y, r * .7, r * .68), '#FFC94D', L);
    eyes(c, x, y - r * .15, r, r * .27, bl); cheeks(c, x, y + r * .12, r, r * .45);
    sticker(c, ell(x, y + r * .3, r * .34, r * .22), '#FFF1C9', L * .8);
    const ns = new Path2D(); ns.moveTo(x - r * .12, y + r * .12); ns.quadraticCurveTo(x, y + r * .06, x + r * .12, y + r * .12); ns.quadraticCurveTo(x, y + r * .3, x - r * .12, y + r * .12); sticker(c, ns, '#7A4A2A', L * .7);
    mouth(c, x, y + r * .36, r, open, .12);
  } else if (id === 'bear') {
    for (const s of [-1, 1]) { sticker(c, ell(x + s * r * .58, y - r * .6, r * .25, r * .25), '#B07A4F', L); c.fillStyle = '#E8B98A'; c.fill(ell(x + s * r * .58, y - r * .6, r * .13, r * .13)); }
    sticker(c, ell(x, y, r * .82, r * .78), '#B07A4F', L);
    eyes(c, x, y - r * .16, r, r * .3, bl); cheeks(c, x, y + r * .12, r, r * .52);
    sticker(c, ell(x, y + r * .3, r * .36, r * .27), '#E8B98A', L * .8);
    sticker(c, ell(x, y + r * .17, r * .13, r * .09), INK, L * .5); c.fillStyle = '#fff'; c.fill(ell(x - r * .04, y + r * .14, r * .04, r * .025));
    mouth(c, x, y + r * .38, r, open, .12);
  } else if (id === 'cat') {
    for (const s of [-1, 1]) { const e = new Path2D(); e.moveTo(x + s * r * .2, y - r * .6); e.quadraticCurveTo(x + s * r * .62, y - r * 1.15, x + s * r * .75, y - r * .95); e.quadraticCurveTo(x + s * r * .8, y - r * .55, x + s * r * .72, y - r * .3); e.closePath(); sticker(c, e, '#FFB46B', L);
      const ei = new Path2D(); ei.moveTo(x + s * r * .38, y - r * .62); ei.quadraticCurveTo(x + s * r * .6, y - r * .95, x + s * r * .66, y - r * .85); ei.lineTo(x + s * r * .64, y - r * .5); ei.closePath(); c.fillStyle = '#FFB3C1'; c.fill(ei); }
    sticker(c, ell(x, y, r * .84, r * .74), '#FFB46B', L);
    c.strokeStyle = '#E0823A'; c.lineWidth = L * .9; c.lineCap = 'round'; for (const dx of [-.16, 0, .16]) { c.beginPath(); c.moveTo(x + r * dx, y - r * .72); c.lineTo(x + r * dx, y - r * .5); c.stroke(); }
    eyes(c, x, y - r * .12, r, r * .3, bl); cheeks(c, x, y + r * .15, r, r * .52);
    c.strokeStyle = INK; c.lineWidth = L * .55; for (const s of [-1, 1]) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * .38, y + r * (.2 + k * .04)); c.lineTo(x + s * r * .78, y + r * (.16 + k * .12)); c.stroke(); }
    const ns = new Path2D(); ns.moveTo(x - r * .08, y + r * .12); ns.lineTo(x + r * .08, y + r * .12); ns.lineTo(x, y + r * .2); ns.closePath(); sticker(c, ns, '#FF8FA3', L * .5);
    mouth(c, x, y + r * .28, r, open, .12);
  } else if (id === 'rabbit') {
    for (const s of [-1, 1]) { const e = new Path2D(); e.ellipse(x + s * r * .3, y - r * 1.0, r * .2, r * .5, s * .15, 0, 7); sticker(c, e, '#F3EEF4', L); c.fillStyle = '#FFB3C1'; c.fill(ell(x + s * r * .3, y - r * .98, r * .09, r * .36, s * .15)); }
    sticker(c, ell(x, y, r * .78, r * .72), '#F3EEF4', L);
    eyes(c, x, y - r * .1, r, r * .3, bl); cheeks(c, x, y + r * .15, r, r * .5);
    sticker(c, ell(x, y + r * .15, r * .1, r * .07), '#FF8FA3', L * .5);
    if (open < .05) { const t = new Path2D(); t.roundRect(x - r * .1, y + r * .3, r * .2, r * .17, r * .04); sticker(c, t, '#fff', L * .55); c.beginPath(); c.moveTo(x, y + r * .3); c.lineTo(x, y + r * .47); c.lineWidth = L * .45; c.stroke(); }
    mouth(c, x, y + r * .29, r, open, .12);
  } else if (id === 'monkey') {
    for (const s of [-1, 1]) { sticker(c, ell(x + s * r * .82, y, r * .24, r * .26), '#9A6B47', L); c.fillStyle = '#F0C9A0'; c.fill(ell(x + s * r * .82, y, r * .13, r * .15)); }
    sticker(c, ell(x, y, r * .78, r * .8), '#9A6B47', L);
    const fc = new Path2D(); fc.moveTo(x, y - r * .25); fc.bezierCurveTo(x - r * .2, y - r * .62, x - r * .72, y - r * .45, x - r * .58, y - r * .02);
    fc.bezierCurveTo(x - r * .72, y + r * .25, x - r * .45, y + r * .66, x, y + r * .64); fc.bezierCurveTo(x + r * .45, y + r * .66, x + r * .72, y + r * .25, x + r * .58, y - r * .02);
    fc.bezierCurveTo(x + r * .72, y - r * .45, x + r * .2, y - r * .62, x, y - r * .25); sticker(c, fc, '#F0C9A0', L * .8);
    eyes(c, x, y - r * .15, r, r * .25, bl); cheeks(c, x, y + r * .15, r, r * .42);
    c.fillStyle = INK; for (const s of [-1, 1]) c.fill(ell(x + s * r * .06, y + r * .13, r * .03, r * .04));
    mouth(c, x, y + r * .33, r, open, .18);
  }
  c.restore(); HAPPY = false;
}

export function drawFood(c, id, x, y, s, rot = 0) {
  const L = Math.max(2, s * .08);
  c.save(); c.translate(x, y); c.rotate(rot);
  if (id === 'hay') {   // a soft pile of hay with loose straws (Edgar 9 Dec: a pile, not a bale)
    const straw = (x0, y0, x1, y1, col = '#F2C94C') => { c.lineCap = 'round';
      c.strokeStyle = INK; c.lineWidth = L * 1.7; c.beginPath(); c.moveTo(s * x0, s * y0); c.lineTo(s * x1, s * y1); c.stroke();
      c.strokeStyle = col; c.lineWidth = L * .75; c.beginPath(); c.moveTo(s * x0, s * y0); c.lineTo(s * x1, s * y1); c.stroke(); };
    // straws poking out behind the pile
    straw(-.3, -.2, -.5, -.55); straw(.05, -.3, .02, -.68); straw(.25, -.25, .48, -.58, '#E8B84A'); straw(-.05, -.3, -.22, -.62, '#E8B84A'); straw(.4, -.05, .66, -.22);
    // the mound: a wide dome with a tufty top edge
    const m = new Path2D(); m.moveTo(-s * .66, s * .38);
    const tufts = [[-.62, .05], [-.48, -.2], [-.3, -.33], [-.1, -.4], [.12, -.38], [.32, -.3], [.5, -.15], [.64, .08]];
    let px = -.66, py = .38;
    for (const [tx, ty] of tufts) { m.quadraticCurveTo(s * ((px + tx) / 2 - .02), s * ((py + ty) / 2 - .12), s * tx, s * ty); px = tx; py = ty; }
    m.quadraticCurveTo(s * .72, s * .25, s * .66, s * .38); m.quadraticCurveTo(0, s * .48, -s * .66, s * .38); m.closePath();
    sticker(c, m, '#F2C94C', L);
    c.save(); c.clip(m);
    c.fillStyle = '#E0AE3A'; c.fill(ell(0, s * .42, s * .7, s * .16));   // shade at the bottom
    c.strokeStyle = '#C99A2E'; c.lineWidth = L * .55; c.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[-.45, .0, -.25, -.18], [-.2, .05, .02, -.22], [.08, .1, .3, -.12], [.32, .12, .5, -.05], [-.5, .25, -.3, .08], [-.12, .28, .1, .1], [.2, .3, .42, .15], [-.32, -.15, -.12, -.3], [.1, -.2, .26, -.3]]) {
      c.beginPath(); c.moveTo(s * x0, s * y0); c.quadraticCurveTo(s * ((x0 + x1) / 2), s * ((y0 + y1) / 2 - .05), s * x1, s * y1); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(ell(-s * .22, -s * .18, s * .14, s * .06, -.4));
    c.restore();
    // a few loose straws in front
    straw(-.55, .4, -.3, .32, '#E8B84A'); straw(.3, .42, .56, .36);
  } else if (id === 'meat') {
    const bone = new Path2D(); bone.moveTo(s * .05, s * .05); bone.lineTo(s * .38, s * .38);
    c.lineCap = 'round'; c.lineWidth = s * .2 + L * 2; c.strokeStyle = INK; c.stroke(bone); c.lineWidth = s * .2; c.strokeStyle = '#FFF8EC'; c.stroke(bone);
    for (const [dx, dy] of [[.48, .33], [.33, .48]]) sticker(c, ell(s * dx, s * dy, s * .13, s * .13), '#FFF8EC', L);
    const m = new Path2D(); m.moveTo(-s * .5, -s * .1); m.bezierCurveTo(-s * .55, -s * .55, -s * .05, -s * .62, s * .15, -s * .35); m.bezierCurveTo(s * .3, -s * .15, s * .25, s * .05, s * .12, s * .14);
    m.bezierCurveTo(-s * .05, s * .3, -s * .45, s * .3, -s * .5, -s * .1); sticker(c, m, '#C0683E', L);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(ell(-s * .22, -s * .3, s * .14, s * .07, -.5));
  } else if (id === 'fish') {
    const t = new Path2D(); t.moveTo(s * .3, 0); t.lineTo(s * .62, -s * .3); t.quadraticCurveTo(s * .52, 0, s * .62, s * .3); t.closePath(); sticker(c, t, '#4F8EF0', L);
    const b = new Path2D(); b.moveTo(-s * .58, 0); b.bezierCurveTo(-s * .4, -s * .38, s * .2, -s * .38, s * .36, 0); b.bezierCurveTo(s * .2, s * .38, -s * .4, s * .38, -s * .58, 0); sticker(c, b, '#5FC8E8', L);
    c.strokeStyle = '#2E98B8'; c.lineWidth = L * .7; c.lineCap = 'round'; c.beginPath(); c.arc(-s * .1, 0, s * .2, -1, 1); c.stroke();
    c.fillStyle = INK; c.fill(ell(-s * .36, -s * .06, s * .06, s * .07)); c.fillStyle = '#fff'; c.fill(ell(-s * .38, -s * .08, s * .025, s * .025));
  } else if (id === 'milk') {
    const b = new Path2D(); b.moveTo(-s * .24, -s * .32); b.lineTo(-s * .3, -s * .18); b.lineTo(-s * .3, s * .5); b.quadraticCurveTo(0, s * .6, s * .3, s * .5); b.lineTo(s * .3, -s * .18); b.lineTo(s * .24, -s * .32); b.closePath(); sticker(c, b, '#fff', L);
    const cap = new Path2D(); cap.roundRect(-s * .2, -s * .52, s * .4, s * .22, s * .06); sticker(c, cap, '#4F8EF0', L);
    const lb = new Path2D(); lb.roundRect(-s * .3, 0, s * .6, s * .28, s * .04); sticker(c, lb, '#8FC8FF', L * .7);
    c.fillStyle = '#fff'; c.fill(ell(0, s * .14, s * .1, s * .07));
  } else if (id === 'carrot') {
    for (const a of [-.45, 0, .45]) { const l = new Path2D(); l.ellipse(Math.sin(a) * s * .18, -s * .48, s * .09, s * .24, a, 0, 7); sticker(c, l, '#7DCB6B', L * .8); }
    const b = new Path2D(); b.moveTo(-s * .26, -s * .3); b.quadraticCurveTo(0, -s * .4, s * .26, -s * .3); b.quadraticCurveTo(s * .2, s * .2, 0, s * .62); b.quadraticCurveTo(-s * .2, s * .2, -s * .26, -s * .3); sticker(c, b, '#FF9A3C', L);
    c.strokeStyle = '#D0701E'; c.lineWidth = L * .6; c.lineCap = 'round'; for (const [k, w] of [[-.12, .1], [.08, -.09], [.28, .07]]) { c.beginPath(); c.moveTo(s * w, s * k); c.lineTo(s * w + s * .08 * Math.sign(w), s * k + s * .02); c.stroke(); }
  } else if (id === 'banana') {
    const b = new Path2D(); b.moveTo(-s * .5, -s * .35); b.bezierCurveTo(-s * .45, s * .35, s * .25, s * .55, s * .55, s * .15);
    b.bezierCurveTo(s * .25, s * .05, -s * .12, s * .0, -s * .3, -s * .42); b.closePath(); sticker(c, b, '#FFD84D', L);
    c.fillStyle = '#7A5A2A'; c.fill(ell(-s * .41, -s * .4, s * .07, s * .06)); c.fill(ell(s * .54, s * .15, s * .05, s * .05));
    c.strokeStyle = '#E0B52E'; c.lineWidth = L * .6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .36, -s * .1); c.bezierCurveTo(-s * .25, s * .25, s * .1, s * .35, s * .35, s * .25); c.stroke();
  }
  c.restore();
}

/* a child on hands and knees, seen from the front (the camera's view). hl / hr = hand positions (screen), gy = floor */
export function drawCrawlKid(c, x, gy, s, col, hl, hr) {
  const L = Math.max(2, s * .07), sy = gy - s * 1.15, sh = s * .62, hy = sy - s * .55;
  // knees behind (just peeking out at the floor)
  for (const k of [-1, 1]) sticker(c, ell(x + k * s * .3, gy - s * .1, s * .2, s * .12), '#6A8FD8', L);
  // body (seen from the front, going away)
  const b = new Path2D(); b.moveTo(x - sh, sy); b.quadraticCurveTo(x, sy - s * .18, x + sh, sy); b.quadraticCurveTo(x + sh * .7, sy + s * .55, x, sy + s * .62); b.quadraticCurveTo(x - sh * .7, sy + s * .55, x - sh, sy); sticker(c, b, col, L);
  // arms
  const out = {};
  for (const [sx, h0, k] of [[-1, hl, 'L'], [1, hr, 'R']]) {
    const ax = x + sx * sh * .85, ay = sy + s * .05;
    // a real arm can't stretch: keep the hand within arm's length of the shoulder
    let h = h0; const d = Math.hypot(h0.x - ax, h0.y - ay), mx = s * 1.05;
    if (d > mx) h = { x: ax + (h0.x - ax) * mx / d, y: ay + (h0.y - ay) * mx / d };
    out[k] = h;
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = s * .26 + L * 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(h.x, h.y); c.stroke();
    c.strokeStyle = col; c.lineWidth = s * .26; c.beginPath(); c.moveTo(ax, ay); c.lineTo(h.x, h.y); c.stroke();
    sticker(c, ell(h.x, h.y, s * .16, s * .14), '#FFD9B8', L);
  }
  // head
  sticker(c, ell(x, hy, s * .52, s * .5), '#FFD9B8', L);
  const hair = new Path2D(); hair.moveTo(x - s * .52, hy - s * .02); hair.bezierCurveTo(x - s * .55, hy - s * .6, x + s * .55, hy - s * .6, x + s * .52, hy - s * .02);
  hair.quadraticCurveTo(x + s * .3, hy - s * .3, x, hy - s * .28); hair.quadraticCurveTo(x - s * .3, hy - s * .3, x - s * .52, hy - s * .02); sticker(c, hair, '#7A4A2A', L);
  eyes(c, x, hy + s * .05, s, s * .18, false); cheeks(c, x, hy + s * .2, s, s * .3);
  c.strokeStyle = INK; c.lineWidth = L; c.lineCap = 'round'; c.beginPath(); c.arc(x, hy + s * .22, s * .1, .3, Math.PI - .3); c.stroke();
  return out;
}
/* where the kid's shoulders and resting hands are (same numbers as drawCrawlKid) */
export function kidGeo(x, gy, s) {
  const sy = gy - s * 1.15, sh = s * .62;
  return { s, sh: { L: { x: x - sh * .85, y: sy + s * .05 }, R: { x: x + sh * .85, y: sy + s * .05 } },
    rest: { L: { x: x - s * .75, y: gy - s * .12 }, R: { x: x + s * .75, y: gy - s * .12 } }, head: { x, y: sy - s * .55 } };
}
