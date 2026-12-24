// Where the crow flies: down the hill of Hasenheide, along a full street, and out over Tempelhofer Feld. Everything is drawn from numbers; no picture is loaded.
import { add, clamp, cross, dice, len, light, mix, mul, Shape, smooth, sub, unit } from './gl.js';

const L = light, deg = Math.PI / 180, toward = (side, up) => [Math.sin(side * deg) * Math.cos(up * deg), Math.sin(up * deg), Math.cos(side * deg) * Math.cos(up * deg)];
// Six skies. `cloud` is how much is covered low and high, how big the heaps are, and how solid. `grade` is spill, shafts of light, brightness, colour.
export const SKIES = {
  gold: { sun: toward(15, 11), sunL: L('#ffa552', 5.4), ambS: L('#93a5dd', .62), ambG: L('#9a6440', .4), hor: L('#efb58c', .95), glow: L('#ffc27a', 1.3), mid: L('#cfa3a6', .8), top: L('#4a6cb0', .75), fog: .0015, mist: .7, cloud: [.5, .75, .8, .92], hi: L('#ffdcb4', 1.35), lo: L('#8a7596', .7), lit: .25, leaves: ['#7f8f2f', '#a5992f', '#6d7f2b', '#c08a2a', '#8c8a30'], grade: [.42, .5, .95, 1.16], tone: [1, .82, .58], motes: { n: 130, c: [2.6, 1.7, .8], size: .05, wind: [.6, .12, -.4] } },
  mist: { sun: toward(-12, 14), sunL: L('#ffd3b0', 3.4), ambS: L('#b5c4dc', .85), ambG: L('#8d8a80', .45), hor: L('#e9cfc8', 1), glow: L('#ffe3c4', 1.5), mid: L('#c3cbe0', .9), top: L('#7f9cc9', .85), fog: .0034, mist: 1.7, cloud: [.36, .9, .7, .7], hi: L('#fff0e4', 1.2), lo: L('#a9adc4', .85), lit: .08, leaves: ['#7c9445', '#90a04e', '#6e8a40', '#a3a354'], grade: [.5, .7, .92, 1.04], tone: [1, .9, .82], motes: { n: 90, c: [1.8, 1.7, 1.6], size: .06, wind: [.3, .1, -.2] } },
  noon: { sun: toward(38, 44), sunL: L('#fff0d6', 4.3), ambS: L('#9cc2f2', .78), ambG: L('#7d7f55', .42), hor: L('#c4dcef', 1), glow: L('#fff3d9', 1.15), mid: L('#7fb2e6', .92), top: L('#2467b8', .85), fog: .0013, mist: .25, cloud: [.53, .35, .62, 1], hi: L('#ffffff', 1.5), lo: L('#8fa6c4', .85), lit: 0, shade: .6, leaves: ['#4f8a2a', '#5f9a30', '#437a28', '#76a53a'], grade: [.3, .25, .9, 1.16], tone: [1, .96, .85], motes: { n: 80, c: [1.6, 1.6, 1.4], size: .04, wind: [1.1, .1, -.6] } },
  rain: { sun: toward(158, 17), sunL: L('#ffc78a', 5), ambS: L('#7f93b0', .7), ambG: L('#6d6a62', .35), hor: L('#8c94a6', .7), glow: L('#ffdc9c', 1.2), mid: L('#525d74', .6), top: L('#2c364b', .6), fog: .0019, mist: .9, cloud: [.68, .5, .55, 1], hi: L('#a99c98', .8), lo: L('#39435a', .55), lit: .4, wet: 1, bow: .55, leaves: ['#4f7a2c', '#5d8a33', '#7c8f35', '#3f6a2a'], grade: [.45, .5, 1.02, 1.12], tone: [1, .85, .62], motes: { n: 150, c: [1.2, 1.2, 1.25], size: .025, wind: [.5, -9, -1], long: 1 } },
  dusk: { sun: toward(9, 2.6), sunL: L('#ff7a4d', 2.5), ambS: L('#6f7fcb', .72), ambG: L('#5c4a63', .35), hor: L('#f08f74', .85), glow: L('#ff9e66', 1.4), mid: L('#8a5f9c', .6), top: L('#1c2c66', .5), fog: .0021, mist: .9, cloud: [.44, .9, .85, .85], hi: L('#ff9d86', 1), lo: L('#3f3a6b', .5), lit: 1, stars: 1, leaves: ['#4d5f3a', '#5a6a3c', '#46573a', '#6a6236'], grade: [.75, .4, 1.15, 1.14], tone: [1, .6, .5], motes: { n: 110, c: [2.4, 2, .7], size: .05, wind: [.25, .15, -.1] } },
  snow: { sun: toward(20, 13), sunL: L('#ffd2a6', 3.6), ambS: L('#a9bfe6', .85), ambG: L('#a3b0cc', .55), hor: L('#d9c3c4', .82), glow: L('#ffd2a0', 1.12), mid: L('#97a9d0', .75), top: L('#4d70ac', .7), fog: .0026, mist: 1.2, cloud: [.44, .8, .75, .8], hi: L('#fff1e6', 1.2), lo: L('#97a3c0', .8), lit: .45, snow: 1, leaves: ['#8f8474', '#9c9080', '#7f776c'], grade: [.36, .4, .78, 1.12], tone: [1, .86, .74], motes: { n: 420, c: [1.5, 1.55, 1.65], size: .055, wind: [.9, -1.5, -.9] } },
};
export const ORDER = ['gold', 'dusk', 'noon', 'snow', 'rain', 'mist'];

/* ---------- The lie of the land, the same sums as in shaders.js ---------- */
export class Land {
  constructor(kind) {
    this.kind = kind; this.street1 = kind === 'street';
    // Where the park ends, the street begins, the street ends, the field begins.
    [this.p, this.a, this.b, this.f] = this.street1 ? [-400, -70, 640, 676] : [330, 366, 640, 676]; this.end = this.street1 ? 700 : 1000; this.hill = this.street1 ? 0 : 46; this.drop = this.street1 ? 14 : 7; this.turns = 1; this.at = 1.1;
  }
  bend(z) { return this.turns * (24 * Math.sin(z * .0047 + this.at) + 6 * Math.sin(z * .0118 + this.at * 2)); }
  fall(z) { return (this.hill ? this.hill * (1 - smooth(10, this.p, z)) : 0) + this.drop * (1 - smooth(this.p, this.b, z)); }
  park(z) { return 1 - smooth(this.p - 60, this.p, z); }
  field(z) { return smooth(this.b + 6, this.f + 10, z); }
  street(z) { return smooth(this.a - 14, this.a, z) * (1 - smooth(this.b, this.b + 14, z)); }
  y(x, z) { const k = this.park(z), far = smooth(90, 420, Math.abs(x)); return this.fall(z) + k * (2.4 * Math.sin(x * .047 + 1) * Math.sin(z * .036) + 1.1 * Math.sin(x * .11) * Math.sin(z * .087 + 2) + Math.min(x * x * .006, 13)) + this.field(z) * .5 * Math.sin(x * .021) * Math.sin(z * .017) + (1 - this.street(z)) * (1 - k) * far * 3; }
  // How far a stop may lie to the side, and how far the crow may go.
  swing(z) { const s = this.street(z); return mix(mix(17, 25, this.field(z)), this.street1 ? 7.6 : 5.4, s); }
  room(z) { return mix(mix(30, 60, this.field(z)), 10.3, this.street(z)); }
  get uniforms() { return { uZ: [this.p, this.a, this.b, this.f], uLand: [this.hill, this.drop, this.turns, this.at] }; }
}

const curve = (p, i, u) => { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)); };
// The three stops of the map, put into the landscape, and the way through them. Heights are over the slope, so that flying on always goes down with it.
export function wayThrough(land, marks, wide) {
  const at = land.street1 ? [185, 375, 560] : [205, 512, 838], k = land.street1 ? .3 : .55, up = land.street1 ? [8.4, 5.2, 8.6] : [9, 6.3, 12];
  const stops = marks.map(([mx, my], i) => { const z = at[i] + (mx - [240, 500, 760][i]) * k; const x = ((500 - my) / 420) * land.swing(z), r = wide * (land.street(z) > .5 ? .7 : 1) * (i ? 1 : 1.2); return { z, x, u: Math.max(up[i] + (i === 2 && !land.street1 ? (500 - my) / 420 * 3 : 0), land.y(x, z) - land.fall(z) + r * .9), r }; });
  const start = land.street1 ? [0, 13, 0] : [0, 20, 0], end = [0, land.street1 ? 26 : 30, stops[2].z + (land.street1 ? 95 : 110)], p = [start, ...stops.flatMap((s, i) => (i === 1 && !land.street1 ? [[stops[0].x * .16, 7.3, land.a + 22], [s.x * .3, 4.7, s.z - 58], [s.x, s.u, s.z]] : i && land.street1 ? [[(s.x + stops[i - 1].x) / 2, 4.7, [0, 280, 470][i]], [s.x, s.u, s.z]] : [[s.x, s.u, s.z]])), end], way = [];
  for (let i = 0; i + 1 < p.length; i++) for (let n = 0; n < 24; n++) way.push(curve(p, i, n / 24)); way.push(end);
  const spot = (z) => { let i = 0; while (i < way.length - 2 && way[i + 1][2] < z) i++; const a = way[i], b = way[i + 1], t = clamp((z - a[2]) / (b[2] - a[2] || 1), 0, 1); return [mix(a[0], b[0], t), mix(a[1], b[1], t), z]; };
  return { stops, spot, finish: end[2] };
}

/* ---------- Shapes ---------- */
export const COATS = ['#c9562d', '#22384f', '#d9cfba', '#7a2f2a', '#3d5a45', '#e0b23f', '#5a5f6a', '#a9b7c4', '#1d1f22', '#8c5a8a'].map((c) => L(c)), WALLS = ['#d8c49a', '#c9b7a0', '#c98f6b', '#b9c0b2', '#d9d2c2', '#c7a5a0', '#a9b3bd', '#cbb06a', '#b7735a', '#e0d5b8'].map((c) => L(c, .82));
const DIM = L('#15181c'), STEEL = L('#4c5a52'), WOOD = L('#5a4632'), WHITE = [1, 1, 1], SKIN = L('#c99a78'), PALE = L('#cfc4ad');
const tint = [0, 1], none = [0, 0];
// Puts a small thing into a bigger shape: moved to x, y, z, turned by `a`, `k` times as big.
export const placed = (x = 0, y = 0, z = 0, a = 0, k = 1) => { const c = Math.cos(a) * k, s = Math.sin(a) * k; return (p) => [x + c * p[0] + s * p[2], y + k * p[1], z + c * p[2] - s * p[0]]; };
const aim = (at, v) => unit(sub(at(v), at([0, 0, 0]))), PLACE = placed();
// A box that can be turned. It has no floor, because nobody sees it.
export function block(s, at, x, y, z, w, h, d, col, aux, top = 1) {
  const X = w / 2, Z = d / 2, T = X * top, U = Z * top, p = [[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [x - T, y + h, z - U], [x + T, y + h, z - U], [x + T, y + h, z + U], [x - T, y + h, z + U]].map(at), a = typeof aux === 'function' ? aux : () => aux;
  for (const [q, n] of [[[0, 1, 5, 4], [0, 0, -1]], [[1, 2, 6, 5], [1, 0, 0]], [[2, 3, 7, 6], [0, 0, 1]], [[3, 0, 4, 7], [-1, 0, 0]], [[4, 5, 6, 7], [0, 1, 0]]]) { const k = s.n, m = aim(at, n); for (const j of q) s.corner(p[j], m, col, a(p[j])); s.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
}
// A round plate that looks along `n`, as a hub or a drum has it.
export function plate(s, x, y, z, r, n, col, sides = 9, aux = none) { const a = unit(cross(Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), b = cross(n, a), k = s.corner([x, y, z], n, col, aux); for (let i = 0; i <= sides; i++) { const t = (i / sides) * 6.2832; s.corner(add([x, y, z], add(mul(a, Math.cos(t) * r), mul(b, Math.sin(t) * r))), n, col, aux); if (i) s.i.push(k, k + i, k + i + 1); } }
// A body from its joints, so that whoever walks, rides, sits or glides is drawn the same way. x is the side, z is where it looks.
// `move(part, side, p)` says how far a corner swings, `dye` how much the coat takes the colour of the copy.
export function figure(s, { at = PLACE, hip = [0, .88, 0], neck = [0, 1.47, 0], legs, arms, coat = WHITE, dye = 1, jeans = L('#4a5468'), worn = .55, skin = SKIN, hair = L('#3a2a1e'), cap = null, long = 0, hem = .05, wide = 1, fine = true, nod = .02, move = () => 0 }) {
  const up = sub(neck, hip), u = unit(up), deep = cross([1, 0, 0], u), side = aim(at, [1, 0, 0]), front = aim(at, deep), n = fine ? 7 : 6, big = len(sub(at([1, 0, 0]), at([0, 0, 0]))), rows = [[-hem, .165 + hem * .22, .12 + hem * .2], [.24, .15, .108], [.68, .192, .122], [.94, .168, .09], [1.05, .056, .056]].filter((_, i) => fine || i !== 1);
  const ring = rows.map(([t, w, d]) => { const m = at(add(hip, mul(up, t))); return Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * 6.2832, c = Math.cos(a), e = Math.sin(a), p = add(m, add(mul(side, c * w * big * wide), mul(front, e * d * big * wide))); return s.corner(p, unit(add(mul(side, c / w), mul(front, e / d))), coat, [move('body', 0, p), dye]); }); });
  for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++) s.i.push(ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i][k], ring[i + 1][k + 1], ring[i + 1][k]);
  const tube = (part, k, points, sides, col, d) => s.pipe(points.map(([x, y, z, r]) => [...at([x, y, z]), r * big]), sides, col, (p) => [move(part, k, p), d]);
  for (const k of [-1, 1]) {
    const [a, b, c] = legs(k), toe = add(c, mul(deep, .13)); tube('leg', k, [[...a, .088], [...b, .066], [c[0], c[1] + .05, c[2], .05]], fine ? 5 : 4, jeans, worn); block(s, at, (c[0] + toe[0]) / 2, c[1] - .02, c[2] + .06, .095, .09, .26, DIM, (p) => [move('leg', k, p), 0], .8);
    const [d, e, f] = arms(k), g = add(f, mul(unit(sub(f, e)), .1)); tube('arm', k, [[...d, .058], [...e, .048], [...f, .038]], fine ? 4 : 3, coat, dye); tube('arm', k, [[...f, .034], [...g, .026]], 3, skin, 0);
  }
  const h = at(add(add(neck, mul(u, .16)), [0, 0, nod])), q = move('body', 0, h), back = aim(at, [0, 0, -1]), tuft = add(h, add(mul(back, .028 * big), [0, .042 * big, 0])); s.ball(...h, .098 * big, .132 * big, .108 * big, skin, fine ? 8 : 6, [q, 0]); s.ball(...tuft, .114 * big, .112 * big, .118 * big, cap ?? hair, fine ? 6 : 5, [q, cap ? 0 : .35]);
  if (long) s.pipe([[...add(tuft, mul(back, .03 * big)), .1 * big], [...add(tuft, [back[0] * .07 * big, -long * big, back[2] * .07 * big]), .07 * big]], 5, hair, [q, .35]);
  return s;
}
export function person() {
  const swing = (part, k, p) => (part === 'leg' ? k * clamp((.9 - p[1]) / .9, 0, 1) : part === 'arm' ? -k * .75 * clamp((1.4 - p[1]) / .6, 0, 1) : 0);
  return figure(new Shape(), { legs: (k) => [[k * .085, .86, 0], [k * .095, .47, .015], [k * .095, .02, -.03]], arms: (k) => [[k * .2, 1.4, 0], [k * .255, 1.14, -.015], [k * .25, .9, .06]], hem: .16, move: swing });
}
export function rider() {
  const s = new Shape(), black = L('#1a1c1f'), steel = L('#8d9296'), tube = (p, c = WHITE, a = tint) => s.pipe(p.map((q) => [...q, .021]), 3, c, a); for (const z of [-.53, .53]) { s.ring(0, .34, z, .32, .022, black, 14, 3, none, 'x'); for (const t of [.3, 1.35, 2.4]) { const y = Math.sin(t) * .31, d = Math.cos(t) * .31; s.quad([0, .34 - y - .008, z - d], [0, .34 - y + .008, z - d], [0, .34 + y + .008, z + d], [0, .34 + y - .008, z + d], steel, none, [1, 0, 0]); } }
  tube([[0, .34, -.53], [0, .8, -.2], [0, .82, .36], [0, .34, .53]]); tube([[0, .8, -.2], [0, .3, 0], [0, .8, .36]]); tube([[0, .34, -.53], [0, .3, 0]]); s.box(0, .92, -.22, .16, .06, .26, black, none, .7); tube([[-.27, 1.02, .34], [.27, 1.02, .34]], black, none); s.box(0, .82, .36, .04, .2, .04, black, none); s.box(0, .74, -.62, .2, .16, .3, L('#7a5b3c'), none); s.box(0, .9, .42, .09, .07, .05, [3, 2.8, 2.3], [-9, 0]);
  return figure(s, { hip: [0, 1.02, -.2], neck: [0, 1.55, .08], nod: .05, legs: (k) => [[k * .09, 1, -.16], [k * .11, k > 0 ? .84 : .66, k > 0 ? .22 : .16], [k * .11, k > 0 ? .44 : .16, k > 0 ? .04 : .02]], arms: (k) => [[k * .19, 1.48, .06], [k * .27, 1.22, .16], [k * .24, 1.05, .3]], cap: L('#d8d2c4') });
}
// A wheel: the tyre, its side, and the hub. `k` says on which side it is looked at.
function wheel(s, x, y, z, r, w, k, hub) { s.pipe([[x - w / 2, y, z, r], [x + w / 2, y, z, r]], 9, DIM, none); plate(s, x + (k * w) / 2, y, z, r, [k, 0, 0], DIM, 9); plate(s, x + k * (w / 2 + .012), y, z, r * .6, [k, 0, 0], hub, 7); }
export function car() {
  const s = new Shape(), glass = L('#1a242c'), trim = L('#23272b'), hub = L('#a9aeb2'), W = .86, U = .63;
  // The line over the bonnet, the roof and the back: how far along, how high, how wide, and what lies between this point and the next.
  const line = [[2.12, .3, .78, 1], [2.17, .56, .84, 1], [2, .74, .84, 1], [.98, .92, .84, 0], [.36, 1.41, U, 1], [-1.02, 1.44, U, 0], [-1.72, .99, .82, 1], [-2.08, .93, .84, 1], [-2.17, .62, .84, 1], [-2.12, .3, .78, 1]];
  for (let i = 0; i + 1 < line.length; i++) { const [z, y, w, paint] = line[i], [z1, y1, w1] = line[i + 1]; s.quad([-w, y, z], [w, y, z], [w1, y1, z1], [-w1, y1, z1], paint ? WHITE : glass, paint ? tint : none, unit([0, z - z1, y1 - y])); }
  for (const k of [-1, 1]) {
    const flat = (pts, c, a, n = [k, .08, 0]) => s.quad(...pts.map(([z, y, x]) => [k * x, y, z]), c, a, unit(n)), q = [[2.17, .56], [2, .74], [.98, .92], [-1.72, .99], [-2.08, .93], [-2.17, .62]];
    for (let i = 0; i + 1 < q.length; i++) flat([[q[i][0], .3, .8], [q[i][0], q[i][1], .85], [q[i + 1][0], q[i + 1][1], .85], [q[i + 1][0], .3, .8]], WHITE, tint);
    flat([[.98, .92, W], [.36, 1.41, U], [-1.02, 1.44, U], [-1.72, .99, W]], glass, none, [k, .45, 0]); const post = (z0, z1, w) => flat([[z0 + w, .93, W + .006], [z1 + w, 1.42, U + .006], [z1 - w, 1.42, U + .006], [z0 - w, .93, W + .006]], WHITE, tint, [k, .45, 0]); post(.94, .34, .045); post(-.36, -.36, .05); post(-1.62, -1, .1);
    for (const z of [.5, -.36]) flat([[z, .36, .858], [z, .92, .866], [z - .025, .92, .866], [z - .025, .36, .858]], trim, none); flat([[2, .3, .86], [2, .4, .862], [-2, .4, .862], [-2, .3, .86]], trim, none);
    for (const z of [-1.33, 1.33]) { plate(s, k * .864, .36, z, .4, [k, 0, 0], trim, 8); wheel(s, k * .8, .32, z, .32, .16, k, hub); }
    s.box(k * .6, .6, 2.15, .32, .13, .06, [4, 3.6, 2.8], [-9, 0]); s.box(k * .64, .68, -2.16, .28, .13, .05, [3, .16, .08], [-9, 0]); s.box(k * .95, .9, .78, .16, .11, .08, WHITE, tint);
  }
  s.box(0, .42, 2.15, .5, .11, .05, L('#dfe0dc'), none); s.box(0, .5, -2.18, .5, .11, .03, L('#dfe0dc'), none); return s;
}
export function bus() {
  const s = new Shape(), y = L('#f0b400'), g = L('#141b22'), dark = L('#2a2c2e'), hub = L('#8f9498'); s.box(0, .34, 0, 2.5, 3.72, 12, y, none, .985); s.box(0, .3, 0, 2.53, .28, 11.9, dark, none); s.box(0, 4.05, 0, 2.3, .1, 11.6, L('#d9d6cc'), none, .97);
  for (const k of [-1, 1]) {
    for (const [y0, h, z0, z1] of [[1.32, .92, -5.3, 5.2], [2.86, .78, -5.7, 5.7]]) { s.box(k * 1.235, y0, (z0 + z1) / 2, .05, h, z1 - z0, g, none); for (let z = z0 + 1.75; z < z1 - .5; z += 1.75) s.quad([k * 1.266, y0, z - .05], [k * 1.266, y0 + h, z - .05], [k * 1.266, y0 + h, z + .05], [k * 1.266, y0, z + .05], y, none, [k, 0, 0]); }
    for (const z of k > 0 ? [4.55, .4] : []) { s.box(1.25, .5, z, .05, 1.95, 1.25, g, none); s.box(1.268, .5, z, .03, 1.95, .06, dark, none); }
    for (const z of [-3.6, 3.1]) { plate(s, k * 1.272, .52, z, .6, [k, 0, 0], dark, 10); wheel(s, k * 1.17, .48, z, .48, .24, k, hub); }
    s.box(k * .92, .62, 6, .36, .2, .06, [4, 3.6, 2.8], [-9, 0]); s.box(k * 1.02, .8, -6, .22, .5, .06, [3, .16, .08], [-9, 0]); s.box(k * 1.42, 1.9, 5.9, .2, .46, .1, dark, none);
  }
  s.box(0, 1.15, 6, 2.2, 1.25, .08, g, none); s.box(0, 2.82, 6, 2.2, .85, .08, g, none); s.box(0, 2.47, 6.02, 1.9, .3, .08, [2.6, 1.5, .4], [-9, 0]); s.box(0, 1.3, -6, 1.9, .9, .08, g, none); s.box(0, 2.86, -6, 1.9, .7, .08, g, none); return s;
}
export function stall(rnd) {
  const s = new Shape(), wood = L('#6b4a2e'); for (const x of [-1.25, 1.25]) for (const z of [-1.4, 1.4]) s.box(x, 0, z, .06, x < 0 ? 2.15 : 2.6, .06, L('#b9b9b9'), none);
  for (let k = 0; k < 7; k++) { const a = -1.6 + k * .457, b = a + .457, n = [-.2, .98, 0], c = k % 2 ? WHITE : PALE, t = k % 2 ? tint : none; s.quad([-1.65, 2.08, a], [1.45, 2.68, a], [1.45, 2.68, b], [-1.65, 2.08, b], c, t, n); s.quad([-1.65, 2.08, a], [-1.65, 1.86, a], [-1.65, 1.86, b], [-1.65, 2.08, b], c, t, [-1, 0, 0]); s.tri([-1.65, 1.86, a], [-1.65, 1.72, (a + b) / 2], [-1.65, 1.86, b], c, t); }
  // The table, its cloth, and crates that lean towards the street with single fruits on top.
  s.box(-.35, 0, 0, 1.66, .8, 2.86, wood, none); s.quad([-1.2, .82, -1.46], [-1.2, .82, 1.46], [-1.24, .2, 1.46], [-1.24, .2, -1.46], PALE, tint, [-1, 0, 0]); const goods = ['#d8452a', '#e99a1c', '#7fa32c', '#e4d24a', '#8c2f5c', '#e9e2d0', '#3f7a3a'].map((x) => L(x));
  for (let j = 0; j < 3; j++) { s.box(-.95 + j * .55, .82 + j * .13, 0, .52, .09, 2.88, wood, none); for (let i = 0; i < 5; i++) { const c = goods[Math.floor(rnd() * goods.length)], x = -.95 + j * .55, z = -1.16 + i * .58, y = .88 + j * .13; block(s, PLACE, x, y, z, .46, .11, .5, c, none, .8); if (!j) s.ball(x - .05, y + .13, z + .08, .09, .08, .09, c.map((v) => Math.min(1, v * 1.25)), 5, none); } }
  s.box(.95, 0, -1.05, .5, .6, .5, L('#4f6f3a'), none); s.ball(-.9, 1.92, 0, .09, .1, .09, [3.2, 2.2, 1.1], 5, [-9, 0]);
  return figure(s, { at: placed(.95, 0, .35, -1.5708, .98), legs: (k) => [[k * .085, .86, 0], [k * .1, .47, .01], [k * .11, .02, 0]], arms: (k) => [[k * .2, 1.4, 0], [k * .26, 1.16, .1], [k * .17, 1.08, .34]], coat: L('#3f4f46'), dye: 0, hem: .25, fine: false, worn: 0 });
}
export function balcony() { const s = new Shape(), iron = L('#23282b'); s.box(0, 0, 0, 1.15, .16, 2.5, L('#a49c8c'), none); s.box(-.55, .16, 0, .05, .95, 2.5, iron, none); for (const z of [-1.24, 1.24]) s.box(0, .16, z, 1.1, .95, .05, iron, none); s.box(-.66, .8, 0, .2, .2, 2.2, L('#6b4a2e'), none); for (let i = 0; i < 7; i++) s.ball(-.68, 1.08, -.96 + i * .32, .16, .15, .19, i % 2 ? WHITE : L('#3f7a34'), 5, i % 2 ? tint : none); return s; }
export function awning() { const s = new Shape(), n = [-.45, .9, 0]; const q = (a, b, c, d, nn) => { const k = s.n; [a, b, c, d].forEach((p) => s.corner(p, nn, WHITE, [p[2] * 1.1, 6])); s.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }; q([0, 3.25, -2.3], [-1.7, 2.65, -2.3], [-1.7, 2.65, 2.3], [0, 3.25, 2.3], n); q([-1.7, 2.65, -2.3], [-1.7, 2.38, -2.3], [-1.7, 2.38, 2.3], [-1.7, 2.65, 2.3], [-1, 0, 0]); return s; }
export function lamp() { const s = new Shape(); s.pipe([[0, 0, 0, .09], [0, 4.6, 0, .05]], 6, L('#22312b'), none); s.ball(0, 4.85, 0, .2, .3, .2, [2.4, 1.9, 1.2], 7, [-9, 0]); s.box(0, 5.1, 0, .5, .06, .5, L('#22312b'), none); return s; }
export function kite() { const s = new Shape(); s.tri([0, .1, 1.1], [-1.5, 0, -.5], [0, 0, -.25], WHITE, tint); s.tri([0, .1, 1.1], [0, 0, -.25], [1.5, 0, -.5], PALE, none); s.tri([0, .1, 1.1], [0, -.55, .2], [0, 0, -.25], DIM, none); for (let i = 0; i < 9; i++) { const z = -.3 - i * .5; s.quad([-.09, 0, z], [.09, 0, z], [.07, 0, z - .5], [-.07, 0, z - .5], i % 2 ? WHITE : PALE, i % 2 ? tint : none, [0, 1, 0]); } return s; }
export function train() { const s = new Shape(), y = L('#f2b600'), g = L('#121a21'); for (const x of [-13, 0, 13]) { s.box(x, 0, 0, 12.6, 2.9, 2.4, y, none, .985); s.box(x, 1.2, 0, 12, .95, 2.46, g, none); for (const d of [-4, 0, 4]) s.box(x + d, .2, 0, 1.3, 2.1, 2.47, L('#d49e00'), none); } return s; }
export function crown(kind, cards, rnd) {
  // Cards on a few balls that make up the crown. Each one takes its light from the ball it sits on.
  const s = new Shape(), balls = kind === 'tall' ? [[0, .35, 0, .1], [.02, .5, 0, .11], [-.02, .65, .02, .1], [0, .8, 0, .08], [0, .92, 0, .05]] : kind === 'thin' ? [[0, .5, 0, .13], [.09, .62, .04, .13], [-.08, .68, -.03, .13], [.02, .8, .05, .12], [0, .92, 0, .08]] : [[0, .62, 0, .22], [.2, .56, .05, .16], [-.19, .58, -.06, .17], [.03, .55, .2, .16], [-.04, .56, -.2, .16], [.09, .78, .03, .16], [-.1, .76, .06, .15], [0, .88, -.02, .11]];
  const all = balls.reduce((a, b) => a + b[3] ** 2, 0); for (const [bx, by, bz, r] of balls) for (let i = 0; i < (cards * r * r) / all; i++) { const a = rnd() * 6.283, c = rnd() * 2 - 1, q = Math.sqrt(1 - c * c), far = r * (.72 + .34 * rnd()), n = [q * Math.cos(a), c, q * Math.sin(a)], p = [bx + n[0] * far, by + n[1] * far, bz + n[2] * far], up = [p[0] * 1.3 + n[0] * .5, (p[1] - .55) * 1.2 + n[1] * .5 + .12, p[2] * 1.3 + n[2] * .5], l = Math.hypot(...up), k = s.n, col = [clamp(.35 + (p[1] - .45) * 1.1 + rnd() * .35, 0, 1), (kind === 'tall' ? .06 : .082) * (.75 + rnd() * .5), rnd()]; for (const e of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.corner(p, up.map((x) => x / l), col, e); s.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return s;
}
export function trunk(kind) { const c = kind === 'thin' ? (i, k) => (k % 3 === i % 3 ? L('#3a3632') : L('#d9d3c6')) : L('#4a3a2c'), s = new Shape(), t = kind === 'tall' ? .016 : .024; s.pipe([[0, -.05, 0, t * 1.5], [.006, .12, 0, t], [-.006, .35, .004, t * .8], [0, .62, 0, t * .5], [0, .8, 0, t * .2]], 7, c, (p) => [p[1], 0]); if (kind !== 'tall') for (const [x, z] of [[.17, .03], [-.16, -.05], [.04, .17], [-.03, -.17]]) s.pipe([[0, .3, 0, t * .55], [x * .6, .44, z * .6, t * .4], [x, .58, z, t * .15]], 5, c, (p) => [p[1], 0]); return s; }
export const house = () => { const s = new Shape(); s.box(0, 0, 0, 1, 1, 1, WHITE, none); s.box(0, 1, 0, 1.02, .2, 1.02, WHITE, [1, 0], .72); s.box(.2, 1.12, .3, .06, .17, .05, WHITE, [1, 0]); s.box(-.15, 1.12, -.28, .06, .16, .05, WHITE, [1, 0]); return s; };

/* ---------- One of each: what stands only once ---------- */
export function viaduct(s, land, z, posts = [-46, -28, -12, 12, 28, 46]) {
  const y = land.fall(z) + 8.1; s.box(0, y, z, 150, .5, 8.4, STEEL, none); for (const d of [-4.2, 4.2]) { s.box(0, y - .55, z + d, 150, 1.9, .28, STEEL, none); s.box(0, y + 1.35, z + d, 150, .12, .5, L('#6b7a70'), none); for (let x = -72; x <= 72; x += 2.4) s.box(x, y - .5, z + d * 1.04, .16, 1.8, .12, L('#63726a'), none); }
  for (const x of posts) for (const d of [-3.4, 3.4]) { const g = land.y(x, z + d); s.box(x, g, z + d, .7, .8, .7, L('#8f8775'), none); s.box(x, g, z + d, .42, y - g, .42, STEEL, none); s.box(x, y - 1.5, z + d, 1.6, 1.1, .5, STEEL, none); }
}
function strings(s, land, from, to, bulbs) {
  const flags = ['#e06a3a', '#f3ead8', '#2f6f8f', '#e2b13c', '#7a9a4a'].map((c) => L(c)); let n = 0;
  for (let z = from; z < to; z += 10.5, n++) { const y = land.fall(z) + 12.4, dz = n % 2 ? 4 : -4, at = (t) => [mix(-12, 12, t), y - 2.5 * 4 * t * (1 - t), z + dz * (t - .5)], pts = Array.from({ length: 13 }, (_, i) => [...at(i / 12), .018]); s.pipe(pts, 3, DIM, none); for (let i = 1; i < 24; i++) { const p = at(i / 24); if (n % 3 === 2) { const c = flags[i % flags.length]; s.tri([p[0] - .2, p[1], p[2]], [p[0] + .2, p[1], p[2]], [p[0], p[1] - .5, p[2] + .06], c, none); } else if (i % 2) bulbs.push([p[0], p[1] - .12, p[2]]); } }
}
export function plane(s, x, ground, z) { const y = ground + 2.4, m = L('#a7adb2'); s.pipe([[x, y - .6, z - 10, .12], [x, y, z - 7, .7], [x, y + .4, z - 1, 1.4], [x, y + .4, z + 5, 1.35], [x, y + .1, z + 8, .6], [x, y, z + 8.8, .05]], 12, m, none); s.box(x, y - .3, z + 1.6, 28, .3, 3.4, m, none, .94); s.box(x, y + .2, z - 8.6, 9, .2, 1.8, m, none); s.box(x, y + .2, z - 8.8, .22, 3.3, 2, L('#c9562d'), none, .7); for (const k of [-5, 5]) { s.pipe([[x + k, y - .1, z, .3], [x + k, y - .1, z + 3.9, .75], [x + k, y - .1, z + 4.6, .5]], 9, m, none); s.box(x + k, y - 1.9, z + 4.7, .14, 3.6, .08, DIM, none); s.ring(x + k, y - 1.7, z + 2.4, .45, .22, DIM, 12, 5, none, 'x'); } }
function airfield(s, land) {
  const z0 = land.f, stone = L('#b8ab90'), g = L('#1b232a');
  // The long bow of the old airport, on the left.
  for (let i = 0; i <= 58; i++) { const t = i / 58, a = (t - .5) * 1.9, x = -330 + Math.cos(a) * 165, z = z0 + 330 + Math.sin(a) * 330, h = i % 9 === 4 ? 27 : 18; s.box(x - 12, land.y(x, z) - 1, z, 26, h, 10.8, stone, none); s.box(x + 1.4, land.y(x, z) + 5, z, .6, 9, 9.4, g, none); s.box(x + 8, land.y(x, z) + 15.6, z, 22, 1.1, 10.9, L('#8f866f'), none); }
  // The radar tower with its white ball.
  { const x = 118, z = z0 + 268, y = land.y(x, z); for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) s.pipe([[x + a, y, z + b, .35], [x + a * .55, y + 46, z + b * .55, .25]], 5, L('#a8adb0'), none); for (let k = 4; k < 46; k += 6) s.box(x, y + k, z, 6 - k * .055, .25, 6 - k * .055, L('#a8adb0'), none); s.box(x, y + 46, z, 9, 1.2, 9, L('#8c9296'), none); s.ball(x, y + 53.5, z, 7, 7, 7, L('#e9ebec'), 16, none); }
  // An old silver plane beside the runway.
  plane(s, 47, land.y(47, z0 + 128), z0 + 128);
  // A fence of small lights along the runway.
  for (let z = z0 + 24; z < land.end + 60; z += 22) for (const k of [-20.4, 20.4]) s.ball(k, land.y(k, z) + .35, z, .2, .22, .2, [3, 2.4, 1.4], 5, [-9, 0]);
}
export function skyline(land, rnd) {
  // Far away: roofs, a few church towers, a gas tower, and the television tower with its ball.
  const s = new Shape(), c = L('#8f8494'), z = land.end + 620; for (let i = 0; i < 150; i++) { const x = (rnd() - .5) * 2300, d = rnd() * 260, h = 16 + rnd() * 20 + (rnd() < .06 ? 34 : 0); s.box(x, 0, z + d, 24 + rnd() * 46, h, 20, c, none, rnd() < .5 ? .8 : 1); }
  for (const x of [-520, -190, 90, 610]) { s.box(x, 0, z + 60, 13, 50, 13, c, none); s.box(x, 50, z + 60, 13, 40, 13, c, none, .02); }
  const T = [215, z + 420]; s.pipe([[T[0], 0, T[1], 15], [T[0], 40, T[1], 9.5], [T[0], 230, T[1], 6]], 12, c, none); s.ball(T[0], 246, T[1], 21, 21, 21, L('#b7adb5'), 18, none); s.pipe([[T[0], 262, T[1], 5], [T[0], 300, T[1], 3], [T[0], 372, T[1], .8]], 8, L('#a8707a'), none);
  return s;
}

/* ---------- Everything in its place ---------- */
export function build(land, way, seed, sky, few) {
  const rnd = dice(seed), pick = (a) => a[Math.floor(rnd() * a.length)], some = few ? .55 : 1, out = [], bulbs = [], hard = [], soft = [], { stops, spot } = way, clear = (x, z, r) => Math.abs(x - spot(z)[0]) > r && stops.every((s) => Math.abs(z - s.z) > 13 || Math.abs(x - s.x) > s.r + 3.5);
  const add = (program, shape, list, more = {}) => { if (list.length) out.push({ program, shape, list, ...more }); };
  const coats = COATS, leaves = sky.leaves.map((c) => L(c)), grown = { round: [], tall: [], thin: [] };
  const plant = (kind, x, z, h, wide = 1) => { const y = land.y(x, z), c = pick(leaves).map((v) => v * (.85 + rnd() * .3)); grown[kind].push([x, y - .15, z, rnd() * 6.28, h * wide, h, h * wide, rnd(), ...c, 3]); if (Math.abs(x) < 40) soft.push({ x, z, y: y + h * .62, r: h * (kind === 'round' ? .27 : .13) * wide, h: h * .32, c }); };
  const walk = [], ride = [];
  const stand = (x, z, a, moves = 1) => walk.push([x, land.y(x, z), z, a, 1, .92 + rnd() * .16, 1, rnd(), ...pick(coats), moves]);

  if (!land.street1) {
    // Hasenheide: old trees on both sides, the way down between them.
    for (let i = 0, n = 0; n < 320 * some && i < 4000; i++) { const z = -130 + rnd() * (land.p + 108), x = (rnd() < .5 ? -1 : 1) * (5 + rnd() ** 1.35 * 118); if (!clear(x, z, 7.5) || (Math.abs(x) < 60 && soft.some((t) => Math.hypot(t.x - x, t.z - z) < 5.6))) continue; const kind = rnd() < .16 ? 'thin' : 'round'; plant(kind, x, z, kind === 'thin' ? 13 + rnd() * 6 : 12 + rnd() * 9, .85 + rnd() * .35); n++; }
    for (let i = 0; i < 26 * some; i++) { const z = 10 + rnd() * 300, x = 7 * Math.sin(z * .021) + 5 + (rnd() - .5) * 3; stand(x, z, rnd() < .5 ? 0 : Math.PI); } for (let i = 0; i < 5; i++) { const z = 60 + i * 55; ride.push([7 * Math.sin(z * .021) + 5, land.y(5, z), z, 0, 1, 1, 1, rnd(), ...pick(coats), 4]); }
    for (const k of [-1, 1]) for (let i = 1; i < 13; i++) { plant('tall', k * (13 + i * 11), land.p + 9, 15 + rnd() * 4, .8); }
  }
  // The street: houses wall to wall, with a side street now and then, and more roofs behind.
  const homes = [], irons = [], tents = [], walls = WALLS, z0 = Math.max(land.a, -70), far = few ? 1 : 2;
  for (const k of [-1, 1]) {
    for (let z = z0 + 4, n = 0; z < land.b - 6; n++) {
      if (n % 6 === 5) { z += 13; continue; } const w = 2.7 * (5 + Math.floor(rnd() * 3)), h = 19.5 + Math.floor(rnd() * 2) * 3.75 + rnd() * .8, m = z + w / 2; if (z + w > land.b) break; homes.push([k * 18.2, land.fall(m) - .6, m, 0, 12.4, h, w, rnd(), ...pick(walls), n && z + w < land.b - 30 ? 9 : 0]);
      for (let u = -w / 2 + 1.35; u < w / 2 - 1; u += 2.7) for (let f = 0; f < 4; f++) if (rnd() < .2 && 4.5 + f * 3.75 + 3 < h - 1) irons.push([k * 11.5, land.fall(m) - .6 + 4.5 + f * 3.75 + .45, m + u, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(['#d23c2a', '#e9e2d0', '#d85a8a', '#e6b22e'].map((c) => L(c))), 0]);
      for (let u = -w / 2 + 2.7; u < w / 2 - 1; u += 5.4) if (rnd() < .62) tents.push([k * 12, land.fall(m) - .5, m + u, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(['#b8322a', '#24563f', '#1f3f66', '#c9562d', '#7a5a2a'].map((c) => L(c))), 0]);
      z += w;
    }
    for (let r = 0; r < far; r++) for (let z = z0; z < land.b; z += 24) homes.push([k * (40 + r * 26 + rnd() * 5), land.fall(z) - 1, z + rnd() * 6, 0, 14, 18 + rnd() * 7, 20, rnd(), ...pick(walls), 0]);
    for (let i = 0; i < 9; i++) homes.push([k * (33 + i * 17), land.fall(land.a) - 1, land.a + 8, 0, 16.2, 19 + rnd() * 5, 12, rnd(), ...pick(walls), 0], [k * (33 + i * 17), -1, land.b - 6, 0, 16.2, 19 + rnd() * 5, 12, rnd(), ...pick(walls), 0]);
  }
  const once = new Shape(), rails = land.street1 ? [280, 470] : [stops[1].z - 58], market = land.street1 ? [[70, 262], [300, 452], [488, 628]] : [[stops[1].z - 44, land.b - 14]];
  for (const z of rails) { viaduct(once, land, z); hard.push({ z0: z - 4.6, z1: z + 4.6, u0: 7.2, u1: 10.2, x: 99 }); } add('thing', train(), rails.map((z) => [0, land.fall(z) + 8.9, z, 0, 1, 1, 1, rnd(), ...WHITE, 5]));
  const stalls = []; for (const [from, to] of market) { strings(once, land, from, to, bulbs); for (const k of [-1, 1]) for (let z = from + 3; z < to - 2; z += 3.9) if (rnd() < .86) stalls.push([k * 5.1, land.fall(z), z, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(['#c0392b', '#1f5f8a', '#2f7a4a', '#d98a1c', '#8a2f5c'].map((c) => L(c))), 0]); for (let i = 0; i < (to - from) * 1.5 * some; i++) stand((rnd() - .5) * 6.4, from + rnd() * (to - from), rnd() < .5 ? rnd() * .5 - .25 : Math.PI + rnd() * .5 - .25, rnd() < .75 ? 1 : 0); }
  const half = Math.floor(stalls.length / 2); add('thing', stall(rnd), stalls.slice(0, half)); add('thing', stall(rnd), stalls.slice(half));
  for (let i = 0; i < (land.b - z0) * .8 * some; i++) stand((rnd() < .5 ? -1 : 1) * (7.6 + rnd() * 3), z0 + rnd() * (land.b - z0), rnd() < .5 ? 0 : Math.PI);
  const free = (z) => market.every(([a, b]) => z < a - 6 || z > b + 6) && rails.every((r) => Math.abs(r - z) > 9), cars = [], buses = [];
  for (let z = z0 + 14; z < land.b - 8; z += 5.4) if (free(z)) { for (const k of [-1, 1]) if (rnd() < .68) cars.push([k * 4, land.fall(z), z, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(['#e6dcc0', '#1c1f24', '#8a1f1a', '#c4c8cb', '#27405e', '#3f4a3a'].map((c) => L(c))), 0]); }
  { const z = land.street1 ? 30 : land.a + 14; buses.push([-1.4, land.fall(z), z, Math.PI, 1, 1, 1, 0, ...WHITE, 0]); hard.push({ z0: z - 6.4, z1: z + 6.4, u0: -9, u1: 4.6, x: 1.7, at: -1.4 }); }
  for (let z = z0 + 10; z < land.b - 4; z += 15) for (const k of [-1, 1]) if (rnd() < .72 && clear(k * 8.9, z, 4.8) && clear(k * 8.9, z + 4, 4.8) && stops.every((s) => Math.abs(s.z - z) > 15) && rails.every((r) => Math.abs(r - z) > 11)) plant('round', k * 8.9, z + rnd() * 3, 7.5 + rnd() * 1.8, .86);
  for (let i = 0; i < 9; i++) { const k = i % 2 ? 1 : -1, z = z0 + 20 + rnd() * (land.b - z0 - 60); ride.push([k * 5.9, land.fall(z), z, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(coats), 4]); }
  add('house', house(), homes); add('thing', balcony(), irons); add('thing', awning(), tents); add('thing', car(), cars); add('thing', bus(), buses);
  add('thing', lamp(), Array.from({ length: 24 }, (_, i) => { const k = i % 2 ? 1 : -1, z = z0 + 14 + i * ((land.b - z0) / 24); return [k * 7.3, land.fall(z), z, 0, 1, 1, 1, rnd(), ...WHITE, 0]; }));

  // Tempelhofer Feld: nothing but sky, people and kites.
  airfield(once, land); const kites = [], strung = [];
  for (let i = 0; i < 90 * some; i++) { const z = land.f + 12 + rnd() * (land.end - land.f + 120), on = rnd() < .5; stand(on ? (rnd() - .5) * 34 : (rnd() < .5 ? -1 : 1) * (24 + rnd() * 60), z, rnd() * 6.28, on ? 1 : 0); } for (let i = 0; i < 16; i++) { const z = land.f + 20 + rnd() * 300, k = rnd() < .5 ? -1 : 1; ride.push([k * (4 + rnd() * 12), 0, z, k > 0 ? 0 : Math.PI, 1, 1, 1, rnd(), ...pick(coats), 4]); }
  for (let i = 0; i < 15; i++) { const z = land.f + 40 + i * 24 + rnd() * 12, x = (i % 2 ? 1 : -1) * (15 + rnd() * 34), y = 15 + rnd() * 26, l = rnd(), big = 1.3 + rnd() * 1.5; if (!clear(x, z, 9)) continue; kites.push([x, y, z, (rnd() - .5) * 1.4, big, big, big, l, ...pick(['#f26b3a', '#ffd23f', '#e83f6f', '#2274a5', '#32936f', '#ffffff'].map((c) => L(c, 1.15))), 6]); const px = x + (rnd() - .3) * 14, pz = z - 16 - rnd() * 10; strung.push([x, y, z, l, px, land.y(px, pz) + 1.2, pz]); stand(px, pz, 0, 0); }
  for (const k of [-1, 1]) for (let i = 0; i < 40 * some; i++) plant('round', k * (150 + rnd() * 90), land.f + 20 + rnd() * 460, 11 + rnd() * 9); for (let i = 0; i < 60 * some; i++) plant('round', (rnd() - .5) * 760, land.end + 190 + rnd() * 70, 12 + rnd() * 9);
  add('thing', kite(), kites); add('thing', person(), walk); add('thing', rider(), ride);
  for (const kind in grown) { add('leaf', crown(kind, few ? 80 : 130, rnd), grown[kind]); add('thing', trunk(kind), grown[kind].map((t) => [...t])); }
  add('thing', once, [[0, 0, 0, 0, 1, 1, 1, 0, ...WHITE, 0]], { all: true }); add('thing', skyline(land, rnd), [[0, 0, 0, 0, 1, 1, 1, 0, ...WHITE, 0]], { all: true, far: .8, dark: false });
  return { parts: out, bulbs, hard, soft, strung };
}

/* ---------- The crow itself: a hooded crow, the kind that lives in Berlin ---------- */
export function crow() {
  const s = new Shape(), grey = L('#8a888b'), black = L('#12161f', .8), beak = L('#0d0e10'), at = [[-.62, .0, .02], [-.52, .012, .085], [-.4, .02, .13], [-.22, .02, .172], [-.02, .0, .19], [.16, .0, .183], [.3, .02, .158], [.4, .04, .136], [.5, .058, .127], [.6, .062, .108], [.68, .05, .07], [.72, .04, .03]];
  s.pipe(at.map(([z, y, r]) => [0, y, z, r]), 16, (i) => (i >= 7 || i <= 0 ? black : i === 6 || i === 1 ? grey.map((v, k) => mix(v, black[k], .45)) : grey), [0, 0]); s.pipe([[0, .05, .67, .05], [0, .04, .8, .031], [0, .012, .9, .012], [0, -.01, .925, .003]], 8, beak, [0, 0]); for (const k of [-1, 1]) s.ball(k * .094, .085, .6, .014, .016, .016, [.4, .4, .42], 6, [0, 0]);
  // One feather: a shaft with a vane on both sides, bent a little, so that each one catches the light by itself. `a` 0 points out along the wing, a quarter turn points back.
  const feather = (k, x, z, y, a, long, wide, col, shape, mark) => { const dx = Math.cos(a), dz = -Math.sin(a), q = s.n, cut = [0, .3, .62, .86, 1]; cut.forEach((l, i) => { for (const o of [-1, 0, 1]) { const w = wide * shape[i] * o, px = x + dx * l * long - dz * w, pz = z + dz * l * long + dx * w, n = unit([k * -dz * o * .55, 1, dx * o * .55 - .1]); s.corner([k * px, y + (o ? 0 : .007) - l * l * .012, pz], n, col.map((c) => c * (o ? .72 : 1.2) * (1 + l * .15)), mark ?? [k * Math.max(px, .001), 0]); } }); for (let i = 0; i + 1 < cut.length; i++) for (let c = 0; c < 2; c++) { const m = q + i * 3 + c; s.i.push(m, m + 1, m + 4, m, m + 4, m + 3); } };
  const round = [.6, 1, 1, .78, .16], finger = [1, 1, .66, .52, .1];
  // The tail is a fan, and opens when the crow brakes.
  for (let i = -4; i <= 4; i++) feather(1, i * .012, -.4, .03 - Math.abs(i) * .006, 1.5708 - i * .1, .56 - Math.abs(i) * .012, .056, black, round, [0, 1]);
  // A wing. Under the feathers lies one dark sheet, so that no light falls through where they part.
  const lead = (x) => .24 + .19 * Math.sin(Math.min(x / .55, 1) * 1.57) - Math.max(x - .62, 0) ** 1.5 * .5, trail = (x) => -.34 - .07 * Math.sin(x * 3) + Math.max(x - .7, 0) * .1, N = 12, high = (x, t) => .035 + Math.sin(t * 3.1) * .03;
  for (const k of [-1, 1]) {
    for (let i = 0; i < N; i++) { const a = .05 + (i / N) * 1.1, b = .05 + ((i + 1) / N) * 1.1; for (const [u, v] of [[0, .3], [.3, .8]]) { const q = s.n; for (const [x, t] of [[a, u], [b, u], [b, v], [a, v]]) s.corner([k * x, high(x, t), mix(lead(x), trail(x), t)], unit([k * .05, 1, (.2 - t) * .9]), black.map((c) => c * (t < .1 ? 1.5 : .9)), [k * Math.max(x, .001), 0]); s.i.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
    for (let i = 0; i < 12; i++) { const x = .1 + i * .082; feather(k, x, mix(lead(x), trail(x), .5), high(x, .6) + (i % 2) * .003, 1.62 - i * .035, .37 + .015 * Math.sin(i), .058, black, round); }
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 1.02 + .1 * Math.sin(t * 3.1); feather(k, x, mix(lead(1.08) - .03, trail(1.08) + .12, t), .05 - t * .012 + (i % 2) * .003, mix(-.02, 1.22, t ** .9), mix(.6, .4, Math.abs(t - .3) * 1.3), .042, black, finger); }
    for (let i = 0; i < 14; i++) { const x = .1 + i * .075; feather(k, x, mix(lead(x), trail(x), .2), high(x, .3) + .014, 1.56 - i * .03, .2, .05, black.map((c) => c * 1.12), round); }
    for (let i = 0; i < 13; i++) { const x = .12 + i * .078; feather(k, x, lead(x) - .015, high(x, .1) + .019, 1.5 - i * .03, .125, .05, black.map((c, n) => mix(c, grey[n], i < 2 ? .4 : .035)), round); }
  }
  return s;
}
export const hoop = () => { const s = new Shape(); s.ring(0, 0, 0, 1, .1, [1, 1, 1], 72, 10, [1, 0]); const k = s.corner([0, 0, 0], [0, 0, -1], [1, 1, 1], [0, 0]); for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; s.corner([Math.cos(a), Math.sin(a), 0], [0, 0, -1], [1, 1, 1], [0, 0]); if (i) s.i.push(k, k + i, k + i + 1); } return s; };
// The ground is a net that is fine near the middle and wide far out. It moves along in steps of four metres, so nothing swims.
export function net(few) { const s = new Shape(), xs = [], zs = []; for (let i = -62; i <= 62; i++) { const a = Math.abs(i), far = Math.max(0, a - 45) / 17; xs.push(Math.sign(i) * (a * .8 + far ** 2.6 * 1080)); } for (const z of [-420, -300, -220, -160, -116, -88, -72]) zs.push(z); for (let z = -60, d = 4; z < 1900; z += d) { zs.push(z); if (z > (few ? 90 : 160)) d = Math.min(120, Math.ceil(d * 1.16 / 4) * 4); } for (const z of zs) for (const x of xs) s.corner([x, 0, z], [0, 1, 0], [1, 1, 1]); const w = xs.length; for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < w; i++) { const k = j * w + i; s.i.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); } return s; }
export const blade = () => { const s = new Shape(); const p = [[-1, 0], [1, 0], [-.75, .4], [.75, .4], [-.4, .75], [.4, .75], [0, 1]]; p.forEach(([x, y]) => s.corner([x, y, 0], [0, 1, 0], [1, 1, 1])); s.i.push(0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6); return s; };
