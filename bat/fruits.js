/* Fruit Bat — the 10 fruits, drawn more realistically (7 Dec, Edgar: "some are hard to recognise").
   Real shapes, soft shading, skin texture and the one clue that makes each fruit obvious
   (fig leaf, cut papaya with seeds, peeled lychee, pink inside of a guava, long loquat leaf, bunch of dates).
   Still a thin dark edge so they read on any camera background, and still a little face that reacts to the bats. */
import { INK, ell } from '../shared/kit.js';

export const FRUITS = ['fig', 'banana', 'mango', 'loquat', 'dates', 'guava', 'papaya', 'lychee', 'mulberry', 'peach'];
export const FRUIT_NAMES = { en: ['Fig', 'Banana', 'Mango', 'Loquat', 'Dates', 'Guava', 'Papaya', 'Lychee', 'Mulberry', 'Peach'],
  he: ['תאנה', 'בננה', 'מנגו', 'שסק', 'תמרים', 'גויאבה', 'פפאיה', 'ליצ׳י', 'תות עץ', 'אפרסק'] };

const TAU = Math.PI * 2;
const rad = (c, x, y, r, stops, fx = x, fy = y) => { const g = c.createRadialGradient(fx, fy, 0, x, y, r); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const lin = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const circ = (x, y, r) => ell(x, y, r, r);
/* fill + thin dark edge */
function body(c, p, fill, lw) { c.fillStyle = fill; c.fill(p); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(p); }
/* several shapes that should look like one: outline of the whole group, no inner lines */
function group(c, paths, fills, lw) { c.lineWidth = lw * 2; c.strokeStyle = INK; c.lineJoin = 'round'; for (const p of paths) c.stroke(p); paths.forEach((p, i) => { c.fillStyle = fills[i] || fills[0]; c.fill(p); }); }
/* a soft glossy highlight */
function gloss(c, x, y, rx, ry, a = -.5, al = .7) { c.save(); c.translate(x, y); c.rotate(a); c.scale(1, ry / rx); c.fillStyle = rad(c, 0, 0, rx, [[0, `rgba(255,255,255,${al})`], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }
function clipDo(c, p, fn) { c.save(); c.clip(p); fn(); c.restore(); }
/* a real-looking leaf: pointed, shaded, with a midrib and side veins. serr = saw-tooth edge (loquat). */
function leaf(c, x, y, len, a, lw, { w = .34, c1 = '#6DB356', c2 = '#2F7A35', serr = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(a);
  const p = new Path2D(), n = serr ? 16 : 1, W = len * w;
  p.moveTo(0, 0);
  if (!serr) { p.bezierCurveTo(len * .25, -W, len * .7, -W * .8, len, 0); p.bezierCurveTo(len * .7, W * .8, len * .25, W, 0, 0); }
  else {
    const edge = (s, side) => { const u = s; const h = W * Math.sin(Math.PI * Math.pow(u, .8)) * (1 - .15 * u); return [len * u, side * h]; };
    for (const side of [-1, 1]) {
      const pts = []; for (let i = 1; i <= n; i++) pts.push(i / n);
      if (side === 1) pts.reverse();
      for (const u of pts) { const [ex, ey] = edge(u, side); const [tx, ty] = edge(Math.max(0, u - .5 / n), side); p.lineTo(tx, ty * 1.08); p.lineTo(ex, ey); }
      if (side === -1) p.lineTo(len, 0);
    }
    p.lineTo(0, 0);
  }
  p.closePath();
  body(c, p, lin(c, 0, -W, 0, W, [[0, c1], [1, c2]]), lw);
  c.strokeStyle = 'rgba(220,245,190,.75)'; c.lineCap = 'round';
  c.lineWidth = Math.max(1, lw * .55); c.beginPath(); c.moveTo(len * .04, 0); c.quadraticCurveTo(len * .5, -W * .08, len * .93, 0); c.stroke();
  c.lineWidth = Math.max(.8, lw * .32);
  for (let k = 1; k <= 4; k++) { const u = k / 5.2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(len * u, -W * .04 * u); c.quadraticCurveTo(len * (u + .07), s * W * .3, len * (u + .16), s * W * .62 * Math.sin(Math.PI * (u + .1))); c.stroke(); } }
  c.restore();
}
/* fig leaf: three round lobes */
function figLeaf(c, x, y, s, a, lw) {
  c.save(); c.translate(x, y); c.rotate(a);
  const lobes = [ell(0, -s * .55, s * .3, s * .5), ell(-s * .38, -s * .38, s * .26, s * .4, -.9), ell(s * .38, -s * .38, s * .26, s * .4, .9), ell(0, -s * .25, s * .36, s * .3)];
  const g = lin(c, 0, -s * 1.05, 0, 0, [[0, '#7CC25E'], [1, '#347F36']]);
  group(c, lobes, [g], lw * .8);
  c.strokeStyle = 'rgba(220,245,190,.75)'; c.lineWidth = Math.max(1, lw * .45); c.lineCap = 'round';
  for (const [ex, ey] of [[0, -s * .95], [-s * .62, -s * .62], [s * .62, -s * .62]]) { c.beginPath(); c.moveTo(0, -s * .1); c.lineTo(ex * .85, ey * .85); c.stroke(); }
  c.restore();
}
const stalk = (c, x0, y0, x1, y1, w, col = '#6B5030') => { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = w + 3; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + w * .8, (y0 + y1) / 2, x1, y1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const dots = (c, r, list, col, s = .025) => { c.fillStyle = col; for (const [x, y] of list) c.fill(circ(r * x, r * y, r * s)); };
/* a fixed scatter of points inside a unit circle (no randomness, so the fruit never flickers) */
const SCAT = Array.from({ length: 60 }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + .5) / 60); return [Math.cos(a) * d, Math.sin(a) * d]; });

/* (x,y) = middle, r = radius. mood: 'happy' | 'oh' (worried, a bat is coming) | 'yay' */
export function drawFruit(c, x, y, r, kind, t, { mood = 'happy', wob = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(wob);
  const lw = Math.max(1.8, r * .075);
  let fx = 0, fy = 0, fs = 1;   // where the face goes and how big
  switch (kind) {
    case 'fig': {
      figLeaf(c, r * .25, -r * .82, r * .78, .55, lw);
      stalk(c, 0, -r * .8, r * .05, -r * 1.1, lw * 1.6, '#7C8F45');
      const p = new Path2D(); p.moveTo(0, -r * .9); p.bezierCurveTo(r * .3, -r * .9, r * .32, -r * .45, r * .7, -r * .1); p.bezierCurveTo(r * 1.08, r * .3, r * .8, r * .97, 0, r * .95);
      p.bezierCurveTo(-r * .8, r * .97, -r * 1.08, r * .3, -r * .7, -r * .1); p.bezierCurveTo(-r * .32, -r * .45, -r * .3, -r * .9, 0, -r * .9); p.closePath();
      body(c, p, rad(c, -r * .15, r * .25, r * 1.15, [[0, '#A06AB4'], [.55, '#6C3A82'], [1, '#3A1A4A']], -r * .35, r * .05), lw);
      clipDo(c, p, () => {
        c.fillStyle = lin(c, 0, -r * .95, 0, -r * .2, [[0, 'rgba(140,165,80,.95)'], [1, 'rgba(140,165,80,0)']]); c.fillRect(-r, -r, r * 2, r * .9);
        c.strokeStyle = 'rgba(30,8,40,.28)'; c.lineWidth = lw * .5;
        for (const k of [-.75, -.4, 0, .4, .75]) { c.beginPath(); c.moveTo(k * r * .15, -r * .85); c.quadraticCurveTo(k * r * 1.25, r * .2, k * r * .55, r * .98); c.stroke(); }
        dots(c, r, SCAT.slice(0, 30).map(([a, b]) => [a * .8, b * .75 + .2]), 'rgba(235,215,245,.35)', .022);
        c.fillStyle = 'rgba(40,10,50,.6)'; c.fill(circ(0, r * .93, r * .05));
      });
      gloss(c, -r * .4, r * .05, r * .28, r * .14, 1.2, .55);
      fy = r * .35; break; }
    case 'banana': {
      const one = (dx, dy, sc, dark) => {
        c.save(); c.translate(dx, dy); c.scale(sc, sc);
        const p = new Path2D(); p.moveTo(-r * 1.0, -r * .32); p.quadraticCurveTo(-r * .15, r * 1.02, r * 1.08, -r * .42); p.quadraticCurveTo(r * 1.14, -r * .5, r * 1.05, -r * .55);
        p.quadraticCurveTo(-r * .1, r * .22, -r * .86, -r * .52); p.closePath();
        body(c, p, lin(c, 0, -r * .3, 0, r * .45, dark ? [[0, '#F2C93A'], [1, '#C99A1E']] : [[0, '#FFE979'], [.6, '#FFD43B'], [1, '#E0A92A']]), lw);
        clipDo(c, p, () => {
          c.strokeStyle = 'rgba(255,250,200,.75)'; c.lineWidth = lw * .9; c.beginPath(); c.moveTo(-r * .85, -r * .38); c.quadraticCurveTo(-r * .12, r * .62, r * 1.0, -r * .46); c.stroke();
          c.fillStyle = lin(c, -r * 1.0, 0, -r * .55, 0, [[0, 'rgba(120,150,50,.9)'], [1, 'rgba(120,150,50,0)']]); c.fillRect(-r * 1.1, -r, r * .6, r * 2);
          dots(c, r, [[.35, .2], [.5, .12], [-.1, .32], [.62, -.02], [.2, .3]], 'rgba(120,70,20,.55)', .03);
        });
        const st = new Path2D(); st.moveTo(-r * .98, -r * .3); st.lineTo(-r * 1.2, -r * .58); st.lineTo(-r * 1.1, -r * .68); st.lineTo(-r * .86, -r * .52); st.closePath();
        body(c, st, '#8C9A4A', lw * .8); c.fillStyle = '#3A2A1A'; c.fill(ell(-r * 1.16, -r * .64, r * .07, r * .06, .6));
        c.fillStyle = '#3A2A1A'; c.fill(ell(r * 1.09, -r * .5, r * .05, r * .045));
        c.restore();
      };
      one(r * .08, -r * .28, .92, true); one(0, 0, 1, false);
      gloss(c, -r * .3, r * .22, r * .3, r * .05, .2, .7);
      fy = r * .12; fs = .8; break; }
    case 'mango': {
      leaf(c, -r * .05, -r * .85, r * 1.15, -.35, lw, { w: .2, c1: '#4E9A45', c2: '#22612A' });
      const p = new Path2D(); p.moveTo(-r * .1, -r * .88); p.bezierCurveTo(r * .65, -r * 1.02, r * 1.12, -r * .25, r * .9, r * .38); p.bezierCurveTo(r * .68, r * .98, -r * .45, r * 1.0, -r * .82, r * .48);
      p.bezierCurveTo(-r * 1.08, r * .05, -r * .82, -r * .78, -r * .1, -r * .88); p.closePath();
      body(c, p, lin(c, r * .85, -r * .85, -r * .75, r * .85, [[0, '#D9343A'], [.3, '#F7712F'], [.55, '#FFC23A'], [.8, '#C8C94A'], [1, '#7FAE3E']]), lw);
      clipDo(c, p, () => { dots(c, r, SCAT.map(([a, b]) => [a * .9, b * .9]), 'rgba(255,240,190,.45)', .018); c.fillStyle = 'rgba(0,0,0,.12)'; c.fill(ell(-r * .1, r * 1.05, r * 1.1, r * .45)); });
      stalk(c, -r * .1, -r * .86, -r * .02, -r * 1.05, lw * 1.4, '#5E4A2A');
      gloss(c, -r * .45, -r * .35, r * .3, r * .15, -.7, .7);
      fy = r * .15; break; }
    case 'loquat': {   // שסק: a cluster of three on a twig, with the long saw-edged leaf
      leaf(c, r * .05, -r * .9, r * 1.35, -.18, lw, { w: .22, c1: '#5E9E4C', c2: '#24632C', serr: 1 });
      stalk(c, r * .05, -r * .95, -r * .45, -r * .4, lw * 1.2); stalk(c, r * .05, -r * .95, r * .55, -r * .35, lw * 1.2); stalk(c, r * .05, -r * .95, 0, -r * .2, lw * 1.2);
      const one = (cx, cy, rx, ry) => {
        const p = ell(cx, cy, rx, ry); body(c, p, rad(c, cx, cy, ry * 1.1, [[0, '#FFCF5E'], [.65, '#FBA82A'], [1, '#D97A12']], cx - rx * .35, cy - ry * .35), lw);
        clipDo(c, p, () => dots(c, rx, SCAT.slice(0, 25).map(([a, b]) => [cx / rx + a * .9, cy / rx + b * 1.1]), 'rgba(140,80,10,.25)', .03));
        c.fillStyle = '#4A2E14'; c.fill(ell(cx, cy + ry * .9, rx * .16, ry * .08)); c.strokeStyle = '#4A2E14'; c.lineWidth = lw * .5;
        for (const d of [-1, 0, 1]) { c.beginPath(); c.moveTo(cx, cy + ry * .9); c.lineTo(cx + d * rx * .17, cy + ry * .78); c.stroke(); }
        gloss(c, cx - rx * .4, cy - ry * .35, rx * .35, ry * .2, -.6, .65);
      };
      one(-r * .52, -r * .05, r * .42, r * .5); one(r * .58, r * .02, r * .4, r * .48); one(0, r * .28, r * .55, r * .64);
      fy = r * .3; fs = .75; break; }
    case 'dates': {   // a bunch of shiny dates hanging on orange strands
      stalk(c, 0, -r * 1.12, 0, -r * .7, lw * 1.5, '#E09A3A');
      for (const dx of [-.55, -.2, .2, .55]) stalk(c, 0, -r * .72, r * dx, -r * .35, lw * .8, '#E8A848');
      const one = (cx, cy, rx, ry, a) => {
        const p = ell(cx, cy, rx, ry, a); body(c, p, rad(c, cx, cy, ry * 1.1, [[0, '#B8602E'], [.6, '#7E3218'], [1, '#4A190C']], cx - rx * .4, cy - ry * .4), lw * .9);
        clipDo(c, p, () => { c.strokeStyle = 'rgba(255,200,150,.25)'; c.lineWidth = lw * .45; for (const k of [-.3, .2, .55]) { c.beginPath(); c.moveTo(cx - rx * .8, cy + ry * k); c.quadraticCurveTo(cx, cy + ry * (k - .15), cx + rx * .8, cy + ry * (k + .05)); c.stroke(); } });
        c.fillStyle = '#D9A55A'; c.fill(ell(cx + Math.sin(a) * ry * .92, cy - Math.cos(a) * ry * .92, rx * .38, rx * .2, a));
        gloss(c, cx - rx * .35, cy - ry * .3, rx * .3, ry * .35, a, .6);
      };
      one(-r * .62, r * .05, r * .28, r * .45, .3); one(r * .62, r * .05, r * .28, r * .45, -.3);
      one(-r * .3, r * .2, r * .32, r * .52, .12); one(r * .32, r * .2, r * .32, r * .52, -.12);
      one(0, r * .3, r * .4, r * .64, 0);
      fy = r * .35; fs = .75; break; }
    case 'guava': {   // whole guava + a cut half with the pink inside
      leaf(c, -r * .15, -r * .82, r * .9, -.6, lw, { w: .3 });
      const p = new Path2D(); p.moveTo(-r * .15, -r * .85); p.bezierCurveTo(r * .55, -r * .95, r * .9, -r * .35, r * .82, r * .2); p.bezierCurveTo(r * .75, r * .85, -r * .7, r * .9, -r * .85, r * .25);
      p.bezierCurveTo(-r * .98, -r * .35, -r * .6, -r * .8, -r * .15, -r * .85); p.closePath();
      c.save(); c.translate(-r * .15, -r * .08);
      body(c, p, rad(c, -r * .1, 0, r * 1.05, [[0, '#E2F09A'], [.55, '#B4D663'], [1, '#6E9C33']], -r * .35, -r * .35), lw);
      clipDo(c, p, () => { dots(c, r, SCAT.map(([a, b]) => [a * .85, b * .8]), 'rgba(90,120,30,.35)', .02); });
      stalk(c, -r * .15, -r * .84, -r * .12, -r * .98, lw * 1.2);
      gloss(c, -r * .4, -r * .35, r * .3, r * .16, -.6, .65);
      c.restore();
      // the cut half, in front
      const hx = r * .55, hy = r * .5, hr = r * .45;
      body(c, circ(hx, hy, hr), '#9CC64F', lw);
      c.fillStyle = rad(c, hx, hy, hr * .9, [[0, '#FF9AA0'], [1, '#FF6F80']]); c.fill(circ(hx, hy, hr * .86));
      c.fillStyle = '#F25A6E'; c.fill(circ(hx, hy, hr * .5));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.fillStyle = '#FFF0D2'; c.fill(ell(hx + Math.cos(a) * hr * .32, hy + Math.sin(a) * hr * .32, hr * .06, hr * .045, a)); }
      gloss(c, hx - hr * .35, hy - hr * .4, hr * .3, hr * .14, -.6, .6);
      fx = -r * .2; fy = 0; fs = .9; break; }
    case 'papaya': {   // a papaya cut in half: orange inside, black seeds
      const p = new Path2D(); p.moveTo(0, -r * 1.02); p.bezierCurveTo(r * .42, -r * 1.02, r * .55, -r * .55, r * .72, -r * .05); p.bezierCurveTo(r * .9, r * .5, r * .65, r * 1.0, 0, r * 1.0);
      p.bezierCurveTo(-r * .65, r * 1.0, -r * .9, r * .5, -r * .72, -r * .05); p.bezierCurveTo(-r * .55, -r * .55, -r * .42, -r * 1.02, 0, -r * 1.02); p.closePath();
      body(c, p, lin(c, -r, 0, r, 0, [[0, '#7FB04A'], [.5, '#F2C24A'], [1, '#6FA040']]), lw);
      c.save(); c.translate(0, r * .04); c.scale(.88, .9); c.translate(0, -r * .02);
      c.fillStyle = rad(c, 0, r * .25, r, [[0, '#FF9A4A'], [.7, '#FF7A35'], [1, '#F2602A']]); c.fill(p); c.restore();
      const cav = ell(0, r * .4, r * .3, r * .46); c.fillStyle = '#E0542A'; c.fill(cav);
      clipDo(c, cav, () => {
        for (let i = 0; i < 34; i++) { const a = Math.sin(i * 12.9898) * .5 + Math.sin(i * 4.1) * .45, b = Math.sin(i * 78.233) * .55 + Math.cos(i * 2.7) * .4; const sx = a * r * .26, sy = r * .4 + b * r * .44;
          c.fillStyle = '#1C1614'; c.fill(circ(sx, sy, r * .055)); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(circ(sx - r * .018, sy - r * .02, r * .016)); }
      });
      gloss(c, -r * .35, -r * .45, r * .22, r * .1, -1.2, .5);
      fy = -r * .38; fs = .8; break; }
    case 'lychee': {   // bumpy red shell + one peeled, pearly white
      stalk(c, -r * .15, -r * .78, r * .1, -r * 1.12, lw * 1.1); leaf(c, r * .08, -r * 1.08, r * .75, -.3, lw, { w: .26 });
      const R = r * .82, cx = -r * .15, cy = -r * .05, p = new Path2D(), n = 26;
      for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, rr = R * (i % 2 ? 1.0 : .965); p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.02); }
      p.closePath();
      body(c, p, rad(c, cx, cy, R * 1.05, [[0, '#F45A62'], [.6, '#D42E45'], [1, '#8E1A2C']], cx - R * .35, cy - R * .35), lw);
      clipDo(c, p, () => {   // the little scales
        for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) {
          const sx = cx + (col + (row % 2) * .5) * R * .26, sy = cy + row * R * .22, d = Math.hypot(sx - cx, sy - cy) / R; if (d > 1.05) continue;
          const s = R * .1; const q = new Path2D(); q.moveTo(sx, sy - s); q.lineTo(sx + s, sy + s * .6); q.lineTo(sx - s, sy + s * .6); q.closePath();
          c.fillStyle = 'rgba(255,170,170,.28)'; c.fill(q); c.strokeStyle = 'rgba(100,10,25,.35)'; c.lineWidth = lw * .4; c.lineJoin = 'round'; c.stroke(q);
        }
      });
      gloss(c, cx - R * .4, cy - R * .4, R * .3, R * .16, -.7, .6);
      // peeled one
      const px = r * .62, py = r * .52, pr = r * .34;
      const sh = new Path2D(); const m = 14; sh.moveTo(px - pr * 1.12, py - pr * .05);
      for (let i = 1; i <= m; i++) { const a = Math.PI - i / m * Math.PI, rr = pr * (i % 2 ? 1.2 : 1.12); sh.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr * .95 + pr * .1); }
      sh.lineTo(px + pr * 1.12, py - pr * .05); sh.quadraticCurveTo(px, py + pr * .35, px - pr * 1.12, py - pr * .05); sh.closePath();
      body(c, sh, rad(c, px, py + pr * .4, pr * 1.2, [[0, '#E8404E'], [1, '#9A1F30']]), lw * .9);
      body(c, ell(px, py - pr * .12, pr * .9, pr), rad(c, px, py, pr * 1.1, [[0, '#FFFFFF'], [.6, '#F3EEDD'], [1, '#D8D0BA']], px - pr * .3, py - pr * .35), lw * .9);
      gloss(c, px - pr * .3, py - pr * .45, pr * .35, pr * .2, -.6, .9);
      fx = cx; fy = cy + r * .05; fs = .85; break; }
    case 'mulberry': {   // long berry made of many little shiny beads
      stalk(c, 0, -r * .85, r * .08, -r * 1.2, lw * 1.2, '#6E9A3E'); leaf(c, r * .06, -r * 1.12, r * .75, -.45, lw, { w: .35 });
      const beads = [];
      for (let row = 0; row < 12; row++) { const v = -.74 + row * .15, wdt = Math.sin(Math.PI * (row + .8) / 12.6) * .5, m = row === 0 || row === 11 ? 3 : row < 2 || row > 9 ? 4 : 5;
        for (let k = 0; k < m; k++) beads.push([((k + .5) / m - .5) * 2 * wdt + (row % 2 ? .04 : -.04), v]); }
      const br = r * .135, ps = beads.map(([a, b]) => circ(r * a, r * b, br));
      c.lineWidth = lw * 2; c.strokeStyle = INK; for (const p of ps) c.stroke(p);
      beads.forEach(([a, b], i) => { const bx = r * a, by = r * b; const pk = (i * 7) % 5 === 0;   // a few riper, pinker beads
        c.fillStyle = rad(c, bx, by, br, pk ? [[0, '#FFE4E8'], [.6, '#F6A9BA'], [1, '#D9758F']] : [[0, '#FFFBF6'], [.6, '#FBDDE0'], [1, '#E7A9B6']], bx - br * .35, by - br * .35); c.fill(ps[i]); });
      beads.forEach(([a, b]) => { c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(circ(r * a - br * .3, r * b - br * .35, br * .2)); });
      const cap = new Path2D(); cap.moveTo(-r * .3, -r * .82); cap.quadraticCurveTo(0, -r * .65, r * .3, -r * .82); cap.quadraticCurveTo(0, -r * 1.0, -r * .3, -r * .82); body(c, cap, '#7DB04A', lw * .7);
      fy = -r * .02; fs = .85; break; }
    case 'peach': {
      leaf(c, r * .02, -r * .82, r * .95, -.55, lw, { w: .26 });
      const p = new Path2D(); p.moveTo(0, -r * .78); p.bezierCurveTo(r * .72, -r * 1.02, r * 1.08, -r * .2, r * .9, r * .4); p.bezierCurveTo(r * .7, r * .95, -r * .7, r * .95, -r * .9, r * .4);
      p.bezierCurveTo(-r * 1.08, -r * .2, -r * .72, -r * 1.02, 0, -r * .78); p.closePath();
      body(c, p, rad(c, r * .75, -r * .2, r * 1.9, [[0, '#E0444A'], [.3, '#F26A4C'], [.6, '#FFA35C'], [.85, '#FFCF78'], [1, '#FFE08A']]), lw);
      clipDo(c, p, () => {
        c.strokeStyle = 'rgba(140,30,30,.45)'; c.lineWidth = lw * .8; c.beginPath(); c.moveTo(0, -r * .76); c.bezierCurveTo(-r * .32, -r * .35, -r * .25, r * .3, r * .05, r * .85); c.stroke();
        c.fillStyle = 'rgba(255,240,230,.22)'; c.fill(p);   // the soft fuzz
      });
      stalk(c, 0, -r * .76, r * .02, -r * .9, lw * 1.2);
      gloss(c, -r * .5, -r * .3, r * .32, r * .2, -.6, .45);
      fy = r * .2; break; }
  }
  // face (smaller and softer than before)
  const R = r * fs, eY = fy - R * .05, eX = R * .24, er = R * .09;
  c.translate(fx, 0);
  if (mood === 'yay') { c.strokeStyle = INK; c.lineWidth = Math.max(1.6, lw * .8); c.lineCap = 'round'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * eX, eY + er * .4, er, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else for (const d of [-1, 1]) { const rr = mood === 'oh' ? er * 1.3 : er; c.fillStyle = INK; c.fill(ell(d * eX, eY, rr, rr * 1.15)); c.fillStyle = '#fff'; c.fill(ell(d * eX + rr * .35, eY - rr * .4, rr * .38, rr * .38)); }
  c.fillStyle = 'rgba(255,120,150,.5)'; c.fill(ell(-R * .44, fy + R * .14, R * .1, R * .06)); c.fill(ell(R * .44, fy + R * .14, R * .1, R * .06));
  c.strokeStyle = INK; c.lineWidth = Math.max(1.5, lw * .75); c.lineCap = 'round';
  if (mood === 'oh') { c.fillStyle = '#7A2E3A'; c.fill(ell(0, fy + R * .2, R * .065, R * .085)); }
  else { c.beginPath(); c.arc(0, fy + R * .1, R * .12, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
  c.restore();
}
