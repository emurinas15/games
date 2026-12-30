/* Stop That Crow! — the ten kooky owners who pop up from the bottom to catch their things (Edgar, 30 Dec).
   Each has its own look, its own way to catch and its own funny reaction. Unit = the head's radius (u). All original. */
import { INK, ell, sticker } from '../shared/kit.js';
import { drawLoot } from './art.js';
export const PEOPLE = ['granny', 'curly', 'agent', 'chef', 'beard', 'astro', 'pirate', 'prof', 'sleepy', 'baby'];
/* where the thing lands, measured from the middle of the person at the bottom of the screen. x ≠ 0 = held out to the side */
const CATCH = { granny: [1.75, -2.05], curly: [0, -2.75], agent: [0, -3.2], chef: [1.95, -2.1], beard: [0, -.5], astro: [0, -3.35], pirate: [1.6, -2.5], prof: [1.75, -2.35], sleepy: [0, -3.3], baby: [0, -3.1] };
export const catchAt = id => CATCH[id];
export const LINES = {
  en: { granny: 'Bless you, sweetie!', curly: 'Where did it go?!', agent: 'Package secured.', chef: 'Magnifique!', beard: 'My teeth!', astro: 'Mission complete!', pirate: 'Arrr, thank ye!', prof: 'Eureka!', sleepy: 'Zzz… thanks…', baby: 'Goo goo!' },
  he: { granny: 'תבורכו, חמודים!', curly: 'לאן זה נעלם?!', agent: 'החבילה בידינו.', chef: 'מניפיק!', beard: 'השיניים שלי!', astro: 'המשימה הושלמה!', pirate: 'ארררר, תודה!', prof: 'אאוריקה!', sleepy: 'חררר… תודה…', baby: 'גו גו!' }
};
const P = () => new Path2D(), W = .1, S = Math.sin, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pulse = (q, a, b) => q <= a || q >= b ? 0 : S((q - a) / (b - a) * PI), io = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const st = (c, p, f, w = W) => sticker(c, p, f, w);
function limb(c, pts, col, w = .36) { const p = P(); p.moveTo(...pts[0]); pts.length > 2 ? p.quadraticCurveTo(...pts[1], ...pts[2]) : p.lineTo(...pts[1]); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = w + W * 2; c.stroke(p); c.strokeStyle = col; c.lineWidth = w; c.stroke(p); }
function line(c, d, col = INK, w = .08) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(d); }
function torso(c, col) { const p = P(); p.moveTo(-1.2, .9); p.bezierCurveTo(-1.25, 0, -1.05, -.5, -.5, -.6); p.quadraticCurveTo(0, -.7, .5, -.6); p.bezierCurveTo(1.05, -.5, 1.25, 0, 1.2, .9); p.closePath(); st(c, p, col); return p; }
function head(c, skin, ears = true) { if (ears) for (const d of [-1, 1]) st(c, ell(d * .82, -1.42, .17, .2), skin); st(c, ell(0, -1.45, .82, .84), skin); c.fillStyle = 'rgba(255,120,140,.45)'; for (const d of [-1, 1]) c.fill(ell(d * .5, -1.2, .16, .11)); }
/* eyes: up = watching the thing fall · joy = happy arcs · wide = astonished. mouth: o · smile · big */
function eyes(c, m, y = -1.52, gap = .3) { for (const d of [-1, 1]) { const x = d * gap;
  if (m === 'joy') { const p = P(); p.arc(x, y + .07, .15, 1.12 * PI, 1.88 * PI); line(c, p, INK, .1); }
  else { const r = m === 'wide' ? .25 : .19; c.fillStyle = '#fff'; c.fill(ell(x, y, r, r)); c.lineWidth = .06; c.strokeStyle = INK; c.stroke(ell(x, y, r, r)); c.fillStyle = INK; c.fill(ell(x, y - (m === 'up' ? .06 : 0), .1, .1)); c.fillStyle = '#fff'; c.fill(ell(x + .03, y - (m === 'up' ? .1 : .04), .035, .035)); } } }
/* worried: brows pulled up in the middle and a drop of sweat, while the thing is still in the air */
function worry(c, t, y = -1.86, gap = .32, sx = .8, sy = -1.95, one = 0) { const b = P(); for (const d of [-1, 1]) if (!one || one === d) { b.moveTo(d * (gap - .17), y - .1); b.quadraticCurveTo(d * gap, y - .06, d * (gap + .2), y + .1); } line(c, b, INK, .095);
  const k = (t * 1.6) % 1, x = sx, q = sy + k * .35, p = P(); c.save(); c.globalAlpha *= Math.min(1, (1 - k) * 3); p.moveTo(x, q - .2); p.quadraticCurveTo(x + .17, q + .06, x, q + .12); p.quadraticCurveTo(x - .17, q + .06, x, q - .2); st(c, p, '#8FD8FF', .055); c.restore(); }
function mouth(c, m, y = -1.06) { if (m === 'worry') { const p = P(); p.moveTo(-.25, y + .13); p.quadraticCurveTo(-.2, y - .13, 0, y - .13); p.quadraticCurveTo(.2, y - .13, .25, y + .13); p.quadraticCurveTo(.12, y + .03, 0, y + .1); p.quadraticCurveTo(-.12, y + .03, -.25, y + .13); p.closePath(); st(c, p, '#8C3B3B', .07); }
  else if (m === 'o') st(c, ell(0, y, .11, .14), '#8C3B3B', .06);
  else if (m === 'big') { const p = P(); p.moveTo(-.32, y - .1); p.quadraticCurveTo(0, y - .02, .32, y - .1); p.quadraticCurveTo(.26, y + .3, 0, y + .3); p.quadraticCurveTo(-.26, y + .3, -.32, y - .1); p.closePath(); st(c, p, '#8C3B3B', .07); c.save(); c.clip(p); c.fillStyle = '#FF8FA0'; c.fill(ell(0, y + .27, .2, .12)); c.restore(); }
  else { const p = P(); p.moveTo(-.24, y - .05); p.quadraticCurveTo(0, y + .16, .24, y - .05); line(c, p, INK, .085); } }
/* two arms up, cupped hands over the head */
function armsUp(c, col, skin, y = -2.8, wig = 0) { for (const d of [-1, 1]) { limb(c, [[d * .92, -.12], [d * 1.75, -1.3], [d * .62, y + .08]], col); st(c, ell(d * .4 + wig * d, y, .34, .23, d * -.35), skin); } }
const fuzz = (c, pts, col, w = W) => { for (const [x, y, r] of pts) st(c, ell(x, y, r, r), col, w * 2); c.fillStyle = col; for (const [x, y, r] of pts) c.fill(ell(x, y, r, r)); };

/* k 0..1 = how far up (may overshoot) · q = seconds since the catch (<0 = still waiting) · dir = side of the held-out hand · s = size of the loot in units */
export function drawPerson(c, id, x, base, u, { k = 1, q = -1, t = 0, dir = 1, loot = null, s = .66 } = {}) {
  const got = q >= 0, m = got ? 'joy' : 'up', mo = got ? 'big' : 'worry', hop = got ? Math.abs(S(q * 9)) * Math.max(0, 1 - q * 1.1) * .22 : 0, [hx, hy] = CATCH[id];
  const put = (dx = 0, dy = 0, rot = 0, z = 1) => { if (got && loot) drawLoot(c, loot, hx + dx, hy + dy, s * z, rot); };
  c.save(); c.translate(x, base + u * 4.4 * (1 - k)); c.scale(u, u); c.lineJoin = 'round';
  if (dir < 0 && hx) c.scale(-1, 1);
  c.translate(0, -hop);
  DRAW[id](c, { got, q, t, m, mo, put }); c.restore();
}
const DRAW = {
  /* tight grey bun, enormous glasses, catches in her handbag. The glasses jump off her nose */
  granny(c, { got, q, t, put, mo }) {
    limb(c, [[-.9, 0], [-1.35, -.5], [-1.0, -.95]], '#C79BEA'); torso(c, '#C79BEA');
    st(c, ell(0, -2.42, .42, .36), '#D9DCE6'); fuzz(c, [[-.62, -1.95, .36], [-.2, -2.12, .4], [.26, -2.12, .4], [.64, -1.93, .36]], '#D9DCE6'); head(c, '#F6D2B0');
    fuzz(c, [[-.5, -2.06, .26], [-.12, -2.13, .28], [.3, -2.12, .28], [.6, -1.98, .22]], '#D9DCE6', 0);
    for (let i = -1; i < 2; i++) { const w = P(); w.moveTo(-.18, -1.86 + i * .07); w.quadraticCurveTo(0, -1.9 + i * .07, .18, -1.86 + i * .07); if (i < 1) line(c, w, 'rgba(120,70,50,.45)', .045); }
    eyes(c, got ? 'joy' : 'wide', -1.5, .33); mouth(c, mo, -1.02); if (!got) worry(c, t, -1.95, .36, .95, -1.9);
    const j = pulse(q, 0, .5) * .75; c.save(); c.translate(0, -1.5 - j); c.rotate(j * .35); for (const d of [-1, 1]) { c.fillStyle = 'rgba(190,235,255,.35)'; c.fill(ell(d * .37, 0, .35, .33)); c.lineWidth = .19; c.strokeStyle = INK; c.stroke(ell(d * .37, 0, .35, .33)); c.lineWidth = .09; c.strokeStyle = '#FF6F91'; c.stroke(ell(d * .37, 0, .35, .33)); } c.restore();
    for (const a of [-.42, -.21, 0, .21, .42]) st(c, ell(a, -.56 + (.18 - a * a) * .6, .11, .11), '#FFF6EA', .05);
    limb(c, [[.9, -.1], [1.7, -.3], [1.75, -1.0]], '#C79BEA'); st(c, ell(1.75, -1.08, .24, .22), '#F6D2B0');
    put(0, got ? .32 - pulse(q, .1, .5) * .3 : 0);
    const sn = pulse(q, .12, .45) * .1, b = P(); b.moveTo(1.02, -1.86 - sn); b.quadraticCurveTo(1.75, -1.62, 2.48, -1.86 - sn); b.quadraticCurveTo(2.66, -1.3, 2.36, -1.08); b.quadraticCurveTo(1.75, -.92, 1.14, -1.08); b.quadraticCurveTo(.84, -1.3, 1.02, -1.86 - sn); b.closePath(); st(c, b, '#E0527A'); st(c, ell(1.75, -1.62, .13, .11), '#FFD84D', .07);
  },
  /* hair bigger than the rest of him: the thing sinks into the curls and he looks for it */
  curly(c, { got, q, t, put }) {
    const j = got ? S(q * 17) * Math.max(0, 1 - q) * .13 : S(t * 5) * .015, col = '#5B3422', sq = 1 - j, back = [], front = [];
    for (let i = 0; i < 15; i++) { const a = PI * (.93 + i / 14 * 1.14); back.push([Math.cos(a) * 1.35 * (1 + j), -1.85 + S(a) * 1.15 * sq, .4]); }
    torso(c, '#FFC23D'); for (const y of [-.25, .15]) { const p = P(); p.moveTo(-1.1, y); p.quadraticCurveTo(0, y - .16, 1.1, y); line(c, p, '#FF7A4D', .16); }
    fuzz(c, [...back, [0, -2, 1.15], [-.6, -1.9, .8], [.6, -1.9, .8]], col); put(0, .06, got ? S(q * 12) * .25 : 0);
    head(c, '#B9774A'); const fd = q > .75; eyes(c, fd ? 'joy' : got ? 'wide' : 'up', -1.4); mouth(c, fd ? 'big' : got ? 'o' : 'worry', -1.0);
    for (let i = 0; i < 8; i++) front.push([-1.05 + i * .3, -2.12 + S(i * 2.1) * .1 + j, .3]); fuzz(c, front, col);
    for (const [x, y] of [...front, ...back.filter((_, i) => i % 2 && Math.abs(i - 7) > 1)]) { const p = P(); p.arc(x, y, .15, .4, 4.9); line(c, p, '#8D5A3C', .055); }
    for (const d of [-1, 1]) { const e = got ? io(q * 4) : 0, w = got ? S(q * 14 + d) * .14 : 0; limb(c, [[d * .92, -.1], [d * (1.5 + e * .3), -.7], [d * (1.15 + e * .2 + w), -1.1 - e * 1.15]], '#FFC23D', .32); st(c, ell(d * (1.15 + e * .2 + w), -1.2 - e * 1.15, .25, .23), '#B9774A'); }
    if (!got) worry(c, t, -1.7, .32, .7, -1.45);
  },
  /* black suit, earpiece, perfectly serious — until the sunglasses slip and show huge shiny happy eyes */
  agent(c, { got, q, t, put }) {
    const p = torso(c, '#39404F'); c.save(); c.clip(p); const sh = P(); sh.moveTo(-.34, -.75); sh.lineTo(.34, -.75); sh.lineTo(0, .5); sh.closePath(); st(c, sh, '#fff', .07); c.restore(); const tie = P(); tie.moveTo(-.12, -.56); tie.lineTo(.12, -.56); tie.quadraticCurveTo(.2, 0, 0, .28); tie.quadraticCurveTo(-.2, 0, -.12, -.56); tie.closePath(); st(c, tie, '#D8433F', .06);
    armsUp(c, '#39404F', '#D9A273', -2.85); head(c, '#D9A273');
    const h = P(); h.moveTo(-.84, -1.6); h.bezierCurveTo(-.95, -2.45, .2, -2.55, .62, -2.2); h.bezierCurveTo(.95, -2.1, .9, -1.75, .84, -1.6); h.quadraticCurveTo(.72, -1.95, .3, -1.98); h.quadraticCurveTo(-.5, -1.9, -.84, -1.6); h.closePath(); st(c, h, '#2E2A33');
    const co = P(); co.moveTo(.86, -1.35); for (let i = 1; i < 9; i++) co.lineTo(.92 + (i % 2 ? .07 : -.05), -1.35 + i * .1); line(c, co, '#fff', .05);
    const sl = got ? io(q / .25) * (1 - io((q - .95) / .2)) : 0;
    if (sl > .1) for (const d of [-1, 1]) { st(c, ell(d * .32, -1.62, .27, .29), '#fff', .06); c.fillStyle = INK; c.fill(ell(d * .32, -1.6, .19, .21)); c.fillStyle = '#fff'; c.fill(ell(d * .32 + .07, -1.7, .075, .08)); c.fill(ell(d * .32 - .07, -1.52, .045, .045)); }
    c.save(); c.translate(0, -1.56 + sl * .36); c.rotate(-sl * .1); for (const d of [-1, 1]) { const g = P(); g.moveTo(d * .06, -.17); g.lineTo(d * .72, -.2); g.quadraticCurveTo(d * .74, .22, d * .4, .22); g.quadraticCurveTo(d * .1, .2, d * .06, -.17); g.closePath(); st(c, g, '#15151C', .06); const w = P(); w.moveTo(d * .3 - .08, -.08); w.lineTo(d * .3 + .06, .06); line(c, w, 'rgba(255,255,255,.7)', .06); } c.restore();
    if (got && q > .12) mouth(c, 'big', sl > .5 ? -.92 : -1.02); else { worry(c, t, -1.84, .36, .72, -1.95); const f = P(); f.moveTo(-.22, -.94); f.quadraticCurveTo(-.1, -1.08, 0, -1.0); f.quadraticCurveTo(.1, -.92, .22, -1.0); line(c, f); } put(0, -.02);
  },
  /* tall hat, twirling moustache: flips the thing in his frying pan like a pancake */
  chef(c, { got, q, t, m, put }) {
    const fl = pulse(q, .12, .72), tip = got ? pulse(q, 0, .2) * .3 - pulse(q, .7, .9) * .15 : 0;
    limb(c, [[-.9, 0], [-1.5, -.4], [-1.05, -.7]], '#fff'); torso(c, '#fff'); for (const y of [-.2, .15]) for (const d of [-1, 1]) st(c, ell(d * .24, y, .08, .08), '#FFD84D', .05);
    fuzz(c, [[-.5, -2.85, .46], [0, -3.02, .52], [.5, -2.85, .46]], '#fff'); const hb = P(); hb.moveTo(-.68, -2.1); hb.lineTo(-.6, -2.75); hb.lineTo(.6, -2.75); hb.lineTo(.68, -2.1); hb.quadraticCurveTo(0, -1.95, -.68, -2.1); c.fillStyle = '#fff'; c.fill(hb); line(c, (() => { const p = P(); p.moveTo(-.6, -2.7); p.lineTo(-.68, -2.1); p.moveTo(.6, -2.7); p.lineTo(.68, -2.1); return p; })(), INK, W);
    head(c, '#FAD7BA'); const br = P(); br.moveTo(-.76, -2.0); br.quadraticCurveTo(0, -1.72, .76, -2.0); br.lineTo(.72, -2.28); br.quadraticCurveTo(0, -2.02, -.72, -2.28); br.closePath(); st(c, br, '#F3EFE6'); eyes(c, m, -1.52); mouth(c, got ? 'big' : 'worry', -.84); if (!got) worry(c, t, -1.82, .32, .82, -1.8); st(c, ell(0, -1.3, .17, .14), '#F2A79A', .07);
    const tw = got ? S(q * 16) * .16 * Math.max(0, 1 - q * .8) : 0; for (const d of [-1, 1]) { const w = P(); w.moveTo(0, -1.17); w.bezierCurveTo(d * .3, -1.32, d * .55, -1.0, d * .92, -1.3 - tw); w.bezierCurveTo(d * .85, -.86, d * .3, -.86, 0, -1.08); w.closePath(); st(c, w, '#4A2E20', .07); }
    limb(c, [[.9, -.1], [1.35, -.35], [1.25, -1.25 + tip]], '#fff'); st(c, ell(1.25, -1.35 + tip, .22, .22), '#FAD7BA');
    c.save(); c.translate(1.95, -1.55 + tip); c.rotate(-tip * .4); limb(c, [[-.6, .1], [-1.0, .2]], '#B9743C', .14); const pan = P(); pan.moveTo(-.72, -.12); pan.quadraticCurveTo(-.66, .3, -.4, .3); pan.lineTo(.4, .3); pan.quadraticCurveTo(.66, .3, .72, -.12); pan.quadraticCurveTo(0, .06, -.72, -.12); pan.closePath(); st(c, pan, '#4B5160'); c.restore();
    put(0, .22 + tip * .8 - fl * 1.7, got ? io((q - .12) / .6) * PI * 2 : 0);
  },
  /* grandpa with an endless beard he holds out like a blanket. The shock makes his false teeth jump out */
  beard(c, { got, q, t, m, put }) {
    torso(c, '#6FA8DC'); head(c, '#F3C6A0'); for (const d of [-1, 1]) fuzz(c, [[d * .82, -1.75, .2], [d * .9, -1.55, .16]], '#fff');
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(ell(-.25, -2.08, .22, .08, -.3)); eyes(c, got && q < .7 ? 'wide' : m, -1.55); for (const d of [-1, 1]) { const b = P(); got ? (b.moveTo(d * .12, -1.88), b.quadraticCurveTo(d * .4, -2.12, d * .62, -1.86)) : (b.moveTo(d * .12, -2.02), b.quadraticCurveTo(d * .36, -1.98, d * .64, -1.7)); line(c, b, INK, .24); line(c, b, '#fff', .13); }
    const j = got ? S(q * 15) * Math.max(0, 1 - q) * .1 : 0, sag = got ? .16 : 0, b = P();
    b.moveTo(-.66, -1.34); b.bezierCurveTo(-.4, -1.0, .4, -1.0, .66, -1.34); b.bezierCurveTo(1.0, -1.0, 1.5, -.95 + j, 1.72, -.66); b.bezierCurveTo(1.7, .1, 1.0, .5 + sag + j, 0, .55 + sag + j); b.bezierCurveTo(-1.0, .5 + sag + j, -1.7, .1, -1.72, -.66); b.bezierCurveTo(-1.5, -.95 - j, -1.0, -1.0, -.66, -1.34); b.closePath(); st(c, b, '#fff');
    const l = P(); for (let i = -3; i < 4; i++) { l.moveTo(i * .2, -.86); l.quadraticCurveTo(i * .34, -.4, i * .3 + S(i) * .08, .3); } line(c, l, '#CFD6E0', .06);
    st(c, ell(0, -1.3, .2, .16), '#F09A86', .08); const up = pulse(q, .02, .75); if (got) mouth(c, q < .7 ? 'o' : 'big', -.96); else { mouth(c, 'worry', -.92); worry(c, t, -9, .3, .62, -2.05); }
    put(0, .12 + j);
    if (up > 0) { c.save(); c.translate(up * .75, -1.0 - up * 1.75); c.rotate(q * 7); const o = Math.abs(S(q * 22)) * .1; for (const d of [-1, 1]) { const g = P(); g.moveTo(-.3, d * (.05 + o)); g.quadraticCurveTo(-.34, d * (.3 + o), 0, d * (.3 + o)); g.quadraticCurveTo(.34, d * (.3 + o), .3, d * (.05 + o)); g.closePath(); st(c, g, '#FF8FA0', .06); for (let i = -1; i < 2; i++) st(c, ell(i * .17, d * (.07 + o), .085, .08), '#fff', .035); } c.restore(); }
    for (const d of [-1, 1]) st(c, ell(d * 1.68, -.72, .26, .24), '#F3C6A0');
  },
  /* the fishbowl helmet: weightless, so the catch sends him slowly spinning */
  astro(c, { got, q, t, m, mo, put }) {
    const f = got ? io(q / 1.2) : 0; c.translate(0, -.12 + S(t * 2.2) * .08 - f * .25); c.translate(0, -1.3); c.rotate(S(t * 1.7) * .05 + (got ? S(q * 5) * .22 : 0)); c.translate(0, 1.3);
    st(c, ell(0, -.3, 1.25, .75), '#C9D2E0'); torso(c, '#F4F6FB'); armsUp(c, '#F4F6FB', '#FF9F43', -2.95); for (const [x, col] of [[-.3, '#F0534A'], [0, '#FFD84D'], [.3, '#5CC46B']]) st(c, ell(x, -.12, .1, .1), got && Math.floor(q * 4) % 3 === Math.round(x / .3) + 1 ? '#fff' : col, .05);
    c.save(); c.translate(0, -.1); head(c, '#8E5B3A', false); fuzz(c, [[-.45, -2.03, .24], [-.1, -2.13, .26], [.28, -2.1, .25], [.55, -1.95, .2]], '#2C2020'); eyes(c, m); mouth(c, mo); if (!got) worry(c, t, -1.83, .32, .62, -1.9); c.restore();
    const g = ell(0, -1.5, 1.12, 1.08); c.fillStyle = 'rgba(170,225,255,.28)'; c.fill(g); c.lineWidth = .12; c.strokeStyle = INK; c.stroke(g); const w = P(); w.ellipse(0, -1.5, .92, .88, 0, 3.5, 4.4); line(c, w, 'rgba(255,255,255,.9)', .1); st(c, ell(0, -.55, .72, .16), '#FF9F43', .08); put(S(t * 3) * .08, -.12 - f * .35 + S(t * 4) * .06, got ? q * 1.6 : 0);
  },
  /* the thing hangs on his hook; his eyepatch flips to the other eye */
  pirate(c, { got, q, t, put }) {
    limb(c, [[-.9, 0], [-1.45, -.45], [-1.05, -.75]], '#F4F1E6'); st(c, ell(-1.02, -.82, .24, .23), '#E8B48A'); const p = torso(c, '#F4F1E6'); c.save(); c.clip(p); for (let i = 0; i < 4; i++) { c.fillStyle = '#E0483F'; c.fillRect(-1.4, -.62 + i * .36, 2.8, .17); } c.restore(); c.lineWidth = W; c.strokeStyle = INK; c.stroke(p);
    head(c, '#E8B48A'); const bd = P(); bd.moveTo(-.76, -1.2); bd.bezierCurveTo(-.7, -.35, .7, -.35, .76, -1.2); bd.quadraticCurveTo(.4, -1.32, 0, -1.22); bd.quadraticCurveTo(-.4, -1.32, -.76, -1.2); bd.closePath(); st(c, bd, '#D9682B'); mouth(c, got ? 'big' : 'worry', -.95); st(c, ell(0, -1.33, .15, .13), '#E89A7A', .07);
    const fp = got ? io((q - .1) / .35) : 0, side = .31 - fp * .62, y = -1.58, z = 1 + pulse(q, .1, .45) * .3; for (const d of [-1, 1]) { const x = d * .31; if (got && q > .3) { const a = P(); a.arc(x, y + .07, .15, 1.12 * PI, 1.88 * PI); line(c, a, INK, .1); } else { st(c, ell(x, y, .19, .19), '#fff', .06); c.fillStyle = INK; c.fill(ell(x, y - .05, .1, .1)); } }
    const sr = P(); sr.moveTo(-.8, -1.95); sr.quadraticCurveTo(side, y - .15, .8, -1.72); line(c, sr, INK, .07); c.fillStyle = INK; c.fill(ell(side, y, .27 * z, .26 * z)); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(ell(side - .08, y - .09, .08, .04, -.4));
    const h = P(); h.moveTo(-1.25, -1.86); h.bezierCurveTo(-1.35, -2.4, -.8, -2.35, -.6, -2.5); h.bezierCurveTo(-.3, -3.05, .3, -3.05, .6, -2.5); h.bezierCurveTo(.8, -2.35, 1.35, -2.4, 1.25, -1.86); h.quadraticCurveTo(0, -2.35, -1.25, -1.86); h.closePath(); st(c, h, '#3B3550'); const hm = P(); hm.moveTo(-1.1, -2.02); hm.quadraticCurveTo(0, -2.46, 1.1, -2.02); line(c, hm, '#FFD84D', .07); if (!got) worry(c, t, -1.82, .33, -.72, -1.6, -1); st(c, ell(0, -2.62, .17, .16), '#fff', .06); c.fillStyle = INK; c.fill(ell(-.06, -2.63, .04, .05)); c.fill(ell(.07, -2.63, .04, .05));
    limb(c, [[.9, -.1], [1.55, -.4], [1.55, -1.3]], '#F4F1E6'); const cu = P(); cu.moveTo(1.25, -1.2); cu.lineTo(1.3, -1.62); cu.quadraticCurveTo(1.55, -1.72, 1.8, -1.62); cu.lineTo(1.85, -1.2); cu.quadraticCurveTo(1.55, -1.1, 1.25, -1.2); cu.closePath(); st(c, cu, '#8A5A3A'); const hk = P(); hk.moveTo(1.55, -1.7); hk.lineTo(1.55, -2.1); hk.bezierCurveTo(1.6, -2.75, 2.35, -2.5, 2.1, -2.02); line(c, hk, INK, .32); line(c, hk, '#D5DCE8', .15);
    const sw = got ? S(q * 9) * .4 * Math.max(0, 1 - q * .7) : 0; put(.55 + sw * .3, .75, -sw);
  },
  /* wild white hair, goggles, a big glass flask. Eureka: a green puff and the hair stands on end */
  prof(c, { got, q, t, m, put }) {
    const z = got ? 1 + pulse(q, 0, 1.2) * .34 + S(q * 40) * .03 * Math.max(0, 1 - q) : 1 + S(t * 6) * .01; limb(c, [[-.9, 0], [-1.5, -.6], [-1.3, got ? -1.5 : -.8]], '#fff'); st(c, ell(-1.3, got ? -1.6 : -.86, .23, .23), '#F9DCC4');
    torso(c, '#fff'); const cl = P(); cl.moveTo(-.4, -.6); cl.lineTo(0, .1); cl.lineTo(.4, -.6); line(c, cl); st(c, ell(0, -.42, .3, .13), '#E9A93A', .07);
    const hair = P(), n = 13; for (let i = 0; i <= n; i++) { const a = PI * (.86 + i / n * 1.28), r = (i % 2 ? 1.62 : 1.0) * (i % 2 ? z : 1), px = Math.cos(a) * r, py = -1.6 + S(a) * r * .86; i ? hair.quadraticCurveTo(Math.cos(a - .12) * 1.0, -1.6 + S(a - .12) * .95, px, py) : hair.moveTo(px, py); } hair.lineTo(0, -1.2); hair.closePath(); st(c, hair, '#EEF1F6');
    head(c, '#F9DCC4'); mouth(c, got ? 'big' : 'worry', -.9); const ms = P(); ms.moveTo(-.4, -1.1); ms.quadraticCurveTo(0, -1.36, .4, -1.1); line(c, ms, INK, .26); line(c, ms, '#EEF1F6', .14);
    const bd = P(); bd.moveTo(-.84, -1.6); bd.lineTo(.84, -1.6); line(c, bd, '#7A4B2E', .15); for (const d of [-1, 1]) { st(c, ell(d * .36, -1.56, .37, .36), '#FFB03B', .08); st(c, ell(d * .36, -1.56, .26, .25), got ? '#C9FFB8' : '#D5F3FF', .06); c.fillStyle = INK; const r = got ? .05 : .1; c.fill(ell(d * .36 + (d > 0 ? .04 : -.03), -1.58, r, r)); }
    if (!got) worry(c, t, -2.0, .36, -.72, -1.95);
    limb(c, [[.9, -.1], [1.7, -.3], [1.75, -.85]], '#fff'); st(c, ell(1.75, -.92, .23, .22), '#F9DCC4'); put(0, .5 - pulse(q, .05, .5) * .3, got ? S(q * 9) * .2 : 0);
    const fk = P(); fk.moveTo(1.3, -2.62); fk.quadraticCurveTo(1.36, -2.2, 1.12, -2.05); fk.bezierCurveTo(.72, -1.7, .95, -1.02, 1.75, -1.02); fk.bezierCurveTo(2.55, -1.02, 2.78, -1.7, 2.38, -2.05); fk.quadraticCurveTo(2.14, -2.2, 2.2, -2.62); fk.closePath(); c.fillStyle = 'rgba(190,240,255,.4)'; c.fill(fk); c.save(); c.clip(fk); c.fillStyle = 'rgba(125,220,110,.75)'; c.beginPath(); c.moveTo(.6, -1.4); for (let i = 0; i <= 8; i++) c.lineTo(.8 + i * .24, -1.38 + S(i + t * 7) * .05); c.lineTo(2.9, -.8); c.lineTo(.6, -.8); c.fill(); c.restore(); line(c, fk, INK, W); st(c, ell(1.75, -2.64, .52, .11), '#E8F8FF', .08);
    if (got) for (let i = 0; i < 5; i++) { const a = clamp(q * 1.1 - i * .09, 0, 1); if (a > 0 && a < 1) { c.save(); c.globalAlpha *= 1 - a; st(c, ell(1.75 + S(i * 2.4) * a * .8, -2.75 - a * 1.4, .13 + a * .2, .13 + a * .2), '#B6F09C', .06); c.restore(); } }
  },
  /* fast asleep, catches it anyway. The snore bubble pops, one eye opens, and back to sleep */
  sleepy(c, { got, q, t, put }) {
    const wake = got ? io((q - .05) / .12) * (1 - io((q - .8) / .25)) : 0, br = S(t * 2.2); c.translate(0, br * .04); c.rotate(-.06 + wake * .1); const p = torso(c, '#8FC7F5'); c.save(); c.clip(p); for (const [x, y] of [[-.7, 0], [-.2, .2], [.3, -.1], [.8, .2], [-.4, -.35], [.6, -.4]]) { c.fillStyle = '#FFF2A8'; c.fill(ell(x, y, .12, .12)); } c.restore();
    armsUp(c, '#8FC7F5', '#FFE0BD', -2.95); head(c, '#FFE0BD');
    const cap = P(); cap.moveTo(-.86, -1.8); cap.bezierCurveTo(-.7, -2.7, .4, -2.75, .9, -2.35); cap.bezierCurveTo(1.35, -2.1, 1.45, -1.5, 1.36, -1.1); cap.bezierCurveTo(1.15, -1.5, 1.0, -1.7, .84, -1.8); cap.quadraticCurveTo(0, -2.1, -.86, -1.8); cap.closePath(); st(c, cap, '#5D74C9'); const bnd = P(); bnd.moveTo(-.84, -1.82); bnd.quadraticCurveTo(0, -2.12, .84, -1.82); line(c, bnd, INK, .34); line(c, bnd, '#fff', .2); st(c, ell(1.37, -1.0, .2, .2), '#fff', .08);
    for (const d of [-1, 1]) { const x = d * .3; if (d > 0 && wake > .3) { st(c, ell(x, -1.48, .22, .22 * wake), '#fff', .06); c.fillStyle = INK; c.fill(ell(x, -1.48, .09, .09)); } else { const a = P(); a.arc(x, -1.54, .16, .12 * PI, .88 * PI); line(c, a, INK, .09); } }
    if (got) mouth(c, 'big', -1.0); else { mouth(c, 'worry', -.98); worry(c, t, -1.72, .3, -.72, -1.35); }   // he worries in his sleep
    if (!got || q > 1.05) { const r = .2 + (br * .5 + .5) * .2; c.fillStyle = 'rgba(190,235,255,.75)'; c.fill(ell(.16 + r, -1.22, r, r)); c.lineWidth = .05; c.strokeStyle = INK; c.stroke(ell(.16 + r, -1.22, r, r)); c.fillStyle = '#fff'; c.fill(ell(.12 + r, -1.3, r * .22, r * .18)); }
    else if (q < .3) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .3 + q * 1.6; const s = P(); s.moveTo(.4 + Math.cos(a) * r, -1.22 + S(a) * r); s.lineTo(.4 + Math.cos(a) * (r + .15), -1.22 + S(a) * (r + .15)); line(c, s, '#6FB8E8', .07); } put(0, -.02);
  },
  /* one single curl, one bib, one enormous laugh: the dummy pops out and lands back in the mouth */
  baby(c, { got, q, t, m, put }) {
    torso(c, '#FFE27A'); armsUp(c, '#FFE27A', '#FFD3B8', -2.7); const bib = P(); bib.moveTo(-.5, -.68); bib.bezierCurveTo(-.75, .1, .75, .1, .5, -.68); bib.quadraticCurveTo(0, -.4, -.5, -.68); bib.closePath(); st(c, bib, '#fff', .08);
    c.save(); c.translate(0, -1.5); c.scale(1.14, 1.06); c.translate(0, 1.45); head(c, '#FFD3B8'); const cu = P(); cu.moveTo(0, -2.25); cu.bezierCurveTo(-.35, -2.75, .45, -2.8, .25, -2.45); cu.bezierCurveTo(.15, -2.3, -.02, -2.45, .1, -2.52); line(c, cu, INK, .15); line(c, cu, '#C98545', .07);
    eyes(c, got ? 'joy' : 'wide', -1.45, .36); if (!got) worry(c, t, -1.86, .38, .78, -1.9); if (got) { mouth(c, 'big', -1.06); st(c, ell(.08, -1.12, .07, .08), '#fff', .04); } c.restore();
    const j = got ? pulse(q, 0, 1.25) : 0; c.save(); c.translate(j * .95, -1.0 - j * 1.5); c.rotate(got ? q * 8 : S(t * 9) * .08); st(c, ell(0, 0, .3, .2), '#6FC4F5', .08); c.lineWidth = .16; c.strokeStyle = INK; c.stroke(ell(0, .14, .15, .15)); c.lineWidth = .07; c.strokeStyle = '#FF9FB0'; c.stroke(ell(0, .14, .15, .15)); c.restore(); put(0, -.02, got ? S(q * 12) * .15 : 0);
  }
};
