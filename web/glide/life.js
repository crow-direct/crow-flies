// Who is out today. What people really do on Tempelhofer Feld, in Hasenheide and in the streets between them, and it follows the sky:
// kites and picnics in the sun, umbrellas in the rain, sledges in the snow, two and a bottle at sunset. Many stretches stay nearly empty, because calm matters more than crowd.
import { add, clamp, light as L, mix, mul, Shape } from './gl.js';
import { block, COATS, figure, placed, plate } from './world.js';

const WHITE = [1, 1, 1], none = [0, 0], tint = [0, 1], DIM = L('#1a1c1f'), WOOD = L('#7a5b3c'), PALE = L('#d9cfba'), STEEL = L('#8d9296'), GLOW = [-9, 0], HERE = placed(), all = (list) => list.map((c) => L(c));
const BRIGHT = all(['#f2552a', '#ffc21f', '#e8305f', '#1f8fd0', '#2fa86c', '#8a4fc0']), CLOTHS = all(['#c0392b', '#2f6f8f', '#d9a23c', '#5d8a4a', '#b0567e']), FUR = all(['#3a2b20', '#c79a5b', '#e8dfcf', '#1d1b1a', '#8a5a34']);
const HAIRS = all(['#2a1d14', '#8a5a2c', '#c9a25a', '#15120f', '#7a3a1c', '#9a9690']), JEANS = all(['#33415c', '#3b3a38', '#6b6f5a', '#58483c']);

/* ---------- How a body is held ---------- */
const ARMS = (k) => [[k * .2, 1.4, 0], [k * .255, 1.14, -.015], [k * .25, .9, .06]], LEGS = (k) => [[k * .085, .86, 0], [k * .1, .47, .015], [k * .115, .02, 0]];
const SIT = { hip: [0, .14, 0], neck: [0, .71, -.1], legs: (k) => [[k * .09, .15, .02], [k * .16, .38, .36], [k * .14, .03, .64]], arms: (k) => [[k * .19, .64, -.08], [k * .27, .4, .06], [k * .14, .34, .3]] };
const LEAN = { ...SIT, neck: [0, .66, -.24], legs: (k) => [[k * .09, .14, .02], [k * .12, k > 0 ? .34 : .13, .42], [k * .12, .03, k > 0 ? .66 : .86]], arms: (k) => [[k * .19, .6, -.22], [k * .27, .34, -.36], [k * .27, .08, -.44]] };
const LOW = { hip: [0, .5, 0], neck: [0, 1.08, -.04], legs: (k) => [[k * .09, .5, .02], [k * .13, .48, .42], [k * .13, .02, .46]], arms: (k) => [[k * .19, 1, -.02], [k * .26, .76, .08], [k * .14, .74, .34]] };
// Legs and arms go against each other. The number grows from the hip down, so that the feet swing most.
const stride = (much = 1, arms = .75) => (part, k, p) => (part === 'leg' ? much * k * clamp((.9 - p[1]) / .9, 0, 1) : part === 'arm' ? -much * arms * k * clamp((1.4 - p[1]) / .6, 0, 1) : 0);
const some = (s, i, at, pose, more = {}) => figure(s, { at, fine: false, coat: COATS[(i * 3 + 1) % COATS.length], dye: 0, worn: 0, jeans: JEANS[i % 4], hair: HAIRS[(i * 5 + 2) % 6], long: i % 3 === 1 ? .2 : 0, ...pose, ...more });
const mine = { coat: WHITE, dye: 1, worn: .4, jeans: L('#4a5468') };
const wire = (s, a, b, r, col, aux = none) => s.pipe([[...a, r], [...b, r]], 3, col, aux);
function dog(s, at, col, { dye = 0, much = 0 } = {}) {
  const leg = (k) => (p) => [much * k * clamp((.4 - p[1]) / .4, 0, 1), dye], P = (x, y, z, r) => [...at([x, y, z]), r], still = [0, dye];
  s.pipe([P(0, .44, -.36, .05), P(0, .44, -.28, .12), P(0, .42, .1, .155), P(0, .49, .3, .1), P(0, .6, .4, .075)], 6, col, still); s.ball(...at([0, .68, .45]), .08, .085, .1, col, 6, still); block(s, at, 0, .62, .57, .07, .07, .14, col.map((v) => v * .6), still, .8);
  for (const k of [-1, 1]) { s.tri(at([k * .03, .74, .42]), at([k * .1, .74, .42]), at([k * .085, .86, .4]), col.map((v) => v * .6), still); s.pipe([P(k * .08, .38, .16, .055), P(k * .08, 0, .18, .034)], 3, col, leg(k)); s.pipe([P(k * .08, .4, -.24, .066), P(k * .08, 0, -.3, .034)], 3, col, leg(-k)); }
  s.pipe([P(0, .48, -.34, .04), P(0, .62, -.5, .034), P(0, .74, -.54, .014)], 3, col, still);
}
const bottle = (s, x, y, z, col = L('#3f6a2a')) => s.pipe([[x, y, z, .035], [x, y + .15, z, .035], [x, y + .26, z, .014]], 4, col, none);

/* ---------- On the runway ---------- */
// A board with thick tyres and a kite that pulls. The rider hangs back against it; the wind comes from one side all day, so the kite stays there and only flies ahead.
function boarder() {
  const s = new Shape(), at = placed(0, 0, 0, 1.5708); s.box(0, .17, 0, .26, .035, 1.15, L('#2b2f33'), none); for (const z of [-.62, .62]) for (const x of [-.17, .17]) { s.pipe([[x - .035, .11, z, .11], [x + .035, .11, z, .11]], 7, DIM, none); plate(s, x + Math.sign(x) * .037, .11, z, .1, [Math.sign(x), 0, 0], L('#5a5f63'), 7); }
  figure(s, { at, hip: [0, .72, -.42], neck: [0, 1.17, -.82], nod: .05, legs: (k) => [[k * .1, .72, -.38], [k * .3, .56, -.04], [k * .4, .21, 0]], arms: (k) => [[k * .19, 1.13, -.76], [k * .21, 1.06, -.46], [k * .2, 1.12, -.2]], worn: .3, cap: L('#e9e4d8'), jeans: L('#3a4048') });
  wire(s, [-.14, 1.14, -.34], [-.14, 1.14, .34], .02, DIM);
  const C = [11.4, 9.2, 0], u = mul(C, 1 / Math.hypot(...C)), c = [-u[1], u[0], 0], R = 3.2, N = 10, spot = (i, k) => { const t = (i / N) * 2 - 1, a = t * 1.15, w = 1.02 * Math.sqrt(1 - .72 * t * t); return add(add(C, add(mul(u, (Math.cos(a) - 1) * R), [0, 0, Math.sin(a) * R])), mul(c, k * w - .25 * t * t)); }, out = (i) => { const a = ((i / N) * 2 - 1) * 1.15; return add(mul(u, Math.cos(a)), [0, 0, Math.sin(a)]); };
  for (let i = 0; i < N; i++) { const own = i % 3 !== 1; for (const [p, q, light] of [[1, .1, 1], [.1, -1, .8]]) s.quad(spot(i, p), spot(i + 1, p), spot(i + 1, q), spot(i, q), own ? WHITE.map((v) => v * light) : L('#f3ead8', light), own ? [1, 1] : [1, 0], out(i + .5)); }
  s.pipe(Array.from({ length: N + 1 }, (_, i) => [...spot(i, 1), .1 * (1 - .5 * Math.abs((i / N) * 2 - 1))]), 4, WHITE, [1, 1]); for (const [i, z] of [[0, -.3], [N, .3]]) for (const k of [.8, -.8]) s.pipe([[-.12, 1.14, z, .012], [...spot(i, k), .012]], 3, L('#d8d8d4'), (p) => [Math.hypot(...p) > 4 ? 1 : 0, 0]); return s;
}
// A long board with a sail, held by hand. When it turns round, the sail swings over.
function sailer() {
  const s = new Shape(), at = placed(0, 0, 0, 1.5708), sail = [-1, 1], clear = [-1, 0]; s.box(0, .13, 0, .28, .04, 1.7, WOOD, none); for (const z of [-.66, .66]) for (const x of [-.15, .15]) s.pipe([[x - .04, .07, z, .07], [x + .04, .07, z, .07]], 6, DIM, none);
  figure(s, { at, hip: [0, .84, -.36], neck: [0, 1.36, -.62], legs: (k) => [[k * .1, .84, -.34], [k * .2, .52, -.12], [k * .34, .17, 0]], arms: (k) => [[k * .19, 1.3, -.57], [k * .24, 1.26, -.26], [k * .28, 1.3, .04]], jeans: L('#3a4048'), worn: .2 });
  const mast = (t) => [mix(.02, -.2, t), mix(.17, 2.95, t), mix(.62, .1, t)], leech = (t) => [mix(.12, -.2, t) + .22 * Math.sin(t * 3), mix(.62, 2.95, t), mix(-.62, -.08, t) - .75 * Math.sin(Math.min(1, t * 1.15) * 3) * (1 - t * .55)];
  for (let i = 0; i < 6; i++) { const t0 = .1 + .9 * (i / 6), t1 = .1 + .9 * ((i + 1) / 6), own = i % 3 !== 1; s.quad(mast(t0), mast(t1), leech(t1), leech(t0), own ? WHITE : L('#e9f0f2'), own ? sail : clear, [.95, .2, 0]); } s.pipe([[...mast(0), .025], [...mast(1), .015]], 4, DIM, clear);
  for (const x of [-.03, .16]) wire(s, [.0 + x * .4, 1.3, .42], [x + .02, 1.24, -.95], .018, DIM, clear); return s;
}
function skater() {
  const s = new Shape(), move = stride(.9, 1.1), boot = L('#e6e2da'); figure(s, { hip: [0, .92, -.12], neck: [0, 1.42, .14], nod: .05, legs: (k) => [[k * .09, .9, -.1], [k * .14, .56, .1], [k * .2, .12, k > 0 ? .02 : -.2]], arms: (k) => [[k * .19, 1.35, .1], [k * .3, 1.1, .02], [k * .28, .95, .24]], move, cap: L('#2a2d31'), jeans: L('#3a3f47') });
  for (const k of [-1, 1]) { const z = k > 0 ? .06 : -.16, far = (p) => [move('leg', k, p), 0]; block(s, HERE, k * .2, .08, z, .1, .16, .28, boot, far, .85); block(s, HERE, k * .2, 0, z, .035, .08, .32, L('#c94f2c'), far); } return s;
}
const run = { hip: [0, .93, -.03], neck: [0, 1.49, .09], legs: (k) => [[k * .085, .9, -.02], [k * .095, .52, .08], [k * .095, .05, -.06]], arms: (k) => [[k * .2, 1.42, .06], [k * .28, 1.16, -.06], [k * .2, 1.17, .2]] };
function runner() { return figure(new Shape(), { ...run, jeans: L('#22262c'), worn: .1, long: .16, cap: null, hair: L('#6b4526'), move: stride(1.15, 1) }); }
// Somebody with a dog on a lead. Slow it is a walk, fast it is a run.
function leash(rnd, col) { const s = new Shape(); figure(s, { ...run, neck: [0, 1.48, .04], hem: .16, arms: (k) => [[k * .2, 1.4, .02], [k * .26, 1.15, 0], [k * .24, k > 0 ? 1.02 : .92, k > 0 ? .2 : .06]], move: (part, k, p) => (part === 'arm' && k > 0 ? 0 : stride(1)(part, k, p)) }); dog(s, placed(.55, 0, .95), col, { much: .55 }); s.pipe([[.24, 1.03, .27, .009], [.42, .72, .7, .009], [.55, .6, 1.28, .009]], 3, L('#b8322a'), none); return s; }
function hound() { const s = new Shape(); dog(s, HERE, WHITE, { dye: 1, much: 1 }); return s; }

/* ---------- On the grass ---------- */
function picnic(rnd, sun) {
  const s = new Shape(), cream = L('#efe7d6'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = -1.2 + i * .6, z = -1 + k * .5, own = (i + k) % 2; s.quad([x, .05, z], [x, .05, z + .5], [x + .6, .05, z + .5], [x + .6, .05, z], own ? WHITE : cream, own ? tint : none, [0, 1, 0]); }
  const who = Math.floor(rnd() * 6); some(s, who, placed(-.75, .04, -.5, .9), LEAN); some(s, who + 1, placed(.72, .04, -.35, -1), SIT); some(s, who + 2, placed(.1, .04, .72, 3), sun ? LEAN : SIT);
  block(s, HERE, -.45, .05, .55, .42, .24, .28, L('#a9793f'), none, 1.12); bottle(s, .2, .05, -.1); bottle(s, .02, .05, .12, L('#7a1f2a')); s.box(.28, .05, .15, .26, .05, .26, PALE, none, 1.15); s.box(-.12, .05, -.28, .3, .04, .2, L('#d98a1c'), none); return s;
}
// Two who sit close together and look at the sun, each with a bottle.
function duo() { const s = new Shape(); s.quad([-.75, .04, -.5], [-.75, .04, .75], [.75, .04, .75], [.75, .04, -.5], L('#5a4a5e'), none, [0, 1, 0]); some(s, 2, placed(-.27, .03, 0, .12), SIT, mine); some(s, 4, placed(.28, .03, .02, -.16), LEAN, { long: .22 }); bottle(s, -.42, .04, .42); bottle(s, .55, .04, .3); return s; }
// A kettle on three legs, a thin line of smoke, one who turns the sausages and one who waits.
function grill() {
  const s = new Shape(), black = L('#1d1f22'); s.pipe([[0, .5, 0, .06], [0, .56, 0, .22], [0, .72, 0, .3]], 8, black, none); plate(s, 0, .705, 0, .27, [0, 1, 0], [1.3, .34, .08], 8, GLOW); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .4; wire(s, [Math.cos(a) * .16, .56, Math.sin(a) * .16], [Math.cos(a) * .34, 0, Math.sin(a) * .34], .014, STEEL); } for (const [x, z] of [[-.1, 0], [.02, .08], [.1, -.08]]) block(s, HERE, x, .72, z, .16, .04, .045, L('#7a3018'), none);
  s.pipe([[0, .78, 0, .02], [.05, 1.1, .02, .04], [0, 1.45, .06, .055], [.13, 1.85, .05, .06], [.12, 2.25, .13, .045], [.3, 2.7, .16, .01]], 4, L('#b9bcc2'), (p) => [Math.max(0, p[1] - .9) * 1.9, 0]);
  some(s, 1, placed(-.72, 0, -.12, 1.45), { legs: LEGS, arms: (k) => [[k * .2, 1.4, 0], [k * .26, 1.14, .08], [k * .16, 1.02, k > 0 ? .4 : .26]], hem: .2 }, mine); wire(s, [-.36, 1.0, -.25], [-.06, .77, -.02], .012, STEEL); some(s, 5, placed(.95, 0, .5, -2), LOW); s.box(.95, 0, .5, .4, .44, .4, L('#4f6f3a'), none); s.box(.5, 0, .95, .5, .3, .34, L('#2f6f8f'), none); return s;
}
// The gardens on the airfield are built from old boards: a seat with a crooked roof, flags, sunflowers, and somebody who waters.
function hut() {
  const s = new Shape(), boards = all(['#8a6a48', '#6f5338', '#9c8059', '#7f8a86', '#5f6f5a']), green = L('#4f7a2a'); s.box(0, 0, 0, 2.6, .42, 2.2, boards[1], none); for (let i = 0; i < 8; i++) block(s, HERE, -1.15 + i * .33, .42, -1.02, .3, 1.15 + ((i * 37) % 5) * .13, .06, boards[i % 5], none); for (let i = 0; i < 4; i++) block(s, HERE, -1.27, .42, -.8 + i * .36, .06, .8 + ((i * 23) % 4) * .14, .32, boards[(i + 2) % 5], none);
  for (const [x, z, h] of [[-1.2, .95, 2.3], [1.2, .95, 2.5], [1.2, -.95, 2.15], [-1.2, -.95, 2]]) s.box(x, 0, z, .09, h, .09, boards[1], none); s.quad([-1.45, 2.02, -1.2], [-1.45, 2.34, 1.2], [1.45, 2.54, 1.2], [1.45, 2.18, -1.2], L('#8f5a3c'), none, [-.06, 1, -.14]); s.box(.2, .42, -.6, 1.7, .42, .55, boards[2], none);
  for (let i = 0; i < 9; i++) { const x = -1.35 + i * .33; s.tri([x - .1, 2.3 - .05 * Math.sin(i), 1.24], [x + .1, 2.3 - .05 * Math.sin(i), 1.24], [x, 2.06, 1.26], i % 2 ? WHITE : CLOTHS[i % 5], i % 2 ? tint : none); }
  s.box(2.1, 0, -.3, .9, .5, 1.7, boards[0], none); for (let i = 0; i < 4; i++) { const z = -.9 + i * .42, h = 1.25 + (i % 3) * .3; s.pipe([[2.1, .5, z, .022], [2.13, h, z, .018]], 3, green, none); plate(s, 2.09, h, z - .03, .2, [0, .2, -.98], L('#f0b41c'), 8); plate(s, 2.09, h, z - .045, .08, [0, .2, -.98], L('#3c2412'), 6); s.ball(2.1, .62, z + .15, .24, .2, .22, green, 5, none); }
  some(s, 3, placed(2.05, 0, 1.35, 3.1), { legs: LEGS, arms: (k) => [[k * .2, 1.4, 0], [k * .25, 1.15, .1], [k * .1, 1.02, .34]] }, { ...mine, cap: L('#e2cf9a') }); s.box(2.02, .86, .92, .16, .2, .22, L('#3f7f6a'), none); some(s, 0, placed(.2, .36, -.55, 0), LOW); return s;
}
// Chess with pieces as tall as a child, on Sundays until the sun goes down.
function chess(rnd) {
  const s = new Shape(), q = .52, o = -4 * q; s.box(0, 0, 0, 8.6 * q, .05, 8.6 * q, L('#d6cdb8'), none); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if ((i + k) % 2) s.quad([o + i * q, .06, o + k * q], [o + i * q, .06, o + (k + 1) * q], [o + (i + 1) * q, .06, o + (k + 1) * q], [o + (i + 1) * q, .06, o + k * q], L('#3a3632'), none, [0, 1, 0]);
  const used = new Set(); for (let n = 0; n < 9; n++) { const own = n % 2, i = Math.floor(rnd() * 8), k = clamp((own ? 5 : 0) + Math.floor(rnd() * 4 - (own ? 1 : 0)), 0, 7); if (used.has(i * 8 + k)) continue; used.add(i * 8 + k); const h = [.5, .5, .72, .9][n % 4], x = o + (i + .5) * q, z = o + (k + .5) * q, c = own ? L('#efe8d8') : L('#241f1c'); s.pipe([[x, .05, z, .17], [x, .05 + h * .3, z, .08], [x, .05 + h * .8, z, .13], [x, .05 + h, z, .02]], 5, c, none); }
  some(s, 2, placed(.6, 0, -2.7, .1), { legs: LEGS, arms: (k) => [[k * .2, 1.4, 0], [k * .27, 1.2, .1], [-k * .08, 1.22, .2]], hem: .2 }, mine); some(s, 5, placed(-1.2, 0, 2.75, 2.9), { legs: LEGS, arms: ARMS, hem: .1 }); return s;
}
// Where the skylarks breed, ropes keep people out from spring to summer.
function fence() { const s = new Shape(); for (const z of [-3, 0]) { s.box(0, 0, z, .09, 1.05, .09, WOOD, none); } for (const y of [.5, .92]) s.pipe([[0, y, -3, .016], [0, y - .07, -1.5, .016], [0, y, 0, .016], [0, y - .07, 1.5, .016], [0, y, 3, .016]], 3, PALE, none); s.box(-.03, .95, 0, .04, .42, .5, L('#e9e4d6'), none); s.tri([-.056, 1.12, -.13], [-.056, 1.26, .02], [-.056, 1.1, .1], L('#3f7a34'), none, [-1, 0, 0]); s.tri([-.056, 1.16, .02], [-.056, 1.28, .12], [-.056, 1.2, .17], L('#3f7a34'), none, [-1, 0, 0]); return s; }
function lark() { const s = new Shape(), c = L('#8a6d4a'); s.pipe([[0, 0, -.16, .01], [0, 0, -.02, .045], [0, .01, .1, .04], [0, .01, .18, .008]], 4, c, none); for (const k of [-1, 1]) s.tri([k * .03, .02, .08], [k * .32, .1, .02], [k * .03, .02, -.07], c.map((v) => v * 1.3), none, [0, 1, 0]); return s; }

/* ---------- In the park ---------- */
// A strap between two trees. They stand at 5.8 to both sides along z.
function slack() {
  const s = new Shape(), y = .62, up = (p) => Math.max(0, p[1] - y) * .85, line = L('#f0c419'); s.pipe([[0, y + .12, -5.8, .03], [0, y - .06, .4, .03], [0, y + .12, 5.8, .03]], 4, line, none); for (const z of [-5.7, 5.7]) s.box(0, y - .06, z, .62, .3, .62, L('#5a5f6a'), none);
  figure(s, { at: placed(0, y - .07, .4), hip: [0, .84, 0], neck: [0, 1.42, .03], legs: (k) => [[k * .08, .82, 0], [k * .1, .46, k * .16], [0, .04, k * .24]], arms: (k) => [[k * .2, 1.35, .02], [k * .46, 1.5, .02], [k * .7, 1.62 + k * .08, .04]], hair: L('#8a5a2c'), long: .18, move: (part, k, p) => up(p) });
  some(s, 4, placed(-1.5, 0, 2.6, 1.9), SIT); some(s, 0, placed(-1.25, 0, 0, 1.4), { legs: LEGS, arms: (k) => [[k * .2, 1.4, 0], [k * .26, 1.16, .1], [k * .12, 1.2, .34]] }); s.box(-1.9, 0, 3.3, .36, .4, .26, CLOTHS[1], none); return s;
}
// Table tennis on concrete, with an iron net.
function pong() {
  const s = new Shape(), stone = L('#8d918c'), hit = (o) => (part, k, p) => (part === 'arm' && k > 0 ? 1.6 : part === 'arm' ? .5 : clamp((p[1] - .5) * .55, 0, .6)) * o; s.box(0, .7, 0, 1.52, .08, 2.74, L('#4d7a66'), none); s.box(0, .785, 0, .03, .006, 2.7, PALE, none); for (const z of [-.8, .8]) s.box(0, 0, z, 1, .7, .2, stone, none); s.box(0, .78, 0, 1.6, .15, .02, L('#c9ccca'), none);
  const ready = { hip: [0, .84, -.08], neck: [0, 1.37, .12], legs: (k) => [[k * .1, .82, -.06], [k * .2, .47, .08], [k * .26, .02, k * .08]], arms: (k) => [[k * .2, 1.3, .08], [k * .34, 1.08, .16], [k * .3, k > 0 ? 1.12 : .98, .42]] };
  for (const [i, z, a] of [[0, -2, 0], [1, 2.05, 3.1416]]) { const at = placed(i ? -.2 : .25, 0, z, a); some(s, i + 2, at, ready, i ? { move: hit(1) } : { ...mine, move: hit(.8) }); const b = at([.3, 1.16, .56]); plate(s, ...b, .085, [0, 0, i ? -1 : 1], L('#b8322a'), 7, [1.6, 0]); } s.ball(.1, 1.12, -.5, .028, .028, .028, [1.6, 1.6, 1.5], 4, [2.5, 0]); return s;
}
// The temple at the edge of the park. Its tower is blue and gold and full of small figures, seventeen metres high.
function temple() {
  const s = new Shape(), blue = all(['#2f6fb5', '#3d86c9', '#2a5f9e']), gold = L('#e0a92e'), stone = L('#c9bda6'), folk = all(['#d8452a', '#f0c23c', '#e9e2d0', '#3f9a5a', '#d85a8a', '#2fa3b5']); s.box(0, -5, 0, 8.4, 8.6, 6.2, stone, none, .97); s.box(0, 3.6, 0, 8.7, .35, 6.5, gold, none); for (const k of [-1, 1]) s.box(0, 0, k * 3.05, 2.2, 3, .2, L('#3a2418'), none); s.box(0, -5, 11, 9.5, 8.2, 16, L('#d9cdb4'), none); s.box(0, 3.2, 11, 9.9, .4, 16.4, gold, none); s.pipe([[0, 3.4, 15, 1.9], [0, 4.8, 15, 1.7], [0, 5.7, 15, .9], [0, 6.3, 15, .06]], 8, blue[1], none);
  let y = 3.95; for (let f = 0; f < 5; f++) { const w = 7.4 - f * 1.05, d = 5.2 - f * .68, h = 2.15 - f * .14; s.box(0, y, 0, w, h, d, blue[f % 3], none, .93); s.box(0, y + h - .22, 0, w * 1.02, .24, d * 1.02, gold, none);
    const small = (x, z, nx, nz, i) => { const a = [x - nz * .34, y, z + nx * .34], b = [x + nz * .34, y, z - nx * .34], t = [x + nx * .1, y + h * .8, z + nz * .1], c = folk[(i * 5 + f) % 6], m = [x + nx * .42, y + .1, z + nz * .42]; s.tri(a, m, t, c, none, [nx * .8, .6, nz * .8]); s.tri(m, b, t, c.map((v) => v * .8), none, [nx * .8, .6, nz * .8]); };
    const n = 6 - f; for (let i = 0; i < n; i++) { const x = (w * .84 * ((i + .5) / n - .5)); small(x, -d / 2, 0, -1, i); small(x, d / 2, 0, 1, i + 2); } const m = Math.max(2, 4 - f); for (let i = 0; i < m; i++) { const z = d * .8 * ((i + .5) / m - .5); small(-w / 2, z, -1, 0, i + 1); small(w / 2, z, 1, 0, i + 3); } y += h; }
  s.pipe([[-1.75, y + .55, 0, .3], [-1.6, y + .55, 0, .8], [1.6, y + .55, 0, .8], [1.75, y + .55, 0, .3]], 8, blue[1], none); for (let i = 0; i < 5; i++) s.pipe([[-1.3 + i * .65, y + 1.2, 0, .16], [-1.3 + i * .65, y + 1.65, 0, .13], [-1.3 + i * .65, y + 2.2, 0, .01]], 4, gold, none); return s;
}
// Films under the sky, in the park since the fifties. The picture shines when it is dark. The screen looks towards -z, and so the people look towards z.
function cinema() {
  const s = new Shape(), wood = L('#5a4632'); s.box(0, 1.5, 4.2, 9, 4.6, .3, L('#2a2c2e'), none); for (const x of [-3.6, 3.6]) s.box(x, 0, 4.4, .35, 1.6, .35, L('#2a2c2e'), none);
  const film = [['#1d2a4a', .22], ['#4a4f86', .24], ['#b8607a', .26], ['#f0a45c', .3]].map(([c, k]) => L(c, k)); film.forEach((c, i) => s.quad([-4.25, 5.9 - i * 1.04, 4.03], [4.25, 5.9 - i * 1.04, 4.03], [4.25, 4.86 - i * 1.04, 4.03], [-4.25, 4.86 - i * 1.04, 4.03], c, GLOW, [0, 0, -1]));
  plate(s, 1.3, 3, 4.01, .62, [0, 0, -1], L('#ffe0a0', .42), 12, GLOW); for (const [x, w, h] of [[-2.6, 2, 1.7], [-.2, 2.4, 1.1], [2.6, 1.9, 1.5]]) s.tri([x - w, 1.75, 4], [Math.min(4.25, x + w), 1.75, 4], [x, 1.75 + h, 4], L('#2a2440', .1), GLOW);
  for (let r = 0; r < 4; r++) { const z = 1 - r * 1.5; block(s, HERE, 0, 0, z, 7.4, .44, .36, wood, none); for (let i = 0; i < 6; i++) if ((i * 7 + r * 5) % 4) { const x = -3.1 + i * 1.22 + (r % 2) * .3, c = COATS[(i * 3 + r * 2) % 10]; block(s, HERE, x, .44, z, .42, .6, .26, c, none, .8); s.ball(x, 1.19, z, .115, .14, .125, HAIRS[(i + r) % 6], 5, none); } } return s;
}

/* ---------- In rain and snow ---------- */
function brolly() {
  const s = new Shape(); figure(s, { fine: false, coat: L('#8d8a80'), dye: .5, worn: .2, legs: (k) => [[k * .085, .86, 0], [k * .095, .47, .015], [k * .095, .02, -.03]], arms: (k) => (k > 0 ? [[.2, 1.4, 0], [.26, 1.16, .1], [.14, 1.28, .26]] : ARMS(-1)), hem: .28, move: (part, k, p) => (part === 'arm' && k > 0 ? 0 : stride(1)(part, k, p)) });
  wire(s, [.12, 1.2, .28], [.08, 2.12, .2], .013, DIM); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, p = (t, r, y) => [.08 + Math.cos(t) * r, y, .2 + Math.sin(t) * r]; s.quad(p(a, .34, 2.1), p(b, .34, 2.1), p(b, .68, 1.86), p(a, .68, 1.86), WHITE, tint, [Math.cos((a + b) / 2) * .5, .86, Math.sin((a + b) / 2) * .5]); s.tri([.08, 2.17, .2], p(b, .34, 2.1), p(a, .34, 2.1), WHITE, tint, [0, 1, 0]); } return s;
}
function skier() {
  const s = new Shape(), move = stride(1, .9); figure(s, { hip: [0, .9, -.08], neck: [0, 1.42, .16], nod: .05, legs: (k) => [[k * .09, .88, -.06], [k * .11, .5, .1], [k * .12, .05, -.02]], arms: (k) => [[k * .2, 1.35, .12], [k * .28, 1.12, .22], [k * .28, 1.1, .46]], move, cap: L('#c0392b'), hem: .1 });
  for (const k of [-1, 1]) { block(s, HERE, k * .12, .02, .1, .075, .025, 1.9, k > 0 ? L('#e2b13c') : L('#d9a02c'), [k * .98, 0]); wire(s, [k * .28, 1.14, .5], [k * .36, .02, -.1], .012, STEEL, (p) => [-k * .4, 0]); } return s;
}
function sledge(s, x, y, z) { const at = placed(x, y, z); for (const k of [-1, 1]) { block(s, at, k * .2, 0, .05, .045, .07, 1.2, L('#8a5a30'), none, .9); for (const d of [-.28, .34]) block(s, at, k * .19, .06, d, .04, .12, .06, WOOD, none); } for (const k of [-1, 0, 1]) block(s, at, k * .15, .17, 0, .12, .03, .98, L('#b98a52'), none); }
const KID = { hip: [0, .14, 0], neck: [0, .7, -.12], legs: (k) => [[k * .1, .16, .04], [k * .15, .3, .4], [k * .15, .06, .72]], arms: (k) => [[k * .2, .63, -.1], [k * .27, .4, .08], [k * .2, .28, .34]] };
const warm = (s, i, at, pose, more = {}) => some(s, i, at, pose, { cap: CLOTHS[i % 5], jeans: L('#2c3650'), wide: 1.18, long: 0, ...more });
function sled() { const s = new Shape(); sledge(s, 0, 0, 0); warm(s, 1, placed(0, .16, -.28, 0, .8), KID, mine); warm(s, 3, placed(0, .16, .14, 0, .64), { ...KID, arms: (k) => [[k * .2, .63, -.1], [k * .42, .84, 0], [k * .5, 1.12, .04]] }); return s; }
// A grown-up pulls, a child sits and is pulled.
function tow() { const s = new Shape(); warm(s, 2, placed(0, 0, 1.1), { hip: [0, .88, 0], neck: [0, 1.45, .12], legs: (k) => [[k * .085, .86, 0], [k * .095, .47, .03], [k * .095, .02, -.03]], arms: (k) => [[k * .2, 1.38, .08], [k * .26, 1.12, -.04], [k * .16, .92, -.2]], hem: .22, move: (part, k, p) => (part === 'leg' ? stride(1)(part, k, p) : 0) }, mine); sledge(s, 0, 0, -1.1); warm(s, 0, placed(0, .16, -1.2, 0, .7), KID); wire(s, [.12, .95, .86], [0, .12, -.5], .011, L('#c9a25a')); return s; }
function snowman() { const s = new Shape(), snow = L('#e9eef5'); s.ball(0, .42, 0, .5, .46, .5, snow, 8, none); s.ball(0, 1.05, 0, .35, .33, .35, snow, 7, none); s.ball(0, 1.5, 0, .23, .23, .23, snow, 7, none); s.pipe([[0, 1.5, -.2, .045], [0, 1.48, -.46, .004]], 4, L('#e8781c'), none); s.pipe([[0, 1.66, 0, .27], [0, 1.69, 0, .27], [0, 1.7, 0, .17], [0, 1.95, 0, .16], [0, 1.95, 0, .01]], 7, DIM, none); s.box(0, 1.29, 0, .5, .09, .5, WHITE, tint); for (const k of [-1, 1]) { wire(s, [k * .3, 1.1, 0], [k * .85, 1.42, .05], .018, L('#4a3626')); s.ball(k * .08, 1.56, -.2, .025, .025, .02, DIM, 4, none); } warm(s, 4, placed(.55, 0, -1, -.5, .7), { legs: LEGS, arms: (k) => [[k * .2, 1.4, 0], [k * .4, 1.5, .1], [k * .44, 1.76, .16]] }); warm(s, 1, placed(-.8, 0, -.6, .9, .62), { legs: LEGS, arms: ARMS }); return s; }

/* ---------- In the street ---------- */
// A bicycle with a box in front, and two children in it.
function cargo() {
  const s = new Shape(), tube = (p) => s.pipe(p.map((q) => [...q, .024]), 3, WHITE, tint); for (const [z, r] of [[-.75, .33], [1.25, .25]]) { s.ring(0, r, z, r - .02, .024, DIM, 12, 3, none, 'x'); for (const t of [.3, 1.35, 2.4]) wire(s, [0, r - Math.sin(t) * r * .9, z - Math.cos(t) * r * .9], [0, r + Math.sin(t) * r * .9, z + Math.cos(t) * r * .9], .006, STEEL); }
  tube([[0, .33, -.75], [0, .78, -.42], [0, .4, .1], [0, .3, 1.25]]); tube([[0, .33, -.75], [0, .32, -.2], [0, .4, .1], [0, 1.0, -.02]]); s.box(0, .92, -.44, .17, .06, .27, DIM, none, .7); wire(s, [-.27, 1.06, 0], [.27, 1.06, 0], .02, DIM);
  s.box(0, .3, .58, .5, .46, .84, WOOD, none, 1.2); for (const [x, z, i] of [[-.13, .74, 0], [.13, .5, 3]]) { block(s, HERE, x, .6, z, .24, .32, .2, CLOTHS[(i + 1) % 5], none, .85); s.ball(x, 1.03, z, .1, .12, .11, L('#c99a78'), 6, none); s.ball(x, 1.08, z - .015, .115, .105, .125, BRIGHT[i], 6, none); }
  return figure(s, { fine: false, hip: [0, 1.02, -.42], neck: [0, 1.57, -.24], legs: (k) => [[k * .09, 1, -.38], [k * .11, k > 0 ? .86 : .68, -.02], [k * .11, k > 0 ? .46 : .18, -.18]], arms: (k) => [[k * .19, 1.5, -.25], [k * .27, 1.24, -.14], [k * .24, 1.09, -.04]], hem: .15, long: .2 });
}
// Moving house without a car, as one does here: two people and a mattress.
function mattress() { const s = new Shape(), hold = (z) => (k) => [[k * .2, 1.4, 0], [k * .3, 1.18, z * .12], [k * .34, 1.12, z * .4]], move = (part, k, p) => (part === 'leg' ? stride(1)(part, k, p) : 0); const m = L('#e6e0d2'), tilt = (p) => [p[0], p[1] + p[2] * .05, p[2]]; block(s, tilt, 0, 1.06, 0, 1.25, .2, 1.95, m, none); for (const x of [-.36, 0, .36]) block(s, tilt, x, 1.06, 0, .09, .206, 1.96, L('#6f93bd'), none); some(s, 1, placed(0, 0, 1.32), { legs: LEGS, arms: hold(-1), move }, mine); some(s, 5, placed(0, 0, -1.34), { legs: LEGS, arms: hold(1), move }); return s; }
// A cat that looks down at the street. It looks along -x and its tail hangs over the edge.
function cat() { const s = new Shape(), fur = L('#ffffff'), d = [.35, 1]; s.pipe([[.1, .0, 0, .1], [.07, .1, 0, .125], [.0, .26, 0, .095], [-.05, .34, 0, .06]], 7, fur, tint); s.ball(-.09, .42, 0, .085, .08, .085, fur, 6, tint); for (const k of [-1, 1]) { s.tri([-.08, .47, k * .02], [-.08, .47, k * .085], [-.075, .57, k * .06], fur, tint, [-1, .2, 0]); s.pipe([[-.07, .2, k * .045, .032], [-.09, 0, k * .045, .028]], 4, fur, tint); s.tri([-.172, .43, k * .02], [-.172, .43, k * .05], [-.17, .455, k * .035], [.5, .8, .12], none, [-1, 0, 0]); } s.pipe([[.16, .04, 0, .035], [.2, -.02, .06, .034], [.14, -.24, .1, .03], [.05, -.4, .1, .022]], 4, fur, (p) => [clamp(-p[1] * 3, 0, 1.2), 1]); return s; }
// The late shop on the corner: a lit fridge, crates, a bench and people who have time. The street is on the -x side.
function spaeti() {
  const s = new Shape(), crate = all(['#8a2f2a', '#3f6a3a', '#b98a2c', '#2f4f7a']); s.box(.62, 0, -1.9, .6, 1.85, .75, L('#b8322a'), none); s.quad([.31, .25, -2.2], [.31, .25, -1.6], [.31, 1.65, -1.6], [.31, 1.65, -2.2], [.55, .75, .95], GLOW, [-1, 0, 0]); for (let i = 0; i < 3; i++) s.quad([.3, .45 + i * .42, -2.2], [.3, .45 + i * .42, -1.6], [.3, .62 + i * .42, -1.6], [.3, .62 + i * .42, -2.2], L('#3f6a3a'), none, [-1, 0, 0]);
  for (const [x, y, z, i] of [[.55, 0, -1.15, 0], [.55, .32, -1.15, 1], [.52, .64, -1.12, 2], [.55, 0, -.62, 3], [.55, .32, -.64, 0]]) { block(s, HERE, x, y, z, .4, .3, .46, crate[i], none, 1.03); if (y > .3) block(s, HERE, x - .04, y + .3, z, .2, .08, .34, L('#3f6a2a'), none, .8); }
  s.box(.5, .4, .95, .4, .06, 1.9, WOOD, none); s.box(.72, .62, .95, .05, .3, 1.9, WOOD, none); for (const z of [.15, 1.75]) s.box(.5, 0, z, .36, .4, .06, DIM, none); some(s, 0, placed(.55, -.04, .5, -1.5), LOW); some(s, 4, placed(.55, -.04, 1.25, -1.9), LOW, mine); s.box(-.45, 0, .1, .4, .3, .46, crate[0], none); some(s, 2, placed(-.42, -.16, .1, .9), LOW); s.box(-.4, 0, 1.05, .55, .5, .55, crate[1], none); bottle(s, -.35, .5, 1); bottle(s, -.5, .5, 1.15, L('#5a3418')); s.box(.2, 2.35, -.35, .07, .5, 1.5, [2.6, 1.5, .35], GLOW); return s;
}

export function shapes(rnd) {
  return { boarder: boarder(), sailer: sailer(), skater: skater(), runner: runner(), leashA: leash(rnd, FUR[1]), leashB: leash(rnd, FUR[3]), hound: hound(), picnicA: picnic(rnd, false), picnicB: picnic(rnd, true), duo: duo(), grill: grill(), hut: hut(), chess: chess(rnd), fence: fence(), lark: lark(), slack: slack(), pong: pong(), temple: temple(), cinema: cinema(), brolly: brolly(), skier: skier(), sled: sled(), tow: tow(), snowman: snowman(), cargo: cargo(), mattress: mattress(), cat: cat(), spaeti: spaeti() };
}

/* ---------- Where they are ---------- */
// The sky in one word.
const mood = (T) => { const s = T.sky(); return s.snow > .5 ? 'snow' : s.wet > .5 ? 'rain' : s.stars > .5 ? 'dusk' : s.mist > 1.8 ? 'mist' : s.shade > .3 ? 'noon' : 'gold'; };
// `fast` is the luck of a copy, which for those who go to and fro is also their pace: under .2 a walk, about .5 a run, over .8 on wheels.
function add1(T, name, x, z, { up = 0, turn = 0, size = 1, c = T.pick(COATS), moves = 10, fast } = {}) { T.put(name, x, z, up, turn, size, c, moves); if (fast !== undefined) T.rows[name].at(-1)[7] = fast; }
const goes = (T, name, x, z, fast, more = {}) => add1(T, name, x, z, { moves: 8, fast: fast + T.rnd() * .08, ...more }), side = (T) => (T.rnd() < .5 ? -1 : 1);
const leash1 = (T, x, z, fast) => goes(T, T.rnd() < .5 ? 'leashA' : 'leashB', x, z, fast);
// Takes the trees away from a place, so that a lawn is a lawn.
function clear(T, a, b, inside) { for (const n of ['round', 'tall', 'thin'].flatMap((k) => [`${k}Leaf`, `${k}Trunk`])) if (T.rows[n]) T.rows[n] = T.rows[n].filter((r) => r[2] < a || r[2] > b || !inside(r[0], r[2])); T.soft = T.soft.filter((q) => q.z < a || q.z > b || !inside(q.x, q.z)); }

export function feld(T, l, a, b, ways, j) {
  const { rnd } = T, sky = mood(T), theme = (Math.round(l.z / 50) + j) % 4, mid = (a + b) / 2, sunny = sky === 'gold' || sky === 'noon';
  if (sky === 'snow') { const out = (z) => z < a || z > b; if (T.rows.kite) T.rows.kite = T.rows.kite.filter((r) => out(r[2])); T.strung = T.strung.filter((q) => out(q[2])); }
  for (const w of ways) {
    const m = T.middle(mid, w, l), k = side(T), beside = (d = k, far = 9.7 + rnd() * 1.4) => m + d * far, at = (t) => a + t * (b - a), ride = (name, d) => add1(T, name, m + d * 3.3, mid, { turn: d > 0 ? 0 : Math.PI, moves: 7, c: T.pick(BRIGHT), size: name === 'boarder' ? 1.15 : 1 });
    if (sky === 'snow') { goes(T, 'skier', m + k * 3, mid, .5); if (theme !== 2) goes(T, 'skier', m - k * 4, mid - 9, .42); if (theme % 2) goes(T, 'tow', m - k * 1.5, at(.3 + rnd() * .4), .06); if (theme === 0) add1(T, 'snowman', beside(), at(.3 + rnd() * .5), { turn: rnd() - .5 }); if (theme === 3) leash1(T, m + k * 6, at(.6), .1); continue; }
    if (sky === 'rain') { goes(T, 'brolly', m + k * 4, at(.25 + rnd() * .5), .1); if (theme % 2) ride('boarder', k); else goes(T, 'runner', m - k * 4, mid, .5); if (theme === 0) goes(T, 'brolly', m - k * 5.4, at(.3 + rnd() * .5), .16); if (theme === 1) add1(T, 'hut', beside(k, 12.4), at(.5), { turn: -k * 1.2, c: T.pick(CLOTHS) }); continue; }
    if (sky === 'mist') { goes(T, 'runner', m + k * 3.4, mid, .46 + rnd() * .12); if (theme !== 2) leash1(T, m - k * 4.6, at(.3 + rnd() * .4), theme === 0 ? .5 : .08); if (theme === 0) goes(T, 'cargo', m, mid, .86); if (theme === 2) larks(T, m, k, a, b); continue; }
    // Sun or evening. Every place has something of its own, and the one with the sheep stays quiet.
    if (theme === 0) { for (let i = 0; i < (T.few ? 1 : 2); i++) add1(T, rnd() < .5 ? 'picnicA' : 'picnicB', beside(i ? -k : k), at(.18 + i * .4 + rnd() * .16), { turn: rnd() * 6.28, c: T.pick(CLOTHS) }); if (rnd() < .75) add1(T, 'grill', beside(k), at(.82), { turn: rnd() * 6.28 }); if (sunny && w) ride('boarder', -k); goes(T, 'skater', m + k * 4.4, mid, .84); }
    if (theme === 1) { add1(T, 'hut', beside(k, 12.2), at(.42 + rnd() * .2), { turn: -k * (1.1 + rnd() * .5), c: T.pick(CLOTHS) }); if (sky === 'dusk') for (let i = 0; i < 9; i++) { const t = i / 8, z = at(.3) + t * 22; T.bulbs.push([m + k * 12.6, T.y(m + k * 12.6, z) + 3.1 - 2.4 * t * (1 - t), z]); } goes(T, 'cargo', m - k * 3.6, mid, .85); leash1(T, m + k * 5.6, at(.7), .06); if (rnd() < .5) add1(T, 'duo', beside(-k), at(.3 + rnd() * .4), { turn: rnd() * .5 - .1 }); }
    if (theme === 2) { larks(T, m, k, a, b); if (sunny) ride(rnd() < .6 ? 'boarder' : 'sailer', -k); else add1(T, 'duo', beside(-k), at(.6), { turn: .1 }); }
    if (theme === 3) { ride('boarder', k); if (sunny) { ride('sailer', -k); if (w <= 0) add1(T, 'chess', beside(-1, 13), at(.3), { turn: .2 }); else add1(T, 'picnicB', beside(1), at(.3), { turn: rnd() * 6, c: T.pick(CLOTHS) }); goes(T, 'skater', m - k * 5.8, mid, .88); } goes(T, 'runner', m + k * 6, mid, .5); }
    if (sky === 'dusk') for (let i = 0; i < 2 * T.some; i++) add1(T, 'duo', beside(i ? -k : k, 9.4 + rnd() * 1.6), at(.2 + i * .35 + rnd() * .2), { turn: rnd() * .4 - .05 });
    if (sky === 'gold' && rnd() < .4) leash1(T, m - k * 2, at(.5), .5);
  }
}
// A strip of meadow behind ropes, and small brown birds over it.
function larks(T, m, k, a, b) { const x = m + k * 10.2; for (let z = a + 9; z < b - 9; z += 6) add1(T, 'fence', x, z, { turn: k > 0 ? 0 : Math.PI, c: WHITE }); for (let i = 0; i < 3; i++) add1(T, 'lark', x + k * (2 + T.rnd() * 4), a + 14 + T.rnd() * 44, { up: 6 + T.rnd() * 9, turn: T.rnd() * 6.28, size: 1.3, c: WHITE, moves: 6 }); }

export function heide(T, l, a, b, ways, j) {
  const { rnd } = T, sky = mood(T), theme = (Math.round(l.z) + j) % 4, sunny = sky === 'gold' || sky === 'noon', at = (t) => a + t * (b - a), dry = sunny || sky === 'dusk';
  // Once in every park the tower of the temple stands over the trees, and there is a gap to see it through.
  if (j === 1) { const k = side(T), w = Math.max(...ways.map((v) => v * k)), x = T.middle(a, w * k, l) + k * 40, z = b - 6, from = [T.middle(a, (w - 1) * k, l) + k * 5, a - 74], dx = x - from[0], dz = z - from[1]; clear(T, from[1], z + 8, (px, pz) => { const t = clamp(((px - from[0]) * dx + (pz - from[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - from[0] - t * dx, pz - from[1] - t * dz) < 3 + 9 * t; }); T.put('temple', x, z, 3, k * -.6, 1.1, WHITE, 0); }
  for (const w of ways) {
    const m = T.middle(a, w, l), k = side(T), lawn = (d, z0, z1, wide = 7.6) => clear(T, z0, z1, (x) => (x - m) * d > 7 && (x - m) * d < 9.4 + wide), beside = (d = k, far = 9.8 + rnd() * 1.6) => m + d * far;
    if (sky === 'snow') { if (theme !== 1) { lawn(k, at(.08), at(.92)); for (let i = 0; i < 3 * T.some; i++) add1(T, 'sled', beside(k, 9.6 + i * 1.7), (a + b) / 2, { moves: 9, size: 1.15, c: T.pick(CLOTHS) }); goes(T, 'tow', beside(k, 14.4), at(.5), .1, { c: T.pick(CLOTHS) }); } if (theme % 2) add1(T, 'snowman', beside(-k), at(.3 + rnd() * .4), { turn: rnd() - .5 }); else leash1(T, m, at(.4 + rnd() * .3), .06); continue; }
    if (sky === 'rain') { goes(T, 'brolly', m + 1, at(.3), .12); if (theme % 2) goes(T, 'brolly', m - 1, at(.7), .17); if (theme === 0) goes(T, 'runner', m, at(.5), .48); continue; }
    if (sky === 'mist') { goes(T, 'runner', m, at(.5), .45); if (theme % 2) leash1(T, m + 1, at(.3 + rnd() * .4), .07); continue; }
    if (theme === 0) { const z = at(.52), x = m + k * 10.6; lawn(k, at(.3), at(.75), 4.6); for (const d of [-5.8, 5.8]) T.tree('round', x, z + d, 11 + rnd() * 3, .9); add1(T, 'slack', x, z, { turn: k > 0 ? 0 : Math.PI, c: T.pick(BRIGHT) }); if (rnd() < .5) add1(T, 'duo', beside(-k), at(.25), { turn: rnd() * .4 }); }
    if (theme === 1) { lawn(k, at(.14), at(.86)); for (let i = 0; i < 3 * T.some; i++) add1(T, i % 2 ? 'picnicB' : 'picnicA', beside(k, 9.8 + rnd() * 4.6), at(.24 + i * .25), { turn: rnd() * 6.28, c: T.pick(CLOTHS) }); }
    if (theme === 2 && dry) { if (sky === 'dusk') { lawn(k, at(.25), at(.75), 9); T.put('cinema', m + k * 14.6, at(.5), 0, k > 0 ? .25 : -.25, 1, WHITE, 10); } else for (let i = 0; i < 2; i++) { const z = at(.34 + i * .14); lawn(k, z - 4, z + 4, 3.4); add1(T, 'pong', beside(k, 11.4), z, { turn: rnd() * .3 }); } leash1(T, m - 1, at(.8), .06); }
    if (theme === 3) { lawn(k, at(.2), at(.8)); for (let i = 0; i < 4 * T.some; i++) goes(T, 'hound', beside(k, 10 + i * 1.5), at(.35 + rnd() * .3), .5, { c: T.pick(FUR), size: .85 + rnd() * .35 }); leash1(T, beside(k, 9.2), at(.5), .04); goes(T, 'runner', m, at(.4), .5); }
  }
}

export function kiez(T, l, a, b, ways, j) {
  const { rnd } = T, sky = mood(T), theme = (Math.round(l.z / 50) + j) % 4, at = (t) => a + t * (b - a), cold = sky === 'snow' || sky === 'rain';
  for (const w of ways) {
    const m = T.middle(b, w, l), k = side(T);
    leash1(T, m + k * 10, at(.2 + rnd() * .2), .05); if (sky === 'rain') for (let i = 0; i < 5 * T.some; i++) goes(T, 'brolly', m + side(T) * (9.7 + rnd()), a + 8 + rnd() * (b - a - 16), .1 + rnd() * .08); if (sky === 'snow') goes(T, 'tow', m - k * 9.9, at(.6), .06);
    if (theme !== 1) { goes(T, 'cargo', m - k * (l.canal ? 8.5 : 5.9), (a + b) / 2, .82); if (rnd() < .4) goes(T, 'mattress', m + k * 9.8, at(.76), .04); }
    // The late shop needs a wall behind it, not the gap of a side street.
    const walls = !cold && (j + w + 9) % 2 ? (T.rows.house ?? []).filter((r) => r[2] > a + 6 && r[2] < b - 6 && r[6] > 12 && Math.abs(r[0] - m + k * 18.2) < 1) : []; if (walls.length) { const x = m - k * 10.9, z = T.pick(walls)[2] + rnd() * 4 - 2; clear(T, z - 3.5, z + 3.5, (px) => Math.abs(px - x) < 4); add1(T, 'spaeti', x, z, { turn: k < 0 ? 0 : Math.PI }); }
    // A cat sits on the end of a balcony, where a crow comes by.
    const near = (T.rows.balcony ?? []).filter((r) => r[2] > a && r[2] < b && Math.abs(r[0] - m) < 13); for (let i = 0; i < 2 && near.length; i++) { const r = near.splice(Math.floor(rnd() * near.length), 1)[0], d = rnd() < .5 ? -1.24 : 1.24; T.put('cat', r[0], r[2] + d, 0, r[3], 1.15, T.pick(FUR), 3); const c = T.rows.cat.at(-1); c[1] = r[1] + 1.1; c[7] = r[7]; }
  }
}
