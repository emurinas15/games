/* Bamboo Physio game music: one core melody, arranged in a different style per game.
   32-bar form built from the 4-bar core: A A2 B B2 A3 A2 B end.
   Pure data/functions (no browser APIs) so the note list can be computed anywhere. */

const _ = null;
export const CORE = {
  mel: [76,_,79,76,72,_,74,76, 81,_,79,76,72,_,_,_, 77,_,81,77,72,_,74,77, 79,_,77,74,71,_,74,_],
  ch: [[60,64,67],[57,60,64],[53,57,60],[55,59,62]],
  root: [48,45,41,43]
};
const PLAN = ['A','A2','B','B2','A3','A2','B','end'];
const SCALE = [0,2,4,5,7,9,11];
function scaleStep(m, dir) { // next note of C major up (+1) or down (-1)
  let n = m + dir; while (!SCALE.includes(((n % 12) + 12) % 12)) n += dir; return n;
}
function fill(mel) { // add passing notes into the gaps -> busier variation
  const out = [...mel];
  for (let i = 1; i < out.length; i++) if (out[i] == null && i % 2 === 1) {
    const prev = out[i - 1], next = mel.slice(i + 1).find(x => x != null);
    if (prev != null && next != null && prev !== next) out[i] = scaleStep(prev, next > prev ? 1 : -1);
  }
  return out;
}
function section(name) {
  const c = CORE, tr = (a, k) => a.map(x => x == null ? x : x + k);
  switch (name) {
    case 'A2': return { mel: fill(c.mel), ch: c.ch, root: c.root };
    case 'B': return { mel: tr(c.mel, 5), ch: c.ch.map(x => tr(x, 5)), root: tr(c.root, 5) };
    case 'B2': return { mel: fill(tr(c.mel, 5)), ch: c.ch.map(x => tr(x, 5)), root: tr(c.root, 5) };
    case 'A3': return { mel: c.mel.map((x, i) => x != null && i % 4 === 0 ? x + 12 : x), ch: c.ch, root: c.root };
    case 'end': return { mel: [...c.mel.slice(0, 24), 72,_,_,_,_,_,_,_], ch: [...c.ch.slice(0, 3), [60,64,67]], root: [...c.root.slice(0, 3), 48] };
    default: return c;
  }
}
const SECTIONS = PLAN.map(section);
const minor = m => { const pc = ((m % 12) + 12) % 12; return (pc === 4 || pc === 9 || pc === 11) ? m - 1 : m; }; // C major -> C minor

/* styles: tempo + how each step is played. Events: [instrument, midi, volume, length(s), reverb] */
const DRUMS_TEEN = 1.25;
export const STYLES = {
  /* Marble Plate: elegant baroque — harpsichord melody over a mellow cello */
  baroque: { bpm: 92, play(s) {
    const { mel, ch, root, i } = at(s), ev = [];
    if (mel != null) ev.push(['harpsichord', mel, .3, .7, .3]);
    // mellow cello accompaniment: long low root, then a soft chord tone halfway through the bar
    if (i === 0) ev.push(['cello', root, .2, 2.4, .45]);
    if (i === 4) ev.push(['cello', ch[1] - 12 < root ? ch[1] : ch[1] - 12, .13, 1.8, .45]);
    return ev; } },
  /* Glow Spots: nighttime lullaby — slow celesta, harp arpeggios, soft bass */
  lullaby: { bpm: 64, play(s) {
    const { mel, ch, root, i } = at(s), ev = [];
    if (mel != null) ev.push(['celesta', mel, .24, 1.8, .55]);
    if (i % 2 === 0) ev.push(['orchestral_harp', ch[[0, 1, 2, 1][(i / 2) % 4]], .12, 1.6, .5]);
    if (i === 0) ev.push(['acoustic_bass', root, .16, 2, .2]);
    return ev; } },
  /* Spider Swat: dark, minor, action — pizzicato strings, driving cello, timpani, snare */
  action: { bpm: 126, minor: true, play(s) {
    const { mel, ch, root, i } = at(s), ev = [];
    if (mel != null) ev.push(['pizzicato_strings', mel, .32, .35, .2]);
    ev.push(['cello', i % 4 === 2 ? root : root - 12, .13, .2, .05]);
    if (i === 0 || i === 4) ev.push(['timpani', root - 12 + (i === 4 ? 7 : 0), .3, .9, .2]);
    if (i === 2 || i === 6) ev.push(['~snare', 0, .18, .1, 0]);
    if (i === 0) ev.push(['pizzicato_strings', ch[0] - 12, .12, .3, .2]);
    return ev.map(e => e[0][0] === '~' ? e : [e[0], minor(e[1]), e[2], e[3], e[4]]); } },
  /* Spider Swat: playful Halloween — same major melody on xylophone 'bones', tuba oom-pah, soft ghostly choir */
  spooky: { bpm: 104, play(s) {
    const { mel, ch, root, i } = at(s), ev = [];
    if (mel != null) ev.push(['xylophone', mel, .26, .5, .3]);
    if (i === 0) ev.push(['tuba', root - 12, .26, .35, .1]);
    if (i === 4) ev.push(['tuba', root - 5, .22, .35, .1]);
    if (i === 2 || i === 6) ev.push(['xylophone', ch[2] - 12, .08, .25, .2]);
    if (i === 0) for (const n of [ch[0], ch[2]]) ev.push(['choir_aahs', n, .06, 2.3, .6]);
    return ev; } },
  /* Floor Is Lava: tropical volcano island — bouncy marimba melody, kalimba off-beat chords,
     plucky acoustic bass, a soft timpani 'rumble' at the start of each section */
  island: { bpm: 112, play(s) {
    const { mel, ch, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32;
    if (mel != null) ev.push(['marimba', mel, .28, .6, .25]);
    if (i === 2 || i === 6) for (const n of ch.slice(1)) ev.push(['kalimba', n + 12, .07, .5, .35]);
    if (i === 0) ev.push(['acoustic_bass', root, .24, .45, .08]);
    if (i === 3) ev.push(['acoustic_bass', root + 7, .16, .3, .08]);
    if (i === 4) ev.push(['acoustic_bass', root + 12 > 55 ? root : root + 12, .18, .35, .08]);
    if (k === 0) ev.push(['timpani', root - 12, .22, 1.6, .3]);
    return ev; } },
  /* Jungle Pose: bouncy dance party — xylophone melody, nylon-guitar off-beat chops, hopping acoustic bass, a timpani 'freeze' thump each 2 bars */
  dance: { bpm: 124, play(s) {
    const { mel, ch, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32;
    if (mel != null) ev.push(['xylophone', mel, .26, .4, .2]);
    if (i % 2 === 1) for (const n of ch) ev.push(['acoustic_guitar_nylon', n, .06, .22, .15]);
    if (i % 2 === 0) ev.push(['acoustic_bass', i % 4 === 0 ? root : root + 12 > 55 ? root + 7 : root + 12, .22, .3, .05]);
    if (k % 16 === 0) ev.push(['timpani', root - 12, .16, 1, .3]);
    return ev; } },
  /* ---- Spider Swat music options (12 Nov evening) — same melody, spider twists ---- */
  /* A · Sneaky tiptoe: staccato bassoon melody, tiptoeing pizzicato, a little leg-skitter every 2 bars */
  spiderTiptoe: { bpm: 100, play(s) {
    const { mel, ch, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32;
    if (mel != null) ev.push(['bassoon', mel - 12, .3, .28, .2]);
    if (i % 2 === 0) ev.push(['pizzicato_strings', i % 4 === 0 ? root : ch[0], .14, .3, .2]);
    if (k % 16 === 14) ev.push(['~skitter', 0, .6, 0, 0]);   // 20% louder (Edgar, 12 Nov)
    return ev; } },
  /* B · Haunted harpsichord: harpsichord melody, slow low cello, a web 'twang' each section, soft choir in the middle */
  spiderHarpsi: { bpm: 96, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32;
    if (mel != null) ev.push(['harpsichord', mel, .28, .7, .35]);
    if (i === 0) ev.push(['cello', root, .2, 2.2, .45]);
    if (k === 0) ev.push(['~twang', 0, .6, 0, 0]);
    if (sec[0] === 'B' && i === 0) ev.push(['choir_aahs', ch[2], .06, 2.2, .7]);
    return ev; } },
  /* C · Attic music box: slow music box, celesta sparkle, soft bass, a creaky door now and then */
  spiderBox: { bpm: 80, play(s) {
    const { mel, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 64;
    if (mel != null) ev.push(['music_box', mel, .3, 1.4, .5]);
    if (i === 0 && mel != null) ev.push(['celesta', mel + 12, .07, 1.2, .6]);
    if (i === 0) ev.push(['acoustic_bass', root, .15, 1.6, .2]);
    if (k === 60) ev.push(['~creak', 0, .5, 0, 0]);
    return ev; } },
  /* D · Spooky swing: swung vibraphone melody, walking bass, soft brushes, a skitter fill */
  spiderSwing: { bpm: 116, play(s) {
    const { mel, ch, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32, sw = i % 2 ? .085 : 0;
    if (mel != null) ev.push(['vibraphone', mel, .26, .8, .35, sw]);
    if (i % 2 === 0) { const fit = x => { while (x >= root + 12) x -= 12; while (x < root) x += 12; return x; };
      ev.push(['acoustic_bass', [root, fit(ch[1]), fit(ch[2]), fit(ch[1])][i / 2], .2, .4, .08]); }
    if (i === 2 || i === 6) ev.push(['~brush', 0, .35, 0, 0, sw]);
    if (k === 30) ev.push(['~skitter', 0, .45, 0, 0]);
    return ev; } },
  /* Copy the Sprout: natural, Irish-flute feel — wooden flute with little 'cut' grace notes,
     a soft recorder harmony in the middle sections, fingerpicked nylon guitar, bass */
  natural: { bpm: 88, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [];
    if (mel != null) {
      if (i % 4 === 0 && mel < 86) { ev.push(['flute', scaleStep(mel, 1), .1, .07, .3]); ev.push(['flute', mel, .24, 1, .4, .05]); }   // Irish cut
      else ev.push(['flute', mel, .24, 1, .4]);
      if (sec[0] === 'B') ev.push(['recorder', scaleStep(scaleStep(mel, -1), -1), .1, .9, .4]);   // a third below
    }
    ev.push(['acoustic_guitar_nylon', ch[[0, 1, 2, 1, 0, 2, 1, 2][i]], .07, .9, .3]);
    if (i === 0 || i === 4) ev.push(['acoustic_bass', root, .2, 1.1, .1]);
    return ev; } },
  /* Bee & Flowers (18 Nov): a sunny garden — bouncy pizzicato strings melody (the bee hopping from flower to flower),
     rippling harp on the chords, a soft flute an octave up in the B sections, plucked acoustic bass */
  meadow: { bpm: 108, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [];
    if (mel != null) { ev.push(['pizzicato_strings', mel - 12, .3, .5, .25]); if (sec[0] === 'B') ev.push(['flute', mel, .1, .7, .4]); }
    if (i % 2 === 1) ev.push(['orchestral_harp', ch[[0, 1, 2, 1][(i - 1) / 2]], .09, 1.2, .4]);
    if (i === 0) ev.push(['acoustic_bass', root, .22, .5, .08]);
    if (i === 4) ev.push(['acoustic_bass', root + 7, .16, .4, .08]);
    return ev; } },
  /* Floor Is Lava (13 Nov, v3): 80s hard rock / heavy metal guitars (Edgar: "more distortion — Poison, Guns N' Roses,
     Metallica"). Both guitars go through kit.js's drive amp. Rhythm: power chords (root+5th+octave) on distortion guitar,
     double-tracked hard left/right, palm-muted eighths with galloping 16ths, an open ringing chord each bar.
     Lead: overdriven guitar melody, centred. Pumping bass, punchy kick/snare, tom fill + crash per section. Major key. */
  lavaRock: { bpm: 132, play(s) {
    const { mel, root, i } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32, x = 60 / 132 / 4;
    const r = root < 45 ? root + 12 : root, fill = k >= 28, pc = [r, r + 7, r + 12];
    const gtr = (d, v, len) => { for (const n of pc) { ev.push(['distortion_guitar', n, v, len, .05, d, -.75]); ev.push(['distortion_guitar', n, v, len, .05, d + .014, .75]); } };
    if (mel != null) ev.push(['overdriven_guitar', mel - 12, .5, .42, .2, 0, 0]);
    if (i === 0) gtr(0, .5, .8);                          // open ringing chord
    else if (i === 3 || i === 7) { gtr(0, .4, .09); gtr(x, .34, .09); }   // gallop
    else if (i !== 1) gtr(0, .4, .1);                     // palm-muted chug
    ev.push(['electric_bass_pick', root, i % 2 ? .2 : .26, .2, .02]);
    if (!fill) {
      if (i === 0 || i === 3 || i === 4) ev.push(['~kick', 0, i === 3 ? .6 : 1, 0, 0]);
      if (i === 2 || i === 6) ev.push(['~snare80', 0, 1.5, 0, 0]);
      ev.push(['~hat', 0, i % 2 ? .3 : .5, 0, 0]);
    } else {
      ev.push(['~tom', [220, 190, 165, 145][k - 28], .9, 0, 0]);
      if (k === 31) ev.push(['~snare80', 0, 1.2, 0, 0]);
    }
    if (k === 0) ev.push(['~crash', 0, .8, 0, 0]);
    return ev.map(e => (e[0].includes('guitar') || (e[2] *= e[0] === '~kick' ? .42 : .5), e)); } },
  /* Floor Is Lava v4 (15 Nov, Edgar: "not rock — fun action / cartoon"): a cartoon chase. Bright trumpet on the melody,
     oom-pah — tuba on the beat, short trombone chord stabs on the off-beat — snappy marching snare, kick and hats,
     xylophone sparkles doubling the tune in the A3 / B2 sections, snare roll into each new section. Major key. */
  lavaChase: { bpm: 144, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32, roll = k >= 28;
    const tb = root < 41 ? root + 12 : root > 52 ? root - 12 : root, top = mel != null && mel > 86 ? mel - 12 : mel;
    if (mel != null) ev.push(['trumpet', top, .36, .32, .22]);
    if (mel != null && (sec === 'A3' || sec === 'B2')) ev.push(['xylophone', top + 12 > 96 ? top : top + 12, .16, .3, .2]);
    if (i % 2 === 0) ev.push(['tuba', i % 4 === 0 ? tb : tb + 7 > 55 ? tb - 5 : tb + 7, .3, .24, .05]);   // oom
    else for (const n of ch) ev.push(['trombone', n < 53 ? n + 12 : n, .085, .12, .12]);                 // pah
    if (!roll) {
      if (i === 0 || i === 4) ev.push(['~kick', 0, .45, 0, 0]);
      if (i === 2 || i === 6) ev.push(['~snare', 0, .24, 0, 0]);
      ev.push(['~hat', 0, i % 2 ? .18 : .28, 0, 0]);
    } else { ev.push(['~snare', 0, .1 + (k - 28) * .045, 0, 0]); ev.push(['~snare', 0, .09 + (k - 28) * .04, 0, 0, 60 / 144 / 4]); }   // snare roll
    if (k === 0) ev.push(['~crash', 0, .45, 0, 0]);
    const out = sec === 'end' && k >= 24 ? (k === 24 ? [['trumpet', 84, .36, 1.2, .3], ['tuba', 36, .3, 1, .1], ['~crash', 0, .5, 0, 0], ...ch.map(n => ['trombone', n < 53 ? n + 12 : n, .1, 1, .2])] : []) : ev;
    return out.map(e => (e[2] *= .44, e)); } },   // level-matched to the other games' music (offline RMS)
  /* Floor Is Lava v6 (19 Nov, Edgar: "try AC/DC style"): classic hard-rock riff band. 126 bpm, straight 8ths.
     Crunchy (overdriven, not heavy) open power-chord riff with rests between the hits — I chord, then the IV over the
     same root (the classic "rock pedal" move) — double-tracked left/right; bass on steady root 8ths; big simple
     backbeat (kick 1 & 3, snare 2 & 4, steady 8th hats); lead guitar on the tune kept back; soft gang choir on the
     tune in the choruses; open ringing chord + crash at each chorus bar; snare fill into sections. Major key. */
  /* 19 Nov (Edgar: "can it sound like a live concert? it's very flat"): live:true → kit adds the arena echo; plus a
     crowd murmur under every bar (louder in choruses), the crowd clapping on 2 and 4 in choruses, a roar with
     whistles into each chorus and at the end, and drums a hair off the grid like a real drummer. */
  lavaAC: { bpm: 126, live: true, play(s) {
    const { mel, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32, fillIn = k >= 28;
    const chorus = sec === 'B' || sec === 'B2', r = root > 52 ? root - 12 : root < 40 ? root + 12 : root;
    // 19 Nov: real open-chord voicings, strummed low to high (a downstroke), on a crunchy clean electric (AC/DC tone):
    // I = root–5th–octave–3rd–5th (like an open A), IV over the same bass note (like D/A: A–A–D–F#).
    // 19 Nov evening: punchy distortion power chords (root–5th–octave) — I, and the IV power chord on top for the move
    const I = [r, r + 7, r + 12], IV = [r + 5, r + 12, r + 17];
    const G = 'distortion_guitar';
    const hit = (ch, v, len) => ch.forEach((n, j) => { const d = j * .004; ev.push([G, n, v, len, .05, d, -.75]); ev.push([G, n, v * .95, len, .05, d + .012, .75]); });
    if (sec === 'end' && k >= 24) return k === 24 ? [...I.flatMap((n, j) => [[G, n, .4, 3.2, .25, j * .008, -.75], [G, n, .4, 3.2, .25, j * .008 + .012, .75]]),
      ['electric_bass_pick', root, .3, 2.4, .02], ['~crash', 0, .5, 0, 0], ['~kick', 0, .45, 0, 0], ['~cheer', 0, 1.3, 0, 0, .3]] : [];
    // the crowd
    if (i === 0) ev.push(['~crowd', 2.1, chorus ? .75 : .45, 0, 0]);
    if (chorus && (i === 2 || i === 6)) ev.push(['~clap', 0, .9, 0, 0]);
    if (k === 0 && (chorus || s % STEPS === 0)) ev.push(['~cheer', 0, chorus ? .7 : .9, 0, 0]);
    // the riff: I . . IV I . IV I   (rests are what make it swing)
    if (chorus && i === 0) hit(I, .38, .5);                            // ringing chord on the bar in the chorus
    else if (i === 0 || i === 4) hit(I, .36, .15);                    // short and tight = punch
    else if (i === 3 || i === 6) hit(IV, .32, .1);
    else if (i === 7) hit(I, .3, .07);
    if (mel != null) {
      ev.push([G, mel - 12, .13, .2, .2]);                                // lead, kept back
      if (chorus) ev.push(['choir_aahs', mel - 12, .26, .3, .3]);        // gang voices
    }
    if (i !== 1 && i !== 5) ev.push(['electric_bass_pick', root, i % 2 ? .18 : .23, .16, .02]);
    const D = (n, v, d = 0) => ev.push([n, 0, v * (n === '~kick' ? .44 : .52) * (.9 + Math.random() * .2), 0, 0, d + Math.random() * .008]);   // live drummer feel   // drums a touch louder (Edgar likes them pronounced)
    if (!fillIn) {
      if (i === 0 || i === 4 || (chorus && i === 5)) D('~kick', 1);
      if (i === 2 || i === 6) D('~snare80', 1.5);
      D('~hat', i % 2 ? .3 : .45);
      if (chorus && i === 0) D('~crash', .7);
    } else { D('~snare80', .9 + (k - 28) * .15); if (k >= 30) D('~snare80', .8 + (k - 28) * .15, 60 / 126 / 4); if (k === 28) D('~kick', 1); }
    if (k === 0) D('~crash', .8);
    return ev; } },
  /* Floor Is Lava v5 (16 Nov, Edgar: "fun young teen rock — 2000s teen rock"): pop-punk. Fast (170), bright overdriven
     power chords double-tracked left/right — palm-muted 8ths in the verses, open ringing strums in the choruses —
     picked bass on 8ths, a lead guitar on the tune in the verses, a "whoa-oh" gang choir on the tune in the choruses,
     a skate-punk beat (kick on the beat, snare on the 'and') in the choruses, snare fill into each section. Major key. */
  lavaTeen: { bpm: 130, play(s) {   // 15 Nov 22:53 (Edgar): slower (130), short punchy guitar, louder drums, softer lead
    const { mel, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 32, fillIn = k >= 28;
    const chorus = sec === 'B' || sec === 'B2', r = root > 52 ? root - 12 : root < 40 ? root + 12 : root, pc = [r, r + 7, r + 12];
    const gtr = (v, len, d = 0) => { for (const n of pc) { ev.push(['overdriven_guitar', n, v, len, .04, d, -.7]); ev.push(['overdriven_guitar', n, v * .95, len, .04, d + .012, .7]); } };
    if (sec === 'end' && k >= 24) return k === 24 ? [...pc.flatMap(n => [['overdriven_guitar', n, .4, 2, .2, 0, -.7], ['overdriven_guitar', n, .4, 2, .2, .012, .7]]),
      ['electric_bass_pick', root, .3, 1.5, .02], ['~crash', 0, .8, 0, 0], ['~kick', 0, .5, 0, 0]].map(e => (e[2] *= e[0][0] === '~' ? .5 : 1, e)) : [];
    if (chorus) { if (i !== 2 && i !== 6) gtr(i % 2 ? .3 : .36, .1); }   // short stabs, gaps on the snare
    else if (i === 0) gtr(.36, .14);                              // short accent on the bar
    else if (i % 2 === 0) gtr(.28, .06);                          // tight palm-muted chug on the beats
    if (mel != null) {
      if (chorus) ev.push(['choir_aahs', mel - 12, .28, .3, .3]);   // whoa-oh
      else ev.push(['overdriven_guitar', mel - 12, .2, .22, .18]);  // lead guitar, further back
    }
    ev.push(['electric_bass_pick', root, i % 2 ? .22 : .28, .18, .02]);
    if (!fillIn) {
      if (chorus) { if (i % 2 === 0) ev.push(['~kick', 0, 1, 0, 0]); else ev.push(['~snare80', 0, 1.2, 0, 0]); ev.push(['~hat', 0, .35, 0, 0]); if (i === 0) ev.push(['~crash', 0, .6, 0, 0]); }
      else { if (i === 0 || i === 3 || i === 4) ev.push(['~kick', 0, i === 3 ? .7 : 1, 0, 0]); if (i === 2 || i === 6) ev.push(['~snare80', 0, 1.4, 0, 0]); ev.push(['~hat', 0, i % 2 ? .3 : .45, 0, 0]); }
    } else { ev.push(['~snare80', 0, .8 + (k - 28) * .15, 0, 0]); ev.push(['~snare80', 0, .7 + (k - 28) * .15, 0, 0, 60 / 170 / 4]); if (k === 28 || k === 30) ev.push(['~kick', 0, 1, 0, 0]); }
    if (k === 0) ev.push(['~crash', 0, .8, 0, 0]);
    return ev.map(e => (e[0].includes('guitar') || (e[2] *= (e[0] === '~kick' ? .42 : .5) * DRUMS_TEEN), e)); } },   // level-matched (offline RMS, amp modelled)
  /* Copy the Sprout (13 Nov, v2): a cappella in Edgar's own voice at the centre — 'doo'/'dah' scat melody with a
     chromatic scoop, 'bom' bass, a soft 'aah' choir harmony and a recorder third below in the B sections, gentle
     fingerpicked nylon guitar; mouth drums only a whisper; a bubble pop now and then */
  acappella: { bpm: 116, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS % 64, sw = i % 2 ? .06 : 0;
    if (mel != null) {
      let v = mel - 24; while (v > 62) v -= 12;
      const syl = i % 4 === 0 ? 'voice_dah' : 'voice_doo';
      if (i % 8 === 0) { ev.push([syl, v - 1, .16, .07, .15]); ev.push([syl, v, .4, .32, .2, .07]); }   // goofy scoop up
      else ev.push([syl, v, .36, .26, .2, sw]);
      if (sec[0] === 'B') ev.push(['recorder', scaleStep(scaleStep(mel, -1), -1), .07, .5, .35, sw]);  // a third below
    }
    if (i === 0) ev.push(['voice_bom', root, .3, .3, .1]);
    if (i === 4) ev.push(['voice_bom', root + 7 > 53 ? root - 5 : root + 7, .24, .3, .1]);
    ev.push(['acoustic_guitar_nylon', ch[[0, 1, 2, 1, 0, 2, 1, 2][i]], .06, .8, .3, sw]);
    if (i === 0) for (const n of ch) ev.push(['choir_aahs', n, sec[0] === 'B' ? .07 : .035, 1.9, .5]);
    if (i === 2 || i === 6) ev.push(['voice_k', 60, .07, .2, .05]);
    if (k === 21 || k === 46 || k === 59) ev.push(['~bubble', k === 46 ? 1.25 : 1, .7, 0, 0, sw]);
    return ev.map(e => (e[2] *= 1.4, e)); } },
  /* Copy the Sprout (14 Nov, v4.1): folk band feel (Edgar: "less lullaby, more folk — gentle percussion, cajon, very gentle";
     then "a very gentle tambourine every 8 beats; the guitar sounds flat / computer generated").
     Steel-string guitar strummed D . D U . U D U (down-strums low->high, up-strums on the top strings only); strings ring
     until re-struck (kit.js stops the old note on the same string), spread across the stereo field, humanized in kit.js.
     Lead steel guitar carries the melody (slightly right), upright bass on 1 and 3, soft cajon, tambourine shake every 2 bars. */
  folk: { bpm: 104, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS, sw = i % 2 ? .045 : 0;
    const G = 'acoustic_guitar_steel', lo = root < 45 ? root + 12 : root;
    const voice = [lo, lo + 7, ...ch, ch[0] + 12].sort((a, b) => a - b);
    const strum = (dir, v, len) => { const idx = dir > 0 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3], sp = (dir > 0 ? .011 : .008) + Math.random() * .006;
      idx.forEach((j, n) => ev.push([G, voice[j], v * (dir > 0 ? (j < 2 ? .75 : 1) : .8 - n * .08), len, .22, sw + n * sp, -.45 + j * .18, 'r' + j])); };
    if (mel != null) ev.push([G, mel - 12, .34, .9, .3, sw, .25, 'lead']);
    if (sec === 'end' && k >= STEPS - 8) { if (i === 0) { strum(1, .14, 3); ev.push(['acoustic_bass', root, .2, 2.2, .1]); ev.push(['~cajonB', 0, .7, 0, 0]); ev.push(['~tamb', 0, .5, 0, 0]); } return ev.map(e => (e[2] *= 1.05, e)); }
    const pat = { 0: [1, .12], 2: [1, .09], 3: [-1, .07], 5: [-1, .07], 6: [1, .09], 7: [-1, .06] }[i];
    if (pat) strum(pat[0], pat[1], 1.6);                  // let it ring; the next strum stops each string
    if (i === 0 || i === 4) ev.push(['acoustic_bass', i ? (root + 7 > 50 ? root - 5 : root + 7) : root, .17, .7, .1]);
    if (i === 0 || i === 3) ev.push(['~cajonB', 0, i ? .45 : .7, 0, 0, sw]);
    else if (i === 2 || i === 6) ev.push(['~cajonS', 0, .55, 0, 0]);
    else ev.push(['~cajonS', 0, .12, 0, 0, sw]);          // ghost taps
    if (i === 0 && k % 16 === 0) ev.push(['~tamb', 0, .3, 0, 0]);   // tambourine every 8 beats (2 bars), very gentle
    return ev.map(e => (e[2] *= 1.05, e)); } },
  /* Fruit Bat (23 Nov): a warm evening in the orchard — woody recorder on the tune, rippling harp, soft vibraphone
     off-beat chords, plucked acoustic bass, a gentle shaker; little harp "flutters" (like wings) at the end of each 8 bars.
     Same core melody, C major. */
  orchard: { bpm: 108, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS, b8 = k % 64, sw = i % 2 ? .035 : 0;
    if (sec === 'end' && k >= STEPS - 8) {
      if (i === 0) { ev.push(['recorder', 72, .3, 1.8, .35]); ch.forEach((n, j) => ev.push(['orchestral_harp', n + 12, .16, 2.4, .4, j * .06])); ev.push(['acoustic_bass', root, .22, 1.6, .1]); ev.push(['vibraphone', 84, .12, 2.5, .5, .2]); }
      return ev; }
    if (mel != null) ev.push(['recorder', mel, .27, .42, .3, sw]);
    if (i === 0) ev.push(['acoustic_bass', root, .22, .5, .08]);
    if (i === 4) ev.push(['acoustic_bass', root + 7 > 52 ? root - 5 : root + 7, .17, .4, .08]);
    if (i === 3) ev.push(['acoustic_bass', root + 12 > 55 ? root : root + 12, .1, .2, .08, sw]);
    const arp = [ch[0], ch[1], ch[2], ch[1] + 12][i % 4];
    if (i % 2 === 0) ev.push(['orchestral_harp', arp, .1, .9, .35]);
    if (i === 2 || i === 6) for (const n of ch) ev.push(['vibraphone', n + 12, .045, .5, .45]);
    ev.push(['~shaker', 0, i % 2 ? .3 : .16, 0, 0, sw]);
    if (b8 === 60) [79, 81, 84, 86, 88].forEach((n, j) => ev.push(['orchestral_harp', n, .07 + j * .01, .5, .4, j * .05]));
    return ev; } },
  /* Fishing on My Head (8 Dec, Edgar): a lazy afternoon at the pond — dreamy vibraphone melody with a soft echo, a lazy
     nylon-guitar arpeggio that sways like a boat, plucked acoustic bass, little water bubbles at the end of bars, a
     flute answering an octave up in the B sections. Same core melody, C major. */
  fishing: { bpm: 96, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS, sw = i % 2 ? .04 : 0;
    if (sec === 'end' && k >= STEPS - 8) {
      if (i === 0) { ev.push(['vibraphone', 84, .26, 2.4, .5]); ch.forEach((n, j) => ev.push(['acoustic_guitar_nylon', n, .14, 2, .35, j * .05])); ev.push(['acoustic_bass', root, .22, 1.6, .1]); ev.push(['~bubble', 1, .5, 0, 0]); }
      return ev; }
    if (mel != null) ev.push(['vibraphone', mel > 88 ? mel - 12 : mel, .26, 1.1, .5, sw]);
    if (mel != null && sec[0] === 'B' && i % 2 === 0) ev.push(['flute', mel, .07, .8, .45]);
    ev.push(['acoustic_guitar_nylon', [ch[0], ch[1], ch[2], ch[1], ch[0] + 12 > 72 ? ch[0] : ch[0] + 12, ch[2], ch[1], ch[2]][i], .075, .9, .3, sw]);
    if (i === 0) ev.push(['acoustic_bass', root, .22, .9, .08]);
    if (i === 5) ev.push(['acoustic_bass', root + 7 > 52 ? root - 5 : root + 7, .15, .6, .08, sw]);
    if (i === 7 && (k >> 3) % 2) ev.push(['~bubble', (k >> 3) % 4 === 1 ? 1.2 : .9, .3, 0, 0]);
    return ev; } },
  /* Banana Head (18 Nov, Edgar): tropical, funny and goofy — bouncy marimba melody with little 'slide-up' grace notes,
     staccato bassoon 'boop' bass doubled by a plucky acoustic bass, low marimba off-beat chords (calypso), bongos and a
     shaker, a goofy xylophone run + slide whistle at the end of every 8 bars, and monkeys 'ooh-ooh-ah-ah' far in the
     background now and then (every 8 bars, alternating sides). Same core melody, C major. */
  jungle: { bpm: 116, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], k = ((s % STEPS) + STEPS) % STEPS, b8 = k % 64, sw = i % 2 ? .03 : 0;
    if (sec === 'end' && k >= STEPS - 8) {   // ending: one big 'ta-daa' and a monkey cheer
      if (i === 0) { for (const n of ch) ev.push(['marimba', n + 12, .14, 1.4, .35]); ev.push(['marimba', 72, .28, 1.6, .35]);
        ev.push(['bassoon', root, .3, .6, .15]); ev.push(['acoustic_bass', root, .2, 1.2, .1]); ev.push(['~bongo', 300, .7, 0, 0]); ev.push(['~ape', 1, .5, 0, 0, .35, .5]); }
      return ev; }
    if (mel != null) {
      if (i % 4 === 0 && mel > 70) { ev.push(['marimba', mel - 1, .1, .1, .2]); ev.push(['marimba', mel, .3, .55, .25, .055]); }   // goofy slide-up
      else ev.push(['marimba', mel, .28, .5, .25, sw]);
    }
    if (i === 0) { ev.push(['bassoon', root, .3, .22, .12]); ev.push(['acoustic_bass', root, .2, .4, .08]); }
    if (i === 3) ev.push(['bassoon', root + 7, .22, .16, .12, sw]);
    if (i === 4) { ev.push(['bassoon', root + 12 > 55 ? root : root + 12, .26, .2, .12]); ev.push(['acoustic_bass', root + 7, .14, .3, .08]); }
    if (i === 2 || i === 6) for (const n of ch) ev.push(['marimba', n, .075, .25, .2]);          // off-beat chords
    if (i === 7) for (const n of ch.slice(1)) ev.push(['marimba', n, .045, .2, .2, sw]);
    // bongos (pitch in Hz) and a soft shaker on every eighth
    const bg = { 0: [190, .55], 2: [300, .45], 3: [300, .3], 5: [300, .35], 6: [190, .5], 7: [340, .3] }[i];
    if (bg) ev.push(['~bongo', bg[0], bg[1], 0, 0, sw]);
    ev.push(['~shaker', 0, i % 2 ? .45 : .25, 0, 0, sw]);
    if (b8 === 56) [72, 74, 76, 77, 79, 81, 83, 84].forEach((n, j) => ev.push(['xylophone', n, .1 + j * .012, .2, .2, j * .045]));   // goofy run up
    if (b8 === 62) ev.push(['~slidewhistle', 0, .5, 0, 0]);
    if (b8 === 20) ev.push(['~ape', 0, .32, 0, 0, 0, (k / 64) % 2 ? .6 : -.6]);                  // monkeys far away
    if (b8 === 44 && sec[0] === 'B') ev.push(['~ape', 2, .28, 0, 0, 0, (k / 64) % 2 ? -.6 : .6]);
    return ev; } },
  /* Stop That Crow! (30 Dec): a cheeky village chase — recorder tune, tuba oom-pah, guitar off-beats, sneaky pizzicato, bongos */
  village: { bpm: 114, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], b = sec[0] === 'B', k = ((s % STEPS) + STEPS) % STEPS;
    if (mel != null) { if (b) ev.push(['xylophone', mel, .2, .3, .25]); else ev.push(['recorder', mel, .15, .26, .3]); }
    if (i === 0) ev.push(['tuba', root - 12, .27, .24, .08]);
    if (i === 4) ev.push(['tuba', root - 5, .22, .22, .08]);
    if (i === 2 || i === 6) for (const n of ch) ev.push(['acoustic_guitar_nylon', n, .1, .2, .15]);
    if (i === 7 && k % 16 === 15) ev.push(['pizzicato_strings', root + 12, .16, .2, .2]);
    ev.push(['~shaker', 0, i % 2 ? .3 : .16, 0, 0]);
    if (i === 3 || i === 7) ev.push(['~bongo', i === 3 ? 300 : 340, .3, 0, 0]);
    return ev; } },
  /* Finish the Picture (30 Dec): a tiptoeing art-class tune — pizzicato melody (flute in the B part), bassoon steps, soft guitar, shaker */
  sketch: { bpm: 98, play(s) {
    const { mel, ch, root, i, sec } = at(s), ev = [], b = sec[0] === 'B';
    if (mel != null) ev.push(b ? ['flute', mel, .13, .5, .35] : ['pizzicato_strings', [83, 88, 93].includes(mel) ? mel - 12 : mel, .3, .35, .25]);
    if (i === 0) ev.push(['bassoon', root, .2, .24, .12]);
    if (i === 4) ev.push(['bassoon', root + 7, .16, .2, .12]);
    if (i === 2 || i === 6) for (const n of ch) ev.push(['acoustic_guitar_nylon', n, .09, .3, .2]);
    if (i % 2) ev.push(['~shaker', 0, .2, 0, 0]);
    return ev; } }
};
export const STEPS = PLAN.length * 32;   // 256 eighth-notes = 32 bars
function at(s) {
  s = ((s % STEPS) + STEPS) % STEPS;
  const sec = SECTIONS[Math.floor(s / 32)], k = s % 32, bar = Math.floor(k / 8);
  return { mel: sec.mel[k], ch: sec.ch[bar], root: sec.root[bar], i: k % 8, sec: PLAN[Math.floor(s / 32)] };
}
/* every sampled note a style needs: { instrument: [midi...] } */
export function styleNotes(name) {
  const st = STYLES[name], out = {};
  for (let s = 0; s < STEPS; s++) for (const [inst, m] of st.play(s)) if (inst[0] !== '~') (out[inst] = out[inst] || new Set()).add(m);
  for (const k in out) out[k] = [...out[k]].sort((a, b) => a - b);
  return out;
}
