// The land that never ends: park, street, field, and at the start of each leg the way parts into three. Offers hang over the ways.
// Everything grows out of the ground far ahead and is forgotten behind. Heights and sideways places are the same sums as LONG in shaders.js.
// Every second street is a canal.
import { clamp, dice, light as L, mix, Shape, smooth, unit } from './gl.js';
import { awning, balcony, bus, car, COATS, crown, house, kite, lamp, person, plane, rider, skyline, stall, train, trunk, viaduct, WALLS } from './world.js';
import { feld, heide, kiez, shapes as living } from './life.js';
import { arm, letter, letterbox, pole } from './post.js';

import { PART, STEP } from './offers.js';

// How far apart the ways lie, in metres.
export const WIDE = 36.4, PARK = 0, STREET = 1, FIELD = 2;
const SLOPE = [.085, .035, .022], WHITE = [1, 1, 1], none = [0, 0], tint = [0, 1], DIM = L('#15181c');

/* ---------- Shapes that only the long land has ---------- */
// A round pillar full of posters, as on every Berlin corner.
function pillar() { const s = new Shape(), g = L('#2f4a3f'); s.pipe([[0, 0, 0, .78], [0, .35, 0, .78]], 14, g, none); s.pipe([[0, .35, 0, .7], [0, 2.9, 0, .7]], 14, (i, k) => (k % 5 < 2 ? WHITE : k % 5 < 4 ? L('#e9dcc0') : L('#c9562d')), (p) => [0, p[1] > 1 ? .8 : 0]); s.pipe([[0, 2.9, 0, .95], [0, 3.1, 0, .95], [0, 3.5, 0, .5], [0, 3.9, 0, .1]], 14, g, none); return s; }
function umbrella() { const s = new Shape(); s.pipe([[0, 0, 0, .05], [0, 2.5, 0, .04]], 5, L('#8c8f90'), none); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832; s.tri([0, 2.85, 0], [Math.cos(b) * 1.75, 2.25, Math.sin(b) * 1.75], [Math.cos(a) * 1.75, 2.25, Math.sin(a) * 1.75], i % 2 ? WHITE : L('#efe6d2'), i % 2 ? tint : none); } s.pipe([[0, .72, 0, .62], [0, .78, 0, .62]], 10, L('#b9b2a4'), none); for (const a of [.6, 2.7, 4.6]) { s.box(Math.cos(a) * 1.1, .42, Math.sin(a) * 1.1, .42, .06, .42, L('#6b4a2e'), none); s.box(Math.cos(a) * 1.3, .44, Math.sin(a) * 1.3, .4, .5, .06, L('#6b4a2e'), none); } return s; }
function bench() { const s = new Shape(), w = L('#7a5636'); for (let i = 0; i < 3; i++) { s.box(-.18 + i * .18, .44, 0, .14, .05, 1.9, w, none); s.box(-.34, .62 + i * .16, 0, .05, .12, 1.9, w, none); } for (const z of [-.8, .8]) s.box(-.05, 0, z, .5, .46, .06, DIM, none); return s; }
// The gardens on the old airfield: beds made of old wood, with sunflowers.
function bed(rnd) { const s = new Shape(), green = ['#4f7a2a', '#6a8f35', '#3d6628'].map((c) => L(c)); s.box(0, 0, 0, 1.5, .55, 2.6, L('#7a5b3c'), none); for (let i = 0; i < 9; i++) s.ball(-.45 + rnd() * .9, .62 + rnd() * .2, -1 + rnd() * 2, .24, .26, .24, green[i % 3], 5, [rnd() * .3, 0]); for (let i = 0; i < 4; i++) { const x = -.5 + rnd(), z = -1 + rnd() * 2, y = 1.5 + rnd() * .7; s.pipe([[x, .5, z, .025], [x + .05, y, z, .02]], 4, green[0], (p) => [p[1] * .2, 0]); s.pipe([[x + .05, y, z - .02, .26], [x + .05, y, z - .06, .2]], 9, L('#f0b41c'), [y * .2, 0]); s.ball(x + .05, y, z - .08, .1, .1, .04, L('#3c2412'), 6, [y * .2, 0]); } return s; }
function sheep() { const s = new Shape(), wool = L('#e6dfd0'), dark = L('#2a2522'); s.ball(0, .72, 0, .36, .34, .56, wool, 8, none); s.ball(0, .86, .26, .3, .28, .32, wool, 7, none); s.ball(0, .88, .64, .13, .17, .2, dark, 6, none); for (const x of [-.16, .16]) for (const z of [-.32, .3]) s.box(x, 0, z, .08, .45, .08, dark, none); return s; }
function goose() { const s = new Shape(), g = L('#8f8d8f'), d = L('#4b4d55'); s.pipe([[0, 0, -.42, .03], [0, .02, -.2, .13], [0, .02, .08, .15], [0, .06, .28, .08], [0, .1, .36, .07], [0, .08, .46, .015]], 7, (i) => (i > 3 ? d : g), none); for (const k of [-1, 1]) { s.tri([k * .08, .05, .18], [k * .62, .08, .02], [k * .1, .04, -.16], L('#c9c7c4'), none, [0, 1, 0]); s.tri([k * .62, .08, .02], [k * .56, .07, -.16], [k * .1, .04, -.16], d, none, [0, 1, 0]); } return s; }
// On the canal.
function dinghy() { const s = new Shape(), skin = L('#c98f6b'); s.ring(0, 0, 0, .62, .2, WHITE, 18, 7, tint); const n = s.n; for (let i = 0; i < n; i++) { const o = i * 11, x = s.v[o], y = s.v[o + 1], z = s.v[o + 2], nx = s.v[o + 3], ny = s.v[o + 4], nz = s.v[o + 5]; s.v[o] = x * 1.15; s.v[o + 1] = z + .12; s.v[o + 2] = y * 2; s.v[o + 3] = nx; s.v[o + 4] = nz; s.v[o + 5] = ny; } s.box(0, .02, 0, 1.2, .06, 2.1, L('#4c4f52'), none); for (const [x, z, c, r] of [[-.2, -.55, '#e9e2d0', .2], [.2, .25, '#1f5f8a', -.3], [-.18, .8, '#d23c2a', .1]]) { s.pipe([[x, .18, z, .17], [x, .62, z - .04, .15], [x, .78, z - .05, .06]], 7, L(c), none); s.ball(x, .93, z - .05, .11, .13, .12, skin, 7, none); s.ball(x, .97, z - .075, .12, .12, .12, L('#2b1f18'), 6, none); s.pipe([[x, .2, z, .08], [x + r, .32, z + .34, .07], [x + r, .14, z + .52, .05]], 5, L('#3a4358'), none); } s.pipe([[.55, .3, -.3, .02], [1.25, -.05, .1, .02]], 4, L('#e9e2d0'), none); return s; }
function barge() { const s = new Shape(), w = L('#e9e2d0'), g = L('#22303a'); s.pipe([[0, .25, -8, .1], [0, .25, -7, 1], [0, .25, 0, 1.35], [0, .25, 6.4, 1.2], [0, .45, 8, .1]], 10, WHITE, tint); s.box(0, .95, 0, 2.3, .12, 13, L('#7a5b3c'), none); s.box(0, 1, -1, 2, 1.35, 8.4, w, none); s.box(0, 2.35, -1, 2.25, .1, 8.8, WHITE, tint); for (let i = 0; i < 5; i++) s.box(0, 1.45, -4.1 + i * 1.6, 2.04, .55, .9, g, none); for (let i = 0; i < 5; i++) s.ball((i % 2 ? .7 : -.6), 2.6, -4 + i * 1.5, .34, .3, .34, L(['#4f7a2a', '#6a8f35', '#b8322a'][i % 3]), 6, none); s.pipe([[.7, 2.4, 2, .06], [.7, 3.1, 2, .06]], 6, g, none); for (const k of [-1, 1]) s.pipe([[k * 1.05, 1, 4, .03], [k * 1.05, 1.7, 4, .03], [k * 1, 1.7, 6.3, .03], [0, 1.75, 7.4, .03]], 4, g, none); return s; }
function swan() { const s = new Shape(), o = L('#e08a2c'); s.ball(0, .16, 0, .26, .24, .5, WHITE, 9, none); s.pipe([[0, .25, .36, .1], [0, .5, .5, .07], [0, .74, .42, .055], [0, .82, .5, .07], [0, .8, .6, .05]], 7, WHITE, none); s.pipe([[0, .79, .62, .035], [0, .75, .74, .01]], 5, o, none); for (const k of [-1, 1]) s.tri([k * .2, .3, .2], [k * .3, .42, -.42], [k * .06, .4, -.5], WHITE, none, [k * .4, .9, 0]); return s; }
// Things in the way. They are big and simple, because they come fast.
function balloon() { const s = new Shape(), N = 16, M = 10, at = (i, k) => { const a = (i / M) * 2.75, b = (k / N) * 6.2832, r = Math.sin(a) * (a > 1.9 ? 1 - (a - 1.9) * .12 : 1); return [r * Math.cos(b), Math.cos(a) * 1.08, r * Math.sin(b)]; }; for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const q = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], n = at(i + .5, k + .5), c = k % 4 < 2 ? WHITE : L('#f3ead8'); s.quad(...q, c, k % 4 < 2 ? tint : none, n); } for (let k = 0; k < 4; k++) { const b = k * 1.5708 + .78; s.pipe([[Math.cos(b) * .36, -.98, Math.sin(b) * .36, .012], [Math.cos(b) * .15, -1.42, Math.sin(b) * .15, .012]], 3, DIM, none); } s.box(0, -1.66, 0, .36, .26, .36, L('#8a5a30'), none); return s; }
function load() { const s = new Shape(); s.box(0, -1, 0, 2, 2, 2, WHITE, tint); for (let i = -4; i <= 4; i++) for (const z of [-1.03, 1.03]) s.box(i * .22, -.95, z, .07, 1.9, .05, L('#d0d0d0'), tint); for (const y of [-1.02, .93]) for (const z of [-1.02, 1.02]) s.box(0, y, z, 2.06, .1, .1, L('#c8c8c8'), tint); for (const x of [-.95, .95]) for (const z of [-.95, .95]) s.pipe([[x, 1, z, .02], [0, 2.4, 0, .02]], 3, DIM, none); s.pipe([[0, 2.4, 0, .03], [0, 14, 0, .03]], 4, DIM, none); return s; }
function crane() { const s = new Shape(), y = L('#e8b11c'); const mast = (x0, y0, x1, y1, w) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.pipe(y0 === y1 ? [[x0, y0 + a * w, b * w, .09], [x1, y1 + a * w, b * w, .09]] : [[x0 + a * w, y0, b * w, .09], [x1 + a * w, y1, b * w, .09]], 4, y, none); const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 2)); for (let i = 0; i < n; i++) { const p = (t, a, b) => (y0 === y1 ? [mix(x0, x1, t), y0 + a * w, b * w, .05] : [x0 + a * w, mix(y0, y1, t), b * w, .05]), k = i % 2 ? 1 : -1; for (const b of [-1, 1]) s.pipe([p(i / n, -k, b), p((i + 1) / n, k, b)], 3, y, none); } }; mast(0, 0, 0, 33, .7); mast(-9, 33.8, 34, 33.8, .6); s.box(-7.5, 31.6, 0, 3, 2.2, 1.6, L('#9a958a'), none); s.box(1, 31, 0, 1.7, 2.2, 1.7, WHITE, none); s.pipe([[0, 34, 0, .2], [0, 39, 0, .1]], 4, y, none); s.pipe([[0, 39, 0, .04], [30, 34.4, 0, .04]], 3, DIM, none); s.pipe([[0, 39, 0, .04], [-8, 34.4, 0, .04]], 3, DIM, none); return s; }
// An acorn. The dark cap is there so that nobody takes it for a ball that is in the way.
function nut() { const s = new Shape(), a = L('#ffb52e'), c = L('#f0a024'), b = L('#7a4a1c'); for (let i = 0; i < 9; i++) for (let k = 0; k < 14; k++) { const at = (u, v) => { const p = (u / 9) * 3.1416, q = (v / 14) * 6.2832, w = 1 + .07 * Math.sin(q * 5 + Math.sin(p * 4) * 1.4) + (Math.abs(Math.sin(q)) < .3 ? .09 : 0); return [Math.sin(p) * Math.cos(q) * .33 * w, Math.cos(p) * .4, Math.sin(p) * Math.sin(q) * .33 * w]; }, m = at(i + .5, k + .5); s.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), i < 3 ? b : k % 2 ? a : c, none, unit(m)); } return s; }
function hangar() { const s = new Shape(), roof = L('#6f7a80'), wall = L('#a3998a'); s.box(0, 0, 0, 16, 5, 26, wall, none); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, b = ((i + 1) / 9) * Math.PI, p = (t, z) => [-Math.cos(t) * 8.2, 5 + Math.sin(t) * 3.2, z]; s.quad(p(a, 13.2), p(b, 13.2), p(b, -13.2), p(a, -13.2), roof, none, [-Math.cos((a + b) / 2), Math.sin((a + b) / 2) + .3, 0]); s.tri([0, 5, -13], p(b, -13), p(a, -13), wall, none, [0, 0, -1]); } s.box(0, 0, -13.05, 11, 4.4, .12, L('#3d474d'), none); return s; }

/* ---------- The land and what stands on it ---------- */
export class Trail {
  constructor({ seed, few = false, sky }) {
    Object.assign(this, { few, sky, rnd: dice(seed), turns: 1, at: 1.1, legs: [], front: 260, built: 0, goal: 260, rows: {}, soft: [], bulbs: [], strung: [], hard: [], fog: [], queue: [], fresh: false, cut: null, now: 0, from: -40 });
    const rnd = dice('shapes'), shapes = { house: house(), person: person(), rider: rider(), car: car(), bus: bus(), stallA: stall(rnd), stallB: stall(rnd), balcony: balcony(), awning: awning(), lamp: lamp(), kite: kite(), train: train(), pillar: pillar(), umbrella: umbrella(), bench: bench(), bedA: bed(rnd), bedB: bed(rnd), sheep: sheep(), goose: goose(), crane: crane(), hangar: hangar(), dinghy: dinghy(), barge: barge(), swan: swan(), plane: new Shape(), bridge: new Shape(), ...living(dice('life')) };
    plane(shapes.plane, 0, 0, 0); viaduct(shapes.bridge, { fall: () => 0, y: () => 0 }, 0, [-60, -48.4, -24.4, -12, 12, 24.4, 48.4, 60]);
    this.world = { parts: [...Object.entries(shapes).map(([name, shape]) => ({ name, program: name === 'house' ? 'house' : 'thing', shape, list: [] })), ...['round', 'tall', 'thin'].flatMap((k) => [{ name: `${k}Leaf`, program: 'leaf', shape: crown(k, few ? 80 : 130, rnd), list: [] }, { name: `${k}Trunk`, program: 'thing', shape: trunk(k), list: [] }]),
      { name: 'balloon', program: 'thing', shape: balloon(), list: [], all: true }, { name: 'load', program: 'thing', shape: load(), list: [], all: true }, { name: 'nut', program: 'thing', shape: nut(), list: [], all: true }, ...Object.entries({ letter, pole, arm, letterbox }).map(([name, shape]) => ({ name, program: 'thing', shape: shape(), list: [], all: true })),
      { name: 'far', program: 'thing', shape: skyline({ end: -620 }, dice('far')), list: [[0, 0, 0, 0, 1, 1, 1, 0, ...WHITE, 0]], all: true, far: .8, dark: false }] };
    this.names = this.world.parts.map((p) => p.name).filter((n) => !['balloon', 'load', 'nut', 'far', 'letter', 'pole', 'arm', 'letterbox'].includes(n));
  }

  /* ---------- The lie of the land ---------- */
  bend(z) { return this.turns * (24 * Math.sin(z * .0047 + this.at) + 6 * Math.sin(z * .0118 + this.at * 2)); }
  leg(z) { const a = this.legs; let l = a[0]; for (let i = 1; i < a.length; i++) if (z >= a[i].z) l = a[i]; return l; }
  fall(z) { const l = this.leg(z); return l.y - SLOPE[l.kind] * (z - l.z); }
  apart(z, l = this.leg(z)) { return l.parts ? WIDE * smooth(8, 136, z - l.z) : 0; }
  kind(z, k) { let s = 0; const a = this.legs; for (let i = 0; i < a.length; i++) if (a[i].kind === k) s += smooth(a[i].z - 12, a[i].z + 8, z) * (i + 1 < a.length ? 1 - smooth(a[i + 1].z - 12, a[i + 1].z + 8, z) : 1); return Math.min(s, 1); }
  park(z) { return this.kind(z, PARK); } street(z) { return this.kind(z, STREET); } field(z) { return this.kind(z, FIELD); }
  // Where there is water in the middle of the street.
  water(z) { let s = 0; const a = this.legs; for (let i = 0; i < a.length; i++) if (a[i].canal) s += smooth(a[i].z + 3, a[i].z + 11, z) * (i + 1 < a.length ? 1 - smooth(a[i + 1].z - 14, a[i + 1].z - 6, z) : 1); return s; }
  lane(x, z) { const l = this.leg(z), s = this.apart(z, l), d = x - l.x; return s < .5 ? d : d - s * clamp(Math.floor(d / s + .5), -1, 1); }
  y(x, z) { const l = this.leg(z), d = this.lane(x, z), k = this.park(z), far = smooth(90, 420, Math.abs(x - l.x)); return this.fall(z) - (l.canal ? this.water(z) * 2.2 * (1 - smooth(5.7, 6.7, Math.abs(d))) : 0) + k * (2.2 * Math.cos(d * .1) * Math.sin(z * .052) + 1.1 * Math.cos(d * .23) * Math.sin(z * .087 + 2) + Math.min(d * d * .008, 13)) + this.field(z) * .5 * Math.cos(d * .08) * Math.sin(z * .021) + (1 - this.street(z)) * (1 - k) * far * 3; }
  // Where the middle of a way lies: -1 is the left one, 0 goes straight on, 1 is the right one.
  middle(z, way = 0, l = this.leg(z)) { return l.x + way * this.apart(z, l); }
  room(z) { return mix(mix(14, 15, this.field(z)), 10.3, this.street(z)); }
  get uniforms() { const u = new Float32Array(16).fill(1e9), a = this.legs.slice(-4); a.forEach((l, i) => u.set([l.z, l.y, l.kind + (l.parts ? 0 : 10) + (l.canal ? 100 : 0), l.x], i * 4)); for (let i = a.length; i < 4; i++) u[i * 4 + 2] = 5; return { uLegs: u, uWays: [0, 1, 2, 3].map((i) => a[i]?.lean ?? 0), uLand: [this.turns, this.at], uFront: this.front }; }

  /* ---------- Growing ---------- */
  // A new leg. The three ways are planted at once, as far as anybody can see down them; `go(way, end)` plants the rest of the one that is flown.
  add({ z, kind, x = 0, parts = true, see = 3, canal = false }) {
    const l = { z, y: this.legs.length ? this.fall(z) : 0, kind, x, parts, canal, got: 0, ways: [-1, 0, 1], rows: {} }; this.legs.push(l); while (this.legs.length > 4) this.legs.shift();
    if (parts) this.later(z, () => this.fork(l)); for (let j = 0; j < see; j++) this.stretch(l, j, parts ? [-1, 0, 1] : [0]); return l;
  }
  stretch(l, j, ways) { if (j < l.got) return; l.got = j + 1; const z = l.z + (l.parts ? PART : 0) + j * STEP; this.later(z, () => { [this.wood, this.town, this.meadow][l.kind].call(this, l, z, z + STEP, ways, j); [heide, kiez, feld][l.kind](this, l, z, z + STEP, ways, j); this.goal = Math.max(this.goal, z + STEP); }); }
  later(z, f) { this.queue.push({ z, f }); }
  // The way is chosen and its length is known: what is missing up to its end is planted now.
  // What was planted beyond it, only for the view, sinks back into the ground before the next leg begins there.
  go(l, way, end) { l.way = way; this.cut = end; this.queue = this.queue.filter((q) => q.z < end - 1); for (let j = l.got; l.z + (l.parts ? PART : 0) + j * STEP < end - 1; j++) this.stretch(l, j, [way]); }
  // One piece of work for every picture, so that nothing stutters. Gives back the new lists when all is done.
  work(dt, z) { this.now += dt; this.from = z; for (const l of this.legs) if (l.way) l.lean = clamp((l.lean ?? 0) + l.way * dt * 1.4, -1, 1);
    if (this.cut !== null) { if (this.front > this.cut + 30) { this.front = Math.max(this.cut + 30, this.front - dt * Math.max(200, (this.front - this.cut) * 4)); return null; } this.forget(this.cut); this.cut = null; }
    if (this.queue.length) { this.queue.shift().f(); if (!this.queue.length) this.fresh = true; }
    const most = Math.min(this.goal + 40, z + 560); if (this.front < most) this.front = Math.min(most, this.front + dt * Math.max(130, (most - this.front) * 1.6));
    if (!this.fresh || this.queue.length) return null; this.fresh = false;
    const old = z - 70, out = {}; for (const n of this.names) { const rows = (this.rows[n] ?? []).filter((r) => r[2] > old - (n === 'bridge' || n === 'train' ? 10 : 0)).sort((a, b) => a[2] - b[2]); this.rows[n] = rows; const a = new Float32Array(rows.length * 12); rows.forEach((r, i) => a.set(r, i * 12)); out[n] = a; }
    for (const k of ['soft', 'bulbs', 'strung', 'hard', 'fog']) this[k] = this[k].filter((q) => (q.z ?? q[2] ?? q.z1) > old); return out;
  }
  // Everything at once, before the first picture.
  plant() { while (this.queue.length) this.queue.shift().f(); this.front = this.goal; this.fresh = true; }
  // Takes away everything that stands beyond this line.
  forget(end) { for (const n of this.names) this.rows[n] = (this.rows[n] ?? []).filter((r) => r[2] < end); for (const k of ['soft', 'bulbs', 'strung', 'hard', 'fog']) this[k] = this[k].filter((q) => (q.z ?? q[2] ?? q.z0) < end); this.goal = end; this.fresh = true; }
  put(name, x, z, up = 0, turn = 0, size = 1, c = WHITE, moves = 0) { const [a, b, d] = Array.isArray(size) ? size : [size, size, size]; (this.rows[name] ??= []).push([x, this.y(x, z) + up, z, turn, a, b, d, this.rnd(), ...c, moves === 1 || moves === 4 || moves === 12 ? moves + clamp(this.now + (z - this.from) / 32, 0, 4095) / 4096 : moves]); }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  tree(kind, x, z, h, wide = 1) { const leaf = this.sky().leaves, c = L(this.pick(leaf)).map((v) => v * (.85 + this.rnd() * .3)), y = this.y(x, z), row = [x, y - .15, z, this.rnd() * 6.28, h * wide, h, h * wide, this.rnd(), ...c, 3]; (this.rows[`${kind}Leaf`] ??= []).push(row); (this.rows[`${kind}Trunk`] ??= []).push(row); this.soft.push({ x, z, y: y + h * .62, r: h * (kind === 'round' ? .27 : .13) * wide, h: h * .32, c }); }
  who(x, z, turn = this.rnd() * 6.28, moves = this.rnd() < .6 ? 1 : 0) { this.put('person', x, z, 0, turn, .92 + this.rnd() * .16, this.pick(COATS), moves); }
  get some() { return this.few ? .55 : 1; }
  // A bank of fog that lies in a hollow. Low enough to fly over, long enough to vanish in.
  bank(x, z, long = 46, wide = 15, thick = 1) { for (let i = 0; i < 15; i++) { const u = this.rnd() - .5, v = this.rnd() - .5, r = 5.5 + this.rnd() * 4.5, X = x + v * 2 * wide * (1 - u * u * 2), Z = z + u * long; this.fog.push({ x: X, z: Z, y: this.y(X, Z) + r * .35 + this.rnd() * 2.4, r, a: (.25 + this.rnd() * .15) * thick, k: this.rnd() }); } }
  // How deep inside the fog a place lies, 0 to 1.
  inside(p) { let s = 0; for (const q of this.fog) { const d = Math.hypot((p.x - q.x) * .7, p.y - q.y, p.z - q.z) / q.r; if (d < 1) s += (1 - d) * q.a * 2.6; } return Math.min(1, s); }
  // How far a place is from the nearest way.
  free(x, z) { return Math.abs(this.lane(x, z)); }

  // Hasenheide. Trees stand between the ways and close in on both sides.
  wood(l, a, b, ways, j) {
    const { rnd } = this, s = WIDE, kind = () => (rnd() < .18 ? 'thin' : 'round'), theme = (Math.round(l.z) + j) % 4;
    for (const w of ways) {
      const m = l.x + w * s; for (let i = 0; i < 9 * this.some; i++) { const k = i % 2 ? 1 : -1, t = kind(); this.tree(t, m + k * ((l.parts ? 12.5 : 21) + rnd() * 6), a + ((i + rnd()) / (9 * this.some)) * (b - a), t === 'thin' ? 13 + rnd() * 6 : 10 + rnd() * 8, .85 + rnd() * .35); }
      for (let i = 0; i < 6 * this.some; i++) this.who(m + 2.4 * Math.sin((a + i * 12) * .05) + (rnd() - .5) * 3, a + rnd() * (b - a), rnd() < .5 ? 0 : Math.PI, 1);
      for (let z = a + 12; z < b; z += 36) { this.put('lamp', m + 5.6, z); this.put('bench', m - 5.4, z + 6); if (rnd() < .5) this.who(m - 5.2, z + 6, Math.PI / 2, 0); }
      if (theme === 1) for (let i = 0; i < 5; i++) this.put('goose', m + (rnd() - .5) * 8, a + 20 + rnd() * 30, .12, rnd() * 6.28, 1.1, WHITE, 11);
      if (theme === 2 && w !== 0) for (let i = 0; i < 4; i++) { const x = m + 8 + rnd() * 3, z = a + 14 + i * 14; this.who(x, z, -Math.PI / 2, 0); this.who(x + 1.2, z + .8, Math.PI, 0); }
      if (theme === 3) this.put('rider', m, a + rnd() * 40, 0, rnd() < .5 ? 0 : Math.PI, 1, this.pick(COATS), 4);
    }
    const lo = l.x + (Math.min(...ways) - .5) * s, hi = l.x + (Math.max(...ways) + .5) * s; for (let i = 0; i < 20 * this.some; i++) for (const k of [-1, 1]) { const t = kind(), x = (k < 0 ? lo : hi) + k * (2 + rnd() ** 1.4 * 62); this.tree(t, x, a + rnd() * (b - a), t === 'thin' ? 14 + rnd() * 6 : 12 + rnd() * 9, .9 + rnd() * .35); }
  }
  // Kreuzberg and Neukoelln. One row of houses stands between two streets and has windows on both sides.
  town(l, a, b, ways, j) {
    const { rnd } = this, rows = [...new Set(ways.flatMap((w) => [w - .5, w + .5]))], theme = (Math.round(l.z / 50) + j) % 4, cut = theme === 2 && b - a > 40 ? (a + b) / 2 : null;
    for (const r of rows) this.homes(l, r, a, b, cut, ways);
    for (const k of [-1, 1]) for (let i = 0; i < (this.few ? 1 : 2); i++) for (let z = a; z < b; z += 24) this.put('house', l.x + k * ((Math.max(...ways.map((w) => w * k)) + .5) * WIDE + 24 + i * 24 + rnd() * 5), z + rnd() * 6, -1, 0, [14, 18 + rnd() * 7, 20], this.pick(WALLS));
    if (cut) { this.put('bridge', l.x, cut); this.put('train', l.x, cut, 8.9, 0, 1, WHITE, 5); this.hard.push({ z0: cut - 4.6, z1: cut + 4.6, u0: 7.2, u1: 10.2, x: 99 }); }
    for (const w of ways) {
      const m = l.x + w * WIDE, near = (z) => cut && Math.abs(z - cut) < 9;
      if (l.canal) { this.canal(l, m, a, b, w, cut); continue; }
      if (theme === 1) { // A market, as along the canal on Tuesdays.
        for (const k of [-1, 1]) for (let z = a + 4; z < b - 4; z += 3.9) if (rnd() < .86) this.put(rnd() < .5 ? 'stallA' : 'stallB', m + k * 5.1, z, 0, k > 0 ? 0 : Math.PI, 1, this.pick(['#c0392b', '#1f5f8a', '#2f7a4a', '#d98a1c', '#8a2f5c'].map((c) => L(c)))); for (let i = 0; i < 60 * this.some; i++) this.who(m + (rnd() - .5) * 6.4, a + rnd() * (b - a), (rnd() < .5 ? 0 : Math.PI) + rnd() * .5 - .25, rnd() < .75 ? 1 : 0);
        for (let z = a + 6; z < b; z += 11) for (let i = 1; i < 16; i++) { const t = i / 16; this.bulbs.push([m + mix(-12, 12, t), this.fall(z) + 12.4 - 10 * t * (1 - t), z + (i % 2 ? 1 : -1)]); }
      } else for (let z = a + 6; z < b - 4; z += 5.4) for (const k of [-1, 1]) if (!near(z) && rnd() < .62) this.put('car', m + k * 4, z, 0, k > 0 ? 0 : Math.PI, 1, this.pick(['#e6dcc0', '#1c1f24', '#8a1f1a', '#c4c8cb', '#27405e', '#3f4a3a'].map((c) => L(c))));
      if (theme === 0 && w !== l.way) this.put('bus', m + 1.6, a + 30, 0, 0, 1, WHITE, 0);
      for (let z = a + 9; z < b; z += 17) for (const k of [-1, 1]) { if (!near(z) && rnd() < .5 && theme !== 1) this.tree('round', m + k * 9, z, 7.2 + rnd() * 1.8, .8); else if (rnd() < .5) this.put('lamp', m + k * 7.3, z); }
      for (let i = 0; i < 26 * this.some; i++) this.who(m + (rnd() < .5 ? -1 : 1) * (7.6 + rnd() * 3), a + rnd() * (b - a), rnd() < .5 ? 0 : Math.PI);
      for (let i = 0; i < 2; i++) { const k = rnd() < .5 ? -1 : 1; this.put('rider', m + k * 5.9, a + rnd() * (b - a), 0, k > 0 ? 0 : Math.PI, 1, this.pick(COATS), 4); } if (rnd() < .6) this.put('pillar', m + (rnd() < .5 ? -1 : 1) * 8.4, a + 4 + rnd() * 50);
    }
  }
  // The canal: boats and swans on it, willows over it, and people on the wall with their feet above the water.
  canal(l, m, a, b, w, cut) {
    const { rnd } = this, near = (z) => cut && Math.abs(z - cut) < 9; for (let z = a + 5; z < b - 3; z += 11) for (const k of [-1, 1]) { if (near(z)) continue; if (rnd() < .66) this.tree('round', m + k * 9.2, z + rnd() * 4, 7.6 + rnd() * 2.6, 1.05); else this.put('lamp', m + k * 7.6, z); }
    for (let i = 0; i < 3; i++) this.put('dinghy', m + (rnd() - .5) * 7, a + 8 + i * 22 + rnd() * 10, .16, rnd() < .5 ? .2 : Math.PI - .2, 1, this.pick(['#c9562d', '#e8b11c', '#2f7a4a', '#1f5f8a'].map((c) => L(c))), 12); if (rnd() < .7) this.put('barge', m + (rnd() < .5 ? -1 : 1) * 4, a + 20 + rnd() * 30, .1, 0, 1, this.pick(['#1f3f66', '#24563f', '#8a2f22', '#3a3632'].map((c) => L(c))), 0);
    for (let i = 0, x = m + (rnd() - .5) * 6, z = a + rnd() * 50; i < 4; i++) this.put('swan', x + (rnd() - .5) * 3, z + i * 1.6, .1, rnd() * .8 - .4, .95 + rnd() * .2, WHITE, 12);
    for (let i = 0; i < 34 * this.some; i++) this.who(m + (rnd() < .5 ? -1 : 1) * (7.4 + rnd() * 2.8), a + rnd() * (b - a), rnd() < .5 ? 0 : Math.PI); for (let i = 0; i < 3; i++) { const k = rnd() < .5 ? -1 : 1; this.put('rider', m + k * 8.4, a + rnd() * (b - a), 0, k > 0 ? 0 : Math.PI, 1, this.pick(COATS), 4); } for (let i = 0; i < 3; i++) this.put('bench', m + (rnd() < .5 ? -1 : 1) * 7.6, a + 6 + rnd() * 60, 0, rnd() < .5 ? 0 : Math.PI);
  }
  // One row of houses, from where it stopped last time. `at(z)` is its middle, `deep(z)` how deep it is.
  homes(l, r, a, b, cut, ways, at = () => l.x + r * WIDE, deep = () => 12.4, turn = 0) {
    const { rnd } = this; let z = Math.max(a, l.rows[r] ?? a), n = 0; while (z < b - 5) {
      let w = 2.7 * (5 + Math.floor(rnd() * 3)); if (cut && z + w > cut - 6 && z < cut + 6) { if (cut - 6 - z > 8) w = cut - 6 - z; else { z = cut + 6; continue; } } if (++n % 5 === 4 && !cut) { z += 9; continue; }
      const m = z + w / 2, x = at(m), d = deep(m), hgt = 19.5 + Math.floor(rnd() * 2) * 3.75 + rnd() * .8, base = -.6; this.put('house', x, m, base, turn, [d, hgt, w / Math.cos(turn)], this.pick(WALLS), n === 1 && z < b - 20 && d < 12 ? 0 : 9);
      if (!turn) for (const k of [-1, 1]) if (ways.includes(r + k * .5)) { for (let u = -w / 2 + 1.35; u < w / 2 - 1; u += 2.7) for (let f = 0; f < 4; f++) if (rnd() < .2 && 7.5 + f * 3.75 < hgt - 1) this.put('balcony', x + k * (d / 2 + .5), m + u, base + 4.95 + f * 3.75, k > 0 ? Math.PI : 0, 1, L(this.pick(['#d23c2a', '#e9e2d0', '#d85a8a', '#e6b22e']))); for (let u = -w / 2 + 2.7; u < w / 2 - 1; u += 5.4) if (rnd() < .6) this.put('awning', x + k * d / 2, m + u, .1, k > 0 ? Math.PI : 0, 1, L(this.pick(['#b8322a', '#24563f', '#1f3f66', '#c9562d', '#7a5a2a']))); }
      z += w;
    } l.rows[r] = z;
  }
  // Tempelhofer Feld: grass, wind, kites, gardens made of old wood, and a taxiway in the middle of each way.
  meadow(l, a, b, ways, j) {
    const { rnd } = this, theme = (Math.round(l.z / 50) + j) % 4;
    for (const w of ways) {
      const m = l.x + w * WIDE; for (let i = 0; i < 13 * this.some; i++) { const on = rnd() < .6; this.who(m + (on ? (rnd() - .5) * 13 : (rnd() < .5 ? -1 : 1) * (9 + rnd() * 8)), a + rnd() * (b - a), rnd() * 6.28, on ? 1 : 0); }
      for (let i = 0; i < 2; i++) { const k = rnd() < .5 ? -1 : 1; this.put('rider', m + k * (2 + rnd() * 4), a + rnd() * (b - a), 0, k > 0 ? 0 : Math.PI, 1, this.pick(COATS), 4); }
      for (const k of [-1, 1]) if (w + k * .5 < Math.max(...ways) + 1) {
        const x = m + k * (WIDE / 2 - 1); if (theme === 1) for (let i = 0; i < 14 * this.some; i++) this.put(rnd() < .5 ? 'bedA' : 'bedB', x + (rnd() - .5) * 7, a + 3 + rnd() * (b - a - 6), 0, rnd() < .5 ? 0 : 1.57, .9 + rnd() * .5); else if (theme === 2) for (let i = 0; i < 9 * this.some; i++) this.put('sheep', x + (rnd() - .5) * 9, a + rnd() * (b - a), 0, rnd() * 6.28, 1 + rnd() * .3); else if (theme === 3 && k === 1 && w < 1) this.put('hangar', x + 1, a + 34); else for (let i = 0; i < 3; i++) this.tree('round', x + (rnd() - .5) * 6, a + 10 + i * 24, 5 + rnd() * 3, 1.1); }
      const x = m + (rnd() < .5 ? -1 : 1) * (11 + rnd() * 5), z = a + 20 + rnd() * 30, up = 17 + rnd() * 12, big = 1.3 + rnd() * 1.4, luck = rnd(); this.put('kite', x, z, up, (rnd() - .5) * 1.4, big, L(this.pick(['#f26b3a', '#ffd23f', '#e83f6f', '#2274a5', '#32936f', '#ffffff']), 1.15), 6); const row = this.rows.kite.at(-1); row[7] = luck; const px = x + (rnd() - .3) * 8, pz = z - 16; this.strung.push([x, row[1], z, luck, px, this.y(px, pz) + 1.2, pz]); this.who(px, pz, 0, 0);
    }
    for (const k of [-1, 1]) { const edge = l.x + k * ((Math.max(...ways.map((w) => w * k)) + .5) * WIDE); for (let i = 0; i < 9 * this.some; i++) this.tree('round', edge + k * (70 + rnd() * 120), a + rnd() * (b - a), 10 + rnd() * 9); for (let i = 0; i < 7 * this.some; i++) this.who(edge + k * rnd() * 50, a + rnd() * (b - a)); if (theme === 0 && j % 2 === (k > 0 ? 0 : 1)) this.put('plane', edge + k * 16, a + 40, 0, k * .5); }
  }
  // Where one way becomes three. The room between them opens slowly, and what stands there tells you early that you have to choose.
  fork(l) {
    const { rnd } = this, a = l.z, b = l.z + PART, S = (z) => this.apart(z, l), lean = (z) => Math.atan((S(z + 2) - S(z - 2)) / 4);
    if (l.kind === STREET) {
      for (const k of [-1, 1]) { for (let z = a + 10, first = true; z < b; first = false) { const w = 2.7 * (5 + Math.floor(rnd() * 2)), m = z + w / 2, t = lean(m) * k; this.put('house', l.x + k * (S(m) + 18.4), m, -.6, t, [12.4, 19.5 + Math.floor(rnd() * 2) * 3.75, w / Math.cos(t) + .3], this.pick(WALLS), first ? 0 : 9); z += w; } l.rows[k * 1.5] = b; for (let z = a; z < b; z += 24) this.put('house', l.x + k * (S(z) + 44 + rnd() * 5), z, -1, 0, [14, 18 + rnd() * 7, 20], this.pick(WALLS)); }
      // The corner houses between the streets start as thin as a slice of cake.
      let z0 = a; while (S(z0) < 27.5) z0++; for (const r of [-.5, .5]) this.homes(l, r, z0, b, null, [-1, 0, 1], (m) => l.x + r * S(m), (m) => Math.max(2.6, S(m) - 24));
      for (const r of [-.5, .5]) { this.put('pillar', l.x + r * S(z0 - 7), z0 - 7, 0, 0, 1.25); for (let i = 0; i < 4; i++) { const z = z0 - 14 - i * 7, x = l.x + r * S(z); if (S(z) > 12) { if (i === 1) this.tree('round', x, z, 7.5, .9); else this.put('umbrella', x + (rnd() - .5) * 2, z, 0, rnd() * 6, 1, L(this.pick(['#c9562d', '#24563f', '#1f3f66', '#b8322a']))); this.who(x + 1.6, z + .5, rnd() * 6, 0); } } }
      if (l.canal) { for (let i = 0; i < 5; i++) { const z = a + 22 + rnd() * 100; this.put(i < 2 ? 'dinghy' : 'swan', l.x + (rnd() - .5) * 2 * (S(z) > 20 ? 4 : S(z)), z, .14, rnd() * .6, 1, i < 2 ? L('#e8b11c') : WHITE, 12); } }
      for (let i = 0; i < 70 * this.some; i++) { const z = a + rnd() * PART; if (l.canal) { const k = rnd() < .5 ? -1 : 1; this.who(l.x + k * (S(z) + 7.4 + rnd() * 3), z); } else this.who(l.x + (rnd() - .5) * 2 * (S(z) + 9), z); } for (let i = 0; i < 26 * this.some && !l.canal; i++) this.put('goose', l.x + (rnd() - .5) * 16, a + 34 + rnd() * 18, .12, rnd() * 6.28, .8, WHITE, 11);
    } else {
      const wood = l.kind === PARK; for (let i = 0, n = 0; i < 900 && n < (wood ? 74 : 16) * this.some; i++) { const z = a + rnd() * PART, x = l.x + (rnd() < .45 ? (rnd() - .5) * 2 * S(z) : (rnd() < .5 ? -1 : 1) * (S(z) + 10 + rnd() ** 1.4 * 60)); if (this.free(x, z) < (S(z) > 26 ? 11.5 : 9.5) || (Math.abs(x - l.x) < S(z) + 9 && S(z) < 24)) continue; const t = wood && rnd() < .2 ? 'thin' : 'round'; this.tree(t, x, z, wood ? 11 + rnd() * 9 : 5 + rnd() * 3, .9 + rnd() * .3); n++; }
      for (let i = 0; i < 34 * this.some; i++) { const z = a + rnd() * PART; this.who(l.x + (rnd() - .5) * 2 * (S(z) + 10), z); } if (!wood) for (const r of [-.5, .5]) for (let i = 0; i < 8; i++) { const z = a + 92 + i * 6.4; this.put(i % 2 ? 'bedA' : 'bedB', l.x + r * S(z), z, 0, .2, 1.2); }
      for (const k of [-1, 1]) for (let i = 0; i < 10 * this.some && !wood; i++) this.tree('round', l.x + k * (S(b) + 90 + rnd() * 110), a + rnd() * PART, 10 + rnd() * 9);
    }
  }
}
