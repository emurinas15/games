/* Which hand is which (31 Dec 2026; first made for Finish the Picture, Edgar: "when the crayon passes the midline it goes crazy").
   When an arm crosses the body, the tracker sometimes swaps left and right, puts both hands on one spot, or loses one for a moment.
   Every hand keeps its own path: a swap is swapped back, a sudden jump is ignored until it proves to be real.
     mem   an empty object per player, kept between calls
     hands [{id:'L'|'R', x, y}] as the tracker says      S = the player's shoulder width, same units      now = seconds
     o.fast  how fast a real hand may start moving (shoulder widths per second): higher = follows sudden moves sooner
   Call once per new camera picture. */
export function tidyHands(mem, hands, S, now, o = {}) {
  const fast = o.fast || 7, c = { L: hands.find(h => h.id === 'L'), R: hands.find(h => h.id === 'R') }, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fresh = h => h && now - h.t < .9,
    pred = h => { const d = Math.min(.1, now - h.t); return { x: h.x + h.vx * d, y: h.y + h.vy * d }; }, out = [];
  if (c.L && c.R && fresh(mem.L) && fresh(mem.R)) {
    const l = pred(mem.L), r = pred(mem.R), same = D(c.L, l) + D(c.R, r), swap = D(c.L, r) + D(c.R, l);
    if (swap < same * .7 && same - swap > S * .3) { mem.sw = mem.sw || now; if (now - mem.sw > 1.3 && D(c.L, c.R) > S * .8) { mem.sw = 0; mem.L = mem.R = null; } else [c.L, c.R] = [c.R, c.L]; } else mem.sw = 0;
  }
  else if (!c.L !== !c.R && fresh(mem.L) && fresh(mem.R)) {   // only one hand seen, and it is where the OTHER one was: it's the other one
    const id = c.L ? 'L' : 'R', oid = id === 'L' ? 'R' : 'L', own = D(c[id], pred(mem[id]));
    if (own > S * .4 && D(c[id], pred(mem[oid])) < own * .4) { c[oid] = c[id]; c[id] = undefined; }
  }
  // a hand that rests where it was: if the other one suddenly lands on it, that's a mistake (a real clap moves both)
  const rests = {}; for (const id of ['L', 'R']) rests[id] = !!(c[id] && fresh(mem[id]) && D(c[id], mem[id]) < S * .16);
  for (const id of ['L', 'R']) {
    const oid = id === 'L' ? 'R' : 'L', q = c[id], other = c[oid], h = mem[id];
    if (!q) { if (h) h.bad = 0; if (h && now - h.t < (o.keep || .6)) out.push({ id, x: h.x, y: h.y }); continue; }
    if (!fresh(h)) { mem[id] = { x: q.x, y: q.y, vx: 0, vy: 0, t: now, bad: 0 }; out.push({ id, x: q.x, y: q.y }); continue; }
    const dt = Math.max(.01, now - h.t), d = D(q, pred(h)), stuck = other && rests[oid] && D(q, other) < S * .24 && d > S * .38, jump = stuck || d > S * (.4 + fast * Math.min(dt, .12));
    if (jump) { if (!h.bad || Math.hypot(q.x - h.bx, q.y - h.by) > S * .5) h.bad = now; h.bx = q.x; h.by = q.y; if (now - h.bad < (stuck ? .7 : .17)) { out.push({ id, x: h.x, y: h.y }); continue; } h.vx = h.vy = 0; }
    else { h.vx = h.vx * .5 + (q.x - h.x) / dt * .5; h.vy = h.vy * .5 + (q.y - h.y) / dt * .5; }
    h.x = q.x; h.y = q.y; h.t = now; h.bad = 0; out.push({ id, x: q.x, y: q.y });
  }
  return out;
}
