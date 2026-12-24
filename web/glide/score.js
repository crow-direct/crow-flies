// The music of a flight. Nothing is recorded: every sound is worked out here, and most notes are chosen by the land you fly over.
// The first half is the composer. It knows no loudspeaker, so it can be tested without one: keys, chords, the tune, and which note a house plays.
// The second half is the band, which turns the composer's notes into sound.
import { sounds } from '../sound.js';
import { clamp, dice, mix } from './gl.js';

/* ---------- What the piece is made of ---------- */
// Every sky has its own key. Neighbours share most of their notes, so a new sky feels like a new chapter and not like a new song.
export const KEYS = {
  gold: { name: 'D major', tonic: 62, minor: false, bpm: 74 }, dusk: { name: 'B minor', tonic: 59, minor: true, bpm: 75 }, mist: { name: 'G major', tonic: 55, minor: false, bpm: 70 },
  noon: { name: 'A major', tonic: 57, minor: false, bpm: 76 }, rain: { name: 'F sharp minor', tonic: 54, minor: true, bpm: 73 }, snow: { name: 'E major', tonic: 64, minor: false, bpm: 71 },
};
// How much of each player a sky lets through, and how far the top end is open, in hertz.
const COLOUR = {
  gold: { beat: 1, bass: 1, felt: 1, ep: 1, pad: 1, sing: 1, club: .7, open: 6200 }, dusk: { beat: 1, bass: 1.05, felt: .8, ep: 1.1, pad: 1, sing: 1, club: 1.2, open: 4600 }, mist: { beat: .35, bass: .7, felt: .55, ep: .5, pad: 1.3, sing: .85, club: .5, open: 2900, breath: 1 },
  noon: { beat: .9, bass: .9, felt: 1, ep: 1, pad: 1, sing: 1.05, club: .5, open: 7600 }, rain: { beat: .9, bass: 1, felt: .8, ep: 1.1, pad: .95, sing: .95, club: 1, open: 4300, rain: 1 }, snow: { beat: .5, bass: .8, felt: .6, ep: .5, pad: 1.05, sing: .95, club: .4, open: 6800, bells: 1 },
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11], FIVE = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10]];
// Chords as steps of the major scale (a minor key uses those of its major sister): the bass, the notes that must sound, and those that may.
// V has no third. It hangs open, and that is what a fork sounds like.
export const CHORDS = { I: [0, [2, 4], [1, 5]], I3: [2, [0, 4], [1, 5]], ii: [1, [3, 0], [5, 2]], iii: [2, [4, 1], [6, 2]], IV: [3, [5, 2], [4, 0]], V: [4, [0, 1], [5, 4]], vi: [5, [0, 2], [4, 1]] };
export const SONG = {
  major: { A: ['I', 'vi', 'IV', 'V', 'IV', 'vi', 'ii-V', 'I'], B: ['IV', 'I3', 'ii', 'V', 'IV', 'vi', 'ii-V', 'I'], hold: ['vi', 'IV', 'I3', 'ii', 'IV', 'vi'], home: 'I', paid: ['I', 'IV'], no: 'IV', miss: 'ii', end: [['I', 0], ['IV', 9], ['V', 13], ['I', 18]] },
  minor: { A: ['vi', 'ii', 'I', 'V', 'IV', 'ii', 'IV-V', 'vi'], B: ['I', 'IV', 'ii', 'V', 'I', 'vi', 'IV-ii', 'vi'], hold: ['IV', 'I', 'ii', 'vi', 'IV', 'ii'], home: 'vi', paid: ['IV', 'vi'], no: 'I', miss: 'ii', end: [['vi', 0], ['ii', 9], ['IV', 13], ['vi', 18]] },
};
// The tune, bar by bar, on a scale of five notes: 5 is home, 0 is home an octave lower, 3 is the fifth below. Three notes in a bar are long, short, longer.
export const TUNE = { A: [[3, 5, 6], [7, 6, 5], [4, 5, 6], [3], [3, 5, 6], [7, 8, 7], [6, 7, 6], [5]], B: [[7, 8, 9], [8, 7, 6], [6, 7, 5], [6], [7, 8, 9], [10, 9, 8], [6, 5, 4], [5]] }, RHYTHM = [[0, 6], [6, 2], [8, 8]];
// Two bars are one sentence. Which sentence comes when, and whether somebody sings it: the land plays alone in between.
const FORM = [['A', 0, 1], ['A', 1, 1], ['A', 2, 1], ['A', 3, 1], ['A', 0, 0], ['A', 1, 0], ['A', 2, 1], ['A', 3, 1], ['B', 0, 1], ['B', 1, 1], ['B', 2, 1], ['B', 3, 1], ['A', 0, 0], ['A', 1, 0], ['A', 2, 1], ['A', 3, 1]];
// Where in two bars the land may play. One pattern is heard again and again, so that what the houses play has a rhythm of its own.
const ROOM = { park: [[2, 4, 10, 14, 20, 22], [4, 10, 12, 18, 20, 26], [2, 10, 12, 20, 22, 28]], street: [[3, 6, 10, 11, 14, 19, 22, 27], [2, 5, 10, 14, 18, 22, 23, 26], [3, 6, 10, 13, 19, 22, 26, 28]], field: [[4, 12, 20], [2, 10, 20, 26], [10, 14, 24]] };
const KICK = [[0, 10], [0, 7, 10], [0, 10], [0, 3, 10, 13]];

// The note of a step on the five-note scale of a key.
export const tuneNote = (key, i) => key.tonic - 12 + FIVE[key.minor ? 1 : 0][((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
// The first stop of an offer is the first note of the tune, the last one always comes home. So a delivered offer is a finished phrase, however short.
export const stopsOf = (n) => { const all = TUNE.A.flat(), a = Array.from({ length: Math.max(0, n - 1) }, (_, i) => all[i % 9]); if (a.at(-1) === 5) a[a.length - 1] = 6; return [...a, 5]; };
const sister = (key) => key.tonic + (key.minor ? 3 : 0), tone = (key, d) => (sister(key) + MAJOR[d]) % 12;
export const inKey = (key, midi) => MAJOR.includes((((Math.round(midi) - sister(key)) % 12) + 12) % 12);
export const chordTones = (name, key) => [...CHORDS[name][1], ...CHORDS[name][2]].map((d) => tone(key, d));
const near = (key, midi) => { for (let d = 0; ; d++) for (const m of [midi - d, midi + d]) if (inKey(key, m)) return m; };

// Four voices over a bass. Of all ways to play the chord it takes the one where the hands move least, and where top and bass never run side by side in octaves.
export function voicing(name, key, before = null) {
  const [root, must, may] = CHORDS[name], want = tone(key, root), need = must.map((d) => tone(key, d)), all = [...need, ...may.map((d) => tone(key, d))], from = before?.bass ?? 38; let bass = 0;
  for (let m = 33; m < 47; m++) if (m % 12 === want && (!bass || Math.abs(m - from) < Math.abs(bass - from))) bass = m;
  const notes = []; for (let m = 53; m < 73; m++) if (all.includes(m % 12)) notes.push(m); let best = null, least = 1e9; const N = notes.length, was = before?.up;
  for (let a = 0; a < N - 3; a++) for (let b = a + 1; b < N - 2; b++) for (let c = b + 1; c < N - 1; c++) for (let d = c + 1; d < N; d++) {
    const v = [notes[a], notes[b], notes[c], notes[d]], pc = new Set(v.map((m) => m % 12)); let bad = (4 - pc.size) * 5 + Math.abs((v[0] + v[1] + v[2] + v[3]) / 4 - 62) * .4; for (const m of need) if (!pc.has(m)) bad += 12;
    for (let i = 0; i < 3; i++) { const gap = v[i + 1] - v[i]; bad += gap === 1 ? 7 : gap > 7 ? (gap - 7) * 1.5 : 0; } if (v[1] - v[0] < 3) bad += 3; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (v[j] - v[i] === 13) bad += 6;
    if (was) { for (let i = 0; i < 4; i++) { const step = Math.abs(v[i] - was[i]); bad += step + (step > 4 ? 4 : 0); } for (let i = 0; i < 4; i++) for (let j = -1; j < i; j++) { const lo = j < 0 ? bass : v[j], lo0 = j < 0 ? before.bass : was[j]; if (lo !== lo0 && v[i] !== was[i] && (v[i] - lo) % 12 === (was[i] - lo0) % 12) { const k = (v[i] - lo) % 12; if (k === 0) bad += 60; else if (k === 7) bad += j < 0 ? 8 : 3; } } }
    if (bad < least) { least = bad; best = v; }
  }
  return { bass, up: best };
}

/* ---------- The composer ---------- */
// Time is counted in sixteenth notes. `until(now, to)` writes the piece up to `to` and gives back what is new; everything the game reports is put on the grid.
export class Composer {
  constructor({ seed = 'x', sky = 'gold' } = {}) {
    Object.assign(this, { rnd: dice(`${seed}-music`), sky, step: 0, segs: [], out: [], chords: [], wait: [], mode: 'flow', flow: 0, verse: 0, song: null, split: null, held: false, armed: true, turn: null, got: 0, n: 0, leg: 0, tall: {}, last: 72, twice: 0, landAt: -1, lightAt: -1, quiet: -1, from: null, begun: false, door: null, busy: [], L: { beat: 0, bass: .3, felt: .3, ep: 0, pad: .5, sing: .6, club: 0, heart: 0, land: .4, street: 0, field: 0 }, f: { v: 30, up: 12, fold: 0, park: 1, street: 0, field: 0, sky: null, fog: 0, fork: 0, low: false, holding: null, alone: 0 } });
    this.shift = Math.floor(this.rnd() * 3);
  }
  get key() { return KEYS[this.sky]; } get words() { return SONG[this.key.minor ? 'minor' : 'major']; } get chord() { return this.chords.at(-1); }

  /* ---------- The clock ---------- */
  get time() { return this.at(this.step, true); }
  // When a sixteenth falls. Every second one comes a little late: that is the swing.
  at(step, straight = false) { let g = this.segs[0]; for (const x of this.segs) if (x.step <= step) g = x; return g.at + (step - g.step) * g.len + (!straight && step % 2 ? g.len * g.swing : 0); }
  // The same, counted in thirty-second notes, which lie half way between two sixteenths.
  fine(q) { return q % 2 ? (this.at((q - 1) / 2) + this.at((q + 1) / 2)) / 2 : this.at(q / 2); }
  segment(at) { const f = this.f; this.segs.push({ step: this.step, at, len: 15 / this.key.bpm, swing: mix(.1, .19, clamp(f.street ?? 0, 0, 1)) }); while (this.segs.length > 3) this.segs.shift(); }
  // The next place on the grid: a sixteenth if it comes soon, otherwise the thirty-second before it. Nobody waits longer than about 120 ms.
  spot(now, only = false) { const g = this.segs.findLast((x) => x.at <= now) ?? this.segs[0]; let k = Math.max(0, Math.floor((now - g.at) / g.len) - 1) + g.step; while (this.at(k) < now + .003) k++; const q = k * 2 - 1; return !only && this.at(k) - now > .12 && this.fine(q) >= now + .003 ? q : k * 2; }
  // What the game reports in the middle of a bar that is not written yet waits until its chord is known.
  put(q, play) { const step = Math.floor(q / 2); if (step < this.step) play(this.fine(q), q); else this.wait.push({ step, q, play }); }
  // Never more than nine notes at one moment. Those that matter come through in any case.
  note(v, at, o = {}) { const on = at; this.busy = this.busy.filter((t) => t > at - 4); if (!o.must && this.busy.filter((t) => Math.abs(t - at) < .05).length > 8) return; this.busy.push(at); this.out.push({ v, on, at: on + (o.late ?? 0), vol: .5, len: 1, pan: 0, ...o }); }

  /* ---------- Writing ---------- */
  until(now, to) {
    if (!this.begun) { const { sky, holding } = this.f; this.begun = true; this.seen = sky; if (KEYS[sky]) { if (this.chord) this.turn = sky; else this.sky = sky; } this.mode = holding ? 'deal' : 'flow'; this.held = false; this.flow = 0; if (holding) { this.n = holding.n; this.got = holding.i; } this.wait = []; this.segment(now + .06); }
    // After a pause the piece goes on from where it was. What would have been played in between is left out.
    else if (this.time < now - .08) { this.wait = []; this.segment(now + .05); }
    if (this.turn && this.turn !== this.sky) { this.sky = this.turn; this.change('V', this.spot(now)); this.mode = this.mode === 'open' ? 'flow' : this.mode; this.flow = 0; } this.turn = null;
    while (this.time < to) this.write(); const out = this.out; this.out = []; return out;
  }
  write() {
    const i = this.step, s = i % 16, f = this.f; if (s === 0) this.segment(this.time);
    // The chord of a paid offer may ring for three beats before the next fork is heard.
    if (s % 4 === 0 && this.armed && f.fork > .3 && this.mode !== 'open' && this.mode !== 'deal' && !(this.mode === 'glow' && this.time - this.asked < 170 / this.key.bpm && f.fork < .85)) this.open(i * 2);
    if (s === 0) this.bar(); else if (s === 8 && this.split && this.mode === 'flow') this.change(this.split, i * 2, { bar: true });
    this.levels(); const t = this.at(i); this.step++; this.players(i, s, t); const due = this.wait.filter((w) => w.step <= i); if (due.length) { this.wait = this.wait.filter((w) => w.step > i); for (const w of due) w.play(this.fine(w.q), w.q); }
  }
  // Another chord. If the game asks for it, whatever was written after that moment is taken back.
  change(name, q, { bar = false, swell = 0 } = {}) {
    const at = this.fine(q); if (!bar) { this.out = this.out.filter((n) => !(n.song && n.at > at - .03)); this.out.push({ v: 'cut', at }); while (this.chords.length > 1 && this.chord.at > at - .001) this.chords.pop(); this.asked = at; } const last = this.chord; if (last && last.name === name && last.sky === this.sky && !swell) return;
    const c = { at, name, sky: this.sky, key: this.key, ...(last?.name === name && last.sky === this.sky ? { bass: last.bass, up: last.up } : voicing(name, this.key, last)) }; this.chords.push(c); while (this.chords.length > 4) this.chords.shift(); this.out.push({ v: 'pad', at, up: c.up, swell, chord: name });
    if (!bar) this.bass(at, c, 10, 1);
  }
  under(t) { return this.chords.findLast((c) => c.at <= t + .002) ?? this.chords[0]; }
  // The start of a bar: which chord, and does somebody sing?
  bar() {
    const q = this.step * 2, t = this.fine(q), W = this.words, fresh = this.asked !== undefined && t - this.asked < 60 / this.key.bpm * 1.1; this.song = null; this.split = null; if (this.step % 128 === 0) this.door = { from: Math.floor(this.rnd() * 3), side: this.rnd() < .5 ? -1 : 1 };
    if (this.mode === 'open') return this.change('V', q, { bar: true }); if (fresh) return;
    if (this.mode === 'deal') { const now = this.chord?.name, left = this.n - this.got; let name = left <= 1 ? 'V' : W.hold[this.leg++ % W.hold.length]; if (name === now && left > 1) name = W.hold[this.leg++ % W.hold.length]; return this.change(name, q, { bar: true }); }
    if (this.mode === 'glow') { this.mode = 'flow'; this.flow = 0; return this.change(W.paid[1], q, { bar: true }); }
    // When a stretch begins after a deal, it begins with somebody singing.
    if (this.flow === 0) while (!FORM[this.verse % 16][2]) this.verse++; const [part, line, sung] = FORM[this.verse % 16], k = line * 2 + this.flow % 2, [a, b] = W[part][k].split('-'); this.change(a, q, { bar: true }); this.split = b ?? null; if (sung) this.song = TUNE[part][k]; this.flow++; if (this.flow % 2 === 0) this.verse++;
  }
  // Near a fork the harmony hangs open and the drums hold their breath until a way is taken.
  open(q) { this.mode = 'open'; this.held = true; this.song = null; this.split = null; this.change('V', q, { bar: true }); this.sing(this.fine(q), this.key.minor ? 7 : 6, 5, .5); }
  // The sound was off for a while and nothing was reported. The piece looks around where it is.
  again() { this.begun = false; }
  // Every player comes and goes over two bars, never at once.
  levels() {
    const f = this.f, K = COLOUR[this.sky], all = Math.max(.001, f.park + f.street + f.field), p = f.park / all, s = f.street / all, m = f.field / all, on = f.low ? 0 : 1, far = 1 - .5 * f.fog, more = f.holding ? .15 * (f.holding.i + 1) / Math.max(1, f.holding.n) : 0;
    const want = { beat: on * K.beat * (s + .14 * p) * (1 + more), bass: K.bass * (s + .62 * p + .5 * m) * (on || .25), felt: on * K.felt * (p + .25 * s + .4 * m), ep: on * K.ep * s, pad: K.pad * (.72 * p + .6 * s + .84 * m) * (on || .5), sing: K.sing * (p + .85 * s + .74 * m) * (on || .5), club: on * K.club * s * far, heart: 1 - on, land: on * (.92 * p + s + .85 * m) * far, street: s, field: m };
    for (const k in want) this.L[k] += clamp(want[k] - this.L[k], -1 / 32, 1 / 32);
  }
  bass(at, c, len, vol) { if (this.L.bass > .04) this.note('bass', at, { midi: c.bass, len: len * this.segs.at(-1).len, vol: vol * this.L.bass, song: true }); }
  // The voice that carries the tune: a cello in the park, a melodica in the street, a flute over the field. Whoever has company is joined by a second voice below.
  sing(at, i, steps, vol = 1, more = {}) {
    const { L, f } = this, key = this.key, tone = L.field > .5 ? 'flute' : L.street > .5 ? 'reed' : 'cello', up = tone === 'flute' || key.tonic < 57 && tone === 'reed' ? 12 : 0, midi = tuneNote(key, i) + up, len = steps * this.segs.at(-1).len; if (L.sing < .05) return;
    this.note('sing', at, { midi, tone, from: this.from, len, vol: vol * L.sing, part: 0, song: true, ...more }); this.from = midi;
    if (f.alone > 0) { const c = this.under(at), low = this.ladder(c, midi - 10, midi - 3); if (low.length) this.note('sing', at, { midi: low.at(-1), tone, from: null, len, vol: vol * L.sing * Math.min(.62, .24 + f.alone * .06), part: 1, song: true, ...more }); }
  }
  players(i, s, t) {
    const { L, key, f } = this, c = this.under(t), K = COLOUR[this.sky], bar = Math.floor(i / 16), len = this.segs.at(-1).len, even = bar % 2 === 0, new0 = c.at > t - .01;
    // The tune.
    if (this.song) { const k = this.song.length === 1 ? (s === 0 ? 0 : -1) : RHYTHM.findIndex((r) => r[0] === s); if (k >= 0) this.sing(t, this.song[k], this.song.length === 1 ? 11 : RHYTHM[k][1] + .2, k === 1 ? .82 : 1); }
    // The bass: one long note in the park and over the field, a round line in the street.
    if (s === 0 && !this.held && (L.street > .4 || new0 || even)) this.bass(t, c, L.street > .5 ? 5 : 14, .95); else if (L.street > .45 && !this.held && !f.low) { const fifth = c.bass + (c.name === 'I3' ? 8 : 7); if (s === 7 && !even || s === 6 && even) this.note('bass', t, { midi: c.bass, len: 2.6 * len, vol: .62 * L.bass, song: true }); if (s === 10) this.note('bass', t, { midi: fifth > 47 ? fifth - 12 : fifth, len: 3.4 * len, vol: .74 * L.bass, song: true }); }
    // What the hands do under the tune: a slow broken chord on the felt piano, soft chords on the electric one.
    if (!this.held || s === 0) {
      const hand = [[0, 0], [6, 2], [10, 1]].find((h) => h[0] === s); if (hand && L.felt > .12 && !(s === 10 && !even)) { const bells = K.bells && s !== 0; this.note(bells ? 'chime' : 'felt', t, { midi: c.up[hand[1]] + (bells ? 24 : 0), vol: (s ? .3 : .38) * L.felt * (bells ? .5 : 1), len: 6 * len, pan: -.25, late: s ? .006 : 0, song: true }); }
      if (L.ep > .12 && (s === 0 || s === (even ? 7 : 10))) c.up.slice(1).forEach((m, k) => { if (s === 0 || k !== 1) this.note('ep', t, { midi: m, vol: (s ? .22 : .36) * L.ep, len: (s ? 2 : 5) * len, pan: .2, late: k * .011, song: true }); });
    }
    if (L.beat > .03 && !this.held && i >= this.quiet) this.drums(i, s, t, bar);
    // Eight bars of street have one cellar door. Behind it a club plays twice as fast, on two chords.
    if (L.club > .1 && this.door && !this.held) { const b = bar % 8 - this.door.from, loud = b >= 0 && b < 5 ? [.45, .9, 1, .9, .4][b] * L.club : 0; if (loud) { if (s % 2 === 0) this.note('club', t, { vol: .8 * loud, pan: this.door.side }); if (s === 6 || s === 11 && even) { const r = tone(key, ['ii', 'V'].includes(c.name) ? 1 : 5), root = 52 + ((r - 4 + 12) % 12); this.note('stab', t, { midi: root, also: [3, 7, 10].map((k) => root + k), vol: .7 * loud, pan: this.door.side }); } } }
    // Hardly any money left: only a heartbeat stays.
    if (L.heart > .2 && (s % 4 === 0 || s % 4 === 1)) this.note('heart', t, { vol: (s % 4 ? .5 : .8) * L.heart });
    if (K.rain && this.rnd() < .13) this.note('chime', t, { midi: this.pick(this.ladder(c, 79, 98)), vol: .05 + this.rnd() * .07, len: .7, pan: this.rnd() * 1.6 - .8 });
    if (K.bells && s % 8 === 4 && this.rnd() < .5) this.note('chime', t, { midi: this.pick(this.ladder(c, 84, 100)), vol: .09 + this.rnd() * .06, len: 2.4, pan: this.rnd() * 1.4 - .7 });
  }
  drums(i, s, t, bar) {
    const v = this.L.beat, full = v > .4, kick = KICK[(bar + this.shift) % 4]; if (full && kick.includes(s)) this.note('kick', t, { vol: (s === 0 ? 1 : .78) * Math.min(1, v) }); if (s === 4 || s === 12) this.note('snare', t, { vol: .62 * v, late: .01 }); if (full && s === 15 && bar % 2) this.note('snare', t, { vol: .17 * v });
    if (s % 2 === 0 && (full || s % 4 === 2)) this.note('hat', t, { vol: (s % 4 === 2 ? .5 : .24) * v, pan: .18 }); else if (full && (s === 3 || s === 11) && this.f.v > 27 && bar % 4 !== 3) this.note('hat', t, { vol: .15 * v, pan: .18 });
  }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  // All notes of a chord between two heights.
  ladder(c, lo, hi) { const p = chordTones(c.name, c.key), a = []; for (let m = lo; m <= hi; m++) if (p.includes(m % 12)) a.push(m); return a; }

  /* ---------- The land plays ---------- */
  pass(now, { kind = 'tree', side = 0, high = .5 } = {}) {
    if (!this.segs.length) return; if (kind === 'bridge') { const q = this.spot(now); return this.put(q, (t) => { const c = this.under(t); this.note('felt', t, { midi: c.bass, vol: .7, len: 4 }); this.note('felt', t, { midi: c.bass + 12, vol: .5, len: 4 }); this.note('whoosh', t, { vol: .35, down: true }); }); }
    // Tall or small is meant for its kind: also in a row of houses that are almost the same, the taller one plays the higher note.
    const m = (this.tall[kind] ??= { mid: high, wide: .1 }), z = clamp((high - m.mid) / Math.max(m.wide, .03), -2, 2); m.mid += (high - m.mid) * .12; m.wide += (Math.abs(high - m.mid) * 1.25 - m.wide) * .12;
    const { L } = this, place = L.street > .5 ? 'street' : L.field > .5 ? 'field' : 'park', small = kind === 'person' || kind === 'stall'; if (L.land < .08 || this.f.low) return;
    // Low trees are silent, and people only play where there is little else. A house is beside us for almost half a second, so it may wait for its place in the rhythm.
    if (kind === 'person' && place !== 'field' || small && this.rnd() > .4 || kind === 'tree' && z < -.4) return; const q0 = this.spot(now, true) / 2; let step = q0; while (step < q0 + (kind === 'house' ? 2 : 1.5) && !this.room(step, place)) step++; if (step === this.landAt || step > q0 + 1 || !this.room(step, place)) return;
    this.landAt = step; this.put(step * 2, (t) => this.hum(t, step, kind, clamp(side, -1, 1), z, place, small));
  }
  // May the land play here? Not outside its rhythm, not at the end of four bars, not on top of the tune, and hardly while the lights play.
  room(step, place) { const s = step % 32, cell = [0, 0, 1, 0, 2, 2, 1, 0][Math.floor(step / 32) % 8]; return ROOM[place][(cell + this.shift) % 3].includes(s) && !(Math.floor(step / 16) % 4 === 3 && s % 16 > 11) && !(this.song && RHYTHM.some((r) => r[0] === s % 16)) && !(step * 2 - this.lightAt < 6 && s % 8 !== 6); }
  hum(t, step, kind, side, z, place, small) {
    const c = this.under(t), snow = COLOUR[this.sky].bells, [lo, hi] = { park: [64, 85], street: [62, 82], field: [69, 91] }[place], lad = this.ladder(c, lo, hi), arch = Math.sin((step % 64) / 64 * Math.PI), aim = (lad.length - 1) * (.28 + .34 * arch) + z * 1.5; let was = 0; for (let i = 1; i < lad.length; i++) if (Math.abs(lad[i] - this.last) < Math.abs(lad[was] - this.last)) was = i;
    let k = Math.round(clamp(aim, was - 2, was + 2)); if (lad[clamp(k, 0, lad.length - 1)] === this.last && ++this.twice > 1) k += aim >= was ? 1 : -1; k = clamp(k, 0, lad.length - 1); if (lad[k] !== this.last) this.twice = 0; const midi = lad[k]; this.last = midi;
    const beat = step % 4 === 0 ? 1 : step % 2 === 0 ? .86 : .72, vol = (.44 + .06 * z) * beat * this.L.land, pan = side * .75, late = this.rnd() * .008;
    if (small) return this.note('pluck', t, { midi, vol: vol * .7, len: .8, pan, late }); if (kind === 'lamp') return this.note('chime', t, { midi: Math.min(midi + 12, 96), vol: vol * .42, len: 1.8, pan, late });
    this.note(snow ? 'chime' : place === 'street' ? 'ep' : place === 'field' ? 'pluck' : 'felt', t, { midi: midi + (snow ? 12 : 0), vol: vol * (snow ? .6 : 1), len: kind === 'house' ? 1.5 : 1.1, pan, late });
    // A house on a strong place is wide enough for two notes.
    if (kind === 'house' && step % 4 === 2 && k > 2) this.note('ep', t, { midi: lad[k - 2], vol: vol * .5, len: 1.1, pan: pan * .6, late: late + .012 });
  }

  /* ---------- What happens in the game ---------- */
  feel(f) {
    for (const k in f) if (f[k] !== undefined) this.f[k] = f[k]; if (f.fork < .1) this.armed = true; if (f.sky && KEYS[f.sky] && f.sky !== this.seen) { this.seen = f.sky; if (f.sky !== this.sky) this.turn = f.sky; }
    if (this.mode === 'open' && !(this.f.fork > .05)) { this.free(); this.mode = 'flow'; this.flow = 0; } if (this.mode === 'deal' && this.f.holding === null && f.holding === null && this.leg > 0) { this.mode = 'flow'; this.flow = 0; }
  }
  free() { this.held = false; this.armed = false; }
  later(sky) { if (KEYS[sky]) this.turn = sky; }
  // A new sky and a deal come in the same moment. Then the open chord of the old key falls straight into the new one.
  turned() { if (this.turn && KEYS[this.turn]) this.sky = this.turn; this.turn = null; }
  deal(now, n = 1) {
    if (!this.segs.length) return; this.turned(); this.free(); Object.assign(this, { mode: 'deal', n, got: 0, leg: 0, song: null, split: null, flow: 0, from: null }); const q = this.spot(now), t = this.fine(q); this.change(this.words.home, q, { swell: .4 }); this.motif(q, TUNE.A[0], 'felt', .4); if (this.L.beat > .3) this.note('kick', t, { vol: this.L.beat, hit: true });
  }
  // The first bar of the tune says that a deal has begun, the second one that it is paid. Both are played small and fast.
  motif(q, notes, v, vol) { const up = this.key.tonic > 62 ? 0 : 12; notes.forEach((i, k) => this.note(v, this.fine(q + RHYTHM[k][0]), { midi: tuneNote(this.key, i) + up + (v === 'chime' ? 12 : 0), vol: vol * (k === 1 ? .8 : 1), len: 2.4, pan: (k - 1) * .4, must: true, theme: i })); }
  // No: the open chord goes somewhere else than home, and the tune takes up its next line.
  no(now) { if (!this.segs.length) return; this.turned(); this.free(); Object.assign(this, { mode: 'flow', flow: 0, song: null, split: null }); const q = this.spot(now); this.change(this.words.no, q, { swell: .15 }); [8, 7].forEach((i, k) => this.note('felt', this.fine(q + k * 4), { midi: tuneNote(this.key, i) + (this.key.tonic > 59 ? 0 : 12), vol: .34, len: 2, pan: .3 - k * .6 })); }
  stop(now, i = 0, n = 1) {
    if (!this.segs.length) return; if (this.mode !== 'deal') { this.mode = 'deal'; this.got = i >= n ? n - 1 : i; } this.n = n; const all = stopsOf(n), k = clamp(this.got, 0, n - 1); this.got = k + 1; const q = this.spot(now), t = this.fine(q), idx = all[k], midi = tuneNote(this.key, idx), last = k === n - 1, high = midi + (this.key.tonic > 62 ? 0 : 12), c = this.under(t);
    this.note('felt', t, { midi: high, vol: .85, len: 3.4, must: true, theme: idx }); this.note('chime', t, { midi: high + 12, vol: .26, len: 2, must: true }); this.sing(t, idx, last ? 14 : 13, .95, { must: true }); if (last) return;
    this.ladder(c, high - 13, high - 3).slice(-2).forEach((m, j) => this.note('felt', this.fine(q + 1 + j), { midi: m, vol: .27, len: 2.2, pan: j ? .4 : -.4 }));
  }
  paid(now) {
    if (!this.segs.length) return; Object.assign(this, { mode: 'glow', song: null, split: null, got: 0, flow: 0 }); const q = this.spot(now); this.change(this.words.paid[0], q, { swell: 1 }); const c = this.chord, home = tuneNote(this.key, 5) + (this.key.tonic > 62 ? 0 : 12), l = this.ladder(c, c.bass + 7, home - 1), up = [l[0], l[Math.floor(l.length * .3)], l[Math.floor(l.length * .55)], l.at(-2)];
    up.forEach((m, k) => this.note('felt', this.fine(q + k), { midi: m, vol: .5, len: 3.6, pan: (k - 1.5) * .3, must: true })); this.note('whoosh', this.fine(q), { vol: .3 }); if (this.L.beat > .3) this.note('kick', this.fine(q), { vol: this.L.beat, hit: true });
    this.motif(q + 8, TUNE.A[1], 'chime', .24);
  }
  miss(now) { this.out.push({ v: 'sag', at: now }); if (!this.segs.length) return; Object.assign(this, { mode: 'flow', flow: 0, song: null, split: null, got: 0, quiet: this.step + 14 }); const q = this.spot(now); this.change(this.words.miss, q); const l = this.ladder(this.chord, 57, 74); [l.at(-1), l.at(-3)].forEach((m, k) => this.note('felt', this.fine(q + k * 4), { midi: m, vol: .4 - k * .08, len: 2.4 })); }
  // The lights on the way: a rising chord, which starts again a little higher when it has reached the top.
  light(now, n = 1) { if (!this.segs.length) return; const q = this.spot(now); if (q === this.lightAt) return; this.lightAt = q; this.put(q, (t) => { const l = this.ladder(this.under(t), 74, 98), k = (n - 1) % 7 + Math.min(4, Math.floor((n - 1) / 7) * 2); this.note('chime', t, { midi: l[Math.min(k, l.length - 1)], vol: .27, len: 1, pan: n % 2 ? -.6 : .6 }); }); }
  nut(now, n = 1) { if (!this.segs.length) return; this.put(this.spot(now), (t) => { const l = this.ladder(this.under(t), 72, 93); this.note('pluck', t, { midi: l[[2, 4, 3, 5, 6, 4][n % 6] % l.length], vol: .5, len: .9 }); }); }
  trick(now, kind = 'roll') { if (!this.segs.length) return; const q = this.spot(now); if (kind === 'dive') this.note('whoosh', this.fine(q), { vol: .5, down: true }); const l = this.ladder(this.under(this.fine(q)), 67, 95), run = kind === 'loop' ? [1, 3, 5, 6, 5, 3, 1] : kind === 'dive' ? [6, 4, 2] : [1, 2, 3, 4, 5, 6]; run.forEach((k, j) => this.note('pluck', this.fine(q + j * (kind === 'dive' ? 2 : 1)), { midi: l[Math.min(k, l.length - 1)], vol: .3 + .02 * j, len: .9, pan: Math.sin(j) * .5 })); }
  // One more crow flies along: two notes, each new friend a little higher.
  mate(now, n = 1) { if (!this.segs.length) return; const q = this.spot(now), l = this.ladder(this.under(this.fine(q)), 69, 95), k = Math.min(n, 5); [l[k], l[k + 2]].forEach((m, j) => this.note('pluck', this.fine(q + 2 + j * 2), { midi: m, vol: .36, len: 1.4, pan: n % 2 ? .5 : -.5 })); }
  bell(now, f, vol, len) { if (!this.segs.length) return; this.put(this.spot(now), (t) => this.note('chime', t, { midi: near(this.key, Math.round(69 + 12 * Math.log2(f / 440))), vol: Math.min(.6, vol * 4), len })); }
  // The landing: the first line of the tune once more, slowly, with its own four chords.
  end(now) {
    if (!this.segs.length) return []; this.turned(); this.out = []; this.wait = []; const q = this.spot(now), notes = stopsOf(6), W = this.words; W.end.forEach(([name, s], k) => { this.change(name, q + s * 2, { bar: k > 0, swell: k ? 0 : .3 }); if (k) this.bass(this.fine(q + s * 2), this.chord, k === 3 ? 12 : 5, .9); });
    this.L.sing = Math.max(.6, this.L.sing); this.L.bass = Math.max(.5, this.L.bass); [0, 3, 6, 9, 13, 18].forEach((s, k) => { const t = this.fine(q + s * 2), m = tuneNote(this.key, notes[k]) + (this.key.tonic > 62 ? 0 : 12), c = this.under(t); this.note('felt', t, { midi: m, vol: .72, len: 3, must: true, theme: notes[k] }); this.sing(t, notes[k], k === 5 ? 8 : 5, .8, { must: true }); if (k % 2 === 0 || k === 5) this.note('felt', t, { midi: this.ladder(c, m - 12, m - 3)[0], vol: .3, len: 2.4, pan: -.3 }); });
    const out = this.out; this.out = []; return out;
  }
}

/* ---------- The instruments ---------- */
// Struck and plucked things are worked out once, as numbers, in small pieces so that no picture has to wait. Long notes are plain oscillators.
const RATE = 32000, F = (m) => 440 * 2 ** ((m - 69) / 12);
// One tone that dies away. `secs` is how long until almost nothing is left of it.
function* ring(d, rate, f, vol, secs) { if (f > rate * .45) return; const r = Math.exp(-6.9 / (secs * rate)), a = (6.28318 * f) / rate, c = Math.cos(a) * r, s = Math.sin(a) * r, n = Math.min(d.length, Math.floor(secs * 1.45 * rate)); let x = 0, y = vol; for (let i = 0; i < n;) { for (const to = Math.min(n, i + 24000); i < to; i++) { d[i] += x; const z = x * c + y * s; y = y * c - x * s; x = z; } yield; } }
function finish(d, rate, top = .9, soft = .004) { let m = 1e-9; const n = d.length, a = Math.floor(soft * rate), e = Math.floor(.06 * rate); for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } const k = top / m; for (let i = 0; i < n; i++) d[i] *= k * (i < a ? .5 - .5 * Math.cos((3.14159 * i) / a) : 1) * (i > n - e ? (n - i) / e : 1); }
// Noise that can go round and round: its end runs into its beginning.
function* loop(d, rate, make) { const n = d.length, w = Math.floor(rate * .25), tail = new Float32Array(w); for (let i = 0; i < n + w;) { for (const to = Math.min(n + w, i + 12000); i < to; i++) { const v = make(i); if (i < n) d[i] = v; else tail[i - n] = v; } yield; } for (let i = 0; i < w; i++) { const k = i / w; d[i] = d[i] * Math.sqrt(k) + tail[i] * Math.sqrt(1 - k); } }
function* tapes(c, T) {
  const rnd = dice('tape'), hiss = () => rnd() * 2 - 1, blank = (secs, rate = RATE, ch = 1) => c.createBuffer(ch, Math.floor(secs * rate), rate);
  // The room: noise that dies away and gets darker while it does. It has to have the rate of the loudspeaker.
  { const R = c.sampleRate, b = blank(2.7, R, 2); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), n = d.length, pre = Math.floor(R * (.017 + ch * .004)); let w = 0, u = 0; for (let i = pre; i < n;) { for (const to = Math.min(n, i + 9000); i < to; i++) { const k = (i - pre) / (n - pre), dark = .5 * (1 - k) ** 2 + .045; w += (hiss() - w) * dark; u += (w - u) * .004; d[i] = (w - u) * Math.exp(-5.6 * k) * Math.min(1, (i - pre) / (R * .012)) * (1 - k); } yield; } } T.room = b; }
  { const b = blank(6), d = b.getChannelData(0); let w = 0; yield* loop(d, RATE, () => { w = w * .985 + hiss() * .015; return w * 5; }); T.wind = b; }
  { const b = blank(.5), d = b.getChannelData(0), n = d.length; let p = 0; for (let i = 0; i < n; i++) { const t = i / RATE; p += (6.28318 * (51 + 80 * Math.exp(-t * 34))) / RATE; d[i] = Math.sin(p) * Math.exp(-t * 11) + hiss() * .05 * Math.exp(-t * 220); } finish(d, RATE, .9, .002); T.kick = b; yield; }
  { const b = blank(.34), d = b.getChannelData(0), n = d.length; let w = 0, u = 0; for (let i = 0; i < n; i++) { const t = i / RATE; w += (hiss() - w) * .42; u += (w - u) * .1; d[i] = (w - u) * (Math.exp(-t * 26) + .3 * Math.exp(-t * 9)) * .8; } yield* ring(d, RATE, 186, .2, .13); yield* ring(d, RATE, 278, .07, .09); finish(d, RATE, .8, .004); T.snare = b; yield; }
  { const b = blank(.14), d = b.getChannelData(0), n = d.length; let w = 0, u = 0; for (let i = 0; i < n; i++) { const t = i / RATE; w += (hiss() - w) * .7; u += (w - u) * .45; d[i] = (w - u) * Math.exp(-t * 62); } finish(d, RATE, .6, .0015); T.hat = b; yield; }
  // Dust on the record: a few soft ticks and a very low hiss.
  { const b = blank(7), d = b.getChannelData(0); let w = 0, tick = 0, u = 0; yield* loop(d, RATE, () => { if (rnd() < 7 / RATE) tick = (rnd() < .2 ? 1 : .35) * (rnd() < .5 ? -1 : 1); tick *= .82; w += (hiss() * .03 + tick - w) * .35; u += (w - u) * .02; return (w - u) * .8; }); T.dust = b; }
  // The felt piano: a soft hammer, two strings that are not quite in tune, high tones that die first.
  for (const m of [65, 74, 56, 47, 83, 38, 92]) { const f = F(m), secs = clamp(5.4 - (m - 38) * .06, 2, 4.6), b = blank(secs), d = b.getChannelData(0); for (let k = 1; k < 10; k++) { const g = f * k * Math.sqrt(1 + .00035 * k * k), v = 1 / k ** 1.25 / (1 + (g / 1900) ** 2), long = secs / (1 + .38 * (k - 1)); yield* ring(d, RATE, g * .9997, v, long * .5); yield* ring(d, RATE, g * 1.0004, v * .42, long * 1.1); } yield* ring(d, RATE, 92, .1, .09); yield* ring(d, RATE, 171, .06, .06); let w = 0; for (let i = 0; i < RATE * .05; i++) { w += (hiss() - w) * .12; d[i] += w * .16 * Math.exp((-i / RATE) * 75); } finish(d, RATE, .85, .005); (T.felt ??= []).push({ midi: m, buf: b }); yield; }
  for (const m of [66, 76, 56, 86]) { const f = F(m), b = blank(2.4), d = b.getChannelData(0); for (const [k, v, s] of [[1, 1, 2.6], [1.002, .3, 2.2], [2, .26, 1.4], [3, .11, .9], [4, .04, .6], [7.02, .05, .16], [14.1, .018, .07]]) yield* ring(d, RATE, f * k, v, s); finish(d, RATE, .8, .004); (T.ep ??= []).push({ midi: m, buf: b }); yield; }
  for (const m of [76, 88, 98]) { const f = F(m), b = blank(2.5), d = b.getChannelData(0); for (const [k, v, s] of [[1, 1, 2.6], [1.0015, .4, 2.6], [2, .2, 1.3], [3.01, .07, .7], [5.4, .04, .2]]) yield* ring(d, RATE, f * k, v, s); finish(d, RATE, .7, .003); (T.chime ??= []).push({ midi: m, buf: b }); yield; }
  for (const m of [72, 84]) { const f = F(m), b = blank(1.3), d = b.getChannelData(0); for (const [k, v, s] of [[1, 1, 1.1], [2, .4, .7], [3, .16, .4], [5.8, .07, .09]]) yield* ring(d, RATE, f * k, v, s); finish(d, RATE, .75, .002); (T.pluck ??= []).push({ midi: m, buf: b }); yield; }
  // One minor chord, played by the club next door and moved up and down as a whole.
  { const b = blank(.7), d = b.getChannelData(0); for (const s of [0, 3, 7, 10]) for (let k = 1; k < 7; k++) yield* ring(d, RATE, F(57 + s) * k * (1 + s * .0002), 1 / k, .55 / (1 + k * .15)); finish(d, RATE, .8, .006); T.stab = [{ midi: 57, buf: b }]; yield; }
  { const b = blank(5), d = b.getChannelData(0); let w = 0, u = 0, drop = 0, soft = 0; yield* loop(d, RATE, () => { if (rnd() < 60 / RATE) drop = rnd() ** 3; drop *= .985; soft += (drop - soft) * .05; w += (hiss() * (.16 + soft * .8) - w) * .5; u += (w - u) * .16; return (w - u) * .9; }); T.rain = b; }
}
const WAVES = { cello: [0, 1, .7, .55, .3, .3, .16, .13, .07, .05, .03], reed: [0, 1, .14, .5, .09, .22, .05, .1, .03, .04], flute: [0, 1, .2, .08, .02], warm: [0, 1, .5, .3, .17, .11, .07, .045, .03, .02], round: [0, 1, .4, .13, .05] };

/* ---------- The band ---------- */
let playing = null;
export class Score {
  constructor({ seed = 'x', ctx = null } = {}) { Object.assign(this, { given: ctx, co: new Composer({ seed }), c: null, f: {}, on: [], pads: [], live: 0, most: 0, late: 0, mouth: [], hushed: false }); }
  start() {
    if (this.c || this.over) return; const c = this.given ?? sounds(true); if (!c) return; if (playing && playing !== this) playing.free(.25); if (!this.given) playing = this; this.c = c; const t = c.currentTime, T = (this.T = {}), all = (this.all = []), keep = (n) => (all.push(n), n);
    const gain = (v, to) => { const g = keep(c.createGain()); g.gain.value = v; if (to) g.connect(to); return g; }, filter = (type, f, to, q = .5) => { const b = keep(c.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
    // From back to front: loudspeaker, a soft ceiling, glue, a filter for the top end, the slow wobble of a tape, and the mix.
    this.out = gain(0, c.destination); this.out.gain.setValueAtTime(0, t); this.out.gain.linearRampToValueAtTime(1, t + 1.6); const top = keep(c.createWaveShaper()), N = 2049; top.curve = Float32Array.from({ length: N }, (_, i) => { const x = (i / (N - 1)) * 2 - 1; return .84 * Math.tanh(x * 1.55) / Math.tanh(1.55); }); top.connect(this.out);
    const glue = keep(c.createDynamicsCompressor()); glue.threshold.value = -20; glue.knee.value = 18; glue.ratio.value = 2.2; glue.attack.value = .02; glue.release.value = .28; const trim = gain(.66, top); glue.connect(trim); const dc = filter('highpass', 32, glue, .7); this.tone = filter('lowpass', 5200, dc, .4); const tape = keep(c.createDelay(.4)), shelf = filter('highshelf', 1700, tape); shelf.gain.value = 5; tape.delayTime.value = .012; tape.connect(this.tone); this.mix = gain(.37, shelf);
    const lfo = (f, v, to) => { const o = keep(c.createOscillator()), g = gain(v, to); o.frequency.value = f; o.connect(g); o.start(t); return o; }; lfo(.43, .0011, tape.delayTime); this.vib = keep(c.createOscillator()); this.vib.frequency.value = 5.1; this.vib.start(t);
    // A miss: the tape slows down for a moment. A steady value, smoothed twice, is added to the delay.
    this.sag = keep(c.createConstantSource()); this.sag.offset.value = 0; this.sag.connect(filter('lowpass', 1.1, tape.delayTime, .5)); this.sag.start(t);
    // One room and one echo for everybody.
    this.hall = keep(c.createConvolver()); this.wet = gain(1.5, this.mix); this.hall.connect(this.wet); const echo = (this.echo = keep(c.createDelay(1.2))), back = gain(.4), dull = filter('lowpass', 1500, back, .3); echo.delayTime.value = .6; echo.connect(dull); back.connect(echo); back.connect(this.mix); back.connect(gain(.35, this.hall));
    const bus = (v, room, again, into = this.mix) => { const g = gain(v, into); if (room) g.connect(gain(room, this.hall)); if (again) g.connect(gain(again, echo)); return g; };
    this.keys = bus(.85, .34, .2); this.bright = bus(.6, .6, .42); this.voice = bus(.17, .5, .16); this.drum = bus(.85, 0, 0); this.low = bus(.19, 0, 0); this.padOut = bus(0, .5, 0); this.duck = gain(1, this.padOut); const at = (p, to) => { const n = keep(c.createStereoPanner()); n.pan.value = p; n.connect(to); return n; }; this.pans = [[at(-.72, this.keys), at(-.36, this.keys), this.keys, at(.36, this.keys), at(.72, this.keys)], [at(-.6, this.bright), this.bright, at(.6, this.bright)]];
    // The strings are heard twice: from the left, and a moment later, slightly out of tune, from the right.
    const wide = keep(c.createDelay(.1)); wide.delayTime.value = .019; lfo(.31, .0021, wide.delayTime); wide.connect(at(.6, this.duck)); this.padTone = filter('lowpass', 1500, at(-.6, this.duck), .3); this.padTone.connect(wide);
    // The club: everything through a thick wall, then along the street.
    this.side = keep(c.createStereoPanner()); this.side.connect(bus(1.2, .25, 0)); this.wall = filter('lowpass', 330, this.side, .8); this.wallEcho = gain(.55, echo); this.wall.connect(this.wallEcho);
    this.air = gain(1.15, this.out); this.gust = filter('bandpass', 300, null, .7); this.windy = gain(0, this.air); this.gust.connect(this.windy); this.waves = {}; for (const k in WAVES) this.waves[k] = c.createPeriodicWave(new Float32Array(WAVES[k].length), Float32Array.from(WAVES[k]));
    this.work = tapes(c, T); this.build(this.given ? 1e9 : 12); this.ahead = .12; this.gap = .02; this.tuned = -1; this.co.feel(this.f); if (!this.given) { this.seen = performance.now(); this.timer = setInterval(() => { const idle = performance.now() - this.seen; if (idle > 1500) this.sleep(true); else if (idle > 80) { this.ahead = .32; this.pump(); } }, 100); }
  }
  wake() { if (!this.c) this.start(); else this.hush(false); }
  // Works out the next bits of the instruments, but for no longer than `ms`.
  build(ms) { const t0 = performance.now(), T = this.T; while (this.work) { if (this.work.next().done) this.work = null; if (performance.now() - t0 > ms) break; } if (T.room && !this.hall.buffer) { this.hall.buffer = T.room; } for (const [k, to] of [['wind', this.gust], ['dust', this.mix], ['rain', this.air]]) if (T[k] && !this[`${k}Loop`] && (k !== 'rain' || COLOUR[this.co.sky].rain)) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = T[k]; s.loop = true; g.gain.value = k === 'wind' ? 1 : 0; s.connect(g); g.connect(to); s.start(c.currentTime); this[`${k}Loop`] = g; this.all.push(s, g); } }

  /* ---------- Called for every picture ---------- */
  feel(f) {
    Object.assign(this.f, f); const c = this.c; if (!c) return; this.co.feel(f); const real = performance.now(), dt = this.given ? .033 : clamp((real - this.seen) / 1000, 0, .5); this.seen = real; this.gap = Math.max(dt, this.gap * .96); if (this.asleep) this.sleep(false); this.ahead = clamp(this.gap * 1.6 + .05, .1, .32); const now = c.currentTime; if (this.work) this.build(.6); else if (!this.rainLoop && COLOUR[this.co.sky].rain) this.build(0); if (now - this.tuned > .09) { this.tuned = now; this.mood(now); } this.pump();
  }
  // Slow things that follow the flight: how open the sound is, how big the room, wind, rain and dust.
  mood(now) {
    const { f, co } = this, K = COLOUR[co.sky], fog = clamp(f.fog ?? 0, 0, 1), up = clamp((f.up ?? 10) / 25, 0, 1), set = (p, v, s = .3) => p.setTargetAtTime(v, now, s), beat = co.segs.at(-1)?.len ?? .2; set(this.tone.frequency, Math.exp(mix(Math.log(K.open * (f.low ? .55 : 1)), Math.log(620), fog)), .35); set(this.padTone.frequency, mix(750, 1450, up) * (K.open / 6000) ** .4 * (1 + .4 * co.L.field), .6); set(this.wet.gain, 1.35 + .5 * co.L.field + .5 * fog + .25 * up, .6); set(this.padOut.gain, .14 * co.L.pad, .5); set(this.echo.delayTime, beat * 3, .8);
    if (this.rainLoop) set(this.rainLoop.gain, K.rain ? .055 : 0, 1.6); if (this.dustLoop) set(this.dustLoop.gain, .16 + .16 * co.L.street, .8); this.wind(f.v ?? 30, f.fold ?? 0);
  }
  wind(v, fold) { const c = this.c; if (!c || !this.gust) return; const t = c.currentTime; this.gust.frequency.setTargetAtTime(170 + (v - 20) * 19 + fold * 380, t, .18); this.windy.gain.setTargetAtTime(clamp(.035 + (v - 20) * .0045 + fold * .07, 0, .24) * (COLOUR[this.co.sky].breath ? 1.4 : 1), t, .2); }
  pump() { const c = this.c; if (!c || this.hushed || this.asleep) return; const now = c.currentTime; this.sweep(now); for (const n of this.co.until(now, now + this.ahead)) this.play(n); }
  tell(what, ...a) { if (!this.c || this.hushed || this.asleep) return; this.co[what](this.c.currentTime, ...a); this.pump(); }

  /* ---------- What the game reports ---------- */
  pass(o) { this.tell('pass', o); } light(n) { this.tell('light', n); } nut(n) { this.tell('nut', n); } stop(i, n) { this.tell('stop', i, n); } deal(n) { this.tell('deal', n); } no() { this.tell('no'); } paid(n) { this.tell('paid', n); } miss() { this.tell('miss'); } trick(kind) { this.tell('trick', kind); } mate(n) { this.tell('mate', n); }
  later(sky) { this.co.later(sky); }
  bell(f, at = 0, vol = .07, len = 1.1) { if (this.c) this.co.bell(this.c.currentTime + at, f, vol, len); }
  thud() { const c = this.c; if (!c || !this.T.kick) return; const t = c.currentTime + .004; this.shot(this.T.kick, { at: t, vol: .5, rate: .8 }, this.drum); this.leaves(); }
  leaves() { const c = this.c; if (!c || !this.T.wind) return; const t = c.currentTime + .004; if (t - this.late < .12) return; this.late = t; this.noise({ at: t, vol: .5, type: 'highpass', f: 1900, to: 3200, rise: .02, len: .42 }); }
  caw(side = 0) { const c = this.c; if (!c) return; const t = c.currentTime + .01, p = c.createStereoPanner(); p.pan.value = clamp(side, -1, 1) * .8; p.connect(this.keys); const all = [p]; for (const at of [0, .26]) { const o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(560, t + at); o.frequency.exponentialRampToValueAtTime(380, t + at + .19); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(1500, t + at); b.frequency.exponentialRampToValueAtTime(950, t + at + .19); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(.16, t + at, .012); g.gain.setTargetAtTime(0, t + at + .13, .03); o.connect(b).connect(g).connect(p); o.start(t + at); o.stop(t + at + .4); all.push(o, b, g); } this.keep(all, t, t + .75); }

  /* ---------- Playing one note ---------- */
  keep(nodes, from, to, more = {}) { this.on.push({ nodes, from, to, ...more }); this.live += nodes.length; if (this.live > this.most) this.most = this.live; }
  drop(r) { for (const n of r.nodes) { try { n.stop?.(); } catch { /* it never began */ } n.disconnect(); } this.live -= r.nodes.length; }
  sweep(now) { if (this.on.some((r) => r.to < now)) this.on = this.on.filter((r) => r.to >= now || (this.drop(r), false)); if (this.pads.some((r) => r.off !== null && r.off + 2.6 < now)) this.pads = this.pads.filter((r) => r.off === null || r.off + 2.6 >= now || (this.drop(r), false)); }
  play(n) {
    // Sixty small parts at once are enough. What is only decoration is left out first, the beat and the bass last.
    const full = !n.must && this.live > (['kick', 'snare', 'bass', 'heart'].includes(n.v) ? 70 : n.song ? 60 : 53), { T } = this, pan = (k) => { const a = this.pans[k], m = a.length >> 1; return a[clamp(Math.round(n.pan / (.72 / m)) + m, 0, m * 2)]; }; if (full && !['pad', 'cut', 'sag'].includes(n.v)) return;
    switch (n.v) {
      case 'pad': return this.pad(n); case 'cut': return this.cut(n.at); case 'sing': return this.sing(n); case 'felt': case 'ep': return this.strike(n, T[n.v], pan(0), n.v === 'ep' ? .62 : 1); case 'chime': case 'pluck': return this.strike(n, T[n.v], pan(1), 1);
      case 'kick': this.duck.gain.setTargetAtTime(1 - .3 * n.vol, n.at, .012); this.duck.gain.setTargetAtTime(1, n.at + .1, .16); return this.shot(T.kick, n, this.drum, .74); case 'snare': return this.shot(T.snare, n, this.drum, .54); case 'hat': return this.shot(T.hat, n, this.drum, .5); case 'heart': return this.shot(T.kick, { ...n, rate: .74 }, this.drum, .5);
      case 'club': this.side.pan.setTargetAtTime(n.pan * .7, n.at, .3); return this.shot(T.kick, n, this.wall, .3); case 'stab': return this.strike({ ...n, len: .6 }, T.stab, this.wall, .5);
      case 'bass': { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.setPeriodicWave(this.waves.round); o.frequency.value = F(n.midi); g.gain.setValueAtTime(0, n.at); g.gain.setTargetAtTime(n.vol, n.at, .014); g.gain.setTargetAtTime(n.vol * .6, n.at + .12, .5); g.gain.setTargetAtTime(0, n.at + n.len, .09); o.connect(g).connect(this.low); o.start(n.at); o.stop(n.at + n.len + .7); return this.keep([o, g], n.at, n.at + n.len + .75, n); }
      case 'whoosh': return this.noise({ at: n.at, vol: n.vol * .5, type: 'bandpass', f: n.down ? 1500 : 500, to: n.down ? 320 : 1700, rise: n.down ? .12 : .5, len: n.down ? .8 : 1.4 }); case 'sag': this.sag.offset.setTargetAtTime(.075, n.at, .3); return this.sag.offset.setTargetAtTime(0, n.at + 1.1, 5);
    }
  }
  strike(n, tape, to, loud) { if (!tape) return; let q = tape[0]; for (const x of tape) if (Math.abs(x.midi - n.midi) < Math.abs(q.midi - n.midi)) q = x; const c = this.c, s = c.createBufferSource(), g = c.createGain(), rate = 2 ** ((n.midi - q.midi) / 12), own = q.buf.duration / rate, end = Math.min(own, n.len + .5); s.buffer = q.buf; s.playbackRate.value = rate; g.gain.setValueAtTime(n.vol * loud, n.at); if (end < own) g.gain.setTargetAtTime(0, n.at + n.len, .11); s.connect(g).connect(to); s.start(n.at); s.stop(n.at + end); this.keep([s, g], n.at, n.at + end + .03, n); }
  shot(buf, n, to, loud = 1) { if (!buf) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), rate = n.rate ?? 1; s.buffer = buf; s.playbackRate.value = rate; g.gain.value = n.vol * loud; s.connect(g).connect(to); s.start(n.at); this.keep([s, g], n.at, n.at + buf.duration / rate + .03); }
  noise({ at, vol, type, f, to, rise, len }) { if (!this.T.wind) return; const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.T.wind; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.setTargetAtTime(0, at + rise, (len - rise) / 3.5); s.connect(b).connect(g).connect(this.air); s.start(at, (at * 1.7) % 5); s.stop(at + len + .4); this.keep([s, b, g], at, at + len + .45); }
  // One singer has one mouth: a new note ends the one before, and slides over from it.
  sing(n) {
    const c = this.c, was = this.mouth[n.part], o = c.createOscillator(), g = c.createGain(), b = n.part ? null : c.createBiquadFilter(), v = n.part ? null : c.createGain(), flute = n.tone === 'flute', f = F(n.midi), slow = flute ? .16 : .1; if (was && was.to > n.at && this.on.includes(was)) { was.g.gain.cancelScheduledValues(n.at); was.g.gain.setTargetAtTime(0, n.at, .06); was.o.stop(n.at + .5); was.to = n.at + .55; }
    o.setPeriodicWave(this.waves[n.tone]); if (n.from && Math.abs(n.from - n.midi) < 13 && was && was.to > n.at) { o.frequency.setValueAtTime(F(n.from), n.at); o.frequency.exponentialRampToValueAtTime(f, n.at + .085); } else o.frequency.value = f; 
    if (!n.part) { b.type = 'lowpass'; b.Q.value = .6; b.frequency.setValueAtTime(f * 1.8 + 300, n.at); b.frequency.setTargetAtTime(f * 3 + 900, n.at, .35); v.gain.setValueAtTime(0, n.at); v.gain.setTargetAtTime(flute ? 7 : 10, n.at + .35, .4); this.vib.connect(v).connect(o.detune); } g.gain.setValueAtTime(0, n.at); g.gain.setTargetAtTime(n.vol * .78, n.at, slow); g.gain.setTargetAtTime(n.vol, n.at + .4, .5); g.gain.setTargetAtTime(0, n.at + n.len, .18); if (n.part) o.connect(g); else o.connect(b).connect(g); g.connect(this.voice); const to = n.at + n.len + .9; o.start(n.at); o.stop(to); this.keep(n.part ? [o, g] : [o, b, g, v], n.at, to + .02, { song: n.song, g, o }); this.mouth[n.part] = this.on.at(-1);
  }
  // The strings: a note that is in both chords is held over, the others change softly.
  pad(n) {
    const c = this.c; for (const p of this.pads) if (p.off === null && !n.up.includes(p.midi)) { p.g.gain.cancelScheduledValues(n.at); p.g.gain.setTargetAtTime(0, n.at, .42); p.off = n.at; }
    for (const m of n.up) { if (this.pads.some((p) => p.off === null && p.midi === m)) continue; const g = c.createGain(), o = c.createOscillator(); o.setPeriodicWave(this.waves.warm); o.frequency.value = F(m); o.detune.value = (m % 3) * 3 - 3; o.connect(g); o.start(n.at); g.gain.setValueAtTime(0, n.at); g.gain.setTargetAtTime(.5, n.at, n.swell ? .28 : .5); g.connect(this.padTone); this.pads.push({ midi: m, nodes: [o, g], g, from: n.at, off: null }); this.live += 2; }
    if (this.live > this.most) this.most = this.live; if (n.swell) { this.duck.gain.setTargetAtTime(1 + n.swell * .9, n.at, .35); this.duck.gain.setTargetAtTime(1, n.at + 1.6, 1.1); }
  }
  // Takes back what was written after this moment, because the game went another way.
  cut(at) { this.on = this.on.filter((r) => !(r.song && r.from >= at - .002) || (this.drop(r), false)); this.pads = this.pads.filter((p) => { if (p.from >= at - .002) { this.drop(p); return false; } if (p.off !== null && p.off >= at - .002) { p.g.gain.cancelScheduledValues(p.off - .001); p.g.gain.setTargetAtTime(.5, at, .3); p.off = null; } return true; }); }

  /* ---------- Off, on and over ---------- */
  sleep(yes) { if (!this.c || !!this.asleep === yes) return; this.asleep = yes; if (!this.hushed) this.out.gain.setTargetAtTime(yes ? 0 : 1, this.c.currentTime, .3); }
  hush(yes) { if (this.left && yes) return this.free(.25); if (!this.c) return; if (this.hushed && !yes) this.co.again(); this.hushed = yes; const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(yes ? 0 : 1, t, .08); }
  end() {
    const c = this.c; if (!c) { this.over = true; return; } if (this.hushed || this.asleep) return this.free(.25); clearInterval(this.timer); const t = c.currentTime; this.cut(t + .01); for (const n of this.co.end(t)) this.play(n); this.c = null; this.over = true; this.left = c;
    this.windy.gain.setTargetAtTime(0, t, 1.2); this.rainLoop?.gain.setTargetAtTime(0, t, 1.2); this.padOut.gain.setTargetAtTime(.13, t, .6); this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(1, t, .2); this.out.gain.setTargetAtTime(0, t + 4.65, .29); if (!this.given) setTimeout(() => this.free(), 5900);
  }
  // Stops and lets go of every part, after a short fade.
  free(fade = 0) { const c = this.c ?? this.left; if (!c) return; clearInterval(this.timer); this.c = null; this.left = null; this.over = true; if (playing === this) playing = null; const go = () => { for (const r of [...this.on, ...this.pads]) this.drop(r); for (const n of this.all) { try { n.stop?.(); } catch { /* it never began */ } n.disconnect(); } this.on = []; this.pads = []; this.all = []; this.T = {}; }; if (!fade) return go(); const t = c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, fade / 4); setTimeout(go, fade * 1500); }
}
