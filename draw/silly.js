/* Finish the Picture — Silly mode. Works only on the device: no AI service, nothing is sent.
   1) look at the line (round? long? zigzag? spiral? tangled?)  2) pick a family of jokes that fits it
   3) build a picture in which the child's own line is the main part (a body, a rope, a hairdo, a road...)
   + a random animal, something funny to wear and something funny to do. Every line gets a picture. */
import { INK, F, L, O, at, shine, eyes, mouth, cheeks, critter, head, accessory, zzz, notes, puff, drops, crayon, ptsPath, scribble, waxPat, clamp, lerp, ease, pop, KIND } from './pen.js';

const N = 80, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function resample(P, n = N) {
  if (P.length < 2) return Array.from({ length: n }, () => ({ ...(P[0] || { x: 500, y: 500 }) }));
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + dist(P[i], P[i - 1])); const T = D[D.length - 1] || 1, out = []; let j = 1;
  for (let i = 0; i < n; i++) { const d = T * i / (n - 1); while (j < P.length - 1 && D[j] < d) j++; const k = clamp((d - D[j - 1]) / ((D[j] - D[j - 1]) || 1), 0, 1); out.push({ x: lerp(P[j - 1].x, P[j].x, k), y: lerp(P[j - 1].y, P[j].y, k) }); }
  return out;
}
const smooth = (P, r = 1) => { for (; r > 0; r--) P = P.map((p, i) => i && i < P.length - 1 ? { x: (P[i - 1].x + 2 * p.x + P[i + 1].x) / 4, y: (P[i - 1].y + 2 * p.y + P[i + 1].y) / 4 } : p); return P; };
export const bbox = P => { const x = Math.min(...P.map(p => p.x)), y = Math.min(...P.map(p => p.y)); return { x, y, w: Math.max(...P.map(p => p.x)) - x, h: Math.max(...P.map(p => p.y)) - y }; };
const plen = P => P.reduce((a, p, i) => i ? a + dist(p, P[i - 1]) : 0, 0);
const area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p.x * q.y - q.x * p.y; }, 0)) / 2;
const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
function hull(P) { const S = [...P].sort((a, b) => a.x - b.x || a.y - b.y), H = s => { const o = []; for (const p of s) { while (o.length > 1 && cross(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...H(S), ...H(S.reverse())]; }
function crossings(P) { const X = []; for (let i = 0; i < P.length - 1; i++) for (let j = i + 2; j < P.length - 1; j++) { const a = P[i], b = P[i + 1], c = P[j], d = P[j + 1]; if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) X.push([i, j]); } return X; }
const turn = (P, i, r, wrap) => { const n = P.length, g = k => wrap ? P[(k + n) % n] : P[clamp(k, 0, n - 1)], a = g(i - r), b = g(i), c = g(i + r); let t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t; };
function corners(P, deg = 48) { let n = 0, last = -9; const v = P.map((_, i) => Math.abs(turn(P, i, 4, true))); v.forEach((q, i) => { if (q > deg * Math.PI / 180 && i - last > 5 && q >= Math.max(...[-3, -2, -1, 1, 2, 3].map(k => v[(i + k + v.length) % v.length]))) { n++; last = i; } }); return n; }

/* what kind of line is it? -> {fam, P} */
export function classify(raw) {
  let P = smooth(resample(raw), 2); const len = plen(P), B = bbox(P), diag = Math.hypot(B.w, B.h) || 1;
  let X = crossings(P), closed = dist(P[0], P[N - 1]) < len * .17 && area(P) > diag * diag * .09;
  if (X.length <= 2) for (const [i, j] of X) if (j - i > N * .68) { P = resample(P.slice(i, j + 1)); X = crossings(P); closed = true; break; }   // the ends cross a little: cut the tails
  let st = 0, tt = 0; for (let i = 2; i < N - 2; i++) { const a = turn(P, i, 1); st += a; tt += Math.abs(a); }
  if (Math.abs(st) > Math.PI * 2.7 && Math.abs(st) > tt * .62 && X.length < 2) return { fam: 'spiral', P };
  if (closed && X.length <= 2) {
    const sol = area(P) / (area(hull(P)) || 1), n = corners(P), b = bbox(P), asp = b.w / (b.h || 1);
    const fam = sol < .84 ? 'lumpy' : n === 3 ? 'pointy' : asp > 1.5 ? 'wide' : asp < .67 ? 'tall' : n === 4 || n === 5 ? 'boxy' : 'round';
    return { fam, P, closed: true };
  }
  if (X.length >= 3) return { fam: 'tangle', P };
  if (X.length) return { fam: 'loop', P };
  const chord = dist(P[0], P[N - 1]), ang = Math.abs(Math.atan2(B.h, B.w)) * 180 / Math.PI, flat = B.w >= B.h * .8;
  if (chord > len * .93) return { fam: ang < 45 ? 'flat' : 'up', P };
  // how many bends across the main direction
  const ax = chord > diag * .35 ? { x: (P[N - 1].x - P[0].x) / chord, y: (P[N - 1].y - P[0].y) / chord } : { x: 1, y: 0 }, h = P.map(p => (p.x - P[0].x) * -ax.y + (p.y - P[0].y) * ax.x), th = diag * .075;
  let ext = [], lo = h[0], hi = h[0], li = 0, hj = 0, dir = 0;
  h.forEach((v, i) => { if (v > hi) { hi = v; hj = i; } if (v < lo) { lo = v; li = i; } if (dir >= 0 && hi - v > th) { if (hj) ext.push(hj); dir = -1; lo = v; li = i; } else if (dir <= 0 && v - lo > th) { if (li) ext.push(li); dir = 1; hi = v; hj = i; } });
  if (ext.length >= 3) { const v = P.map((_, i) => Math.abs(turn(P, i, 3))), md = [...v].slice(3, -3).sort((a, b) => a - b)[Math.floor((N - 6) / 2)], pk = ext.reduce((a, i) => a + Math.max(...v.slice(Math.max(0, i - 2), i + 3)), 0) / ext.length; return { fam: md < pk * .3 ? 'zigzag' : 'wave', P }; }
  if (ext.length === 2) return { fam: flat ? 'wave' : 'up', P };
  if (Math.abs(P[N - 1].y - P[0].y) > Math.abs(P[N - 1].x - P[0].x) * 1.4) return { fam: 'up', P };
  const m = P[N / 2]; return { fam: m.y < (P[0].y + P[N - 1].y) / 2 ? 'arch' : 'bowl', P };
}

/* ---- names ---- */
const NAME = { hippo: ['hippo', 'היפופוטם', 'm'], cat: ['cat', 'חתול', 'm'], dog: ['dog', 'כלב', 'm'], mouse: ['mouse', 'עכבר', 'm'], bear: ['bear', 'דוב', 'm'], elephant: ['elephant', 'פיל', 'm'], penguin: ['penguin', 'פינגווין', 'm'], owl: ['owl', 'ינשוף', 'm'], hedgehog: ['hedgehog', 'קיפוד', 'm'], frog: ['frog', 'צפרדע', 'f'], sheep: ['sheep', 'כבשה', 'f'], lion: ['lion', 'אריה', 'm'], bunny: ['bunny', 'ארנב', 'm'], duck: ['duck', 'ברווז', 'm'] };
const ACC = { party: ['a party hat', 'כובע מסיבה'], chef: ["a chef's hat", 'כובע שף'], cowboy: ['a cowboy hat', 'כובע בוקרים'], crown: ['a crown', 'כתר'], shades: ['sunglasses', 'משקפי שמש'], tash: ['a moustache', 'שפם'], phones: ['headphones', 'אוזניות'], bow: ['a bow tie', 'עניבת פרפר'], snorkel: ['a snorkel', 'שנורקל'], boots: ['rain boots', 'מגפי גשם'], skates: ['roller skates', 'גלגיליות'], brolly: ['an umbrella', 'מטרייה'] };
const WEAR = ['party', 'chef', 'cowboy', 'crown', 'shades', 'tash', 'phones', 'bow', 'snorkel'];   // what the little animals can wear
const an = w => (/^[aeiou]/.test(w) ? 'An ' : 'A ') + w;

/* creatures whose whole body is the child's closed shape */
const BODY = {
  sheep: { n: ['sheep', 'כבשה', 'f'], fill: '#FFFFFF', pat: 'wool', ears: 'side', earC: '#EBC8A8' }, cow: { n: ['cow', 'פרה', 'f'], fill: '#FFFFFF', pat: 'cow', ears: 'horns', earC: '#F6D9BC', nose: 'muzzle', noseC: '#FFC4CC' },
  hedgehog: { n: ['hedgehog', 'קיפוד', 'm'], fill: '#F3D9B5', pat: 'none', ears: 'spikes', earC: '#8A6246', nose: 'dot' }, elephant: { n: ['elephant', 'פיל', 'm'], fill: '#9FC0DB', pat: 'none', ears: 'big', earC: '#9FC0DB', nose: 'trunk' },
  cat: { n: ['cat', 'חתול', 'm'], fill: '#FFB35C', pat: 'stripes', patC: '#E08A33', ears: 'tri', earC: '#FFB35C', nose: 'pink', tail: 1 }, chicken: { n: ['chicken', 'תרנגולת', 'f'], fill: '#FFF6DE', pat: 'feather', ears: 'comb', earC: '#FF5C5C', nose: 'beak', thin: 1 },
  lion: { n: ['lion', 'אריה', 'm'], fill: '#FFCB5E', pat: 'none', ears: 'mane', earC: '#E88B3A', nose: 'dot', tail: 1 }, monster: { n: ['monster', 'מפלצת', 'f'], fill: '#B79AF0', pat: 'dots', patC: '#8F6BD8', ears: 'antenna', earC: '#7DCB6B', nose: 'fangs' },
  dragon: { n: ['dragon', 'דרקון', 'm'], fill: '#8FD0B5', pat: 'scales', patC: '#5FAE8E', ears: 'spikesTop', earC: '#FF9F45', nose: 'nostrils', tail: 1 }, potato: { n: ['potato', 'תפוח אדמה', 'm'], fill: '#D9A86A', pat: 'dots', patC: '#A97A42', ears: 'sprout', earC: '#7DCB6B' },
  cloud: { n: ['cloud', 'ענן', 'm'], fill: '#D3ECFC', pat: 'none', ears: 'none', rain: 1 }, toast: { n: ['slice of toast', 'טוסט', 'm'], fill: '#F6D08C', pat: 'crust', patC: '#C98B45', ears: 'butter', earC: '#FFE978' },
  melon: { n: ['watermelon', 'אבטיח', 'm'], fill: '#FF7A85', pat: 'melon', patC: '#58B368', ears: 'none' }, cactus: { n: ['cactus', 'קקטוס', 'm'], fill: '#7DC36B', pat: 'prick', patC: '#2b2118', ears: 'flower', earC: '#FF8FC8' },
  cheese: { n: ['piece of cheese', 'חתיכת גבינה', 'f'], fill: '#FFDD55', pat: 'holes', patC: '#E8B52E', ears: 'none', tail: 0 }, berry: { n: ['strawberry', 'תות', 'm'], fill: '#FF5F6D', pat: 'seeds', patC: '#FFE978', ears: 'leaf', earC: '#6DBB5C' }
};
const POOL = { round: ['sheep', 'cow', 'hedgehog', 'lion', 'melon', 'chicken', 'cat'], wide: ['cow', 'elephant', 'potato', 'sheep', 'dragon', 'cat'], tall: ['cactus', 'chicken', 'potato', 'elephant', 'monster', 'cat'], pointy: ['cheese', 'melon', 'berry', 'monster', 'dragon'], boxy: ['toast', 'cow', 'cheese', 'monster', 'elephant'], lumpy: ['cloud', 'sheep', 'monster', 'potato', 'lion', 'dragon'] };
const ACT = {
  robot: ['doing the robot dance', 'רוקד ריקוד רובוטים', 'רוקדת ריקוד רובוטים'], late: ['running late for school', 'ממהר לבית הספר', 'ממהרת לבית הספר'], snore: ['snoring very loudly', 'נוחר בקולי קולות', 'נוחרת בקולי קולות'], sneeze: ['about to sneeze', 'עומד להתעטש', 'עומדת להתעטש'],
  hic: ['hiccuping non-stop', 'משהק בלי הפסקה', 'משהקת בלי הפסקה'], sing: ['singing way too loudly', 'שר חזק מדי', 'שרה חזק מדי'], float: ['floating away', 'מרחף לו לאוויר', 'מרחפת לה לאוויר'], jelly: ['wobbling like jelly', 'רועד כמו ג׳לי', 'רועדת כמו ג׳לי']
};
export const COMBOS = () => Object.values(POOL).reduce((a, p) => a + p.length, 0) * Object.keys(ACC).length * Object.keys(ACT).length + Object.values(SCENES).flat().reduce((a, q) => a + (q.hair ? 5 : WEAR.length), 0) * Object.keys(NAME).length;

/* deepest point inside the shape = where the face goes */
function inside(P, x, y) { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) k = !k; return k; }
function deepest(P) { const b = bbox(P); let best = { x: b.x + b.w / 2, y: b.y + b.h / 2, r: 20 }, s = 0; for (let i = 1; i < 26; i++) for (let j = 1; j < 26; j++) { const x = b.x + b.w * i / 26, y = b.y + b.h * j / 26; if (!inside(P, x, y)) continue; const r = Math.min(...P.map(p => Math.hypot(p.x - x, p.y - y))), q = r - (y - b.y) / b.h * r * .12; if (q > s) { s = q; best = { x, y, r }; } } return best; }
const edge = (P, x, y, a) => { let best = null, d = -1; const X = Math.cos(a), Y = Math.sin(a); for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ex = q.x - p.x, ey = q.y - p.y, D = X * ey - Y * ex; if (Math.abs(D) < 1e-6) continue; const t = ((p.x - x) * ey - (p.y - y) * ex) / D, u = ((p.x - x) * Y - (p.y - y) * X) / D; if (t > 0 && u >= 0 && u <= 1 && t > d) { d = t; best = { x: x + X * t, y: y + Y * t }; } } return best || { x: x + X * 60, y: y + Y * 60 }; };
const bottomAt = (P, x) => { let y = -1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p.x <= x) !== (q.x <= x)) y = Math.max(y, lerp(p.y, q.y, (x - p.x) / (q.x - p.x))); } return y > -1e8 ? y : bbox(P).y + bbox(P).h; };
const topAt = (P, x) => { let y = 1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p.x <= x) !== (q.x <= x)) y = Math.min(y, lerp(p.y, q.y, (x - p.x) / (q.x - p.x))); } return y < 1e8 ? y : bbox(P).y; };

function pattern(c, B, P, path, box, D) {
  c.save(); c.clip(path); const R = i => ((i * 7919 + 13) % 997) / 997, m = Math.min(box.w, box.h);
  const grid = (st, fn) => { let i = 0; for (let y = box.y; y < box.y + box.h + st; y += st) for (let x = box.x + ((i % 2) ? st / 2 : 0), r = i++; x < box.x + box.w + st; x += st) fn(x, y, r + x); };
  switch (B.pat) {
    case 'wool': grid(m * .2, (x, y) => L(c, new Path2D(`M${x} ${y} a${m * .06} ${m * .06} 0 1 1 ${m * .07} ${m * .07}`), '#D5D9E2', 8)); break;
    case 'cow': for (let i = 0; i < 6; i++) { const p = P[(i * 14 + 5) % P.length]; O(c, p.x, p.y, m * (.16 + R(i) * .1), m * (.13 + R(i + 3) * .08), '#4A4250', 0, i); } break;
    case 'stripes': for (let i = 0; i < 3; i++) { const x = D.x + (i - 1) * D.r * .34, y = topAt(P, x); L(c, new Path2D(`M${x} ${y - 10} L${lerp(x, D.x, .2)} ${y + D.r * .28}`), B.patC, 15); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const e = edge(P, D.x, D.y, s > 0 ? .15 + i * .24 : Math.PI - .15 - i * .24); L(c, new Path2D(`M${e.x} ${e.y} L${lerp(e.x, D.x, .22)} ${lerp(e.y, D.y, .16)}`), B.patC, 15); } break;
    case 'feather': grid(m * .2, (x, y) => { if (y > D.y + D.r * .3) L(c, new Path2D(`M${x} ${y} q${m * .05} ${m * .07} ${m * .1} 0`), '#E8D5A6', 8); }); break;
    case 'dots': for (let i = 0; i < 16; i++) O(c, box.x + R(i * 3) * box.w, box.y + R(i * 5 + 1) * box.h, 8 + R(i) * 10, 7 + R(i) * 8, B.patC, 0); break;
    case 'scales': grid(m * .17, (x, y) => { if (y > D.y + D.r * .25) L(c, new Path2D(`M${x} ${y} q${m * .045} ${m * .06} ${m * .09} 0`), B.patC, 8); }); break;
    case 'crust': c.strokeStyle = B.patC; c.lineWidth = m * .16; c.stroke(path); break;
    case 'melon': c.strokeStyle = B.patC; c.lineWidth = m * .24; c.stroke(path); c.strokeStyle = '#E9F7D5'; c.lineWidth = m * .035; { c.save(); c.translate(D.x, D.y); c.scale(.84, .84); c.translate(-D.x, -D.y); c.stroke(path); c.restore(); } for (let i = 0; i < 9; i++) { const a = i * .7, r = D.r * .72; O(c, D.x + Math.cos(a) * r, D.y + Math.sin(a) * r, 7, 11, INK, 0, a); } break;
    case 'prick': grid(m * .22, (x, y) => L(c, new Path2D(`M${x} ${y} l-9 -9 M${x} ${y} l9 -9 M${x} ${y} l0 -13`), 'rgba(43,33,24,.5)', 4)); break;
    case 'holes': for (let i = 0; i < 9; i++) O(c, box.x + R(i * 4 + 2) * box.w, box.y + R(i * 6) * box.h, m * (.04 + R(i) * .05), m * (.035 + R(i) * .045), B.patC, 0); break;
    case 'seeds': grid(m * .19, (x, y) => O(c, x, y, 6, 10, B.patC, 0)); break;
  }
  c.restore();
}
function ears(c, B, P, D, t, k) {   // drawn behind the body, growing with k
  if (k <= 0) return; const col = B.earC, r = D.r, E = a => edge(P, D.x, D.y, a), grow = (p, rot, fn, s = r / 110) => at(c, p.x, p.y, Math.max(.01, k * clamp(s, .55, 1.5)), rot, fn);
  const up = -Math.PI / 2, W = Math.sin(t * 3) * .06;
  switch (B.ears) {
    case 'tri': for (const d of [-1, 1]) grow(E(up + d * .62), d * .45, () => { F(c, 'M-46 26 L0 -62 L46 26Z', col); F(c, 'M-22 14 L0 -34 L22 14Z', '#FF9FB0', 0); }); break;
    case 'side': for (const d of [-1, 1]) grow(E(up + d * 1.25), d * .2 + W * d, () => O(c, d * 30, 4, 48, 23, col, 9, d * .35)); break;
    case 'horns': for (const d of [-1, 1]) { grow(E(up + d * .5), d * .35, () => F(c, 'M-20 20 Q-20 -30 0 -52 Q20 -30 20 20Z', '#FFE6B8')); grow(E(up + d * 1.1), W * d, () => O(c, d * 30, 6, 44, 21, col, 9, d * .3)); } break;
    case 'big': for (const d of [-1, 1]) grow(E(up + d * 1.35), W * 2 * d, () => { F(c, `M${-d * 20} -60 C${d * 60} -130 ${d * 150} -60 ${d * 120} 20 C${d * 100} 90 ${d * 30} 80 ${-d * 20} 50Z`, col); F(c, `M${d * 10} -40 C${d * 60} -80 ${d * 110} -36 ${d * 92} 10 C${d * 76} 50 ${d * 40} 44 ${d * 10} 30Z`, '#FFC4CC', 0); }); break;
    case 'mane': case 'spikes': { const n = B.ears === 'mane' ? 18 : 26, sk = B.ears === 'spikes'; for (let i = 0; i < n; i++) { const a = sk ? up + (i / (n - 1) - .5) * 4.4 : i / n * Math.PI * 2, p = E(a); grow(p, a + Math.PI / 2, () => sk ? F(c, 'M-24 24 L0 -52 L24 24Z', col) : F(c, 'M-40 30 Q-34 -46 0 -50 Q34 -46 40 30Z', col)); } if (!sk) for (const d of [-1, 1]) grow(E(up + d * .6), 0, () => O(c, 0, -20, 26, 26, '#FFCB5E')); break; }
    case 'spikesTop': for (let i = -3; i <= 3; i++) { const p = E(up + i * .3); grow(p, i * .3, () => F(c, 'M-30 24 L0 -48 L30 24Z', col)); } break;
    case 'comb': grow(E(up), W, () => F(c, 'M-50 26 C-74 -20 -40 -50 -24 -20 C-30 -74 26 -74 20 -22 C40 -54 72 -20 48 26Z', col)); break;
    case 'antenna': for (const d of [-1, 1]) grow(E(up + d * .35), d * .3 + W * 2 * d, () => { L(c, 'M0 20 Q10 -20 0 -70', INK, 13); O(c, 0, -80, 21, 21, col); }); break;
    case 'sprout': grow(E(up + .2), W, () => { L(c, 'M0 20 L0 -34', '#5FA94A', 11); F(c, 'M0 -30 Q-50 -30 -54 -70 Q-10 -70 0 -30Z', col, 7); F(c, 'M0 -30 Q50 -36 50 -74 Q6 -72 0 -30Z', col, 7); }); break;
    case 'flower': grow(E(up), W, () => { for (let i = 0; i < 6; i++) at(c, 0, -28, 1, i * 1.047, () => O(c, 0, -26, 14, 20, col, 7)); O(c, 0, -28, 15, 15, '#FFD84D', 7); }); break;
    case 'leaf': grow(E(up), 0, () => F(c, 'M0 20 Q-70 34 -86 -6 Q-50 -16 -38 -14 Q-44 -46 -20 -58 Q-4 -40 0 -26 Q6 -44 24 -56 Q46 -44 38 -14 Q54 -16 86 -6 Q70 34 0 20Z', col)); break;
  }
}
/* o: {face,legs,acc,act,line colour, t0 when parts start} */
function creature(c, B, P, path, box, D, t, o) {
  const k = d => pop((t - d) / .32), r = D.r, act = t > 2.3 ? o.act : null;
  if (B.tail && o.legs) { const e = edge(P, D.x, D.y, .5), q = k(.7), w = Math.sin(t * 5) * 14; if (q > 0) at(c, e.x, e.y, q, 0, () => { L(c, `M-20 0 Q50 30 ${70 + w} -40`, INK, 26); L(c, `M-20 0 Q50 30 ${70 + w} -40`, B.fill, 11); }); }
  ears(c, B, P, D, t, k(.8));
  const feet = [];
  if (o.legs) { const q = ease((t - .6) / .3), run = act === 'late' ? t * 16 : 0; for (const d of box.w > 420 ? [-1.25, -.55, .55, 1.25] : [-1, 1]) { const x = clamp(D.x + d * Math.min(r * .6, box.w * .32), box.x + 24, box.x + box.w - 24), y = bottomAt(P, x), fx = x + (run ? Math.sin(run + d * 2) * 34 : 0), fy = o.ground - (run ? Math.max(0, Math.cos(run + d * 2)) * 30 : 0), yy = lerp(y, fy, q);
      L(c, new Path2D(`M${x} ${y - 14} L${fx} ${yy - 8}`), INK, B.thin ? 13 : 38); if (!B.thin) L(c, new Path2D(`M${x} ${y - 14} L${fx} ${yy - 8}`), o.legC || B.fill, 21); if (q >= 1 && !(o.acc === 'boots' || o.acc === 'skates')) { if (B.thin) L(c, new Path2D(`M${fx - 22} ${yy} L${fx} ${yy - 10} L${fx + 24} ${yy}`), '#FF9A3C', 12); else O(c, fx + 5, yy - 6, 27, 15, o.legC || B.fill, 9); } feet.push({ x: fx, y: yy, s: clamp(100 / r, .7, 1.3) }); } }
  scribble(c, path, box, B.fill, (t - .35) / .5); if (t > .85) pattern(c, B, P, path, box, D);
  if (o.belly) return feet;
  // face
  const f = k(1.2), mood = act === 'snore' ? 'sleep' : act === 'sneeze' ? ((t % 2.4) > 1.9 ? 'joy' : 'dizzy') : act === 'hic' ? ((t % 1.5) < .3 ? 'shock' : 'happy') : act === 'late' ? 'shock' : act === 'float' ? 'shock' : act === 'sing' || act === 'robot' ? 'joy' : act === 'jelly' ? 'dizzy' : 'happy';
  if (f > 0) at(c, D.x, D.y, f * r / 100, 0, () => {
    if (B.pat !== 'none') { c.fillStyle = B.fill; c.globalAlpha *= .8; c.beginPath(); c.ellipse(0, 6, 66, 52, 0, 0, 7); c.fill(); c.globalAlpha /= .8; }
    cheeks(c, 0, 18, 56, 13); if (B.nose === 'muzzle') { O(c, 0, 30, 48, 30, B.noseC, 8); O(c, -16, 24, 5, 7, INK, 0); O(c, 16, 24, 5, 7, INK, 0); }
    eyes(c, 0, -12, 32, 14, mood, t);
    if (B.nose === 'trunk') { const w = Math.sin(t * 2.4) * 10; F(c, new Path2D(`M-19 6 C-22 52 ${-10 + w} 80 ${18 + w} 90 Q${38 + w} 92 ${36 + w} 74 C${18 + w} 68 18 50 19 6`), B.fill); }
    else if (B.nose === 'beak') F(c, mood === 'joy' || mood === 'shock' ? 'M-20 12 L0 2 L20 12 L0 46Z' : 'M-20 12 Q0 0 20 12 L0 36Z', '#FF9A3C');
    else { if (B.nose === 'pink' || B.nose === 'dot') F(c, 'M-9 8 Q0 3 9 8 Q6 18 0 19 Q-6 18 -9 8Z', B.nose === 'pink' ? '#FF8FA0' : INK, 0); if (B.nose === 'nostrils') { O(c, -10, 10, 4, 6, INK, 0); O(c, 10, 10, 4, 6, INK, 0); } mouth(c, 0, B.nose === 'muzzle' ? 40 : 26, 34, mood); if (B.nose === 'fangs' && mood !== 'shock') for (const d of [-1, 1]) F(c, `M${d * 12 - 6} 34 L${d * 12} 50 L${d * 12 + 6} 34Z`, '#fff', 4); }
  });
  if (act === 'sing') at(c, D.x, D.y, r / 100, 0, () => {}); 
  if (o.acc && k(1.75) > 0) { const a = k(1.75), top = topAt(P, D.x), hw = clamp(r * .95, 46, 130); const fr = { x: D.x, top: Math.max(top, box.y) + (['tri', 'comb', 'leaf', 'flower', 'sprout'].includes(B.ears) ? -8 : 0), w: hw, ex: D.x, ey: D.y - r * .12, eg: r * .32, my: D.y + r * .16, ny: D.y + r * .72, feet, t };
    c.save(); c.translate(D.x, fr.top); c.scale(1, a); c.translate(-D.x, -fr.top); accessory(c, o.acc, fr); c.restore(); }
  return feet;
}
function actMotion(act, t) {   // {x,y,r,sx,sy} around the feet
  if (t < 2.3) return {}; const q = ease((t - 2.3) / .4), T = t - 2.3;
  switch (act) { case 'robot': { const s = Math.floor(T * 3) % 4; return { r: [-.09, .05, .1, -.04][s] * q, x: [-22, 0, 22, 0][s] * q }; } case 'late': return { x: Math.sin(T * 1.6) * 110 * q, y: -Math.abs(Math.sin(T * 16)) * 14 * q, r: Math.cos(T * 1.6) * .1 * q }; case 'snore': return { sx: 1 + Math.sin(T * 1.9) * .05 * q, sy: 1 + Math.sin(T * 1.9) * .07 * q };
    case 'sneeze': { const s = t % 2.4; return s < 1.9 ? { sy: 1 + .13 * ease(s / 1.9) * q, r: -.05 * ease(s / 1.9) * q } : { sy: 1 - .2 * Math.sin((s - 1.9) / .5 * Math.PI), r: .13 * Math.sin((s - 1.9) / .5 * Math.PI) }; } case 'hic': { const s = t % 1.5; return s < .3 ? { y: -46 * Math.sin(s / .3 * Math.PI), sy: 1.05 } : {}; }
    case 'sing': return { r: Math.sin(T * 3.4) * .06 * q, sy: 1 + Math.sin(T * 6.8) * .025 }; case 'float': return { y: -(60 + Math.sin(T * 1.6) * 26) * ease(T / 2.2), r: Math.sin(T * 1.1) * .08 * q }; case 'jelly': return { sx: 1 + Math.sin(T * 13) * .06 * q, sy: 1 - Math.sin(T * 13) * .06 * q, r: Math.sin(T * 6.5) * .025 * q }; }
  return {};
}
function actExtras(c, act, D, box, t) { if (t < 2.5) return; const s = clamp(D.r * .5, 34, 70), hx = Math.min(880, box.x + box.w + 30);
  if (act === 'snore') zzz(c, hx, D.y - D.r * .4, s, t); if (act === 'sing' || act === 'robot') { notes(c, hx + 10, D.y, s, t); notes(c, Math.max(110, box.x - 40), D.y, s, t + .7); }
  if (act === 'sneeze' && t % 2.4 > 1.95) { const k = (t % 2.4 - 1.95) / .45; puff(c, D.x, D.y + D.r * .9, D.r * .9, k); }
  if (act === 'late') for (let i = 0; i < 3; i++) L(c, new Path2D(`M${box.x - 60 - i * 14} ${D.y - 50 + i * 56} l-70 0`), INK, 8); }

/* ---- scenes in which the child's open line plays a part. s: {P(u), A(u), k: animal, acc, box, col} ---- */
const tube = (c, s, w, col, u = 1) => { const p = ptsPath(u >= 1 ? s.pts : s.pts.slice(0, Math.max(2, Math.ceil(s.pts.length * u)))); L(c, p, INK, w + 18); L(c, p, col, w); };
const ink = (c, s, w = 20) => crayon(c, ptsPath(s.pts), s.col, w);
const sneaker = (c, x, y, s, col, r = 0) => at(c, x, y, s, r, () => { F(c, 'M-22 -26 L14 -26 Q20 -8 46 -4 Q54 6 48 14 L-22 14Z', col, 8); L(c, 'M-20 14 L48 14', '#fff', 7); });
const under = (s, y) => { const p = ptsPath(s.pts), a = s.pts[0], b = s.pts[s.pts.length - 1]; p.lineTo(b.x, y); p.lineTo(a.x, y); p.closePath(); return p; };
const fade = t => ease((t - .5) / .4), K = (t, d) => pop((t - d) / .32), sway = (t, w = 1, a = 1) => .5 + .5 * a * Math.sin(t * w);
const SCENES = {
  flat: [
    { en: 'walking the tightrope', m: 'הולך על חבל דק', f: 'הולכת על חבל דק', box: [640, 200, 560], draw(c, t, s) { for (const u of [0, 1]) { const p = s.P(u), g = K(t, .6); L(c, new Path2D(`M${p.x} ${p.y} L${p.x} ${lerp(p.y, 930, g)}`), INK, 32); L(c, new Path2D(`M${p.x} ${p.y} L${p.x} ${lerp(p.y, 930, g)}`), '#FFD84D', 15); O(c, p.x, p.y, 20 * g, 20 * g, '#FF6B6B', 8); } ink(c, s);
      const u = clamp(sway(t - 2.6, .7, t > 2.2 ? .8 : 0), .1, .9), p = s.P(u), r = Math.sin(t * 2.3) * .1; at(c, p.x, p.y, K(t, 1.1), r, () => { L(c, 'M-230 -74 L230 -86', INK, 20); L(c, 'M-230 -74 L230 -86', '#C98B52', 8); critter(c, s.k, 0, 0, 1.15, { t, arms: 'side', mood: Math.abs(r) > .07 ? 'shock' : 'happy', acc: s.acc }); }); } },
    { en: 'drying on the washing line', m: 'מתייבש על חבל הכביסה', f: 'מתייבשת על חבל הכביסה', box: [700, 160, 330], draw(c, t, s) { ink(c, s); const sock = (u, col, d) => { const p = s.P(u); at(c, p.x, p.y, K(t, d), Math.sin(t * 2 + u * 9) * .12, () => { F(c, 'M-22 -6 L26 -6 L26 74 Q74 82 70 112 Q60 128 -10 122 Q-24 110 -22 80Z', col); L(c, 'M-20 26 L24 26 M-20 50 L24 50', '#fff', 8); F(c, 'M-10 -20 h16 v34 h-16Z', '#E8C48F', 6); }); }; sock(.08, '#FF6B6B', .7); sock(.28, '#5FC8E8', .9); sock(.8, '#A67CE8', 1.1); sock(.97, '#FF9F45', 1.3);
      const p = s.P(.54); at(c, p.x, p.y + 6, K(t, 1.5), Math.sin(t * 1.9) * .14, () => { critter(c, s.k, 0, 250, 1.35, { t, arms: 'up', mood: 'grumpy', acc: s.acc }); for (const d of [-1, 1]) F(c, `M${d * 118 - 8} 14 h16 v44 h-16Z`, '#E8C48F', 6); }); const q = (t * .8) % 1; if (t > 1.8) at(c, p.x + 30, p.y + 280 + q * 230, .9, 0, () => F(c, 'M0 -16 Q14 6 0 12 Q-14 6 0 -16Z', '#8FD3F5', 5)); } },
    { en: 'who is very, very long', m: 'ארוך מאוד מאוד', f: 'ארוכה מאוד מאוד', box: [560, 200, 600], draw(c, t, s) { const C = KIND[s.k].col, g = K(t, .8), G = s.box.y + s.box.h + 190; for (let i = 0; i < 6; i++) { const p = s.P(.05 + i * .16), w = t > 2.2 ? Math.sin(t * 8 + i * 1.3) * 16 : 0; L(c, new Path2D(`M${p.x} ${p.y + 30} L${p.x + w} ${lerp(p.y + 30, G - 16, g)}`), INK, 40); L(c, new Path2D(`M${p.x} ${p.y + 30} L${p.x + w} ${lerp(p.y + 30, G - 16, g)}`), C, 22); if (g > .9) sneaker(c, p.x + w, G - 12, 1, ['#FF6B6B', '#5FC8E8', '#FFD84D'][i % 3]); }
      const e = s.P(0); L(c, new Path2D(`M${e.x} ${e.y} q-70 -20 -60 ${-90 + Math.sin(t * 9) * 16}`), INK, 34); L(c, new Path2D(`M${e.x} ${e.y} q-70 -20 -60 ${-90 + Math.sin(t * 9) * 16}`), C, 17); if (t > .5) tube(c, s, 108, C, fade(t)); ink(c, s); const p = s.P(1); at(c, p.x + 26, p.y - 50, 1.5 * K(t, 1.3), Math.sin(t * 2) * .06, () => { head(c, s.k, 'joy', t); wear(c, s, t); }); } }
  ],
  up: [
    { en: 'climbing up to get a snack', m: 'מטפס להביא חטיף', f: 'מטפסת להביא חטיף', box: [360, 640, 520], draw(c, t, s) { ink(c, s, 22); const a = s.P(1); at(c, a.x, a.y - 40, K(t, .8), Math.sin(t * 2) * .1, () => { F(c, 'M-90 0 Q-90 -84 0 -86 Q90 -84 90 0Z', '#E8A857'); for (const x of [-46, -10, 34]) O(c, x, -56, 6, 4, '#FFF4DC', 0); F(c, 'M-98 0 q24 26 48 0 t48 0 t48 0 t50 0 L96 -12 L-96 -12Z', '#8AD36F', 7); F(c, 'M-88 16 L88 16 Q88 52 56 52 L-56 52 Q-88 52 -88 16Z', '#C9784A'); });
      const u = t < 2.2 ? .18 : .18 + .55 * (((t - 2.2) * .16) % 1), p = s.P(u); at(c, p.x, p.y + 110, K(t, 1.4), Math.sin(t * 6) * .07, () => critter(c, s.k, 0, 0, 1.2, { t, arms: 'up', mood: 'joy', acc: s.acc })); } },
    { en: 'who forgot to stop growing', m: 'ששכח להפסיק לגדול', f: 'ששכחה להפסיק לגדול', box: [360, 480, 440], draw(c, t, s) { const C = KIND[s.k].col, a = s.P(0), g = K(t, .7); at(c, a.x, a.y + 190, g * 1.5, 0, () => { for (const d of [-1, 1]) O(c, d * 40, -4, 32, 17, C); F(c, 'M-74 -8 C-96 -90 -50 -130 0 -130 C50 -130 96 -90 74 -8 Q0 14 -74 -8Z', C); F(c, 'M-44 -12 C-56 -66 -30 -92 0 -92 C30 -92 56 -66 44 -12 Q0 2 -44 -12Z', KIND[s.k].lt, 0); }); if (t > .5) tube(c, s, 80, C, fade(t)); ink(c, s);
      const n = 4; if (t > 1.8) for (let i = 0; i < n; i++) { const p = s.P(.2 + i * .2), r = s.A(.2 + i * .2) + Math.PI / 2; at(c, p.x, p.y, K(t, 1.8 + i * .12), r, () => { F(c, 'M-46 -14 h92 v28 h-92Z', ['#FF6B6B', '#5FC8E8', '#FFD84D', '#A67CE8'][i], 8); }); } const b = s.P(1); at(c, b.x, b.y - 34, 1.4 * K(t, 1.2), Math.sin(t * 1.6) * .12, () => { head(c, s.k, 'shock', t); wear(c, s, t); }); } }
  ],
  arch: [
    { half: ['caterpillar', 'זחל'], box: [620, 380, 560], draw(c, t, s) { const C = KIND[s.k].col; for (let i = 0; i < 6; i++) { const p = s.P(.06 + i * .175), a = s.A(.06 + i * .175) + Math.PI / 2; at(c, p.x, p.y, K(t, .7 + i * .08), a - Math.PI / 2 + Math.sin(t * 7 + i) * .12, () => { L(c, 'M0 30 L0 86', INK, 20); sneaker(c, 0, 92, .82, ['#FF6B6B', '#5FC8E8', '#FFD84D'][i % 3]); }); } if (t > .5) for (let i = 0; i <= 8; i++) { const p = s.P(i / 8.6); O(c, p.x, p.y + Math.sin(t * 5 - i) * (t > 2 ? 9 : 0), 58 * K(t, .5 + i * .05), 56 * K(t, .5 + i * .05), i % 2 ? KIND[s.k].lt : C); } ink(c, s); const p = s.P(1); at(c, p.x, p.y - 20, 1.55 * K(t, 1.4), Math.sin(t * 2) * .08, () => { head(c, s.k, 'joy', t); wear(c, s, t); }); } },
    { en: 'surfing on a whale', m: 'גולש על לווייתן', f: 'גולשת על לווייתן', box: [600, 330, 560], draw(c, t, s) { const y = s.P(0).y + 90, yy = Math.sin(t * 2) * 10; c.save(); c.translate(0, yy); if (t > .4) { const p = under(s, y); scribble(c, p, { x: s.box.x, y: s.box.y, w: s.box.w, h: s.box.h + 100 }, '#7DB4E8', (t - .4) / .4); L(c, p, INK, 9); } ink(c, s); const a = s.P(.86); at(c, a.x + 40, y - 70, K(t, .9), Math.sin(t * 4) * .2, () => F(c, 'M-20 20 Q50 10 60 -50 Q90 -90 70 -20 Q120 -50 120 -20 Q80 50 -20 40Z', '#7DB4E8')); const q = s.P(.18); at(c, q.x + 46, y - 112, K(t, 1), 0, () => { eyes(c, 40, 0, 40, 14, 'joy', t); mouth(c, 40, 26, 50, 'happy'); });
      const m = s.P(.5), h = t > 2 ? 110 + Math.sin(t * 5) * 22 : 0; if (h) { for (const d of [-1, 0, 1]) { L(c, new Path2D(`M${m.x} ${m.y} Q${m.x + d * 20} ${m.y - h} ${m.x + d * 66} ${m.y - h + 20}`), '#8FD3F5', 24); } } at(c, m.x, m.y - h, K(t, 1.5), Math.sin(t * 3) * .12, () => critter(c, s.k, 0, 0, 1.05, { t, arms: 'side', mood: 'joy', acc: s.acc })); c.restore(); F(c, `M-1320 ${y - 16} q60 -40 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 L2400 1500 L-1320 1500Z`, '#9ADCF5'); } },
    { en: 'jumping over the moon', m: 'קופץ מעל הירח', f: 'קופצת מעל הירח', box: [640, 400, 560], draw(c, t, s) { ink(c, s); at(c, s.box.x + s.box.w / 2, s.P(0).y - 40, 1.5 * K(t, .7), 0, () => { O(c, 0, 0, 96, 96, '#FFF0B3'); O(c, -40, -36, 14, 12, '#EBD27C', 0); O(c, 44, 40, 18, 15, '#EBD27C', 0); O(c, 50, -44, 9, 8, '#EBD27C', 0); at(c, 0, 0, 1.1, 0, () => { cheeks(c, 0, 16, 48, 11); eyes(c, 0, -8, 28, 11, t > 2.2 ? 'shock' : 'sleep', t); mouth(c, 0, 24, 28, t > 2.2 ? 'shock' : 'happy'); }); }); const u = t < 2 ? .02 : ((t - 2) * .42) % 1, p = s.P(u); at(c, p.x, p.y, K(t, 1.2), (u - .5) * 1.6, () => critter(c, s.k, 0, 20, 1.05, { t, arms: 'up', mood: 'joy', acc: s.acc })); } }
  ],
  bowl: [
    { en: 'snoring in a hammock', m: 'נוחר בערסל', f: 'נוחרת בערסל', box: [600, 260, 470], draw(c, t, s) { for (const u of [0, 1]) { const p = s.P(u), g = K(t, .5); at(c, p.x + (u ? 26 : -26), 930, [1, g], 0, () => { F(c, `M-30 0 L-22 ${p.y - 1000} L22 ${p.y - 1000} L30 0Z`, '#B9794A'); F(c, `M-120 ${p.y - 960} C-170 ${p.y - 1070} -70 ${p.y - 1130} -40 ${p.y - 1090} C-10 ${p.y - 1170} 110 ${p.y - 1130} 90 ${p.y - 1070} C160 ${p.y - 1040} 110 ${p.y - 950} 60 ${p.y - 970} Q-40 ${p.y - 920} -120 ${p.y - 960}Z`, '#8AD36F'); }); }
      const w = Math.sin(t * 1.4) * 14, m = s.P(.5); c.save(); c.translate(w, 0); const p = ptsPath(s.pts, true); at(c, m.x - 90, m.y + 6, K(t, 1.2), 0, () => critter(c, s.k, -30, -s.box.h * .2, 1.3, { t, mood: 'sleep', r: 1.2, acc: s.acc })); if (t > .4) { c.save(); c.beginPath(); c.rect(-500, m.y - s.box.h * .42, 2000, 900); c.clip(); scribble(c, p, s.box, '#FF9FB0', (t - .4) / .4); L(c, p, INK, 8); c.restore(); } c.restore(); ink(c, s); if (t > 2) zzz(c, m.x + 150, m.y - 170, 70, t); } },
    { en: 'having a very bubbly bath', m: 'באמבטיה עם המון קצף', f: 'באמבטיה עם המון קצף', box: [560, 330, 600], draw(c, t, s) { const m = s.P(.5), y = Math.min(s.P(0).y, s.P(1).y), cx = s.box.x + s.box.w / 2; at(c, cx, y + 130, K(t, 1.1), Math.sin(t * 2) * .05, () => critter(c, s.k, 0, 0, 1.55, { t, arms: 'up', mood: 'joy', acc: s.acc })); if (t > .4) { const p = ptsPath(s.pts, true); scribble(c, p, s.box, '#CFF0FB', (t - .4) / .4); L(c, p, INK, 9); for (const d of [-1, 1]) { const q = s.P(.5 + d * .13); O(c, q.x, q.y + 16, 26, 22, '#FFD84D'); }; } ink(c, s);
      for (let i = 0; i < 9; i++) O(c, lerp(s.P(0).x, s.P(1).x, i / 8), y + 4 + (i % 2) * 14, 44 * K(t, .8 + i * .05), 38 * K(t, .8 + i * .05), '#fff', 7); if (t > 1.8) for (let i = 0; i < 6; i++) { const k = (t * .28 + i / 6) % 1; c.save(); c.globalAlpha = 1 - k; O(c, cx + Math.sin(i * 5 + t) * s.box.w * .5, y - k * 380, 12 + i * 4, 12 + i * 4, 'rgba(190,235,255,.6)', 5); c.restore(); } } },
    { en: 'at the skate park', m: 'בפארק הסקייטבורד', f: 'בפארק הסקייטבורד', box: [680, 360, 560], draw(c, t, s) { if (t > .4) { const a = s.P(0), b = s.P(1), p = ptsPath(s.pts); p.lineTo(b.x + 70, b.y); p.lineTo(b.x + 70, 900); p.lineTo(a.x - 70, 900); p.lineTo(a.x - 70, a.y); p.closePath(); c.save(); c.globalAlpha *= fade(t); F(c, p, '#E5D8F7'); c.restore(); } ink(c, s, 24); const u = t < 2 ? .5 : .5 + .44 * Math.sin((t - 2) * 2), p = s.P(u), r = s.A(u); at(c, p.x, p.y, K(t, 1.1), r, () => { for (const x of [-46, 46]) O(c, x, -14, 13, 13, '#5B5563', 7); L(c, 'M-88 -46 Q-70 -32 -54 -32 L54 -32 Q70 -32 88 -46', INK, 24); L(c, 'M-88 -46 Q-70 -32 -54 -32 L54 -32 Q70 -32 88 -46', '#FF6B6B', 10); critter(c, s.k, 0, -38, 1.1, { t, arms: 'side', mood: Math.abs(u - .5) > .3 ? 'shock' : 'joy', acc: s.acc }); }); } }
  ],
  zigzag: [
    { en: 'skiing with no brakes', m: 'גולש סקי בלי בלמים', f: 'גולשת סקי בלי בלמים', box: [720, 380, 560], draw(c, t, s) { if (t > .4) { const p = under(s, 900); c.save(); c.globalAlpha *= fade(t); F(c, p, '#CFE6F7'); c.restore(); } ink(c, s, 26); for (const [x, y] of [[160, 860], [840, 850], [520, 870]]) at(c, x, y, K(t, .9), 0, () => { F(c, 'M-14 0 h28 v30 h-28Z', '#B9794A', 7); F(c, 'M0 -110 L52 6 L-52 6Z', '#6DBB8C'); }); const u = t < 2 ? .04 : ((t - 2) * .2) % 1, p = s.P(u), r = clamp(s.A(u), -.8, .8); at(c, p.x, p.y - 10, K(t, 1.2), r, () => { L(c, 'M-80 -4 L74 -4 Q92 -6 96 -22', INK, 20); L(c, 'M-80 -4 L74 -4 Q92 -6 96 -22', '#FF6B6B', 8); critter(c, s.k, 0, -10, 1.05, { t, arms: 'up', mood: 'shock', acc: s.acc }); }); } },
    { en: 'who woke up with this hair', hair: 1, m: 'שקם עם השיער הזה', f: 'שקמה עם השיער הזה', box: [480, 230, 330], draw(c, t, s) { bigHead(c, t, s, '#FFB03A'); } }
  ],
  wave: [
    { half: ['snake', 'נחש'], box: [660, 260, 580], draw(c, t, s) { const C = KIND[s.k].col, G = s.box.y + s.box.h + 130; for (let i = 0; i < 5; i++) { const p = s.P(.06 + i * .2), w = t > 2.2 ? Math.sin(t * 9 + i * 1.4) * 18 : 0, g = K(t, .8); L(c, new Path2D(`M${p.x} ${p.y + 20} L${p.x + w} ${lerp(p.y + 20, G - 20, g)}`), INK, 16); if (g > .9) sneaker(c, p.x + w, G - 14, 1.05, ['#FF6B6B', '#5FC8E8', '#FFD84D'][i % 3]); } if (t > .5) { tube(c, s, 74, C, fade(t)); for (let i = 0; i < 9; i++) { const p = s.P(.06 + i * .1); O(c, p.x, p.y, 15 * K(t, 1), 15 * K(t, 1), KIND[s.k].lt, 0); } } ink(c, s, 16); const p = s.P(1); at(c, p.x + 20, p.y - 40, 1.4 * K(t, 1.3), Math.sin(t * 2.4) * .1, () => { head(c, s.k, 'joy', t); wear(c, s, t); }); } },
    { en: 'sailing in a bathtub', m: 'שט בתוך אמבטיה', f: 'שטה בתוך אמבטיה', box: [780, 200, 660], draw(c, t, s) { const u = clamp(sway(t - 2, .6, t > 2 ? .8 : 0), .08, .92), p = s.P(u), r = clamp(s.A(u) * .6, -.4, .4); at(c, p.x, p.y + 20, 1.1 * K(t, 1), r, () => { critter(c, s.k, 0, -20, 1.3, { t, arms: 'side', mood: 'joy', acc: s.acc }); L(c, 'M112 -90 L112 -270', INK, 15); F(c, 'M112 -268 L200 -230 L112 -190Z', '#FF6B6B'); F(c, 'M-150 -104 L150 -104 Q142 10 84 20 L-84 20 Q-142 10 -150 -104Z', '#fff'); L(c, 'M-164 -104 L164 -104', INK, 26); L(c, 'M-164 -104 L164 -104', '#CFF0FB', 10); }); if (t > .4) { const q = under(s, 1000); c.save(); c.globalAlpha *= fade(t) * .92; F(c, q, '#8FD3F5', 0); c.restore(); } ink(c, s, 24); at(c, s.P(.2).x, 850, .9 * K(t, 1.4), Math.sin(t * 2) * .2, () => { F(c, 'M-60 0 Q0 -50 60 0 L92 -28 L92 28 L60 0 Q0 50 -60 0Z', '#FF9F45'); eyes(c, -26, -6, 0, 9, 'shock'); }); } }
  ],
  spiral: [
    { half: ['snail', 'חילזון'], box: [430, 430, 470], draw(c, t, s) { const b = s.box, y = b.y + b.h, x1 = b.x + b.w, C = KIND[s.k].col, g = fade(t); c.save(); c.globalAlpha *= g; F(c, new Path2D(`M${b.x - 110} ${y + 70} Q${b.x} ${y - 20} ${x1 - 60} ${y - 10} Q${x1 + 20} ${y - 60} ${x1 + 40} ${y - 190} L${x1 + 150} ${y - 190} Q${x1 + 170} ${y + 80} ${x1 + 20} ${y + 84} L${b.x - 90} ${y + 84} Q${b.x - 130} ${y + 84} ${b.x - 110} ${y + 70}Z`), C); O(c, b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 16, b.h / 2 + 16, '#FFD0E0'); c.restore(); ink(c, s, 26); at(c, x1 + 96, y - 240, 1.45 * K(t, 1.2), Math.sin(t * 2) * .07, () => { head(c, s.k, 'happy', t); wear(c, s, t); }); } },
    { en: 'holding the biggest lollipop ever', m: 'מחזיק את הסוכרייה הכי גדולה בעולם', f: 'מחזיקה את הסוכרייה הכי גדולה בעולם', box: [400, 400, 370], draw(c, t, s) { const b = s.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.max(b.w, b.h) / 2 + 26; at(c, cx, 930, 1, Math.sin(t * 1.5) * .05, () => { c.translate(-cx, -930); L(c, new Path2D(`M${cx} ${cy} L${cx} 930`), INK, 32); L(c, new Path2D(`M${cx} ${cy} L${cx} 930`), '#fff', 15); O(c, cx, cy, r * K(t, .5), r * K(t, .5), '#FFE2EC'); ink(c, s, 34); shine(c, cx - r * .5, cy - r * .55, 34, 18, -.7, .8); }); at(c, cx + 118, 940, K(t, 1.2), 0, () => critter(c, s.k, 0, 0, 1.45, { t, arms: 'side', mood: 'joy', acc: s.acc })); } }
  ],
  tangle: [
    { en: 'eating ALL the spaghetti', m: 'אוכל את כל הספגטי', f: 'אוכלת את כל הספגטי', box: [440, 230, 610], draw(c, t, s) { const b = s.box, cx = b.x + b.w / 2; at(c, cx, b.y + 60, K(t, 1), Math.sin(t * 3) * .04, () => critter(c, s.k, 0, 60, 1.9, { t, arms: 'side', mood: t % 1.4 < .7 ? 'joy' : 'shock', acc: s.acc, legs: false })); if (t > .4) at(c, cx, b.y + b.h - 10, K(t, .5), 0, () => { F(c, 'M-330 -60 Q-300 90 -120 100 L120 100 Q300 90 330 -60 Q0 0 -330 -60Z', '#5FC8E8'); L(c, 'M-250 20 Q0 80 250 20', '#fff', 14); }); const p = ptsPath(s.pts); L(c, p, INK, 34); ink(c, s, 24); for (const [u, d] of [[.25, 1.3], [.55, 1.45], [.8, 1.6]]) { const q = s.P(u); at(c, q.x, q.y, K(t, d), 0, () => { O(c, 0, 0, 34, 32, '#A8593B'); shine(c, -10, -12, 9, 5); }); } } },
    { en: 'who forgot to brush', hair: 1, m: 'ששכח להסתרק', f: 'ששכחה להסתרק', box: [480, 260, 330], draw(c, t, s) { bigHead(c, t, s, '#C9763B', 1); } }
  ],
  loop: [
    { en: 'on a roller coaster', m: 'ברכבת הרים', f: 'ברכבת הרים', box: [720, 440, 480], draw(c, t, s) { for (let i = 0; i < 6; i++) { const p = s.P(.05 + i * .18); c.save(); c.globalAlpha *= .8 * fade(t); L(c, new Path2D(`M${p.x} ${p.y} L${p.x} 930`), '#C9B8A0', 11); c.restore(); } ink(c, s, 28); const u = t < 2 ? .04 : ((t - 2) * .24) % 1, p = s.P(u), dir = s.P(1).x >= s.P(0).x ? 1 : -1, r = s.A(u) + (dir < 0 ? Math.PI : 0); at(c, p.x, p.y, K(t, 1.1), r, () => { critter(c, s.k, 0, -20, .95, { t, arms: 'up', mood: u > .3 && u < .7 ? 'shock' : 'joy', acc: s.acc }); F(c, 'M-84 -72 L84 -72 Q92 -20 66 -12 L-66 -12 Q-92 -20 -84 -72Z', '#FF6B6B'); for (const x of [-44, 44]) O(c, x, -10, 17, 17, '#FFD84D', 8); }); } },
    { en: 'flying a very confused kite', m: 'מעיף עפיפון מבולבל', f: 'מעיפה עפיפון מבולבל', box: [520, 440, 470], draw(c, t, s) { const lo = s.P(0).y > s.P(1).y ? 0 : 1, a = s.P(lo), b = s.P(1 - lo); ink(c, s, 15); at(c, b.x, b.y - 60, K(t, .8), Math.sin(t * 2.4) * .3, () => { F(c, 'M0 -120 L92 -10 L0 130 L-92 -10Z', '#FFD84D'); F(c, 'M0 -114 L86 -10 L0 -10Z', '#FF6B6B', 0); L(c, 'M0 -120 L0 130 M-92 -10 L92 -10', INK, 6); cheeks(c, 0, 22, 46, 10); eyes(c, 0, 0, 28, 14, 'dizzy', t); mouth(c, 0, 34, 28, 'dizzy'); }); at(c, a.x + 70, a.y + 170, K(t, 1.2), Math.sin(t * 3) * .05, () => critter(c, s.k, 0, 0, 1.2, { t, arms: 'up', mood: 'shock', acc: s.acc })); } }
  ]
};
const wear = (c, s, t) => { const k = K(t, 1.9); if (k <= 0) return; const fr = s.k === 'frog'; c.save(); c.translate(0, -50); c.scale(k, k); c.translate(0, 50); accessory(c, s.acc, { x: 0, top: fr ? -76 : -58, w: 74, ey: fr ? -52 : -8, eg: fr ? 38 : 30, my: 20, ny: 64, t }); c.restore(); };
function bigHead(c, t, s, hair) { const b = s.box, cx = b.x + b.w / 2, y = b.y + b.h, z = clamp(b.w / 160, 1.9, 3.1), w = Math.sin(t * 2) * .04; at(c, cx, 960, 1, t > 2.2 ? w : 0, () => { c.translate(-cx, -960); at(c, cx, y + 60 * z + 170, z * .9 * K(t, .5), 0, () => { F(c, 'M-60 60 C-60 -10 -30 -60 0 -60 C30 -60 60 -10 60 60Z', KIND[s.k].col, 6); }); at(c, cx, y + 50 * z, z * K(t, .5), 0, () => head(c, s.k, t > 2.6 && t % 3 < 1.2 ? 'shock' : 'grumpy', t));
  const p = ptsPath(s.pts); if (t > .7) { c.save(); c.globalAlpha *= fade(t); L(c, p, INK, 46); L(c, p, hair, 30); c.restore(); } ink(c, s, 20); at(c, cx, y + 50 * z, z, 0, () => wear(c, s, t)); }); }

/* put the line where the picture needs it: fit into w x h, centred on (500, cy) */
function fit(P, w, h, cy) { const b = bbox(P), k = clamp(Math.min(w / (b.w || 1), h / (b.h || 1)), .4, 3.2), x = b.x + b.w / 2, y = b.y + b.h / 2; return P.map(p => ({ x: 500 + (p.x - x) * k, y: cy + (p.y - y) * k })); }
const pick = (A, last, R) => { let B = A.filter(x => !last.includes(x)); if (!B.length) B = A.filter(x => x !== last[last.length - 1]); const L = B.length ? B : A; return L[Math.floor(R() * L.length)]; };
const memo = { body: [], acc: [], act: [], scene: [], kind: [] };   // so the same joke doesn't come twice in a row
const take = (key, A, keep, R) => { const v = pick(A, memo[key], R); memo[key].push(v); while (memo[key].length > Math.min(keep, A.length + 6)) memo[key].shift(); return v; };
const moveLine = (raw, P, t) => { const k = ease(t / .4); return raw.map((p, i) => ({ x: lerp(p.x, P[i].x, k), y: lerp(p.y, P[i].y, k) })); };
const about = (c, x, y, m, fn) => { c.save(); c.translate(x + (m.x || 0), y + (m.y || 0)); c.rotate(m.r || 0); c.scale(m.sx || 1, m.sy || 1); c.translate(-x, -y); fn(); c.restore(); };
const floor = (c, y, t) => { c.save(); c.globalAlpha *= ease((t - .5) / .4) * .9; O(c, 500, y + 6, 300, 20, 'rgba(43,33,24,.13)', 0); c.restore(); };

/* raw = points on the 1000 page. Returns {cap:{en,he}, fam, draw(c,t)} */
export function makeSilly(raw, col, R = Math.random, force = {}) {
  let { fam, P } = classify(raw); if (force.fam && force.P) { fam = force.fam; P = force.P; }
  if (POOL[fam]) {
    const id = force.body || take('body', POOL[fam], 4, R), acc = force.acc || take('acc', Object.keys(ACC), 6, R), act = force.act || take('act', Object.keys(ACT), 5, R), B = BODY[id], g = B.n[2] === 'f' ? 2 : 1;
    const Q = fit(P, fam === 'tall' ? 360 : 500, 430, 500), box = bbox(Q), D = deepest(Q), ground = box.y + box.h + 84, path = ptsPath([...Q, Q[0]], true);
    return { fam, id, cap: { en: `${an(B.n[0])} with ${ACC[acc][0]}, ${ACT[act][0]}`, he: `${B.n[1]} עם ${ACC[acc][1]}, ${ACT[act][g]}` },
      draw(c, t) { if (t < .4) return crayon(c, ptsPath(moveLine(P, Q, t)), col, 22); floor(c, ground, t); about(c, D.x, ground, actMotion(act, t), () => { if (B.rain && t > 1) for (let i = 0; i < 5; i++) { const k = (t * .9 + i * .21) % 1; L(c, new Path2D(`M${box.x + box.w * (i + .5) / 5} ${box.y + box.h + k * 70} l-4 20`), '#8FD3F5', 9); } creature(c, B, Q, path, box, D, t, { legs: true, acc, act, ground }); crayon(c, path, col, 20); if (['boots', 'skates'].includes(acc)) return; }); actExtras(c, act, D, box, t); } };
  }
  const S = force.scene != null ? SCENES[fam][force.scene] : take('scene', SCENES[fam], 6, R), k = force.kind || take('kind', Object.keys(NAME), 7, R), acc = force.acc || take('acc', S.hair ? ['shades', 'tash', 'phones', 'bow', 'snorkel'] : WEAR, 5, R), n = NAME[k];
  if ((fam === 'up' ? P[0].y < P[N - 1].y : fam !== 'spiral' && fam !== 'loop' && fam !== 'tangle' && P[0].x > P[N - 1].x)) P = [...P].reverse();
  const Q = fit(P, ...S.box), U = u => clamp(u, 0, 1) * (N - 1), s = { pts: Q, k, acc, col, box: bbox(Q), P(u) { const q = U(u), i = Math.min(N - 2, Math.floor(q)), f = q - i; return { x: lerp(Q[i].x, Q[i + 1].x, f), y: lerp(Q[i].y, Q[i + 1].y, f) }; }, A(u) { const i = Math.round(U(u)), a = Q[Math.max(0, i - 2)], b = Q[Math.min(N - 1, i + 2)]; return Math.atan2(b.y - a.y, b.x - a.x); } };
  const cap = S.half ? { en: `Half ${n[0]}, half ${S.half[0]}, with ${ACC[acc][0]}`, he: `חצי ${n[1]}, חצי ${S.half[1]}, עם ${ACC[acc][1]}` } : { en: `${an(n[0])} with ${ACC[acc][0]}, ${S.en}`, he: `${n[1]} עם ${ACC[acc][1]}, ${n[2] === 'f' ? S.f : S.m}` };
  return { fam, id: k, cap, draw(c, t) { if (t < .4) return crayon(c, ptsPath(moveLine(P, Q, t)), col, 22); S.draw(c, t, s); } };
}

/* any line -> a closed shape (for two players: one doodle is the body, the other the head) */
function toShape(raw) { const { P, closed } = classify(raw); if (closed) return P; const b = bbox(P), d = Math.hypot(b.w, b.h); if (area(P) > d * d * .12 && crossings(P).length < 2) return resample([...P, P[0]]);
  const H = area(hull(P)) > d * d * .16 ? hull(P) : null; if (H) return smooth(resample([...H, H[0]]), 3); const w = d * .17, A = [], Z = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 2)], q = P[Math.min(N - 1, i + 2)], l = dist(a, q) || 1, nx = -(q.y - a.y) / l * w, ny = (q.x - a.x) / l * w; A.push({ x: p.x + nx, y: p.y + ny }); Z.unshift({ x: p.x - nx, y: p.y - ny }); }); return smooth(resample([...A, ...Z, A[0]]), 3); }
export function makeDuo(rawA, rawB, colA, colB, R = Math.random) {
  const ids = Object.keys(BODY).filter(x => x !== 'cloud'), a = take('body', ids, 5, R), b = take('body', ids, 5, R), acc = take('acc', Object.keys(ACC).filter(x => x !== 'boots' && x !== 'skates' && x !== 'bow'), 5, R), act = take('act', ['robot', 'late', 'hic', 'sing', 'jelly', 'float'], 4, R);
  const A = BODY[a], B = BODY[b], bodyP = fit(toShape(rawA), 430, 290, 650), bb = bbox(bodyP), nx = bb.x + bb.w / 2, ty = topAt(bodyP, nx), hp0 = fit(toShape(rawB), 330, 270, 0), hb = bbox(hp0), hd0 = deepest(hp0), lift = ty - bottomAt(hp0, hd0.x) + 34, headP = hp0.map(p => ({ x: p.x + nx - hd0.x, y: p.y + lift })), hB = bbox(headP), D = deepest(headP), BD = deepest(bodyP), ground = bb.y + bb.h + 74;
  const pa = ptsPath([...bodyP, bodyP[0]], true), pb = ptsPath([...headP, headP[0]], true), sa = resample(rawA), sb = resample(rawB);
  return { fam: 'duo', id: a + '+' + b, cap: { en: `Half ${A.n[0].replace(/^.* of /, '')}, half ${B.n[0].replace(/^.* of /, '')}, ${ACT[act][0]}`, he: `חצי ${A.n[1].replace('חתיכת ', '')}, חצי ${B.n[1].replace('חתיכת ', '')}, ${ACT[act][1]}` },
    draw(c, t) { if (t < .4) { crayon(c, ptsPath(moveLine(sa, resample(bodyP), t)), colA, 22); crayon(c, ptsPath(moveLine(sb, resample(headP), t)), colB, 22); return; } floor(c, ground, t);
      about(c, nx, ground, actMotion(act, t), () => { creature(c, A, bodyP, pa, bb, BD, t, { legs: true, belly: true, ground, act }); crayon(c, pa, colA, 20); at(c, nx, ty, 1, Math.sin(t * 2.2) * (t > 2 ? .07 : 0), () => { c.translate(-nx, -ty); creature(c, B, headP, pb, hB, D, t, { acc, act }); crayon(c, pb, colB, 20); }); }); actExtras(c, act, D, hB, t); } };
}
